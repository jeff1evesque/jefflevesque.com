/**
 * calls-table.test.jsx: a Refiner moves model's newest calls, on its page
 * (#376): the When card beside the calls' card, the calls of a signed-in
 * reader -- the card's title, its line, the table's rows and its key -- of the
 * MLP's two picks and the GNN's one, the newest night's alone of the file's 60,
 * what stands in their place where there are none to show, and a link to
 * '#calls' landing on the card.
 *
 * The model api is replaced at source.js, so each case says what the calls
 * answer, and the session at account-api.js. The calls are the refiner models'
 * as the worker reads them -- see test-support/model-fixtures.js's callPicksOf
 * -- their newest 60 nights, to Wed Jun 23, 2027, whose calls the issue gives,
 * and the page's today is Thu Jun 24, the morning after them, unless a case
 * says otherwise. The page hands the cards the summary's picks, the MLP's two
 * or the GNN's one.
 */

jest.mock('../../../import/layout/model/source.js', () => ({
    loadCallPicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
}));

import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import RefinerCalls, { RefinerWhen, newestCalls, pickName } from '../../../import/layout/model/calls-table.jsx';
import { NO_PICKS, PICKS_FAILED, PICKS_SIGNED_OUT, loadCallPicks } from '../../../import/layout/model/source.js';
import { signedIn } from '../../../import/general/account-api.js';
import { REFINER_MODELS, callPicksOf } from '../../../test-support/model-fixtures.js';

const [MLP, GNN] = REFINER_MODELS;

//
// the page's today, Thu Jun 24, 2027, in New York: its newest night is Wed Jun
// 23, the calls' newest
//
const TODAY = '2027-06-24';

//
// each model's picks as its summary gives them, which the page hands the cards
//
const MLP_PICKS = [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }];
const GNN_PICKS = [{ id: 'VLO', name: 'Valero' }];

//
// the When card's rows for the night of Wed Jun 23, each its name, its day and
// what happens then: bought the next trading day, and sold and scored 20
// trading days after that, past the market's Independence Day on Mon Jul 5
//
const WHEN = [
    ['Made from', 'Wed, Jun 23', 'the flood alerts up to that night'],
    ['Buy', 'Thu, Jun 24', 'at the 9:40 AM ask'],
    ['Sell', 'Fri, Jul 23', 'at the 3:40 PM bid, 20 trading days later'],
    ['Scored', 'Fri, Jul 23', 'that night, once the sell day’s prices are in'],
];

//
// the same, for the newest trading day before another today, by the calendar:
// rows of WHEN's words with these three days -- the night, its buy day and its
// sell day, which it is scored on too
//
function whenOn(night, buy, sell) {
    return [
        [WHEN[0][0], night, WHEN[0][2]],
        [WHEN[1][0], buy, WHEN[1][2]],
        [WHEN[2][0], sell, WHEN[2][2]],
        [WHEN[3][0], sell, WHEN[3][2]],
    ];
}

//
// the line under the card's title, of each pick and of the GNN's one, and the
// key under the table
//
const LINE = 'Whether each pick goes up from the 9:40 AM ask on Thu, Jun 24 to the 3:40 PM bid on Fri, Jul 23.';
const GNN_LINE = 'Whether Valero goes up from the 9:40 AM ask on Thu, Jun 24 to the 3:40 PM bid on Fri, Jul 23.';
const KEY = 'Without the floods: the same model, trained with every flood number set to 0. Where the floods raise the chance it goes up, they pushed the call toward up.';

//
// the table's heads, and Jun 23's rows, as the issue gives them: the MLP calls
// Valero up, 0.6123 against 0.5601 without the floods, and the five refiners
// down, 0.4712 against 0.493; the GNN calls Valero up, 0.5817 against 0.5402
//
const HEADS = ['Pick', 'Call', 'Chance it goes up', 'Without the floods', 'The floods pushed it'];
const MLP_ROWS = [
    ['Valero', 'Up', '61%', '56%', 'toward up'],
    ['Five refiners', 'Down', '47%', '49%', 'toward down'],
];
const GNN_ROWS = [['Valero', 'Up', '58%', '54%', 'toward up']];

//
// the way to sign in, as the card says it to a reader signed out
//
const SIGN_IN = 'Its calls are for signed-in readers. Sign in or Sign up.';

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

//
// what the session and the api answer: whether a reader is signed in, and the
// calls
//
function answer({ reader = true, calls = callPicksOf(MLP) } = {}) {
    signedIn.mockResolvedValue(reader);
    loadCallPicks.mockResolvedValue(calls);
}

