/**
 * graph-3d-drawing.test.jsx: what the 3D view draws, and in what colors.
 *
 * The 3D view draws the 2D view's graph, and a reader switching between the two
 * has to find the same graph in the same colors: each type in its namespace's
 * color, each link in its origin's at the 2D view's opacity at rest, on the
 * page's own background -- and, when the page changes theme, every one of them
 * following it where it stands, as the 2D view's do, without a node moving.
 * Nothing fails when one of them drifts: the graph still draws, in colors the
 * legend beside it no longer names.
 *
 * What the 3D view adds is held here too: a sphere's size from its type's
 * count, on a log scale, and the field of dust behind the graph.
 *
 * So this suite holds:
 *
 *   - the helpers the drawing is read from -- sphereRadius, buildGraph,
 *     neighborsOf and dustCloud -- directly
 *   - each sphere as it is made: its size, its color and its glow
 *   - what the library is handed to draw the links, their dots and the
 *     background, in either theme
 *   - the dust, in the scene and in the page's gray
 *   - a change of theme or palette: the same spheres and dust painted again,
 *     nothing made again, and the layout left where it is
 *   - what the canvas says it is, for assistive technology
 *   - the pull toward the middle the layout is handed, which keeps a type
 *     linked to nothing from drifting out, and with it the camera's fit
 *
 * The library and three.js are stood in for -- see __stubs__/ -- since jest can
 * load neither and jsdom has no WebGL, so what is read here is what the view
 * hands them. Frames are held back: requestAnimationFrame runs nothing, so every
 * sphere is read as it was made rather than at some point of its beat.
 */

import React from 'react';
import { render, act } from '@testing-library/react';

import Graph3D, {
    sphereRadius,
    buildGraph,
    neighborsOf,
    dustCloud,
    pullToMiddle,
    RADIUS,
    SPHERE_WIDTH_SEGMENTS,
    SPHERE_HEIGHT_SEGMENTS,
    GLOW_MADE,
    DOT_WIDTH,
    DOT_SPEED,
    SELF_CURVE,
    SETTLE_TICKS,
    PULL,
    DUST_COUNT,
    DUST_INNER,
    DUST_DEPTH,
    DUST_SIZE,
    DUST_OPACITY,
    DUST_LIGHT,
    DUST_DARK,
} from '../../import/animation/graph-3d.jsx';
import { TAIL, LINK_REST } from '../../import/animation/graph-explorer.jsx';
import { assignNamespaceColors, originColor } from '../../import/animation/encoding.js';
import {
    colors,
    colors_dark,
    colors_categorical,
    color_tail,
    themeColors,
    translucent,
} from '../../import/general/colors.js';
// the stand-in, as jest.config.js maps it in
import { latestGraph, holdObjects } from 'react-force-graph-3d';

//
// the radius a sphere gains for every tenfold more nodes: the view's
// RADIUS_PER_DECADE, which it keeps to itself
//
const PER_DECADE = 1.1;

const uri = (path) => `https://example.com/ontology/${path}`;

//
// two namespaces, and a link of each origin between two types, with one more
// from a type to itself
//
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
        ca: { src_type: 'sec_C', dst_type: 'bls_A', relation: 'owl:sameAs', origin: 'unification', count: 1 },
        bb: { src_type: 'bls_B', dst_type: 'bls_B', relation: 'r3', origin: 'raw', count: 4 },
    },
};

//
// nine namespaces of one type each. Ranked by name, the first eight take the
// chart's eight colors, and the ninth a shade of the tail, which follows the page
//
const NINE = ['ns1', 'ns2', 'ns3', 'ns4', 'ns5', 'ns6', 'ns7', 'ns8', 'ns9'];

const wide = {
    version: '1',
    node_types: Object.fromEntries(NINE.map((namespace) => [
        `${namespace}_T`,
        { count: 10, source_type_uri: uri(`${namespace}/T`) },
    ])),
    edge_types: {},
};

// the same two namespaces, with 'sec' now the larger
const flipped = {
    version: '1',
    node_types: {
        bls_A: { count: 100, source_type_uri: uri('bls/A') },
        sec_C: { count: 1, source_type_uri: uri('sec/C') },
        sec_D: { count: 5, source_type_uri: uri('sec/D') },
    },
    edge_types: {},
};

// two types of one namespace, for the edge types buildGraph merges
const TWO = {
    a_A: { count: 1, source_type_uri: uri('a/A') },
    a_B: { count: 1, source_type_uri: uri('a/B') },
};

const ORIGINS = ['raw', 'enrichment', 'unification'];

beforeEach(() => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
});

afterEach(() => {
    holdObjects(false);
    jest.restoreAllMocks();
});

function draw(props = {}) {
    const utils = render(<Graph3D data={schema} {...props} />);

    return { ...utils, graph: latestGraph() };
}

