/**
 * graph-3d.jsx: the knowledge graph in three dimensions.
 *
 * The 2D view's graph (graph-explorer.jsx) drawn as spheres in a space the
 * reader can turn and zoom. The page draws it on a computer, and the 2D view on
 * a phone, a tablet, a narrow window and wherever WebGL is not to be had. Built
 * on react-force-graph-3d, which lays the graph out with d3-force-3d and draws
 * it with three.js, and loaded only when it is drawn: the page imports this
 * file with React.lazy, so three and the library build into files of their own.
 *
 * It takes the 2D view's props, and shares with it everything the two must not
 * disagree about:
 *
 *   - the reading of the schema: a type's namespace, and the neighbors its card
 *     counts, self-loops left out. See buildGraph
 *   - the colors: a namespace's from the page's palette, and a link's from its
 *     origin, at the 2D view's opacities at rest, lit and dimmed
 *   - what a pinned node and the legend light and dim. See lighting
 *   - the card, which is the 2D view's NodeCard itself rather than a copy, so
 *     the two views cannot come to describe one node differently
 *
 * What it does that the 2D view does not: a node's size follows its count; the
 * graph turns, at the page's say (`turning`, which its pause button sets); each
 * node brightens and swells a little on a beat of its own; dots travel along
 * the links, more along a pinned node's; and nodes near the pointer drift
 * gently away from it. A faint field of dust far behind the graph turns slowly
 * on its own, so the space reads as a space rather than as a backdrop.
 *
 * With reduced motion asked for, none of that moves -- see `still` -- and the
 * graph is laid out before its first frame rather than drawn settling. The page
 * starts it without turning, and its pause button can still start the turning.
 *
 * Note: three.js objects are made here and handed to the library, which draws
 *       them every frame of its own. React holds only what the card says, how
 *       large the canvas is, and which node is pointed at and which pinned.
 *       Everything else -- a sphere's glow, a link's opacity -- is written onto
 *       the objects, and is never a reason to render.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { randomLcg } from 'd3';
import ForceGraph3D from 'react-force-graph-3d';
import {
    BufferAttribute,
    BufferGeometry,
    Mesh,
    MeshLambertMaterial,
    Points,
    PointsMaterial,
    SphereGeometry,
    Vector3,
} from 'three';
import { themeColors, translucent } from '../general/colors.js';
import { sourceNamespace, assignNamespaceColors, originColor } from './encoding.js';
import { reducedMotion, frameSize } from './explorer-layout.js';
import { NodeCard, shortName, TAIL, LINK_REST, LINK_LIT, LINK_DIM } from './graph-explorer.jsx';

//
// a node's sphere: its radius, in the scene's units, for a type of one node,
// and how much it grows with every tenfold more -- see sphereRadius. The
// segments are enough to look round at the largest radius drawn, and few enough
// that sixty of them cost nothing.
//
const RADIUS = 2;
const RADIUS_PER_DECADE = 1.1;
const SPHERE_WIDTH_SEGMENTS = 24;
const SPHERE_HEIGHT_SEGMENTS = 16;

//
// the beat each node brightens and swells on: how fast it runs, in radians a
// second -- a beat about every seven seconds -- and how far apart two
// neighboring nodes' beats start, which is about the golden angle, so that no
// run of nodes swells together.
//
const BEAT = 0.9;
const BEAT_TURN = 2.399;

//
// how a lit node glows, at the low and the height of its beat, and how much
// larger it is at the height; and how a dimmed one is drawn, barely glowing
// and mostly see-through. GLOW_MADE is what a sphere is made with, for the
// moment before its first frame.
//
const GLOW = 0.2;
const GLOW_BEAT = 0.6;
const SWELL = 0.08;
const DIM_GLOW = 0.02;
const DIM_NODE = 0.12;
const GLOW_MADE = 0.4;

//
// a pinned node's links are drawn as tubes this wide, and every other link as a
// line of one pixel
//
const LIT_WIDTH = 1;

//
// the dots that travel along the links: how many each carries at rest, how many
// a pinned node's carry, how wide they are, and how much of their link they
// cover in a frame
//
const DOTS = 1;
const DOTS_PINNED = 3;
const DOT_WIDTH = 1.2;
const DOT_SPEED = 0.004;

//
// how far a link from a type to itself bends out of it, so it can be seen
//
const SELF_CURVE = 0.8;

//
// how fast the graph turns: OrbitControls' autoRotateSpeed, where 2 turns once
// in thirty seconds. This turns once in a hundred.
//
const TURN_SPEED = 0.6;

//
// how long the layout runs before the library stops it, and the camera's moves:
// fitting the settled graph, with its padding in px, and flying to a node that
// was clicked, to stop FLY_BACK short of it
//
const COOLDOWN_MS = 4000;
const FIT_MS = 800;
const FIT_PADDING = 80;
const FLY_MS = 900;
const FLY_BACK = 140;

//
// how many ticks the layout takes to come to rest from a standing start: alpha
// falls from 1 by d3's decay every tick, and the layout is at rest once it is
// under d3's alphaMin. That is about 300, and it is the warm-up a still graph
// is laid out with before it is drawn -- see `still`.
//
const ALPHA_MIN = 0.001;
const ALPHA_DECAY = 0.0228;
const SETTLE_TICKS = Math.ceil(Math.log(ALPHA_MIN) / Math.log(1 - ALPHA_DECAY));

//
// the pointer's push: how near a node must be on screen to feel it, in px, and
// how hard it pushes one right beside it -- less with distance, to none at the
// edge of its reach. Pushing reheats the layout, and REHEAT_MS is the least time
// between two reheats while the pointer moves.
//
const PUSH_REACH = 110;
const PUSH = 0.6;
const REHEAT_MS = 400;

//
// the dust: how many points, in a shell from DUST_INNER out to DUST_INNER +
// DUST_DEPTH around the graph, how large and how faint, and how fast it turns,
// in radians a second.
//
// Its gray is as far from the page as the dark page's #6a6a6a is from its
// #1e1e1e: 76 steps of 255, toward the text, in either theme.
//
// Note: seeded, so it is the same field every time it is drawn, and a suite can
//       read where it is.
//
const DUST_COUNT = 500;
const DUST_INNER = 250;
const DUST_DEPTH = 550;
const DUST_SIZE = 2.2;
const DUST_OPACITY = 0.55;
const DUST_TURN = 0.01;
const DUST_SEED = 7;
const DUST_LIGHT = '#b3b3b3';
const DUST_DARK = '#6a6a6a';

//
// how far the node the card describes has to move on the canvas before the card
// follows it, in px. The graph turns all the time, and a card set again for
// every fraction of a pixel would render the page sixty times a second for
// nothing a reader can see.
//
const STILL_PX = 0.5;

// the frame's cursor while a node is pointed at
const POINTING = { cursor: 'pointer' };

//
// the library's own tooltip, which names an object under the pointer in a box
// of its own. A node is named by the card instead, and a link by nothing, as in
// the 2D view.
//
const NO_LABEL = () => '';

/**
 * the radius of a sphere for a type of `count` nodes: RADIUS for one, and
 * RADIUS_PER_DECADE more for every tenfold more.
 *
 * On a log scale because counts in a published build run from one to tens of
 * millions, and a radius in proportion would draw most types as specks beside a
 * few planets.
 *
 * Note: a count under one, or none, is drawn as one. Its logarithm would be
 *       negative or not a number, and a sphere cannot be.
 */
