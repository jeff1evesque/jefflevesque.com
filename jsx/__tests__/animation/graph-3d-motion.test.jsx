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
 *   - the camera moved to its start ONCE, a frame after the layout stops, and
 *     not at all once the reader has taken the camera. The library stops the
 *     layout again after any change it is handed and whenever a push runs
 *     down, and a move made any of those times would take the camera back out
 *     of the reader's hands
 *   - the start: looking at the middle of the graph the way the camera looks
 *     as the last frame drew it, and as close as keeps every sphere and every
 *     point of a loop FIT_MARGIN px inside the canvas, at its size then, at
 *     every angle of the turn. Held to the camera as it would stand at each
 *     angle, worked out here rather than with the view's own sums -- see
 *     leastRoom
 *   - the pointer's push: straight away from the pointer, as far across the
 *     canvas whichever way the graph has turned and however near the camera
 *     has come, sparing the node nearest it; nothing before the camera is
 *     fitted, while a button is held, or until the layout has come to rest;
 *     the layout warmed only while it pushes, and each node drawn back toward
 *     where it rested; a node whose card is kept for a pointer just off its
 *     edge held where it is, until the card goes
 *   - reduced motion: nothing moves, and the graph is laid out before it is
 *     drawn rather than drawn settling
 *   - resizing, which reaches the canvas without laying the graph out again
 *   - letting go: switching to 2D and back a few times must leave no frames,
 *     listeners or WebGL contexts behind, yet StrictMode's rehearsal must not
 *     take the renderer from a view that is still on the page
 */

import React from 'react';
import { render, act, fireEvent } from '@testing-library/react';
import { randomLcg } from 'd3';