// the node the library was handed for type `id`, and the sphere made for it
const nodeOf = (graph, id) => graph.props.graphData.nodes.find((node) => node.id === id);
const sphereOf = (graph, id) => graph.objects.get(nodeOf(graph, id));
const colorOf = (graph, id) => sphereOf(graph, id).material.color.value;

// the link of `origin` between two different types, and the one from a type to itself
const linkOf = (graph, origin) => graph.props.graphData.links
    .find((link) => link.origin === origin && link.source !== link.target);
const loopOf = (graph) => graph.props.graphData.links.find((link) => link.source === link.target);

//
// the dust: the one object the view adds to the scene, which holds the
// library's own layout from the moment it mounts
//
const dustOf = (graph) => graph.scene.children.find((child) => child !== graph.layout);

// a point of the dust's field, and how far each point is from the middle
const pointOf = (field, at) => [field[at * 3], field[(at * 3) + 1], field[(at * 3) + 2]];
const distances = (field) => Array.from({ length: field.length / 3 }, (_, at) => Math.hypot(...pointOf(field, at)));

describe('sphereRadius', () => {
    it('draws a type of one node at the least radius', () => {
        expect(sphereRadius(1)).toBe(RADIUS);
    });

    it('grows by the same step for every tenfold more nodes, up to tens of millions', () => {
        //
        // counts in a published build run from one to tens of millions, and a
        // radius in proportion would draw most types as specks beside a few
        // planets
        //
        for (let decade = 0; decade <= 7; decade += 1) {
            expect(sphereRadius(10 ** decade)).toBeCloseTo(RADIUS + (PER_DECADE * decade), 10);
        }
    });

    it('grows between the decades on the same log scale', () => {
        expect(sphereRadius(Math.sqrt(10))).toBeCloseTo(RADIUS + (PER_DECADE / 2), 10);
        expect(sphereRadius(500)).toBeCloseTo(RADIUS + (PER_DECADE * Math.log10(500)), 10);
    });

    it.each([
        ['a count under one', 0.5],
        ['a count of zero', 0],
        ['a count below zero', -4],
        ['a missing count', undefined],
        ['a count of null', null],
        ['a count that is not a number', NaN],
        ['a count that is a word', 'many'],
    ])('draws %s as a single node', (said, count) => {
        expect(sphereRadius(count)).toBe(RADIUS);
    });
});

