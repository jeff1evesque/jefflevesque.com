/**
 * graph-3d-interaction.test.jsx: what a click, the pointer and the legend do to
 * the 3D view, and the card that names a node.
 *
 * The 3D view takes the 2D view's place on a computer, beside the same legend,
 * and a reader who switches from one to the other must find a click, the
 * pointer and the legend doing the same in both. So this suite holds it to the
 * 2D view:
 *
 *   - a click pins a node: it and its neighbors stay lit and the rest dims, as
 *     in 2D -- and the camera flies to it, and the layout's fit never takes it
 *     back. A second click on it lets go, and so does a click on empty space or
 *     on a link, which alone let go of the legend as well
 *   - the legend's namespaces and origins light the nodes and links they light
 *     in 2D, and a pinned node outranks them. One block below draws the 2D view
 *     beside this one and reads both, rather than trusting a list of its own
 *   - pointing at a node names it in the 2D view's card -- the same component
 *     -- set where the node is on the canvas. It dims nothing: the graph turns
 *     under a resting pointer, and lighting whatever passed beneath it would
 *     set the whole graph flickering
 *   - the card follows its node as the graph turns, but not for every fraction
 *     of a pixel, which would render the page on every frame for nothing
 *   - a pointer that leaves the canvas lets go of the node it was on, and the
 *     view hears nothing of what the library goes on finding under the spot it
 *     left until the pointer is back
 *   - a pointer resting at a node's edge keeps one steady card while the
 *     library loses the node and finds it by turns. The card goes once the
 *     pointer is EDGE_SLACK px clear of the edge, and another node, a drag, or
 *     leaving the canvas takes it at once -- another node even in the frame
 *     the view measures the pointer in
 *
 * The library and three.js are stood in for -- see __stubs__/. The stand-in
 * keeps the props it was last handed, so a hover or a click here is the suite
 * calling what the library would, and a link's look is read off the accessors
 * the library would read. A sphere's glow is written by the view's own frames,
 * which run by hand: requestAnimationFrame is replaced by a queue the suite
 * runs at a time it chooses.
 */

import React from 'react';
import { render, act } from '@testing-library/react';

import Graph3D, {
    lighting,
    buildGraph,
    neighborsOf,
    pulse,
    sphereRadius,
    GLOW,
    GLOW_BEAT,
    SWELL,
    DIM_GLOW,
    DIM_NODE,
    LIT_WIDTH,
    DOTS,
    DOTS_PINNED,
    DOT_WIDTH,
    DOT_WIDTH_PINNED,
    FIT_MS,
    FLY_MS,
    FLY_BACK,
    STILL_PX,
    EDGE_SLACK,
} from '../../import/animation/graph-3d.jsx';
import GraphExplorer, {
    shortName,
    CARD_DOCK_WIDTH,
    LINK_REST,
    LINK_LIT,
    LINK_DIM,
} from '../../import/animation/graph-explorer.jsx';
// the stand-in, as jest.config.js maps it in
import { latestGraph } from 'react-force-graph-3d';

const uri = (path) => `https://example.com/ontology/${path}`;

//
// two namespaces of two types each, joined in a row: bls_A - bls_B - sec_C -
// sec_D. A node pinned at either end lights half the graph and dims the other
// half, and the middle link is the one enrichment link among raw ones, so the
// legend's origins and a pin light different links.
//
const schema = {
    version: '1',
    node_types: {
        bls_A: { count: 100, source_type_uri: uri('bls/A') },
        bls_B: { count: 400, source_type_uri: uri('bls/B') },
        sec_C: { count: 1, source_type_uri: uri('sec/C') },
        sec_D: { count: 40, source_type_uri: uri('sec/D') },
    },
    edge_types: {
        ab: { src_type: 'bls_A', dst_type: 'bls_B', relation: 'r1', origin: 'raw', count: 10 },
        bc: { src_type: 'bls_B', dst_type: 'sec_C', relation: 'r2', origin: 'enrichment', count: 2 },
        cd: { src_type: 'sec_C', dst_type: 'sec_D', relation: 'r3', origin: 'raw', count: 4 },
    },
};

const ALL_LIT = { bls_A: 'lit', bls_B: 'lit', sec_C: 'lit', sec_D: 'lit' };

//
// where the layout has put each node. The stand-in lays nothing out -- a node's
// position is the suite's to set -- and projects the scene's middle onto the
// canvas's, a unit a pixel, up the screen as y grows. On the 1024 x 600 canvas
// jsdom gives the view, these are drawn at (212, 100), (612, 250), (762, 360)
// and (362, 520).
//
const AT = {
    bls_A: { x: -300, y: 200, z: 0 },
    bls_B: { x: 100, y: 50, z: -80 },
    sec_C: { x: 250, y: -60, z: 40 },
    sec_D: { x: -150, y: -220, z: 90 },
};

let queued;
let asked;
let shownAt;