import Graph3D, {
    pulse,
    buildGraph,
    sphereRadius,
    startCamera,
    GLOW,
    GLOW_BEAT,
    SWELL,
    DIM_GLOW,
    DIM_NODE,
    SELF_CURVE,
    TURN_SPEED,
    COOLDOWN_TICKS,
    FIT_MARGIN,
    CURVE_SEGMENTS,
    FLY_MS,
    SETTLE_TICKS,
    PUSH_REACH,
    PUSH,
    PUSH_MS,
    PUSH_ALPHA,
    REST_ALPHA,
    RETURN,
    DUST_TURN,
    EDGE_SLACK,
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

//
// the graph the library holds, laid out: each node somewhere of its own, as
// the layout leaves them. The stand-in lays nothing out, and the camera's start
// is worked out from where the nodes are.
//
function layOut(graph) {
    graph.props.graphData.nodes.forEach((node, index) => {
        Object.assign(node, { x: (60 * index) - 50, y: 30 - (45 * index), z: 25 * index });
    });
}

// where the camera starts on the graph the library holds, in the canvas it was handed
const startOf = (graph, size = { width: graph.props.width, height: graph.props.height }) => (
    startCamera(graph.props.graphData, graph.camera, size)
);

// the camera's moves, as the library was asked for them: [position, what it looks at, ms]
const movesOf = (graph) => graph.methods.cameraPosition.mock.calls;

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
    it('lays the graph out before it is drawn, and runs it COOLDOWN_TICKS frames after, however long they take', () => {
        //
        // laid out first, so it opens at its full size rather than drawn small
        // and settling. The frames after are for the pointer's push, which
        // warms the layout. Frames, not time: a tab opened in the background is
        // given no frames, and a limit in time would run out there before a
        // push had moved anything.
        //
        render(<Graph3D data={schema} />);

        const { props } = latestGraph();

        expect(props.warmupTicks).toBe(SETTLE_TICKS);
        expect(props.cooldownTicks).toBe(COOLDOWN_TICKS);
        expect(props.cooldownTime).toBe(Infinity);
    });

    it('fits the camera on the first frame the layout runs, without waiting for it to stop', () => {
        //
        // the graph was laid out before that frame, so there is nothing to
        // wait for: the layout runs on only for the pointer's push
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineTick();
        graph.props.onEngineTick();
        frames(16);
        graph.props.onEngineTick();
        frames(32);
        graph.props.onEngineStop();
        frames(48);

        const start = startOf(graph);

        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
    });

    it('hides the graph until the camera is at its start, and shows it there', () => {
        //
        // the library draws its first frame from where it first puts the
        // camera, well back from the graph, before the start is worked out
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        expect(frameOf().classList.contains('graph-3d-placing')).toBe(true);

        layOut(graph);
        graph.props.onEngineTick();

        expect(frameOf().classList.contains('graph-3d-placing')).toBe(true);

        frames(16);

        expect(movesOf(graph)).toHaveLength(1);
        expect(frameOf().classList.contains('graph-3d-placing')).toBe(false);
    });

    it('hides a new build or day until it is placed in turn', () => {
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineTick();
        frames(16);
        rerender(<Graph3D data={{ ...schema, version: '2' }} />);

        expect(frameOf().classList.contains('graph-3d-placing')).toBe(true);

        layOut(graph);
        graph.props.onEngineTick();
        frames(32);

        expect(frameOf().classList.contains('graph-3d-placing')).toBe(false);
    });

    it('shows the graph as it is once the reader takes the camera before it is placed', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        fireEvent.wheel(frameOf());
        graph.props.onEngineTick();
        frames(16);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        expect(frameOf().classList.contains('graph-3d-placing')).toBe(false);
    });

    it('fits the camera to the graph a frame after it first comes to rest', () => {
        //
        // the library says the layout has stopped before it draws the links
        // where the layout put them, and works a loop's curve out only as it
        // draws it -- see the loop below
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineStop();

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        expect(queued.size).toBe(2);

        frames(1000);

        const start = startOf(graph);

        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);

        // and asks for no frame after that one
        expect(queued.size).toBe(1);
    });

    it('starts the camera looking at the middle of the graph, the way it looks now, at once', () => {
        //
        // the middle of the box around the spheres, each at full swell: the
        // graph turns about the upright line through it. The stand-in's camera
        // looks down its own z, so the start is straight back from the middle
        // along z.
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();
        const radius = (node) => sphereRadius(node.count) * (1 + SWELL);

        layOut(graph);
        graph.props.onEngineStop();
        frames(1000);

        const [[position, center, ms]] = movesOf(graph);
        const { nodes } = graph.props.graphData;

        ['x', 'y', 'z'].forEach((axis) => {
            const low = Math.min(...nodes.map((node) => node[axis] - radius(node)));
            const high = Math.max(...nodes.map((node) => node[axis] + radius(node)));

            expect(center[axis]).toBeCloseTo((low + high) / 2, 9);
        });
        expect(position.x).toBeCloseTo(center.x, 9);
        expect(position.y).toBeCloseTo(center.y, 9);
        expect(position.z).toBeGreaterThan(center.z);
        expect(ms).toBe(0);
    });

    it('keeps the way the camera looks as the last frame drew it, tilted or not', () => {
        //
        // three works a camera's matrix out as it draws, and when asked: here,
        // asked, it finds the camera tilted to look down on the graph -- as a
        // reader may have left it before a new build is fitted
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();
        const tilt = Math.PI / 5;
        const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];

        graph.camera.updateMatrixWorld.mockImplementation(() => {
            graph.camera.matrixWorld = { elements: [1, 0, 0, 0, 0, cos, -sin, 0, 0, sin, cos, 0, 0, 0, 0, 1] };
        });
        layOut(graph);
        graph.props.onEngineStop();
        frames(1000);

        const start = startOf(graph);
        const [[position, center]] = movesOf(graph);
        const back = Math.hypot(position.x - center.x, position.y - center.y, position.z - center.z);

        // straight back from the middle along the tilted camera's own z
        expect(graph.camera.updateMatrixWorld).toHaveBeenCalled();
        expect((position.x - center.x) / back).toBeCloseTo(0, 9);
        expect((position.y - center.y) / back).toBeCloseTo(sin, 9);
        expect((position.z - center.z) / back).toBeCloseTo(cos, 9);
        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
    });

    it('keeps in the frame a loop the library works out only as it draws it', () => {
        //
        // a type linked to itself is drawn as a loop. The library works its
        // curve out only as it draws it, after it has said the layout stopped,
        // so a camera started at once would leave out a loop -- here, one that
        // reaches far above the graph
        //
        const looped = {
            ...schema,
            edge_types: {
                ...schema.edge_types,
                aa: { src_type: 'bls_A', dst_type: 'bls_A', relation: 'r3', origin: 'raw', count: 4 },
            },
        };

        render(<Graph3D data={looped} />);

        const graph = latestGraph();
        const loop = graph.props.graphData.links.find((link) => graph.props.linkCurvature(link) === SELF_CURVE);

        layOut(graph);

        const without = startOf(graph);

        graph.props.onEngineStop();

        // drawn: the loop's curve, worked out
        loop.__curve = {
            getPoints: jest.fn((segments) => Array.from({ length: segments + 1 }, (_, at) => ({
                x: -50,
                y: 30 + (400 * Math.sin((Math.PI * at) / segments)),
                z: 0,
            }))),
        };
        frames(1000);

        const start = startOf(graph);

        expect(loop.__curve.getPoints).toHaveBeenCalledWith(CURVE_SEGMENTS);
        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);

        // the loop is what sets it: the spheres alone would have it closer
        expect(start.center).toEqual(without.center);
        expect(start.position.z).toBeGreaterThan(without.position.z);
    });

    it('leaves the camera where the reader has it when the layout stops again', () => {
        //
        // the library stops it again after any change it is handed -- here, a
        // change of theme -- and whenever a push of the pointer's runs down
        //
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineStop();
        frames(1000);
        graph.props.onEngineStop();
        rerender(<Graph3D data={schema} theme='dark' />);
        graph.props.onEngineStop();
        frames(2000);

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
    });

    it('fits a new build or day once it comes to rest, and once only', () => {
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineStop();
        frames(1000);
        rerender(<Graph3D data={{ ...schema, version: '2' }} />);
        layOut(graph);
        graph.props.onEngineStop();
        frames(2000);
        graph.props.onEngineStop();
        frames(3000);

        const start = startOf(graph);

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(2);
        expect(graph.methods.cameraPosition).toHaveBeenLastCalledWith(start.position, start.center, 0);
    });

    it('drops a fit still waiting for its frame when a new build replaces the graph, and fits the new one', () => {
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        graph.props.onEngineStop();

        const waiting = asked;

        rerender(<Graph3D data={{ ...schema, version: '2' }} />);

        expect(window.cancelAnimationFrame).toHaveBeenCalledWith(waiting);
        expect(queued.has(waiting)).toBe(false);

        frames(1000);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();

        layOut(graph);
        graph.props.onEngineStop();
        frames(2000);

        const start = startOf(graph);

        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
    });

    it('drops a fit still waiting for its frame when the view goes', () => {
        const { unmount } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        graph.props.onEngineStop();

        const waiting = asked;

        unmount();

        expect(window.cancelAnimationFrame).toHaveBeenCalledWith(waiting);
        expect(queued.size).toBe(0);
        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    it('leaves the camera where it is for nodes the layout has not yet placed, and fits the next build', () => {
        //
        // the library can say the layout has stopped a moment before it hands
        // a new graph's nodes to the layout, which places them. A camera moved
        // to a start worked out then would be no number at all, and lost for
        // good: every start after reads the way it looks.
        //
        const { rerender } = render(<Graph3D data={schema} />);
        const graph = latestGraph();

        graph.props.onEngineStop();
        frames(1000);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();

        rerender(<Graph3D data={{ ...schema, version: '2' }} />);
        layOut(graph);
        graph.props.onEngineStop();
        frames(2000);

        const start = startOf(graph);

        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
        expect(Object.values(start.position).every(Number.isFinite)).toBe(true);
    });

    it('leaves the camera where it is for a graph of no nodes', () => {
        //
        // the filters can leave nothing to draw, and there is nothing to start
        // the camera on
        //
        render(<Graph3D data={{ version: '1', node_types: {}, edge_types: {} }} />);

        const graph = latestGraph();

        graph.props.onEngineStop();
        frames(1000);

        expect(graph.props.graphData.nodes).toEqual([]);
        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        expect(frameOf().classList.contains('graph-3d-placing')).toBe(false);
    });

    //
    // the reader has turned the graph, zoomed it, dragged a node or clicked
    // one to fly to it: a fit made after that would take the camera back
    //
    describe('once the reader has taken the camera', () => {
        it('makes no fit after the wheel', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();

            fireEvent.wheel(frameOf());
            graph.props.onEngineStop();

            expect(queued.size).toBe(1);

            frames(1000);

            expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        });

        it('makes no fit after a drag', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();

            point(frameOf(), 300, 200, 1);
            graph.props.onEngineStop();
            frames(1000);

            expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        });

        it('fits all the same for a pointer that only passes over the graph', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();

            layOut(graph);
            point(frameOf(), 300, 200);
            graph.props.onEngineStop();
            frames(1000);

            const start = startOf(graph);

            expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
        });

        it('makes no fit after a node is clicked and the camera flown to it', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();
            const node = Object.assign(nodeOf(graph, 'bls_A'), { x: 30, y: 40, z: 0 });

            act(() => graph.props.onNodeClick(node));
            graph.props.onEngineStop();
            frames(1000);

            // one move, the fly's: to look at the node, over FLY_MS
            expect(movesOf(graph)).toEqual([[expect.any(Object), { x: 30, y: 40, z: 0 }, FLY_MS]]);
        });

        it('drops a fit still waiting for its frame when a node is clicked', () => {
            render(<Graph3D data={schema} />);

            const graph = latestGraph();
            const node = Object.assign(nodeOf(graph, 'bls_A'), { x: 30, y: 40, z: 0 });

            graph.props.onEngineStop();

            const waiting = asked;

            act(() => graph.props.onNodeClick(node));

            expect(queued.has(waiting)).toBe(false);

            frames(1000);

            // one move, the fly's: to look at the node, over FLY_MS
            expect(movesOf(graph)).toEqual([[expect.any(Object), { x: 30, y: 40, z: 0 }, FLY_MS]]);
        });

        it('fits a new build or day all the same', () => {
            const { rerender } = render(<Graph3D data={schema} />);
            const graph = latestGraph();

            fireEvent.wheel(frameOf());
            rerender(<Graph3D data={{ ...schema, version: '2' }} />);
            layOut(graph);
            graph.props.onEngineStop();
            frames(1000);

            const start = startOf(graph);

            expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
        });

        it('makes no fit for a new build or day the reader takes the camera on', () => {
            const { rerender } = render(<Graph3D data={schema} />);
            const graph = latestGraph();

            rerender(<Graph3D data={{ ...schema, version: '2' }} />);
            fireEvent.wheel(frameOf());
            graph.props.onEngineStop();
            frames(1000);

            expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        });

        it('listens for the wheel without holding up the page, and stops once the view has gone', () => {
            const added = jest.spyOn(HTMLElement.prototype, 'addEventListener');
            const removed = jest.spyOn(HTMLElement.prototype, 'removeEventListener');
            const { unmount } = render(<Graph3D data={schema} />);
            const frame = frameOf();

            // the wheel's listeners on the frame, as `spy` saw them
            const wheel = (spy) => spy.mock.calls.filter(([type], at) => (
                type === 'wheel' && spy.mock.contexts[at] === frame
            ));

            expect(wheel(added)).toEqual([['wheel', expect.any(Function), { passive: true }]]);

            const listener = wheel(added)[0][1];

            unmount();

            expect(wheel(removed).map(([, fn]) => fn)).toEqual([listener]);
        });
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
        frames(1000);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    describe('the camera\'s start', () => {
        //
        // the room is measured at ANGLES angles all the way round the turn, and
        // then again about each of the DIPS lowest dips in it that come within DIP
        // px of the least: LOOKS times more, each time five times as finely, about
        // the tightest angle the look before found. That finds the least to well
        // within a billionth of a px.
        //
        const ANGLES = 720;
        const DIP = 1;
        const DIPS = 4;
        const LOOKS = 8;

        // the scene's up, which OrbitControls keeps the camera's up toward
        const UP = { x: 0, y: 1, z: 0 };

        // a frame the size a computer's page draws the graph in
        const FRAME = { width: 1440, height: 900 };

        const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
        const dot = (a, b) => (a.x * b.x) + (a.y * b.y) + (a.z * b.z);
        const cross = (a, b) => ({
            x: (a.y * b.z) - (a.z * b.y),
            y: (a.z * b.x) - (a.x * b.z),
            z: (a.x * b.y) - (a.y * b.x),
        });
        const length = (a) => Math.hypot(a.x, a.y, a.z);
        const unit = (a) => ({ x: a.x / length(a), y: a.y / length(a), z: a.z / length(a) });

        // a node's sphere at the height of its beat
        const swollen = (node) => sphereRadius(node.count) * (1 + SWELL);

        // the way the camera looks: its back, the third column of its matrix
        const backOf = (camera) => {
            const [x, y, z] = camera.matrixWorld.elements.slice(8, 11);

            return { x: x, y: y, z: z };
        };

        //
        // the library's camera, as a reader may have left it: turned `yaw` degrees
        // round the upright line from the way the library's looks -- down its -z
        // -- and tilted to look `pitch` degrees down, or up for a negative pitch,
        // with `fov` degrees from the frame's top to its bottom, three's own 50
        // unless said otherwise. Its matrix is three's rotation about x by -pitch,
        // then about y by yaw, kept column by column as three keeps it: the
        // camera's right, its up and its back, then where it stands.
        //
        function aimed(yaw, pitch, fov = 50) {
            const turn = (yaw * Math.PI) / 180;
            const tilt = (pitch * Math.PI) / 180;
            const right = [Math.cos(turn), 0, -Math.sin(turn)];
            const up = [-Math.sin(tilt) * Math.sin(turn), Math.cos(tilt), -Math.sin(tilt) * Math.cos(turn)];
            const back = [Math.cos(tilt) * Math.sin(turn), Math.sin(tilt), Math.cos(tilt) * Math.cos(turn)];

            return { fov: fov, matrixWorld: { elements: [...right, 0, ...up, 0, ...back, 0, 0, 0, 0, 1] } };
        }

        //
        // the library's loop for a type to itself, stood in for: three's cubic
        // from the node's middle out along its y and its x, SELF_CURVE * 70 out --
        // three-forcegraph's own reach for a loop -- and back. Like three's, its
        // getPoints(n) hands back n + 1 points from one end to the other;
        // `pointsOf` hands back the same to the suite, without counting as a call.
        //
        function loopAt(node) {
            const out = SELF_CURVE * 70;
            const along = (t) => ({
                x: node.x + (3 * (1 - t) * t * t * out),
                y: node.y + (3 * (1 - t) * (1 - t) * t * out),
                z: node.z,
            });
            const pointsOf = (n) => Array.from({ length: n + 1 }, (_, at) => along(at / n));

            return { getPoints: jest.fn(pointsOf), pointsOf: pointsOf };
        }

        // the points the library draws each curved link through
        const curvesOf = (graph) => graph.links.flatMap((link) => (
            link.__curve ? link.__curve.pointsOf(CURVE_SEGMENTS) : []
        ));

        //
        // how far a ball reaches out from the middle of the frame along one of
        // its axes, as the least and the most slope -- how far out along the axis
        // for each unit in front of the camera -- of the two planes through the
        // camera that hold the frame's other axis and just touch the ball. `side`
        // is how far out along the axis its middle is, `depth` how far in front
        // of the camera, and `r` its radius, 0 for a point. A ball that reaches
        // back to the camera's own plane reaches every edge.
        //
        function reach(side, depth, r) {
            if (depth <= r) {
                return [-Infinity, Infinity];
            }

            const near = (depth * depth) - (r * r);
            const spread = r * Math.sqrt((side * side) + near);

            return [((side * depth) - spread) / near, ((side * depth) + spread) / near];
        }

        //
        // what the camera is to keep inside the frame: each node's sphere at the
        // height of its beat, and each of `points`, a ball of no size
        //
        const thingsOf = (nodes, points) => [
            ...nodes.map((node) => ({ at: node, r: swollen(node), thing: node })),
            ...points.map((at) => ({ at: at, r: 0, thing: at })),
        ];

        //
        // how many px of the frame one unit of slope is: three's field of view
        // runs from the frame's top to its bottom
        //
        const focalOf = (frame, camera) => (frame.height / 2) / Math.tan((camera.fov * Math.PI) / 360);

        //
        // the room, in px, between the frame's edges and whatever comes nearest
        // one, with the camera turned `turn` radians round from `start`: about the
        // upright line through the middle, at the same distance and height, and
        // looking at the middle as OrbitControls has it look -- its right level,
        // and its up as near the scene's as its tilt allows. Returns the room,
        // what it is for, which edge, and the angle.
        //
        function roomAt(turn, start, things, frame, focal) {
            const { position, center } = start;
            const out = minus(position, center);
            const eye = {
                x: center.x + (out.x * Math.cos(turn)) + (out.z * Math.sin(turn)),
                y: position.y,
                z: center.z - (out.x * Math.sin(turn)) + (out.z * Math.cos(turn)),
            };
            const back = unit(minus(eye, center));
            const right = unit(cross(UP, back));
            const up = cross(back, right);
            let least = { room: Infinity, thing: null, edge: null, turn: turn };

            things.forEach(({ at, r, thing }) => {
                const from = minus(at, eye);
                const depth = -dot(from, back);
                const [leftmost, rightmost] = reach(dot(from, right), depth, r);
                const [lowest, highest] = reach(dot(from, up), depth, r);
                const keep = (edge, room) => {
                    if (room < least.room) {
                        least = { room: room, thing: thing, edge: edge, turn: turn };
                    }
                };

                keep('left', (frame.width / 2) + (leftmost * focal));
                keep('right', (frame.width / 2) - (rightmost * focal));
                keep('bottom', (frame.height / 2) + (lowest * focal));
                keep('top', (frame.height / 2) - (highest * focal));
            });

            return least;
        }

        //
        // the least room, in px, between the frame's edges and anything the camera
        // is to keep inside them -- see thingsOf -- at any angle of the turn.
        // Worked out with the camera standing where the turn takes it, as it would
        // see them there, rather than with the view's own sums. Returns the room,
        // what it is for, which edge and the angle -- and, as `unturned`, the
        // least room at the start itself, before the graph has turned at all.
        //
        function leastRoom(start, nodes, points, frame, camera) {
            const things = thingsOf(nodes, points);
            const focal = focalOf(frame, camera);
            const room = (turn) => roomAt(turn, start, things, frame, focal);
            const step = (2 * Math.PI) / ANGLES;
            const round = Array.from({ length: ANGLES }, (_, at) => room(at * step));
            const lowest = Math.min(...round.map((here) => here.room));
            const dips = round
                .filter((here, at) => (
                    here.room <= lowest + DIP
                    && here.room <= round[(at + ANGLES - 1) % ANGLES].room
                    && here.room <= round[(at + 1) % ANGLES].room
                ))
                .sort((a, b) => a.room - b.room)
                .slice(0, DIPS);
            const least = dips
                .map((dip) => {
                    let best = dip;

                    for (let look = 1; look <= LOOKS; look += 1) {
                        const apart = step / (5 ** look);
                        const about = best.turn;

                        for (let at = -5; at <= 5; at += 1) {
                            const there = room(about + (at * apart));

                            if (there.room < best.room) {
                                best = there;
                            }
                        }
                    }

                    return best;
                })
                .reduce((a, b) => (b.room < a.room ? b : a));

            return { ...least, unturned: round[0].room };
        }

        // the start brought `share` of the way in toward the middle it looks at
        function nearer(start, share) {
            const { position, center } = start;

            return {
                position: {
                    x: center.x + ((position.x - center.x) * (1 - share)),
                    y: center.y + ((position.y - center.y) * (1 - share)),
                    z: center.z + ((position.z - center.z) * (1 - share)),
                },
                center: center,
            };
        }

        // how far the start stands from the middle it looks at
        const standoff = (start) => length(minus(start.position, start.center));

        //
        // where the camera starts for `graph`, the least room that leaves, and
        // the room a camera a hundredth of the way closer would leave at the
        // angle where the start leaves the least
        //
        function measured(graph, camera, frame) {
            const start = startCamera(graph, camera, frame);
            const points = curvesOf(graph);
            const least = leastRoom(start, graph.nodes, points, frame, camera);
            const things = thingsOf(graph.nodes, points);

            return {
                start: start,
                points: points,
                least: least,
                closer: roomAt(least.turn, nearer(start, 0.01), things, frame, focalOf(frame, camera)).room,
            };
        }

        //
        // held to the start: FIT_MARGIN px of room at the tightest angle of the
        // turn, and never less -- and less than that, there, for a camera a
        // hundredth of the way closer
        //
        function expectClosest(graph, camera, frame) {
            const fit = measured(graph, camera, frame);

            expect(fit.least.room).toBeGreaterThanOrEqual(FIT_MARGIN - 1e-9);
            expect(fit.least.room).toBeCloseTo(FIT_MARGIN, 6);
            expect(fit.closer).toBeLessThan(FIT_MARGIN);

            return fit;
        }

        //
        // the rest of a graph, gathered about the scene's middle, for a node far
        // out from it to be added to
        //
        const rest = [
            { count: 120, x: 0, y: 0, z: 0 },
            { count: 3000, x: -20, y: 15, z: 10 },
            { count: 40, x: 25, y: -20, z: -15 },
            { count: 800, x: 5, y: 25, z: 20 },
        ];

        //
        // a graph as tall as it is wide and deep: a node at the middle, and one 60
        // out along each way
        //
        const ball = {
            nodes: [[0, 0, 0], [60, 0, 0], [-60, 0, 0], [0, 60, 0], [0, -60, 0], [0, 0, 60], [0, 0, -60]]
                .map(([x, y, z]) => ({ count: 100, x: x, y: y, z: z })),
            links: [],
        };

        //
        // three types, the third related to itself, as a build's schema carries
        // them
        //
        const looped = {
            version: '1',
            node_types: {
                bls_A: { count: 200, source_type_uri: 'https://example.com/ontology/bls/A' },
                bls_B: { count: 4000, source_type_uri: 'https://example.com/ontology/bls/B' },
                sec_C: { count: 30, source_type_uri: 'https://example.com/ontology/sec/C' },
            },
            edge_types: {
                ab: { src_type: 'bls_A', dst_type: 'bls_B', relation: 'r1', origin: 'raw', count: 10 },
                bc: { src_type: 'bls_B', dst_type: 'sec_C', relation: 'r2', origin: 'enrichment', count: 2 },
                cc: { src_type: 'sec_C', dst_type: 'sec_C', relation: 'r3', origin: 'raw', count: 5 },
            },
        };

        //
        // a seeded run of graphs, each with a frame and a camera: one node to
        // eighteen, of one to ten million each, spread through a box 40 to 600
        // across, with now and then one two to four times as far out; a loop on
        // about one in five, and a straight link; frames from a phone's to a
        // large screen's; and cameras turned any way round, level or tilted as
        // much as 70 degrees down or up, mostly at three's own field of view
        //
        function seeded(count) {
            const random = randomLcg(358);
            const between = (low, high) => low + (random() * (high - low));

            return Array.from({ length: count }, () => {
                const spread = between(20, 300);
                const nodes = Array.from({ length: 1 + Math.floor(random() * 18) }, () => {
                    const out = random() < 0.15 ? between(2, 4) : 1;

                    return {
                        count: Math.round(10 ** between(0, 7)),
                        x: between(-spread, spread) * out,
                        y: between(-spread, spread) * out,
                        z: between(-spread, spread) * out,
                    };
                });
                const links = [
                    { source: nodes[0], target: nodes[nodes.length - 1], __curve: null },
                    ...nodes
                        .filter(() => random() < 0.2)
                        .map((node) => ({ source: node, target: node, __curve: loopAt(node) })),
                ];
                const aim = {
                    yaw: between(-180, 180),
                    pitch: random() < 0.4 ? 0 : between(-70, 70),
                    fov: random() < 0.7 ? 50 : between(30, 75),
                };

                return {
                    graph: { nodes: nodes, links: links },
                    frame: { width: Math.round(between(320, 2560)), height: Math.round(between(240, 1440)) },
                    aim: aim,
                    camera: aimed(aim.yaw, aim.pitch, aim.fov),
                };
            });
        }

        it('is null for a graph of no nodes, or of nodes the layout has not yet placed', () => {
            expect(startCamera({ nodes: [], links: [] }, aimed(0, 0), FRAME)).toBeNull();

            // as a day with no build reads
            expect(startCamera(buildGraph(null), aimed(0, 0), FRAME)).toBeNull();

            // as buildGraph hands a build's nodes to the library, before the layout has placed them
            expect(startCamera(buildGraph(looped), aimed(0, 0), FRAME)).toBeNull();
        });

        it('keeps a node far out to the side FIT_MARGIN px inside the frame, and no closer will do', () => {
            //
            // the turn swings it round toward the camera and out to the frame's
            // sides, and part of the way round from the side, where it is nearer
            // the camera, is where it comes closest to an edge. It reaches further
            // from the upright line the graph turns about than any other node: as
            // far out along x as the node at the box's other end -- the box's
            // middle is halfway between them -- and a little off the line in z
            // besides.
            //
            const side = { count: 5000, x: 320, y: -10, z: 40 };
            const { least } = expectClosest({ nodes: [...rest, side], links: [] }, aimed(0, 0), FRAME);

            expect(least.thing).toBe(side);
            expect(['left', 'right']).toContain(least.edge);

            //
            // and the start stands back for where the turn will take it. Before
            // the graph has turned, the node has more than 50 px of room past
            // FIT_MARGIN: a camera fitted to the graph only as it stands would
            // come in closer, and the turn would then carry the node over the
            // margin.
            //
            expect(least.unturned).toBeGreaterThan(FIT_MARGIN + 50);
        });

        it('keeps a node far above the rest FIT_MARGIN px below the top of the frame, and no closer will do', () => {
            const high = { count: 20000, x: 30, y: 300, z: -10 };
            const { least } = expectClosest({ nodes: [...rest, high], links: [] }, aimed(0, 0), FRAME);

            expect(least.thing).toBe(high);
            expect(least.edge).toBe('top');
        });

        it('keeps a node far out toward the camera FIT_MARGIN px inside the frame as the turn swings it out to the side', () => {
            //
            // at the start it stands right in front of the middle, nowhere near an
            // edge: the frame's sides come for it only as the graph turns
            //
            const toward = { count: 5000, x: 50, y: -5, z: 320 };
            const { least } = expectClosest({ nodes: [...rest, toward], links: [] }, aimed(0, 0), FRAME);

            expect(least.thing).toBe(toward);
            expect(['left', 'right']).toContain(least.edge);
            expect(least.unturned).toBeGreaterThan(FIT_MARGIN + 250);
        });

        it('stands back for a loop that reaches past every node, as the library draws it in CURVE_SEGMENTS segments', () => {
            //
            // the graph as buildGraph hands it to the library, which lays the
            // nodes out, draws each link between two types as a straight line
            // with no curve, and the loop as a curve through CURVE_SEGMENTS + 1
            // points. The loop reaches about 25 out past its node's middle, and
            // further from the line the graph turns about than any node does.
            //
            const camera = aimed(0, 0);
            const graph = buildGraph(looped);
            const places = {
                bls_A: { x: -70, y: 20, z: 15 },
                bls_B: { x: 0, y: -15, z: -20 },
                sec_C: { x: 80, y: 10, z: 5 },
            };

            graph.nodes.forEach((node) => Object.assign(node, places[node.id]));
            graph.links.forEach((link) => {
                const self = link.source === link.target;

                link.__curve = self ? loopAt(graph.nodes.find((node) => node.id === link.source)) : null;
            });

            const loop = graph.links.find((link) => link.__curve).__curve;
            const fit = expectClosest(graph, camera, FRAME);

            expect(loop.getPoints).toHaveBeenCalledTimes(1);
            expect(loop.getPoints).toHaveBeenCalledWith(CURVE_SEGMENTS);
            expect(fit.points).toHaveLength(CURVE_SEGMENTS + 1);

            // held by a point of the loop, with a hundred px to spare around every node
            expect(fit.points).toContain(fit.least.thing);
            expect(leastRoom(fit.start, graph.nodes, [], FRAME, camera).room).toBeGreaterThan(FIT_MARGIN + 100);

            // so without it the camera would stand closer, looking at the same middle
            const unlooped = startCamera({ nodes: graph.nodes, links: [] }, camera, FRAME);

            expect(unlooped.center).toEqual(fit.start.center);
            expect(standoff(unlooped)).toBeLessThan(standoff(fit.start));
        });

        it('adds nothing for a link the library draws straight', () => {
            //
            // a straight line between two points that stay inside the frame stays
            // inside it. buildGraph hands such a link to the library with no
            // curve, and the library leaves its curve null.
            //
            const graph = buildGraph(looped);

            graph.nodes.forEach((node, index) => Object.assign(node, { x: 90 * index, y: -30 * index, z: 20 }));

            const straight = graph.links.filter((link) => link.source !== link.target);
            const alone = startCamera({ nodes: graph.nodes, links: [] }, aimed(0, 0), FRAME);

            expect(straight.length).toBe(2);
            expect(straight.every((link) => !('__curve' in link))).toBe(true);
            expect(startCamera({ nodes: graph.nodes, links: straight }, aimed(0, 0), FRAME)).toEqual(alone);

            straight.forEach((link) => {
                link.__curve = null;
            });

            expect(startCamera({ nodes: graph.nodes, links: straight }, aimed(0, 0), FRAME)).toEqual(alone);
        });

        it('holds a graph as tall as it is wide by its top and bottom in a frame wider than it is tall', () => {
            const { least } = expectClosest(ball, aimed(0, 0), { width: 1600, height: 500 });

            expect(['top', 'bottom']).toContain(least.edge);
            expect([ball.nodes[3], ball.nodes[4]]).toContain(least.thing);
        });

        it('holds a graph as tall as it is wide by its sides in a frame taller than it is wide', () => {
            const { least } = expectClosest(ball, aimed(0, 0), { width: 500, height: 1200 });

            expect(['left', 'right']).toContain(least.edge);
            expect([ball.nodes[1], ball.nodes[2], ball.nodes[5], ball.nodes[6]]).toContain(least.thing);
        });

        it('turns about the middle of the box around every sphere at full swell', () => {
            //
            // a large sphere at one end of the graph and a small one at the other:
            // the middle is neither the middle of the nodes' own middles nor that
            // of the box around the spheres at rest
            //
            const nodes = [
                { count: 1, x: -100, y: -40, z: 10 },
                { count: 1000000, x: 120, y: 30, z: -60 },
                { count: 1000, x: 10, y: 90, z: 50 },
            ];
            const start = startCamera({ nodes: nodes, links: [] }, aimed(0, 0), FRAME);
            const middle = (radius, axis) => (
                Math.min(...nodes.map((node) => node[axis] - radius(node)))
                + Math.max(...nodes.map((node) => node[axis] + radius(node)))
            ) / 2;

            ['x', 'y', 'z'].forEach((axis) => {
                expect(start.center[axis]).toBeCloseTo(middle(swollen, axis), 9);
            });

            expect(start.center.x).not.toBeCloseTo(middle((node) => sphereRadius(node.count), 'x'), 3);
            expect(start.center.x).not.toBeCloseTo(middle(() => 0, 'x'), 3);
        });

        it('looks at the middle along the line the camera looks along now, wherever the camera stands', () => {
            const graph = { nodes: [...rest, { count: 5000, x: 320, y: -10, z: 40 }], links: [] };
            const level = startCamera(graph, aimed(0, 0), FRAME);

            [[0, 0], [40, 0], [-120, 25], [75, -35], [180, 60]].forEach(([yaw, pitch]) => {
                const camera = aimed(yaw, pitch);
                const back = backOf(camera);
                const start = startCamera(graph, camera, FRAME);
                const out = minus(start.position, start.center);

                expect(start.center).toEqual(level.center);
                expect(out.x / length(out)).toBeCloseTo(back.x, 9);
                expect(out.y / length(out)).toBeCloseTo(back.y, 9);
                expect(out.z / length(out)).toBeCloseTo(back.z, 9);

                // where the camera stands now is not asked
                const elsewhere = {
                    fov: camera.fov,
                    matrixWorld: { elements: [...camera.matrixWorld.elements.slice(0, 12), 400, -250, 900, 1] },
                };

                expect(startCamera(graph, elsewhere, FRAME)).toEqual(start);
            });
        });

        it('keeps a camera a reader has tilted to look down at the graph tilted, as close as the turn allows', () => {
            //
            // a reader who turned the graph to look down on it before a new build
            // came: three's rotation about x by -30 degrees, set in the camera's
            // matrix column by column
            //
            const tilt = -Math.PI / 6;
            const camera = {
                fov: 50,
                matrixWorld: {
                    elements: [
                        1, 0, 0, 0,
                        0, Math.cos(tilt), Math.sin(tilt), 0,
                        0, -Math.sin(tilt), Math.cos(tilt), 0,
                        0, 0, 0, 1,
                    ],
                },
            };
            const graph = {
                nodes: [
                    ...rest,
                    { count: 5000, x: 320, y: -10, z: 40 },
                    { count: 20000, x: 30, y: 300, z: -10 },
                    { count: 5000, x: 50, y: -5, z: 320 },
                ],
                links: [],
            };
            const { start } = expectClosest(graph, camera, FRAME);
            const out = minus(start.position, start.center);

            // above the middle, looking down on it at 30 degrees, from out along z
            expect(out.x / length(out)).toBeCloseTo(0, 9);
            expect(out.y / length(out)).toBeCloseTo(Math.sin(Math.PI / 6), 9);
            expect(out.z / length(out)).toBeCloseTo(Math.cos(Math.PI / 6), 9);
        });

        it('holds for every graph, frame and camera of a seeded run', () => {
            //
            // each must start FIT_MARGIN px from an edge at the tightest angle of
            // the turn, and never nearer; a hundredth of the way closer must come
            // nearer; and the camera must look at the middle of the box around
            // the spheres at full swell, along the line it looked along
            //
            const misses = [];

            seeded(40).forEach(({ graph, frame, aim, camera }, index) => {
                const fit = measured(graph, camera, frame);
                const out = minus(fit.start.position, fit.start.center);
                const back = backOf(camera);
                const turned = ['x', 'y', 'z'].some((axis) => (
                    Math.abs((out[axis] / length(out)) - back[axis]) > 1e-9
                ));
                const moved = ['x', 'y', 'z'].some((axis) => {
                    const low = Math.min(...graph.nodes.map((node) => node[axis] - swollen(node)));
                    const high = Math.max(...graph.nodes.map((node) => node[axis] + swollen(node)));

                    return Math.abs(fit.start.center[axis] - ((low + high) / 2)) > 1e-9;
                });

                if (Math.abs(fit.least.room - FIT_MARGIN) > 1e-6 || fit.closer >= FIT_MARGIN || turned || moved) {
                    misses.push({
                        index: index,
                        nodes: graph.nodes.length,
                        points: fit.points.length,
                        frame: frame,
                        aim: aim,
                        room: fit.least.room,
                        closer: fit.closer,
                        turned: turned,
                        moved: moved,
                    });
                }
            });

            expect(misses).toEqual([]);
        });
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
        expect(props.cooldownTime).toBe(Infinity);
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

    it('gives the pointer nothing to push, and warms nothing', () => {
        //
        // every node 50 px from the pointer, once the camera is fitted: with
        // motion, all but the nearest would be pushed, and the layout warmed
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        graph.props.graphData.nodes.forEach((node) => {
            Object.assign(node, { x: 30, y: 40, z: 0, vx: 0, vy: 0, vz: 0 });
        });
        graph.props.onEngineStop();
        frames(16);
        point(frameOf(), graph.props.width / 2, graph.props.height / 2);

        expect(graph.methods.d3Force).not.toHaveBeenCalledWith('pointer', expect.any(Function));
        expect(graph.forces.has('pointer')).toBe(false);
        expect(graph.layout.d3AlphaTarget).not.toHaveBeenCalled();
        expect(graph.layout.resetCountdown).not.toHaveBeenCalled();
    });

    it('fits the camera a frame after the graph is laid out, at once rather than flying it there', () => {
        //
        // the library lays a still graph out before its first frame, and stops
        // it on that frame -- before it has drawn a link, and worked out a
        // loop's curve. Fitted then, the camera would leave every loop out.
        //
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        layOut(graph);
        graph.props.onEngineStop();

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();

        frames(16);

        const start = startOf(graph);

        expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
    });

    it('still leaves the camera to a reader who takes it', () => {
        render(<Graph3D data={schema} />);

        const graph = latestGraph();

        fireEvent.wheel(frameOf());
        graph.props.onEngineStop();
        frames(16);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    //
    // the library stopping a new layout before React has run the view's
    // passive effects: kapsule hands it the graph during the render, lays it
    // out a millisecond later, and stops a still graph on the next frame
    //
    function StopsOnCommit({ data }) {
        React.useLayoutEffect(() => {
            latestGraph().props.onEngineStop();
        }, [data]);

        return null;
    }

    it('fits a new build that the library lays out before the view has let go of the last', () => {
        const { rerender } = render(
            <>
                <Graph3D data={schema} />
                <StopsOnCommit data={schema} />
            </>
        );
        const graph = latestGraph();

        layOut(graph);
        frames(16);

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);

        const next = { ...schema, version: '2' };

        rerender(
            <>
                <Graph3D data={next} />
                <StopsOnCommit data={next} />
            </>
        );
        layOut(graph);
        frames(32);

        const start = startOf(graph);

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(2);
        expect(graph.methods.cameraPosition).toHaveBeenLastCalledWith(start.position, start.center, 0);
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
            expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
        });

        it('starts the camera for the frame\'s size as it is when the graph comes to rest', () => {
            //
            // the camera's start is worked out a frame after the layout stops,
            // and the frame can have changed size since the view was drawn
            //
            render(<Graph3D data={schema} />);

            const graph = latestGraph();
            const first = { width: graph.props.width, height: graph.props.height };

            layOut(graph);
            lay(frameOf(), 880, 420);
            act(() => observers[0].callback());
            graph.props.onEngineStop();
            frames(1000);

            const start = startOf(graph, { width: 880, height: 420 });

            expect(movesOf(graph)).toEqual([[start.position, start.center, 0]]);
            expect(start.position).not.toEqual(startOf(graph, first).position);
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

    // the page's clock as the pointer first moves, in ms
    const START = 5000;

    //
    // the layout's alpha as the library stops it, COOLDOWN_TICKS ticks of d3's
    // decay from 1: a layout come to rest
    //
    const SETTLED = (1 - 0.0228) ** COOLDOWN_TICKS;

    // where a node a case does not place is drawn: out of reach, whichever way the camera looks
    const FAR = { x: 400, y: 0, z: 400 };

    // 20 px below the pointer: where a case puts the node in reach nearest it, the one it spares
    const NEAREST = { x: 0, y: -20, z: 0 };

    // five types, so a case has a node to spare beside those it pushes
    const crowd = {
        version: '1',
        node_types: {
            ...schema.node_types,
            sec_D: { count: 10, source_type_uri: uri('sec/D') },
            sec_E: { count: 10, source_type_uri: uri('sec/E') },
        },
        edge_types: schema.edge_types,
    };

    // each of `nodes` where `at` puts it, by id, and every other one far from the pointer, all at rest
    function place(nodes, at) {
        nodes.forEach((node) => {
            Object.assign(node, FAR, { vx: 0, vy: 0, vz: 0 }, at[node.id]);
        });
    }

    //
    // the view of `crowd`, its frame placed on the page and the page's clock
    // held at START, with its nodes placed by `at`. The stand-in draws the
    // scene's middle at the canvas's, a unit to a px and up the screen as y
    // grows, as a camera looking down z does: so a node at x and y is drawn x
    // px right of the canvas's middle and y px above it.
    //
    function pushing(at = {}) {
        const view = render(<Graph3D data={crowd} />);
        const graph = latestGraph();
        const frame = frameOf();
        const now = jest.spyOn(performance, 'now').mockReturnValue(START);

        frame.getBoundingClientRect = () => ({ left: LEFT, top: TOP });
        place(graph.props.graphData.nodes, at);

        return {
            ...view,
            graph: graph,
            frame: frame,
            layout: graph.layout,
            now: now,
            node: (id) => nodeOf(graph, id),
            // the camera fitted to the graph, as the layout stops
            fit: () => {
                graph.props.onEngineStop();
                frames(16);
            },
            // the pointer moved `right` px right of the canvas's middle and `down` px below it
            over: ({ right = 0, down = 0, buttons = 0 } = {}) => point(
                frame,
                LEFT + (graph.props.width / 2) + right,
                TOP + (graph.props.height / 2) + down,
                buttons
            ),
            // a tick of the layout, at `alpha`
            tick: (alpha = SETTLED) => graph.forces.get('pointer')(alpha),
        };
    }

    // the same, with the camera fitted and the layout come to rest
    function settled(at) {
        const view = pushing(at);

        view.fit();
        view.tick();

        return view;
    }

    // how hard a node `away` px from the pointer is pushed, in px a tick
    const strength = (away) => PUSH * (1 - (away / PUSH_REACH));

    //
    // `node` pushed straight away from the pointer, from `dx` px right of it
    // and `dy` px below it, and as hard as a node that far away is: `strength`
    // px of the canvas, where a unit of the scene is drawn `scale` px
    //
    function expectPush(node, dx, dy, scale = 1) {
        const away = Math.hypot(dx, dy);
        const units = strength(away) / scale;

        expect(node.vx).toBeCloseTo((dx / away) * units, 12);
        expect(node.vy).toBeCloseTo((-dy / away) * units, 12);
        expect(node.vz).toBe(0);
    }

    // `node` given no push and no pull
    function expectLeftAlone(node) {
        expect(node).toMatchObject({ vx: 0, vy: 0, vz: 0 });
    }

    it('is a force of the layout\'s own', () => {
        const { graph } = pushing();

        expect(graph.methods.d3Force).toHaveBeenCalledWith('pointer', expect.any(Function));
        expect(graph.forces.get('pointer')).toEqual(expect.any(Function));
    });

    it('pushes nothing, and warms nothing, before the pointer has moved over the frame', () => {
        const { layout, node, tick } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        tick();

        expectLeftAlone(node('bls_A'));
        expectLeftAlone(node('sec_D'));
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
    });

    it('spares the node in its reach nearest the pointer, and pushes the rest, however near', () => {
        //
        // the nearest is the one a pointer gliding onto a node is reaching for:
        // pushed, it would slip ahead of the pointer, out from under it. sec_D
        // is 20 px below the pointer, sec_E 21 px above it, and bls_A 50 px away.
        //
        const { node, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            sec_D: NEAREST,
            sec_E: { x: 0, y: 21, z: 0 },
        });

        over();
        tick();

        expectLeftAlone(node('sec_D'));
        expectPush(node('sec_E'), 0, -21);
        expectPush(node('bls_A'), 30, -40);
    });

    it('spares whichever node is nearest the pointer as it moves', () => {
        // bls_A is 30 px left of the canvas's middle, and sec_E 30 px right of it
        const { node, over, tick } = settled({
            bls_A: { x: -30, y: 0, z: 0 },
            sec_E: { x: 30, y: 0, z: 0 },
        });

        over({ right: -10 });
        tick();

        expectLeftAlone(node('bls_A'));
        expectPush(node('sec_E'), 40, 0);

        Object.assign(node('sec_E'), { vx: 0, vy: 0, vz: 0 });
        over({ right: 10 });
        tick();

        expectPush(node('bls_A'), -40, 0);
        expectLeftAlone(node('sec_E'));
    });

    it('pushes nothing, and warms nothing, with only one node in its reach', () => {
        const { layout, node, over, tick } = settled({ bls_A: { x: 30, y: 40, z: 0 } });

        over();
        tick();

        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
        expect(layout.resetCountdown).not.toHaveBeenCalled();
    });

    it('pushes a node straight away from the pointer, less the further it is, and none beyond its reach', () => {
        //
        // bls_A is drawn 30 px right of the pointer and 40 px above it, 50 px
        // away; bls_B 60 px left of it and 80 px below, 100 px away; sec_C at
        // the edge of the pointer's reach, and sec_E a px beyond it
        //
        const { node, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 7 },
            bls_B: { x: -60, y: -80, z: 0 },
            sec_C: { x: PUSH_REACH, y: 0, z: 0 },
            sec_D: NEAREST,
            sec_E: { x: 0, y: -(PUSH_REACH + 1), z: 0 },
        });
        const speed = (id) => Math.hypot(node(id).vx, node(id).vy);

        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
        expectPush(node('bls_B'), -60, 80);
        expect(speed('bls_B')).toBeLessThan(speed('bls_A'));
        expectLeftAlone(node('sec_C'));
        expectLeftAlone(node('sec_E'));
    });

    it('pushes as far across the canvas however near the camera has come', () => {
        //
        // the camera flown in, to 2 px a unit. bls_A, at 15 and 20, is drawn
        // where it was at 30 and 40, and is pushed half as far in the scene --
        // as far on the canvas. bls_B, 3/4 of its sphere's radius from the
        // middle, is drawn 1.5 radii from the pointer; but its sphere is drawn
        // twice as large too, so the pointer is over it, and sec_D, 20 px below
        // the pointer, is the nearest in reach.
        //
        const rim = sphereRadius(1000) * (1 + SWELL);
        const { graph, node, over, tick } = settled({
            bls_A: { x: 15, y: 20, z: 0 },
            bls_B: { x: 0.75 * rim, y: 0, z: 0 },
            sec_D: { x: 0, y: -10, z: 0 },
        });
        const { width, height } = graph.props;

        graph.methods.graph2ScreenCoords.mockImplementation((x, y) => ({
            x: (width / 2) + (2 * x),
            y: (height / 2) - (2 * y),
        }));

        over();
        tick();

        expectPush(node('bls_A'), 30, -40, 2);
        expectLeftAlone(node('bls_B'));
        expectLeftAlone(node('sec_D'));
    });

    it('pushes across the screen whichever way the graph has turned, as it turns', () => {
        //
        // the graph turns a quarter about y between the pointer's move and the
        // layout's tick: the camera's right is then -z, its up still y, and it
        // looks along -x. bls_A is then drawn 30 px right of the pointer and
        // 40 px above it, so it is pushed along -z and y, and not at all
        // toward the camera or away from it.
        //
        const { graph, node, over, tick } = settled({ bls_A: { x: 9, y: 40, z: -30 }, sec_D: NEAREST });
        const { width, height } = graph.props;
        const k = strength(50) / 50;

        over();

        graph.camera.matrixWorld.elements = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];
        graph.methods.graph2ScreenCoords.mockImplementation((x, y, z) => ({
            x: (width / 2) - z,
            y: (height / 2) - y,
        }));

        tick();

        expect(node('bls_A').vx).toBe(0);
        expect(node('bls_A').vy).toBeCloseTo(40 * k, 12);
        expect(node('bls_A').vz).toBeCloseTo(-30 * k, 12);
        expectLeftAlone(node('sec_D'));
    });

    it('pushes nothing, and warms nothing, before the camera is first fitted', () => {
        // the layout is still settling until then
        const { layout, node, fit, over, tick } = pushing({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        tick();
        over();
        tick();

        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
        expect(layout.resetCountdown).not.toHaveBeenCalled();

        fit();
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
    });

    it('pushes once the reader has taken the camera, fitted or not', () => {
        const { frame, node, over, tick } = pushing({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        tick();
        fireEvent.wheel(frame);
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
    });

    it('pushes and warms nothing while a button is held, as when a node is dragged or the graph turned', () => {
        const { layout, node, over, tick } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        over({ buttons: 1 });
        tick();

        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();

        // a button pressed as it pushes stops it at once, and lets the layout cool
        over();
        over({ buttons: 1 });
        tick();

        expectLeftAlone(node('bls_A'));
        expect(layout.alphaTarget).toBe(0);

        // and it pushes again once the button is let go
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
    });

    it('warms nothing, and keeps no rest places, while no node is in its reach', () => {
        const { layout, node, over, tick } = settled({ bls_A: { x: PUSH_REACH + 1, y: 0, z: 0 } });

        over();

        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
        expect(layout.resetCountdown).not.toHaveBeenCalled();

        //
        // brought into reach, each is pushed from where it is then: rest
        // places kept a move sooner would draw them back out
        //
        Object.assign(node('bls_A'), { x: 30, y: 40 });
        Object.assign(node('sec_D'), NEAREST);
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
        expectLeftAlone(node('sec_D'));
    });

    it('never pushes the node pointed at or the pinned one', () => {
        //
        // a pointer resting on a node keeps it, and its card. bls_A and bls_B,
        // pointed at and pinned, are 50 px from the pointer, and sec_D, 20 px
        // away, is the nearest it may push: the one it spares.
        //
        const { graph, layout, node, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            bls_B: { x: -30, y: -40, z: 0 },
            sec_D: NEAREST,
        });

        act(() => graph.props.onNodeHover(node('bls_A')));
        act(() => graph.props.onNodeClick(node('bls_B')));
        over();
        tick();

        // with nothing to push but the one it spares, the layout is not warmed
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
        ['bls_A', 'bls_B', 'sec_D'].forEach((id) => {
            expectLeftAlone(node(id));
        });

        Object.assign(node('sec_E'), { x: 60, y: 0, z: 0 });
        over();
        tick();

        expectPush(node('sec_E'), 60, 0);
        ['bls_A', 'bls_B', 'sec_D'].forEach((id) => {
            expectLeftAlone(node(id));
        });
    });

    it('leaves a node the pointer is over out of its reach, but not one half a px outside it', () => {
        //
        // the library may not have said yet that the pointer is over a node:
        // one the pointer is over is neither pushed nor spared. sec_C is drawn
        // half a px outside its sphere's radius at the height of its beat, so
        // a pointer 1 px below the middle is over it, and one at the middle is not.
        //
        const rim = sphereRadius(1) * (1 + SWELL);
        const { node, over, tick } = settled({
            sec_C: { x: 0, y: -(rim + 0.5), z: 0 },
            sec_D: NEAREST,
            sec_E: { x: 60, y: 0, z: 0 },
        });

        over({ down: 1 });
        tick();

        expectLeftAlone(node('sec_C'));
        expectLeftAlone(node('sec_D'));
        expectPush(node('sec_E'), 60, -1);

        // from the middle, sec_C is in reach, and the nearest
        Object.assign(node('sec_E'), { vx: 0, vy: 0, vz: 0 });
        over();
        tick();

        expectLeftAlone(node('sec_C'));
        expectPush(node('sec_D'), 0, 20);
        expectPush(node('sec_E'), 60, 0);
    });

    it('holds the node pointed at and the pinned one where they were, as the layout moves the rest', () => {
        //
        // the layout keeps the graph's middle where it is by moving every
        // node, so a node only stopped would drift as the push moved the rest
        //
        const { graph, node, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            bls_B: { x: -30, y: -40, z: 0 },
            sec_D: NEAREST,
            sec_E: { x: 60, y: 0, z: 0 },
        });

        act(() => graph.props.onNodeHover(node('bls_A')));
        act(() => graph.props.onNodeClick(node('bls_B')));
        over();
        tick();

        // the layout moves them on
        ['bls_A', 'bls_B'].forEach((id) => {
            Object.assign(node(id), { x: node(id).x + 3, y: node(id).y + 4, z: 5, vx: 1, vy: 2, vz: 3 });
        });
        Object.assign(node('sec_E'), { vx: 0, vy: 0, vz: 0 });
        tick();

        expect(node('bls_A')).toMatchObject({ x: 30, y: 40, z: 0, vx: 0, vy: 0, vz: 0 });
        expect(node('bls_B')).toMatchObject({ x: -30, y: -40, z: 0, vx: 0, vy: 0, vz: 0 });
        expectLeftAlone(node('sec_D'));
        expectPush(node('sec_E'), 60, 0);
    });

    it('lets go of a node no longer pointed at, and holds it again where it is when it is', () => {
        const { graph, node, now, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            sec_D: NEAREST,
            sec_E: { x: 60, y: 0, z: 0 },
        });

        act(() => graph.props.onNodeHover(node('bls_A')));
        over();
        tick();

        //
        // the pointer moves off it, the push runs down, and it is drawn back
        // toward its rest place from wherever the layout has moved it
        //
        act(() => graph.props.onNodeHover(null));
        Object.assign(node('bls_A'), { x: 33, y: 44 });
        now.mockReturnValue(START + PUSH_MS + 1);
        tick();

        expect(node('bls_A')).toMatchObject({ x: 33, y: 44, z: 0 });
        expect(node('bls_A').vx).toBeCloseTo(-3 * RETURN, 12);
        expect(node('bls_A').vy).toBeCloseTo(-4 * RETURN, 12);

        // pointed at again, it is held where it is now
        act(() => graph.props.onNodeHover(node('bls_A')));
        tick();
        Object.assign(node('bls_A'), { x: 35, y: 45 });
        tick();

        expect(node('bls_A')).toMatchObject({ x: 33, y: 44, z: 0, vx: 0, vy: 0, vz: 0 });
    });

    it('warms the layout toward PUSH_ALPHA as it pushes, and starts its countdown again at every move', () => {
        //
        // a force on a layout at rest moves nothing; never alpha 1, which lays
        // the whole graph out afresh. The layout is found among the scene's
        // objects, where the library puts its sky and its lights before it.
        //
        const { graph, layout, over } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        graph.scene.children.unshift({ type: 'Mesh' }, { type: 'AmbientLight' }, { type: 'DirectionalLight' });
        over();

        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA]]);
        expect(layout.resetCountdown).toHaveBeenCalledTimes(1);
        expect(layout.alphaTarget).toBe(PUSH_ALPHA);

        over();

        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA], [PUSH_ALPHA]]);
        expect(layout.resetCountdown).toHaveBeenCalledTimes(2);
        expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
    });

    it('lets the layout cool PUSH_MS after the pointer last moved, and pushes no more', () => {
        const { layout, node, now, over, tick } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        over();
        now.mockReturnValue(START + PUSH_MS);
        tick();

        expectPush(node('bls_A'), 30, -40);
        expect(layout.alphaTarget).toBe(PUSH_ALPHA);

        Object.assign(node('bls_A'), { vx: 0, vy: 0, vz: 0 });
        now.mockReturnValue(START + PUSH_MS + 1);
        tick();
        tick();

        //
        // let fall once, and its countdown not started again: the layout stops
        // COOLDOWN_TICKS after the pointer's last move
        //
        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA], [0]]);
        expect(layout.resetCountdown).toHaveBeenCalledTimes(1);

        // a move starts it again
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
        expect(layout.alphaTarget).toBe(PUSH_ALPHA);
    });

    it('lets the layout cool as the pointer leaves the canvas, and pushes no more', () => {
        const { frame, layout, node, over, tick, unmount } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        over();
        fireEvent(frame, new MouseEvent('pointerleave'));

        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA], [0]]);

        tick();
        unmount();

        // and let fall once only
        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget).toHaveBeenCalledTimes(2);
    });

    it('lets the layout cool as the view goes, and takes its force and its listeners away', () => {
        const added = jest.spyOn(HTMLElement.prototype, 'addEventListener');
        const removed = jest.spyOn(HTMLElement.prototype, 'removeEventListener');
        const { graph, frame, layout, over, unmount } = settled({ bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST });

        // the pointer's listeners on the frame, as `spy` saw them
        const listeners = (spy) => spy.mock.calls
            .filter(([type], at) => type.startsWith('pointer') && spy.mock.contexts[at] === frame)
            .map(([type, listener]) => [type, listener]);

        expect(listeners(added)).toEqual(expect.arrayContaining([
            ['pointermove', expect.any(Function)],
            ['pointerleave', expect.any(Function)],
        ]));

        over();
        unmount();

        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA], [0]]);
        expect(graph.methods.d3Force).toHaveBeenCalledWith('pointer', null);
        expect(graph.forces.has('pointer')).toBe(false);
        expect(listeners(removed)).toEqual(expect.arrayContaining(listeners(added)));
        expect(listeners(removed)).toHaveLength(listeners(added).length);

        // a move over the frame it leaves behind warms nothing
        over();

        expect(layout.d3AlphaTarget).toHaveBeenCalledTimes(2);
    });

    it('leaves the layout\'s alpha alone where it has pushed nothing', () => {
        //
        // the library's own drag sets it too, and is not to be undone by a
        // pointer that only passed by
        //
        const { frame, layout, over, tick, unmount } = settled();

        over();
        tick();
        fireEvent(frame, new MouseEvent('pointerleave'));
        unmount();

        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();
    });

    it('pushes nothing until the layout has come to rest, and then keeps where each node rests', () => {
        // a layout the library has stopped is at rest: its alpha is under REST_ALPHA by then
        expect(SETTLED).toBeLessThan(REST_ALPHA);

        const { layout, node, fit, now, over, tick } = pushing({
            bls_A: { x: 30, y: 40, z: 0 },
            bls_B: { x: 200, y: 0, z: 0 },
            sec_D: NEAREST,
        });

        //
        // still settling: a push now would push the nodes into the shape the
        // layout comes to rest in, and nothing would draw them back
        //
        fit();
        tick(REST_ALPHA);
        over();
        tick(REST_ALPHA);

        expectLeftAlone(node('bls_A'));
        expect(layout.d3AlphaTarget).not.toHaveBeenCalled();

        // at rest, the next move keeps where each node is then, and pushes
        node('bls_B').x = 210;
        tick(SETTLED);
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
        expectLeftAlone(node('bls_B'));
        expect(layout.alphaTarget).toBe(PUSH_ALPHA);

        // each node is drawn back toward where it rests by RETURN of the way a tick
        node('bls_B').x = 220;
        tick();

        expect(node('bls_B').vx).toBeCloseTo(-10 * RETURN, 12);

        // kept once, and not again at every move
        node('bls_B').vx = 0;
        over();
        tick();

        expect(node('bls_B').vx).toBeCloseTo(-10 * RETURN, 12);

        // and a node pushed aside eases back once the pointer has passed
        Object.assign(node('bls_A'), { x: 36, y: 48, vx: 0, vy: 0 });
        now.mockReturnValue(START + PUSH_MS + 1);
        tick();

        expect(node('bls_A').vx).toBeCloseTo(-6 * RETURN, 12);
        expect(node('bls_A').vy).toBeCloseTo(-8 * RETURN, 12);
    });

    it('lets go of the rest places as a node is dragged, and pushes nothing until the layout is at rest again', () => {
        //
        // a dragged node stays where it is put, and the layout settles around
        // it: nothing is drawn back toward where it was, and the node pointed
        // at -- the one dragged -- is not held
        //
        const { graph, layout, node, now, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            bls_B: { x: -30, y: -40, z: 0 },
            sec_D: NEAREST,
        });

        act(() => graph.props.onNodeHover(node('bls_A')));
        over();
        tick();

        // the drag: a button held, bls_A put elsewhere, and bls_B moved by the layout
        over({ buttons: 1 });
        Object.assign(node('bls_A'), { x: 70, y: 10, z: 5 });
        graph.props.onNodeDrag(node('bls_A'), { x: 40, y: -30, z: 5 });
        Object.assign(node('bls_B'), { x: -35, vx: 0, vy: 0, vz: 0 });
        tick(0.3);

        expect(node('bls_A')).toMatchObject({ x: 70, y: 10, z: 5 });
        expectLeftAlone(node('bls_B'));

        // the button let go, the pointer moves on as the layout still runs
        now.mockReturnValue(START + 1000);
        over();
        tick(0.3);

        expectLeftAlone(node('bls_B'));
        expect(layout.d3AlphaTarget.mock.calls).toEqual([[PUSH_ALPHA], [0]]);

        // at rest again, the next move keeps where they are now, and pushes
        tick(SETTLED);
        over();
        tick();

        expect(node('bls_A')).toMatchObject({ x: 70, y: 10, z: 5, vx: 0, vy: 0, vz: 0 });
        expectPush(node('bls_B'), -35, 40);
        expectLeftAlone(node('sec_D'));
    });

    it('pushes nothing after a drag, however soon the pointer moves on', () => {
        const { graph, node, over, tick } = settled({
            bls_A: { x: 30, y: 40, z: 0 },
            bls_B: { x: -30, y: -40, z: 0 },
            sec_D: NEAREST,
        });

        over();
        tick();

        // a flick of bls_A, and the pointer straight on, all within PUSH_MS of the push
        over({ buttons: 1 });
        graph.props.onNodeDrag(node('bls_A'), { x: 0, y: 0, z: 0 });
        tick(0.3);
        over();
        Object.assign(node('bls_B'), { vx: 0, vy: 0, vz: 0 });
        tick(0.3);

        expectLeftAlone(node('bls_B'));
    });

    it('pushes the nodes of a new build once the camera is fitted to it, and not the last one\'s', () => {
        const at = { bls_A: { x: 30, y: 40, z: 0 }, sec_D: NEAREST };
        const { graph, layout, node, fit, over, rerender, tick } = settled(at);
        const last = graph.props.graphData.nodes;
        const was = graph.forces.get('pointer');

        over();
        rerender(<Graph3D data={{ ...crowd, version: '2' }} />);

        const nodes = graph.props.graphData.nodes;

        place([...last, ...nodes], at);

        // the last build's force let go of, and the layout let cool
        expect(graph.forces.get('pointer')).not.toBe(was);
        expect(layout.alphaTarget).toBe(0);

        // nor are the last build's rest places this one's
        tick();

        // the new build is not pushed before the camera is fitted to it
        over();
        tick();

        expect(layout.alphaTarget).toBe(0);
        nodes.forEach(expectLeftAlone);

        fit();
        over();
        tick();

        expectPush(node('bls_A'), 30, -40);
        expectLeftAlone(node('sec_D'));
        last.forEach(expectLeftAlone);
    });

    //
    // a pointer resting at a node's edge, which the library says is on the
    // node and off it by turns: measured, the pointer was 6.4 to 6.8 px from
    // the node's middle, against an edge 6.1 to 6.6 px out. Within EDGE_SLACK
    // px of the edge the card is kept, and the node is still the one pointed
    // at, held where it is -- not pushed out from under the pointer, nor
    // carried off by the turning. Here the pointer rests at the canvas's
    // middle, half EDGE_SLACK off bls_A's edge, with sec_D 20 px below it and
    // sec_E 60 px to its left.
    //
    describe('while a card is kept for a pointer just off its node', () => {
        // bls_A's radius at the height of its beat, in px: a type of 100 nodes
        const rim = sphereRadius(100) * (1 + SWELL);

        // where bls_A is drawn: its edge half EDGE_SLACK right of the canvas's middle
        const JUST_OFF = { x: rim + (EDGE_SLACK / 2), y: 0, z: 0 };

        //
        // the view, with bls_A pointed at, the pointer moved to the canvas's
        // middle, and the library saying the pointer is on no node
        //
        function restingOff() {
            const view = settled({ bls_A: JUST_OFF, sec_D: NEAREST, sec_E: { x: -60, y: 0, z: 0 } });

            act(() => view.graph.props.onNodeHover(view.node('bls_A')));
            view.over();
            act(() => view.graph.props.onNodeHover(null));

            return view;
        }

        it('holds the node where it is, though the library has said the pointer left it', () => {
            //
            // bls_A is in the push's reach and off its sphere as drawn, so only
            // its card keeps it. Held, it is out of the running, and sec_D is
            // the nearest the push may push: the one it spares.
            //
            const { graph, node, tick } = restingOff();

            frames(32);
            tick();

            // the layout moves it on
            Object.assign(node('bls_A'), { x: JUST_OFF.x + 3, y: 4, z: 5, vx: 1, vy: 2, vz: 3 });
            Object.assign(node('sec_E'), { vx: 0, vy: 0, vz: 0 });
            tick();
            frames(48);

            expect(node('bls_A')).toMatchObject({ ...JUST_OFF, vx: 0, vy: 0, vz: 0 });
            expectLeftAlone(node('sec_D'));
            expectPush(node('sec_E'), -60, 0);
            // and the graph holds still
            expect(graph.controls.autoRotate).toBe(false);
        });

        it('lets go of the node once the pointer moves past EDGE_SLACK and a frame has run, and pushes it as any other', () => {
            //
            // 10 px down, the pointer is 11.7 px from bls_A's middle, past
            // EDGE_SLACK off its edge, and 10 px from sec_D's: sec_D is the
            // nearest now, the one it spares, and bls_A is pushed straight away
            // from the pointer
            //
            const { graph, node, over, tick } = restingOff();

            tick();
            over({ down: 10 });
            frames(32);
            Object.assign(node('sec_E'), { vx: 0, vy: 0, vz: 0 });
            tick();

            expectPush(node('bls_A'), JUST_OFF.x, -10);
            expectLeftAlone(node('sec_D'));
            expectPush(node('sec_E'), -60, -10);
            // and the graph turns again
            expect(graph.controls.autoRotate).toBe(true);
        });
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