describe('buildGraph', () => {
    it('hands the library each type as its id, its count and its namespace', () => {
        //
        // the namespace as the 2D view reads it: the vocabulary the uri names,
        // and the type's id where there is no uri
        //
        const graph = buildGraph({
            node_types: {
                jolts_Rate: { count: 12, source_type_uri: uri('bls/jolts/Rate') },
                market_quotes_Snapshot: { count: 3 },
            },
            edge_types: {},
        });

        expect(graph).toEqual({
            nodes: [
                { id: 'jolts_Rate', count: 12, namespace: 'bls/jolts' },
                { id: 'market_quotes_Snapshot', count: 3, namespace: 'market/quotes' },
            ],
            links: [],
        });
    });

    it('merges the edge types joining two types with one origin into one link, whichever way they run', () => {
        //
        // each would carry dots of its own, and a pair of types joined by three
        // relations would look three times as busy down one line
        //
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                one: { src_type: 'a_A', dst_type: 'a_B', relation: 'r1', origin: 'raw', count: 10 },
                two: { src_type: 'a_B', dst_type: 'a_A', relation: 'r2', origin: 'raw', count: 5 },
                three: { src_type: 'a_A', dst_type: 'a_B', relation: 'r3', origin: 'raw', count: 1 },
            },
        });

        expect(graph.links).toEqual([
            { source: 'a_A', target: 'a_B', origin: 'raw', count: 16, relations: ['r1', 'r2', 'r3'] },
        ]);
    });

    it('reads a missing count as none, alone or merged', () => {
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                bare: { src_type: 'a_A', dst_type: 'a_B', relation: 'r1', origin: 'raw' },
                counted: { src_type: 'a_B', dst_type: 'a_A', relation: 'r2', origin: 'raw', count: 5 },
                again: { src_type: 'a_A', dst_type: 'a_B', relation: 'r3', origin: 'raw' },
                alone: { src_type: 'a_A', dst_type: 'a_B', relation: 'r4', origin: 'enrichment' },
            },
        });

        expect(graph.links.map((link) => [link.origin, link.count])).toEqual([['raw', 5], ['enrichment', 0]]);
    });

    it('runs a merged link the way the first edge type it stands for runs', () => {
        //
        // which is the way its dots travel
        //
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                back: { src_type: 'a_B', dst_type: 'a_A', relation: 'r2', origin: 'raw', count: 5 },
                ahead: { src_type: 'a_A', dst_type: 'a_B', relation: 'r1', origin: 'raw', count: 10 },
            },
        });

        expect(graph.links).toEqual([
            { source: 'a_B', target: 'a_A', origin: 'raw', count: 15, relations: ['r2', 'r1'] },
        ]);
    });

    it('keeps links of different origins apart, so each keeps its color', () => {
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                raw: { src_type: 'a_A', dst_type: 'a_B', relation: 'r', origin: 'raw', count: 1 },
                enriched: { src_type: 'a_A', dst_type: 'a_B', relation: 'r', origin: 'enrichment', count: 2 },
                same: { src_type: 'a_B', dst_type: 'a_A', relation: 'owl:sameAs', origin: 'unification', count: 3 },
            },
        });

        expect(graph.links).toEqual([
            { source: 'a_A', target: 'a_B', origin: 'raw', count: 1, relations: ['r'] },
            { source: 'a_A', target: 'a_B', origin: 'enrichment', count: 2, relations: ['r'] },
            { source: 'a_B', target: 'a_A', origin: 'unification', count: 3, relations: ['owl:sameAs'] },
        ]);
    });

    it('keeps a link from a type to itself, and merges two of one origin', () => {
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                first: { src_type: 'a_A', dst_type: 'a_A', relation: 'r1', origin: 'raw', count: 2 },
                second: { src_type: 'a_A', dst_type: 'a_A', relation: 'r2', origin: 'raw', count: 3 },
            },
        });

        expect(graph.links).toEqual([
            { source: 'a_A', target: 'a_A', origin: 'raw', count: 5, relations: ['r1', 'r2'] },
        ]);
    });

    it('drops an edge to or from a type the schema does not carry', () => {
        //
        // the library lays the graph out outside React, and an edge to no node
        // there throws where nothing can catch it
        //
        const graph = buildGraph({
            node_types: TWO,
            edge_types: {
                kept: { src_type: 'a_A', dst_type: 'a_B', relation: 'r1', origin: 'raw', count: 1 },
                toNothing: { src_type: 'a_A', dst_type: 'gone', relation: 'r2', origin: 'raw', count: 1 },
                fromNothing: { src_type: 'gone', dst_type: 'a_B', relation: 'r3', origin: 'raw', count: 1 },
            },
        });

        expect(graph.links).toEqual([
            { source: 'a_A', target: 'a_B', origin: 'raw', count: 1, relations: ['r1'] },
        ]);
    });

    it.each([
        ['no schema', null],
        ['an undefined schema', undefined],
        ['a schema without node types', { edge_types: {} }],
        ['a schema without edge types', { node_types: TWO }],
    ])('builds an empty graph from %s', (said, data) => {
        expect(buildGraph(data)).toEqual({ nodes: [], links: [] });
    });
});

describe('neighborsOf', () => {
    const graph = {
        nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
        links: [
            { source: 'a', target: 'b' },
            { source: 'b', target: 'c' },
            { source: 'c', target: 'c' },
            { source: 'b', target: 'a' },
            { source: 'd', target: 'd' },
        ],
    };

    // each type's neighbors, by id, in order
    const listed = (neighbors) => Object.fromEntries([...neighbors].map(([id, near]) => [id, [...near].sort()]));

    it('lists each type\'s neighbors, leaving out a link to itself', () => {
        //
        // a type that relates to itself is not thereby connected to anything,
        // and the card's count would otherwise say it was
        //
        expect(listed(neighborsOf(graph))).toEqual({
            a: ['b'],
            b: ['a', 'c'],
            c: ['b'],
            d: [],
        });
    });

    it('reads a link\'s ends as the nodes the layout swaps in for their ids', () => {
        const byId = new Map(graph.nodes.map((node) => [node.id, node]));
        const laidOut = {
            nodes: graph.nodes,
            links: graph.links.map((link) => ({ source: byId.get(link.source), target: byId.get(link.target) })),
        };

        expect(listed(neighborsOf(laidOut))).toEqual(listed(neighborsOf(graph)));
    });
});

