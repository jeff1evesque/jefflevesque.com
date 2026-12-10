/**
 * graph-view-failed.test.jsx: the graph pages when the 3D view's file cannot be
 * fetched (#354).
 *
 * The 3D view is a file of its own, fetched the first time it is drawn -- see
 * Graph3D in graph.jsx. One that never arrives, over a dropped connection or
 * from a publish that left it out, has to leave the page drawing 2D with no
 * switch to a view that cannot be drawn, rather than an error where the page
 * was.
 *
 * Note: a suite of its own, because React.lazy keeps what its import answered
 *       for as long as the page's module is loaded. In graph-view.test.jsx the
 *       file always arrives; here it never does.
 *
 * Note: React reports the error the view's boundary caught through
 *       console.error, which setup.js would take for a failure. It is expected
 *       here, so each case quiets it and checks it was the failed fetch.
 */

import React from 'react';
import { render, screen, act } from '@testing-library/react';

//
// the file, failing as webpack's loader fails when the request for it does
//
jest.mock('../../import/animation/graph-3d.jsx', () => {
    throw new Error('Loading chunk graph-3d failed.');
});

jest.mock('../../import/animation/graph-explorer.jsx', () => ({
    __esModule: true,
    default: ({ data }) => (
        <div data-testid='explorer' data-types={Object.keys(data.node_types).length} />
    ),
}));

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

//
// a browser that can draw WebGL, so the page asks for the 3D view
//
jest.mock('../../import/general/webgl.js', () => ({
    __esModule: true,
    hasWebGL: () => true,
}));

import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getGraphListing, getGraphById } from '../../import/general/get-graph-schema.js';
import { getTableDays, getTableDay } from '../../import/general/get-graph-tables.js';
import GraphLayout, { RetrievalGraph } from '../../import/layout/graph/graph.jsx';

const BUILD = {
    id: 'build-a',
    label: 'September 2026',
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

function schema() {
    return {
        version: '1',
        node_types: {
            bls_T0: { count: 2, source_type_uri: 'https://example.com/ontology/bls/T0' },
            sec_T1: { count: 1, source_type_uri: 'https://example.com/ontology/sec/T1' },
        },
        edge_types: {
            a: { src_type: 'bls_T0', dst_type: 'sec_T1', relation: 'r', origin: 'raw', count: 5 },
        },
    };
}

async function setup(path = '/graph') {
    let utils;

    await act(async () => {
        utils = render(
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path='/graph' element={<GraphLayout />} />
                    <Route path='/graph/retrieval' element={<RetrievalGraph />} />
                </Routes>
            </MemoryRouter>
        );
    });

    return utils;
}

beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    getGraphListing.mockResolvedValue({ default: 'build-a', graphs: [BUILD] });
    getGraphById.mockResolvedValue(schema());
    getTableDays.mockResolvedValue([{ day: '2026-09-23', run: null, published: null }]);
    getTableDay.mockResolvedValue(schema());
});

describe('a 3D view whose file cannot be fetched', () => {
    it('leaves the page drawing 2D, with no switch, rather than an error', async () => {
        const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

        await setup();

        expect(screen.getByTestId('explorer')).toHaveAttribute('data-types', '2');
        expect(document.querySelector('.graph-pending-canvas')).toBeNull();
        expect(document.querySelector('.graph-view-controls')).toBeNull();
        expect(screen.queryByRole('group', { name: 'Graph view' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(document.querySelector('.graph-header h4').textContent).toBe('Training Graph');
        expect(screen.getByTestId('tables')).toBeInTheDocument();
        expect(quiet.mock.calls.flat().map(String).join(' ')).toContain('Loading chunk graph-3d failed.');

        quiet.mockRestore();
    });

    it('leaves the Retrieval graph drawing 2D as well', async () => {
        const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

        await setup('/graph/retrieval');

        expect(getTableDay).toHaveBeenCalledWith('2026-09-23');
        expect(screen.getByTestId('explorer')).toBeInTheDocument();
        expect(document.querySelector('.graph-view-controls')).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();

        quiet.mockRestore();
    });
});
