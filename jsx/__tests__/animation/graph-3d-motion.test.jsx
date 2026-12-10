/**
 * graph-3d-motion.test.jsx: how the 3D view moves, and how it stops.
 *
 * Everything that moves in the 3D view is written onto three.js objects, a
 * frame at a time, outside React: a sphere's glow and swell, the dust's turn,
 * the push a node gets from the pointer. None of it reaches the page, so it is
 * read off the stand-ins instead -- see __stubs__/ -- which keep what the view
 * writes. Frames are run by hand: requestAnimationFrame is replaced by a queue
 * the suite runs when it chooses, at a time on the page's clock it chooses.
 *
 * What is held here:
 *
 *   - the beat: each node's own, out of step with its neighbors', written onto
 *     its sphere every frame, with the dust turning far behind the graph
 *   - the turning, which is the page's to start and stop
 *   - the camera fitted to the settled graph ONCE. The library stops the
 *     layout again after any change it is handed and whenever a push runs
 *     down, and a camera fitted every time would take the graph out of the
 *     reader's hands
 *   - the pointer's push: straight away from the pointer, across the screen
 *     whichever way the graph has turned, and never while a button is held
 *   - reduced motion: nothing moves, and the graph is laid out before it is
 *     drawn rather than drawn settling
 *   - resizing, which reaches the canvas without laying the graph out again
 *   - letting go: switching to 2D and back a few times must leave no frames,
 *     listeners or WebGL contexts behind, yet StrictMode's rehearsal must not
 *     take the renderer from a view that is still on the page
 */

import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';

import Graph3D, {
    pulse,
    buildGraph,
    GLOW,
    GLOW_BEAT,
    SWELL,
    DIM_GLOW,
    DIM_NODE,
    TURN_SPEED,
    COOLDOWN_MS,
    FIT_MS,
    FIT_PADDING,
    SETTLE_TICKS,
    PUSH_REACH,
    PUSH,
    REHEAT_MS,
    DUST_TURN,
} from '../../import/animation/graph-3d.jsx';
// the stand-in, as jest.config.js maps it in
import { latestGraph, holdObjects } from 'react-force-graph-3d';

const uri = (path) => `https://example.com/ontology/${path}`;

// two bls types and a sec one, in a line: A to B to C
const schema = {
    version: '1',
    node_types: {
        bls_A: { count: 100, source_type_uri: uri('bls/A') },
        bls_B: { count: 1000, source_type_uri: uri('bls/B') },
        sec_C: { count: 1, source_type_uri: uri('sec/C') },
    },
    edge_types: {
        ab: { src_type: 'bls_A', dst_type: 'bls_B', relation: 'r1', origin: 'raw', count: 10 },
        bc: { src_type: 'bls_B', dst_type: 'sec_C', relation: 'r2', origin: 'enrichment', count: 2 },
    },
};

//
// the page's frames: each one asked for waits in `queued`, under the id it was
// handed, until the suite runs it, and canceling one takes it off
//
let queued;
let asked;

beforeEach(() => {
    queued = new Map();
    asked = 0;
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
        asked += 1;
        queued.set(asked, fn);

        return asked;
    });
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
        queued.delete(id);
    });
});

afterEach(() => {
    jest.restoreAllMocks();
});

// run every frame asked for, at `ms` on the page's clock
function frames(ms) {
    const due = [...queued.values()];

    queued.clear();
    act(() => {
        due.forEach((fn) => fn(ms));
    });
}

const frameOf = () => document.querySelector('.graph-3d-frame');

// a node of the graph the library was handed last, by id
const nodeOf = (graph, id) => graph.props.graphData.nodes.find((node) => node.id === id);

// each node's sphere, in the order of the nodes
const spheresOf = (graph) => graph.props.graphData.nodes.map((node) => graph.objects.get(node));

// the dust: the one cloud of points in the scene
const dustOf = (graph) => graph.scene.children.find((object) => object.type === 'Points');

