/**
 * model.test.jsx: /model, every model and how it scores (#243).
 *
 * The page lists the models from the model api's listing, one list per task,
 * under filters by task and status, a score picker and a sort, and compares two
 * or three models of one task on a chart over the lists. What is compared is
 * kept in the address, '?compare=a,b', so a comparison can be linked.
 *
 * The api is replaced at source.js, so each case says what the listing answers.
 * Recharts is drawn for real, in a container given a size -- see sizedRecharts
 * in test-support/model-fixtures.js. A row and the comparison have tests of
 * their own, under layout/model/; these cases are about the page round them.
 * From #376, a format 16 listing's Refiner moves list, and its weather list,
 * named as the listing names it, and the Refiner moves list's three scores, Loss
 * and Up/down AUC a dash until format 17 gives them. From #386, Status is the
 * filters' first set, and its Retired opens unticked. From #393, a format 20
 * listing's Chip equipment moves list, on its holds of 3 days and 5, and two
 * models of its task compared, and from #395 a format 21 listing's, with its hold
 * of 20 days too. From #398, a format 22 listing's VIX moves list, on its holds of 5
 * days and 20, its three models in the listing's order, and any of them compared on
 * the nights they share.
 */

jest.mock('recharts', () => require('../../test-support/model-fixtures.js').sizedRecharts());
jest.mock('../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadReport: jest.fn(),
    loadSummary: jest.fn(),
}));

//
// the reader's subscriptions, for the bells (#255). Signed out unless a case says
// otherwise -- and the api's session reader imports Amplify, which jest cannot load
// unmocked
//
jest.mock('../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(),
}));

import React, { useReducer } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ModelLayout, { linkedCompare, writeCompare } from '../../import/layout/model.jsx';
import { trendSpan } from '../../import/layout/model/model-row.jsx';
import { picksNote } from '../../import/layout/model/compare-chart.jsx';
import { loadListing, loadReport, loadSummary } from '../../import/layout/model/source.js';
import { listSubscriptions } from '../../import/general/account-api.js';
import { COMPARE_COLORS, SCORES, formatScore, noteOf, recentDays } from '../../import/layout/model/scores.js';
import { TREND_WEEKS, WEEK_LINE, weeksAfter } from '../../import/layout/model/scores.js';
import { REFINER_AUC_NOTE, REFINER_LINE, REFINER_LOSS_NOTE, REFINER_NOTE, refinerTrend } from '../../import/layout/model/scores.js';
import { readLayout, writeLayout } from '../../import/general/layout-preference.js';
import { setModelListHold, setModelScore } from '../../import/redux/action/model.jsx';
import modelReducer from '../../import/redux/reducer/model.jsx';
import {
    OPTIONS_TASK,
    behindOf,
    downModelOf,
    heldListingOf,
    heldModelOf,
    heldTrackOf,
    holdsFrom,
    listingOf,
    modelOf,
    optionsListingOf,
    optionsModelOf,
    optionsTrackOf,
    phoneScreen,
    trackOf,
    wideScreen,
    withAverageDays,
    withTop10,
} from '../../test-support/model-fixtures.js';
import {
    format12ListingOf,
    housingTrackOf,
    optionsRatesModelOf,
    ratesModelOf,
    ratesTrackOf,
    twinTrackOf,
} from '../../test-support/model-fixtures.js';
import {
    minutesListingOf,
    minutesTrackOf,
    pricesListingOf,
    pricesRecordsOf,
} from '../../test-support/model-fixtures.js';
import {
    PAIRS_TASK,
    format12Of,
    format13ListingOf,
    pairsTrackOf,
} from '../../test-support/model-fixtures.js';
import {
    MODEL_CATEGORIES,
    WEATHER_TASK,
    format13Of,
    format14ListingOf,
    weatherModelOf,
    weatherSummaryOf,
} from '../../test-support/model-fixtures.js';
import {
    REFINER_MODELS,
    REFINER_TASK,
    format16ListingOf,
    refinerModelOf,
    refinerSummaryOf,
    refinerTrackOf,
} from '../../test-support/model-fixtures.js';
import {
    CHIP_MODEL,
    CHIP_TASK,
    CHIP_TASK_21,
    chipModelOf,
    chipSummaryOf,
    chipToday,
    chipTrackOf,
    format20ListingOf,
    format21ListingOf,
} from '../../test-support/model-fixtures.js';
import {
    FORMULA_VIX,
    MLP_VIX,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    format22ListingOf,
    vixModelOf,
    vixSummaryOf,
    vixToday,
    vixTrackOf,
} from '../../test-support/model-fixtures.js';
import { holdClockOn } from '../../test-support/pinned-clock.js';

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

function answer(listing = listingOf(), records = () => trackOf(5)) {
    loadListing.mockResolvedValue(listing);
    loadReport.mockImplementation((name) => Promise.resolve(records(name)));
}

async function open(props = {}) {
    const ref = React.createRef();
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <ModelLayout ref={ref} {...props} />
            </MemoryRouter>
        );
    });

    return { ...view, ref };
}

//
// the address the page was opened at
//
function at(address) {
    window.history.replaceState(null, '', address);
}

function group(name) {
    return screen.getByRole('region', { name: name });
}

//
// the models a list names, in its order: the links of their names, and not the
// bells beside them (#255)
//
function namesIn(name) {
    return within(screen.getByRole('list', { name: `${name} models` }))
        .getAllByRole('link')
        .filter((link) => link.classList.contains('model-name'))
        .map((link) => link.textContent);
}

function box(name) {
    return screen.getByRole('checkbox', { name: `Compare ${name}` });
}

//
// Retired ticked in the filters, which opens unticked (#386), for a case about
// the sample listing's retired model, beater, or about its list
//
async function showRetired() {
    await userEvent.click(within(screen.getByRole('complementary', { name: 'Filters' })).getByRole('button', { name: /^Retired \d+$/ }));
}

//
// the page over the store it has in the app: what a picker hands up comes back
// as its list's score or hold, as redux/container/model.jsx has it
//
function Stored({ scores = {}, holds = {} }) {
    const [kept, dispatch] = useReducer(modelReducer, { scores: scores, holds: holds });

    return (
        <ModelLayout
            scores={kept.scores}
            holds={kept.holds}
            onScore={(task, score) => dispatch(setModelScore(task, score))}
            onHold={(task, hold) => dispatch(setModelListHold(task, hold))}
        />
    );
}

async function stored(listing, records, props = {}) {
    answer(listing, (name) => records[name]);

    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <Stored {...props} />
            </MemoryRouter>
        );
    });

    return view;
}

beforeEach(() => {
    loadListing.mockReset();
    loadReport.mockReset();
    // a weather model's summary (#370): none to be had unless a case says so
    loadSummary.mockReset();
    loadSummary.mockResolvedValue(null);
    listSubscriptions.mockReset();
    listSubscriptions.mockResolvedValue(null);
    at('/model');
    // the filters' fold and width are kept, as a reader's are (#253)
    window.localStorage.clear();
});

