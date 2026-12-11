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
 * gently away from it, and ease back once it has passed. A faint field of dust
 * far behind the graph turns slowly on its own, so the space reads as a space
 * rather than as a backdrop.
 *
 * Every graph is laid out before its first frame, and shown once the camera is
 * at its start -- see fit -- so it opens at its full size, rather than drawn
 * small and settling and then grown into. With reduced motion asked for, none
 * of the rest moves -- see `still`. The page starts it without turning, and its
 * pause button can still start the turning.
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
// cover in a frame. On a pinned node's links they are twice as wide as the tube
// they run along: as wide as it, and in its own color, they would run inside it
// unseen.
//
const DOTS = 1;
const DOTS_PINNED = 3;
const DOT_WIDTH = 1.2;
const DOT_WIDTH_PINNED = 2 * LIT_WIDTH;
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
// how many frames the layout runs once drawn, and after each push of the
// pointer's, before the library stops it -- four seconds at sixty a second --
// and the camera's moves: to its start, at once, as close as keeps the whole
// graph FIT_MARGIN px inside the frame as it turns -- see startCamera -- and
// flying to a node that was clicked, to stop FLY_BACK short of it.
//
// Note: frames, not time. A tab opened in the background is given no frames,
//       and a limit in time would run out there before a push had moved
//       anything.
//
const COOLDOWN_TICKS = 240;
const FIT_MARGIN = 16;
const FLY_MS = 900;
const FLY_BACK = 140;

//
// how many segments the library draws a curved link in: three-forcegraph draws
// every curve as a line through this many and one points along it, and those
// points are what the camera's start keeps in the frame. See startCamera.
//
const CURVE_SEGMENTS = 30;

//
// how many ticks the layout takes to come to rest from a standing start: alpha
// falls from 1 by d3's decay every tick, and the layout is at rest once it is
// under d3's alphaMin. That is about 300, and it is the warm-up every graph is
// laid out with before it is drawn.
//
const ALPHA_MIN = 0.001;
const ALPHA_DECAY = 0.0228;
const SETTLE_TICKS = Math.ceil(Math.log(ALPHA_MIN) / Math.log(1 - ALPHA_DECAY));

//
// how hard every node is drawn toward the middle of the scene -- see
// pullToMiddle. Without it a type linked to nothing feels only the others
// pushing it away, and drifts out for as long as the layout runs: on a day of
// sixty types, eight of them out past 450 while the rest lay within 200 of the
// middle, and a camera fitted to take those eight in drew the rest as specks.
// This brings them in to the edge of the linked part, which it draws in by
// about a third.
//
const PULL = 0.04;

//
// the pointer's push: how near a node must be on screen to feel it, in px, and
// how hard it pushes one right beside it, in px a frame -- less with distance,
// to none at the edge of its reach. A move of the pointer pushes for PUSH_MS: a
// pointer still for longer than that is resting, and pushes nothing.
//
// Note: in px, on the canvas, so a push looks the same wherever the camera is.
//       In the scene's units, the push on the nodes around a pinned one, with
//       the camera flown up close, moved them five times as far on the canvas.
//
// Note: gently. A push is added to a node's speed every frame, and the layout
//       keeps 0.6 of its speed a frame, so a node beside the pointer goes at
//       half as much again as PUSH a frame. At 1.8 that was 160 px a second,
//       and a pointer moving in slowly on a node never reached it.
//
// While it pushes, the layout runs with its alpha drawn toward PUSH_ALPHA, low
// enough that what is out of reach hardly moves; the library's own drag draws
// it toward 0.3. And once the layout has been at rest -- its alpha under
// REST_ALPHA -- every node is drawn back toward where it rested, by RETURN of
// the way there a tick, so a node pushed aside eases back once the pointer has
// passed, and the graph keeps its shape however long the pointer moves over it.
//
const PUSH_REACH = 110;
const PUSH = 0.6;
const PUSH_MS = 150;
const PUSH_ALPHA = 0.03;
const REST_ALPHA = 0.01;
const RETURN = 0.01;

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