//
// the two cards as the page draws them, mlp-refinery-floods' handed its picks
// and today, or what a case hands them
//
function cards(props) {
    return (
        <MemoryRouter>
            <RefinerCalls name={MLP} picks={MLP_PICKS} today={TODAY} {...props} />
        </MemoryRouter>
    );
}

async function open(props = {}) {
    let view;

    await act(async () => {
        view = render(cards(props));
    });

    return view;
}

//
// the When card's rows, each as its name, its day and the line after it
//
function whenRows() {
    return [...document.querySelectorAll('.model-calls .model-picks-when-row')]
        .map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// the calls' card, by its id, and the table's heads and rows, each as its
// cells' text
//
function callsCard() {
    return document.getElementById('calls');
}

function headsShown() {
    return [...document.querySelectorAll('.model-calls-table thead th')].map((head) => head.textContent);
}

function rowsShown() {
    return [...document.querySelectorAll('.model-calls-table tbody tr')]
        .map((row) => [...row.children].map((cell) => cell.textContent));
}

beforeEach(() => {
    signedIn.mockReset();
    loadCallPicks.mockReset();
});

describe('the When card', () => {
    it('says the night the calls are made from, the days each pick is bought and sold, and the night it is scored, each with its weekday', () => {
        render(<RefinerWhen night='2027-06-23' buy='2027-06-24' sell='2027-07-23' />);

        expect(document.querySelector('.model-stat.model-picks-when .model-stat-label')).toHaveTextContent(/^When$/);
        expect([...document.querySelectorAll('.model-picks-when-row')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual(WHEN);
        expect(document.querySelectorAll('.model-picks-when-row .model-picks-when-name')).toHaveLength(4);
        expect(document.querySelectorAll('.model-picks-when-row .model-picks-when-day')).toHaveLength(4);
        expect(document.querySelectorAll('.model-picks-when-row .model-picks-when-time')).toHaveLength(4);
    });

    it('is the newest night of a signed-in reader’s calls, with the days their file gives', async () => {
        answer();
        await open();

        expect(whenRows()).toEqual(WHEN);
    });

    it('is the newest trading day before today for a reader signed out, and its days by the calendar: Mon Dec 21, bought Tue Dec 22 and sold Fri Jan 22, past New Year’s Day and Martin Luther King, Jr. Day', async () => {
        answer({ reader: false });
        await open({ today: '2026-12-22' });

        expect(whenRows()).toEqual(whenOn('Mon, Dec 21', 'Tue, Dec 22', 'Fri, Jan 22'));
    });

    it('passes over a weekend and a holiday to the trading day before them: Thu Dec 24 on Mon Dec 28, after Christmas', async () => {
        answer({ reader: false });
        await open({ today: '2026-12-28' });

        expect(whenRows()).toEqual(whenOn('Thu, Dec 24', 'Mon, Dec 28', 'Wed, Jan 27'));
    });

    it('is the calendar’s while a signed-in reader’s calls are on their way, and their newest night’s once they are in, over the calendar’s', async () => {
        const later = deferred();

        answer();
        loadCallPicks.mockReturnValue(later.promise);
        await open({ today: '2027-06-25' });

        expect(whenRows()).toEqual(whenOn('Thu, Jun 24', 'Fri, Jun 25', 'Mon, Jul 26'));

        await act(async () => later.resolve(callPicksOf(MLP)));

        expect(whenRows()).toEqual(WHEN);
        expect(screen.getByRole('region', { name: 'Its calls for Wed, Jun 23' })).toBeInTheDocument();
    });

    it('takes the buy and sell days the calls’ file gives over the calendar’s, and the calendar’s where it gives none', async () => {
        const moved = callPicksOf(MLP).map((row) => ({ ...row, buy_on: '2027-06-25', sell_on: '2027-07-26' }));
        const none = callPicksOf(MLP).map((row) => ({ ...row, buy_on: null, sell_on: null }));

        answer({ calls: moved });

        const view = await open();

        expect(whenRows()).toEqual(whenOn('Wed, Jun 23', 'Fri, Jun 25', 'Mon, Jul 26'));
        expect(screen.getByText('Whether each pick goes up from the 9:40 AM ask on Fri, Jun 25 to the 3:40 PM bid on Mon, Jul 26.')).toBeInTheDocument();

        view.unmount();
        answer({ calls: none });
        await open();

        expect(whenRows()).toEqual(WHEN);
        expect(screen.getByText(LINE)).toBeInTheDocument();
    });

    it('is the calendar’s where a signed-in reader has no calls, or they could not be read', async () => {
        answer({ calls: NO_PICKS });

        const view = await open({ today: '2026-12-22' });

        expect(whenRows()).toEqual(whenOn('Mon, Dec 21', 'Tue, Dec 22', 'Fri, Jan 22'));

        view.unmount();
        answer({ calls: PICKS_FAILED });
        await open({ today: '2026-12-22' });

        expect(whenRows()).toEqual(whenOn('Mon, Dec 21', 'Tue, Dec 22', 'Fri, Jan 22'));
    });

    it('is the last trading day before a retired model’s retire day, not a night it never called: Fri Feb 26 for Mon Mar 1, bought that Monday and sold Tue Mar 30, past Good Friday', async () => {
        answer({ reader: false });
        await open({ retired: '2027-03-01' });

        expect(whenRows()).toEqual(whenOn('Fri, Feb 26', 'Mon, Mar 1', 'Tue, Mar 30'));
    });

    it('is the calendar’s for a signed-in reader of a retired model with no calls, or calls that could not be read', async () => {
        answer({ calls: NO_PICKS });

        const view = await open({ retired: '2027-03-01' });

        expect(whenRows()).toEqual(whenOn('Fri, Feb 26', 'Mon, Mar 1', 'Tue, Mar 30'));

        view.unmount();
        answer({ calls: PICKS_FAILED });
        await open({ retired: '2027-03-01' });

        expect(whenRows()).toEqual(whenOn('Fri, Feb 26', 'Mon, Mar 1', 'Tue, Mar 30'));
    });

    it('is the newest trading day before today where a model retired today or later, the earlier of the two, and the same for a retire day that is no day', async () => {
        answer({ reader: false });

        const today = await open({ retired: TODAY });

        expect(whenRows()).toEqual(WHEN);

        today.unmount();

        const later = await open({ retired: '2027-07-01' });

        expect(whenRows()).toEqual(WHEN);

        later.unmount();
        await open({ retired: 'soon' });

        expect(whenRows()).toEqual(WHEN);
    });

    it('is the newest night of a signed-in reader’s calls, where a retired model’s are in', async () => {
        answer({ calls: callPicksOf(MLP, { results: false }) });
        await open({ retired: '2027-03-01' });

        expect(whenRows()).toEqual(whenOn('Mon, Dec 21', 'Tue, Dec 22', 'Fri, Jan 22'));
        expect(screen.getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls for Mon, Dec 21$/);
    });
});

describe('signed in, mlp-refinery-floods’ two picks', () => {
    it('asks for the calls once, by the model’s name alone', async () => {
        answer();
        await open();

        expect(loadCallPicks).toHaveBeenCalledTimes(1);
        expect(loadCallPicks.mock.calls[0]).toEqual([MLP]);
    });

    it('sets the When card beside the calls’ card, a card the link on /model lands on, by its id', async () => {
        answer();
        await open();

        const box = document.querySelector('.model-calls');
        const card = screen.getByRole('region', { name: 'Its calls for Wed, Jun 23' });

        expect([...box.children]).toHaveLength(2);
        expect(box.firstChild).toHaveClass('model-stat', 'model-picks-when');
        expect(box.lastChild).toBe(card);
        expect(card).toBe(callsCard());
        expect(card).toHaveAttribute('id', 'calls');
        expect(card).toHaveClass('model-card', 'model-calls-card');
    });

    it('titles the card with the night the calls were made, and says when each pick is bought and sold under it', async () => {
        answer();
        await open();

        const card = callsCard();

        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls for Wed, Jun 23$/);
        expect(card.querySelector('.model-card-sub')).toHaveTextContent(LINE);
        expect(card.querySelector('.model-card-sub')).toBe(card.children[1]);
    });

    it('heads five columns, and draws Jun 23’s calls, Valero’s before the five refiners’', async () => {
        answer();
        await open();

        expect(screen.getByRole('table', { name: 'Its calls for Wed, Jun 23' })).toHaveClass('model-calls-table');
        expect(headsShown()).toEqual(HEADS);
        expect(rowsShown()).toEqual(MLP_ROWS);
    });

    it('names each pick as a row’s head, and marks each cell for its column', async () => {
        answer();
        await open();

        const [valero] = document.querySelectorAll('.model-calls-table tbody tr');
        const classes = (cells) => [...cells].map((cell) => cell.className);
        const columns = ['model-calls-pick', 'model-calls-call', 'model-calls-num', 'model-calls-num', 'model-calls-lean'];

        expect(within(valero).getByRole('rowheader')).toHaveTextContent(/^Valero$/);
        expect(classes(document.querySelectorAll('.model-calls-table thead th'))).toEqual(columns);
        expect(classes(valero.children)).toEqual(columns);
        expect([...document.querySelectorAll('.model-calls-table thead th')].every((head) => head.getAttribute('scope') === 'col')).toBe(true);
    });

    it('calls up in green and down in red, by their words', async () => {
        answer();
        await open();

        const [valero, refiners] = document.querySelectorAll('.model-calls-table tbody tr');

        expect(within(valero).getByText('Up')).toHaveClass('model-calls-up');
        expect(within(refiners).getByText('Down')).toHaveClass('model-calls-down');
    });

    it('draws the newest night’s calls alone of the file’s 60 nights', async () => {
        answer();
        await open();

        expect(callPicksOf(MLP)).toHaveLength(120);
        expect(rowsShown()).toHaveLength(2);
    });

    it('says what without the floods is under the table', async () => {
        answer();
        await open();

        const key = screen.getByText(KEY);

        expect(key).toHaveClass('model-calls-key');
        expect(callsCard().lastChild).toBe(key);
    });

    it('draws the first night’s calls, before any result: Mon Dec 21’s, bought Tue Dec 22 and sold Fri Jan 22, the five refiners up but pushed toward down', async () => {
        answer({ calls: callPicksOf(MLP, { results: false }) });
        await open({ today: '2026-12-22' });

        expect(screen.getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls for Mon, Dec 21$/);
        expect(screen.getByText('Whether each pick goes up from the 9:40 AM ask on Tue, Dec 22 to the 3:40 PM bid on Fri, Jan 22.')).toBeInTheDocument();
        expect(rowsShown()).toEqual([
            ['Valero', 'Up', '59%', '54%', 'toward up'],
            ['Five refiners', 'Up', '52%', '53%', 'toward down'],
        ]);
        expect(whenRows()).toEqual(whenOn('Mon, Dec 21', 'Tue, Dec 22', 'Fri, Jan 22'));
    });
});

describe('signed in, gnn-refinery-floods’ one pick', () => {
    it('says whether Valero goes up, and draws its one call', async () => {
        answer({ calls: callPicksOf(GNN) });
        await open({ name: GNN, picks: GNN_PICKS });

        expect(loadCallPicks.mock.calls[0]).toEqual([GNN]);
        expect(screen.getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls for Wed, Jun 23$/);
        expect(callsCard().querySelector('.model-card-sub')).toHaveTextContent(GNN_LINE);
        expect(headsShown()).toEqual(HEADS);
        expect(rowsShown()).toEqual(GNN_ROWS);
        expect(screen.getByText(KEY)).toBeInTheDocument();
        expect(whenRows()).toEqual(WHEN);
    });
});

describe('the names of the picks', () => {
    it('are the summary’s, so a pick has one name on the page, over the file’s', async () => {
        answer({ calls: callPicksOf(GNN).map((row) => ({ ...row, name: 'Valero Energy' })) });
        await open({ name: GNN, picks: GNN_PICKS });

        expect(rowsShown()[0][0]).toBe('Valero');
        expect(callsCard().querySelector('.model-card-sub')).toHaveTextContent(GNN_LINE);
    });

    it('are the file’s while the summary is on its way, and where it doesn’t name the pick', async () => {
        answer();
        await open({ picks: undefined });

        expect(rowsShown()).toEqual(MLP_ROWS);
    });

    it('are the file’s where the summary names a pick with no name, and its id where neither names it', () => {
        expect(pickName({ pick: 'VLO', name: 'Valero' }, [{ id: 'VLO' }])).toBe('Valero');
        expect(pickName({ pick: 'refiners5', name: null }, MLP_PICKS)).toBe('Five refiners');
        expect(pickName({ pick: 'refiners5', name: 'The five' }, GNN_PICKS)).toBe('The five');
        expect(pickName({ pick: 'XOM', name: '' }, MLP_PICKS)).toBe('XOM');
        expect(pickName({ pick: 'VLO', name: null }, null)).toBe('VLO');
    });

    it('say each pick in the line of a model with two, as the issue words the MLP’s page, where its newest night has the five refiners’ row alone, or Valero’s', async () => {
        const refiners = callPicksOf(MLP).filter((row) => row.pick === 'refiners5');
        const valero = callPicksOf(MLP).filter((row) => row.pick === 'VLO');

        answer({ calls: refiners });

        const view = await open();

        expect(callsCard().querySelector('.model-card-sub')).toHaveTextContent(LINE);
        expect(rowsShown()).toEqual([MLP_ROWS[1]]);

        view.unmount();
        answer({ calls: valero });
        await open();

        expect(callsCard().querySelector('.model-card-sub')).toHaveTextContent(LINE);
        expect(rowsShown()).toEqual([MLP_ROWS[0]]);
    });

    it('say the one pick of a night with one while the model’s picks are on their way with its summary', async () => {
        const valero = callPicksOf(MLP).filter((row) => row.pick === 'VLO');

        answer({ calls: valero });
        await open({ picks: undefined });

        expect(callsCard().querySelector('.model-card-sub')).toHaveTextContent(GNN_LINE);
        expect(rowsShown()).toEqual([MLP_ROWS[0]]);
    });
});

describe('a call the file gives less of', () => {
    it('gives a dash for a call, a chance or a lean it doesn’t give', async () => {
        const [first, second] = callPicksOf(MLP);

        answer({
            calls: [
                { ...first, call: null, chance: null, lean: null },
                { ...second, chance_none: null },
            ],
        });
        await open();

        expect(rowsShown()).toEqual([
            ['Valero', '–', '–', '56%', '–'],
            ['Five refiners', 'Down', '47%', '–', 'toward down'],
        ]);
        expect(document.querySelectorAll('.model-calls-table tbody tr')[0].querySelector('.model-calls-up, .model-calls-down')).toBeNull();
    });
});

describe('signed out', () => {
    it('titles the card Its calls, and shows the ways to sign in and up under it, beside the When card, and asks for nothing', async () => {
        answer({ reader: false });
        await open();

        const card = screen.getByRole('region', { name: 'Its calls' });
        const message = card.querySelector('.model-calls-message');

        expect(card).toBe(callsCard());
        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls$/);
        expect(message.querySelector('.model-calls-message-title')).toHaveTextContent(/^Sign in to see its calls$/);
        expect(message.lastChild).toHaveTextContent(SIGN_IN);
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(card.lastChild).toBe(message);
        expect(loadCallPicks).not.toHaveBeenCalled();
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByText(KEY)).toBeNull();
        expect(whenRows()).toEqual(WHEN);
    });

    it('is the view of a session the api no longer takes', async () => {
        answer({ calls: PICKS_SIGNED_OUT });
        await open();

        expect(screen.getByRole('region', { name: 'Its calls' })).toHaveTextContent(SIGN_IN);
        expect(screen.getByText('Sign in to see its calls')).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('where there are no calls to show', () => {
    it('says mlp-refinery-floods hasn’t published any yet, while the api answers none', async () => {
        answer({ calls: NO_PICKS });
        await open();

        const card = screen.getByRole('region', { name: 'Its calls' });

        expect(card.querySelector('.model-calls-message-title')).toHaveTextContent(/^No calls yet$/);
        expect(card.querySelector('.model-calls-message')).toHaveTextContent('mlp-refinery-floods hasn’t published any calls yet.');
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('says the same of a file with no rows', async () => {
        answer({ calls: [] });
        await open({ name: GNN, picks: GNN_PICKS });

        expect(screen.getByRole('region', { name: 'Its calls' })).toHaveTextContent('gnn-refinery-floods hasn’t published any calls yet.');
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('says calls that could not be read could not be', async () => {
        answer({ calls: PICKS_FAILED });
        await open();

        const line = screen.getByText('The calls could not be read. Try again in a few minutes.');

        expect(line).toHaveClass('model-status', 'model-status-empty');
        expect(callsCard().lastChild).toBe(line);
        expect(within(callsCard()).getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls$/);
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('while the calls are on their way', () => {
    it('stands bars in for the card’s line and table while the session is looked at, and says it is loading', async () => {
        signedIn.mockReturnValue(deferred().promise);
        await open();

        expect(screen.getByRole('status')).toHaveTextContent('Loading the calls…');
        expect(within(callsCard()).getByRole('heading', { level: 5 })).toHaveTextContent(/^Its calls$/);
        expect(callsCard().querySelector('.model-card-sub')).toHaveAttribute('aria-hidden', 'true');
        expect(callsCard().querySelectorAll('.model-picks-pending-rows .graph-pending-bar')).toHaveLength(3);
        expect(callsCard().querySelector('.model-picks-pending-rows')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.queryByRole('table')).toBeNull();
        expect(whenRows()).toEqual(WHEN);
        expect(loadCallPicks).not.toHaveBeenCalled();
    });

    it('stands bars in for a signed-in reader’s calls, and draws the table once they are in', async () => {
        const later = deferred();

        answer();
        loadCallPicks.mockReturnValue(later.promise);
        await open();

        expect(screen.getByRole('status')).toHaveTextContent('Loading the calls…');
        expect(screen.queryByRole('table')).toBeNull();

        await act(async () => later.resolve(callPicksOf(MLP)));

        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.getByRole('table', { name: 'Its calls for Wed, Jun 23' })).toBeInTheDocument();
        expect(rowsShown()).toEqual(MLP_ROWS);
    });

    it('lets go of a session that lands after the cards have gone', async () => {
        const reader = deferred();

        signedIn.mockReturnValue(reader.promise);

        const view = await open();

        view.unmount();

        await act(async () => reader.resolve(true));

        expect(loadCallPicks).not.toHaveBeenCalled();
    });

    it('lets go of calls that land after the cards have gone', async () => {
        const later = deferred();

        answer();
        loadCallPicks.mockReturnValue(later.promise);

        const view = await open();

        view.unmount();

        await act(async () => later.resolve(callPicksOf(MLP)));

        expect(loadCallPicks).toHaveBeenCalledTimes(1);
    });
});

describe('a link to #calls', () => {
    //
    // each element scrolled into sight, by its id, and how
    //
    let scrolled;

    beforeEach(() => {
        scrolled = [];
        Element.prototype.scrollIntoView = function scrollIntoView(options) {
            scrolled.push([this.id, options]);
        };
        window.history.replaceState(null, '', '/model/mlp-refinery-floods#calls');
    });

    afterEach(() => {
        delete Element.prototype.scrollIntoView;
        window.history.replaceState(null, '', '/');
    });

    it('lands on the calls’ card once the table has drawn, and not before', async () => {
        const later = deferred();

        answer();
        loadCallPicks.mockReturnValue(later.promise);
        await open();

        expect(scrolled).toEqual([]);

        await act(async () => later.resolve(callPicksOf(MLP)));

        expect(scrolled).toEqual([['calls', { block: 'start' }]]);
    });

    it('lands once, however often the page draws the cards again', async () => {
        answer();

        const view = await open();

        await act(async () => {
            view.rerender(cards({ picks: GNN_PICKS }));
        });

        expect(scrolled).toEqual([['calls', { block: 'start' }]]);
    });

    it('lands on it for a reader signed out, beside the ways to sign in', async () => {
        answer({ reader: false });
        await open();

        expect(scrolled).toEqual([['calls', { block: 'start' }]]);
    });

    it('lands on it where the calls could not be read', async () => {
        answer({ calls: PICKS_FAILED });
        await open();

        expect(scrolled).toEqual([['calls', { block: 'start' }]]);
    });

    it('leaves the page where it is for a link to anywhere else on it', async () => {
        window.history.replaceState(null, '', '/model/mlp-refinery-floods#model-summary');
        answer();
        await open();

        expect(scrolled).toEqual([]);
    });

    it('leaves the page where it is without one', async () => {
        window.history.replaceState(null, '', '/model/mlp-refinery-floods');
        answer();
        await open();

        expect(scrolled).toEqual([]);
    });

    it('draws the cards where there is no way to scroll, as under jsdom', async () => {
        delete Element.prototype.scrollIntoView;
        answer();
        await open();

        expect(screen.getByRole('table', { name: 'Its calls for Wed, Jun 23' })).toBeInTheDocument();
        expect(scrolled).toEqual([]);
    });
});

describe('the newest night of the calls', () => {
    it('is Jun 23’s two rows of the file’s 60 nights, in the file’s order', () => {
        const newest = newestCalls(callPicksOf(MLP));

        expect(newest.map((row) => [row.day, row.pick])).toEqual([['2027-06-23', 'VLO'], ['2027-06-23', 'refiners5']]);
    });

    it('is found by its day, whatever order the rows come in, and keeps theirs', () => {
        const rows = callPicksOf(MLP).slice().reverse();

        expect(newestCalls(rows).map((row) => [row.day, row.pick])).toEqual([['2027-06-23', 'refiners5'], ['2027-06-23', 'VLO']]);
    });

    it('is none of no rows', () => {
        expect(newestCalls([])).toEqual([]);
    });
});