describe('each sphere', () => {
    const palette = new Map([['bls', '#123456'], ['sec', '#654321']]);

    it('is one of a kind, made for each type the library holds', () => {
        const { graph } = draw({ palette });

        expect(graph.props.graphData).toEqual(buildGraph(schema));
        expect(graph.objects.size).toBe(3);
        expect(new Set(graph.objects.values()).size).toBe(3);
        graph.objects.forEach((sphere) => expect(sphere.type).toBe('Mesh'));
    });

    it('is a sphere sized by its type\'s count, with the segments to look round', () => {
        const { graph } = draw({ palette });

        graph.props.graphData.nodes.forEach((node) => {
            const { geometry } = graph.objects.get(node);

            expect(geometry.type).toBe('SphereGeometry');
            expect(geometry.parameters).toEqual({
                radius: sphereRadius(node.count),
                widthSegments: SPHERE_WIDTH_SEGMENTS,
                heightSegments: SPHERE_HEIGHT_SEGMENTS,
            });
        });
    });

    it('is larger for a type of more nodes', () => {
        const { graph } = draw({ palette });
        const radius = (id) => sphereOf(graph, id).geometry.parameters.radius;

        expect(radius('sec_C')).toBe(RADIUS);
        expect(radius('bls_A')).toBeCloseTo(RADIUS + (2 * PER_DECADE), 10);
        expect(radius('bls_B')).toBeCloseTo(RADIUS + (3 * PER_DECADE), 10);
    });

    it('is made in its namespace\'s color, and glows in the same color', () => {
        const { graph } = draw({ palette });

        [['bls_A', '#123456'], ['bls_B', '#123456'], ['sec_C', '#654321']].forEach(([id, color]) => {
            const { material } = sphereOf(graph, id);

            expect(material.type).toBe('MeshLambertMaterial');
            expect(material.color.value).toBe(color);
            expect(material.emissive.value).toBe(color);
        });
    });

    it('is made glowing at GLOW_MADE, and able to be dimmed', () => {
        //
        // the glow it has for the moment before its first frame; and a dimmed
        // node is drawn see-through, which its material must be made able to be
        //
        const { graph } = draw({ palette });

        graph.objects.forEach((sphere) => {
            expect(sphere.material.emissiveIntensity).toBe(GLOW_MADE);
            expect(sphere.material.transparent).toBe(true);
        });
    });
});

describe('a namespace\'s color', () => {
    it('is ranked over the graph the view was given when the page hands down no palette', () => {
        //
        // as the 2D view does for a caller holding only a slice: the namespace of
        // the most types takes the first of the chart's colors
        //
        const { graph } = draw();
        const ranked = assignNamespaceColors(graph.props.graphData.nodes, TAIL, 'light');

        expect(colorOf(graph, 'bls_A')).toBe(colors_categorical[0]);
        expect(colorOf(graph, 'bls_B')).toBe(colors_categorical[0]);
        expect(colorOf(graph, 'sec_C')).toBe(colors_categorical[1]);
        graph.props.graphData.nodes.forEach((node) => {
            expect(colorOf(graph, node.id)).toBe(ranked.get(node.namespace));
        });
    });

    it.each(['light', 'dark'])('shades a namespace past the chart\'s eight colors on a %s page, as the 2D view does', (theme) => {
        //
        // shaded rather than rolled into one gray, since a legend that says 'and
        // 9 others' is not a legend -- and toward the page, whichever it is
        //
        const { graph } = draw({ data: wide, theme });

        NINE.slice(0, 8).forEach((namespace, at) => {
            expect(colorOf(graph, `${namespace}_T`)).toBe(colors_categorical[at]);
        });
        expect(colorOf(graph, 'ns9_T')).toBe(color_tail(0, 1, theme));
    });

    it.each([
        ['light', colors['gray-5']],
        ['dark', colors_dark['gray-5']],
    ])('is the %s page\'s quiet gray for a namespace the palette lacks', (theme, gray) => {
        const { graph } = draw({ palette: new Map([['bls', '#123456']]), theme });

        expect(colorOf(graph, 'bls_A')).toBe('#123456');
        expect(colorOf(graph, 'sec_C')).toBe(gray);
        expect(sphereOf(graph, 'sec_C').material.emissive.value).toBe(gray);
    });

    it('is ranked afresh over new data', () => {
        const { graph, rerender } = draw();

        rerender(<Graph3D data={flipped} />);

        expect(colorOf(graph, 'sec_C')).toBe(colors_categorical[0]);
        expect(colorOf(graph, 'sec_D')).toBe(colors_categorical[0]);
        expect(colorOf(graph, 'bls_A')).toBe(colors_categorical[1]);
    });
});