// a lit sphere, drawn at `beat` of its pulse
function expectBeat(sphere, beat) {
    expect(sphere.material.emissiveIntensity).toBeCloseTo(GLOW + (GLOW_BEAT * beat), 12);
    expect(sphere.material.opacity).toBe(1);
    expect(sphere.scale.x).toBeCloseTo(1 + (SWELL * beat), 12);
    expect(sphere.scale.y).toBeCloseTo(1 + (SWELL * beat), 12);
    expect(sphere.scale.z).toBeCloseTo(1 + (SWELL * beat), 12);
}

//
// the pointer moved over `target`, holding `buttons`. jsdom has no
// PointerEvent, so a MouseEvent of its type carries the coordinates.
//
function point(target, clientX, clientY, buttons = 0) {
    fireEvent(target, new MouseEvent('pointermove', { bubbles: true, clientX, clientY, buttons }));
}

describe('pulse', () => {
    it('is 0.5 + 0.5 sin(0.9 s + 2.399 i), for node i at s seconds', () => {
        [[0, 0], [1.5, 0], [2.5, 1], [10, 7], [123.4, 59]].forEach(([seconds, index]) => {
            expect(pulse(seconds, index))
                .toBeCloseTo(0.5 + (0.5 * Math.sin((seconds * 0.9) + (index * 2.399))), 12);
        });
    });

    it('runs from 0 at the low of a beat to 1 at its height, and never past either', () => {
        let least = Infinity;
        let most = -Infinity;

        for (let seconds = 0; seconds < 20; seconds += 0.01) {
            for (let index = 0; index < 60; index += 1) {
                least = Math.min(least, pulse(seconds, index));
                most = Math.max(most, pulse(seconds, index));
            }
        }

        expect(least).toBeGreaterThanOrEqual(0);
        expect(most).toBeLessThanOrEqual(1);

        // the first node at the height of its beat, a quarter of the way round,
        // and at its low, three quarters
        expect(pulse(Math.PI / 2 / 0.9, 0)).toBeCloseTo(1, 12);
        expect(pulse((3 * Math.PI) / 2 / 0.9, 0)).toBeCloseTo(0, 12);
    });

    it('comes round about every seven seconds', () => {
        // 0.9 rad a second: once round in 6.98 s
        const period = (2 * Math.PI) / 0.9;

        [0, 1, 2, 59].forEach((index) => {
            expect(pulse(3 + period, index)).toBeCloseTo(pulse(3, index), 9);
        });
    });

    it('starts each node\'s beat 2.399 radians, about a golden angle, after the one before', () => {
        [0, 1.7, 40].forEach((seconds) => {
            expect(pulse(seconds, 1)).toBeCloseTo(pulse(seconds + (2.399 / 0.9), 0), 12);
        });

        // so when one node is at its height, the next is near its low
        expect(pulse(Math.PI / 2 / 0.9, 1)).toBeLessThan(0.2);
    });

    it('never swells three neighbors at once', () => {
        //
        // a golden angle apart, any three neighbors' beats are spread over more
        // than half a turn, so one of them is always in the lower half of its
        // beat: no run of nodes swells together
        //
        const together = [];

        for (let seconds = 0; seconds < (2 * Math.PI) / 0.9; seconds += 0.005) {
            for (let index = 0; index < 58; index += 1) {
                if ([0, 1, 2].every((step) => pulse(seconds, index + step) > 0.5)) {
                    together.push([seconds, index]);
                }
            }
        }

        expect(together).toEqual([]);
    });
});