//
// how far off a node's edge the pointer can be and keep the node's card, in px
// -- the edge as onSphere measures it. The library finds the node under the
// pointer against its sphere as drawn, every few frames, and a pointer resting
// by a node's edge was on the node and off it by turns: its card came and went
// about every 150 ms. Measured, the resting pointer was 6.4 to 6.8 px from the
// node's middle, against an edge 6.1 to 6.6 px out. See hover.
//
const EDGE_SLACK = 3;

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

/**
 * a force drawing every node toward the middle of the scene, on all three axes,
 * as hard as `strength` times how far out it is: the 2D view's forceX and
 * forceY, and the same again in depth.
 *
 * Note: a d3 force. The layout hands it the nodes it lays out, through
 *       `initialize`, whenever they change, and calls it with its alpha every
 *       tick -- so the pull fades as the layout comes to rest, as its own
 *       forces do, and acts only on nodes the layout has placed.
 */
export function pullToMiddle(strength) {
    let nodes = [];

    const force = (alpha) => {
        const k = strength * alpha;

        nodes.forEach((node) => {
            node.vx -= node.x * k;
            node.vy -= node.y * k;
            node.vz -= node.z * k;
        });
    };

    force.initialize = (placed) => {
        nodes = placed;
    };

    return force;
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

//
// how close to `middle` the camera can stand, looking at it from along `back`,
// and keep a ball of radius `r` at `at` -- a point, for an `r` of 0 -- inside
// the frame at every angle of the turn. `slopes` are how far the frame reaches
// out to either side and up from its middle, less its margin, for each unit of
// depth in front of the camera.
//
// The ball is `h` above the middle and `rho` out from the upright line the
// graph turns about, and the camera looks at the middle from above it -- or
// below -- at the angle whose sine is `rise` and whose cosine is `level`. All
// four hold however far the graph has turned, so the closest the camera can
// stand is the most that any angle of the turn asks for:
//
//   - across the frame, the most is asked part of the way round from the near
//     side, where the ball has swung out to one side and is still near
//   - up and down, at the near side or the far side, where the ball stands
//     furthest above or below the middle of the frame
//
// and a ball stays inside an edge while its middle is at least `r` inside the
// plane through the camera and that edge, which the last of each adds.
//
function closestFor(at, r, middle, back, slopes) {
    const h = at.y - middle.y;
    const rho = Math.hypot(at.x - middle.x, at.z - middle.z);
    const rise = back.y;
    const level = Math.hypot(back.x, back.z);
    const across = (h * rise) + (rho * Math.hypot(level, 1 / slopes.across)) + (r * Math.hypot(1, 1 / slopes.across));
    const upright = Math.max(
        (h * rise) + (rho * level) + (Math.abs((h * level) - (rho * rise)) / slopes.up),
        (h * rise) - (rho * level) + (Math.abs((h * level) + (rho * rise)) / slopes.up)
    ) + (r * Math.hypot(1, 1 / slopes.up));

    return Math.max(across, upright);
}

/**
 * where the camera starts: looking at the middle of `graph` the way it looks
 * now, from as close as it can stand with every node and link FIT_MARGIN px
 * inside a frame of `frame`'s size, at every angle of the turn. Returns
 * `{position, center}`, what the library's cameraPosition is handed, or null
 * for a graph of no nodes, or of nodes the layout has not yet placed.
 *
 * Kept inside: each node's sphere at the height of its beat, and each point
 * the library drew each curved link through -- a type's loop to itself. A
 * straight link needs nothing of its own. It runs from the middle of one
 * sphere to the middle of another, and a line between two points that stay
 * inside all the way round stays inside too.
 *
 * The graph turns about the upright line through `center`, the middle of the
 * box around its spheres, where the library's own fit had it turn:
 * OrbitControls takes the camera round that line, looking at `center`, at the
 * same distance and the same height. So a point keeps its height and its
 * distance from the line however far the graph has turned, and how close the
 * camera can stand for it is worked out from those two. See closestFor.
 *
 * Note: the library's zoomToFit, which started the camera before, fits the
 *       eight corners of the box around the spheres, and a rounded graph lies
 *       well inside them. It fits them in a frame narrowed by about 80 px at
 *       the top and the bottom as well, and by as large a share at the sides.
 *       Measured at 1440x900 on the Training graph of 2026-12-09, it drew the
 *       graph across 40% of the frame's width and 49% of its height. This
 *       starts the camera about 1.3 times closer, and no closer will do: the
 *       graph is about one and a half times as deep as it is wide, and the
 *       turn brings its deep side round.
 *
 * Note: `camera` is the library's, as the last frame drew it. Its field of view
 *       is read, and the way it looks is kept: it starts out looking at
 *       `center` along the line it looks along now. So a camera that stood
 *       level -- as the library's does until a reader turns it -- starts level.
 *
 * Note: the library can say the layout has stopped a moment before it hands a
 *       new graph's nodes to the layout, which places them. A start worked out
 *       then would be no number at all, and a camera moved there would be lost
 *       for good: the next start reads the way it looks.
 */
export function startCamera(graph, camera, frame) {
    if (!graph.nodes.length) {
        return null;
    }

    const radius = (node) => sphereRadius(node.count) * (1 + SWELL);
    const [x, y, z] = ['x', 'y', 'z'].map((axis) => (
        Math.min(...graph.nodes.map((node) => node[axis] - radius(node)))
        + Math.max(...graph.nodes.map((node) => node[axis] + radius(node)))
    ) / 2);
    const center = { x: x, y: y, z: z };
    const back = new Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const slopes = {
        across: (tan * (frame.width - (2 * FIT_MARGIN))) / frame.height,
        up: (tan * (frame.height - (2 * FIT_MARGIN))) / frame.height,
    };
    const curves = graph.links.flatMap((link) => (link.__curve ? link.__curve.getPoints(CURVE_SEGMENTS) : []));
    const distance = Math.max(
        ...graph.nodes.map((node) => closestFor(node, radius(node), center, back, slopes)),
        ...curves.map((point) => closestFor(point, 0, center, back, slopes))
    );

    const position = {
        x: center.x + (back.x * distance),
        y: center.y + (back.y * distance),
        z: center.z + (back.z * distance),
    };

    if (![position.x, position.y, position.z].every(Number.isFinite)) {
        return null;
    }

    return { position: position, center: center };
}

//
// whether a pointer at `x` and `y` on the canvas is on `node`'s sphere as it is
// drawn there: within its radius, at the height of its beat, of its middle --
// or within `slack` px past that edge. The camera's right is the way across the
// canvas that radius is measured.
//
function onSphere(fg, node, x, y, slack = 0) {
    const right = new Vector3().setFromMatrixColumn(fg.camera().matrixWorld, 0);
    const r = sphereRadius(node.count) * (1 + SWELL);
    const at = fg.graph2ScreenCoords(node.x, node.y, node.z);
    const rim = fg.graph2ScreenCoords(node.x + (right.x * r), node.y + (right.y * r), node.z + (right.z * r));

    return Math.hypot(x - at.x, y - at.y) <= Math.hypot(rim.x - at.x, rim.y - at.y) + slack;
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
 *       pointer's push, stops the layout on its first frame, and moves the
 *       camera to a clicked node at once instead of flying it. Turning is the
 *       page's to say, through `turning`.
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
    const fitting = useRef(null);
    const away = useRef(false);
    const reported = useRef(null);
    const pointerAt = useRef(null);
    const spotRef = useRef(null);
    const rest = useRef(null);
    const held = useRef({ hovered: null, pinned: null });

    const [still] = useState(reducedMotion);
    const [size, setSize] = useState(() => frameSize(null));
    const [hovered, setHovered] = useState(null);
    const [pinned, setPinned] = useState(null);
    const [spot, setSpot] = useState(null);

    // the graph the camera has been put in place for, which is shown -- see fit
    const [placed, setPlaced] = useState(null);

    // the canvas's size, for the camera's start, which is worked out in a frame of its own
    const sized = useRef(size);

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

    // and wider along a pinned node's links -- see DOT_WIDTH_PINNED
    const dotWidth = useCallback(
        (link) => (pinnedNode && touches(link, pinnedNode.id) ? DOT_WIDTH_PINNED : DOT_WIDTH),
        [pinnedNode]
    );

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
    // the camera moved to its start, at once, on the first frame the graph is
    // drawn in -- see startCamera -- and the graph shown. It is laid out before
    // that frame, so it opens at its full size, where it stays. The library
    // calls this on every frame the layout runs, and whenever it stops: after
    // any change it is handed, and whenever a push of the pointer's has run
    // down. A camera moved back each time would take the graph out of the
    // reader's hands, so a graph is fitted once. A new graph is fitted anew.
    //
    // Note: the library calls this from a frame of its own, which can land
    //       after the view has gone and the ref with it.
    //
    // Note: fitted a frame later. The library runs the layout's step, and says
    //       so, before it draws the links where the layout put them, and works
    //       out a curved link's points only as it draws it -- so fitted at once,
    //       a loop would not be kept in the frame at all. And the camera is read
    //       as the last frame drew it, as the library's own fit read it.
    //
    // Note: hidden until then, as the frame before it was drawn from where the
    //       library first puts the camera, well back from the graph.
    //
    const fit = useCallback(() => {
        const fg = fgRef.current;

        if (!fg || fitted.current === graph) {
            return;
        }

        fitted.current = graph;
        cancelAnimationFrame(fitting.current);
        fitting.current = requestAnimationFrame(() => {
            const camera = fg.camera();

            fitting.current = null;
            camera.updateMatrixWorld();

            const start = startCamera(graph, camera, sized.current);

            if (start) {
                fg.cameraPosition(start.position, start.center, 0);
            }

            setPlaced(graph);
        });
    }, [graph]);

    //
    // the reader has taken the camera -- turned the graph, zoomed it, dragged a
    // node or clicked one to fly to it -- so the fit the layout would make when
    // it came to rest is not made, nor one already waiting for its frame: either
    // would take the camera back from them. `fitted` holds the graph the camera
    // is no longer the layout's to move for, and the graph is shown as it is.
    //
    const holdCamera = useCallback(() => {
        fitted.current = graph;
        cancelAnimationFrame(fitting.current);
        fitting.current = null;
        setPlaced(graph);
    }, [graph]);

    //
    // whether the pointer, at the spot it was last seen, is on `node` or no
    // more than EDGE_SLACK px past its edge. Never before the pointer has been
    // seen; nor once the view has gone, as the library can report on the
    // pointer from a frame of its own after the ref has emptied; nor with a
    // button held there, as a drag keeps no card -- see hover.
    //
    const nearEdge = useCallback((node) => {
        const fg = fgRef.current;
        const seen = pointerAt.current;

        if (!fg || !seen || seen.buttons !== 0) {
            return false;
        }

        const box = frameRef.current.getBoundingClientRect();

        return onSphere(fg, node, seen.x - box.left, seen.y - box.top, EDGE_SLACK);
    }, []);

    //
    // the node under the pointer, from the library -- unless the pointer has
    // left the canvas, where the library would go on finding nodes under the
    // last spot it saw it. What it last found is kept either way, in
    // `reported`, for the pointer's return. See the pointer's effect below.
    //
    // A node's card stays while the pointer is just off the node, though the
    // library has said it left: no more than EDGE_SLACK px past its edge, where
    // the library finds a node and loses it by turns under a still pointer. The
    // frames take the card away once the pointer is clear of that, whether the
    // pointer moved or the node did -- see below. Another node takes the card
    // at once.
    //
    // So does a drag, turning the graph or dragging a node: the card stays only
    // while the pointer has moved with no button held. The library says the
    // pointer left as every drag starts, wherever the pointer is, and says
    // nothing more until it ends. A button pressed with no move yet is a click
    // on its way, not a drag, and keeps the card.
    //
    const hover = useCallback((node) => {
        const shown = held.current.hovered;

        reported.current = node;

        if (away.current) {
            setHovered(null);
            return;
        }

        if (!node && shown && nearEdge(shown)) {
            return;
        }

        setHovered(node);
    }, [nearEdge]);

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
        holdCamera();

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
    }, [pinnedNode, still, holdCamera]);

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
    // a node the reader drags is not drawn back to where it was, and the layout
    // settles around where it is put: the places the pointer's push draws nodes
    // back to are let go of, and kept again from where they come to rest. See
    // the push's effect below.
    //
    const dragged = useCallback(() => {
        rest.current = null;
    }, []);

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

    // and the size the library was handed last, for the camera's start
    useLayoutEffect(() => {
        sized.current = size;
    }, [size]);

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

    //
    // the nodes the pointer's push leaves alone, for its force to read -- and
    // the node pointed at, for hover and the frames, which keep its card while
    // the pointer is near its edge
    //
    useLayoutEffect(() => {
        held.current = { hovered: hoveredNode, pinned: pinnedNode };
    }, [hoveredNode, pinnedNode]);

    //
    // the pull toward the middle -- see PULL -- handed to the layout as the view
    // mounts, before the layout has taken a step: the library lays a still
    // graph out in full before its first frame. The layout hands it each new
    // graph's nodes itself, and lets go of it with the view.
    //
    useLayoutEffect(() => {
        fgRef.current.d3Force('middle', pullToMiddle(PULL));
    }, []);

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

    //
    // the graph turns while the page says so -- and holds still while a node is
    // pointed at, so the node stays where the pointer is and its card with it. A
    // node a few px across, carried a few px a second, would slip out from under
    // a resting pointer within a second.
    //
    useEffect(() => {
        const controls = fgRef.current.controls();

        controls.autoRotate = turning && !hoveredNode;
        controls.autoRotateSpeed = TURN_SPEED;
    }, [turning, hoveredNode]);

    // what the canvas is, for assistive technology, as the 2D view's svg says
    useEffect(() => {
        const canvas = fgRef.current.renderer().domElement;

        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Knowledge graph of ${graph.nodes.length} node types`);
    }, [graph]);

    //
    // every frame: each sphere's glow and swell, lit or dimmed, at its beat --
    // held at the middle of it for a still graph -- the dust's turn, and the
    // card's place. A card kept for a pointer just off its node goes once the
    // pointer is clear of the node's edge, however it got clear: the pointer
    // moved, or the node did, as the wheel zooms or the layout runs. It goes as
    // well on the first frame after the pointer moves with a button held: the
    // library has said the pointer left already, and has nothing to say as a
    // drag starts. See hover.
    //
    // Only while the library has found nothing under the pointer. Once it has
    // found a node, the same one or another, that node's card is on its way:
    // the library looks from a frame of its own, which runs before this one,
    // and this frame still reads the node shown before -- measured against
    // it, the card on its way would be taken back, and the library would not
    // speak again until the pointer left the node it found.
    //
    useEffect(() => {
        const fg = fgRef.current;
        let request = null;

        const frame = (time) => {
            const seconds = time / 1000;
            const shown = held.current.hovered;

            graph.nodes.forEach((node, index) => {
                const sphere = spheres.current.get(node);

                if (sphere) {
                    glow(sphere, light.node(node), still ? 0.5 : pulse(seconds, index));
                }
            });

            if (!still) {
                dust.current.rotation.y = seconds * DUST_TURN;
            }

            if (shown && !reported.current && !nearEdge(shown)) {
                setHovered(null);
            }

            follow(fg);
            request = requestAnimationFrame(frame);
        };

        request = requestAnimationFrame(frame);

        return () => cancelAnimationFrame(request);
    }, [graph, light, still, follow, nearEdge]);

    //
    // a fit still waiting for its frame is for a graph no longer drawn, or a view
    // gone -- unless it is the next graph's. The library can lay a new graph out
    // and stop before this is let go of, and `fitted` then holds the new one.
    //
    useEffect(() => () => {
        if (fitted.current === graph) {
            cancelAnimationFrame(fitting.current);
            fitting.current = null;
        }
    }, [graph]);

    //
    // the reader's hand on the canvas.
    //
    // The library looks for the node under the pointer at the spot it last saw
    // it, every few frames, and never hears that the pointer has left -- so with
    // the graph turning, nodes passing under that spot would go on showing their
    // cards with nobody pointing. A pointer that leaves lets go of the node it
    // was on, and what the library finds is not listened to until it is back.
    //
    // Back on the node the library last found, it is shown that node: the
    // library speaks only when the node under the pointer changes, so a pointer
    // that comes back onto the node it left from would otherwise get no card.
    // Back anywhere else, or holding a button down, it is shown nothing until
    // the library finds what is there -- the node the library last found is
    // under the spot the pointer left, not under the pointer.
    //
    // Every move is kept, in `pointerAt`, as where the pointer was last seen,
    // with the buttons it held there: a card stays while the pointer is just
    // off its node with no button held, and hover and the frames measure how
    // far off from there. A button held keeps no card: the library says the
    // pointer left as every drag starts. See hover. The spot is kept as the
    // page has it, and read against where the frame is when it is measured.
    //
    // A button let go is kept too, as none held at the spot last seen: a drag
    // can end with no move after it, and the pointer resting there is not
    // dragging. The canvas holds the pointer while a button is down --
    // OrbitControls captures it -- so the pointerup comes up through the frame
    // wherever the button is let go.
    //
    // A drag -- turning the graph, or dragging a node -- and the wheel take the
    // camera. See holdCamera.
    //
    useEffect(() => {
        const frame = frameRef.current;

        const move = (event) => {
            pointerAt.current = { x: event.clientX, y: event.clientY, buttons: event.buttons };

            if (away.current) {
                const node = reported.current;
                const box = frame.getBoundingClientRect();

                away.current = false;
                setHovered(node && event.buttons === 0
                    && onSphere(fgRef.current, node, event.clientX - box.left, event.clientY - box.top)
                    ? node
                    : null);
            }

            if (event.buttons !== 0) {
                holdCamera();
            }
        };

        // a button let go, where the pointer was last seen -- if it has been
        const up = () => {
            if (pointerAt.current) {
                pointerAt.current = { ...pointerAt.current, buttons: 0 };
            }
        };

        const leave = () => {
            away.current = true;
            setHovered(null);
        };

        frame.addEventListener('pointermove', move);
        frame.addEventListener('pointerup', up);
        frame.addEventListener('pointerleave', leave);
        frame.addEventListener('wheel', holdCamera, { passive: true });

        return () => {
            frame.removeEventListener('pointermove', move);
            frame.removeEventListener('pointerup', up);
            frame.removeEventListener('pointerleave', leave);
            frame.removeEventListener('wheel', holdCamera);
        };
    }, [holdCamera]);

    //
    // nodes near the pointer drift away from it: a force of the layout's own,
    // pushing each node within PUSH_REACH px of the pointer on screen straight
    // away from it, across the screen -- along the camera's right and up, so the
    // push is the same whichever way the graph has turned.
    //
    // It pushes only while the pointer moves, and only once the camera is
    // fitted to the graph or the reader has taken it -- see `fitted` -- since
    // until then the layout is still settling. It never pushes the node pointed
    // at, the pinned one, or one the pointer is over and the library has not
    // yet said so: a pointer resting on a node keeps it, and the card with it,
    // and a click there lands on it. Nor the node in its reach nearest to it,
    // which is the one a pointer gliding onto a node is reaching for: pushed, it
    // went 8 to 9 px ahead of the pointer, out from under a sphere 5 or 6 px
    // across, and its card came late or not at all. Nothing is pushed while the
    // pointer holds anything down -- a node being dragged, or the graph being
    // turned -- or once it leaves the canvas.
    //
    // Note: a force on a layout at rest moves nothing. So a move that finds a
    //       node in its reach draws the layout's alpha toward PUSH_ALPHA, as
    //       the library's drag draws it toward 0.3, and starts the layout's
    //       countdown again; PUSH_MS after the last such move, or as the
    //       pointer leaves, alpha is let fall back, and the layout stops
    //       COOLDOWN_TICKS after that move. Never alpha 1, which lays the whole
    //       graph out afresh: one reheat moved the median node 33 units.
    //
    // Note: where each node rests is kept as the first push begins, once the
    //       layout has been at rest, and from then on every node is drawn back
    //       toward it -- see RETURN -- and the node pointed at and the pinned
    //       one are held where they are. A node the reader drags lets go of
    //       them all -- see `dragged` -- and they are kept again once the
    //       layout has settled.
    //
    // Note: held in place, not only stopped. The layout keeps the graph's
    //       middle where it is by moving every node, so a node only stopped
    //       moves as the push moves the rest: a pinned node, with the pointer
    //       circling it for three seconds, went 90 px off the middle of the
    //       canvas, where the camera had flown it.
    //
    // Note: the library's own layout is found in the scene, where it is a
    //       three.js object among the others. It is put there a moment after
    //       the view mounts, so it is looked for only when it is needed.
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
        let pushedAt = -Infinity;
        let holding = false;
        let alphaNow = 1;

        // where the node pointed at and the pinned one are held -- see below
        const stays = new Map();

        rest.current = null;

        const layout = () => fg.scene().children.find((object) => typeof object.d3AlphaTarget === 'function');

        // the camera's right and up, in the scene
        const aim = () => {
            const camera = fg.camera();

            right.setFromMatrixColumn(camera.matrixWorld, 0);
            up.setFromMatrixColumn(camera.matrixWorld, 1);
        };

        //
        // where `node` is from the pointer on the canvas, as `dx`, `dy` and
        // `away`, in px, and how many px of the canvas a unit of the scene is
        // where it stands, as `scale` -- or null for a node out of reach,
        // pointed at, pinned, or under the pointer: within its sphere's radius
        // on the canvas, at the height of its beat
        //
        const reach = (node) => {
            if (node === held.current.hovered || node === held.current.pinned) {
                return null;
            }

            const at = fg.graph2ScreenCoords(node.x, node.y, node.z);
            const dx = at.x - pointer.x;
            const dy = at.y - pointer.y;
            const away = Math.hypot(dx, dy);

            if (away > PUSH_REACH) {
                return null;
            }

            const r = sphereRadius(node.count) * (1 + SWELL);
            const rim = fg.graph2ScreenCoords(node.x + (right.x * r), node.y + (right.y * r), node.z + (right.z * r));
            const size = Math.hypot(rim.x - at.x, rim.y - at.y);

            return away > size ? { dx: dx, dy: dy, away: away, scale: size / r } : null;
        };

        // the layout's alpha let fall back after a push
        const letUp = () => {
            if (holding) {
                holding = false;
                layout().d3AlphaTarget(0);
            }
        };

        //
        // the nodes the pointer pushes, each with where it is from the pointer:
        // those in its reach, but the nearest -- see above
        //
        const pushed = () => {
            const near = new Map();
            let nearest = null;

            graph.nodes.forEach((node) => {
                const at = reach(node);

                if (at) {
                    near.set(node, at);

                    if (!nearest || at.away < near.get(nearest).away) {
                        nearest = node;
                    }
                }
            });

            near.delete(nearest);

            return near;
        };

        fg.d3Force('pointer', (alpha) => {
            const homes = rest.current;
            const { hovered, pinned } = held.current;
            // no push without rest places, a drag having let go of them since -- see move
            const pushing = homes !== null && pointer !== null && performance.now() - pushedAt <= PUSH_MS;
            let nodes = null;

            alphaNow = alpha;

            if (pushing) {
                aim();
                nodes = pushed();
            } else {
                letUp();
            }

            stays.forEach((stay, node) => {
                if (!homes || (node !== hovered && node !== pinned)) {
                    stays.delete(node);
                }
            });

            graph.nodes.forEach((node) => {
                if (homes && (node === hovered || node === pinned)) {
                    if (!stays.has(node)) {
                        stays.set(node, { x: node.x, y: node.y, z: node.z });
                    }

                    const stay = stays.get(node);

                    node.x = stay.x;
                    node.y = stay.y;
                    node.z = stay.z;
                    node.vx = 0;
                    node.vy = 0;
                    node.vz = 0;
                    return;
                }

                if (homes) {
                    const home = homes.get(node);

                    node.vx += (home.x - node.x) * RETURN;
                    node.vy += (home.y - node.y) * RETURN;
                    node.vz += (home.z - node.z) * RETURN;
                }

                const near = nodes ? nodes.get(node) : null;

                if (!near) {
                    return;
                }

                //
                // PUSH is in px, and the scene's units are as many px as `scale`
                // where the node stands. The screen's y runs down the canvas, and
                // the camera's up runs up it.
                //
                const k = (PUSH * (1 - (near.away / PUSH_REACH))) / (near.away * near.scale);

                node.vx += ((right.x * near.dx) - (up.x * near.dy)) * k;
                node.vy += ((right.y * near.dx) - (up.y * near.dy)) * k;
                node.vz += ((right.z * near.dx) - (up.z * near.dy)) * k;
            });
        });

        const move = (event) => {
            if (event.buttons !== 0) {
                pointer = null;
                return;
            }

            const box = frame.getBoundingClientRect();

            pointer = { x: event.clientX - box.left, y: event.clientY - box.top };

            if (fitted.current !== graph) {
                return;
            }

            aim();

            if (pushed().size === 0) {
                return;
            }

            //
            // nothing is pushed until where each node rests is kept, once the
            // layout has been at rest. Pushed before then -- just after a node
            // was dragged, say -- nothing would draw the nodes back, and the
            // shape the pointer pushed them into would be kept as where they
            // rest.
            //
            if (!rest.current) {
                if (alphaNow >= REST_ALPHA) {
                    return;
                }

                rest.current = new Map(graph.nodes.map((node) => [node, { x: node.x, y: node.y, z: node.z }]));
            }

            pushedAt = performance.now();
            holding = true;
            layout().d3AlphaTarget(PUSH_ALPHA).resetCountdown();
        };

        const leave = () => {
            pointer = null;
            letUp();
        };

        frame.addEventListener('pointermove', move);
        frame.addEventListener('pointerleave', leave);

        return () => {
            frame.removeEventListener('pointermove', move);
            frame.removeEventListener('pointerleave', leave);
            fg.d3Force('pointer', null);
            letUp();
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
        <div
            className={placed === graph ? 'graph-3d-frame' : 'graph-3d-frame graph-3d-placing'}
            ref={frameRef}
            style={hoveredNode ? POINTING : undefined}
        >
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
                linkDirectionalParticleWidth={dotWidth}
                linkDirectionalParticleSpeed={DOT_SPEED}
                warmupTicks={SETTLE_TICKS}
                cooldownTicks={still ? 0 : COOLDOWN_TICKS}
                cooldownTime={Infinity}
                onEngineTick={fit}
                onEngineStop={fit}
                onNodeHover={hover}
                onNodeClick={pin}
                onNodeDrag={dragged}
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
    DOT_WIDTH_PINNED,
    DOT_SPEED,
    SELF_CURVE,
    TURN_SPEED,
    COOLDOWN_TICKS,
    FIT_MARGIN,
    CURVE_SEGMENTS,
    FLY_MS,
    FLY_BACK,
    SETTLE_TICKS,
    PULL,
    PUSH_REACH,
    PUSH,
    PUSH_MS,
    PUSH_ALPHA,
    REST_ALPHA,
    RETURN,
    DUST_COUNT,
    DUST_INNER,
    DUST_DEPTH,
    DUST_SIZE,
    DUST_OPACITY,
    DUST_TURN,
    DUST_LIGHT,
    DUST_DARK,
    STILL_PX,
    EDGE_SLACK,
};