describe('the links', () => {
    it.each(['light', 'dark'])('take their origin\'s color at the 2D view\'s opacity at rest, on a %s page', (theme) => {
        //
        // the library multiplies its own opacity by the alpha of the color it
        // is handed, so each link's opacity travels in its color
        //
        const { graph } = draw({ theme });

        ORIGINS.forEach((origin) => {
            expect(graph.props.linkColor(linkOf(graph, origin)))
                .toBe(translucent(originColor(origin, theme), LINK_REST));
        });
        expect(graph.props.linkColor(loopOf(graph))).toBe(translucent(originColor('raw', theme), LINK_REST));
        expect(graph.props.linkOpacity).toBe(1);
    });

    it('draws a raw link in each page\'s own gray, and the other two in the colors the legend names on either', () => {
        //
        // raw gray, enrichment blue, owl:sameAs orange
        //
        const onLight = draw().graph;
        const onDark = draw({ theme: 'dark' }).graph;
        const color = (graph, origin) => graph.props.linkColor(linkOf(graph, origin));

        expect(color(onLight, 'raw')).toBe(translucent(colors['gray-5'], LINK_REST));
        expect(color(onDark, 'raw')).toBe(translucent(colors_dark['gray-5'], LINK_REST));
        expect(color(onLight, 'enrichment')).toBe(translucent(colors_categorical[0], LINK_REST));
        expect(color(onLight, 'unification')).toBe(translucent(colors_categorical[1], LINK_REST));
        expect(color(onDark, 'enrichment')).toBe(color(onLight, 'enrichment'));
        expect(color(onDark, 'unification')).toBe(color(onLight, 'unification'));
    });

    it.each(['light', 'dark'])('carry dots in their origin\'s color at full strength, on a %s page', (theme) => {
        const { graph } = draw({ theme });

        ORIGINS.forEach((origin) => {
            expect(graph.props.linkDirectionalParticleColor(linkOf(graph, origin))).toBe(originColor(origin, theme));
        });
    });

    it('carry dots of the view\'s own width and speed, every link alike with nothing pinned', () => {
        //
        // a pinned node's links carry wider dots -- see the interaction suite
        //
        const { graph } = draw();
        const { links } = graph.props.graphData;

        expect(links).toHaveLength(4);
        links.forEach((link) => {
            expect(graph.props.linkDirectionalParticleWidth(link)).toBe(DOT_WIDTH);
        });
        expect(graph.props.linkDirectionalParticleSpeed).toBe(DOT_SPEED);
    });

    it('bend only from a type to itself, so that link can be seen', () => {
        const { graph } = draw();

        expect(graph.props.linkCurvature(loopOf(graph))).toBe(SELF_CURVE);
        ORIGINS.forEach((origin) => {
            expect(graph.props.linkCurvature(linkOf(graph, origin))).toBe(0);
        });
    });

    it('still bend from a type to itself once the layout has swapped their ends for nodes', () => {
        const { graph } = draw();
        const a = nodeOf(graph, 'bls_A');
        const b = nodeOf(graph, 'bls_B');

        expect(graph.props.linkCurvature({ source: b, target: b, origin: 'raw' })).toBe(SELF_CURVE);
        expect(graph.props.linkCurvature({ source: a, target: b, origin: 'raw' })).toBe(0);
    });
});

describe('what else the library is handed', () => {
    it('is an empty graph without data, and makes no sphere', () => {
        render(<Graph3D />);

        const graph = latestGraph();

        expect(graph.props.graphData).toEqual({ nodes: [], links: [] });
        expect(graph.objects.size).toBe(0);
    });

    it('names neither a node nor a link in a box of its own', () => {
        //
        // the card names a node, and nothing names a link, as in the 2D view
        //
        const { graph } = draw();

        expect(graph.props.nodeLabel(nodeOf(graph, 'bls_A'))).toBe('');
        expect(graph.props.linkLabel(linkOf(graph, 'raw'))).toBe('');
    });

    it('turns the graph with the orbit controls, and shows no help of its own for them', () => {
        const { graph } = draw();

        expect(graph.props.controlType).toBe('orbit');
        expect(graph.props.showNavInfo).toBe(false);
    });

    it.each([
        ['light', colors['white-1']],
        ['dark', colors_dark['white-1']],
    ])('draws on the %s page\'s own background', (theme, page) => {
        const { graph } = draw({ theme });

        expect(graph.props.backgroundColor).toBe(page);
        expect(graph.props.backgroundColor).toBe(themeColors(theme)['white-1']);
    });
});