export function sphereRadius(count) {
    const nodes = Number(count);

    return RADIUS + (RADIUS_PER_DECADE * Math.log10(nodes > 1 ? nodes : 1));
}

/**
 * the schema shape into the library's nodes and links.
 *
 * Nodes are the 2D view's: `{id, count, namespace}`, the namespace as
 * sourceNamespace reads it.
 *
 * Links are the 2D view's edge types, merged: every edge type that joins the
 * same two types with the same origin becomes ONE link, whichever way round it
 * runs, its count the sum of theirs and `relations` the relations it stands for.
 * The 2D view draws each edge type as a line of its own, and there two lines
 * between the same circles lie on top of each other and read as one. Here each
 * one would also carry its own dots, so a pair of types joined by three
 * relations would carry three streams down one line and look three times as
 * busy. Links of different origins stay apart, so each keeps its color.
 *
 * Note: a link runs the way the first edge type it stands for does, which is
 *       the way its dots travel.
 *
 * Note: an edge to a type the schema does not carry is dropped. The page only
 *       ever hands this a filtered schema, which has none, but the library lays
 *       the graph out outside React, a moment after it renders, and an edge to
 *       no node there throws where nothing can catch it.
 */
export function buildGraph(schema) {
    if (!schema || !schema.node_types || !schema.edge_types) {
        return { nodes: [], links: [] };
    }

    const nodes = Object.keys(schema.node_types).map((id) => {
        const meta = schema.node_types[id];

        return {
            id: id,
            count: meta.count,
            namespace: sourceNamespace(meta, id),
        };
    });

    const known = new Set(nodes.map((node) => node.id));
    const merged = new Map();

    Object.keys(schema.edge_types).forEach((key) => {
        const edge = schema.edge_types[key];

        if (!known.has(edge.src_type) || !known.has(edge.dst_type)) {
            return;
        }

        const pair = JSON.stringify([...[edge.src_type, edge.dst_type].sort(), edge.origin]);
        const link = merged.get(pair);

        if (link) {
            link.count += edge.count || 0;
            link.relations.push(edge.relation);
            return;
        }

        merged.set(pair, {
            source: edge.src_type,
            target: edge.dst_type,
            origin: edge.origin,
            count: edge.count || 0,
            relations: [edge.relation],
        });
    });

    return { nodes: nodes, links: [...merged.values()] };
}

