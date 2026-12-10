/**
 * graph-view.test.jsx: the graph pages' two views, 3D and 2D (#354).
 *
 * On a computer both pages open in 3D, with a switch back to 2D and a button
 * that pauses the turning. A phone, a tablet, a window under 768px and a
 * browser without WebGL draw 2D alone and show no switch, and so does a page
 * whose 3D view failed. What is held here is which view is drawn where, that
 * the switch changes the drawing and nothing else, that the choice is kept,
 * and that the legend matches the view showing.
 *
 * Note: both views are probes recording what reached them, as the 2D view is
 *       in graph.test.jsx. Each has its own suite; what matters here is which
 *       one the page draws, and that it hands either the same things.
 *
 * Note: WebGL is stood in -- jsdom has none, which is why graph.test.jsx draws
 *       2D throughout -- and so is react-device-detect, which reads the user
 *       agent once, at import. The choice is kept by the real
 *       graph-view-preference.js, under a stand-in that records each write.
 *
 * Note: a 3D view whose file never arrives is held in
 *       graph-view-failed.test.jsx. React.lazy keeps what its import answered
 *       for as long as the page's module is loaded, and here it always arrives.
 */

import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';

//
// the 2D view, recording what reached it, and calling back on a click as the
// real one does on its background. It throws as it draws while `mockFlatBroken`
// is set, which is the page's to catch, as it always was.
//
let mockFlatBroken = false;

jest.mock('../../import/animation/graph-explorer.jsx', () => ({
    __esModule: true,
    default: ({ data, palette, emphasis, onClear, theme }) => {
        if (mockFlatBroken) {
            throw new Error('The 2D view could not be drawn.');
        }

        return (
            <div
                data-testid='explorer'
                data-theme={theme}
                data-types={Object.keys(data.node_types).length}
                data-palette={palette.size}
                data-emphasis={emphasis.length ? emphasis.map((m) => `${m.kind}:${m.value}`).join(' ') : 'none'}
                onClick={onClear}
            />
        );
    },
}));

//
// the 3D view, the same way, and whether it was told to turn.
//
// Note: it can be held back, as its file is while the browser fetches it:
//       while `mockHeld` is a promise the probe suspends on it, which is what
//       React.lazy does with a file still on its way.
//
// Note: and it can fail where the real view does, by `mockBroken`: 'render',
//       as it draws; 'mount', in the layout effect react-kapsule mounts the
//       view in, which is where WebGL refuses a context; or 'teardown', in the
//       effect cleanup that disposes of it as it is taken down.
//
let mockHeld = null;
let mockBroken = null;

jest.mock('../../import/animation/graph-3d.jsx', () => {
    const { useEffect, useLayoutEffect } = jest.requireActual('react');

    return {
        __esModule: true,
        default: function Graph3DProbe({ data, palette, emphasis, onClear, theme, turning }) {
            useLayoutEffect(() => {
                if (mockBroken === 'mount') {
                    throw new Error('Error creating WebGL context.');
                }
            }, []);

            useEffect(() => () => {
                if (mockBroken === 'teardown') {
                    throw new Error('The WebGL context was lost.');
                }
            }, []);

            if (mockHeld) {
                throw mockHeld;
            }
            if (mockBroken === 'render') {
                throw new Error('Error creating WebGL context.');
            }

            return (
                <div
                    data-testid='graph-3d'
                    data-theme={theme}
                    data-types={Object.keys(data.node_types).length}
                    data-palette={palette.size}
                    data-emphasis={emphasis.length ? emphasis.map((m) => `${m.kind}:${m.value}`).join(' ') : 'none'}
                    data-turning={String(turning)}
                    onClick={onClear}
                />
            );
        },
    };
});

jest.mock('../../import/layout/graph/tables.jsx', () => ({
    __esModule: true,
    default: () => <div data-testid='tables' />,
}));

jest.mock('../../import/general/get-graph-schema.js', () => ({
    __esModule: true,
    getGraphListing: jest.fn(),
    getGraphById: jest.fn(),
}));