beforeEach(() => {
    queued = new Map();
    asked = 0;
    shownAt = null;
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

//
// run every frame asked for, at `ms` on the page's clock -- after `library`,
// in the same act(), if it is given: what the library does from a frame of
// its own. See findInFrame.
//
function frames(ms = 1000, library = () => {}) {
    const due = [...queued.values()];

    queued.clear();
    shownAt = ms;
    act(() => {
        library();
        due.forEach((fn) => fn(ms));
    });
}

// the layout's positions, written onto the nodes as the library writes them
function place(graph) {
    graph.props.graphData.nodes.forEach((n) => Object.assign(n, AT[n.id]));
}

function setUp(props = {}) {
    const utils = render(<Graph3D data={schema} {...props} />);
    const graph = latestGraph();

    place(graph);

    return { ...utils, graph: graph };
}

// a node of the graph the library was handed last, by id
const node = (graph, id) => graph.props.graphData.nodes.find((n) => n.id === id);

//
// what the library calls as the pointer comes onto a node or off every node,
// as a node is clicked, and as empty space is
//
function pointAt(graph, id) {
    act(() => {
        graph.props.onNodeHover(id === null ? null : node(graph, id));
    });
}

//
// the library finding node `id` under the pointer from a frame of its own, as
// it does in a browser, and the view's frames run straight after it, at `ms`
// on the page's clock -- all in one act(). The library's frame runs before
// the view's, and the app renders with createRoot, which renders what the
// library said only once the frame is done: the view's frames still read the
// node shown before. pointAt renders what the library says at once.
//
function findInFrame(graph, id, ms) {
    frames(ms, () => graph.props.onNodeHover(node(graph, id)));
}

function clickOn(graph, id) {
    act(() => {
        graph.props.onNodeClick(node(graph, id));
    });
}

function clickBackground(graph) {
    act(() => {
        graph.props.onBackgroundClick();
    });
}

//
// the pointer leaving the canvas, and moving on it with no button down: to
// (x, y) on the canvas -- which jsdom lays out nowhere, so the canvas's corner
// is the page's -- and by default to a spot well clear of every node. jsdom
// implements no PointerEvent, so each is a MouseEvent of the pointer event's
// type, which carries `buttons` as a pointer event does.
//
function leave() {
    act(() => {
        frame().dispatchEvent(new MouseEvent('pointerleave'));
    });
}

function moveTo(x = 1000, y = 20) {
    act(() => {
        frame().dispatchEvent(new MouseEvent('pointermove', {
            bubbles: true,
            buttons: 0,
            clientX: x,
            clientY: y,
        }));
    });
}

// a sphere as the last frame drew it
const look = (sphere) => ({
    glow: sphere.material.emissiveIntensity,
    opacity: sphere.material.opacity,
    scale: [sphere.scale.x, sphere.scale.y, sphere.scale.z],
});

//
// how a frame at `ms` draws node `index` lit -- whole, and glowing and swollen
// at its beat -- and how it draws any node dimmed: barely glowing, mostly
// see-through, and its own size
//
function litLook(ms, index) {
    const beat = pulse(ms / 1000, index);
    const swell = 1 + (SWELL * beat);

    return { glow: GLOW + (GLOW_BEAT * beat), opacity: 1, scale: [swell, swell, swell] };
}

const DIMMED = { glow: DIM_GLOW, opacity: DIM_NODE, scale: [1, 1, 1] };

const same = (was, want) => was.glow === want.glow
    && was.opacity === want.opacity
    && was.scale.every((s, axis) => s === want.scale[axis]);

//
// each node as the last frame drew it, by id: 'lit', 'dimmed', or -- drawn
// neither way -- the look itself, so a failure says what was there
//
function drawn(graph) {
    const shown = {};

    graph.props.graphData.nodes.forEach((n, index) => {
        const was = look(graph.objects.get(n));

        if (same(was, litLook(shownAt, index))) {
            shown[n.id] = 'lit';
        } else if (same(was, DIMMED)) {
            shown[n.id] = 'dimmed';
        } else {
            shown[n.id] = was;
        }
    });

    return shown;
}

// the opacity a color is drawn at, out of its 'rgba(r, g, b, a)'
const alpha = (color) => Number(color.slice(color.lastIndexOf(',') + 1, -1));

//
// what the library reads off each link -- ab, bc and cd, in that order: the
// opacity of its color, its width, and how many dots it carries
//
const linkOpacities = (graph) => graph.props.graphData.links
    .map((l) => alpha(graph.props.linkColor(l)));
const linkWidths = (graph) => graph.props.graphData.links
    .map((l) => graph.props.linkWidth(l));
const linkDots = (graph) => graph.props.graphData.links
    .map((l) => graph.props.linkDirectionalParticles(l));
const linkDotWidths = (graph) => graph.props.graphData.links
    .map((l) => graph.props.linkDirectionalParticleWidth(l));

const frame = () => document.querySelector('.graph-3d-frame');
const card = () => document.querySelector('.graph-3d-frame .graph-card');
const cardName = () => card().querySelector('.graph-card-name').textContent;
const cardStats = () => card().querySelector('.graph-card-stats').textContent;

const namespace = (value) => ({ kind: 'namespace', value: value });
const origin = (value) => ({ kind: 'origin', value: value });

//
// the 2D view's highlight, as the 3D view reads it: which nodes are lit, the
// opacity each link is drawn at, and how many dots it carries. Called straight,
// on the graph the view would build, before any of it is drawn.
//
describe('lighting', () => {
    const graph = buildGraph(schema);
    const neighbors = neighborsOf(graph);
    const byId = (id) => graph.nodes.find((n) => n.id === id);

    const lit = (light) => graph.nodes.filter((n) => light.node(n)).map((n) => n.id);
    const opacities = (light) => graph.links.map((l) => light.link(l));
    const dots = (light) => graph.links.map((l) => light.dots(l));

    it('lights a pinned node and its neighbors, and dims the rest', () => {
        expect(lit(lighting(neighbors, byId('bls_B'), null))).toEqual(['bls_A', 'bls_B', 'sec_C']);
        expect(lit(lighting(neighbors, byId('sec_D'), null))).toEqual(['sec_C', 'sec_D']);
    });

    it("lights a pinned node's links and dims every other", () => {
        expect(opacities(lighting(neighbors, byId('bls_B'), null)))
            .toEqual([LINK_LIT, LINK_LIT, LINK_DIM]);
    });

    it("sends more dots along a pinned node's links, and none along the rest", () => {
        expect(dots(lighting(neighbors, byId('bls_B'), null)))
            .toEqual([DOTS_PINNED, DOTS_PINNED, 0]);
    });

    it('ignores the legend while a node is pinned', () => {
        //
        // the legend's marks would light sec's nodes and the enrichment link;
        // the pin lights bls_A's neighborhood, and only that
        //
        const pinned = lighting(neighbors, byId('bls_A'), [namespace('sec'), origin('enrichment')]);

        expect(lit(pinned)).toEqual(['bls_A', 'bls_B']);
        expect(opacities(pinned)).toEqual([LINK_LIT, LINK_DIM, LINK_DIM]);
        expect(dots(pinned)).toEqual([DOTS_PINNED, 0, 0]);
    });

    it("lights the legend's namespaces, and dims every other node", () => {
        expect(lit(lighting(neighbors, null, [namespace('sec')]))).toEqual(['sec_C', 'sec_D']);
    });

    it('dims every link, and stops its dots, while only namespaces are held', () => {
        //
        // as in the 2D view: a namespace asks which nodes, and drops the links
        // rather than lighting the ones it touches
        //
        const light = lighting(neighbors, null, [namespace('sec')]);

        expect(opacities(light)).toEqual([LINK_DIM, LINK_DIM, LINK_DIM]);
        expect(dots(light)).toEqual([0, 0, 0]);
    });

    it("lights the legend's origins' links, and dims the others and stops their dots", () => {
        const light = lighting(neighbors, null, [origin('enrichment')]);

        expect(lit(light)).toEqual(['bls_A', 'bls_B', 'sec_C', 'sec_D']);
        expect(opacities(light)).toEqual([LINK_DIM, LINK_LIT, LINK_DIM]);
        expect(dots(light)).toEqual([0, DOTS, 0]);
    });

    it('holds a namespace and an origin at once, each lighting its own', () => {
        const light = lighting(neighbors, null, [namespace('bls'), origin('raw')]);

        expect(lit(light)).toEqual(['bls_A', 'bls_B']);
        expect(opacities(light)).toEqual([LINK_LIT, LINK_DIM, LINK_LIT]);
        expect(dots(light)).toEqual([DOTS, 0, DOTS]);
    });

    it('holds two marks of one kind at once', () => {
        const namespaces = lighting(neighbors, null, [namespace('bls'), namespace('sec')]);
        const origins = lighting(neighbors, null, [origin('raw'), origin('enrichment')]);

        expect(lit(namespaces)).toEqual(['bls_A', 'bls_B', 'sec_C', 'sec_D']);
        expect(opacities(namespaces)).toEqual([LINK_DIM, LINK_DIM, LINK_DIM]);
        expect(opacities(origins)).toEqual([LINK_LIT, LINK_LIT, LINK_LIT]);
        expect(dots(origins)).toEqual([DOTS, DOTS, DOTS]);
    });

    it.each([
        ['an empty legend', []],
        ['no legend at all', null],
    ])('leaves everything at rest with %s and no pin', (label, emphasis) => {
        const light = lighting(neighbors, null, emphasis);

        expect(lit(light)).toEqual(['bls_A', 'bls_B', 'sec_C', 'sec_D']);
        expect(opacities(light)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(dots(light)).toEqual([DOTS, DOTS, DOTS]);
    });

    it("reads a link's ends as ids or as the nodes the layout swaps in for them", () => {
        //
        // d3's link force swaps each link's ids for the nodes themselves as soon
        // as the graph is laid out, which is before anything can be pinned
        //
        const light = lighting(neighbors, byId('bls_B'), null);
        const touching = { source: byId('bls_A'), target: byId('bls_B'), origin: 'raw' };
        const apart = { source: byId('sec_C'), target: byId('sec_D'), origin: 'raw' };

        expect(light.link(touching)).toBe(LINK_LIT);
        expect(light.dots(touching)).toBe(DOTS_PINNED);
        expect(light.link(apart)).toBe(LINK_DIM);
        expect(light.dots(apart)).toBe(0);
    });
});

describe('pointing at a node', () => {
    it('names it in the card', () => {
        const { graph } = setUp();

        expect(card()).toBeNull();

        pointAt(graph, 'bls_B');

        expect(cardName()).toBe('B');
    });

    it('shows a pointing cursor over a node, and none off it', () => {
        const { graph } = setUp();

        expect(frame().style.cursor).toBe('');

        pointAt(graph, 'sec_C');
        expect(frame().style.cursor).toBe('pointer');

        pointAt(graph, null);
        expect(frame().style.cursor).toBe('');
    });

    it('dims nothing, and moves no camera', () => {
        //
        // the graph turns under a resting pointer, and lighting each node that
        // passed beneath it would set the whole graph flickering. Only a pin
        // dims, and the card names what is pointed at.
        //
        const { graph } = setUp();

        pointAt(graph, 'sec_D');
        frames();

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkOpacities(graph)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
        expect(linkDots(graph)).toEqual([DOTS, DOTS, DOTS]);
        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    it('moves the card to the next node pointed at', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        pointAt(graph, 'sec_D');

        expect(cardName()).toBe('D');
        expect(card().style.left).toBe('362px');
        expect(card().style.top).toBe('520px');
    });

    it('takes the card away once the pointer leaves the node', () => {
        const { graph } = setUp();

        pointAt(graph, 'sec_C');
        pointAt(graph, null);

        expect(card()).toBeNull();
    });

    //
    // a node a few px across, carried by the turning a few px a second, would
    // slip out from under a resting pointer -- and take its card with it.
    //
    it('holds the graph still while a node is pointed at, and turns it again after', () => {
        const { graph } = setUp();

        expect(graph.controls.autoRotate).toBe(true);

        pointAt(graph, 'bls_B');
        expect(graph.controls.autoRotate).toBe(false);

        pointAt(graph, null);
        expect(graph.controls.autoRotate).toBe(true);
    });

    it('leaves a paused graph paused once the pointer moves off a node', () => {
        const { graph } = setUp({ turning: false });

        pointAt(graph, 'bls_B');
        pointAt(graph, null);

        expect(graph.controls.autoRotate).toBe(false);
    });
});

//
// the library looks for the node under the pointer at the spot where it last
// saw it, every few frames, and never hears that the pointer has left the
// canvas -- and with the graph turning, nodes go on passing under that spot. So
// the view hears the pointer leave for itself, lets go of the node it was on,
// and listens to nothing the library finds until the pointer is back.
//
describe('the pointer leaving the canvas', () => {
    it('takes the card and the pointing cursor away', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('names nothing the library goes on finding while the pointer is away', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();
        pointAt(graph, 'sec_C');
        frames();

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it("goes back to the pinned node's card, and keeps it while the pointer is away", () => {
        const { graph } = setUp();

        clickOn(graph, 'sec_C');
        pointAt(graph, 'bls_A');
        leave();

        expect(cardName()).toBe('C');
        expect(card().style.left).toBe('762px');
        expect(card().style.top).toBe('360px');

        pointAt(graph, 'bls_B');
        frames();

        expect(cardName()).toBe('C');
        expect(frame().style.cursor).toBe('');
        // and the pin lights what it lit
        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'lit',
            sec_C: 'lit',
            sec_D: 'lit',
        });
    });

    it('listens to the library again once the pointer moves back onto the canvas', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();
        pointAt(graph, 'sec_C');
        moveTo();
        pointAt(graph, 'sec_D');

        expect(cardName()).toBe('D');
        expect(frame().style.cursor).toBe('pointer');
    });

    //
    // the node the library last found is under the spot the pointer left, not
    // under the pointer, so coming back anywhere else names nothing until the
    // library finds what is there.
    //
    it('names nothing for coming back off the node it left, until the library finds one', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();
        moveTo();

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');

        pointAt(graph, 'sec_D');

        expect(cardName()).toBe('D');
    });

    it('names nothing for coming back onto the node with a button held, as in a drag', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();
        pointAt(graph, 'sec_C');
        act(() => {
            frame().dispatchEvent(new MouseEvent('pointermove', { clientX: 762, clientY: 360, buttons: 1 }));
        });

        expect(card()).toBeNull();
    });

    //
    // the library tells of a node only as it comes under the pointer. One it
    // found at the spot the pointer left while the pointer was away is under the
    // pointer if it comes back there, and the library does not tell of it again.
    //
    it('names the node the library holds once the pointer comes back onto it', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        leave();
        pointAt(graph, 'sec_C');
        // back onto sec_C, at (762, 360)
        moveTo(762, 360);

        expect(card()).not.toBeNull();
        expect(cardName()).toBe('C');
        expect(frame().style.cursor).toBe('pointer');
    });

    describe('under reduced motion', () => {
        const real = window.matchMedia;

        beforeEach(() => {
            window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
        });

        afterEach(() => {
            window.matchMedia = real;
        });

        it('still lets go of the node pointed at, and listens to nothing while away', () => {
            //
            // nothing moves on its own here, but the camera still flies to a
            // node clicked, and the reader can still start the graph turning
            //
            const { graph } = setUp();

            // still: no dots travel
            expect(linkDots(graph)).toEqual([0, 0, 0]);

            pointAt(graph, 'bls_B');
            leave();

            expect(card()).toBeNull();
            expect(frame().style.cursor).toBe('');

            pointAt(graph, 'sec_C');
            expect(card()).toBeNull();

            moveTo();
            pointAt(graph, 'sec_D');
            expect(cardName()).toBe('D');
        });

        it('takes its leave listener off the frame when it goes', () => {
            //
            // under reduced motion nothing pushes the nodes, so what listens for
            // the pointer leaving the frame is what lets go of the node it was on
            //
            const added = jest.spyOn(HTMLElement.prototype, 'addEventListener');
            const removed = jest.spyOn(HTMLElement.prototype, 'removeEventListener');
            const { unmount } = setUp();
            const el = frame();
            const leaves = (spy) => spy.mock.calls
                .filter(([type], at) => type === 'pointerleave' && spy.mock.contexts[at] === el)
                .map(([, listener]) => listener);

            expect(leaves(added)).not.toHaveLength(0);
            expect(leaves(removed)).toHaveLength(0);

            unmount();

            expect(new Set(leaves(removed))).toEqual(new Set(leaves(added)));
        });
    });
});