//
// a link's end, by id. The library hands each link's ends to d3's link force,
// which swaps the ids for the nodes themselves once the graph is laid out.
//
function endId(end) {
    return end !== null && typeof end === 'object' ? end.id : end;
}

// whether a link has the node `id` at either end
function touches(link, id) {
    return endId(link.source) === id || endId(link.target) === id;
}

/**
 * each node's neighbors, by id, without itself: a type that relates to itself
 * is not thereby connected to anything, and the card's count would otherwise
 * say it was. The 2D view's reading -- see renderD3 in graph-explorer.jsx.
 */
export function neighborsOf(graph) {
    const neighbors = new Map(graph.nodes.map((node) => [node.id, new Set()]));

    graph.links.forEach((link) => {
        const source = endId(link.source);
        const target = endId(link.target);

        if (source !== target) {
            neighbors.get(source).add(target);
            neighbors.get(target).add(source);
        }
    });

    return neighbors;
}

/**
 * what is lit and what is dimmed: the 2D view's highlight, for a pinned node
 * and the legend's marks.
 *
 * A pinned node lights itself, its neighbors and its links, and dims the rest,
 * and outranks the legend. With none, the legend's namespaces light their nodes
 * and dim the others, and its origins light their links; any mark dims the
 * links it does not light, as in the 2D view, where a namespace drops the edges
 * rather than lighting the ones it touches. With neither, everything is at rest.
 *
 * Returns `node(node)`, whether a node is lit -- at rest it is -- `link(link)`,
 * the opacity a link is drawn at, and `dots(link)`, how many dots it carries:
 * DOTS at rest, DOTS_PINNED along a pinned node's links, DOTS along a link the
 * legend lights, and none along a dimmed one.
 *
 * Note: a node under the pointer lights nothing. In the 2D view it does, and
 *       the card names it; here the card names it, and only a pin dims the rest
 *       -- the graph turns, and a pointer resting on it would set the whole of
 *       it flickering as nodes passed underneath.
 */
export function lighting(neighbors, pinned, emphasis) {
    if (pinned) {
        const near = new Set([pinned.id, ...neighbors.get(pinned.id)]);

        return {
            node: (node) => near.has(node.id),
            link: (link) => (touches(link, pinned.id) ? LINK_LIT : LINK_DIM),
            dots: (link) => (touches(link, pinned.id) ? DOTS_PINNED : 0),
        };
    }

    const marks = emphasis || [];
    const namespaces = new Set(marks.filter((m) => m.kind === 'namespace').map((m) => m.value));
    const origins = new Set(marks.filter((m) => m.kind === 'origin').map((m) => m.value));
    const marked = namespaces.size > 0 || origins.size > 0;

    return {
        node: (node) => !namespaces.size || namespaces.has(node.namespace),
        link: (link) => {
            if (!marked) {
                return LINK_REST;
            }

            return origins.has(link.origin) ? LINK_LIT : LINK_DIM;
        },
        dots: (link) => (!marked || origins.has(link.origin) ? DOTS : 0),
    };
}

/**
 * where node `index` is in its beat at `seconds`: 0 at its lowest, 1 at its
 * brightest and largest.
 */