jest.mock('../../import/general/get-graph-tables.js', () => ({
    __esModule: true,
    ...jest.requireActual('../../import/general/get-graph-tables.js'),
    getTableDays: jest.fn(),
    getTableDay: jest.fn(),
}));

jest.mock('../../import/general/webgl.js', () => ({
    __esModule: true,
    hasWebGL: jest.fn(),
}));

//
// whether the page is on a phone or a tablet, as react-device-detect reads it
// from the user agent: a computer's unless a case says otherwise
//
let mockMobile = false;

jest.mock('react-device-detect', () => ({
    ...jest.requireActual('react-device-detect'),
    get isMobile() {
        return mockMobile;
    },
}));

jest.mock('../../import/general/graph-view-preference.js', () => {
    const actual = jest.requireActual('../../import/general/graph-view-preference.js');

    return { __esModule: true, ...actual, writeGraphView: jest.fn(actual.writeGraphView) };
});

import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { getGraphListing, getGraphById } from '../../import/general/get-graph-schema.js';
import { getTableDays, getTableDay } from '../../import/general/get-graph-tables.js';
import { hasWebGL } from '../../import/general/webgl.js';
import { writeGraphView } from '../../import/general/graph-view-preference.js';
import { ORIGIN_DASH } from '../../import/animation/encoding.js';
import GraphLayout, { RetrievalGraph } from '../../import/layout/graph/graph.jsx';

//
// where the reader's choice is kept, which both pages read
//
const KEY = 'jefflevesque.graph-view';

const BUILD_A = {
    id: 'build-a',
    label: 'September 2026 (a)',
    dataset: 'all-sources',
    period: '2026-09',
    variant: '1024d',
    run: '2026-09-15T05:00:43Z',
    built: '2026-09-15T06:37:02Z',
    nodes: 9_884_064,
    edges: 73_967_362,
    sources: ['bls', 'sec'],
    schema_version: '1.5',
    day: '2026-09-14',
    error: null,
};
const BUILD_B = { ...BUILD_A, id: 'build-b', label: 'September 2026 (b)', variant: '512d' };

//
// a build of four node types across two namespaces, with an edge of every
// origin, so the legend has a sample of each to draw
//
function schema() {
    return {
        version: '1',
        node_types: {
            bls_T0: { count: 4, source_type_uri: 'https://example.com/ontology/bls/T0' },
            sec_T1: { count: 3, source_type_uri: 'https://example.com/ontology/sec/T1' },
            bls_T2: { count: 2, source_type_uri: 'https://example.com/ontology/bls/T2' },
            sec_T3: { count: 1, source_type_uri: 'https://example.com/ontology/sec/T3' },
        },
        edge_types: {
            a: { src_type: 'bls_T0', dst_type: 'sec_T1', relation: 'r', origin: 'raw', count: 5 },
            b: { src_type: 'sec_T1', dst_type: 'bls_T2', relation: 'r', origin: 'enrichment', count: 5 },
            c: { src_type: 'bls_T0', dst_type: 'bls_T2', relation: 'owl_sameAs', origin: 'unification', count: 5 },
        },
    };
}

//
// a published day, and its rows as the Retrieval graph's loader answers them
//
const DAYS = [
    { day: '2026-09-23', run: '2026-09-24T05:00:42Z', published: '2026-09-24T06:41:18Z' },
    { day: '2026-09-22', run: '2026-09-23T05:00:25Z', published: '2026-09-23T06:43:55Z' },
];

function day() {
    return {
        node_types: {
            filings_SECFiling: { count: 2_441, entities: 2_441, facts: 24_800, vocabulary: 'sec/filings' },
            filings_Issuer: { count: 1_600, entities: 1_600, facts: 5_176, vocabulary: 'sec/filings' },
            cap_Info: { count: 893, entities: 893, facts: 12_532, vocabulary: 'noaa/cap-model' },
        },
        edge_types: {
            '(filings_SECFiling, filings_hasIssuer, filings_Issuer)': {
                src_type: 'filings_SECFiling', relation: 'filings_hasIssuer', dst_type: 'filings_Issuer',
                count: 2_441, origin: 'raw',
            },
        },
    };
}