//
// a pointer resting by a node's edge was on the node and off it by turns, as
// the library found it, and a card that went and came with it blinked, about
// every 150 ms. Measured, the resting pointer was 6.4 to 6.8 px from the
// node's middle, against an edge 6.1 to 6.6 px out. So once the library loses
// the node, the view keeps its card while the pointer is no more than
// EDGE_SLACK px past the node's edge, as onSphere measures it -- its radius at
// the height of its beat, out from its middle along the camera's right -- and
// lets it go on the next frame once the pointer is further off, with no more
// word from the library. Another node, a drag, or the pointer leaving the
// canvas takes it at once, as ever.
//
describe("the pointer at a node's edge", () => {
    //
    // how far from its middle a node's edge is drawn on the canvas, in px, as
    // the view measures it: out along the camera's right -- in the stand-in,
    // across the canvas to the right -- and through the stand-in's projection,
    // so the figure is the view's to the last bit, and a pointer can be set
    // exactly EDGE_SLACK past it
    //
    function edgeOf(graph, id) {
        const n = node(graph, id);
        const r = sphereRadius(n.count) * (1 + SWELL);
        const at = graph.methods.graph2ScreenCoords(n.x, n.y, n.z);
        const rim = graph.methods.graph2ScreenCoords(n.x + r, n.y, n.z);

        return Math.hypot(rim.x - at.x, rim.y - at.y);
    }

    //
    // the pointer moved to rest `px` past node `id`'s edge, to its right --
    // inside it, for less than none -- with `buttons` down, none unless said.
    // A browser's pointer events carry fractions of a px and jsdom's
    // MouseEvent keeps only whole ones, so the spot is set on the event itself.
    //
    function restOff(graph, id, px, buttons = 0) {
        const n = node(graph, id);
        const at = graph.methods.graph2ScreenCoords(n.x, n.y, n.z);
        const event = new MouseEvent('pointermove', { bubbles: true, buttons: buttons });

        Object.defineProperties(event, {
            clientX: { value: at.x + edgeOf(graph, id) + px },
            clientY: { value: at.y },
        });
        act(() => {
            frame().dispatchEvent(event);
        });
    }

    //
    // the same move with the main button held: a drag's, turning the graph or
    // dragging a node
    //
    const dragOff = (graph, id, px) => restOff(graph, id, px, 1);

    //
    // what the reader is shown of the node pointed at: the name on the card,
    // if there is a card, the cursor, and whether the graph turns
    //
    const pointing = (graph) => ({
        card: card() && cardName(),
        cursor: frame().style.cursor,
        turning: graph.controls.autoRotate,
    });

    it('keeps the card as the library loses the node, with the pointer within EDGE_SLACK of its edge', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);

        expect(cardName()).toBe('A');

        // and frame after frame
        frames();
        frames(1016);

        expect(cardName()).toBe('A');
        expect(card().style.left).toBe('212px');
        expect(card().style.top).toBe('100px');
    });

    it('keeps one card, steady, as the library loses the node and finds it again by turns', () => {
        //
        // the blink: the graph paused, and the pointer resting by the node's
        // edge. Measured, it was 6.4 to 6.8 px from the node's middle, against
        // an edge 6.1 to 6.6 px out. Here it rests a fifth of a px past the
        // edge, where only the margin keeps the card, and the library loses
        // the node and finds it again every 150 ms.
        //
        const { graph } = setUp({ turning: false });

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 0.2);

        const shown = card();

        [1000, 1150, 1300, 1450, 1600, 1750].forEach((ms, turn) => {
            pointAt(graph, turn % 2 === 0 ? null : 'bls_A');
            frames(ms);

            // the same card, never taken off the page
            expect(card()).toBe(shown);
            expect(cardName()).toBe('A');
        });
    });

    it('keeps the card with the pointer EDGE_SLACK past the edge, and takes it a px further', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', EDGE_SLACK);
        pointAt(graph, null);
        frames();

        expect(cardName()).toBe('A');

        restOff(graph, 'bls_A', EDGE_SLACK + 1);
        frames(1016);

        expect(card()).toBeNull();
    });

    it('takes the card a frame after the pointer moves past the margin, with nothing more from the library', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);

        expect(cardName()).toBe('A');

        restOff(graph, 'bls_A', EDGE_SLACK + 2);
        frames();

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('takes the card a frame after the node moves out from under a still pointer', () => {
        //
        // the wheel's zoom, or the layout still settling, carries a node
        // across the canvas while the pointer rests
        //
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);

        // a px to the left, which leaves the pointer within the margin
        node(graph, 'bls_A').x -= 1;
        frames();

        expect(cardName()).toBe('A');

        // and EDGE_SLACK px more, which does not
        node(graph, 'bls_A').x -= EDGE_SLACK;
        frames(1016);

        expect(card()).toBeNull();
    });

    it('takes the card at once as the library loses the node with the pointer past the margin', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', EDGE_SLACK + 1);
        pointAt(graph, null);

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('takes the card at once where no pointer has been seen to move, and so no spot to measure', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        pointAt(graph, null);

        expect(card()).toBeNull();
    });

    it('takes no card from a node the library still finds, wherever the pointer is', () => {
        //
        // the library finds a node against its sphere as drawn, which the
        // view's measure only comes near, and a pointer moving fast is well
        // off a node before the library looks again. The margin is for a node
        // it has lost.
        //
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        moveTo();
        frames();

        expect(cardName()).toBe('A');

        pointAt(graph, null);

        expect(card()).toBeNull();
    });

    it('gives the card at once to another node the library finds, even within the margin', () => {
        //
        // sec_C drawn just past bls_A's edge, at (219, 100), where the pointer
        // rests: a px off bls_A, and on sec_C
        //
        const { graph } = setUp();

        Object.assign(node(graph, 'sec_C'), { x: -293, y: 200, z: 0 });
        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);
        pointAt(graph, 'sec_C');

        expect(cardName()).toBe('C');
        expect(card().style.left).toBe('219px');
        expect(card().style.top).toBe('100px');
    });

    it("gives the card to another node the library finds in the same frame as the view's, from the node it found", () => {
        //
        // the card on bls_A, which the library found, and the pointer moved
        // straight onto sec_C, drawn at (221, 100): EDGE_SLACK + 1 px past
        // bls_A's edge, past its margin. The library finds sec_C from a frame
        // of its own, and the view's frame straight after it still reads
        // bls_A as the node pointed at.
        //
        const { graph } = setUp();

        Object.assign(node(graph, 'sec_C'), { x: -291, y: 200, z: 0 });
        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', EDGE_SLACK + 1);
        findInFrame(graph, 'sec_C');

        expect(pointing(graph)).toEqual({ card: 'C', cursor: 'pointer', turning: false });

        // and two frames on, with nothing more from the library
        frames(1016);
        frames(1032);

        expect(pointing(graph)).toEqual({ card: 'C', cursor: 'pointer', turning: false });
    });

    it("gives the card to another node the library finds in the same frame as the view's, from a card kept in the margin", () => {
        //
        // the card kept on bls_A with the pointer a px off its edge, in its
        // margin and off sec_C, drawn at (221, 100) -- and the pointer then
        // moved out of the margin onto sec_C, EDGE_SLACK + 1 px past bls_A's
        // edge. The library finds sec_C in the frame the view first measures
        // the pointer there, against bls_A.
        //
        const { graph } = setUp();

        Object.assign(node(graph, 'sec_C'), { x: -291, y: 200, z: 0 });
        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);
        frames();

        expect(cardName()).toBe('A');

        restOff(graph, 'bls_A', EDGE_SLACK + 1);
        findInFrame(graph, 'sec_C', 1016);

        expect(pointing(graph)).toEqual({ card: 'C', cursor: 'pointer', turning: false });

        // and two frames on, with nothing more from the library
        frames(1032);
        frames(1048);

        expect(pointing(graph)).toEqual({ card: 'C', cursor: 'pointer', turning: false });
    });

    it('still lets go at once as the pointer leaves the canvas', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);
        leave();

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('holds the graph still while it keeps the card, and turns it again once it lets go', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');
        restOff(graph, 'bls_A', 1);
        pointAt(graph, null);
        frames();

        expect(graph.controls.autoRotate).toBe(false);

        restOff(graph, 'bls_A', EDGE_SLACK + 1);
        frames(1016);

        expect(graph.controls.autoRotate).toBe(true);
    });

    //
    // the library says the pointer has left the node as every drag starts --
    // turning the graph or dragging a node, wherever the pointer is -- and
    // looks for no node again until the button is let go. So the card is kept
    // only with no button held: a drag takes it as the library says so, or, if
    // it was kept already, on the next frame, the library having nothing more
    // to say.
    //
    describe('with a button held, as in a drag', () => {
        //
        // the button let go where the pointer is, with no move: the pointerup
        // on the canvas, which OrbitControls holds the pointer to through a
        // drag, coming up through the frame
        //
        function release() {
            act(() => {
                frame().querySelector('canvas').dispatchEvent(new MouseEvent('pointerup', {
                    bubbles: true,
                    buttons: 0,
                }));
            });
        }

        it('takes the card at once as the library loses the node, though the pointer is within the margin', () => {
            //
            // a drag begun on bls_A: its first move, a px off the edge, and
            // the library's word as it starts
            //
            const { graph } = setUp();

            pointAt(graph, 'bls_A');
            dragOff(graph, 'bls_A', 1);
            pointAt(graph, null);

            expect(card()).toBeNull();
            expect(frame().style.cursor).toBe('');
        });

        it('takes the card at once all the same with the right button held, as in a pan', () => {
            //
            // the same drag begun with the right button -- 2 in a pointer
            // event's buttons -- which pans the graph in OrbitControls rather
            // than turning it
            //
            const { graph } = setUp();

            pointAt(graph, 'bls_A');
            restOff(graph, 'bls_A', 1, 2);
            pointAt(graph, null);

            expect(card()).toBeNull();
            expect(frame().style.cursor).toBe('');
        });

        it('takes a card already kept a frame after the pointer moves, with nothing more from the library', () => {
            const { graph } = setUp();

            pointAt(graph, 'bls_A');
            restOff(graph, 'bls_A', 1);
            pointAt(graph, null);

            expect(cardName()).toBe('A');

            //
            // a drag begun where the pointer rests, which the library has
            // already said is off the node
            //
            dragOff(graph, 'bls_A', 1);
            frames();

            expect(card()).toBeNull();
            expect(frame().style.cursor).toBe('');
        });

        it('keeps the card again once the button is let go, with no move after it', () => {
            const { graph } = setUp();

            pointAt(graph, 'bls_A');
            dragOff(graph, 'bls_A', 1);
            pointAt(graph, null);

            expect(card()).toBeNull();

            //
            // let go where the drag left the pointer, the library finds the
            // node under it again, and loses it again
            //
            release();
            pointAt(graph, 'bls_A');
            pointAt(graph, null);
            frames();

            expect(cardName()).toBe('A');
        });

        it('takes the card at once after a button let go before any move, with still no spot to measure', () => {
            const { graph } = setUp();

            pointAt(graph, 'bls_A');
            release();
            pointAt(graph, null);

            expect(card()).toBeNull();
        });
    });

    describe('under reduced motion', () => {
        const real = window.matchMedia;

        beforeEach(() => {
            window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
        });

        afterEach(() => {
            window.matchMedia = real;
        });

        it('keeps the card within the margin all the same, and takes it past it', () => {
            //
            // nothing pushes here, so nothing listens for the pointer for the
            // push's sake: the view keeps where the pointer was seen for itself
            //
            const { graph } = setUp();

            // still: no dots travel
            expect(linkDots(graph)).toEqual([0, 0, 0]);

            pointAt(graph, 'bls_A');
            restOff(graph, 'bls_A', 1);
            pointAt(graph, null);
            frames();

            expect(cardName()).toBe('A');

            restOff(graph, 'bls_A', EDGE_SLACK + 1);
            frames(1016);

            expect(card()).toBeNull();
        });
    });
});