export function pulse(seconds, index) {
    return 0.5 + (0.5 * Math.sin((seconds * BEAT) + (index * BEAT_TURN)));
}

// a sphere's look for one frame: lit, at `beat` of its pulse, or dimmed
function glow(sphere, lit, beat) {
    sphere.material.emissiveIntensity = lit ? GLOW + (GLOW_BEAT * beat) : DIM_GLOW;
    sphere.material.opacity = lit ? 1 : DIM_NODE;
    sphere.scale.setScalar(lit ? 1 + (SWELL * beat) : 1);
}

/**
 * the dust's points, as x, y, z in turn: DUST_COUNT of them, spread evenly
 * through every direction, in a shell from DUST_INNER to DUST_INNER + DUST_DEPTH
 * out. The cube root leans them toward the shell's outside -- half lie beyond
 * four fifths of its depth -- so the dust reads as a field far behind the graph
 * rather than a haze around it.
 *
 * Note: `random` is an argument so a test can hand in its own sequence. The
 *       view passes nothing and gets the seeded one.
 */
export function dustCloud(random = randomLcg(DUST_SEED)) {
    const positions = new Float32Array(DUST_COUNT * 3);

    for (let at = 0; at < DUST_COUNT; at += 1) {
        const r = DUST_INNER + (DUST_DEPTH * Math.cbrt(random()));
        const theta = random() * 2 * Math.PI;
        const phi = Math.acos((2 * random()) - 1);

        positions.set([
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi),
        ], at * 3);
    }

    return positions;
}

// the dust's gray, for the page's theme
function dustColor(theme) {
    return theme === 'dark' ? DUST_DARK : DUST_LIGHT;
}

// how far a link bends: only a link from a type to itself does
function curvature(link) {
    return endId(link.source) === endId(link.target) ? SELF_CURVE : 0;
}

// let go of what an object holds on the graphics card
function release(object) {
    object.geometry.dispose();
    object.material.dispose();
}

// the node `node` is, if it is one of the nodes drawn now, or null
function live(byId, node) {
    return node && byId.get(node.id) === node ? node : null;
}

// whether the card must move: to another node, onto or off one, or past STILL_PX
function moved(was, next) {
    if (!was || !next) {
        return was !== next;
    }

    return was.node !== next.node
        || Math.abs(was.x - next.x) > STILL_PX
        || Math.abs(was.y - next.y) > STILL_PX;
}

//
// the library's component, rendered again only when what it is handed changes.
// The card follows its node across the canvas while the graph turns, which
// renders this view every frame or two, and none of those renders has anything
// to tell the library.
//
const Graph = React.memo(ForceGraph3D);

/**
 * the 3D view: the props are GraphExplorer's -- see there -- and `turning`,
 * whether the graph turns.
 *
 * Note: what a reader asked for is read ONCE, as the view mounts, into
 *       `still`. Reduced motion stops the beat, the dots, the dust and the
 *       pointer's push, lays the graph out before its first frame rather than
 *       drawing it settling, and moves the camera at once instead of flying it.
 *       Turning is the page's to say, through `turning`.
 *
 * Note: a sphere is made by the library, a moment after the view renders, by
 *       calling makeSphere for each node -- and made again for EVERY node
 *       whenever it is handed a different function to call. So makeSphere is
 *       one function for the life of the view, and reads the colors through
 *       `paint`. A change of theme or palette paints the spheres there are
 *       instead, and a pin or the legend lights them: no sphere is made again,
 *       and the layout does not move.
 *
 * Note: the library lays the graph out again for a new `graphData` and for
 *       nothing this view changes otherwise. So `graph` is built from `data`
 *       alone, and the canvas's size, the theme, the palette, a pin and the
 *       legend all reach it without moving a node.
 *
 * Note: the app renders under React.StrictMode, which in development unmounts
 *       every effect and mounts it again straight away. Each effect here lets
 *       go of what it set up and sets it up again, except the last, which lets
 *       go of the renderer for good, and so asks first whether the view has
 *       really gone: when it has, its frame has left the page. Each effect holds
 *       on to the library's instance as it is set up, since the ref to it is
 *       empty by the time an unmount's effects are let go.
 */