//
// the window, as matchMedia answers for it: narrower than 768px or not, and
// asking for less motion or not. jsdom implements no matchMedia, and so reads
// as a wide window asking for nothing. `turn(narrow)` drags it across 768px,
// as a reader resizing it does.
//
function windowOf({ narrow = false, still = false } = {}) {
    const listeners = [];
    let phone = narrow;

    window.matchMedia = jest.fn((query) => ({
        matches: query.includes('reduced-motion') ? still : query.includes('max-width') && phone,
        media: query,
        addEventListener: (type, listener) => listeners.push(listener),
        removeEventListener: (type, listener) => listeners.splice(listeners.indexOf(listener), 1),
    }));

    return {
        turn: (next) => {
            phone = next;
            listeners.slice().forEach((listener) => listener({ matches: next }));
        },
    };
}

function Where() {
    return <span data-testid='where'>{useLocation().pathname}</span>;
}

async function setup(path = '/graph') {
    let utils;

    await act(async () => {
        utils = render(
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path='/graph' element={<GraphLayout />} />
                    <Route path='/graph/retrieval' element={<RetrievalGraph />} />
                    <Route path='/graph/retrieval/:day' element={<RetrievalGraph />} />
                    <Route path='/graph/:graph' element={<GraphLayout />} />
                </Routes>
                <Where />
            </MemoryRouter>
        );
    });

    return utils;
}

const depth = () => screen.queryByTestId('graph-3d');
const flat = () => screen.queryByTestId('explorer');
const controls = () => document.querySelector('.graph-view-controls');
const option = (name) => screen.getByRole('button', { name: name });
const pause = () => document.querySelector('.graph-turn');
const toggle = (name) => screen.getByRole('button', { name: new RegExp(name) });
const entry = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

//
// another build, chosen in the picker -- a mui Select, whose menu is in the
// document only while it is open
//
async function chooseBuild(id) {
    await act(async () => {
        fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Published day' }));
    });
    await act(async () => {
        fireEvent.click(document.querySelector(`[role='option'][data-value='${id}']`));
    });
}

//
// the legend's sample line for an edge origin, by the name the legend prints
//
function sample(name) {
    return [...document.querySelectorAll('.graph-legend-origins li')]
        .find((li) => li.textContent.startsWith(name))
        .querySelector('line');
}

//
// what drew 2D, by the view alone: the 2D view, and none of the 3D view's
// controls
//
function expectFlatOnly() {
    expect(flat()).not.toBeNull();
    expect(depth()).toBeNull();
    expect(controls()).toBeNull();
    expect(screen.queryByRole('group', { name: 'Graph view' })).toBeNull();
    expect(pause()).toBeNull();
}

beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    getGraphListing.mockResolvedValue({ default: 'build-a', graphs: [BUILD_A, BUILD_B] });
    getGraphById.mockResolvedValue(schema());
    getTableDays.mockResolvedValue(DAYS);
    getTableDay.mockResolvedValue(day());
    hasWebGL.mockReturnValue(true);
});

afterEach(() => {
    delete window.matchMedia;
    mockMobile = false;
    mockHeld = null;
    mockBroken = null;
    mockFlatBroken = false;
});