describe('the card', () => {
    it("is the 2D view's card: the namespace, the short name and the counts", () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');

        expect(card().querySelector('.graph-card-namespace').textContent).toBe('bls');
        expect(cardName()).toBe(shortName('bls_B', 'bls'));
        expect(cardStats()).toBe('400 nodes · connected to 2 types');
    });

    it('counts one node as one, and a type it is linked to once', () => {
        const { graph } = setUp();

        pointAt(graph, 'sec_C');
        expect(cardStats()).toBe('1 node · connected to 2 types');

        pointAt(graph, 'sec_D');
        expect(cardStats()).toBe('40 nodes · connected to 1 type');
    });

    it('counts a neighbor once however many links join them, and not the type itself', () => {
        //
        // bls_A and bls_B joined a second time, by an origin of its own and so
        // by a link of its own, and bls_A related to itself
        //
        const busy = {
            node_types: schema.node_types,
            edge_types: {
                ...schema.edge_types,
                again: { src_type: 'bls_B', dst_type: 'bls_A', relation: 's', origin: 'enrichment', count: 3 },
                self: { src_type: 'bls_A', dst_type: 'bls_A', relation: 't', origin: 'raw', count: 3 },
            },
        };
        const { graph } = setUp({ data: busy });

        pointAt(graph, 'bls_A');

        expect(cardStats()).toBe('100 nodes · connected to 1 type');
    });

    it('says n/a for a type with no count, rather than the one its sphere is sized as', () => {
        const bare = {
            node_types: { bls_A: { source_type_uri: uri('bls/A') } },
            edge_types: {},
        };
        const { graph } = setUp({ data: bare });

        pointAt(graph, 'bls_A');

        expect(cardStats()).toBe('n/a nodes · connected to 0 types');
    });

    it('gives the namespace the color its spheres are painted', () => {
        const palette = new Map([['bls', '#336699'], ['sec', '#cc5500']]);
        const { graph } = setUp({ palette: palette });

        pointAt(graph, 'sec_C');

        // jsdom reads a color back as rgb()
        expect(card().querySelector('.graph-legend-swatch').style.backgroundColor)
            .toBe('rgb(204, 85, 0)');
        expect(graph.objects.get(node(graph, 'sec_C')).material.color.value).toBe('#cc5500');
    });

    it('gives a namespace the palette lacks the gray its spheres are painted', () => {
        const { graph } = setUp({ palette: new Map([['bls', '#336699']]) });
        const gray = graph.objects.get(node(graph, 'sec_C')).material.color.value;

        pointAt(graph, 'sec_C');

        //
        // compared through a style declaration, which reads both back in the
        // same notation
        //
        const expected = document.createElement('span');

        expected.style.backgroundColor = gray;

        expect(card().querySelector('.graph-legend-swatch').style.backgroundColor)
            .toBe(expected.style.backgroundColor);
        expect(expected.style.backgroundColor).not.toBe('');
    });

    it("describes every node in the 2D view's own markup", () => {
        //
        // the same component rather than a copy, handed the same reading of
        // the schema: two views that came to describe one node differently
        // would fail here, whichever of them had moved
        //
        const flat = React.createRef();

        render(<GraphExplorer ref={flat} data={schema} />);

        const { graph } = setUp();

        Object.keys(schema.node_types).forEach((id) => {
            act(() => {
                flat.current.hover(id);
            });
            pointAt(graph, id);

            const flatCard = document.querySelector('.graph-explorer-frame .graph-card');

            expect(card().innerHTML).toBe(flatCard.innerHTML);
        });
    });

    it('is set beside its node, where graph2ScreenCoords puts the node', () => {
        const { graph } = setUp();

        expect([graph.props.width, graph.props.height]).toEqual([1024, 600]);

        pointAt(graph, 'bls_B');

        // at (612, 250): right of the middle, so on its left, in the middle band
        expect(graph.methods.graph2ScreenCoords).toHaveBeenLastCalledWith(100, 50, -80);
        expect(card().className).toBe('graph-card graph-card-left graph-card-middle');
        expect(card().style.left).toBe('612px');
        expect(card().style.top).toBe('250px');
    });

    it('is set below a node near the top, on the side with room', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_A');

        expect(card().className).toBe('graph-card graph-card-right graph-card-below');
        expect(card().style.left).toBe('212px');
        expect(card().style.top).toBe('100px');
    });

    it('is set above a node near the bottom', () => {
        const { graph } = setUp();

        pointAt(graph, 'sec_D');

        expect(card().className).toBe('graph-card graph-card-right graph-card-above');
    });

    describe('on a narrow canvas', () => {
        const width = window.innerWidth;

        afterEach(() => {
            window.innerWidth = width;
        });

        it('is docked across the edge away from its node, and moves edge as the node does', () => {
            window.innerWidth = CARD_DOCK_WIDTH - 100;

            const { graph } = setUp();

            // bls_B at (330, 250), in the canvas's upper half
            pointAt(graph, 'bls_B');

            expect(card().className).toBe('graph-card graph-card-dock-bottom');
            expect(card().getAttribute('style')).toBeNull();

            // and at (330, 400), in its lower half
            node(graph, 'bls_B').y = -100;
            frames();

            expect(card().className).toBe('graph-card graph-card-dock-top');
        });
    });

    describe('following its node', () => {
        //
        // the camera turns, the pointer pushes and a node can be dragged, and
        // the card goes where its node goes -- but a card set again for every
        // fraction of a pixel would render the page on every frame
        //
        it('moves with its node once the node has moved more than STILL_PX', () => {
            const { graph } = setUp();
            const b = node(graph, 'bls_B');

            pointAt(graph, 'bls_B');

            b.x += STILL_PX;
            frames(1000);
            expect(card().style.left).toBe('612px');

            // a whole pixel now from where the card was set
            b.x += STILL_PX;
            frames(1016);
            expect(card().style.left).toBe('613px');
        });

        it('follows a move up or down the canvas as well as across it', () => {
            const { graph } = setUp();

            pointAt(graph, 'bls_B');

            node(graph, 'bls_B').y -= 2;
            frames();

            expect(card().style.left).toBe('612px');
            expect(card().style.top).toBe('252px');
        });

        it('renders nothing at all for a move within STILL_PX', () => {
            const commits = jest.fn();

            render(
                <React.Profiler id='graph-3d' onRender={commits}>
                    <Graph3D data={schema} />
                </React.Profiler>
            );

            const graph = latestGraph();

            place(graph);
            pointAt(graph, 'bls_B');
            commits.mockClear();

            node(graph, 'bls_B').x += STILL_PX;
            node(graph, 'bls_B').y -= STILL_PX;
            frames();

            expect(commits).not.toHaveBeenCalled();
            expect(card().style.left).toBe('612px');
            expect(card().style.top).toBe('250px');

            // and once it has moved further, the card is rendered where it went
            node(graph, 'bls_B').x += STILL_PX;
            frames(1016);

            expect(commits).toHaveBeenCalled();
            expect(card().style.left).toBe('613px');
        });

        it('follows the pinned node too, with nothing pointed at', () => {
            const { graph } = setUp();

            clickOn(graph, 'sec_C');
            node(graph, 'sec_C').x += 10;
            frames();

            expect(cardName()).toBe('C');
            expect(card().style.left).toBe('772px');
        });
    });
});