describe('dustCloud', () => {
    it('is DUST_COUNT points, each an x, a y and a z', () => {
        const field = dustCloud();

        expect(field).toBeInstanceOf(Float32Array);
        expect(field).toHaveLength(DUST_COUNT * 3);
    });

    it('keeps every point in the shell from DUST_INNER to DUST_INNER + DUST_DEPTH out', () => {
        const far = distances(dustCloud());

        expect(far).toHaveLength(DUST_COUNT);
        expect(Math.min(...far)).toBeGreaterThanOrEqual(DUST_INNER);
        expect(Math.max(...far)).toBeLessThanOrEqual(DUST_INNER + DUST_DEPTH);
    });

    it('fills the depth of the shell rather than one sphere of it', () => {
        const far = distances(dustCloud());

        expect(Math.min(...far)).toBeLessThan(DUST_INNER + (DUST_DEPTH / 4));
        expect(Math.max(...far)).toBeGreaterThan(DUST_INNER + (DUST_DEPTH * 3 / 4));
    });

    it('spreads its points through every direction around the graph', () => {
        const field = dustCloud();
        const octants = new Set();

        for (let at = 0; at < DUST_COUNT; at += 1) {
            octants.add(pointOf(field, at).map((value) => (value < 0 ? '-' : '+')).join(''));
        }

        expect(octants.size).toBe(8);
    });

    it('is the same field every time it is made', () => {
        expect(dustCloud()).toEqual(dustCloud());
    });

    it('is drawn from a sequence it is handed, three numbers to a point', () => {
        //
        // an eighth, which the cube root takes halfway through the shell's depth;
        // a quarter turn around; and level with the middle. Every point is
        // straight up, halfway through the shell.
        //
        const draws = [0.125, 0.25, 0.5];
        let drawn = 0;
        const random = jest.fn(() => {
            const next = draws[drawn % draws.length];

            drawn += 1;
            return next;
        });
        const field = dustCloud(random);

        expect(random).toHaveBeenCalledTimes(DUST_COUNT * 3);
        for (let at = 0; at < DUST_COUNT; at += 1) {
            const [x, y, z] = pointOf(field, at);

            expect(x).toBeCloseTo(0, 6);
            expect(y).toBeCloseTo(DUST_INNER + (DUST_DEPTH / 2), 3);
            expect(z).toBeCloseTo(0, 6);
        }
    });

    it('puts a draw of 0 on the inside of the shell, and a draw of 1 on its outside', () => {
        const inside = distances(dustCloud(() => 0));
        const outside = distances(dustCloud(() => 1));

        expect(Math.min(...inside)).toBeCloseTo(DUST_INNER, 3);
        expect(Math.max(...inside)).toBeCloseTo(DUST_INNER, 3);
        expect(Math.min(...outside)).toBeCloseTo(DUST_INNER + DUST_DEPTH, 3);
        expect(Math.max(...outside)).toBeCloseTo(DUST_INNER + DUST_DEPTH, 3);
    });
});

describe('the dust behind the graph', () => {
    it('is added to the scene once, as the field dustCloud makes', () => {
        const { graph } = draw();
        const dust = dustOf(graph);
        const position = dust.geometry.getAttribute('position');

        expect(graph.scene.children).toHaveLength(2);
        expect(graph.scene.children).toContain(graph.layout);
        expect(graph.scene.add).toHaveBeenCalledTimes(1);
        expect(graph.scene.add).toHaveBeenCalledWith(dust);
        expect(dust.type).toBe('Points');
        expect(position.itemSize).toBe(3);
        expect(position.array).toEqual(dustCloud());
    });

    it.each([
        ['light', DUST_LIGHT],
        ['dark', DUST_DARK],
    ])('is drawn in the %s page\'s gray, in small, faint, see-through points', (theme, gray) => {
        const { graph } = draw({ theme });
        const { material } = dustOf(graph);

        expect(material.type).toBe('PointsMaterial');
        expect(material.color.value).toBe(gray);
        expect(material.size).toBe(DUST_SIZE);
        expect(material.opacity).toBe(DUST_OPACITY);
        expect(material.transparent).toBe(true);
    });
});