describe('which view the page draws', () => {
    it('draws 3D on a computer, with the switch at 3D', async () => {
        await setup();

        expect(depth()).not.toBeNull();
        expect(flat()).toBeNull();
        expect(option('3D')).toHaveAttribute('aria-pressed', 'true');
        expect(option('2D')).toHaveAttribute('aria-pressed', 'false');
    });

    it('hands the 3D view what it hands the 2D one', async () => {
        //
        // the same props, so the two draw the same types in the same colors and
        // answer the legend alike: the slice, the legend's palette, its marks,
        // the call that lets go of them, and the page's theme
        //
        await setup();

        fireEvent.click(entry('bls'));
        const drawn = { ...depth().dataset };

        fireEvent.click(option('2D'));

        expect(drawn).toEqual({ ...flat().dataset, testid: 'graph-3d', turning: 'true' });
        expect(drawn.types).toBe('4');
        expect(drawn.palette).toBe('2');
        expect(drawn.emphasis).toBe('namespace:bls');
        expect(drawn.theme).toBe('light');
    });

    it('lets go of the legend\'s marks when the 3D view is clicked', async () => {
        await setup();

        fireEvent.click(entry('bls'));
        fireEvent.click(depth());

        expect(depth().dataset.emphasis).toBe('none');
        expect(entry('bls')).toHaveAttribute('aria-pressed', 'false');
    });

    it('draws 2D with no switch on a phone or a tablet, and never asks after WebGL there', async () => {
        mockMobile = true;

        await setup();

        expectFlatOnly();
        expect(hasWebGL).not.toHaveBeenCalled();
    });

    it('draws 2D with no switch in a window narrower than 768px', async () => {
        windowOf({ narrow: true });

        await setup();

        expectFlatOnly();
    });

    it('draws 2D with no switch where there is no WebGL', async () => {
        hasWebGL.mockReturnValue(false);

        await setup();

        expectFlatOnly();
    });

    it('draws the Retrieval graph the same way: 3D on a computer, 2D in a narrow window', async () => {
        const computer = await setup('/graph/retrieval');

        expect(getTableDay).toHaveBeenCalledWith('2026-09-23');
        expect(depth()).not.toBeNull();
        expect(option('3D')).toHaveAttribute('aria-pressed', 'true');

        computer.unmount();
        windowOf({ narrow: true });

        await setup('/graph/retrieval');

        expectFlatOnly();
    });

    it('draws 2D as the window narrows past 768px, and the reader\'s choice as it widens', async () => {
        //
        // the narrow window's 2D is not a choice anybody made, so widening the
        // window again goes back to the one the reader did
        //
        const view = windowOf();

        await setup();
        expect(depth()).not.toBeNull();

        await act(async () => view.turn(true));
        expectFlatOnly();

        await act(async () => view.turn(false));
        expect(depth()).not.toBeNull();
        expect(option('3D')).toHaveAttribute('aria-pressed', 'true');
        expect(writeGraphView).not.toHaveBeenCalled();
    });

    it('opens on 2D on a computer where the reader chose it', async () => {
        window.localStorage.setItem(KEY, '2d');

        await setup();

        expect(flat()).not.toBeNull();
        expect(depth()).toBeNull();
        expect(option('2D')).toHaveAttribute('aria-pressed', 'true');
        expect(option('3D')).toHaveAttribute('aria-pressed', 'false');
    });

    it('leaves the stored choice out of it where 2D is forced, and does not write over it', async () => {
        //
        // no switch is drawn for the choice, and nothing the forced view does
        // is kept as one: the choice a computer made is still there for it
        //
        window.localStorage.setItem(KEY, '2d');
        mockMobile = true;

        await setup();

        expectFlatOnly();
        expect(window.localStorage.getItem(KEY)).toBe('2d');
        expect(writeGraphView).not.toHaveBeenCalled();
    });
});