describe('clicking a node', () => {
    it('pins it: it and its neighbors stay lit, and the rest dims', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'lit',
            bls_B: 'lit',
            sec_C: 'dimmed',
            sec_D: 'dimmed',
        });
    });

    it('draws its links as lit tubes, with more dots, and every other link as a dim line', () => {
        const { graph } = setUp();

        expect(linkWidths(graph)).toEqual([0, 0, 0]);

        clickOn(graph, 'bls_B');

        expect(linkWidths(graph)).toEqual([LIT_WIDTH, LIT_WIDTH, 0]);
        expect(linkOpacities(graph)).toEqual([LINK_LIT, LINK_LIT, LINK_DIM]);
        expect(linkDots(graph)).toEqual([DOTS_PINNED, DOTS_PINNED, 0]);
    });

    it('flies the camera to it, FLY_BACK further out from the middle, looking at it', () => {
        const { graph } = setUp();

        // 7 from the middle of the graph, so the camera stops 147 out: 21 times as far
        Object.assign(node(graph, 'bls_A'), { x: 2, y: 3, z: 6 });
        clickOn(graph, 'bls_A');

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);

        const [to, at, ms] = graph.methods.cameraPosition.mock.calls[0];

        expect(to).toEqual({ x: 42, y: 63, z: 126 });
        expect(at).toEqual({ x: 2, y: 3, z: 6 });
        expect(ms).toBe(FLY_MS);
        expect(Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z)).toBe(FLY_BACK);
    });

    it('flies to a node at the very middle of the graph without dividing by nothing', () => {
        const { graph } = setUp();

        Object.assign(node(graph, 'sec_C'), { x: 0, y: 0, z: 0 });
        clickOn(graph, 'sec_C');

        expect(graph.methods.cameraPosition).toHaveBeenCalledWith(
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 0 },
            FLY_MS
        );
    });

    it('names the pinned node in the card, and keeps it there once the pointer leaves', () => {
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        clickOn(graph, 'bls_B');
        pointAt(graph, null);

        expect(cardName()).toBe('B');
        expect(card().style.left).toBe('612px');
        expect(frame().style.cursor).toBe('');
    });

    it('previews a node pointed at over the pinned one, then goes back to it', () => {
        const { graph } = setUp();

        clickOn(graph, 'sec_C');
        pointAt(graph, 'bls_A');
        frames();

        expect(cardName()).toBe('A');
        // the pin still lights, and the node pointed at lights nothing
        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'lit',
            sec_C: 'lit',
            sec_D: 'lit',
        });

        pointAt(graph, null);

        expect(cardName()).toBe('C');
        expect(card().className).toBe('graph-card graph-card-left graph-card-middle');
        expect(card().style.left).toBe('762px');
        expect(card().style.top).toBe('360px');
    });

    it('moves the pin to another node clicked, and flies there', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        clickOn(graph, 'sec_D');
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'dimmed',
            sec_C: 'lit',
            sec_D: 'lit',
        });
        expect(linkWidths(graph)).toEqual([0, 0, LIT_WIDTH]);
        expect(cardName()).toBe('D');
        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(2);
        expect(graph.methods.cameraPosition.mock.calls[1][1]).toEqual(AT.sec_D);
    });

    it('lets go of the pinned node clicked again, and leaves the camera where it is', () => {
        const { graph } = setUp();

        clickOn(graph, 'sec_C');
        frames();
        clickOn(graph, 'sec_C');
        frames(2000);

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
        expect(linkOpacities(graph)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(linkDots(graph)).toEqual([DOTS, DOTS, DOTS]);
        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(card()).toBeNull();
    });

    it('still names a node let go of under the pointer', () => {
        //
        // the pointer is still on it, and the library reports a hover only when
        // the pointer moves onto another node: dropping the hover here would
        // leave a node under the pointer with no card until it moved off and on
        //
        const { graph } = setUp();

        pointAt(graph, 'bls_B');
        clickOn(graph, 'bls_B');
        clickOn(graph, 'bls_B');
        frames();

        expect(cardName()).toBe('B');
        expect(drawn(graph)).toEqual(ALL_LIT);
    });

    it('leaves the legend alone, pinning or letting go', () => {
        //
        // a click on a node is a question about that node, as in the 2D view:
        // clearing the legend there would throw away a mark the reader never
        // asked to lose, and they would find it gone on letting go of the node
        //
        const cleared = jest.fn();
        const { graph } = setUp({ onClear: cleared });

        clickOn(graph, 'bls_A');
        clickOn(graph, 'bls_A');

        expect(cleared).not.toHaveBeenCalled();
    });

    //
    // the layout's fit, the first time it comes to rest, would take the camera
    // back from a reader who has flown it to a node. The fit moves the camera
    // as the fly does, with cameraPosition, but to look at the middle of the
    // graph -- so each of these finds one move, looking at bls_A: the fly, and
    // no fit.
    //
    it('keeps the camera where it flew when the layout comes to rest after', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        graph.props.onEngineStop();
        frames();

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(graph.methods.cameraPosition.mock.calls[0][1]).toEqual(AT.bls_A);
    });

    it('cancels a fit already waiting for its frame', () => {
        const { graph } = setUp();

        graph.props.onEngineStop();
        clickOn(graph, 'bls_A');
        frames();

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(graph.methods.cameraPosition.mock.calls[0][1]).toEqual(AT.bls_A);
    });

    it('keeps the camera from the fit once the pin is let go, too', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        clickOn(graph, 'bls_A');
        graph.props.onEngineStop();
        frames();

        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(graph.methods.cameraPosition.mock.calls[0][1]).toEqual(AT.bls_A);
    });
});