//
// a reader pressed a button in the header, or the page's palette changed with
// it: the spheres and the dust there are painted again where they stand, as the
// 2D view's are. A sphere made again would be a node the library places again,
// and a graph handed over again a layout it runs again.
//
describe('a change of theme or palette', () => {
    // what has to come through the change the same object it went in
    function holding(graph) {
        return {
            data: graph.props.graphData,
            make: graph.props.nodeThreeObject,
            spheres: new Map(graph.objects),
            materials: new Map([...graph.objects].map(([node, sphere]) => [node, sphere.material])),
            dust: dustOf(graph),
        };
    }

    function expectStanding(graph, held) {
        expect(graph.props.graphData).toBe(held.data);
        expect(graph.props.nodeThreeObject).toBe(held.make);
        expect(graph.objects.size).toBe(held.spheres.size);
        held.spheres.forEach((sphere, node) => {
            expect(graph.objects.get(node)).toBe(sphere);
            expect(sphere.material).toBe(held.materials.get(node));
        });
        expect(graph.scene.children).toHaveLength(2);
        expect(graph.scene.children).toContain(graph.layout);
        expect(dustOf(graph)).toBe(held.dust);
        expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
    }

    it('paints the spheres, the dust and the background where they stand when the page changes theme', () => {
        const { graph, rerender } = draw({ data: wide });
        const held = holding(graph);
        const tail = sphereOf(graph, 'ns9_T');
        const first = sphereOf(graph, 'ns1_T');

        rerender(<Graph3D data={wide} theme='dark' />);

        expectStanding(graph, held);
        expect(tail.material.color.value).toBe(color_tail(0, 1, 'dark'));
        expect(tail.material.emissive.value).toBe(color_tail(0, 1, 'dark'));
        expect(first.material.color.value).toBe(colors_categorical[0]);
        expect(held.dust.material.color.value).toBe(DUST_DARK);
        expect(graph.props.backgroundColor).toBe(colors_dark['white-1']);

        rerender(<Graph3D data={wide} theme='light' />);

        expectStanding(graph, held);
        expect(tail.material.color.value).toBe(color_tail(0, 1, 'light'));
        expect(tail.material.emissive.value).toBe(color_tail(0, 1, 'light'));
        expect(held.dust.material.color.value).toBe(DUST_LIGHT);
        expect(graph.props.backgroundColor).toBe(colors['white-1']);
    });

    it('paints a namespace the palette lacks in the new page\'s gray, where it stands', () => {
        const palette = new Map([['bls', '#123456']]);
        const { graph, rerender } = draw({ palette });
        const held = holding(graph);
        const lacking = sphereOf(graph, 'sec_C');

        rerender(<Graph3D data={schema} palette={palette} theme='dark' />);

        expectStanding(graph, held);
        expect(lacking.material.color.value).toBe(colors_dark['gray-5']);
        expect(lacking.material.emissive.value).toBe(colors_dark['gray-5']);
        expect(colorOf(graph, 'bls_A')).toBe('#123456');
    });

    it('paints the spheres where they stand when the palette changes', () => {
        const { graph, rerender } = draw({ palette: new Map([['bls', '#123456'], ['sec', '#654321']]) });
        const held = holding(graph);

        rerender(<Graph3D data={schema} palette={new Map([['bls', '#abcdef'], ['sec', '#fedcba']])} />);

        expectStanding(graph, held);
        [['bls_A', '#abcdef'], ['bls_B', '#abcdef'], ['sec_C', '#fedcba']].forEach(([id, color]) => {
            expect(sphereOf(graph, id).material.color.value).toBe(color);
            expect(sphereOf(graph, id).material.emissive.value).toBe(color);
        });
        expect(held.dust.material.color.value).toBe(DUST_LIGHT);
    });

    it('hands the library the new page\'s link and dot grays with the same graph', () => {
        const { graph, rerender } = draw();
        const data = graph.props.graphData;

        rerender(<Graph3D data={schema} theme='dark' />);

        expect(graph.props.graphData).toBe(data);
        expect(graph.props.linkColor(linkOf(graph, 'raw'))).toBe(translucent(colors_dark['gray-5'], LINK_REST));
        expect(graph.props.linkDirectionalParticleColor(linkOf(graph, 'raw'))).toBe(colors_dark['gray-5']);
        expect(graph.methods.d3ReheatSimulation).not.toHaveBeenCalled();
    });

    it('makes a sphere the library asks for after the change in the new page\'s colors', () => {
        //
        // the library makes its spheres a moment after it renders, outside
        // React, so one can be asked for after the view has painted the rest
        //
        holdObjects(true);

        const palette = new Map([['bls', '#123456']]);
        const { graph, rerender } = draw({ palette });

        expect(graph.objects.size).toBe(0);

        rerender(<Graph3D data={schema} palette={palette} theme='dark' />);
        act(() => {
            graph.digest();
        });

        expect(colorOf(graph, 'sec_C')).toBe(colors_dark['gray-5']);
        expect(sphereOf(graph, 'sec_C').material.emissive.value).toBe(colors_dark['gray-5']);
        expect(colorOf(graph, 'bls_A')).toBe('#123456');
    });
});

describe('what the canvas says it is', () => {
    const canvas = () => document.querySelector('.graph-3d-frame canvas');

    it('is an image of the graph, by its number of types, for assistive technology', () => {
        //
        // as the 2D view's svg says
        //
        const { graph } = draw();

        expect(graph.renderer.domElement).toBe(canvas());
        expect(canvas().getAttribute('role')).toBe('img');
        expect(canvas().getAttribute('aria-label')).toBe('Knowledge graph of 3 node types');
    });

    it('counts the types again when new data arrives', () => {
        const { rerender } = draw();

        rerender(<Graph3D data={wide} />);

        expect(canvas().getAttribute('role')).toBe('img');
        expect(canvas().getAttribute('aria-label')).toBe('Knowledge graph of 9 node types');
    });
});

