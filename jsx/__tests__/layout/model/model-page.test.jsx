/**
 * model-page.test.jsx: /model/:model, one model on its own (#243).
 *
 * The api is replaced at source.js, so each case says what the listing and the
 * two reports answer, and when. The charts are drawn for real -- see
 * attempts-chart.test.jsx and track-chart.test.jsx for what is in them -- and
 * these cases are about the page round them: who the model is, its figures, and
 * what it says when there is nothing to draw -- and from format 5, a stock
 * model's holds and Combined (#300). The page of a model that predicts less than
 * its task does, tables-gnn-prices, and that of 5-minute moves, tables-minutes,
 * show only what each predicts (#361). The option pairs models' pages, and every
 * other model's beside them, from format 13 (#365). From format 14, each page's
 * category badge, and a weather model's page, in weeks, from its summary beside
 * its two reports, with each state's predictions for a signed-in reader (#370).
 * From format 16, the two Refiner moves models' pages, from their summaries
 * beside their two reports: the pick picker, the picked pick's figures, and
 * their calls for a signed-in reader (#376) -- and their three scores, Loss and
 * Up/down AUC from format 17, which builds no fixture of its own: its scores are
 * set on format 16's listing case by case. Neither a weather model's page nor a
 * refiner model's has a tag naming its task. From format 19, the date a live
 * version went live is the one the listing gives, but on a weather model's page,
 * which names a Monday (#384).
 *
 * From format 20, the Chip equipment moves model's page (#393): its ten parts, in
 * order, before each of its holds has a result, before one with a buy call and
 * after, and tonight's call for a signed-in reader -- its own charts are in
 * chip-charts.test.jsx and its calls' card in calls-table.test.jsx. And every
 * other model's page as format 16's listing drew it.
 *
 * From format 21 that model has a third hold, 20 days, whose calls are scored with
 * a call option on each of the four too (#395): the page on that hold at each of
 * its stages, its card on the call options, those in tonight's call, and how it's
 * graded. Then the same page where a report has no call options, and over a listing
 * without the hold, which draws it as format 20's does.
 *
 * From format 22, the three VIX moves models' pages (#398), two that are trained and a
 * formula: their nine parts, in order, on both holds and at each of their stages,
 * signed in and out, with no score picker, no bell and neither hold grayed out -- their
 * charts are in vix-charts.test.jsx and tonight's call in calls-table.test.jsx. And
 * every other model's page as format 21's listing draws it.
 */

jest.mock('recharts', () => require('../../../test-support/model-fixtures.js').sizedRecharts());

//
// the model api, and from #370 a weather model's summary, and its newest
// prediction for each state, which a signed-in reader is shown, with what
// source.js says in its place, as zips-page.test.jsx has them -- and from #376
// a refiner model's calls, from #393 the chip equipment model's, and from #398 a
// VIX moves model's, each of which a signed-in reader is shown
//
jest.mock('../../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadReport: jest.fn(),
    loadSummary: jest.fn(),
    loadOptionPicks: jest.fn(),
    loadStatePicks: jest.fn(),
    loadCallPicks: jest.fn(),
    loadChipPicks: jest.fn(),
    loadVixPicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));

//
// the reader's subscriptions, for the bell beside the name (#255), and their
// session, for a weather model's state table (#370). Signed out unless a case
// says otherwise -- and the api's session reader imports Amplify, which jest
// cannot load unmocked
//
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(),
    signedIn: jest.fn(),
}));

//
// New York's today, as the page reads it for when a stock model's holds switch
// on and when their first results come in (#300): Jan 7, 2027, once every hold
// is on, unless a case says otherwise
//
let mockToday = '2027-01-07';

jest.mock('../../../import/layout/model/scores.js', () => ({
    __esModule: true,
    ...jest.requireActual('../../../import/layout/model/scores.js'),
    newYorkToday: () => mockToday,
}));

import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { combineReducers, createStore } from 'redux';

import ModelPageRoute, {
    ATTEMPTS_LINE,
    ATTEMPTS_NOTE,
    BEFORE_LINE,
    BeforeLive,
    CALLS_NOTE,
    CHECKS_NOTE,
    CHIP_GRADED,
    CardRows,
    Checks,
    ChecksTable,
    FORMULA_DOWN_LINE,
    FORMULA_NOTE,
    GNN_REFINER_HOW,
    HowItWorks,
    IN_CHARGE,
    IN_CHARGE_SHORT,
    LossParts,
    MINUTE_ATTEMPTS_NOTE,
    ModelPage,
    OPTIONS_GRADED,
    PAIRS_ATTEMPTS_NOTE,
    PAIRS_HOW,
    PAIRS_WENT_NOTE,
    PICKS_MORE,
    REFINER_ATTEMPTS_LINE,
    REFINER_FOOT,
    REFINER_HOW,
    RatesCard,
    SCORED_LINE,
    VALERO_PICKS,
    WEEK_ATTEMPTS_LINE,
    WEEK_FOOT,
    WEEK_HOW,
    WEEK_LAG,
    WEEK_NOAA_HOW,
    WEEK_WENT_NOTE,
    attemptRows,
    beforeRows,
    checksOf,
    chipGraded,
    firstCallLine,
    firstWeekLine,
    liveFigure,
    liveLine,
    liveRows,
    monthLiveRows,
    ordinal,
    pairsHow,
    pickStats,
    placeAmong,
    rankAmong,
    rankOverDays,
    refinerAttemptRows,
    refinerHow,
    refinerLiveFigure,
    refinerLiveRows,
    refinerPicks,
    refinerScoreOf,
    sentence,
    trainingAdds,
    weekAttemptRows,
    weekHow,
    weekLiveFigure,
    weekLiveRows,
} from '../../../import/layout/model/model-page.jsx';
import { TITLE as ATTEMPTS_TITLE, WEEKLY_TITLE } from '../../../import/layout/model/attempts-chart.jsx';
import { MONTH_TITLE } from '../../../import/layout/model/night-panel.jsx';
import {
    loadCallPicks,
    loadChipPicks,
    loadListing,
    loadOptionPicks,
    loadReport,
    loadStatePicks,
    loadSummary,
    loadVixPicks,
} from '../../../import/layout/model/source.js';
import { listSubscriptions, signedIn } from '../../../import/general/account-api.js';
import { setModelHold } from '../../../import/redux/action/model.jsx';
import { ModelPageState } from '../../../import/redux/container/model.jsx';
import modelReducer from '../../../import/redux/reducer/model.jsx';
import {
    HOME_LOSS_NOTE,
    NOAA_NOTE,
    PICK_NOTE,
    SCORES,
    WEATHER_LOSS_NOTE,
    WEEK_LINE,
    WEEK_NOTE,
    formatGap,
    formatScore,
    listedHolds,
    noResultsYet,
    noteOf,
    pickLine,
    pickRows,
    refinerCardNote,
    scoreOf,
} from '../../../import/layout/model/scores.js';
import {
    FORMULA_VIX,
    HOUSING_TASK,
    MLP_VIX,
    OPTIONS_TASK,
    PAIRS_TASK,
    RATES,
    REFINER_TASK,
    STOCK_TASK,
    TASKS,
    TREES_VIX,
    VIX_MODELS,
    WEATHER_TASK,
    behindOf,
    callPicksOf,
    chipHistoryOf,
    chipModelOf,
    chipPicksOf,
    chipSummaryOf,
    chipToday,
    chipTrackOf,
    downModelOf,
    format12ListingOf,
    format12Of,
    format13ListingOf,
    format13Of,
    format14ListingOf,
    format16ListingOf,
    format20ListingOf,
    format21ListingOf,
    format22ListingOf,
    historyOf,
    housingHistoryOf,
    housingModelOf,
    housingTrackOf,
    listingOf,
    minutesHistoryOf,
    minutesListingOf,
    minutesTrackOf,
    modelOf,
    olderTrackOf,
    optionsHistoryOf,
    optionsListingOf,
    optionsModelOf,
    optionsRatesModelOf,
    optionsTrackOf,
    pairsHistoryOf,
    pairsModelOf,
    pairsTrackOf,
    ratesHistoryOf,
    ratesModelOf,
    ratesTrackOf,
    refinerHistoryOf,
    refinerModelOf,
    refinerSummaryOf,
    refinerTrackOf,
    twinTrackOf,
    heldListingOf,
    heldModelOf,
    heldTrackOf,
    holdsBehindOf,
    phoneScreen,
    pointAt,
    pricesHistoryOf,
    pricesListingOf,
    pricesModelOf,
    pricesRecordsOf,
    ptGnnHistory,
    statePicksOf,
    timedHistoryOf,
    trackOf,
    vixModelOf,
    vixPicksOf,
    vixSummaryOf,
    vixToday,
    vixTrackOf,
    weatherHistoryOf,
    weatherModelOf,
    weatherSummaryOf,
    weatherTrackOf,
    wideScreen,
    withAverageDays,
    withTop10,
} from '../../../test-support/model-fixtures.js';

//
// what loss's name says of it, wherever a page names it (#265)
//
const LOSS_NOTE = scoreOf('loss').note;

//
// what a live version learned from, as a format 4 listing gives it (#295)
//
const TRAINED = { training: 7, stopping: 3, first: '2026-10-05', last: '2026-10-19' };

//
// a history whose seventh night, Oct 9, is the one pt-gnn's live version came
// from, its test run the Monday after it, Oct 12, rather than the morning after
// (#320)
//
const testedMonday = () => historyOf(7, { 6: { went_live: true, tested: '2026-10-12' } });

//
// a live version whose run came days late, as a format 19 listing gives it
// (#384): built from Thu Dec 24, 2026, it went live on Sun Dec 27, not on the
// morning after, Fri Dec 25
//
const WENT_LATE = { since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly' };

//
// a wide screen's card by its name, and its rows under its rule (#267): each a
// name and a value, or a heading's name alone
//
function cardOf(label) {
    const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

    return within(cards).getByText(label).closest('.model-stat');
}

function rowsOf(card) {
    return [...card.querySelectorAll('.model-stat-row')].map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// the take-down checks' table (#300), in a wide screen's Live version card or
// under a phone's boxes: its header's names, then each row's cells, or null
// where there is none
//
function checksIn(where) {
    const table = screen.getByRole('region', { name: 'Summary' }).querySelector(`.model-summary-${where} .model-checks`);

    return table ? [...table.querySelectorAll('tr')].map((row) => [...row.children].map((cell) => cell.textContent)) : null;
}

//
// what a phone shows under its boxes (#300), in order: a line of text, or a
// list's or a table's class
//
function underBoxes() {
    const details = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-details');

    return [...details.children].map((each) => (each.tagName === 'P' && !each.classList.contains('model-trained-line') ? each.textContent : each.className));
}

//
// a promise and the way to settle it, for an answer a case holds back
//
function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

function answer({ listing = listingOf(), history = historyOf(), track = trackOf() } = {}) {
    loadListing.mockResolvedValue(listing);
    loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : track));
}

async function open(name = 'pt-gnn', props = {}) {
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <ModelPage name={name} {...props} />
            </MemoryRouter>
        );
    });

    return view;
}

beforeEach(() => {
    loadListing.mockReset();
    loadReport.mockReset();
    // a weather model's summary (#370), which no other page asks for: one that
    // could not be had, unless a case says otherwise
    loadSummary.mockReset();
    loadSummary.mockResolvedValue(null);
    loadOptionPicks.mockReset();
    loadStatePicks.mockReset();
    // a refiner model's calls (#376), which no other page asks for: a reader
    // signed out, unless a case says otherwise
    loadCallPicks.mockReset();
    loadCallPicks.mockResolvedValue('signed-out');
    // the chip equipment model's calls (#393), which no other page asks for
    // either, the same way
    loadChipPicks.mockReset();
    loadChipPicks.mockResolvedValue('signed-out');
    // and a VIX moves model's calls (#398), the same way
    loadVixPicks.mockReset();
    loadVixPicks.mockResolvedValue('signed-out');
    listSubscriptions.mockReset();
    listSubscriptions.mockResolvedValue(null);
    signedIn.mockReset();
    signedIn.mockResolvedValue(false);
    // the charts a case folds are kept, as a reader's are (#253)
    window.localStorage.clear();
    mockToday = '2027-01-07';
});

describe('the bell beside the name (#255)', () => {
    const LIVE = { alarm: 'live', since: '2026-10-18T12:00:00Z', terms: '2026-10' };
    const bell = () => document.querySelector('.model-heading a[href$="/alarm"]');

    it('is plain for a reader signed out, and leads to the model\'s alarm page', async () => {
        answer();
        await open('pt-gnn');

        expect(bell()).toHaveAttribute('href', '/model/pt-gnn/alarm');
        expect(bell()).toHaveAccessibleName('Alarm for pt-gnn');
        expect(bell().querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
    });

    it('rings in green for a reader who holds the model\'s alarm', async () => {
        listSubscriptions.mockResolvedValue([{ model: 'pt-gnn', ...LIVE }]);
        answer();
        await open('pt-gnn');

        expect(bell()).toHaveAccessibleName('Alarm for pt-gnn: subscribed');
        expect(bell().querySelector('svg')).toHaveClass('subscribed');
    });

    it('stays plain for a reader who holds another model\'s alarm, or a stream\'s of its name', async () => {
        listSubscriptions.mockResolvedValue([
            { model: 'tables', ...LIVE },
            { stream: 'pt-gnn', alarm: 'ingest', since: '2026-09-26T12:00:00Z', terms: '2026-09' },
        ]);
        answer();
        await open('pt-gnn');

        expect(bell().querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
    });

    it('is not drawn for a retired model', async () => {
        listSubscriptions.mockResolvedValue([{ model: 'beater', ...LIVE }]);
        answer();
        await open('beater');

        expect(screen.getByRole('heading', { name: 'beater' })).toBeInTheDocument();
        expect(bell()).toBeNull();
    });

    it('asks for the subscriptions once', async () => {
        answer();
        await open('pt-gnn');

        expect(listSubscriptions).toHaveBeenCalledTimes(1);
    });

    it('stays plain when the subscriptions could not be listed', async () => {
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        listSubscriptions.mockRejectedValue(new Error('busy, try again'));
        answer();
        await open('pt-gnn');

        expect(quiet).toHaveBeenCalledWith(expect.stringContaining('busy, try again'));
        expect(bell().querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');

        quiet.mockRestore();
    });

    it('lets the subscriptions go when they land after the page has', async () => {
        const late = deferred();

        listSubscriptions.mockReturnValue(late.promise);
        answer();

        const { unmount } = await open('pt-gnn');

        unmount();

        await act(async () => late.resolve([{ model: 'pt-gnn', ...LIVE }]));

        expect(bell()).toBeNull();
    });
});

describe('ordinal', () => {
    it.each([[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [102, '102nd'], [111, '111th']])(
        '%i is %s', (place, said) => {
            expect(ordinal(place)).toBe(said);
        },
    );
});

describe('placeAmong', () => {
    const { models } = listingOf();
    const task = TASKS[0];

    it('says where a model stands among the scored models of its task', () => {
        expect(placeAmong(models[0], models, task, 'loss')).toBe('1st of 3 Next-day direction models');
        expect(placeAmong(models[2], models, task, 'loss')).toBe('3rd of 3 Next-day direction models');
        expect(placeAmong(models[1], models, task, 'acc_up')).toBe('1st of 3 Next-day direction models');
    });

    it('names the task by its id where the listing does not describe it', () => {
        expect(placeAmong(models[0], models, undefined, 'loss')).toBe('1st of 3 direction models');
    });

    it('gives the place in two parts, for a wide screen\'s row (#267)', () => {
        expect(rankAmong(models[2], models, task, 'loss')).toEqual({ rank: '3rd of 3', among: 'Next-day direction models' });
        expect(rankAmong(models[3], models, TASKS[1], 'loss')).toBeNull();
    });

    it('says nothing for the only model of its task, or one with no score', () => {
        const unscored = { ...models[0], score: null };

        expect(placeAmong(models[3], models, TASKS[1], 'loss')).toBe('');
        expect(placeAmong(unscored, [unscored, models[1], models[2]], task, 'loss')).toBe('');
    });
});

describe('liveFigure', () => {
    it('says when the live version went live, and not the trainer\'s words for what made it (#315)', () => {
        expect(liveFigure(modelOf())).toEqual({ value: 'Sat Oct 10', detail: '' });
        expect(liveFigure(modelOf({ live: { since: '2026-10-12', kind: 'weekly' } }))).toEqual({ value: 'Tue Oct 13', detail: '' });
    });

    it('says a first version has not been beaten yet', () => {
        expect(liveFigure(modelOf({ live: { since: '2026-10-05', kind: 'first' } }))).toEqual({ value: 'Tue Oct 6', detail: 'its first version, not yet beaten' });
        expect(liveFigure(modelOf({ live: { since: null, kind: null } }))).toEqual({ value: '–', detail: 'its first version, not yet beaten' });
        expect(liveFigure(modelOf({ live: { since: null, kind: 'nightly' } })).value).toBe('–');
    });

    it('says when a retired model retired, and when its last version went live', () => {
        expect(liveFigure(modelOf({ retired: '2026-10-02' }))).toEqual({ value: 'Retired Oct 2', detail: 'its last version went live Sat Oct 10' });
        expect(liveFigure(modelOf({ retired: '2026-10-02', live: { since: null, kind: null } })).detail).toBe('no longer trained');
    });

    it('names the version for the morning its night\'s test ran, from the history, as the attempts name that night (#320)', () => {
        expect(liveFigure(modelOf(), testedMonday())).toEqual({ value: 'Mon Oct 12', detail: '' });
        expect(liveFigure(modelOf({ live: { since: '2026-10-09', kind: 'first' } }), testedMonday()).value).toBe('Mon Oct 12');
        expect(liveFigure(modelOf({ retired: '2026-10-20' }), testedMonday()).detail).toBe('its last version went live Mon Oct 12');
    });

    it('names it for the morning after the day it went live where the history has no night of that day, is on its way, or could not be had (#320)', () => {
        expect(liveFigure(modelOf(), historyOf(2)).value).toBe('Sat Oct 10');
        expect(liveFigure(modelOf(), undefined).value).toBe('Sat Oct 10');
        expect(liveFigure(modelOf(), null).value).toBe('Sat Oct 10');
        expect(liveFigure(modelOf({ retired: '2026-10-20' }), null).detail).toBe('its last version went live Sat Oct 10');
    });

    it('names it for the date the listing says it went live, from format 19 on, whatever the history says (#384)', () => {
        const sunday = modelOf({ live: { since: '2026-10-09', went_live_on: '2026-10-11', kind: 'nightly' } });

        expect(liveFigure(modelOf({ live: WENT_LATE }))).toEqual({ value: 'Sun Dec 27', detail: '' });
        expect(liveFigure(modelOf({ live: { ...WENT_LATE, kind: 'first' } }))).toEqual({ value: 'Sun Dec 27', detail: 'its first version, not yet beaten' });
        expect(liveFigure(sunday, testedMonday()).value).toBe('Sun Oct 11');
        expect(liveFigure(sunday, historyOf(2)).value).toBe('Sun Oct 11');
    });

    it.each([
        ['has no date for it, as before format 19', {}],
        ['doesn\'t know the date', { went_live_on: null }],
    ])('names it as it did where the listing %s (#384)', (why, date) => {
        const model = modelOf({ live: { since: '2026-10-09', kind: 'nightly', ...date } });

        expect(liveFigure(model, testedMonday()).value).toBe('Mon Oct 12');
        expect(liveFigure(model, historyOf(2)).value).toBe('Sat Oct 10');
        expect(liveFigure(model, null).value).toBe('Sat Oct 10');
        expect(liveFigure(model).value).toBe('Sat Oct 10');
    });

    it('says when a retired model\'s last version went live by the listing\'s date too (#384)', () => {
        const retired = (live) => liveFigure(modelOf({ retired: '2026-12-30', live: live }));

        expect(retired(WENT_LATE)).toEqual({ value: 'Retired Dec 30', detail: 'its last version went live Sun Dec 27' });
        expect(retired({ ...WENT_LATE, went_live_on: null }).detail).toBe('its last version went live Fri Dec 25');
    });

    it('says when a live version was taken down, and the check of each day on its own that did it (#263)', () => {
        expect(liveFigure(downModelOf())).toEqual({ value: 'Taken down Oct 19', detail: 'worse than the baseline 5 scored days in a row' });
    });

    it('says an average\'s check as an average\'s (#263)', () => {
        expect(liveFigure(downModelOf({ down: { since: '2026-10-19', days: 5, in_a_row: 10 } })).detail)
            .toBe('its 5-day average was worse than the baseline’s 10 days in a row');
    });

    it.each([
        ['not_ahead', 'it went live without beating the baseline'],
        ['track_record', 'its track record showed nothing better than the baseline'],
    ])('says why a live version was taken down where no check did it, from format 4 (%s, #295)', (reason, words) => {
        expect(liveFigure(downModelOf({ down: { since: '2026-10-23', reason: reason, days: null, in_a_row: null } })))
            .toEqual({ value: 'Taken down Oct 23', detail: words });
    });
});

describe('before there is a model to show', () => {
    it('says it is loading while the listing is on its way', async () => {
        loadListing.mockReturnValue(new Promise(() => {}));

        await open();

        expect(screen.getByText('Loading the model…')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
    });

    describe('while the listing is on its way, its own shape (#274)', () => {
        beforeEach(() => {
            loadListing.mockReturnValue(new Promise(() => {}));
        });

        it('names the model, as the address does, and says it is loading to a screen reader alone', async () => {
            await open('tables');

            expect(screen.getByRole('heading', { name: 'tables' })).toBeInTheDocument();
            expect(screen.getByRole('status')).toHaveTextContent(/^Loading the model…$/);
            expect(screen.getByRole('status')).toHaveClass('visually-hidden');
            expect(document.querySelector('.model-heading > .graph-pending-bar')).not.toBeNull();
            expect(document.querySelectorAll('.model-lede .model-pending-line')).toHaveLength(2);
        });

        it('draws no bell, which a retired model would not have', async () => {
            await open();

            expect(document.querySelector('.model-heading a[href$="/alarm"]')).toBeNull();
        });

        it('draws the score picker\'s name over bars, as which scores it offers is the task\'s, which the listing says (#279)', async () => {
            await open('pt-gnn');

            const picker = document.querySelector('.model-controls .model-picker-pending');

            expect(picker).toHaveAttribute('aria-hidden', 'true');
            expect(picker.querySelector('.model-control-label')).toHaveTextContent('Score');
            expect(picker.querySelectorAll('.model-score-buttons .graph-pending-bar')).toHaveLength(4);
            expect(screen.queryByRole('button', { name: 'Up/down accuracy' })).toBeNull();
        });

        it('names the three figures over bars, as a wide screen\'s cards and a phone\'s boxes, the score as loss, which every task opens on', async () => {
            await open('pt-gnn', { scores: { direction: 'auc_up' } });

            const summary = document.querySelector('.model-summary');

            expect(summary).toHaveAttribute('aria-hidden', 'true');
            expect([...summary.querySelectorAll('.model-stat-label')].map((label) => label.textContent))
                .toEqual(['Live version', 'Attempts that went live', 'Loss']);
            expect([...summary.querySelectorAll('.stream-focus-figure-label')].map((label) => label.textContent))
                .toEqual(['Live version', 'Went live', 'Loss']);
        });

        it('draws each chart\'s card under its title, its frame as tall as its chart (#300)', async () => {
            await open();

            const cards = [...document.querySelectorAll('.model-card')];

            expect(cards.map((card) => card.querySelector('.model-fold').textContent))
                .toEqual([ATTEMPTS_TITLE, 'Track record']);
            expect(cards.map((card) => card.querySelector('.model-chart-pending').style.height)).toEqual(['280px', '300px']);
        });
    });

    it('gives the placeholders\' places to the model once the listing lands (#274)', async () => {
        const listing = deferred();

        loadListing.mockReturnValue(listing.promise);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyOf() : trackOf()));
        await open();

        await act(async () => listing.resolve(listingOf()));

        expect(await screen.findByRole('heading', { name: ATTEMPTS_TITLE })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Track record: Loss' })).toBeInTheDocument();
        expect(document.querySelector('.graph-pending-bar, .model-chart-pending')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('says there are no models to show yet where the listing could not be had', async () => {
        answer({ listing: null });

        await open();

        expect(screen.getByText('No models to show yet.')).toBeInTheDocument();
        expect(loadReport).not.toHaveBeenCalled();
    });

    it('says a name the listing does not hold is not a model, and asks for no report of it', async () => {
        answer();

        await open('no-such-model');

        expect(screen.getByRole('heading', { name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByText('There is no model named “no-such-model”.')).toBeInTheDocument();
        expect(loadReport).not.toHaveBeenCalled();
    });

    it('sets nothing once it has gone, whenever the listing lands', async () => {
        const listing = deferred();

        loadListing.mockReturnValue(listing.promise);

        const { unmount } = await open();

        unmount();
        await act(async () => listing.resolve(listingOf()));

        expect(loadReport).not.toHaveBeenCalled();
    });

    it('sets nothing once it has gone, whenever a report lands', async () => {
        const history = deferred();

        loadListing.mockResolvedValue(listingOf());
        loadReport.mockReturnValue(history.promise);

        const { unmount } = await open();

        unmount();
        await act(async () => history.resolve(historyOf()));

        expect(loadReport).toHaveBeenCalledTimes(2);
    });
});

describe('the model', () => {
    it('names it, its status, what it predicts and what it is', async () => {
        answer();

        await open();

        expect(screen.getByRole('heading', { name: 'pt-gnn' })).toBeInTheDocument();
        expect(screen.getByText('Live')).toHaveClass('model-pill');
        expect(screen.getByText('Up or down, scored the next day. A graph model of the market')).toBeInTheDocument();
    });

    it('says what its task predicts in its task\'s own sentence, and falls back to the task\'s name without one (#251)', async () => {
        const listing = listingOf();

        listing.tasks[0].description = '';
        answer({ listing: listing });

        await open();

        expect(document.querySelector('.model-lede')).toHaveTextContent(/^Predicts next-day direction\. A graph model of the market$/);
    });

    it('leaves out what is not there: a task the listing does not describe, or no description', async () => {
        answer({ listing: { tasks: [], models: [modelOf({ description: '' })] } });

        await open();

        expect(document.querySelector('.model-lede')).toHaveTextContent(/^$/);
    });

    it('asks for both of its reports', async () => {
        answer();

        await open();

        expect(loadReport).toHaveBeenCalledWith('pt-gnn', 'history', 20);
        expect(loadReport).toHaveBeenCalledWith('pt-gnn', 'track-record', 20);
    });

    it('draws its two charts once both are in, the track record\'s title naming its score (#300)', async () => {
        answer();

        await open();

        expect(screen.getByRole('heading', { name: ATTEMPTS_TITLE })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Track record: Loss' })).toBeInTheDocument();
    });
});

describe('the model it names', () => {
    it('is the listing\'s model of its name, and none while there is no listing to look in', () => {
        const page = new ModelPage({ name: 'pt-gnn' });

        expect(page.model()).toBeNull();
        expect(page.model(null)).toBeNull();
        expect(page.model(listingOf()).name).toBe('pt-gnn');
    });
});

describe('CardRows', () => {
    it('draws a card\'s rows under its rule, a name and a value each, and nothing at its foot where it is handed nothing (#267)', () => {
        const { container } = render(<CardRows rows={[{ key: 'trained', name: 'Trained on', value: 'Oct 5 – Oct 19' }]} />);

        expect(rowsOf(container)).toEqual([['Trained on', 'Oct 5 – Oct 19']]);
        expect(container.querySelector('.model-stat-body').children).toHaveLength(1);
    });

    it('draws nothing, not even the rule, with neither rows nor anything at its foot', () => {
        const { container } = render(<CardRows rows={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});

describe('sentence', () => {
    it('makes a figure\'s line a sentence of its note: capitalized, with a full stop (#253)', () => {
        expect(sentence('its first version, not yet beaten')).toBe('Its first version, not yet beaten.');
        expect(sentence('0.060 better than baseline, 1.660')).toBe('0.060 better than baseline, 1.660.');
    });

    it('says nothing for no line', () => {
        expect(sentence('')).toBe('');
        expect(sentence(null)).toBe('');
    });
});

describe('the summary', () => {
    //
    // a wide screen's card. A phone's boxes say the same figures again, and the
    // stylesheet shows one or the other -- see 'the summary, on a phone'
    //
    function stat(label) {
        const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

        return within(cards).getByText(label).closest('.model-stat');
    }

    it('says when the live version went live, that it is the version in charge (#334), with no line of what made it (#315), and how many attempts did, of every kind (#300)', async () => {
        answer({ history: historyOf(4, { 1: { kind: 'weekly', went_live: true }, 3: { kind: 'weekly' } }) });

        await open();

        const details = [...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent);

        expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionSat Oct 10the version in charge$/);
        expect(details).toEqual(['the version in charge']);
        expect(stat('Live version').querySelector('.model-stat-detail').previousElementSibling).toHaveClass('model-stat-value');
        expect(stat('Attempts that went live')).toHaveTextContent('4 of 30of every nightly update and weekly retrain');
    });

    it('words the line under the live version\'s day as the charts call it, and a phone\'s box shorter (#334)', () => {
        expect(IN_CHARGE).toBe('the version in charge');
        expect(IN_CHARGE_SHORT).toBe('in charge');
    });

    it('says a New model\'s first version is the version in charge, over the line that says it is its first (#334)', async () => {
        answer();

        await open('fresh');

        const details = [...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent);

        expect(details).toEqual(['the version in charge', 'its first version, not yet beaten']);
    });

    it('says nothing of a version in charge for a retired model, which has none (#334)', async () => {
        answer({ history: testedMonday() });

        await open('beater');

        const details = [...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent);

        expect(details).toEqual(['its last version went live Mon Oct 12']);
        expect(stat('Live version')).not.toHaveTextContent('in charge');
    });

    it('names the live version for the morning its night\'s test ran, as the Last attempt row names that night, and a retired model\'s last version too (#320)', async () => {
        answer({ history: testedMonday() });

        const { unmount } = await open();

        expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent(/^Mon Oct 12$/);
        expect(rowsOf(stat('Attempts that went live'))).toContainEqual(['Last attempt', 'Mon Oct 12, took over']);

        unmount();
        await open('beater');

        expect(stat('Live version').querySelector('.model-stat-detail')).toHaveTextContent(/^its last version went live Mon Oct 12$/);
    });

    it('says the date the listing gives for a version whose run was days late, before its history is in and after, as its Last attempt says it (#384)', async () => {
        const value = () => stat('Live version').querySelector('.model-stat-value');
        const history = deferred();

        answer({ listing: listingOf([modelOf({ live: WENT_LATE })]), history: history.promise });
        await open();

        expect(value()).toHaveTextContent(/^Sun Dec 27$/);

        await act(async () => history.resolve(historyOf(1, { 0: { kind: 'weekly', went_live: true, tested: '2026-12-27' } }, '2026-12-24')));

        expect(value()).toHaveTextContent(/^Sun Dec 27$/);
        expect(rowsOf(stat('Attempts that went live'))).toContainEqual(['Last attempt', 'Sun Dec 27, took over']);
    });

    it.each([
        ['the listing gives', WENT_LATE, '2026-12-25'],
        ['its history gives, where the listing has none,', { ...WENT_LATE, went_live_on: null }, '2026-12-27'],
    ])('says the date %s in the popup of its track record\'s chart too, for a version whose run was days late (#384)', async (from, live, tested) => {
        answer({
            listing: listingOf([modelOf({ live: live })]),
            history: historyOf(1, { 0: { kind: 'weekly', went_live: true, tested: tested } }, '2026-12-24'),
            track: trackOf(1, '2026-12-24'),
        });
        await open();

        const track = screen.getByRole('region', { name: 'Track record: Loss' });

        act(() => pointAt(track.querySelector('.recharts-wrapper'), 300));

        expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent(/^Sun Dec 27$/);
        expect(track.querySelector('.model-tip-foot')).toHaveTextContent(/^A new version went live on Sun Dec 27$/);
    });

    it('says what the count is of where there is no history too (#300)', async () => {
        answer({ history: null });

        await open();

        expect(stat('Attempts that went live').querySelector('.model-stat-detail')).toHaveTextContent(/^of every nightly update and weekly retrain$/);
        expect(ATTEMPTS_LINE).toBe('of every nightly update and weekly retrain');
    });

    it('gives the 20-day score beside the baseline and where it stands in its task', async () => {
        answer();

        await open();

        expect(stat('Loss, last 20 days')).toHaveTextContent('1.600');
        expect(stat('Loss, last 20 days')).toHaveTextContent('0.060 better than baseline, 1.660');
        expect(rowsOf(stat('Loss, last 20 days'))[0]).toEqual(['Among Next-day direction models', '1st of 3']);
    });

    it('follows the score picked', async () => {
        answer();

        await open('pt-gnn', { scores: { direction: 'acc_up' } });

        expect(stat('Up/down accuracy, last 20 days')).toHaveTextContent('54.0%');
        expect(stat('Up/down accuracy, last 20 days')).toHaveTextContent('2.0 pts better than baseline, 52.0%');
        expect(stat('Up/down accuracy, last 20 days')).toHaveTextContent('2nd of 3');
    });

    it('says how many days a new model\'s score is over', async () => {
        answer();

        await open('fresh');

        expect(stat('Loss, 6 days so far')).toBeInTheDocument();
        expect(stat('Live version')).toHaveTextContent('its first version, not yet beaten');
    });

    it('says a single day, as a day', async () => {
        answer({ listing: listingOf([modelOf({ scored_days: 1 })]) });

        await open();

        expect(stat('Loss, 1 day so far')).toBeInTheDocument();
    });

    it('calls a score level with the baseline where the two print alike', async () => {
        answer({ listing: listingOf([modelOf({ baseline: { loss: 1.6001, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.5 } })]) });

        await open();

        expect(stat('Loss, last 20 days')).toHaveTextContent('level with baseline, 1.600');
    });

    it('prints a dash, and nothing beside it, for a model with no score yet', async () => {
        answer({ listing: listingOf([modelOf({ score: null, baseline: null })]) });

        await open();

        expect(stat('Loss, last 20 days').querySelector('.model-stat-value')).toHaveTextContent('–');
        expect(stat('Loss, last 20 days').querySelectorAll('.model-stat-detail')).toHaveLength(1);
    });
});

describe('a listing that says how many scored days its models\' scores average, from format 4 (#293)', () => {
    //
    // pt-gnn with 25 scored days, New over 30 and Live over 20, beside tables
    //
    const over = (days, models = [modelOf({ scored_days: 25 }), modelOf({ name: 'tables', scored_days: 40 })]) => withAverageDays(listingOf(models), days);

    function stat(label) {
        const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

        return within(cards).getByText(label).closest('.model-stat');
    }

    it('asks for both reports with them, and for another model\'s track record', async () => {
        answer({ listing: over(30) });
        await open();

        expect(loadReport).toHaveBeenCalledWith('pt-gnn', 'history', 30);
        expect(loadReport).toHaveBeenCalledWith('pt-gnn', 'track-record', 30);

        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Compare with' }), 'tables');

        expect(loadReport).toHaveBeenLastCalledWith('tables', 'track-record', 30);
    });

    it('keeps the model New until it has that many, its pill counting to them, and its score so far', async () => {
        answer({ listing: over(30) });
        await open();

        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent(/^New · day 25 of 30$/);
        expect(stat('Loss, 25 days so far')).toHaveTextContent('1.600');
    });

    it('names the score by them once the model has that many', async () => {
        answer({ listing: over(20) });
        const twenty = await open();

        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent(/^Live$/);
        expect(stat('Loss, last 20 days')).toBeInTheDocument();
        twenty.unmount();

        answer({ listing: over(10) });
        await open('tables');

        expect(stat('Loss, last 10 days')).toBeInTheDocument();
    });

    it('says them in the track record\'s legend and its table (#300), and in its popup the days a day\'s averages take in (#363)', async () => {
        answer({ listing: over(30), track: trackOf(5) });
        await open();

        const track = screen.getByRole('region', { name: 'Track record: Loss' });
        const legend = within(track).getByRole('list', { name: 'Legend' });

        expect(track.querySelector('.model-readout')).toBeNull();

        act(() => pointAt(track.querySelector('.recharts-wrapper'), 300));

        const popup = track.querySelector('.model-chart-tip');

        expect(within(popup).getByText('Last 3 days’ average')).toBeInTheDocument();
        expect(within(popup).getByText('Baseline, last 3 days')).toBeInTheDocument();

        await userEvent.click(within(track).getByRole('button', { name: 'Show the numbers' }));

        expect(within(legend).getByText('Last 30 days’ average')).toBeInTheDocument();
        expect(within(legend).getByText('Baseline, last 30 days')).toBeInTheDocument();
        expect(track.querySelector('.model-card-sub')).toHaveTextContent(/^The actual predictions the site published each day, scored once that day’s prices are in\.$/);
        expect(within(within(track).getByRole('table')).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Day', 'This day', '30 days', 'Baseline, 30 days']);
    });
});

describe('a live version taken down for doing worse than the baseline (#263)', () => {
    const DOWN_LINE = 'Nothing predicts until a new version beats the baseline on the days it was tested on.';
    const CHECKS = ['Each day', '5-day average', '20-day average'];

    //
    // a wide screen's card, as 'the summary' reads one, and a phone's box
    //
    function stat(label) {
        const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

        return within(cards).getByText(label).closest('.model-stat');
    }

    function noteOf(at) {
        const row = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-boxes');

        return row.querySelectorAll('.stream-focus-figure-label')[at];
    }

    it('says Behind baseline beside the name', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent('Behind baseline');
        expect(document.querySelector('.model-heading .model-pill')).toHaveClass('model-pill-down');
    });

    it('says when it was taken down, the check that did it, and in gray under it that nothing predicts until a version beats the baseline (#300)', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        const details = [...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent);

        expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent('Taken down Oct 19');
        expect(details).toEqual(['Worse than the baseline 5 scored days in a row.']);
        expect(stat('Live version').querySelector('.model-stat-head').lastElementChild).toHaveClass('model-stat-down');
        expect(stat('Live version').querySelector('.model-stat-down')).toHaveTextContent(new RegExp(`^${DOWN_LINE}$`));
        expect(checksIn('cards')).toEqual([CHECKS, ['5 of 5', '1 of 10', 'not yet']]);
    });

    it('names a phone\'s box Taken down, with the day as its value, where a live version\'s box keeps its one name (#272, #320)', async () => {
        answer({ listing: listingOf([modelOf(), downModelOf()]) });

        const { unmount } = await open();
        const box = () => noteOf(0).closest('.stream-focus-figure');

        expect(box().querySelector('.stream-focus-figure-label .stream-focus-short')).toBeNull();

        unmount();
        await open('lagging');

        expect(box().querySelector('.stream-focus-figure-label .stream-focus-short')).toHaveTextContent(/^Taken down$/);
        expect(box().querySelector('.stream-focus-figure-value .stream-focus-short')).toHaveTextContent(/^Oct 19$/);
        expect(box().querySelector('.stream-focus-figure-label .stream-focus-long')).toHaveTextContent(/^Live version$/);
        expect(box().querySelector('.stream-focus-figure-value .stream-focus-long')).toHaveTextContent(/^Taken down Oct 19$/);
    });

    it('keeps the check that did it in a phone\'s note, and it and what happens next under the boxes (#300)', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        expect(noteOf(0)).toHaveAccessibleDescription('Worse than the baseline 5 scored days in a row.');
        expect(document.querySelector('.model-down-line')).toHaveTextContent(`Worse than the baseline 5 scored days in a row. ${DOWN_LINE}`);
    });

    it('words an average\'s check as an average\'s, in a phone\'s note', async () => {
        answer({ listing: listingOf([downModelOf({ down: { since: '2026-10-19', days: 20, in_a_row: 5 } })]) });
        await open('lagging');

        expect(noteOf(0)).toHaveAccessibleDescription('Its 20-day average was worse than the baseline’s 5 days in a row.');
    });

    it.each([
        ['not_ahead', 'It went live without beating the baseline.'],
        ['track_record', 'Its track record showed nothing better than the baseline.'],
    ])('says why where no check did it, from format 4, on a wide screen and in a phone\'s note (%s, #295)', async (reason, why) => {
        answer({ listing: listingOf([downModelOf({ down: { since: '2026-10-23', reason: reason, days: null, in_a_row: null }, behind: behindOf(0, 0) })], 4) });
        await open('lagging');

        const details = [...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent);

        expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent('Taken down Oct 23');
        expect(details).toEqual([why]);
        expect(stat('Live version').querySelector('.model-stat-down')).toHaveTextContent(DOWN_LINE);
        expect(noteOf(0)).toHaveAccessibleDescription(why);
        expect(document.querySelector('.model-down-line')).toHaveTextContent(`${why} ${DOWN_LINE}`);
        expect(screen.getByRole('region', { name: 'Summary' })).not.toHaveTextContent(/null|undefined/);
    });

    it('says how many days in a row each check has been worse, in a table at the Live version card\'s foot (#300)', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        expect(rowsOf(stat('Live version'))).toEqual([]);
        expect(stat('Live version').querySelector('.model-checks caption')).toHaveTextContent('Days in a row worse than the baseline');
        expect(stat('Live version').querySelector('.model-stat-body').lastElementChild).toHaveClass('model-checks-block');
        expect(checksIn('cards')).toEqual([CHECKS, ['5 of 5', '1 of 10', 'not yet']]);
        expect(stat('Loss, last 20 days')).not.toHaveTextContent('Days in a row');
    });

    it('notes under the checks what "not yet" means, and what a check at its limit does, on a wide screen and under a phone\'s boxes (#300)', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        const NOTE = 'A check says “not yet” until it has the scored days it needs. One that reaches its limit takes the version down.';

        expect(stat('Live version').querySelector('.model-checks-block').lastElementChild).toHaveClass('model-checks-note');
        expect(document.querySelector('.model-summary-cards .model-checks-note')).toHaveTextContent(new RegExp(`^${NOTE}$`));
        expect(document.querySelector('.model-summary-boxes .model-checks-note')).toHaveTextContent(new RegExp(`^${NOTE}$`));
    });

    it('says so of a model still live too, which shows how close it is, on a wide screen and under a phone\'s boxes', async () => {
        answer({ listing: listingOf([modelOf({ behind: behindOf() })]) });
        await open();

        expect(checksIn('cards')).toEqual([CHECKS, ['4 of 5', '0 of 10', 'not yet']]);
        expect(checksIn('boxes')).toEqual(checksIn('cards'));
        expect(noteOf(2)).toHaveAccessibleDescription(LOSS_NOTE);
        expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionSat Oct 10the version in charge$/);
        expect(document.querySelector('.model-stat-down')).toBeNull();
        expect(screen.queryByText(DOWN_LINE)).toBeNull();
        expect(document.querySelector('.model-down-line')).toBeNull();
    });

    it('fades a check without its days, where a count is in the figures\' ink', async () => {
        answer({ listing: listingOf([modelOf({ behind: behindOf() })]) });
        await open();

        const cells = [...document.querySelectorAll('.model-summary-cards .model-checks td')];

        expect(cells.map((cell) => cell.className)).toEqual(['', '', 'model-checks-none']);
    });

    it('says none of it for a retired model, or where the listing gives no checks, as one before format 2', async () => {
        answer({ listing: listingOf([modelOf({ retired: '2026-10-02', behind: behindOf() }), modelOf({ name: 'older' })]) });

        const { unmount } = await open();

        expect(screen.queryByText(/^Days in a row worse/)).toBeNull();

        unmount();
        await open('older');

        expect(screen.queryByText(/^Days in a row worse/)).toBeNull();
        expect(screen.queryByText(DOWN_LINE)).toBeNull();
    });

    it('names its score so far where it was taken down before its 20th scored day', async () => {
        answer({ listing: listingOf([downModelOf({ scored_days: 7 })]) });
        await open('lagging');

        expect(stat('Loss, 7 days so far')).toBeInTheDocument();
    });

    it('keeps its bell, since a new version can still go live', async () => {
        answer({ listing: listingOf([downModelOf()]) });
        await open('lagging');

        expect(document.querySelector('.model-heading a[href$="/alarm"]')).toHaveAttribute('href', '/model/lagging/alarm');
    });
});

describe('the check of the live version\'s fine-tune, from format 6 (#315)', () => {
    const fineTuned = (check) => modelOf({ live: { since: '2026-10-28', kind: 'nightly', days: TRAINED, fine_tune: check } });

    it('says whether it passed and by how much, after Trained on, in the Live version card\'s rows and on a phone\'s line under the boxes', async () => {
        answer({ listing: listingOf([fineTuned({ passed: true, by: 0.0021, slack: 0.005 })], 6) });
        await open();

        expect(rowsOf(cardOf('Live version'))).toEqual([['Trained on', 'Oct 5 – Oct 19'], ['Fine-tune check', 'Passed, 0.002 better']]);
        expect(document.querySelector('.model-fine-tune-line')).toHaveTextContent(/^Fine-tune checkPassed, 0\.002 better$/);
        expect(underBoxes().slice(-2)).toEqual(['model-trained-line', 'model-trained-line model-fine-tune-line']);
    });

    it('says how much worse a fine-tune that failed did, past the gap allowed', async () => {
        answer({ listing: listingOf([fineTuned({ passed: false, by: -0.0079, slack: 0.005 })], 6) });
        await open();

        expect(rowsOf(cardOf('Live version'))).toContainEqual(['Fine-tune check', 'Failed, 0.008 worse, past the 0.005 allowed']);
    });

    it('says nothing of it where the listing gives no check, as before format 6', async () => {
        answer({ listing: listingOf([fineTuned(null)], 6) });
        await open();

        expect(screen.queryByText('Fine-tune check')).toBeNull();
        expect(document.querySelector('.model-fine-tune-line')).toBeNull();
    });
});

describe('what the live version trained on, from format 4 (#295)', () => {
    function noteOf(at) {
        const row = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-boxes');

        return row.querySelectorAll('.stream-focus-figure-label')[at];
    }

    it('says it as its first and last days, in the Live version card\'s rows on a wide screen and on a phone\'s line under the boxes (#315)', async () => {
        answer({ listing: listingOf([modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } })], 4) });
        await open();

        expect(rowsOf(cardOf('Live version'))).toEqual([['Trained on', 'Oct 5 – Oct 19']]);
        expect(noteOf(0)).not.toHaveAccessibleDescription();
        expect(document.querySelector('.model-trained-line')).toHaveTextContent(/^Trained onOct 5 – Oct 19$/);
    });

    it('says a version that learned from one day as that day', async () => {
        answer({ listing: listingOf([modelOf({ live: { since: '2026-10-09', kind: 'first', days: { ...TRAINED, training: 1, first: '2026-10-08', last: '2026-10-08' } } })], 4) });
        await open();

        expect(rowsOf(cardOf('Live version'))).toContainEqual(['Trained on', 'Oct 8']);
    });

    it('says it of one taken down, last under a phone\'s boxes, after why it was (#300)', async () => {
        answer({
            listing: listingOf([downModelOf({
                live: { since: '2026-10-09', kind: 'first', days: TRAINED },
                down: { since: '2026-10-23', reason: 'not_ahead', days: null, in_a_row: null },
            })], 4),
        });
        await open('lagging');

        expect(noteOf(0)).toHaveAccessibleDescription('It went live without beating the baseline.');
        expect(underBoxes().slice(-3)).toEqual([
            'It went live without beating the baseline. Nothing predicts until a new version beats the baseline on the days it was tested on.',
            'model-checks-block',
            'model-trained-line',
        ]);
    });

    it('says nothing of it where the listing gives none, as before format 4', async () => {
        answer();
        await open();

        expect(screen.queryByText('Trained on')).toBeNull();
        expect(document.querySelector('.model-trained-line')).toBeNull();
        expect(noteOf(0)).not.toHaveAccessibleDescription();
    });
});

describe('the summary, on a phone', () => {
    const RETRAINS = { 1: { kind: 'weekly', went_live: true }, 3: { kind: 'weekly' } };
    const WENT = 'Of every nightly attempt, how many went live and replaced the version in charge.';

    //
    // the row of boxes a phone shows in place of the cards (#253)
    //
    function boxes() {
        const row = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-boxes');

        return [...row.querySelectorAll('.stream-focus-figure')];
    }

    //
    // a box's name as a phone shows it: its shorter one, where it has one
    //
    function named(box) {
        const label = box.querySelector('.stream-focus-figure-label');

        return (label.querySelector('.stream-focus-short') || label).textContent;
    }

    const values = () => boxes().map((box) => box.querySelector('.stream-focus-figure-value'));
    const notes = () => boxes().map((box) => box.querySelector('.stream-focus-figure-label'));

    //
    // a box's value as a phone shows it: its shorter one, where it has one, as
    // a live version's day does (#320)
    //
    const shown = (value) => (value.querySelector('.stream-focus-short') || value).textContent;

    it('draws the three figures as one row of boxes, a name over a value', async () => {
        answer({ history: historyOf(4, RETRAINS) });

        await open();

        expect(boxes()).toHaveLength(3);
        expect(boxes().map(named)).toEqual(['Live version', 'Went live', 'Loss']);
        expect(values().map(shown)).toEqual(['Oct 10', '4 of 30', '1.600']);
    });

    it('keeps the cards\' names for the screens with room for them', async () => {
        answer();

        await open();

        expect(boxes()[1].querySelector('.stream-focus-long')).toHaveTextContent('Attempts that went live');
        expect(boxes()[2].querySelector('.stream-focus-long')).toHaveTextContent('Loss, last 20 days');
    });

    it('shortens the live version\'s day to its month and day, a new model\'s too, and keeps its weekday for the screens with room for it (#320)', async () => {
        //
        // pt-gnn's live version from its Oct 27 night, which took over, its
        // test run the morning of Wed Oct 28
        //
        answer({ listing: listingOf([modelOf({ live: { since: '2026-10-27', kind: 'nightly' } })]), history: ptGnnHistory() });

        const { unmount } = await open();

        expect(values()[0].querySelector('.stream-focus-short')).toHaveTextContent(/^Oct 28$/);
        expect(values()[0].querySelector('.stream-focus-long')).toHaveTextContent(/^Wed Oct 28$/);
        expect(named(boxes()[0])).toBe('Live version');

        unmount();
        answer();
        await open('fresh');

        expect(values()[0].querySelector('.stream-focus-short')).toHaveTextContent(/^Oct 6$/);
        expect(values()[0].querySelector('.stream-focus-long')).toHaveTextContent(/^Tue Oct 6$/);
    });

    it('shortens the date the listing says it went live too, from format 19 on (#384)', async () => {
        answer({ listing: listingOf([modelOf({ live: WENT_LATE })]) });
        await open();

        expect(values()[0].querySelector('.stream-focus-short')).toHaveTextContent(/^Dec 27$/);
        expect(values()[0].querySelector('.stream-focus-long')).toHaveTextContent(/^Sun Dec 27$/);
    });

    it('says \'in charge\' under a Live or a New model\'s day, in its box itself, and nothing under the other two boxes (#334)', async () => {
        answer({ history: historyOf(4, RETRAINS) });

        const { unmount } = await open();
        const subs = () => boxes().map((box) => box.querySelector('.stream-focus-figure-sub'));

        expect(subs()[0]).toHaveTextContent(/^in charge$/);
        expect(boxes()[0].lastElementChild).toBe(subs()[0]);
        expect(subs().slice(1)).toEqual([null, null]);
        expect(named(boxes()[0])).toBe('Live version');
        expect(values()[0]).not.toHaveTextContent('in charge');

        unmount();
        answer();
        await open('fresh');

        expect(subs()[0]).toHaveTextContent(/^in charge$/);
        expect(notes()[0]).toHaveAccessibleDescription('Its first version, not yet beaten.');
    });

    it('says nothing of a version in charge in a taken-down or a retired model\'s box, which has none (#334)', async () => {
        answer({ listing: listingOf([downModelOf()]) });

        const { unmount } = await open('lagging');

        expect(boxes()[0].querySelector('.stream-focus-figure-sub')).toBeNull();

        unmount();
        answer({ history: testedMonday() });
        await open('beater');

        expect(boxes()[0].querySelector('.stream-focus-figure-sub')).toBeNull();
    });

    it('gives a retired model\'s box no live version\'s day, only when it retired, and says in its note when its last version went live (#320)', async () => {
        answer({ history: testedMonday() });
        await open('beater');

        expect(values()[0].querySelector('.stream-focus-short')).toBeNull();
        expect(values()[0]).toHaveTextContent(/^Retired Oct 2$/);
        expect(notes()[0]).toHaveAccessibleDescription('Its last version went live Mon Oct 12.');
    });

    it('moves the line under each card\'s value into its box\'s note, as a sentence, after what the score measures (#265)', async () => {
        answer({ history: historyOf(4, RETRAINS) });

        await open();

        expect(notes()[0]).not.toHaveAccessibleDescription();
        expect(boxes()[0].querySelector('svg')).toBeNull();
        expect(notes()[1]).toHaveAccessibleDescription(`${WENT} Weekly retrains: 1 of 2.`);
        expect(notes()[2]).toHaveAccessibleDescription(`${LOSS_NOTE} 1st of 3 Next-day direction models.`);
    });

    it('says the score\'s name and how it stands against the baseline first under the boxes, with the arrow (#300)', async () => {
        answer();

        await open();

        const line = document.querySelector('.model-score-line');

        expect(line).toHaveTextContent('Loss, last 20 days: ▲ 0.060 better than baseline, 1.660');
        expect(line).toHaveClass('model-gap-better');
        expect(line.querySelector('.model-gap-arrow')).toHaveTextContent('▲');
        expect(underBoxes()[0]).toBe(line.textContent);
    });

    it('puts under the boxes the score\'s line, loss\'s parts, why it was taken down, its checks, and what it trained on, in that order (#300)', async () => {
        answer({
            listing: listingOf([downModelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } })], 4),
            track: trackOf(5, '2026-09-01', () => 1.6),
        });

        await open('lagging');

        expect(underBoxes()).toEqual([
            'Loss, last 20 days: ▼ 0.040 worse than baseline, 1.660',
            SCORED_LINE,
            'model-parts',
            'Worse than the baseline 5 scored days in a row. Nothing predicts until a new version beats the baseline on the days it was tested on.',
            'model-checks-block',
            'model-trained-line',
        ]);
    });

    it('says only what going live is where there are no weekly retrains, or no history', async () => {
        answer({ history: null });

        await open();

        expect(notes()[1]).toHaveAccessibleDescription(WENT);
    });

    it('says under the score\'s line, in a line of its own, that it is how the published predictions did (#318)', async () => {
        answer();

        await open();

        const scored = document.querySelector('.model-summary-details > .model-score-scored');

        expect(scored.previousElementSibling).toHaveClass('model-score-line');
        expect(scored).toHaveTextContent(SCORED_LINE);
        expect(underBoxes().slice(0, 2)).toEqual(['Loss, last 20 days: ▲ 0.060 better than baseline, 1.660', SCORED_LINE]);
    });

    it('says only what the score measures where there is nothing to say beside it', async () => {
        answer({ listing: listingOf([modelOf({ score: null, baseline: null })]) });

        await open();

        expect(values()[2]).toHaveTextContent('–');
        expect(notes()[2]).toHaveAccessibleDescription(LOSS_NOTE);
    });

    it('starts the score\'s note with what the score picked measures', async () => {
        answer();

        await open('pt-gnn', { scores: { direction: 'acc_up' } });

        expect(notes()[2]).toHaveAccessibleDescription(`${scoreOf('acc_up').note} 2nd of 3 Next-day direction models.`);
        expect(document.querySelector('.model-score-line')).toHaveTextContent('Up/down accuracy, last 20 days: ▲ 2.0 pts better than baseline, 52.0%');
    });

    it('colors the attempts blue, and the score green where it beats the baseline', async () => {
        answer();

        await open();

        expect(values()[0].className).toBe('stream-focus-figure-value');
        expect(values()[1]).toHaveClass('stream-focus-figure-total');
        expect(values()[2]).toHaveClass('stream-focus-figure-good');
    });

    it('colors the score red where the baseline beats it, and leaves it uncolored where the two are level', async () => {
        answer({ listing: listingOf([modelOf({ baseline: { loss: 1.5, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.5 } })]) });

        const { unmount } = await open();

        expect(values()[2]).toHaveClass('stream-focus-figure-bad');

        unmount();
        answer({ listing: listingOf([modelOf({ baseline: { loss: 1.6001, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.5 } })]) });

        await open();

        expect(values()[2].className).toBe('stream-focus-figure-value');
    });
});

describe('the score\'s name on its card (#265)', () => {
    //
    // the name over a wide screen's score card
    //
    function named(label) {
        const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

        return within(cards).getByText(label);
    }

    it.each(SCORES.map((score) => [score.key, score.label, score.note]))('carries %s\'s note', async (key, label, note) => {
        answer();
        await open('pt-gnn', { scores: { direction: key } });

        expect(named(`${label}, last 20 days`)).toHaveAccessibleDescription(note);
        expect(named(`${label}, last 20 days`).querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('can be reached from the keyboard, and shows its note under the pointer', async () => {
        answer();
        await open();

        expect(named('Loss, last 20 days')).toHaveAttribute('tabindex', '0');

        await userEvent.hover(named('Loss, last 20 days'));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(LOSS_NOTE);
    });

    it('carries it while the score is so far, for a new model', async () => {
        answer();
        await open('fresh');

        expect(named('Loss, 6 days so far')).toHaveAccessibleDescription(LOSS_NOTE);
    });
});

describe('loss, part by part (#265)', () => {
    //
    // a track record whose newest 20-day loss is the listing's 1.600, against the
    // baseline's 1.660, as the trainer's are: every day's loss 1.6
    //
    const steady = () => trackOf(5, '2026-09-01', () => 1.6);

    //
    // the parts' rows under a wide screen's score card, or under a phone's boxes:
    // the stylesheet shows one or the other
    //
    function rowsIn(where) {
        const list = screen.getByRole('region', { name: 'Summary' }).querySelector(`.model-summary-${where} .model-parts`);

        return list ? [...list.querySelectorAll('.model-part')] : [];
    }

    const read = (row) => [
        row.querySelector('.model-part-name').textContent,
        row.querySelector('.model-part-value').textContent,
        row.querySelector('.model-part-gap').textContent,
    ];

    //
    // how far a part stands from the baseline's, as its line prints it, signed:
    // positive where it is better
    //
    const signedGap = (text) => (text.startsWith('▼') ? -1 : 1) * Number(text.match(/([0-9.]+)/)[1]);

    //
    // the score's card's figure, and how far it stands from the baseline's in
    // the line under it
    //
    function figures() {
        const card = within(screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards'))
            .getByText('Loss, last 20 days')
            .closest('.model-stat');

        return {
            score: Number(card.querySelector('.model-stat-value').textContent),
            gap: signedGap(card.querySelector('.model-stat-detail').textContent),
        };
    }

    it('shows the three under the score\'s card while Loss is picked, each with how far it stands from the baseline\'s (#300)', async () => {
        answer({ track: steady() });
        await open();

        expect(rowsIn('cards').map(read)).toEqual([
            ['Up or down', '0.720', '▼ 0.020 worse'],
            ['Beats the average stock', '0.620', '▲ 0.073 better'],
            ['Size of the move', '0.260', '▲ 0.007 better'],
        ]);
        expect(within(screen.getByRole('region', { name: 'Summary' })).getAllByRole('list', { name: 'Loss, part by part' })).toHaveLength(2);
    });

    it('adds the three up to the figure, and how far each stands from the baseline\'s up to the figure\'s own, within 0.001', async () => {
        answer({ track: steady() });
        await open();

        const sum = (values) => values.reduce((total, value) => total + value, 0);
        const values = rowsIn('cards').map((row) => Number(row.querySelector('.model-part-value').textContent));
        const gaps = rowsIn('cards').map((row) => signedGap(row.querySelector('.model-part-gap').textContent));

        expect(Math.abs(sum(values) - figures().score)).toBeLessThanOrEqual(0.001);
        expect(Math.abs(sum(gaps) - figures().gap)).toBeLessThanOrEqual(0.001);
    });

    it('marks each part better or worse than the baseline\'s, as the card\'s own line is, the arrow alone in its color (#300)', async () => {
        answer({ track: steady() });
        await open();

        expect(rowsIn('cards').map((row) => row.querySelector('.model-part-gap').className)).toEqual([
            'model-part-gap model-gap-worse',
            'model-part-gap model-gap-better',
            'model-part-gap model-gap-better',
        ]);
        expect(rowsIn('cards').map((row) => row.querySelector('.model-gap-arrow').textContent)).toEqual(['▼', '▲', '▲']);
    });

    it('calls a part level with the baseline\'s so, with no arrow', async () => {
        const track = steady();
        const last = track[track.length - 1];

        last.baseline_average = { ...last.baseline_average, up_log_loss: last.average.up_log_loss };
        answer({ track: track });
        await open();

        expect(rowsIn('cards')[0].querySelector('.model-part-gap')).toHaveTextContent(/^level$/);
        expect(rowsIn('cards')[0].querySelector('.model-part-gap')).toHaveClass('model-gap-level');
        expect(rowsIn('cards')[0].querySelector('.model-gap-arrow')).toBeNull();
    });

    it('shows the same rows under the boxes on a phone', async () => {
        answer({ track: steady() });
        await open();

        expect(rowsIn('boxes').map(read)).toEqual(rowsIn('cards').map(read));
    });

    it('takes them from the track record\'s newest day: its 20-day averages', async () => {
        //
        // a 25th day's loss of 1.7, whose move is 0.36: the newest 20-day
        // average of the move takes in 19 days of 0.26 and that one
        //
        const track = trackOf(25, '2026-09-01', (at) => (at === 24 ? 1.7 : 1.6));

        answer({ track: track });
        await open();

        const gap = Number(formatScore(0.267, 'loss')) - Number(formatScore(0.265, 'loss'));

        expect(read(rowsIn('cards')[2])).toEqual(['Size of the move', formatScore(0.265, 'loss'), `▲ ${formatGap(gap, 'loss')} better`]);
    });

    it('leaves out the baseline\'s side of a part the baseline has none of', async () => {
        const track = steady();
        const last = track[track.length - 1];

        last.baseline_average = { ...last.baseline_average, beats_log_loss: null };
        answer({ track: track });
        await open();

        expect(rowsIn('cards')[1].querySelector('.model-part-value')).toHaveTextContent('0.620');
        expect(rowsIn('cards')[1].querySelector('.model-part-gap')).toBeNull();
    });

    it.each(['auc_up', 'auc_beats', 'acc_up'])('shows none with %s picked', async (score) => {
        answer({ track: steady() });
        await open('pt-gnn', { scores: { direction: score } });

        expect(document.querySelector('.model-parts')).toBeNull();
    });

    it('shows none for a track record written before them, and the rest of the page as it is', async () => {
        answer({ track: olderTrackOf() });
        await open();

        expect(document.querySelector('.model-parts')).toBeNull();
        expect(figures().score).toBe(1.6);
        expect(screen.getByRole('heading', { name: ATTEMPTS_TITLE })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Track record: Loss' })).toBeInTheDocument();
    });

    it('shows none while the track record is on its way', async () => {
        loadListing.mockResolvedValue(listingOf());
        loadReport.mockImplementation((name, kind) => (kind === 'history' ? Promise.resolve(historyOf()) : new Promise(() => {})));

        await open();

        expect(screen.getByText('Loading the track record…')).toBeInTheDocument();
        expect(document.querySelector('.model-parts')).toBeNull();
    });

    it.each([['could not be had', null], ['has no days yet', []]])('shows none where the track record %s', async (name, track) => {
        answer({ track: track });
        await open();

        expect(document.querySelector('.model-parts')).toBeNull();
        expect(figures().score).toBe(1.6);
    });
});

describe('each card\'s rows on a wide screen (#267)', () => {
    //
    // a history whose seventh night, Oct 9, is the one pt-gnn's live version went
    // live on, with a loss 0.010 lower than the version before it
    //
    const wentOn = () => historyOf(7, { 6: { went_live: true, attempt: { loss: 1.59 }, live: { loss: 1.6 } } });
    const keys = (rows) => rows.map((row) => row.key);

    it('splits each card into its top part, then its rows under a rule, and puts nothing under the cards', async () => {
        answer({ listing: listingOf([modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } })], 4) });
        await open();

        const cards = [...document.querySelectorAll('.model-summary-cards > *')];

        expect(cards).toHaveLength(3);
        cards.forEach((card) => {
            expect(card).toHaveClass('model-stat');
            expect([...card.children].map((part) => part.className)).toEqual(['model-stat-head', 'model-stat-body']);
        });
    });

    it('draws the Live version card\'s top part alone where it has no rows and no checks (#315)', async () => {
        answer();
        await open();

        expect([...cardOf('Live version').children].map((part) => part.className)).toEqual(['model-stat-head']);
    });

    describe('Live version', () => {
        it('has no row of what it beat the version it replaced by, nor of when the model first predicted (#315)', async () => {
            answer({ history: wentOn() });
            await open('pt-gnn', { scores: { direction: 'auc_up' } });

            expect(rowsOf(cardOf('Live version'))).toEqual([]);
            expect(cardOf('Live version')).not.toHaveTextContent(/Beat the version|First predicted/);
        });

        it('has no rows where the listing says nothing of what it trained on and it is handed no holds', () => {
            expect(liveRows(modelOf())).toEqual([]);
            expect(liveRows(modelOf(), '')).toEqual([]);
        });

        it('gives a retired model no checks, though the listing has them', () => {
            expect(liveRows(modelOf({ retired: '2026-10-02', behind: behindOf() }))).toEqual([]);
        });

        it('says what the live version trained on, from format 4, as its first and last days (#295, #315)', () => {
            const rows = liveRows(modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } }));

            expect(rows).toEqual([{ key: 'trained', name: 'Trained on', value: 'Oct 5 – Oct 19' }]);
        });

        it('says first which holds a stock model predicts, where it is handed them (#300)', () => {
            const rows = liveRows(modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } }), '1, 5 and 20 days');

            expect(keys(rows)).toEqual(['predicts', 'trained']);
            expect(rows[0]).toEqual({ key: 'predicts', name: 'Predicts', value: '1, 5 and 20 days' });
        });

        it('says so of one taken down or retired too, as it says what the version that predicted learned from (#295)', () => {
            const live = { since: '2026-10-09', kind: 'nightly', days: TRAINED };

            expect(keys(liveRows(downModelOf({ live: live, behind: [] })))).toEqual(['trained']);
            expect(keys(liveRows(modelOf({ live: live, retired: '2026-10-20' })))).toEqual(['trained']);
        });

        it('says nothing of it where the listing gives none, as before format 4 (#295)', () => {
            expect(liveRows(modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: null } }))).toEqual([]);
        });

        it('says nothing of what made the live version, the trainer\'s words (#315), but how a first version or a retired model\'s came to be, or for one taken down, why (#300)', () => {
            expect(liveLine(modelOf())).toBe('');
            expect(liveLine(modelOf({ live: { since: '2026-10-12', kind: 'weekly' } }))).toBe('');
            expect(liveLine(modelOf({ scored_days: 6, live: { since: '2026-10-09', kind: 'nightly' } }))).toBe('');
            expect(liveLine(modelOf({ live: { since: '2026-10-05', kind: 'first' } }))).toBe('its first version, not yet beaten');
            expect(liveLine(modelOf({ live: { since: null, kind: null } }))).toBe('its first version, not yet beaten');
            expect(liveLine(modelOf({ retired: '2026-10-02' }))).toBe('its last version went live Sat Oct 10');
            expect(liveLine(downModelOf())).toBe('Worse than the baseline 5 scored days in a row.');
        });

        it('says why for every take-down, a check\'s too, which the checks\' table no longer names (#295, #300)', () => {
            const downFor = (reason) => downModelOf({ down: { since: '2026-10-23', reason: reason, days: null, in_a_row: null } });

            expect(liveLine(downFor('not_ahead'))).toBe('It went live without beating the baseline.');
            expect(liveLine(downFor('track_record'))).toBe('Its track record showed nothing better than the baseline.');
            expect(liveLine(downModelOf({ down: { since: '2026-10-19', reason: 'worse', days: 1, in_a_row: 5, hold: 5 } })))
                .toBe('Its 5-day hold did worse than the baseline 5 scored days in a row.');
        });
    });

    describe('Attempts that went live', () => {
        it('counts each kind that went live, then says how the newest night went, and when it started, its day too (#327), and how long it took', async () => {
            answer({ history: timedHistoryOf({ 4: { went_live: true } }) });
            await open();

            const card = cardOf('Attempts that went live');

            expect(card.querySelector('.model-stat-head')).toHaveTextContent(/of every nightly update and weekly retrain$/);
            expect(rowsOf(card)).toEqual([
                ['Nightly updates', '1 of 5 went live'],
                ['Last attempt', 'Sat Oct 17, took over'],
                ['Started', 'Sat Oct 17, 3:58 AM ET'],
                ['Took', '9 min 52 s'],
            ]);
        });

        it('names the newest night for the morning its test ran, and says it took over or was kept back (#318)', () => {
            const rows = (history) => attemptRows(history).find((row) => row.key === 'last').value;

            expect(rows(historyOf(2))).toBe('Sat Oct 3, kept back');
            expect(rows(historyOf(2, { 1: { went_live: true, tested: '2026-10-05' } }))).toBe('Mon Oct 5, took over');
        });

        it('says last that attempts are judged on the 1-day hold, for a stock model with holds (#300)', () => {
            expect(attemptRows(historyOf(2), true).map((row) => [row.name, row.value])).toEqual([
                ['Nightly updates', '0 of 2 went live'],
                ['Last attempt', 'Sat Oct 3, kept back'],
                ['Judged on', 'the 1-day hold'],
            ]);
            expect(attemptRows(historyOf(2)).map((row) => row.key)).not.toContain('judged');
        });

        it('has no row of the newest night\'s test loss, which read as a second answer beside the score card\'s, on a first night too (#320)', () => {
            [historyOf(2), historyOf(1, { 0: { live: { loss: null } } })].forEach((history) => {
                expect(attemptRows(history).map((row) => row.key)).not.toContain('loss');
                expect(attemptRows(history).map((row) => row.name)).not.toContain('Its test loss');
            });
        });

        it('has no times for a night before Oct 15, and a row for weekly retrains only where there were some', async () => {
            answer({ history: historyOf(4, { 1: { kind: 'weekly', went_live: true }, 3: { kind: 'weekly' } }) });
            await open();

            expect(rowsOf(cardOf('Attempts that went live'))).toEqual([
                ['Nightly updates', '0 of 2 went live'],
                ['Weekly retrains', '1 of 2 went live'],
                ['Last attempt', 'Wed Oct 7, kept back'],
            ]);
        });

        describe('how long the newest night took, its fine-tuning counted in (#318, #324)', () => {
            //
            // the Took row's value, and the note on its info icon, or null where
            // it has none
            //
            function took() {
                const row = [...cardOf('Attempts that went live').querySelectorAll('.model-stat-row')]
                    .find((each) => each.firstChild.textContent === 'Took');

                return { value: row.lastChild.textContent, noted: row.querySelector('.model-noted') };
            }

            it('gives pt-gnn\'s Oct 27 night\'s whole time, its fine-tuning counted in, with a note giving each part', async () => {
                answer({ history: ptGnnHistory() });
                await open();

                expect(took().value).toBe('54 min 10 s');
                expect(took().noted).toHaveAccessibleDescription(
                    '43 min 13 s for the new version’s training and test, then 10 min 58 s fine-tuning it.'
                );
                expect(took().noted.querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
            });

            it('shows its note under the pointer, as every note on the page does', async () => {
                answer({ history: ptGnnHistory() });
                await open();

                await userEvent.hover(took().noted);

                expect(await screen.findByRole('tooltip')).toHaveTextContent(/^43 min 13 s .* then 10 min 58 s fine-tuning it\.$/);
            });

            it('gives a night with no second pass its first pass\'s time, as before, with no note', async () => {
                answer({ history: ptGnnHistory().slice(0, -1) });
                await open();

                expect(took()).toEqual({ value: '54 min 30 s', noted: null });
            });

            it('counts a fine-tuning whose version did not go live, and says the tested version went live instead', async () => {
                const history = ptGnnHistory();

                history[history.length - 1] = { ...history[history.length - 1], trained_again: false };
                answer({ history: history });
                await open();

                expect(took().value).toBe('54 min 10 s');
                expect(took().noted).toHaveAccessibleDescription(
                    '43 min 13 s for the new version’s training and test, then 10 min 58 s fine-tuning it. The tested version went live instead.'
                );
            });

            it('counts none for a negative or unreadable second pass', () => {
                const last = (again) => attemptRows(historyOf(5, { 4: { trained_again_seconds: again } }, '2026-10-12'))
                    .find((row) => row.key === 'took').value;

                [-3, null, NaN].forEach((again) => {
                    const { container } = render(<>{last(again)}</>);

                    expect(container).toHaveTextContent(/^9 min 52 s$/);
                    expect(container.querySelector('.model-noted')).toBeNull();
                });
            });
        });

        it.each([['could not be had', null], ['has no nights yet', []]])('says what its count is of, and has no rule or rows, where the history %s', async (name, history) => {
            answer({ history: history });
            await open();

            const card = cardOf('Attempts that went live');

            expect(card.querySelector('.model-stat-head')).toHaveTextContent(/of every nightly update and weekly retrain$/);
            expect(card.querySelector('.model-stat-body')).toBeNull();
            expect(attemptRows(history)).toEqual([]);
        });
    });

    describe('the score', () => {
        //
        // a track record whose newest 20-day loss is the listing's, as the
        // parts' own cases use
        //
        const steady = () => trackOf(5, '2026-09-01', () => 1.6);

        it('puts its place among its task\'s models first, then at its foot the parts under a heading of their own, under its rule (#272, #300)', async () => {
            answer({ track: steady() });
            await open();

            const body = cardOf('Loss, last 20 days').querySelector('.model-stat-body');

            expect([...body.children].map((part) => part.className)).toEqual(['model-stat-rows', 'model-stat-group']);
            expect(rowsOf(body)).toEqual([['Among Next-day direction models', '1st of 3']]);
            expect(body.querySelector('.model-stat-group-head')).toHaveTextContent('Loss, part by part');
            expect(body.querySelector('.model-stat-group > .model-parts')).not.toBeNull();
            expect(cardOf('Loss, last 20 days').querySelector('.model-stat-head')).not.toHaveTextContent('Next-day direction models');
        });

        it('says last over its rule that the score is how the published predictions did, scored after the fact, on any score (#318)', async () => {
            answer({ track: steady() });
            await open('pt-gnn', { scores: { direction: 'acc_up' } });

            const head = cardOf('Up/down accuracy, last 20 days').querySelector('.model-stat-head');

            expect(head.lastElementChild).toHaveClass('model-stat-scored');
            expect(head.lastElementChild).toHaveTextContent(/^How its published predictions did, scored after the fact\.$/);
            expect(SCORED_LINE).toBe('How its published predictions did, scored after the fact.');
            expect(document.querySelectorAll('.model-stat-scored')).toHaveLength(1);
        });

        it('gives the only model of its task no place, and keeps the heading and the parts', async () => {
            answer({ listing: listingOf([modelOf()]), track: steady() });
            await open();

            const body = cardOf('Loss, last 20 days').querySelector('.model-stat-body');

            expect([...body.children].map((part) => part.className)).toEqual(['model-stat-group']);
            expect(rowsOf(body)).toEqual([]);
        });

        it('keeps its place, and has no heading or parts, with another score picked', async () => {
            answer({ track: steady() });
            await open('pt-gnn', { scores: { direction: 'auc_up' } });

            const body = cardOf('Up/down AUC, last 20 days').querySelector('.model-stat-body');

            expect(rowsOf(body)).toEqual([['Among Next-day direction models', '1st of 3']]);
            expect(body.querySelector('.model-parts')).toBeNull();
        });

        it.each([['written before the parts', olderTrackOf], ['that could not be had', () => null]])('has no heading for a track record %s, which has no parts to head (#272)', async (name, track) => {
            answer({ track: track() });
            await open();

            expect(rowsOf(cardOf('Loss, last 20 days'))).toEqual([['Among Next-day direction models', '1st of 3']]);
        });
    });
});

describe('the score picker', () => {
    it('hands the score picked up, with the model\'s task, for both pages to show (#279)', async () => {
        const onScore = jest.fn();

        answer();
        await open('pt-gnn', { onScore: onScore });

        await userEvent.click(screen.getByRole('button', { name: 'Up/down AUC' }));

        expect(onScore).toHaveBeenCalledWith('direction', 'auc_up');
    });

    it('changes nothing, and breaks nothing, picked where no store listens (#279)', async () => {
        loadListing.mockResolvedValue(optionsListingOf());
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));
        await open('pt-options');

        await userEvent.click(screen.getByRole('button', { name: 'Profit AUC' }));
        await userEvent.click(screen.getByRole('button', { name: '20 days' }));

        expect(screen.getByRole('button', { name: 'Loss' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: '1 day' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('shows the score it is handed as picked', async () => {
        answer();

        await open('pt-gnn', { scores: { direction: 'auc_beats' } });

        expect(screen.getByRole('button', { name: 'Beat-the-average AUC' })).toHaveAttribute('aria-pressed', 'true');
    });
});

describe('a report that is not in', () => {
    it('says each is loading while it is on its way', async () => {
        loadListing.mockResolvedValue(listingOf());
        loadReport.mockReturnValue(new Promise(() => {}));

        await open();

        expect(screen.getByText('Loading the nightly attempts…')).toBeInTheDocument();
        expect(screen.getByText('Loading the track record…')).toBeInTheDocument();
    });

    it('draws each one\'s card under its title while it is on its way, and says so to a screen reader (#274)', async () => {
        loadListing.mockResolvedValue(listingOf());
        loadReport.mockReturnValue(new Promise(() => {}));

        await open();

        const lines = screen.getAllByRole('status');

        expect(lines.map((line) => line.textContent)).toEqual(['Loading the nightly attempts…', 'Loading the track record…']);
        lines.forEach((line) => expect(line).toHaveClass('visually-hidden'));
        expect([...document.querySelectorAll('.model-chart-pending')]
            .map((frame) => frame.closest('.model-card').querySelector('.model-fold').textContent))
            .toEqual([ATTEMPTS_TITLE, 'Track record']);
    });

    it('says each could not be loaded where it could not be had', async () => {
        answer({ history: null, track: null });

        await open();

        expect(screen.getByText('The nightly attempts could not be loaded.')).toBeInTheDocument();
        expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
    });

    it('says each has nothing in it yet where it is empty', async () => {
        answer({ history: [], track: [] });

        await open();

        expect(screen.getByText('No nightly attempts yet.')).toBeInTheDocument();
        expect(screen.getByText('No days scored yet.')).toBeInTheDocument();
    });
});

describe('another model beside the track record', () => {
    const legendOfTrack = () => within(screen.getByRole('region', { name: 'Track record: Loss' })).getByRole('list', { name: 'Legend' });

    it('is asked for when it is picked, and drawn once it is in', async () => {
        answer();
        await open();

        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Compare with' }), 'tables');

        expect(loadReport).toHaveBeenLastCalledWith('tables', 'track-record', 20);
        expect(within(legendOfTrack()).getByText('tables')).toHaveClass('model-legend-name');
    });

    it('offers the other models of its task only, by name', async () => {
        answer();
        await open();

        expect(within(screen.getByRole('combobox', { name: 'Compare with' })).getAllByRole('option').map((option) => option.textContent))
            .toEqual(['No other model', 'fresh', 'tables']);
    });

    it('lets go of one that lands after another was picked', async () => {
        const slow = deferred();

        answer();
        await open();

        loadReport.mockImplementation((name) => (name === 'tables' ? slow.promise : Promise.resolve(trackOf())));

        const menu = screen.getByRole('combobox', { name: 'Compare with' });

        await userEvent.selectOptions(menu, 'tables');
        await userEvent.selectOptions(menu, 'fresh');
        await act(async () => slow.resolve(null));

        expect(screen.queryByText('The track record of tables could not be loaded.')).toBeNull();
        expect(within(legendOfTrack()).getByText('fresh')).toBeInTheDocument();
    });

    it('asks for nothing when none is picked', async () => {
        answer();
        await open();

        const menu = screen.getByRole('combobox', { name: 'Compare with' });

        await userEvent.selectOptions(menu, 'tables');
        loadReport.mockClear();
        await userEvent.selectOptions(menu, '');

        expect(loadReport).not.toHaveBeenCalled();
    });
});

describe('the went-live ticks', () => {
    it('mark the track record on each night the history says a version went live', async () => {
        answer({
            history: historyOf(3, { 0: { day: '2026-09-02', went_live: true }, 2: { day: '2026-09-04', went_live: true } }),
            track: trackOf(5),
        });

        const { container } = await open();

        expect(container.querySelectorAll('.model-track .model-went-live')).toHaveLength(2);
    });

    it('mark nothing while the history is not in', async () => {
        answer({ history: null });

        const { container } = await open();

        expect(container.querySelector('.model-went-live')).toBeNull();
    });
});

describe('an options model (#279)', () => {
    //
    // a format 3 listing, pt-options' history, and thirty days of its track
    // record, the last four without their 5-day results and the last nineteen
    // without their 20-day ones -- see optionsTrackOf
    //
    function options({ listing = optionsListingOf(), track = optionsTrackOf(30) } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => {
            if (kind === 'history') {
                return Promise.resolve(name === 'pt-options' ? optionsHistoryOf() : historyOf());
            }

            return Promise.resolve(name === 'pt-options' ? track : withTop10(trackOf()));
        });
    }

    function stat(label) {
        const cards = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards');

        return within(cards).getByText(label).closest('.model-stat');
    }

    const picker = (name) => within(screen.getByRole('group', { name: name })).getAllByRole('button');
    const pressed = (name) => picker(name).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const trackOn = () => document.querySelector('.model-track .model-chart').getAttribute('aria-label');

    describe('its scores', () => {
        it('are its task\'s own, in its picker, which hands one up with its task', async () => {
            const onScore = jest.fn();

            options();
            await open('pt-options', { onScore: onScore });

            expect(picker('Score').map((button) => button.textContent)).toEqual(['Loss', 'Profit AUC', 'Top 10 gain', 'Top 10 wins']);

            await userEvent.click(screen.getByRole('button', { name: 'Profit AUC' }));

            expect(onScore).toHaveBeenCalledWith('option-picks', 'profit_auc');
        });

        it('show its own loss, beside its baseline\'s, under its task\'s note, and its two parts at the card\'s foot (#322)', async () => {
            options();
            await open('pt-options');

            const newest = optionsTrackOf(30).slice(-1)[0];
            const card = stat('Loss, last 20 days');

            expect(card.querySelector('.model-stat-value')).toHaveTextContent('0.840');
            expect(card).toHaveTextContent('0.040 better than baseline, 0.880');
            expect(within(card).getByText('Loss, last 20 days')).toHaveAccessibleDescription(noteOf('loss', OPTIONS_TASK));
            expect(card.querySelector('.model-stat-group-head')).toHaveTextContent('Loss, part by part');
            expect([...card.querySelectorAll('.model-part')].map((row) => [row.querySelector('.model-part-name').textContent, row.querySelector('.model-part-value').textContent]))
                .toEqual([
                    ['Makes money', formatScore(newest.average.profit_log_loss_1d, 'loss')],
                    ['Size of the gain', formatScore(newest.average.gain_pinball_1d, 'loss')],
                ]);
        });

        it('show no parts of loss for a track record without their columns (#322)', async () => {
            const without = (scores) => Object.fromEntries(Object.entries(scores).filter(([key]) => !/^(profit_log_loss|gain_pinball)_/.test(key)));

            options({ track: optionsTrackOf(30).map((row) => ({ ...row, average: without(row.average), baseline_average: without(row.baseline_average) })) });
            await open('pt-options');

            expect(stat('Loss, last 20 days').querySelector('.model-stat-value')).toHaveTextContent('0.840');
            expect(document.querySelector('.model-parts')).toBeNull();
        });

        it.each([
            ['profit_auc', 'Profit AUC', '0.550', '0.050 better than baseline, 0.500'],
            ['top10_gain', 'Top 10 gain', '3.10%', '7.30 pts better than baseline, −4.20%'],
            ['top10_wins', 'Top 10 wins', '6.2', '2.1 better than baseline, 4.1'],
        ])('show %s picked, with no dash for a score it has', async (key, label, value, against) => {
            options();
            await open('pt-options', { scores: { 'option-picks': key } });

            expect(stat(`${label}, last 20 days`).querySelector('.model-stat-value')).toHaveTextContent(value);
            expect(stat(`${label}, last 20 days`)).toHaveTextContent(against);
            expect(within(stat(`${label}, last 20 days`)).getByText(`${label}, last 20 days`)).toHaveAccessibleDescription(noteOf(key, OPTIONS_TASK));
        });

        it('rank it among its own task\'s models alone, where it is the only one', async () => {
            options();
            await open('pt-options', { scores: { 'option-picks': 'top10_gain' } });

            expect(rowsOf(stat('Top 10 gain, last 20 days'))).toEqual([]);
        });

        it('leave a stock model\'s picker and figures as they were, the top 10\'s after its four, and its holds grayed out but 1 day (#311)', async () => {
            options();
            await open('pt-gnn', { scores: { direction: 'top10_wins' } });

            expect(picker('Score').map((button) => button.textContent))
                .toEqual(['Loss', 'Up/down AUC', 'Beat-the-average AUC', 'Up/down accuracy', 'Top 10 gain', 'Top 10 wins']);
            expect(stat('Top 10 wins, last 20 days').querySelector('.model-stat-value')).toHaveTextContent('5.6');
            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, true, true, true]);
        });
    });

    describe('its holds', () => {
        it('are picked beside the score, on the 1-day hold to start, which the track record is drawn on', async () => {
            options();
            await open('pt-options');

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
            expect(pressed('Hold')).toEqual(['1 day']);
            expect(trackOn()).toMatch(/^Loss on the 1-day hold of pt-options/);
        });

        it('hand the hold picked up', async () => {
            const onHold = jest.fn();

            options();
            await open('pt-options', { onHold: onHold });

            await userEvent.click(screen.getByRole('button', { name: '5 days' }));

            expect(onHold).toHaveBeenCalledWith(5);
        });

        it('switch the track record\'s columns to the hold picked, and leave the attempts on the plain scores', async () => {
            options();

            const { container } = await open('pt-options', { hold: 5 });

            expect(pressed('Hold')).toEqual(['5 days']);
            expect(trackOn()).toMatch(/^Loss on the 5-day hold of pt-options/);
            expect(container.querySelectorAll('.model-track .model-day-dot')).toHaveLength(26);
            expect(container.querySelector('.model-card:not(.model-track)')).not.toHaveTextContent(/hold/);
        });

        it.each([
            [5, 3, '5 days'],
            [20, 15, '20 days'],
        ])('gray out the %s-day hold where no day\'s result is in yet, and stay on the 1-day hold (#300)', async (hold, days, label) => {
            options({ track: optionsTrackOf(days) });
            await open('pt-options', { hold: hold });

            expect(screen.getByRole('button', { name: label })).toBeDisabled();
            expect(pressed('Hold')).toEqual(['1 day']);
            expect(trackOn()).toMatch(/^Loss on the 1-day hold of pt-options/);
            expect(document.querySelector('.model-track-none')).toBeNull();
        });

        it('offer a hold once the track record has a day\'s result on it, and gray out one with none, in the buttons and the phone\'s menu (#300)', async () => {
            options({ track: optionsTrackOf(15) });
            await open('pt-options');

            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, false, true]);
            expect([...document.querySelectorAll('.model-holds option:disabled')].map((option) => option.textContent)).toEqual(['20 days']);
        });

        it('gray out every hold but the first while the track record is on its way (#300)', async () => {
            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockReturnValue(new Promise(() => {}));
            await open('pt-options', { hold: 5 });

            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, true, true]);
            expect(pressed('Hold')).toEqual(['1 day']);
        });

        it('say why a hold has nothing to draw of a score whose columns on it have no day yet, under a title naming it (#300)', async () => {
            const track = optionsTrackOf(30).map((row) => ({ ...row, score: { ...row.score, top10_gain_5d: null } }));

            options({ track: track });
            await open('pt-options', { hold: 5, scores: { 'option-picks': 'top10_gain' } });

            expect(screen.getByText('No 5-day results yet: each one comes in 6 trading days after its prediction.')).toHaveClass('model-track-none');
            expect(document.querySelector('.model-track .model-chart')).toBeNull();
            expect(within(document.querySelector('.model-track')).getByRole('heading', { name: 'Track record, 5-day hold: Top 10 gain' })).toBeInTheDocument();
        });

        it('offer the holds the track record has columns for, on the first where the one handed is none of them', async () => {
            const without = optionsTrackOf(30).map((row) => {
                const drop = (scores) => Object.fromEntries(Object.entries(scores).filter(([key]) => !key.endsWith('_20d')));

                return { ...row, score: drop(row.score), baseline: drop(row.baseline), average: drop(row.average), baseline_average: drop(row.baseline_average) };
            });

            options({ track: without });
            await open('pt-options', { hold: 20 });

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days']);
            expect(pressed('Hold')).toEqual(['1 day']);
        });

        it('are offered while the track record is on its way, so the picker does not arrive after the page', async () => {
            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockReturnValue(new Promise(() => {}));
            await open('pt-options');

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
        });

        it('have the note after their name, which says why a hold is grayed out only while one is (#311)', async () => {
            const nameOf = () => document.querySelector('.model-holds > .model-control-label');

            options({ track: optionsTrackOf(15) });

            const { unmount } = await open('pt-options');

            expect(nameOf()).toHaveAccessibleDescription('How long each option is held before it’s sold. A hold is grayed out until its first results come in.');
            expect(nameOf().querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');

            unmount();
            options();
            await open('pt-options');

            expect(nameOf()).toHaveAccessibleDescription('How long each option is held before it’s sold.');
        });

        it('stay, grayed out but 1 day, where the track record has no hold columns, or could not be had (#311)', async () => {
            options({ track: trackOf() });

            const { unmount } = await open('pt-options');

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, true, true]);

            unmount();
            options({ track: null });
            await open('pt-options');

            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, true, true]);
            expect(pressed('Hold')).toEqual(['1 day']);
        });
    });

    describe('its take-downs', () => {
        const down = () => optionsModelOf({ down: { since: '2026-10-19', days: 1, in_a_row: 5, hold: 5 }, behind: [] });

        it('name the hold that took the live version down', async () => {
            options({ listing: optionsListingOf([down()]) });
            await open('pt-options');

            const box = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-boxes .stream-focus-figure-label');

            expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent('Taken down Oct 19');
            expect(box).toHaveAccessibleDescription('Its 5-day hold did worse than the baseline 5 scored days in a row.');
            expect(document.querySelector('.model-down-line')).toHaveTextContent(
                'Its 5-day hold did worse than the baseline 5 scored days in a row. Nothing predicts until a new version beats the baseline on the days it was tested on.',
            );
            expect(liveFigure(down()).detail).toBe('its 5-day hold did worse than the baseline 5 scored days in a row');
        });

        it('list each check for each hold in the Live version card, a row of its table each (#300)', async () => {
            options();
            await open('pt-options');

            expect(rowsOf(stat('Live version'))).toEqual([]);
            expect(checksIn('cards')).toEqual([
                ['Hold', 'Each day', '5-day average', '20-day average'],
                ['1 day', '2 of 5', '0 of 10', '0 of 5'],
                ['5 days', '0 of 5', '0 of 10', 'not yet'],
                ['20 days', '0 of 5', 'not yet', 'not yet'],
            ]);
            expect([...document.querySelectorAll('.model-summary-cards .model-checks tbody th')].map((cell) => cell.getAttribute('scope')))
                .toEqual(['row', 'row', 'row']);
        });
    });

    describe('the track record\'s menu', () => {
        const offered = () => within(screen.getByRole('combobox', { name: 'Compare with' })).getAllByRole('option').map((option) => option.textContent);

        it('offers no other model on loss, where no other is of its task', async () => {
            options();
            await open('pt-options');

            expect(screen.queryByRole('combobox', { name: 'Compare with' })).toBeNull();
        });

        it('offers the other tasks\' models on a score they share', async () => {
            options();
            await open('pt-options', { scores: { 'option-picks': 'top10_gain' } });

            expect(offered()).toEqual(['No other model', 'beater', 'fresh', 'pt-gnn', 'tables']);
        });

        it('offers a stock model its own task\'s models first, and the options model after them, only on a shared score', async () => {
            options();

            const { unmount } = await open('pt-gnn', { scores: { direction: 'top10_gain' } });

            expect(offered()).toEqual(['No other model', 'fresh', 'tables', 'beater', 'pt-options']);

            unmount();
            options();
            await open('pt-gnn');

            expect(offered()).toEqual(['No other model', 'fresh', 'tables']);
        });

        it('draws another task\'s model on its own scores, and lets it go once the score picked is no longer shared', async () => {
            options();

            const view = await open('pt-options', { scores: { 'option-picks': 'top10_gain' } });

            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Compare with' }), 'pt-gnn');

            expect(loadReport).toHaveBeenLastCalledWith('pt-gnn', 'track-record', 20);
            expect(trackOn()).toMatch(/of pt-options and pt-gnn/);

            await act(async () => {
                view.rerender(
                    <MemoryRouter>
                        <ModelPage name='pt-options' scores={{ 'option-picks': 'loss' }} />
                    </MemoryRouter>
                );
            });

            expect(trackOn()).not.toMatch(/pt-gnn/);
            expect(screen.queryByRole('combobox', { name: 'Compare with' })).toBeNull();
        });
    });

    describe('its picks (#290)', () => {
        it.each([['signed out', null], ['signed in', []]])(
            'are neither drawn nor asked for, %s: they have a page of their own',
            async (label, subscriptions) => {
                listSubscriptions.mockResolvedValue(subscriptions);
                options();
                await open('pt-options');

                expect(loadOptionPicks).not.toHaveBeenCalled();
                expect(document.querySelector('.model-picks')).toBeNull();
                expect(screen.queryByText(/top 10, held|Tonight’s top 10/i)).toBeNull();
                expect(screen.queryByRole('textbox', { name: 'Look up a stock' })).toBeNull();
            },
        );
    });
});

describe('the route', () => {
    it('reads the model\'s name from the address', async () => {
        answer();

        await act(async () => {
            render(
                <MemoryRouter initialEntries={['/model/tables']}>
                    <Routes>
                        <Route path='/model/:model' element={<ModelPageRoute />} />
                    </Routes>
                </MemoryRouter>
            );
        });

        expect(screen.getByRole('heading', { name: 'tables' })).toBeInTheDocument();
        expect(loadReport).toHaveBeenCalledWith('tables', 'history', 20);
    });
});

describe('a stock model\'s holds, from format 5 on (#300)', () => {
    //
    // tables-gnn's record: thirty days, the newest five without their 5-day
    // results, and none with a 20-day result or a combined score
    //
    function held({ listing = heldListingOf(), track = heldTrackOf(30), history = historyOf() } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : track));
    }

    function stat(label) {
        return within(screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards')).getByText(label).closest('.model-stat');
    }

    const picker = (name) => within(screen.getByRole('group', { name: name })).getAllByRole('button');
    const pressed = (name) => picker(name).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const trackOn = () => document.querySelector('.model-track .model-chart').getAttribute('aria-label');
    const holdsTable = () => document.querySelector('.model-holds-table');
    const tableRows = () => [...holdsTable().querySelectorAll('tbody tr')];
    const listLines = () => [...document.querySelectorAll('.model-holds-list li')];

    describe('the hold picker', () => {
        it('is beside the score picker on a format 5 stock model: 1, 5 and 20 days and Combined, on 1 day to start', async () => {
            held();
            await open('tables-gnn');

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(pressed('Hold')).toEqual(['1 day']);
            expect(trackOn()).toMatch(/^Loss on the 1-day hold of tables-gnn/);
        });

        it('is on a stock model whose track record and listing have no holds too, grayed out but 1 day, on 1 day (#311)', async () => {
            answer();
            await open();

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, true, true, true]);
            expect(pressed('Hold')).toEqual(['1 day']);
            expect(document.querySelector('.model-hold-line')).toHaveTextContent(/^1-day hold: from 9:40 AM to 3:40 PM on the next trading day/);
            expect(document.querySelector('.model-by-hold')).toBeNull();
            expect(document.querySelector('.model-controls .model-noted')).toHaveAccessibleDescription(
                'How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.',
            );
        });

        it('has the note after its name, which says why a hold is grayed out only while one is, and what Combined is (#311)', async () => {
            const nameOf = () => document.querySelector('.model-holds > .model-control-label');
            const track = heldTrackOf(30, { twenty: 30 });

            held();

            const { unmount } = await open('tables-gnn');

            expect(nameOf()).toHaveAccessibleDescription(
                'How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.',
            );

            unmount();
            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn');

            expect(nameOf()).toHaveAccessibleDescription('How long each stock is held before it’s sold. Combined is the average of the three.');
        });

        it('is there while the track record is on its way, from the listing\'s holds', async () => {
            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => (kind === 'history' ? Promise.resolve(historyOf()) : new Promise(() => {})));
            await open('tables-gnn');

            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        });

        it('hands the hold picked up, Combined by its name', async () => {
            const onHold = jest.fn();
            const track = heldTrackOf(30, { twenty: 30 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn', { onHold: onHold });
            await userEvent.click(screen.getByRole('button', { name: 'Combined' }));
            await userEvent.click(screen.getByRole('button', { name: '20 days' }));

            expect(onHold.mock.calls).toEqual([['combined'], [20]]);
        });

        it('says under the pickers what the hold is, and when its results come in', async () => {
            held();

            const { unmount } = await open('tables-gnn', { hold: 5 });

            expect(document.querySelector('.model-hold-line')).toHaveTextContent(
                '5-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 5 trading days later, the days the options models’ 5-day hold uses. Each result comes in 6 trading days after its prediction.',
            );

            unmount();
            await open('tables-gnn');

            expect(document.querySelector('.model-hold-line')).toHaveTextContent(/^1-day hold: from 9:40 AM to 3:40 PM on the next trading day/);
        });

        it('falls back to 1 day on an options model, which has no Combined', async () => {
            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));
            await open('pt-options', { hold: 'combined' });

            expect(pressed('Hold')).toEqual(['1 day']);
            expect(picker('Hold').map((button) => button.textContent)).not.toContain('Combined');
            expect(document.querySelector('.model-hold-line')).toBeNull();
        });
    });

    describe('the score card', () => {
        it('names the hold, and gives its score and the baseline\'s from the listing\'s holds', async () => {
            const model = heldModelOf();

            held();
            await open('tables-gnn', { hold: 5 });

            const card = stat('Loss, 5-day hold, last 20 days');

            expect(card.querySelector('.model-stat-value')).toHaveTextContent(formatScore(model.holds['5d'].score.loss, 'loss'));
            expect(card.querySelector('.model-stat-detail')).toHaveTextContent(
                `▲ 0.050 better than baseline, ${formatScore(model.holds['5d'].baseline.loss, 'loss')}`,
            );
            expect(card.querySelector('.model-stat-detail')).toHaveClass('model-gap-better');
        });

        it('names the 1-day hold beside its picker, and gives the listing\'s own scores on it', async () => {
            held();
            await open('tables-gnn');

            expect(stat('Loss, 1-day hold, last 20 days').querySelector('.model-stat-value'))
                .toHaveTextContent(formatScore(heldModelOf().score.loss, 'loss'));
        });

        it('says how many days the hold has scored and when each result comes in, under its place', async () => {
            held();
            await open('tables-gnn', { hold: 5 });

            expect(rowsOf(stat('Loss, 5-day hold, last 20 days'))).toEqual([
                ['Among Next-day direction models', '1st of 2'],
                ['Scored days on this hold', '25'],
                ['Each result comes in', '6 trading days later'],
            ]);
        });

        it('counts a hold\'s days so far by its own days', async () => {
            const track = heldTrackOf(30, { notIn: 20 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn', { hold: 5 });

            expect(stat('Loss, 5-day hold, 10 days so far')).toBeInTheDocument();
        });

        it('grays out a hold with no day scored yet, and Combined with it, and stays on 1 day (#300)', async () => {
            held();
            await open('tables-gnn', { hold: 20 });

            expect(picker('Hold').filter((button) => button.disabled).map((button) => button.textContent)).toEqual(['20 days', 'Combined']);
            expect(pressed('Hold')).toEqual(['1 day']);
            expect(stat('Loss, 1-day hold, last 20 days')).toBeInTheDocument();
            expect(document.querySelector('.model-track-none')).toBeNull();
        });

        it('offers a hold once the listing gives a day on it (#300)', async () => {
            const track = heldTrackOf(30, { twenty: 30 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn', { hold: 20 });

            expect(picker('Hold').filter((button) => button.disabled)).toEqual([]);
            expect(pressed('Hold')).toEqual(['20 days']);
        });

        it('says a model with no day scored yet has none on its 1-day hold, and when its first result comes in (#300)', async () => {
            const none = { days: 0, score: null, baseline: null };
            const model = heldModelOf({ scored_days: 0, score: null, baseline: null, holds: { '1d': none, '5d': none, '20d': none, combined: none } });

            held({ listing: heldListingOf([model]), track: [] });
            await open('tables-gnn');

            const card = stat('Loss, 1-day hold');

            expect(pressed('Hold')).toEqual(['1 day']);
            expect(card.querySelector('.model-stat-value')).toHaveTextContent('–');
            expect(card.querySelector('.model-stat-detail')).toHaveTextContent('No 1-day results yet: each one comes in the next trading day.');
            expect(rowsOf(card)).toContainEqual(['Scored days on this hold', 'none yet']);
        });

        it('says in place of the chart when a hold\'s results come in, where the track record has no day on a hold the listing gives, under a title naming it', async () => {
            const listed = heldTrackOf(30, { twenty: 30 });

            held({ listing: heldListingOf([heldModelOf({}, listed)]), track: heldTrackOf(30) });
            await open('tables-gnn', { hold: 20 });

            expect(document.querySelector('.model-track .model-chart')).toBeNull();
            expect(document.querySelector('.model-track .model-track-none')).toHaveTextContent('No 20-day results yet: each one comes in 21 trading days after its prediction.');
            expect(within(document.querySelector('.model-track')).getByRole('heading', { name: 'Track record, 20-day hold: Loss' })).toBeInTheDocument();
        });

        it('folds the track record\'s card on a hold with no results, as it folds the chart\'s', async () => {
            held({ listing: heldListingOf([heldModelOf({}, heldTrackOf(30, { twenty: 30 }))]), track: heldTrackOf(30) });
            await open('tables-gnn', { hold: 20 });

            await userEvent.click(within(document.querySelector('.model-track')).getByRole('button', { name: 'Track record, 20-day hold: Loss' }));

            expect(document.querySelector('.model-track .model-track-none')).toBeNull();
            expect(within(document.querySelector('.model-track')).getByRole('button', { name: 'Track record, 20-day hold: Loss' })).toHaveAttribute('aria-expanded', 'false');
        });

        it('shows loss\'s three parts on the hold, from its own columns', async () => {
            const track = heldTrackOf(30);
            const newest = track[track.length - 1];

            held({ track: track });
            await open('tables-gnn', { hold: 5 });

            const values = [...stat('Loss, 5-day hold, last 20 days').querySelectorAll('.model-part-value')].map((value) => value.textContent);

            expect(values).toEqual([
                formatScore(newest.average.up_log_loss_5d, 'loss'),
                formatScore(newest.average.beats_log_loss_5d, 'loss'),
                formatScore(newest.average.move_pinball_5d, 'loss'),
            ]);
        });

        it('carries the note of the score on the hold: on Combined, loss averages the day\'s three', async () => {
            const track = heldTrackOf(30, { twenty: 30 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn', { hold: 'combined' });

            expect(within(stat('Loss, combined, last 20 days')).getByText('Loss, combined, last 20 days')).toHaveAccessibleDescription(noteOf('loss', { scores: ['loss'] }, 'combined'));
        });
    });

    describe('Combined', () => {
        //
        // a record with 20-day results, and so combined scores, and a listing
        // giving them, so Combined can be picked
        //
        function combined() {
            const track = heldTrackOf(30, { twenty: 30 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
        }

        it('offers the top 10\'s two disabled, in the buttons and the phone\'s menu', async () => {
            combined();
            await open('tables-gnn', { hold: 'combined' });

            expect(picker('Score').filter((button) => button.disabled).map((button) => button.textContent)).toEqual(['Top 10 gain', 'Top 10 wins']);
            expect([...document.querySelectorAll('.model-scores:not(.model-holds) option:disabled')].map((option) => option.textContent))
                .toEqual(['Top 10 gain', 'Top 10 wins']);
        });

        it('shows loss where a top 10\'s score is picked, and leaves the score picked as it was', async () => {
            const onScore = jest.fn();

            combined();
            await open('tables-gnn', { hold: 'combined', scores: { direction: 'top10_gain' }, onScore: onScore });

            expect(pressed('Score')).toEqual(['Loss']);
            expect(stat('Loss, combined, last 20 days')).toBeInTheDocument();
            expect(onScore).not.toHaveBeenCalled();
        });

        it('shows the top 10\'s score again on another hold', async () => {
            held();
            await open('tables-gnn', { hold: 5, scores: { direction: 'top10_gain' } });

            expect(pressed('Score')).toEqual(['Top 10 gain']);
            expect(stat('Top 10 gain, 5-day hold, last 20 days')).toBeInTheDocument();
        });
    });

    describe('the attempts', () => {
        it('stay as they are on every hold, with all three of their charts', async () => {
            held({ history: timedHistoryOf() });

            //
            // the card as drawn, but for the ids recharts numbers its clips by,
            // which count up from one chart drawn to the next
            //
            const drawn = () => document.querySelector('.model-attempts').innerHTML.replace(/recharts\d+-clip/g, 'clip');
            const { unmount } = await open('tables-gnn');
            const before = drawn();

            unmount();
            await open('tables-gnn', { hold: 5 });

            expect(drawn()).toBe(before);
            expect(screen.getByRole('heading', { name: 'How long each attempt took' })).toBeInTheDocument();
        });

        it('are said to be judged on the 1-day hold', async () => {
            held();
            await open('tables-gnn', { hold: 20 });

            expect(rowsOf(stat('Attempts that went live'))).toContainEqual(['Judged on', 'the 1-day hold']);
        });

        it('say nothing of a hold for a model without holds, or an options model', async () => {
            answer();

            const { unmount } = await open();

            expect(rowsOf(stat('Attempts that went live')).map((row) => row[0])).not.toContain('Judged on');

            unmount();
            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));
            await open('pt-options');

            expect(rowsOf(stat('Attempts that went live')).map((row) => row[0])).not.toContain('Judged on');
        });

        it('say at the card\'s foot why they are judged on the 1-day hold', async () => {
            held();
            await open('tables-gnn');

            const body = stat('Attempts that went live').querySelector('.model-stat-body');

            expect(body.lastElementChild).toHaveClass('model-stat-note');
            expect(body.lastElementChild.textContent).toBe(ATTEMPTS_NOTE);
            expect(ATTEMPTS_NOTE).toBe('Each night’s attempt is tested on the newest 3 days, which don’t have 5 or 20-day results yet. The longer holds are judged on their real scored days, by the take-down checks.');
        });

        it.each([['could not be had', null], ['has no nights yet', []]])('have no note where the history %s', async (name, history) => {
            held({ history: history });
            await open('tables-gnn');

            expect(document.querySelector('.model-stat-note')).toBeNull();
        });

        it('have no note for a model without holds, or an options model', async () => {
            answer();

            const { unmount } = await open();

            expect(document.querySelector('.model-stat-note')).toBeNull();

            unmount();
            loadListing.mockResolvedValue(optionsListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));
            await open('pt-options');

            expect(document.querySelector('.model-stat-note')).toBeNull();
        });

        it('are said to be judged on the 1-day hold where only the track record has holds', async () => {
            answer({ track: heldTrackOf(30) });
            await open();

            expect(rowsOf(stat('Attempts that went live'))).toContainEqual(['Judged on', 'the 1-day hold']);
            expect(document.querySelector('.model-stat-note').textContent).toBe(ATTEMPTS_NOTE);
            expect(document.querySelector('.model-by-hold, .model-when')).toBeNull();
        });
    });

    describe('the Live version card', () => {
        it('says first which holds the model predicts', async () => {
            held();
            await open('tables-gnn');

            expect(rowsOf(stat('Live version'))).toEqual([['Predicts', '1, 5 and 20 days']]);
        });

        it('says when a hold yet to switch on does', async () => {
            mockToday = '2026-11-13';
            held();
            await open('tables-gnn');

            expect(rowsOf(stat('Live version'))[0]).toEqual(['Predicts', '1 and 5 days; 20 days from the Nov 21 retrain']);
        });

        it('says nothing of what an options model, or a stock model without holds, predicts', async () => {
            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));

            const { unmount } = await open('pt-options');

            expect(rowsOf(stat('Live version')).map((row) => row[0])).not.toContain('Predicts');

            unmount();
            answer();
            await open();

            expect(rowsOf(stat('Live version')).map((row) => row[0])).not.toContain('Predicts');
        });

        it('notes under its checks what "not yet" means, and when a hold yet to switch on does, on a wide screen and under a phone\'s boxes', async () => {
            const NOTE = 'A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.';
            const notes = () => [...document.querySelectorAll('.model-summary .model-checks-note')].map((note) => note.textContent);

            mockToday = '2026-11-13';
            held({ listing: heldListingOf([heldModelOf({ behind: holdsBehindOf() })]) });

            const { unmount } = await open('tables-gnn');

            expect(notes()).toEqual([`The 20-day hold switches on at the Nov 21 retrain. ${NOTE}`, `The 20-day hold switches on at the Nov 21 retrain. ${NOTE}`]);

            unmount();
            mockToday = '2027-01-07';
            await open('tables-gnn');

            expect(notes()).toEqual([NOTE, NOTE]);
        });
    });

    describe('Scores by hold', () => {
        //
        // the days each hold's figures average (#320), as the table dates them
        // under its count, and a phone's list after how it stands: '' for a hold
        // with none. The table's last line under a hold, when its results come
        // in, is left out
        //
        function datesIn(where) {
            const rows = where === 'table' ? tableRows() : listLines();

            return rows.map((row) => {
                const lines = [...row.querySelectorAll('.model-holds-about')].slice(1);

                return (where === 'table' ? lines.slice(0, -1) : lines).map((line) => line.textContent).join('');
            });
        }

        it('has a row for each hold and Combined, and a column for each score', async () => {
            held();
            await open('tables-gnn');

            expect(screen.getByRole('heading', { name: /Scores by hold/ })).toBeInTheDocument();
            expect([...holdsTable().querySelectorAll('thead th')].map((cell) => cell.textContent))
                .toEqual(['Hold', 'Loss', 'Up/down AUC', 'Beat-the-average AUC', 'Up/down accuracy', 'Top 10 gain', 'Top 10 wins']);
            expect(tableRows().map((row) => row.querySelector('.model-holds-name').textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        });

        it('gives each cell the hold\'s average and how it stands against the baseline\'s, with the arrow', async () => {
            const model = heldModelOf();

            held();
            await open('tables-gnn');

            const loss = tableRows()[1].querySelectorAll('td')[0];

            expect(loss.querySelector('.model-holds-value')).toHaveTextContent(formatScore(model.holds['5d'].score.loss, 'loss'));
            expect(loss.querySelector('.model-gap')).toHaveTextContent('▲ 0.050 better');
            expect(loss.querySelector('.model-gap')).toHaveClass('model-gap-better');
        });

        it('says each hold\'s scored days and when its results come in', async () => {
            held();
            await open('tables-gnn');

            expect(tableRows().map((row) => [...row.querySelectorAll('.model-holds-about')].map((line) => line.textContent))).toEqual([
                ['Average of the last 20 of 30 scored days', 'Sep 15 to Oct 12', 'Comes in the next trading day'],
                ['Average of the last 20 of 25 scored days', 'Sep 8 to Oct 5', 'Comes in 6 trading days after the prediction'],
                ['no scored days yet', 'Comes in 21 trading days after the prediction'],
                ['no scored days yet', 'Comes in with the day’s 20-day result'],
            ]);
        });

        it('says Combined has no top 10, and a hold with no day yet has no figure', async () => {
            held();
            await open('tables-gnn');

            const combined = [...tableRows()[3].querySelectorAll('td')];

            expect(combined.slice(-2).map((cell) => cell.textContent)).toEqual(['–no combined score', '–no combined score']);
            expect(tableRows()[2].querySelector('td')).toHaveTextContent(/^–$/);
        });

        it('says a hold of one scored day so far as one day', async () => {
            const model = heldModelOf();

            held({ listing: heldListingOf([{ ...model, holds: { ...model.holds, '5d': { ...model.holds['5d'], days: 1 } } }]) });
            await open('tables-gnn');

            expect(tableRows()[1].querySelector('.model-holds-about')).toHaveTextContent(/^Average of 1 scored day so far$/);
        });

        it('says each hold\'s figures are an average, of its last 20 scored days or of all of them so far, one day as one, on a wide screen and a phone (#320)', async () => {
            //
            // 34 days, the 5-day hold's results in on the oldest 7, and the
            // 20-day hold's, and Combined with it, on the oldest one
            //
            const track = heldTrackOf(34, { notIn: 27, twenty: 1 });
            const counts = (rows) => rows.map((row) => row.querySelector('.model-holds-about').textContent);

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn');

            expect(counts(tableRows())).toEqual([
                'Average of the last 20 of 34 scored days',
                'Average of 7 scored days so far',
                'Average of 1 scored day so far',
                'Average of 1 scored day so far',
            ]);
            expect(counts(listLines())).toEqual(counts(tableRows()));
        });

        it('dates the days each hold averages, first to last, under its count in the table and after how it stands on a phone (#320)', async () => {
            //
            // the 1-day hold's latest 20 of its 30 days, and the 5-day hold's of
            // its 25, its newest five not in yet
            //
            held();
            await open('tables-gnn');

            const line = listLines()[0];

            expect(datesIn('table')).toEqual(['Sep 15 to Oct 12', 'Sep 8 to Oct 5', '', '']);
            expect(datesIn('list')).toEqual(datesIn('table'));
            expect(line.lastElementChild).toHaveTextContent(/^Sep 15 to Oct 12$/);
            expect(line.lastElementChild.previousElementSibling).toHaveClass('model-gap');
        });

        it('dates a hold of one scored day by that day (#320)', async () => {
            //
            // a model seven days in, its 5-day hold's first result in
            //
            const track = heldTrackOf(7, { notIn: 6 });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn');

            expect(datesIn('table')).toEqual(['Sep 1 to Sep 9', 'Sep 1', '', '']);
            expect(datesIn('list')).toEqual(datesIn('table'));
        });

        it('dates no hold while the track record is on its way, and each one it has days on once the page has it (#320)', async () => {
            const track = deferred();

            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => (kind === 'history' ? Promise.resolve(historyOf()) : track.promise));
            await open('tables-gnn');

            expect(datesIn('table')).toEqual(['', '', '', '']);
            expect(datesIn('list')).toEqual(['', '', '', '']);
            expect(tableRows()[0].querySelector('.model-holds-about')).toHaveTextContent(/^Average of the last 20 of 30 scored days$/);

            await act(async () => track.resolve(heldTrackOf(30)));

            expect(datesIn('table')).toEqual(['Sep 15 to Oct 12', 'Sep 8 to Oct 5', '', '']);
            expect(datesIn('list')).toEqual(datesIn('table'));
        });

        it.each([['could not be had', null], ['has no days yet', []]])('dates no hold where the track record %s, and still counts each one\'s days (#320)', async (name, track) => {
            held({ track: track });
            await open('tables-gnn');

            expect(datesIn('table')).toEqual(['', '', '', '']);
            expect(datesIn('list')).toEqual(['', '', '', '']);
            expect(tableRows()[0].querySelector('.model-holds-about')).toHaveTextContent(/^Average of the last 20 of 30 scored days$/);
        });

        it('shades the hold picked', async () => {
            held();
            await open('tables-gnn', { hold: 5 });

            expect(tableRows().map((row) => row.className)).toEqual(['', 'model-holds-picked', '', '']);
        });

        it('is drawn for an options model too: its task\'s scores on its three holds, with no Combined (#315)', async () => {
            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));
            await open('pt-options');

            const columns = [...holdsTable().querySelectorAll('thead th')].map((cell) => cell.textContent);

            expect(columns).toEqual(['Hold', ...OPTIONS_TASK.scores.map((key) => scoreOf(key).label)]);
            expect(tableRows().map((row) => row.querySelector('.model-holds-name').textContent)).toEqual(['1 day', '5 days', '20 days']);
            expect(document.querySelector('.model-by-hold')).not.toHaveTextContent('Combined');
            expect(screen.queryByRole('region', { name: 'When results come in' })).toBeNull();
        });

        it('becomes \'<score> by hold\' on a phone: the score picked on every hold, a line each, with its days', async () => {
            held();
            await open('tables-gnn', { hold: 5, scores: { direction: 'auc_up' } });

            const list = screen.getByRole('list', { name: 'Up/down AUC by hold' });
            const lines = [...list.querySelectorAll('li')];

            expect(lines.map((line) => line.querySelector('.model-holds-name').textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(lines[1].querySelector('.model-holds-about')).toHaveTextContent('Average of the last 20 of 25 scored days');
            expect(lines[1].querySelector('.model-gap .model-gap-arrow')).toHaveTextContent('▲');
            expect(lines.map((line) => line.className)).toEqual(['', 'model-holds-picked', '', '']);
            expect(document.querySelector('.model-by-hold h5 .model-holds-phone')).toHaveTextContent('Up/down AUC by hold');
        });

        it('says over the table what it holds, and over the phone\'s list what that holds', async () => {
            held();
            await open('tables-gnn');

            const card = document.querySelector('.model-by-hold');

            expect(card.querySelector('.model-card-sub.model-holds-wide').textContent).toBe(
                'Each number is an average over the hold’s latest 20 scored days, or all of them while it has fewer. The “worse” or “better” under it compares it with the baseline’s average over the same days. Combined is the average of the 1, 5 and 20-day scores of the same prediction days, so it comes in with the 20-day result. The top 10 has no combined score: a 20-day gain and a 1-day gain aren’t the same kind of number.',
            );
            expect(card.querySelector('.model-card-sub.model-holds-phone').textContent).toBe(
                'Each number is an average over the hold’s latest 20 scored days, or all of them while it has fewer. The “worse” or “better” under it compares it with the baseline’s average over the same days. Pick another score above to see it on every hold.',
            );
        });

        it('says nothing of Combined where the listing gives it none, nor of the top 10 for a task without one', async () => {
            const model = heldModelOf();
            const three = Object.fromEntries(Object.entries(model.holds).filter(([key]) => key !== 'combined'));
            const about = () => document.querySelector('.model-by-hold .model-card-sub.model-holds-wide').textContent;

            held({ listing: heldListingOf([{ ...model, holds: three }]) });

            const { unmount } = await open('tables-gnn');

            expect(about()).toBe(
                'Each number is an average over the hold’s latest 20 scored days, or all of them while it has fewer. The “worse” or “better” under it compares it with the baseline’s average over the same days.',
            );

            unmount();

            const listing = heldListingOf();

            listing.tasks[0].scores = ['loss', 'auc_up', 'auc_beats', 'acc_up'];
            held({ listing: listing });
            await open('tables-gnn');

            expect(about()).toBe(
                'Each number is an average over the hold’s latest 20 scored days, or all of them while it has fewer. The “worse” or “better” under it compares it with the baseline’s average over the same days. Combined is the average of the 1, 5 and 20-day scores of the same prediction days, so it comes in with the 20-day result.',
            );
        });

        it('folds down to its title and opens again, the fold kept for the next visit', async () => {
            const card = () => document.querySelector('.model-by-hold');
            const fold = () => within(card()).getByRole('button', { name: /^Scores by hold/ });

            held();

            const { unmount } = await open('tables-gnn');

            expect(fold()).toHaveAttribute('aria-expanded', 'true');

            await userEvent.click(fold());

            expect(fold()).toHaveAttribute('aria-expanded', 'false');
            expect(card().querySelector('.model-card-sub, .model-holds-table, .model-holds-list')).toBeNull();
            expect(screen.getByRole('heading', { name: /Scores by hold/ })).toBeInTheDocument();

            unmount();
            await open('tables-gnn');

            expect(fold()).toHaveAttribute('aria-expanded', 'false');
            expect(card().querySelector('.model-holds-table')).toBeNull();

            await userEvent.click(fold());

            expect(fold()).toHaveAttribute('aria-expanded', 'true');
            expect(card().querySelector('.model-holds-table')).not.toBeNull();
            expect(card().querySelector('.model-holds-list')).not.toBeNull();
        });

        it('keeps a phone\'s title on the score picked while folded', async () => {
            held();
            await open('tables-gnn', { scores: { direction: 'auc_up' } });
            await userEvent.click(within(document.querySelector('.model-by-hold')).getByRole('button', { name: /^Scores by hold/ }));

            expect(document.querySelector('.model-by-hold h5 .model-holds-phone')).toHaveTextContent(/^Up\/down AUC by hold$/);
            expect(document.querySelector('.model-by-hold h5 .model-holds-wide')).toHaveTextContent(/^Scores by hold$/);
        });
    });

    describe('When results come in', () => {
        const card = () => document.querySelector('.model-when');
        const lines = () => [...card().querySelectorAll('.model-when-item')].map((item) => [...item.children].map((part) => part.textContent));

        it('closes the page: a box for each hold, when its results come in, and when its first was scored', async () => {
            held();
            await open('tables-gnn');

            expect(document.querySelector('.model-page').lastElementChild).toBe(card());
            expect(within(card()).getByRole('heading', { name: 'When results come in' })).toBeInTheDocument();
            expect(lines()).toEqual([
                ['1 day', 'Comes in the next trading day', 'First scored Sep 2'],
                ['5 days', 'Comes in 6 trading days after the prediction', 'First scored Sep 9'],
                ['20 days', 'Comes in 21 trading days after the prediction'],
                ['Combined', 'Comes in with the day’s 20-day result'],
            ]);
        });

        it('says when a hold yet to switch on does, and when the first results are due', async () => {
            mockToday = '2026-11-13';
            held();
            await open('tables-gnn');

            expect(lines().slice(2)).toEqual([
                ['20 days', 'Comes in 21 trading days after the prediction', 'Switches on at the Nov 21 retrain; first scored Dec 24'],
                ['Combined', 'Comes in with the day’s 20-day result', 'First scored Dec 24'],
            ]);
        });

        it('names the retrain a hold switched on at, where its first day scored came the week after it', async () => {
            const track = heldTrackOf(30, { from: '2026-11-02' });

            held({ listing: heldListingOf([heldModelOf({}, track)]), track: track });
            await open('tables-gnn');

            expect(lines().slice(0, 2)).toEqual([
                ['1 day', 'Comes in the next trading day', 'First scored Nov 3'],
                ['5 days', 'Comes in 6 trading days after the prediction', 'First scored Nov 10, from the Oct 31 retrain'],
            ]);
        });

        it('says no first day while the track record is on its way', async () => {
            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => (kind === 'history' ? Promise.resolve(historyOf()) : new Promise(() => {})));
            await open('tables-gnn');

            expect(lines()).toEqual([
                ['1 day', 'Comes in the next trading day'],
                ['5 days', 'Comes in 6 trading days after the prediction'],
                ['20 days', 'Comes in 21 trading days after the prediction'],
                ['Combined', 'Comes in with the day’s 20-day result'],
            ]);
        });

        it('is drawn for no options model, and no stock model without holds', async () => {
            loadListing.mockResolvedValue(heldListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? optionsHistoryOf() : optionsTrackOf(30)));

            const { unmount } = await open('pt-options');

            expect(card()).toBeNull();

            unmount();
            answer();
            await open();

            expect(card()).toBeNull();
        });

        it('folds down to its title and opens again, the fold kept for the next visit', async () => {
            const fold = () => within(card()).getByRole('button', { name: 'When results come in' });

            held();

            const { unmount } = await open('tables-gnn');

            expect(fold()).toHaveAttribute('aria-expanded', 'true');

            await userEvent.click(fold());

            expect(fold()).toHaveAttribute('aria-expanded', 'false');
            expect(card().querySelector('.model-when-list')).toBeNull();
            expect(document.querySelector('.model-by-hold .model-holds-table')).not.toBeNull();

            unmount();
            await open('tables-gnn');

            expect(fold()).toHaveAttribute('aria-expanded', 'false');
            expect(card().querySelector('.model-when-list')).toBeNull();

            await userEvent.click(fold());

            expect(fold()).toHaveAttribute('aria-expanded', 'true');
            expect(lines()).toHaveLength(4);
        });
    });

    describe('on a phone', () => {
        afterEach(wideScreen);

        it('names the score box with its hold, and puts the hold\'s figure in it', async () => {
            phoneScreen();
            held();
            await open('tables-gnn', { hold: 5 });

            const box = screen.getByRole('region', { name: 'Summary' }).querySelectorAll('.model-summary-boxes .stream-focus-figure')[2];

            expect(box.querySelector('.stream-focus-figure-label .stream-focus-short')).toHaveTextContent('Loss, 5 days');
            expect(box.querySelector('.stream-focus-figure-value')).toHaveTextContent(formatScore(heldModelOf().holds['5d'].score.loss, 'loss'));
            expect(document.querySelector('.model-score-line')).toHaveTextContent(/^Loss, 5-day hold, last 20 days: ▲ 0\.050 better than baseline/);
        });

        it('says a hold with no results yet, under the boxes, in place of how it stands', async () => {
            const none = { days: 0, score: null, baseline: null };

            phoneScreen();
            held({ listing: heldListingOf([heldModelOf({ scored_days: 0, score: null, baseline: null, holds: { '1d': none, '5d': none, '20d': none, combined: none } })]), track: [] });
            await open('tables-gnn');

            expect(document.querySelector('.model-score-line')).toHaveTextContent(/^No 1-day results yet: each one comes in the next trading day\.$/);
            expect([...document.querySelectorAll('.model-holds option:disabled')].map((option) => option.textContent)).toEqual(['5 days', '20 days', 'Combined']);
        });
    });

    describe('a take-down', () => {
        it('names the hold that did worse, and never says null or undefined', async () => {
            const down = heldModelOf({ down: { since: '2026-10-19', reason: 'worse', days: 1, in_a_row: 5, hold: 5 } });

            held({ listing: heldListingOf([down]) });
            await open('tables-gnn');

            expect(document.querySelector('.model-down-line')).toHaveTextContent(/^Its 5-day hold did worse than the baseline 5 scored days in a row\. Nothing predicts/);
            expect(stat('Live version').querySelector('.model-stat-detail')).toHaveTextContent(/^Its 5-day hold did worse than the baseline 5 scored days in a row\./);
            expect(screen.getByRole('region', { name: 'Summary' })).not.toHaveTextContent(/null|undefined/);
        });

        it('names the hold whose track record showed nothing better, and none for one that went live behind', async () => {
            const downFor = (reason, hold) => heldModelOf({ down: { since: '2026-10-19', reason: reason, days: null, in_a_row: null, hold: hold } });

            held({ listing: heldListingOf([downFor('track_record', 20)]) });

            const { unmount } = await open('tables-gnn');

            expect(document.querySelector('.model-down-line')).toHaveTextContent(
                /^Its 20-day hold’s track record showed nothing better than the baseline, even on the days this version predicted itself\./,
            );

            unmount();
            held({ listing: heldListingOf([downFor('not_ahead', null)]) });
            await open('tables-gnn');

            expect(document.querySelector('.model-down-line')).toHaveTextContent(/^It went live without beating the baseline\./);
            expect(screen.getByRole('region', { name: 'Summary' })).not.toHaveTextContent(/null|undefined/);
        });
    });
});

//
// the classes that say which card is which, in the page's order (#350): the
// second of each card's, as 'model-rates' of 'model-card model-rates'
//
const cardsInOrder = () => [...document.querySelectorAll('.model-page .model-card')].map((card) => card.classList[1]);

describe('the rates it reads (#350)', () => {
    const card = () => document.querySelector('.model-rates');
    const cells = (part) => [...card().querySelectorAll(`${part} tr`)].map((row) => [...row.children].map((cell) => cell.textContent));
    const fold = () => within(card()).getByRole('button', { name: 'The rates it reads' });
    const NONE = 'The version in charge doesn’t read the rates yet.';

    it('says which prices its newest predictions read, then gives each rate a row: its level, its changes and when it was known', () => {
        render(<RatesCard rates={RATES} />);

        expect(card()).toHaveAccessibleName('The rates it reads');
        expect(card().querySelector('.model-card-sub').textContent).toBe('What its newest predictions read: those made from Fri Dec 4’s 3:40 PM prices.');
        expect(cells('thead')).toEqual([['Rate', 'Level', 'Change over 1 week', 'Change over 4 weeks', 'When it was known']]);
        expect(cells('tbody')).toEqual([
            ['30-year mortgage rate (APOR) CFPB, each week', '6.08%', '−0.04', '−0.13', 'Week of Nov 30 counts for its own week'],
            ['15-year mortgage rate (APOR) CFPB, each week', '5.41%', '−0.03', '−0.10', 'Week of Nov 30 counts for its own week'],
            ['Prime rate Federal Reserve (H.15), each business day', '6.50%', '0.00', '0.00', 'Wed Dec 2’s rate, posted Thu Dec 3 at 4:15 PM'],
        ]);
        expect(card().querySelectorAll('tbody th[scope="row"]')).toHaveLength(3);
    });

    it('ends with what its changes are in, what each rate counts for, and whose the rates are', () => {
        render(<RatesCard rates={RATES} />);

        const note = card().querySelector('.model-rates-note');

        expect(note.textContent).toBe(
            'Changes are in percentage points. A mortgage rate counts for its own week. The prime rate is posted at 4:15 PM the next business day, '
            + 'so a prediction made from 3:40 PM prices uses the prime rate from two business days back. Mortgage rates: the CFPB. Prime rate: the Federal Reserve.',
        );
        expect(note.previousElementSibling).toHaveClass('model-rates-scroll');
        expect(note.nextElementSibling).toBeNull();
    });

    it('keeps its rows in that order whatever the listing\'s, and leaves out a rate it doesn\'t know', () => {
        const [thirty, , prime] = RATES.rates;

        render(<RatesCard rates={{ day: RATES.day, rates: [prime, { ...thirty, series: 'apor_5y' }, thirty] }} />);

        expect(cells('tbody').map((row) => row[0])).toEqual([
            '30-year mortgage rate (APOR) CFPB, each week',
            'Prime rate Federal Reserve (H.15), each business day',
        ]);
    });

    it('signs a rise with a plus and a change too small to print with nothing, and puts a dash for what the listing leaves out', () => {
        render(
            <RatesCard
                rates={{
                    day: RATES.day,
                    rates: [
                        { series: 'apor_15y', level: 5.44, change_1w: 0.03, change_4w: -0.004, date: '2026-11-30' },
                        { series: 'prime', level: null, change_1w: null, change_4w: 0.004, date: null },
                    ],
                }}
            />,
        );

        expect(cells('tbody')).toEqual([
            ['15-year mortgage rate (APOR) CFPB, each week', '5.44%', '+0.03', '0.00', 'Week of Nov 30 counts for its own week'],
            ['Prime rate Federal Reserve (H.15), each business day', '–', '–', '0.00', '–'],
        ]);
    });

    it('says the prime rate was posted the next business day, past a weekend and past a holiday', () => {
        const posted = (date) => {
            const { unmount } = render(<RatesCard rates={{ day: RATES.day, rates: [{ ...RATES.rates[2], date: date }] }} />);
            const when = card().querySelector('tbody .model-rates-when').textContent;

            unmount();

            return when;
        };

        expect(posted('2026-12-04')).toBe('Fri Dec 4’s rate, posted Mon Dec 7 at 4:15 PM');
        expect(posted('2026-11-25')).toBe('Wed Nov 25’s rate, posted Fri Nov 27 at 4:15 PM');
    });

    it('says only that the version in charge doesn\'t read the rates yet, where the listing gives none of the three', () => {
        [null, undefined, { day: RATES.day, rates: [] }, { day: RATES.day, rates: [{ ...RATES.rates[0], series: 'apor_5y' }] }].forEach((rates) => {
            const { unmount } = render(<RatesCard rates={rates} />);

            expect(card().querySelector('.model-rates-none').textContent).toBe(NONE);
            expect(card().querySelector('.model-card-sub, .model-rates-scroll, .model-rates-note')).toBeNull();

            unmount();
        });
    });

    it('folds down to its title and opens again, the fold kept for the next visit', async () => {
        const { unmount } = render(<RatesCard rates={RATES} />);

        expect(fold()).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(fold());

        expect(fold()).toHaveAttribute('aria-expanded', 'false');
        expect(card().querySelector('.model-card-sub, .model-rates-scroll, .model-rates-note')).toBeNull();

        unmount();
        render(<RatesCard rates={RATES} />);

        expect(fold()).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(fold());

        expect(fold()).toHaveAttribute('aria-expanded', 'true');
        expect(cells('tbody')).toHaveLength(3);
    });
});

describe('a rates model\'s page (#350)', () => {
    //
    // a rates model of a format 12 listing, tables-gnn-rates unless `name` says
    // otherwise, its two reports, and its twin's track record, the model it is
    // without the rates -- or a promise of it a case holds back
    //
    function rated({ name = 'tables-gnn-rates', listing = format12ListingOf(), history = ratesHistoryOf({ name: name }), track = ratesTrackOf({ name: name }), twin = twinTrackOf({ name: name }) } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((model, kind) => {
            if (model !== name) {
                return Promise.resolve(twin);
            }

            return Promise.resolve(kind === 'history' ? history : track);
        });
    }

    //
    // a format 12 listing with each model `change` gives back in its place,
    // and without one it gives back none for
    //
    function listingWith(change) {
        const listing = format12ListingOf();

        return { ...listing, models: listing.models.map(change).filter(Boolean) };
    }

    const titleOf = (selector) => document.querySelector(`${selector} .model-fold`).textContent;

    it('shows its three new cards: with and without the rates under the attempts chart, and under the track record, the Against card, then the rates it reads', async () => {
        rated();
        await open('tables-gnn-rates');

        expect(cardsInOrder().slice(-6)).toEqual(['model-attempts', 'model-rates-test', 'model-track', 'model-against', 'model-rates', 'model-when']);
        expect(titleOf('.model-rates-test')).toBe('With and without the rates');
        expect(titleOf('.model-against')).toBe('Against tables-gnn');
        expect(titleOf('.model-rates')).toBe('The rates it reads');
        expect(titleOf('.model-when')).toBe('When results come in');
        expect(document.querySelector('.model-rates-note')).toHaveTextContent(/Mortgage rates: the CFPB\. Prime rate: the Federal Reserve\.$/);
    });

    it('asks for its twin\'s track record beside its own reports, over the listing\'s average days, as the track record\'s menu asks for another model\'s', async () => {
        rated();
        await open('tables-gnn-rates');

        expect(loadReport.mock.calls).toEqual([
            ['tables-gnn-rates', 'history', 20],
            ['tables-gnn-rates', 'track-record', 20],
            ['tables-gnn', 'track-record', 20],
        ]);
    });

    it('sets its record against its twin\'s, from both track records and its history', async () => {
        rated({ history: ratesHistoryOf({ reading: 25 }), track: ratesTrackOf({ reading: 25 }) });
        await open('tables-gnn-rates');

        expect(document.querySelector('.model-against')).toHaveTextContent('Beat tables-gnn on 13 of the last 20 scored days, by 0.002 on average.');
    });

    it('hands the Against card both pickers, and the card with and without the rates the score alone', async () => {
        rated();
        await open('tables-gnn-rates', { hold: 5, scores: { 'next-day-move': 'auc_up' } });

        expect(document.querySelector('.model-against .model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Up\/down AUC on the 5-day hold of tables-gnn-rates and tables-gnn/));
        expect(screen.getByRole('table', { name: 'Up/down AUC, each night’s test with and without the rates' })).toBeInTheDocument();
    });

    it('sets an options model beside tables-options, and has no card of when results come in', async () => {
        rated({ name: 'tables-options-rates' });
        await open('tables-options-rates');

        expect(cardsInOrder().slice(-3)).toEqual(['model-track', 'model-against', 'model-rates']);
        expect(titleOf('.model-against')).toBe('Against tables-options');
        expect(loadReport).toHaveBeenLastCalledWith('tables-options', 'track-record', 20);
    });

    it('hides the Against card where the listing doesn\'t hold its twin, and asks for no record of it', async () => {
        rated({ listing: listingWith((model) => (model.name === 'tables-gnn' ? null : model)) });
        await open('tables-gnn-rates');

        expect(document.querySelector('.model-against')).toBeNull();
        expect(cardsInOrder().slice(-3)).toEqual(['model-track', 'model-rates', 'model-when']);
        expect(loadReport).toHaveBeenCalledTimes(2);
    });

    it('hides the Against card while its own track record is on its way, and where it could not be had', async () => {
        const track = deferred();

        rated({ track: track.promise });

        const { unmount } = await open('tables-gnn-rates');

        expect(document.querySelector('.model-against')).toBeNull();
        expect(cardsInOrder().slice(-2)).toEqual(['model-rates', 'model-when']);

        await act(async () => track.resolve(ratesTrackOf()));

        expect(titleOf('.model-against')).toBe('Against tables-gnn');

        unmount();
        rated({ track: null });
        await open('tables-gnn-rates');

        expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
        expect(document.querySelector('.model-against')).toBeNull();
        expect(document.querySelector('.model-rates')).not.toBeNull();
    });

    it('says the version in charge doesn\'t read the rates yet, where the listing gives none of them', async () => {
        rated({ listing: listingWith((model) => (model.name === 'tables-gnn-rates' ? ratesModelOf({ rates: null }) : model)) });
        await open('tables-gnn-rates');

        expect(document.querySelector('.model-rates .model-rates-none').textContent).toBe('The version in charge doesn’t read the rates yet.');
        expect(document.querySelector('.model-rates table')).toBeNull();
        expect(titleOf('.model-against')).toBe('Against tables-gnn');
    });

    it('says so in each new card while no new version reads the rates yet', async () => {
        rated({ history: ratesHistoryOf({ reading: 0 }), track: ratesTrackOf({ reading: 0 }) });
        await open('tables-gnn-rates');

        expect(document.querySelector('.model-rates-test')).toHaveTextContent('No new version reads the rates yet.');
        expect(document.querySelector('.model-against')).toHaveTextContent('No scored day was predicted with the rates yet.');
    });

    it('reads as on its first night: one version, which reads the rates, none of its days scored, and no rates in the listing yet', async () => {
        const empty = { days: 0, score: null, baseline: null };
        const first = optionsRatesModelOf({
            rates: null,
            scored_days: 0,
            score: null,
            baseline: null,
            holds: { '1d': empty, '5d': empty, '20d': empty },
            live: { since: '2026-12-04', kind: 'first', days: null, fine_tune: null },
            attempts: { total: 1, went_live: 1 },
        });

        rated({
            name: 'tables-options-rates',
            listing: listingWith((model) => (model.name === 'tables-options-rates' ? first : model)),
            history: ratesHistoryOf({ name: 'tables-options-rates', before: 0, reading: 1 }),
            track: [],
        });
        await open('tables-options-rates');

        expect(document.querySelector('.model-pill-new').textContent).toBe('New');
        expect(screen.getByText('No days scored yet.').nextElementSibling).toHaveClass('model-against');
        expect(document.querySelector('.model-against')).toHaveTextContent('No scored day was predicted with the rates yet.');
        expect(document.querySelector('.model-rates .model-rates-none').textContent).toBe('The version in charge doesn’t read the rates yet.');
        expect(cardsInOrder().slice(-2)).toEqual(['model-against', 'model-rates']);
        expect(document.querySelector('.model-page')).not.toHaveTextContent(/null|undefined|NaN/);
    });

    it('shows neither of its cards under the track record for a history that says nothing of the rates', async () => {
        rated({ history: ratesHistoryOf({ columns: false }) });
        await open('tables-gnn-rates');

        expect(document.querySelector('.model-against, .model-rates, .model-rates-test')).toBeNull();
        expect(cardsInOrder().slice(-2)).toEqual(['model-track', 'model-when']);
    });

    it('sets nothing once it has gone, whenever its twin\'s record lands', async () => {
        const twin = deferred();

        rated({ twin: twin.promise });

        const { unmount } = await open('tables-gnn-rates');

        unmount();
        await act(async () => twin.resolve(twinTrackOf()));

        expect(loadReport).toHaveBeenCalledTimes(3);
    });
});

describe('tables-housing\'s page, in months (#350)', () => {
    //
    // tables-housing in a format 12 listing, its history and its track record:
    // 5 scored months on the 1-month hold, 3 on the 3-month hold and none on
    // the 12-month hold, its first version live -- or what a case gives in their
    // place, any of them a promise it holds back
    //
    function housing({ listing = format12ListingOf(), history = housingHistoryOf(), track = housingTrackOf() } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : track));
    }

    //
    // a format 12 listing with tables-housing as `overrides` make it
    //
    function listingWith(overrides) {
        const listing = format12ListingOf();

        return { ...listing, models: listing.models.map((model) => (model.name === 'tables-housing' ? { ...model, ...overrides } : model)) };
    }

    //
    // tables-housing on its first night, as the live listing first gave it:
    // not yet scored on any hold
    //
    const EMPTY = { days: 0, score: null, baseline: null };
    const firstNight = () => listingWith({ scored_days: 0, score: null, baseline: null, holds: { '1m': EMPTY, '3m': EMPTY, '12m': EMPTY } });

    function stat(label) {
        return within(screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards')).getByText(label).closest('.model-stat');
    }

    const details = (card) => [...card.querySelectorAll('.model-stat-detail')].map((line) => [line.textContent, line.className]);
    const picker = (name) => within(screen.getByRole('group', { name: name })).getAllByRole('button');
    const pressed = (name) => picker(name).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
    const trackNone = () => document.querySelector('.model-track .model-track-none').textContent;

    const ONE = 'No 1-month results yet. The first, made with October 2026’s values, comes in once November 2026’s values count, from Dec 20, 2026.';
    const TWELVE = 'No 12-month results yet. The first, made with October 2026’s values, comes in once October 2027’s values count, from Nov 20, 2027.';

    describe('its header', () => {
        it('names its task beside its status, then credits the housing market and links to each ZIP code\'s predictions under its description', async () => {
            housing();
            await open('tables-housing');

            const heading = document.querySelector('.model-heading');
            const links = document.querySelector('.model-intro-links');

            expect([...heading.children].map((each) => each.className)).toEqual(['', 'model-pill model-pill-new', 'model-pill model-pill-task', 'control-tray model-bell']);
            expect(heading.querySelector('.model-pill-new').textContent).toBe('New · month 5 of 12');
            expect(heading.querySelector('.model-pill-task').textContent).toBe('Home values');
            expect(document.querySelector('.model-lede').textContent).toBe(
                `${HOUSING_TASK.description} Graph neural network that predicts each ZIP code’s change in home value over the next 1, 3 and 12 months`,
            );
            expect(links.previousElementSibling).toHaveClass('model-lede');
            expect(links.querySelector('.model-intro-credit').textContent).toBe('Home values: housing market');
            expect(within(links).getByRole('link', { name: 'See each ZIP code’s predictions, for signed-in readers ›' })).toHaveAttribute('href', '/model/tables-housing/zips');
        });

        it('says New with no count before its first scored month', async () => {
            housing({ listing: firstNight(), track: [] });
            await open('tables-housing');

            expect(document.querySelector('.model-pill-new').textContent).toBe('New');
        });

        it('has no tag where the listing doesn\'t name its task, and still counts in months, its loss to 4 places', async () => {
            const listing = format12ListingOf();

            housing({ listing: { ...listing, tasks: listing.tasks.filter((task) => task.id !== HOUSING_TASK.id) } });
            await open('tables-housing');

            expect(document.querySelector('.model-pill-task')).toBeNull();
            expect(document.querySelector('.model-lede').textContent).toBe('Graph neural network that predicts each ZIP code’s change in home value over the next 1, 3 and 12 months');
            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 month', '3 months', '12 months']);
            expect(stat('Loss, 1-month hold, 5 months so far').querySelector('.model-stat-value').textContent).toBe('0.0042');
            expect(stat('Loss, 1-month hold, 5 months so far').querySelector('.model-noted')).toHaveAccessibleDescription(HOME_LOSS_NOTE);
        });
    });

    describe('its hold picker', () => {
        it('is its only picker: 1, 3 and 12 months, none grayed out, on 1 month to start, with its note and the hold\'s line', async () => {
            housing();
            await open('tables-housing');

            expect(screen.queryByRole('group', { name: 'Score' })).toBeNull();
            expect(picker('Hold').map((button) => button.textContent)).toEqual(['1 month', '3 months', '12 months']);
            expect(picker('Hold').map((button) => button.disabled)).toEqual([false, false, false]);
            expect(pressed('Hold')).toEqual(['1 month']);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How far ahead each prediction looks: 1, 3 or 12 months.');
            expect(document.querySelector('.model-hold-line').textContent).toBe(
                '1-month hold: how much each ZIP code’s home value changes from the month the prediction is made with to the next. '
                + 'Each result comes in a month later, once the next month of home values counts, from the 20th of the month after it.',
            );
        });

        it('hands up each hold picked by its key, one with no results yet too', async () => {
            const onHold = jest.fn();

            housing();
            await open('tables-housing', { onHold: onHold });

            await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: '3 months' }));
            await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: '12 months' }));

            expect(onHold.mock.calls).toEqual([['3m'], ['12m']]);
        });

        it('reads a hold of days kept from a daily model\'s page as 1 month, as a daily model\'s page reads a month hold as 1 day', async () => {
            housing();

            const { unmount } = await open('tables-housing', { hold: 5 });

            expect(pressed('Hold')).toEqual(['1 month']);

            unmount();
            await open('tables-housing', { hold: 'combined' });

            expect(pressed('Hold')).toEqual(['1 month']);
        });
    });

    describe('its summary', () => {
        it('says when its live version was made, from which month of home values, and the months it trained on, with their years', async () => {
            housing();
            await open('tables-housing');

            expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionTue Dec 8the version in chargeits first version, not yet beaten$/);
            expect(rowsOf(stat('Live version'))).toEqual([
                ['Made on', 'Tue Dec 8, 2026'],
                ['Housing market month', 'Oct 2026'],
                ['Trained on', 'Apr 2016 – Jun 2026'],
            ]);
        });

        it('names the same morning whether or not its history is in: the one its run started, the morning after the night it went live', async () => {
            const made = () => [stat('Live version').querySelector('.model-stat-value').textContent, rowsOf(stat('Live version'))[0]];

            housing();

            let view = await open('tables-housing');

            expect(made()).toEqual(['Tue Dec 8', ['Made on', 'Tue Dec 8, 2026']]);

            view.unmount();
            housing({ history: null });
            view = await open('tables-housing');

            expect(made()).toEqual(['Tue Dec 8', ['Made on', 'Tue Dec 8, 2026']]);

            view.unmount();
            housing({ history: new Promise(() => {}) });
            await open('tables-housing');

            expect(made()).toEqual(['Tue Dec 8', ['Made on', 'Tue Dec 8, 2026']]);
        });

        it('leaves out the months it trained on where the listing has no record of them', async () => {
            housing({ listing: listingWith({ live: { ...housingModelOf().live, days: null } }) });
            await open('tables-housing');

            expect(rowsOf(stat('Live version')).map((row) => row[0])).toEqual(['Made on', 'Housing market month']);
            expect(document.querySelector('.model-summary-details .model-trained-line')).toBeNull();
        });

        it('calls a version that took over a monthly retrain', async () => {
            housing({ listing: listingWith({ live: { ...housingModelOf().live, kind: 'monthly' } }) });
            await open('tables-housing');

            expect([...stat('Live version').querySelectorAll('.model-stat-detail')].map((line) => line.textContent)).toEqual(['the version in charge', 'a monthly retrain']);
        });

        it('counts its monthly retrains, one a month, judged on the 1-month hold whichever hold is picked', async () => {
            housing();
            await open('tables-housing', { hold: '12m' });

            const card = stat('Attempts that went live');

            expect(card.querySelector('.model-stat-head')).toHaveTextContent(/^Attempts that went live1 of 1one a month, each built from scratch$/);
            expect(rowsOf(card)).toEqual([
                ['Monthly retrains', '1 of 1 went live'],
                ['Last attempt', 'Tue Dec 8, took over'],
                ['Started', 'Tue Dec 8, 5:12 AM ET'],
                ['Took', '46 min 49 s'],
                ['Judged on', 'the 1-month hold'],
            ]);
            expect(card.querySelector('.model-stat-note').textContent).toBe('Attempts are judged on the 1-month hold, so the hold picker doesn’t change this card.');
        });

        it('gives its loss on the 1-month hold to 4 places, beside each simple guess\'s over the same months', async () => {
            housing();
            await open('tables-housing');

            const card = stat('Loss, 1-month hold, 5 months so far');

            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(HOME_LOSS_NOTE);
            expect(card.querySelector('.model-stat-value').textContent).toBe('0.0042');
            expect(details(card)).toEqual([
                ['▲ 0.0009 better than no change, 0.0051', 'model-stat-detail model-gap-better'],
                ['▲ 0.0002 better than carried forward, 0.0044', 'model-stat-detail model-gap-better'],
            ]);
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(rowsOf(card)).toEqual([['Scored months on this hold', '5'], ['Each result comes in', '1 month later']]);
        });

        it('follows the hold picked: the 3-month hold\'s loss against each guess\'s on it', async () => {
            housing();
            await open('tables-housing', { hold: '3m' });

            const card = stat('Loss, 3-month hold, 3 months so far');

            expect(card.querySelector('.model-stat-value').textContent).toBe('0.0120');
            expect(details(card)).toEqual([
                ['▲ 0.0018 better than no change, 0.0138', 'model-stat-detail model-gap-better'],
                ['▼ 0.0003 worse than carried forward, 0.0117', 'model-stat-detail model-gap-worse'],
            ]);
            expect(rowsOf(card)).toEqual([['Scored months on this hold', '3'], ['Each result comes in', '3 months later']]);
        });

        it('says when a hold with no scored months gets its first result, in place of its loss', async () => {
            housing();
            await open('tables-housing', { hold: '12m' });

            const card = stat('Loss, 12-month hold');

            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([[TWELVE, 'model-stat-detail model-gap-level']]);
            expect(rowsOf(card)).toEqual([['Scored months on this hold', 'none yet'], ['Each result comes in', '12 months later']]);
        });

        it('names its months so far, or its last 12 once it has them, as a retired model always does', async () => {
            const oneMonth = (days, more = {}) => listingWith({ holds: { ...housingModelOf().holds, '1m': { ...housingModelOf().holds['1m'], days: days } }, ...more });

            housing({ listing: oneMonth(1) });

            let view = await open('tables-housing');

            expect(stat('Loss, 1-month hold, 1 month so far')).not.toBeNull();

            view.unmount();
            housing({ listing: oneMonth(12, { scored_days: 12 }) });
            view = await open('tables-housing');

            expect(stat('Loss, 1-month hold, last 12 months')).not.toBeNull();

            view.unmount();
            housing({ listing: oneMonth(5, { retired: '2027-03-01' }) });
            await open('tables-housing');

            expect(stat('Loss, 1-month hold, last 12 months')).not.toBeNull();
        });

        it('says level with a guess its loss matches, and leaves out a guess the track record has no average of', async () => {
            housing({ track: housingTrackOf(5, undefined, { carried: (at) => [0.004, 0.0041, 0.0042, 0.0043, 0.0044][at] }) });

            const { unmount } = await open('tables-housing');

            expect(details(stat('Loss, 1-month hold, 5 months so far'))[1]).toEqual(['level with carried forward, 0.0042', 'model-stat-detail model-gap-level']);

            unmount();
            housing({ track: housingTrackOf().map((row) => ({ ...row, carried_average: null })) });
            await open('tables-housing');

            expect(details(stat('Loss, 1-month hold, 5 months so far'))).toEqual([['▲ 0.0009 better than no change, 0.0051', 'model-stat-detail model-gap-better']]);
        });

        it('leaves out its loss parts, its fine-tune check and its take-down checks, and has no place among its task\'s models', async () => {
            housing();
            await open('tables-housing');

            const summary = screen.getByRole('region', { name: 'Summary' });

            expect(summary.querySelector('.model-parts, .model-checks, .model-fine-tune-line')).toBeNull();
            expect(summary).not.toHaveTextContent(/Fine-tune check|part by part|Among /);
            expect(summary).not.toHaveTextContent(/null|undefined|NaN/);
        });
    });

    describe('on a phone', () => {
        const boxes = () => [...screen.getByRole('region', { name: 'Summary' }).querySelectorAll('.model-summary-boxes .stream-focus-figure')];
        const labelOf = (box) => box.querySelector('.stream-focus-figure-label');
        const named = (box) => (labelOf(box).querySelector('.stream-focus-short') || labelOf(box)).textContent;
        const shown = (box) => {
            const value = box.querySelector('.stream-focus-figure-value');

            return (value.querySelector('.stream-focus-short') || value).textContent;
        };

        it('draws the three figures as boxes, each note saying what its figure is', async () => {
            housing();
            await open('tables-housing');

            expect(boxes().map(named)).toEqual(['Live version', 'Went live', 'Loss, 1 month']);
            expect(boxes().map(shown)).toEqual(['Dec 8', '1 of 1', '0.0042']);
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription('Its first version, not yet beaten.');
            expect(labelOf(boxes()[1])).toHaveAccessibleDescription('Of every monthly retrain, how many went live and replaced the version in charge.');
            expect(labelOf(boxes()[2])).toHaveAccessibleDescription(HOME_LOSS_NOTE);
        });

        it('says under them how the loss stands against each guess, then what it is, then the months it trained on', async () => {
            housing();
            await open('tables-housing');

            expect(underBoxes()).toEqual([
                'Loss, 1-month hold, 5 months so far: ▲ 0.0009 better than no change, 0.0051',
                '▲ 0.0002 better than carried forward, 0.0044',
                SCORED_LINE,
                'model-trained-line',
            ]);
            expect(document.querySelector('.model-summary-details .model-trained-line').textContent).toBe('Trained onApr 2016 – Jun 2026');
        });

        it('says when the first result comes in on a hold with none, and the loss alone while the track record is on its way', async () => {
            housing();

            const { unmount } = await open('tables-housing', { hold: '12m' });

            expect(boxes().map(shown)).toEqual(['Dec 8', '1 of 1', '–']);
            expect(underBoxes()).toEqual([TWELVE, SCORED_LINE, 'model-trained-line']);

            unmount();
            housing({ track: new Promise(() => {}) });
            await open('tables-housing');

            expect(underBoxes()).toEqual(['Loss, 1-month hold, 5 months so far: 0.0042', SCORED_LINE, 'model-trained-line']);
            expect(details(stat('Loss, 1-month hold, 5 months so far'))).toEqual([]);
        });

        it('has the date the listing says its live version went live, from format 19 on, in its box as on its card (#384)', async () => {
            housing({ listing: listingWith({ live: { ...housingModelOf().live, went_live_on: '2026-12-10' } }) });
            await open('tables-housing');

            expect(boxes().map(shown)).toEqual(['Dec 10', '1 of 1', '0.0042']);
            expect(stat('Live version').querySelector('.model-stat-value')).toHaveTextContent(/^Thu Dec 10$/);
            expect(rowsOf(stat('Live version')).slice(0, 2)).toEqual([['Made on', 'Thu Dec 10, 2026'], ['Housing market month', 'Oct 2026']]);
        });
    });

    describe('its cards', () => {
        it('puts the attempts by month in place of the attempts chart, then the track record by month, and how it works last', async () => {
            housing();
            await open('tables-housing');

            expect(cardsInOrder()).toEqual(['model-month-attempts', 'model-track', 'model-how']);
            expect(document.querySelector('.model-month-attempts .model-fold').textContent).toBe('Attempts by month');
            expect(document.querySelector('.model-month-track .model-fold').textContent).toBe('Track record, 1-month hold: Loss');
            expect(document.querySelector('.model-how .model-fold').textContent).toBe('How it works');
        });

        it('draws the track record on the hold picked, or says when its first result comes in where it has none', async () => {
            housing();

            const { unmount } = await open('tables-housing', { hold: '3m' });

            expect(document.querySelector('.model-month-track .model-fold').textContent).toBe('Track record, 3-month hold: Loss');

            unmount();
            await open('tables-housing', { hold: '12m' });

            expect(document.querySelector('.model-month-track')).toBeNull();
            expect(document.querySelector('.model-track .model-fold').textContent).toBe('Track record, 12-month hold: Loss');
            expect(trackNone()).toBe(TWELVE);
        });

        it('reads as on its first night: no month scored on any hold, its first result due a month on', async () => {
            housing({ listing: firstNight(), track: [] });
            await open('tables-housing');

            const card = stat('Loss, 1-month hold');

            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([[ONE, 'model-stat-detail model-gap-level']]);
            expect(rowsOf(card)).toEqual([['Scored months on this hold', 'none yet'], ['Each result comes in', '1 month later']]);
            expect(trackNone()).toBe(ONE);
            expect(cardsInOrder()).toEqual(['model-month-attempts', 'model-track', 'model-how']);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('says when each result comes in, without dates, where it can\'t tell the month of its first predictions', async () => {
            const EACH = 'No 1-month results yet: each one comes in a month after its prediction.';

            housing({ listing: firstNight(), history: null, track: [] });

            const { unmount } = await open('tables-housing');

            expect(trackNone()).toBe(EACH);

            unmount();
            housing({ listing: firstNight(), history: [], track: [] });
            await open('tables-housing');

            expect(trackNone()).toBe(EACH);
            expect(details(stat('Loss, 1-month hold'))).toEqual([[EACH, 'model-stat-detail model-gap-level']]);
        });

        it('draws each one\'s card under its title while it is on its way, how it works after them, and says so to a screen reader', async () => {
            loadListing.mockResolvedValue(format12ListingOf());
            loadReport.mockReturnValue(new Promise(() => {}));

            await open('tables-housing');

            expect(screen.getAllByRole('status').map((line) => line.textContent)).toEqual(['Loading the monthly retrains…', 'Loading the track record…']);
            expect([...document.querySelectorAll('.model-card .model-fold')].map((title) => title.textContent)).toEqual([MONTH_TITLE, 'Track record', 'How it works']);
            expect(rowsOf(stat('Attempts that went live'))).toEqual([]);
            expect(rowsOf(stat('Live version')).map((row) => row[0])).toEqual(['Made on', 'Trained on']);
        });

        it('says each could not be loaded where it could not be had, how it works still last', async () => {
            housing({ history: null, track: null });
            await open('tables-housing');

            expect(screen.getByText('The monthly retrains could not be loaded.')).toBeInTheDocument();
            expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
            expect(cardsInOrder()).toEqual(['model-how']);
        });

        it('closes the page with how it works, in two paragraphs', async () => {
            housing();
            await open('tables-housing');

            expect([...document.querySelectorAll('.model-how .model-how-text')].map((text) => text.textContent)).toEqual([
                'A housing market month counts from the 20th of the next month: October 2026 from Nov 20, 2026. The first nightly run after that builds a new version from scratch. '
                + 'It goes live if, on the newest 3 months whose 1-month change is known, its 1-month loss beats both simple guesses’ and it doesn’t give every ZIP code the same prediction. '
                + 'It’s never taken down.',
                'Loss is how far the predicted change was from the real one, averaged over the ZIP codes, as a log change: 0.0042 means off by about 0.42% of the home value. '
                + 'The simple guesses are no change (every ZIP code’s value stays the same) and last month’s change carried forward '
                + '(each ZIP code keeps changing as it did last month, and over 3 months, 3 times that).',
            ]);
        });

        it('folds how it works down to its title and opens it again, the fold kept for the next visit', async () => {
            const fold = () => within(document.querySelector('.model-how')).getByRole('button', { name: 'How it works' });

            housing();

            const { unmount } = await open('tables-housing');

            await userEvent.click(fold());

            expect(fold()).toHaveAttribute('aria-expanded', 'false');
            expect(document.querySelector('.model-how-text')).toBeNull();

            unmount();
            await open('tables-housing');

            expect(fold()).toHaveAttribute('aria-expanded', 'false');

            await userEvent.click(fold());

            expect(document.querySelectorAll('.model-how-text')).toHaveLength(2);
        });

        it('leaves out the attempts chart, scores by hold, when results come in, the rates\' cards and the 20-day average', async () => {
            housing();
            await open('tables-housing');

            expect(document.querySelector('.model-attempts, .model-by-hold, .model-when, .model-rates, .model-against, .model-rates-test')).toBeNull();
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/20 days’ average|Did each night’s new version/);
            expect(loadReport.mock.calls).toEqual([['tables-housing', 'history', 12], ['tables-housing', 'track-record', 12]]);
        });
    });
});

describe('monthLiveRows (#350)', () => {
    const named = (rows) => rows.map((row) => [row.name, row.value]);

    it('says when the live version was made, with its year, the month of home values it predicts from, and the months it trained on', () => {
        expect(named(monthLiveRows(housingModelOf(), housingHistoryOf()))).toEqual([
            ['Made on', 'Tue Dec 8, 2026'],
            ['Housing market month', 'Oct 2026'],
            ['Trained on', 'Apr 2016 – Jun 2026'],
        ]);
    });

    it('leaves out the month while the history is on its way, and what the listing doesn\'t say', () => {
        expect(named(monthLiveRows(housingModelOf()))).toEqual([['Made on', 'Tue Dec 8, 2026'], ['Trained on', 'Apr 2016 – Jun 2026']]);
        expect(monthLiveRows(housingModelOf({ live: { since: '', kind: 'first', days: null, fine_tune: null } }), housingHistoryOf())).toEqual([]);
    });

    it('was made on the date the listing says it went live, from format 19 on, with its month still from the night it was built (#384)', () => {
        const on = (date) => named(monthLiveRows(housingModelOf({ live: { ...housingModelOf().live, went_live_on: date } }), housingHistoryOf())).slice(0, 2);

        expect(on('2026-12-10')).toEqual([['Made on', 'Thu Dec 10, 2026'], ['Housing market month', 'Oct 2026']]);
        expect(on('2027-01-02')).toEqual([['Made on', 'Sat Jan 2, 2027'], ['Housing market month', 'Oct 2026']]);
        expect(on(null)).toEqual([['Made on', 'Tue Dec 8, 2026'], ['Housing market month', 'Oct 2026']]);
    });
});

describe('a daily model\'s page, from format 11 on (#350)', () => {
    const picker = (name) => within(screen.getByRole('group', { name: name })).getAllByRole('button');
    const pressed = (name) => picker(name).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);

    function daily(history = historyOf()) {
        loadListing.mockResolvedValue(format12ListingOf());
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : twinTrackOf()));
    }

    it('has none of what is new: no task tag, credit, ZIP link, rates cards or how it works, and asks for its two reports alone', async () => {
        daily();
        await open('tables-gnn');

        expect(document.querySelector('.model-pill-task, .model-intro-links, .model-against, .model-rates, .model-how, .model-month-attempts, .model-month-track')).toBeNull();
        expect(cardsInOrder().slice(-3)).toEqual(['model-attempts', 'model-track', 'model-when']);
        expect(loadReport.mock.calls).toEqual([['tables-gnn', 'history', 20], ['tables-gnn', 'track-record', 20]]);
    });

    it('reads a month hold kept from tables-housing\'s page as 1 day', async () => {
        daily();
        await open('tables-gnn', { hold: '3m' });

        expect(pressed('Hold')).toEqual(['1 day']);
    });

    it('reads the same where its history\'s nights say why each went live or was kept back, and name their versions', async () => {
        const plain = historyOf(6, { 2: { went_live: true }, 4: { kind: 'weekly', went_live: true } });

        daily(plain);

        const { container, unmount } = await open('tables-gnn');
        const before = container.textContent;

        unmount();
        daily(plain.map((night) => ({ ...night, reason: night.went_live ? 'ahead_of_baseline' : 'behind_baseline', version: `${night.day.replace(/-/g, '')}_tables-gnn` })));

        const after = await open('tables-gnn');

        expect(after.container.textContent).toBe(before);
    });

    it('shows tables-minutes\' page on its own three holds, 5, 15 and 30 minutes, none grayed out (#361), with none of what is new, its own two reports, and loss to 3 places', async () => {
        const track = minutesTrackOf();

        loadListing.mockResolvedValue(minutesListingOf());
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyOf() : track));
        await open('tables-minutes');

        const loss = cardOf('Loss, 5-minute hold, 17 days so far');

        expect(picker('Hold').map((button) => button.textContent)).toEqual(['5 minutes', '15 minutes', '30 minutes']);
        expect(picker('Hold').map((button) => button.disabled)).toEqual([false, false, false]);
        expect(pressed('Hold')).toEqual(['5 minutes']);
        expect(document.querySelector('.model-pill-task, .model-intro-links, .model-month-attempts, .model-month-track, .model-rates, .model-rates-test, .model-against, .model-how')).toBeNull();
        expect(cardsInOrder()).toEqual(['model-by-hold', 'model-attempts', 'model-track']);
        expect(loadReport.mock.calls).toEqual([['tables-minutes', 'history', 20], ['tables-minutes', 'track-record', 20]]);
        expect(loss.querySelector('.model-stat-value').textContent).toBe('1.385');
        expect(loss.querySelector('.model-stat-detail').textContent).toBe('▲ 0.001 better than baseline, 1.386');
    });
});

//
// a picker's choices by its name, as a reader reads them: all of them, the one
// picked, and those grayed out (#361)
//
const choicesOf = (name) => within(screen.getByRole('group', { name: name })).getAllByRole('button');
const choices = (name) => choicesOf(name).map((button) => button.textContent);
const picked = (name) => choicesOf(name).filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent);
const grayed = (name) => choicesOf(name).filter((button) => button.disabled).map((button) => button.textContent);

//
// the text of each element a selector finds, in the page's order, or in a part of
// the page's
//
const textsOf = (selector, part = document) => [...part.querySelectorAll(selector)].map((each) => each.textContent);

//
// loss's parts in a card or under a phone's boxes: each its name, its figure and
// how it stands, where it says
//
const partsOf = (where) => [...where.querySelectorAll('.model-part')].map((part) => textsOf('.model-part-name, .model-part-value, .model-part-gap', part));

//
// a phone's boxes as it draws them: each one's name, its value and the line under
// that, in the shorter form where it has one
//
function phoneBoxes() {
    const short = (cell) => (cell.querySelector('.stream-focus-short') || cell).textContent;

    return [...document.querySelectorAll('.model-summary-boxes .stream-focus-figure')].map((box) => [...box.children].map(short));
}

//
// what a phone shows under its boxes, in order: a line's text, a row's name and
// its value, or the class of a list or a table
//
function phoneLines() {
    return [...document.querySelector('.model-summary-details').children].map((each) => {
        if (each.classList.contains('model-trained-line')) {
            return [...each.children].map((cell) => cell.textContent);
        }

        return each.tagName === 'P' ? each.textContent : each.className;
    });
}

//
// what the Stock moves models' pages are given once tables-gnn-prices has `count`
// scored days (#361): the listing, one history, its own weekly one, and each
// model's track record, by name -- or what a case gives in their place, any of
// them a promise it holds back
//
function stockMoves({ count = 23, listing = pricesListingOf(count), history = pricesHistoryOf(count === 23 ? 6 : 1), records = {} } = {}) {
    const tracks = { ...pricesRecordsOf(count), ...records };

    loadListing.mockResolvedValue(listing);
    loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : tracks[name]));
}

//
// that listing with the model `name` as `overrides` make it
//
function stockMovesWith(name, overrides, count = 23) {
    const listing = pricesListingOf(count);

    return { ...listing, models: listing.models.map((model) => (model.name === name ? { ...model, ...overrides } : model)) };
}

describe('tables-gnn-prices\' page, of the one thing it predicts (#361)', () => {
    const PRICES = 'tables-gnn-prices';
    const LOSS = { scores: { [PRICES]: 'loss' } };
    const FOREVER = new Promise(() => {});

    const MOVE_NOTE = 'How far off its guesses of each move’s size were. It makes three for each stock: a low, a middle and a high one. '
        + 'Lower is better. The baseline is what knowing nothing scored on the same days.';
    const OWN_LOSS_NOTE = 'Loss adds three scores: up or down, beating the average stock, and the size of the move. This model only predicts the size of the move. '
        + 'For the other two it uses the baseline’s. Lower is better. The baseline is what knowing nothing scored on the same days.';
    const WEEKLY_NOTE = 'Each one is trained from scratch, then tested on the 3 newest days whose results are in.';
    const NO_RESULTS = 'No results yet: each one comes in the next trading day.';
    const LIMIT_NOTE = 'One that reaches its limit takes the version down.';

    const cardTitle = (selector) => document.querySelector(`${selector} .model-fold`).textContent;
    const against = () => document.querySelector('.model-against');
    const bars = (part) => part.querySelectorAll('.graph-pending-bar').length;

    //
    // a model's average of `score`, or its baseline's, over the latest 20 days
    // tables-gnn-prices was scored on, or every day so far, added up here from
    // the track records
    //
    function averageOf(name, score, count = 23, field = 'score') {
        const records = pricesRecordsOf(count);
        const days = records[PRICES].slice(-20).map((row) => row.day);
        const rows = records[name].filter((row) => days.includes(row.day));

        expect(rows).toHaveLength(days.length);

        return (rows.reduce((sum, row) => sum + row[field][score], 0) / rows.length).toFixed(3);
    }

    describe('its header', () => {
        it('says under its name what it predicts and what it doesn\'t, in place of its task\'s sentence and its description', async () => {
            stockMoves();
            await open(PRICES);

            expect(document.querySelector('.model-lede').textContent).toBe(
                'How big each S&P 500 stock’s move will be from 9:40 AM to 3:40 PM on the next trading day, scored once that day’s prices are in. '
                + 'It doesn’t say which way a stock goes. It guesses the size from each stock’s daily prices with a linear regression, then averages its guess with tables-gnn’s.',
            );
        });

        it('offers two scores, Size of the move and Loss, on a phone\'s menu too, and no hold: no picker of one, and no line about one', async () => {
            stockMoves();
            await open(PRICES);

            expect(choices('Score')).toEqual(['Size of the move', 'Loss']);
            expect(grayed('Score')).toEqual([]);
            expect(textsOf('.model-controls option')).toEqual(['Size of the move', 'Loss']);
            expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
            expect(document.querySelector('.model-holds, .model-hold-line')).toBeNull();
        });

        it.each([
            ['Size of the move, with nothing picked', {}, 'Size of the move'],
            ['Loss, where the reader picked it on its task\'s other pages', { 'next-day-move': 'loss' }, 'Loss'],
            ['Size of the move, where the reader picked a score it doesn\'t have', { 'next-day-move': 'auc_up' }, 'Size of the move'],
            ['the score picked on its own page, over its task\'s', { 'next-day-move': 'loss', [PRICES]: 'move_pinball' }, 'Size of the move'],
            ['Loss, picked on its own page', { [PRICES]: 'loss' }, 'Loss'],
        ])('opens on %s', async (says, scores, label) => {
            stockMoves();
            await open(PRICES, { scores: scores });

            expect(picked('Score')).toEqual([label]);
            expect(cardOf(`${label}, last 20 days`)).not.toBeNull();
            expect(cardTitle('.model-track')).toBe(`Track record: ${label}`);
        });

        it('opens on its one hold, whichever is kept from another page', async () => {
            stockMoves();

            const { container, unmount } = await open(PRICES);
            const before = container.textContent;

            unmount();

            for (const hold of [5, 20, 'combined', '15m', '3m']) {
                const view = await open(PRICES, { hold: hold });

                expect(view.container.textContent).toBe(before);
                view.unmount();
            }
        });

        it('keeps a score picked under its own name, so its task\'s list and pages keep theirs', async () => {
            const onScore = jest.fn();

            stockMoves();
            await open(PRICES, { onScore: onScore });

            await userEvent.click(within(screen.getByRole('group', { name: 'Score' })).getByRole('button', { name: 'Loss' }));

            expect(onScore.mock.calls).toEqual([[PRICES, 'loss']]);
        });
    });

    it('asks for its own two reports, then the track record of each of its task\'s other models, once each, and for nothing more on another score', async () => {
        stockMoves();

        const { rerender } = await open(PRICES);

        await act(async () => rerender(<MemoryRouter><ModelPage name={PRICES} {...LOSS} /></MemoryRouter>));

        expect(picked('Score')).toEqual(['Loss']);
        expect(loadReport.mock.calls).toEqual([
            [PRICES, 'history', 20],
            [PRICES, 'track-record', 20],
            ['tables-gnn', 'track-record', 20],
            ['pt-gnn', 'track-record', 20],
            ['tables-gnn-rates', 'track-record', 20],
        ]);
    });

    describe('its summary', () => {
        it('says when its live version went live, what it predicts, the days it trained on and how often it gets a new version', async () => {
            stockMoves();
            await open(PRICES);

            expect(document.querySelector('.model-pill').textContent).toBe('Live');
            expect(textsOf('.model-stat-head > *', cardOf('Live version'))).toEqual(['Live version', 'Sat Jan 16', 'the version in charge']);
            expect(rowsOf(cardOf('Live version'))).toEqual([
                ['Predicts', 'the next trading day'],
                ['Trained on', '400 days'],
                ['New version', 'once a week'],
            ]);
        });

        it('has its take-down checks in one row, with no hold named, over what one that reaches its limit does', async () => {
            stockMoves();
            await open(PRICES);

            ['cards', 'boxes'].forEach((where) => {
                const block = document.querySelector(`.model-summary-${where} .model-checks-block`);

                expect(checksIn(where)).toEqual([['Each day', '5-day average', '20-day average'], ['0 of 5', '0 of 10', '0 of 5']]);
                expect(block.querySelector('.model-checks')).toHaveClass('model-checks-alone');
                expect(block.querySelectorAll('tbody th')).toHaveLength(0);
                expect(block.querySelector('.model-checks-note').textContent).toBe(LIMIT_NOTE);
            });
        });

        it('counts its attempts, one a week, with no row for a kind, and says how each is made and tested', async () => {
            stockMoves();
            await open(PRICES);

            const card = cardOf('Attempts that went live');

            expect(textsOf('.model-stat-head > *', card)).toEqual(['Attempts that went live', '5 of 6', 'one attempt a week']);
            expect(rowsOf(card)).toEqual([
                ['Last attempt', 'Sat Jan 16, took over'],
                ['Started', 'Sat Jan 16, 4:21 AM ET'],
                ['Took', '2.1 s'],
            ]);
            expect(card.querySelector('.model-stat-note').textContent).toBe(WEEKLY_NOTE);
        });

        it.each([
            ['Size of the move', 'move_pinball', 23, 'last 20 days', '0.261', '0.264', '0.262', MOVE_NOTE],
            ['Size of the move', 'move_pinball', 3, '3 days so far', '0.261', '0.264', '0.262', MOVE_NOTE],
            ['Loss', 'loss', 23, 'last 20 days', '1.647', '1.650', '1.651', OWN_LOSS_NOTE],
            ['Loss', 'loss', 3, '3 days so far', '1.647', '1.650', '1.651', OWN_LOSS_NOTE],
        ])('gives its %s (%s), with %i scored days, from its track record: its average, the baseline\'s and tables-gnn\'s over the same days', async (label, score, count, days, mine, baseline, theirs, note) => {
            stockMoves({ count: count });
            await open(PRICES, { scores: { [PRICES]: score } });

            const card = cardOf(`${label}, ${days}`);

            expect(card.querySelector('.model-stat-value').textContent).toBe(mine);
            expect(card.querySelector('.model-stat-detail').textContent).toBe(`▲ 0.003 better than baseline, ${baseline}`);
            expect(card.querySelector('.model-stat-detail')).toHaveClass('model-gap-better');
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(note);
            expect(rowsOf(card)).toEqual([
                ['Among Stock moves models', '1st of 4'],
                ['tables-gnn, same days', theirs],
                ['Scored days', String(count)],
            ]);
            expect([averageOf(PRICES, score, count), averageOf(PRICES, score, count, 'baseline'), averageOf('tables-gnn', score, count)]).toEqual([mine, baseline, theirs]);
        });

        it.each([['Size of the move', 'move_pinball', '0.262'], ['Loss', 'loss', '1.651']])('sets tables-gnn\'s %s beside its own over the days its own average takes in, whatever tables-gnn did on the days before', async (label, score, theirs) => {
            const records = pricesRecordsOf();
            const first = records[PRICES][3].day;
            const worse = records['tables-gnn'].map((row) => (row.day < first ? { ...row, score: { ...row.score, [score]: 9 } } : row));

            stockMoves({ records: { 'tables-gnn': worse } });
            await open(PRICES, { scores: { [PRICES]: score } });

            expect(records[PRICES].slice(3)).toHaveLength(20);
            expect(rowsOf(cardOf(`${label}, last 20 days`)).slice(0, 2)).toEqual([['Among Stock moves models', '1st of 4'], ['tables-gnn, same days', theirs]]);
        });

        it('adds loss part by part on Loss, the size of the move first, and says the other two are the baseline\'s', async () => {
            stockMoves();
            await open(PRICES, LOSS);

            const card = cardOf('Loss, last 20 days');

            expect(card.querySelector('.model-stat-group-head').textContent).toBe('Loss, part by part');
            expect(partsOf(card)).toEqual([
                ['Size of the move', averageOf(PRICES, 'move_pinball'), '▲ 0.003 better'],
                ['Up or down', averageOf(PRICES, 'up_log_loss'), 'the baseline’s'],
                ['Beats the average stock', averageOf(PRICES, 'beats_log_loss'), 'the baseline’s'],
            ]);
            expect(textsOf('.model-part-theirs', card)).toEqual(['the baseline’s', 'the baseline’s']);
            expect(textsOf('.model-part-value', card)).toEqual(['0.261', '0.693', '0.693']);
        });

        it('has no parts on Size of the move, which is one', async () => {
            stockMoves();
            await open(PRICES);

            expect(document.querySelector('.model-parts, .model-stat-group')).toBeNull();
        });
    });

    describe('its place among its task\'s models', () => {
        const place = () => rowsOf(cardOf('Size of the move, last 20 days')).find(([name]) => name === 'Among Stock moves models');

        it('leaves out of the count a model not scored on every day its average takes in, and counts one that missed a day before them', async () => {
            const records = pricesRecordsOf();
            const days = records[PRICES].map((row) => row.day);
            const without = (day) => ({ 'pt-gnn': records['pt-gnn'].filter((row) => row.day !== day) });

            stockMoves({ records: without(days[10]) });

            const { unmount } = await open(PRICES);

            expect(place()[1]).toBe('1st of 3');

            unmount();
            stockMoves({ records: without(days[2]) });
            await open(PRICES);

            expect(days).toHaveLength(23);
            expect(place()[1]).toBe('1st of 4');
        });

        it('shares the better place with a model it ties, and comes after one that did better', async () => {
            const mine = pricesRecordsOf()[PRICES];
            const better = mine.map((row) => ({ ...row, score: { ...row.score, move_pinball: row.score.move_pinball - 0.01 } }));

            stockMoves({ records: { 'pt-gnn': mine } });

            const { unmount } = await open(PRICES);

            expect(place()[1]).toBe('1st of 4');

            unmount();
            stockMoves({ records: { 'pt-gnn': better } });
            await open(PRICES);

            expect(place()[1]).toBe('2nd of 4');
        });

        it('names its task by its id where the listing doesn\'t describe it, its two scores and its own words the same', async () => {
            stockMoves({ listing: { ...pricesListingOf(), tasks: [] } });
            await open(PRICES);

            expect(rowsOf(cardOf('Size of the move, last 20 days'))[0]).toEqual(['Among next-day-move models', '1st of 4']);
            expect(choices('Score')).toEqual(['Size of the move', 'Loss']);
            expect(document.querySelector('.model-lede')).toHaveTextContent(/^How big each S&P 500 stock’s move will be/);
        });
    });

    describe('its cards', () => {
        it('draws its weekly attempts, its track record, and last how it did against tables-gnn: no Scores by hold, and nothing on when results come in', async () => {
            stockMoves();
            await open(PRICES);

            expect(cardsInOrder()).toEqual(['model-attempts', 'model-track', 'model-against']);
            expect([cardTitle('.model-attempts'), cardTitle('.model-track'), cardTitle('.model-against')])
                .toEqual([WEEKLY_TITLE, 'Track record: Size of the move', 'Against tables-gnn']);
            expect(document.querySelector('.model-by-hold, .model-when')).toBeNull();
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/Scores by hold|When results come in/);
        });

        it('asks of its attempts whether each week\'s new version beat the simple guess, its test in words of weeks, with no chart of how long each took', async () => {
            stockMoves();
            await open(PRICES);

            const card = document.querySelector('.model-attempts');

            expect(WEEKLY_TITLE).toBe('Did each week’s new version beat the simple guess?');
            expect(card.querySelector('.model-attempts-newest').textContent).toBe('Newest test: Sat Jan 16');
            expect(card.querySelector('.model-card-sub').textContent).toBe(
                'Once a week, after its last trading day, a new version takes a test: the 3 newest days whose results are in, which it never trained on. '
                + 'It takes over if it beats the simple guess. The version in charge takes the same test, so you can compare. Lower is better.',
            );
            expect(textsOf('.model-legend > li', card)).toEqual(['New version, took over', 'New version, kept back', 'Version in charge', 'Simple guess from averages (the baseline)']);
            expect(within(within(card).getByRole('group', { name: 'Weeks' })).getAllByRole('button')).toHaveLength(6);
            expect(textsOf('.model-card-minor', card)).toEqual(['How far each new version beat or missed the simple guess']);
            expect(card).not.toHaveTextContent(/Taking over is decided by loss/);
        });

        it.each([
            ['Size of the move', 'move_pinball', 'On the size of the move it beat the simple guess by 0.003 and tied the version in charge.'],
            ['Loss', 'loss', 'On loss it beat the simple guess by 0.003 and tied the version in charge.'],
        ])('says on %s how the newest week\'s version did on that score, and that it was built from scratch in 2 seconds', async (label, score, result) => {
            stockMoves();
            await open(PRICES, { scores: { [PRICES]: score } });

            expect(document.querySelector('.model-night-title').textContent).toBe('Sat Jan 16 · weekly full retrain');
            expect(document.querySelector('.model-night-result')).toHaveTextContent(result);
            expect(textsOf('.model-night-line')).toEqual(['Built from scratch in 2.1 s.']);
        });

        it.each([['Size of the move', 'move_pinball'], ['Loss', 'loss']])('draws its track record on %s, with no hold named, beside any of its task\'s models', async (label, score) => {
            stockMoves();
            await open(PRICES, { scores: { [PRICES]: score } });

            const track = document.querySelector('.model-track');

            expect(cardTitle('.model-track')).toBe(`Track record: ${label}`);
            expect(track.querySelector('.model-card-sub').textContent).toBe('The actual predictions the site published each day, scored the next trading day.');
            expect(track.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^${label} of tables-gnn-prices and the know-nothing baseline`)));
            expect(textsOf('.model-other option', track)).toEqual(['No other model', 'pt-gnn', 'tables-gnn', 'tables-gnn-rates']);

            await userEvent.selectOptions(within(track).getByRole('combobox', { name: 'Compare with' }), 'pt-gnn');

            expect(loadReport).toHaveBeenLastCalledWith('pt-gnn', 'track-record', 20);
            expect(track.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^${label} of tables-gnn-prices and pt-gnn and the know-nothing baseline`)));
        });

        it.each([
            [
                'Size of the move', 'move_pinball',
                'tables-gnn-prices starts from tables-gnn’s size of the move, so the gap between the two is what the daily prices add. '
                + 'Both are scored on the same days. Lower is better.',
                'tables-gnn-prices beat tables-gnn on 16 of the last 20 scored days, and by 0.001 on average.',
            ],
            [
                'Loss', 'loss',
                'On loss, the gap also counts tables-gnn’s predictions of up or down and of beating the average stock, which tables-gnn-prices doesn’t make. '
                + 'To see only what the daily prices add, pick “Size of the move”. Both are scored on the same days. Lower is better.',
                'tables-gnn-prices beat tables-gnn on 20 of the last 20 scored days, and by 0.004 on average.',
            ],
        ])('sets its record against tables-gnn\'s on %s, saying what the gap is, with nothing on the rates', async (label, score, about, verdict) => {
            stockMoves();
            await open(PRICES, { scores: { [PRICES]: score } });

            expect(against().querySelector('.model-card-sub').textContent).toBe(about);
            expect(against().querySelector('.model-verdict').textContent).toBe(verdict);
            expect(against()).not.toHaveTextContent(/\brates\b/i);
            expect(against().querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^${label} of tables-gnn-prices and tables-gnn`)));
        });

        it('has no Against card, and no figure of tables-gnn\'s, where the listing doesn\'t hold it or the two were never scored on the same day', async () => {
            const listing = pricesListingOf();
            const apart = pricesRecordsOf()['tables-gnn'].filter((row) => row.day < '2026-12-11');
            const rows = () => rowsOf(cardOf('Size of the move, last 20 days'));

            stockMoves({ listing: { ...listing, models: listing.models.filter((model) => model.name !== 'tables-gnn') } });

            const { unmount } = await open(PRICES);

            expect(against()).toBeNull();
            expect(rows()).toEqual([['Among Stock moves models', '1st of 3'], ['Scored days', '23']]);

            unmount();
            stockMoves({ records: { 'tables-gnn': apart } });
            await open(PRICES);

            expect(against()).toBeNull();
            expect(rows()).toEqual([['Among Stock moves models', '1st of 3'], ['Scored days', '23']]);
        });
    });

    describe('with 3 scored days', () => {
        it('counts them so far, in its status, its score\'s name and how it did against tables-gnn, and says its live version is its first', async () => {
            stockMoves({ count: 3 });
            await open(PRICES);

            expect(document.querySelector('.model-pill').textContent).toBe('New · day 3 of 20');
            expect(textsOf('.model-stat-head > *', cardOf('Live version'))).toEqual(['Live version', 'Sat Dec 12', 'the version in charge', 'its first version, not yet beaten']);
            expect(cardOf('Size of the move, 3 days so far')).not.toBeNull();
            expect(against().querySelector('.model-verdict').textContent).toBe('tables-gnn-prices beat tables-gnn on 2 of 3 scored days so far, and by 0.001 on average.');
        });

        it('says “not yet” for a check without its days, and what that means', async () => {
            stockMoves({ count: 3 });
            await open(PRICES);

            expect(checksIn('cards')).toEqual([['Each day', '5-day average', '20-day average'], ['0 of 5', 'not yet', 'not yet']]);
            expect(document.querySelector('.model-checks-note').textContent).toBe(`A check says “not yet” until it has the scored days it needs. ${LIMIT_NOTE}`);
        });

        it('gives its one attempt', async () => {
            stockMoves({ count: 3 });
            await open(PRICES);

            const card = cardOf('Attempts that went live');

            expect(textsOf('.model-stat-head > *', card)).toEqual(['Attempts that went live', '1 of 1', 'one attempt a week']);
            expect(rowsOf(card)).toEqual([
                ['Last attempt', 'Sat Dec 12, took over'],
                ['Started', 'Sat Dec 12, 6:16 PM ET'],
                ['Took', '2.1 s'],
            ]);
        });
    });

    describe('before its first scored day', () => {
        it.each([['Size of the move', 'move_pinball'], ['Loss', 'loss']])('says on %s when each result comes in, in place of its figure, with no place, no figure of tables-gnn\'s and no parts', async (label, score) => {
            stockMoves({ count: 0 });
            await open(PRICES, { scores: { [PRICES]: score } });

            const card = cardOf(label);

            expect(document.querySelector('.model-pill').textContent).toBe('New');
            expect(textsOf('.model-stat-head > *', card)).toEqual([label, '–', NO_RESULTS, SCORED_LINE]);
            expect(rowsOf(card)).toEqual([['Scored days', 'none yet']]);
            expect(document.querySelector('.model-parts')).toBeNull();
            expect(checksIn('cards')[1]).toEqual(['not yet', 'not yet', 'not yet']);
        });

        it('says no day is scored yet in place of its track record, and has no Against card', async () => {
            stockMoves({ count: 0 });
            await open(PRICES);

            expect(screen.getByText('No days scored yet.')).toBeInTheDocument();
            expect(cardsInOrder()).toEqual(['model-attempts']);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/null|undefined|NaN/);
        });
    });

    describe('what it never says', () => {
        //
        // a hold, a night's attempt, or a score the model doesn't have, however a
        // page of its task's other models says it
        //
        const NOT_ITS_OWN = /\bholds?\b|\b(5|20)-day\b|\bcombined\b|every night|nightly|night[’']s|\bAUC\b|\baccuracy\b|\btop 10\b/gi;

        //
        // everything a page says, seen or heard, a line each: its text, with each
        // table of numbers open, a day's popup over each chart, and every label,
        // title and note -- a note is the title of what it is on until it opens.
        // The text is read both piece by piece, as two buttons' names run together
        // in the whole of it, and whole, for a sentence in more than one piece
        //
        async function everythingSaid() {
            const page = document.querySelector('.model-page');
            const said = [];

            for (const toggle of screen.getAllByRole('button', { name: 'Show the numbers' })) {
                await userEvent.click(toggle);
            }

            page.querySelectorAll('.recharts-wrapper').forEach((chart) => {
                act(() => pointAt(chart, 300));
                said.push(...textsOf('.model-chart-tip'));
            });

            const pieces = document.createTreeWalker(page, window.NodeFilter.SHOW_TEXT);

            while (pieces.nextNode()) {
                said.push(pieces.currentNode.data);
            }

            page.querySelectorAll('[aria-label], [title]').forEach((each) => said.push(each.getAttribute('aria-label'), each.getAttribute('title')));

            return said.concat(page.textContent).filter(Boolean).join('\n');
        }

        it.each([[0, 'move_pinball'], [0, 'loss'], [3, 'move_pinball'], [3, 'loss'], [23, 'move_pinball'], [23, 'loss']])(
            'names no hold, no nightly attempt and no score but its own, with %i scored days, on %s',
            async (count, score) => {
                stockMoves({ count: count });
                await open(PRICES, { scores: { [PRICES]: score } });

                const said = await everythingSaid();

                //
                // two of its take-down checks are of averages over 5 and 20 days
                //
                expect(said.replace(/\b(5|20)-day average\b/g, '').match(NOT_ITS_OWN)).toBeNull();
                expect(said).toContain(score === 'loss' ? OWN_LOSS_NOTE : MOVE_NOTE);
                expect(said).not.toMatch(/null|undefined|NaN/);
            },
        );

        it('is found by the same reading of tables-gnn\'s page', async () => {
            stockMoves({ history: historyOf() });
            await open('tables-gnn');

            const said = await everythingSaid();
            const found = new Set(said.match(NOT_ITS_OWN).map((each) => each.toLowerCase()));

            ['hold', '5-day', '20-day', 'combined', 'every night', 'nightly', 'night’s', 'auc', 'accuracy', 'top 10'].forEach((each) => {
                expect(found).toContain(each);
            });
        });
    });

    describe('while it loads', () => {
        it('holds its own titles until the listing is in: Size of the move, or Loss where the reader picked it there, and its weekly attempts', async () => {
            loadListing.mockReturnValue(FOREVER);

            const { unmount } = await open(PRICES);

            expect(screen.getByRole('status').textContent).toBe('Loading the model…');
            expect(textsOf('.model-stat-label')).toEqual(['Live version', 'Attempts that went live', 'Size of the move']);
            expect(textsOf('.stream-focus-figure-label')).toEqual(['Live version', 'Went live', 'Size of the move']);
            expect(textsOf('.model-card .model-fold')).toEqual([WEEKLY_TITLE, 'Track record']);

            unmount();
            await open(PRICES, LOSS);

            expect(textsOf('.model-stat-label')).toEqual(['Live version', 'Attempts that went live', 'Loss']);
        });

        it('holds its figure, its place and tables-gnn\'s figure as bars while its track record is on its way, then fills them in', async () => {
            const track = deferred();

            stockMoves({ records: { [PRICES]: track.promise } });
            await open(PRICES);

            const card = cardOf('Size of the move, last 20 days');

            expect(card.querySelector('.model-stat-value > .graph-pending-bar')).not.toBeNull();
            expect(card.querySelector('.model-stat-detail > .graph-pending-bar')).not.toBeNull();
            expect(rowsOf(card)).toEqual([['Among Stock moves models', ''], ['tables-gnn, same days', ''], ['Scored days', '23']]);
            expect(bars(card)).toBe(4);
            expect(phoneBoxes()[2]).toEqual(['Size of the move', '']);
            expect(phoneLines().slice(0, 5)).toEqual([
                'Size of the move, last 20 days: ',
                SCORED_LINE,
                ['Among Stock moves models', ''],
                ['tables-gnn, same days', ''],
                ['Scored days', '23'],
            ]);
            expect(against()).toBeNull();

            await act(async () => track.resolve(pricesRecordsOf()[PRICES]));

            expect(card.querySelector('.model-stat-value').textContent).toBe('0.261');
            expect(rowsOf(card)[0]).toEqual(['Among Stock moves models', '1st of 4']);
            expect(bars(document.querySelector('.model-page'))).toBe(0);
            expect(against()).not.toBeNull();
        });

        it('has its loss from the listing at once, its place and its parts once the track records are in', async () => {
            const track = deferred();

            stockMoves({ records: { [PRICES]: track.promise } });
            await open(PRICES, LOSS);

            const card = cardOf('Loss, last 20 days');

            expect(card.querySelector('.model-stat-value').textContent).toBe('1.647');
            expect(card.querySelector('.model-stat-detail').textContent).toBe('▲ 0.003 better than baseline, 1.650');
            expect(bars(card)).toBe(2);
            expect(partsOf(card)).toEqual([]);

            await act(async () => track.resolve(pricesRecordsOf()[PRICES]));

            expect(bars(card)).toBe(0);
            expect(partsOf(card)).toHaveLength(3);
        });

        it('waits for every model\'s track record before it says its place, and for tables-gnn\'s alone before its figure', async () => {
            const late = deferred();
            const rows = () => rowsOf(cardOf('Size of the move, last 20 days'));

            stockMoves({ records: { 'pt-gnn': late.promise } });

            const { unmount } = await open(PRICES);

            expect(rows()).toEqual([['Among Stock moves models', ''], ['tables-gnn, same days', '0.262'], ['Scored days', '23']]);
            expect(against().querySelector('.model-verdict')).not.toBeNull();

            await act(async () => late.resolve(pricesRecordsOf()['pt-gnn']));

            expect(rows()[0]).toEqual(['Among Stock moves models', '1st of 4']);

            unmount();
            stockMoves({ records: { 'tables-gnn': FOREVER } });
            await open(PRICES);

            expect(rows()).toEqual([['Among Stock moves models', ''], ['tables-gnn, same days', ''], ['Scored days', '23']]);
            expect(against()).toHaveTextContent('Loading tables-gnn’s track record…');
        });

        it('holds nothing as a bar before its first scored day, with no average on its way', async () => {
            stockMoves({ count: 0, records: { [PRICES]: FOREVER, 'pt-gnn': FOREVER } });
            await open(PRICES);

            expect(bars(document.querySelector('.model-summary'))).toBe(0);
            expect(rowsOf(cardOf('Size of the move'))).toEqual([['Scored days', 'none yet']]);
        });

        it('titles its weekly attempts while they are on their way, and says so where they can\'t be had, or there are none', async () => {
            stockMoves({ history: FOREVER });

            let view = await open(PRICES);

            expect(screen.getByRole('status').textContent).toBe('Loading the weekly attempts…');
            expect(textsOf('.model-card .model-fold')[0]).toBe(WEEKLY_TITLE);
            expect(rowsOf(cardOf('Attempts that went live'))).toEqual([]);
            expect(cardOf('Attempts that went live').querySelector('.model-stat-note')).toBeNull();

            view.unmount();
            stockMoves({ history: null });
            view = await open(PRICES);

            expect(screen.getByText('The weekly attempts could not be loaded.')).toBeInTheDocument();

            view.unmount();
            stockMoves({ history: [] });
            await open(PRICES);

            expect(screen.getByText('No weekly attempts yet.')).toBeInTheDocument();
        });
    });

    describe('where a track record can\'t be loaded', () => {
        it('says so of its own, with a dash for its figure, and no place, no figure of tables-gnn\'s and no Against card', async () => {
            stockMoves({ records: { [PRICES]: null } });
            await open(PRICES);

            const card = cardOf('Size of the move, last 20 days');

            expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
            expect(textsOf('.model-stat-head > *', card)).toEqual(['Size of the move, last 20 days', '–', '', SCORED_LINE]);
            expect(rowsOf(card)).toEqual([['Scored days', '23']]);
            expect(phoneLines()[0]).toBe('Size of the move, last 20 days: –');
            expect(bars(document.querySelector('.model-page'))).toBe(0);
            expect(against()).toBeNull();
        });

        it('keeps its loss, from the listing, without its parts', async () => {
            stockMoves({ records: { [PRICES]: null } });
            await open(PRICES, LOSS);

            const card = cardOf('Loss, last 20 days');

            expect(card.querySelector('.model-stat-value').textContent).toBe('1.647');
            expect(partsOf(card)).toEqual([]);
            expect(rowsOf(card)).toEqual([['Scored days', '23']]);
        });

        it('has no place without another model\'s, as the count would be short, and keeps the rest', async () => {
            stockMoves({ records: { 'pt-gnn': null } });
            await open(PRICES);

            expect(rowsOf(cardOf('Size of the move, last 20 days'))).toEqual([['tables-gnn, same days', '0.262'], ['Scored days', '23']]);
            expect(against().querySelector('.model-verdict')).not.toBeNull();
        });

        it('says so in the Against card of tables-gnn\'s, with no figure of it', async () => {
            stockMoves({ records: { 'tables-gnn': null } });
            await open(PRICES);

            expect(against()).toHaveTextContent('The track record of tables-gnn could not be loaded.');
            expect(rowsOf(cardOf('Size of the move, last 20 days'))).toEqual([['Scored days', '23']]);
        });
    });

    describe('taken down, and retired', () => {
        const NOTHING = 'Nothing predicts until a new version beats the baseline on the days it was tested on.';
        const down = (why) => stockMovesWith(PRICES, { down: { since: '2027-01-12', hold: 1, ...why } });

        it.each([
            ['Worse than the baseline 5 scored days in a row.', { reason: 'worse', days: 1, in_a_row: 5 }],
            ['Its 5-day average was worse than the baseline’s 10 days in a row.', { reason: 'worse', days: 5, in_a_row: 10 }],
            ['Its track record showed nothing better than the baseline.', { reason: 'track_record', days: null, in_a_row: null }],
        ])('names no hold in why it was taken down, in its card and in a phone\'s note and line: %s', async (why, check) => {
            stockMoves({ listing: down(check) });
            await open(PRICES);

            expect(document.querySelector('.model-pill').textContent).toBe('Behind baseline');
            expect(textsOf('.model-stat-head > *', cardOf('Live version')).slice(2)).toEqual([why, NOTHING]);
            expect(cardOf('Live version').querySelector('.model-stat-value')).toHaveTextContent('Taken down Jan 12');
            expect(document.querySelector('.model-down-line').textContent).toBe(`${why} ${NOTHING}`);
            expect(phoneBoxes()[0]).toEqual(['Taken down', 'Jan 12']);
            expect(document.querySelector('.model-summary-boxes .stream-focus-figure-label')).toHaveAccessibleDescription(why);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/\bhold\b/);
        });

        it('says when it retired, over its last 20 days, with no checks', async () => {
            stockMoves({ listing: stockMovesWith(PRICES, { retired: '2027-01-20' }) });
            await open(PRICES);

            expect(document.querySelector('.model-pill').textContent).toBe('Retired');
            expect(textsOf('.model-stat-head > *', cardOf('Live version'))).toEqual(['Live version', 'Retired Jan 20', 'its last version went live Sat Jan 16']);
            expect(checksIn('cards')).toBeNull();
            expect(phoneLines()).not.toContain('model-checks-block');
            expect(rowsOf(cardOf('Size of the move, last 20 days'))[0]).toEqual(['Among Stock moves models', '1st of 4']);
            expect(cardsInOrder()).toEqual(['model-attempts', 'model-track', 'model-against']);
        });
    });

    describe('on a phone', () => {
        it('draws the three figures as boxes, named for themselves, each note saying what its figure is and none naming a place', async () => {
            stockMoves();

            const { unmount } = await open(PRICES);
            const notes = () => [...document.querySelectorAll('.model-summary-boxes .stream-focus-figure-label')];
            const went = `Of every weekly attempt, how many went live and replaced the version in charge. ${WEEKLY_NOTE}`;

            expect(phoneBoxes()).toEqual([['Live version', 'Jan 16', 'in charge'], ['Went live', '5 of 6'], ['Size of the move', '0.261']]);
            expect(notes()[0]).not.toHaveClass('stream-focus-noted');
            expect(notes()[1]).toHaveAccessibleDescription(went);
            expect(notes()[2]).toHaveAccessibleDescription(MOVE_NOTE);

            unmount();
            stockMoves({ count: 3 });
            await open(PRICES, LOSS);

            expect(phoneBoxes()).toEqual([['Live version', 'Dec 12', 'in charge'], ['Went live', '1 of 1'], ['Loss', '1.647']]);
            expect(notes()[0]).toHaveAccessibleDescription('Its first version, not yet beaten.');
            expect(notes()[2]).toHaveAccessibleDescription(OWN_LOSS_NOTE);
        });

        it('has the cards\' rows under them: the score\'s, then the checks, then the live version\'s and the attempts\'', async () => {
            stockMoves();
            await open(PRICES);

            expect(phoneLines()).toEqual([
                'Size of the move, last 20 days: ▲ 0.003 better than baseline, 0.264',
                SCORED_LINE,
                ['Among Stock moves models', '1st of 4'],
                ['tables-gnn, same days', '0.262'],
                ['Scored days', '23'],
                'model-checks-block',
                ['Predicts', 'the next trading day'],
                ['Trained on', '400 days'],
                ['New version', 'once a week'],
                ['Last attempt', 'Sat Jan 16, took over'],
                ['Started', 'Sat Jan 16, 4:21 AM ET'],
                ['Took', '2.1 s'],
            ]);
        });

        it('has loss\'s parts there too on Loss, after the score\'s rows', async () => {
            stockMoves();
            await open(PRICES, LOSS);

            expect(phoneLines().slice(0, 7)).toEqual([
                'Loss, last 20 days: ▲ 0.003 better than baseline, 1.650',
                SCORED_LINE,
                ['Among Stock moves models', '1st of 4'],
                ['tables-gnn, same days', '1.651'],
                ['Scored days', '23'],
                'model-parts',
                'model-checks-block',
            ]);
            expect(partsOf(document.querySelector('.model-summary-details')).map((part) => part[2])).toEqual(['▲ 0.003 better', 'the baseline’s', 'the baseline’s']);
        });

        it('says before its first scored day when each result comes in', async () => {
            stockMoves({ count: 0 });
            await open(PRICES);

            expect(phoneBoxes()[2]).toEqual(['Size of the move', '–']);
            expect(phoneLines().slice(0, 4)).toEqual([NO_RESULTS, SCORED_LINE, ['Scored days', 'none yet'], 'model-checks-block']);
        });
    });
});

describe('tables-minutes\' page, on its own holds (#361)', () => {
    //
    // tables-minutes' listing, history and track record, 17 scored days on each
    // of its holds -- or what a case gives in their place
    //
    function minutes({ listing = minutesListingOf(), history = minutesHistoryOf(), track = minutesTrackOf() } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : track));
    }

    const LOSS_OF_TWO = 'Loss adds two scores: up or down, and beating the average stock. Lower is better. A coin flip scores 0.693 on each. '
        + 'The baseline is what knowing nothing scored on the same days.';

    it('offers 5, 15 and 30 minutes, with a result on each and nothing grayed out, on 5 to start, with what a hold is in its note', async () => {
        minutes();
        await open('tables-minutes');

        expect(choices('Hold')).toEqual(['5 minutes', '15 minutes', '30 minutes']);
        expect(picked('Hold')).toEqual(['5 minutes']);
        expect(grayed('Hold')).toEqual([]);
        expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How far ahead each prediction looks.');
    });

    it('hands up each hold picked by its key', async () => {
        const onHold = jest.fn();

        minutes();
        await open('tables-minutes', { onHold: onHold });

        await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: '15 minutes' }));
        await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: '30 minutes' }));

        expect(onHold.mock.calls).toEqual([['15m'], ['30m']]);
    });

    it.each([[5], [20], ['combined'], ['3m']])('reads a hold of %s kept from another page as 5 minutes', async (hold) => {
        minutes();
        await open('tables-minutes', { hold: hold });

        expect(picked('Hold')).toEqual(['5 minutes']);
        expect(document.querySelector('.model-hold-line')).toHaveTextContent(/^5-minute hold:/);
    });

    it.each([
        ['5m', '5', '3:55 PM', '1.385', '▲ 0.001 better than baseline, 1.386', [['Up or down', '0.692', '▲ 0.001 better'], ['Beats the average stock', '0.693', 'level']]],
        ['15m', '15', '3:45 PM', '1.388', '▼ 0.001 worse than baseline, 1.386', [['Up or down', '0.694', 'level'], ['Beats the average stock', '0.693', 'level']]],
        ['30m', '30', '3:30 PM', '1.390', '▼ 0.003 worse than baseline, 1.387', [['Up or down', '0.696', '▼ 0.001 worse'], ['Beats the average stock', '0.693', 'level']]],
    ])('on %s says when each prediction is made and for how long, and gives its loss there, in two parts', async (hold, long, last, mine, stands, parts) => {
        minutes();
        await open('tables-minutes', { hold: hold });

        const card = cardOf(`Loss, ${long}-minute hold, 17 days so far`);

        expect(picked('Hold')).toEqual([`${long} minutes`]);
        expect(document.querySelector('.model-hold-line').textContent).toBe(`${long}-minute hold: from each 5-minute mark to ${long} minutes later, 9:35 AM to ${last}.`);
        expect(card.querySelector('.model-stat-value').textContent).toBe(mine);
        expect(card.querySelector('.model-stat-detail').textContent).toBe(stands);
        expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(LOSS_OF_TWO);
        expect(partsOf(card)).toEqual(parts);
        expect(rowsOf(card)).toEqual([['Scored days on this hold', '17'], ['Each result comes in', 'once the day’s minutes are in']]);

        // the number and its unit are never parted where the box breaks its name
        expect(phoneBoxes()[2]).toEqual([`Loss, ${long}\u00a0minutes`, mine]);
    });

    it('says it predicts 5, 15 and 30 minutes, and that its attempts are judged on the first, whichever hold is picked', async () => {
        minutes();
        await open('tables-minutes', { hold: '30m' });

        const card = cardOf('Attempts that went live');

        expect(rowsOf(cardOf('Live version'))[0]).toEqual(['Predicts', '5, 15 and 30 minutes']);
        expect(rowsOf(card).slice(0, 2)).toEqual([['Nightly updates', '2 of 3 went live'], ['Weekly retrains', '1 of 2 went live']]);
        expect(rowsOf(card).pop()).toEqual(['Judged on', 'the 5-minute hold']);
        expect(card.querySelector('.model-stat-note').textContent).toBe(MINUTE_ATTEMPTS_NOTE);
        expect(document.querySelector('.model-attempts .model-card-sub')).toHaveTextContent(/These are the 5-minute hold’s scores, so the hold picker doesn’t move this card\.$/);
        expect(document.querySelector('.model-page')).not.toHaveTextContent(/1-day|5 or 20-day|\bcombined\b/i);
    });

    it('has its three holds in Scores by hold, the one picked shaded', async () => {
        minutes();
        await open('tables-minutes', { hold: '15m' });

        const rows = [...document.querySelectorAll('.model-holds-table tbody tr')];
        const about = ['Average of 17 scored days so far', 'Nov 12 to Dec 7', 'Comes in once the day’s minutes are in'];

        expect(rows.map((row) => textsOf('th > span', row))).toEqual([['5 minutes', ...about], ['15 minutes', ...about], ['30 minutes', ...about]]);
        expect(rows.map((row) => row.querySelector('.model-holds-value').textContent)).toEqual(['1.385', '1.388', '1.390']);
        expect(rows.map((row) => row.className)).toEqual(['', 'model-holds-picked', '']);
        expect(textsOf('.model-holds-list .model-holds-name')).toEqual(['5 minutes', '15 minutes', '30 minutes']);
        expect(document.querySelector('.model-by-hold')).not.toHaveTextContent(/combined/i);
    });

    it.each([['5m', '5'], ['15m', '15'], ['30m', '30']])('draws its track record on %s, scored once the day\'s minutes are in', async (hold, long) => {
        minutes();
        await open('tables-minutes', { hold: hold });

        const track = document.querySelector('.model-track');

        expect(track.querySelector('.model-fold').textContent).toBe(`Track record, ${long}-minute hold: Loss`);
        expect(track.querySelector('.model-card-sub').textContent).toBe('The actual predictions the site published each day, scored once that day’s minutes are in.');
        expect(track.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^Loss on the ${long}-minute hold of tables-minutes`)));
    });

    it('has no card of when results come in, as its three come in together, and asks for its own two reports alone', async () => {
        minutes();
        await open('tables-minutes');

        expect(cardsInOrder()).toEqual(['model-by-hold', 'model-attempts', 'model-track']);
        expect(document.querySelector('.model-page')).not.toHaveTextContent('When results come in');
        expect(loadReport.mock.calls).toEqual([['tables-minutes', 'history', 20], ['tables-minutes', 'track-record', 20]]);
    });

    it('says what its top 10 is: the stocks it\'s surest of at each 5-minute mark', async () => {
        minutes();
        await open('tables-minutes', { hold: '15m', scores: { 'next-5-minutes': 'top10_gain' } });

        const note = noteOf('top10_gain', { id: 'next-5-minutes' }, '15m');

        expect(note).toMatch(/at each 5-minute mark/);
        expect(cardOf('Top 10 gain, 15-minute hold, 17 days so far').querySelector('.model-noted')).toHaveAccessibleDescription(note);
    });
});

describe('the other Stock moves models\' pages, beside tables-gnn-prices (#361)', () => {
    const EMPTY = { days: 0, score: null, baseline: null };
    const placeOn = (label) => rowsOf(cardOf(label)).find(([name]) => name === 'Among Stock moves models')[1];
    const compared = () => textsOf('.model-other option').slice(1);

    //
    // the listing with tables-gnn ahead of the others on Up/down AUC, and any
    // other change to it a case makes
    //
    function gnnAhead(overrides = {}) {
        const { holds } = pricesListingOf().models.find((model) => model.name === 'tables-gnn');

        return stockMovesWith('tables-gnn', { holds: { ...holds, '1d': { ...holds['1d'], score: { ...holds['1d'].score, auc_up: 0.53 } } }, ...overrides });
    }

    it('count tables-gnn-prices among their task\'s models only on Loss with the 1-day hold', async () => {
        const on = async (label, props) => {
            const { unmount } = await open('tables-gnn', props);
            const place = placeOn(label);

            unmount();

            return place;
        };

        stockMoves({ listing: gnnAhead(), history: historyOf() });

        expect(await on('Up/down AUC, 1-day hold, last 20 days', { scores: { 'next-day-move': 'auc_up' } })).toBe('1st of 3');
        expect(await on('Loss, 1-day hold, last 20 days', {})).toBe('2nd of 4');
        expect(await on('Loss, 5-day hold, last 20 days', { hold: 5 })).toMatch(/ of 3$/);
        expect(await on('Loss, combined, last 20 days', { hold: 'combined' })).toMatch(/ of 3$/);
        expect(await on('Top 10 gain, 1-day hold, last 20 days', { scores: { 'next-day-move': 'top10_gain' } })).toMatch(/ of 3$/);
    });

    it('offer to compare with it only there', async () => {
        const on = async (props) => {
            const { unmount } = await open('tables-gnn', props);
            const names = compared();

            unmount();

            return names;
        };

        stockMoves({ history: historyOf() });

        expect(await on({})).toEqual(['pt-gnn', 'tables-gnn-prices', 'tables-gnn-rates']);
        expect(await on({ scores: { 'next-day-move': 'auc_up' } })).toEqual(['pt-gnn', 'tables-gnn-rates']);
        expect(await on({ hold: 5 })).toEqual(['pt-gnn', 'tables-gnn-rates']);
        expect(await on({ hold: 'combined' })).toEqual(['pt-gnn', 'tables-gnn-rates']);
    });

    it('let go of it, once compared with, on a score it doesn\'t have', async () => {
        stockMoves({ history: historyOf() });

        const { rerender } = await open('tables-gnn');
        const menu = () => document.querySelector('.model-other select');

        await userEvent.selectOptions(menu(), 'tables-gnn-prices');

        expect(menu()).toHaveValue('tables-gnn-prices');

        await act(async () => rerender(<MemoryRouter><ModelPage name='tables-gnn' scores={{ 'next-day-move': 'auc_up' }} /></MemoryRouter>));

        expect(menu()).toHaveValue('');
        expect(document.querySelector('.model-track')).not.toHaveTextContent('tables-gnn-prices');
    });

    it('offer their own six scores and no Size of the move, whatever is picked on its page, and ask for their own two reports alone', async () => {
        stockMoves({ history: historyOf() });
        await open('tables-gnn', { scores: { 'tables-gnn-prices': 'move_pinball' } });

        expect(choices('Score')).toEqual(STOCK_TASK.scores.map((key) => scoreOf(key).label));
        expect(choices('Score')).not.toContain('Size of the move');
        expect(picked('Score')).toEqual(['Loss']);
        expect(loadReport.mock.calls).toEqual([['tables-gnn', 'history', 20], ['tables-gnn', 'track-record', 20]]);
    });

    it('have no parts of the baseline\'s in their loss, and no Against card', async () => {
        stockMoves({ history: historyOf() });
        await open('tables-gnn');

        expect(partsOf(cardOf('Loss, 1-day hold, last 20 days')).map((part) => part[0])).toEqual(['Up or down', 'Beats the average stock', 'Size of the move']);
        expect(document.querySelector('.model-part-theirs, .model-against')).toBeNull();
    });

    it('read a hold of minutes kept from tables-minutes\' page as 1 day', async () => {
        stockMoves({ history: historyOf() });
        await open('tables-gnn', { hold: '15m' });

        expect(picked('Hold')).toEqual(['1 day']);
        expect(document.querySelector('.model-hold-line')).toHaveTextContent(/^1-day hold:/);
    });

    it('keep tables-gnn\'s 20-day hold, and Combined with it, grayed out until a result of it comes in', async () => {
        const { holds } = pricesListingOf().models.find((model) => model.name === 'tables-gnn');

        stockMoves({ listing: gnnAhead({ holds: { ...holds, '20d': EMPTY, combined: EMPTY } }), history: historyOf() });
        await open('tables-gnn', { hold: 20 });

        expect(choices('Hold')).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        expect(grayed('Hold')).toEqual(['20 days', 'Combined']);
        expect(picked('Hold')).toEqual(['1 day']);
    });
});

describe('rankOverDays (#361)', () => {
    const model = (name, task = 'next-day-move') => ({ name: name, task: task, average_days: 2 });
    const record = (...losses) => losses.map((loss, at) => ({ day: `2026-12-${14 + at}`, score: { loss: loss, auc_up: loss } }));
    const [mine, one, two] = [model('mine'), model('one'), model('two')];

    it('places a model by its average over its latest days, as many as its average takes in, among the others\' over the same days', () => {
        //
        // over the last two days: 1.5 for mine, 1.4 for one, 1.6 for two
        //
        const records = { mine: record(9, 1, 2), one: record(9, 1.4, 1.4), two: record(0, 1.6, 1.6) };

        expect(rankOverDays(mine, [mine, one, two], STOCK_TASK, 'loss', records)).toEqual({ rank: '2nd of 3', among: 'Stock moves models' });
        expect(rankOverDays(two, [mine, one, two], STOCK_TASK, 'loss', records)).toEqual({ rank: '3rd of 3', among: 'Stock moves models' });
    });

    it('puts the highest first on a score that is better higher, and names a task the listing doesn\'t describe by its id', () => {
        const records = { mine: record(0.5, 0.52), one: record(0.5, 0.51) };

        expect(rankOverDays(mine, [one, mine], undefined, 'auc_up', records)).toEqual({ rank: '1st of 2', among: 'next-day-move models' });
    });

    it('leaves out a model that missed one of the days, and one of another task', () => {
        const records = { mine: record(1, 2, 3), one: record(1, 1, 1), two: record(1, 1, 1).slice(0, 2) };
        const other = model('other', 'direction');

        expect(rankOverDays(mine, [mine, one, two, other], STOCK_TASK, 'loss', records).rank).toBe('2nd of 2');
    });

    it('gives models that tie the better place', () => {
        const records = { mine: record(1, 1), one: record(1, 1), two: record(2, 2) };

        expect(rankOverDays(mine, [one, mine, two], STOCK_TASK, 'loss', records).rank).toBe('1st of 3');
        expect(rankOverDays(one, [one, mine, two], STOCK_TASK, 'loss', records).rank).toBe('1st of 3');
        expect(rankOverDays(two, [one, mine, two], STOCK_TASK, 'loss', records).rank).toBe('3rd of 3');
    });

    it('says nothing while a record is on its way or couldn\'t be had, with no scored day of its own, and where no other model has its days', () => {
        const full = record(1, 1);
        const rank = (records) => rankOverDays(mine, [mine, one], STOCK_TASK, 'loss', records);

        expect(rank({ mine: full, one: full })).not.toBeNull();
        expect(rank({ mine: full })).toBeNull();
        expect(rank({ mine: full, one: null })).toBeNull();
        expect(rank({ one: full })).toBeNull();
        expect(rank({ mine: [], one: full })).toBeNull();
        expect(rank({ mine: full, one: full.slice(1) })).toBeNull();
    });
});

describe('the cards\' rows for what a model predicts (#361)', () => {
    const named = (rows) => rows.map((row) => [row.name, row.value]);

    it('say how many days a weekly model trained on, and how often it gets a new version, last', () => {
        const { live } = pricesModelOf();

        expect(named(liveRows(pricesModelOf(), 'the next trading day'))).toEqual([['Predicts', 'the next trading day'], ['Trained on', '400 days'], ['New version', 'once a week']]);
        expect(named(liveRows(pricesModelOf({ live: { ...live, days: { ...live.days, training: 397 } } })))).toEqual([['Trained on', '397 days'], ['New version', 'once a week']]);
        expect(named(liveRows(pricesModelOf({ live: { ...live, days: null } })))).toEqual([['New version', 'once a week']]);

        // a retired one gets no new version
        expect(named(liveRows(pricesModelOf({ retired: '2027-01-20' })))).toEqual([['Trained on', '400 days']]);
    });

    it('keep another model\'s first and last days, and say nothing of how often', () => {
        expect(named(liveRows(modelOf({ live: { since: '2026-10-09', kind: 'nightly', days: TRAINED } })))).toEqual([['Trained on', 'Oct 5 – Oct 19']]);
    });

    it('count no kinds of attempt for a weekly model, whose every attempt is one', () => {
        expect(attemptRows(pricesHistoryOf(), false, true).map((row) => row.key)).toEqual(['last', 'started', 'took']);
        expect(named(attemptRows(pricesHistoryOf(3), false, true))[0]).toEqual(['Last attempt', 'Fri Dec 25, kept back']);
        expect(attemptRows(pricesHistoryOf()).map((row) => row.key)).toEqual(['weekly', 'last', 'started', 'took']);
        expect(attemptRows([], false, true)).toEqual([]);
    });

    it('name the hold the attempts are judged on: 1 day, or the one given', () => {
        const judged = (held) => attemptRows(minutesHistoryOf(), held).filter((row) => row.key === 'judged').map((row) => row.value);

        expect(judged(true)).toEqual(['the 1-day hold']);
        expect(judged('5m')).toEqual(['the 5-minute hold']);
        expect(judged('1m')).toEqual(['the 1-month hold']);
        expect(judged(false)).toEqual([]);
    });
});

describe('Checks (#361)', () => {
    const table = () => document.querySelector('.model-checks');

    it('draws a one-hold model\'s row of counts alone, and any other\'s table in its usual look', () => {
        const { unmount } = render(<Checks table={checksOf(pricesModelOf())} note='' alone />);

        expect(table().className).toBe('model-checks model-checks-alone');

        unmount();
        render(<Checks table={checksOf(heldModelOf({ behind: holdsBehindOf() }))} note='' />);

        expect(table().className).toBe('model-checks');
        expect(textsOf('tbody th')).toEqual(['1 day', '5 days', '20 days']);
    });

    it('draws a model\'s with no holds in the usual look, though it has one row of counts too', () => {
        render(<ChecksTable table={checksOf(modelOf({ behind: behindOf() }))} />);

        expect(table().className).toBe('model-checks');
        expect(textsOf('tbody th')).toEqual([]);
    });
});

describe('LossParts (#361)', () => {
    const part = (key, label, more) => ({ key: key, label: label, value: 0.6934, baseline: 0.6934, stands: 'level', ...more });
    const gaps = (container) => [...container.querySelectorAll('.model-part')].map((each) => textsOf('.model-part-gap', each));

    it('says a part that isn\'t the model\'s own is the baseline\'s, in place of how it stands, and nothing of one the baseline has none of', () => {
        const { container } = render(
            <LossParts
                parts={[
                    part('move_pinball', 'Size of the move', { own: true, baseline: null, stands: null }),
                    part('up_log_loss', 'Up or down', { own: false }),
                ]}
            />,
        );

        expect(gaps(container)).toEqual([[], ['the baseline’s']]);
        expect(container.querySelector('.model-part-theirs')).toHaveClass('model-part-gap');
    });

    it('says how each stands for a model whose parts are all its own, as it always has', () => {
        const { container } = render(<LossParts parts={[part('up_log_loss', 'Up or down'), part('beats_log_loss', 'Beats the average stock', { own: true })]} />);

        expect(gaps(container)).toEqual([['level'], ['level']]);
        expect(container.querySelector('.model-part-theirs')).toBeNull();
    });
});

describe('the option pairs models\' pages (#365)', () => {
    const FORMULA = 'tables-pairs';
    const LINEAR = 'tables-pairs-trained';
    const LSTM = 'tables-pairs-lstm';
    const FOREVER = new Promise(() => {});

    //
    // how many nights of results each model has by format13ListingOf's `results`,
    // and New York's today for each: none yet, the week before the first 20-day
    // result; the 20-day hold's alone, the day before the first 30-day result;
    // and both, once every night's are in
    //
    const NIGHTS = { none: 0, twenty: 10, both: 24 };
    const TODAY = { none: '2027-01-07', twenty: '2027-01-28', both: '2027-02-22' };

    //
    // what a pairs model's page is given: format 13's listing with `results`, the
    // history of the model it is opened on, and each pairs model's track record,
    // as many nights as `results` has -- or what a case gives in their place, any
    // of them a promise it holds back
    //
    function pairs({ results = 'both', listing = format13ListingOf(results), history = undefined, records = {} } = {}) {
        const tracks = { ...Object.fromEntries([FORMULA, LINEAR, LSTM].map((name) => [name, pairsTrackOf(name, NIGHTS[results])])), ...records };

        mockToday = TODAY[results];
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => {
            if (kind === 'history') {
                return Promise.resolve(history === undefined ? pairsHistoryOf(name) : history);
            }

            return Promise.resolve(tracks[name]);
        });
    }

    const title = (selector) => document.querySelector(`${selector} .model-fold`).textContent;
    const bell = () => document.querySelector('.model-heading a[href$="/alarm"]');
    const before = () => document.querySelector('.model-before');
    const cells = (part) => [...before().querySelectorAll(`${part} tr`)].map((row) => [...row.children].map((cell) => cell.textContent));
    const detailOf = (label) => cardOf(label).querySelector('.model-stat-detail').textContent;
    const noneLine = () => document.querySelector('.model-track .model-track-none').textContent;
    const boxNotes = () => [...document.querySelectorAll('.model-summary-boxes .stream-focus-figure-label')];

    describe('its header and pickers', () => {
        it.each([FORMULA, LINEAR, LSTM])('%s says its task\'s sentence under its name, then its own, and links to its 10 best pairs', async (name) => {
            pairs();
            await open(name);

            const links = document.querySelector('.model-intro .model-intro-links');

            expect(document.querySelector('.model-lede').textContent).toBe(`${PAIRS_TASK.description} ${pairsModelOf(name).description}`);
            expect(within(links).getByRole('link', { name: 'See its 10 best pairs, for signed-in readers ›' })).toHaveAttribute('href', `/model/${name}/pairs`);
            expect(links.previousElementSibling).toHaveClass('model-lede');
            expect(document.querySelector('.model-pill-task')).toBeNull();
        });

        it('offers its task\'s four scores, on Top 10 right, and the 20 and 30-day holds, on 20 days, neither grayed out before any result', async () => {
            pairs({ results: 'none' });
            await open(FORMULA);

            expect(choices('Score')).toEqual(['Top 10 right', 'Top 10 gain', 'Top 10 wins', 'Loss']);
            expect(picked('Score')).toEqual(['Top 10 right']);
            expect(grayed('Score')).toEqual([]);
            expect(choices('Hold')).toEqual(['20 days', '30 days']);
            expect(picked('Hold')).toEqual(['20 days']);
            expect(grayed('Hold')).toEqual([]);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How long each pair is held before it’s sold.');
            expect(document.querySelector('.model-hold-line').textContent).toBe(
                '20-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.',
            );
        });

        it('opens on 30 days where it is picked, and on 20 days for a hold kept from another task\'s page', async () => {
            pairs();

            const view = await open(LINEAR, { hold: 30 });

            expect(picked('Hold')).toEqual(['30 days']);
            expect(document.querySelector('.model-hold-line').textContent).toBe(
                '30-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 30 trading days later.',
            );
            expect(title('.model-track')).toBe('Track record, 30-day hold: Top 10 right');
            view.unmount();

            for (const hold of [1, 5, 'combined', '3m', '15m']) {
                const each = await open(LINEAR, { hold: hold });

                expect(picked('Hold')).toEqual(['20 days']);
                each.unmount();
            }
        });

        it('opens on a score picked on its task\'s list or another of their pages, and hands up a score and a hold picked', async () => {
            const onScore = jest.fn();
            const onHold = jest.fn();

            pairs();
            await open(LSTM, { scores: { 'option-pairs': 'top10_gain' }, onScore: onScore, onHold: onHold });

            expect(picked('Score')).toEqual(['Top 10 gain']);
            expect(title('.model-track')).toBe('Track record, 20-day hold: Top 10 gain');

            await userEvent.click(within(screen.getByRole('group', { name: 'Score' })).getByRole('button', { name: 'Loss' }));
            await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: '30 days' }));

            expect(onScore.mock.calls).toEqual([['option-pairs', 'loss']]);
            expect(onHold.mock.calls).toEqual([[30]]);
        });

        it('keeps its scores, holds and words where the listing doesn\'t name its task', async () => {
            const listing = format13ListingOf();

            pairs({ listing: { ...listing, tasks: listing.tasks.filter((task) => task.id !== PAIRS_TASK.id) } });
            await open(FORMULA);

            expect(document.querySelector('.model-lede').textContent).toBe(pairsModelOf(FORMULA).description);
            expect(choices('Score')).toEqual(['Top 10 right', 'Top 10 gain', 'Top 10 wins', 'Loss']);
            expect(choices('Hold')).toEqual(['20 days', '30 days']);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How long each pair is held before it’s sold.');
            expect(document.querySelector('.model-hold-line')).toHaveTextContent(/^20-day hold: the call and the put/);
        });
    });

    describe('before any result', () => {
        it.each([FORMULA, LINEAR, LSTM])('%s shows how its picks would have done on the nights before it went live, on each hold', async (name) => {
            pairs({ results: 'none' });
            await open(name);

            expect(title('.model-before')).toBe('Before it went live');
            expect(before()).toHaveAccessibleName('Before it went live');
            expect(before().querySelector('.model-card-sub').textContent).toBe('How its picks would have done on the nights before it went live. A coin flip gets 5 of 10 right.');
            expect(BEFORE_LINE).toBe(before().querySelector('.model-card-sub').textContent);
            expect(cells('thead')).toEqual([['Hold', 'Nights checked', 'Right, of 10', 'Gain of its 10', 'Gain of all 100']]);
            expect(cells('tbody')).toEqual([
                ['20 days', '20, Oct 14 to Nov 11', '7.3', '+12.7%', '−5.4%'],
                ['30 days', '17, Oct 5 to Oct 28', '7.5', '+38.6%', '+3.0%'],
            ]);
            expect(before().querySelectorAll('tbody th[scope="row"]')).toHaveLength(2);
        });

        it('names each figure by its column, for a phone\'s card of each hold', async () => {
            pairs({ results: 'none' });
            await open(FORMULA);

            const labels = [...before().querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.getAttribute('data-label')));

            expect(labels).toEqual([
                ['Nights checked', 'Right, of 10', 'Gain of its 10', 'Gain of all 100'],
                ['Nights checked', 'Right, of 10', 'Gain of its 10', 'Gain of all 100'],
            ]);
            expect(before().querySelector('table').parentElement).toHaveClass('model-before-scroll');
        });

        it('says on the score card and in the track record the day each hold\'s first result comes in', async () => {
            pairs({ results: 'none' });

            const view = await open(FORMULA);

            expect(detailOf('Top 10 right, 20-day hold')).toBe('No 20-day results yet: the first comes in on Thu, Jan 14.');
            expect(title('.model-track')).toBe('Track record, 20-day hold: Top 10 right');
            expect(noneLine()).toBe('Its first 20-day result comes in on Thu, Jan 14.');
            expect(phoneLines()[0]).toBe('No 20-day results yet: the first comes in on Thu, Jan 14.');
            view.unmount();

            await open(FORMULA, { hold: 30 });

            expect(detailOf('Top 10 right, 30-day hold')).toBe('No 30-day results yet: the first comes in on Fri, Jan 29.');
            expect(title('.model-track')).toBe('Track record, 30-day hold: Top 10 right');
            expect(noneLine()).toBe('Its first 30-day result comes in on Fri, Jan 29.');
        });

        it('says when each result comes in, once the day the first was due has gone by without one', async () => {
            pairs({ results: 'none' });
            mockToday = '2027-02-01';
            await open(LINEAR, { hold: 30 });

            expect(detailOf('Top 10 right, 30-day hold')).toBe(noResultsYet(PAIRS_TASK, 30));
            expect(noneLine()).toBe(noResultsYet(PAIRS_TASK, 30));
            expect(noneLine()).not.toMatch(/Jan 29/);
        });

        it('has how it did before it went live under its three cards, then its scores on each hold, a trained model\'s weekly attempts, its track record and how it works', async () => {
            pairs({ results: 'none' });

            const view = await open(FORMULA);

            expect(cardsInOrder()).toEqual(['model-before', 'model-by-hold', 'model-track', 'model-how']);
            expect(document.querySelector('.model-summary').nextElementSibling).toHaveClass('model-before');
            view.unmount();

            await open(LINEAR);

            expect(cardsInOrder()).toEqual(['model-before', 'model-by-hold', 'model-attempts', 'model-track', 'model-how']);
        });

        it('has no scores by hold where the listing gives none, still offering both holds, and says where a trained model has made no weekly attempt yet', async () => {
            const listing = format13ListingOf('none');

            pairs({
                results: 'none',
                listing: { ...listing, models: listing.models.map((model) => (model.name === LINEAR ? { ...model, holds: null } : model)) },
                history: [],
            });
            await open(LINEAR);

            expect(document.querySelector('.model-by-hold, .model-before')).toBeNull();
            expect(choices('Hold')).toEqual(['20 days', '30 days']);
            expect(grayed('Hold')).toEqual([]);
            expect(screen.getByText('No weekly attempts yet.')).toBeInTheDocument();
            expect(noneLine()).toBe('Its first 20-day result comes in on Thu, Jan 14.');
        });

        it('is of the newest night that went live, where a later one did', async () => {
            const history = pairsHistoryOf(LINEAR).map((night) => (night.day === '2026-12-21' ? { ...night, went_live: true } : night));

            pairs({ results: 'none', history: history });
            await open(LINEAR);

            expect(cells('tbody').map((row) => row.slice(2))).toEqual([['7.1', '+10.4%', '−4.7%'], ['7.3', '+34.2%', '+3.6%']]);
        });

        it('has no card of how it did before it went live where no night went live, while the history is on its way, or where it couldn\'t be had', async () => {
            pairs({ results: 'none', history: pairsHistoryOf(LINEAR).map((night) => ({ ...night, went_live: false })) });

            const kept = await open(LINEAR);

            expect(before()).toBeNull();
            kept.unmount();

            pairs({ results: 'none', history: FOREVER });

            const waiting = await open(LINEAR);

            expect(before()).toBeNull();
            expect(screen.getByText('Loading the weekly attempts…')).toHaveAttribute('role', 'status');
            waiting.unmount();

            pairs({ results: 'none', history: null });
            await open(LINEAR);

            expect(before()).toBeNull();
            expect(screen.getByText('The weekly attempts could not be loaded.')).toBeInTheDocument();
        });
    });

    describe('with only 20-day results', () => {
        it('draws the 20-day hold\'s track record, and on 30 days says the day its first result comes in, still showing how it did before it went live', async () => {
            pairs({ results: 'twenty' });

            const view = await open(FORMULA);

            expect(before()).not.toBeNull();
            expect(document.querySelector('.model-track .model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Top 10 right on the 20-day hold of tables-pairs/));
            expect(cardOf('Top 10 right, 20-day hold, 10 days so far').querySelector('.model-stat-value').textContent).toBe('7.1');
            view.unmount();

            await open(FORMULA, { hold: 30 });

            expect(before()).not.toBeNull();
            expect(detailOf('Top 10 right, 30-day hold')).toBe('No 30-day results yet: the first comes in on Fri, Jan 29.');
            expect(noneLine()).toBe('Its first 30-day result comes in on Fri, Jan 29.');
        });

        it('sets a trained model against tables-pairs on 20 days, and not yet on 30', async () => {
            pairs({ results: 'twenty' });

            const view = await open(LINEAR);

            expect(title('.model-against')).toBe('Against tables-pairs');
            view.unmount();

            await open(LINEAR, { hold: 30 });

            expect(document.querySelector('.model-against')).toBeNull();
        });
    });

    describe('with both holds\' results', () => {
        it('has no card of how it did before it went live, and the rest as before', async () => {
            pairs();

            const view = await open(FORMULA);

            expect(before()).toBeNull();
            expect(cardsInOrder()).toEqual(['model-by-hold', 'model-track', 'model-how']);
            view.unmount();

            await open(LSTM);

            expect(cardsInOrder()).toEqual(['model-by-hold', 'model-attempts', 'model-track', 'model-against', 'model-how']);
        });

        it('has its scores on the 20 and 30-day holds, the one picked shaded, and nothing combined', async () => {
            pairs();
            await open(FORMULA, { hold: 30 });

            const rows = [...document.querySelectorAll('.model-holds-table tbody tr')];

            expect(rows.map((row) => row.querySelector('.model-holds-name').textContent)).toEqual(['20 days', '30 days']);
            expect(rows.map((row) => row.className)).toEqual(['', 'model-holds-picked']);
            expect(document.querySelector('.model-by-hold')).not.toHaveTextContent(/combined/i);
        });

        it('draws its track record on the hold picked, beside the other pairs models alone, on any score', async () => {
            pairs();

            for (const score of ['top10_right', 'top10_gain', 'top10_wins', 'loss']) {
                const view = await open(FORMULA, { hold: 30, scores: { 'option-pairs': score } });

                expect(document.querySelector('.model-track .model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/ on the 30-day hold of tables-pairs/));
                expect(textsOf('.model-track .model-other option')).toEqual(['No other model', LSTM, LINEAR]);
                view.unmount();
            }
        });
    });

    describe('tables-pairs, the formula', () => {
        //
        // a formula never gets a new version, so taken down it waits on its next
        // go-live check, as its pairs page says, and never on a new version
        //
        it('says, taken down, that nothing predicts until it passes a go-live check again, in its card and in a phone\'s line', async () => {
            const listing = format13ListingOf('both');
            const formula = listing.models.find((each) => each.name === FORMULA);

            formula.down = { since: '2027-01-20', reason: 'worse', days: 1, in_a_row: 5, hold: 20 };
            pairs({ listing: listing });
            await open(FORMULA);

            expect(FORMULA_DOWN_LINE).toBe('Nothing predicts until it passes a go-live check again.');
            expect(document.querySelector('.model-pill').textContent).toBe('Behind baseline');
            expect(textsOf('.model-stat-head > *', cardOf('Live version'))).toContain(FORMULA_DOWN_LINE);
            expect(document.querySelector('.model-down-line').textContent).toMatch(/ Nothing predicts until it passes a go-live check again\.$/);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/new version beats the baseline/);
        });

        it('has no bell, no attempts chart and no card against anything, and asks for its own two reports alone', async () => {
            pairs();
            await open(FORMULA);

            expect(bell()).toBeNull();
            expect(document.querySelector('.model-attempts, .model-against, .model-when, .model-rates')).toBeNull();
            expect(loadReport.mock.calls).toEqual([[FORMULA, 'history', 20], [FORMULA, 'track-record', 20]]);
        });

        it('says when its live version went live, with no Trained on row and nothing of a first version not yet beaten, as it never gets another', async () => {
            pairs();
            await open(FORMULA);

            expect(textsOf('.model-stat-head > *', cardOf('Live version'))).toEqual(['Live version', 'Mon Dec 14', IN_CHARGE]);
            expect(rowsOf(cardOf('Live version'))).toEqual([]);
            expect(document.querySelector('.model-summary')).not.toHaveTextContent(/Trained on|not yet beaten|New version|Predicts/);
        });

        it('counts the go-live checks it passed, says its last one\'s night and that it passed, and when it\'s checked again', async () => {
            pairs();
            await open(FORMULA);

            const card = cardOf('Go-live checks passed');

            expect(textsOf('.model-stat-head > *', card)).toEqual(['Go-live checks passed', '1 of 1', 'of every go-live check']);
            expect(rowsOf(card)).toEqual([['Last check', 'Mon Dec 14, passed'], ['Started', 'Mon Dec 14, 9:41 PM ET'], ['Took', '42 s']]);
            expect(card.querySelector('.model-stat-note').textContent).toBe(FORMULA_NOTE);
            expect(FORMULA_NOTE).toBe('A formula doesn’t change, so it’s checked again only after a take-down.');
            expect(document.querySelector('.model-summary-cards')).not.toHaveTextContent(/Attempts that went live|Last attempt|Judged on/);
        });

        it('says its last check didn\'t pass, where it didn\'t', async () => {
            pairs({ history: pairsHistoryOf(FORMULA).map((night) => ({ ...night, went_live: false })) });
            await open(FORMULA);

            expect(rowsOf(cardOf('Go-live checks passed'))[0]).toEqual(['Last check', 'Mon Dec 14, not passed']);
        });

        it('names its box on a phone for its checks, its note saying what it counts and when it\'s checked again', async () => {
            pairs();
            await open(FORMULA);

            expect(phoneBoxes()).toEqual([['Live version', 'Dec 14', 'in charge'], ['Checks passed', '1 of 1'], ['Top 10 right, 20 days', '7.1']]);
            expect(boxNotes()[1].querySelector('.stream-focus-long').textContent).toBe('Go-live checks passed');
            expect(boxNotes()[1]).toHaveAccessibleDescription(CHECKS_NOTE);
            expect(CHECKS_NOTE).toBe('Of every go-live check, how many it passed. A formula doesn’t change, so it’s checked again only after a take-down.');
            expect(boxNotes()[0]).not.toHaveClass('stream-focus-noted');
        });

        it('says nothing of a stock\'s holds switching on under its checks', async () => {
            pairs({ results: 'none' });
            mockToday = '2026-12-15';
            await open(FORMULA);

            expect(document.querySelector('.model-summary-cards .model-checks-note')).not.toHaveTextContent(/switches on/);
            expect(document.querySelector('.model-summary-cards .model-checks-note').textContent).toBe(
                'A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.',
            );
        });
    });

    //
    // each trained model, and on how many of the last 20 nights it beat
    // tables-pairs on Top 10 right, by how many more right on average: one more
    // on the nights of each 10 its `lift` names -- see model-fixtures.js's
    // pairsNight
    //
    describe.each([[LINEAR, 6, '0.3'], [LSTM, 4, '0.2']])('%s, trained each week', (name, beat, by) => {
        it('draws its weekly attempts, and says how many days its live version trained on and how often it gets a new one', async () => {
            pairs();
            await open(name);

            const card = cardOf('Attempts that went live');

            expect(title('.model-attempts')).toBe(WEEKLY_TITLE);
            expect(bell()).toHaveAttribute('href', `/model/${name}/alarm`);
            expect(rowsOf(cardOf('Live version'))).toEqual([['Trained on', '500 days'], ['New version', 'once a week']]);
            expect(textsOf('.model-stat-head > *', card)).toEqual(['Attempts that went live', '1 of 3', 'one attempt a week']);
            expect(rowsOf(card)[0]).toEqual(['Last attempt', 'Mon Dec 28, kept back']);
            expect(rowsOf(card).map(([each]) => each)).not.toContain('Judged on');
            expect(card.querySelector('.model-stat-note').textContent).toBe(PAIRS_ATTEMPTS_NOTE);
            expect(PAIRS_ATTEMPTS_NOTE).toBe('Each one is tested on the newest nights whose results are in, on both holds.');
            expect(boxNotes()[1]).toHaveAccessibleDescription(PAIRS_WENT_NOTE);
            expect(phoneLines()).toContainEqual(['Trained on', '500 days']);
        });

        //
        // its test is its newest nights with results, on both holds, and never a
        // stock model's 3 newest days (#365)
        //
        it('says what each week\'s test is, on its 20-day hold, which the hold picker doesn\'t move', async () => {
            pairs();
            await open(name);

            const chart = document.querySelector('.model-attempts');

            expect(chart.querySelector('.model-card-sub').textContent).toBe(
                'Once a week, a new version takes a test: the newest nights whose results are in, which it never trained on. '
                + 'It takes over if it beats a coin flip on both holds. The version in charge takes the same test, so you can compare. Higher is better. '
                + 'These are the 20-day hold’s scores, so the hold picker doesn’t move this card.',
            );
            expect(chart.querySelector('.model-axis-label').textContent).toMatch(/^Top 10 right on the test nights · higher is better/);
            expect(textsOf('.model-legend > li', chart)).toContain('Simple guess (the baseline)');
            expect(document.body).not.toHaveTextContent(/3 newest days|3 test days|from averages/);
        });

        it('sets its track record against tables-pairs\', saying the gap between the two is what the training adds, and asks for that record once', async () => {
            pairs();
            await open(name);

            const against = document.querySelector('.model-against');

            expect(title('.model-against')).toBe('Against tables-pairs');
            expect(against.querySelector('.model-card-sub').textContent).toBe(
                `${name} is tables-pairs with each stock’s usual move adjusted by what it learned, so the gap between the two is what the training adds. `
                + 'Both are scored on the same days. Higher is better.',
            );
            expect(against.querySelector('.model-verdict').textContent).toBe(`${name} beat tables-pairs on ${beat} of the last 20 scored days, and by ${by} on average.`);
            expect(against.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^Top 10 right on the 20-day hold of ${name} and tables-pairs`)));
            expect(loadReport.mock.calls).toEqual([[name, 'history', 20], [name, 'track-record', 20], [FORMULA, 'track-record', 20]]);
        });

        it('says lower is better against tables-pairs on Loss', async () => {
            pairs();
            await open(name, { scores: { 'option-pairs': 'loss' } });

            expect(document.querySelector('.model-against .model-card-sub')).toHaveTextContent(/Both are scored on the same days\. Lower is better\.$/);
        });

        it('says tables-pairs\' record is on its way, or that it couldn\'t be loaded', async () => {
            pairs({ records: { [FORMULA]: FOREVER } });

            const view = await open(name);

            expect(document.querySelector('.model-against')).toHaveTextContent('Loading tables-pairs’s track record…');
            view.unmount();

            pairs({ records: { [FORMULA]: null } });
            await open(name);

            expect(document.querySelector('.model-against')).toHaveTextContent('The track record of tables-pairs could not be loaded.');
        });

        it('has no card against tables-pairs where the listing doesn\'t hold it', async () => {
            const listing = format13ListingOf();

            pairs({ listing: { ...listing, models: listing.models.filter((model) => model.name !== FORMULA) } });
            await open(name);

            expect(document.querySelector('.model-against')).toBeNull();
            expect(loadReport.mock.calls).toEqual([[name, 'history', 20], [name, 'track-record', 20]]);
        });
    });

    describe('how it works', () => {
        const PAIR = 'What a pair is. A call and a put on the same stock, with the same strike, close to the stock’s price, and the same expiration, about 65 days away. '
            + 'Together they make money when the stock moves far enough, up or down.';
        const PICKS = 'How it picks. Options are priced for a certain size of daily move. The model compares that with how far the stock moved on an average day over the last year. '
            + 'The further the usual move is above the priced one, the better the pair. It ranks the 100 pairs with the smallest gap between the buy and sell prices, and picks the 10 best.';
        const GRADED = 'How it’s graded. Each pair is bought at 9:40 AM on the next trading day and sold at 3:40 PM 20 or 30 trading days later. '
            + 'A pick is right when it did better than the middle one of that night’s 100 pairs. Picking at random gets 5 of 10 right.';
        const LIVE = 'When it goes live. It has to beat a coin flip on both holds, over the newest 20 nights with results. It’s taken down when it stays behind on either hold.';

        it.each([
            [FORMULA, ''],
            [LINEAR, ' It also adjusts each stock’s usual move by what a linear regression learned from about two years of daily prices. It learns again each week.'],
            [
                LSTM,
                ' It also adjusts each stock’s usual move by what a recurrent neural network learned from about two years of daily prices, '
                + 'reading each stock’s last 250 days of moves in order. It learns again each week.',
            ],
        ])('closes %s\'s page, each paragraph after its words in bold, How it picks going on for a trained model', async (name, more) => {
            pairs();
            await open(name);

            expect(title('.model-how')).toBe('How it works');
            expect(textsOf('.model-how .model-how-text strong')).toEqual(['What a pair is.', 'How it picks.', 'How it’s graded.', 'When it goes live.']);
            expect(textsOf('.model-how .model-how-text')).toEqual([PAIR, `${PICKS}${more}`, GRADED, LIVE]);
        });

        it('keeps How it picks as it is for a type it has no words for', () => {
            expect(pairsHow({ type: 'gnn' })).toEqual(PAIRS_HOW);
            expect(pairsHow(null)).toEqual(PAIRS_HOW);
            expect(pairsHow({ type: 'rnn' })[1].text).toMatch(new RegExp(`${PICKS_MORE.rnn}$`));
        });

        it('folds away to its title, and opens again', async () => {
            render(<HowItWorks paragraphs={PAIRS_HOW} />);

            const fold = () => within(document.querySelector('.model-how')).getByRole('button', { name: 'How it works' });

            await userEvent.click(fold());

            expect(document.querySelector('.model-how-text')).toBeNull();

            await userEvent.click(fold());

            expect(document.querySelectorAll('.model-how-text')).toHaveLength(4);
        });
    });

    describe('what every other page has none of', () => {
        it('has no pairs model in the menu of another model\'s track record, on a score other tasks\' models share', async () => {
            loadListing.mockResolvedValue(format13ListingOf());
            loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyOf() : twinTrackOf()));
            await open('tables-gnn', { scores: { 'next-day-move': 'top10_gain' } });

            const menu = textsOf('.model-track .model-other option');

            expect(menu).toContain('tables-options');
            expect(menu.filter((option) => option.startsWith('tables-pairs'))).toEqual([]);
        });

        it.each([
            ['tables-gnn', { 'next-day-move': 'loss' }, historyOf, twinTrackOf],
            ['tables-gnn', { 'next-day-move': 'top10_gain' }, historyOf, twinTrackOf],
            ['tables-options', { 'option-picks': 'top10_gain' }, optionsHistoryOf, optionsTrackOf],
            ['tables-options', { 'option-picks': 'top10_wins' }, optionsHistoryOf, optionsTrackOf],
        ])('reads the same for %s on %p with a format 13 listing as with a format 12 one, but for its type\'s badge (#368)', async (name, scores, historyFor, trackFor) => {
            const listing = format13ListingOf();
            const pageOf = async (given) => {
                loadListing.mockResolvedValue(given);
                loadReport.mockImplementation((asked, kind) => Promise.resolve(kind === 'history' ? historyFor() : trackFor()));

                const view = await open(name, { scores: scores });
                const copy = view.container.cloneNode(true);
                const badges = [...copy.querySelectorAll('.model-pill-type')];

                badges.forEach((badge) => badge.remove());

                const read = {
                    text: copy.textContent,
                    menu: textsOf('.model-track .model-other option'),
                    badges: badges.map((badge) => badge.textContent),
                };

                view.unmount();

                return read;
            };

            const newer = await pageOf(listing);
            const older = await pageOf(format12Of(listing));

            expect(newer.text).not.toBe('');
            expect(newer.badges).toEqual(['GNN']);
            expect(older.badges).toEqual([]);
            expect({ ...newer, badges: [] }).toEqual(older);
        });
    });
});

describe('the type badge in a model page\'s title (#368)', () => {
    const heading = () => document.querySelector('.model-heading');
    const parts = () => [...heading().children].map((part) => (part.tagName === 'H4' ? 'name' : part.className));
    const badges = () => [...heading().querySelectorAll('.model-pill-type')].map((badge) => badge.textContent);

    //
    // the page over `listing`, with each model's history and track record as
    // `historyFor` and `trackFor` give them, by its name
    //
    function reports(listing, historyFor, trackFor) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyFor(name) : trackFor(name)));
    }

    //
    // the option pairs models with every night's results in, both holds'
    //
    function pairsReports() {
        mockToday = '2027-02-22';
        reports(format13ListingOf(), (name) => pairsHistoryOf(name), (name) => pairsTrackOf(name, 24));
    }

    //
    // format 13's listing with tables-gnn `change`d
    //
    function withGnn(change) {
        const listing = format13ListingOf();

        return { ...listing, models: listing.models.map((model) => (model.name === 'tables-gnn' ? change(model) : model)) };
    }

    it('comes right after the status and before the bell on a stock model\'s page, as GNN', async () => {
        reports(format13ListingOf(), () => historyOf(), () => twinTrackOf());
        await open('tables-gnn');

        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'control-tray model-bell']);
        expect(badges()).toEqual(['GNN']);
        expect(heading().querySelector('.model-pill-live .model-pill-dot')).not.toBeNull();
        expect(heading().querySelector('.model-pill-type .model-pill-dot')).toBeNull();
    });

    it.each([
        ['tables-pairs-lstm', 'RNN'],
        ['tables-pairs-trained', 'Linear regression'],
    ])('says %s\'s type on its option pairs page: %s', async (name, said) => {
        pairsReports();
        await open(name);

        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'control-tray model-bell']);
        expect(badges()).toEqual([said]);
    });

    it('ends the title of tables-pairs, a formula, which has no bell', async () => {
        pairsReports();
        await open('tables-pairs');

        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'model-pill model-pill-type']);
        expect(badges()).toEqual(['Formula']);
    });

    it('comes before the Home values pill on tables-housing\'s page', async () => {
        reports(format13ListingOf(), () => housingHistoryOf(), () => housingTrackOf());
        await open('tables-housing');

        expect(parts()).toEqual([
            'name',
            expect.stringMatching(/^model-pill model-pill-(live|new)$/),
            'model-pill model-pill-type',
            'model-pill model-pill-task',
            'control-tray model-bell',
        ]);
        expect(badges()).toEqual(['GNN']);
        expect(heading().querySelector('.model-pill-task')).toHaveTextContent(/^Home values$/);
    });

    it.each([
        ['has no type', (model) => Object.fromEntries(Object.entries(model).filter(([key]) => key !== 'type'))],
        ['is of a type the listing doesn\'t name', (model) => ({ ...model, type: 'transformer' })],
    ])('isn\'t there for a model that %s, whose title is as it was', async (which, change) => {
        reports(withGnn(change), () => historyOf(), () => twinTrackOf());
        await open('tables-gnn');

        expect(badges()).toEqual([]);
        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'control-tray model-bell']);
    });

    it('isn\'t there at format 12', async () => {
        reports(format12Of(format13ListingOf()), () => historyOf(), () => twinTrackOf());
        await open('tables-gnn');

        expect(badges()).toEqual([]);
        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'control-tray model-bell']);
    });
});

describe('beforeRows and BeforeLive (#365)', () => {
    it('gives a night\'s figures on each hold, the 30-day hold\'s from the columns ending _30d, a dash for each it doesn\'t have', () => {
        expect(beforeRows({ held_out_days: ['2026-10-14'], attempt: { top10_right: 7, top10_gain_30d: 0.2 }, baseline: {} })).toEqual([
            { key: '20d', name: '20 days', nights: '1, Oct 14', right: '7.0', gain: '–', all: '–' },
            { key: '30d', name: '30 days', nights: '–', right: '–', gain: '+20.0%', all: '–' },
        ]);
    });

    it('counts the nights and spans them oldest to newest, whatever their order', () => {
        const [twenty, thirty] = beforeRows({
            held_out_days: ['2026-10-16', '2026-10-14', '2026-10-15'],
            held_out_days_30d: [],
            attempt: null,
            baseline: null,
        });

        expect(twenty.nights).toBe('3, Oct 14 to Oct 16');
        expect(thirty.nights).toBe('–');
        expect([twenty.right, twenty.gain, twenty.all]).toEqual(['–', '–', '–']);
    });

    it('folds away to its title, and opens again', async () => {
        render(<BeforeLive row={pairsHistoryOf()[0]} />);

        const fold = () => within(document.querySelector('.model-before')).getByRole('button', { name: 'Before it went live' });

        await userEvent.click(fold());

        expect(document.querySelector('.model-before-table, .model-before .model-card-sub')).toBeNull();

        await userEvent.click(fold());

        expect(document.querySelectorAll('.model-before-table tbody tr')).toHaveLength(2);
    });
});

describe('trainingAdds (#365)', () => {
    it('says the gap between a trained pairs model and the formula is what the training adds, and which way is better', () => {
        expect(trainingAdds('tables-pairs-lstm', 'tables-pairs', 'top10_gain')).toBe(
            'tables-pairs-lstm is tables-pairs with each stock’s usual move adjusted by what it learned, so the gap between the two is what the training adds. '
            + 'Both are scored on the same days. Higher is better.',
        );
        expect(trainingAdds('tables-pairs-trained', 'tables-pairs', 'loss')).toMatch(/Lower is better\.$/);
    });
});

describe('the cards\' rows of a formula (#365)', () => {
    const named = (rows) => rows.map((row) => [row.name, row.value]);

    it('call its newest attempt its last check, passed or not, and count no kinds of attempt', () => {
        const checks = pairsHistoryOf();

        expect(named(attemptRows(checks, false, false, true))[0]).toEqual(['Last check', 'Mon Dec 14, passed']);
        expect(named(attemptRows(checks.map((night) => ({ ...night, went_live: false })), false, false, true))[0]).toEqual(['Last check', 'Mon Dec 14, not passed']);
        expect(named(attemptRows(checks, false, false, true)).map(([name]) => name)).not.toContain('Nightly updates');
    });

    it('say its live version is its first with nothing more, as a formula is never beaten', () => {
        expect(liveFigure(pairsModelOf(), pairsHistoryOf())).toEqual({ value: 'Mon Dec 14', detail: '' });
        expect(liveFigure(pairsModelOf('tables-pairs-trained', 'none', { live: { ...pairsModelOf('tables-pairs-trained').live, kind: 'first' } }), pairsHistoryOf('tables-pairs-trained')).detail)
            .toBe('its first version, not yet beaten');
    });
});

describe('the category badge in a model page\'s title (#370)', () => {
    const heading = () => document.querySelector('.model-heading');
    const parts = () => [...heading().children].map((part) => (part.tagName === 'H4' ? 'name' : part.className));
    const badges = () => [...heading().querySelectorAll('.model-pill-category')].map((badge) => badge.textContent);

    //
    // the page over `listing`, with each model's history and track record as
    // `historyFor` and `trackFor` give them, by its name
    //
    function reports(listing, historyFor, trackFor) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? historyFor(name) : trackFor(name)));
    }

    it('comes right after the type\'s badge and before the bell on a daily model\'s page, as Finance', async () => {
        reports(format14ListingOf(), () => historyOf(), () => twinTrackOf());
        await open('tables-gnn');

        expect(parts()).toEqual([
            'name',
            'model-pill model-pill-live',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
            'control-tray model-bell',
        ]);
        expect(badges()).toEqual(['Finance']);
        expect(heading().querySelector('.model-pill-category .model-pill-dot')).toBeNull();
    });

    it('comes between the type\'s badge and the Home values pill on tables-housing\'s page', async () => {
        reports(format14ListingOf(), () => housingHistoryOf(), () => housingTrackOf());
        await open('tables-housing');

        expect(parts()).toEqual([
            'name',
            expect.stringMatching(/^model-pill model-pill-(live|new)$/),
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
            'model-pill model-pill-task',
            'control-tray model-bell',
        ]);
        expect(badges()).toEqual(['Finance']);
    });

    it('comes after the type\'s badge on an option pairs model\'s page', async () => {
        mockToday = '2027-02-22';
        reports(format14ListingOf(), (name) => pairsHistoryOf(name), (name) => pairsTrackOf(name, 24));
        await open('tables-pairs-lstm');

        expect(parts()).toEqual([
            'name',
            'model-pill model-pill-live',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
            'control-tray model-bell',
        ]);
        expect(badges()).toEqual(['Finance']);
    });

    it('says Weather on a weather model\'s page, between its type\'s badge and its bell, with no tag naming its task (#376)', async () => {
        reports(format14ListingOf(), () => weatherHistoryOf(), () => weatherTrackOf());
        await open('linear-flood-alerts');

        expect(parts().slice(2)).toEqual([
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-weather',
            'control-tray model-bell',
        ]);
        expect(badges()).toEqual(['Weather']);
    });

    it('isn\'t there at format 13, whose title is as it was', async () => {
        reports(format13Of(format14ListingOf()), () => historyOf(), () => twinTrackOf());
        await open('tables-gnn');

        expect(badges()).toEqual([]);
        expect(parts()).toEqual(['name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'control-tray model-bell']);
    });

    it('isn\'t there on tables-housing\'s page at format 13', async () => {
        reports(format13Of(format14ListingOf()), () => housingHistoryOf(), () => housingTrackOf());
        await open('tables-housing');

        expect(badges()).toEqual([]);
        expect(heading().querySelector('.model-pill-type + .model-pill-task')).not.toBeNull();
    });
});

describe('a weather model\'s page, in weeks (#370)', () => {
    const NAME = 'linear-flood-alerts';

    //
    // linear-flood-alerts in a format 14 listing, 4 weeks scored, its history of
    // 6 Monday nights, Nov 9 to Dec 14, its track record of those 4 weeks, Nov 16
    // to Dec 7, and its summary, which says its scores average 13 weeks and, as
    // format 14's, has no NOAA loss -- or what a case gives in their place, any
    // of them a promise it holds back
    //
    function weather({ listing = format14ListingOf(), history = weatherHistoryOf(), track = weatherTrackOf(), summary = weatherSummaryOf() } = {}) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => Promise.resolve(kind === 'history' ? history : track));
        loadSummary.mockImplementation(() => Promise.resolve(summary));
    }

    //
    // a format 14 listing with linear-flood-alerts as `overrides` make it
    //
    function listingWith(overrides) {
        const listing = format14ListingOf();

        return { ...listing, models: listing.models.map((model) => (model.name === NAME ? { ...model, ...overrides } : model)) };
    }

    //
    // its summary with its averages as `averages` change them
    //
    function summaryWith(averages) {
        const summary = weatherSummaryOf();

        return { ...summary, averages: { ...summary.averages, ...averages } };
    }

    //
    // its format 15 summary with NOAA's averages as `noaa` changes them: NOAA's
    // loss over the 3 weeks of the 4 it issued an outlook for, 1.036, and the
    // model's over those same weeks, 0.9247 -- not its own 0.912 over all 4,
    // which its Loss card's figure is
    //
    function noaaWith(noaa) {
        const summary = weatherSummaryOf({ noaa: true });

        return { ...summary, averages: { ...summary.averages, noaa: { ...summary.averages.noaa, ...noaa } } };
    }

    //
    // linear-flood-alerts before its first week is scored: nothing averaged yet,
    // in the listing or in its summary
    //
    const unscored = () => listingWith({ scored_days: 0, score: null, baseline: null });
    const unscoredSummary = () => ({
        ...summaryWith({ days: 0, model: null, baseline: null, usual: null, last_week: null, noaa: null }),
        trend: [],
    });

    function stat(label) {
        return within(screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards')).getByText(label).closest('.model-stat');
    }

    const labels = () => [...document.querySelectorAll('.model-summary-cards .model-stat-label')].map((label) => label.textContent);
    const details = (card) => [...card.querySelectorAll('.model-stat-detail')].map((line) => [line.textContent, line.className]);
    const arrows = (card) => [...card.querySelectorAll('.model-stat-detail > .model-gap-arrow')].map((arrow) => arrow.textContent);
    const heading = () => document.querySelector('.model-heading');
    const status = () => heading().querySelector('h4 + .model-pill');
    const states = () => document.getElementById('model-states');
    const how = () => textsOf('.model-how .model-how-text');

    const LOSS = 'Loss, 4 weeks so far';
    const NOAA = '▲ 11% fewer misses than NOAA’s outlook over 3 weeks';
    const BASELINE = '▲ 0.104 better than baseline, 1.016';
    const FIRST = 'Its first week is scored on Monday, Nov 23.';
    const LAG = '2 weeks after it’s made';
    const HOW = [
        'Each Monday night it learns from the alerts through the Sunday before, and predicts how many alerts each of the 48 contiguous states will have in '
        + 'the Monday-to-Sunday week that starts the following Monday. It’s scored once that week is over, on loss: lower is better.',
        'Its baseline is, each week, the usual count for that week of the year or last week’s count, whichever was closer.',
    ];
    const NOAA_HOW = 'It’s also set beside NOAA’s week-2 hazards outlook, turned into a count for each state and scored the same way.';

    describe('its header', () => {
        it('has its status in weeks, its type\'s and its category\'s badges, then its bell, and no tag naming its task (#376)', async () => {
            weather();
            await open(NAME);

            expect([...heading().children].map((part) => (part.tagName === 'H4' ? part.textContent : part.className))).toEqual([
                NAME,
                'model-pill model-pill-new',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-weather',
                'control-tray model-bell',
            ]);
            expect(status().textContent).toBe('New · week 4 of 13');
            expect(heading().querySelector('.model-pill-type').textContent).toBe('Linear regression');
            expect(heading().querySelector('.model-pill-category').textContent).toBe('Weather');
            expect(heading().querySelector('.model-pill-task')).toBeNull();
            expect(heading()).not.toHaveTextContent(WEATHER_TASK.name);
            expect(heading().querySelector('.model-bell a[href$="/alarm"]')).toHaveAttribute('href', `/model/${NAME}/alarm`);
            expect(document.querySelector('.model-lede').textContent).toBe(`${WEATHER_TASK.description} ${weatherModelOf().description}`);
        });

        it('says New alone, and its loss no number of weeks, until its summary says how many its scores average', async () => {
            const summary = deferred();

            weather({ summary: summary.promise });
            await open(NAME);

            expect(status()).toHaveClass('model-pill-new');
            expect(status().textContent).toBe('New');
            expect(labels()[0]).toBe('Loss');

            await act(async () => {
                summary.resolve(weatherSummaryOf());
            });

            expect(status()).toHaveClass('model-pill-new');
            expect(status().textContent).toBe('New · week 4 of 13');
            expect(labels()[0]).toBe(LOSS);
        });

        it('says New alone, and its loss no number of weeks, where its summary could not be had', async () => {
            weather({ summary: null });
            await open(NAME);

            expect(status().textContent).toBe('New');
            expect(labels()[0]).toBe('Loss');
            expect(stat('Loss').querySelector('.model-stat-value').textContent).toBe('0.912');
        });

        it('takes how many weeks it needs from its summary, not the listing: Live once it has scored them', async () => {
            weather({ listing: listingWith({ scored_days: 6 }), summary: { ...weatherSummaryOf(), average_days: 6 } });
            await open(NAME);

            expect(status()).toHaveClass('model-pill-live');
            expect(labels()[0]).toBe('Loss, last 6 weeks');
        });

        it('says what its one hold is under its description, and offers no score or hold to pick', async () => {
            weather();
            await open(NAME);

            const line = document.querySelector('.model-page > .model-hold-line');

            expect(line.textContent).toBe(WEEK_LINE);
            expect(WEEK_LINE).toBe('Made each Monday night, for the Monday-to-Sunday week that starts the following Monday, and scored once that week is over.');
            expect(line.previousElementSibling).toHaveClass('model-intro');
            expect(line.nextElementSibling).toHaveClass('model-summary');
            expect(document.querySelector('.model-page > .model-controls')).toBeNull();
            expect(screen.queryByRole('group', { name: 'Score' })).toBeNull();
            expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
        });

        it('has no tag where the listing doesn\'t name its task, and its loss keeps its own note', async () => {
            const listing = format14ListingOf();

            weather({ listing: { ...listing, tasks: listing.tasks.filter((task) => task.id !== WEATHER_TASK.id) } });
            await open(NAME);

            expect(heading().querySelector('.model-pill-task')).toBeNull();
            expect(document.querySelector('.model-lede').textContent).toBe(weatherModelOf().description);
            expect(stat(LOSS).querySelector('.model-noted')).toHaveAccessibleDescription(WEATHER_LOSS_NOTE);
            expect(stat(LOSS).querySelector('.model-stat-value').textContent).toBe('0.912');
        });

        it('asks for its summary beside its history and its track record, which need no number of weeks', async () => {
            weather();
            await open(NAME);

            expect(loadReport.mock.calls).toEqual([[NAME, 'history', null], [NAME, 'track-record', null]]);
            expect(loadSummary.mock.calls).toEqual([[NAME]]);
        });

        it('sets nothing once it has gone, whenever its summary lands', async () => {
            const history = deferred();
            const summary = deferred();

            weather({ history: history.promise, summary: summary.promise });

            const { unmount } = await open(NAME);
            const set = jest.spyOn(ModelPage.prototype, 'setState');

            // its history, which lands while the page is up, is set
            await act(async () => history.resolve(weatherHistoryOf()));

            expect(set).toHaveBeenCalledTimes(1);

            unmount();
            await act(async () => summary.resolve(weatherSummaryOf()));

            expect(loadSummary.mock.calls).toEqual([[NAME]]);
            expect(set).toHaveBeenCalledTimes(1);
            set.mockRestore();
        });

        it.each([
            ['a daily model\'s', 'tables-gnn', () => historyOf(), () => twinTrackOf()],
            ['tables-housing\'s', 'tables-housing', () => housingHistoryOf(), () => housingTrackOf()],
            ['an option pairs model\'s', 'tables-pairs-lstm', (name) => pairsHistoryOf(name), (name) => pairsTrackOf(name, 24)],
        ])('is one of the pages that ask for a summary, with the Refiner moves models\' (#376): %s asks for none', async (page, name, historyFor, trackFor) => {
            mockToday = '2027-02-22';
            loadListing.mockResolvedValue(format14ListingOf());
            loadReport.mockImplementation((asked, kind) => Promise.resolve(kind === 'history' ? historyFor(asked) : trackFor(asked)));
            await open(name);

            expect(heading().querySelector('h4').textContent).toBe(name);
            expect(loadReport.mock.calls.slice(0, 2).map((call) => call.slice(0, 2))).toEqual([[name, 'history'], [name, 'track-record']]);
            expect(loadSummary).not.toHaveBeenCalled();
        });
    });

    describe('its summary', () => {
        it('has its loss\'s card first, then its live version\'s, then its attempts\'', async () => {
            weather();
            await open(NAME);

            expect(labels()).toEqual([LOSS, 'Live version', 'Attempts that went live']);
        });

        it('gives its loss to 3 places against the baseline, and while its summary has no NOAA loss, against nothing else', async () => {
            weather();
            await open(NAME);

            const card = stat(LOSS);

            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(WEATHER_LOSS_NOTE);
            expect(card.querySelector('.model-stat-value').textContent).toBe('0.912');
            expect(details(card)).toEqual([[BASELINE, 'model-stat-detail model-gap-better']]);
            expect(arrows(card)).toEqual(['▲']);
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(rowsOf(card)).toEqual([['Scored weeks', '4'], ['Each result comes in', LAG]]);
            expect(WEEK_LAG).toBe(LAG);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/NOAA/);
        });

        it('says it against the baseline in the line a daily model\'s score card has', async () => {
            const line = /^<span class="model-gap-arrow">[▲▼]<\/span> \d\.\d+ (better|worse) than baseline, \d\.\d+$/;

            answer();

            const view = await open();
            const daily = screen.getByRole('region', { name: 'Summary' }).querySelector('.model-summary-cards > .model-stat:last-child .model-stat-detail');

            expect(daily.innerHTML).toMatch(line);

            view.unmount();
            weather();
            await open(NAME);

            expect(stat(LOSS).querySelector('.model-stat-detail').innerHTML).toBe('<span class="model-gap-arrow">▲</span> 0.104 better than baseline, 1.016');
            expect(stat(LOSS).querySelector('.model-stat-detail').innerHTML).toMatch(line);
        });

        it('says how it stands against NOAA\'s outlook first where its summary has NOAA\'s loss, from format 15, then against the baseline', async () => {
            weather({ summary: weatherSummaryOf({ noaa: true }) });
            await open(NAME);

            const card = stat(LOSS);

            //
            // the model's 0.9247 over the 3 weeks NOAA has, against NOAA's
            // 1.036, under its own 0.912 over all 4
            //
            expect(card.querySelector('.model-stat-value').textContent).toBe('0.912');
            expect(details(card)).toEqual([
                [NOAA, 'model-stat-detail model-gap-better'],
                [BASELINE, 'model-stat-detail model-gap-better'],
            ]);
            expect(arrows(card)).toEqual(['▲', '▲']);
        });

        it('says how it stands against NOAA\'s outlook either way, or as many misses with no arrow, over the weeks NOAA\'s averages take in', async () => {
            weather({ summary: noaaWith({ loss: 0.845, model_loss: 0.912 }) });

            let view = await open(NAME);

            expect(details(stat(LOSS))[0]).toEqual(['▼ 8% more misses than NOAA’s outlook over 3 weeks', 'model-stat-detail model-gap-worse']);
            expect(arrows(stat(LOSS))).toEqual(['▼', '▲']);

            view.unmount();
            weather({ summary: noaaWith({ loss: 0.912, weeks: 1, model_loss: 0.912 }) });
            view = await open(NAME);

            expect(details(stat(LOSS))).toEqual([
                ['as many misses as NOAA’s outlook over 1 week', 'model-stat-detail model-gap-level'],
                [BASELINE, 'model-stat-detail model-gap-better'],
            ]);
            expect(stat(LOSS).querySelector('.model-stat-detail').querySelector('.model-gap-arrow')).toBeNull();
            expect(arrows(stat(LOSS))).toEqual(['▲']);
        });

        it('works NOAA\'s line out from the model\'s loss over the weeks NOAA has, never its own average', async () => {
            //
            // its own 0.912 is under NOAA's 1.036, but over NOAA's weeks it had
            // 1.1: more misses, beside its loss and its baseline's line as they
            // were
            //
            weather({ summary: noaaWith({ model_loss: 1.1 }) });
            await open(NAME);

            expect(stat(LOSS).querySelector('.model-stat-value').textContent).toBe('0.912');
            expect(details(stat(LOSS))).toEqual([
                ['▼ 6% more misses than NOAA’s outlook over 3 weeks', 'model-stat-detail model-gap-worse'],
                [BASELINE, 'model-stat-detail model-gap-better'],
            ]);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/beat/i);
        });

        it('says over no number of weeks where NOAA\'s averages give none', async () => {
            weather({ summary: noaaWith({ weeks: null }) });
            await open(NAME);

            expect(details(stat(LOSS))[0]).toEqual(['▲ 11% fewer misses than NOAA’s outlook', 'model-stat-detail model-gap-better']);
        });

        it('says nothing of NOAA while its summary is on its way, or where it could not be had, and still sets its loss beside the baseline', async () => {
            weather({ summary: new Promise(() => {}) });

            const view = await open(NAME);

            expect(details(stat('Loss'))).toEqual([[BASELINE, 'model-stat-detail model-gap-better']]);
            expect(how()).toEqual(HOW);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/NOAA/);

            view.unmount();
            weather({ summary: null });
            await open(NAME);

            expect(details(stat('Loss'))).toEqual([[BASELINE, 'model-stat-detail model-gap-better']]);
            expect(how()).toEqual(HOW);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/NOAA/);
        });

        it('says level with the baseline where its loss matches it, and nothing against it where the listing has no baseline', async () => {
            weather({ listing: listingWith({ baseline: { ...weatherModelOf().baseline, loss: 0.912 } }) });

            const view = await open(NAME);

            expect(details(stat(LOSS))).toEqual([['level with baseline, 0.912', 'model-stat-detail model-gap-level']]);

            view.unmount();
            weather({ listing: listingWith({ baseline: null }), summary: weatherSummaryOf({ noaa: true }) });
            await open(NAME);

            expect(details(stat(LOSS))).toEqual([[NOAA, 'model-stat-detail model-gap-better']]);
        });

        it('names its weeks so far, or its last 13 once it has them, as a retired model always does', async () => {
            weather({ listing: listingWith({ scored_days: 1 }) });

            let view = await open(NAME);

            expect(labels()[0]).toBe('Loss, 1 week so far');

            view.unmount();
            weather({ listing: listingWith({ scored_days: 13 }) });
            view = await open(NAME);

            expect(labels()[0]).toBe('Loss, last 13 weeks');
            expect(heading().querySelector('.model-pill-live')).not.toBeNull();

            view.unmount();
            weather({ listing: listingWith({ retired: '2027-01-04' }) });
            await open(NAME);

            expect(labels()[0]).toBe('Loss, last 13 weeks');
        });

        it('says the Monday night its live version went live, a weekly retrain, the months it trained on and when it predicts', async () => {
            weather();
            await open(NAME);

            const card = stat('Live version');

            expect(card.querySelector('.model-stat-head')).toHaveTextContent(/^Live versionNov 30a weekly retrain$/);
            expect(rowsOf(card)).toEqual([['Trained on', 'Jan 2016 – Oct 2026'], ['Predicts', 'each Monday night']]);
        });

        it('still names the Monday, on its card and in a phone\'s box, where the listing also says the date it went live, from format 19 on (#384)', async () => {
            weather({ listing: listingWith({ live: { ...weatherModelOf().live, went_live_on: '2026-12-01' } }) });
            await open(NAME);

            expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionNov 30a weekly retrain$/);
            expect(phoneBoxes()[1]).toEqual(['Live version', 'Nov 30']);
        });

        it('calls a first version its first version, and says nothing of a kind it has no words for', async () => {
            const live = (change) => listingWith({ live: { ...weatherModelOf().live, ...change } });

            weather({ listing: live({ since: '2026-11-09', kind: 'first' }) });

            const view = await open(NAME);

            expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionNov 9its first version$/);

            view.unmount();
            weather({ listing: live({ kind: 'hourly' }) });
            await open(NAME);

            expect(stat('Live version').querySelector('.model-stat-head')).toHaveTextContent(/^Live versionNov 30$/);
            expect(stat('Live version').querySelector('.model-stat-detail')).toBeNull();
        });

        it('says a retired model\'s live version as every other page does, and no longer when it predicts', async () => {
            weather({ listing: listingWith({ retired: '2027-01-04' }) });
            await open(NAME);

            const card = stat('Live version');

            expect(card.querySelector('.model-stat-value').textContent).toBe('Retired Jan 4');
            expect(rowsOf(card)).toEqual([['Trained on', 'Jan 2016 – Oct 2026']]);
        });

        it('counts its attempts, one each Monday night, and says what became of the newest', async () => {
            weather();
            await open(NAME);

            const card = stat('Attempts that went live');

            expect(card.querySelector('.model-stat-head')).toHaveTextContent(/^Attempts that went live2 of 6one attempt each Monday night$/);
            expect(WEEK_ATTEMPTS_LINE).toBe('one attempt each Monday night');
            expect(rowsOf(card)).toEqual([['Newest attempt', 'Dec 14, kept back']]);
        });

        it('leaves out loss parts, the fine-tune and take-down checks, and any place among its task\'s models', async () => {
            weather();
            await open(NAME);

            const summary = screen.getByRole('region', { name: 'Summary' });

            expect(summary.querySelector('.model-parts, .model-checks, .model-fine-tune-line')).toBeNull();
            expect(summary).not.toHaveTextContent(/Fine-tune check|part by part|Among |New version/);
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('says alerts in its own words, never flood alerts: only the listing\'s descriptions and the name do', async () => {
            weather();
            await open(NAME);

            ['.model-hold-line', '.model-summary', '.model-how', '.model-zips-foot'].forEach((part) => {
                expect(document.querySelector(`.model-page > ${part}`)).not.toHaveTextContent(/flood/i);
            });
        });

        it('never says the week after next, which isn\'t the week it predicts, in any of its own words, NOAA\'s among them', async () => {
            signedIn.mockResolvedValue(true);
            loadStatePicks.mockResolvedValue(statePicksOf({ noaa: true }));
            weather({ track: weatherTrackOf(4, { noaa: true }), summary: weatherSummaryOf({ noaa: true }) });
            await open(NAME);

            const page = document.querySelector('.model-page');
            const own = [...page.children].filter((part) => !part.matches('.model-back, .model-intro'));

            expect(own).toEqual([
                page.querySelector(':scope > .model-hold-line'),
                page.querySelector(':scope > .model-summary'),
                page.querySelector(':scope > .model-track'),
                states(),
                page.querySelector(':scope > .model-how'),
                page.querySelector(':scope > .model-zips-foot'),
            ]);
            expect(how()).toEqual(HOW.concat([NOAA_HOW]));
            own.concat([heading()]).forEach((part) => {
                expect(part).not.toHaveTextContent(/week after next/i);
            });
        });
    });

    describe('on a phone', () => {
        const boxes = () => [...screen.getByRole('region', { name: 'Summary' }).querySelectorAll('.model-summary-boxes .stream-focus-figure')];
        const labelOf = (box) => box.querySelector('.stream-focus-figure-label');
        const named = (box) => (labelOf(box).querySelector('.stream-focus-short') || labelOf(box)).textContent;
        const shown = (box) => box.querySelector('.stream-focus-figure-value').textContent;

        it('draws the three figures as boxes in the cards\' order, its loss first, each note saying what its figure is', async () => {
            weather();
            await open(NAME);

            expect(boxes().map(named)).toEqual(['Loss', 'Live version', 'Went live']);
            expect(boxes().map(shown)).toEqual(['0.912', 'Nov 30', '2 of 6']);
            expect(boxes()[0].querySelector('.stream-focus-figure-value')).toHaveClass('stream-focus-figure-good');
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription(WEATHER_LOSS_NOTE);
            expect(labelOf(boxes()[1])).toHaveAccessibleDescription('A weekly retrain.');
            expect(labelOf(boxes()[2])).toHaveAccessibleDescription(WEEK_WENT_NOTE);
            expect(boxes()[1].querySelector('.stream-focus-figure-sub')).toBeNull();
        });

        it('says under them how the loss stands against the baseline, then what it is, then the months it trained on', async () => {
            weather();
            await open(NAME);

            expect(underBoxes()).toEqual([`${LOSS}: ${BASELINE}`, SCORED_LINE, 'model-trained-line']);
            expect(document.querySelector('.model-summary-details .model-trained-line').textContent).toBe('Trained onJan 2016 – Oct 2026');
        });

        it('says how it stands against NOAA\'s outlook first, where its summary has NOAA\'s loss', async () => {
            weather({ summary: weatherSummaryOf({ noaa: true }) });
            await open(NAME);

            expect(underBoxes()).toEqual([`${LOSS}: ${NOAA}`, BASELINE, SCORED_LINE, 'model-trained-line']);
        });

        it('says the loss alone while there is nothing to set it beside, and nothing it trained on where the listing has no record of it', async () => {
            weather({ listing: listingWith({ baseline: null, live: { ...weatherModelOf().live, days: null } }) });
            await open(NAME);

            expect(underBoxes()).toEqual([`${LOSS}: 0.912`, SCORED_LINE]);
            expect(details(stat(LOSS))).toEqual([]);
            expect(rowsOf(stat('Live version'))).toEqual([['Predicts', 'each Monday night']]);
        });
    });

    describe('before its first week is scored', () => {
        it('says New, a dash for its loss, and when its first week is scored, in its card and its track record\'s', async () => {
            weather({ listing: unscored(), track: [], summary: unscoredSummary() });
            await open(NAME);

            const card = stat('Loss, no scored weeks yet');

            expect(status().textContent).toBe('New');
            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([[FIRST, 'model-stat-detail model-gap-level']]);
            expect(rowsOf(card)).toEqual([['Scored weeks', 'none yet'], ['Each result comes in', LAG]]);
            expect(underBoxes()).toEqual([FIRST, SCORED_LINE, 'model-trained-line']);
            expect(document.querySelector('.model-track .model-fold').textContent).toBe('Track record');
            expect(document.querySelector('.model-track .model-track-none').textContent).toBe(
                'No weeks scored yet. Its first prediction, made Monday night, Nov 9, is for Nov 16 – Nov 22, and is scored on Monday night, Nov 23.',
            );
            expect(document.querySelector('.model-page')).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('says when without a date where its history could not be had', async () => {
            weather({ listing: unscored(), history: null, track: [], summary: unscoredSummary() });
            await open(NAME);

            expect(details(stat('Loss, no scored weeks yet'))).toEqual([['Its first week is scored 2 weeks after its first prediction.', 'model-stat-detail model-gap-level']]);
            expect(document.querySelector('.model-track-none').textContent).toBe('No weeks scored yet.');
            expect(rowsOf(stat('Attempts that went live'))).toEqual([]);
        });
    });

    describe('its cards', () => {
        it('draws its track record by week, then each state\'s predictions beside when they were made, how it works, and its foot', async () => {
            weather();
            await open(NAME);

            const page = document.querySelector('.model-page');
            const track = page.querySelector('.model-track');

            expect(track.querySelector('.model-fold').textContent).toBe('Track record');
            expect(track.previousElementSibling).toHaveClass('model-summary');
            expect(track.nextElementSibling).toBe(states());
            expect(states().nextElementSibling).toHaveClass('model-how');
            expect(page.lastElementChild).toHaveClass('model-zips-foot');
            expect(page.lastElementChild.previousElementSibling).toHaveClass('model-how');
            expect(page.querySelector('.model-attempts, .model-month-attempts, .model-by-hold, .model-when, .model-rates, .model-against')).toBeNull();
        });

        it('shows a signed-in reader each state\'s predictions, beside when its newest were made', async () => {
            signedIn.mockResolvedValue(true);
            loadStatePicks.mockResolvedValue(statePicksOf());
            weather();
            await open(NAME);

            expect(states()).toHaveClass('model-picks-summary');
            expect(states().querySelector('.model-picks-when')).toHaveTextContent(/Monday, Dec 14.*Dec 21 – Dec 27.*Monday, Dec 28/);
            expect(within(states()).getByRole('heading', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
            expect(states().querySelectorAll('.model-zips-table tbody tr')).toHaveLength(48);
            expect(within(states()).queryByRole('columnheader', { name: 'NOAA’s risk' })).toBeNull();
            expect(loadStatePicks.mock.calls).toEqual([[NAME]]);
        });

        it('hands each state\'s predictions its history, which says the night a week was predicted on where that was no Monday night', async () => {
            //
            // its first run, on Saturday, Dec 19, which learned from the weeks
            // up to Dec 7's and predicted Dec 21's, then Monday night Dec 21's,
            // which learned from those up to Dec 14's and predicted Dec 28's --
            // a history row's `week` is the newest it learned from -- while the
            // newest predictions a reader is shown are still the first run's:
            // only the history says they were made on the Saturday, rather than
            // on the Monday night a week before their week, Dec 14
            //
            const history = [
                { ...weatherHistoryOf()[0], day: '2026-12-19', week: '2026-12-07' },
                { ...weatherHistoryOf()[1], day: '2026-12-21', week: '2026-12-14' },
            ];

            signedIn.mockResolvedValue(true);
            loadStatePicks.mockResolvedValue(statePicksOf());
            weather({ listing: unscored(), history: history, track: [], summary: unscoredSummary() });
            await open(NAME);

            expect(states().querySelector('.model-picks-when')).toHaveTextContent(/Saturday, Dec 19/);
            expect(states().querySelector('.model-picks-when')).not.toHaveTextContent(/Dec 14/);
            expect(details(stat('Loss, no scored weeks yet'))).toEqual([['Its first week is scored on Monday, Dec 28.', 'model-stat-detail model-gap-level']]);
        });

        it('hands the week chart and the state cards the night its live version went live: the first week is the Friday\'s where the history could not be had, never the listing\'s started', async () => {
            const [row] = weatherTrackOf(1);
            const { live } = format14ListingOf().models.find((model) => model.name === NAME);

            signedIn.mockResolvedValue(true);
            loadStatePicks.mockResolvedValue(statePicksOf());
            weather({
                listing: listingWith({ started: '2026-12-17', live: { ...live, kind: 'first', since: '2026-12-18' } }),
                history: null,
                track: [{ ...row, day: '2026-12-21', week: '2026-12-21' }],
            });
            await open(NAME);

            expect(document.querySelector('.model-month-readout')).toHaveTextContent(/^Made Friday night, Dec 18, for Dec 21 – Dec 27: /);
            expect(states().querySelector('.model-picks-when')).toHaveTextContent(/Friday, Dec 18/);
            expect(states().querySelector('.model-picks-when')).not.toHaveTextContent(/Dec 14|Dec 17/);
        });

        it('shows a reader signed out the way to sign in in their place, beside when they were made, and asks for none', async () => {
            weather();
            await open(NAME);

            expect(within(states()).getByRole('heading', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
            expect(within(states()).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
            expect(within(states()).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
            expect(states().querySelector('.model-picks-when')).toHaveTextContent(/Monday, Dec 14/);
            expect(states().querySelector('.model-zips-table')).toBeNull();
            expect(loadStatePicks).not.toHaveBeenCalled();
        });

        it('closes with how it works, in two paragraphs while its summary has no NOAA loss, then its foot', async () => {
            weather();
            await open(NAME);

            expect(how()).toEqual(HOW);
            expect(WEEK_HOW).toEqual(HOW);
            expect([...document.querySelectorAll('.model-page > .model-zips-foot p')].map((line) => line.textContent)).toEqual([
                'A prediction is a count of weather alerts for one state and one week.',
                'The model’s guesses, not a forecast to act on.',
            ]);
            expect(WEEK_FOOT).toHaveLength(2);
        });

        it('says in a third paragraph what NOAA\'s outlook is, once its summary has NOAA\'s loss', async () => {
            const summary = deferred();

            weather({ summary: summary.promise });
            await open(NAME);

            expect(how()).toEqual(HOW);

            await act(async () => {
                summary.resolve(weatherSummaryOf({ noaa: true }));
            });

            expect(how()).toEqual(HOW.concat([NOAA_HOW]));
            expect(WEEK_NOAA_HOW).toBe(NOAA_HOW);
        });

        it('draws the track record\'s card under its title while it is on its way, the When card\'s bars while the history is, and says so to a screen reader', async () => {
            loadListing.mockResolvedValue(format14ListingOf());
            loadReport.mockReturnValue(new Promise(() => {}));
            loadSummary.mockReturnValue(new Promise(() => {}));

            await open(NAME);

            expect(screen.getAllByRole('status').map((line) => line.textContent)).toEqual(['Loading the track record…']);
            expect([...document.querySelectorAll('.model-card .model-fold')].map((title) => title.textContent)).toEqual(['Track record', 'How it works']);
            expect(rowsOf(stat('Attempts that went live'))).toEqual([]);
            expect(states().querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
        });

        it('gives a dash in each of the When card\'s places where its history could not be had, rather than bars that never go', async () => {
            weather({ history: null });
            await open(NAME);

            const when = states().querySelector('.model-picks-when');

            expect(textsOf('.model-picks-when-day', when)).toEqual(['–', '–', '–']);
            expect(when.querySelector('.graph-pending-bar, .model-picks-when-time')).toBeNull();
            expect(when).not.toHaveAttribute('aria-hidden');
            expect(within(states()).getByRole('heading', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
        });

        it('gives the same dashes where its history has no night yet', async () => {
            weather({ listing: unscored(), history: [], track: [], summary: unscoredSummary() });
            await open(NAME);

            const when = states().querySelector('.model-picks-when');

            expect(textsOf('.model-picks-when-day', when)).toEqual(['–', '–', '–']);
            expect(when.querySelector('.graph-pending-bar')).toBeNull();
            expect(when).not.toHaveAttribute('aria-hidden');
        });

        it('says the track record could not be loaded where it could not be had', async () => {
            weather({ track: null });
            await open(NAME);

            expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
            expect(document.querySelector('.model-track')).toBeNull();
            expect(document.querySelector('.model-page > .model-zips-foot')).not.toBeNull();
        });
    });

    describe('NOAA\'s outlook, only once its summary has NOAA\'s loss, from format 15', () => {
        //
        // its page for a signed-in reader, its track record and its newest
        // predictions with NOAA's in them, as format 15's are, and its summary
        // as `summary`
        //
        async function withNoaa(summary) {
            signedIn.mockResolvedValue(true);
            loadStatePicks.mockResolvedValue(statePicksOf({ noaa: true }));
            weather({ track: weatherTrackOf(4, { noaa: true }), summary: summary });

            return open(NAME);
        }

        const page = () => document.querySelector('.model-page');
        const track = () => page().querySelector('.model-week-track');
        const keyed = () => within(within(track()).getByRole('list', { name: 'Legend' })).getAllByRole('listitem').map((item) => item.textContent);
        const risks = () => within(states()).queryByRole('columnheader', { name: 'NOAA’s risk' });

        it.each([
            ['format 14\'s, with no NOAA averages', () => weatherSummaryOf()],
            ['format 15\'s with no loss of NOAA\'s yet', () => noaaWith({ loss: null })],
            ['format 15\'s with no loss of the model\'s over NOAA\'s weeks, though it has its own average', () => noaaWith({ model_loss: null })],
        ])('shows nothing of NOAA\'s anywhere where its summary is %s, whatever NOAA\'s its track record and predictions have', async (which, summaryOf) => {
            await withNoaa(summaryOf());

            //
            // its Loss card, on a wide screen and on a phone
            //
            expect(details(stat(LOSS))).toEqual([[BASELINE, 'model-stat-detail model-gap-better']]);
            expect(underBoxes()).toEqual([`${LOSS}: ${BASELINE}`, SCORED_LINE, 'model-trained-line']);

            //
            // its chart: no NOAA's line, and the week's note alone
            //
            expect(keyed()).not.toContain('NOAA’s outlook');
            expect(track().querySelector('.model-chart-note').textContent).toBe(WEEK_NOTE);

            //
            // How it works, and the state table, which has every state but no
            // NOAA's risk
            //
            expect(how()).toEqual(HOW);
            expect(states().querySelectorAll('.model-zips-table tbody tr')).toHaveLength(48);
            expect(risks()).toBeNull();
            expect(page()).not.toHaveTextContent(/NOAA/);
            expect(page().querySelector('[aria-label*="NOAA"]')).toBeNull();
        });

        it('shows NOAA\'s everywhere it goes once its summary has NOAA\'s loss', async () => {
            await withNoaa(weatherSummaryOf({ noaa: true }));

            expect(details(stat(LOSS))).toEqual([
                [NOAA, 'model-stat-detail model-gap-better'],
                [BASELINE, 'model-stat-detail model-gap-better'],
            ]);
            expect(underBoxes()).toEqual([`${LOSS}: ${NOAA}`, BASELINE, SCORED_LINE, 'model-trained-line']);
            expect(keyed()).toContain('NOAA’s outlook');
            expect(track().querySelectorAll('.model-chart-note')).toHaveLength(1);
            expect(track().querySelector('.model-chart-note').textContent).toBe(NOAA_NOTE);
            expect(how()).toEqual(HOW.concat([NOAA_HOW]));
            expect(risks()).toBeInTheDocument();
        });
    });
});

describe('a weather model\'s cards, piece by piece (#370)', () => {
    const named = (rows) => rows.map((row) => [row.name, row.value]);
    const withLive = (change) => weatherModelOf({ live: { ...weatherModelOf().live, ...change } });

    describe('weekLiveFigure', () => {
        it('names the Monday night its live version went live, and how it came to be live', () => {
            expect(weekLiveFigure(weatherModelOf())).toEqual({ value: 'Nov 30', detail: 'a weekly retrain' });
            expect(weekLiveFigure(withLive({ since: '2026-11-09', kind: 'first' }))).toEqual({ value: 'Nov 9', detail: 'its first version' });
            expect(weekLiveFigure(withLive({ kind: null })).detail).toBe('its first version');
        });

        it('names the Monday, not the date the listing says it went live, from format 19 on, as its weeks are named by their Mondays (#384)', () => {
            const late = withLive({ went_live_on: '2026-12-01' });

            expect(weekLiveFigure(late)).toEqual({ value: 'Nov 30', detail: 'a weekly retrain' });
            expect(weekLiveFigure(late, weatherHistoryOf()).value).toBe('Nov 30');
        });

        it('says nothing of a kind it has no words for, and has a dash for no day', () => {
            expect(weekLiveFigure(withLive({ since: null, kind: 'hourly' }))).toEqual({ value: '–', detail: '' });
        });

        it('says a retired model\'s, and one taken down, as every other page does', () => {
            const retired = weatherModelOf({ retired: '2027-01-04' });
            const down = weatherModelOf({ down: downModelOf().down });

            expect(weekLiveFigure(retired, weatherHistoryOf())).toEqual(liveFigure(retired, weatherHistoryOf()));
            expect(weekLiveFigure(down)).toEqual(liveFigure(down));
        });
    });

    describe('weekLiveRows', () => {
        it('says the months its live version trained on, and that it predicts each Monday night', () => {
            expect(named(weekLiveRows(weatherModelOf()))).toEqual([['Trained on', 'Jan 2016 – Oct 2026'], ['Predicts', 'each Monday night']]);
        });

        it('leaves out what it trained on where the listing has no record of it, and when it predicts once nothing does', () => {
            expect(named(weekLiveRows(withLive({ days: null })))).toEqual([['Predicts', 'each Monday night']]);
            expect(named(weekLiveRows(weatherModelOf({ retired: '2027-01-04' }))).map(([name]) => name)).toEqual(['Trained on']);
            expect(named(weekLiveRows(weatherModelOf({ down: downModelOf().down }))).map(([name]) => name)).toEqual(['Trained on']);
        });
    });

    describe('weekAttemptRows', () => {
        it('says what became of the newest attempt, by the Monday night it was made', () => {
            const history = weatherHistoryOf();

            expect(named(weekAttemptRows(history))).toEqual([['Newest attempt', 'Dec 14, kept back']]);
            expect(named(weekAttemptRows(history.slice(0, 4)))).toEqual([['Newest attempt', 'Nov 30, took over']]);
        });

        it('has none without a history', () => {
            [undefined, null, []].forEach((history) => {
                expect(weekAttemptRows(history)).toEqual([]);
            });
        });
    });

    describe('firstWeekLine', () => {
        it('says its first week is scored on the Monday night after the week the history\'s first night predicted', () => {
            expect(firstWeekLine(weatherHistoryOf())).toBe('Its first week is scored on Monday, Nov 23.');
            expect(firstWeekLine(weatherHistoryOf().slice(3))).toBe('Its first week is scored on Monday, Dec 14.');
            expect(firstWeekLine(weatherHistoryOf().slice(5))).toBe('Its first week is scored on Monday, Dec 28.');
        });

        it('counts from the week the first night predicted, two after the newest it learned from, its `week`, and never from the night', () => {
            expect(firstWeekLine([{ day: '2026-11-09', week: '2026-11-02' }])).toBe('Its first week is scored on Monday, Nov 23.');
            expect(firstWeekLine([{ day: '2026-12-19', week: '2026-12-07' }])).toBe('Its first week is scored on Monday, Dec 28.');
        });

        it('says how long after its first prediction, with no date, without a night and its week to count from', () => {
            [undefined, null, [], [{ day: '2026-12-14', week: null }]].forEach((history) => {
                expect(firstWeekLine(history)).toBe('Its first week is scored 2 weeks after its first prediction.');
            });
        });
    });

    describe('weekHow', () => {
        it('says how it works in two paragraphs, which name no NOAA, while its summary has no NOAA loss', () => {
            const format15 = weatherSummaryOf({ noaa: true });
            const without = (noaa) => ({ ...format15, averages: { ...format15.averages, noaa: { ...format15.averages.noaa, ...noaa } } });

            [undefined, null, weatherSummaryOf(), without({ loss: null }), without({ model_loss: null })].forEach((summary) => {
                expect(weekHow(summary)).toBe(WEEK_HOW);
            });
            expect(WEEK_HOW).toHaveLength(2);
            expect(WEEK_HOW.join(' ')).not.toMatch(/NOAA|week after next/);
        });

        it('adds what NOAA\'s outlook is where its summary has NOAA\'s loss, from format 15', () => {
            expect(weekHow(weatherSummaryOf({ noaa: true }))).toEqual(WEEK_HOW.concat([WEEK_NOAA_HOW]));
            expect(WEEK_NOAA_HOW).toBe('It’s also set beside NOAA’s week-2 hazards outlook, turned into a count for each state and scored the same way.');
        });
    });
});

describe('the Refiner moves models\' pages (#376)', () => {
    const MLP = 'mlp-refinery-floods';
    const GNN = 'gnn-refinery-floods';

    //
    // New York's today on a page: Thu, Jun 24, 2027, the morning after its newest
    // night, Wed, Jun 23, with 105 nights scored -- or before any result is in,
    // Tue, Dec 22, 2026, the morning after its first night, Mon, Dec 21
    //
    const AFTER = '2027-06-24';
    const BEFORE = '2026-12-22';

    //
    // what a refiner model's page is given: format 16's listing, and its
    // history, track record and summary, with five months of results by
    // `results`, or before the first -- or what a case gives in their place, any
    // of them a promise it holds back
    //
    function refiners({ results = true, listing = format16ListingOf({ results: results }), history, track, summary } = {}) {
        mockToday = results ? AFTER : BEFORE;
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((name, kind) => {
            if (kind === 'history') {
                return Promise.resolve(history === undefined ? refinerHistoryOf(name, results ? 7 : 1) : history);
            }

            return Promise.resolve(track === undefined ? refinerTrackOf(name, results ? 105 : 0) : track);
        });
        loadSummary.mockImplementation((name) => Promise.resolve(summary === undefined ? refinerSummaryOf(name, { results: results }) : summary));
    }

    //
    // format 16's listing with `name` as `overrides` make it
    //
    function listingWith(overrides, name = MLP, results = true) {
        const listing = format16ListingOf({ results: results });

        return { ...listing, models: listing.models.map((model) => (model.name === name ? { ...model, ...overrides } : model)) };
    }

    //
    // format 16's listing with `name`'s scores, `score` and `baseline`, as
    // `scores` make them, on the model and on its one hold alike, as the
    // listing gives them in both places
    //
    function heldWith(scores, name = MLP) {
        const held = refinerModelOf(name).holds['20d'];

        return listingWith({ ...scores, holds: { '20d': { ...held, ...scores } } }, name);
    }

    //
    // format 17's scores, made up (#376): each model's Loss and Up/down AUC
    // beside the same model trained without the floods, and Up/down accuracy
    // beside always up, as format 16 gives it
    //
    const F17 = {
        [MLP]: {
            score: { loss: 0.671, auc_up: 0.583, auc_beats: null, acc_up: 0.675 },
            baseline: { loss: 0.688, auc_up: 0.541, auc_beats: null, acc_up: 0.65 },
        },
        [GNN]: {
            score: { loss: 0.662, auc_up: 0.611, auc_beats: null, acc_up: 0.75 },
            baseline: { loss: 0.674, auc_up: 0.598, auc_beats: null, acc_up: 0.35 },
        },
    };

    //
    // format 17's listing (#376): format 16's, with the Refiner moves' task
    // naming its three scores, Loss first, and each refiner model's scores as
    // F17 gives them -- on the model alone, its hold giving Up/down accuracy
    // alone as format 16's does, or with `held`, on its hold as well, as each
    // `held` gives them by the model's name
    //
    function format17ListingOf({ held = {} } = {}) {
        const listing = format16ListingOf();
        const scored = (model) => {
            const hold = { ...model.holds['20d'], ...held[model.name] };

            return { ...model, ...F17[model.name], holds: { '20d': hold } };
        };

        return {
            ...listing,
            format_version: 17,
            tasks: listing.tasks.map((task) => (task.id === REFINER_TASK.id ? { ...task, scores: ['loss', 'auc_up', 'acc_up'] } : task)),
            models: listing.models.map((model) => (model.task === REFINER_TASK.id ? scored(model) : model)),
        };
    }

    //
    // a refiner model's summary with `picks` in place of its averages' figures
    // for each pick, by its id
    //
    function summaryWith(name, picks) {
        const summary = refinerSummaryOf(name);

        return { ...summary, averages: { ...summary.averages, picks: picks } };
    }

    //
    // the page as /model's store keeps it (#376): the score picked for each
    // task, which the page hands up -- see redux/container/model.jsx -- so
    // picking a score on it switches the page to it
    //
    function KeptScores({ name, start }) {
        const [scores, setScores] = React.useState(start);

        return <ModelPage name={name} scores={scores} onScore={(task, key) => setScores((now) => ({ ...now, [task]: key }))} />;
    }

    async function openKept(name, start = {}) {
        await act(async () => {
            render(
                <MemoryRouter>
                    <KeptScores name={name} start={start} />
                </MemoryRouter>
            );
        });
    }

    async function chooseScore(label) {
        await userEvent.click(within(screen.getByRole('group', { name: 'Score' })).getByRole('button', { name: label }));
    }

    const heading = () => document.querySelector('.model-heading');
    const parts = () => [...heading().children].map((part) => (part.tagName === 'H4' ? part.textContent : part.className));
    const status = () => heading().querySelector('h4 + .model-pill');
    const bell = () => heading().querySelector('.model-bell a[href$="/alarm"]');
    const labels = () => textsOf('.model-summary-cards .model-stat-label');
    const details = (card) => [...card.querySelectorAll('.model-stat-detail')].map((line) => [line.textContent, line.className]);
    const head = (card) => card.querySelector('.model-stat-head');
    const holdLine = () => document.querySelector('.model-page > .model-hold-line').textContent;
    const pickNote = () => screen.getByRole('group', { name: 'Pick' }).parentElement.querySelector('.model-control-label');
    const how = () => textsOf('.model-how .model-how-text');
    const page = () => document.querySelector('.model-page');
    const trackSub = () => screen.getByRole('region', { name: 'Track record' }).querySelector('.model-card-sub').textContent;
    const readout = () => screen.getByRole('region', { name: 'Track record' }).querySelector('.model-month-readout').textContent;

    async function pick(name) {
        await userEvent.click(within(screen.getByRole('group', { name: 'Pick' })).getByRole('button', { name: name }));
    }

    const OFFERED = ['Loss', 'Up/down AUC', 'Up/down accuracy'];
    const SCORE = 'Up/down accuracy, last 20 nights';
    const LOSS = 'Loss, last 20 nights';
    const AUC = 'Up/down AUC, last 20 nights';
    const NONE_YET = 'Up/down accuracy, no scored nights yet';
    const GAP = '▲ 2.5 pts better than always up, 65.0%';
    const LOSS_GAP = '▲ 0.017 better than without the floods, 0.688';
    const AUC_GAP = '▲ 0.042 better than without the floods, 0.541';
    const FIRST = 'Its first result comes in on Fri, Jan 22.';
    const VALERO_LINE = '20-day hold: Valero’s shares are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.';
    const FIVE_LINE = '20-day hold: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66 are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later, and their five moves averaged.';
    const VALERO_ROWS = [
        ['Valero, called right', '57.1%, always up 54.3%'],
        ['Went up when the floods pushed toward up', '66.7% of 39 nights'],
        ['Went up on the other nights', '47.0% of 66 nights'],
        ['Separate 20-day windows', '5, about 12 a year'],
    ];
    const FIVE_ROWS = [
        ['Five refiners, called right', '55.2%, always up 56.2%'],
        ['Went up when the floods pushed toward up', '63.9% of 36 nights'],
        ['Went up on the other nights', '52.2% of 69 nights'],
        ['Separate 20-day windows', '5, about 12 a year'],
    ];
    const GNN_ROWS = [
        ['Valero, called right', '59.0%, always up 54.3%'],
        ['Went up when the floods pushed toward up', '68.8% of 32 nights'],
        ['Went up on the other nights', '47.9% of 73 nights'],
        ['Separate 20-day windows', '5, about 12 a year'],
    ];
    const BOTH_NOTE = 'The percent of calls, up or down, that were right, over both picks, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often the picks went up.';
    const VALERO_NOTE = 'The percent of calls, up or down, that were right, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often Valero went up.';
    const WINDOWS = 'Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.';
    const FOOT = 'The model’s guesses, not trading advice.';

    //
    // the MLP's track record: the line under its title, and what it says of its
    // newest scored night, Fri, May 21, for each pick -- see track-chart.test.jsx
    //
    const TRACK_SUB = 'Each night’s calls, scored once their 20 trading days are over. The lines are the last 20 nights’ averages over both picks, beside always calling up. Pick a night to see its numbers.';
    const MAY_21 = 'Night of Fri, May 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.';
    const MAY_21_FIVE = 'Night of Fri, May 21: it called up, and the five refiners went up, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.';

    //
    // How it works, in the issue's words: the MLP's five paragraphs, and the
    // GNN's, which differ in three
    //
    const READS = 'Each day, for Texas, Louisiana, California and Illinois, the share of the state’s oil refining capacity in counties that got a new flood alert that day. It adds each state’s shares up over five stretches: that day, and 1 to 6, 7 to 13, 14 to 29 and 30 to 89 days back. It reads the time of year too. The flood alerts are the National Weather Service’s. The refineries and their capacity come from the EIA’s yearly refinery capacity report.';
    const PREDICTS = 'Each night, whether Valero goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later, and whether five oil refiners do, averaged: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66. It says only which way, up or down, not how far.';
    const WITHOUT = 'Each month it also trains a copy of itself that reads no floods: every flood number is set to 0. On a night the model gives a higher chance of going up than its copy does, the floods pushed the call toward up. The copy isn’t a model of its own on the site.';
    const GRADED = 'Once a sell day’s prices are in: the percent of calls that were right over both picks, averaged over the last 20 scored nights, beside always calling up. For each pick, over every night so far: how often it was called right, and how often it went up on the nights the floods pushed the call toward up, beside the other nights. Nights next to each other share most of their 20 days, so these also count the separate 20-day windows. About 12 fit in a year, so they take about a year to mean much.';
    const LIVE = 'On the first night of each month, it’s trained again from scratch, on every day from 2008 on with a result in, and the new version goes live at once. It’s scored on its validation days beside its copy without the floods, but there’s no test it has to pass first.';
    const GNN_READS = 'Each day, for each of the 48 contiguous states, the share of the state’s oil refining capacity in counties that got a new flood alert that day. It adds each state’s shares up over five stretches: that day, and 1 to 6, 7 to 13, 14 to 29 and 30 to 89 days back. A state with no refineries reads 0. Each state is joined to the states it borders, and it reads the time of year too. The flood alerts are the National Weather Service’s. The refineries and their capacity come from the EIA’s yearly refinery capacity report.';
    const GNN_PREDICTS = 'Each night, whether Valero goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. It says only which way, up or down, not how far.';
    const GNN_GRADED = GRADED.replace(' over both picks', '').replace('For each pick', 'For Valero');
    const LEADS = ['What it reads.', 'What it predicts.', 'Without the floods.', 'How it’s graded.', 'When it goes live.'];

    describe('its header', () => {
        it.each([
            [MLP, 'MLP'],
            [GNN, 'GNN'],
        ])('%s has its status, its type\'s and its category\'s badges, then its bell, and no gray tag naming its task', async (name, type) => {
            refiners();
            await open(name);

            expect(parts()).toEqual([
                name,
                'model-pill model-pill-live',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-finance',
                'control-tray model-bell',
            ]);
            expect(status().textContent).toBe('Live');
            expect(heading().querySelector('.model-pill-type').textContent).toBe(type);
            expect(heading().querySelector('.model-pill-category').textContent).toBe('Finance');
            expect(heading().querySelector('.model-pill-task')).toBeNull();
            expect(heading()).not.toHaveTextContent(REFINER_TASK.name);
            expect(bell()).toHaveAttribute('href', `/model/${name}/alarm`);
            expect(bell()).toHaveAccessibleName(`Alarm for ${name}`);
            expect(bell().querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
            expect(document.querySelector('.model-lede').textContent).toBe(refinerModelOf(name).description);
        });

        it.each([MLP, GNN])('%s rings its bell in green for a reader who holds its alarm, and keeps it plain for one who holds the other\'s', async (name) => {
            const other = name === MLP ? GNN : MLP;

            listSubscriptions.mockResolvedValue([{ model: name, alarm: 'live', since: '2027-06-02T12:00:00Z', terms: '2027-06' }]);
            refiners();

            const view = await open(name);

            expect(listSubscriptions).toHaveBeenCalledTimes(1);
            expect(bell()).toHaveAccessibleName(`Alarm for ${name}: subscribed`);
            expect(bell().querySelector('svg')).toHaveClass('subscribed');

            view.unmount();
            await open(other);

            expect(bell()).toHaveAccessibleName(`Alarm for ${other}`);
            expect(bell().querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
        });

        it('has no bell once it is retired, as no model\'s page does', async () => {
            refiners({ listing: listingWith({ retired: '2027-07-01' }) });
            await open(MLP);

            expect(status().textContent).toBe('Retired');
            expect(heading().querySelector('.model-bell')).toBeNull();
        });

        it('says New before its first result, then how far it is through its 20 nights, then Live', async () => {
            refiners({ results: false });

            let view = await open(MLP);

            expect(status()).toHaveClass('model-pill-new');
            expect(status().textContent).toBe('New');

            view.unmount();
            refiners({ listing: listingWith({ scored_days: 5 }) });
            view = await open(MLP);

            expect(status()).toHaveClass('model-pill-new');
            expect(status().textContent).toBe('New · day 5 of 20');

            view.unmount();
            refiners({ listing: listingWith({ scored_days: 20 }) });
            await open(MLP);

            expect(status()).toHaveClass('model-pill-live');
            expect(status().textContent).toBe('Live');
        });

        it('is still a refiner model\'s page where the listing doesn\'t name its task, in its own words, with its three scores, on Up/down accuracy', async () => {
            const listing = format16ListingOf();

            refiners({ listing: { ...listing, tasks: listing.tasks.filter((task) => task.id !== REFINER_TASK.id) } });
            await open(MLP);

            expect(heading().querySelector('.model-pill-task')).toBeNull();
            expect(parts()).toEqual([
                MLP,
                'model-pill model-pill-live',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-finance',
                'control-tray model-bell',
            ]);
            expect(bell()).toHaveAttribute('href', `/model/${MLP}/alarm`);
            expect(document.querySelector('.model-lede').textContent).toBe(refinerModelOf(MLP).description);
            expect(choices('Score')).toEqual(OFFERED);
            expect(picked('Score')).toEqual(['Up/down accuracy']);
            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(holdLine()).toBe(VALERO_LINE);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(`${BOTH_NOTE} The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`);
        });

        it('says its own description under its name, never its task\'s, which /model says over its list', async () => {
            refiners();
            await open(MLP);

            expect(document.querySelector('.model-lede').textContent).toBe('MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are');
            expect(document.querySelector('.model-intro')).not.toHaveTextContent(REFINER_TASK.description);
        });

        it('asks for its summary beside its history and its track record, over the listing\'s 20 days', async () => {
            refiners();
            await open(MLP);

            expect(loadReport.mock.calls).toEqual([[MLP, 'history', 20], [MLP, 'track-record', 20]]);
            expect(loadSummary.mock.calls).toEqual([[MLP]]);
        });

        it('sets nothing once it has gone, whenever its summary lands', async () => {
            const summary = deferred();

            refiners({ summary: summary.promise });

            const { unmount } = await open(MLP);
            const set = jest.spyOn(ModelPage.prototype, 'setState');

            unmount();
            await act(async () => summary.resolve(refinerSummaryOf(MLP)));

            expect(set).not.toHaveBeenCalled();
            set.mockRestore();
        });
    });

    describe('its pickers', () => {
        it('offers Loss, Up/down AUC and Up/down accuracy, on Up/down accuracy for a format 16 listing, then its two picks, on Valero, with the pick\'s note, and no hold', async () => {
            refiners();
            await open(MLP);

            expect(choices('Score')).toEqual(OFFERED);
            expect(picked('Score')).toEqual(['Up/down accuracy']);
            expect(grayed('Score')).toEqual([]);
            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(picked('Pick')).toEqual(['Valero']);
            expect(pickNote()).toHaveTextContent(/^Pick$/);
            expect(pickNote()).toHaveAccessibleDescription(PICK_NOTE);
            expect(PICK_NOTE).toBe('Which stock, or group of stocks, each figure is of.');
            expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
        });

        it('opens on the score kept for its task, hands up each one picked, kept for its task, and keeps a pick to itself', async () => {
            const onScore = jest.fn();
            const onHold = jest.fn();

            refiners();
            await open(MLP, { scores: { 'refiner-moves': 'loss' }, onScore: onScore, onHold: onHold });

            expect(picked('Score')).toEqual(['Loss']);
            expect(labels()[0]).toBe(LOSS);

            await chooseScore('Up/down AUC');
            await chooseScore('Up/down accuracy');
            await pick('Five refiners');

            expect(onScore.mock.calls).toEqual([['refiner-moves', 'auc_up'], ['refiner-moves', 'acc_up']]);
            expect(onHold).not.toHaveBeenCalled();
            expect(picked('Pick')).toEqual(['Five refiners']);
        });

        it('opens on Up/down accuracy where the score kept for its task is one it doesn\'t offer', async () => {
            refiners();
            await open(MLP, { scores: { 'refiner-moves': 'top10_gain' } });

            expect(picked('Score')).toEqual(['Up/down accuracy']);
            expect(labels()[0]).toBe(SCORE);
        });

        it('says the picked pick\'s hold under the pickers, and switches it, the score card\'s rows and its note with the pick', async () => {
            refiners();
            await open(MLP);

            const line = document.querySelector('.model-page > .model-hold-line');

            expect(line.previousElementSibling).toHaveClass('model-controls');
            expect(line.nextElementSibling).toHaveClass('model-summary');
            expect(holdLine()).toBe(VALERO_LINE);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(`${BOTH_NOTE} The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`);

            await pick('Five refiners');

            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(holdLine()).toBe(FIVE_LINE);
            expect(rowsOf(cardOf(SCORE))).toEqual(FIVE_ROWS);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(`${BOTH_NOTE} The rows under it are the five refiners’, over all 105 scored nights. ${WINDOWS}`);

            //
            // the score over both picks, the listing's, stays as it was
            //
            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);

            await pick('Valero');

            expect(picked('Pick')).toEqual(['Valero']);
            expect(holdLine()).toBe(VALERO_LINE);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS);
        });

        it('gives the lines and rows scores.js gives each pick', async () => {
            const summary = refinerSummaryOf(MLP);
            const named = (stats) => pickRows(stats).map((row) => [row.name, row.value]);

            refiners();
            await open(MLP);

            expect(holdLine()).toBe(pickLine('VLO'));
            expect(rowsOf(cardOf(SCORE))).toEqual(named(summary.averages.picks.VLO));
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(refinerCardNote(summary.picks, 'VLO', summary.averages.picks.VLO));

            await pick('Five refiners');

            expect(holdLine()).toBe(pickLine('refiners5'));
            expect(rowsOf(cardOf(SCORE))).toEqual(named(summary.averages.picks.refiners5));
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(refinerCardNote(summary.picks, 'refiners5', summary.averages.picks.refiners5));
        });

        it('has no pick picker on the GNN\'s page, whose one pick is Valero, and says Valero\'s hold and figures, with the same three scores, on Up/down accuracy', async () => {
            refiners();
            await open(GNN);

            expect(choices('Score')).toEqual(OFFERED);
            expect(picked('Score')).toEqual(['Up/down accuracy']);
            expect(screen.queryByRole('group', { name: 'Pick' })).toBeNull();
            expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
            expect(holdLine()).toBe(VALERO_LINE);
            expect(rowsOf(cardOf(SCORE))).toEqual(GNN_ROWS);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(`${VALERO_NOTE} The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`);
        });

        it('is on Valero, with no pick picker and a bar for each of Valero\'s figures, until the track record or the summary is in, then on its first pick', async () => {
            const summary = deferred();
            const track = deferred();

            refiners({ summary: summary.promise, track: track.promise });
            await open(MLP);

            const card = cardOf(SCORE);

            expect(screen.queryByRole('group', { name: 'Pick' })).toBeNull();
            expect(holdLine()).toBe(VALERO_LINE);
            expect(card.querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(card)).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
            expect(rowsOf(card)).toEqual(VALERO_ROWS.map(([name]) => [name, '']));
            expect(card.querySelectorAll('.model-stat-row-value .graph-pending-bar')).toHaveLength(4);

            //
            // the track record has a call for each pick, so the picker comes in
            // with it, and the bars stay until the summary is in
            //
            await act(async () => track.resolve(refinerTrackOf(MLP)));

            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(picked('Pick')).toEqual(['Valero']);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS.map(([name]) => [name, '']));

            await act(async () => summary.resolve(refinerSummaryOf(MLP)));

            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(picked('Pick')).toEqual(['Valero']);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS);
            expect(cardOf(SCORE).querySelector('.graph-pending-bar')).toBeNull();
        });

        it('takes the MLP\'s two picks from its track record while the summary is on its way, over both picks, with a bar for each of the picked pick\'s figures', async () => {
            refiners({ summary: new Promise(() => {}) });
            await open(MLP);

            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(picked('Pick')).toEqual(['Valero']);
            expect(pickNote()).toHaveAccessibleDescription(PICK_NOTE);
            expect(holdLine()).toBe(VALERO_LINE);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS.map(([name]) => [name, '']));
            expect(trackSub()).toBe(TRACK_SUB);
            expect(readout()).toBe(MAY_21);

            await pick('Five refiners');

            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(holdLine()).toBe(FIVE_LINE);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual(FIVE_ROWS.map(([name]) => [name, '']));
            expect(cardOf(SCORE).querySelectorAll('.model-stat-row-value .graph-pending-bar')).toHaveLength(4);
            expect(readout()).toBe(MAY_21_FIVE);
        });

        it('opens on the summary\'s first pick, in the summary\'s order', async () => {
            const summary = refinerSummaryOf(MLP);

            refiners({ summary: { ...summary, picks: summary.picks.slice().reverse() } });
            await open(MLP);

            expect(choices('Pick')).toEqual(['Five refiners', 'Valero']);
            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(holdLine()).toBe(FIVE_LINE);
            expect(rowsOf(cardOf(SCORE))).toEqual(FIVE_ROWS);
        });

        it('takes the MLP\'s two picks from its track record where the summary could not be had, over both picks, with no pick\'s rows', async () => {
            refiners({ summary: null });
            await open(MLP);

            expect(choices('Pick')).toEqual(['Valero', 'Five refiners']);
            expect(picked('Pick')).toEqual(['Valero']);
            expect(holdLine()).toBe(VALERO_LINE);
            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual([]);
            expect(phoneLines()).toEqual([`${SCORE}: ${GAP}`, SCORED_LINE, ['Trained on', 'Jan 2008 – Apr 2027']]);
            expect(trackSub()).toBe(TRACK_SUB);
            expect(readout()).toBe(MAY_21);

            await pick('Five refiners');

            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(holdLine()).toBe(FIVE_LINE);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual([]);
            expect(readout()).toBe(MAY_21_FIVE);
            expect(page()).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('stays on Valero alone on the GNN\'s page, with no pick picker, while the summary is on its way or where it could not be had, as its track record calls Valero alone', async () => {
            refiners({ summary: null });

            const view = await open(GNN);

            expect(screen.queryByRole('group', { name: 'Pick' })).toBeNull();
            expect(holdLine()).toBe(VALERO_LINE);
            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('75.0%');
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(VALERO_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual([]);
            expect(trackSub()).toBe(TRACK_SUB.replace(' over both picks', ''));
            expect(readout()).toMatch(/^Night of Fri, May 21: .* Last 20 nights: 75\.0% right, against 35\.0% for always up\.$/);
            expect(page()).not.toHaveTextContent(/null|undefined|NaN|both picks/);

            view.unmount();
            refiners({ summary: new Promise(() => {}) });
            await open(GNN);

            expect(screen.queryByRole('group', { name: 'Pick' })).toBeNull();
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(VALERO_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual(GNN_ROWS.map(([name]) => [name, '']));
            expect(trackSub()).toBe(TRACK_SUB.replace(' over both picks', ''));
        });
    });

    describe('its score card', () => {
        it('comes first, then the live version\'s card and the attempts\'', async () => {
            refiners();
            await open(MLP);

            expect(labels()).toEqual([SCORE, 'Live version', 'Attempts that went live']);
        });

        it('gives the listing\'s 20-night accuracy over both picks against always up, what it is, then the picked pick\'s rows', async () => {
            refiners();
            await open(MLP);

            const card = cardOf(SCORE);

            expect(card.querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(card)).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
            expect(card.querySelector('.model-stat-detail .model-gap-arrow').textContent).toBe('▲');
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(SCORED_LINE).toBe('How its published predictions did, scored after the fact.');
            expect(rowsOf(card)).toEqual(VALERO_ROWS);
        });

        it('says level with always up, or worse, from the two figures as they print', async () => {
            const at = (acc) => heldWith({ score: { ...refinerModelOf(MLP).score, acc_up: acc } });

            refiners({ listing: at(0.6504) });

            let view = await open(MLP);

            expect(details(cardOf(SCORE))).toEqual([['level with always up, 65.0%', 'model-stat-detail model-gap-level']]);
            expect(cardOf(SCORE).querySelector('.model-gap-arrow')).toBeNull();

            view.unmount();
            refiners({ listing: at(0.62) });
            view = await open(MLP);

            expect(details(cardOf(SCORE))).toEqual([['▼ 3.0 pts worse than always up, 65.0%', 'model-stat-detail model-gap-worse']]);
            expect(cardOf(SCORE).querySelector('.model-gap-arrow').textContent).toBe('▼');
        });

        it('sets it beside nothing where the listing has no always up', async () => {
            refiners({ listing: heldWith({ baseline: null }) });
            await open(MLP);

            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([]);
            expect(rowsOf(cardOf(SCORE))).toEqual(VALERO_ROWS);
        });

        it('takes its score and always up\'s from its hold where the listing gives them there, and from the model where the hold gives none', async () => {
            const model = refinerModelOf(MLP);

            refiners({ listing: listingWith({ holds: { '20d': { ...model.holds['20d'], score: { acc_up: 0.7 }, baseline: null } } }) });

            const view = await open(MLP);

            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('70.0%');
            expect(details(cardOf(SCORE))).toEqual([['▲ 5.0 pts better than always up, 65.0%', 'model-stat-detail model-gap-better']]);

            view.unmount();
            refiners({ listing: listingWith({ holds: null }) });
            await open(MLP);

            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
        });

        it('gives the GNN\'s own score over Valero alone, against always up, with Valero\'s rows', async () => {
            refiners();
            await open(GNN);

            const card = cardOf(SCORE);
            const summary = refinerSummaryOf(GNN);

            expect(summary.picks).toEqual([{ id: 'VLO', name: 'Valero' }]);
            expect(card.querySelector('.model-stat-value').textContent).toBe('75.0%');
            expect(details(card)).toEqual([['▲ 40.0 pts better than always up, 35.0%', 'model-stat-detail model-gap-better']]);
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(rowsOf(card)).toEqual(GNN_ROWS);
            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(refinerCardNote(summary.picks, 'VLO', summary.averages.picks.VLO));
        });

        it('says nothing of the rows in its note, and has none, where the summary has no figures for the pick picked', async () => {
            refiners({ summary: summaryWith(MLP, { refiners5: refinerSummaryOf(MLP).averages.picks.refiners5 }) });
            await open(MLP);

            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(rowsOf(cardOf(SCORE))).toEqual([]);
            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);

            await pick('Five refiners');

            expect(rowsOf(cardOf(SCORE))).toEqual(FIVE_ROWS);
            expect(cardOf(SCORE).querySelector('.model-noted')).toHaveAccessibleDescription(`${BOTH_NOTE} The rows under it are the five refiners’, over all 105 scored nights. ${WINDOWS}`);
        });

        it('names its nights so far until it has 20, then its last 20, as a retired model always does', async () => {
            refiners({ listing: listingWith({ scored_days: 1 }) });

            let view = await open(MLP);

            expect(labels()[0]).toBe('Up/down accuracy, 1 night so far');

            view.unmount();
            refiners({ listing: listingWith({ scored_days: 19 }) });
            view = await open(MLP);

            expect(labels()[0]).toBe('Up/down accuracy, 19 nights so far');
            expect(cardOf('Up/down accuracy, 19 nights so far').querySelector('.model-stat-value').textContent).toBe('67.5%');

            view.unmount();
            refiners({ listing: listingWith({ scored_days: 19, retired: '2027-07-01' }) });
            await open(MLP);

            expect(labels()[0]).toBe(SCORE);
        });
    });

    describe('its three scores, Loss and Up/down AUC from format 17', () => {
        const box = () => document.querySelector('.model-summary-boxes .stream-focus-figure-value');
        const noteOn = (label) => cardOf(label).querySelector('.model-noted');
        const record = () => screen.getByRole('region', { name: 'Track record' });
        const LOSS_NOTE_BOTH = 'How far off its chances of going up were, over both picks, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.';
        const AUC_NOTE_BOTH = 'How well its chances rank the calls that went up above the ones that went down, over both picks on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.';
        const ROWS_VALERO = ` The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`;

        it.each([MLP, GNN])('opens %s on Loss for a format 17 listing, offering the same three scores', async (name) => {
            refiners({ listing: format17ListingOf() });
            await open(name);

            expect(choices('Score')).toEqual(OFFERED);
            expect(picked('Score')).toEqual(['Loss']);
            expect(labels()).toEqual([LOSS, 'Live version', 'Attempts that went live']);
        });

        it('gives the MLP\'s Loss and Up/down AUC beside the same model without the floods, and Up/down accuracy beside always up, switching with the score picked', async () => {
            const summary = refinerSummaryOf(MLP);
            const valero = summary.averages.picks.VLO;

            refiners({ listing: format17ListingOf() });
            await openKept(MLP);

            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('0.671');
            expect(details(cardOf(LOSS))).toEqual([[LOSS_GAP, 'model-stat-detail model-gap-better']]);
            expect(cardOf(LOSS).querySelector('.model-gap-arrow').textContent).toBe('▲');
            expect(cardOf(LOSS).querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(rowsOf(cardOf(LOSS))).toEqual(VALERO_ROWS);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(`${LOSS_NOTE_BOTH}${ROWS_VALERO}`);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(refinerCardNote(summary.picks, 'VLO', valero, 'loss'));
            expect(phoneBoxes()[0]).toEqual(['Loss', '0.671']);
            expect(box()).toHaveClass('stream-focus-figure-good');
            expect(phoneLines()[0]).toBe(`${LOSS}: ${LOSS_GAP}`);

            //
            // the track record is on the score picked too, beside the same
            // model without the floods -- see track-chart.test.jsx
            //
            expect(record()).toHaveTextContent('Without the floods, 20-night average');

            await chooseScore('Up/down AUC');

            expect(picked('Score')).toEqual(['Up/down AUC']);
            expect(labels()[0]).toBe(AUC);
            expect(cardOf(AUC).querySelector('.model-stat-value').textContent).toBe('0.583');
            expect(details(cardOf(AUC))).toEqual([[AUC_GAP, 'model-stat-detail model-gap-better']]);
            expect(rowsOf(cardOf(AUC))).toEqual(VALERO_ROWS);
            expect(noteOn(AUC)).toHaveAccessibleDescription(`${AUC_NOTE_BOTH}${ROWS_VALERO}`);
            expect(phoneBoxes()[0]).toEqual(['Up/down AUC', '0.583']);
            expect(phoneLines()[0]).toBe(`${AUC}: ${AUC_GAP}`);

            await chooseScore('Up/down accuracy');

            expect(labels()[0]).toBe(SCORE);
            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
            expect(noteOn(SCORE)).toHaveAccessibleDescription(`${BOTH_NOTE}${ROWS_VALERO}`);
            expect(phoneBoxes()[0]).toEqual(['Up/down accuracy', '67.5%']);
            expect(record()).toHaveTextContent('Always up, 20-night average');
            expect(record()).not.toHaveTextContent('Without the floods');

            //
            // the pick stays as the score switches, and the rows and the note
            // follow the pick on Loss as on Up/down accuracy
            //
            await chooseScore('Loss');
            await pick('Five refiners');

            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('0.671');
            expect(rowsOf(cardOf(LOSS))).toEqual(FIVE_ROWS);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(`${LOSS_NOTE_BOTH} The rows under it are the five refiners’, over all 105 scored nights. ${WINDOWS}`);

            await chooseScore('Up/down AUC');

            expect(picked('Pick')).toEqual(['Five refiners']);
            expect(rowsOf(cardOf(AUC))).toEqual(FIVE_ROWS);
            expect(page()).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('says a tie on Loss as the same as without the floods', async () => {
            refiners({ listing: format17ListingOf({ held: { [MLP]: { score: { loss: 0.688, acc_up: 0.675 }, baseline: { loss: 0.688, acc_up: 0.65 } } } }) });

            await open(MLP);

            expect(details(cardOf(LOSS))).toEqual([['the same as without the floods, 0.688', 'model-stat-detail model-gap-level']]);
        });

        it('gives the GNN\'s own, of Valero by name', async () => {
            refiners({ listing: format17ListingOf() });

            const view = await open(GNN);

            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('0.662');
            expect(details(cardOf(LOSS))).toEqual([['▲ 0.012 better than without the floods, 0.674', 'model-stat-detail model-gap-better']]);
            expect(rowsOf(cardOf(LOSS))).toEqual(GNN_ROWS);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(`${LOSS_NOTE_BOTH.replace('over both picks', 'for Valero')}${ROWS_VALERO}`);

            view.unmount();
            refiners({ listing: format17ListingOf() });
            await open(GNN, { scores: { 'refiner-moves': 'auc_up' } });

            expect(cardOf(AUC).querySelector('.model-stat-value').textContent).toBe('0.611');
            expect(details(cardOf(AUC))).toEqual([['▲ 0.013 better than without the floods, 0.598', 'model-stat-detail model-gap-better']]);
            expect(noteOn(AUC)).toHaveAccessibleDescription(`${AUC_NOTE_BOTH.replace('over both picks', 'for Valero')}${ROWS_VALERO}`);
            expect(page()).not.toHaveTextContent(/both picks/);
        });

        it('takes each score from its hold where the listing gives it there, and from the model where the hold gives none, worse where its loss is higher, as lower is better', async () => {
            const held = { [MLP]: { score: { loss: 0.695, acc_up: 0.675 }, baseline: { loss: 0.688, acc_up: 0.65 } } };

            refiners({ listing: format17ListingOf({ held: held }) });
            await openKept(MLP);

            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('0.695');
            expect(details(cardOf(LOSS))).toEqual([['▼ 0.007 worse than without the floods, 0.688', 'model-stat-detail model-gap-worse']]);
            expect(cardOf(LOSS).querySelector('.model-gap-arrow').textContent).toBe('▼');
            expect(box()).toHaveClass('stream-focus-figure-bad');
            expect(phoneLines()[0]).toBe(`${LOSS}: ▼ 0.007 worse than without the floods, 0.688`);

            await chooseScore('Up/down AUC');

            expect(cardOf(AUC).querySelector('.model-stat-value').textContent).toBe('0.583');
            expect(details(cardOf(AUC))).toEqual([[AUC_GAP, 'model-stat-detail model-gap-better']]);
        });

        it('says Loss and Up/down AUC with a dash, and nothing beside their baseline, where the listing gives neither, as format 16\'s doesn\'t', async () => {
            refiners();
            await openKept(MLP, { 'refiner-moves': 'loss' });

            expect(picked('Score')).toEqual(['Loss']);
            expect(labels()[0]).toBe(LOSS);
            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(cardOf(LOSS))).toEqual([]);
            expect(rowsOf(cardOf(LOSS))).toEqual(VALERO_ROWS);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(`${LOSS_NOTE_BOTH}${ROWS_VALERO}`);
            expect(phoneBoxes()[0]).toEqual(['Loss', '–']);
            expect(box().className).toBe('stream-focus-figure-value');
            expect(phoneLines()[0]).toBe(`${LOSS}: –`);

            await chooseScore('Up/down AUC');

            expect(cardOf(AUC).querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(cardOf(AUC))).toEqual([]);
            expect(phoneBoxes()[0]).toEqual(['Up/down AUC', '–']);
            expect(phoneLines()[0]).toBe(`${AUC}: –`);
            expect(screen.getByRole('region', { name: 'Summary' })).not.toHaveTextContent(/null|undefined|NaN|without the floods/);

            await chooseScore('Up/down accuracy');

            expect(cardOf(SCORE).querySelector('.model-stat-value').textContent).toBe('67.5%');
            expect(details(cardOf(SCORE))).toEqual([[GAP, 'model-stat-detail model-gap-better']]);
        });

        it('says a dash on the GNN\'s page too, with its own note', async () => {
            refiners();
            await open(GNN, { scores: { 'refiner-moves': 'loss' } });

            expect(cardOf(LOSS).querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(cardOf(LOSS))).toEqual([]);
            expect(rowsOf(cardOf(LOSS))).toEqual(GNN_ROWS);
            expect(noteOn(LOSS)).toHaveAccessibleDescription(`${LOSS_NOTE_BOTH.replace('over both picks', 'for Valero')}${ROWS_VALERO}`);
        });

        it('says before its first result when it comes in, and that no night is scored yet, on Loss as on Up/down accuracy', async () => {
            const summary = refinerSummaryOf(MLP, { results: false });

            refiners({ results: false });
            await open(MLP, { scores: { 'refiner-moves': 'loss' } });

            const card = cardOf('Loss, no scored nights yet');

            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([[FIRST, 'model-stat-detail model-gap-level']]);
            expect(rowsOf(card)).toEqual([['Scored nights', 'none yet'], ['Each result comes in', '21 trading days later']]);
            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(refinerCardNote(summary.picks, 'VLO', summary.averages.picks.VLO, 'loss'));
            expect(phoneBoxes()[0]).toEqual(['Loss', '–']);
            expect(phoneLines()[0]).toBe(FIRST);
        });
    });

    describe('before its first result', () => {
        it('says New, a dash, when its first result comes in, and that no night is scored yet', async () => {
            refiners({ results: false });
            await open(MLP);

            const card = cardOf(NONE_YET);

            expect(status().textContent).toBe('New');
            expect(labels()[0]).toBe(NONE_YET);
            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([[FIRST, 'model-stat-detail model-gap-level']]);
            expect(card.querySelector('.model-stat-scored').textContent).toBe(SCORED_LINE);
            expect(rowsOf(card)).toEqual([['Scored nights', 'none yet'], ['Each result comes in', '21 trading days later']]);
            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(BOTH_NOTE);
            expect(page()).not.toHaveTextContent(/null|undefined|NaN/);
        });

        it('says the same on the GNN\'s page, with its own note', async () => {
            refiners({ results: false });
            await open(GNN);

            const card = cardOf(NONE_YET);

            expect(details(card)).toEqual([[FIRST, 'model-stat-detail model-gap-level']]);
            expect(rowsOf(card)).toEqual([['Scored nights', 'none yet'], ['Each result comes in', '21 trading days later']]);
            expect(card.querySelector('.model-noted')).toHaveAccessibleDescription(VALERO_NOTE);
        });

        it('says its live version is its first, and its one attempt went live', async () => {
            refiners({ results: false });
            await open(MLP);

            expect(head(cardOf('Live version'))).toHaveTextContent(/^Live versionDec 22its first version$/);
            expect(cardOf('Live version').querySelector('.model-stat-value').textContent).toBe('Dec 22');
            expect(details(cardOf('Live version'))).toEqual([['its first version', 'model-stat-detail']]);
            expect(rowsOf(cardOf('Live version'))).toEqual([['Trained on', 'Jan 2008 – Nov 2026'], ['Predicts', 'every night']]);
            expect(head(cardOf('Attempts that went live'))).toHaveTextContent(/^Attempts that went live1 of 1/);
            expect(rowsOf(cardOf('Attempts that went live'))).toEqual([['Newest attempt', 'Tue Dec 22, went live']]);
        });

        it('says, in its empty track record, when its first result comes in', async () => {
            refiners({ results: false });
            await open(MLP);

            const record = screen.getByRole('region', { name: 'Track record' });

            expect(record.querySelector('.model-track-none').textContent).toBe('Its first result comes in on Fri, Jan 22, once the first night’s 20 trading days are over.');
        });

        it('names no day for its first result once that day has gone by with none in, and still says none is scored', async () => {
            refiners({ results: false });
            mockToday = '2027-01-25';
            await open(MLP);

            const card = cardOf(NONE_YET);

            expect(card.querySelector('.model-stat-value').textContent).toBe('–');
            expect(details(card)).toEqual([]);
            expect(rowsOf(card)).toEqual([['Scored nights', 'none yet'], ['Each result comes in', '21 trading days later']]);
            expect(phoneLines()[0]).toBe(SCORED_LINE);
            expect(page()).not.toHaveTextContent(/comes in on/);
        });
    });

    describe('its Live version and Attempts cards', () => {
        it.each([MLP, GNN])('%s names the morning its live version ran, a monthly retrain, the months it trained on, and that it predicts every night', async (name) => {
            refiners();
            await open(name);

            const card = cardOf('Live version');

            expect(head(card)).toHaveTextContent(/^Live versionJun 2a monthly retrain$/);
            expect(card.querySelector('.model-stat-value').textContent).toBe('Jun 2');
            expect(details(card)).toEqual([['a monthly retrain', 'model-stat-detail']]);
            expect(rowsOf(card)).toEqual([['Trained on', 'Jan 2008 – Apr 2027'], ['Predicts', 'every night']]);
        });

        it.each([MLP, GNN])('%s counts its attempts, each of which went live, and says the morning the newest ran', async (name) => {
            refiners();
            await open(name);

            const card = cardOf('Attempts that went live');

            expect(head(card)).toHaveTextContent(/^Attempts that went live7 of 7one attempt on the first night of each month, and each one goes live$/);
            expect(card.querySelector('.model-stat-value').textContent).toBe('7 of 7');
            expect(details(card)).toEqual([[REFINER_ATTEMPTS_LINE, 'model-stat-detail']]);
            expect(rowsOf(card)).toEqual([['Newest attempt', 'Wed Jun 2, went live']]);
        });

        it('says each in its own words, never a daily model\'s: nothing beaten, and no attempt that took over', async () => {
            const said = () => [cardOf('Live version'), cardOf('Attempts that went live')].map((card) => card.textContent).join(' ');

            refiners();

            const view = await open(MLP);

            expect(said()).not.toMatch(/not yet beaten|took over|Last attempt/);

            view.unmount();
            refiners({ results: false });
            await open(MLP);

            expect(said()).not.toMatch(/not yet beaten|took over|Last attempt/);
        });

        it('says nothing of the newest attempt while the history is on its way, or where it could not be had', async () => {
            refiners({ history: new Promise(() => {}) });

            const view = await open(MLP);

            expect(rowsOf(cardOf('Attempts that went live'))).toEqual([]);
            expect(head(cardOf('Attempts that went live'))).toHaveTextContent(/^Attempts that went live7 of 7/);

            view.unmount();
            refiners({ history: null });
            await open(MLP);

            expect(rowsOf(cardOf('Attempts that went live'))).toEqual([]);
        });

        it('says nothing of how its live version came to be live for a kind the site has no words for', async () => {
            refiners({ listing: listingWith({ live: { ...refinerModelOf(MLP).live, kind: 'quarterly_refit' } }) });
            await open(MLP);

            expect(head(cardOf('Live version'))).toHaveTextContent(/^Live versionJun 2$/);
            expect(details(cardOf('Live version'))).toEqual([]);
        });
    });

    describe('on a phone', () => {
        const boxes = () => [...screen.getByRole('region', { name: 'Summary' }).querySelectorAll('.model-summary-boxes .stream-focus-figure')];
        const labelOf = (box) => box.querySelector('.stream-focus-figure-label');
        const valueOf = (box) => box.querySelector('.stream-focus-figure-value');
        const VALERO_NOTED = `${BOTH_NOTE} The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`;
        const WENT_NOTE = 'One attempt on the first night of each month, and each one goes live.';
        const TRAINED = ['Trained on', 'Jan 2008 – Apr 2027'];

        it('draws its three figures as boxes, in the cards\' order, each note saying what its figure is', async () => {
            refiners();
            await open(MLP);

            expect(phoneBoxes()).toEqual([['Up/down accuracy', '67.5%'], ['Live version', 'Jun 2'], ['Went live', '7 of 7']]);
            expect(boxes().map((box) => valueOf(box).textContent)).toEqual(textsOf('.model-summary-cards .model-stat-value'));
            expect(labelOf(boxes()[0]).querySelector('.stream-focus-long').textContent).toBe(SCORE);
            expect(labelOf(boxes()[2]).querySelector('.stream-focus-long').textContent).toBe('Attempts that went live');
            expect(boxes().map((box) => valueOf(box).className)).toEqual([
                'stream-focus-figure-value stream-focus-figure-good',
                'stream-focus-figure-value',
                'stream-focus-figure-value stream-focus-figure-total',
            ]);
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription(VALERO_NOTED);
            expect(labelOf(boxes()[1])).toHaveAccessibleDescription('A monthly retrain.');
            expect(labelOf(boxes()[2])).toHaveAccessibleDescription(WENT_NOTE);
        });

        it('says under them how its score stands against always up, what it is, the picked pick\'s rows, then the months it trained on', async () => {
            refiners();
            await open(MLP);

            expect(phoneLines()).toEqual([`${SCORE}: ${GAP}`, SCORED_LINE, ...VALERO_ROWS, TRAINED]);
            expect(document.querySelector('.model-summary-details .model-score-line')).toHaveClass('model-gap-better');

            await pick('Five refiners');

            expect(phoneLines()).toEqual([`${SCORE}: ${GAP}`, SCORED_LINE, ...FIVE_ROWS, TRAINED]);
            expect(phoneBoxes()).toEqual([['Up/down accuracy', '67.5%'], ['Live version', 'Jun 2'], ['Went live', '7 of 7']]);
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription(`${BOTH_NOTE} The rows under it are the five refiners’, over all 105 scored nights. ${WINDOWS}`);
        });

        it('gives the GNN\'s own score and Valero\'s rows', async () => {
            refiners();
            await open(GNN);

            expect(phoneBoxes()[0]).toEqual(['Up/down accuracy', '75.0%']);
            expect(boxes().map((box) => valueOf(box).textContent)).toEqual(textsOf('.model-summary-cards .model-stat-value'));
            expect(phoneLines()).toEqual([`${SCORE}: ▲ 40.0 pts better than always up, 35.0%`, SCORED_LINE, ...GNN_ROWS, TRAINED]);
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription(`${VALERO_NOTE} The rows under it are Valero’s, over all 105 scored nights. ${WINDOWS}`);
        });

        it('says before its first result when it comes in, then that none is scored yet and how long each takes', async () => {
            refiners({ results: false });
            await open(MLP);

            expect(phoneBoxes()).toEqual([['Up/down accuracy', '–'], ['Live version', 'Dec 22'], ['Went live', '1 of 1']]);
            expect(labelOf(boxes()[0]).querySelector('.stream-focus-long').textContent).toBe(NONE_YET);
            expect(valueOf(boxes()[0]).className).toBe('stream-focus-figure-value');
            expect(labelOf(boxes()[0])).toHaveAccessibleDescription(BOTH_NOTE);
            expect(labelOf(boxes()[1])).toHaveAccessibleDescription('Its first version.');
            expect(phoneLines()).toEqual([
                FIRST,
                SCORED_LINE,
                ['Scored nights', 'none yet'],
                ['Each result comes in', '21 trading days later'],
                ['Trained on', 'Jan 2008 – Nov 2026'],
            ]);
            expect(document.querySelector('.model-summary-details .model-score-line')).toHaveClass('model-gap-level');
        });

        it('colors a score worse than always up as worse, and one level with it as neither', async () => {
            const at = (acc) => heldWith({ score: { ...refinerModelOf(MLP).score, acc_up: acc } });

            refiners({ listing: at(0.62) });

            const view = await open(MLP);

            expect(valueOf(boxes()[0]).className).toBe('stream-focus-figure-value stream-focus-figure-bad');
            expect(phoneLines()[0]).toBe(`${SCORE}: ▼ 3.0 pts worse than always up, 65.0%`);

            view.unmount();
            refiners({ listing: at(0.6504) });
            await open(MLP);

            expect(valueOf(boxes()[0]).className).toBe('stream-focus-figure-value');
            expect(phoneLines()[0]).toBe(`${SCORE}: level with always up, 65.0%`);
        });

        it('says its score alone where the listing has no always up', async () => {
            refiners({ listing: heldWith({ baseline: null }) });
            await open(MLP);

            expect(phoneLines()).toEqual([`${SCORE}: 67.5%`, SCORED_LINE, ...VALERO_ROWS, TRAINED]);
            expect(valueOf(boxes()[0]).className).toBe('stream-focus-figure-value');
        });

        it('says nothing it trained on where the listing has no record of it, and no note for a live version it has no words for', async () => {
            refiners({ listing: listingWith({ live: { ...refinerModelOf(MLP).live, days: null, kind: 'quarterly_refit' } }) });
            await open(MLP);

            expect(phoneLines()).toEqual([`${SCORE}: ${GAP}`, SCORED_LINE, ...VALERO_ROWS]);
            expect(rowsOf(cardOf('Live version'))).toEqual([['Predicts', 'every night']]);
            expect(labelOf(boxes()[1])).not.toHaveClass('stream-focus-noted');
            expect(labelOf(boxes()[1])).not.toHaveAccessibleDescription();
        });

        it('draws a bar for each of the pick\'s figures while the summary is on its way', async () => {
            refiners({ summary: new Promise(() => {}) });
            await open(MLP);

            const lines = phoneLines();

            expect(lines.slice(0, 2)).toEqual([`${SCORE}: ${GAP}`, SCORED_LINE]);
            expect(lines.slice(2, 6)).toEqual(VALERO_ROWS.map(([name]) => [name, '']));
            expect(document.querySelectorAll('.model-summary-details .model-trained-value .graph-pending-bar')).toHaveLength(4);
            expect(lines[6]).toEqual(TRAINED);
        });
    });

    describe('its cards', () => {
        it('has its attempts by month, its track record, when its calls are made beside them, how it works and its foot, in that order', async () => {
            refiners();
            await open(MLP);

            const own = [...page().children].filter((part) => !part.matches('.model-back, .model-intro'));

            expect(MONTH_TITLE).toBe('Attempts by month');
            expect(own).toEqual([
                page().querySelector(':scope > .model-controls'),
                page().querySelector(':scope > .model-hold-line'),
                screen.getByRole('region', { name: 'Summary' }),
                screen.getByRole('region', { name: MONTH_TITLE }),
                screen.getByRole('region', { name: 'Track record' }),
                document.getElementById('calls').parentElement,
                screen.getByRole('region', { name: 'How it works' }),
                page().lastElementChild,
            ]);
            expect(own.every((part) => part.parentElement === page())).toBe(true);
            expect(page().lastElementChild.textContent).toBe(FOOT);
            expect(page().querySelector('.model-attempts, .model-month-attempts, .model-by-hold, .model-when, .model-rates, .model-against, .model-before, .model-intro-links, #model-states')).toBeNull();
        });

        it('closes with how it works, in five paragraphs for the MLP, then its foot', async () => {
            refiners();
            await open(MLP);

            expect(how()).toEqual([READS, PREDICTS, WITHOUT, GRADED, LIVE].map((text, at) => `${LEADS[at]} ${text}`));
            expect(textsOf('.model-how .model-how-text strong')).toEqual(LEADS);
            expect(page().lastElementChild.textContent).toBe(FOOT);
        });

        it('says how the GNN works in its own words where they differ: what it reads, what it predicts and how it\'s graded', async () => {
            refiners();
            await open(GNN);

            expect(how()).toEqual([GNN_READS, GNN_PREDICTS, WITHOUT, GNN_GRADED, LIVE].map((text, at) => `${LEADS[at]} ${text}`));
            expect(GNN_GRADED).toMatch(/^Once a sell day’s prices are in: the percent of calls that were right, averaged over the last 20 scored nights, beside always calling up\. For Valero, over every night so far: /);
            expect(page().lastElementChild.textContent).toBe(FOOT);
        });

        it('asks a signed-in reader\'s calls once, and shows them', async () => {
            signedIn.mockResolvedValue(true);
            loadCallPicks.mockResolvedValue(callPicksOf(MLP));
            refiners();
            await open(MLP);

            expect(loadCallPicks.mock.calls.map((call) => call[0])).toEqual([MLP]);
            expect(within(document.getElementById('calls')).getByRole('heading', { name: 'Its calls for Wed, Jun 23' })).toBeInTheDocument();
        });

        it('shows a reader signed out the way to sign in, and when the newest night\'s calls are bought and sold', async () => {
            refiners();
            await open(MLP);

            expect(within(document.getElementById('calls')).getByText('Sign in to see its calls')).toBeInTheDocument();
            expect(page()).toHaveTextContent(/Wed, Jun 23/);
            expect(loadCallPicks).not.toHaveBeenCalled();
        });

        it('lands once on its calls for a link to them, as /model\'s "See its calls ›" is, once they have drawn', async () => {
            const scrolled = [];

            Element.prototype.scrollIntoView = function scrollIntoView(options) {
                scrolled.push([this.id, options]);
            };
            window.history.replaceState(null, '', `/model/${MLP}#calls`);

            try {
                refiners();
                await open(MLP);

                expect(scrolled).toEqual([['calls', { block: 'start' }]]);
            } finally {
                delete Element.prototype.scrollIntoView;
                window.history.replaceState(null, '', '/');
            }
        });

        it('holds its calls back for a link to them until what is over them is in, so it lands where they end up', async () => {
            const scrolled = [];
            const track = deferred();

            Element.prototype.scrollIntoView = function scrollIntoView(options) {
                scrolled.push([this.id, options]);
            };
            window.history.replaceState(null, '', `/model/${MLP}#calls`);

            try {
                refiners({ track: track.promise });
                await open(MLP);

                expect(screen.getByRole('region', { name: MONTH_TITLE })).toBeInTheDocument();
                expect(document.getElementById('calls')).toBeNull();
                expect(scrolled).toEqual([]);

                await act(async () => track.resolve(refinerTrackOf(MLP)));

                expect(document.getElementById('calls')).not.toBeNull();
                expect(scrolled).toEqual([['calls', { block: 'start' }]]);
            } finally {
                delete Element.prototype.scrollIntoView;
                window.history.replaceState(null, '', '/');
            }
        });

        it('leaves the page where it is without a link to its calls', async () => {
            const scrolled = [];

            Element.prototype.scrollIntoView = function scrollIntoView(options) {
                scrolled.push([this.id, options]);
            };
            window.history.replaceState(null, '', `/model/${MLP}`);

            try {
                refiners();
                await open(MLP);

                expect(scrolled).toEqual([]);
            } finally {
                delete Element.prototype.scrollIntoView;
                window.history.replaceState(null, '', '/');
            }
        });

        it('draws each card\'s placeholder while its report is on its way, and says so to a screen reader', async () => {
            loadListing.mockResolvedValue(format16ListingOf());
            loadReport.mockReturnValue(new Promise(() => {}));
            loadSummary.mockReturnValue(new Promise(() => {}));
            mockToday = AFTER;

            await open(MLP);

            expect(screen.getAllByRole('status').map((line) => line.textContent)).toEqual(expect.arrayContaining(['Loading the track record…']));
            expect(page().querySelector('.model-how')).not.toBeNull();
        });

        it('says a report could not be loaded where it could not be had', async () => {
            refiners({ history: null, track: null });
            await open(MLP);

            expect(screen.getByText('The track record could not be loaded.')).toBeInTheDocument();
            expect(page().querySelector('.model-track')).toBeNull();
            expect(page().lastElementChild.textContent).toBe(FOOT);
        });
    });
});

describe('every other model\'s page beside the Refiner moves models, from format 16 (#376)', () => {
    //
    // a page's text, and the tag and classes of each of its parts, which ids
    // made afresh on each drawing are not
    //
    function drawn() {
        const page = document.querySelector('.model-page');
        const tag = page.querySelector('.model-heading .model-pill-task');

        return {
            text: page.textContent,
            shape: [...page.querySelectorAll('*')].map((each) => `${each.tagName}.${each.getAttribute('class') || ''}`),
            tag: tag ? tag.textContent : null,
        };
    }

    //
    // a page over `listing`, with each model's history and track record as
    // `historyFor` and `trackFor` give them, by its name
    //
    async function drawnOver(listing, name, historyFor, trackFor) {
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((asked, kind) => Promise.resolve(kind === 'history' ? historyFor(asked) : trackFor(asked)));

        const view = await open(name);
        const shown = drawn();

        view.unmount();

        return shown;
    }

    //
    // format 15's listing: format 14's, whose models format 15 left as they were
    //
    const format15 = () => ({ ...format14ListingOf(), format_version: 15 });

    it.each([
        ['a daily model\'s', 'tables-gnn', () => historyOf(), () => twinTrackOf()],
        ['tables-housing\'s', 'tables-housing', () => housingHistoryOf(), () => housingTrackOf()],
        ['an option pairs model\'s', 'tables-pairs-lstm', (name) => pairsHistoryOf(name), (name) => pairsTrackOf(name, 24)],
    ])('draws %s page as format 15\'s listing does, and asks for no summary and no calls', async (which, name, historyFor, trackFor) => {
        mockToday = '2027-02-22';

        const before = await drawnOver(format15(), name, historyFor, trackFor);
        const after = await drawnOver(format16ListingOf(), name, historyFor, trackFor);

        expect(after).toEqual(before);
        expect(loadSummary).not.toHaveBeenCalled();
        expect(loadCallPicks).not.toHaveBeenCalled();
    });

    it('draws the weather model\'s page as format 15\'s listing does, naming its task by neither the old name nor the new one, Alert counts, as it has no tag for it', async () => {
        loadSummary.mockImplementation(() => Promise.resolve(weatherSummaryOf()));

        const before = await drawnOver(format15(), 'linear-flood-alerts', () => weatherHistoryOf(), () => weatherTrackOf());
        const after = await drawnOver(format16ListingOf(), 'linear-flood-alerts', () => weatherHistoryOf(), () => weatherTrackOf());

        expect(before.tag).toBeNull();
        expect(after.tag).toBeNull();
        expect(after.text).toBe(before.text);
        expect(after.text).not.toMatch(/Weather alerts|Alert counts/);
        expect(after.shape).toEqual(before.shape);
        expect(loadSummary.mock.calls).toEqual([['linear-flood-alerts'], ['linear-flood-alerts']]);
        expect(loadCallPicks).not.toHaveBeenCalled();
    });
});

describe('a Refiner moves model\'s page, piece by piece (#376)', () => {
    const MLP = 'mlp-refinery-floods';
    const GNN = 'gnn-refinery-floods';
    const named = (rows) => rows.map((row) => [row.name, row.value]);
    const withLive = (change, name = MLP) => refinerModelOf(name, { live: { ...refinerModelOf(name).live, ...change } });

    describe('refinerPicks', () => {
        const BOTH = [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }];

        it('gives the summary\'s picks, in its order: the MLP\'s two, and the GNN\'s Valero, whatever the track record calls', () => {
            const summary = refinerSummaryOf(MLP);

            expect(refinerPicks(summary)).toEqual(BOTH);
            expect(refinerPicks({ ...summary, picks: summary.picks.slice().reverse() }).map((each) => each.id)).toEqual(['refiners5', 'VLO']);
            expect(refinerPicks(refinerSummaryOf(GNN))).toEqual([{ id: 'VLO', name: 'Valero' }]);
            expect(refinerPicks(summary, refinerTrackOf(GNN))).toBe(summary.picks);
            expect(refinerPicks(refinerSummaryOf(GNN), refinerTrackOf(MLP))).toEqual([{ id: 'VLO', name: 'Valero' }]);
        });

        it('gives the picks the track record calls where the summary lists none, named as the summary names them: the MLP\'s two, and the GNN\'s Valero', () => {
            [undefined, null, {}, { picks: null }, { picks: 'VLO' }, { picks: [] }].forEach((summary) => {
                expect(refinerPicks(summary, refinerTrackOf(MLP))).toEqual(BOTH);
                expect(refinerPicks(summary, refinerTrackOf(GNN))).toEqual([{ id: 'VLO', name: 'Valero' }]);
            });
            expect(refinerPicks(null, refinerTrackOf(MLP))).toEqual(refinerSummaryOf(MLP).picks);
            expect(refinerPicks(null, refinerTrackOf(GNN))).toEqual(refinerSummaryOf(GNN).picks);
        });

        it('counts a pick called on any night, in its columns\' order, Valero\'s first, and no pick it has no name for', () => {
            const call = { chance: 0.56, chance_none: 0.55, return: 0.01, went_up: true, right: true, leaned_up: true };

            expect(refinerPicks(null, [{ day: '2027-05-20', by_pick: { refiners5: call } }, { day: '2027-05-21', by_pick: { VLO: call } }])).toEqual(BOTH);
            expect(refinerPicks(null, [{ day: '2027-05-21', by_pick: { XOM: call } }])).toBe(VALERO_PICKS);
        });

        it('gives Valero while neither the summary nor the track record is in, where neither could be had, and where neither names a pick', () => {
            [undefined, null, {}, { picks: null }, { picks: 'VLO' }, { picks: [] }].forEach((summary) => {
                expect(refinerPicks(summary)).toBe(VALERO_PICKS);
                [undefined, null, [], refinerTrackOf(MLP, 0), trackOf()].forEach((track) => {
                    expect(refinerPicks(summary, track)).toBe(VALERO_PICKS);
                });
            });
            expect(VALERO_PICKS).toEqual([{ id: 'VLO', name: 'Valero' }]);
        });
    });

    describe('pickStats', () => {
        it('gives a pick\'s figures over every scored night, from the summary\'s averages, by its id', () => {
            const summary = refinerSummaryOf(MLP);

            expect(pickStats(summary, 'VLO')).toBe(summary.averages.picks.VLO);
            expect(pickStats(summary, 'refiners5')).toBe(summary.averages.picks.refiners5);
            expect(pickStats(summary, 'VLO')).toEqual(expect.objectContaining({ nights: 105, right: 0.571, always_up: 0.543, windows: 5 }));
        });

        it('is undefined while the summary is on its way, and null where it could not be had or has none for the pick', () => {
            expect(pickStats(undefined, 'VLO')).toBeUndefined();
            expect(pickStats(null, 'VLO')).toBeNull();
            expect(pickStats({}, 'VLO')).toBeNull();
            expect(pickStats({ averages: { picks: null } }, 'VLO')).toBeNull();
            expect(pickStats(refinerSummaryOf(GNN), 'refiners5')).toBeNull();
            expect(pickStats({ averages: { picks: { VLO: null } } }, 'VLO')).toBeNull();
        });
    });

    describe('refinerScoreOf', () => {
        const model = refinerModelOf(MLP);
        const held = model.holds['20d'];

        it('gives a format 16 listing\'s Up/down accuracy and always up\'s, and none on Loss or Up/down AUC', () => {
            expect(refinerScoreOf(model, 'acc_up')).toBe(0.675);
            expect(refinerScoreOf(model, 'acc_up', 'baseline')).toBe(0.65);
            ['loss', 'auc_up'].forEach((key) => {
                expect(refinerScoreOf(model, key)).toBeNull();
                expect(refinerScoreOf(model, key, 'baseline')).toBeNull();
            });
        });

        it('takes a score from its hold where the listing gives it there, and from the model where the hold gives none', () => {
            const both = {
                ...model,
                score: { ...model.score, loss: 0.671, auc_up: 0.583 },
                baseline: { ...model.baseline, loss: 0.688 },
                holds: { '20d': { ...held, score: { ...held.score, loss: 0.666 }, baseline: null } },
            };

            expect(refinerScoreOf(both, 'loss')).toBe(0.666);
            expect(refinerScoreOf(both, 'auc_up')).toBe(0.583);
            expect(refinerScoreOf(both, 'loss', 'baseline')).toBe(0.688);
            expect(refinerScoreOf(both, 'auc_up', 'baseline')).toBeNull();
            expect(refinerScoreOf(both, 'acc_up', 'baseline')).toBe(0.65);
        });

        it('takes the model\'s own where the listing gives it no hold, and none where neither gives one', () => {
            expect(refinerScoreOf({ ...model, holds: null }, 'acc_up')).toBe(0.675);
            expect(refinerScoreOf({ ...model, holds: null, score: null }, 'acc_up')).toBeNull();
        });
    });

    describe('refinerLiveFigure', () => {
        it('names the morning its live version ran, by its history, and how it came to be live', () => {
            expect(refinerLiveFigure(refinerModelOf(MLP), refinerHistoryOf(MLP))).toEqual({ value: 'Jun 2', detail: 'a monthly retrain' });
            expect(refinerLiveFigure(refinerModelOf(GNN), refinerHistoryOf(GNN))).toEqual({ value: 'Jun 2', detail: 'a monthly retrain' });
            expect(refinerLiveFigure(refinerModelOf(MLP, { results: false }), refinerHistoryOf(MLP, 1))).toEqual({ value: 'Dec 22', detail: 'its first version' });
        });

        it('takes the morning after its night without a history, and gives a dash for no night', () => {
            expect(refinerLiveFigure(refinerModelOf(MLP))).toEqual({ value: 'Jun 2', detail: 'a monthly retrain' });
            expect(refinerLiveFigure(refinerModelOf(MLP), null).value).toBe('Jun 2');
            expect(refinerLiveFigure(withLive({ since: null }))).toEqual({ value: '–', detail: 'a monthly retrain' });
        });

        it('names the date the listing says it went live, from format 19 on, whatever its history says, and as it did without one (#384)', () => {
            const late = { since: '2026-12-11', went_live_on: '2026-12-18', kind: 'first' };

            expect(refinerLiveFigure(withLive(late))).toEqual({ value: 'Dec 18', detail: 'its first version' });
            expect(refinerLiveFigure(withLive({ went_live_on: '2027-06-04' }), refinerHistoryOf(MLP))).toEqual({ value: 'Jun 4', detail: 'a monthly retrain' });
            expect(refinerLiveFigure(withLive({ ...late, went_live_on: null })).value).toBe('Dec 12');
            expect(refinerLiveFigure(withLive({ went_live_on: null }), refinerHistoryOf(MLP)).value).toBe('Jun 2');
        });

        it('says a retired model\'s, and one taken down, as every other page does', () => {
            const retired = refinerModelOf(MLP, { retired: '2027-07-01' });
            const down = refinerModelOf(MLP, { down: downModelOf().down });

            expect(refinerLiveFigure(retired, refinerHistoryOf(MLP))).toEqual(liveFigure(retired, refinerHistoryOf(MLP)));
            expect(refinerLiveFigure(retired, refinerHistoryOf(MLP)).value).toMatch(/^Retired /);
            expect(refinerLiveFigure(down)).toEqual(liveFigure(down));
        });
    });

    describe('refinerLiveRows', () => {
        it('says the months and years it trained on, back to 2008, and that it predicts every night', () => {
            expect(named(refinerLiveRows(refinerModelOf(MLP)))).toEqual([['Trained on', 'Jan 2008 – Apr 2027'], ['Predicts', 'every night']]);
            expect(named(refinerLiveRows(refinerModelOf(GNN)))).toEqual([['Trained on', 'Jan 2008 – Apr 2027'], ['Predicts', 'every night']]);
        });

        it('leaves out what it trained on where the listing has no record of it, and when it predicts once nothing does', () => {
            expect(named(refinerLiveRows(withLive({ days: null })))).toEqual([['Predicts', 'every night']]);
            expect(named(refinerLiveRows(refinerModelOf(MLP, { retired: '2027-07-01' }))).map(([name]) => name)).toEqual(['Trained on']);
            expect(named(refinerLiveRows(refinerModelOf(MLP, { down: downModelOf().down }))).map(([name]) => name)).toEqual(['Trained on']);
        });
    });

    describe('refinerAttemptRows', () => {
        it('says what became of the newest attempt, by the morning it ran', () => {
            expect(named(refinerAttemptRows(refinerHistoryOf(MLP)))).toEqual([['Newest attempt', 'Wed Jun 2, went live']]);
            expect(named(refinerAttemptRows(refinerHistoryOf(MLP, 1)))).toEqual([['Newest attempt', 'Tue Dec 22, went live']]);
            expect(named(refinerAttemptRows(refinerHistoryOf(GNN, 6)))).toEqual([['Newest attempt', 'Tue May 4, went live']]);
        });

        it('says one kept back, should one ever be, and the morning after its night where the history has no run of it', () => {
            const history = refinerHistoryOf(MLP);
            const last = history[history.length - 1];

            expect(named(refinerAttemptRows(history.slice(0, -1).concat([{ ...last, went_live: false }])))).toEqual([['Newest attempt', 'Wed Jun 2, kept back']]);
            expect(named(refinerAttemptRows(history.slice(0, -1).concat([{ ...last, tested: null }])))).toEqual([['Newest attempt', 'Wed Jun 2, went live']]);
        });

        it('has none without a history', () => {
            [undefined, null, []].forEach((history) => {
                expect(refinerAttemptRows(history)).toEqual([]);
            });
        });
    });

    describe('firstCallLine', () => {
        const unscored = refinerModelOf(MLP, { results: false });

        it('says the sell day of its first night\'s calls, until that day has gone by', () => {
            expect(firstCallLine(unscored, '2026-12-22')).toBe('Its first result comes in on Fri, Jan 22.');
            expect(firstCallLine(unscored, '2027-01-22')).toBe('Its first result comes in on Fri, Jan 22.');
            expect(firstCallLine(unscored, '2027-01-25')).toBe('');
        });

        it('counts from the first trading day on or after its start, or its live version\'s night where the listing gives no start', () => {
            expect(firstCallLine({ ...unscored, started: '2026-12-19' }, '2026-12-22')).toBe('Its first result comes in on Fri, Jan 22.');
            expect(firstCallLine({ ...unscored, started: null, live: { ...unscored.live, since: '2026-12-22' } }, '2026-12-22')).toBe('Its first result comes in on Mon, Jan 25.');
        });

        it('says nothing for a model with no night to count from', () => {
            expect(firstCallLine({ ...unscored, started: null, live: { ...unscored.live, since: null } }, '2026-12-22')).toBe('');
        });
    });

    describe('refinerHow', () => {
        it('says how the MLP works in five paragraphs, each after its words in bold', () => {
            expect(refinerHow(refinerModelOf(MLP))).toEqual(REFINER_HOW);
            expect(REFINER_HOW.map((each) => each.lead)).toEqual(['What it reads.', 'What it predicts.', 'Without the floods.', 'How it’s graded.', 'When it goes live.']);
        });

        it('says the GNN\'s own three where they differ, and the MLP\'s two where they don\'t', () => {
            const gnn = refinerHow(refinerModelOf(GNN));

            expect(gnn.map((each) => each.key)).toEqual(REFINER_HOW.map((each) => each.key));
            expect(gnn.map((each) => each.lead)).toEqual(REFINER_HOW.map((each) => each.lead));
            expect(gnn.map((each) => each.text)).toEqual([
                GNN_REFINER_HOW.reads,
                GNN_REFINER_HOW.predicts,
                REFINER_HOW[2].text,
                GNN_REFINER_HOW.graded,
                REFINER_HOW[4].text,
            ]);
            expect(Object.keys(GNN_REFINER_HOW)).toEqual(['reads', 'predicts', 'graded']);
        });

        it('says the MLP\'s for no model, or one of another type', () => {
            expect(refinerHow(null)).toEqual(REFINER_HOW);
            expect(refinerHow(undefined)).toEqual(REFINER_HOW);
            expect(refinerHow(refinerModelOf(MLP, { type: 'rnn' }))).toEqual(REFINER_HOW);
        });

        it('keeps its apostrophes curly, as its foot and its attempts\' line do, each in the issue\'s words', () => {
            const all = refinerHow(refinerModelOf(MLP)).concat(refinerHow(refinerModelOf(GNN))).map((each) => `${each.lead} ${each.text}`).join(' ');

            expect(all).not.toMatch(/'/);
            expect(REFINER_FOOT).toBe('The model’s guesses, not trading advice.');
            expect(REFINER_ATTEMPTS_LINE).toBe('one attempt on the first night of each month, and each one goes live');
        });
    });
});

describe('the Chip equipment moves model\'s page (#393)', () => {
    const NAME = 'formula-chip-equipment';

    //
    // its ten parts, each by its heading: its header by the model's name, its two
    // pickers by theirs, its cards by their region's, and its foot by its words
    //
    const CALL = 'Tonight’s call';
    const TRACK = 'Track record';
    const EACH = 'Each stock';
    const PAST = 'Before it started';
    const GRADED = 'How it’s graded';
    const FOOT = 'The model’s guesses, not trading advice.';
    const PARTS = [NAME, 'Score, Hold', CALL, 'Summary', TRACK, EACH, PAST, 'When', GRADED, FOOT];

    //
    // the page's eight views on format 20's two holds, each how many nights have a
    // 3-day result, the hold picked and how far that hold has come: waiting for its
    // first result, with results and none of them a buy call's, or with one of a buy
    // call's
    //
    const VIEWS = [
        [0, 3, 'waiting'],
        [0, 5, 'waiting'],
        [2, 3, 'no buy call'],
        [2, 5, 'waiting'],
        [12, 3, 'no buy call'],
        [12, 5, 'no buy call'],
        [87, 3, 'scored'],
        [87, 5, 'scored'],
    ];
    const viewsOf = (stage) => VIEWS.filter((view) => view[2] === stage);

    //
    // the words of its parts, by the hold they are of, 20 days from format 21 (#395)
    //
    const HOLD_LINES = {
        3: '3-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 3 trading days later, and their four gains averaged.',
        5: '5-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 5 trading days later, and their four gains averaged.',
        20: '20-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later, and their four gains averaged.',
    };
    const FIRST_RESULTS = {
        3: 'Its first result comes in on Mon, Jan 4, once the first night’s 3 trading days are over.',
        5: 'Its first result comes in on Wed, Jan 6, once the first night’s 5 trading days are over.',
        20: 'Its first result comes in on Thu, Jan 28, once the first night’s 20 trading days are over.',
    };
    const TRACK_LINES = {
        3: 'What the four made over 3 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.',
        5: 'What the four made over 5 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.',
        20: 'What the four made over 20 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.',
    };
    const NEWEST_NIGHTS = {
        3: 'Night of Mon, May 3: no buy call. The four lost 0.3% over 3 days.',
        5: 'Night of Thu, Apr 29: no buy call. The four lost 0.2% over 5 days.',
        20: 'Night of Thu, Apr 8: no buy call. The four made +7.5% over 20 days.',
    };
    const EACH_LINES = {
        3: 'Average gain over 3 days, on the buy calls and on every night.',
        5: 'Average gain over 5 days, on the buy calls and on every night.',
        20: 'Average gain over 20 days, on the buy calls and on every night.',
    };
    const PAST_LINES = {
        3: '2016 to 2026: 294 separate trades, +0.88% each after costs, 60% made money. Buying every morning: +0.34%, 55%.',
        5: '2016 to 2026: 203 separate trades, +1.13% each after costs, 60% made money. Buying every morning: +0.62%, 58%.',
        20: '2016 to 2026: 74 separate trades, +5.55% each after costs, 66% made money. Buying every morning: +2.73%, 62%.',
    };
    const BUY_CALLS = {
        3: ['Buy calls', '18 of 87 nights', '5 separate trades'],
        5: ['Buy calls', '18 of 85 nights', '5 separate trades'],
        20: ['Buy calls', '14 of 70 nights', '2 separate trades'],
    };
    const TRADES_NOTES = {
        3: 'Nights next to each other share most of their 3 days. A trade counts as separate when it’s bought after the last one counted was sold.',
        5: 'Nights next to each other share most of their 5 days. A trade counts as separate when it’s bought after the last one counted was sold.',
        20: 'Nights next to each other share most of their 20 days. A trade counts as separate when it’s bought after the last one counted was sold.',
    };

    //
    // what each score's name says of it, and the lines of its cards that are the
    // same on every hold
    //
    const SCORE_NOTES = {
        call_gain: 'The four’s average gain on the nights with a buy call, over every scored night since it started. Higher is better. It’s set beside buying the four every night.',
        call_wins: 'The share of the nights with a buy call on which the four, averaged, made money, over every scored night since it started. Higher is better. It’s set beside buying the four every night.',
    };
    const NO_CALL = 'No buy call scored yet';
    const FORMULA = 'a formula: it never trains';

    //
    // how it's graded, each paragraph after its words in bold, in words that are
    // true of any number of holds (#395)
    //
    const LEADS = ['What counts.', 'Why more than one hold.', 'Why it never trains.'];
    const GRADED_LINES = [
        'What counts. Every night is scored on each sell day, with a buy call or without one: the four’s average gain on the nights with a call, and how many of those made money, each beside every night’s. Both count every night since it started, because buy calls can be few and far between. Nights next to each other share most of their days, so it also counts the separate trades.',
        'Why more than one hold. A call says when to buy, not when to sell, so each one is scored on more than one sell day. The longer the hold, the fewer separate trades it has, and the longer it takes to judge. So 3 days comes first.',
        'Why it never trains. It’s a formula: nothing in it is learned from data. A change to it would be a new model with its own name.',
    ];

    //
    // tonight's call as a signed-in reader reads it, by how many nights have a
    // 3-day result; what one signed out reads in its place, a title and the line
    // under it; and the days its When card has then: the night of the call, the
    // day it's bought, and the day it's sold on each hold
    //
    const CALLS = {
        0: 'No buy call for Tue, Dec 29.',
        2: 'No buy call for Wed, Jan 6.',
        12: 'No buy call for Thu, Jan 21.',
        87: 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days) or Mon, May 17 (5 days).',
    };
    const SIGN_IN = ['Sign in to see tonight’s call', 'Its newest call is for signed-in readers. Sign in or Sign up.'].join('');
    const DAYS = {
        0: ['Mon, Dec 28', 'Tue, Dec 29', 'Mon, Jan 4', 'Wed, Jan 6'],
        2: ['Tue, Jan 5', 'Wed, Jan 6', 'Mon, Jan 11', 'Wed, Jan 13'],
        12: ['Wed, Jan 20', 'Thu, Jan 21', 'Tue, Jan 26', 'Thu, Jan 28'],
        87: ['Fri, May 7', 'Mon, May 10', 'Thu, May 13', 'Mon, May 17'],
    };
    //
    // the calls up to the night of Mon, May 3, for a model that has said nothing on
    // the four nights since, and what the page says of the newest of them, that
    // night's, which is no buy call
    //
    const olderCalls = () => chipPicksOf().filter((row) => row.day <= '2027-05-03');
    const OLDER_CALL = 'No buy call for Tue, May 4.';
    const OLDER_DAYS = ['Mon, May 3', 'Tue, May 4', 'Fri, May 7', 'Tue, May 11'];

    //
    // what the page is given with 0, 2, 12 or 87 `nights` of 3-day results: New
    // York's today, format 20's listing, its track record and its summary, and a
    // reader signed out, or with `reader` signed in, for whom the api has its calls
    // -- or what a case gives in their place, any of them a promise it holds back.
    // With `format` 21, that format's listing and reports, which have the 20-day
    // hold and its call options (#395)
    //
    function chips({ nights = 87, format = 20, listing, track, summary, reader = false, calls } = {}) {
        const given = (value, usual) => Promise.resolve(value === undefined ? usual({ nights: nights, format: format }) : value);

        mockToday = chipToday(nights);
        loadListing.mockImplementation(() => given(listing, format === 21 ? format21ListingOf : format20ListingOf));
        loadReport.mockImplementation((name, kind) => (kind === 'history' ? Promise.resolve(chipHistoryOf()) : given(track, chipTrackOf)));
        loadSummary.mockImplementation(() => given(summary, chipSummaryOf));
        signedIn.mockImplementation(() => Promise.resolve(reader));
        loadChipPicks.mockImplementation(() => given(calls, chipPicksOf));
    }

    //
    // `holds`, a model's or its summary's by their keys, each with what `held` has
    // for it in place of its own
    //
    const heldAs = (holds, held) => Object.fromEntries(Object.entries(holds).map(([key, on]) => [key, { ...on, ...held[key] }]));

    //
    // format 20's listing, or with `format` 21 that format's (#395), with the model
    // as `overrides` make it, and each of its holds as `held` does
    //
    function listingWith({ held = {}, format = 20, ...overrides }) {
        const listing = format === 21 ? format21ListingOf() : format20ListingOf();

        return {
            ...listing,
            models: listing.models.map((model) => (model.name === NAME ? { ...model, holds: heldAs(model.holds, held), ...overrides } : model)),
        };
    }

    //
    // its summary with the averages of each hold as `held` makes them
    //
    function summaryWith(held) {
        const summary = chipSummaryOf();

        return { ...summary, averages: { ...summary.averages, holds: heldAs(summary.averages.holds, held) } };
    }

    //
    // the page at its own address with the site's store behind it, which keeps the
    // score picked for each task and the hold -- see redux/container/model.jsx --
    // so picking either on the page switches it. The store starts on `hold`, as
    // another model's page left it, or cold
    //
    async function openWithStore({ hold } = {}) {
        const store = createStore(combineReducers({ model: modelReducer }));

        if (hold) {
            store.dispatch(setModelHold(hold));
        }

        await act(async () => {
            render(
                <Provider store={store}>
                    <MemoryRouter initialEntries={[`/model/${NAME}`]}>
                        <Routes>
                            <Route path='/model/:model' element={<ModelPageState />} />
                        </Routes>
                    </MemoryRouter>
                </Provider>
            );
        });

        return store;
    }

    async function choose(picker, label) {
        await userEvent.click(within(screen.getByRole('group', { name: picker })).getByRole('button', { name: label }));
    }

    //
    // the page's parts from the top down, but for the way back over them, the
    // hold's line, which is its pickers', and what only a screen reader is told;
    // what each is headed; and the one with a heading
    //
    const page = () => document.querySelector('.model-page');
    const own = () => [...page().children].filter((part) => !part.matches('.model-back, .model-hold-line, .visually-hidden'));
    const headingOf = (part) => {
        if (part.matches('.model-controls')) {
            return within(part).getAllByRole('group').map((group) => group.getAttribute('aria-label')).join(', ');
        }

        return part.matches('.model-summary') ? part.getAttribute('aria-label') : (part.querySelector('h4, h5, .model-stat-label') || part).textContent;
    };
    const parts = () => own().map(headingOf);
    const partOf = (heading) => own().find((part) => headingOf(part) === heading);

    const holdLine = () => document.querySelector('.model-page > .model-hold-line').textContent;
    const underTitle = (heading) => textsOf('.model-card-sub', partOf(heading));
    const legendOf = (heading) => textsOf('.model-legend li:not(.model-legend-note)', partOf(heading));
    const nightLine = () => within(partOf(TRACK)).getByText(/^Night of /).textContent;
    const labels = () => textsOf('.model-summary-cards .model-stat-label');
    const lines = (label) => textsOf('.model-stat-head > *', cardOf(label));
    const boxes = () => [...document.querySelectorAll('.model-summary-boxes .stream-focus-figure')];
    const nameIn = (box) => box.querySelector('.stream-focus-figure-label');
    const valueIn = (box) => box.querySelector('.stream-focus-figure-value');
    const callText = () => partOf(CALL).textContent;
    const whenText = () => partOf('When').textContent;

    //
    // its When card's words with `days` in them, as they are read: each day's name,
    // the day, and what happens on it. A fifth day is the 20-day hold's (#395)
    //
    const whenOn = ([made, buy, three, five, twenty]) => [
        'When',
        'Call', made, 'made that night',
        'Buy day', buy, 'a buy call buys at the 9:40 AM ask',
        'Sell day, 3-day hold', three, 'sold at the 3:40 PM bid, and scored that night',
        'Sell day, 5-day hold', five, 'sold at the 3:40 PM bid, and scored that night',
        ...(twenty ? ['Sell day, 20-day hold', twenty, 'sold at the 3:40 PM bid, and scored that night'] : []),
    ].join('');

    describe('its ten parts', () => {
        it.each(VIEWS.flatMap((view) => [[...view, 'out'], [...view, 'in']]))(
            'are in order after %i nights on the %i-day hold (%s), signed %s, with Each stock left out while the hold waits for its first result',
            async (nights, hold, stage, signed) => {
                chips({ nights: nights, reader: signed === 'in' });
                await open(NAME, { hold: hold });

                expect(parts()).toEqual(PARTS.filter((part) => part !== EACH || stage !== 'waiting'));
            },
        );

        it.each(viewsOf('waiting'))('say when the first result comes in, in place of the track record\'s chart and numbers, after %i nights on the %i-day hold, over the test on past years', async (nights, hold) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(partOf(TRACK).textContent).toBe(`${TRACK}${FIRST_RESULTS[hold]}`);
            expect(within(partOf(TRACK)).queryByRole('img')).toBeNull();
            expect(partOf(EACH)).toBeUndefined();
            expect(partOf(PAST)).toHaveTextContent(PAST_LINES[hold]);
        });

        it.each(viewsOf('no buy call'))('have every night to show and no buy call yet after %i nights on the %i-day hold', async (nights, hold) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
            expect(within(partOf(TRACK)).getByRole('img')).toBeInTheDocument();
            expect(legendOf(TRACK)).toEqual(['No buy call', 'Not in yet']);
            expect(nightLine()).toMatch(new RegExp(`: no buy call\\. The four (made|lost) \\S+% over ${hold} days\\.$`));
            expect(underTitle(EACH)).toEqual([`Average gain over ${hold} days, on every night.`]);
            expect(legendOf(EACH)).toEqual(['On every night']);
            expect(partOf(PAST)).toHaveTextContent(PAST_LINES[hold]);
        });

        it.each(viewsOf('scored'))('are of the hold picked once a buy call has a result, after %i nights on the %i-day hold', async (nights, hold) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
            expect(legendOf(TRACK)).toEqual(['Buy call', 'No buy call', 'Not in yet']);
            expect(nightLine()).toBe(NEWEST_NIGHTS[hold]);
            expect(underTitle(EACH)).toEqual([EACH_LINES[hold]]);
            expect(legendOf(EACH)).toEqual(['On the buy calls', 'On every night']);
            expect(partOf(PAST)).toHaveTextContent(PAST_LINES[hold]);
        });

        it('are at each hold\'s own stage, as when a buy call has its 3-day result and not yet its 5-day one', async () => {
            const none = { call_gain: null, call_wins: null };

            chips({
                listing: listingWith({ held: { '5d': { score: none } } }),
                summary: summaryWith({ '5d': { call_nights: 0, trades: 0, score: none } }),
            });
            await openWithStore();

            expect(lines('Gain per buy call, 3-day hold')[1]).toBe('+0.98%');
            expect(lines('Buy calls')).toEqual(BUY_CALLS[3]);
            expect(underTitle(EACH)).toEqual([EACH_LINES[3]]);

            await choose('Hold', '5 days');

            expect(lines('Gain per buy call, 5-day hold')).toEqual(['Gain per buy call, 5-day hold', '–', NO_CALL, SCORED_LINE]);
            expect(lines('Buy calls')).toEqual(['Buy calls', '0 of 85 nights']);
            expect(underTitle(EACH)).toEqual(['Average gain over 5 days, on every night.']);
        });

        it.each([
            [3, '2027-01-04', '2027-01-05'],
            [5, '2027-01-06', '2027-01-07'],
        ])('name the day of the first result on the %i-day hold through that day, %s, and none once it has gone by with nothing in', async (hold, due, late) => {
            chips({ nights: 0 });
            mockToday = due;

            const view = await open(NAME, { hold: hold });

            expect(partOf(TRACK).textContent).toBe(`${TRACK}${FIRST_RESULTS[hold]}`);
            expect(labels()[0]).toBe('Gain per buy call, no scored nights yet');
            expect(lines(labels()[0])).toHaveLength(4);

            view.unmount();
            mockToday = late;
            await open(NAME, { hold: hold });

            expect(partOf(TRACK).textContent).toBe(`${TRACK}No nights scored yet.`);
            expect(lines(labels()[0])).toEqual(['Gain per buy call, no scored nights yet', '–', SCORED_LINE]);
            expect(textsOf('.model-summary-details > *')).toEqual([SCORED_LINE, expect.stringContaining(FORMULA)]);
            expect(page()).not.toHaveTextContent(/comes in on/);
        });

        it('close with how it\'s graded, in three paragraphs that each start in bold, and its foot', async () => {
            chips();
            await open(NAME);

            expect(textsOf('.model-how-text', partOf(GRADED))).toEqual(GRADED_LINES);
            expect(textsOf('.model-how-text strong', partOf(GRADED))).toEqual(LEADS);
            expect(page().lastElementChild.textContent).toBe(FOOT);
            expect(REFINER_FOOT).toBe(FOOT);
        });

        it.each([[87, 3], [0, 5]])('fold where they are the track record, each stock, the test on past years or how it\'s graded, each on its own, after %i nights on the %i-day hold', async (nights, hold) => {
            chips({ nights: nights, reader: true });
            await open(NAME, { hold: hold });

            const before = parts();
            const folding = [TRACK, EACH, PAST, GRADED].filter((heading) => before.includes(heading));
            const headed = (selector) => own().filter((part) => part.querySelector(selector)).map(headingOf);

            expect(headed('.model-fold')).toEqual(folding);

            for (const heading of folding) {
                expect(partOf(heading).textContent).not.toBe(heading);

                await userEvent.click(within(partOf(heading)).getByRole('button', { name: heading }));

                expect(partOf(heading).textContent).toBe(heading);
                expect(headed('.model-fold[aria-expanded="false"]')).toEqual(folding.slice(0, folding.indexOf(heading) + 1));
            }

            expect(parts()).toEqual(before);
        });
    });

    describe('its header', () => {
        it.each([
            [0, 'New'],
            [2, 'New · day 2 of 20'],
            [12, 'New · day 12 of 20'],
            [87, 'Live'],
        ])('has its name, how far it has come by its 3-day results, its type and category, its description and no bell, after %i nights: %s', async (nights, status) => {
            chips({ nights: nights, reader: true });
            await open(NAME, { hold: 5 });

            expect(textsOf('.model-heading > *')).toEqual([NAME, status, 'Formula', 'Finance']);
            expect(textsOf('.model-intro > :not(.model-heading)')).toEqual([chipModelOf({ nights: nights }).description]);
            expect(page().querySelector('a[href$="/alarm"]')).toBeNull();
        });
    });

    describe('its pickers', () => {
        it('offer its two scores and its two holds, the first of each picked, with a note on what a hold is', async () => {
            chips();
            await open(NAME);

            expect(choices('Score')).toEqual(['Gain per buy call', 'Buy calls that made money']);
            expect(picked('Score')).toEqual(['Gain per buy call']);
            expect(choices('Hold')).toEqual(['3 days', '5 days']);
            expect(picked('Hold')).toEqual(['3 days']);
            expect(holdLine()).toBe(HOLD_LINES[3]);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How long the four are held before they’re sold.');
        });

        it.each([0, 2, 12, 87])('gray out neither hold and neither score after %i nights', async (nights) => {
            chips({ nights: nights });
            await open(NAME, { hold: 5 });

            expect(grayed('Hold')).toEqual([]);
            expect(grayed('Score')).toEqual([]);
            expect(picked('Hold')).toEqual(['5 days']);
            expect(holdLine()).toBe(HOLD_LINES[5]);
        });

        it('open on 5 days where another model\'s page was left on it, and on 3 for every hold it doesn\'t have', async () => {
            chips();

            for (const [hold, opened] of [[5, 5], [3, 3], [1, 3], [20, 3], [30, 3], ['combined', 3], ['3m', 3], ['15m', 3]]) {
                const view = await open(NAME, { hold: hold });

                expect([hold, picked('Hold'), holdLine()]).toEqual([hold, [`${opened} days`], HOLD_LINES[opened]]);
                view.unmount();
            }
        });

        it('share the hold with the site\'s other pages: 5 days as a stock model\'s left it, then 3 once it is picked here', async () => {
            chips();

            const store = await openWithStore({ hold: 5 });

            expect(picked('Hold')).toEqual(['5 days']);

            await choose('Hold', '3 days');

            expect(picked('Hold')).toEqual(['3 days']);
            expect(store.getState().model.hold).toBe(3);

            await act(async () => store.dispatch(setModelHold(20)));

            expect(picked('Hold')).toEqual(['3 days']);
            expect(holdLine()).toBe(HOLD_LINES[3]);
        });

        it('open on the score kept for its task, and on its first where that is neither of its own', async () => {
            chips();

            for (const [kept, opened] of [['call_wins', 'Buy calls that made money'], ['call_gain', 'Gain per buy call'], ['loss', 'Gain per buy call'], ['top10_gain', 'Gain per buy call']]) {
                const view = await open(NAME, { scores: { 'chip-moves': kept } });

                expect([kept, picked('Score'), labels()[0]]).toEqual([kept, [opened], `${opened}, 3-day hold`]);
                view.unmount();
            }
        });

        it('hand up a score by its task\'s id, and a hold in trading days', async () => {
            const onScore = jest.fn();
            const onHold = jest.fn();

            chips();

            const view = await open(NAME, { onScore: onScore, onHold: onHold });

            await choose('Score', 'Buy calls that made money');
            await choose('Hold', '5 days');

            view.unmount();
            await open(NAME, { hold: 5, onScore: onScore, onHold: onHold });
            await choose('Hold', '3 days');

            expect(onScore.mock.calls).toEqual([['chip-moves', 'call_wins']]);
            expect(onHold.mock.calls).toEqual([[5], [3]]);
        });

        it('are the same where the listing doesn\'t name its task', async () => {
            const listing = format20ListingOf();

            chips({ listing: { ...listing, tasks: listing.tasks.filter((task) => task.id !== 'chip-moves') } });
            await open(NAME);

            expect(choices('Score')).toEqual(['Gain per buy call', 'Buy calls that made money']);
            expect(choices('Hold')).toEqual(['3 days', '5 days']);
            expect(holdLine()).toBe(HOLD_LINES[3]);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How long the four are held before they’re sold.');
            expect(parts()).toEqual(PARTS);
        });

        it('switch every part of the hold to the one picked, and leave tonight\'s call and when it\'s bought and sold as they are', async () => {
            chips({ reader: true });
            await openWithStore();

            for (const hold of [3, 5, 3]) {
                await choose('Hold', `${hold} days`);

                expect(picked('Hold')).toEqual([`${hold} days`]);
                expect(holdLine()).toBe(HOLD_LINES[hold]);
                expect(labels()).toEqual([`Gain per buy call, ${hold}-day hold`, 'Live version', 'Buy calls']);
                expect(lines('Buy calls')).toEqual(BUY_CALLS[hold]);
                expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
                expect(nightLine()).toBe(NEWEST_NIGHTS[hold]);
                expect(underTitle(EACH)).toEqual([EACH_LINES[hold]]);
                expect(partOf(PAST)).toHaveTextContent(PAST_LINES[hold]);
                expect(callText()).toBe(`${CALL}${CALLS[87]}`);
                expect(whenText()).toBe(whenOn(DAYS[87]));
                expect(parts()).toEqual(PARTS);
            }
        });

        it('switch the score\'s card to the score picked, and no other part', async () => {
            chips();
            await openWithStore();

            const others = () => own().filter((part) => !part.matches('.model-controls, .model-summary')).map((part) => part.textContent);
            const before = others();

            await choose('Score', 'Buy calls that made money');

            expect(picked('Score')).toEqual(['Buy calls that made money']);
            expect(labels()).toEqual(['Buy calls that made money, 3-day hold', 'Live version', 'Buy calls']);
            expect(lines('Buy calls')).toEqual(BUY_CALLS[3]);
            expect(others()).toEqual(before);
        });

        it('keep the night a reader picked in the track record as the hold changes', async () => {
            chips();
            await openWithStore();
            await userEvent.click(within(partOf(TRACK)).getByRole('button', { name: '‹ Night before' }));

            expect(nightLine()).toMatch(/^Night of Fri, Apr 30: no buy call\. The four lost \S+% over 3 days\.$/);

            await choose('Hold', '5 days');

            expect(nightLine()).toBe('Night of Fri, Apr 30: no buy call. Its 5 days end on Mon, May 10, and it’s scored that night.');
        });
    });

    describe('its three cards', () => {
        it.each([
            ['call_gain', 0, 3, 'Gain per buy call, no scored nights yet', '–', 'Its first result comes in on Mon, Jan 4.'],
            ['call_gain', 0, 5, 'Gain per buy call, no scored nights yet', '–', 'Its first result comes in on Wed, Jan 6.'],
            ['call_gain', 2, 3, 'Gain per buy call, 3-day hold', '–', NO_CALL],
            ['call_gain', 2, 5, 'Gain per buy call, no scored nights yet', '–', 'Its first result comes in on Wed, Jan 6.'],
            ['call_gain', 12, 3, 'Gain per buy call, 3-day hold', '–', NO_CALL],
            ['call_gain', 12, 5, 'Gain per buy call, 5-day hold', '–', NO_CALL],
            ['call_gain', 87, 3, 'Gain per buy call, 3-day hold', '+0.98%', '▲ 0.48 pts better than every night, +0.50%'],
            ['call_gain', 87, 5, 'Gain per buy call, 5-day hold', '+1.35%', '▲ 0.62 pts better than every night, +0.73%'],
            ['call_wins', 0, 3, 'Buy calls that made money, no scored nights yet', '–', 'Its first result comes in on Mon, Jan 4.'],
            ['call_wins', 0, 5, 'Buy calls that made money, no scored nights yet', '–', 'Its first result comes in on Wed, Jan 6.'],
            ['call_wins', 2, 3, 'Buy calls that made money, 3-day hold', '–', NO_CALL],
            ['call_wins', 2, 5, 'Buy calls that made money, no scored nights yet', '–', 'Its first result comes in on Wed, Jan 6.'],
            ['call_wins', 12, 3, 'Buy calls that made money, 3-day hold', '–', NO_CALL],
            ['call_wins', 12, 5, 'Buy calls that made money, 5-day hold', '–', NO_CALL],
            ['call_wins', 87, 3, 'Buy calls that made money, 3-day hold', '66.7%', '▲ 4.6 pts better than every night, 62.1%'],
            ['call_wins', 87, 5, 'Buy calls that made money, 5-day hold', '61.1%', '▲ 4.6 pts better than every night, 56.5%'],
        ])('start with its score, %s, after %i nights on the %i-day hold: %s, %s, %s', async (score, nights, hold, label, figure, line) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold, scores: { 'chip-moves': score } });

            expect(labels()).toEqual([label, 'Live version', 'Buy calls']);
            expect(lines(label)).toEqual([label, figure, line, SCORED_LINE]);
            expect(within(cardOf(label)).getByText(label)).toHaveAccessibleDescription(SCORE_NOTES[score]);
        });

        it.each([
            [0, 3, ['–']],
            [0, 5, ['–']],
            [2, 3, ['0 of 2 nights']],
            [2, 5, ['–']],
            [12, 3, ['0 of 12 nights']],
            [12, 5, ['0 of 10 nights']],
            [87, 3, ['18 of 87 nights', '5 separate trades']],
            [87, 5, ['18 of 85 nights', '5 separate trades']],
        ])('go on to the day it went live, not its first night, and its buy calls, after %i nights on the %i-day hold: %j', async (nights, hold, counted) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(lines('Live version')).toEqual(['Live version', 'Dec 29', FORMULA]);
            expect(lines('Buy calls')).toEqual(['Buy calls', ...counted]);
        });

        it.each([3, 5])('say which trades are separate on the %i-day hold, from the count\'s name, or on a phone from its box\'s', async (hold) => {
            chips();
            await open(NAME, { hold: hold });

            expect(within(cardOf('Buy calls')).getByText('5 separate trades')).toHaveAccessibleDescription(TRADES_NOTES[hold]);
            expect(nameIn(boxes()[2])).toHaveAccessibleDescription(TRADES_NOTES[hold]);
        });

        it('say one night and one separate trade', async () => {
            chips({ summary: summaryWith({ '3d': { days: 1, call_nights: 1, trades: 1 } }) });
            await open(NAME);

            expect(lines('Buy calls')).toEqual(['Buy calls', '1 of 1 night', '1 separate trade']);
        });

        it.each([
            ['call_gain', 0.0027, '+0.27%', '▼ 0.23 pts worse than every night, +0.50%', 'worse', 'bad'],
            ['call_gain', -0.0031, '−0.31%', '▼ 0.81 pts worse than every night, +0.50%', 'worse', 'bad'],
            ['call_wins', 0.5, '50.0%', '▼ 12.1 pts worse than every night, 62.1%', 'worse', 'bad'],
            ['call_gain', 0.0098, '+0.98%', '▲ 0.48 pts better than every night, +0.50%', 'better', 'good'],
        ])('color its score by how it stands against every night: %s of %d, %s, %s', async (key, value, figure, line, stands, tone) => {
            const score = { call_gain: 0.0098, call_wins: 0.6667, [key]: value };

            chips({ listing: listingWith({ score: score, held: { '3d': { score: score } } }) });
            await open(NAME, { scores: { 'chip-moves': key } });

            expect(lines(labels()[0])).toEqual([labels()[0], figure, line, SCORED_LINE]);
            expect(cardOf(labels()[0]).querySelector('.model-stat-detail')).toHaveClass(`model-gap-${stands}`);
            expect(valueIn(boxes()[0])).toHaveClass(`stream-focus-figure-${tone}`);
        });

        it('say its score is level with every night, in neither color', async () => {
            const score = { call_gain: 0.005, call_wins: 0.6207 };

            chips({ listing: listingWith({ score: score, held: { '3d': { score: score } } }) });
            await open(NAME);

            const [label] = labels();

            expect(lines(label)).toEqual([label, '+0.50%', 'level with every night, +0.50%', SCORED_LINE]);
            expect(cardOf(label).querySelector('.model-stat-detail')).toHaveClass('model-gap-level');
            expect(boxes()[0].querySelector('.stream-focus-figure-good, .stream-focus-figure-bad')).toBeNull();
        });

        it('say its score alone where the listing has nothing to set it beside', async () => {
            chips({ listing: listingWith({ baseline: null, held: { '3d': { baseline: null } } }) });
            await open(NAME);

            const [label] = labels();

            expect(lines(label)).toEqual([label, '+0.98%', SCORED_LINE]);
            expect(document.querySelector('.model-summary')).not.toHaveTextContent(/every night/);
            expect(textsOf('.model-summary-details > *')[0]).toContain('+0.98%');
        });

        it.each([
            [0, 3, '–', '–', 'Its first result comes in on Mon, Jan 4.', []],
            [0, 5, '–', '–', 'Its first result comes in on Wed, Jan 6.', []],
            [2, 3, '–', '0 of 2', NO_CALL, []],
            [2, 5, '–', '–', 'Its first result comes in on Wed, Jan 6.', []],
            [12, 3, '–', '0 of 12', NO_CALL, []],
            [12, 5, '–', '0 of 10', NO_CALL, []],
            [87, 3, '+0.98%', '18 of 87', '▲ 0.48 pts better than every night, +0.50%', ['5 separate trades']],
            [87, 5, '+1.35%', '18 of 85', '▲ 0.62 pts better than every night, +0.73%', ['5 separate trades']],
        ])('are three boxes over their other lines on a phone, after %i nights on the %i-day hold: %s and %s', async (nights, hold, figure, counted, line, trades) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(phoneBoxes()).toEqual([
                [expect.stringMatching(/^Gain per buy call/), figure],
                ['Live version', 'Dec 29'],
                ['Buy calls', counted],
            ]);
            expect(nameIn(boxes()[0])).toHaveAccessibleDescription(SCORE_NOTES.call_gain);
            expect(textsOf('.model-summary-details > *')).toEqual([line, SCORED_LINE, FORMULA, ...trades].map((words) => expect.stringContaining(words)));
        });

        it('hold a bar for the count of its buy calls while the summary is on its way, and a dash where it could not be had', async () => {
            chips({ summary: new Promise(() => {}) });

            const view = await open(NAME);

            expect(lines('Gain per buy call, 3-day hold')).toEqual(['Gain per buy call, 3-day hold', '+0.98%', '▲ 0.48 pts better than every night, +0.50%', SCORED_LINE]);
            expect(lines('Buy calls')).toEqual(['Buy calls', '']);
            expect(cardOf('Buy calls').querySelectorAll('.model-stat-value .graph-pending-bar')).toHaveLength(1);
            expect(valueIn(boxes()[2]).querySelectorAll('.graph-pending-bar')).toHaveLength(1);

            view.unmount();
            chips({ summary: null });
            await open(NAME);

            expect(lines('Buy calls')).toEqual(['Buy calls', '–']);
            expect(phoneBoxes()[2]).toEqual(['Buy calls', '–']);
            expect(document.querySelector('.model-summary .graph-pending-bar')).toBeNull();
        });
    });

    describe('tonight\'s call, and when it\'s bought and sold', () => {
        it.each(VIEWS)('are the newest night\'s for a reader signed in, the same on either hold, after %i nights on the %i-day one', async (nights, hold) => {
            chips({ nights: nights, reader: true });
            await open(NAME, { hold: hold });

            expect(callText()).toBe(`${CALL}${CALLS[nights]}`);
            expect(whenText()).toBe(whenOn(DAYS[nights]));
        });

        it.each(VIEWS)('are the ways to sign in, and the same days, for a reader signed out, with nothing private asked for, after %i nights on the %i-day hold', async (nights, hold) => {
            chips({ nights: nights });
            await open(NAME, { hold: hold });

            expect(callText()).toBe(`${CALL}${SIGN_IN}`);
            expect([...partOf(CALL).querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Sign in', '/login'], ['Sign up', '/register']]);
            expect(whenText()).toBe(whenOn(DAYS[nights]));
            expect(loadChipPicks).not.toHaveBeenCalled();
        });

        it('are an older night\'s, on both holds, where the model has said nothing since', async () => {
            chips({ reader: true, calls: olderCalls() });
            await openWithStore();

            for (const hold of [3, 5]) {
                await choose('Hold', `${hold} days`);

                expect(callText()).toBe(`${CALL}${OLDER_CALL}`);
                expect(whenText()).toBe(whenOn(OLDER_DAYS));
            }
        });

        it('wait for the calls, with the newest trading day\'s days until they are in, and are both the calls\' from then on', async () => {
            const calls = deferred();

            chips({ reader: true, calls: calls.promise });
            await open(NAME);

            expect(within(partOf(CALL)).getByRole('status').textContent).toBe('Loading the calls…');
            expect(partOf(CALL)).not.toHaveTextContent(/sign in|no calls yet/i);
            expect(whenText()).toBe(whenOn(DAYS[87]));

            await act(async () => calls.resolve(olderCalls()));

            expect(callText()).toBe(`${CALL}${OLDER_CALL}`);
            expect(whenText()).toBe(whenOn(OLDER_DAYS));
        });

        it('wait while the reader\'s session is looked at, and ask for nothing until it is known', async () => {
            const session = deferred();

            chips();
            signedIn.mockReturnValue(session.promise);
            await open(NAME);

            expect(within(partOf(CALL)).getByRole('status')).toBeInTheDocument();
            expect(partOf(CALL)).not.toHaveTextContent(/sign in/i);
            expect(whenText()).toBe(whenOn(DAYS[87]));
            expect(loadChipPicks).not.toHaveBeenCalled();

            await act(async () => session.resolve(true));

            expect(callText()).toBe(`${CALL}${CALLS[87]}`);
            expect(loadChipPicks).toHaveBeenCalledTimes(1);
        });

        it.each([
            ['the ways to sign in where the api no longer takes the reader\'s session', 'signed-out', SIGN_IN],
            ['that there are none yet where the api has none', 'none', `No calls yet${NAME} hasn’t published any calls yet.`],
            ['that they could not be read where they could not', 'failed', 'The calls could not be read. Try again in a few minutes.'],
        ])('say %s, with the newest trading day\'s days', async (which, calls, said) => {
            chips({ reader: true, calls: calls });
            await open(NAME);

            expect(callText()).toBe(`${CALL}${said}`);
            expect(whenText()).toBe(whenOn(DAYS[87]));
            expect(parts()).toEqual(PARTS);
        });

        it('are asked for once, whatever is picked after', async () => {
            chips({ reader: true });
            await openWithStore();
            await choose('Hold', '5 days');
            await choose('Score', 'Buy calls that made money');
            await choose('Hold', '3 days');

            expect(loadChipPicks.mock.calls.map((call) => call[0])).toEqual([NAME]);
        });

        it('have the days of the last night before it retired, for a model that has', async () => {
            chips({ listing: listingWith({ retired: '2027-03-01' }) });
            await open(NAME);

            expect(whenText()).toBe(whenOn(['Fri, Feb 26', 'Mon, Mar 1', 'Thu, Mar 4', 'Mon, Mar 8']));
        });

        it.each([['in', true], ['out', false]])('are named tonight\'s for no model that has retired, for a reader signed %s', async (signed, reader) => {
            chips({ reader: reader, listing: listingWith({ retired: '2027-03-01' }) });
            await open(NAME);

            expect(screen.queryByRole('heading', { name: 'Tonight’s call' })).toBeNull();
            expect(screen.queryByText('Sign in to see tonight’s call')).toBeNull();
        });

        it.each([['in', true], ['out', false]])('are where a link to them lands, once, for a reader signed %s', async (signed, reader) => {
            const scrolled = [];

            Element.prototype.scrollIntoView = function scrollIntoView(options) {
                scrolled.push([this.id, options]);
            };
            window.history.replaceState(null, '', `/model/${NAME}#calls`);

            try {
                chips({ reader: reader });
                await openWithStore();
                await choose('Hold', '5 days');

                expect(partOf(CALL).id).toBe('calls');
                expect(scrolled).toEqual([['calls', { block: 'start' }]]);
            } finally {
                delete Element.prototype.scrollIntoView;
                window.history.replaceState(null, '', '/');
            }
        });
    });

    describe('what it asks for', () => {
        it.each([['in', true], ['out', false]])('is its track record and its summary, each once, and never its history, for a reader signed %s', async (signed, reader) => {
            chips({ reader: reader });
            await openWithStore();
            await choose('Hold', '5 days');

            expect(loadReport.mock.calls.map((call) => call.slice(0, 2))).toEqual([[NAME, 'track-record']]);
            expect(loadSummary.mock.calls).toEqual([[NAME]]);
            expect(loadCallPicks).not.toHaveBeenCalled();
            expect(loadOptionPicks).not.toHaveBeenCalled();
            expect(loadStatePicks).not.toHaveBeenCalled();
        });

        it('is a second model\'s own where the page is of one, the same ten parts under its name', async () => {
            const second = `${NAME}-2`;
            const listing = format20ListingOf();

            chips({ reader: true, listing: { ...listing, models: listing.models.concat([{ ...chipModelOf(), name: second }]) } });
            await open(second);

            expect(parts()).toEqual([second, ...PARTS.slice(1)]);
            expect(loadReport.mock.calls.map((call) => call.slice(0, 2))).toEqual([[second, 'track-record']]);
            expect(loadSummary.mock.calls).toEqual([[second]]);
            expect(loadChipPicks.mock.calls.map((call) => call[0])).toEqual([second]);
        });

        it('has a placeholder in its place while it is on its way', async () => {
            chips({ track: new Promise(() => {}), summary: new Promise(() => {}) });
            await open(NAME);

            expect(parts()).toEqual(PARTS);
            expect(screen.getAllByRole('status').map((line) => line.textContent)).toContain('Loading the track record…');
            expect([TRACK, EACH, PAST].map((heading) => partOf(heading).getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
        });

        it('has no placeholder for Each stock while the hold waits for its first result, as there will be none', async () => {
            chips({ nights: 2, summary: new Promise(() => {}) });
            await open(NAME, { hold: 5 });

            expect(parts()).toEqual(PARTS.filter((part) => part !== EACH));
        });

        it.each(VIEWS)('is said once to be missing where its summary could not be had, in place of the cards drawn from it, after %i nights on the %i-day hold', async (nights, hold) => {
            chips({ nights: nights, summary: null });
            await open(NAME, { hold: hold });

            const missing = textsOf('.model-status-empty', page());

            expect(missing).toEqual([expect.stringMatching(/ could not be loaded\.$/)]);
            expect(parts()).toEqual([NAME, 'Score, Hold', CALL, 'Summary', TRACK, missing[0], 'When', GRADED, FOOT]);
        });

        it('is said to be missing where its track record could not be had, over the rest of the page', async () => {
            chips({ track: null });
            await open(NAME);

            expect(parts()).toEqual(PARTS.map((part) => (part === TRACK ? 'The track record could not be loaded.' : part)));
        });

        it.each([['in', true], ['out', false]])('is the same over format 22\'s listing, beside the VIX moves models, whose page it draws as over format 21\'s, signed %s (#398)', async (signed, reader) => {
            const drawn = [];

            for (const listing of [format21ListingOf(), format22ListingOf()]) {
                loadReport.mockClear();
                loadSummary.mockClear();
                loadChipPicks.mockClear();
                chips({ format: 21, reader: reader, listing: listing });

                const view = await open(NAME);

                drawn.push({
                    text: page().textContent,
                    shape: [...page().querySelectorAll('*')].map((each) => `${each.tagName}.${each.getAttribute('class') || ''}`),
                    asked: [loadReport, loadSummary, loadChipPicks].map((load) => load.mock.calls.slice()),
                });
                view.unmount();
            }

            expect(drawn[1]).toEqual(drawn[0]);
            expect(loadVixPicks).not.toHaveBeenCalled();
        });

        it('leaves out the test on past years where its summary has none', async () => {
            chips({ summary: { ...chipSummaryOf(), check: null } });
            await open(NAME);

            expect(parts()).toEqual(PARTS.filter((part) => part !== PAST));
        });

        it('is let go once the page has gone, and a session known only then has no calls asked for', async () => {
            const session = deferred();
            const [track, summary, calls] = [deferred(), deferred(), deferred()];

            chips({ track: track.promise, summary: summary.promise });
            signedIn.mockReturnValue(session.promise);

            const early = await open(NAME);

            early.unmount();

            await act(async () => session.resolve(true));

            expect(loadChipPicks).not.toHaveBeenCalled();

            chips({ reader: true, track: track.promise, summary: summary.promise, calls: calls.promise });

            const { unmount } = await open(NAME);

            unmount();

            await act(async () => {
                track.resolve(chipTrackOf());
                summary.resolve(chipSummaryOf());
                calls.resolve(chipPicksOf());
            });

            expect(loadChipPicks).toHaveBeenCalledTimes(1);
            expect(page()).toBeNull();
        });
    });

    //
    // the page of a model whose listing has the 20-day hold, on which each call is
    // scored with a call option on each of the four too, in place of its shares
    //
    describe('with its 20-day hold, from format 21 (#395)', () => {
        //
        // its parts on 20 days: its card on the call options is right after what each
        // stock made, and comes and goes with it. On 3 and 5 days they are PARTS
        //
        const OPTIONS = 'Call options';
        const LONG_PARTS = PARTS.flatMap((part) => (part === EACH ? [EACH, OPTIONS] : [part]));
        const without = (...left) => LONG_PARTS.filter((part) => !left.includes(part));

        //
        // the page's views on 20 days, each how many nights have a 3-day result and
        // how far the 20-day hold has come, as VIEWS says it. After 17 the page is
        // read on Thu Jan 28, the day the hold's first result comes in, and the
        // newest night, Wed Jan 27's, is the first with a buy call. After 18 one night
        // has a 20-day result, after 27 ten, and after 87 seventy
        //
        const LONG_VIEWS = [
            [0, 'waiting'],
            [2, 'waiting'],
            [12, 'waiting'],
            [17, 'waiting'],
            [18, 'no buy call'],
            [27, 'no buy call'],
            [87, 'scored'],
        ];
        const WAITING = [0, 2, 12, 17];

        //
        // tonight's call, and the days of the When card, by how many nights have a
        // 3-day result, with the 20-day hold's sell day after the other two
        //
        const LONG_CALLS = {
            0: 'No buy call for Tue, Dec 29.',
            2: 'No buy call for Wed, Jan 6.',
            12: 'No buy call for Thu, Jan 21.',
            17: 'Buy the four on Thu, Jan 28 at 9:40 AM. Sell them at 3:40 PM on Tue, Feb 2 (3 days), Thu, Feb 4 (5 days) or Fri, Feb 26 (20 days).',
            18: 'Buy the four on Fri, Jan 29 at 9:40 AM. Sell them at 3:40 PM on Wed, Feb 3 (3 days), Fri, Feb 5 (5 days) or Mon, Mar 1 (20 days).',
            27: 'No buy call for Thu, Feb 11.',
            87: 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days), Mon, May 17 (5 days) or Tue, Jun 8 (20 days).',
        };
        const LONG_DAYS = {
            0: ['Mon, Dec 28', 'Tue, Dec 29', 'Mon, Jan 4', 'Wed, Jan 6', 'Thu, Jan 28'],
            2: ['Tue, Jan 5', 'Wed, Jan 6', 'Mon, Jan 11', 'Wed, Jan 13', 'Thu, Feb 4'],
            12: ['Wed, Jan 20', 'Thu, Jan 21', 'Tue, Jan 26', 'Thu, Jan 28', 'Fri, Feb 19'],
            17: ['Wed, Jan 27', 'Thu, Jan 28', 'Tue, Feb 2', 'Thu, Feb 4', 'Fri, Feb 26'],
            18: ['Thu, Jan 28', 'Fri, Jan 29', 'Wed, Feb 3', 'Fri, Feb 5', 'Mon, Mar 1'],
            27: ['Wed, Feb 10', 'Thu, Feb 11', 'Wed, Feb 17', 'Fri, Feb 19', 'Fri, Mar 12'],
            87: ['Fri, May 7', 'Mon, May 10', 'Thu, May 13', 'Mon, May 17', 'Tue, Jun 8'],
        };

        //
        // the call options a signed-in reader is shown under a buy call, a line each:
        // the day to sell them, each stock's, and what one is for. None after a night
        // without one, which has its options in the file all the same. May 7's, after
        // 87, are the issue's
        //
        const PRICES = 'One call option is for 100 shares. The prices are from the night of the call.';
        const LISTED = {
            0: [],
            2: [],
            12: [],
            17: [
                'Or buy a call option on each, and sell them on Fri, Feb 26 (20 days):',
                'Applied Materials: $310 call option, expiring Mar 19, 2027. $52.90 a share, $5,290 for one.',
                'KLA: $130 call option, expiring Mar 19, 2027. $22.96 a share, $2,296 for one.',
                'Lam Research: $185 call option, expiring Mar 19, 2027. $35.50 a share, $3,550 for one.',
                'Teradyne: $112.50 call option, expiring Mar 19, 2027. $19.53 a share, $1,953 for one.',
                PRICES,
            ],
            18: [
                'Or buy a call option on each, and sell them on Mon, Mar 1 (20 days):',
                'Applied Materials: $310 call option, expiring Apr 16, 2027. $61.40 a share, $6,140 for one.',
                'KLA: $130 call option, expiring Apr 16, 2027. $24.79 a share, $2,479 for one.',
                'Lam Research: $185 call option, expiring Apr 16, 2027. $40.90 a share, $4,090 for one.',
                'Teradyne: $112.50 call option, expiring Apr 16, 2027. $23.36 a share, $2,336 for one.',
                PRICES,
            ],
            27: [],
            87: [
                'Or buy a call option on each, and sell them on Tue, Jun 8 (20 days):',
                'Applied Materials: $310 call option, expiring Jul 16, 2027. $58.20 a share, $5,820 for one.',
                'KLA: $145 call option, expiring Jul 16, 2027. $27.40 a share, $2,740 for one.',
                'Lam Research: $190 call option, expiring Jul 16, 2027. $38.10 a share, $3,810 for one.',
                'Teradyne: no call option that night.',
                PRICES,
            ],
        };

        //
        // the words of the cards on 20 days: when its first result comes in, what the
        // call options' card is of, once a buy call has a result and before, and what
        // the test on past years is
        //
        const FIRST_DAY = 'Its first result comes in on Thu, Jan 28.';
        const OPTIONS_LINE = 'Average gain over 20 days of one call option on each stock, as a share of what it cost, on the buy calls and on every night.';
        const OPTIONS_EVERY = 'Average gain over 20 days of one call option on each stock, as a share of what it cost, on every night.';
        const SHARES_ONLY = 'A test on past years, not its own calls. It’s with the shares: there are no option prices from those years. 2 of 1,000 copies with the wrong dates did as well. The limit is 50.';

        //
        // how it's graded, with the paragraph on the call options after why it has more
        // than one hold
        //
        const LONG_LEADS = ['What counts.', 'Why more than one hold.', 'Call options.', 'Why it never trains.'];
        const LONG_GRADED = [
            GRADED_LINES[0],
            GRADED_LINES[1],
            'Call options. On 20 days each call is also scored with a call option on each of the four, in place of its shares. The stock is already above the option’s strike, and the option has about two months left. It’s bought and sold at the same times as the shares, and its gain is a share of what it cost.',
            GRADED_LINES[2],
        ];

        //
        // the heads of the track record's numbers
        //
        const HEADS = ['Night', 'Buy call', 'The four, 3 days', 'The four, 5 days', 'The four, 20 days', 'Call options, 20 days'];

        //
        // tonight's call, its two sentences or that there is none, and the lines of the
        // call options under it, none where there is no list
        //
        const callWords = () => textsOf('.model-chip-call', partOf(CALL)).join(' ');
        const optionLines = () => textsOf('.model-chip-options p, .model-chip-options li', partOf(CALL));

        //
        // the rows of a card of bars, each as it is read aloud
        //
        const barsIn = (heading) => within(partOf(heading)).getAllByRole('img').map((row) => row.getAttribute('aria-label'));

        //
        // the track record's numbers, opened: its heads, and then a row a night
        //
        async function numbers() {
            await userEvent.click(within(partOf(TRACK)).getByRole('button', { name: 'Show the numbers' }));

            return [...partOf(TRACK).querySelectorAll('.model-numbers-table tr')].map((row) => [...row.children].map((cell) => cell.textContent));
        }

        describe('its hold picker', () => {
            it.each(LONG_VIEWS)('offers 20 days after 3 and 5, opens on 3 and grays out none, after %i nights (%s)', async (nights) => {
                chips({ nights: nights, format: 21 });
                await open(NAME);

                expect(choices('Hold')).toEqual(['3 days', '5 days', '20 days']);
                expect(picked('Hold')).toEqual(['3 days']);
                expect(grayed('Hold')).toEqual([]);
                expect(grayed('Score')).toEqual([]);
                expect(holdLine()).toBe(HOLD_LINES[3]);
                expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How long the four are held before they’re sold.');
            });

            it.each(LONG_VIEWS)('opens on the 20 days another model\'s page was left on, after %i nights (%s)', async (nights) => {
                chips({ nights: nights, format: 21 });
                await openWithStore({ hold: 20 });

                expect(picked('Hold')).toEqual(['20 days']);
                expect(grayed('Hold')).toEqual([]);
                expect(holdLine()).toBe(HOLD_LINES[20]);
            });

            it('opens on the hold kept where it is one of the three, and on 3 for every other', async () => {
                chips({ format: 21 });

                for (const [hold, opened] of [[20, 20], [5, 5], [3, 3], [1, 3], [30, 3], ['combined', 3], ['3m', 3], ['15m', 3]]) {
                    const view = await open(NAME, { hold: hold });

                    expect([hold, picked('Hold'), holdLine()]).toEqual([hold, [`${opened} days`], HOLD_LINES[opened]]);
                    view.unmount();
                }
            });

            it('shares 20 days with the site\'s other pages, once it is picked here', async () => {
                chips({ format: 21 });

                const store = await openWithStore();

                await choose('Hold', '20 days');

                expect(picked('Hold')).toEqual(['20 days']);
                expect(store.getState().model.hold).toBe(20);

                await act(async () => store.dispatch(setModelHold(30)));

                expect(picked('Hold')).toEqual(['3 days']);

                await act(async () => store.dispatch(setModelHold(20)));

                expect(picked('Hold')).toEqual(['20 days']);
            });

            it('switches every part of the hold to the one picked, with Call options on 20 days alone, and asks for nothing more', async () => {
                chips({ format: 21, reader: true });
                await openWithStore();

                for (const hold of [20, 3, 5, 20]) {
                    await choose('Hold', `${hold} days`);

                    expect(picked('Hold')).toEqual([`${hold} days`]);
                    expect(holdLine()).toBe(HOLD_LINES[hold]);
                    expect(labels()).toEqual([`Gain per buy call, ${hold}-day hold`, 'Live version', 'Buy calls']);
                    expect(lines('Buy calls')).toEqual(BUY_CALLS[hold]);
                    expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
                    expect(nightLine()).toBe(NEWEST_NIGHTS[hold]);
                    expect(underTitle(EACH)).toEqual([EACH_LINES[hold]]);
                    expect(partOf(PAST)).toHaveTextContent(PAST_LINES[hold]);
                    expect(callWords()).toBe(LONG_CALLS[87]);
                    expect(optionLines()).toEqual(LISTED[87]);
                    expect(whenText()).toBe(whenOn(LONG_DAYS[87]));
                    expect(textsOf('.model-how-text', partOf(GRADED))).toEqual(LONG_GRADED);
                    expect(parts()).toEqual(hold === 20 ? LONG_PARTS : PARTS);
                }

                expect(loadReport.mock.calls.map((call) => call.slice(0, 2))).toEqual([[NAME, 'track-record']]);
                expect(loadSummary.mock.calls).toEqual([[NAME]]);
                expect(loadChipPicks.mock.calls.map((call) => call[0])).toEqual([NAME]);
                expect(loadOptionPicks).not.toHaveBeenCalled();
            });

            it('keeps the night picked in the track record on 20 days, and says when its 20 days end', async () => {
                chips({ format: 21 });
                await openWithStore();
                await userEvent.click(within(partOf(TRACK)).getByRole('button', { name: '‹ Night before' }));
                await choose('Hold', '20 days');

                expect(nightLine()).toBe('Night of Fri, Apr 30: no buy call. Its 20 days end on Tue, Jun 1, and it’s scored that night.');
            });
        });

        describe('its parts', () => {
            //
            // the headings of the cards that have what `selector` finds, a card that
            // is folded by its title
            //
            const FOLDED = '.model-fold[aria-expanded="false"]';
            const headed = (selector) => own().filter((part) => part.querySelector(selector)).map(headingOf);

            it.each(LONG_VIEWS.flatMap((view) => [[...view, 'out'], [...view, 'in']]))(
                'are in order on 20 days after %i nights (%s), signed %s, with Each stock and Call options left out while it waits for its first result',
                async (nights, stage, signed) => {
                    chips({ nights: nights, format: 21, reader: signed === 'in' });
                    await open(NAME, { hold: 20 });

                    expect(parts()).toEqual(stage === 'waiting' ? without(EACH, OPTIONS) : LONG_PARTS);
                },
            );

            it.each(VIEWS)('are format 20\'s after %i nights on the %i-day hold (%s), with no Call options', async (nights, hold, stage) => {
                chips({ nights: nights, format: 21, reader: true });
                await open(NAME, { hold: hold });

                expect(parts()).toEqual(PARTS.filter((part) => part !== EACH || stage !== 'waiting'));
                expect(document.querySelector('.model-each-options')).toBeNull();
                expect(textsOf('.model-past-copies', partOf(PAST))[0]).toMatch(/^A test on past years, not its own calls\. (11|62) of 1,000 copies /);
            });

            it.each(WAITING)('say when the first 20-day result comes in after %i nights, over the test on past years, which is with the shares', async (nights) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20 });

                expect(lines('Gain per buy call, no scored nights yet')).toEqual(['Gain per buy call, no scored nights yet', '–', FIRST_DAY, SCORED_LINE]);
                expect(partOf(TRACK).textContent).toBe(`${TRACK}${FIRST_RESULTS[20]}`);
                expect(within(partOf(TRACK)).queryByRole('img')).toBeNull();
                expect([EACH, OPTIONS].map(partOf)).toEqual([undefined, undefined]);
                expect(underTitle(PAST)).toEqual([PAST_LINES[20]]);
                expect(textsOf('.model-past-copies', partOf(PAST))).toEqual([SHARES_ONLY]);
            });

            it('name the day of the first 20-day result through that day, Thu Jan 28, and none once it has gone by with nothing in', async () => {
                chips({ nights: 17, format: 21 });

                expect(mockToday).toBe('2027-01-28');

                const view = await open(NAME, { hold: 20 });

                expect(partOf(TRACK).textContent).toBe(`${TRACK}${FIRST_RESULTS[20]}`);

                view.unmount();
                mockToday = '2027-01-29';
                await open(NAME, { hold: 20 });

                expect(partOf(TRACK).textContent).toBe(`${TRACK}No nights scored yet.`);
                expect(lines(labels()[0])).toEqual(['Gain per buy call, no scored nights yet', '–', SCORED_LINE]);
                expect(page()).not.toHaveTextContent(/comes in on/);
            });

            it.each([
                [18, 'Mon, Dec 28', '+4.7%', '+4.67%', '+21.09%'],
                [27, 'Mon, Jan 11', '+5.7%', '+5.79%', '+25.88%'],
            ])('have every night to show on 20 days, of the shares and of the call options, and no buy call yet after %i nights', async (nights, newest, made, shares, options) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20 });

                expect(underTitle(TRACK)).toEqual([TRACK_LINES[20]]);
                expect(legendOf(TRACK)).toEqual(['No buy call', 'Not in yet']);
                expect(nightLine()).toBe(`Night of ${newest}: no buy call. The four made ${made} over 20 days.`);
                expect(underTitle(EACH)).toEqual(['Average gain over 20 days, on every night.']);
                expect(legendOf(EACH)).toEqual(['On every night']);
                expect(barsIn(EACH)[0]).toBe(`The four, averaged: ${shares} on every night`);
                expect(underTitle(OPTIONS)).toEqual([OPTIONS_EVERY]);
                expect(legendOf(OPTIONS)).toEqual(['On every night']);
                expect(barsIn(OPTIONS)[0]).toBe(`The four, averaged: ${options} on every night`);
                expect(underTitle(PAST)).toEqual([PAST_LINES[20]]);
            });

            it('are of 20 days once a buy call has a result on it, after 87 nights', async () => {
                chips({ format: 21 });
                await open(NAME, { hold: 20 });

                expect(underTitle(TRACK)).toEqual([TRACK_LINES[20]]);
                expect(legendOf(TRACK)).toEqual(['Buy call', 'No buy call', 'Not in yet']);
                expect(nightLine()).toBe(NEWEST_NIGHTS[20]);
                expect(underTitle(EACH)).toEqual([EACH_LINES[20]]);
                expect(legendOf(EACH)).toEqual(['On the buy calls', 'On every night']);
                expect(barsIn(EACH)).toEqual([
                    'The four, averaged: +3.31% on the buy calls, +1.42% on every night',
                    'Applied Materials: +2.88% on the buy calls, +1.21% on every night',
                    'KLA: +4.36% on the buy calls, +1.56% on every night',
                    'Lam Research: +2.74% on the buy calls, +1.63% on every night',
                    'Teradyne: +3.26% on the buy calls, +1.28% on every night',
                ]);
                expect(underTitle(PAST)).toEqual([PAST_LINES[20]]);
                expect(textsOf('.model-past-copies', partOf(PAST))).toEqual([SHARES_ONLY]);
            });

            it('are at each hold\'s own stage, as after 27 nights, when four buy calls have their 3 and 5-day results and none its 20-day one', async () => {
                chips({ nights: 27, format: 21 });
                await openWithStore();

                for (const [hold, counted, called] of [[3, '4 of 27 nights', true], [5, '4 of 25 nights', true], [20, '0 of 10 nights', false]]) {
                    await choose('Hold', `${hold} days`);

                    expect(lines('Buy calls').slice(0, 2)).toEqual(['Buy calls', counted]);
                    expect(lines(`Gain per buy call, ${hold}-day hold`).includes(NO_CALL)).toBe(!called);
                    expect(legendOf(TRACK).includes('Buy call')).toBe(called);
                    expect(legendOf(EACH).includes('On the buy calls')).toBe(called);
                }
            });

            it.each([3, 5, 20])('have every night\'s numbers on all three holds, and then the call options\', under the track record\'s chart on the %i-day one', async (hold) => {
                chips({ format: 21 });
                await open(NAME, { hold: hold });

                const [heads, ...rows] = await numbers();
                const rowOf = (night) => rows.find((row) => row[0] === night);

                expect(heads).toEqual(HEADS);
                expect(rows).toHaveLength(87);
                expect(rowOf('Mon, May 3')).toEqual(['Mon, May 3', 'No', '−0.3%', '–', '–', '–']);
                expect(rowOf('Thu, Apr 8')).toEqual(['Thu, Apr 8', 'No', '+1.8%', '+5.6%', '+7.5%', '+33.3%']);
                expect(rowOf('Thu, Apr 1')).toEqual(['Thu, Apr 1', 'Yes', '−1.8%', '−2.0%', '+9.9%', '+42.4%']);
                expect(rows.filter((row) => row[4] === '–')).toHaveLength(17);
                expect(rows.filter((row) => row[5] === '–')).toHaveLength(17);
            });

            it('fold each on its own, Call options too, which is still folded when 20 days is picked again', async () => {
                chips({ format: 21, reader: true });
                await openWithStore({ hold: 20 });

                expect(headed('.model-fold')).toEqual([TRACK, EACH, OPTIONS, PAST, GRADED]);

                await userEvent.click(within(partOf(OPTIONS)).getByRole('button', { name: OPTIONS }));

                expect(partOf(OPTIONS).textContent).toBe(OPTIONS);
                expect(headed(FOLDED)).toEqual([OPTIONS]);

                await choose('Hold', '5 days');

                expect(headed(FOLDED)).toEqual([]);

                await choose('Hold', '20 days');

                expect(partOf(OPTIONS).textContent).toBe(OPTIONS);
                expect(parts()).toEqual(LONG_PARTS);
            });

            it.each([TRACK, EACH, OPTIONS, PAST])('keep %s folded for the next visit, and no other', async (heading) => {
                chips({ format: 21 });

                const view = await open(NAME, { hold: 20 });

                await userEvent.click(within(partOf(heading)).getByRole('button', { name: heading }));
                view.unmount();
                await open(NAME, { hold: 20 });

                expect(headed(FOLDED)).toEqual([heading]);
            });
        });

        describe('its three cards on 20 days', () => {
            it.each([
                ['call_gain', 0, 'Gain per buy call, no scored nights yet', '–', FIRST_DAY],
                ['call_gain', 17, 'Gain per buy call, no scored nights yet', '–', FIRST_DAY],
                ['call_gain', 18, 'Gain per buy call, 20-day hold', '–', NO_CALL],
                ['call_gain', 27, 'Gain per buy call, 20-day hold', '–', NO_CALL],
                ['call_gain', 87, 'Gain per buy call, 20-day hold', '+3.31%', '▲ 1.89 pts better than every night, +1.42%'],
                ['call_wins', 12, 'Buy calls that made money, no scored nights yet', '–', FIRST_DAY],
                ['call_wins', 27, 'Buy calls that made money, 20-day hold', '–', NO_CALL],
                ['call_wins', 87, 'Buy calls that made money, 20-day hold', '78.6%', '▲ 11.4 pts better than every night, 67.1%'],
            ])('start with its score, %s, over the shares, after %i nights: %s, %s, %s', async (score, nights, label, figure, line) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20, scores: { 'chip-moves': score } });

                expect(labels()).toEqual([label, 'Live version', 'Buy calls']);
                expect(lines(label)).toEqual([label, figure, line, SCORED_LINE]);
                expect(within(cardOf(label)).getByText(label)).toHaveAccessibleDescription(SCORE_NOTES[score]);
                expect(lines('Live version')).toEqual(['Live version', 'Dec 29', FORMULA]);
            });

            it.each([
                [0, ['–']],
                [17, ['–']],
                [18, ['0 of 1 night']],
                [27, ['0 of 10 nights']],
                [87, ['14 of 70 nights', '2 separate trades']],
            ])('count its buy calls with a 20-day result, after %i nights: %j', async (nights, counted) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20 });

                expect(lines('Buy calls')).toEqual(['Buy calls', ...counted]);
            });

            it('say which trades are separate on 20 days, from the count\'s name, or on a phone from its box\'s', async () => {
                chips({ format: 21 });
                await open(NAME, { hold: 20 });

                expect(within(cardOf('Buy calls')).getByText('2 separate trades')).toHaveAccessibleDescription(TRADES_NOTES[20]);
                expect(nameIn(boxes()[2])).toHaveAccessibleDescription(TRADES_NOTES[20]);
            });

            it.each([
                [0, '–', '–', FIRST_DAY, []],
                [17, '–', '–', FIRST_DAY, []],
                [18, '–', '0 of 1', NO_CALL, []],
                [27, '–', '0 of 10', NO_CALL, []],
                [87, '+3.31%', '14 of 70', '▲ 1.89 pts better than every night, +1.42%', ['2 separate trades']],
            ])('are three boxes over their other lines on a phone, after %i nights: %s and %s', async (nights, figure, counted, line, trades) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20 });

                expect(phoneBoxes()).toEqual([
                    [expect.stringMatching(/^Gain per buy call/), figure],
                    ['Live version', 'Dec 29'],
                    ['Buy calls', counted],
                ]);
                expect(textsOf('.model-summary-details > *')).toEqual([line, SCORED_LINE, FORMULA, ...trades].map((words) => expect.stringContaining(words)));
            });
        });

        describe('its Call options card', () => {
            it('has the four averaged and then each stock on 20 days, on the buy calls and on every night, and says what a call option is', async () => {
                chips({ format: 21 });
                await open(NAME, { hold: 20 });

                expect(underTitle(OPTIONS)).toEqual([OPTIONS_LINE]);
                expect(within(partOf(OPTIONS)).getByText(OPTIONS_LINE)).toHaveAccessibleDescription('A call option costs less than its stock and moves much more, up and down. It can lose all it cost.');
                expect(legendOf(OPTIONS)).toEqual(['On the buy calls', 'On every night']);
                expect(barsIn(OPTIONS)).toEqual([
                    'The four, averaged: +12.14% on the buy calls, +3.87% on every night',
                    'Applied Materials: +10.51% on the buy calls, +3.02% on every night',
                    'KLA: +16.29% on the buy calls, +4.18% on every night',
                    'Lam Research: +9.87% on the buy calls, +4.55% on every night',
                    'Teradyne: +11.89% on the buy calls, +3.73% on every night',
                ]);
            });

            it('has a placeholder as tall as Each stock\'s, between that and Before it started\'s, while the summary is on its way, on 20 days alone', async () => {
                chips({ format: 21, summary: new Promise(() => {}) });
                await openWithStore({ hold: 20 });

                const heightOf = (heading) => partOf(heading).querySelector('.model-chart-pending').style.height;

                expect(parts()).toEqual(LONG_PARTS);
                expect([EACH, OPTIONS, PAST].map((heading) => partOf(heading).getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
                expect(heightOf(OPTIONS)).toBe('208px');
                expect(heightOf(OPTIONS)).toBe(heightOf(EACH));

                for (const hold of [3, 5]) {
                    await choose('Hold', `${hold} days`);

                    expect(parts()).toEqual(PARTS);
                }
            });

            it.each(WAITING)('has no placeholder before the first 20-day result, as there will be no card, after %i nights', async (nights) => {
                chips({ nights: nights, format: 21, summary: new Promise(() => {}) });
                await open(NAME, { hold: 20 });

                expect(parts()).toEqual(without(EACH, OPTIONS));
            });

            it.each([
                ['the card', true, LONG_PARTS],
                ['nothing where the summary has no call options', false, without(OPTIONS)],
            ])('gives its placeholder\'s place to %s once the summary is in', async (what, options, after) => {
                const summary = deferred();

                chips({ format: 21, summary: summary.promise });
                await open(NAME, { hold: 20 });

                expect(partOf(OPTIONS).querySelector('.model-chart-pending')).not.toBeNull();

                await act(async () => summary.resolve(chipSummaryOf({ format: 21, options: options })));

                expect(parts()).toEqual(after);
                expect(page().querySelector('.model-chart-pending, .graph-pending-bar')).toBeNull();
            });
        });

        describe('tonight\'s call, and when it\'s bought and sold', () => {
            it.each(LONG_VIEWS)('are the newest night\'s for a reader signed in, on every hold, with the call options under a buy call, after %i nights (%s)', async (nights) => {
                chips({ nights: nights, format: 21, reader: true });
                await openWithStore();

                for (const hold of [3, 5, 20]) {
                    await choose('Hold', `${hold} days`);

                    expect(callWords()).toBe(LONG_CALLS[nights]);
                    expect(optionLines()).toEqual(LISTED[nights]);
                    expect(callText()).toBe([CALL, LONG_CALLS[nights], ...LISTED[nights]].join(''));
                    expect(whenText()).toBe(whenOn(LONG_DAYS[nights]));
                }
            });

            it.each([17, 87])('are the ways to sign in, and the same days, for a reader signed out, with no call options and nothing private asked for, after %i nights', async (nights) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: 20 });

                expect(callText()).toBe(`${CALL}${SIGN_IN}`);
                expect(whenText()).toBe(whenOn(LONG_DAYS[nights]));
                expect(loadChipPicks).not.toHaveBeenCalled();
            });

            it('are an older night\'s where the model has said nothing since, with no call options, as it is no buy call', async () => {
                chips({ format: 21, reader: true, calls: chipPicksOf({ format: 21 }).filter((row) => row.day <= '2027-05-03') });
                await open(NAME, { hold: 20 });

                expect(callText()).toBe(`${CALL}${OLDER_CALL}`);
                expect(whenText()).toBe(whenOn([...OLDER_DAYS, 'Wed, Jun 2']));
            });

            it('list each stock\'s call option in the summary\'s order, by the summary\'s names, and by its id where it has none', async () => {
                const summary = chipSummaryOf({ format: 21 });
                const [first, second, third, fourth] = summary.picks;

                chips({ format: 21, reader: true, summary: { ...summary, picks: [fourth, { ...third, name: 'Lam' }, { id: second.id, name: null }, first] } });
                await open(NAME);

                expect(optionLines().slice(1, -1)).toEqual([
                    'Teradyne: no call option that night.',
                    'Lam: $190 call option, expiring Jul 16, 2027. $38.10 a share, $3,810 for one.',
                    'KLAC: $145 call option, expiring Jul 16, 2027. $27.40 a share, $2,740 for one.',
                    'Applied Materials: $310 call option, expiring Jul 16, 2027. $58.20 a share, $5,820 for one.',
                ]);
            });

            it('hold a bar for each stock\'s name while the summary is on its way, and every other word is the same once it is in', async () => {
                const summary = deferred();
                const bars = () => partOf(CALL).querySelectorAll('.model-chip-options-name .graph-pending-bar');
                const unnamed = LISTED[87].map((line) => line.replace(/^(Applied Materials|KLA|Lam Research|Teradyne)(?=:)/, ''));

                chips({ format: 21, reader: true, summary: summary.promise });
                await open(NAME);

                expect(bars()).toHaveLength(4);
                expect(optionLines()).toEqual(unnamed);

                await act(async () => summary.resolve(chipSummaryOf({ format: 21 })));

                expect(bars()).toHaveLength(0);
                expect(optionLines()).toEqual(LISTED[87]);
            });

            it.each([
                ['could not be had', () => null],
                ['has no list of the stocks', () => ({ ...chipSummaryOf({ format: 21 }), picks: null })],
                ['lists no stocks', () => ({ ...chipSummaryOf({ format: 21 }), picks: [] })],
            ])('list each stock\'s call option by its id where the summary %s', async (why, summaryOf) => {
                chips({ format: 21, reader: true, summary: summaryOf() });
                await open(NAME);

                expect(callWords()).toBe(LONG_CALLS[87]);
                expect(optionLines()).toEqual([
                    LISTED[87][0],
                    'AMAT: $310 call option, expiring Jul 16, 2027. $58.20 a share, $5,820 for one.',
                    'KLAC: $145 call option, expiring Jul 16, 2027. $27.40 a share, $2,740 for one.',
                    'LRCX: $190 call option, expiring Jul 16, 2027. $38.10 a share, $3,810 for one.',
                    'TER: no call option that night.',
                    PRICES,
                ]);
            });

            it('leave out what the call options cost, and the line on it, for a reader whose calls have no prices', async () => {
                chips({ format: 21, reader: true, calls: chipPicksOf({ format: 21, prices: false }) });
                await open(NAME);

                expect(callWords()).toBe(LONG_CALLS[87]);
                expect(optionLines()).toEqual([
                    LISTED[87][0],
                    'Applied Materials: $310 call option, expiring Jul 16, 2027.',
                    'KLA: $145 call option, expiring Jul 16, 2027.',
                    'Lam Research: $190 call option, expiring Jul 16, 2027.',
                    'Teradyne: no call option that night.',
                ]);
            });

            it.each([['in', true], ['out', false]])('are the days of its last night alone for a model that has retired, for a reader signed %s', async (signed, reader) => {
                chips({ format: 21, reader: reader, listing: listingWith({ format: 21, retired: '2027-03-01' }), calls: 'none' });
                await open(NAME, { hold: 20 });

                expect(partOf(CALL)).toBeUndefined();
                expect(whenText()).toBe(whenOn(['Fri, Feb 26', 'Mon, Mar 1', 'Thu, Mar 4', 'Mon, Mar 8', 'Tue, Mar 30']));
            });
        });

        describe('how it\'s graded', () => {
            it.each([[87, 3], [87, 5], [87, 20], [0, 3], [0, 20]])('has the call options after why there is more than one hold, word for word, after %i nights on the %i-day hold', async (nights, hold) => {
                chips({ nights: nights, format: 21 });
                await open(NAME, { hold: hold });

                expect(textsOf('.model-how-text', partOf(GRADED))).toEqual(LONG_GRADED);
                expect(textsOf('.model-how-text strong', partOf(GRADED))).toEqual(LONG_LEADS);
                expect(page().lastElementChild.textContent).toBe(FOOT);
            });

            it('is three paragraphs for a model with 3 and 5 days or no holds, and those three with the call options\' third for one with 20', () => {
                const [counts, holds, trains] = CHIP_GRADED;
                const three = listedHolds(chipModelOf({ format: 21 }));

                expect(three.map((hold) => hold.days)).toEqual([3, 5, 20]);
                expect(chipGraded(three)).toEqual([counts, holds, OPTIONS_GRADED, trains]);
                expect(chipGraded(listedHolds(chipModelOf()))).toEqual([counts, holds, trains]);
                expect(chipGraded([])).toEqual([counts, holds, trains]);
                expect(CHIP_GRADED.map((each) => each.key)).toEqual(['counts', 'holds', 'trains']);
            });

            it('keeps its apostrophes curly', () => {
                expect(CHIP_GRADED.concat([OPTIONS_GRADED]).map((each) => `${each.lead} ${each.text}`).join(' ')).not.toMatch(/'/);
            });
        });

        //
        // a listing with the hold, and a report of its without the call options, or
        // that couldn't be had: that part of the page is left out, and no other
        //
        // Note: setup.js fails a test that prints an error, so none here does
        //
        describe('where a report has less', () => {
            const REPORTS = { summary: chipSummaryOf, track: chipTrackOf, calls: chipPicksOf };

            it.each([
                ['its card where the summary has none', ['summary']],
                ['its column where the track record has none', ['track']],
                ['its list where the calls have none', ['calls']],
                ['all three where no report has any', ['summary', 'track', 'calls']],
            ])('leaves out the call options\' part, %s, with the rest as it was and no error', async (what, less) => {
                chips({
                    format: 21,
                    reader: true,
                    ...Object.fromEntries(less.map((report) => [report, REPORTS[report]({ format: 21, options: false })])),
                });
                await open(NAME, { hold: 20 });

                const [heads, ...rows] = await numbers();

                expect(parts()).toEqual(less.includes('summary') ? without(OPTIONS) : LONG_PARTS);
                expect(heads).toEqual(less.includes('track') ? HEADS.slice(0, 5) : HEADS);
                expect(rows[17].slice(0, 5)).toEqual(['Thu, Apr 8', 'No', '+1.8%', '+5.6%', '+7.5%']);
                expect(optionLines()).toEqual(less.includes('calls') ? [] : LISTED[87]);
                expect(callWords()).toBe(LONG_CALLS[87]);
                expect(whenText()).toBe(whenOn(LONG_DAYS[87]));
                expect(lines('Buy calls')).toEqual(BUY_CALLS[20]);
                expect(underTitle(EACH)).toEqual([EACH_LINES[20]]);
                expect(textsOf('.model-past-copies', partOf(PAST))).toEqual([SHARES_ONLY]);
                expect(textsOf('.model-how-text strong', partOf(GRADED))).toEqual(LONG_LEADS);
            });

            it.each([0, 18, 87])('draws only the parts it can on 20 days where its reports are from before that hold, with tonight\'s call and every sell day all the same, after %i nights', async (nights) => {
                chips({
                    nights: nights,
                    format: 21,
                    reader: true,
                    ...Object.fromEntries(Object.entries(REPORTS).map(([report, build]) => [report, build({ nights: nights })])),
                });
                await open(NAME, { hold: 20 });

                expect(parts()).toEqual(without(EACH, OPTIONS, PAST));
                expect(callText()).toBe(`${CALL}${LONG_CALLS[nights]}`);
                expect(whenText()).toBe(whenOn(LONG_DAYS[nights]));
            });

            it.each(LONG_VIEWS)('says once that its summary could not be had, in place of the cards drawn from it, on 20 days after %i nights (%s)', async (nights) => {
                chips({ nights: nights, format: 21, summary: null });
                await open(NAME, { hold: 20 });

                const missing = textsOf('.model-status-empty', page());

                expect(missing).toEqual(['The summary could not be loaded.']);
                expect(parts()).toEqual([NAME, 'Score, Hold', CALL, 'Summary', TRACK, missing[0], 'When', GRADED, FOOT]);
            });

            it('says its track record could not be had, over the rest of the page on 20 days', async () => {
                chips({ format: 21, track: null });
                await open(NAME, { hold: 20 });

                expect(parts()).toEqual(LONG_PARTS.map((part) => (part === TRACK ? 'The track record could not be loaded.' : part)));
            });

            it('leaves out the test on past years on 20 days where its summary has none, and keeps the call options', async () => {
                chips({ format: 21, summary: { ...chipSummaryOf({ format: 21 }), check: null } });
                await open(NAME, { hold: 20 });

                expect(parts()).toEqual(without(PAST));
            });
        });

        //
        // a listing without the hold draws the page as format 20 has it, whatever is
        // picked and whatever its reports have
        //
        describe('over a listing without it', () => {
            //
            // the page as it is drawn for a signed-in reader, with every table of
            // numbers open: its text, and the tag and the classes of each of its parts
            //
            async function drawnWith(chosen, hold) {
                chips({ ...chosen, reader: true });

                const view = await open(NAME, { hold: hold });

                for (const show of within(page()).getAllByRole('button', { name: 'Show the numbers' })) {
                    await userEvent.click(show);
                }

                const drawn = {
                    text: page().textContent,
                    shape: [...page().querySelectorAll('*')].map((each) => `${each.tagName}.${each.getAttribute('class') || ''}`),
                };

                view.unmount();

                return drawn;
            }

            it.each([[12, 5], [18, 3], [87, 3], [87, 5], [87, 20]])('is format 20\'s, with none of the 20-day hold and none of the call options its reports have, after %i nights, opened on %i days', async (nights, hold) => {
                const before = await drawnWith({ nights: nights }, hold);
                const after = await drawnWith({
                    nights: nights,
                    track: chipTrackOf({ nights: nights, format: 21 }),
                    summary: chipSummaryOf({ nights: nights, format: 21 }),
                    calls: chipPicksOf({ nights: nights, format: 21 }),
                }, hold);

                expect(after).toEqual(before);
                expect(after.text).not.toMatch(/20 days|20-day|call option/i);
                expect(after.shape.join(' ')).not.toMatch(/model-chip-track-more|model-chip-when-more|model-chip-options|model-each-options/);
            });

            it('opens on 3 days where another model\'s page was left on 20, offers no 20, and leaves the other pages on it', async () => {
                chips();

                const store = await openWithStore({ hold: 20 });

                expect(choices('Hold')).toEqual(['3 days', '5 days']);
                expect(picked('Hold')).toEqual(['3 days']);
                expect(holdLine()).toBe(HOLD_LINES[3]);
                expect(parts()).toEqual(PARTS);
                expect(store.getState().model.hold).toBe(20);
            });
        });
    });
});

describe('every other model\'s page beside the Chip equipment moves model, from format 20 (#393)', () => {
    //
    // a page of each kind, by its model's name: New York's today on it, and the
    // model's history, its track record, and its summary where the page asks for one
    //
    const PAGES = [
        ['tables-gnn', { today: '2027-02-22', history: () => historyOf(), track: () => twinTrackOf() }],
        ['tables-housing', { today: '2027-02-22', history: () => housingHistoryOf(), track: () => housingTrackOf() }],
        ['tables-pairs', { today: '2027-02-22', history: (name) => pairsHistoryOf(name), track: (name) => pairsTrackOf(name, 24) }],
        ['tables-pairs-lstm', { today: '2027-02-22', history: (name) => pairsHistoryOf(name), track: (name) => pairsTrackOf(name, 24) }],
        ['linear-flood-alerts', { today: '2027-02-22', history: () => weatherHistoryOf(), track: () => weatherTrackOf(), summary: () => weatherSummaryOf() }],
        ['mlp-refinery-floods', { today: '2027-06-24', history: (name) => refinerHistoryOf(name), track: (name) => refinerTrackOf(name), summary: (name) => refinerSummaryOf(name) }],
        ['gnn-refinery-floods', { today: '2027-06-24', history: (name) => refinerHistoryOf(name), track: (name) => refinerTrackOf(name), summary: (name) => refinerSummaryOf(name) }],
    ];
    const reportsOf = (name) => PAGES.find((each) => each[0] === name)[1];

    //
    // what the page of `name` reads over `listing`, for a reader signed in: its
    // text, the tag and classes of each of its parts, its cards' titles, and what
    // it asked for
    //
    async function drawnOver(listing, name) {
        const { today, history, track, summary = () => null } = reportsOf(name);

        [loadReport, loadSummary, loadCallPicks, loadStatePicks].forEach((load) => load.mockClear());
        mockToday = today;
        signedIn.mockResolvedValue(true);
        loadListing.mockResolvedValue(listing);
        loadReport.mockImplementation((asked, kind) => Promise.resolve(kind === 'history' ? history(asked) : track(asked)));
        loadSummary.mockImplementation((asked) => Promise.resolve(summary(asked)));
        loadCallPicks.mockImplementation((asked) => Promise.resolve(callPicksOf(asked)));
        loadStatePicks.mockResolvedValue(statePicksOf());

        const view = await open(name);
        const page = document.querySelector('.model-page');
        const drawn = {
            text: page.textContent,
            shape: [...page.querySelectorAll('*')].map((each) => `${each.tagName}.${each.getAttribute('class') || ''}`),
            cards: textsOf('.model-card h5', page),
            reports: loadReport.mock.calls.slice(),
            summaries: loadSummary.mock.calls.slice(),
            calls: loadCallPicks.mock.calls.concat(loadStatePicks.mock.calls).map((call) => call[0]),
        };

        view.unmount();

        return drawn;
    }

    it.each(PAGES.map(([name]) => name))('draws %s\'s page as format 16\'s listing does, asks for the same, and never for the chip equipment calls', async (name) => {
        const before = await drawnOver(format16ListingOf(), name);
        const after = await drawnOver(format20ListingOf(), name);

        expect(after).toEqual(before);
        expect(loadChipPicks).not.toHaveBeenCalled();
    });

    it.each(PAGES.map(([name]) => name))('draws %s\'s page from format 21, in which that model has a 20-day hold, as from format 20 (#395)', async (name) => {
        const before = await drawnOver(format20ListingOf(), name);
        const after = await drawnOver(format21ListingOf(), name);

        expect(after).toEqual(before);
        expect(loadChipPicks).not.toHaveBeenCalled();
    });

    it.each(PAGES.map(([name]) => name))('draws %s\'s page from format 22, beside the VIX moves models, as from format 21, and never asks for their calls (#398)', async (name) => {
        const before = await drawnOver(format21ListingOf(), name);
        const after = await drawnOver(format22ListingOf(), name);

        expect(after).toEqual(before);
        expect(loadVixPicks).not.toHaveBeenCalled();
    });

    it.each([
        ['mlp-refinery-floods', ['mlp-refinery-floods'], ['mlp-refinery-floods']],
        ['tables-gnn', [], []],
        ['tables-pairs', [], []],
    ])('asks for %s\'s history and track record, a refiner model\'s summary and calls with them, and nothing else', async (name, summaries, calls) => {
        const drawn = await drawnOver(format20ListingOf(), name);

        expect(drawn.reports.filter((call) => call[0] === name)).toEqual([[name, 'history', 20], [name, 'track-record', 20]]);
        expect(drawn.summaries).toEqual(summaries.map((asked) => [asked]));
        expect(drawn.calls).toEqual(calls);
        expect(loadChipPicks).not.toHaveBeenCalled();
        expect(loadOptionPicks).not.toHaveBeenCalled();
    });

    it.each(PAGES.map(([name]) => name).filter((name) => name !== 'tables-gnn'))('closes %s\'s page with How it works, as before', async (name) => {
        const { cards } = await drawnOver(format20ListingOf(), name);

        expect(cards[cards.length - 1]).toBe('How it works');
        expect(cards).not.toContain('How it’s graded');
    });
});

describe('the VIX moves models\' pages (#398)', () => {
    const TRAINED = [TREES_VIX, MLP_VIX];

    //
    // the nine parts of each, each by its heading: its header by the model's name, its
    // hold picker by its own, its cards by their region's, and its foot by its words
    //
    const CALL = 'Tonight’s call';
    const TRACK = 'Track record';
    const PAST = 'Before it started';
    const GRADED = 'How it’s graded';
    const FOOT = 'The model’s guesses, not trading advice.';
    const partsFor = (name) => [name, 'Hold', CALL, 'Summary', TRACK, PAST, 'When', GRADED, FOOT];

    //
    // the pages' views: each model with 0, 2, 12 and 81 nights of 5-day results, on
    // either hold
    //
    const MOMENTS = [0, 2, 12, 81];
    const VIEWS = VIX_MODELS.flatMap((name) => MOMENTS.flatMap((nights) => [[name, nights, 5], [name, nights, 20]]));

    //
    // the words of its parts, by the hold they are of
    //
    const HOLD_LINES = {
        5: '5-day hold: whether the VIX closes higher 5 trading days later than it closed that day. Scored that night.',
        20: '20-day hold: whether the VIX closes higher 20 trading days later than it closed that day. Scored that night.',
    };
    const FIRST_RESULTS = {
        5: 'Its first result comes in on Mon, Jan 11.',
        20: 'Its first result comes in on Tue, Feb 2.',
    };
    const TRACK_LINES = {
        5: 'The share of its 5-day calls that were right so far, night by night since it started. Pick a night to see its numbers.',
        20: 'The share of its 20-day calls that were right so far, night by night since it started. Pick a night to see its numbers.',
    };
    const NO_CALL = 'No call scored yet';
    const SCORE_NOTE = 'The share of its calls that were right, over every scored night since it started. Higher is better. The baseline is one simple guess, the same for all three models, scored on the same nights.';
    const COUNT_NOTE = 'Nights next to each other share most of their days, so this counts for less than it looks.';

    //
    // what the Track record says of the newest night with a result: with 2 and 12
    // nights, the two trained models' over 5 days, called alike; and on May 8, by the
    // model and then the hold, as how the test on past years went is
    //
    const EARLY_NIGHTS = {
        2: 'Night of Tue, Jan 5: up, and wrong. The VIX closed at 17.38 that day and at 16.25 on Tue, Jan 12.',
        12: 'Night of Wed, Jan 20: up, and right. The VIX closed at 17.46 that day and at 18.12 on Wed, Jan 27.',
    };
    const NEWEST_NIGHTS = {
        [TREES_VIX]: {
            5: 'Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.',
            20: 'Night of Fri, Apr 9: down, and right. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.',
        },
        [MLP_VIX]: {
            5: 'Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.',
            20: 'Night of Fri, Apr 9: up, and wrong. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.',
        },
        [FORMULA_VIX]: {
            5: 'Night of Fri, Apr 30: up, and right. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.',
            20: 'Night of Fri, Apr 9: no call. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.',
        },
    };
    const PAST_LINES = {
        [TREES_VIX]: {
            5: '1996 to 2026: right on 60.4% of 7,776 nights. Baseline: 58.2%. Ahead of it in 25 of 31 years, behind in 6.',
            20: '1996 to 2026: right on 61.2% of 7,761 nights. Baseline: 57.9%. Ahead of it in 22 of 31 years, behind in 9.',
        },
        [MLP_VIX]: {
            5: '1996 to 2026: right on 59.8% of 7,776 nights. Baseline: 58.2%. Ahead of it in 21 of 31 years, behind in 9.',
            20: '1996 to 2026: right on 60.5% of 7,761 nights. Baseline: 57.9%. Ahead of it in 20 of 31 years, behind in 10.',
        },
        [FORMULA_VIX]: {
            5: '1996 to 2026: right on 68.6% of its 899 calls. Baseline on the same nights: 63.5%. Ahead of it in 11 of the 28 years with a call, behind in 6.',
            20: '1996 to 2026: right on 73.8% of its 898 calls. Baseline on the same nights: 63.0%. Ahead of it in 12 of the 28 years with a call, behind in 2.',
        },
    };

    //
    // how each is graded, every paragraph after its words in bold
    //
    const COUNTS = 'What counts. Each call says whether the VIX will close higher on a later day than it closed that day. The score is the share of calls that were right since the model started, and the baseline is scored on the same nights. A night the VIX closes exactly where it was doesn’t count.';
    const TRAINED_LINES = [
        COUNTS,
        'Why two holds. Each night has a call for 5 trading days and one for 20. The shorter one is judged sooner, so it comes first.',
        'When it’s retrained. On the first night of each month, from scratch. The new version always goes live.',
    ];
    const FORMULA_LINES = [
        `${COUNTS} Nor does a night without a call.`,
        'Why two holds. Each call is scored after 5 trading days and after 20. The shorter one is judged sooner, so it comes first.',
        'Why it never trains. It’s a formula: nothing in it is learned from data. A change to it would be a new model with its own name.',
    ];

    //
    // by how many nights have a 5-day result, the days its When card has: the night of
    // the newest call, and the day each hold ends; where the VIX closed that night; and
    // each model's call then, as a signed-in reader reads it. What one signed out reads
    // in its place is a title and the line under it
    //
    const DAYS = {
        0: ['Mon, Jan 4', 'Mon, Jan 11', 'Tue, Feb 2'],
        2: ['Tue, Jan 12', 'Wed, Jan 20', 'Wed, Feb 10'],
        12: ['Wed, Jan 27', 'Wed, Feb 3', 'Thu, Feb 25'],
        81: ['Fri, May 7', 'Fri, May 14', 'Mon, Jun 7'],
    };
    const CLOSES = { 0: '17.35', 2: '16.25', 12: '18.12', 81: '16.20' };
    const called = (nights, ...said) => {
        const [night, five, twenty] = DAYS[nights];

        return [
            `The VIX closed at ${CLOSES[nights]} on ${night}.`,
            `5 days: ${said[0]} higher than that on ${five}.`,
            `20 days: ${said[1]} higher than that on ${twenty}.`,
        ].join('');
    };
    const chance = (way, share) => `${way}. A ${share} chance that it closes`;
    const uncalled = (nights) => `No call for ${DAYS[nights][0]}.It makes one only on some nights.`;
    const CALLS = {
        [TREES_VIX]: {
            0: called(0, chance('down', '43.9%'), chance('down', '48.4%')),
            2: called(2, chance('up', '52.4%'), chance('up', '51.0%')),
            12: called(12, chance('up', '54.4%'), chance('up', '55.8%')),
            81: called(81, chance('up', '53.4%'), chance('down', '43.9%')),
        },
        [MLP_VIX]: {
            0: called(0, chance('up', '53.0%'), chance('up', '58.0%')),
            2: called(2, chance('up', '58.6%'), chance('up', '56.9%')),
            12: called(12, chance('up', '53.9%'), chance('up', '60.9%')),
            81: called(81, chance('up', '57.2%'), chance('down', '43.0%')),
        },
        [FORMULA_VIX]: { 0: uncalled(0), 2: uncalled(2), 12: called(12, 'up,', 'up,'), 81: uncalled(81) },
    };
    const SIGN_IN = 'Sign in to see tonight’s callIts newest call is for signed-in readers. Sign in or Sign up.';

    //
    // the calls up to the night of Mon, May 3, for a model that has said nothing on the
    // four nights since, and what the page says of the newest of them, that night's
    //
    const olderCalls = () => vixPicksOf().filter((row) => row.day <= '2027-05-03');
    const OLDER_CALL = 'The VIX closed at 15.91 on Mon, May 3.5 days: down. A 47.0% chance that it closes higher than that on Mon, May 10.20 days: up. A 54.9% chance that it closes higher than that on Tue, Jun 1.';
    const OLDER_DAYS = ['Mon, May 3', 'Mon, May 10', 'Tue, Jun 1'];

    //
    // format 22's listing at each moment
    //
    const LISTINGS = Object.fromEntries(MOMENTS.map((nights) => [nights, format22ListingOf({ nights: nights })]));

    //
    // what the page of the model `name` is given with `nights` of 5-day results: New
    // York's today, the listing, its track record and its summary, and a reader signed
    // out, or with `reader` signed in, for whom the api has its calls -- or what a case
    // gives in their place, any of them a promise it holds back
    //
    function vixes({ name = TREES_VIX, nights = 81, listing, track, summary, reader = false, calls } = {}) {
        const given = (value, usual) => Promise.resolve(value === undefined ? usual({ name: name, nights: nights }) : value);

        mockToday = vixToday(nights);
        loadListing.mockImplementation(() => given(listing, () => LISTINGS[nights]));
        loadReport.mockImplementation((asked, kind) => (kind === 'history' ? Promise.resolve([]) : given(track, vixTrackOf)));
        loadSummary.mockImplementation(() => given(summary, vixSummaryOf));
        signedIn.mockImplementation(() => Promise.resolve(reader));
        loadVixPicks.mockImplementation(() => given(calls, vixPicksOf));
    }

    //
    // May 8's listing with the model `name` as `overrides` make it, and its 5-day hold
    // as `five` does
    //
    function listingWith(overrides, five = {}, name = TREES_VIX) {
        const listing = LISTINGS[81];

        return {
            ...listing,
            models: listing.models.map((model) => (model.name === name
                ? { ...model, holds: { ...model.holds, '5d': { ...model.holds['5d'], ...five } }, ...overrides }
                : model)),
        };
    }

    //
    // the page at its own address with the site's store behind it, which keeps the hold,
    // so picking one on the page switches it. The store starts on `hold`, as another
    // model's page left it, or cold
    //
    async function openWithStore({ name = TREES_VIX, hold } = {}) {
        const store = createStore(combineReducers({ model: modelReducer }));
        let view;

        if (hold) {
            store.dispatch(setModelHold(hold));
        }

        await act(async () => {
            view = render(
                <Provider store={store}>
                    <MemoryRouter initialEntries={[`/model/${name}`]}>
                        <Routes>
                            <Route path='/model/:model' element={<ModelPageState />} />
                        </Routes>
                    </MemoryRouter>
                </Provider>
            );
        });

        return { ...view, store: store };
    }

    async function choose(label) {
        await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: label }));
    }

    //
    // the page's parts from the top down, but for the way back over them, the hold's
    // line, which is its picker's, and what only a screen reader is told; what each is
    // headed; and the one with a heading
    //
    const page = () => document.querySelector('.model-page');
    const own = () => [...page().children].filter((part) => !part.matches('.model-back, .model-hold-line, .visually-hidden'));
    const headingOf = (part) => {
        if (part.matches('.model-controls')) {
            return within(part).getAllByRole('group').map((group) => group.getAttribute('aria-label')).join(', ');
        }

        return part.matches('.model-summary') ? part.getAttribute('aria-label') : (part.querySelector('h4, h5, .model-stat-label') || part).textContent;
    };
    const parts = () => own().map(headingOf);
    const partOf = (heading) => own().find((part) => headingOf(part) === heading);

    const holdLine = () => document.querySelector('.model-page > .model-hold-line').textContent;
    const underTitle = (heading) => textsOf('.model-card-sub', partOf(heading));
    const nightLine = () => within(partOf(TRACK)).getByText(/^Night of /).textContent;
    const labels = () => textsOf('.model-summary-cards .model-stat-label');
    const lines = (label) => textsOf('.model-stat-head > *', cardOf(label));
    const boxes = () => [...document.querySelectorAll('.model-summary-boxes .stream-focus-figure')];
    const nameIn = (box) => box.querySelector('.stream-focus-figure-label');
    const valueIn = (box) => box.querySelector('.stream-focus-figure-value');
    const details = () => textsOf('.model-summary-details > *');
    const callText = () => partOf(CALL).textContent;
    const whenText = () => partOf('When').textContent;
    const whenOn = ([made, five, twenty]) => ['When', 'Call', made, 'made that night', '5 days', five, 'scored that night', '20 days', twenty, 'scored that night'].join('');

    describe('their nine parts', () => {
        it.each(VIEWS.flatMap((view) => [[...view, 'out'], [...view, 'in']]))(
            'are in order on %s\'s after %i nights on the %i-day hold, signed %s, with its call and its days the same on either hold',
            async (name, nights, hold, signed) => {
                vixes({ name: name, nights: nights, reader: signed === 'in' });
                await open(name, { hold: hold });

                expect(parts()).toEqual(partsFor(name));
                expect(picked('Hold')).toEqual([`${hold} days`]);
                expect(holdLine()).toBe(HOLD_LINES[hold]);
                expect(callText()).toBe(`${CALL}${signed === 'in' ? CALLS[name][nights] : SIGN_IN}`);
                expect(whenText()).toBe(whenOn(DAYS[nights]));
                expect(partOf(PAST)).toHaveTextContent(PAST_LINES[name][hold]);
            },
        );

        it.each(VIX_MODELS)('are of the hold picked, and say when the first result comes in, or that no call is scored yet, in place of the track record\'s chart: %s\'s', async (name) => {
            for (const nights of MOMENTS) {
                vixes({ name: name, nights: nights });

                const view = await openWithStore({ name: name });

                for (const hold of [5, 20]) {
                    await choose(`${hold} days`);

                    const waits = nights === 0 || (hold === 20 && nights < 81);
                    const none = name === FORMULA_VIX && nights < 81;

                    if (waits || none) {
                        expect(partOf(TRACK).textContent).toBe(`${TRACK}${waits ? FIRST_RESULTS[hold] : `${NO_CALL}.`}`);
                        expect(within(partOf(TRACK)).queryByRole('img')).toBeNull();
                    } else {
                        expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
                        expect(within(partOf(TRACK)).getByRole('img')).toBeInTheDocument();
                        expect(nightLine()).toBe(EARLY_NIGHTS[nights] || NEWEST_NIGHTS[name][hold]);
                    }
                }

                view.unmount();
            }
        });

        it.each([5, 20])('name the day of the first result on the %i-day hold through that day, and none once it has gone by with nothing in', async (hold) => {
            const [due, late] = { 5: ['2027-01-11', '2027-01-12'], 20: ['2027-02-02', '2027-02-03'] }[hold];
            const label = `Up/down accuracy, ${hold}-day hold`;

            vixes({ nights: 0 });
            mockToday = due;

            const view = await open(TREES_VIX, { hold: hold });

            expect(partOf(TRACK).textContent).toBe(`${TRACK}${FIRST_RESULTS[hold]}`);
            expect(lines(label)).toEqual([label, '–', FIRST_RESULTS[hold], SCORED_LINE]);

            view.unmount();
            mockToday = late;
            await open(TREES_VIX, { hold: hold });

            expect(partOf(TRACK).textContent).toBe(`${TRACK}No nights scored yet.`);
            expect(lines(label)).toEqual([label, '–', 'No nights scored yet.', SCORED_LINE]);
            expect(page()).not.toHaveTextContent(/comes in on/);
        });

        it.each([
            ...TRAINED.map((name) => [name, TRAINED_LINES, ['What counts.', 'Why two holds.', 'When it’s retrained.']]),
            [FORMULA_VIX, FORMULA_LINES, ['What counts.', 'Why two holds.', 'Why it never trains.']],
        ])('close with how it\'s graded, in three paragraphs that each start in bold, and its foot: %s\'s', async (name, graded, leads) => {
            vixes({ name: name });
            await open(name);

            expect(textsOf('.model-how-text', partOf(GRADED))).toEqual(graded);
            expect(textsOf('.model-how-text strong', partOf(GRADED))).toEqual(leads);
            expect(page().lastElementChild.textContent).toBe(FOOT);
        });

        it.each([[81, 5], [0, 20]])('fold where they are the track record, the test on past years or how it\'s graded, each on its own, after %i nights on the %i-day hold', async (nights, hold) => {
            vixes({ nights: nights, reader: true });
            await open(TREES_VIX, { hold: hold });

            const folding = [TRACK, PAST, GRADED];
            const headed = (selector) => own().filter((part) => part.querySelector(selector)).map(headingOf);

            expect(headed('.model-fold')).toEqual(folding);

            for (const heading of folding) {
                await userEvent.click(within(partOf(heading)).getByRole('button', { name: heading }));

                expect(partOf(heading).textContent).toBe(heading);
                expect(headed('.model-fold[aria-expanded="false"]')).toEqual(folding.slice(0, folding.indexOf(heading) + 1));
            }

            expect(parts()).toEqual(partsFor(TREES_VIX));
        });
    });

    describe('their header', () => {
        it.each([
            [TREES_VIX, 'Boosted trees'],
            [MLP_VIX, 'MLP'],
            [FORMULA_VIX, 'Formula'],
        ])('has %s\'s name, how far it has come by its 5-day results, its type, %s, its category and its description, and no bell, for a reader who holds one too', async (name, type) => {
            listSubscriptions.mockResolvedValue([{ model: name, alarm: 'live', since: '2027-02-01T12:00:00Z', terms: '2026-10' }]);

            for (const [nights, status] of [[0, 'New'], [2, 'New · day 2 of 20'], [12, 'New · day 12 of 20'], [81, 'Live']]) {
                vixes({ name: name, nights: nights, reader: true });

                const view = await open(name, { hold: 20 });

                expect(textsOf('.model-heading > *')).toEqual([name, status, type, 'Finance']);
                expect(textsOf('.model-intro > :not(.model-heading)')).toEqual([vixModelOf({ name: name }).description]);
                expect(page().querySelector('a[href$="/alarm"]')).toBeNull();
                view.unmount();
            }
        });
    });

    describe('their hold picker', () => {
        it('offers 5 days, picked, and 20, with a note on what a hold is, and stands alone, as the page has one score', async () => {
            vixes();
            await open(TREES_VIX);

            expect(choices('Hold')).toEqual(['5 days', '20 days']);
            expect(picked('Hold')).toEqual(['5 days']);
            expect(holdLine()).toBe(HOLD_LINES[5]);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How far ahead each call looks.');
            expect(screen.queryByRole('group', { name: 'Score' })).toBeNull();
            expect(screen.queryByRole('combobox', { name: 'Score' })).toBeNull();
        });

        it.each(VIX_MODELS)('grays out neither hold on %s\'s page, whichever has no result yet', async (name) => {
            for (const nights of MOMENTS) {
                vixes({ name: name, nights: nights });

                const view = await open(name, { hold: 20 });

                expect(grayed('Hold')).toEqual([]);
                expect(picked('Hold')).toEqual(['20 days']);
                view.unmount();
            }
        });

        it('opens on 20 days where another model\'s page was left on it, and on 5 for every hold it doesn\'t have', async () => {
            vixes();

            for (const [hold, opened] of [[20, 20], [5, 5], [1, 5], [3, 5], [30, 5], ['combined', 5], ['3m', 5], ['15m', 5]]) {
                const view = await open(TREES_VIX, { hold: hold });

                expect([hold, picked('Hold'), holdLine()]).toEqual([hold, [`${opened} days`], HOLD_LINES[opened]]);
                view.unmount();
            }
        });

        it('shares the hold with the site\'s other pages: 20 days as a stock model\'s left it, then 5 once it is picked here', async () => {
            vixes();

            const { store } = await openWithStore({ hold: 20 });

            expect(picked('Hold')).toEqual(['20 days']);

            await choose('5 days');

            expect(picked('Hold')).toEqual(['5 days']);
            expect(store.getState().model.hold).toBe(5);

            await act(async () => store.dispatch(setModelHold(3)));

            expect(picked('Hold')).toEqual(['5 days']);
            expect(holdLine()).toBe(HOLD_LINES[5]);
        });

        it('hands up a hold in trading days', async () => {
            const onHold = jest.fn();

            vixes();
            await open(TREES_VIX, { onHold: onHold });
            await choose('20 days');

            expect(onHold.mock.calls).toEqual([[20]]);
        });

        it('is the same, with its note and its line, where the listing doesn\'t name its task', async () => {
            vixes({ listing: { ...LISTINGS[81], tasks: LISTINGS[81].tasks.filter((task) => task.id !== 'vix-moves') } });
            await open(TREES_VIX);

            expect(choices('Hold')).toEqual(['5 days', '20 days']);
            expect(holdLine()).toBe(HOLD_LINES[5]);
            expect(document.querySelector('.model-holds > .model-control-label')).toHaveAccessibleDescription('How far ahead each call looks.');
            expect(within(cardOf('Up/down accuracy, 5-day hold')).getByText('Up/down accuracy, 5-day hold')).toHaveAccessibleDescription(SCORE_NOTE);
            expect(parts()).toEqual(partsFor(TREES_VIX));
        });

        it('switches every part of the hold to the one picked, and leaves tonight\'s call and its days as they are', async () => {
            vixes({ reader: true });
            await openWithStore();

            for (const hold of [5, 20, 5]) {
                await choose(`${hold} days`);

                expect(picked('Hold')).toEqual([`${hold} days`]);
                expect(holdLine()).toBe(HOLD_LINES[hold]);
                expect(labels()).toEqual([`Up/down accuracy, ${hold}-day hold`, 'Live version', 'Calls']);
                expect(lines('Calls')).toEqual(['Calls', hold === 5 ? '81 nights' : '67 nights']);
                expect(underTitle(TRACK)).toEqual([TRACK_LINES[hold]]);
                expect(nightLine()).toBe(NEWEST_NIGHTS[TREES_VIX][hold]);
                expect(underTitle(PAST)).toEqual([PAST_LINES[TREES_VIX][hold]]);
                expect(callText()).toBe(`${CALL}${CALLS[TREES_VIX][81]}`);
                expect(whenText()).toBe(whenOn(DAYS[81]));
                expect(parts()).toEqual(partsFor(TREES_VIX));
            }
        });

        it('keeps the night picked in the track record, and the year in the test, as it changes', async () => {
            vixes();
            await openWithStore();
            await userEvent.click(within(partOf(TRACK)).getByRole('button', { name: '‹ Night before' }));
            await userEvent.click(within(partOf(PAST)).getByRole('button', { name: '2005' }));

            expect(nightLine()).toBe('Night of Thu, Apr 29: up. The VIX closed exactly where it was, at 16.05, so this night doesn’t count.');

            await choose('20 days');

            expect(nightLine()).toBe('Night of Thu, Apr 29: not in yet. Its 20 days end on Thu, May 27, and it’s scored that night.');
            expect(partOf(PAST)).toHaveTextContent('2005: right on 63.9% of 249 nights. Baseline: 55.4%.');
        });
    });

    describe('their three cards', () => {
        const SCORE = (hold) => `Up/down accuracy, ${hold}-day hold`;

        //
        // each view's figure, the line under it, how the figure is colored, and its
        // count of nights, or for the formula of its calls among them
        //
        it.each([
            [TREES_VIX, 0, 5, '–', FIRST_RESULTS[5], null, '–'],
            [TREES_VIX, 0, 20, '–', FIRST_RESULTS[20], null, '–'],
            [TREES_VIX, 2, 5, '50.0%', '▲ 50.0 pts better than baseline, 0.0%', 'good', '2 nights'],
            [TREES_VIX, 2, 20, '–', FIRST_RESULTS[20], null, '–'],
            [TREES_VIX, 12, 5, '50.0%', '▼ 8.3 pts worse than baseline, 58.3%', 'bad', '12 nights'],
            [TREES_VIX, 12, 20, '–', FIRST_RESULTS[20], null, '–'],
            [TREES_VIX, 81, 5, '60.5%', '▲ 2.5 pts better than baseline, 58.0%', 'good', '81 nights'],
            [TREES_VIX, 81, 20, '61.2%', '▲ 3.0 pts better than baseline, 58.2%', 'good', '67 nights'],
            [MLP_VIX, 2, 5, '0.0%', 'level with baseline, 0.0%', null, '2 nights'],
            [MLP_VIX, 12, 5, '66.7%', '▲ 8.3 pts better than baseline, 58.3%', 'good', '12 nights'],
            [MLP_VIX, 81, 5, '59.3%', '▲ 1.2 pts better than baseline, 58.0%', 'good', '81 nights'],
            [MLP_VIX, 81, 20, '59.7%', '▲ 1.5 pts better than baseline, 58.2%', 'good', '67 nights'],
            [FORMULA_VIX, 0, 5, '–', FIRST_RESULTS[5], null, '–'],
            [FORMULA_VIX, 2, 5, '–', NO_CALL, null, '0 of 2 nights'],
            [FORMULA_VIX, 12, 5, '–', NO_CALL, null, '0 of 12 nights'],
            [FORMULA_VIX, 12, 20, '–', FIRST_RESULTS[20], null, '–'],
            [FORMULA_VIX, 81, 5, '66.7%', '▲ 11.1 pts better than baseline, 55.6%', 'good', '9 of 81 nights'],
            [FORMULA_VIX, 81, 20, '71.4%', '▲ 14.3 pts better than baseline, 57.1%', 'good', '7 of 67 nights'],
        ])('are %s\'s score, its live version and its nights, after %i nights on the %i-day hold, and on a phone three boxes over their other lines: %s, %s', async (name, nights, hold, figure, line, tone, count) => {
            vixes({ name: name, nights: nights });
            await open(name, { hold: hold });

            const label = SCORE(hold);
            const live = name === FORMULA_VIX || nights < 81 ? 'Jan 5' : 'May 4';

            expect(labels()).toEqual([label, 'Live version', 'Calls']);
            expect(lines(label)).toEqual([label, figure, line, SCORED_LINE]);
            expect(lines('Calls')).toEqual(['Calls', count]);
            expect(phoneBoxes()).toEqual([['Up/down accuracy', figure], ['Live version', live], ['Calls', count.replace(' nights', '')]]);
            expect(boxes()[0].querySelectorAll('.stream-focus-figure-good, .stream-focus-figure-bad')).toHaveLength(tone ? 1 : 0);

            if (tone) {
                expect(valueIn(boxes()[0])).toHaveClass(`stream-focus-figure-${tone}`);
                expect(cardOf(label).querySelector('.model-stat-detail')).toHaveClass(`model-gap-${tone === 'good' ? 'better' : 'worse'}`);
            } else {
                expect(cardOf(label).querySelector('.model-stat-detail')).toHaveClass('model-gap-level');
            }

            //
            // a phone's line has the score's name before how it stands, and nothing
            // before when a result comes in
            //
            expect(details().slice(0, 2)).toEqual([figure === '–' ? line : `${label}: ${line}`, SCORED_LINE]);
        });

        it.each([
            [TREES_VIX, 81, 'May 4', 'a monthly retrain', 'Dec 1990 – Apr 2027'],
            [MLP_VIX, 81, 'May 4', 'a monthly retrain', 'Dec 1990 – Apr 2027'],
            [TREES_VIX, 12, 'Jan 5', 'its first version', 'Dec 1990 – Dec 2026'],
            [MLP_VIX, 0, 'Jan 5', 'its first version', 'Dec 1990 – Dec 2026'],
            [FORMULA_VIX, 81, 'Jan 5', 'a formula: it never trains', null],
            [FORMULA_VIX, 0, 'Jan 5', 'a formula: it never trains', null],
        ])('say the day %s\'s version went live, after %i nights: %s, %s, and what it was trained on, %s', async (name, nights, day, detail, trained) => {
            vixes({ name: name, nights: nights });
            await open(name);

            expect(lines('Live version')).toEqual(['Live version', day, detail, ...(trained ? [`Trained on ${trained}`] : [])]);
            expect(details().slice(2)).toEqual([detail, ...(trained ? [trained] : [])].map((words) => expect.stringContaining(words)));
        });

        it('say what the score is, and why its count is less than it looks, from their names, and on a phone from its boxes\'', async () => {
            vixes({ name: FORMULA_VIX });
            await open(FORMULA_VIX, { hold: 20 });

            expect(within(cardOf(SCORE(20))).getByText(SCORE(20))).toHaveAccessibleDescription(SCORE_NOTE);
            expect(within(cardOf('Calls')).getByText('Calls')).toHaveAccessibleDescription(COUNT_NOTE);
            expect(nameIn(boxes()[0])).toHaveAccessibleDescription(SCORE_NOTE);
            expect(nameIn(boxes()[2])).toHaveAccessibleDescription(COUNT_NOTE);
            expect(CALLS_NOTE).toBe(COUNT_NOTE);
        });

        it('say one night as one', async () => {
            vixes({ nights: 2, listing: listingWith({ scored_days: 1 }, { days: 1 }) });
            await open(TREES_VIX);

            expect(lines('Calls')).toEqual(['Calls', '1 night']);
        });

        it.each([
            [0.5802, '58.0%', 'level with baseline, 58.0%', 'level'],
            [0.5432, '54.3%', '▼ 3.7 pts worse than baseline, 58.0%', 'worse'],
            [0.642, '64.2%', '▲ 6.2 pts better than baseline, 58.0%', 'better'],
        ])('color the score by how it stands against the baseline\'s: %d, %s, %s', async (share, figure, line, stands) => {
            vixes({ listing: listingWith({}, { score: { acc_up: share } }) });
            await open(TREES_VIX);

            expect(lines(SCORE(5))).toEqual([SCORE(5), figure, line, SCORED_LINE]);
            expect(cardOf(SCORE(5)).querySelector('.model-stat-detail')).toHaveClass(`model-gap-${stands}`);
            expect(details()[0]).toBe(`${SCORE(5)}: ${line}`);
        });

        it('say the score alone where the listing has nothing to set it beside', async () => {
            vixes({ listing: listingWith({ baseline: null }, { baseline: null }) });
            await open(TREES_VIX);

            expect(lines(SCORE(5))).toEqual([SCORE(5), '60.5%', SCORED_LINE]);
            expect(document.querySelector('.model-summary')).not.toHaveTextContent(/baseline/);
            expect(details()[0]).toBe(`${SCORE(5)}: 60.5%`);
        });

        it('hold a bar for the formula\'s calls while its summary is on its way, and a dash where it could not be had, and have a trained model\'s from the listing either way', async () => {
            for (const [summary, bars, count, short] of [[new Promise(() => {}), 1, '', ''], [null, 0, '–', '–']]) {
                vixes({ name: FORMULA_VIX, summary: summary });

                const formula = await open(FORMULA_VIX);

                expect(lines(SCORE(5))[1]).toBe('66.7%');
                expect(lines('Calls')).toEqual(['Calls', count]);
                expect(cardOf('Calls').querySelectorAll('.model-stat-value .graph-pending-bar')).toHaveLength(bars);
                expect(phoneBoxes()[2]).toEqual(['Calls', short]);
                expect(valueIn(boxes()[2]).querySelectorAll('.graph-pending-bar')).toHaveLength(bars);

                formula.unmount();
                vixes({ summary: summary });

                const trained = await open(TREES_VIX);

                expect(lines('Calls')).toEqual(['Calls', '81 nights']);
                expect(phoneBoxes()[2]).toEqual(['Calls', '81']);
                trained.unmount();
            }
        });

        it('say the formula had no call on its scored nights without its summary, which the listing\'s count is enough for', async () => {
            vixes({ name: FORMULA_VIX, nights: 12, summary: null });
            await open(FORMULA_VIX);

            expect(lines('Calls')).toEqual(['Calls', '0 of 12 nights']);
        });
    });

    describe('how far its expected move was off, from format 23 (#403)', () => {
        //
        // the line the score card has, and a phone's under its boxes, for the made-up
        // story's averages on `hold`
        //
        function missOf(name, nights, hold) {
            const { size_miss: miss, usual_size_miss: usual } = vixSummaryOf({ name: name, nights: nights, sized: true }).averages.holds[`${hold}d`];

            return `Expected move off by ${miss.toFixed(1)} pts on average. Always guessing the usual move: off by ${usual.toFixed(1)} pts.`;
        }

        const missed = () => [...document.querySelectorAll('.model-vix-miss')].map((line) => line.textContent);
        const SCORE = (hold) => `Up/down accuracy, ${hold}-day hold`;

        it.each([
            [TREES_VIX, 81, 5],
            [TREES_VIX, 81, 20],
            [MLP_VIX, 81, 5],
            [MLP_VIX, 12, 5],
        ])('says %s\'s after %i nights on the %i-day hold, under how its score stands, and on a phone under its boxes', async (name, nights, hold) => {
            vixes({ name: name, nights: nights, summary: vixSummaryOf({ name: name, nights: nights, sized: true }) });
            await open(name, { hold: hold });

            const line = missOf(name, nights, hold);
            const label = SCORE(hold);

            expect(line).toMatch(/^Expected move off by \d+\.\d pts on average\. Always guessing the usual move: off by \d+\.\d pts\.$/);
            expect(lines(label)).toHaveLength(5);
            expect(lines(label).slice(-2)).toEqual([line, SCORED_LINE]);
            expect(missed()).toEqual([line, line]);
            expect(details().slice(1, 3)).toEqual([line, SCORED_LINE]);
        });

        it('says the first sentence alone where the summary has no usual move\'s', async () => {
            const summary = vixSummaryOf({ sized: true });

            summary.averages.holds['5d'] = { ...summary.averages.holds['5d'], size_miss: 1.24, usual_size_miss: null };
            vixes({ summary: summary });
            await open(TREES_VIX);

            expect(missed()).toEqual(['Expected move off by 1.2 pts on average.', 'Expected move off by 1.2 pts on average.']);
        });

        it.each([
            ['before its first result', TREES_VIX, 0, true],
            ['for a format 22 summary', TREES_VIX, 81, false],
            ['for the formula', FORMULA_VIX, 81, true],
        ])('says nothing of it %s, and the card reads as it did', async (_, name, nights, sized) => {
            vixes({ name: name, nights: nights });

            const before = await open(name);
            const usual = lines(SCORE(5));

            before.unmount();
            vixes({ name: name, nights: nights, summary: vixSummaryOf({ name: name, nights: nights, sized: sized }) });
            await open(name);

            expect(missed()).toEqual([]);
            expect(lines(SCORE(5))).toEqual(usual);
        });

        it('says nothing of it while the summary is on its way, or where it could not be had', async () => {
            for (const summary of [new Promise(() => {}), null]) {
                vixes({ summary: summary });

                const page = await open(TREES_VIX);

                expect(missed()).toEqual([]);
                page.unmount();
            }
        });
    });

    describe('tonight\'s call, and its days', () => {
        it('say the formula\'s where it has one, with no chance', async () => {
            vixes({ name: FORMULA_VIX, reader: true, calls: vixPicksOf({ name: FORMULA_VIX, tonight: 'up' }) });
            await open(FORMULA_VIX);

            expect(callText()).toBe(`${CALL}The VIX closed at 16.20 on Fri, May 7.5 days: up, higher than that on Fri, May 14.20 days: up, higher than that on Mon, Jun 7.`);
        });

        it('offer the ways to sign in to a reader signed out, with nothing private asked for', async () => {
            vixes();
            await open(TREES_VIX);

            expect([...partOf(CALL).querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Sign in', '/login'], ['Sign up', '/register']]);
            expect(loadVixPicks).not.toHaveBeenCalled();
        });

        it('wait for the calls, with the newest trading day\'s days until they are in, and are both the calls\' from then on: an older night\'s where the model has said nothing since', async () => {
            const calls = deferred();

            vixes({ reader: true, calls: calls.promise });
            await open(TREES_VIX);

            expect(within(partOf(CALL)).getByRole('status').textContent).toBe('Loading the calls…');
            expect(partOf(CALL)).not.toHaveTextContent(/sign in|no calls yet/i);
            expect(whenText()).toBe(whenOn(DAYS[81]));

            await act(async () => calls.resolve(olderCalls()));

            expect(callText()).toBe(`${CALL}${OLDER_CALL}`);
            expect(whenText()).toBe(whenOn(OLDER_DAYS));
        });

        it('wait while the reader\'s session is looked at, and ask for nothing until it is known', async () => {
            const session = deferred();

            vixes();
            signedIn.mockReturnValue(session.promise);
            await open(TREES_VIX);

            expect(within(partOf(CALL)).getByRole('status')).toBeInTheDocument();
            expect(partOf(CALL)).not.toHaveTextContent(/sign in/i);
            expect(loadVixPicks).not.toHaveBeenCalled();

            await act(async () => session.resolve(true));

            expect(callText()).toBe(`${CALL}${CALLS[TREES_VIX][81]}`);
            expect(loadVixPicks).toHaveBeenCalledTimes(1);
        });

        it.each([
            ['the ways to sign in where the api no longer takes the reader\'s session', 'signed-out', SIGN_IN],
            ['that there are none yet where the api has none', 'none', 'No calls yettrees-vix hasn’t published any calls yet.'],
            ['that they could not be read where they could not', 'failed', 'The calls could not be read. Try again in a few minutes.'],
        ])('say %s, with the newest trading day\'s days', async (which, calls, said) => {
            vixes({ reader: true, calls: calls });
            await open(TREES_VIX);

            expect(callText()).toBe(`${CALL}${said}`);
            expect(whenText()).toBe(whenOn(DAYS[81]));
            expect(parts()).toEqual(partsFor(TREES_VIX));
        });

        it.each([['in', true], ['out', false]])('are named tonight\'s for no model that has retired, whose days are its last night\'s, signed %s', async (signed, reader) => {
            vixes({ reader: reader, calls: 'none', listing: listingWith({ retired: '2027-03-01' }) });
            await open(TREES_VIX);

            expect(parts()).toEqual(partsFor(TREES_VIX).filter((part) => part !== CALL));
            expect(screen.queryByText('Sign in to see tonight’s call')).toBeNull();
            expect(whenText()).toBe(whenOn(['Fri, Feb 26', 'Fri, Mar 5', 'Mon, Mar 29']));
            expect(page().querySelector('a[href$="/alarm"]')).toBeNull();
        });

        it.each([['in', true], ['out', false]])('are where a link to them lands, once, for a reader signed %s', async (signed, reader) => {
            const scrolled = [];

            Element.prototype.scrollIntoView = function scrollIntoView(options) {
                scrolled.push([this.id, options]);
            };
            window.history.replaceState(null, '', `/model/${TREES_VIX}#calls`);

            try {
                vixes({ reader: reader });
                await openWithStore();
                await choose('20 days');

                expect(partOf(CALL).id).toBe('calls');
                expect(scrolled).toEqual([['calls', { block: 'start' }]]);
            } finally {
                delete Element.prototype.scrollIntoView;
                window.history.replaceState(null, '', '/');
            }
        });
    });

    describe('what they ask for', () => {
        it.each(VIX_MODELS.flatMap((name) => [[name, 'in'], [name, 'out']]))('is %s\'s track record and summary, each once, and its calls for a reader signed in alone: signed %s', async (name, signed) => {
            vixes({ name: name, reader: signed === 'in' });
            await openWithStore({ name: name });
            await choose('20 days');
            await choose('5 days');

            expect(loadReport.mock.calls.map((call) => call.slice(0, 2))).toEqual([[name, 'track-record']]);
            expect(loadSummary.mock.calls).toEqual([[name]]);
            expect(loadVixPicks.mock.calls.map((call) => call[0])).toEqual(signed === 'in' ? [name] : []);
            [loadCallPicks, loadChipPicks, loadOptionPicks, loadStatePicks].forEach((load) => expect(load).not.toHaveBeenCalled());
        });

        it('has a placeholder in its place while it is on its way', async () => {
            vixes({ track: new Promise(() => {}), summary: new Promise(() => {}) });
            await open(TREES_VIX);

            expect(parts()).toEqual(partsFor(TREES_VIX));
            expect(screen.getAllByRole('status').map((line) => line.textContent)).toContain('Loading the track record…');
            expect([TRACK, PAST].map((heading) => partOf(heading).getAttribute('aria-hidden'))).toEqual(['true', 'true']);
        });

        it.each(VIX_MODELS.flatMap((name) => [[name, 81], [name, 0]]))('is said to be missing where it could not be had, in its place, over the rest of the page: %s\'s after %i nights', async (name, nights) => {
            vixes({ name: name, nights: nights, summary: null });

            const view = await open(name);

            expect(parts()).toEqual(partsFor(name).map((part) => (part === PAST ? 'The summary could not be loaded.' : part)));

            view.unmount();
            vixes({ name: name, nights: nights, track: null });
            await open(name);

            expect(parts()).toEqual(partsFor(name).map((part) => (part === TRACK ? 'The track record could not be loaded.' : part)));
        });

        it('leaves out the test on past years where the summary has none, or none on the hold', async () => {
            const { check, ...summary } = vixSummaryOf();
            const without = partsFor(TREES_VIX).filter((part) => part !== PAST);

            vixes({ summary: { ...summary, check: null } });

            const view = await openWithStore();

            expect(parts()).toEqual(without);

            view.unmount();
            vixes({ summary: { ...summary, check: { ...check, holds: { ...check.holds, '20d': null } } } });
            await openWithStore();

            expect(parts()).toEqual(partsFor(TREES_VIX));

            await choose('20 days');

            expect(parts()).toEqual(without);
        });

        it('is let go once the page has gone, and a session known only then has no calls asked for', async () => {
            const session = deferred();
            const [track, summary, calls] = [deferred(), deferred(), deferred()];

            vixes({ track: track.promise, summary: summary.promise });
            signedIn.mockReturnValue(session.promise);

            const early = await open(TREES_VIX);

            early.unmount();

            await act(async () => session.resolve(true));

            expect(loadVixPicks).not.toHaveBeenCalled();

            vixes({ reader: true, track: track.promise, summary: summary.promise, calls: calls.promise });

            const { unmount } = await open(TREES_VIX);

            unmount();

            await act(async () => {
                track.resolve(vixTrackOf());
                summary.resolve(vixSummaryOf());
                calls.resolve(vixPicksOf());
            });

            expect(loadVixPicks).toHaveBeenCalledTimes(1);
            expect(page()).toBeNull();
        });
    });
});