describe('clicking empty space', () => {
    it('lets go of the pinned node', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        frames();
        clickBackground(graph);
        frames(2000);

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
        expect(linkOpacities(graph)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(card()).toBeNull();
    });

    it('tells the page to let go of the legend as well', () => {
        const cleared = jest.fn();
        const { graph } = setUp({ onClear: cleared });

        clickOn(graph, 'bls_A');
        clickBackground(graph);

        expect(cleared).toHaveBeenCalledTimes(1);
    });

    it('tells the page with nothing pinned, as the 2D view does', () => {
        const cleared = jest.fn();
        const { graph } = setUp({ onClear: cleared });

        clickBackground(graph);

        expect(cleared).toHaveBeenCalledTimes(1);
    });

    it('does not require the page to want telling', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');

        expect(() => clickBackground(graph)).not.toThrow();
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
    });

    it('moves no camera', () => {
        const { graph } = setUp();

        clickBackground(graph);

        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    //
    // the library hands a click whose ray meets a link -- within a unit of a
    // line, or on a pinned node's tube -- to onLinkClick, and only a click that
    // meets nothing to onBackgroundClick. The 2D view counts every click off a
    // node as empty canvas, a click on a line among them.
    //
    it('lets go when the click lands on a link, as the 2D view does on a line', () => {
        const cleared = jest.fn();
        const { graph } = setUp({ onClear: cleared });

        clickOn(graph, 'bls_A');
        act(() => {
            graph.props.onLinkClick(graph.props.graphData.links[0]);
        });
        frames();

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
        expect(cleared).toHaveBeenCalledTimes(1);
    });

    it("leaves the camera to the layout's fit, which a click on a node would not", () => {
        const { graph } = setUp();

        clickBackground(graph);
        act(() => {
            graph.props.onLinkClick(graph.props.graphData.links[0]);
        });
        graph.props.onEngineStop();
        frames();

        // moved once, by the fit: over FIT_MS, where a fly takes FLY_MS
        expect(graph.methods.cameraPosition).toHaveBeenCalledTimes(1);
        expect(graph.methods.cameraPosition.mock.calls[0][2]).toBe(FIT_MS);
    });
});

describe("the dots along a pinned node's links", () => {
    it('are DOT_WIDTH along every link with nothing pinned', () => {
        const { graph } = setUp();

        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH, DOT_WIDTH, DOT_WIDTH]);
    });

    it('widen to DOT_WIDTH_PINNED, past the tube they run along', () => {
        //
        // a dot no wider than its tube, and in its color, would run inside it
        // unseen
        //
        const { graph } = setUp();

        clickOn(graph, 'bls_B');

        const tubes = linkWidths(graph);
        const dots = linkDotWidths(graph);

        expect(dots).toEqual([DOT_WIDTH_PINNED, DOT_WIDTH_PINNED, DOT_WIDTH]);
        expect(dots[0]).toBeGreaterThan(tubes[0]);
        expect(dots[1]).toBeGreaterThan(tubes[1]);
    });

    it('move with the pin to another node', () => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH_PINNED, DOT_WIDTH, DOT_WIDTH]);

        clickOn(graph, 'sec_D');
        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH, DOT_WIDTH, DOT_WIDTH_PINNED]);
    });

    it.each([
        ['the pinned node is clicked again', (graph) => clickOn(graph, 'bls_A')],
        ['empty space is clicked', (graph) => clickBackground(graph)],
        ['a link is clicked', (graph) => act(() => {
            graph.props.onLinkClick(graph.props.graphData.links[2]);
        })],
    ])('narrow back to DOT_WIDTH once %s', (label, letGo) => {
        const { graph } = setUp();

        clickOn(graph, 'bls_A');
        letGo(graph);

        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH, DOT_WIDTH, DOT_WIDTH]);
    });

    it('stay DOT_WIDTH along the links the legend lights', () => {
        const { graph } = setUp({ emphasis: [origin('enrichment')] });

        expect(linkDots(graph)).toEqual([0, DOTS, 0]);
        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH, DOT_WIDTH, DOT_WIDTH]);
    });
});