describe('every frame', () => {
    it('glows and swells each lit node at its own point in its beat', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        frames(2500);

        spheresOf(graph).forEach((sphere, index) => {
            expectBeat(sphere, pulse(2.5, index));
        });
    });

    it('moves each node on through its beat from one frame to the next', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        frames(1000);

        const was = spheresOf(graph).map((sphere) => sphere.material.emissiveIntensity);

        frames(1600);

        spheresOf(graph).forEach((sphere, index) => {
            expectBeat(sphere, pulse(1.6, index));
            expect(sphere.material.emissiveIntensity).not.toBeCloseTo(was[index], 3);
        });
    });

    it('holds a dimmed node faint, see-through and at its own size, off the beat', () => {
        //
        // the legend lights the bls namespace, which dims sec_C
        //
        const bls = buildGraph(schema).nodes.find((node) => node.id === 'bls_A').namespace;

        render(<Graph3D data={schema} emphasis={[{ kind: 'namespace', value: bls }]} />);

        const graph = latestGraph();
        const dimmed = graph.objects.get(nodeOf(graph, 'sec_C'));

        expect(nodeOf(graph, 'sec_C').namespace).not.toBe(bls);

        [1000, 2600].forEach((ms) => {
            frames(ms);

            expect(dimmed.material.emissiveIntensity).toBe(DIM_GLOW);
            expect(dimmed.material.opacity).toBe(DIM_NODE);
            expect(dimmed.scale).toEqual({ x: 1, y: 1, z: 1 });
            expectBeat(graph.objects.get(nodeOf(graph, 'bls_A')), pulse(ms / 1000, 0));
        });
    });

    it('turns the dust behind the graph by the page\'s clock', () => {
        render(<Graph3D data={schema} />);

        const dust = dustOf(latestGraph());

        expect(dust.rotation.y).toBe(0);

        frames(2500);

        expect(dust.rotation.y).toBeCloseTo(2.5 * DUST_TURN, 12);

        frames(100000);

        expect(dust.rotation.y).toBeCloseTo(100 * DUST_TURN, 12);
    });

    it('asks for the next frame from each one', () => {
        render(<Graph3D data={schema} />);

        expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);

        frames(1000);
        frames(1016);

        expect(window.requestAnimationFrame).toHaveBeenCalledTimes(3);
        expect(queued.size).toBe(1);
    });

    it('cancels the frame it asked for last when the view goes', () => {
        const { unmount } = render(<Graph3D data={schema} />);

        frames(1000);
        frames(1016);

        const [last] = queued.keys();

        unmount();

        expect(window.cancelAnimationFrame).toHaveBeenCalledWith(last);
        expect(queued.size).toBe(0);
    });

    it('runs one loop at a time when a new build replaces the last', () => {
        const { rerender } = render(<Graph3D data={schema} />);

        frames(1000);
        rerender(<Graph3D data={{ ...schema, version: '2' }} />);

        expect(queued.size).toBe(1);

        frames(2000);

        expect(queued.size).toBe(1);
        spheresOf(latestGraph()).forEach((sphere, index) => {
            expectBeat(sphere, pulse(2, index));
        });
    });

    it('goes on past a node the library has not made a sphere for yet', () => {
        //
        // the library makes the spheres outside React, a moment after it is
        // handed a graph, so a frame can come first
        //
        holdObjects(true);

        try {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();

            frames(1000);

            expect(graph.objects.size).toBe(0);
            expect(queued.size).toBe(1);
            expect(dustOf(graph).rotation.y).toBeCloseTo(DUST_TURN, 12);

            act(() => graph.digest());
            frames(2000);

            spheresOf(graph).forEach((sphere, index) => {
                expectBeat(sphere, pulse(2, index));
            });
        } finally {
            holdObjects(false);
        }
    });
});

describe('turning', () => {
    it('turns the graph on its own, once in a hundred seconds', () => {
        render(<Graph3D data={schema} />);

        const { controls } = latestGraph();

        expect(controls.autoRotate).toBe(true);
        expect(controls.autoRotateSpeed).toBe(TURN_SPEED);

        // OrbitControls turns once in 60 / autoRotateSpeed seconds
        expect(60 / TURN_SPEED).toBeCloseTo(100, 9);
    });

    it('stops and starts again as the page says', () => {
        const { rerender } = render(<Graph3D data={schema} turning={false} />);
        const { controls } = latestGraph();

        expect(controls.autoRotate).toBe(false);
        expect(controls.autoRotateSpeed).toBe(TURN_SPEED);

        rerender(<Graph3D data={schema} turning />);

        expect(controls.autoRotate).toBe(true);

        rerender(<Graph3D data={schema} turning={false} />);

        expect(controls.autoRotate).toBe(false);
        expect(controls.autoRotateSpeed).toBe(TURN_SPEED);
    });
});