export default function Graph3D({
    data = null,
    palette = null,
    emphasis = null,
    onClear = null,
    theme = 'light',
    turning = true,
}) {
    const frameRef = useRef(null);
    const fgRef = useRef(null);
    const spheres = useRef(new Map());
    const dust = useRef(null);
    const fitted = useRef(null);
    const spotRef = useRef(null);

    const [still] = useState(reducedMotion);
    const [size, setSize] = useState(() => frameSize(null));
    const [hovered, setHovered] = useState(null);
    const [pinned, setPinned] = useState(null);
    const [spot, setSpot] = useState(null);

    const graph = useMemo(() => buildGraph(data), [data]);
    const neighbors = useMemo(() => neighborsOf(graph), [graph]);
    const byId = useMemo(() => new Map(graph.nodes.map((node) => [node.id, node])), [graph]);

    //
    // the node pointed at and the one pinned, each held as the node itself, and
    // so let go of by a new graph: a node of the last one is no node of this.
    // The node the card describes is the one pointed at if there is one, and
    // the pinned one otherwise, as in the 2D view.
    //
    const pinnedNode = live(byId, pinned);
    const hoveredNode = live(byId, hovered);
    const focusNode = hoveredNode || pinnedNode;

    //
    // a namespace's color, from the page's palette -- or, for a caller holding
    // only a slice, ranked over what it was given, as the 2D view does -- and
    // the page's quiet gray for one the palette lacks
    //
    const namespaceColors = useMemo(
        () => palette || assignNamespaceColors(graph.nodes, TAIL, theme),
        [palette, graph, theme]
    );
    const colorOf = useCallback(
        (node) => namespaceColors.get(node.namespace) || themeColors(theme)['gray-5'],
        [namespaceColors, theme]
    );
    const paint = useRef(colorOf);

    const light = useMemo(
        () => lighting(neighbors, pinnedNode, emphasis),
        [neighbors, pinnedNode, emphasis]
    );

    //
    // a link's color is its origin's, at the opacity it is lit to. The library
    // multiplies its linkOpacity by the alpha of the color it is handed, so with
    // linkOpacity at 1 each link takes its own.
    //
    const linkColor = useCallback(
        (link) => translucent(originColor(link.origin, theme), light.link(link)),
        [light, theme]
    );

    //
    // a pinned node's links are tubes, the rest lines. Read from the pin alone:
    // the library makes every link again when this changes, and the legend
    // changes far more often than the pin.
    //
    const linkWidth = useCallback(
        (link) => (pinnedNode && touches(link, pinnedNode.id) ? LIT_WIDTH : 0),
        [pinnedNode]
    );

    const linkDots = useCallback((link) => (still ? 0 : light.dots(link)), [light, still]);

    // a dot is its link's color, at full strength
    const dotColor = useCallback((link) => originColor(link.origin, theme), [theme]);

    // see the note on makeSphere above
    const makeSphere = useCallback((node) => {
        const color = paint.current(node);
        const sphere = new Mesh(
            new SphereGeometry(sphereRadius(node.count), SPHERE_WIDTH_SEGMENTS, SPHERE_HEIGHT_SEGMENTS),
            new MeshLambertMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: GLOW_MADE,
                transparent: true,
            })
        );

        spheres.current.set(node, sphere);

        return sphere;
    }, []);

    //
    // the camera fitted to the whole graph, once, when it first comes to rest.
    // The library calls this again after any change it is handed, and whenever a
    // push of the pointer's has run down, and a camera fitted again each time
    // would take the graph out of the reader's hands. A new graph is fitted
    // anew.
    //
    // Note: the library calls this from a frame of its own, which can land
    //       after the view has gone and the ref with it.
    //
    const fit = useCallback(() => {
        const fg = fgRef.current;

        if (!fg || fitted.current === graph) {
            return;
        }

        fitted.current = graph;
        fg.zoomToFit(still ? 0 : FIT_MS, FIT_PADDING);
    }, [graph, still]);

    const hover = useCallback((node) => setHovered(node), []);

    //
    // a click on a node pins it, and flies the camera to it -- to a point
    // FLY_BACK further out along the line from the middle of the graph through
    // it, looking at it. A click on the pinned node lets go of it, and leaves
    // the camera where the reader has it.
    //
    // Note: the library delivers a click a frame after the pointer is let up,
    //       which can land after the view has gone and the ref with it.
    //
    const pin = useCallback((node) => {
        if (node === pinnedNode) {
            setPinned(null);
            return;
        }

        setPinned(node);

        const fg = fgRef.current;

        if (!fg) {
            return;
        }

        const k = 1 + (FLY_BACK / (Math.hypot(node.x, node.y, node.z) || 1));

        fg.cameraPosition(
            { x: node.x * k, y: node.y * k, z: node.z * k },
            { x: node.x, y: node.y, z: node.z },
            still ? 0 : FLY_MS
        );
    }, [pinnedNode, still]);

    //
    // a click on empty space is the page's 'never mind', as in the 2D view: it
    // lets go of the pinned node and of whatever the legend was holding.
    //
    // Note: the library tells a click from a drag. A drag that turns the graph
    //       ends in no click at all, so turning it never lets go of anything.
    //
    // Note: a click on a link is empty space too. The library hands a click
    //       that lands on a link to onLinkClick rather than onBackgroundClick,
    //       and the 2D view finds only nodes under a click, so a click on one of
    //       its lines lets go there.
    //
    const letGo = useCallback(() => {
        setPinned(null);

        if (onClear) {
            onClear();
        }
    }, [onClear]);

    //
    // where the node the card describes is on the canvas, kept for the card: the
    // camera turns, the pointer pushes and a node can be dragged, and the card
    // goes where its node goes. `fg` is the library's instance, held by whoever
    // calls this.
    //
    const follow = useCallback((fg) => {
        const next = focusNode
            ? { node: focusNode, ...fg.graph2ScreenCoords(focusNode.x, focusNode.y, focusNode.z) }
            : null;

        if (moved(spotRef.current, next)) {
            spotRef.current = next;
            setSpot(next);
        }
    }, [focusNode]);

    //
    // the canvas is its frame's size, which the stylesheet sets, and follows it:
    // the frame changes size without the window doing so whenever a side panel
    // folds or the height grip is dragged. Only the canvas and the camera's
    // shape change -- the layout does not move.
    //
    // Note: guarded, as the 2D view's watchFrame is. ResizeObserver is a browser
    //       global rather than something this bundle carries, and a browser
    //       without it follows the window instead.
    //
    useLayoutEffect(() => {
        const frame = frameRef.current;
        const measure = () => {
            const next = frameSize(frame);

            setSize((was) => (was.width === next.width && was.height === next.height ? was : next));
        };

        measure();

        if (typeof ResizeObserver !== 'function') {
            window.addEventListener('resize', measure);

            return () => window.removeEventListener('resize', measure);
        }

        const observer = new ResizeObserver(measure);

        observer.observe(frame);

        return () => observer.disconnect();
    }, []);

    //
    // the colors a sphere is made in are the ones on the page now. Synced before
    // anything else runs, so a sphere made just after a change of theme is made
    // in the new one.
    //
    useLayoutEffect(() => {
        paint.current = colorOf;
    }, [colorOf]);

    //
    // the spheres of a graph no longer drawn: the library takes them out of the
    // scene and lets go of them itself, as it does whenever it drops a node, so
    // they are only forgotten here.
    //
    useLayoutEffect(() => {
        spheres.current.forEach((sphere, node) => {
            if (byId.get(node.id) !== node) {
                spheres.current.delete(node);
            }
        });
    }, [byId]);

    // the card, set beside its node before the page is painted
    useLayoutEffect(() => {
        follow(fgRef.current);
    }, [follow]);

    // the dust, made in the theme's gray and kept in it by the effect below
    useEffect(() => {
        const fg = fgRef.current;
        const geometry = new BufferGeometry();

        geometry.setAttribute('position', new BufferAttribute(dustCloud(), 3));

        const cloud = new Points(geometry, new PointsMaterial({
            color: dustColor(theme),
            size: DUST_SIZE,
            transparent: true,
            opacity: DUST_OPACITY,
        }));

        fg.scene().add(cloud);
        dust.current = cloud;

        return () => {
            fg.scene().remove(cloud);
            release(cloud);
            dust.current = null;
        };
    }, []);

    //
    // the page changed theme, or the palette changed with it. Recolored in place,
    // as in the 2D view: the spheres and the dust there are, painted again. The
    // background, the links and the dots follow through what the library is
    // handed.
    //
    useEffect(() => {
        spheres.current.forEach((sphere, node) => {
            const color = colorOf(node);

            sphere.material.color.set(color);
            sphere.material.emissive.set(color);
        });

        dust.current.material.color.set(dustColor(theme));
    }, [colorOf, theme]);

    useEffect(() => {
        const controls = fgRef.current.controls();

        controls.autoRotate = turning;
        controls.autoRotateSpeed = TURN_SPEED;
    }, [turning]);

    // what the canvas is, for assistive technology, as the 2D view's svg says
    useEffect(() => {
        const canvas = fgRef.current.renderer().domElement;

        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Knowledge graph of ${graph.nodes.length} node types`);
    }, [graph]);

    //
    // every frame: each sphere's glow and swell, lit or dimmed, at its beat --
    // held at the middle of it for a still graph -- the dust's turn, and the
    // card's place
    //
    useEffect(() => {
        const fg = fgRef.current;
        let request = null;

        const frame = (time) => {
            const seconds = time / 1000;

            graph.nodes.forEach((node, index) => {
                const sphere = spheres.current.get(node);

                if (sphere) {
                    glow(sphere, light.node(node), still ? 0.5 : pulse(seconds, index));
                }
            });

            if (!still) {
                dust.current.rotation.y = seconds * DUST_TURN;
            }

            follow(fg);
            request = requestAnimationFrame(frame);
        };

        request = requestAnimationFrame(frame);

        return () => cancelAnimationFrame(request);
    }, [graph, light, still, follow]);

    //
    // nodes near the pointer drift away from it: a force of the layout's own,
    // pushing each node within PUSH_REACH px of the pointer on screen straight
    // away from it, across the screen -- along the camera's right and up, so the
    // push is the same whichever way the graph has turned.
    //
    // Nothing is pushed while the pointer holds anything down -- a node being
    // dragged, or the graph being turned -- or once it leaves the canvas.
    //
    // Note: the layout comes to rest a few seconds after it starts, and a force
    //       on a layout at rest moves nothing. So the pointer moving warms it
    //       again, at most once every REHEAT_MS.
    //
    useEffect(() => {
        if (still) {
            return undefined;
        }

        const fg = fgRef.current;
        const frame = frameRef.current;
        const right = new Vector3();
        const up = new Vector3();
        let pointer = null;
        let reheated = -Infinity;

        fg.d3Force('pointer', () => {
            if (!pointer) {
                return;
            }

            const camera = fg.camera();

            right.setFromMatrixColumn(camera.matrixWorld, 0);
            up.setFromMatrixColumn(camera.matrixWorld, 1);

            graph.nodes.forEach((node) => {
                if (node.x === undefined) {
                    return;
                }

                const at = fg.graph2ScreenCoords(node.x, node.y, node.z);
                const dx = at.x - pointer.x;
                const dy = at.y - pointer.y;
                const away = Math.hypot(dx, dy);

                if (away > PUSH_REACH || away < 0.001) {
                    return;
                }

                // the screen's y runs down the canvas, and the camera's up runs up it
                const k = (PUSH * (1 - (away / PUSH_REACH))) / away;

                node.vx += ((right.x * dx) - (up.x * dy)) * k;
                node.vy += ((right.y * dx) - (up.y * dy)) * k;
                node.vz += ((right.z * dx) - (up.z * dy)) * k;
            });
        });

        const move = (event) => {
            if (event.buttons !== 0) {
                pointer = null;
                return;
            }

            const box = frame.getBoundingClientRect();
            const now = performance.now();

            pointer = { x: event.clientX - box.left, y: event.clientY - box.top };

            if (now - reheated > REHEAT_MS) {
                reheated = now;
                fg.d3ReheatSimulation();
            }
        };

        const leave = () => {
            pointer = null;
        };

        frame.addEventListener('pointermove', move);
        frame.addEventListener('pointerleave', leave);

        return () => {
            frame.removeEventListener('pointermove', move);
            frame.removeEventListener('pointerleave', leave);
            fg.d3Force('pointer', null);
        };
    }, [graph, still]);

    //
    // the view has gone -- unmounted, or switched to 2D. Its frames, listeners
    // and dust are let go of by the effects above; this lets go of the rest:
    // the library's animation, every sphere made, and the renderer.
    //
    // Note: the context is lost on purpose, at once. A browser holds a page to a
    //       handful of live WebGL contexts and lets go of a disposed one only
    //       when it is collected, so switching between 2D and 3D a few times
    //       would pile them up until the browser started dropping the oldest.
    //
    // Note: the library lets go of its renderer, its controls and everything in
    //       its scene as well, once this has run. Doing either twice is
    //       harmless, and the context loss is the part it does not do.
    //
    // Note: StrictMode's rehearsal leaves the frame on the page, and a view that
    //       let go of its renderer there would be blank from then on.
    //
    useEffect(() => {
        const fg = fgRef.current;
        const frame = frameRef.current;

        return () => {
            if (frame.isConnected) {
                return;
            }

            fg.pauseAnimation();

            spheres.current.forEach(release);
            spheres.current.clear();

            const renderer = fg.renderer();

            renderer.dispose();
            renderer.forceContextLoss();
        };
    }, []);

    //
    // what the card says about its node, and where on the canvas it is. Only for
    // the node the card is about: for the moment between pointing at another
    // node and finding where it is, there is no card.
    //
    const focus = spot && spot.node === focusNode
        ? {
            id: spot.node.id,
            name: shortName(spot.node.id, spot.node.namespace),
            namespace: spot.node.namespace,
            color: colorOf(spot.node),
            count: spot.node.count,
            linked: neighbors.get(spot.node.id).size,
            x: spot.x,
            y: spot.y,
        }
        : null;

    return (
        <div className='graph-3d-frame' ref={frameRef} style={hoveredNode ? POINTING : undefined}>
            <Graph
                ref={fgRef}
                graphData={graph}
                width={size.width}
                height={size.height}
                backgroundColor={themeColors(theme)['white-1']}
                controlType='orbit'
                showNavInfo={false}
                showPointerCursor={false}
                nodeLabel={NO_LABEL}
                linkLabel={NO_LABEL}
                nodeThreeObject={makeSphere}
                linkColor={linkColor}
                linkOpacity={1}
                linkWidth={linkWidth}
                linkCurvature={curvature}
                linkDirectionalParticles={linkDots}
                linkDirectionalParticleColor={dotColor}
                linkDirectionalParticleWidth={DOT_WIDTH}
                linkDirectionalParticleSpeed={DOT_SPEED}
                warmupTicks={still ? SETTLE_TICKS : 0}
                cooldownTicks={still ? 0 : Infinity}
                cooldownTime={COOLDOWN_MS}
                onEngineStop={fit}
                onNodeHover={hover}
                onNodeClick={pin}
                onBackgroundClick={letGo}
                onLinkClick={letGo}
            />
            <NodeCard focus={focus} width={size.width} height={size.height} />
        </div>
    );
}

Graph3D.propTypes = {
    data: PropTypes.shape({
        node_types: PropTypes.object,
        edge_types: PropTypes.object,
    }),
    // namespace -> color, ranked over the whole build by buildPalette
    palette: PropTypes.instanceOf(Map),
    // the legend's namespaces and origins -- see lighting
    emphasis: PropTypes.arrayOf(PropTypes.shape({
        kind: PropTypes.oneOf(['namespace', 'origin']),
        value: PropTypes.string,
    })),
    // a click on empty space, so whatever set `emphasis` can let go
    onClear: PropTypes.func,
    // the page's theme, which the background, the link grays and the dust follow
    theme: PropTypes.oneOf(['light', 'dark']),
    // whether the graph turns: the page's pause button
    turning: PropTypes.bool,
};

//
// exported so the suite reads the view against the constants it was drawn with
// rather than against copies of them
//
export {
    RADIUS,
    SPHERE_WIDTH_SEGMENTS,
    SPHERE_HEIGHT_SEGMENTS,
    GLOW,
    GLOW_BEAT,
    SWELL,
    DIM_GLOW,
    DIM_NODE,
    GLOW_MADE,
    LIT_WIDTH,
    DOTS,
    DOTS_PINNED,
    DOT_WIDTH,
    DOT_SPEED,
    SELF_CURVE,
    TURN_SPEED,
    COOLDOWN_MS,
    FIT_MS,
    FIT_PADDING,
    FLY_MS,
    FLY_BACK,
    SETTLE_TICKS,
    PUSH_REACH,
    PUSH,
    REHEAT_MS,
    DUST_COUNT,
    DUST_INNER,
    DUST_DEPTH,
    DUST_SIZE,
    DUST_OPACITY,
    DUST_TURN,
    DUST_LIGHT,
    DUST_DARK,
    STILL_PX,
};