//
// the legend's marks, as the page hands them down: what the reader is pointing
// at or has pinned there. Driven through the prop and read back off the spheres
// and the links, as the page would see them.
//
describe('the legend', () => {
    it('lights the nodes of a namespace it holds, and dims the rest and every link', () => {
        const { graph } = setUp({ emphasis: [namespace('sec')] });

        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'dimmed',
            sec_C: 'lit',
            sec_D: 'lit',
        });
        expect(linkOpacities(graph)).toEqual([LINK_DIM, LINK_DIM, LINK_DIM]);
        expect(linkDots(graph)).toEqual([0, 0, 0]);
    });

    it('lights the links of an origin it holds, as lines rather than tubes', () => {
        const { graph } = setUp({ emphasis: [origin('enrichment')] });

        frames();

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkOpacities(graph)).toEqual([LINK_DIM, LINK_LIT, LINK_DIM]);
        expect(linkDots(graph)).toEqual([0, DOTS, 0]);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
    });

    it('lights what it holds next, without making a sphere or a link again', () => {
        //
        // the library lays the graph out again for a new graphData, makes every
        // sphere again for a new nodeThreeObject and every link again for a new
        // linkWidth. The legend changes far more often than any of those should.
        //
        const { graph, rerender } = setUp();
        const spheres = new Map(graph.objects);
        const { graphData, nodeThreeObject, linkWidth } = graph.props;

        rerender(<Graph3D data={schema} emphasis={[namespace('bls')]} />);
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'lit',
            bls_B: 'lit',
            sec_C: 'dimmed',
            sec_D: 'dimmed',
        });
        expect(graph.props.graphData).toBe(graphData);
        expect(graph.props.nodeThreeObject).toBe(nodeThreeObject);
        expect(graph.props.linkWidth).toBe(linkWidth);
        graph.objects.forEach((sphere, n) => expect(sphere).toBe(spheres.get(n)));
    });

    it('goes back to rest when the page lets go of it', () => {
        const { graph, rerender } = setUp({ emphasis: [namespace('sec')] });

        frames();
        rerender(<Graph3D data={schema} emphasis={[]} />);
        frames(2000);

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkOpacities(graph)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(linkDots(graph)).toEqual([DOTS, DOTS, DOTS]);
    });

    it('loses to a pinned node', () => {
        const { graph } = setUp({ emphasis: [namespace('sec'), origin('enrichment')] });

        clickOn(graph, 'bls_A');
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'lit',
            bls_B: 'lit',
            sec_C: 'dimmed',
            sec_D: 'dimmed',
        });
        expect(linkOpacities(graph)).toEqual([LINK_LIT, LINK_DIM, LINK_DIM]);
        expect(linkDots(graph)).toEqual([DOTS_PINNED, 0, 0]);
    });

    it('still loses to the pinned node when it changes', () => {
        const { graph, rerender } = setUp();

        clickOn(graph, 'bls_A');
        rerender(<Graph3D data={schema} emphasis={[namespace('sec')]} />);
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'lit',
            bls_B: 'lit',
            sec_C: 'dimmed',
            sec_D: 'dimmed',
        });
        expect(linkOpacities(graph)).toEqual([LINK_LIT, LINK_DIM, LINK_DIM]);
    });

    it('comes back once the pinned node is let go', () => {
        const { graph } = setUp({ emphasis: [namespace('sec')] });

        clickOn(graph, 'bls_A');
        frames();
        clickOn(graph, 'bls_A');
        frames(2000);

        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'dimmed',
            sec_C: 'lit',
            sec_D: 'lit',
        });
        expect(linkOpacities(graph)).toEqual([LINK_DIM, LINK_DIM, LINK_DIM]);
        expect(linkDots(graph)).toEqual([0, 0, 0]);
    });

    it('comes back after a click on empty space, until the page lets go of it', () => {
        const { graph } = setUp({ emphasis: [origin('enrichment')] });

        clickOn(graph, 'bls_A');
        frames();
        clickBackground(graph);
        frames(2000);

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkOpacities(graph)).toEqual([LINK_DIM, LINK_LIT, LINK_DIM]);
    });
});