describe('the layout and the camera', () => {
    it('lets the reader watch the graph settle, for COOLDOWN_MS at most', () => {
        render(<Graph3D data={schema} />);

        const { props } = latestGraph();

        expect(props.warmupTicks).toBe(0);
        expect(props.cooldownTicks).toBe(Infinity);
        expect(props.cooldownTime).toBe(COOLDOWN_MS);
    });

    it('fits the camera to the graph once it first comes to rest', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        expect(graph.methods.zoomToFit).not.toHaveBeenCalled();

        graph.props.onEngineStop();

        expect(graph.methods.zoomToFit).toHaveBeenCalledTimes(1);
        expect(graph.methods.zoomToFit).toHaveBeenCalledWith(FIT_MS, FIT_PADDING);
    });

    it('leaves the camera where the reader has it when the layout stops again', () => {
        //
        // the library stops it again after any change it is handed -- here, a
        // change of theme -- and whenever a push of the pointer's runs down
        //
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        graph.props.onEngineStop();
        graph.props.onEngineStop();
        rerender(<Graph3D data={schema} theme='dark' />);
        graph.props.onEngineStop();

        expect(graph.methods.zoomToFit).toHaveBeenCalledTimes(1);
    });

    it('fits a new build or day once it comes to rest, and once only', () => {
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        graph.props.onEngineStop();
        rerender(<Graph3D data={{ ...schema, version: '2' }} />);
        graph.props.onEngineStop();
        graph.props.onEngineStop();

        expect(graph.methods.zoomToFit).toHaveBeenCalledTimes(2);
        expect(graph.methods.zoomToFit).toHaveBeenLastCalledWith(FIT_MS, FIT_PADDING);
    });

    it('lets a stop that lands after the view has gone pass', () => {
        //
        // the library stops the layout from a frame of its own, which can come
        // after the view has unmounted
        //
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();
        const stop = graph.props.onEngineStop;

        unmount();
        stop();

        expect(graph.methods.zoomToFit).not.toHaveBeenCalled();
    });
});

describe('with reduced motion asked for', () => {
    const real = window.matchMedia;

    beforeEach(() => {
        window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
    });

    afterEach(() => {
        window.matchMedia = real;
    });

    it('lays the graph out to rest before it is drawn, and moves it no further', () => {
        render(<Graph3D data={schema} />);

        const { props } = latestGraph();

        expect(props.warmupTicks).toBe(SETTLE_TICKS);
        expect(props.cooldownTicks).toBe(0);
    });

    it('lays it out for as many ticks as d3 takes to bring a layout to rest', () => {
        //
        // alpha starts at 1 and falls by the layout's decay, 0.0228, every
        // tick, and d3 has a layout at rest once alpha is under its alphaMin,
        // 0.001. SETTLE_TICKS is the first tick it is.
        //
        const alpha = (ticks) => (1 - 0.0228) ** ticks;

        expect(alpha(SETTLE_TICKS)).toBeLessThan(0.001);
        expect(alpha(SETTLE_TICKS - 1)).toBeGreaterThanOrEqual(0.001);
        expect(SETTLE_TICKS).toBe(300);
    });

    it('carries no dots along any link, a pinned node\'s included', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();
        const dots = () => graph.props.graphData.links.map((link) => graph.props.linkDirectionalParticles(link));

        expect(dots()).toEqual([0, 0]);

        const hub = Object.assign(nodeOf(graph, 'bls_B'), { x: 10, y: 20, z: 30 });

        act(() => graph.props.onNodeClick(hub));

        // pinned: its links are drawn as tubes
        expect(graph.props.linkWidth(graph.props.graphData.links[0])).toBeGreaterThan(0);
        expect(dots()).toEqual([0, 0]);
    });

    it('holds every node at the middle of its beat, frame after frame', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        [0, 1234, 5000].forEach((ms) => {
            frames(ms);

            spheresOf(graph).forEach((sphere) => {
                expectBeat(sphere, 0.5);
            });
        });
    });

    it('leaves the dust where it is', () => {
        //
        // the frames go on: they write the glow, and keep the card beside its
        // node as the graph turns
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        frames(2500);
        frames(60000);

        expect(dustOf(graph).rotation.y).toBe(0);
        expect(queued.size).toBe(1);
    });

    it('gives the pointer nothing to push', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        point(frameOf(), 200, 200);

        expect(graph.methods.d3Force).not.toHaveBeenCalledWith('pointer', expect.any(Function));
        expect(graph.forces.has('pointer')).toBe(false);
        expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
    });

    it('fits the camera to the graph at once rather than flying it there', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        graph.props.onEngineStop();

        expect(graph.methods.zoomToFit).toHaveBeenCalledTimes(1);
        expect(graph.methods.zoomToFit).toHaveBeenCalledWith(0, FIT_PADDING);
    });

    it('moves the camera to a clicked node at once', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();
        const node = Object.assign(nodeOf(graph, 'bls_A'), { x: 30, y: 40, z: 0 });

        act(() => graph.props.onNodeClick(node));

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(graph.methods.cameraPosition.mock.calls[0][2]).toBe(0);
    });

    it('still turns when the page asks it to', () => {
        const { rerender } = render(<Graph3D data={schema} turning={false} />);
        const { controls } = latestGraph();

        expect(controls.autoRotate).toBe(false);

        rerender(<Graph3D data={schema} turning />);

        expect(controls.autoRotate).toBe(true);
        expect(controls.autoRotateSpeed).toBe(TURN_SPEED);
    });

    it('keeps to what the reader asked for as it mounted', () => {
        const { rerender } = render(<Graph3D data={schema} />);

        window.matchMedia = () => ({ matches: false });
        rerender(<Graph3D data={{ ...schema, version: '2' }} />);

        const graph = latestGraph();

        expect(graph.props.warmupTicks).toBe(SETTLE_TICKS);
        expect(graph.forces.has('pointer')).toBe(false);
    });
});