describe('the switch', () => {
    it('sits in the canvas\'s header, between the caption and the api icons', async () => {
        await setup();

        const head = [...document.querySelector('.graph-canvas-header').children];

        expect(head).toHaveLength(3);
        expect(head[0]).toHaveClass('graph-caption');
        expect(head[1]).toHaveClass('graph-view-controls');
        expect(head[2]).toHaveClass('api-links');
        expect(head[1].querySelector('.graph-view-switch')).toHaveAttribute('role', 'group');
    });

    it('names its group, and each of its two buttons the view it draws', async () => {
        await setup();

        const group = screen.getByRole('group', { name: 'Graph view' });

        expect([...group.querySelectorAll('button.graph-view-option')].map((button) => button.textContent))
            .toEqual(['2D', '3D']);
    });

    it('goes to 2D and back to 3D', async () => {
        await setup();

        fireEvent.click(option('2D'));

        expect(flat()).not.toBeNull();
        expect(depth()).toBeNull();
        expect(option('2D')).toHaveAttribute('aria-pressed', 'true');
        expect(option('3D')).toHaveAttribute('aria-pressed', 'false');

        fireEvent.click(option('3D'));

        expect(depth()).not.toBeNull();
        expect(flat()).toBeNull();
        expect(option('3D')).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps the choice for the next visit, and for the other graph page', async () => {
        const training = await setup();

        fireEvent.click(option('2D'));

        expect(writeGraphView).toHaveBeenCalledTimes(1);
        expect(writeGraphView).toHaveBeenCalledWith('2d');
        expect(window.localStorage.getItem(KEY)).toBe('2d');

        training.unmount();
        await setup('/graph/retrieval');

        expect(flat()).not.toBeNull();
        expect(option('2D')).toHaveAttribute('aria-pressed', 'true');

        fireEvent.click(option('3D'));

        expect(writeGraphView).toHaveBeenLastCalledWith('3d');
        expect(window.localStorage.getItem(KEY)).toBeNull();
        expect(depth()).not.toBeNull();
    });

    it('asks for nothing, on either page', async () => {
        const training = await setup();

        fireEvent.click(option('2D'));
        fireEvent.click(option('3D'));

        expect(getGraphListing).toHaveBeenCalledTimes(1);
        expect(getGraphById).toHaveBeenCalledTimes(1);

        training.unmount();
        await setup('/graph/retrieval');

        fireEvent.click(option('2D'));
        fireEvent.click(option('3D'));

        expect(getTableDays).toHaveBeenCalledTimes(1);
        expect(getTableDay).toHaveBeenCalledTimes(1);
    });

    it('keeps the build, the panels and the legend\'s marks as they were', async () => {
        await setup('/graph/build-b');

        fireEvent.click(toggle('Legend'));
        fireEvent.click(entry('bls'));
        fireEvent.click(option('2D'));

        expect(screen.getByTestId('where').textContent).toBe('/graph/build-b');
        expect(getGraphById).toHaveBeenCalledTimes(1);
        expect(getGraphById).toHaveBeenCalledWith('build-b');
        expect(toggle('Legend')).toHaveAttribute('aria-expanded', 'true');
        expect(toggle('Build details')).toHaveAttribute('aria-expanded', 'false');
        expect(entry('bls')).toHaveAttribute('aria-pressed', 'true');
        expect(flat().dataset.emphasis).toBe('namespace:bls');

        fireEvent.click(option('3D'));

        expect(screen.getByTestId('where').textContent).toBe('/graph/build-b');
        expect(toggle('Legend')).toHaveAttribute('aria-expanded', 'true');
        expect(depth().dataset.emphasis).toBe('namespace:bls');
    });

    it('does nothing when the view already showing is chosen', async () => {
        await setup();

        const drawn = depth();

        fireEvent.click(option('3D'));

        expect(depth()).toBe(drawn);
        expect(writeGraphView).not.toHaveBeenCalled();
        expect(window.localStorage.getItem(KEY)).toBeNull();
    });
});

describe('the pause button', () => {
    it('sits left of the switch, and only while 3D shows', async () => {
        //
        // left, so the switch does not move when choosing 2D takes the button
        // away from beside it
        //
        await setup();

        expect([...controls().children].map((child) => child.className))
            .toEqual(['graph-turn', 'graph-view-switch']);

        fireEvent.click(option('2D'));

        expect(pause()).toBeNull();
        expect([...controls().children].map((child) => child.className))
            .toEqual(['graph-view-switch']);
    });

    it('pauses the turning, and resumes it', async () => {
        await setup();

        expect(depth().dataset.turning).toBe('true');
        expect(pause()).toHaveAttribute('aria-label', 'Pause rotation');
        expect(pause().querySelector('[data-testid="PauseIcon"]')).not.toBeNull();

        fireEvent.click(pause());

        expect(depth().dataset.turning).toBe('false');
        expect(pause()).toHaveAttribute('aria-label', 'Resume rotation');
        expect(pause().querySelector('[data-testid="PlayArrowIcon"]')).not.toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Resume rotation' }));

        expect(depth().dataset.turning).toBe('true');
    });

    it('keeps the graph paused across a visit to 2D', async () => {
        await setup();

        fireEvent.click(pause());
        fireEvent.click(option('2D'));
        fireEvent.click(option('3D'));

        expect(depth().dataset.turning).toBe('false');
        expect(pause()).toHaveAttribute('aria-label', 'Resume rotation');
    });

    it('starts still where less motion is asked for, and can still start it turning', async () => {
        windowOf({ still: true });

        await setup();

        expect(depth().dataset.turning).toBe('false');
        expect(pause()).toHaveAttribute('aria-label', 'Resume rotation');

        fireEvent.click(pause());

        expect(depth().dataset.turning).toBe('true');
    });
});