//
// without it, a type linked to nothing feels only the others pushing it away,
// and drifts out for as long as the layout runs -- and a camera fitted to take
// it in draws the rest of the graph as specks
//
describe('the pull toward the middle', () => {
    // each node placed somewhere apart from the middle, and standing still
    function place(nodes) {
        nodes.forEach((node, at) => {
            Object.assign(node, { x: 10 * (at + 1), y: -20 * (at + 1), z: 5 * (at + 1), vx: 0, vy: 0, vz: 0 });
        });
    }

    // every node's velocity, after the pull of one step at PULL and full alpha
    function expectPulled(nodes) {
        nodes.forEach((node) => {
            expect(node.vx).toBeCloseTo(-node.x * PULL, 10);
            expect(node.vy).toBeCloseTo(-node.y * PULL, 10);
            expect(node.vz).toBeCloseTo(-node.z * PULL, 10);
        });
    }

    const registered = (graph) => graph.methods.d3Force.mock.calls.filter(([name]) => name === 'middle');

    describe('pullToMiddle', () => {
        it('draws each node toward the middle on all three axes, by how far out it is times its strength and the alpha', () => {
            const nodes = [
                { x: 8, y: -16, z: 32, vx: 1, vy: 2, vz: 3 },
                { x: -4, y: 4, z: -8, vx: 0, vy: 0, vz: 0 },
            ];
            const force = pullToMiddle(0.5);

            force.initialize(nodes);
            force(0.25);

            //
            // an eighth of each node's distance out, taken off its velocity,
            // and its place left to the layout
            //
            expect(nodes).toEqual([
                { x: 8, y: -16, z: 32, vx: 0, vy: 4, vz: -1 },
                { x: -4, y: 4, z: -8, vx: 0.5, vy: -0.5, vz: 1 },
            ]);
        });

        it('pulls in step with the layout\'s alpha, and not at all at rest', () => {
            const pulled = (alpha) => {
                const node = { x: 8, y: -16, z: 32, vx: 0, vy: 0, vz: 0 };
                const force = pullToMiddle(0.5);

                force.initialize([node]);
                force(alpha);

                return [node.vx, node.vy, node.vz];
            };

            expect(pulled(1)).toEqual([-4, 8, -16]);
            expect(pulled(0.5)).toEqual([-2, 4, -8]);
            expect(pulled(0)).toEqual([0, 0, 0]);
        });

        it('holds no nodes before the layout hands it some, and runs on none', () => {
            const force = pullToMiddle(PULL);

            expect(() => force(1)).not.toThrow();
        });

        it('pulls only the nodes it was handed last', () => {
            const was = [{ x: 8, y: 8, z: 8, vx: 0, vy: 0, vz: 0 }];
            const now = [{ x: 8, y: 8, z: 8, vx: 0, vy: 0, vz: 0 }];
            const force = pullToMiddle(0.5);

            force.initialize(was);
            force.initialize(now);
            force(1);

            expect([was[0].vx, was[0].vy, was[0].vz]).toEqual([0, 0, 0]);
            expect([now[0].vx, now[0].vy, now[0].vz]).toEqual([-4, -4, -4]);
        });
    });

    it('is handed to the layout once, as the view mounts, at PULL', () => {
        const { graph, rerender } = draw();
        const force = graph.forces.get('middle');

        expect(registered(graph)).toHaveLength(1);
        expect(registered(graph)[0][1]).toBe(force);

        place(graph.props.graphData.nodes);
        force(1);

        expectPulled(graph.props.graphData.nodes);

        //
        // the layout keeps it: neither new data nor a change of theme hands it
        // over again
        //
        rerender(<Graph3D data={flipped} theme='dark' />);

        expect(registered(graph)).toHaveLength(1);
        expect(graph.forces.get('middle')).toBe(force);
    });

    it('pulls a new build\'s nodes, and none of the last one\'s', () => {
        const { graph, rerender } = draw();
        const force = graph.forces.get('middle');
        const initialize = jest.spyOn(force, 'initialize');
        const was = graph.props.graphData.nodes;

        rerender(<Graph3D data={flipped} />);

        const now = graph.props.graphData.nodes;

        expect(now).not.toBe(was);
        expect(initialize).toHaveBeenLastCalledWith(now);

        place(was);
        place(now);
        force(1);

        was.forEach((node) => expect([node.vx, node.vy, node.vz]).toEqual([0, 0, 0]));
        expectPulled(now);
    });

    describe('with reduced motion asked for', () => {
        const real = window.matchMedia;

        beforeEach(() => {
            window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
        });

        afterEach(() => {
            window.matchMedia = real;
        });

        it('is handed to the layout all the same, for the warm-up a still graph is laid out in', () => {
            //
            // the library lays a still graph out in full before its first
            // frame, and the pull has to be there for every step of it
            //
            const { graph } = draw();
            const force = graph.forces.get('middle');

            expect(graph.props.warmupTicks).toBe(SETTLE_TICKS);
            expect(registered(graph)).toHaveLength(1);
            expect(registered(graph)[0][1]).toBe(force);

            place(graph.props.graphData.nodes);
            force(1);

            expectPulled(graph.props.graphData.nodes);
        });
    });
});