describe('resizing', () => {
    // the frame laid out at `width` x `height`, as the stylesheet lays it out
    function lay(frame, width, height) {
        Object.defineProperty(frame, 'clientWidth', { value: width, configurable: true });
        Object.defineProperty(frame, 'clientHeight', { value: height, configurable: true });
    }

    //
    // the frame changes size without the window doing so: a side panel folds,
    // or the height grip is dragged. jsdom's ResizeObserver is a shim that does
    // nothing (see setup.js), so these install one that keeps its callback, and
    // report the change by hand.
    //
    describe('with a ResizeObserver', () => {
        const real = global.ResizeObserver;
        let observers;

        beforeEach(() => {
            observers = [];
            global.ResizeObserver = class {
                constructor(callback) {
                    this.callback = callback;
                    this.disconnected = false;
                    observers.push(this);
                }

                observe(target) {
                    this.target = target;
                }

                disconnect() {
                    this.disconnected = true;
                }
            };
        });

        afterEach(() => {
            global.ResizeObserver = real;
        });

        it('watches the frame the canvas is drawn in', () => {
            render(<Graph3D data={schema} />);

            expect(observers).toHaveLength(1);
            expect(observers[0].target).toBe(frameOf());
        });

        it('gives the canvas its frame\'s new size without laying the graph out again', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();
            const data = graph.props.graphData;
            const spheres = spheresOf(graph);

            lay(frameOf(), 880, 420);
            act(() => observers[0].callback());

            expect(graph.props.width).toBe(880);
            expect(graph.props.height).toBe(420);
            expect(graph.props.graphData).toBe(data);
            spheresOf(graph).forEach((sphere, index) => {
                expect(sphere).toBe(spheres[index]);
            });
            expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
            expect(graph.methods.zoomToFit).not.toHaveBeenCalled();
        });

        it('renders nothing for a report of the size the canvas already has', () => {
            //
            // an observer reports the size as soon as it is attached, and the
            // canvas was just drawn at that size
            //
            const rendered = jest.fn();

            render(
                <React.Profiler id='graph-3d' onRender={rendered}>
                    <Graph3D data={schema} />
                </React.Profiler>
            );

            const graph = latestGraph();
            const props = graph.props;
            const renders = rendered.mock.calls.length;

            act(() => observers[0].callback());

            expect(rendered).toHaveBeenCalledTimes(renders);
            expect(graph.props).toBe(props);
        });

        it('stops watching once the view has gone', () => {
            const { unmount } = render(<Graph3D data={schema} />);

            unmount();

            expect(observers[0].disconnected).toBe(true);
        });
    });

    describe('where the browser has no ResizeObserver', () => {
        const real = global.ResizeObserver;

        beforeEach(() => {
            delete global.ResizeObserver;
        });

        afterEach(() => {
            global.ResizeObserver = real;
        });

        it('follows the window instead', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();
            const data = graph.props.graphData;

            lay(frameOf(), 700, 380);
            act(() => {
                window.dispatchEvent(new Event('resize'));
            });

            expect(graph.props.width).toBe(700);
            expect(graph.props.height).toBe(380);
            expect(graph.props.graphData).toBe(data);
            expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
        });

        it('stops following it once the view has gone', () => {
            const added = jest.spyOn(window, 'addEventListener');
            const removed = jest.spyOn(window, 'removeEventListener');
            const { unmount } = render(<Graph3D data={schema} />);
            const follows = added.mock.calls.filter(([type]) => type === 'resize');

            expect(follows).toHaveLength(1);

            unmount();

            expect(removed).toHaveBeenCalledWith('resize', follows[0][1]);
        });
    });
});