describe('loading the 3D view', () => {
    it('holds the graph\'s loading placeholder while the 3D view is on its way, then draws it', async () => {
        let arrive;

        mockHeld = new Promise((resolve) => {
            arrive = resolve;
        });

        await setup();

        //
        // the build has arrived -- the caption says what is drawn -- and the
        // view that draws it has not
        //
        expect(document.querySelector('.graph-caption').textContent).toContain('All 4 node types');
        expect(document.querySelector('.graph-canvas .graph-pending-canvas')).not.toBeNull();
        expect(depth()).toBeNull();
        expect(flat()).toBeNull();
        expect(option('3D')).toHaveAttribute('aria-pressed', 'true');

        await act(async () => {
            mockHeld = null;
            arrive();
        });

        expect(depth()).not.toBeNull();
        expect(document.querySelector('.graph-pending-canvas')).toBeNull();
    });

    it('draws nothing of the 3D view where 2D is drawn', async () => {
        //
        // a page drawing 2D never renders the 3D view, so its file is never
        // asked for: held back here, it would leave a placeholder on screen
        //
        mockHeld = new Promise(() => {});
        mockMobile = true;

        await setup();

        expectFlatOnly();
        expect(document.querySelector('.graph-pending-canvas')).toBeNull();
    });
});

describe('the legend\'s edge samples', () => {
    it('are solid in 3D, keeping their colors and notes', async () => {
        await setup();

        ['raw', 'enrichment', 'owl:sameAs'].forEach((name) => {
            expect(sample(name).hasAttribute('stroke-dasharray')).toBe(false);
            expect(sample(name).getAttribute('stroke')).toBeTruthy();
        });
        expect([...document.querySelectorAll('.graph-legend-origins .graph-legend-note')].map((note) => note.textContent))
            .toEqual(['derived during the build', 'as published by the source', 'the two nodes are the same']);
    });

    it('are dashed in 2D, as they always were, and solid again back in 3D', async () => {
        await setup();
        const colors = ['raw', 'enrichment', 'owl:sameAs'].map((name) => sample(name).getAttribute('stroke'));

        fireEvent.click(option('2D'));

        expect(sample('raw').hasAttribute('stroke-dasharray')).toBe(false);
        expect(sample('enrichment').getAttribute('stroke-dasharray')).toBe(ORIGIN_DASH.enrichment);
        expect(sample('owl:sameAs').getAttribute('stroke-dasharray')).toBe(ORIGIN_DASH.unification);
        expect(['raw', 'enrichment', 'owl:sameAs'].map((name) => sample(name).getAttribute('stroke')))
            .toEqual(colors);

        fireEvent.click(option('3D'));

        expect(sample('enrichment').hasAttribute('stroke-dasharray')).toBe(false);
    });

    it('are dashed where 2D is forced', async () => {
        windowOf({ narrow: true });

        await setup();

        expect(sample('enrichment').getAttribute('stroke-dasharray')).toBe(ORIGIN_DASH.enrichment);
    });
});