//
// the two views read one legend and one pin, and must light the same nodes and
// links for them, or the legend beside the canvas describes one view and not the
// other. So the 2D view is drawn here beside the 3D one, handed the same, and
// both are read: a 2D node is lit at full opacity, and a 2D line's opacity is
// the one a 3D link's color must carry. The schema joins no pair of types twice,
// so the 2D view's lines and the 3D view's links are the same three, in order.
//
describe('what is lit, against the 2D view', () => {
    it.each([
        ['nothing held', null, null],
        ['a namespace', [namespace('sec')], null],
        ['an origin', [origin('enrichment')], null],
        ['a namespace and an origin', [namespace('bls'), origin('raw')], null],
        ['two namespaces', [namespace('bls'), namespace('sec')], null],
        ['two origins', [origin('raw'), origin('enrichment')], null],
        ['a pinned node', null, 'bls_B'],
        ['a pinned node at the end of the row', null, 'sec_D'],
        ['a pinned node over the legend', [namespace('sec'), origin('enrichment')], 'bls_A'],
    ])('lights what the 2D view lights, for %s', (label, emphasis, pinned) => {
        const flat = React.createRef();

        render(<GraphExplorer ref={flat} data={schema} emphasis={emphasis} />);

        const { graph } = setUp({ emphasis: emphasis });

        if (pinned) {
            act(() => {
                flat.current.pin(pinned);
            });
            clickOn(graph, pinned);
        }
        frames();

        const circles = [...document.querySelectorAll('.graph-explorer circle')];
        const lines = [...document.querySelectorAll('.graph-explorer line')];
        const shown = drawn(graph);

        expect(graph.props.graphData.nodes.map((n) => shown[n.id] === 'lit'))
            .toEqual(circles.map((c) => Number(c.getAttribute('opacity')) === 1));
        expect(linkOpacities(graph))
            .toEqual(lines.map((l) => Number(l.getAttribute('opacity'))));
    });
});

describe('a new graph', () => {
    //
    // the pinned node and the one pointed at are nodes of the graph drawn when
    // they were picked, and a new build or day is a graph of new nodes, even
    // where it holds types of the same names
    //
    it('lets go of the pinned node', () => {
        const { graph, rerender } = setUp();

        clickOn(graph, 'bls_A');
        rerender(<Graph3D data={{ ...schema }} />);
        place(graph);
        frames();

        expect(drawn(graph)).toEqual(ALL_LIT);
        expect(linkWidths(graph)).toEqual([0, 0, 0]);
        expect(linkOpacities(graph)).toEqual([LINK_REST, LINK_REST, LINK_REST]);
        expect(linkDotWidths(graph)).toEqual([DOT_WIDTH, DOT_WIDTH, DOT_WIDTH]);
        expect(card()).toBeNull();
    });

    it('lets go of the node pointed at, and of the pointing cursor', () => {
        const { graph, rerender } = setUp();

        pointAt(graph, 'bls_B');
        rerender(<Graph3D data={{ ...schema }} />);

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('names no node of the last graph that the library reports late', () => {
        const { graph, rerender } = setUp();
        const gone = node(graph, 'bls_B');

        rerender(<Graph3D data={{ ...schema }} />);
        act(() => {
            graph.props.onNodeHover(gone);
        });

        expect(card()).toBeNull();
        expect(frame().style.cursor).toBe('');
    });

    it('pins a node of the new graph as ever', () => {
        const { graph, rerender } = setUp();

        clickOn(graph, 'bls_A');
        rerender(<Graph3D data={{ ...schema }} />);
        place(graph);
        clickOn(graph, 'sec_D');
        frames();

        expect(drawn(graph)).toEqual({
            bls_A: 'dimmed',
            bls_B: 'dimmed',
            sec_C: 'lit',
            sec_D: 'lit',
        });
        expect(cardName()).toBe('D');
    });
});

describe('after the view has gone', () => {
    //
    // the library delivers a click a frame after the pointer is let up, and
    // stops its engine and reports the node under the pointer from frames of
    // its own: any of them can land after the view has unmounted, and the ref
    // to the library with it
    //
    it('takes a late click without flying the camera or throwing', () => {
        const { graph, unmount } = setUp();
        const a = node(graph, 'bls_A');

        unmount();

        expect(() => act(() => {
            graph.props.onNodeClick(a);
        })).not.toThrow();
        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    it('takes a late engine stop without fitting the camera or throwing', () => {
        const { graph, unmount } = setUp();

        unmount();

        // a fit is made a frame later, so the frames after it are run too
        expect(() => {
            graph.props.onEngineStop();
            frames();
        }).not.toThrow();
        expect(graph.methods.cameraPosition).not.toHaveBeenCalled();
    });

    it('takes a late report of the pointer leaving a node without throwing', () => {
        //
        // the pointer a px or so off bls_A's edge, where the view would measure
        // how far off it is, had it a library to measure with
        //
        const { graph, unmount } = setUp();

        pointAt(graph, 'bls_A');
        moveTo(218, 100);
        unmount();

        expect(() => act(() => {
            graph.props.onNodeHover(null);
        })).not.toThrow();
    });
});