describe('the pointer\'s push', () => {
    // where the frame is on the page
    const LEFT = 40;
    const TOP = 25;

    //
    // the view, its frame placed on the page, and each node at rest where `at`
    // puts it, by id. The stand-in draws the scene's middle at the canvas's, a
    // unit to a pixel and up the screen as y grows, as a camera looking down z
    // does: so `over` puts the pointer over the scene's middle, and a node near
    // it is pushed along where it is.
    //
    function pushing(at = {}) {
        const view = render(<Graph3D data={schema} />);
        const graph = latestGraph();
        const frame = frameOf();

        frame.getBoundingClientRect = () => ({ left: LEFT, top: TOP });
        graph.props.graphData.nodes.forEach((node) => {
            Object.assign(node, { vx: 0, vy: 0, vz: 0 }, at[node.id]);
        });

        return {
            ...view,
            graph: graph,
            frame: frame,
            node: (id) => nodeOf(graph, id),
            over: (buttons = 0) => point(
                frame,
                LEFT + (graph.props.width / 2),
                TOP + (graph.props.height / 2),
                buttons
            ),
            push: () => graph.forces.get('pointer')(),
        };
    }

    // how hard a node `away` px from the pointer is pushed
    const strength = (away) => PUSH * (1 - (away / PUSH_REACH));

    it('is a force of the layout\'s own', () => {
        const { graph } = pushing();

        expect(graph.methods.d3Force).toHaveBeenCalledWith('pointer', expect.any(Function));
        expect(graph.forces.get('pointer')).toEqual(expect.any(Function));
    });

    it('pushes nothing before the pointer has moved over the frame', () => {
        const { graph, node, push } = pushing({ bls_A: { x: 30, y: 40, z: 0 } });

        push();

        expect(node('bls_A')).toMatchObject({ vx: 0, vy: 0, vz: 0 });
        expect(graph.methods.graph2ScreenCoords).not.toHaveBeenCalled();
    });

    it('pushes a node near the pointer straight away from it', () => {
        //
        // bls_A is drawn 30 px right of the pointer and 40 px above it, 50 px
        // away. The camera looks down z, its right x and its up y, so the push
        // is vx += dx k and vy -= dy k, where the screen's y runs down.
        //
        const { node, over, push } = pushing({ bls_A: { x: 30, y: 40, z: 7 } });
        const dx = 30;
        const dy = -40;
        const k = strength(50) / 50;

        over();
        push();

        const pushed = node('bls_A');

        expect(pushed.vx).toBeCloseTo(dx * k, 12);
        expect(pushed.vy).toBeCloseTo(-dy * k, 12);
        expect(pushed.vz).toBe(0);

        // along the line from the pointer through it, as hard as 50 px away is
        expect(Math.hypot(pushed.vx, pushed.vy)).toBeCloseTo(strength(50), 12);
        expect(pushed.vy / pushed.vx).toBeCloseTo(40 / 30, 12);
    });

    it('pushes less the further a node is, and not at all at the edge of its reach', () => {
        const { node, over, push } = pushing({
            // 20 px above the pointer
            bls_A: { x: 0, y: 20, z: 0 },
            // 100 px away, below it and to the left
            bls_B: { x: -60, y: -80, z: 0 },
            sec_C: { x: PUSH_REACH, y: 0, z: 0 },
        });

        over();
        push();

        const near = node('bls_A');
        const far = node('bls_B');

        expect(near.vx).toBe(0);
        expect(near.vy).toBeCloseTo(strength(20), 12);
        expect(far.vx).toBeLessThan(0);
        expect(far.vy).toBeLessThan(0);
        expect(Math.hypot(far.vx, far.vy)).toBeCloseTo(strength(100), 12);
        expect(Math.hypot(far.vx, far.vy)).toBeLessThan(Math.hypot(near.vx, near.vy));
        expect(node('sec_C')).toMatchObject({ vx: 0, vy: 0, vz: 0 });
    });

    it('leaves alone a node beyond its reach, one right under the pointer, and one not placed yet', () => {
        //
        // bls_B is under the pointer only if the pointer is read from the
        // frame's corner rather than the page's. sec_C has no place at all.
        //
        const { node, over, push } = pushing({
            bls_A: { x: PUSH_REACH + 1, y: 0, z: 0 },
            bls_B: { x: 0, y: 0, z: 30 },
        });

        over();
        push();

        ['bls_A', 'bls_B', 'sec_C'].forEach((id) => {
            expect(node(id)).toMatchObject({ vx: 0, vy: 0, vz: 0 });
        });
    });

    it('pushes across the screen whichever way the graph has turned', () => {
        //
        // the camera turned a quarter about y: its right is -z and its up is
        // still y, and it looks along -x. bls_A is drawn 30 px right of the
        // pointer and 40 px above it, so it is pushed along -z and y, and not
        // at all toward the camera or away from it.
        //
        const { graph, node, over, push } = pushing({ bls_A: { x: 9, y: 40, z: -30 } });
        const { width, height } = graph.props;
        const k = strength(50) / 50;

        graph.camera.matrixWorld.elements = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];
        graph.methods.graph2ScreenCoords.mockImplementation((x, y, z) => ({
            x: (width / 2) - z,
            y: (height / 2) - y,
        }));

        over();
        push();

        expect(node('bls_A').vx).toBe(0);
        expect(node('bls_A').vy).toBeCloseTo(40 * k, 12);
        expect(node('bls_A').vz).toBeCloseTo(-30 * k, 12);
    });

    it('warms the layout as the pointer moves, at most once every REHEAT_MS', () => {
        //
        // a force on a layout at rest moves nothing
        //
        const { graph, over } = pushing();
        const now = jest.spyOn(performance, 'now').mockReturnValue(5000);
        const reheat = graph.methods.d3ReheatSimulation;

        over();

        expect(reheat).toHaveBeenCalledTimes(1);

        now.mockReturnValue(5000 + REHEAT_MS);
        over();

        expect(reheat).toHaveBeenCalledTimes(1);

        now.mockReturnValue(5000 + REHEAT_MS + 1);
        over();

        expect(reheat).toHaveBeenCalledTimes(2);
    });

    it('pushes and warms nothing while a button is held, as when a node is dragged or the graph turned', () => {
        const { graph, node, over, push } = pushing({ bls_A: { x: 30, y: 40, z: 0 } });

        over();
        over(1);
        push();

        expect(node('bls_A')).toMatchObject({ vx: 0, vy: 0, vz: 0 });
        expect(graph.methods.d3ReheatSimulation).toHaveBeenCalledTimes(1);

        // and pushes again once the button is let go
        over();
        push();

        expect(node('bls_A').vx).toBeGreaterThan(0);
    });

    it('pushes nothing once the pointer has left the frame', () => {
        const { frame, node, over, push } = pushing({ bls_A: { x: 30, y: 40, z: 0 } });

        over();
        fireEvent(frame, new MouseEvent('pointerleave'));
        push();

        expect(node('bls_A')).toMatchObject({ vx: 0, vy: 0, vz: 0 });
    });

    it('pushes the nodes of a new build rather than the last one\'s', () => {
        const { graph, over, rerender } = pushing();
        const last = graph.props.graphData.nodes;
        const was = graph.forces.get('pointer');

        rerender(<Graph3D data={{ ...schema, version: '2' }} />);

        const nodes = graph.props.graphData.nodes;

        [...last, ...nodes].forEach((node) => {
            Object.assign(node, { x: 30, y: 40, z: 0, vx: 0, vy: 0, vz: 0 });
        });

        over();
        graph.forces.get('pointer')();

        expect(graph.forces.get('pointer')).not.toBe(was);
        nodes.forEach((node) => {
            expect(node.vx).toBeGreaterThan(0);
        });
        last.forEach((node) => {
            expect(node.vx).toBe(0);
        });
    });

    it('takes its force and its listeners away when the view goes', () => {
        const { graph, frame, over, unmount } = pushing();
        const removed = jest.spyOn(frame, 'removeEventListener');

        unmount();

        expect(graph.methods.d3Force).toHaveBeenLastCalledWith('pointer', null);
        expect(graph.forces.has('pointer')).toBe(false);
        expect(removed).toHaveBeenCalledWith('pointermove', expect.any(Function));
        expect(removed).toHaveBeenCalledWith('pointerleave', expect.any(Function));

        // a move over the frame it leaves behind warms nothing
        over();

        expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
    });
});