//
// the 3D view failing. WebGL can refuse it a context after the check in
// webgl.js said there was one -- as it is drawn, or in the layout effect
// react-kapsule mounts it in -- and it can fail as it is taken down, disposing
// of a context that was lost. Its own boundary catches each, so the page draws
// 2D rather than its error.
//
// Note: React reports what a boundary caught through console.error, which
//       setup.js would take for a failure. It is expected here, so each case
//       quiets it, and checks what was reported where it says.
//
describe('when the 3D view fails', () => {
    let quiet;

    beforeEach(() => {
        quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        quiet.mockRestore();
    });

    const reported = () => quiet.mock.calls.flat().map(String).join(' ');

    //
    // the page around the canvas, as it was: its heading, both panels and the
    // tables, and not the page's own error in their place
    //
    function expectPageKept() {
        expect(screen.queryByRole('alert')).toBeNull();
        expect(document.querySelector('.graph-header h4').textContent).toBe('Training Graph');
        expect(document.querySelector('.graph-panel-build')).not.toBeNull();
        expect(document.querySelector('.graph-panel-legend')).not.toBeNull();
        expect(screen.getByTestId('tables')).toBeInTheDocument();
    }

    it('draws 2D with no switch when it throws as it is drawn', async () => {
        mockBroken = 'render';

        await setup();

        expectFlatOnly();
        expectPageKept();
        expect(sample('enrichment').getAttribute('stroke-dasharray')).toBe(ORIGIN_DASH.enrichment);
        expect(reported()).toContain('Error creating WebGL context.');
    });

    it('draws 2D with no switch when WebGL fails as it mounts', async () => {
        mockBroken = 'mount';

        await setup();

        expectFlatOnly();
        expectPageKept();
        expect(reported()).toContain('<Graph3DProbe>');
    });

    it('keeps the page when it fails as it is taken down for 2D', async () => {
        mockBroken = 'teardown';

        await setup();
        expect(depth()).not.toBeNull();

        fireEvent.click(option('2D'));

        expectFlatOnly();
        expectPageKept();
        expect(reported()).toContain('<Graph3DProbe>');
    });

    it('keeps the page when it fails as the window narrows past 768px, and stays 2D as it widens', async () => {
        const view = windowOf();

        mockBroken = 'teardown';

        await setup();
        expect(depth()).not.toBeNull();

        await act(async () => view.turn(true));

        expectFlatOnly();
        expectPageKept();

        await act(async () => view.turn(false));

        expectFlatOnly();
    });

    it('keeps the page when it fails as the next build starts loading, and draws that build in 2D', async () => {
        let arrive;

        mockBroken = 'teardown';

        await setup();
        expect(depth()).not.toBeNull();

        getGraphById.mockReturnValueOnce(new Promise((resolve) => {
            arrive = resolve;
        }));

        await chooseBuild('build-b');

        //
        // the next build is on its way, and the view the last one was drawn in
        // has gone, failing as it went
        //
        expect(document.querySelector('.graph-canvas .graph-pending-canvas')).not.toBeNull();
        expect(depth()).toBeNull();
        expect(controls()).toBeNull();
        expectPageKept();

        await act(async () => arrive(schema()));

        expect(getGraphById).toHaveBeenLastCalledWith('build-b');
        expect(screen.getByTestId('where').textContent).toBe('/graph/build-b');
        expectFlatOnly();
        expectPageKept();
    });

    it('stays 2D for as long as the page is open', async () => {
        //
        // a view that failed once is not tried again on the next build -- even
        // where, as here, it would now draw
        //
        mockBroken = 'render';

        await setup();

        mockBroken = null;

        await chooseBuild('build-b');

        expect(getGraphById).toHaveBeenLastCalledWith('build-b');
        expectFlatOnly();
    });

    it('leaves an error of the 2D view to the page, as before', async () => {
        //
        // the 2D view is drawn beside the 3D view's boundary rather than in
        // it, so its errors are not taken for the 3D view's
        //
        window.localStorage.setItem(KEY, '2d');
        mockFlatBroken = true;

        await setup();

        expect(screen.getByRole('alert').textContent).toContain('The 2D view could not be drawn.');
        expect(document.querySelector('.graph-header')).toBeNull();
    });
});