describe('the bells (#255)', () => {
    //
    // one on every row whose model can still go live, leading to its alarm page,
    // and ringing for a reader who holds its alarm -- from one ask of the reader's
    // subscriptions, for every row, as /stream asks
    //
    const LIVE = { alarm: 'live', since: '2026-10-18T12:00:00Z', terms: '2026-10' };
    const bellOf = (name) => document.querySelector(`a[href="/model/${name}/alarm"] svg`);

    it('gives every model that has not retired a plain bell, for a reader signed out', async () => {
        answer();
        await open();
        await showRetired();

        ['pt-gnn', 'tables', 'fresh'].forEach((name) => {
            expect(bellOf(name)).toHaveAttribute('data-testid', 'NotificationsIcon');
        });
        expect(namesIn('Beat the average')).toEqual(['beater']);
        expect(document.querySelector('a[href="/model/beater/alarm"]')).toBeNull();
    });

    it('rings the bell of a model whose alarm the reader holds, and no other', async () => {
        listSubscriptions.mockResolvedValue([{ model: 'tables', ...LIVE }]);
        answer();
        await open();

        expect(screen.getByRole('link', { name: 'Alarm for tables: subscribed' })).toHaveAttribute('href', '/model/tables/alarm');
        expect(bellOf('tables')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
        expect(bellOf('pt-gnn')).toHaveAttribute('data-testid', 'NotificationsIcon');
        expect(bellOf('fresh')).toHaveAttribute('data-testid', 'NotificationsIcon');
    });

    it('lights no bell for a stream\'s alarm, even one sharing a model\'s name', async () => {
        listSubscriptions.mockResolvedValue([{ stream: 'pt-gnn', alarm: 'ingest', since: '2026-09-26T12:00:00Z', terms: '2026-09' }]);
        answer();
        await open();

        expect(bellOf('pt-gnn')).toHaveAttribute('data-testid', 'NotificationsIcon');
    });

    it('asks for the subscriptions once, for the whole list', async () => {
        answer();
        await open();

        expect(listSubscriptions).toHaveBeenCalledTimes(1);
        expect(screen.getAllByRole('link', { name: /^Alarm for / })).toHaveLength(3);
    });

    it('leaves every bell plain when the subscriptions could not be listed', async () => {
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        listSubscriptions.mockRejectedValue(new Error('busy, try again'));
        answer();
        await open();

        expect(quiet).toHaveBeenCalledWith(expect.stringContaining('busy, try again'));
        expect(bellOf('pt-gnn')).toHaveAttribute('data-testid', 'NotificationsIcon');

        quiet.mockRestore();
    });

    it('lets the subscriptions go when they land after the page has', async () => {
        const late = deferred();

        listSubscriptions.mockReturnValue(late.promise);
        answer();

        const { unmount } = await open();

        unmount();

        await act(async () => late.resolve([{ model: 'pt-gnn', ...LIVE }]));

        expect(document.querySelector('a[href="/model/pt-gnn/alarm"]')).toBeNull();
    });
});

describe('linkedCompare', () => {
    const { models } = listingOf();

    it('reads the models an address compares, each in the color slot of its place', () => {
        expect(linkedCompare('?compare=tables,pt-gnn', models)).toEqual([
            { name: 'tables', slot: 0 },
            { name: 'pt-gnn', slot: 1 },
        ]);
    });

    it('passes over a name the listing does not hold, one named twice, another task\'s, and a fourth', () => {
        const four = models.concat([modelOf({ name: 'fourth' })]);

        expect(linkedCompare('?compare=nope,pt-gnn,pt-gnn,beater, tables ,fresh,fourth', four).map((each) => each.name))
            .toEqual(['pt-gnn', 'tables', 'fresh']);
    });

    it('compares nothing where the address says nothing', () => {
        expect(linkedCompare('', models)).toEqual([]);
        expect(linkedCompare('?compare=', models)).toEqual([]);
    });
});

describe('writeCompare', () => {
    it('puts the comparison in the address, its commas as commas, in place of it rather than after it', () => {
        const length = window.history.length;

        writeCompare(['pt-gnn', 'tables']);

        expect(window.location.search).toBe('?compare=pt-gnn,tables');
        expect(window.history.length).toBe(length);
    });

    it('keeps whatever else the address holds', () => {
        at('/model?x=1#top');

        writeCompare(['pt-gnn']);

        expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe('/model?x=1&compare=pt-gnn#top');
    });

    it('takes the comparison out where nothing is compared', () => {
        at('/model?compare=pt-gnn,tables');

        writeCompare([]);

        expect(window.location.search).toBe('');
    });

    it('leaves an address that already says it alone', () => {
        at('/model?compare=pt-gnn,tables');

        const replace = jest.spyOn(window.history, 'replaceState');

        writeCompare(['pt-gnn', 'tables']);

        expect(replace).not.toHaveBeenCalled();
        replace.mockRestore();
    });
});

describe('the page before the listing', () => {
    it('titles itself "Models", and says it is loading', async () => {
        loadListing.mockReturnValue(new Promise(() => {}));

        await open();

        expect(screen.getByRole('heading', { name: 'Models' })).toBeInTheDocument();
        expect(screen.getByText('Loading the models…')).toBeInTheDocument();
        expect(document.querySelector('.model-count')).toHaveTextContent(/^$/);
    });

    it('says there are no models to show yet, and counts none, where the listing could not be had', async () => {
        answer(null);

        await open();

        expect(screen.getByText('No models to show yet.')).toBeInTheDocument();
        expect(document.querySelector('.model-count')).toHaveTextContent('0');
        expect(loadReport).not.toHaveBeenCalled();
    });

    it('says no models have been published yet for an empty listing', async () => {
        answer({ tasks: [], models: [] });

        await open();

        expect(screen.getByText('No models have been published yet.')).toBeInTheDocument();
        expect(document.querySelector('.model-count')).toHaveTextContent('0');
    });

    describe('while the listing is on its way, its own shape (#274)', () => {
        afterEach(wideScreen);

        function waiting(props = {}) {
            loadListing.mockReturnValue(new Promise(() => {}));

            return open(props);
        }

        function filters() {
            return screen.getByRole('complementary', { name: 'Filters' });
        }

        it('says it is loading to a screen reader, in a line the page does not show, and holds a bar for the count', async () => {
            await waiting();

            expect(screen.getByRole('status')).toHaveTextContent(/^Loading the models…$/);
            expect(screen.getByRole('status')).toHaveClass('visually-hidden');
            expect(document.querySelector('.model-count > .graph-pending-bar')).not.toBeNull();
        });

        it('opens the filters on a wide screen, each status named over a bar for its count, and the task a bar', async () => {
            await waiting();

            const rows = [...filters().querySelectorAll('.model-filter-pending')];

            expect(filters()).toHaveClass('model-filters-open');
            expect(rows.map((row) => row.textContent)).toEqual(['Live', 'New', 'Behind baseline', 'Retired', '']);
            rows.forEach((row) => expect(row.querySelector('.model-filter-count > .graph-pending-bar')).not.toBeNull());
            expect(filters().querySelector('.model-filter-sets')).toHaveAttribute('aria-hidden', 'true');
        });

        it('folds the filters to a band on a phone, with a bar for how many it shows, and opens it when tapped', async () => {
            phoneScreen();
            await waiting();

            const band = within(filters()).getByRole('button', { name: 'Filters' });

            expect(filters()).toHaveClass('model-filters-closed');
            expect(band.querySelector('.model-filters-summary > .graph-pending-bar')).not.toBeNull();

            await userEvent.click(band);

            expect(filters()).toHaveClass('model-filters-open');
        });

        it('sizes a folded column\'s bar by the stylesheet, so it runs down a wide screen\'s rail rather than across it', async () => {
            //
            // a width of its own stood across the rail, whose words are turned on
            // their side, and made it 74px wide -- see '_model.scss'
            //
            writeLayout('model', 'wide', { fold: { filters: true } });
            await waiting();

            expect(filters()).toHaveClass('model-filters-closed');
            expect(filters().querySelector('.model-filters-summary > .graph-pending-bar')).not.toHaveAttribute('style');
        });

        it('draws the hint, and the list\'s score picker as its name over bars, with no sort menu (#279, #300)', async () => {
            await waiting();

            const picker = document.querySelector('.model-group .model-picker-pending');

            expect(screen.queryByRole('combobox', { name: 'Sort' })).toBeNull();
            expect(screen.getByText('Tick two or three models that predict the same thing to compare them.')).toHaveClass('model-hint');
            expect(picker.querySelector('.model-control-label')).toHaveTextContent('Score');
            expect(screen.queryByRole('group', { name: 'Score' })).toBeNull();
        });

        it('draws two rows of bars in the list\'s box, laid out as its rows will be, each with its box disabled and no bell', async () => {
            await waiting();

            const rows = [...document.querySelectorAll('.model-row-pending')];

            expect(rows).toHaveLength(2);
            expect(document.querySelector('.model-list-head')).toBeNull();
            expect([...rows[0].children].map((cell) => cell.classList[1]))
                .toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-parts', 'model-cell-trend', 'model-cell-since']);
            rows.forEach((row) => {
                expect(row.querySelector('input[type="checkbox"]')).toBeDisabled();
                expect(row.querySelector('.control-tray')).toBeNull();
            });
        });

        it('gives the bars\' places to the lists once the listing lands, each best score first', async () => {
            const listing = deferred();

            loadListing.mockReturnValue(listing.promise);
            loadReport.mockResolvedValue(trackOf(5));
            await open();

            await act(async () => listing.resolve(listingOf()));

            expect(document.querySelector('.model-row-pending')).toBeNull();
            expect(screen.queryByRole('status')).toBeNull();
            expect(document.querySelector('.model-count')).toHaveTextContent('4');
            expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
        });
    });

    it('sets nothing once it has gone, whenever the listing or a record lands', async () => {
        const listing = deferred();

        loadListing.mockReturnValue(listing.promise);

        const first = await open();

        first.unmount();
        await act(async () => listing.resolve(listingOf()));
        expect(loadReport).not.toHaveBeenCalled();

        const record = deferred();

        loadListing.mockResolvedValue(listingOf());
        loadReport.mockReturnValue(record.promise);

        const second = await open();

        second.unmount();
        await act(async () => record.resolve(trackOf()));
        expect(loadReport).toHaveBeenCalledTimes(4);
    });
});

describe('the lists', () => {
    it('lists every model, one list per task, and counts them', async () => {
        answer();

        await open();
        await showRetired();

        expect(document.querySelector('.model-count')).toHaveTextContent('4');
        expect(within(group('Next-day direction')).getByText('3 models')).toBeInTheDocument();
        expect(within(group('Beat the average')).getByText('1 model')).toBeInTheDocument();
        expect(within(group('Next-day direction')).getByText('Up or down, scored the next day.')).toBeInTheDocument();
    });

    it('says over every row\'s trend line the same span, the axis they share (#300)', async () => {
        answer();

        await open();
        await showRetired();

        const spans = [...document.querySelectorAll('.model-cell-trend > .model-trend-span')].map((span) => span.textContent);

        expect(spans).toHaveLength(4);
        expect(spans[0]).toMatch(/^20-day average, \w{3} \d+ – \w{3} \d+$/);
        expect(new Set(spans).size).toBe(1);
    });

    describe('folding a list under its name (#300)', () => {
        const foldOf = (name) => within(group(name)).getByRole('button', { name: name });

        it('opens every list on a first visit, each name saying so', async () => {
            answer();

            await open();
            await showRetired();

            expect(foldOf('Next-day direction')).toHaveAttribute('aria-expanded', 'true');
            expect(foldOf('Beat the average')).toHaveAttribute('aria-expanded', 'true');
        });

        it('folds a list down to its name and count, and opens it again, leaving the other open', async () => {
            answer();

            await open();
            await showRetired();
            await userEvent.click(foldOf('Next-day direction'));

            const folded = group('Next-day direction');

            expect(foldOf('Next-day direction')).toHaveAttribute('aria-expanded', 'false');
            expect(within(folded).getByText('3 models')).toBeInTheDocument();
            expect(folded.querySelector('.model-group-detail')).toBeNull();
            expect(within(folded).queryByRole('group', { name: 'Score' })).toBeNull();
            expect(screen.queryByRole('list', { name: 'Next-day direction models' })).toBeNull();
            expect(screen.getByRole('list', { name: 'Beat the average models' })).toBeInTheDocument();

            await userEvent.click(foldOf('Next-day direction'));

            expect(foldOf('Next-day direction')).toHaveAttribute('aria-expanded', 'true');
            expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
        });

        it('keeps each list\'s fold for the next visit, by its task', async () => {
            answer();

            const { unmount } = await open();

            await showRetired();

            await userEvent.click(foldOf('Beat the average'));

            expect(readLayout('model-list', 'wide').fold).toEqual({ beats: true });

            unmount();
            await open();
            await showRetired();

            expect(foldOf('Beat the average')).toHaveAttribute('aria-expanded', 'false');
            expect(foldOf('Next-day direction')).toHaveAttribute('aria-expanded', 'true');
        });
    });

    it('leaves out a task\'s line under its name where the listing has none', async () => {
        const listing = listingOf();

        listing.tasks[1].description = '';
        answer(listing);

        await open();
        await showRetired();

        expect(group('Beat the average').querySelector('.model-group-detail')).toBeNull();
    });

    it('asks for each model\'s track record, for its trend line, averaged over 20 days where the listing does not say (#293)', async () => {
        answer();

        await open();

        expect(loadReport.mock.calls.map((call) => call.join(' '))).toEqual([
            'pt-gnn track-record 20', 'tables track-record 20', 'fresh track-record 20', 'beater track-record 20',
        ]);
    });

    describe('a listing that says how many scored days its models\' scores average, from format 4 (#293)', () => {
        //
        // the listing's models, pt-gnn with 25 scored days: Live over 20, and
        // New over 30
        //
        const over = (days) => withAverageDays(listingOf([
            modelOf({ scored_days: 25 }),
            modelOf({ name: 'tables', scored_days: 40, score: { loss: 1.62, auc_up: 0.54, auc_beats: 0.52, acc_up: 0.55 } }),
            modelOf({ name: 'fresh', scored_days: 0, score: null, baseline: null, live: { since: '2026-10-22', kind: 'first' } }),
        ]), days);

        it('asks for each track record averaged over that many', async () => {
            answer(over(30));

            await open();

            expect(loadReport.mock.calls.map((call) => call.join(' '))).toEqual([
                'pt-gnn track-record 30', 'tables track-record 30', 'fresh track-record 30',
            ]);
        });

        it('says them over each row\'s parts, and names the trend lines by them', async () => {
            answer(over(30));

            await open();

            const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');

            expect(rowOf('tables').querySelector('.model-parts-note')).toHaveTextContent(/, last 30 days$/);
            expect(rowOf('pt-gnn').querySelector('.model-parts-note')).toHaveTextContent(/, 25 days so far$/);
            expect(screen.getByRole('img', { name: /^pt-gnn's Loss, 30-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
        });

        it('keeps a model New until it has that many scored days, its pill counting to them, and only New before its first', async () => {
            answer(over(30));

            await open();

            const pill = (name) => screen.getByRole('link', { name: name }).parentNode.querySelector('.model-pill');

            expect(pill('pt-gnn')).toHaveTextContent(/^New · day 25 of 30$/);
            expect(pill('tables')).toHaveTextContent(/^Live$/);
            expect(pill('fresh')).toHaveTextContent(/^New$/);
        });

        it('counts the statuses in the filters by them', async () => {
            const count = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) }).querySelector('.model-filter-count').textContent;

            answer(over(30));
            const thirty = await open();

            expect([count('Live'), count('New')]).toEqual(['1', '2']);
            thirty.unmount();

            answer(over(20));
            await open();

            expect([count('Live'), count('New')]).toEqual(['2', '1']);
        });

        it('says them under the comparison\'s title', async () => {
            answer(over(30));
            await open();

            await userEvent.click(box('pt-gnn'));
            await userEvent.click(box('tables'));

            expect(screen.getByRole('region', { name: 'Comparison' }).querySelector('.model-card-sub'))
                .toHaveTextContent('Lines are averages of the last 30 days');
        });
    });

    it('draws a trend line once a record is in, and passes over one that could not be had', async () => {
        answer(listingOf(), (name) => (name === 'tables' ? null : trackOf(5)));

        await open();

        expect(screen.getByRole('img', { name: /^pt-gnn's Loss, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
        expect(group('Next-day direction').querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
    });

    it('sorts by the best score to start with', async () => {
        answer();

        await open();

        expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
    });

    it('has no sort menu: each list is best score first (#300)', async () => {
        answer();
        await open();

        expect(screen.queryByRole('combobox', { name: 'Sort' })).toBeNull();
        expect(document.querySelector('.model-sort')).toBeNull();
        expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
    });

    it('shows the score picked in every row, and sorts by it', async () => {
        answer();

        await open({ scores: { direction: 'acc_up' } });

        expect([...group('Next-day direction').querySelectorAll('.model-cell-score .visually-hidden')].map((name) => name.textContent))
            .toEqual(['Up/down accuracy: ', 'Up/down accuracy: ', 'Up/down accuracy: ']);
        expect(namesIn('Next-day direction')).toEqual(['tables', 'pt-gnn', 'fresh']);
    });

    it('lays each row out as #300 lays it out: the model, its score, its trend line and when it went live, with no headings over them', async () => {
        answer();

        await open({ scores: { direction: 'auc_up' } });

        const row = group('Next-day direction').querySelector('.model-row');

        expect(group('Next-day direction').querySelector('.model-list-head')).toBeNull();
        expect([...row.children].map((cell) => cell.classList[1]))
            .toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
    });

    it('gives the days under each row\'s figure the note of the score picked (#265)', async () => {
        answer();

        await open({ scores: { direction: 'auc_beats' } });

        const days = group('Next-day direction').querySelector('.model-score-days');

        expect(days).toHaveTextContent('last 20 days');
        expect(days).toHaveAccessibleDescription(SCORES.find((score) => score.key === 'auc_beats').note);
        expect(days.querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('lets the keyboard reach the note, and shows it under the pointer (#265)', async () => {
        answer();

        await open({ scores: { direction: 'acc_up' } });

        const days = group('Next-day direction').querySelector('.model-score-days');

        expect(days).toHaveAttribute('tabindex', '0');

        await userEvent.hover(days);

        expect(await screen.findByRole('tooltip')).toHaveTextContent(SCORES.find((each) => each.key === 'acc_up').note);
    });

    describe('on Loss, a list of stock models shows loss\'s three parts in its place (#283)', () => {
        const noteIn = () => group('Next-day direction').querySelector('.model-parts-note');

        it('says over each row\'s parts what they add up to, and names each part, as #300 lays it out', async () => {
            answer();

            await open();

            const row = screen.getByRole('link', { name: 'pt-gnn' }).closest('.model-row');

            expect(group('Next-day direction').querySelector('.model-list')).toHaveClass('model-list-parts');
            expect(row.querySelector('.model-parts-note')).toHaveTextContent(/^Loss 1\.600, part by part, last 20 days$/);
            expect([...row.querySelectorAll('.model-part-cell-name')].map((name) => name.textContent))
                .toEqual(['Up or down', 'Beats the average stock', 'Size of the move']);
        });

        it('lets the keyboard reach the line over them, with loss\'s note', async () => {
            answer();

            await open();

            expect(noteIn()).toHaveAttribute('tabindex', '0');
            expect(noteIn()).toHaveAccessibleDescription(SCORES[0].note);

            await userEvent.hover(noteIn());

            expect(await screen.findByRole('tooltip')).toHaveTextContent(SCORES[0].note);
        });

        it('fills every row\'s parts from its track record, and no row shows the sum', async () => {
            answer();

            await open();

            const rows = [...group('Next-day direction').querySelectorAll('.model-row')];

            expect(rows).toHaveLength(3);
            expect(group('Next-day direction').querySelector('.model-score-value')).toBeNull();
            rows.forEach((row) => {
                expect([...row.querySelectorAll('.model-part-cell-value')].map((value) => value.textContent)).toEqual(['0.720', '0.620', '0.268']);
            });
        });

        it('still sorts by the sum, which decides what goes live', async () => {
            answer();

            await open();

            expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
        });

        it('shows any other score as its one figure, and no parts', async () => {
            answer();

            await open({ scores: { direction: 'auc_up' } });

            expect(group('Next-day direction').querySelector('.model-list')).not.toHaveClass('model-list-parts');
            expect(noteIn()).toBeNull();
            expect(group('Next-day direction').querySelector('.model-cell-parts')).toBeNull();
            expect(group('Next-day direction').querySelector('.model-score-value')).toHaveTextContent('0.560');
        });
    });

    it('hands the score picked in a list up, with its task, for both pages to show (#279)', async () => {
        const onScore = jest.fn();

        answer();
        await open({ onScore: onScore });

        await userEvent.click(within(group('Next-day direction')).getByRole('button', { name: 'Beat-the-average AUC' }));

        expect(onScore).toHaveBeenCalledWith('direction', 'auc_beats');
    });
});

describe('the title (#296)', () => {
    //
    // the docs' page on the models, which /model links in place of its intro
    //
    const GUIDE = 'https://jeff1evesque.github.io/jefflevesque.com/guide/models/';

    it('has no intro under it, and nothing to fold one on a phone', async () => {
        answer();
        await open();

        expect(document.querySelector('.model-intro')).toHaveTextContent(/^Models3 of 4$/);
        expect(document.querySelector('.model-lede')).toBeNull();
        expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Less' })).toBeNull();
    });

    it('links the docs\' page on the models from the title\'s row and the lists\' first line alone, each in a new tab (#300, #306)', async () => {
        answer();
        await open();

        //
        // the stylesheet shows one of the two at a time: the first line's on a
        // computer while the filters are open, and the title row's everywhere
        // else -- see layout/model/stylesheet.test.js
        //
        const links = [
            within(document.querySelector('.model-heading')).getByRole('link', { name: 'How the models work' }),
            within(document.querySelector('.model-lead')).getByRole('link', { name: 'How the models work' }),
        ];

        expect(screen.getAllByRole('link', { name: 'How the models work' })).toEqual(links);

        links.forEach((link) => {
            expect(link).toHaveAttribute('href', GUIDE);
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
            expect(link).toHaveClass('api-link');
            expect(link.querySelector('svg')).toHaveAttribute('data-testid', 'DescriptionOutlinedIcon');
        });
    });

    it('draws both icons medium, beside a title of the menu\'s size', async () => {
        answer();
        await open();

        expect(document.querySelector('.model-heading-docs svg')).toHaveClass('MuiSvgIcon-fontSizeMedium');
        expect(document.querySelector('.model-lead-docs svg')).toHaveClass('MuiSvgIcon-fontSizeMedium');
    });

    it('names the link in a tooltip', async () => {
        answer();
        await open();

        await userEvent.hover(within(document.querySelector('.model-heading')).getByRole('link', { name: 'How the models work' }));

        expect(await screen.findByRole('tooltip')).toHaveTextContent('How the models work');
    });

    it('keeps both links while the listing is on its way, the first line\'s after the hint (#306)', async () => {
        loadListing.mockReturnValue(new Promise(() => {}));
        await open();

        const lead = document.querySelector('.model-main > .model-lead');

        expect(within(document.querySelector('.model-heading')).getByRole('link', { name: 'How the models work' })).toHaveAttribute('href', GUIDE);
        expect(lead.firstElementChild).toHaveTextContent('Tick two or three models that predict the same thing to compare them.');
        expect(within(lead.lastElementChild).getByRole('link', { name: 'How the models work' })).toHaveAttribute('href', GUIDE);
    });

    it('keeps the title row\'s link alone where there is no list, and so no first line', async () => {
        answer(null);
        await open();

        expect(document.querySelector('.model-lead')).toBeNull();
        expect(screen.getAllByRole('link', { name: 'How the models work' })).toHaveLength(1);
        expect(within(document.querySelector('.model-heading')).getByRole('link', { name: 'How the models work' })).toHaveAttribute('href', GUIDE);
    });

    it('keeps no fold for an intro in the layout this browser keeps, on a phone', async () => {
        phoneScreen();
        writeLayout('model', 'narrow', { fold: { filters: true, intro: false } });
        answer();
        await open();

        await userEvent.click(screen.getByRole('button', { name: 'Filters 3 of 4 models' }));

        expect(readLayout('model', 'narrow').fold).toEqual({ filters: false });
        wideScreen();
    });
});

describe('the filters', () => {
    afterEach(wideScreen);

    //
    // the filters' column, and the button that is its heading, named as it is
    // while the column is open
    //
    function filters() {
        return screen.getByRole('complementary', { name: 'Filters' });
    }

    it('offer every status and every task as a row, pressed while its models are shown, with how many it holds', async () => {
        answer();
        await open();

        const rows = (pressed) => within(filters()).getAllByRole('button', { pressed: pressed }).map((row) => row.textContent);

        expect(rows(true)).toEqual(['Live2', 'New1', 'Next-day direction3', 'Beat the average1']);
        expect(rows(false)).toEqual(['Retired1']);
        expect(within(filters()).queryByRole('checkbox')).toBeNull();
        expect(within(filters()).getByRole('region', { name: 'What it predicts' })).toBeInTheDocument();
        expect(within(filters()).getByRole('region', { name: 'Status' })).toBeInTheDocument();
    });

    it('hide a task\'s list when its row is pressed, and show it again when it is pressed again (#251)', async () => {
        answer();
        await open();
        await showRetired();

        const row = screen.getByRole('button', { name: 'Beat the average 1' });

        await userEvent.click(row);

        expect(row).toHaveAttribute('aria-pressed', 'false');
        expect(screen.queryByRole('region', { name: 'Beat the average' })).toBeNull();
        expect(document.querySelector('.model-count')).toHaveTextContent('3 of 4');

        await userEvent.click(row);

        expect(row).toHaveAttribute('aria-pressed', 'true');
        expect(group('Beat the average')).toBeInTheDocument();
        expect(document.querySelector('.model-count')).toHaveTextContent('4');
    });

    it('hide the models of a status when its row is pressed', async () => {
        answer();
        await open();

        await userEvent.click(screen.getByRole('button', { name: 'New 1' }));

        expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables']);
    });

    it('offer Behind baseline once the listing carries the trainer\'s checks, count a model taken down, and hide it when pressed (#263)', async () => {
        const { models } = listingOf();

        answer(listingOf([...models.map((model) => ({ ...model, behind: behindOf() })), downModelOf()]));
        await open();

        const statuses = within(within(filters()).getByRole('region', { name: 'Status' })).getAllByRole('button');

        expect(statuses.map((row) => row.textContent)).toEqual(['Live2', 'New1', 'Behind baseline1', 'Retired1']);
        expect(namesIn('Next-day direction')).toContain('lagging');

        await userEvent.click(screen.getByRole('button', { name: 'Behind baseline 1' }));

        expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
        expect(document.querySelector('.model-count')).toHaveTextContent('3 of 5');
    });

    it('leave Behind baseline out of a listing before format 2, which can take no model down (#263)', async () => {
        answer();
        await open();

        expect(within(filters()).queryByRole('button', { name: /^Behind baseline/ })).toBeNull();
    });

    it('say so when they leave no model', async () => {
        answer();
        await open();

        await userEvent.click(screen.getByRole('button', { name: 'Next-day direction 3' }));
        await userEvent.click(screen.getByRole('button', { name: 'Beat the average 1' }));

        expect(screen.getByText('No model matches these filters.')).toBeInTheDocument();
        expect(document.querySelector('.model-count')).toHaveTextContent('0 of 4');
    });

    it('open on a wide screen, and fold to a rail by the arrow on its edge or by its heading (#251)', async () => {
        answer();
        await open();

        const heading = within(filters()).getByRole('button', { name: 'Filters' });

        expect(filters()).toHaveClass('model-filters-open');
        expect(heading).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(within(filters()).getByRole('button', { name: 'Collapse the filters' }));

        expect(filters()).toHaveClass('model-filters-closed');
        expect(heading).toHaveAttribute('aria-expanded', 'false');
        expect(within(filters()).queryByRole('button', { name: 'Collapse the filters' })).toBeNull();

        await userEvent.click(heading);

        expect(filters()).toHaveClass('model-filters-open');
        expect(heading).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(heading);

        expect(filters()).toHaveClass('model-filters-closed');
    });

    it('say while folded how many models they show, and how many of them where some are hidden', async () => {
        answer();
        await open();
        await showRetired();

        const heading = within(filters()).getByRole('button', { name: 'Filters' });

        expect(heading.querySelector('.model-filters-summary')).toBeNull();

        await userEvent.click(heading);

        expect(heading.querySelector('.model-filters-summary')).toHaveTextContent(/^4 models$/);

        await userEvent.click(heading);
        await userEvent.click(screen.getByRole('button', { name: 'New 1' }));
        await userEvent.click(heading);

        expect(heading.querySelector('.model-filters-summary')).toHaveTextContent(/^3 of 4 models$/);
    });

    it('start folded on a phone, as a band that opens when it is tapped', async () => {
        phoneScreen();
        answer();
        await open();

        const heading = within(filters()).getByRole('button', { name: 'Filters 3 of 4 models' });

        expect(filters()).toHaveClass('model-filters-closed');
        expect(heading).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(heading);

        expect(filters()).toHaveClass('model-filters-open');
    });
});

describe('Status, the filters\' first set, with Retired unticked at first (#386)', () => {
    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setNames = () => [...filters().querySelectorAll('.model-filter-set > h6')].map((heading) => heading.textContent);
    const statuses = () => within(within(filters()).getByRole('region', { name: 'Status' })).getAllByRole('button')
        .map((row) => [row.textContent, row.getAttribute('aria-pressed')]);
    const listed = () => [...document.querySelectorAll('.model-row .model-name')].map((name) => name.textContent);
    const count = () => document.querySelector('.model-count').textContent;

    //
    // the sample listing with the models named retired, and no other
    //
    const retiring = (...names) => listingOf(listingOf().models.map((model) => (
        { ...model, retired: names.includes(model.name) ? '2026-10-19' : null }
    )));

    it.each([
        [12, ['Status', 'What it predicts']],
        [13, ['Status', 'What it predicts', 'Model type']],
        [14, ['Status', 'Category', 'What it predicts', 'Model type']],
    ])('is over every other set of a format %i listing', async (format, sets) => {
        answer({ ...format14ListingOf(), format_version: format }, () => null);
        await open();

        expect(setNames()).toEqual(sets);
    });

    it('is first while the listing is on its way too, with its rows in the order they stay in', async () => {
        const listing = deferred();
        const rows = () => [...filters().querySelector('.model-filter-set').querySelectorAll('.model-filter-name')].map((name) => name.textContent);

        answer();
        loadListing.mockReturnValue(listing.promise);
        await open();

        expect(setNames()).toEqual(['Status', 'What it predicts']);
        expect(rows()).toEqual(['Live', 'New', 'Behind baseline', 'Retired']);

        await act(async () => listing.resolve(listingOf(listingOf().models.map((model) => ({ ...model, behind: behindOf() })))));

        expect(setNames()).toEqual(['Status', 'What it predicts']);
        expect(rows()).toEqual(['Live', 'New', 'Behind baseline', 'Retired']);
    });

    it('opens with every status ticked but Retired, whose model has no row, and the counts say one is hidden', async () => {
        answer(retiring('pt-gnn'));
        await open();

        expect(statuses()).toEqual([['Live2', 'true'], ['New1', 'true'], ['Retired1', 'false']]);
        expect(listed()).toEqual(['tables', 'fresh', 'beater']);
        expect(count()).toBe('3 of 4');

        await userEvent.click(within(filters()).getByRole('button', { name: 'Filters' }));

        expect(filters().querySelector('.model-filters-summary')).toHaveTextContent(/^3 of 4 models$/);
    });

    it('lists the retired models once Retired is ticked, each with its badge, and hides them once it is unticked', async () => {
        answer(retiring('pt-gnn'));
        await open();
        await showRetired();

        expect(listed()).toEqual(['pt-gnn', 'tables', 'fresh', 'beater']);
        expect(screen.getByRole('link', { name: 'pt-gnn' }).closest('.model-row').querySelector('.model-pill-retired')).toHaveTextContent(/^Retired$/);
        expect(count()).toBe('4');

        await userEvent.click(within(filters()).getByRole('button', { name: 'Retired 1' }));

        expect(listed()).toEqual(['tables', 'fresh', 'beater']);
        expect(count()).toBe('3 of 4');
    });

    it('hides nothing, and counts every model, where none has retired', async () => {
        answer(retiring());
        await open();

        expect(statuses()).toContainEqual(['Retired0', 'false']);
        expect(listed()).toEqual(['pt-gnn', 'tables', 'fresh', 'beater']);
        expect(count()).toBe('4');
    });

    it('draws no list whose models have all retired until Retired is ticked, though its task still counts them', async () => {
        answer(retiring('beater'));
        await open();

        expect(screen.queryByRole('region', { name: 'Beat the average' })).toBeNull();
        expect(within(filters()).getByRole('button', { name: 'Beat the average 1' })).toHaveAttribute('aria-pressed', 'true');

        await showRetired();

        expect(namesIn('Beat the average')).toEqual(['beater']);
    });

    it('still draws a retired model that a link compares', async () => {
        at('/model?compare=pt-gnn,tables');
        answer(retiring('pt-gnn'));
        await open();

        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn and tables' })).toBeInTheDocument();
        expect(window.location.search).toBe('?compare=pt-gnn,tables');
        expect(listed()).not.toContain('pt-gnn');
    });
});

describe('the filters, dragged and kept (#253)', () => {
    afterEach(wideScreen);

    function filters() {
        return screen.getByRole('complementary', { name: 'Filters' });
    }

    const grip = () => filters().querySelector('.model-filters-grip');
    const width = () => filters().style.getPropertyValue('--model-filters-width');

    //
    // jsdom implements no PointerEvent, so testing-library cannot carry clientX
    // on one. A MouseEvent of the same type can -- see graph.test.jsx
    //
    function pointer(type, target, init = {}) {
        fireEvent(target, new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
    }

    //
    // the column at its own 14rem, as a wide screen lays it out and jsdom does
    // not
    //
    function sized(px = 196) {
        Object.defineProperty(filters(), 'offsetWidth', { value: px, configurable: true });
    }

    async function dragFrom(x) {
        answer();
        const view = await open();

        sized();
        pointer('pointerdown', grip(), { clientX: x, button: 0 });

        return view;
    }

    it('draw a strip on the open column\'s edge to drag it by, and none while it is folded', async () => {
        answer();
        await open();

        expect(grip()).toHaveAttribute('aria-hidden', 'true');

        await userEvent.click(within(filters()).getByRole('button', { name: 'Collapse the filters' }));

        expect(grip()).toBeNull();
    });

    it('follow a drag wider or narrower, and keep the width once the pointer comes up', async () => {
        await dragFrom(300);

        pointer('pointermove', window, { clientX: 384 });

        expect(width()).toBe('280px');
        expect(readLayout('model', 'wide').size).toEqual({});

        pointer('pointerup', window);

        expect(readLayout('model', 'wide')).toEqual({ fold: { filters: false }, size: { filters: 280 } });
    });

    it('stop at 10rem and at 22rem', async () => {
        await dragFrom(300);

        pointer('pointermove', window, { clientX: 600 });
        expect(width()).toBe('308px');

        pointer('pointermove', window, { clientX: 250 });
        expect(width()).toBe('146px');

        pointer('pointermove', window, { clientX: 196 });
        expect(width()).toBe('140px');
        expect(filters()).toHaveClass('model-filters-open');

        pointer('pointerup', window);

        expect(readLayout('model', 'wide').size).toEqual({ filters: 140 });
    });

    it('fold into the rail once dragged more than 48px past 10rem, keep the fold, and follow the pointer no further', async () => {
        await dragFrom(300);

        pointer('pointermove', window, { clientX: 195 });

        expect(filters()).toHaveClass('model-filters-closed');
        expect(readLayout('model', 'wide')).toEqual({ fold: { filters: true }, size: {} });

        pointer('pointermove', window, { clientX: 600 });

        expect(filters()).toHaveClass('model-filters-closed');
    });

    it('start no drag from a button other than the main one', async () => {
        await dragFrom(300);
        pointer('pointerup', window);

        pointer('pointerdown', grip(), { clientX: 300, button: 2 });
        pointer('pointermove', window, { clientX: 384 });

        expect(width()).toBe('');
    });

    it('stop following the pointer when the page goes mid-drag', async () => {
        const removed = jest.spyOn(window, 'removeEventListener');
        const { unmount } = await dragFrom(300);

        unmount();

        expect(removed).toHaveBeenCalledWith('pointermove', expect.any(Function));
        expect(removed).toHaveBeenCalledWith('pointerup', expect.any(Function));

        removed.mockRestore();
    });

    it('open at the width this browser kept, and at their own where it kept one outside 10rem to 22rem', async () => {
        writeLayout('model', 'wide', { fold: {}, size: { filters: 280 } });
        answer();

        const { unmount } = await open();

        expect(width()).toBe('280px');

        unmount();
        writeLayout('model', 'wide', { fold: {}, size: { filters: 400 } });
        answer();
        await open();

        expect(width()).toBe('');
        expect(filters()).toHaveClass('model-filters-open');
    });

    it('keep a fold by the arrow or the heading, and open folded on the next visit', async () => {
        answer();

        const { unmount } = await open();

        await userEvent.click(within(filters()).getByRole('button', { name: 'Collapse the filters' }));

        expect(readLayout('model', 'wide').fold).toEqual({ filters: true });

        unmount();
        answer();
        await open();

        expect(filters()).toHaveClass('model-filters-closed');

        await userEvent.click(within(filters()).getByRole('button', { name: /^Filters/ }));

        expect(readLayout('model', 'wide').fold).toEqual({ filters: false });
    });

    it('keep a phone\'s band opened or folded, apart from a wide screen\'s column', async () => {
        phoneScreen();
        answer();

        const { unmount } = await open();

        await userEvent.click(within(filters()).getByRole('button', { name: 'Filters 3 of 4 models' }));

        expect(readLayout('model', 'narrow').fold).toEqual({ filters: false });
        expect(readLayout('model', 'wide').fold).toEqual({});

        unmount();
        answer();
        await open();

        expect(filters()).toHaveClass('model-filters-open');
    });
});

describe('two tasks, from format 3 on (#279)', () => {
    //
    // a format 3 listing: the stock tasks with their top 10's, and pt-options of
    // the options task, each model's track record with the columns its task has
    //
    function both(props = {}) {
        answer(optionsListingOf(), (name) => (name === 'pt-options' ? optionsTrackOf(5) : withTop10(trackOf(5))));

        return open(props);
    }

    const buttonsIn = (where) => within(within(where).getByRole('group', { name: 'Score' })).getAllByRole('button');
    const pressedIn = (where) => buttonsIn(where).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const daysIn = (name) => group(name).querySelector('.model-score-days, .model-parts-note');

    it('draws a list for each task, each under a score picker of its own task\'s scores', async () => {
        await both();

        expect(buttonsIn(group('Option picks')).map((button) => button.textContent)).toEqual(['Loss', 'Profit AUC', 'Top 10 gain', 'Top 10 wins']);
        expect(buttonsIn(group('Next-day direction')).map((button) => button.textContent))
            .toEqual(['Loss', 'Up/down AUC', 'Beat-the-average AUC', 'Up/down accuracy', 'Top 10 gain', 'Top 10 wins']);
        expect(namesIn('Option picks')).toEqual(['pt-options']);
        expect(screen.getByRole('button', { name: 'Option picks 1' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('links each options model to its picks under its description, and no stock model (#290)', async () => {
        await both();

        const link = within(group('Option picks')).getByRole('link', { name: 'See its picks ›' });

        expect(link).toHaveAttribute('href', '/model/pt-options/picks');
        expect(link.previousElementSibling).toHaveClass('model-description');
        expect(within(group('Next-day direction')).queryByRole('link', { name: 'See its picks ›' })).toBeNull();
    });

    it('links no retired options model to picks it no longer makes (#290)', async () => {
        const listing = optionsListingOf();

        answer(
            { ...listing, models: listing.models.map((model) => (model.name === 'pt-options' ? { ...model, retired: '2026-10-19' } : model)) },
            (name) => (name === 'pt-options' ? optionsTrackOf(5) : withTop10(trackOf(5))),
        );
        await open();
        await showRetired();

        expect(namesIn('Option picks')).toEqual(['pt-options']);
        expect(screen.queryByRole('link', { name: 'See its picks ›' })).toBeNull();
    });

    it('changes nothing, and breaks nothing, where a score is picked with no store listening', async () => {
        await both();
        await userEvent.click(within(group('Option picks')).getByRole('button', { name: 'Top 10 gain' }));

        expect(pressedIn(group('Option picks'))).toEqual(['Loss']);
    });

    it('hands up a score picked in the options list with its task, and leaves the stock list on its own', async () => {
        const onScore = jest.fn();

        await both({ onScore: onScore });
        await userEvent.click(within(group('Option picks')).getByRole('button', { name: 'Top 10 gain' }));

        expect(onScore).toHaveBeenCalledWith('option-picks', 'top10_gain');
    });

    it('shows each list on its own task\'s score, under its task\'s note', async () => {
        await both({ scores: { 'option-picks': 'top10_gain' } });

        expect(pressedIn(group('Option picks'))).toEqual(['Top 10 gain']);
        expect(pressedIn(group('Next-day direction'))).toEqual(['Loss']);
        expect(group('Option picks').querySelector('.model-cell-score .visually-hidden')).toHaveTextContent('Top 10 gain:');
        expect(daysIn('Option picks')).toHaveAccessibleDescription(noteOf('top10_gain', OPTIONS_TASK));
        expect(daysIn('Next-day direction')).toHaveTextContent(/^Loss 1\.600, part by part, last 20 days$/);
        expect(group('Option picks').querySelector('.model-score-value')).toHaveTextContent('3.10%');
    });

    it('leaves the stock list as it was: its rows, and on Loss, loss\'s parts (#283)', async () => {
        await both();

        expect(namesIn('Next-day direction')).toEqual(['pt-gnn', 'tables', 'fresh']);
        expect([...group('Next-day direction').querySelector('.model-row').querySelectorAll('.model-part-cell-value')].map((value) => value.textContent))
            .toEqual(['0.720', '0.620', '0.268']);
    });

    it('shows the options list\'s two parts on Loss, centered under their line, its link to its picks still under its description (#322)', async () => {
        await both();

        const row = group('Option picks').querySelector('.model-row');
        const newest = optionsTrackOf(5).slice(-1)[0];

        expect(group('Option picks').querySelector('.model-list')).toHaveClass('model-list-parts');
        expect(row).toHaveClass('model-row-centered');
        expect(row.querySelector('.model-cell-parts')).toHaveClass('model-cell-parts-centered');
        expect(row.querySelector('.model-part-cells')).toHaveClass('model-part-cells-centered');
        expect([...row.querySelectorAll('.model-part-cell-name')].map((name) => name.textContent)).toEqual(['Makes money', 'Size of the gain']);
        expect([...row.querySelectorAll('.model-part-cell-value')].map((value) => value.textContent))
            .toEqual([formatScore(newest.average.profit_log_loss_1d, 'loss'), formatScore(newest.average.gain_pinball_1d, 'loss')]);
        expect(daysIn('Option picks')).toHaveTextContent(/^Loss 0\.840, part by part, last 20 days$/);
        expect(daysIn('Option picks')).toHaveAccessibleDescription(noteOf('loss', OPTIONS_TASK));
        expect(row.querySelector('.model-score-value')).toBeNull();
        expect(within(row).getByRole('link', { name: 'See its picks ›' }).previousElementSibling).toHaveClass('model-description');
        expect(group('Next-day direction').querySelector('.model-row')).not.toHaveClass('model-row-centered');
        expect(group('Next-day direction').querySelector('.model-cell-parts')).not.toHaveClass('model-cell-parts-centered');
    });

    it('lets a stock model and pt-options be ticked together on Top 10 gain, drawn each beside its own baseline', async () => {
        const { container } = await both({ scores: { direction: 'top10_gain' } });

        await userEvent.click(box('pt-gnn'));

        expect(box('pt-options')).toBeEnabled();

        await userEvent.click(box('pt-options'));

        const chart = screen.getByRole('region', { name: 'Comparison' });

        expect(within(chart).getByRole('heading', { name: 'Comparing pt-gnn and pt-options' })).toBeInTheDocument();
        expect(container.querySelectorAll('.model-compare .recharts-line-curve')).toHaveLength(4);
        expect(within(chart).getByText(/These trades last different lengths/)).toBeInTheDocument();
        expect(window.location.search).toBe('?compare=pt-gnn,pt-options');
    });

    it('turns pt-options down beside a stock model on loss, as before', async () => {
        await both();

        await userEvent.click(box('pt-gnn'));

        expect(box('pt-options')).toBeDisabled();
    });

    it('compares two tasks by a picker of its own of the scores they share, apart from the lists\' pickers', async () => {
        await both({ scores: { direction: 'top10_gain' } });

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('pt-options'));

        const chart = screen.getByRole('region', { name: 'Comparison' });

        expect(buttonsIn(chart).map((button) => button.textContent)).toEqual(['Top 10 gain', 'Top 10 wins']);

        await userEvent.click(within(chart).getByRole('button', { name: 'Top 10 wins' }));

        expect(chart.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Top 10 wins, 20-day averages of pt-gnn and pt-options/));
        expect(pressedIn(group('Next-day direction'))).toEqual(['Top 10 gain']);
    });

    it('ticks a third of either task on the score compared, and follows the list\'s picker again once one task is left', async () => {
        await both({ scores: { direction: 'top10_gain' } });

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('pt-options'));

        expect(box('tables')).toBeEnabled();

        await userEvent.click(box('pt-options'));
        await userEvent.click(box('tables'));

        const chart = screen.getByRole('region', { name: 'Comparison' });

        expect(within(chart).queryByRole('group', { name: 'Score' })).toBeNull();
        expect(chart.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Top 10 gain, 20-day averages of pt-gnn and tables/));
    });

    it('reopens a comparison of two tasks from its address, on the first score they share', async () => {
        at('/model?compare=pt-options,tables');

        await both();

        const chart = screen.getByRole('region', { name: 'Comparison' });

        expect(box('pt-options')).toBeChecked();
        expect(box('tables')).toBeChecked();
        expect(pressedIn(chart)).toEqual(['Top 10 gain']);
    });

    it('reads an address of two tasks as what the tasks let it compare', () => {
        const { models, tasks } = optionsListingOf();

        expect(linkedCompare('?compare=pt-gnn,pt-options,beater', models, tasks).map((each) => each.name))
            .toEqual(['pt-gnn', 'pt-options', 'beater']);
        expect(linkedCompare('?compare=pt-gnn,pt-options', models).map((each) => each.name)).toEqual(['pt-gnn']);
        expect(linkedCompare('?compare=pt-gnn,pt-options', listingOf().models.concat([models[4]]), listingOf().tasks).map((each) => each.name))
            .toEqual(['pt-gnn']);
    });
});

describe('compare', () => {
    it('says how to start one, then how to finish it', async () => {
        answer();
        await open();

        expect(screen.getByText('Tick two or three models that predict the same thing to compare them.')).toBeInTheDocument();

        await userEvent.click(box('pt-gnn'));

        expect(screen.getByText('Tick one or two more Next-day direction models to compare them with pt-gnn.')).toBeInTheDocument();
    });

    describe('the lists\' first line (#306)', () => {
        const lead = () => document.querySelector('.model-main > .model-lead');

        it('comes first in the lists\' column, over the first list: the hint, then the docs\' link', async () => {
            answer();
            await open();

            expect(document.querySelector('.model-main').firstElementChild).toBe(lead());
            expect(lead().nextElementSibling).toHaveClass('model-group');
            expect([...lead().children].map((each) => each.className)).toEqual(['model-hint', 'api-links model-lead-docs']);
            expect(lead()).toHaveTextContent(/^Tick two or three models that predict the same thing to compare them\.$/);
        });

        it('holds how to finish a comparison once a model is ticked', async () => {
            answer();
            await open();

            await userEvent.click(box('pt-gnn'));

            expect(lead().querySelector('.model-hint')).toHaveTextContent(/^Tick one or two more Next-day direction models to compare them with pt-gnn\.$/);
        });

        it('holds the link alone over the comparison once two are ticked, and the hint again once it is cleared', async () => {
            answer();
            await open();

            await userEvent.click(box('pt-gnn'));
            await userEvent.click(box('tables'));

            expect(lead().querySelector('.model-hint')).toBeNull();
            expect(within(lead()).getByRole('link', { name: 'How the models work' })).toBeInTheDocument();
            expect(lead().nextElementSibling).toHaveClass('model-compare');

            await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

            expect(lead().querySelector('.model-hint')).toHaveTextContent('Tick two or three models that predict the same thing to compare them.');
            expect(lead().nextElementSibling).toHaveClass('model-group');
        });
    });

    it('draws the comparison once two of one task are ticked, and writes it in the address', async () => {
        answer();
        await open();

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('tables'));

        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn and tables' })).toBeInTheDocument();
        expect(window.location.search).toBe('?compare=pt-gnn,tables');
    });

    it('lets no model of another task be ticked beside them, and says why', async () => {
        answer();
        await open();
        await showRetired();

        await userEvent.click(box('pt-gnn'));

        expect(box('beater')).toBeDisabled();
        expect(box('tables')).toBeEnabled();
    });

    it('lets no fourth be ticked', async () => {
        const listing = listingOf();

        listing.models.push(modelOf({ name: 'fourth' }));
        answer(listing);
        await open();

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('tables'));
        await userEvent.click(box('fresh'));

        expect(box('fourth')).toBeDisabled();
        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn, tables and fresh' })).toBeInTheDocument();
    });

    it('turns down a model that cannot be ticked, however it is asked', async () => {
        answer();
        const { ref } = await open();

        await userEvent.click(box('pt-gnn'));
        act(() => ref.current.pick(listingOf().models[3]));

        expect(ref.current.state.picked.map((each) => each.name)).toEqual(['pt-gnn']);
    });

    it('keeps each model\'s color while it stays ticked, and gives a freed one to the next ticked', async () => {
        answer();
        const { container } = await open();
        const swatch = (name) => box(name).closest('.model-row').querySelector('.model-swatch');

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('tables'));
        await userEvent.click(box('fresh'));

        expect(swatch('fresh')).toHaveStyle({ backgroundColor: COMPARE_COLORS[2] });

        await userEvent.click(box('pt-gnn'));

        expect(swatch('tables')).toHaveStyle({ backgroundColor: COMPARE_COLORS[1] });
        expect(swatch('fresh')).toHaveStyle({ backgroundColor: COMPARE_COLORS[2] });
        expect(swatch('pt-gnn')).toBeNull();
        expect(window.location.search).toBe('?compare=tables,fresh');

        await userEvent.click(box('pt-gnn'));

        expect(swatch('pt-gnn')).toHaveStyle({ backgroundColor: COMPARE_COLORS[0] });
        expect(window.location.search).toBe('?compare=pt-gnn,tables,fresh');

        const lines = [...container.querySelectorAll('.model-compare .recharts-line-curve')].map((line) => line.getAttribute('stroke'));

        expect(lines).toEqual(expect.arrayContaining(COMPARE_COLORS));
    });

    it('is cleared from its button, and from the address', async () => {
        answer();
        await open();

        await userEvent.click(box('pt-gnn'));
        await userEvent.click(box('tables'));
        await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

        expect(screen.queryByRole('heading', { name: /^Comparing/ })).toBeNull();
        expect(box('pt-gnn')).not.toBeChecked();
        expect(window.location.search).toBe('');
    });

    it('reopens from an address that names one', async () => {
        at('/model?compare=tables,pt-gnn');
        answer();

        await open();

        expect(screen.getByRole('heading', { name: 'Comparing tables and pt-gnn' })).toBeInTheDocument();
        expect(box('tables')).toBeChecked();
        expect(box('pt-gnn')).toBeChecked();
    });

    it('rewrites an address that names what cannot be compared as what it does compare', async () => {
        at('/model?compare=pt-gnn,nope,beater');
        answer();

        await open();

        expect(window.location.search).toBe('?compare=pt-gnn');
    });
});

describe('the lists\' holds, from format 5 on (#300)', () => {
    //
    // a format 5 listing: tables-gnn and pt-gnn with their holds, a little
    // behind it, and pt-options with its three, each model's track record with
    // its holds' columns -- the newest five days without their 5-day results,
    // and none with a 20-day result
    //
    const BEHIND = { loss: (at) => 1.62 + (at % 3) * 0.01 };

    function held(props = {}) {
        answer(heldListingOf(), (name) => {
            if (name === 'pt-options') {
                return optionsTrackOf(30);
            }

            return heldTrackOf(30, name === 'pt-gnn' ? BEHIND : {});
        });

        return open(props);
    }

    //
    // the same, a little later: each stock model's oldest ten days with their
    // 20-day results in, and Combined's with them, so every hold has a result
    //
    function allIn(props = {}) {
        const track = (name) => heldTrackOf(30, name === 'pt-gnn' ? { twenty: 10, ...BEHIND } : { twenty: 10 });

        answer(
            heldListingOf([
                heldModelOf({}, track('tables-gnn')),
                heldModelOf({ name: 'pt-gnn', description: 'A graph model of the market' }, track('pt-gnn')),
                optionsModelOf({ holds: holdsFrom(optionsTrackOf(30), OPTIONS_TASK.scores) }),
            ]),
            (name) => (name === 'pt-options' ? optionsTrackOf(30) : track(name)),
        );

        return open(props);
    }

    const buttons = (name, picker) => within(within(group(name)).getByRole('group', { name: picker })).getAllByRole('button');
    const offIn = (name, picker) => buttons(name, picker).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, picker) => buttons(name, picker).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');

    it('gives each list a hold picker of its own beside its score picker, with Combined for a task of stocks', async () => {
        await held();

        expect(buttons('Next-day direction', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        expect(buttons('Option picks', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
        expect(within(group('Next-day direction')).getByRole('group', { name: 'Hold' }).closest('.model-controls'))
            .toBe(within(group('Next-day direction')).getByRole('group', { name: 'Score' }).closest('.model-controls'));
    });

    it('opens on 1 day, so each list reads as before format 5: its rows on the listing\'s own scores', async () => {
        await held({ scores: { direction: 'auc_up' } });

        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['1 day']);
        expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
        expect(rowOf('tables-gnn').querySelector('.model-cell-score .visually-hidden')).toHaveTextContent(/^Up\/down AUC:$/);
        expect(rowOf('tables-gnn').querySelector('.model-score-days')).toHaveTextContent(/^last 20 days$/);
        expect(rowOf('tables-gnn').querySelector('.model-score-value')).toHaveTextContent(formatScore(heldModelOf().score.auc_up, 'auc_up'));
    });

    it('changes nothing, and breaks nothing, where a hold is picked with no store listening', async () => {
        await held();
        await userEvent.click(within(group('Next-day direction')).getByRole('button', { name: '5 days' }));

        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['1 day']);
    });

    it('hands the hold picked up with its task', async () => {
        const onHold = jest.fn();

        await allIn({ onHold: onHold });
        await userEvent.click(within(group('Next-day direction')).getByRole('button', { name: 'Combined' }));
        await userEvent.click(within(group('Option picks')).getByRole('button', { name: '20 days' }));

        expect(onHold.mock.calls).toEqual([['direction', 'combined'], ['option-picks', 20]]);
    });

    it('puts each row\'s score, how it stands, its days and its trend line on the hold picked, named with it', async () => {
        await held({ holds: { direction: 5 }, scores: { direction: 'auc_up' } });

        const row = rowOf('tables-gnn');

        expect(row.querySelector('.model-cell-score .visually-hidden')).toHaveTextContent('Up/down AUC, 5-day hold:');
        expect(row.querySelector('.model-score-value')).toHaveTextContent(formatScore(heldModelOf().holds['5d'].score.auc_up, 'auc_up'));
        expect(row.querySelector('.model-score-days')).toHaveTextContent(/^last 20 days$/);
        expect(group('Next-day direction').querySelector('.model-hold-line')).toHaveTextContent(/^5-day hold: bought at 9:40 AM on the next trading day/);
        expect(within(row).getByRole('img', { name: /^tables-gnn's Up\/down AUC, 5-day hold, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    it('puts loss\'s three parts on the hold, from its own columns', async () => {
        await held({ holds: { direction: 5 } });

        const newest = heldTrackOf(30).slice(-1)[0];

        expect([...rowOf('tables-gnn').querySelectorAll('.model-part-cell-value')].map((cell) => cell.textContent)).toEqual([
            formatScore(newest.average.up_log_loss_5d, 'loss'),
            formatScore(newest.average.beats_log_loss_5d, 'loss'),
            formatScore(newest.average.move_pinball_5d, 'loss'),
        ]);
    });

    it('leaves the other task\'s list on its own hold', async () => {
        await allIn({ holds: { direction: 20 } });

        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['20 days']);
        expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
    });

    it('offers no Combined on the options list, and shows it on 1 day where Combined is kept for it', async () => {
        await held({ holds: { 'option-picks': 'combined' } });

        expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
    });

    it('disables the top 10\'s two on Combined, and shows loss for one picked', async () => {
        await allIn({ holds: { direction: 'combined' }, scores: { direction: 'top10_wins' } });

        expect(buttons('Next-day direction', 'Score').filter((button) => button.disabled).map((button) => button.textContent))
            .toEqual(['Top 10 gain', 'Top 10 wins']);
        expect(pressedIn('Next-day direction', 'Score')).toEqual(['Loss']);
        expect(buttons('Option picks', 'Score').some((button) => button.disabled)).toBe(false);
    });

    it('compares a list\'s models on the hold it is on, and says how long its trades last on it (#363)', async () => {
        at('/model?compare=tables-gnn,pt-options');
        await allIn({ holds: { direction: 5, 'option-picks': 1 } });

        const chart = within(screen.getByRole('region', { name: 'Comparison' }));

        expect(chart.getByRole('list', { name: 'Legend' })).toHaveTextContent('tables-gnn, 5-day hold');
        expect(chart.getByText(/These trades last different lengths: 5 trading days for Next-day direction, and 9:40 to 3:40 the next trading day for Option picks\./))
            .toBeInTheDocument();
    });

    it('compares a list on Combined by its 1-day hold, as Combined has no top 10 to wait for (#363)', async () => {
        at('/model?compare=tables-gnn,pt-options');
        const { container } = await allIn({ holds: { direction: 'combined' } });
        const chart = screen.getByRole('region', { name: 'Comparison' });

        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['Combined']);
        expect(container.querySelectorAll('.model-compare .recharts-line-curve')).toHaveLength(4);
        expect(within(chart).getByRole('list', { name: 'Legend' })).not.toHaveTextContent('combined');
        expect(within(chart).getByText(/9:40 to 3:40 the same day for Next-day direction/)).toBeInTheDocument();
        expect(container.querySelector('.model-compare .model-readout')).toHaveTextContent('tables-gnn');
        expect(container.querySelector('.model-compare .model-readout')).not.toHaveTextContent('not in yet');
    });

    it('grays out a hold no model of the list has a result on yet, in the buttons and a phone\'s menu', async () => {
        await held();

        const menu = [...group('Next-day direction').querySelectorAll('.model-score-menu select')]
            .find((select) => select.parentNode.textContent.startsWith('Hold'));

        expect(offIn('Next-day direction', 'Hold')).toEqual(['20 days', 'Combined']);
        expect(offIn('Option picks', 'Hold')).toEqual([]);
        expect([...menu.options].filter((option) => option.disabled).map((option) => option.textContent)).toEqual(['20 days', 'Combined']);
    });

    it('offers a hold once a model of the list has a result on it', async () => {
        await allIn();

        expect(offIn('Next-day direction', 'Hold')).toEqual([]);
    });

    it('stays on 1 day where the hold picked has no result yet, and hands nothing up for a click on it', async () => {
        const onHold = jest.fn();

        await held({ holds: { direction: 'combined' }, onHold: onHold });
        await userEvent.click(within(group('Next-day direction')).getByRole('button', { name: '20 days' }));

        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['1 day']);
        expect(group('Next-day direction').querySelector('.model-hold-line')).toHaveTextContent(/^1-day hold: /);
        expect(rowOf('tables-gnn').querySelector('.model-cell-parts .model-parts-note')).toHaveTextContent(/, last 20 days$/);
        expect(onHold).not.toHaveBeenCalled();
    });

    it('sorts each list by its models\' scores on the hold, and by name where none has one yet', async () => {
        await held({ holds: { direction: 5 } });

        expect(namesIn('Next-day direction')).toEqual(['tables-gnn', 'pt-gnn']);
    });

    it('offers a list of stock models the listing gives no holds its three and Combined, all but 1 day grayed out, on 1 day (#311)', async () => {
        answer(optionsListingOf(), (name) => (name === 'pt-options' ? optionsTrackOf(5) : withTop10(trackOf(5))));
        await open({ holds: { direction: 5 } });

        expect(buttons('Next-day direction', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        expect(offIn('Next-day direction', 'Hold')).toEqual(['5 days', '20 days', 'Combined']);
        expect(pressedIn('Next-day direction', 'Hold')).toEqual(['1 day']);
        expect(group('Next-day direction').querySelector('.model-hold-line')).toHaveTextContent(/^1-day hold: from 9:40 AM to 3:40 PM on the next trading day/);
        expect(group('Next-day direction').querySelector('.model-parts-note')).toHaveTextContent(/, last 20 days$/);
    });

    describe('an options list before format 5, its holds from its models\' track records (#300)', () => {
        const optionsRow = () => rowOf('pt-options');
        const valueIn = () => optionsRow().querySelector('.model-score-value');
        const daysIn = () => optionsRow().querySelector('.model-score-days');
        const noteIn = (row = optionsRow()) => row.querySelector('.model-parts-note');
        const partsIn = (row = optionsRow()) => [...row.querySelectorAll('.model-part-cell-value')].map((value) => value.textContent);

        //
        // the options list on Profit AUC, a score of one figure: Loss shows its
        // two parts (#322)
        //
        const AUC = { 'option-picks': 'profit_auc' };

        it('offers its three holds on 1 day, with the line saying what the hold is', async () => {
            answer(optionsListingOf(), (name) => (name === 'pt-options' ? optionsTrackOf(30) : withTop10(trackOf(5))));
            await open();

            expect(buttons('Option picks', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
            expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
            expect(group('Option picks').querySelector('.model-hold-line'))
                .toHaveTextContent('1-day hold: bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid the day after.');
        });

        it('shows each row\'s score on a longer hold as its track record has it, and its days', async () => {
            const rows = optionsTrackOf(30);
            const scored = (hold) => rows.filter((row) => row.score[`loss_${hold}d`] !== null);
            const newest = (hold) => scored(hold)[scored(hold).length - 1];

            const onHold = jest.fn();

            answer(optionsListingOf(), (name) => (name === 'pt-options' ? rows : withTop10(trackOf(5))));

            const { unmount } = await open({ scores: AUC, holds: { 'option-picks': 5 }, onHold: onHold });

            expect(valueIn()).toHaveTextContent(formatScore(newest(5).average.profit_auc_5d, 'profit_auc'));
            expect(daysIn()).toHaveTextContent('last 20 days');
            expect(optionsRow().querySelector('.model-cell-score .model-gap')).toHaveTextContent(`, ${formatScore(newest(5).baseline_average.profit_auc_5d, 'profit_auc')}`);
            expect(group('Option picks').querySelector('.model-hold-line')).toHaveTextContent('5-day hold: sold at the 3:40 PM bid 5 trading days after the buy day.');

            await userEvent.click(within(within(group('Option picks')).getByRole('group', { name: 'Hold' })).getByRole('button', { name: '20 days' }));

            expect(onHold).toHaveBeenCalledWith('option-picks', 20);

            unmount();
            await open({ scores: AUC, holds: { 'option-picks': 20 } });

            expect(valueIn()).toHaveTextContent(formatScore(newest(20).average.profit_auc_20d, 'profit_auc'));
            expect(daysIn()).toHaveTextContent(`${scored(20).length} days so far`);
        });

        it('shows loss and its two parts on a longer hold as its track record has them, and its days (#322)', async () => {
            const rows = optionsTrackOf(30);
            const scored = (hold) => rows.filter((row) => row.score[`loss_${hold}d`] !== null);
            const newest = (hold) => scored(hold)[scored(hold).length - 1];
            const last = rows[rows.length - 1];

            answer(optionsListingOf(), (name) => (name === 'pt-options' ? rows : withTop10(trackOf(5))));

            const { unmount } = await open({ holds: { 'option-picks': 5 } });

            expect(noteIn()).toHaveTextContent(`Loss ${formatScore(newest(5).average.loss_5d, 'loss')}, part by part, last 20 days`);
            expect(partsIn()).toEqual([formatScore(last.average.profit_log_loss_5d, 'loss'), formatScore(last.average.gain_pinball_5d, 'loss')]);

            unmount();
            await open({ holds: { 'option-picks': 20 } });

            expect(noteIn()).toHaveTextContent(`Loss ${formatScore(newest(20).average.loss_20d, 'loss')}, part by part, ${scored(20).length} days so far`);
            expect(partsIn()).toEqual([formatScore(last.average.profit_log_loss_20d, 'loss'), formatScore(last.average.gain_pinball_20d, 'loss')]);
        });

        //
        // a second options model beside pt-options, whose track record `record`
        // answers with: on its way, or none at all
        //
        function twoOptions(record, props = {}) {
            const listing = optionsListingOf();

            listing.models = listing.models.concat([optionsModelOf({ name: 'tables-options' })]);
            loadListing.mockResolvedValue(listing);
            loadReport.mockImplementation((name) => {
                if (name === 'tables-options') {
                    return record;
                }

                return Promise.resolve(name === 'pt-options' ? optionsTrackOf(30) : withTop10(trackOf(5)));
            });

            return open(props);
        }

        const otherRow = () => rowOf('tables-options');

        it('grays out the longer holds and stays on 1 day while its models\' track records are on their way, and offers them once one is in', async () => {
            const record = deferred();

            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockImplementation((name) => (name === 'pt-options' ? record.promise : Promise.resolve(withTop10(trackOf(5)))));
            await open({ holds: { 'option-picks': 5 } });

            expect(offIn('Option picks', 'Hold')).toEqual(['5 days', '20 days']);
            expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
            expect(noteIn()).toHaveTextContent(`Loss ${formatScore(optionsListingOf().models.find((model) => model.name === 'pt-options').score.loss, 'loss')}, part by part, last 20 days`);
            expect(optionsRow().querySelector('.model-part-cell-value .graph-pending-bar')).not.toBeNull();

            await act(async () => record.resolve(optionsTrackOf(30)));

            expect(offIn('Option picks', 'Hold')).toEqual([]);
            expect(pressedIn('Option picks', 'Hold')).toEqual(['5 days']);
        });

        it('grays out the longer holds where its one model\'s track record could not be had', async () => {
            answer(optionsListingOf(), (name) => (name === 'pt-options' ? null : withTop10(trackOf(5))));
            await open({ holds: { 'option-picks': 5 } });

            expect(offIn('Option picks', 'Hold')).toEqual(['5 days', '20 days']);
            expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
        });

        it('holds bars in a row\'s figures on a longer hold while its track record is on its way, where another\'s is in', async () => {
            await twoOptions(new Promise(() => {}), { scores: AUC, holds: { 'option-picks': 5 } });

            expect(pressedIn('Option picks', 'Hold')).toEqual(['5 days']);
            expect(otherRow().querySelector('.model-score-value .graph-pending-bar')).not.toBeNull();
            expect(otherRow().querySelector('.model-score-days .graph-pending-bar')).not.toBeNull();
            expect(valueIn().querySelector('.graph-pending-bar')).toBeNull();
        });

        it('holds bars in place of a row\'s loss, its days and its parts there too (#322)', async () => {
            await twoOptions(new Promise(() => {}), { holds: { 'option-picks': 5 } });

            expect(pressedIn('Option picks', 'Hold')).toEqual(['5 days']);
            expect(noteIn(otherRow()).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(otherRow().querySelector('.model-part-cell-value .graph-pending-bar')).not.toBeNull();
            expect(noteIn().querySelector('.graph-pending-bar')).toBeNull();
        });

        it('shows a dash on a longer hold where a model\'s track record could not be had, where another\'s is in', async () => {
            await twoOptions(Promise.resolve(null), { scores: AUC, holds: { 'option-picks': 5 } });

            expect(pressedIn('Option picks', 'Hold')).toEqual(['5 days']);
            expect(otherRow().querySelector('.model-score-value')).toHaveTextContent('–');
            expect(otherRow().querySelector('.model-score-days')).toHaveTextContent('no scored days yet');
        });

        it('shows a dash for a row\'s loss and its parts there too (#322)', async () => {
            await twoOptions(Promise.resolve(null), { holds: { 'option-picks': 5 } });

            expect(noteIn(otherRow())).toHaveTextContent(/^Loss –, part by part, no scored days yet$/);
            expect(partsIn(otherRow())).toEqual(['–', '–']);
        });
    });

    it('draws each model ticked on its list\'s hold in the comparison, named with it', async () => {
        await held({ holds: { direction: 5 } });

        fireEvent.click(box('tables-gnn'));
        fireEvent.click(box('pt-gnn'));

        const legend = within(screen.getByRole('region', { name: 'Comparison' })).getByRole('list', { name: 'Legend' });

        expect(legend).toHaveTextContent('tables-gnn, 5-day hold');
        expect(legend).toHaveTextContent('pt-gnn, 5-day hold');
    });

    it('names no hold in the comparison on 1 day, as before format 5', async () => {
        await held();

        fireEvent.click(box('tables-gnn'));
        fireEvent.click(box('pt-gnn'));

        expect(within(screen.getByRole('region', { name: 'Comparison' })).getByRole('list', { name: 'Legend' })).not.toHaveTextContent('hold');
    });

    describe('the note after each list\'s Hold (#311)', () => {
        const nameIn = (name) => group(name).querySelector('.model-holds > .model-control-label');

        it('says how long each list\'s picks are held, why a hold is grayed out while one is, and on stocks what Combined is', async () => {
            await held();

            expect(nameIn('Next-day direction')).toHaveAccessibleDescription(
                'How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.',
            );
            expect(nameIn('Next-day direction').querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
            expect(nameIn('Option picks')).toHaveAccessibleDescription('How long each option is held before it’s sold.');
        });

        it('drops why a hold is grayed out once no hold of the list is', async () => {
            await allIn();

            expect(nameIn('Next-day direction')).toHaveAccessibleDescription('How long each stock is held before it’s sold. Combined is the average of the three.');
        });

        it('says why on an options list before format 5 while its track record is on its way, and drops it once it is in', async () => {
            const record = deferred();

            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockImplementation((name) => (name === 'pt-options' ? record.promise : Promise.resolve(withTop10(trackOf(5)))));
            await open();

            expect(nameIn('Option picks')).toHaveAccessibleDescription('How long each option is held before it’s sold. A hold is grayed out until its first results come in.');

            await act(async () => record.resolve(optionsTrackOf(30)));

            expect(nameIn('Option picks')).toHaveAccessibleDescription('How long each option is held before it’s sold.');
        });

        it('is on a list of stocks before format 5 too, saying why its holds are grayed out', async () => {
            answer(optionsListingOf(), (name) => (name === 'pt-options' ? optionsTrackOf(5) : withTop10(trackOf(5))));
            await open();

            expect(nameIn('Next-day direction')).toHaveAccessibleDescription(
                'How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.',
            );
        });
    });
});

describe('a format 12 listing: the rates models and Home values (#350)', () => {
    //
    // each model's track record, by its name: the daily models' by day, and
    // tables-housing's by month, October 2026 to February 2027
    //
    const RECORDS = {
        'tables-gnn': () => twinTrackOf(),
        'pt-gnn': () => heldTrackOf(30, { loss: (at) => 1.62 + (at % 3) * 0.01 }),
        'tables-gnn-rates': () => ratesTrackOf(),
        'pt-options': () => optionsTrackOf(30),
        'tables-options': () => twinTrackOf({ name: 'tables-options-rates' }),
        'tables-options-rates': () => ratesTrackOf({ name: 'tables-options-rates' }),
        'tables-housing': () => housingTrackOf(),
    };

    const recordOf = (name) => RECORDS[name]();

    //
    // the axis the daily rows share, as the page would draw it from the daily
    // models' records alone
    //
    const dailySpan = () => {
        const daily = {};

        Object.keys(RECORDS).filter((name) => name !== 'tables-housing').forEach((name) => {
            daily[name] = recordOf(name);
        });

        return trendSpan(recentDays(daily), 20);
    };

    function twelve(props = {}) {
        answer(format12ListingOf(), recordOf);

        return open(props);
    }

    const buttons = (name, picker) => within(within(group(name)).getByRole('group', { name: picker })).getAllByRole('button');
    const offIn = (name, picker) => buttons(name, picker).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, picker) => buttons(name, picker).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const filtered = () => [...screen.getByRole('region', { name: 'What it predicts' }).querySelectorAll('.model-filter-name')].map((name) => name.textContent);
    const listed = () => [...document.querySelectorAll('.model-list > [role="list"]')].map((list) => list.getAttribute('aria-label'));

    it('lists Home values last, in the filters and the lists, though the listing names it first', async () => {
        await twelve();

        expect(format12ListingOf().tasks[0].name).toBe('Home values');
        expect(filtered()).toEqual(['Stock moves', 'Option picks', 'Home values']);
        expect(listed()).toEqual(['Stock moves models', 'Option picks models', 'Home values models']);
        expect(namesIn('Home values')).toEqual(['tables-housing']);
    });

    it('puts each rates model in its task\'s list, New until its 20th scored day', async () => {
        await twelve();

        expect(namesIn('Stock moves')).toContain('tables-gnn-rates');
        expect(namesIn('Option picks')).toContain('tables-options-rates');
        expect(ratesModelOf().scored_days).toBeLessThan(20);
        expect(rowOf('tables-gnn-rates').querySelector('.model-pill')).toHaveTextContent(`New · day ${ratesModelOf().scored_days} of 20`);
        expect(rowOf('tables-options-rates').querySelector('.model-pill')).toHaveTextContent(`New · day ${optionsRatesModelOf().scored_days} of 20`);
        expect(rowOf('tables-gnn-rates').querySelector('.model-cell-parts')).not.toBeNull();
    });

    it('ticks each rates model with the others of its task', async () => {
        await twelve();
        await userEvent.click(box('tables-gnn'));
        await userEvent.click(box('tables-gnn-rates'));

        expect(box('tables-gnn-rates')).toBeChecked();
        expect(window.location.search).toBe('?compare=tables-gnn,tables-gnn-rates');
        expect(screen.getByRole('heading', { name: 'Comparing tables-gnn and tables-gnn-rates' })).toBeInTheDocument();
    });

    it('counts tables-housing under New in the Status filter, so leaving New out leaves Home values with no list', async () => {
        await twelve();
        await userEvent.click(within(screen.getByRole('region', { name: 'Status' })).getByRole('button', { name: /^New/ }));

        expect(screen.queryByRole('list', { name: 'Home values models' })).toBeNull();
    });

    it('offers Home values\' list Loss alone, and holds of 1, 3 and 12 months, on 1 month, the 12 grayed out, with its line and note in months', async () => {
        await twelve();

        expect(buttons('Home values', 'Score').map((button) => button.textContent)).toEqual(['Loss']);
        expect(buttons('Home values', 'Hold').map((button) => button.textContent)).toEqual(['1 month', '3 months', '12 months']);
        expect(offIn('Home values', 'Hold')).toEqual(['12 months']);
        expect(pressedIn('Home values', 'Hold')).toEqual(['1 month']);
        expect(group('Home values').querySelector('.model-hold-line')).toHaveTextContent(
            /^1-month hold: from a month’s home values to the next month’s\. Each result comes in once that month’s values are in, about the 20th of the month after it\.$/,
        );
        expect(group('Home values').querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription(
            'How far ahead each prediction looks: 1, 3 or 12 months. A hold is grayed out until its first results come in.',
        );
        expect(pressedIn('Stock moves', 'Hold')).toEqual(['1 day']);
    });

    it('hands up a month hold picked with its task', async () => {
        const onHold = jest.fn();

        await twelve({ onHold: onHold });
        await userEvent.click(within(within(group('Home values')).getByRole('group', { name: 'Hold' })).getByRole('button', { name: '3 months' }));

        expect(onHold).toHaveBeenCalledWith('home-values', '3m');
    });

    it('puts Home values\' rows on the month hold kept for it, and leaves the other lists on theirs', async () => {
        await twelve({ holds: { 'home-values': '3m', 'next-day-move': 5 } });

        expect(pressedIn('Home values', 'Hold')).toEqual(['3 months']);
        expect(group('Home values').querySelector('.model-hold-line')).toHaveTextContent(/^3-month hold: /);
        expect(rowOf('tables-housing').querySelector('.model-score-value')).toHaveTextContent(/^0\.0120$/);
        expect(rowOf('tables-housing').querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: December 2026, 25,542 ZIP codes$/);
        expect(pressedIn('Stock moves', 'Hold')).toEqual(['5 days']);
        expect(pressedIn('Option picks', 'Hold')).toEqual(['1 day']);
    });

    it('stays on 1 month where the month hold kept has no result yet', async () => {
        await twelve({ holds: { 'home-values': '12m' } });

        expect(pressedIn('Home values', 'Hold')).toEqual(['1 month']);
        expect(rowOf('tables-housing').querySelector('.model-score-value')).toHaveTextContent(/^0\.0042$/);
    });

    it('shows Home values\' row: its month, its loss beside the two simple guesses, and no loss parts, in a list laid out wide', async () => {
        await twelve();

        const row = rowOf('tables-housing');

        expect(row.querySelector('.model-pill')).toHaveTextContent(/^New · month 5 of 12$/);
        expect(row.querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: February 2027, 26,418 ZIP codes$/);
        expect(row.querySelector('.model-credit')).toHaveTextContent(/^Home values: housing market$/);
        expect(row.querySelector('.model-score-value')).toHaveTextContent(/^0\.0042$/);
        expect(row.querySelector('.model-score-days')).toHaveTextContent(/^5 months so far$/);
        expect([...row.querySelectorAll('.model-guesses > .model-gap')].map((line) => line.textContent)).toEqual([
            '▲ 0.0009 better than no change, 0.0051',
            '▲ 0.0002 better than carried forward, 0.0044',
        ]);
        expect(row.querySelector('.model-cell-parts')).toBeNull();
        expect(group('Home values').querySelector('.model-list')).toHaveClass('model-list-wide');
        expect(group('Home values').querySelector('.model-list')).not.toHaveClass('model-list-parts');
        expect(group('Stock moves').querySelector('.model-list')).toHaveClass('model-list-parts');
        expect(group('Option picks').querySelector('.model-list')).not.toHaveClass('model-list-wide');
    });

    it('draws the daily rows\' trend lines on their days alone, and Home values\' on its own months', async () => {
        await twelve();

        expect(dailySpan()).toMatch(/ – Dec 3$/);
        expect(rowOf('tables-gnn').querySelector('.model-trend-span')).toHaveTextContent(dailySpan());
        expect(rowOf('tables-gnn-rates').querySelector('.model-trend-span')).toHaveTextContent(dailySpan());
        expect(rowOf('tables-housing').querySelector('.model-trend-span')).toHaveTextContent(/^12-month average, Oct 2026 – Feb 2027$/);
        expect(rowOf('tables-housing').querySelectorAll('.recharts-line-dot')).toHaveLength(5);
    });

    it('never ticks Home values\' model: its box is disabled and says why, with none ticked, and an address cannot tick it', async () => {
        const listing = format12ListingOf();

        expect(linkedCompare('?compare=tables-housing,tables-gnn', listing.models, listing.tasks)).toEqual([{ name: 'tables-gnn', slot: 0 }]);

        await twelve();

        expect(box('tables-housing')).toBeDisabled();
        expect(box('tables-housing')).not.toBeChecked();
        expect(box('tables-gnn')).not.toBeDisabled();

        await userEvent.hover(box('tables-housing').parentElement);

        expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts home values, so there’s nothing to compare it with\.$/);
    });

    it('shows a format 11 listing as before: the listing\'s order, its holds of days, and nothing of months', async () => {
        answer({ ...heldListingOf(), format_version: 11 }, (name) => (name === 'pt-options' ? optionsTrackOf(30) : heldTrackOf(30)));
        await open();

        expect(filtered()).toEqual(['Next-day direction', 'Beat the average', 'Option picks']);
        expect(listed()).toEqual(['Next-day direction models', 'Option picks models']);
        expect(buttons('Next-day direction', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        expect(buttons('Option picks', 'Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
        expect(rowOf('tables-gnn').querySelector('.model-trend-span')).toHaveTextContent(trendSpan(recentDays({ a: heldTrackOf(30) }), 20));
        expect(document.querySelector('.model-list-wide, .model-newest, .model-credit, .model-guesses, .recharts-line-dot')).toBeNull();
    });
});

describe('only what each model predicts (#361)', () => {
    //
    // the Stock moves list, with tables-gnn-prices once it has `count` scored days
    //
    const moves = (count = 23, props = {}, change = (listing) => listing) => stored(change(pricesListingOf(count)), pricesRecordsOf(count), props);

    //
    // a list of each kind, in the order the listing's ids sort them: Home values,
    // 5-minute moves, Stock moves with tables-gnn-prices in it, and Option picks
    //
    function everyKind(props = {}) {
        const twelve = format12ListingOf();
        const minutes = minutesListingOf();
        const [housing, ...rest] = twelve.tasks;

        return stored(
            {
                ...twelve,
                tasks: [housing, ...minutes.tasks, ...rest],
                models: minutes.models.concat(pricesListingOf().models, twelve.models.filter((model) => model.task !== 'next-day-move')),
            },
            {
                ...pricesRecordsOf(),
                'tables-minutes': minutesTrackOf(),
                'pt-options': optionsTrackOf(30),
                'tables-options': twinTrackOf({ name: 'tables-options-rates' }),
                'tables-options-rates': ratesTrackOf({ name: 'tables-options-rates' }),
                'tables-housing': housingTrackOf(),
            },
            props,
        );
    }

    const PRICES = 'tables-gnn-prices';
    const MOVES = 'Stock moves';
    const MINUTES = '5-minute moves';
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const offered = (name, which) => buttons(name, which).map((button) => button.textContent);
    const offIn = (name, which) => buttons(name, which).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const press = (name, which, label) => fireEvent.click(picker(name, which).getByRole('button', { name: label }));
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const countOf = (name) => group(name).querySelector('.model-group-count').textContent;
    const holdLine = (name) => group(name).querySelector('.model-hold-line').textContent;
    const filter = (name) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));

    const OTHER_SCORES = ['Up/down AUC', 'Beat-the-average AUC', 'Up/down accuracy', 'Top 10 gain', 'Top 10 wins'];

    describe('tables-gnn-prices, listed only where it has a score', () => {
        it('is listed on Loss with the 1-day hold, by its score, and its list counts all four', async () => {
            await moves();

            expect(pressedIn(MOVES, 'Score')).toEqual(['Loss']);
            expect(pressedIn(MOVES, 'Hold')).toEqual(['1 day']);
            expect(namesIn(MOVES)).toEqual([PRICES, 'tables-gnn', 'pt-gnn', 'tables-gnn-rates']);
            expect(countOf(MOVES)).toBe('4 models');
        });

        it('shows the one part of loss it predicts, and a sentence in place of the other two', async () => {
            await moves();

            const partsOf = (name) => [...rowOf(name).querySelectorAll('.model-part-cell-name')].map((part) => part.textContent);

            expect(partsOf(PRICES)).toEqual(['Size of the move']);
            expect(rowOf(PRICES).querySelector('.model-part-cell-only'))
                .toHaveTextContent(/^Only predicts the size of the move\. The loss’s other two parts are the baseline’s\.$/);
            expect(partsOf('tables-gnn')).toEqual(['Up or down', 'Beats the average stock', 'Size of the move']);
        });

        it.each([23, 0])('is left out on every other score, whose list says 3 of 4 models, and is back on Loss, with %i scored days', async (count) => {
            await moves(count);

            OTHER_SCORES.forEach((score) => {
                press(MOVES, 'Score', score);

                expect(pressedIn(MOVES, 'Score')).toEqual([score]);
                expect(namesIn(MOVES).sort()).toEqual(['pt-gnn', 'tables-gnn', 'tables-gnn-rates']);
                expect(countOf(MOVES)).toBe('3 of 4 models');
            });

            press(MOVES, 'Score', 'Loss');

            expect(namesIn(MOVES)).toContain(PRICES);
            expect(countOf(MOVES)).toBe('4 models');
        });

        it.each([23, 0])('is left out on every other hold, Loss or not, and is back on 1 day, with %i scored days', async (count) => {
            await moves(count);

            ['5 days', '20 days', 'Combined'].forEach((hold) => {
                press(MOVES, 'Hold', hold);

                expect(pressedIn(MOVES, 'Hold')).toEqual([hold]);
                expect(pressedIn(MOVES, 'Score')).toEqual(['Loss']);
                expect(namesIn(MOVES).sort()).toEqual(['pt-gnn', 'tables-gnn', 'tables-gnn-rates']);
                expect(countOf(MOVES)).toBe('3 of 4 models');
            });

            press(MOVES, 'Hold', '1 day');

            expect(namesIn(MOVES)).toContain(PRICES);
            expect(countOf(MOVES)).toBe('4 models');
        });

        it('is listed before its first scored day, New, and after the models with a score', async () => {
            await moves(0);

            expect(namesIn(MOVES)).toEqual(['tables-gnn', 'pt-gnn', 'tables-gnn-rates', PRICES]);
            expect(rowOf(PRICES).querySelector('.model-pill')).toHaveTextContent(/^New$/);
        });

        it('takes nothing from its list\'s pickers, and adds nothing to them', async () => {
            await moves();

            expect(offered(MOVES, 'Score')).toEqual(['Loss', ...OTHER_SCORES]);
            expect(offered(MOVES, 'Hold')).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(offIn(MOVES, 'Hold')).toEqual([]);
        });

        it('leaves its list on Loss whatever score its own page keeps, which no list offers', async () => {
            await moves(23, { scores: { [PRICES]: 'move_pinball', 'next-day-move': 'move_pinball' } });

            expect(pressedIn(MOVES, 'Score')).toEqual(['Loss']);
            expect(namesIn(MOVES)).toContain(PRICES);
        });

        it('says how many of the models the filters leave are listed, and counts them alone where none is left out', async () => {
            await moves(23, {}, (listing) => ({
                ...listing,
                models: listing.models.map((model) => (model.name === 'pt-gnn' ? { ...model, retired: '2027-01-08' } : model)),
            }));

            press(MOVES, 'Score', 'Up/down AUC');

            expect(namesIn(MOVES)).toEqual(['tables-gnn', 'tables-gnn-rates']);
            expect(countOf(MOVES)).toBe('2 of 3 models');

            press(MOVES, 'Score', 'Loss');

            expect(countOf(MOVES)).toBe('3 models');
            expect(document.querySelector('.model-count')).toHaveTextContent(/^3 of 4$/);
        });

        it('counts no model left out where the filters already hide it', async () => {
            await moves(3);

            press(MOVES, 'Score', 'Up/down AUC');
            filter('New');

            expect(countOf(MOVES)).toBe('3 models');
        });

        it('keeps its list\'s pickers, and says why there is no row, where the filters leave the list no other model', async () => {
            await moves(3);

            filter('Live');

            expect(namesIn(MOVES)).toEqual([PRICES]);
            expect(countOf(MOVES)).toBe('1 model');

            press(MOVES, 'Score', 'Up/down AUC');

            expect(screen.queryByRole('list', { name: `${MOVES} models` })).toBeNull();
            expect(group(MOVES).querySelector('.model-list')).toBeNull();
            expect(countOf(MOVES)).toBe('0 of 1 model');
            expect(within(group(MOVES)).getByText('No model here has this score on this hold.')).toHaveClass('model-status');
            expect(screen.queryByText('No model matches these filters.')).toBeNull();

            press(MOVES, 'Score', 'Loss');

            expect(namesIn(MOVES)).toEqual([PRICES]);
            expect(within(group(MOVES)).queryByText('No model here has this score on this hold.')).toBeNull();
        });

        it('keeps the count of a list folded away, as it is listed', async () => {
            await moves();

            press(MOVES, 'Score', 'Top 10 gain');
            fireEvent.click(within(group(MOVES)).getByRole('button', { name: MOVES }));

            expect(screen.queryByRole('list', { name: `${MOVES} models` })).toBeNull();
            expect(countOf(MOVES)).toBe('3 of 4 models');
        });

        it('leaves a hold on its way grayed out, as tables-gnn\'s 20-day hold is until its first result, and offers one it will never have', async () => {
            const none = { days: 0, score: null, baseline: null };

            await moves(3, {}, (listing) => ({
                ...listing,
                models: listing.models.map((model) => ({ ...model, holds: { ...model.holds, '20d': none, combined: none } })),
            }));

            expect(offered(MOVES, 'Hold')).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(offIn(MOVES, 'Hold')).toEqual(['20 days', 'Combined']);
            expect(group(MOVES).querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription(
                'How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.',
            );
        });
    });

    describe('tables-gnn-prices ticked', () => {
        //
        // each box ticked, or unticked, as a reader would: only one that is not
        // disabled, as fireEvent clicks either
        //
        const tick = (...names) => names.forEach((name) => {
            expect(box(name)).toBeEnabled();
            fireEvent.click(box(name));
        });

        const compared = () => screen.queryByRole('heading', { name: /^Comparing / });
        const chart = () => screen.getByRole('region', { name: 'Comparison' }).querySelector('.model-chart').getAttribute('aria-label');
        const strokes = () => [...new Set([...document.querySelectorAll('.model-compare .recharts-line-curve')].map((line) => line.getAttribute('stroke')))].sort();
        const hint = () => document.querySelector('.model-lead > .model-hint');
        const whyNot = async (name) => {
            await userEvent.hover(box(name).parentElement);

            return (await screen.findByRole('tooltip')).textContent;
        };

        it.each([
            ['a score it doesn\'t have', 'Score', 'Up/down AUC', 'Loss'],
            ['a hold it doesn\'t have', 'Hold', '5 days', '1 day'],
        ])('stays ticked while its list is on %s, and the comparison leaves it out until the list is back', async (which, name, away, back) => {
            await moves();
            tick('tables-gnn', PRICES, 'pt-gnn');

            expect(compared()).toHaveTextContent('Comparing tables-gnn, tables-gnn-prices and pt-gnn');

            press(MOVES, name, away);

            expect(screen.queryByRole('checkbox', { name: `Compare ${PRICES}` })).toBeNull();
            expect(compared()).toHaveTextContent(/^Comparing tables-gnn and pt-gnn$/);
            expect(strokes()).toEqual([COMPARE_COLORS[0], COMPARE_COLORS[2]].sort());
            expect(window.location.search).toBe('?compare=tables-gnn,tables-gnn-prices,pt-gnn');

            press(MOVES, name, back);

            expect(box(PRICES)).toBeChecked();
            expect(rowOf(PRICES).querySelector('.model-swatch')).toHaveStyle({ backgroundColor: COMPARE_COLORS[1] });
            expect(compared()).toHaveTextContent('Comparing tables-gnn, tables-gnn-prices and pt-gnn');
            expect(strokes()).toEqual(COMPARE_COLORS.slice().sort());
        });

        it.each([
            ['Score', 'Top 10 wins', 'Loss'],
            ['Hold', 'Combined', '1 day'],
        ])('gives way to the hint where that leaves one model, and the comparison is back with it: %s', async (name, away, back) => {
            await moves();
            tick(PRICES, 'tables-gnn');
            press(MOVES, name, away);

            expect(compared()).toBeNull();
            expect(box('tables-gnn')).toBeChecked();
            expect(hint()).toHaveTextContent(/^Tick one more Stock moves model to compare it with tables-gnn\.$/);

            press(MOVES, name, back);

            expect(compared()).toHaveTextContent(/^Comparing tables-gnn-prices and tables-gnn$/);
            expect(chart()).toMatch(/^Loss, 20-day averages of tables-gnn-prices and tables-gnn,/);
            expect(hint()).toBeNull();
        });

        it('counts toward the three while it is left out, so one model more can be ticked, and then none', async () => {
            await moves();
            tick(PRICES, 'tables-gnn');
            press(MOVES, 'Score', 'Up/down accuracy');

            expect(box('pt-gnn')).toBeEnabled();

            tick('pt-gnn');

            expect(compared()).toHaveTextContent(/^Comparing tables-gnn and pt-gnn$/);
            expect(chart()).toMatch(/^Up\/down accuracy, /);
            expect(box('tables-gnn-rates')).toBeDisabled();
            expect(await whyNot('tables-gnn-rates')).toBe('Up to three at once, so the colors stay easy to tell apart');
        });

        it('says how many more can be ticked, at each step, with it left out and then back', async () => {
            await moves();
            tick(PRICES);

            expect(hint()).toHaveTextContent(/^Tick one or two more Stock moves models to compare them with tables-gnn-prices\.$/);

            press(MOVES, 'Score', 'Up/down AUC');

            expect(hint()).toHaveTextContent(/^Tick two more models that predict the same thing to compare them\.$/);

            tick('pt-gnn');

            expect(hint()).toHaveTextContent(/^Tick one more Stock moves model to compare it with pt-gnn\.$/);

            tick('tables-gnn');

            expect(hint()).toBeNull();
            expect(compared()).toHaveTextContent(/^Comparing pt-gnn and tables-gnn$/);

            press(MOVES, 'Score', 'Loss');

            expect(compared()).toHaveTextContent(/^Comparing tables-gnn-prices, pt-gnn and tables-gnn$/);
        });

        it('is unticked with the rest by Clear, left out or not', async () => {
            await moves();
            tick('tables-gnn', 'pt-gnn', PRICES);
            press(MOVES, 'Hold', '5 days');
            fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
            press(MOVES, 'Hold', '1 day');

            expect(box(PRICES)).not.toBeChecked();
            expect(window.location.search).toBe('');
            expect(hint()).toHaveTextContent(/^Tick two or three models that predict the same thing to compare them\.$/);
        });

        describe('beside a model of another task', () => {
            const OPTIONS = 'Option picks';

            it('is left out of a comparison on the top 10, on whatever its own list is', async () => {
                await everyKind();
                tick('tables-gnn', PRICES);
                press(MOVES, 'Score', 'Top 10 gain');
                tick('tables-options');

                expect(compared()).toHaveTextContent(/^Comparing tables-gnn and tables-options$/);
                expect(chart()).toMatch(/^Top 10 gain, /);

                press(MOVES, 'Score', 'Loss');

                expect(box(PRICES)).toBeChecked();
                expect(compared()).toHaveTextContent(/^Comparing tables-gnn and tables-options$/);
                expect(chart()).toMatch(/^Top 10 gain, /);

                tick('tables-gnn');

                expect(compared()).toBeNull();
                expect(hint()).toHaveTextContent(/^Tick one more Option picks model to compare it with tables-options\.$/);

                tick('tables-options', 'tables-gnn');

                expect(compared()).toHaveTextContent(/^Comparing tables-gnn and tables-gnn-prices$/);
                expect(chart()).toMatch(/^Loss, /);
            });

            it('says nothing of what the others can be compared on while it is left out: two options models, on their own list\'s score', async () => {
                await everyKind();
                tick(PRICES);
                press(MOVES, 'Score', 'Up/down AUC');
                tick('tables-options', 'pt-options');

                expect(compared()).toHaveTextContent(/^Comparing tables-options and pt-options$/);
                expect(chart()).toMatch(/^Loss, /);

                press(OPTIONS, 'Score', 'Profit AUC');

                expect(chart()).toMatch(/^Profit AUC, /);

                press(MOVES, 'Score', 'Loss');

                expect(box(PRICES)).toBeChecked();
                expect(compared()).toHaveTextContent(/^Comparing tables-options and pt-options$/);
                expect(chart()).toMatch(/^Profit AUC, /);
            });

            it('can\'t be ticked while the models compared are of two tasks, as it has none of the scores they share', async () => {
                await everyKind({ scores: { 'next-day-move': 'top10_gain' } });
                tick('tables-gnn', 'tables-options');
                press(MOVES, 'Score', 'Loss');

                expect(box('pt-gnn')).toBeEnabled();
                expect(box(PRICES)).toBeDisabled();
                expect(await whyNot(PRICES)).toBe('Predicts something else, so it can’t be compared with the ticked models');
            });
        });

        describe('from an address', () => {
            it('is read beside another Stock moves model, in either order, and not after a model of another task', () => {
                const { models, tasks } = pricesListingOf();
                const twelve = format12ListingOf();
                const named = (search) => linkedCompare(search, models.concat(twelve.models.filter((model) => model.task === 'option-picks')), tasks.concat([OPTIONS_TASK]))
                    .map((each) => each.name);

                expect(named('?compare=tables-gnn,tables-gnn-prices')).toEqual(['tables-gnn', PRICES]);
                expect(named('?compare=tables-gnn-prices,pt-gnn,tables-gnn')).toEqual([PRICES, 'pt-gnn', 'tables-gnn']);
                expect(named('?compare=tables-options,tables-gnn-prices,tables-gnn')).toEqual(['tables-options', 'tables-gnn']);
            });

            it('opens compared with another Stock moves model on loss, the score they share', async () => {
                at('/model?compare=tables-gnn,tables-gnn-prices');
                await moves();

                expect(box('tables-gnn')).toBeChecked();
                expect(box(PRICES)).toBeChecked();
                expect(compared()).toHaveTextContent(/^Comparing tables-gnn and tables-gnn-prices$/);
                expect(chart()).toMatch(/^Loss, 20-day averages of tables-gnn and tables-gnn-prices,/);
                expect(window.location.search).toBe('?compare=tables-gnn,tables-gnn-prices');
            });

            it('stays ticked where its list is already on a score it doesn\'t have, and joins the comparison on Loss', async () => {
                at('/model?compare=tables-gnn,tables-gnn-prices');
                await moves(23, { scores: { 'next-day-move': 'auc_up' } });

                expect(compared()).toBeNull();
                expect(hint()).toHaveTextContent(/^Tick one more Stock moves model to compare it with tables-gnn\.$/);
                expect(window.location.search).toBe('?compare=tables-gnn,tables-gnn-prices');

                press(MOVES, 'Score', 'Loss');

                expect(compared()).toHaveTextContent(/^Comparing tables-gnn and tables-gnn-prices$/);
            });

            it('reopens a comparison it was left out of as it was', async () => {
                at('/model?compare=tables-gnn-prices,tables-options,pt-options');
                await everyKind();

                expect(box(PRICES)).toBeChecked();
                expect(compared()).toHaveTextContent(/^Comparing tables-options and pt-options$/);
                expect(chart()).toMatch(/^Loss, /);
                expect(window.location.search).toBe('?compare=tables-gnn-prices,tables-options,pt-options');
            });
        });
    });

    describe('tables-minutes\' list, its holds in minutes', () => {
        //
        // tables-minutes, and a second model of 5-minute moves that is ahead of it
        // on the 5-minute hold and behind it on the other two
        //
        function minutes(props = {}, others = []) {
            const listing = minutesListingOf();

            return stored(
                { ...listing, models: listing.models.concat(others) },
                { 'tables-minutes': minutesTrackOf(), 'pt-minutes': minutesTrackOf() },
                props,
            );
        }

        function secondModel() {
            const [model] = minutesListingOf().models;
            const on = (hold, loss) => ({ ...model.holds[hold], score: { ...model.holds[hold].score, loss: loss } });

            return {
                ...model,
                name: 'pt-minutes',
                score: { ...model.score, loss: 1.384 },
                holds: { '5m': on('5m', 1.384), '15m': on('15m', 1.39), '30m': on('30m', 1.392) },
            };
        }

        it('offers 5, 15 and 30 minutes, with a score on each, on 5 minutes, and no Combined', async () => {
            await minutes();

            expect(offered(MINUTES, 'Hold')).toEqual(['5 minutes', '15 minutes', '30 minutes']);
            expect(offIn(MINUTES, 'Hold')).toEqual([]);
            expect(pressedIn(MINUTES, 'Hold')).toEqual(['5 minutes']);
            expect(offered(MINUTES, 'Score')).toEqual(['Loss', ...OTHER_SCORES]);
            expect(countOf(MINUTES)).toBe('1 model');
        });

        it('says how far ahead each prediction looks after Hold, and what the hold is under the pickers', async () => {
            await minutes();

            expect(group(MINUTES).querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How far ahead each prediction looks.');
            expect(holdLine(MINUTES)).toBe('5-minute hold: from each 5-minute mark to 5 minutes later, 9:35 AM to 3:55 PM.');

            press(MINUTES, 'Hold', '15 minutes');

            expect(holdLine(MINUTES)).toBe('15-minute hold: from each 5-minute mark to 15 minutes later, 9:35 AM to 3:45 PM.');

            press(MINUTES, 'Hold', '30 minutes');

            expect(holdLine(MINUTES)).toBe('30-minute hold: from each 5-minute mark to 30 minutes later, 9:35 AM to 3:30 PM.');
        });

        it.each([
            ['5 minutes', '5m', '', ''],
            ['15 minutes', '15m', '_15m', ', 15-minute hold'],
            ['30 minutes', '30m', '_30m', ', 30-minute hold'],
        ])('puts its row\'s loss, its two parts and its trend line on the hold picked: %s', async (label, hold, end, named) => {
            await minutes();
            press(MINUTES, 'Hold', label);

            const [newest] = minutesTrackOf().slice(-1);
            const row = rowOf('tables-minutes');

            expect(pressedIn(MINUTES, 'Hold')).toEqual([label]);
            expect(row.querySelector('.model-parts-note'))
                .toHaveTextContent(`Loss ${formatScore(minutesListingOf().models[0].holds[hold].score.loss, 'loss')}, part by part, 17 days so far`);
            expect([...row.querySelectorAll('.model-part-cell-name')].map((name) => name.textContent)).toEqual(['Up or down', 'Beats the average stock']);
            expect([...row.querySelectorAll('.model-part-cell-value')].map((value) => value.textContent)).toEqual([
                formatScore(newest.average[`up_log_loss${end}`], 'loss'),
                formatScore(newest.average[`beats_log_loss${end}`], 'loss'),
            ]);
            expect(within(row).getByRole('img', { name: /^tables-minutes's Loss/ }))
                .toHaveAccessibleName(expect.stringMatching(new RegExp(`^tables-minutes's Loss${named}, 20-day average, Nov 12 – Dec 7$`)));
        });

        it('puts any other score on it too, named with it past 5 minutes', async () => {
            await minutes({ scores: { 'next-5-minutes': 'auc_up' } });

            const score = () => rowOf('tables-minutes').querySelector('.model-cell-score');

            expect(score().querySelector('.visually-hidden')).toHaveTextContent(/^Up\/down AUC:$/);

            press(MINUTES, 'Hold', '30 minutes');

            expect(score().querySelector('.visually-hidden')).toHaveTextContent(/^Up\/down AUC, 30-minute hold:$/);
            expect(score().querySelector('.model-score-value')).toHaveTextContent(/^0\.515$/);
            expect(score().querySelector('.model-score-days')).toHaveTextContent(/^17 days so far$/);
        });

        it('sorts its models by their scores on the hold picked', async () => {
            await minutes({}, [secondModel()]);

            expect(namesIn(MINUTES)).toEqual(['pt-minutes', 'tables-minutes']);

            press(MINUTES, 'Hold', '15 minutes');

            expect(namesIn(MINUTES)).toEqual(['tables-minutes', 'pt-minutes']);

            press(MINUTES, 'Hold', '5 minutes');

            expect(namesIn(MINUTES)).toEqual(['pt-minutes', 'tables-minutes']);
        });

        it('hands the hold picked up with its task', async () => {
            const onHold = jest.fn();

            answer(minutesListingOf(), () => minutesTrackOf());
            await open({ onHold: onHold });

            press(MINUTES, 'Hold', '15 minutes');
            press(MINUTES, 'Hold', '30 minutes');

            expect(onHold.mock.calls).toEqual([['next-5-minutes', '15m'], ['next-5-minutes', '30m']]);
        });

        it.each([5, '3m', 'combined'])('stays on 5 minutes where the hold kept for it is none of its own: %s', async (hold) => {
            await minutes({ holds: { 'next-5-minutes': hold } });

            expect(pressedIn(MINUTES, 'Hold')).toEqual(['5 minutes']);
            expect(holdLine(MINUTES)).toMatch(/^5-minute hold: /);
        });

        it('grays out a longer hold until its first result comes in, as any list does', async () => {
            const listing = minutesListingOf();
            const [model] = listing.models;

            await stored(
                { ...listing, models: [{ ...model, holds: { ...model.holds, '30m': { days: 0, score: null, baseline: null } } }] },
                { 'tables-minutes': minutesTrackOf() },
                { holds: { 'next-5-minutes': '30m' } },
            );

            expect(offIn(MINUTES, 'Hold')).toEqual(['30 minutes']);
            expect(pressedIn(MINUTES, 'Hold')).toEqual(['5 minutes']);
        });
    });

    describe('every kind of list on one page', () => {
        const LISTS = [MINUTES, MOVES, 'Option picks', 'Home values'];
        const holdsIn = () => LISTS.map((name) => pressedIn(name, 'Hold').join());

        it('gives each list the holds of its own task, on its own first', async () => {
            await everyKind();

            expect([...document.querySelectorAll('.model-list > [role="list"]')].map((list) => list.getAttribute('aria-label')))
                .toEqual(LISTS.map((name) => `${name} models`));
            expect(LISTS.map((name) => offered(name, 'Hold'))).toEqual([
                ['5 minutes', '15 minutes', '30 minutes'],
                ['1 day', '5 days', '20 days', 'Combined'],
                ['1 day', '5 days', '20 days'],
                ['1 month', '3 months', '12 months'],
            ]);
            expect(holdsIn()).toEqual(['5 minutes', '1 day', '1 day', '1 month']);
        });

        it('moves one list\'s hold and no other\'s', async () => {
            await everyKind();

            press(MINUTES, 'Hold', '15 minutes');

            expect(holdsIn()).toEqual(['15 minutes', '1 day', '1 day', '1 month']);
            expect(countOf(MOVES)).toBe('4 models');

            press(MOVES, 'Hold', '5 days');
            press('Home values', 'Hold', '3 months');

            expect(holdsIn()).toEqual(['15 minutes', '5 days', '1 day', '3 months']);
            expect(LISTS.map(countOf)).toEqual(['1 model', '3 of 4 models', '3 models', '1 model']);
            expect(holdLine(MOVES)).toMatch(/^5-day hold: /);
            expect(holdLine('Home values')).toMatch(/^3-month hold: /);
        });

        it('falls back to each list\'s own first hold where another task\'s is kept for it', async () => {
            await everyKind({ holds: { 'next-5-minutes': '3m', 'next-day-move': '15m', 'option-picks': '5m', 'home-values': '30m' } });

            expect(holdsIn()).toEqual(['5 minutes', '1 day', '1 day', '1 month']);
            expect(countOf(MOVES)).toBe('4 models');
        });

        it('draws tables-minutes\' trend line on the days every daily row shares', async () => {
            await everyKind();

            const spanOf = (name) => rowOf(name).querySelector('.model-trend-span').textContent;

            expect(spanOf('tables-minutes')).toBe(spanOf('tables-gnn'));
            expect(spanOf(PRICES)).toBe(spanOf('tables-gnn'));
            expect(spanOf('tables-minutes')).toMatch(/^20-day average, /);
        });

        it('compares tables-minutes with a stock model on the top 10, each on its list\'s hold', async () => {
            await everyKind({ scores: { 'next-5-minutes': 'top10_wins' }, holds: { 'next-5-minutes': '15m' } });

            fireEvent.click(box('tables-minutes'));
            fireEvent.click(box('tables-gnn'));

            const comparison = screen.getByRole('region', { name: 'Comparison' });

            expect(within(comparison).getByRole('heading', { name: 'Comparing tables-minutes and tables-gnn' })).toBeInTheDocument();
            expect(within(comparison).getByRole('list', { name: 'Legend' })).toHaveTextContent('tables-minutes, 15-minute hold');
            expect(comparison.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Top 10 wins, /));
        });
    });
});

//
// the option pairs' three models (#365)
//
const PAIR_MODELS = ['tables-pairs', 'tables-pairs-trained', 'tables-pairs-lstm'];

//
// how many nights a pairs model's record has with each of its listing's
// `results`, as pairsModelOf counts them: with its 20-day results alone, Dec
// 14 to Mon Dec 28, and with both, Dec 14 to Tue Jan 19, 2027, the oldest 14
// with their 30-day results too (#365)
//
const NIGHTS = { twenty: 10, both: 24 };

//
// each model's track record, by its name, as a format 13 listing's cases have
// them (#365), and format 14's, whose weather model has none, its summary
// asked for in its place (#370): today's nine
// as the cases of format 12 have them, and the pairs models' over `nights` from
// the night they went live -- or none at all before their first result, as a
// pairs record has a night only once its 20-day hold has a result
//
function recordsOf(results = 'both', nights = NIGHTS[results]) {
    const pairs = (name) => (results === 'none' ? [] : pairsTrackOf(name, nights));

    return {
        'tables-gnn': twinTrackOf(),
        'pt-gnn': heldTrackOf(30, { loss: (at) => 1.62 + (at % 3) * 0.01 }),
        'tables-gnn-rates': ratesTrackOf(),
        'tables-gnn-prices': pricesRecordsOf()['tables-gnn-prices'],
        'pt-options': optionsTrackOf(30),
        'tables-options': twinTrackOf({ name: 'tables-options-rates' }),
        'tables-options-rates': ratesTrackOf({ name: 'tables-options-rates' }),
        'tables-minutes': minutesTrackOf(),
        'tables-housing': housingTrackOf(),
        ...Object.fromEntries(PAIR_MODELS.map((name) => [name, pairs(name)])),
    };
}

//
// an object without one of its keys
//
const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([each]) => each !== key));

//
// the models of a listing, `change`d where `name` says
//
const changing = (name, change) => (listing) => ({
    ...listing,
    models: listing.models.map((model) => (model.name === name ? change(model) : model)),
});

describe('a format 13 listing: Model type under Filters, and the Option pairs list (#365)', () => {
    //
    // the night the pairs models went live, Mon Dec 14, 2026, at noon: until a
    // pairs row's hold has its first result, the row says when that comes,
    // counted from today
    //
    holdClockOn(new Date(2026, 11, 14, 12));

    const PAIRS = 'Option pairs';
    const MOVES = 'Stock moves';
    const TYPES = ['GNN', 'RNN', 'Linear regression', 'Formula'];
    const COUNTED = ['GNN8', 'RNN1', 'Linear regression2', 'Formula1'];

    //
    // the page over a format 13 listing, its pairs models with `results` --
    // 'none', 'twenty' or 'both' -- and `change`d where a case says so
    //
    const thirteen = (results = 'both', props = {}, change = (listing) => listing) => (
        stored(change(format13ListingOf(results)), recordsOf(results), props)
    );

    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setNames = () => [...filters().querySelectorAll('.model-filter-set > h6')].map((heading) => heading.textContent);
    const typeSet = () => within(filters()).getByRole('region', { name: 'Model type' });
    const typeRows = () => within(typeSet()).getAllByRole('button').map((row) => row.textContent);
    const filter = (name) => fireEvent.click(within(filters()).getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const offered = (name, which) => buttons(name, which).map((button) => button.textContent);
    const offIn = (name, which) => buttons(name, which).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const press = (name, which, label) => fireEvent.click(picker(name, which).getByRole('button', { name: label }));
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const countOf = (name) => group(name).querySelector('.model-group-count').textContent;
    const holdLine = (name) => group(name).querySelector('.model-hold-line').textContent;
    const holdName = (name) => group(name).querySelector('.model-holds > .model-control-label');
    const lists = () => [...document.querySelectorAll('.model-group .model-fold-title')].map((title) => title.textContent);
    const count = () => document.querySelector('.model-count').textContent;

    describe('Model type, under Filters', () => {
        it('comes last, under What it predicts: a row for each type, in the listing\'s order, pressed, with how many models it holds', async () => {
            await thirteen();

            expect(setNames()).toEqual(['Status', 'What it predicts', 'Model type']);
            expect(typeRows()).toEqual(COUNTED);
            within(typeSet()).getAllByRole('button').forEach((row) => expect(row).toHaveAttribute('aria-pressed', 'true'));
            expect(count()).toBe('12');
        });

        it('is built as the other two sets are, so it looks as they do', async () => {
            await thirteen();

            //
            // a set's markup, its words aside: the section, its heading, and the
            // classes of each row's button and of the box, name and count in it
            //
            const shapeOf = (name) => {
                const set = within(filters()).getByRole('region', { name: name });
                const rows = [...set.querySelectorAll('ul > li > button')].map((row) => [
                    row.className,
                    row.type,
                    ...[...row.children].map((part) => `${part.className}${part.getAttribute('aria-hidden') === 'true' ? ', hidden' : ''}`),
                ].join(' | '));

                return { set: `${set.tagName} ${set.className}`, heading: set.firstElementChild.tagName, rows: [...new Set(rows)] };
            };

            expect(shapeOf('Model type')).toEqual(shapeOf('What it predicts'));
            expect(shapeOf('Model type')).toEqual(shapeOf('Status'));
        });

        it.each([13, 14])('is there from format 13 on: format %i', async (format) => {
            await thirteen('both', {}, (listing) => ({ ...listing, format_version: format }));

            expect(setNames()).toEqual(['Status', 'What it predicts', 'Model type']);
            expect(typeRows()).toEqual(COUNTED);
        });

        it('isn\'t there at format 12, where the column keeps its two sets', async () => {
            await stored(format12Of(format13ListingOf()), recordsOf());

            expect(setNames()).toEqual(['Status', 'What it predicts']);
            expect(within(filters()).queryByRole('region', { name: 'Model type' })).toBeNull();
            expect(count()).toBe('9');
        });

        it('isn\'t there before format 13 even where the listing names types, and no model\'s type hides it', async () => {
            await thirteen('both', {}, (listing) => ({ ...listing, format_version: 12 }));

            expect(setNames()).toEqual(['Status', 'What it predicts']);
            expect(count()).toBe('12');
        });

        it.each([
            ['names none', (listing) => ({ ...listing, types: [] })],
            ['has no types', (listing) => without(listing, 'types')],
        ])('isn\'t there where a format 13 listing %s', async (which, change) => {
            await thirteen('both', {}, change);

            expect(setNames()).toEqual(['Status', 'What it predicts']);
        });

        it('isn\'t drawn while the listing is on its way, as its format isn\'t known until it is in', async () => {
            loadListing.mockReturnValue(new Promise(() => {}));
            await open();

            expect(setNames()).toEqual(['Status', 'What it predicts']);
        });

        it('takes its rows from the listing\'s types, in their order and by their names but GNN and RNN (#368), so a type it adds needs nothing more', async () => {
            await thirteen('both', {}, (listing) => ({
                ...listing,
                types: [{ id: 'formula', name: 'Formula' }, { id: 'gnn', name: 'Graph network' }, { id: 'tree', name: 'Decision trees' }],
            }));

            expect(typeRows()).toEqual(['Formula1', 'GNN8', 'Decision trees0']);
        });

        it('hides the models of a type when its row is pressed, and shows them again when it is pressed again', async () => {
            await thirteen();

            const row = within(typeSet()).getByRole('button', { name: 'RNN 1' });

            fireEvent.click(row);

            expect(row).toHaveAttribute('aria-pressed', 'false');
            expect(namesIn(PAIRS).sort()).toEqual(['tables-pairs', 'tables-pairs-trained']);
            expect(countOf(PAIRS)).toBe('2 models');
            expect(count()).toBe('11 of 12');
            expect(typeRows()).toEqual(COUNTED);

            fireEvent.click(row);

            expect(row).toHaveAttribute('aria-pressed', 'true');
            expect(namesIn(PAIRS).sort()).toEqual(PAIR_MODELS.slice().sort());
            expect(count()).toBe('12');
        });

        it('leaves tables-gnn-prices, tables-pairs, tables-pairs-trained and tables-pairs-lstm once GNN is turned off', async () => {
            await thirteen();
            filter('GNN');

            expect(lists()).toEqual([MOVES, PAIRS]);
            expect(namesIn(MOVES)).toEqual(['tables-gnn-prices']);
            expect(namesIn(PAIRS).sort()).toEqual(PAIR_MODELS.slice().sort());
            expect(count()).toBe('4 of 12');
        });

        it('hides a model with another set, and shows it again only once neither hides it', async () => {
            await thirteen();
            filter(PAIRS);
            filter('Linear regression');

            expect(lists()).not.toContain(PAIRS);
            expect(namesIn(MOVES)).not.toContain('tables-gnn-prices');
            expect(count()).toBe('8 of 12');

            filter(PAIRS);

            expect(namesIn(PAIRS).sort()).toEqual(['tables-pairs', 'tables-pairs-lstm']);
            expect(count()).toBe('10 of 12');
        });

        it('always shows a model with no type, or of a type the listing doesn\'t name, and counts it in no row', async () => {
            const untyped = changing('tables-housing', (model) => without(model, 'type'));
            const unnamed = changing('tables-minutes', (model) => ({ ...model, type: 'transformer' }));

            await thirteen('both', {}, (listing) => unnamed(untyped(listing)));

            expect(typeRows()).toEqual(['GNN6', 'RNN1', 'Linear regression2', 'Formula1']);

            TYPES.forEach(filter);

            expect(lists()).toEqual(['5-minute moves', 'Home values']);
            expect(namesIn('5-minute moves')).toEqual(['tables-minutes']);
            expect(namesIn('Home values')).toEqual(['tables-housing']);
            expect(count()).toBe('2 of 12');
        });

        it('says so when its rows leave no model', async () => {
            await thirteen();
            TYPES.forEach(filter);

            expect(screen.getByText('No model matches these filters.')).toHaveClass('model-status');
            expect(lists()).toEqual([]);
            expect(count()).toBe('0 of 12');
        });

        it('changes the folded column\'s count of models, as it does the count beside the title: 9 of 12', async () => {
            await thirteen();
            filter('RNN');
            filter('Linear regression');
            fireEvent.click(within(filters()).getByRole('button', { name: 'Collapse the filters' }));

            expect(filters().querySelector('.model-filters-summary')).toHaveTextContent(/^9 of 12 models$/);
            expect(count()).toBe('9 of 12');
        });
    });

    describe('a type badge on each row (#368)', () => {
        //
        // what each type's badge says: its row's name in the filters
        //
        const SAID = { gnn: 'GNN', rnn: 'RNN', linear: 'Linear regression', formula: 'Formula' };

        const nameLine = (name) => rowOf(name).querySelector('.model-name-line');
        const badgesOf = (name) => [...rowOf(name).querySelectorAll('.model-pill-type')];

        it('puts each row\'s type right after its status, in the words of its row in the filters', async () => {
            await thirteen();

            const { models } = format13ListingOf();

            expect(models).toHaveLength(12);
            models.forEach((model) => {
                const badges = badgesOf(model.name);

                expect(badges.map((badge) => badge.textContent)).toEqual([SAID[model.type]]);
                expect(badges[0].className).toBe('model-pill model-pill-type');
                expect(badges[0].previousElementSibling).toBe(nameLine(model.name).querySelector('.model-pill:not(.model-pill-type)'));
            });
            expect(badgesOf('tables-pairs-lstm')[0]).toHaveTextContent(/^RNN$/);
            expect(badgesOf('tables-gnn-prices')[0]).toHaveTextContent(/^Linear regression$/);
        });

        it('comes before the bell, and ends the line of a formula, which has no bell', async () => {
            await thirteen();

            expect([...nameLine('tables-gnn').children].map((part) => part.className)).toEqual([
                'model-name',
                'model-pill model-pill-live',
                'model-pill model-pill-type',
                'control-tray model-bell',
            ]);
            expect([...nameLine('tables-pairs').children].map((part) => part.className)).toEqual([
                'model-name',
                'model-pill model-pill-live',
                'model-pill model-pill-type',
            ]);
        });

        it('leaves the status pills as they were: the same pill, with its dot, before it', async () => {
            await thirteen();

            const status = nameLine('tables-gnn').querySelector('.model-pill-live');

            expect(status).toHaveTextContent(/^Live$/);
            expect(status.querySelector('.model-pill-dot')).not.toBeNull();
            expect(badgesOf('tables-gnn')[0].querySelector('.model-pill-dot')).toBeNull();
        });

        it('is on a retired row and a row behind its baseline too', async () => {
            const retired = changing('pt-gnn', (model) => ({ ...model, retired: '2026-12-01' }));
            const down = changing('tables-options', (model) => ({ ...model, down: { since: '2026-12-10', days: 1, in_a_row: 5 } }));

            await thirteen('both', {}, (listing) => down(retired(listing)));
            filter('Retired');

            expect(nameLine('pt-gnn').querySelector('.model-pill-retired')).not.toBeNull();
            expect(badgesOf('pt-gnn').map((badge) => badge.textContent)).toEqual(['GNN']);
            expect(nameLine('tables-options').querySelector('.model-pill-down')).not.toBeNull();
            expect(badgesOf('tables-options').map((badge) => badge.textContent)).toEqual(['GNN']);
        });

        it('says the listing\'s name for a type it adds', async () => {
            await thirteen('both', {}, (listing) => changing('tables-minutes', (model) => ({ ...model, type: 'tree' }))({
                ...listing,
                types: listing.types.concat([{ id: 'tree', name: 'Decision trees' }]),
            }));

            expect(badgesOf('tables-minutes').map((badge) => badge.textContent)).toEqual(['Decision trees']);
        });

        it('isn\'t on a row whose model has no type, or one the listing\'s types don\'t name', async () => {
            const untyped = changing('tables-housing', (model) => without(model, 'type'));
            const unnamed = changing('tables-minutes', (model) => ({ ...model, type: 'transformer' }));

            await thirteen('both', {}, (listing) => unnamed(untyped(listing)));

            expect(badgesOf('tables-housing')).toEqual([]);
            expect(badgesOf('tables-minutes')).toEqual([]);
            expect(badgesOf('tables-gnn').map((badge) => badge.textContent)).toEqual(['GNN']);
        });

        it.each([
            ['at format 12', (listing) => format12Of(listing)],
            ['before format 13, even where the listing names types', (listing) => ({ ...listing, format_version: 12 })],
        ])('isn\'t on any row %s', async (which, change) => {
            await stored(change(format13ListingOf()), recordsOf());

            expect(document.querySelectorAll('.model-row').length).toBeGreaterThan(0);
            expect(document.querySelectorAll('.model-pill-type')).toHaveLength(0);
        });
    });

    describe('the Option pairs list', () => {
        const PAIR_NOTE = 'How long each pair is held before it’s sold.';
        const GRAYED = 'A hold is grayed out until its first results come in.';

        it('comes from the listing between Stock moves and Option picks, in the filters and the lists', async () => {
            await thirteen();

            const tasks = [...within(filters()).getByRole('region', { name: 'What it predicts' }).querySelectorAll('.model-filter-name')];

            expect(tasks.map((name) => name.textContent)).toEqual(['5-minute moves', MOVES, PAIRS, 'Option picks', 'Home values']);
            expect(lists()).toEqual(['5-minute moves', MOVES, PAIRS, 'Option picks', 'Home values']);
            expect(countOf(PAIRS)).toBe('3 models');
            expect(group(PAIRS).querySelector('.model-group-detail')).toHaveTextContent(PAIRS_TASK.description);
        });

        it('offers Top 10 right, Top 10 gain, Top 10 wins and Loss, on Top 10 right, and 20 and 30 days, on 20 days, with no Combined', async () => {
            await thirteen();

            expect(offered(PAIRS, 'Score')).toEqual(['Top 10 right', 'Top 10 gain', 'Top 10 wins', 'Loss']);
            expect(pressedIn(PAIRS, 'Score')).toEqual(['Top 10 right']);
            expect(offIn(PAIRS, 'Score')).toEqual([]);
            expect(offered(PAIRS, 'Hold')).toEqual(['20 days', '30 days']);
            expect(pressedIn(PAIRS, 'Hold')).toEqual(['20 days']);
            expect(offIn(PAIRS, 'Hold')).toEqual([]);
            expect(pressedIn(MOVES, 'Score')).toEqual(['Loss']);
            expect(pressedIn(MOVES, 'Hold')).toEqual(['1 day']);
        });

        it('says under its pickers what its hold is, and after Hold how long each pair is held', async () => {
            await thirteen();

            expect(holdLine(PAIRS)).toBe('20-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.');
            expect(holdName(PAIRS)).toHaveAccessibleDescription(PAIR_NOTE);

            press(PAIRS, 'Hold', '30 days');

            expect(pressedIn(PAIRS, 'Hold')).toEqual(['30 days']);
            expect(holdLine(PAIRS)).toBe('30-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 30 trading days later.');
        });

        it.each(['none', 'twenty'])('grays out 30 days until one of its models has a 30-day result, and stays on 20 days where 30 is kept: %s', async (results) => {
            await thirteen(results, { holds: { 'option-pairs': 30 } });

            expect(offIn(PAIRS, 'Hold')).toEqual(['30 days']);
            expect(pressedIn(PAIRS, 'Hold')).toEqual(['20 days']);
            expect(pressedIn(PAIRS, 'Score')).toEqual(['Top 10 right']);
            expect(holdLine(PAIRS)).toMatch(/^20-day hold: /);
            expect(holdName(PAIRS)).toHaveAccessibleDescription(`${PAIR_NOTE} ${GRAYED}`);
        });

        it('offers 30 days once one of its models has a 30-day result, and puts the list on it when it is picked', async () => {
            //
            // tables-pairs-lstm with its 24 nights, the oldest 14 with their
            // 30-day results, beside the other two with their 20-day results
            // alone
            //
            const [lstm] = format13ListingOf('both').models.filter((model) => model.name === 'tables-pairs-lstm');
            const records = { ...recordsOf('twenty'), [lstm.name]: pairsTrackOf(lstm.name, NIGHTS.both) };

            await stored(changing(lstm.name, () => lstm)(format13ListingOf('twenty')), records);

            expect(offIn(PAIRS, 'Hold')).toEqual([]);
            expect(holdName(PAIRS)).toHaveAccessibleDescription(PAIR_NOTE);

            press(PAIRS, 'Hold', '30 days');

            expect(pressedIn(PAIRS, 'Hold')).toEqual(['30 days']);
            expect(namesIn(PAIRS)[0]).toBe(lstm.name);
        });

        it('shows each row\'s Top 10 right on the 20-day hold, under its note for pairs, best first', async () => {
            await thirteen();

            expect(namesIn(PAIRS)).toEqual(['tables-pairs-trained', 'tables-pairs-lstm', 'tables-pairs']);
            expect(PAIR_MODELS.map((name) => rowOf(name).querySelector('.model-score-value').textContent)).toEqual(['7.1', '7.4', '7.3']);
            expect(rowOf('tables-pairs').querySelector('.model-score-days')).toHaveAccessibleDescription(
                'How many of each night’s 10 best pairs did better than the middle one of its 100 pairs. Higher is better, and a coin flip gets 5.',
            );
        });

        it('lists its models by name before any has a result', async () => {
            await thirteen('none');

            expect(namesIn(PAIRS)).toEqual(['tables-pairs', 'tables-pairs-lstm', 'tables-pairs-trained']);
            expect(countOf(PAIRS)).toBe('3 models');
        });

        it('lays its rows out on Loss as on any other score, each its one figure, with no parts, where the other lists show theirs', async () => {
            await thirteen();
            press(PAIRS, 'Score', 'Loss');

            const list = group(PAIRS).querySelector('.model-list');
            const rows = [...list.querySelectorAll('.model-row')];

            expect(pressedIn(PAIRS, 'Score')).toEqual(['Loss']);
            expect(list.className).toBe('model-list');
            expect(list.querySelector('.model-cell-parts, .model-parts-note, .model-part-cells')).toBeNull();
            expect(rows).toHaveLength(3);
            rows.forEach((row) => {
                expect([...row.children].map((cell) => cell.classList[1]))
                    .toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
                expect(row).not.toHaveClass('model-row-centered');
                expect(row.querySelector('.model-score-value')).not.toBeNull();
            });
            expect(group(MOVES).querySelector('.model-list')).toHaveClass('model-list-parts');
            expect(group('Option picks').querySelector('.model-list')).toHaveClass('model-list-parts');

            press(PAIRS, 'Score', 'Top 10 right');

            expect(group(PAIRS).querySelector('.model-list').className).toBe('model-list');
        });

        it('hands a score and a hold picked up with its task', async () => {
            const onScore = jest.fn();
            const onHold = jest.fn();
            const records = recordsOf();

            answer(format13ListingOf(), (name) => records[name]);
            await open({ onScore: onScore, onHold: onHold });

            press(PAIRS, 'Score', 'Loss');
            press(PAIRS, 'Hold', '30 days');

            expect(onScore.mock.calls).toEqual([['option-pairs', 'loss']]);
            expect(onHold.mock.calls).toEqual([['option-pairs', 30]]);
        });

        it.each([
            ['a score it doesn\'t have', { scores: { 'option-pairs': 'auc_up' } }],
            ['Combined', { holds: { 'option-pairs': 'combined' } }],
            ['a hold of days it doesn\'t have', { holds: { 'option-pairs': 5 } }],
            ['a hold of minutes', { holds: { 'option-pairs': '15m' } }],
        ])('opens on Top 10 right and 20 days where the store keeps %s for it', async (which, props) => {
            await thirteen('both', props);

            expect(pressedIn(PAIRS, 'Score')).toEqual(['Top 10 right']);
            expect(pressedIn(PAIRS, 'Hold')).toEqual(['20 days']);
        });
    });

    describe('ticked to compare', () => {
        const compared = () => screen.queryByRole('heading', { name: /^Comparing / });
        const whyNot = async (name) => {
            await userEvent.hover(box(name).parentElement);

            return (await screen.findByRole('tooltip')).textContent;
        };

        it('compares the pairs models with each other, on their list\'s score', async () => {
            await thirteen();
            fireEvent.click(box('tables-pairs'));
            fireEvent.click(box('tables-pairs-trained'));

            expect(compared()).toHaveTextContent(/^Comparing tables-pairs and tables-pairs-trained$/);
            expect(screen.getByRole('region', { name: 'Comparison' }).querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Top 10 right, /));
            expect(window.location.search).toBe('?compare=tables-pairs,tables-pairs-trained');
        });

        it('lets no other task\'s model be ticked beside one, even on a top 10 score both lists are on', async () => {
            await thirteen('both', { scores: { 'next-day-move': 'top10_gain', 'option-pairs': 'top10_gain' } });
            fireEvent.click(box('tables-pairs'));

            expect(box('tables-pairs-lstm')).toBeEnabled();
            expect(box('tables-gnn')).toBeDisabled();
            expect(box('pt-options')).toBeDisabled();
            expect(await whyNot('tables-gnn')).toBe('Predicts something else, so it can’t be compared with the ticked models');
        });

        it('can\'t be ticked beside a stock model and an options model compared on the top 10', async () => {
            await thirteen('both', { scores: { 'next-day-move': 'top10_gain', 'option-picks': 'top10_gain', 'option-pairs': 'top10_gain' } });
            fireEvent.click(box('tables-gnn'));
            fireEvent.click(box('pt-options'));

            expect(compared()).toHaveTextContent(/^Comparing tables-gnn and pt-options$/);
            expect(box('tables-pairs')).toBeDisabled();
        });

        it('reads an address naming one beside another task\'s model as what it can compare', () => {
            const { models, tasks } = format13ListingOf();
            const named = (search) => linkedCompare(search, models, tasks).map((each) => each.name);

            expect(named('?compare=tables-gnn,tables-pairs,pt-gnn')).toEqual(['tables-gnn', 'pt-gnn']);
            expect(named('?compare=tables-pairs,tables-gnn,tables-pairs-lstm')).toEqual(['tables-pairs', 'tables-pairs-lstm']);
        });
    });

    describe('every other list', () => {
        //
        // a list as it is drawn, but for two kinds of id no reader sees: the one
        // that names it to a screen reader by its place among the lists,
        // 'model-group-3', which a list of Option pairs moves on for each list
        // after it, and the one Recharts numbers each chart's clipping by, in the
        // order the page's charts are drawn, 'recharts12-clip'
        //
        const OTHERS = ['5-minute moves', MOVES, 'Option picks', 'Home values'];
        const drawn = () => OTHERS.map((name) => group(name).outerHTML
            .replace(/model-group-\d+/g, 'model-group')
            .replace(/recharts\d+-clip/g, 'recharts-clip'));

        //
        // a list's markup with its rows' type badges taken out, which a format 12
        // listing has none of (#368), and the badges each list's rows have
        //
        const BADGE = /<span class="model-pill model-pill-type">[^<]*<\/span>/g;
        const unbadged = (html) => html.replace(BADGE, '');
        const badgesIn = () => OTHERS.map((name) => [...group(name).querySelectorAll('.model-row')]
            .map((row) => [...row.querySelectorAll('.model-pill-type')].map((badge) => badge.textContent).join(',')));

        //
        // the pairs models' records end on Thu Jan 14, 2027, the newest night the
        // other records have, tables-gnn-prices': a pairs night is in its record
        // only once its 20-day result is, 21 trading days on, so it never runs
        // past every other model's newest night, and the days every daily row's
        // trend line is drawn on stay theirs
        //
        const TO_JAN_14 = 22;

        it.each([
            ['as it opens', 'both', TO_JAN_14, {}],
            ['before the pairs models\' first result', 'none', 0, {}],
            ['with the pairs models\' 20-day results alone', 'twenty', NIGHTS.twenty, {}],
            ['on other scores and holds', 'both', TO_JAN_14, {
                scores: { 'next-5-minutes': 'auc_up', 'next-day-move': 'top10_gain', 'option-picks': 'top10_wins' },
                holds: { 'next-5-minutes': '15m', 'next-day-move': 5, 'home-values': '3m' },
            }],
        ])('looks as it does with a format 12 listing, but for a type badge on each row, %s', async (which, results, nights, props) => {
            const listing = format13ListingOf(results);
            const records = recordsOf(results, nights);
            const first = await stored(listing, records, props);
            const before = drawn();
            const badges = badgesIn();

            first.unmount();
            await stored(format12Of(listing), records, props);

            expect(badges.flat().length).toBeGreaterThan(0);
            badges.flat().forEach((badge) => expect(['GNN', 'Linear regression']).toContain(badge));
            expect(document.querySelectorAll('.model-pill-type')).toHaveLength(0);
            expect(drawn()).toEqual(before.map(unbadged));
        });
    });
});

describe('a format 14 listing: Category under Filters, a category badge on each row, and the Weather alerts list (#370)', () => {
    //
    // the night the pairs models went live, Mon Dec 14, 2026, at noon, as the
    // cases of format 13 hold it, so every other list reads as theirs do
    //
    holdClockOn(new Date(2026, 11, 14, 12));

    const WEATHER = 'Weather alerts';
    const MODEL = 'linear-flood-alerts';
    const MOVES = 'Stock moves';
    const HOUSING = 'Home values';

    //
    // format 13's lists, in their order, which the weather list follows
    //
    const OTHERS = ['5-minute moves', MOVES, 'Option pairs', 'Option picks', HOUSING];

    //
    // the page over a format 14 listing, `change`d where a case says so: every
    // other model's track record as format 13's cases have them, and the
    // weather model's summary in place of its own, `summary` -- by default
    // weatherSummaryOf()'s, its 4 scored weeks' trend, Nov 16 to Dec 7, and the
    // 13 weeks its scores average -- or a promise of it, for a case that holds it
    // back. The same for each weather model a case adds
    //
    const fourteen = (props = {}, change = (listing) => listing, summary = weatherSummaryOf()) => {
        loadSummary.mockImplementation(() => Promise.resolve(summary));

        return stored(change(format14ListingOf()), recordsOf(), props);
    };

    //
    // a summary's trend of `weeks` scored weeks, the newest the week of Dec 7,
    // 2026, as weatherSummaryOf()'s is: each week's average of the model's
    // loss beside the baseline's, made up. The api's trend holds no more than
    // 52 weeks, as the list's axis does: one of more shows the axis keeps the
    // newest 52 of its own accord
    //
    const trendOf = (weeks) => Array.from({ length: weeks }, (unused, at) => ({
        day: weeksAfter('2026-12-07', at - weeks + 1),
        loss: 0.9 + (at % 5) * 0.01,
        baseline: 1.02,
    }));

    //
    // how many models a row of a set of the filters counts
    //
    const countOf = (set, name) => Number(within(setOf(set)).getByRole('button', { name: new RegExp(`^${name} \\d+$`) })
        .querySelector('.model-filter-count').textContent);

    //
    // the span over a daily row's trend line, as the page would draw it from the
    // daily models' records alone: the weather model's weeks and the home-values
    // model's months are on axes of their own
    //
    const dailySpan = () => {
        const daily = Object.fromEntries(Object.entries(recordsOf()).filter(([name]) => name !== 'tables-housing'));

        return trendSpan(recentDays(daily), 20);
    };

    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setNames = () => [...filters().querySelectorAll('.model-filter-set > h6')].map((heading) => heading.textContent);
    const setOf = (name) => within(filters()).getByRole('region', { name: name });
    const rowsOf = (name) => within(setOf(name)).getAllByRole('button').map((row) => row.textContent);
    const filter = (name) => fireEvent.click(within(filters()).getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const spanOf = (name) => rowOf(name).querySelector('.model-trend-span').textContent;
    const holdLine = (name) => group(name).querySelector('.model-hold-line').textContent;
    const lists = () => [...document.querySelectorAll('.model-group .model-fold-title')].map((title) => title.textContent);
    const count = () => document.querySelector('.model-count').textContent;
    const badgesOf = (name) => [...rowOf(name).querySelectorAll('.model-pill-category')];

    describe('Category, under Filters', () => {
        it('comes between Status and What it predicts: a row for each category, in the listing\'s order, pressed, with how many models it holds', async () => {
            await fourteen();

            expect(format14ListingOf().categories).toEqual(MODEL_CATEGORIES);
            expect(setNames()).toEqual(['Status', 'Category', 'What it predicts', 'Model type']);
            expect(rowsOf('Category')).toEqual(['Finance12', 'Weather1']);
            within(setOf('Category')).getAllByRole('button').forEach((row) => expect(row).toHaveAttribute('aria-pressed', 'true'));
            expect(within(setOf('Category')).getByRole('button', { name: 'Weather 1' })).toBeInTheDocument();
            expect(rowsOf('Model type')).toEqual(['GNN8', 'RNN1', 'Linear regression3', 'Formula1']);
            expect(count()).toBe('13');
        });

        it('draws a dot in each category\'s color between a row\'s box and its name, and is otherwise built as the other sets are', async () => {
            await fourteen();

            //
            // a row's parts, by their classes, and whether each is hidden from a
            // screen reader
            //
            const partsOf = (row) => [...row.children].map((part) => `${part.className}${part.getAttribute('aria-hidden') === 'true' ? ', hidden' : ''}`);

            //
            // a set's markup, its words and its dots aside: the section, its
            // heading, and the classes of each row's button and its other parts
            //
            const shapeOf = (name) => {
                const set = setOf(name);
                const rows = [...set.querySelectorAll('ul > li > button')].map((row) => [row.className, row.type]
                    .concat(partsOf(row).filter((part) => !part.startsWith('model-filter-dot')))
                    .join(' | '));

                return { set: `${set.tagName} ${set.className}`, heading: set.firstElementChild.tagName, rows: [...new Set(rows)] };
            };

            const [finance, weather] = within(setOf('Category')).getAllByRole('button');

            expect(partsOf(finance)).toEqual(['model-filter-box, hidden', 'model-filter-dot model-filter-dot-finance, hidden', 'model-filter-name', 'model-filter-count']);
            expect(partsOf(weather)).toEqual(['model-filter-box, hidden', 'model-filter-dot model-filter-dot-weather, hidden', 'model-filter-name', 'model-filter-count']);
            expect(filters().querySelectorAll('.model-filter-dot')).toHaveLength(2);
            expect(shapeOf('Category')).toEqual(shapeOf('What it predicts'));
            expect(shapeOf('Category')).toEqual(shapeOf('Status'));
        });

        it('takes its rows from the listing\'s categories, in their order and by their names, so a category it adds needs nothing more', async () => {
            await fourteen({}, (listing) => ({
                ...listing,
                categories: [{ id: 'weather', name: 'Weather' }, { id: 'finance', name: 'Markets' }, { id: 'sports', name: 'Sports' }],
            }));

            expect(rowsOf('Category')).toEqual(['Weather1', 'Markets12', 'Sports0']);
            expect(setOf('Category').querySelector('.model-filter-dot-sports')).not.toBeNull();
        });

        it('hides the weather list once Weather is unticked, the count beside the title dropping, and shows it again once it is ticked', async () => {
            await fourteen();

            const row = within(setOf('Category')).getByRole('button', { name: 'Weather 1' });

            fireEvent.click(row);

            expect(row).toHaveAttribute('aria-pressed', 'false');
            expect(lists()).toEqual(OTHERS);
            expect(screen.queryByRole('region', { name: WEATHER })).toBeNull();
            expect(count()).toBe('12 of 13');
            expect(rowsOf('Category')).toEqual(['Finance12', 'Weather1']);

            fireEvent.click(row);

            expect(row).toHaveAttribute('aria-pressed', 'true');
            expect(lists()).toEqual(OTHERS.concat([WEATHER]));
            expect(namesIn(WEATHER)).toEqual([MODEL]);
            expect(count()).toBe('13');
        });

        it('leaves the weather list alone once Finance is unticked, as the folded column says too', async () => {
            await fourteen();
            filter('Finance');

            expect(lists()).toEqual([WEATHER]);
            expect(namesIn(WEATHER)).toEqual([MODEL]);
            expect(count()).toBe('1 of 13');

            fireEvent.click(within(filters()).getByRole('button', { name: 'Collapse the filters' }));

            expect(filters().querySelector('.model-filters-summary')).toHaveTextContent(/^1 of 13 models$/);
        });

        it('hides a model with another set too, and shows it again only once neither hides it', async () => {
            await fourteen();
            filter('Weather');
            filter(WEATHER);
            filter('Weather');

            expect(lists()).toEqual(OTHERS);
            expect(count()).toBe('12 of 13');

            filter(WEATHER);

            expect(lists()).toEqual(OTHERS.concat([WEATHER]));
            expect(count()).toBe('13');
        });

        it('always shows a model with no category, or of one the listing doesn\'t name, and counts it in no row', async () => {
            const uncategorized = changing('tables-housing', (model) => without(model, 'category'));
            const unnamed = changing('tables-minutes', (model) => ({ ...model, category: 'sports' }));

            await fourteen({}, (listing) => unnamed(uncategorized(listing)));

            expect(rowsOf('Category')).toEqual(['Finance10', 'Weather1']);

            filter('Finance');
            filter('Weather');

            expect(lists()).toEqual(['5-minute moves', HOUSING]);
            expect(namesIn('5-minute moves')).toEqual(['tables-minutes']);
            expect(namesIn(HOUSING)).toEqual(['tables-housing']);
            expect(count()).toBe('2 of 13');
        });

        it('says so when its rows leave no model', async () => {
            await fourteen();
            filter('Finance');
            filter('Weather');

            expect(screen.getByText('No model matches these filters.')).toHaveClass('model-status');
            expect(lists()).toEqual([]);
            expect(count()).toBe('0 of 13');
        });

        it('isn\'t there before format 14, even where the listing names categories, and no model\'s category hides it', async () => {
            await fourteen({}, (listing) => ({ ...listing, format_version: 13 }));

            expect(setNames()).toEqual(['Status', 'What it predicts', 'Model type']);
            expect(document.querySelectorAll('.model-filter-dot, .model-pill-category')).toHaveLength(0);
            expect(lists()).toEqual(OTHERS.concat([WEATHER]));
            expect(count()).toBe('13');
        });

        it.each([
            ['names none', (listing) => ({ ...listing, categories: [] })],
            ['has no categories', (listing) => without(listing, 'categories')],
        ])('isn\'t there where a format 14 listing %s', async (which, change) => {
            await fourteen({}, change);

            expect(setNames()).toEqual(['Status', 'What it predicts', 'Model type']);
            expect(document.querySelectorAll('.model-filter-dot, .model-pill-category')).toHaveLength(0);
        });

        it('isn\'t drawn while the listing is on its way, as its format isn\'t known until it is in', async () => {
            loadListing.mockReturnValue(new Promise(() => {}));
            await open();

            expect(setNames()).toEqual(['Status', 'What it predicts']);
            expect(filters().querySelector('.model-filter-dot')).toBeNull();
        });
    });

    describe('a category badge on each row', () => {
        const nameLine = (name) => rowOf(name).querySelector('.model-name-line');

        it('puts each row\'s category right after its type, in the listing\'s words', async () => {
            await fourteen();

            const { models } = format14ListingOf();

            expect(models).toHaveLength(13);
            models.forEach((model) => {
                const badges = badgesOf(model.name);

                expect(badges.map((badge) => badge.textContent)).toEqual([model.name === MODEL ? 'Weather' : 'Finance']);
                expect(badges[0].className).toBe(`model-pill model-pill-category model-pill-${model.category}`);
                expect(badges[0].previousElementSibling).toBe(nameLine(model.name).querySelector('.model-pill-type'));
            });
        });

        it('comes before the bell, and ends the line of a formula, which has no bell', async () => {
            await fourteen();

            expect([...nameLine(MODEL).children].map((part) => part.className)).toEqual([
                'model-name',
                'model-pill model-pill-new',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-weather',
                'control-tray model-bell',
            ]);
            expect([...nameLine('tables-pairs').children].map((part) => part.className)).toEqual([
                'model-name',
                'model-pill model-pill-live',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-finance',
            ]);
        });

        it('says the listing\'s name for a category', async () => {
            await fourteen({}, (listing) => ({ ...listing, categories: [{ id: 'finance', name: 'Markets' }, { id: 'weather', name: 'Weather' }] }));

            expect(badgesOf('tables-gnn').map((badge) => badge.textContent)).toEqual(['Markets']);
            expect(badgesOf(MODEL).map((badge) => badge.textContent)).toEqual(['Weather']);
        });

        it('isn\'t on a row whose model has no category, or one the listing\'s categories don\'t name', async () => {
            const uncategorized = changing('tables-housing', (model) => without(model, 'category'));
            const unnamed = changing('tables-minutes', (model) => ({ ...model, category: 'sports' }));

            await fourteen({}, (listing) => unnamed(uncategorized(listing)));

            expect(badgesOf('tables-housing')).toEqual([]);
            expect(badgesOf('tables-minutes')).toEqual([]);
            expect(badgesOf('tables-gnn').map((badge) => badge.textContent)).toEqual(['Finance']);
        });
    });

    describe('the Weather alerts list', () => {
        it('comes last, after Home values, in the filters and the lists, though the listing names Home values first', async () => {
            await fourteen();

            const tasks = [...setOf('What it predicts').querySelectorAll('.model-filter-name')].map((name) => name.textContent);

            expect(format14ListingOf().tasks.map((task) => task.name)).toEqual([HOUSING, '5-minute moves', MOVES, 'Option pairs', 'Option picks', WEATHER]);
            expect(tasks).toEqual(OTHERS.concat([WEATHER]));
            expect(lists()).toEqual(OTHERS.concat([WEATHER]));
            expect(group(WEATHER).querySelector('.model-group-count')).toHaveTextContent(/^1 model$/);
            expect(group(WEATHER).querySelector('.model-group-detail')).toHaveTextContent(WEATHER_TASK.description);
            expect(namesIn(WEATHER)).toEqual([MODEL]);
        });

        it('offers Loss alone, and no hold picker: the line under its score picker says what its one hold is', async () => {
            await fourteen();

            expect(buttons(WEATHER, 'Score').map((button) => button.textContent)).toEqual(['Loss']);
            expect(pressedIn(WEATHER, 'Score')).toEqual(['Loss']);
            expect(within(group(WEATHER)).queryByRole('group', { name: 'Hold' })).toBeNull();
            expect(group(WEATHER).querySelector('.model-holds')).toBeNull();
            expect(within(group(WEATHER)).getAllByRole('combobox')).toHaveLength(1);
            expect(holdLine(WEATHER)).toBe(WEEK_LINE);
            OTHERS.forEach((name) => expect(buttons(name, 'Hold').length).toBeGreaterThan(1));
        });

        it('stays on Loss and its one hold whatever the store keeps for it', async () => {
            await fourteen({ scores: { 'weather-alerts': 'auc_up' }, holds: { 'weather-alerts': '3m' } });

            expect(pressedIn(WEATHER, 'Score')).toEqual(['Loss']);
            expect(holdLine(WEATHER)).toBe(WEEK_LINE);
            expect(rowOf(MODEL).querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
        });

        it('lays its row out wide, as Home values\' is, with no loss parts, where Stock moves shows its parts', async () => {
            await fourteen();

            expect(group(WEATHER).querySelector('.model-list').className).toBe('model-list model-list-wide');
            expect(group(WEATHER).querySelector('.model-cell-parts, .model-parts-note')).toBeNull();
            expect(group(HOUSING).querySelector('.model-list').className).toBe('model-list model-list-wide');
            expect(group(MOVES).querySelector('.model-list')).toHaveClass('model-list-parts');
        });

        it('never ticks the weather model: its box is disabled and says why, with none ticked or one, and an address cannot tick it', async () => {
            const listing = format14ListingOf();

            expect(linkedCompare(`?compare=${MODEL},tables-gnn`, listing.models, listing.tasks)).toEqual([{ name: 'tables-gnn', slot: 0 }]);

            await fourteen();

            expect(box(MODEL)).toBeDisabled();
            expect(box(MODEL)).not.toBeChecked();

            await userEvent.hover(box(MODEL).parentElement);

            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts weather alerts, so there’s nothing to compare it with\.$/);

            fireEvent.click(box('tables-gnn'));

            expect(box('tables-gnn')).toBeChecked();
            expect(box(MODEL)).toBeDisabled();
        });

        it('draws its row\'s trend line on an axis of weeks of its own, its summary\'s, and leaves the days and the months as they were', async () => {
            await fourteen();

            expect(spanOf(MODEL)).toBe('13-week average, Nov 16 – Dec 13');
            expect(rowOf(MODEL).querySelectorAll('.recharts-line-dot')).toHaveLength(4);
            expect(dailySpan()).toMatch(/^20-day average, /);
            expect(spanOf('tables-gnn')).toBe(dailySpan());
            expect(spanOf('tables-minutes')).toBe(dailySpan());
            expect(spanOf('tables-housing')).toBe('12-month average, Oct 2026 – Feb 2027');
        });

        it('takes its axis of weeks from the weeks its summary\'s trend holds, as no track record of it is asked for', async () => {
            const summary = weatherSummaryOf({ count: 9 });

            await fourteen({}, undefined, summary);

            expect(summary.trend.map((point) => point.day)).toEqual(Array.from({ length: 9 }, (unused, at) => weeksAfter('2026-11-16', at)));
            expect(rowOf(MODEL).querySelector('.model-trend-none')).toBeNull();
            expect(rowOf(MODEL).querySelectorAll('.recharts-line-dot')).toHaveLength(9);
            expect(spanOf(MODEL)).toBe('13-week average, Nov 16 – Jan 17');
            expect(loadReport.mock.calls.map(([name]) => name)).not.toContain(MODEL);
        });

        it('keeps the newest 52 weeks of its summary\'s trend on its axis, and stretches no other row\'s', async () => {
            await fourteen({}, undefined, { ...weatherSummaryOf(), trend: trendOf(60) });

            expect(TREND_WEEKS).toBe(52);
            expect(rowOf(MODEL).querySelectorAll('.recharts-line-dot')).toHaveLength(TREND_WEEKS);
            expect(spanOf('tables-gnn')).toBe(dailySpan());
            expect(spanOf('tables-housing')).toBe('12-month average, Oct 2026 – Feb 2027');
        });

        it('draws its row\'s trend line as a dash where its summary has no week scored yet', async () => {
            await fourteen({}, undefined, { ...weatherSummaryOf(), trend: [] });

            expect(rowOf(MODEL).querySelector('.model-trend-none')).toHaveAttribute('title', 'No week scored yet');
            expect(rowOf(MODEL).querySelector('.model-trend-span')).toBeNull();
            expect(spanOf('tables-gnn')).toBe(dailySpan());
        });

        it('asks for the weather model\'s summary, once, in place of its track record, and every other model\'s track record over its own scored days', async () => {
            await fourteen();

            const asked = Object.fromEntries(loadReport.mock.calls.map(([name, kind, days]) => [name, `${kind} ${days}`]));

            expect(loadSummary.mock.calls).toEqual([[MODEL]]);
            expect(loadReport).toHaveBeenCalledTimes(12);
            expect(Object.keys(asked)).toHaveLength(12);
            expect(asked[MODEL]).toBeUndefined();
            expect(asked['tables-housing']).toBe('track-record 12');
            Object.keys(asked).filter((name) => name !== 'tables-housing').forEach((name) => {
                expect(asked[name]).toBe('track-record 20');
            });

            filter('New');
            filter('New');
            filter(WEATHER);
            filter(WEATHER);

            expect(loadSummary).toHaveBeenCalledTimes(1);
            expect(loadReport).toHaveBeenCalledTimes(12);
        });

        it('asks for each weather model\'s summary once, and for neither\'s track record', async () => {
            const OTHER = 'linear-alerts';

            await fourteen({}, (listing) => ({ ...listing, models: listing.models.concat([weatherModelOf({ name: OTHER })]) }));

            expect(loadSummary.mock.calls).toEqual([[MODEL], [OTHER]]);
            expect(loadReport.mock.calls.map(([name]) => name)).not.toContain(MODEL);
            expect(loadReport.mock.calls.map(([name]) => name)).not.toContain(OTHER);
            expect(namesIn(WEATHER)).toEqual([OTHER, MODEL]);
            expect(rowOf(OTHER).querySelectorAll('.recharts-line-dot')).toHaveLength(4);
        });
    });

    describe('the weather row, from its summary', () => {
        const pill = () => rowOf(MODEL).querySelector('.model-name-line > .model-pill');

        it('holds a bar in its trend line\'s place, and says plain New, while its summary is on its way', async () => {
            await fourteen({}, undefined, new Promise(() => {}));

            const row = rowOf(MODEL);

            expect(row.querySelector('.model-trend-pending')).not.toBeNull();
            expect(row.querySelector('.model-trend-span')).toBeNull();
            expect(pill()).toHaveTextContent(/^New$/);
            expect(row.querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
        });

        it('draws a dash for its trend line, and says plain New, where its summary could not be had', async () => {
            await fourteen({}, undefined, null);

            const row = rowOf(MODEL);

            expect(row.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(row.querySelector('.model-trend-span')).toBeNull();
            expect(pill()).toHaveTextContent(/^New$/);
            expect(row.querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
        });

        it('draws its trend line, its newest week and how far it is through its 13 weeks once its summary is in', async () => {
            await fourteen();

            const row = rowOf(MODEL);

            expect(pill()).toHaveTextContent(/^New · week 4 of 13$/);
            expect(spanOf(MODEL)).toBe('13-week average, Nov 16 – Dec 13');
            expect(row.querySelectorAll('.recharts-line-dot')).toHaveLength(4);
            expect(row.querySelector('.model-newest')).toHaveTextContent(/^Newest scored week: Dec 7 – Dec 13$/);
            expect(row).toHaveTextContent('better than baseline, 1.016');
            expect(row).not.toHaveTextContent('NOAA');
        });

        it('sets it beside NOAA\'s outlook once its summary has NOAA\'s loss, from format 15, over the weeks NOAA has', async () => {
            await fourteen({}, undefined, weatherSummaryOf({ noaa: true }));

            expect(rowOf(MODEL)).toHaveTextContent('▲ 11% fewer misses than NOAA’s outlook over 3 weeks');
            expect(rowOf(MODEL)).toHaveTextContent('better than baseline, 1.016');
        });

        //
        // its format 15 summary with NOAA's averages as `noaa` changes them
        //
        const noaaSummary = (noaa) => {
            const summary = weatherSummaryOf({ noaa: true });

            return { ...summary, averages: { ...summary.averages, noaa: { ...summary.averages.noaa, ...noaa } } };
        };

        it('says where it had more misses than NOAA\'s outlook, from its loss over NOAA\'s weeks, not its own average', async () => {
            await fourteen({}, undefined, noaaSummary({ model_loss: 1.1 }));

            expect(rowOf(MODEL)).toHaveTextContent('▼ 6% more misses than NOAA’s outlook over 3 weeks');
            expect(rowOf(MODEL).querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
        });

        it('names no NOAA where its summary\'s NOAA averages have no loss of NOAA\'s yet', async () => {
            await fourteen({}, undefined, noaaSummary({ loss: null }));

            expect(rowOf(MODEL)).toHaveTextContent('better than baseline, 1.016');
            expect(rowOf(MODEL)).not.toHaveTextContent('NOAA');
        });

        it('reads NOAA\'s averages from its summary alone, never from the listing, which has none', async () => {
            const { averages } = weatherSummaryOf({ noaa: true });

            await fourteen({}, (listing) => ({
                ...listing,
                models: listing.models.map((model) => (model.name === MODEL ? { ...model, averages: averages, noaa: averages.noaa } : model)),
            }));

            expect(rowOf(MODEL)).toHaveTextContent('better than baseline, 1.016');
            expect(rowOf(MODEL)).not.toHaveTextContent('NOAA');
        });

        it('fills its row in when its summary lands after the listing', async () => {
            const late = deferred();

            await fourteen({}, undefined, late.promise);

            expect(rowOf(MODEL).querySelector('.model-trend-pending')).not.toBeNull();
            expect(pill()).toHaveTextContent(/^New$/);

            await act(async () => late.resolve(weatherSummaryOf()));

            expect(rowOf(MODEL).querySelector('.model-trend-pending')).toBeNull();
            expect(rowOf(MODEL).querySelectorAll('.recharts-line-dot')).toHaveLength(4);
            expect(pill()).toHaveTextContent(/^New · week 4 of 13$/);
        });

        it('lets its summary go when it lands after the page has', async () => {
            const late = deferred();
            const { unmount } = await fourteen({}, undefined, late.promise);

            unmount();

            await act(async () => late.resolve(weatherSummaryOf()));

            expect(document.querySelector('.model-row')).toBeNull();
        });
    });

    describe('the Status filter, by the weather model\'s summary', () => {
        //
        // the weather model's summary, its scores averaging `weeks` weeks: it
        // has scored 4, so with 4 or fewer it's Live
        //
        const averaging = (weeks) => ({ ...weatherSummaryOf(), average_days: weeks });

        it('counts it under New, and hides it with New, while its summary says it has fewer scored weeks than its scores average', async () => {
            await fourteen();

            expect(rowOf(MODEL).querySelector('.model-name-line > .model-pill')).toHaveTextContent(/^New · week 4 of 13$/);

            filter('Live');

            expect(namesIn(WEATHER)).toEqual([MODEL]);

            filter('Live');
            filter('New');

            expect(screen.queryByRole('region', { name: WEATHER })).toBeNull();
            expect(count()).toBe(`${13 - countOf('Status', 'New')} of 13`);

            filter('New');

            expect(namesIn(WEATHER)).toEqual([MODEL]);
        });

        it('counts it under Live, and hides it with Live, once its summary says its scores average no more weeks than it has', async () => {
            const first = await fourteen();
            const live = countOf('Status', 'Live');
            const fresh = countOf('Status', 'New');

            first.unmount();
            await fourteen({}, undefined, averaging(4));

            expect(countOf('Status', 'Live')).toBe(live + 1);
            expect(countOf('Status', 'New')).toBe(fresh - 1);
            expect(rowOf(MODEL).querySelector('.model-name-line > .model-pill')).toHaveTextContent(/^Live$/);

            filter('New');

            expect(namesIn(WEATHER)).toEqual([MODEL]);

            filter('New');
            filter('Live');

            expect(screen.queryByRole('region', { name: WEATHER })).toBeNull();
            expect(count()).toBe(`${13 - countOf('Status', 'Live')} of 13`);
        });

        it('counts it under New while its summary is on its way, and moves it once the summary is in', async () => {
            const late = deferred();

            await fourteen({}, undefined, late.promise);

            const live = countOf('Status', 'Live');
            const fresh = countOf('Status', 'New');

            filter('Live');

            expect(namesIn(WEATHER)).toEqual([MODEL]);

            await act(async () => late.resolve(averaging(3)));

            expect(countOf('Status', 'Live')).toBe(live + 1);
            expect(countOf('Status', 'New')).toBe(fresh - 1);
            expect(screen.queryByRole('region', { name: WEATHER })).toBeNull();
        });

        it.each([
            ['could not be had', null],
            ['gives no number of weeks', { ...weatherSummaryOf(), average_days: null }],
        ])('counts it under New where its summary %s, as its pill says', async (which, summary) => {
            const first = await fourteen();
            const fresh = countOf('Status', 'New');

            first.unmount();
            await fourteen({}, undefined, summary);

            expect(countOf('Status', 'New')).toBe(fresh);
            expect(rowOf(MODEL).querySelector('.model-name-line > .model-pill')).toHaveTextContent(/^New$/);

            filter('New');

            expect(screen.queryByRole('region', { name: WEATHER })).toBeNull();
        });
    });

    describe('a format 13 listing', () => {
        //
        // a list as it is drawn, but for the two kinds of id no reader sees -- see
        // format 13's "every other list" -- and with its rows' category badges
        // taken out, which a format 13 listing has none of, and the badges each
        // list's rows have
        //
        const drawn = () => OTHERS.map((name) => group(name).outerHTML
            .replace(/model-group-\d+/g, 'model-group')
            .replace(/recharts\d+-clip/g, 'recharts-clip'));
        const BADGE = /<span class="model-pill model-pill-category model-pill-[a-z]+">[^<]*<\/span>/g;
        const unbadged = (html) => html.replace(BADGE, '');
        const badgesIn = () => OTHERS.map((name) => [...group(name).querySelectorAll('.model-pill-category')].map((badge) => badge.textContent));

        it('has no Category set, no badge on any row and no weather list, and is the page format 13\'s cases draw', async () => {
            const records = recordsOf();
            const first = await stored(format13Of(format14ListingOf()), records);
            const page = document.querySelector('.model-layout').outerHTML.replace(/recharts\d+-clip/g, 'recharts-clip');

            expect(setNames()).toEqual(['Status', 'What it predicts', 'Model type']);
            expect(document.querySelectorAll('.model-filter-dot, .model-pill-category')).toHaveLength(0);
            expect(lists()).toEqual(OTHERS);
            expect(count()).toBe('12');
            expect(loadReport).toHaveBeenCalledTimes(12);
            expect(loadSummary).not.toHaveBeenCalled();

            first.unmount();
            await stored(format13ListingOf(), records);

            expect(document.querySelector('.model-layout').outerHTML.replace(/recharts\d+-clip/g, 'recharts-clip')).toBe(page);
        });

        it.each([
            ['as it opens', {}],
            ['on other scores and holds', {
                scores: { 'next-5-minutes': 'auc_up', 'next-day-move': 'top10_gain', 'option-picks': 'top10_wins' },
                holds: { 'next-5-minutes': '15m', 'next-day-move': 5, 'home-values': '3m' },
            }],
        ])('draws every other list as format 14\'s are drawn, but for a category badge on each row, %s', async (which, props) => {
            const listing = format14ListingOf();
            const records = recordsOf();

            loadSummary.mockResolvedValue(weatherSummaryOf());

            const first = await stored(listing, records, props);
            const before = drawn();
            const badges = badgesIn();

            first.unmount();
            await stored(format13Of(listing), records, props);

            expect(badges.flat().length).toBeGreaterThan(0);
            badges.flat().forEach((badge) => expect(badge).toBe('Finance'));
            expect(document.querySelectorAll('.model-pill-category')).toHaveLength(0);
            expect(drawn()).toEqual(before.map(unbadged));
        });
    });
});

describe('a format 16 listing: the Refiner moves list, and the weather list named as the listing names it (#376)', () => {
    //
    // the morning of Thu Jun 24, 2027, at noon, as the refiner models' reports
    // with results have it: 105 nights scored, to Fri May 21, and 7 monthly
    // versions live
    //
    holdClockOn(new Date(2027, 5, 24, 12));

    const [MLP, GNN] = REFINER_MODELS;
    const REFINERS = 'Refiner moves';
    const WEATHER = 'Alert counts';
    const WEATHER_MODEL = 'linear-flood-alerts';
    const HOUSING = 'Home values';

    //
    // the lists of format 14 before the Refiner moves list, in their order, and
    // after it
    //
    const BEFORE = ['5-minute moves', 'Stock moves', 'Option pairs', 'Option picks'];
    const AFTER = [HOUSING, WEATHER];

    //
    // what a refiner model's note says before its first result: when that comes
    // in, and why then
    //
    const FIRST_NOTE = `${REFINER_NOTE} Each night’s call is scored once its 20 trading days are over: the first, made Mon, Dec 21, on Fri, Jan 22.`;

    //
    // the summaries the page asks for, by name, with the refiner models'
    // `results` or before them: the weather model's, and each refiner model's
    //
    const summariesOf = (results = true) => ({
        [WEATHER_MODEL]: weatherSummaryOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerSummaryOf(name, { results: results })])),
    });

    //
    // each model's track record, by name: format 14's cases', and each refiner
    // model's, its 105 scored nights -- or, before its first result, none
    //
    const recordsAt = (results = true) => ({
        ...recordsOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerTrackOf(name, results ? 105 : 0)])),
    });

    //
    // the page over format 16's listing, with the refiner models' `results` or
    // before them, and each summary as `summaries` has it by name: a summary,
    // or a promise of one, for a case that holds it back
    //
    const sixteen = (props = {}, { results = true, summaries = summariesOf(results) } = {}) => {
        loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

        return stored(format16ListingOf({ results: results }), recordsAt(results), props);
    };

    //
    // the span over a daily row's trend line as the page would draw it from the
    // daily models' records alone, as format 14's cases have it, and as it does
    // with `trends`, a refiner model's summary's trend by its name, among them
    //
    const dailySpan = (trends = {}) => trendSpan(recentDays({ ...without(recordsOf(), 'tables-housing'), ...trends }), 20);

    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setOf = (name) => within(filters()).getByRole('region', { name: name });
    const rowsOf = (name) => within(setOf(name)).getAllByRole('button').map((row) => row.textContent);
    const countOf = (set, name) => Number(within(setOf(set)).getByRole('button', { name: new RegExp(`^${name} \\d+$`) })
        .querySelector('.model-filter-count').textContent);
    const filter = (name) => fireEvent.click(within(filters()).getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const offered = (name, which) => buttons(name, which).map((button) => button.textContent);
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const spanOf = (name) => rowOf(name).querySelector('.model-trend-span').textContent;
    const pillOf = (name) => rowOf(name).querySelector('.model-name-line > .model-pill');
    const daysOf = (name) => rowOf(name).querySelector('.model-cell-score .model-score-days');
    const sinceOf = (name) => [...rowOf(name).querySelectorAll('.model-cell-since > span')].map((line) => line.textContent.replace(/\s/g, ' '));
    const callsOf = (name) => within(rowOf(name)).queryByRole('link', { name: 'See its calls ›' });
    const holdLine = (name) => group(name).querySelector('.model-hold-line').textContent;
    const lists = () => [...document.querySelectorAll('.model-group .model-fold-title')].map((title) => title.textContent);
    const count = () => document.querySelector('.model-count').textContent;
    const compared = () => screen.queryByRole('heading', { name: /^Comparing / });
    const subOf = () => screen.getByRole('region', { name: 'Comparison' }).querySelector('.model-card-sub').textContent;

    describe('the Refiner moves list', () => {
        it('comes after Option picks and before Home values, in the filters and the lists, with the listing\'s description and both its models', async () => {
            await sixteen();

            const tasks = [...setOf('What it predicts').querySelectorAll('.model-filter-name')].map((name) => name.textContent);

            expect(format16ListingOf().tasks.map((task) => task.name)).toEqual([HOUSING, ...BEFORE, REFINERS, WEATHER]);
            expect(tasks).toEqual([...BEFORE, REFINERS, ...AFTER]);
            expect(lists()).toEqual([...BEFORE, REFINERS, ...AFTER]);
            expect(group(REFINERS).querySelector('.model-group-count')).toHaveTextContent(/^2 models$/);
            expect(group(REFINERS).querySelector('.model-group-detail')).toHaveTextContent(REFINER_TASK.description);
            expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
            expect(count()).toBe('15');
        });

        it('counts its task, its models\' category and the MLP type, which the listing names, in the filters', async () => {
            await sixteen();

            expect(countOf('What it predicts', REFINERS)).toBe(2);
            expect(rowsOf('Category')).toEqual(['Finance14', 'Weather1']);
            expect(rowsOf('Model type')).toEqual(['GNN9', 'RNN1', 'Linear regression3', 'Formula1', 'MLP1']);

            filter('MLP');

            expect(namesIn(REFINERS)).toEqual([GNN]);
            expect(group(REFINERS).querySelector('.model-group-count')).toHaveTextContent(/^1 model$/);

            filter(REFINERS);

            expect(screen.queryByRole('region', { name: REFINERS })).toBeNull();
            expect(lists()).toEqual([...BEFORE, ...AFTER]);
            expect(count()).toBe('13 of 15');
        });

        it('offers Loss, Up/down AUC and Up/down accuracy, on Up/down accuracy, the one score format 16 gives, and no hold or pick picker: the line under its score picker says what its hold is and which picks a model may have', async () => {
            await sixteen();

            expect(offered(REFINERS, 'Score')).toEqual(['Loss', 'Up/down AUC', 'Up/down accuracy']);
            expect(pressedIn(REFINERS, 'Score')).toEqual(['Up/down accuracy']);
            expect(within(group(REFINERS)).queryByRole('group', { name: 'Hold' })).toBeNull();
            expect(within(group(REFINERS)).queryByRole('group', { name: 'Pick' })).toBeNull();
            expect(group(REFINERS).querySelector('.model-holds')).toBeNull();
            expect(holdLine(REFINERS)).toBe(REFINER_LINE);
            expect(group(REFINERS).querySelector('.model-list').className).toBe('model-list');
            BEFORE.forEach((name) => expect(buttons(name, 'Hold').length).toBeGreaterThan(1));
        });

        it('stays on its one hold whatever the store keeps for it, and on Up/down accuracy where the store keeps a score it doesn\'t offer', async () => {
            await sixteen({ scores: { 'refiner-moves': 'auc_beats' }, holds: { 'refiner-moves': 'combined' } });

            expect(pressedIn(REFINERS, 'Score')).toEqual(['Up/down accuracy']);
            expect(holdLine(REFINERS)).toBe(REFINER_LINE);
            expect(rowOf(MLP).querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
        });

        it('opens on the score the store keeps for it where it offers that score, Loss here, a dash in each row until the api gives it', async () => {
            await sixteen({ scores: { 'refiner-moves': 'loss' }, holds: { 'refiner-moves': 'combined' } });

            expect(pressedIn(REFINERS, 'Score')).toEqual(['Loss']);
            expect(holdLine(REFINERS)).toBe(REFINER_LINE);
            expect(rowOf(MLP).querySelector('.model-score-value')).toHaveTextContent(/^–$/);
            expect(daysOf(MLP)).toHaveAccessibleDescription(REFINER_LOSS_NOTE);
        });

        it('switches to Loss and Up/down AUC, which format 16 doesn\'t give: a dash for each figure and trend line, no gap line, and the score\'s note, its rows and every other list as they were', async () => {
            await sixteen();

            const stocks = pressedIn('Stock moves', 'Score');

            [['Loss', REFINER_LOSS_NOTE], ['Up/down AUC', REFINER_AUC_NOTE]].forEach(([label, note]) => {
                fireEvent.click(picker(REFINERS, 'Score').getByRole('button', { name: label }));

                expect(pressedIn(REFINERS, 'Score')).toEqual([label]);
                expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
                expect(group(REFINERS).querySelector('.model-list').className).toBe('model-list');
                expect(pressedIn('Stock moves', 'Score')).toEqual(stocks);

                REFINER_MODELS.forEach((name) => {
                    expect(rowOf(name).querySelector('.model-score-value')).toHaveTextContent(/^–$/);
                    expect(rowOf(name).querySelector('.model-gap')).toHaveTextContent(/^$/);
                    expect(rowOf(name).querySelector('.model-cell-parts')).toBeNull();
                    expect(daysOf(name)).toHaveTextContent(/^last 20 days$/);
                    expect(daysOf(name)).toHaveAccessibleDescription(note);
                    expect(rowOf(name).querySelector('.model-trend-none')).toHaveAttribute('title', 'No figures for this score yet');
                    expect(pillOf(name)).toHaveTextContent(/^Live$/);
                });
            });

            fireEvent.click(picker(REFINERS, 'Score').getByRole('button', { name: 'Up/down accuracy' }));

            expect(pressedIn(REFINERS, 'Score')).toEqual(['Up/down accuracy']);
            expect(rowOf(MLP).querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
            expect(rowOf(MLP).querySelector('.model-gap')).toHaveTextContent(/^▲ 2\.5 pts better than always up, 65\.0%$/);
            expect(daysOf(MLP)).toHaveAccessibleDescription(REFINER_NOTE);
            REFINER_MODELS.forEach((name) => expect(rowOf(name).querySelectorAll('.recharts-line')).toHaveLength(2));
        });

        it('asks for each refiner model\'s summary and its track record, once each, and the weather model\'s summary in place of its own', async () => {
            await sixteen();

            const asked = Object.fromEntries(loadReport.mock.calls.map(([name, kind, days]) => [name, `${kind} ${days}`]));

            expect(loadSummary.mock.calls).toEqual([[WEATHER_MODEL], [MLP], [GNN]]);
            expect(loadReport).toHaveBeenCalledTimes(14);
            expect(Object.keys(asked)).toHaveLength(14);
            expect(asked[MLP]).toBe('track-record 20');
            expect(asked[GNN]).toBe('track-record 20');
            expect(asked[WEATHER_MODEL]).toBeUndefined();

            filter(REFINERS);
            filter(REFINERS);

            expect(loadSummary).toHaveBeenCalledTimes(3);
            expect(loadReport).toHaveBeenCalledTimes(14);
        });
    });

    describe('its rows, once their first results are in', () => {
        it('draws each from the listing: its score beside always up\'s over the last 20 days, its live version and its attempts, with a link to its calls and its bell, rung in green for a reader who holds its alarm', async () => {
            listSubscriptions.mockResolvedValue(REFINER_MODELS.map((name) => ({ model: name, alarm: 'live', since: '2027-06-02T12:00:00Z', terms: '2027-06' })));
            await sixteen();

            expect(rowOf(MLP).querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
            expect(rowOf(MLP).querySelector('.model-gap')).toHaveTextContent(/^▲ 2\.5 pts better than always up, 65\.0%$/);
            expect(rowOf(GNN).querySelector('.model-score-value')).toHaveTextContent(/^75\.0%$/);
            expect(rowOf(GNN).querySelector('.model-gap')).toHaveTextContent(/^▲ 40\.0 pts better than always up, 35\.0%$/);

            REFINER_MODELS.forEach((name) => {
                expect(daysOf(name)).toHaveTextContent(/^last 20 days$/);
                expect(daysOf(name)).toHaveAccessibleDescription(REFINER_NOTE);
                expect(pillOf(name)).toHaveTextContent(/^Live$/);
                expect(sinceOf(name)).toEqual(['Live since Wed Jun 2, monthly retrain', '7 of 7 attempts went live']);
                expect(callsOf(name)).toHaveAttribute('href', `/model/${name}#calls`);
                expect(within(rowOf(name)).getByRole('link', { name: `Alarm for ${name}: subscribed` })).toHaveAttribute('href', `/model/${name}/alarm`);
                expect(rowOf(name).querySelector('.model-name-line > .model-bell svg')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
                expect(rowOf(name).querySelector('.model-name-line > .model-bell svg')).toHaveClass('subscribed');
            });
            expect(rowOf(MLP).querySelector('.model-pill-type')).toHaveTextContent(/^MLP$/);
            expect(rowOf(GNN).querySelector('.model-pill-type')).toHaveTextContent(/^GNN$/);
            expect(document.querySelector('a[href="/model/tables-gnn/alarm"] svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
        });

        it('rings the bell of the refiner model whose alarm the reader holds, and leaves the other\'s plain', async () => {
            listSubscriptions.mockResolvedValue([{ model: GNN, alarm: 'live', since: '2027-06-02T12:00:00Z', terms: '2027-06' }]);
            await sixteen();

            expect(within(rowOf(GNN)).getByRole('link', { name: `Alarm for ${GNN}: subscribed` })).toHaveAttribute('href', `/model/${GNN}/alarm`);
            expect(within(rowOf(MLP)).getByRole('link', { name: `Alarm for ${MLP}` })).toHaveAttribute('href', `/model/${MLP}/alarm`);
            expect(rowOf(MLP).querySelector('.model-bell svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
            expect(rowOf(MLP).querySelector('.model-bell svg')).not.toHaveClass('subscribed');
        });

        it('counts both under Live, by the listing alone, whatever a summary says its scores average, and hides them with Live', async () => {
            await sixteen({}, { summaries: { ...summariesOf(), [MLP]: { ...refinerSummaryOf(MLP), average_days: 200 } } });

            const live = countOf('Status', 'Live');

            expect(pillOf(MLP)).toHaveTextContent(/^Live$/);

            filter('Live');

            expect(screen.queryByRole('region', { name: REFINERS })).toBeNull();
            expect(count()).toBe(`${15 - live} of 15`);
        });

        it('holds a bar in each trend line\'s place while its summary is on its way, under the days of every other daily row, which its track record adds none to', async () => {
            await sixteen({}, { summaries: { ...summariesOf(), [MLP]: new Promise(() => {}), [GNN]: new Promise(() => {}) } });

            REFINER_MODELS.forEach((name) => {
                expect(rowOf(name).querySelector('.model-trend-pending')).not.toBeNull();
                expect(spanOf(name)).toBe(dailySpan());
                expect(rowOf(name).querySelector('.model-score-value')).toHaveTextContent(/^\d+\.\d%$/);
            });
            expect(dailySpan()).toMatch(/^20-day average, /);
            expect(spanOf('tables-gnn')).toBe(dailySpan());
        });

        it('draws each trend line from its summary once that lands, and puts the summary\'s nights among the days every daily row shares', async () => {
            const late = { [MLP]: deferred(), [GNN]: deferred() };

            await sixteen({}, { summaries: { ...summariesOf(), [MLP]: late[MLP].promise, [GNN]: late[GNN].promise } });

            await act(async () => REFINER_MODELS.forEach((name) => late[name].resolve(refinerSummaryOf(name))));

            const span = dailySpan(Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerTrend(refinerSummaryOf(name))])));

            expect(span).toBe('20-day average, Feb 26 – May 21');
            REFINER_MODELS.forEach((name) => {
                expect(rowOf(name).querySelector('.model-trend-pending')).toBeNull();
                expect(rowOf(name).querySelectorAll('.recharts-line')).toHaveLength(2);
                expect(spanOf(name)).toBe(span);
            });
            expect(spanOf('tables-gnn')).toBe(span);
            expect(spanOf('tables-housing')).toBe('12-month average, Oct 2026 – Feb 2027');
            expect(spanOf(WEATHER_MODEL)).toBe('13-week average, Nov 16 – Dec 13');
        });

        it('draws a dash for the trend line of a model whose summary could not be had, rather than its track record\'s', async () => {
            await sixteen({}, { summaries: { ...summariesOf(), [MLP]: null } });

            expect(rowOf(MLP).querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(rowOf(MLP).querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
            expect(rowOf(GNN).querySelectorAll('.recharts-line')).toHaveLength(2);
        });
    });

    describe('its rows before their first result, the morning after their first night, Tue Dec 22, 2026', () => {
        holdClockOn(new Date(2026, 11, 22, 12));

        it('lists both models, each with a dash, when its first result comes in and why then, and a dash for its trend line', async () => {
            await sixteen({}, { results: false });

            expect(group(REFINERS).querySelector('.model-group-count')).toHaveTextContent(/^2 models$/);
            expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
            expect(offered(REFINERS, 'Score')).toEqual(['Loss', 'Up/down AUC', 'Up/down accuracy']);
            expect(pressedIn(REFINERS, 'Score')).toEqual(['Up/down accuracy']);
            expect(holdLine(REFINERS)).toBe(REFINER_LINE);

            REFINER_MODELS.forEach((name) => {
                expect(rowOf(name).querySelector('.model-score-value')).toHaveTextContent(/^–$/);
                expect(daysOf(name)).toHaveTextContent(/^First result on Fri, Jan 22$/);
                expect(daysOf(name)).toHaveAccessibleDescription(FIRST_NOTE);
                expect(rowOf(name).querySelector('.model-trend-none')).toHaveAttribute('title', 'No night scored yet');
                expect(pillOf(name)).toHaveTextContent(/^New$/);
                expect(sinceOf(name)).toEqual(['Live since Tue Dec 22, first version', '1 of 1 attempts went live']);
                expect(callsOf(name)).toHaveAttribute('href', `/model/${name}#calls`);
            });
        });

        it('adds no night to the days every daily row shares, and counts both under New, as their pills say', async () => {
            await sixteen({}, { results: false });

            const fresh = countOf('Status', 'New');

            expect(spanOf(MLP)).toBe(dailySpan());
            expect(spanOf('tables-gnn')).toBe(dailySpan());

            filter('New');

            expect(screen.queryByRole('region', { name: REFINERS })).toBeNull();
            expect(count()).toBe(`${15 - fresh} of 15`);
        });
    });

    describe('a format 17 listing, which gives their loss and Up/down AUC too', () => {
        //
        // each refiner model's loss and Up/down AUC over its newest 20 scored
        // nights, beside the same model's without the floods, as format 17's
        // listing gives them: on the model alone, its one hold giving Up/down
        // accuracy alone, as format 16's does. The MLP has the lower loss, and
        // the GNN the higher Up/down AUC
        //
        const FIGURES = {
            [MLP]: { score: { loss: 0.688, auc_up: 0.541 }, baseline: { loss: 0.692, auc_up: 0.538 } },
            [GNN]: { score: { loss: 0.695, auc_up: 0.571 }, baseline: { loss: 0.691, auc_up: 0.575 } },
        };

        //
        // format 16's listing as format 17 gives it: Refiner moves names its
        // three scores, Loss first, and its models carry FIGURES -- and where
        // `held` names one, the loss its hold gives too
        //
        const format17Of = (held = {}) => {
            const listing = format16ListingOf();

            return {
                ...listing,
                format_version: 17,
                tasks: listing.tasks.map((task) => (task.id === REFINER_TASK.id ? { ...task, scores: ['loss', 'auc_up', 'acc_up'] } : task)),
                models: listing.models.map((model) => {
                    if (!FIGURES[model.name]) {
                        return model;
                    }

                    const hold = model.holds['20d'];
                    const loss = model.name in held ? { loss: held[model.name] } : {};

                    return {
                        ...model,
                        score: { ...model.score, ...FIGURES[model.name].score },
                        baseline: { ...model.baseline, ...FIGURES[model.name].baseline },
                        holds: { '20d': { ...hold, score: { ...hold.score, ...loss } } },
                    };
                }),
            };
        };

        //
        // the summaries the page asks for as format 17 gives them: each refiner
        // model's trend with its loss and Up/down AUC on each night beside the
        // same model's without the floods, FIGURES', and the weather model's as
        // format 16's
        //
        const summaries17 = () => ({
            ...summariesOf(),
            ...Object.fromEntries(REFINER_MODELS.map((name) => {
                const summary = refinerSummaryOf(name);
                const { score, baseline } = FIGURES[name];
                const trend = summary.trend.map((point) => ({
                    ...point,
                    loss: score.loss,
                    auc_up: score.auc_up,
                    baseline_loss: baseline.loss,
                    baseline_auc_up: baseline.auc_up,
                }));

                return [name, { ...summary, trend: trend }];
            })),
        });

        //
        // the page over format 17's listing, `held` as format17Of takes it
        //
        const seventeen = (props = {}, held = {}) => {
            const summaries = summaries17();

            loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

            return stored(format17Of(held), recordsAt(), props);
        };

        //
        // a row's figure and its gap line, as they read
        //
        const figuresOf = (name) => [
            rowOf(name).querySelector('.model-score-value').textContent,
            rowOf(name).querySelector('.model-gap').textContent,
        ];
        const pick = (label) => fireEvent.click(picker(REFINERS, 'Score').getByRole('button', { name: label }));

        it('opens on Loss, the first score the listing names, the lower loss first, each beside the same model without the floods, with its trend line', async () => {
            await seventeen();

            const span = dailySpan(Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerTrend(refinerSummaryOf(name))])));

            expect(offered(REFINERS, 'Score')).toEqual(['Loss', 'Up/down AUC', 'Up/down accuracy']);
            expect(pressedIn(REFINERS, 'Score')).toEqual(['Loss']);
            expect(namesIn(REFINERS)).toEqual([MLP, GNN]);
            expect(group(REFINERS).querySelector('.model-list').className).toBe('model-list');
            expect(figuresOf(MLP)).toEqual(['0.688', '▲ 0.004 better than without the floods, 0.692']);
            expect(figuresOf(GNN)).toEqual(['0.695', '▼ 0.004 worse than without the floods, 0.691']);

            REFINER_MODELS.forEach((name) => {
                expect(daysOf(name)).toHaveTextContent(/^last 20 days$/);
                expect(daysOf(name)).toHaveAccessibleDescription(REFINER_LOSS_NOTE);
                expect(rowOf(name).querySelector('.model-cell-parts')).toBeNull();
                expect(rowOf(name).querySelectorAll('.recharts-line')).toHaveLength(2);
                expect(within(rowOf(name)).getByRole('img', { name: `${name}'s Loss, ${span}` })).toBeInTheDocument();
            });
        });

        it('switches to Up/down AUC, the higher first, and to Up/down accuracy, as format 16 gives it, every other list staying on its own score', async () => {
            await seventeen();

            const stocks = pressedIn('Stock moves', 'Score');

            pick('Up/down AUC');

            expect(pressedIn(REFINERS, 'Score')).toEqual(['Up/down AUC']);
            expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
            expect(figuresOf(GNN)).toEqual(['0.571', '▼ 0.004 worse than without the floods, 0.575']);
            expect(figuresOf(MLP)).toEqual(['0.541', '▲ 0.003 better than without the floods, 0.538']);
            REFINER_MODELS.forEach((name) => {
                expect(daysOf(name)).toHaveAccessibleDescription(REFINER_AUC_NOTE);
                expect(rowOf(name).querySelectorAll('.recharts-line')).toHaveLength(2);
            });
            expect(pressedIn('Stock moves', 'Score')).toEqual(stocks);

            pick('Up/down accuracy');

            expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
            expect(figuresOf(GNN)).toEqual(['75.0%', '▲ 40.0 pts better than always up, 35.0%']);
            expect(figuresOf(MLP)).toEqual(['67.5%', '▲ 2.5 pts better than always up, 65.0%']);
            REFINER_MODELS.forEach((name) => expect(daysOf(name)).toHaveAccessibleDescription(REFINER_NOTE));

            pick('Loss');

            expect(pressedIn(REFINERS, 'Score')).toEqual(['Loss']);
            expect(namesIn(REFINERS)).toEqual([MLP, GNN]);
        });

        it('prints, and sorts on, the loss a model\'s hold gives where it gives one, in place of the model\'s own', async () => {
            await seventeen({}, { [MLP]: 0.7 });

            expect(namesIn(REFINERS)).toEqual([GNN, MLP]);
            expect(figuresOf(MLP)).toEqual(['0.700', '▼ 0.008 worse than without the floods, 0.692']);
            expect(figuresOf(GNN)).toEqual(['0.695', '▼ 0.004 worse than without the floods, 0.691']);
        });
    });

    describe('ticked to compare', () => {
        const NOTE = 'Each score is over the model’s own picks: Valero and Five refiners for mlp-refinery-floods, and Valero alone for gnn-refinery-floods.';

        it('compares the two on Up/down accuracy, and says under the title whose score is over which picks', async () => {
            await sixteen();
            fireEvent.click(box(MLP));
            fireEvent.click(box(GNN));

            expect(picksNote(REFINER_MODELS.map((name) => refinerModelOf(name)), summariesOf())).toBe(NOTE);
            expect(compared()).toHaveTextContent(/^Comparing mlp-refinery-floods and gnn-refinery-floods$/);
            expect(screen.getByRole('region', { name: 'Comparison' }).querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Up\/down accuracy, /));
            expect(subOf()).toBe(
                `${REFINERS}, scored on the same days. ${NOTE} `
                + 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color. Higher is better.'
            );
            expect(window.location.search).toBe(`?compare=${MLP},${GNN}`);
        });

        it('says nothing of picks while one of their summaries is on its way, and says it once that lands', async () => {
            const late = deferred();

            await sixteen({}, { summaries: { ...summariesOf(), [GNN]: late.promise } });
            fireEvent.click(box(MLP));
            fireEvent.click(box(GNN));

            expect(compared()).toHaveTextContent(/^Comparing mlp-refinery-floods and gnn-refinery-floods$/);
            expect(subOf()).not.toContain('picks');

            await act(async () => late.resolve(refinerSummaryOf(GNN)));

            expect(subOf()).toContain(NOTE);
        });
    });

    describe('the weather list', () => {
        it('reads Alert counts, the listing\'s name for its task, over its list, in the filters and in why its box can\'t be ticked', async () => {
            await sixteen();

            expect(format16ListingOf().tasks.find((task) => task.id === WEATHER_TASK.id).name).toBe(WEATHER);
            expect(lists()[lists().length - 1]).toBe(WEATHER);
            expect(namesIn(WEATHER)).toEqual([WEATHER_MODEL]);
            expect(screen.queryByRole('region', { name: 'Weather alerts' })).toBeNull();
            expect(countOf('What it predicts', WEATHER)).toBe(1);
            expect(offered(WEATHER, 'Score')).toEqual(['Loss']);
            expect(holdLine(WEATHER)).toBe(WEEK_LINE);
            expect(box(WEATHER_MODEL)).toBeDisabled();

            await userEvent.hover(box(WEATHER_MODEL).parentElement);

            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts alert counts, so there’s nothing to compare it with\.$/);
        });
    });

    describe('a format 15 listing', () => {
        //
        // format 15's listing: format 14's, whose models format 15 left as they
        // were
        //
        const format15 = () => ({ ...format14ListingOf(), format_version: 15 });

        //
        // a list as it is drawn, but for the two kinds of id no reader sees -- see
        // format 13's "every other list" -- and the weather list's name, which
        // format 16 changes
        //
        const drawn = (names) => names.map((name) => group(name).outerHTML
            .replace(/model-group-\d+/g, 'model-group')
            .replace(/recharts\d+-clip/g, 'recharts-clip')
            .replace(/Alert counts/g, 'Weather alerts')
            .replace(/alert counts/g, 'weather alerts'));

        it('has no Refiner moves list, and is the page format 14\'s listing draws', async () => {
            const records = recordsOf();

            loadSummary.mockImplementation(() => Promise.resolve(weatherSummaryOf()));

            const first = await stored(format15(), records);
            const page = document.querySelector('.model-layout').outerHTML.replace(/recharts\d+-clip/g, 'recharts-clip');

            expect(lists()).toEqual([...BEFORE, HOUSING, 'Weather alerts']);
            expect(screen.queryByRole('region', { name: REFINERS })).toBeNull();
            expect(rowsOf('Model type')).toEqual(['GNN8', 'RNN1', 'Linear regression3', 'Formula1']);
            expect(count()).toBe('13');
            expect(loadSummary.mock.calls).toEqual([[WEATHER_MODEL]]);
            expect(loadReport).toHaveBeenCalledTimes(12);

            first.unmount();
            await stored(format14ListingOf(), records);

            expect(document.querySelector('.model-layout').outerHTML.replace(/recharts\d+-clip/g, 'recharts-clip')).toBe(page);
        });

        it('draws every list format 16 keeps as format 16 draws it, but for the weather list\'s name', async () => {
            //
            // format 16's refiner summaries are held back: their nights, months
            // after the newest any other model's record has here, would be the
            // newest days on the axis every daily row's line is drawn on
            //
            const first = await stored(format15(), recordsOf());
            const before = drawn([...BEFORE, HOUSING, 'Weather alerts']);

            first.unmount();
            await sixteen({}, { summaries: { ...summariesOf(), [WEATHER_MODEL]: null, [MLP]: new Promise(() => {}), [GNN]: new Promise(() => {}) } });

            expect(drawn([...BEFORE, ...AFTER])).toEqual(before);
        });
    });
});

describe('a format 20 listing: the Chip equipment moves list, on its holds of 3 days and 5 (#393)', () => {
    //
    // noon on the day the chip equipment model's reports have `nights` scored
    // over 3 days: Tue Dec 29, 2026 with none, Wed Jan 6, 2027 with 2 and none
    // yet over 5, Thu Jan 21 with 12, and 10 over 5, and Sat May 8 with 87, and
    // 85 over 5. Over 20 days, which format 21 adds (#395), none of those has any
    // but the last, with 70. Fri Jan 29 has the first, with 18 over 3 days, and
    // Thu Feb 11 has 10, with 27
    //
    const noonWith = (nights) => {
        const [year, month, day] = chipToday(nights).split('-').map(Number);

        return new Date(year, month - 1, day, 12);
    };

    holdClockOn(noonWith(87));

    const CHIPS = 'Chip equipment moves';
    const WEATHER_MODEL = 'linear-flood-alerts';

    //
    // format 16's lists, in their order: those before the new one, and after it
    //
    const BEFORE = ['5-minute moves', 'Stock moves', 'Option pairs', 'Option picks', 'Refiner moves'];
    const AFTER = ['Home values', 'Alert counts'];
    const OTHERS = [...BEFORE, ...AFTER];

    //
    // a second model of the task, which no listing has yet: the first, copied
    // under another name, with any `changes`
    //
    const SECOND = 'formula-chip-copy';
    const withSecond = (changes = {}) => (listing) => ({
        ...listing,
        models: listing.models.concat([{ ...listing.models.find((model) => model.name === CHIP_MODEL), name: SECOND, ...changes }]),
    });

    //
    // the line under its pickers, which says what the hold it is on is, and the
    // note after Hold, which ends by saying why while a hold is grayed out
    //
    const lineOf = (days) => `${days}-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid ${days} trading days later, and their four gains averaged.`;
    const HELD = 'How long the four are held before they’re sold.';
    const GRAYED = 'A hold is grayed out until its first results come in.';

    //
    // the summaries the page asks for, by name, with `nights` scored over 3 days:
    // the weather model's, each refiner model's, and the chip equipment model's,
    // its copy's the same, as they come with a listing of `format`
    //
    const summariesOf = (nights = 87, format = 20) => ({
        [WEATHER_MODEL]: weatherSummaryOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerSummaryOf(name)])),
        ...Object.fromEntries([CHIP_MODEL, SECOND].map((name) => [name, chipSummaryOf({ nights: nights, format: format })])),
    });

    //
    // the same with none to be had for either refiner model, whose nights run past
    // the chip equipment model's: without them, its newest 60 are the newest days
    // any daily row has
    //
    const withoutRefiners = (summaries) => ({ ...summaries, ...Object.fromEntries(REFINER_MODELS.map((name) => [name, null])) });

    //
    // each model's track record, by name: format 16's cases', and the chip
    // equipment model's with `nights` scored over 3 days, its copy's the same, as
    // they come with a listing of `format`
    //
    const recordsAt = (nights = 87, format = 20) => ({
        ...recordsOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerTrackOf(name, 105)])),
        ...Object.fromEntries([CHIP_MODEL, SECOND].map((name) => [name, chipTrackOf({ nights: nights, format: format })])),
    });

    //
    // the page over format 20's listing with `nights` scored over 3 days,
    // `change`d where a case says so, and each summary as `summaries` has it by
    // name: a summary, or a promise of one, for a case that holds it back. With
    // `format` 21, over format 21's, and the reports that come with it (#395)
    //
    const twenty = (props = {}, { nights = 87, format = 20, change = (listing) => listing, summaries = summariesOf(nights, format) } = {}) => {
        const listingAt = format === 21 ? format21ListingOf : format20ListingOf;

        loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

        return stored(change(listingAt({ nights: nights })), recordsAt(nights, format), props);
    };

    //
    // the span over a daily row's trend line as the page would draw it from the
    // daily models' records alone, the refiner models' and the chip equipment
    // model's no part of it: theirs are their summaries'
    //
    const dailySpan = () => trendSpan(recentDays(without(recordsOf(), 'tables-housing')), 20);

    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setOf = (name) => within(filters()).getByRole('region', { name: name });
    const rowsOf = (name) => within(setOf(name)).getAllByRole('button').map((row) => row.textContent);
    const countOf = (set, name) => Number(within(setOf(set)).getByRole('button', { name: new RegExp(`^${name} \\d+$`) })
        .querySelector('.model-filter-count').textContent);
    const filter = (name) => fireEvent.click(within(filters()).getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const offered = (name, which) => buttons(name, which).map((button) => button.textContent);
    const offIn = (name, which) => buttons(name, which).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const press = (name, which, label) => fireEvent.click(picker(name, which).getByRole('button', { name: label }));
    const holdLine = (name) => group(name).querySelector('.model-hold-line').textContent;
    const holdName = (name) => group(name).querySelector('.model-holds > .model-control-label');
    const lists = () => [...document.querySelectorAll('.model-group .model-fold-title')].map((title) => title.textContent);
    const count = () => document.querySelector('.model-count').textContent;
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const spanOf = (name) => rowOf(name).querySelector('.model-trend-span').textContent;
    const pillOf = (name) => rowOf(name).querySelector('.model-name-line > .model-pill').textContent;
    const daysOf = (name) => rowOf(name).querySelector('.model-cell-score .model-score-days');
    const sinceOf = (name) => [...rowOf(name).querySelectorAll('.model-cell-since > span')].map((line) => line.textContent.replace(/\s/g, ' '));

    //
    // a row's figure, its gap line and the line of its nights, as they read
    //
    const figuresOf = (name) => [
        rowOf(name).querySelector('.model-score-value').textContent,
        rowOf(name).querySelector('.model-gap').textContent,
        daysOf(name).textContent,
    ];

    describe('the Chip equipment moves list', () => {
        it('comes after Refiner moves and before Home values, in the filters and the lists, though the listing names it first, with the listing\'s description and its one model', async () => {
            await twenty();

            const tasks = [...setOf('What it predicts').querySelectorAll('.model-filter-name')].map((name) => name.textContent);

            expect(format20ListingOf().tasks[0].name).toBe(CHIPS);
            expect(tasks).toEqual([...BEFORE, CHIPS, ...AFTER]);
            expect(lists()).toEqual([...BEFORE, CHIPS, ...AFTER]);
            expect(group(CHIPS).querySelector('.model-group-count')).toHaveTextContent(/^1 model$/);
            expect(group(CHIPS).querySelector('.model-group-detail')).toHaveTextContent(CHIP_TASK.description);
            expect(namesIn(CHIPS)).toEqual([CHIP_MODEL]);
            expect(count()).toBe('16');
        });

        it('counts its task, and its model as a formula and as Finance, in the filters, and goes once its task or its type is unticked', async () => {
            await twenty();

            expect(countOf('What it predicts', CHIPS)).toBe(1);
            expect(rowsOf('Category')).toEqual(['Finance15', 'Weather1']);
            expect(rowsOf('Model type')).toEqual(['GNN9', 'RNN1', 'Linear regression3', 'Formula2', 'MLP1']);

            [CHIPS, 'Formula'].forEach((name) => {
                filter(name);

                expect(screen.queryByRole('region', { name: CHIPS })).toBeNull();
                expect(lists()).toEqual(OTHERS);

                filter(name);

                expect(namesIn(CHIPS)).toEqual([CHIP_MODEL]);
            });
        });

        it('offers Gain per buy call and Buy calls that made money, on the first, with no Loss, and 3 and 5 days, on 3 days, with no Combined', async () => {
            await twenty();

            expect(offered(CHIPS, 'Score')).toEqual(['Gain per buy call', 'Buy calls that made money']);
            expect(pressedIn(CHIPS, 'Score')).toEqual(['Gain per buy call']);
            expect(offered(CHIPS, 'Hold')).toEqual(['3 days', '5 days']);
            expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
            expect([...offIn(CHIPS, 'Score'), ...offIn(CHIPS, 'Hold')]).toEqual([]);
            expect(group(CHIPS).querySelector('.model-list').className).toBe('model-list');
        });

        it('says under its pickers what the hold it is on is, and after Hold how long the four are held', async () => {
            await twenty();

            expect(holdLine(CHIPS)).toBe(lineOf(3));
            expect(holdName(CHIPS)).toHaveAccessibleDescription(HELD);

            press(CHIPS, 'Hold', '5 days');

            expect(pressedIn(CHIPS, 'Hold')).toEqual(['5 days']);
            expect(holdLine(CHIPS)).toBe(lineOf(5));

            press(CHIPS, 'Hold', '3 days');

            expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
            expect(holdLine(CHIPS)).toBe(lineOf(3));
        });

        it('hands a score and a hold picked up with its task', async () => {
            const onScore = jest.fn();
            const onHold = jest.fn();
            const records = recordsAt();

            answer(format20ListingOf(), (name) => records[name]);
            await open({ onScore: onScore, onHold: onHold });

            press(CHIPS, 'Score', 'Buy calls that made money');
            press(CHIPS, 'Hold', '5 days');

            expect(onScore.mock.calls).toEqual([['chip-moves', 'call_wins']]);
            expect(onHold.mock.calls).toEqual([['chip-moves', 5]]);
        });

        it.each([
            ['Loss, which it doesn\'t have', { scores: { 'chip-moves': 'loss' } }],
            ['Combined', { holds: { 'chip-moves': 'combined' } }],
            ['a hold of days it doesn\'t have', { holds: { 'chip-moves': 20 } }],
            ['a hold of minutes', { holds: { 'chip-moves': '5m' } }],
        ])('opens on Gain per buy call and 3 days where the store keeps %s for it', async (which, props) => {
            await twenty(props);

            expect(pressedIn(CHIPS, 'Score')).toEqual(['Gain per buy call']);
            expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
            expect(holdLine(CHIPS)).toBe(lineOf(3));
        });

        it('asks for its model\'s summary and its track record, once each, whatever is picked after', async () => {
            await twenty();

            press(CHIPS, 'Hold', '5 days');
            press(CHIPS, 'Score', 'Buy calls that made money');
            filter(CHIPS);
            filter(CHIPS);

            expect(loadSummary.mock.calls).toEqual([[WEATHER_MODEL], ...REFINER_MODELS.map((name) => [name]), [CHIP_MODEL]]);
            expect(loadReport.mock.calls.filter(([name]) => name === CHIP_MODEL).map(([, kind]) => kind)).toEqual(['track-record']);
            expect(loadReport).toHaveBeenCalledTimes(15);
        });

        describe.each([0, 2])('with %i nights scored over 3 days, and none over 5', (nights) => {
            holdClockOn(noonWith(nights));

            it('grays out 5 days, says so after Hold, and stays on 3 days where 5 is kept', async () => {
                await twenty({ holds: { 'chip-moves': 5 } }, { nights: nights });

                expect(offered(CHIPS, 'Hold')).toEqual(['3 days', '5 days']);
                expect(offIn(CHIPS, 'Hold')).toEqual(['5 days']);
                expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
                expect(holdLine(CHIPS)).toBe(lineOf(3));
                expect(holdName(CHIPS)).toHaveAccessibleDescription(`${HELD} ${GRAYED}`);
            });
        });

        describe('with 12 nights scored over 3 days, and 10 over 5', () => {
            holdClockOn(noonWith(12));

            it('offers 5 days, and opens on it where it is kept', async () => {
                await twenty({ holds: { 'chip-moves': 5 } }, { nights: 12 });

                expect(offIn(CHIPS, 'Hold')).toEqual([]);
                expect(pressedIn(CHIPS, 'Hold')).toEqual(['5 days']);
                expect(holdLine(CHIPS)).toBe(lineOf(5));
                expect(holdName(CHIPS)).toHaveAccessibleDescription(HELD);
            });
        });
    });

    describe('its row', () => {
        it.each([
            ['Gain per buy call', '3 days', ['+0.98%', '▲ 0.48 pts better than every night, +0.50%', '18 buy calls in 87 nights']],
            ['Gain per buy call', '5 days', ['+1.35%', '▲ 0.62 pts better than every night, +0.73%', '18 buy calls in 85 nights']],
            ['Buy calls that made money', '3 days', ['66.7%', '▲ 4.6 pts better than every night, 62.1%', '18 buy calls in 87 nights']],
            ['Buy calls that made money', '5 days', ['61.1%', '▲ 4.6 pts better than every night, 56.5%', '18 buy calls in 85 nights']],
        ])('is on the score and the hold its list is on: %s, %s', async (score, hold, figures) => {
            await twenty();
            press(CHIPS, 'Score', score);
            press(CHIPS, 'Hold', hold);

            expect(figuresOf(CHIP_MODEL)).toEqual(figures);
            expect(spanOf(CHIP_MODEL)).toBe('Average since it started');
            expect(rowOf(CHIP_MODEL).querySelectorAll('.recharts-line')).toHaveLength(2);
            expect(pillOf(CHIP_MODEL)).toBe('Live');
        });

        it('has its description, its type\'s badge and its category\'s, no bell, a link to tonight\'s call, and when it went live, with no version named, over that it never trains', async () => {
            await twenty();

            expect(rowOf(CHIP_MODEL).querySelector('.model-description')).toHaveTextContent(chipModelOf().description);
            expect(sinceOf(CHIP_MODEL)).toEqual(['Live since Tue Dec 29', 'a formula: it never trains']);
            expect(rowOf(CHIP_MODEL).querySelector('.model-pill-type')).toHaveTextContent(/^Formula$/);
            expect(rowOf(CHIP_MODEL).querySelector('.model-pill-category')).toHaveTextContent(/^Finance$/);
            expect(rowOf(CHIP_MODEL).querySelector('.model-bell')).toBeNull();
            expect(within(rowOf(CHIP_MODEL)).getByRole('link', { name: 'See tonight’s call ›' })).toHaveAttribute('href', `/model/${CHIP_MODEL}#calls`);
        });

        it('is before a second model\'s or after it by their scores on the hold picked', async () => {
            //
            // the copy did worse over 3 days, and better over 5
            //
            const { holds } = chipModelOf();
            const gaining = (key, gain) => ({ ...holds[key], score: { ...holds[key].score, call_gain: gain } });

            await twenty({}, { change: withSecond({ holds: { '3d': gaining('3d', 0.0021), '5d': gaining('5d', 0.0202) } }) });

            expect(namesIn(CHIPS)).toEqual([CHIP_MODEL, SECOND]);

            press(CHIPS, 'Hold', '5 days');

            expect(namesIn(CHIPS)).toEqual([SECOND, CHIP_MODEL]);
        });

        it('holds a bar in its trend line\'s place, and its buy calls\', until its summary lands, whose nights then join the days every daily row shares, the same on both holds', async () => {
            const late = deferred();

            await twenty({}, { summaries: { ...withoutRefiners(summariesOf()), [CHIP_MODEL]: late.promise } });

            expect(rowOf(CHIP_MODEL).querySelector('.model-trend-pending')).not.toBeNull();
            expect(daysOf(CHIP_MODEL).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(rowOf(CHIP_MODEL).querySelector('.model-score-value')).toHaveTextContent(/^\+0\.98%$/);
            expect(spanOf('tables-gnn')).toBe(dailySpan());

            await act(async () => late.resolve(chipSummaryOf()));

            ['3 days', '5 days'].forEach((hold) => {
                press(CHIPS, 'Hold', hold);

                expect(rowOf(CHIP_MODEL).querySelector('.model-trend-pending')).toBeNull();
                expect(rowOf(CHIP_MODEL).querySelectorAll('.recharts-line')).toHaveLength(2);
                expect(daysOf(CHIP_MODEL)).toHaveTextContent(/^18 buy calls in 8[57] nights$/);
                expect(spanOf('tables-gnn')).toBe('20-day average, Feb 5 – May 3');
            });
        });

        it('has a dash for its trend line where its summary could not be had, rather than its track record\'s, whose nights join no other row\'s days', async () => {
            await twenty({}, { summaries: { ...withoutRefiners(summariesOf()), [CHIP_MODEL]: null } });

            expect(rowOf(CHIP_MODEL).querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(figuresOf(CHIP_MODEL)).toEqual(['+0.98%', '▲ 0.48 pts better than every night, +0.50%', '87 nights so far']);
            expect(spanOf('tables-gnn')).toBe(dailySpan());
        });

        describe.each([
            [0, '3 days', 'First result on Mon, Jan 4', 'No night scored yet', 'New'],
            [2, '3 days', 'No buy call scored yet, in 2 nights', 'No buy call scored yet', 'New · day 2 of 20'],
            [12, '3 days', 'No buy call scored yet, in 12 nights', 'No buy call scored yet', 'New · day 12 of 20'],
            [12, '5 days', 'No buy call scored yet, in 10 nights', 'No buy call scored yet', 'New · day 12 of 20'],
        ])('before a buy call has a result: %i nights scored over 3 days, on %s', (nights, hold, line, why, status) => {
            holdClockOn(noonWith(nights));

            it('has a dash for its figure and its trend line, with no gap, says why, and counts the 3-day hold\'s nights in its status', async () => {
                await twenty({}, { nights: nights });
                press(CHIPS, 'Hold', hold);

                expect(pressedIn(CHIPS, 'Hold')).toEqual([hold]);
                expect(figuresOf(CHIP_MODEL)).toEqual(['–', '', line]);
                expect(rowOf(CHIP_MODEL).querySelector('.model-trend-none')).toHaveAttribute('title', why);
                expect(pillOf(CHIP_MODEL)).toBe(status);

                filter('New');

                expect(screen.queryByRole('region', { name: CHIPS })).toBeNull();
            });
        });
    });

    describe('ticked to compare', () => {
        const ALONE = 'No other model predicts chip equipment moves, so there’s nothing to compare it with.';
        const ELSE = 'Predicts something else, so it can’t be compared with the ticked models';

        const compared = () => screen.queryByRole('heading', { name: /^Comparing / });
        const comparison = () => screen.getByRole('region', { name: 'Comparison' });
        const chartLabel = () => comparison().querySelector('.model-chart').getAttribute('aria-label');

        //
        // the models its legend names, each with the hold it names, before their
        // baselines
        //
        const legend = () => within(within(comparison()).getByRole('list', { name: 'Legend' })).getAllByRole('listitem')
            .map((item) => item.textContent)
            .slice(0, 2);
        const onHold = (names, hold) => names.map((name) => (hold === '3 days' ? name : `${name}, ${hold.replace(' days', '-day')} hold`));
        const whyNot = async (name) => {
            await userEvent.hover(box(name).parentElement);

            return (await screen.findByRole('tooltip')).textContent;
        };

        it('can\'t be ticked while it is the only model of its task: its box is off and says why, with none ticked or one', async () => {
            await twenty();

            expect(box(CHIP_MODEL)).toBeDisabled();
            expect(await whyNot(CHIP_MODEL)).toBe(ALONE);

            fireEvent.click(box('tables-gnn'));

            expect(box('tables-gnn')).toBeChecked();
            expect(box(CHIP_MODEL)).toBeDisabled();
            expect(box(CHIP_MODEL)).not.toBeChecked();
        });

        it('can\'t be ticked by an address either while it is the only one, which keeps the rest of what it names', async () => {
            const { models, tasks } = format20ListingOf();

            expect(linkedCompare(`?compare=${CHIP_MODEL},tables-gnn`, models, tasks)).toEqual([{ name: 'tables-gnn', slot: 0 }]);

            at(`/model?compare=${CHIP_MODEL}`);
            await twenty();

            expect(box(CHIP_MODEL)).not.toBeChecked();
            expect(compared()).toBeNull();
            expect(window.location.search).toBe('');
        });

        it.each([
            ['Gain per buy call', '3 days'],
            ['Gain per buy call', '5 days'],
            ['Buy calls that made money', '3 days'],
            ['Buy calls that made money', '5 days'],
        ])('compares two models of the task once both are ticked, on the score and the hold their list is on, averaging every scored night: %s, %s', async (score, hold) => {
            await twenty({}, { change: withSecond() });
            press(CHIPS, 'Score', score);
            press(CHIPS, 'Hold', hold);

            expect(box(CHIP_MODEL)).toBeEnabled();
            expect(box(SECOND)).toBeEnabled();

            fireEvent.click(box(CHIP_MODEL));

            expect(screen.getByText(`Tick one or two more ${CHIPS} models to compare them with ${CHIP_MODEL}.`)).toHaveClass('model-hint');

            fireEvent.click(box(SECOND));

            expect(compared()).toHaveTextContent(new RegExp(`^Comparing ${CHIP_MODEL} and ${SECOND}$`));
            expect(chartLabel()).toMatch(new RegExp(`^${score}, averages of every scored night so far `));
            expect(legend()).toEqual(onHold([CHIP_MODEL, SECOND], hold));
            expect(window.location.search).toBe(`?compare=${CHIP_MODEL},${SECOND}`);
        });

        it.each([[3, '3 days'], [5, '5 days']])('opens on the two an address compares, in its order, where the store keeps %i for their list', async (kept, hold) => {
            at(`/model?compare=${SECOND},${CHIP_MODEL}`);
            await twenty({ holds: { 'chip-moves': kept } }, { change: withSecond() });

            expect(compared()).toHaveTextContent(new RegExp(`^Comparing ${SECOND} and ${CHIP_MODEL}$`));
            expect(box(CHIP_MODEL)).toBeChecked();
            expect(box(SECOND)).toBeChecked();
            expect(legend()).toEqual(onHold([SECOND, CHIP_MODEL], hold));
            expect(window.location.search).toBe(`?compare=${SECOND},${CHIP_MODEL}`);
        });

        it('follows its list\'s hold as another is picked, naming 5 days in the legend and leaving 3 days unnamed', async () => {
            at(`/model?compare=${CHIP_MODEL},${SECOND}`);
            await twenty({}, { change: withSecond() });

            ['5 days', '3 days'].forEach((hold) => {
                press(CHIPS, 'Hold', hold);

                expect(legend()).toEqual(onHold([CHIP_MODEL, SECOND], hold));
            });
        });

        it('opens on 20 days where the store keeps it for their list, from format 21, naming it in the legend, and follows the list to the others and back (#395)', async () => {
            at(`/model?compare=${CHIP_MODEL},${SECOND}`);
            await twenty({ holds: { 'chip-moves': 20 } }, { format: 21, change: withSecond() });

            expect(compared()).toHaveTextContent(new RegExp(`^Comparing ${CHIP_MODEL} and ${SECOND}$`));
            expect(chartLabel()).toMatch(/^Gain per buy call, averages of every scored night so far /);
            expect(legend()).toEqual([`${CHIP_MODEL}, 20-day hold`, `${SECOND}, 20-day hold`]);

            ['5 days', '3 days', '20 days'].forEach((hold) => {
                press(CHIPS, 'Hold', hold);

                expect(legend()).toEqual(onHold([CHIP_MODEL, SECOND], hold));
            });
        });

        it('lets no other task\'s model be ticked beside one, even with their lists on the score those are compared with each other on', async () => {
            const shared = { 'next-day-move': 'top10_gain', 'option-pairs': 'top10_gain', 'option-picks': 'top10_gain' };

            await twenty({ scores: shared }, { change: withSecond() });
            fireEvent.click(box(CHIP_MODEL));

            const enabled = screen.getAllByRole('checkbox', { name: /^Compare / }).filter((each) => !each.disabled);

            //
            // its copy has the same scores, so the two are in the order of their
            // names
            //
            expect(enabled).toEqual([box(SECOND), box(CHIP_MODEL)]);
            expect(await whyNot('tables-gnn')).toBe(ELSE);
        });

        it('can\'t be ticked beside another task\'s model either, though a second model of its own is listed', async () => {
            await twenty({ scores: { 'next-day-move': 'top10_gain' } }, { change: withSecond() });
            fireEvent.click(box('tables-gnn'));

            expect(box(CHIP_MODEL)).toBeDisabled();
            expect(box(SECOND)).toBeDisabled();
            expect(await whyNot(CHIP_MODEL)).toBe(ELSE);
        });

        it('reads an address naming one beside another task\'s model as what it can compare', () => {
            const { models, tasks } = withSecond()(format20ListingOf());
            const named = (search) => linkedCompare(search, models, tasks).map((each) => each.name);

            expect(named(`?compare=${CHIP_MODEL},tables-gnn,${SECOND}`)).toEqual([CHIP_MODEL, SECOND]);
            expect(named(`?compare=tables-gnn,${CHIP_MODEL},pt-gnn`)).toEqual(['tables-gnn', 'pt-gnn']);
        });
    });

    describe('every other list', () => {
        const LISTS = ['5-minute moves', 'Stock moves', 'Option pairs', 'Option picks', 'Home values'];
        const holdsIn = () => LISTS.map((name) => pressedIn(name, 'Hold').join());
        const OWN = ['5 minutes', '1 day', '20 days', '1 day', '1 month'];

        //
        // a list as it is drawn, but for the two kinds of id no reader sees -- see
        // format 13's "every other list"
        //
        const drawn = () => OTHERS.map((name) => group(name).outerHTML
            .replace(/model-group-\d+/g, 'model-group')
            .replace(/recharts\d+-clip/g, 'recharts-clip'));

        it.each([
            ['as it opens', {}],
            ['on other scores and holds', {
                scores: { 'next-5-minutes': 'auc_up', 'next-day-move': 'top10_gain', 'option-pairs': 'loss', 'option-picks': 'top10_wins' },
                holds: { 'next-5-minutes': '15m', 'next-day-move': 5, 'option-pairs': 30, 'home-values': '3m' },
            }],
        ])('is drawn as a format 16 listing draws it, its pickers and all, %s', async (which, props) => {
            //
            // the chip equipment model's summary is held back: its nights would
            // join the days every daily row's trend line is drawn on
            //
            const summaries = { ...summariesOf(), [CHIP_MODEL]: new Promise(() => {}) };

            loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

            const first = await stored(format16ListingOf(), recordsAt(), props);
            const before = drawn();

            first.unmount();
            await twenty(props, { summaries: summaries });

            expect(drawn()).toEqual(before);
        });

        it('offers the holds it did, never 3 days, and keeps its own as the new list\'s is picked', async () => {
            await twenty();

            expect(LISTS.map((name) => offered(name, 'Hold'))).toEqual([
                ['5 minutes', '15 minutes', '30 minutes'],
                ['1 day', '5 days', '20 days', 'Combined'],
                ['20 days', '30 days'],
                ['1 day', '5 days', '20 days'],
                ['1 month', '3 months', '12 months'],
            ]);
            ['Refiner moves', 'Alert counts'].forEach((name) => {
                expect(within(group(name)).queryByRole('group', { name: 'Hold' })).toBeNull();
            });
            expect(holdsIn()).toEqual(OWN);

            press(CHIPS, 'Hold', '5 days');

            expect(holdsIn()).toEqual(OWN);
        });

        it('opens on its own first hold where the store keeps 3 days for it', async () => {
            await twenty({ holds: { 'next-5-minutes': 3, 'next-day-move': 3, 'option-pairs': 3, 'option-picks': 3, 'home-values': 3 } });

            expect(holdsIn()).toEqual(OWN);
        });

        it('is drawn from a format 21 listing as from a format 20 one, its pickers and all, with the new list on 20 days or not (#395)', async () => {
            //
            // with no refiner model's summary, so the newest days on the axis every
            // daily row's trend line is drawn on are the chip equipment model's
            // nights, the newest 17 of which have no 20-day result
            //
            const first = await twenty({}, { summaries: withoutRefiners(summariesOf()) });
            const before = drawn();

            first.unmount();
            await twenty({}, { format: 21, summaries: withoutRefiners(summariesOf(87, 21)) });

            expect(drawn()).toEqual(before);

            press(CHIPS, 'Hold', '20 days');

            expect(pressedIn(CHIPS, 'Hold')).toEqual(['20 days']);
            expect(drawn()).toEqual(before);
        });
    });

    describe('a format 21 listing, which gives it a hold of 20 days too (#395)', () => {
        const HOLDS = ['3 days', '5 days', '20 days'];

        //
        // the page over it, and the store keeping 20 days for its list
        //
        const twentyOne = (props = {}, given = {}) => twenty(props, { ...given, format: 21 });
        const KEPT = { holds: { 'chip-moves': 20 } };

        it('offers 20 days after 3 and 5, opens on 3 days as it did, and says what 20 days is once it is picked', async () => {
            await twentyOne();

            expect(group(CHIPS).querySelector('.model-group-detail')).toHaveTextContent(CHIP_TASK_21.description);
            expect(offered(CHIPS, 'Score')).toEqual(['Gain per buy call', 'Buy calls that made money']);
            expect(offered(CHIPS, 'Hold')).toEqual(HOLDS);
            expect(offIn(CHIPS, 'Hold')).toEqual([]);
            expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
            expect(holdLine(CHIPS)).toBe(lineOf(3));

            press(CHIPS, 'Hold', '20 days');

            expect(pressedIn(CHIPS, 'Hold')).toEqual(['20 days']);
            expect(holdLine(CHIPS)).toBe(lineOf(20));
            expect(holdName(CHIPS)).toHaveAccessibleDescription(HELD);
        });

        it.each([
            ['Gain per buy call', 'call_gain', ['+3.31%', '▲ 1.89 pts better than every night, +1.42%', '14 buy calls in 70 nights']],
            ['Buy calls that made money', 'call_wins', ['78.6%', '▲ 11.4 pts better than every night, 67.1%', '14 buy calls in 70 nights']],
        ])('opens on 20 days where the store keeps it, its row\'s figures, nights and trend line on it: %s', async (label, score, figures) => {
            await twentyOne({ ...KEPT, scores: { 'chip-moves': score } });

            expect(pressedIn(CHIPS, 'Hold')).toEqual(['20 days']);
            expect(figuresOf(CHIP_MODEL)).toEqual(figures);
            expect(spanOf(CHIP_MODEL)).toBe('Average since it started');
            expect(within(rowOf(CHIP_MODEL)).getByRole('img', { name: `${CHIP_MODEL}'s ${label}, 20-day hold, average since it started` })
                .querySelectorAll('.recharts-line')).toHaveLength(2);
            expect(pillOf(CHIP_MODEL)).toBe('Live');
        });

        it('sorts its models by their scores on 20 days once it is picked', async () => {
            //
            // the copy did worse over 3 days and over 5, and better over 20
            //
            const { holds } = chipModelOf({ format: 21 });
            const gaining = (key, gain) => ({ ...holds[key], score: { ...holds[key].score, call_gain: gain } });

            await twentyOne({}, { change: withSecond({ holds: { '3d': gaining('3d', 0.0021), '5d': gaining('5d', 0.0102), '20d': gaining('20d', 0.0402) } }) });

            ['3 days', '5 days'].forEach((hold) => {
                press(CHIPS, 'Hold', hold);

                expect(namesIn(CHIPS)).toEqual([CHIP_MODEL, SECOND]);
            });

            press(CHIPS, 'Hold', '20 days');

            expect(namesIn(CHIPS)).toEqual([SECOND, CHIP_MODEL]);
        });

        it('says nothing of its call options, on any hold', async () => {
            await twentyOne();

            HOLDS.forEach((hold) => {
                press(CHIPS, 'Hold', hold);

                //
                // its text, its titles and its labels, but for the choices of
                // its pickers' menus, which html calls options
                //
                expect(group(CHIPS).outerHTML.replace(/<\/?option\b/g, '')).not.toMatch(/option/i);
            });
        });

        it('offers the two holds of a listing that is still format 20\'s, though its reports have the third', async () => {
            await twentyOne(KEPT, { change: () => format20ListingOf() });

            expect(offered(CHIPS, 'Hold')).toEqual(['3 days', '5 days']);
            expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
            expect(figuresOf(CHIP_MODEL)).toEqual(['+0.98%', '▲ 0.48 pts better than every night, +0.50%', '18 buy calls in 87 nights']);
        });

        describe.each([
            [0, ['5 days', '20 days']],
            [2, ['5 days', '20 days']],
            [12, ['20 days']],
        ])('with %i nights scored over 3 days, and none over 20', (nights, off) => {
            holdClockOn(noonWith(nights));

            it(`grays out ${off.join(' and ')}, says so after Hold, and stays on 3 days where 20 is kept`, async () => {
                await twentyOne(KEPT, { nights: nights });

                expect(offered(CHIPS, 'Hold')).toEqual(HOLDS);
                expect(offIn(CHIPS, 'Hold')).toEqual(off);
                expect(pressedIn(CHIPS, 'Hold')).toEqual(['3 days']);
                expect(holdLine(CHIPS)).toBe(lineOf(3));
                expect(holdName(CHIPS)).toHaveAccessibleDescription(`${HELD} ${GRAYED}`);
            });
        });

        describe.each([
            [18, '1 night', ['–', '', 'No buy call scored yet, in 18 nights'], 'New · day 18 of 20'],
            [27, '10 nights', ['+2.00%', '▲ 0.63 pts better than every night, +1.37%', '4 buy calls in 27 nights'], 'Live'],
        ])('with %i nights scored over 3 days, and %s over 20 with no buy call', (nights, over, onThree, status) => {
            holdClockOn(noonWith(nights));

            it('offers 20 days and opens on it where it is kept, its row saying that no buy call is scored on it yet, whatever it has on 3 days', async () => {
                await twentyOne(KEPT, { nights: nights });

                expect(offIn(CHIPS, 'Hold')).toEqual([]);
                expect(pressedIn(CHIPS, 'Hold')).toEqual(['20 days']);
                expect(holdName(CHIPS)).toHaveAccessibleDescription(HELD);
                expect(figuresOf(CHIP_MODEL)).toEqual(['–', '', `No buy call scored yet, in ${over}`]);
                expect(rowOf(CHIP_MODEL).querySelector('.model-trend-none')).toHaveAttribute('title', 'No buy call scored yet');
                expect(pillOf(CHIP_MODEL)).toBe(status);

                press(CHIPS, 'Hold', '3 days');

                expect(figuresOf(CHIP_MODEL)).toEqual(onThree);
            });
        });
    });
});

describe('a format 22 listing: the VIX moves list, on its holds of 5 days and 20 (#398)', () => {
    //
    // noon on the day `nights` of the three models' nights have a 5-day result: Tue Jan
    // 5, 2027 with none, Wed Jan 13 with 2, Thu Jan 28 with 12, none of them over 20
    // days, Thu Feb 4 with 17, 2 of them over 20, and Sat May 8 with 81, and 67
    //
    const noonWith = (nights) => {
        const [year, month, day] = vixToday(nights).split('-').map(Number);

        return new Date(year, month - 1, day, 12);
    };

    holdClockOn(noonWith(81));

    const VIX = 'VIX moves';
    const WEATHER_MODEL = 'linear-flood-alerts';
    const BEFORE = ['5-minute moves', 'Stock moves', 'Option pairs', 'Option picks', 'Refiner moves', 'Chip equipment moves'];
    const AFTER = ['Home values', 'Alert counts'];
    const OTHERS = [...BEFORE, ...AFTER];
    const KEPT = { holds: { 'vix-moves': 20 } };

    const HELD = 'How far ahead each call looks.';
    const GRAYED = 'A hold is grayed out until its first results come in.';
    const lineOf = (days) => `${days}-day hold: whether the VIX closes higher ${days} trading days later than it closed that day. Scored that night.`;

    //
    // the summaries and the track records the page asks for, by name, those of the three
    // with `nights` scored, and every other model's as a format 21 listing's cases have
    // them
    //
    const summariesOf = (nights = 81) => ({
        [WEATHER_MODEL]: weatherSummaryOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerSummaryOf(name)])),
        [CHIP_MODEL]: chipSummaryOf({ format: 21 }),
        ...Object.fromEntries(VIX_MODELS.map((name) => [name, vixSummaryOf({ name: name, nights: nights })])),
    });
    const recordsAt = (nights = 81) => ({
        ...recordsOf(),
        ...Object.fromEntries(REFINER_MODELS.map((name) => [name, refinerTrackOf(name, 105)])),
        [CHIP_MODEL]: chipTrackOf({ format: 21 }),
        ...Object.fromEntries(VIX_MODELS.map((name) => [name, vixTrackOf({ name: name, nights: nights })])),
    });

    //
    // the page over format 22's listing with `nights` scored, `change`d where a case
    // says so, and each summary as `summaries` has it by name: a summary, or a promise
    // of one, for a case that holds it back
    //
    const twentyTwo = (props = {}, { nights = 81, change = (listing) => listing, summaries = summariesOf(nights) } = {}) => {
        loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

        return stored(change(format22ListingOf({ nights: nights })), recordsAt(nights), props);
    };

    const filters = () => screen.getByRole('complementary', { name: 'Filters' });
    const setOf = (name) => within(filters()).getByRole('region', { name: name });
    const rowsOf = (name) => within(setOf(name)).getAllByRole('button').map((row) => row.textContent);
    const filter = (name) => fireEvent.click(within(filters()).getByRole('button', { name: new RegExp(`^${name} \\d+$`) }));
    const picker = (name, which) => within(within(group(name)).getByRole('group', { name: which }));
    const buttons = (name, which) => picker(name, which).getAllByRole('button');
    const offered = (name, which) => buttons(name, which).map((button) => button.textContent);
    const offIn = (name, which) => buttons(name, which).filter((button) => button.disabled).map((button) => button.textContent);
    const pressedIn = (name, which) => buttons(name, which).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const press = (name, which, label) => fireEvent.click(picker(name, which).getByRole('button', { name: label }));
    const holdLine = () => group(VIX).querySelector('.model-hold-line').textContent;
    const holdName = () => group(VIX).querySelector('.model-holds > .model-control-label');
    const lists = () => [...document.querySelectorAll('.model-group .model-fold-title')].map((title) => title.textContent);
    const rowOf = (name) => screen.getByRole('link', { name: name }).closest('.model-row');
    const daysOf = (name) => rowOf(name).querySelector('.model-cell-score .model-score-days');
    const pillOf = (name) => rowOf(name).querySelector('.model-name-line > .model-pill').textContent;

    //
    // a row's figure, the line of its nights or its calls, and its line against the
    // baseline
    //
    const figuresOf = (name) => [
        rowOf(name).querySelector('.model-score-value').textContent,
        daysOf(name).textContent,
        rowOf(name).querySelector('.model-gap').textContent,
    ];

    describe('the VIX moves list', () => {
        it('comes after Chip equipment moves and before Home values, in the filters and the lists, with the listing\'s description and its three models', async () => {
            await twentyTwo();

            const tasks = [...setOf('What it predicts').querySelectorAll('.model-filter-name')].map((name) => name.textContent);

            expect(tasks).toEqual([...BEFORE, VIX, ...AFTER]);
            expect(lists()).toEqual([...BEFORE, VIX, ...AFTER]);
            expect(group(VIX).querySelector('.model-group-count')).toHaveTextContent(/^3 models$/);
            expect(group(VIX).querySelector('.model-group-detail')).toHaveTextContent(VIX_TASK.description);
            expect(document.querySelector('.model-count')).toHaveTextContent(/^19$/);
        });

        it('counts its models in the filters, by task, type and category, and goes with its task, or one row with its type', async () => {
            await twentyTwo();

            expect(rowsOf('What it predicts')).toContain('VIX moves3');
            expect(rowsOf('Category')).toEqual(['Finance18', 'Weather1']);
            expect(rowsOf('Model type')).toEqual(['GNN9', 'RNN1', 'Linear regression3', 'Formula3', 'MLP2', 'Boosted trees1']);

            filter(VIX);

            expect(screen.queryByRole('region', { name: VIX })).toBeNull();
            expect(lists()).toEqual(OTHERS);

            filter(VIX);
            filter('Boosted trees');

            expect(namesIn(VIX)).toEqual([MLP_VIX, FORMULA_VIX]);
        });

        it('keeps the listing\'s order, whatever each one\'s score on the hold picked, as each is over that model\'s own calls', async () => {
            const { unmount } = await twentyTwo();

            ['5 days', '20 days'].forEach((hold) => {
                press(VIX, 'Hold', hold);

                expect(namesIn(VIX)).toEqual(VIX_MODELS);
            });
            unmount();

            await twentyTwo({}, { change: (listing) => ({ ...listing, models: listing.models.slice().reverse() }) });

            expect(namesIn(VIX)).toEqual(VIX_MODELS.slice().reverse());
        });

        it('offers Up/down accuracy alone, and 5 and 20 days, on 5 days, with no Combined, its rows laid out as on any score but Loss', async () => {
            await twentyTwo();

            expect(offered(VIX, 'Score')).toEqual(['Up/down accuracy']);
            expect(pressedIn(VIX, 'Score')).toEqual(['Up/down accuracy']);
            expect(offered(VIX, 'Hold')).toEqual(['5 days', '20 days']);
            expect(pressedIn(VIX, 'Hold')).toEqual(['5 days']);
            expect([...offIn(VIX, 'Score'), ...offIn(VIX, 'Hold')]).toEqual([]);
            expect(group(VIX).querySelector('.model-list').className).toBe('model-list');
        });

        it('says under its pickers what the hold it is on is, and after Hold how far ahead each call looks', async () => {
            await twentyTwo();

            expect(holdLine()).toBe(lineOf(5));
            expect(holdName()).toHaveAccessibleDescription(HELD);

            press(VIX, 'Hold', '20 days');

            expect(pressedIn(VIX, 'Hold')).toEqual(['20 days']);
            expect(holdLine()).toBe(lineOf(20));

            press(VIX, 'Hold', '5 days');

            expect(holdLine()).toBe(lineOf(5));
        });

        it('hands a hold picked up with its task', async () => {
            const onHold = jest.fn();
            const records = recordsAt();

            answer(format22ListingOf(), (name) => records[name]);
            await open({ onHold: onHold });

            press(VIX, 'Hold', '20 days');

            expect(onHold.mock.calls).toEqual([['vix-moves', 20]]);
        });

        it('opens on the hold the store keeps for it', async () => {
            await twentyTwo(KEPT);

            expect(pressedIn(VIX, 'Hold')).toEqual(['20 days']);
            expect(holdLine()).toBe(lineOf(20));
        });

        it.each([
            ['Loss, which it doesn\'t have', { scores: { 'vix-moves': 'loss' } }],
            ['Combined', { holds: { 'vix-moves': 'combined' } }],
            ['1 day', { holds: { 'vix-moves': 1 } }],
            ['3 days', { holds: { 'vix-moves': 3 } }],
            ['a hold of minutes', { holds: { 'vix-moves': '5m' } }],
        ])('opens on Up/down accuracy and 5 days where the store keeps %s for it', async (which, props) => {
            await twentyTwo(props);

            expect(pressedIn(VIX, 'Score')).toEqual(['Up/down accuracy']);
            expect(pressedIn(VIX, 'Hold')).toEqual(['5 days']);
            expect(holdLine()).toBe(lineOf(5));
        });

        it('asks for each one\'s summary and its track record, once each, whatever is picked after', async () => {
            await twentyTwo();

            press(VIX, 'Hold', '20 days');
            filter(VIX);
            filter(VIX);

            expect(loadSummary.mock.calls.map(([name]) => name)).toEqual([WEATHER_MODEL, ...REFINER_MODELS, CHIP_MODEL, ...VIX_MODELS]);
            VIX_MODELS.forEach((name) => {
                expect(loadReport.mock.calls.filter(([asked]) => asked === name).map(([, kind]) => kind)).toEqual(['track-record']);
            });
        });

        describe.each([0, 2, 12])('with %i nights scored over 5 days, and none over 20', (nights) => {
            holdClockOn(noonWith(nights));

            it('grays out 20 days, says so after Hold, and stays on 5 days where 20 is kept', async () => {
                await twentyTwo(KEPT, { nights: nights });

                expect(offered(VIX, 'Hold')).toEqual(['5 days', '20 days']);
                expect(offIn(VIX, 'Hold')).toEqual(['20 days']);
                expect(pressedIn(VIX, 'Hold')).toEqual(['5 days']);
                expect(holdLine()).toBe(lineOf(5));
                expect(holdName()).toHaveAccessibleDescription(`${HELD} ${GRAYED}`);
            });
        });

        describe('with 17 nights scored over 5 days, and 2 over 20', () => {
            holdClockOn(noonWith(17));

            it('offers 20 days, and opens on it where it is kept, the formula in a stage of its own on each hold', async () => {
                await twentyTwo(KEPT, { nights: 17 });

                expect(offIn(VIX, 'Hold')).toEqual([]);
                expect(pressedIn(VIX, 'Hold')).toEqual(['20 days']);
                expect(holdName()).toHaveAccessibleDescription(HELD);
                expect(figuresOf(FORMULA_VIX)).toEqual(['–', '0 of 2 nights', 'No call scored yet']);

                press(VIX, 'Hold', '5 days');

                expect(figuresOf(FORMULA_VIX).slice(0, 2)).toEqual(['100.0%', '1 call in 17 nights']);
            });
        });
    });

    describe('its rows', () => {
        it.each([
            ['5 days', [
                ['60.5%', '81 nights so far', '▲ 2.5 pts better than baseline, 58.0%'],
                ['59.3%', '81 nights so far', '▲ 1.2 pts better than baseline, 58.0%'],
                ['66.7%', '9 calls in 81 nights', '▲ 11.1 pts better than baseline, 55.6%'],
            ]],
            ['20 days', [
                ['61.2%', '67 nights so far', '▲ 3.0 pts better than baseline, 58.2%'],
                ['59.7%', '67 nights so far', '▲ 1.5 pts better than baseline, 58.2%'],
                ['71.4%', '7 calls in 67 nights', '▲ 14.3 pts better than baseline, 57.1%'],
            ]],
        ])('are on the hold the list is on, %s, each with its trend line since it started', async (hold, figures) => {
            await twentyTwo();
            press(VIX, 'Hold', hold);

            expect(VIX_MODELS.map(figuresOf)).toEqual(figures);
            VIX_MODELS.forEach((name) => {
                expect(rowOf(name).querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);
                expect(rowOf(name).querySelectorAll('.recharts-line')).toHaveLength(2);
                expect(pillOf(name)).toBe('Live');
            });
        });

        it('have the listing\'s descriptions, no bell, for a reader who holds alarms too, and a link to tonight\'s call', async () => {
            listSubscriptions.mockResolvedValue(VIX_MODELS.map((name) => ({ model: name, alarm: 'live', since: '2027-04-18T12:00:00Z', terms: '2026-10' })));
            await twentyTwo();

            VIX_MODELS.forEach((name) => {
                expect(rowOf(name).querySelector('.model-description')).toHaveTextContent(vixModelOf({ name: name }).description);
                expect(rowOf(name).querySelector('.model-bell')).toBeNull();
                expect(document.querySelector(`a[href="/model/${name}/alarm"]`)).toBeNull();
                expect(within(rowOf(name)).getByRole('link', { name: 'See tonight’s call ›' })).toHaveAttribute('href', `/model/${name}#calls`);
            });
        });

        it('hold a bar in a trend line\'s place, and in the formula\'s calls\', until the summary lands', async () => {
            const late = deferred();

            await twentyTwo({}, { summaries: { ...summariesOf(), [FORMULA_VIX]: late.promise } });

            expect(rowOf(FORMULA_VIX).querySelector('.model-trend-pending')).not.toBeNull();
            expect(daysOf(FORMULA_VIX).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(rowOf(TREES_VIX).querySelector('.model-trend-pending')).toBeNull();

            await act(async () => late.resolve(vixSummaryOf({ name: FORMULA_VIX })));

            expect(rowOf(FORMULA_VIX).querySelector('.model-trend-pending')).toBeNull();
            expect(daysOf(FORMULA_VIX)).toHaveTextContent(/^9 calls in 81 nights$/);
        });

        it('have a dash for a trend line whose summary could not be had, rather than their track record\'s', async () => {
            await twentyTwo({}, { summaries: { ...summariesOf(), [TREES_VIX]: null } });

            expect(rowOf(TREES_VIX).querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(figuresOf(TREES_VIX)).toEqual(['60.5%', '81 nights so far', '▲ 2.5 pts better than baseline, 58.0%']);
        });

        describe('with 12 nights scored, and no call of the formula\'s among them', () => {
            holdClockOn(noonWith(12));

            it('say so of the formula, score the other two, and count every one\'s nights in its status', async () => {
                await twentyTwo({}, { nights: 12 });

                expect(VIX_MODELS.map(figuresOf)).toEqual([
                    ['50.0%', '12 nights so far', '▼ 8.3 pts worse than baseline, 58.3%'],
                    ['66.7%', '12 nights so far', '▲ 8.3 pts better than baseline, 58.3%'],
                    ['–', '0 of 12 nights', 'No call scored yet'],
                ]);
                expect(VIX_MODELS.map(pillOf)).toEqual(['New · day 12 of 20', 'New · day 12 of 20', 'New · day 12 of 20']);

                filter('New');

                expect(screen.queryByRole('region', { name: VIX })).toBeNull();
            });
        });

        describe('the morning after their first night', () => {
            holdClockOn(noonWith(0));

            it('say when their first result comes in, with no line against the baseline', async () => {
                await twentyTwo({}, { nights: 0 });

                VIX_MODELS.forEach((name) => {
                    expect(figuresOf(name)).toEqual(['–', 'Its first result comes in on Mon, Jan 11.', '']);
                    expect(rowOf(name).querySelector('.model-trend-none')).toHaveAttribute('title', 'No night scored yet');
                    expect(pillOf(name)).toBe('New');
                });
            });
        });
    });

    describe('ticked to compare', () => {
        const ALL = `?compare=${VIX_MODELS.join(',')}`;
        const comparison = () => screen.getByRole('region', { name: 'Comparison' });
        const said = () => comparison().querySelector('.model-card-sub').textContent;
        const legend = () => within(within(comparison()).getByRole('list', { name: 'Legend' })).getAllByRole('listitem').map((item) => item.textContent);
        const past = () => [...within(comparison()).getByRole('table', { name: 'On past years' }).rows]
            .map((row) => [...row.cells].map((cell) => cell.textContent));

        it('compares two once both are ticked, on every scored night, and all three on the nights when all made a call', async () => {
            await twentyTwo();

            fireEvent.click(box(TREES_VIX));

            expect(screen.getByText(`Tick one or two more ${VIX} models to compare them with ${TREES_VIX}.`)).toHaveClass('model-hint');

            fireEvent.click(box(MLP_VIX));

            expect(within(comparison()).getByRole('heading', { name: 'Comparing trees-vix and mlp-vix' })).toBeInTheDocument();
            expect(said()).toMatch(/^VIX moves, on the 81 nights when both made a call\. /);
            expect(past()[0]).toEqual(['', '5 days, 7,776 nights', '20 days, 7,761 nights']);

            fireEvent.click(box(FORMULA_VIX));

            expect(within(comparison()).getByRole('heading', { name: 'Comparing trees-vix, mlp-vix and formula-vix' })).toBeInTheDocument();
            expect(said()).toMatch(/^VIX moves, on the 9 nights when all three made a call\. /);
            expect(past()).toEqual([
                ['', '5 days, 899 nights', '20 days, 898 nights'],
                [TREES_VIX, '67.4%', '67.0%'],
                [MLP_VIX, '68.2%', '68.0%'],
                [FORMULA_VIX, '68.6%', '73.8%'],
                ['Baseline', '63.5%', '63.0%'],
            ]);
            expect(window.location.search).toBe(ALL);
        });

        it('opens on the three an address compares, on the hold the store keeps for their list, and follows the list to the other', async () => {
            const { models, tasks } = format22ListingOf();

            expect(linkedCompare(ALL, models, tasks)).toEqual(VIX_MODELS.map((name, slot) => ({ name: name, slot: slot })));

            at(`/model${ALL}`);
            await twentyTwo(KEPT);

            VIX_MODELS.forEach((name) => expect(box(name)).toBeChecked());
            expect(said()).toMatch(/^VIX moves, on the 7 nights when all three made a call\. /);
            expect(legend()).toEqual([...VIX_MODELS.map((name) => `${name}, 20-day hold`), 'Baseline', 'Higher is better.']);

            press(VIX, 'Hold', '5 days');

            expect(said()).toMatch(/^VIX moves, on the 9 nights when all three made a call\. /);
            expect(legend()).toEqual([...VIX_MODELS.map((name) => `${name}, 5-day hold`), 'Baseline', 'Higher is better.']);
        });

        it('has bars in the past years\' table for a model whose summary is on its way, and its numbers once it lands', async () => {
            const late = deferred();

            at(`/model${ALL}`);
            await twentyTwo({}, { summaries: { ...summariesOf(), [MLP_VIX]: late.promise } });

            expect(past()[2]).toEqual([MLP_VIX, '', '']);

            await act(async () => late.resolve(vixSummaryOf({ name: MLP_VIX })));

            expect(past()[2]).toEqual([MLP_VIX, '68.2%', '68.0%']);
        });

        it('lets no other task\'s model be ticked beside one, nor one beside another task\'s', async () => {
            await twentyTwo();
            fireEvent.click(box(FORMULA_VIX));

            const enabled = screen.getAllByRole('checkbox', { name: /^Compare / }).filter((each) => !each.disabled);

            expect(enabled).toEqual(VIX_MODELS.map(box));

            fireEvent.click(box(FORMULA_VIX));
            fireEvent.click(box('tables-gnn'));

            VIX_MODELS.forEach((name) => expect(box(name)).toBeDisabled());
        });

        it('unticks all three on Clear, and drops them from the address', async () => {
            at(`/model${ALL}`);
            await twentyTwo();

            fireEvent.click(within(comparison()).getByRole('button', { name: 'Clear' }));

            expect(screen.queryByRole('region', { name: 'Comparison' })).toBeNull();
            VIX_MODELS.forEach((name) => expect(box(name)).not.toBeChecked());
            expect(window.location.search).toBe('');
        });

        describe('before the formula\'s first scored call', () => {
            holdClockOn(noonWith(12));

            it('says there is no night to compare all three on yet, over how each did on past years, and compares the other two', async () => {
                at(`/model${ALL}`);
                await twentyTwo({}, { nights: 12 });

                expect(within(comparison()).getByText('No scored night yet when all three made a call.')).toBeInTheDocument();
                expect(past()).toHaveLength(5);

                fireEvent.click(box(FORMULA_VIX));

                expect(said()).toMatch(/^VIX moves, on the 12 nights when both made a call\. /);
            });
        });
    });

    describe('every other list', () => {
        //
        // a list as it is drawn, but for the two kinds of id no reader sees -- see
        // format 13's "every other list"
        //
        const drawn = () => OTHERS.map((name) => group(name).outerHTML
            .replace(/model-group-\d+/g, 'model-group')
            .replace(/recharts\d+-clip/g, 'recharts-clip'));

        it.each([
            ['as it opens', {}],
            ['on other scores and holds', {
                scores: { 'next-5-minutes': 'auc_up', 'next-day-move': 'top10_gain', 'option-pairs': 'loss', 'option-picks': 'top10_wins', 'chip-moves': 'call_wins' },
                holds: { 'next-5-minutes': '15m', 'next-day-move': 5, 'option-pairs': 30, 'chip-moves': 20, 'home-values': '3m' },
            }],
        ])('is drawn as a format 21 listing draws it, its pickers and all, %s, whichever hold the new list is on', async (which, props) => {
            const summaries = summariesOf();

            loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));

            const first = await stored(format21ListingOf(), recordsAt(), props);
            const before = drawn();

            first.unmount();
            await twentyTwo(props);

            expect(drawn()).toEqual(before);

            press(VIX, 'Hold', '20 days');

            expect(drawn()).toEqual(before);
        });

        it('compares its own models as before', async () => {
            const both = '?compare=tables-gnn,pt-gnn';
            const compared = () => screen.getByRole('region', { name: 'Comparison' }).outerHTML.replace(/recharts\d+-clip/g, 'recharts-clip');
            const summaries = summariesOf();

            loadSummary.mockImplementation((name) => Promise.resolve(summaries[name]));
            at(`/model${both}`);

            const first = await stored(format21ListingOf(), recordsAt());
            const before = compared();

            first.unmount();
            at(`/model${both}`);
            await twentyTwo();

            expect(compared()).toBe(before);
        });
    });
});