describe('letting go', () => {
    it('stops the library\'s animation and lets go of every sphere', () => {
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();
        const spheres = spheresOf(graph);

        expect(spheres).toHaveLength(3);

        unmount();

        expect(graph.methods.pauseAnimation).toHaveBeenCalledTimes(1);
        spheres.forEach((sphere) => {
            expect(sphere.geometry.dispose).toHaveBeenCalledTimes(1);
            expect(sphere.material.dispose).toHaveBeenCalledTimes(1);
        });
    });

    it('takes the dust out of the scene and lets go of it', () => {
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();
        const dust = dustOf(graph);

        unmount();

        expect(graph.scene.children).not.toContain(dust);
        expect(dust.geometry.dispose).toHaveBeenCalledTimes(1);
        expect(dust.material.dispose).toHaveBeenCalledTimes(1);
    });

    it('lets go of the renderer, and of its WebGL context at once', () => {
        //
        // a browser holds a page to a handful of live contexts, so switching
        // between 2D and 3D a few times would otherwise pile them up
        //
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        unmount();

        expect(graph.renderer.dispose).toHaveBeenCalledTimes(1);
        expect(graph.renderer.forceContextLoss).toHaveBeenCalledTimes(1);
    });

    it('keeps its renderer and spheres through StrictMode\'s rehearsal, and lets go when it really goes', () => {
        //
        // StrictMode unmounts every effect and mounts it again, with the frame
        // still on the page. A view that let go of its renderer there would
        // be blank from then on.
        //
        const { unmount } = render(
            <React.StrictMode>
                <Graph3D data={schema} />
            </React.StrictMode>
        );
        const graph = latestGraph();
        const spheres = spheresOf(graph);
        const dust = dustOf(graph);

        expect(spheres).toHaveLength(3);
        expect(graph.methods.pauseAnimation).not.toHaveBeenCalled();
        expect(graph.renderer.dispose).not.toHaveBeenCalled();
        expect(graph.renderer.forceContextLoss).not.toHaveBeenCalled();
        spheres.forEach((sphere) => {
            expect(sphere.geometry.dispose).not.toHaveBeenCalled();
            expect(sphere.material.dispose).not.toHaveBeenCalled();
        });
        expect(dust.geometry.dispose).not.toHaveBeenCalled();

        // and it still draws
        frames(2500);

        spheres.forEach((sphere, index) => {
            expectBeat(sphere, pulse(2.5, index));
        });

        unmount();

        expect(graph.methods.pauseAnimation).toHaveBeenCalledTimes(1);
        expect(graph.renderer.dispose).toHaveBeenCalledTimes(1);
        expect(graph.renderer.forceContextLoss).toHaveBeenCalledTimes(1);
        spheres.forEach((sphere) => {
            expect(sphere.geometry.dispose).toHaveBeenCalledTimes(1);
            expect(sphere.material.dispose).toHaveBeenCalledTimes(1);
        });
        expect(graph.scene.children).not.toContain(dust);
        expect(dust.geometry.dispose).toHaveBeenCalledTimes(1);
        expect(queued.size).toBe(0);
    });
});
