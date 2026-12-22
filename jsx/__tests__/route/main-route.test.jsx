/**
 * main-route.test.jsx: which graph page an address opens, and which model page
 * (#243), an option pairs model's pairs page among them (#365), and that
 * '/services' opens the Services page (#378).
 *
 * Two pages share the '/graph' prefix: the Training graph, which takes a build id
 * as '/graph/:graph', and the Retrieval graph at '/graph/retrieval'. The one thing
 * that must not happen is 'retrieval' being read as a build id -- the Training
 * graph would fall back to its default build, and the reader would be looking at
 * the wrong page with nothing on it saying so.
 *
 * Note: both graph pages are probes that report which one rendered, and with what
 *       from the address. Each has its own suite; what is under test here is the
 *       route table, and page.test.jsx's setup is borrowed for it -- MainRoute
 *       imports every top level layout, and some reach for Amplify on mount.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { createStore, combineReducers } from 'redux';

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        currentAuthenticatedUser: jest.fn().mockRejectedValue(new Error('not signed in')),
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        currentSession: jest.fn().mockRejectedValue(new Error('no session')),
    },
}));

jest.mock('../../import/layout/graph/graph.jsx', () => {
    const mockReact = require('react');
    const { useParams } = require('react-router-dom');

    const probe = (page) => function Probe() {
        return mockReact.createElement('div', {
            'data-testid': 'graph-page',
            'data-page': page,
            'data-params': JSON.stringify(useParams()),
        });
    };

    return { __esModule: true, default: probe('training'), RetrievalGraph: probe('retrieval') };
});

//
// /stream as a probe too, reporting the address it was opened at -- so an
// address the route table sends there can be followed to where it lands (#214)
//
jest.mock('../../import/redux/container/stream/stream.jsx', () => {
    const mockReact = require('react');
    const { useLocation } = require('react-router-dom');

    return {
        __esModule: true,
        default: function StreamProbe() {
            const location = useLocation();

            return mockReact.createElement('div', {
                'data-testid': 'stream-page',
                'data-at': `${location.pathname}${location.search}`,
            });
        },
    };
});

//
// the model pages are drawn for real, against a model api replaced at source.js,
// and recharts in a container given a size -- see test-support/model-fixtures.js
//
jest.mock('recharts', () => require('../../test-support/model-fixtures.js').sizedRecharts());
jest.mock('../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadReport: jest.fn(),
    loadZipPicks: jest.fn(),
    loadPairPicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));

import { act } from '@testing-library/react';
import { loadListing, loadPairPicks, loadReport, loadZipPicks } from '../../import/layout/model/source.js';
import { PAIRS_TASK, TASKS, historyOf, listingOf, modelOf, pairsModelOf, trackOf } from '../../test-support/model-fixtures.js';
import model from '../../import/redux/reducer/model.jsx';
import user from '../../import/redux/reducer/login.jsx';
import layout from '../../import/redux/reducer/layout.jsx';
import page from '../../import/redux/reducer/page.jsx';
import article from '../../import/redux/reducer/article.jsx';
import hide from '../../import/redux/reducer/hide.jsx';
import MainRoute from '../../import/route/main-route.jsx';

//
// the page at `path`, for a reader signed out
//
function mount(path) {
    const store = createStore(
        combineReducers({ user, page, layout, article, hide }),
        { user: { name: 'anonymous' }, page: { status: 'default' } }
    );

    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[path]}>
                <MainRoute />
            </MemoryRouter>
        </Provider>
    );
}

function renderAt(path) {
    mount(path);

    const shown = screen.queryByTestId('graph-page');

    return shown
        ? { page: shown.dataset.page, params: JSON.parse(shown.dataset.params) }
        : { stream: screen.getByTestId('stream-page').dataset.at };
}

describe('the Retrieval graph', () => {
    it('opens at /graph/retrieval', () => {
        expect(renderAt('/graph/retrieval')).toEqual({ page: 'retrieval', params: {} });
    });

    it('opens on a day named in the address', () => {
        expect(renderAt('/graph/retrieval/2026-09-23'))
            .toEqual({ page: 'retrieval', params: { day: '2026-09-23' } });
    });
});

describe('the Training graph', () => {
    it('keeps /graph', () => {
        expect(renderAt('/graph')).toEqual({ page: 'training', params: {} });
    });

    it('still opens on a build named in the address', () => {
        //
        // every link to a build that was shared before the Retrieval graph
        // existed keeps working.
        //
        expect(renderAt('/graph/all-sources.2026-09.20260924T050042Z.1024d')).toEqual({
            page: 'training',
            params: { graph: 'all-sources.2026-09.20260924T050042Z.1024d' },
        });
    });

    it('never reads "retrieval" as a build id', () => {
        //
        // '/graph/retrieval' is a static segment, and outranks '/graph/:graph'
        // however the two are written down.
        //
        expect(renderAt('/graph/retrieval').page).toBe('retrieval');
    });
});

describe('a stream by its path, as the alarm emails link one (#214)', () => {
    it.each([
        ['/stream/sec', '/stream?item=sec'],
        ['/stream/sec-companyfacts', '/stream?item=sec-companyfacts'],
        ['/stream/StockMarket', '/stream?item=stock-market'],
        ['/stream/nope', '/stream'],
    ])('sends %s to %s', (path, landed) => {
        expect(renderAt(path)).toEqual({ stream: landed });
    });
});

describe('the model pages (#243)', () => {
    //
    // the page at `path`. The list reads what it compares off the window's
    // address, as it does under the browser's router, so the window is put
    // there too
    //
    async function openAt(path) {
        const store = createStore(
            combineReducers({ user, page, layout, article, hide, model }),
            { user: { name: 'anonymous' }, page: { status: 'default' } }
        );

        window.history.replaceState(null, '', path);

        await act(async () => {
            render(
                <Provider store={store}>
                    <MemoryRouter initialEntries={[path]}>
                        <MainRoute />
                    </MemoryRouter>
                </Provider>
            );
        });

        return store;
    }

    beforeEach(() => {
        loadListing.mockResolvedValue(listingOf());
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyOf() : trackOf()));
    });

    afterEach(() => {
        window.history.replaceState(null, '', '/');
    });

    it('opens the list at /model', async () => {
        await openAt('/model');

        expect(screen.getByRole('heading', { name: 'Models' })).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Next-day direction' })).toBeInTheDocument();
    });

    it('reopens a comparison from /model?compare=', async () => {
        await openAt('/model?compare=pt-gnn,tables');

        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn and tables' })).toBeInTheDocument();
    });

    it('opens a model\'s own page at /model/<name>, rather than reading it as a user', async () => {
        await openAt('/model/tables');

        expect(screen.getByRole('heading', { name: 'tables' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Did each night’s new version beat the one in charge?' })).toBeInTheDocument();
        expect(loadReport).toHaveBeenCalledWith('tables', 'history', 20);
    });

    it('says a name that is not a model is not found, on the model\'s page', async () => {
        await openAt('/model/no-such-model');

        expect(screen.getByRole('heading', { name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
    });

    it('draws a model\'s alarm page at /model/<name>/alarm (#255)', async () => {
        //
        // the sign-in is replaced to answer no one, so the page is a signed-out
        // reader's: the terms with the way to sign in, and no switch
        //
        await openAt('/model/tables/alarm');

        expect(screen.getByRole('heading', { name: 'Model Alarms' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables' })).toHaveAttribute('href', '/model/tables');
        expect(screen.getByText(/You need to log in to subscribe to model alarms/)).toBeInTheDocument();
        expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('says a name that is not a model is not found, on its alarm page', async () => {
        await openAt('/model/no-such-model/alarm');

        expect(screen.getByRole('heading', { name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
    });

    it('draws a home-values model\'s ZIP page at /model/<name>/zips, rather than reading it as a user (#350)', async () => {
        //
        // the listing with tables-housing in it, and the sign-in replaced to
        // answer no one, so the page is a signed-out reader's: the way to sign
        // in, and no file asked for
        //
        const listing = listingOf();

        loadListing.mockResolvedValue({
            ...listing,
            tasks: TASKS.concat([{ id: 'home-values', name: 'Home values', description: 'How each ZIP code’s home value changes.' }]),
            models: listing.models.concat([modelOf({ name: 'tables-housing', task: 'home-values', scored_days: 5, average_days: 12 })]),
        });

        await openAt('/model/tables-housing/zips');

        expect(screen.getByRole('heading', { name: 'Home Value Predictions' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables-housing' })).toHaveAttribute('href', '/model/tables-housing');
        expect(screen.getByRole('region', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
        expect(loadZipPicks).not.toHaveBeenCalled();
    });

    it('says a model that predicts no home values has none, on its ZIP page (#350)', async () => {
        await openAt('/model/tables/zips');

        expect(screen.getByText('tables doesn’t predict home values.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables' })).toHaveAttribute('href', '/model/tables');
    });

    it('draws an option pairs model\'s pairs page at /model/<name>/pairs, rather than reading it as a user (#365)', async () => {
        //
        // the listing with tables-pairs in it, and the sign-in replaced to answer
        // no one, so the page is a signed-out reader's: the way to sign in, and no
        // file asked for
        //
        const listing = listingOf();

        loadListing.mockResolvedValue({
            ...listing,
            tasks: TASKS.concat([PAIRS_TASK]),
            models: listing.models.concat([pairsModelOf('tables-pairs', 'both')]),
        });

        await openAt('/model/tables-pairs/pairs');

        expect(screen.getByRole('heading', { name: 'Option Pairs' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables-pairs' })).toHaveAttribute('href', '/model/tables-pairs');
        expect(screen.getByRole('region', { name: 'Sign in to see the pairs' })).toBeInTheDocument();
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says a model that picks no pairs has none, on its pairs page (#365)', async () => {
        await openAt('/model/tables/pairs');

        expect(screen.getByText('tables doesn’t pick option pairs. Only an option pairs model has pairs.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables' })).toHaveAttribute('href', '/model/tables');
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('shares the score picked between the two, as its task\'s (#279)', async () => {
        const store = await openAt('/model/pt-gnn');

        await act(async () => screen.getByRole('button', { name: 'Up/down AUC' }).click());

        expect(store.getState().model.scores).toEqual({ direction: 'auc_up' });
        expect(screen.getByRole('button', { name: 'Up/down AUC' })).toHaveAttribute('aria-pressed', 'true');
    });
});

describe('the Services page (#378)', () => {
    const titles = () => screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent);

    it('opens at /services, rather than reading it as a user', () => {
        mount('/services');

        expect(titles()).toEqual(['Services']);
    });

    it('leaves any other word in its place to the reader\'s own page', () => {
        mount('/service');

        expect(titles()).toEqual(['My Profile']);
    });
});
