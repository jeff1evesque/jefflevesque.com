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
 *
 * From format 20 a Chip equipment moves model's two cards are held here too
 * (#393): Tonight's call and When, in the issue's words. They load nothing, so
 * each case hands them what their page would: whether a reader is signed in, the
 * calls, the model's holds, its summary's picks, and today. The calls are
 * formula-chip-equipment's -- see test-support/model-fixtures.js's chipPicksOf --
 * its newest 60 nights, to Fri May 7, 2027, a buy call, on the morning of Sat May
 * 8, or its first night's alone, Mon Dec 28, 2026's, with none, on Tue Dec 29.
 * The days expected of them were counted by hand on the market's calendar.
 *
 * A case hands them the two holds of a format 20 listing unless it says
 * otherwise. From format 21 there are three (#395), and the calls have each
 * stock's call option, which Tonight's call lists under a buy call.
 *
 * From format 22 a VIX moves model's two cards are held here (#398), handed what its
 * page would as the Chip equipment moves model's are: trees-vix's and mlp-vix's, with a
 * call on both holds every night, and formula-vix's, which has one only on some, and
 * none on Fri May 7 but where a case gives it one -- see vixPicksOf.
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

import fs from 'fs';
import path from 'path';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import RefinerCalls, { ChipCall, ChipWhen, RefinerWhen, VixCall, VixWhen, newestCalls, pickName } from '../../../import/layout/model/calls-table.jsx';
import { NO_PICKS, PICKS_FAILED, PICKS_SIGNED_OUT, loadCallPicks } from '../../../import/layout/model/source.js';
import { listedHolds } from '../../../import/layout/model/scores.js';
import { signedIn } from '../../../import/general/account-api.js';
import { CHIP_MODEL, REFINER_MODELS, callPicksOf, chipModelOf, chipPicksOf, chipToday } from '../../../test-support/model-fixtures.js';
import { FORMULA_VIX, MLP_VIX, TREES_VIX, vixModelOf, vixPicksOf, vixToday } from '../../../test-support/model-fixtures.js';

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

//
// a Chip equipment moves model's holds, as the page hands them to its two cards
// (#395): the listing's, 3 and 5 days with format 20, and 20 days after them with
// format 21
//
const TWO_HOLDS = listedHolds(chipModelOf());
const THREE_HOLDS = listedHolds(chipModelOf({ format: 21 }));

//
// the four stocks as its summary gives them, which the page hands Tonight's call
//
const CHIP_PICKS = [
    { id: 'AMAT', name: 'Applied Materials' },
    { id: 'KLAC', name: 'KLA' },
    { id: 'LRCX', name: 'Lam Research' },
    { id: 'TER', name: 'Teradyne' },
];

//
// what a Chip equipment moves model's card says of its newest night, as the issue
// words it (#393): of Fri May 7's buy call, on two holds and on three (#395), and of
// Mon Dec 28's, which is none
//
const BUY_CALL = 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days) or Mon, May 17 (5 days).';
const BUY_CALL_ON_THREE = 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days), Mon, May 17 (5 days) or Tue, Jun 8 (20 days).';
const NO_BUY_CALL = 'No buy call for Tue, Dec 29.';

//
// the days of its When card (#393), each its name, the day and what happens on it,
// in the issue's words: the night of the call, the day a buy call buys, and the day
// each hold is sold, `sells`, two of them or three (#395)
//
const SELL_DAYS = ['Sell day, 3-day hold', 'Sell day, 5-day hold', 'Sell day, 20-day hold'];

function chipDaysOn(night, buy, ...sells) {
    return [
        ['Call', night, 'made that night'],
        ['Buy day', buy, 'a buy call buys at the 9:40 AM ask'],
        ...sells.map((sell, at) => [SELL_DAYS[at], sell, 'sold at the 3:40 PM bid, and scored that night']),
    ];
}

//
// those of the same two nights: May 7's, over a weekend, and Dec 28's, past New
// Year's Day. On three holds (#395) May 7's last sell day is past Memorial Day, and
// Dec 28's past Martin Luther King, Jr. Day
//
const MAY_7 = chipDaysOn('Fri, May 7', 'Mon, May 10', 'Thu, May 13', 'Mon, May 17');
const DEC_28 = chipDaysOn('Mon, Dec 28', 'Tue, Dec 29', 'Mon, Jan 4', 'Wed, Jan 6');
const MAY_7_ON_THREE = chipDaysOn('Fri, May 7', 'Mon, May 10', 'Thu, May 13', 'Mon, May 17', 'Tue, Jun 8');
const DEC_28_ON_THREE = chipDaysOn('Mon, Dec 28', 'Tue, Dec 29', 'Mon, Jan 4', 'Wed, Jan 6', 'Thu, Jan 28');

//
// a VIX moves model's holds, 5 and 20 trading days, as the page hands them to its two
// cards (#398), and the days of its When card, each its name, the day and what happens
// on it: the night of the call, and the day each hold ends
//
const VIX_HOLDS = listedHolds(vixModelOf());

function vixDaysOn(night, five, twenty) {
    return [
        ['Call', night, 'made that night'],
        ['5 days', five, 'scored that night'],
        ['20 days', twenty, 'scored that night'],
    ];
}

//
// what its card says of Fri May 7's calls, trees-vix's, as the issue words them, and
// those of a night without one, formula-vix's
//
const TREES_CALL = [
    'The VIX closed at 16.20 on Fri, May 7.',
    '5 days: up. A 53.4% chance that it closes higher than that on Fri, May 14.',
    '20 days: down. A 43.9% chance that it closes higher than that on Mon, Jun 7.',
];
const NO_VIX_CALL = ['No call for Fri, May 7.', 'It makes one only on some nights.'];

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

//
// tonight's call as a Chip equipment moves model's page draws it (#393), for a
// signed-in reader with the calls to May 7, on two holds and with its summary's
// four stocks, or what a case hands it
//
function chipCall(props) {
    return (
        <MemoryRouter>
            <ChipCall name={CHIP_MODEL} reader={true} calls={chipPicksOf()} holds={TWO_HOLDS} picks={CHIP_PICKS} {...props} />
        </MemoryRouter>
    );
}

//
// the call the card gives as its figure, as it reads, or null where it gives none
//
function callShown() {
    const words = callsCard().querySelector('.model-chip-call');

    return words && words.textContent;
}

//
// the two cards of a case, each drawn and put away: the call as it reads, and the
// days of When on May 8, or on the day the case hands it, both on two holds, or on
// the case's
//
function callOf(calls, holds = TWO_HOLDS) {
    const { unmount } = render(chipCall({ calls: calls, holds: holds }));
    const words = callShown();

    unmount();

    return words;
}

function daysOf(props) {
    const { container, unmount } = render(<ChipWhen today={chipToday()} holds={TWO_HOLDS} {...props} />);
    const days = [...container.querySelectorAll('.model-picks-when-row')]
        .map((row) => [...row.children].map((cell) => cell.textContent));

    unmount();

    return days;
}

//
// tonight's call as a VIX moves model's page draws it (#398), for a signed-in reader
// with the calls to May 7, or what a case hands it; its lines, as they read; and the
// days of its When on May 8, or on the day the case hands it
//
function vixCall({ name = TREES_VIX, ...props } = {}) {
    return (
        <MemoryRouter>
            <VixCall name={name} reader={true} calls={vixPicksOf({ name: name })} holds={VIX_HOLDS} few={name === FORMULA_VIX} {...props} />
        </MemoryRouter>
    );
}

function vixLines() {
    return [...callsCard().querySelectorAll('.model-vix-call p, .model-vix-call li, .model-vix-none p')].map((line) => line.textContent);
}

function vixLinesOf(props) {
    const { unmount } = render(vixCall(props));
    const lines = vixLines();

    unmount();

    return lines;
}

function vixDaysOf(props) {
    const { container, unmount } = render(<VixWhen today={vixToday()} holds={VIX_HOLDS} {...props} />);
    const days = [...container.querySelectorAll('.model-picks-when-row')]
        .map((row) => [...row.children].map((cell) => cell.textContent));

    unmount();

    return days;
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

    describe('on a Chip equipment moves model’s page', () => {
        beforeEach(() => {
            window.history.replaceState(null, '', '/model/formula-chip-equipment#calls');
        });

        it('lands on tonight’s call once it has drawn, and not while the session or the calls are on their way', () => {
            const { rerender } = render(chipCall({ reader: null, calls: undefined }));

            rerender(chipCall({ calls: undefined }));

            expect(scrolled).toEqual([]);

            rerender(chipCall());

            expect(callShown()).toBe(BUY_CALL);
            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });

        it('lands once, however often the page draws the card again', () => {
            const { rerender } = render(chipCall());

            rerender(chipCall());
            rerender(chipCall({ calls: chipPicksOf({ nights: 0 }) }));

            expect(callShown()).toBe(NO_BUY_CALL);
            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });

        it('lands once, and not again as the summary, whose names the call options under it take, lands after the call', () => {
            const handed = { calls: chipPicksOf({ format: 21 }), holds: THREE_HOLDS };
            const { rerender } = render(chipCall({ ...handed, picks: undefined }));

            rerender(chipCall(handed));

            expect(callsCard()).toHaveTextContent('Teradyne: no call option that night.');
            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });

        it.each([
            ['the ways to sign in, for a reader signed out', { reader: false, calls: undefined }],
            ['the ways to sign in, for a session the api no longer takes', { calls: PICKS_SIGNED_OUT }],
            ['no calls yet', { calls: NO_PICKS }],
            ['calls that could not be read', { calls: PICKS_FAILED }],
        ])('lands on what stands in its place: %s', (what, props) => {
            render(chipCall(props));

            expect(callShown()).toBeNull();
            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });

        it.each([
            ['a link to anywhere else on it', '#model-summary'],
            ['an address without one', ''],
        ])('leaves the page where it is for %s', (what, hash) => {
            window.history.replaceState(null, '', `/model/formula-chip-equipment${hash}`);
            render(chipCall());

            expect(callShown()).toBe(BUY_CALL);
            expect(scrolled).toEqual([]);
        });

        it('draws the card where there is no way to scroll, as under jsdom', () => {
            delete Element.prototype.scrollIntoView;
            render(chipCall());

            expect(callShown()).toBe(BUY_CALL);
            expect(scrolled).toEqual([]);
        });
    });

    describe('on a VIX moves model’s page', () => {
        beforeEach(() => {
            window.history.replaceState(null, '', '/model/trees-vix#calls');
        });

        it('lands on tonight’s call once it has drawn, and once however often the page draws the card again', () => {
            const { rerender } = render(vixCall({ reader: null, calls: undefined }));

            rerender(vixCall({ calls: undefined }));

            expect(scrolled).toEqual([]);

            rerender(vixCall());
            rerender(vixCall());

            expect(vixLines()).toEqual(TREES_CALL);
            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });

        it.each([
            ['a night without a call', { name: FORMULA_VIX }],
            ['the ways to sign in, for a reader signed out', { reader: false, calls: undefined }],
            ['the ways to sign in, for a session the api no longer takes', { calls: PICKS_SIGNED_OUT }],
            ['no calls yet', { calls: NO_PICKS }],
            ['calls that could not be read', { calls: PICKS_FAILED }],
        ])('lands on what stands in its place: %s', (what, props) => {
            render(vixCall(props));

            expect(scrolled).toEqual([['calls', { block: 'start' }]]);
        });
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

describe('tonight’s call, on a Chip equipment moves model’s page', () => {
    it('says when to buy the four and when to sell them on each hold, after a night with a buy call: May 7’s, bought Mon May 10 and sold Thu May 13 or Mon May 17', () => {
        render(chipCall());

        const card = screen.getByRole('region', { name: 'Tonight’s call' });

        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent(/^Tonight’s call$/);
        expect(callShown()).toBe(BUY_CALL);
        expect([...card.children].map((part) => part.className)).toEqual(['model-card-head', 'model-chip-call']);
        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it.each([
        ['one', 1, 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days).'],
        ['two, one or the other', 2, BUY_CALL],
        ['three, as the issue words them', 3, BUY_CALL_ON_THREE],
    ])('names the sell day of each hold the page hands it: %s', (words, count, call) => {
        expect(callOf(chipPicksOf({ format: 21 }), THREE_HOLDS.slice(0, count))).toBe(call);
    });

    it('says there is no buy call for the day one would have bought on, after a night without one: Tue Dec 29, for Mon Dec 28’s', () => {
        render(chipCall({ calls: chipPicksOf({ nights: 0 }) }));

        expect(screen.getByRole('region', { name: 'Tonight’s call' })).toBe(callsCard());
        expect(callShown()).toBe(NO_BUY_CALL);
        expect([...callsCard().children].map((part) => part.className)).toEqual(['model-card-head', 'model-chip-call']);
        expect(callOf(chipPicksOf({ nights: 0 }), THREE_HOLDS)).toBe(NO_BUY_CALL);
    });

    it('is a card the link on /model lands on, by its id, and asks for nothing itself', () => {
        render(chipCall());

        const card = screen.getByRole('region', { name: 'Tonight’s call' });

        expect(card).toBe(callsCard());
        expect(card).toHaveAttribute('id', 'calls');
        expect(card).toHaveClass('model-card', 'model-calls-card');
        expect(signedIn).not.toHaveBeenCalled();
        expect(loadCallPicks).not.toHaveBeenCalled();
    });

    it('is the newest night’s alone of the 60 the calls hold, found by its day, whatever order they come in', () => {
        const calls = chipPicksOf();
        const oldest = calls.slice().reverse();

        expect(calls).toHaveLength(60);
        expect(callOf(calls)).toBe(BUY_CALL);
        expect(callOf(oldest)).toBe(BUY_CALL);
        expect(daysOf({ calls: oldest })).toEqual(MAY_7);
    });

    it('is still the newest it made, with that night’s own days, once the model has said nothing for a night: May 7’s on Tue May 11, with no row for Mon May 10, though the calendar’s newest night is that Monday', () => {
        const calls = chipPicksOf();
        const today = '2027-05-11';

        expect(callOf(calls)).toBe(BUY_CALL);
        expect(daysOf({ calls: calls, today: today })).toEqual(MAY_7);
        expect(daysOf({ calls: undefined, today: today })).toEqual(chipDaysOn('Mon, May 10', 'Tue, May 11', 'Fri, May 14', 'Tue, May 18'));
    });

    it('is so where that older night has no buy call: Thu May 6’s on Sat May 8, with no row for Fri May 7', () => {
        const calls = chipPicksOf().filter((row) => row.day !== '2027-05-07');

        expect(callOf(calls)).toBe('No buy call for Fri, May 7.');
        expect(daysOf({ calls: calls })).toEqual(chipDaysOn('Thu, May 6', 'Fri, May 7', 'Wed, May 12', 'Fri, May 14'));
    });

    //
    // May 7's row with each of its days a trading day later than the calendar puts
    // it, which tells a day the file gives from one counted from the night. A file
    // from before format 21 has no column for the 20-day hold's (#395)
    //
    const LATER = { buy_on: '2027-05-11', sell_on_3d: '2027-05-14', sell_on_5d: '2027-05-18', sell_on_20d: '2027-06-09' };
    const NONE = { buy_on: null, sell_on_3d: null, sell_on_5d: null, sell_on_20d: null };

    it.each([
        ['each day the file gives, over the calendar’s', {}, ['Tue, May 11', 'Fri, May 14', 'Tue, May 18', 'Wed, Jun 9']],
        ['the buy day from the calendar where the file gives none', { buy_on: null }, ['Mon, May 10', 'Fri, May 14', 'Tue, May 18', 'Wed, Jun 9']],
        ['the 3-day hold’s sell day from the calendar where the file gives none', { sell_on_3d: null }, ['Tue, May 11', 'Thu, May 13', 'Tue, May 18', 'Wed, Jun 9']],
        ['the 5-day hold’s sell day from the calendar where the file gives none', { sell_on_5d: null }, ['Tue, May 11', 'Fri, May 14', 'Mon, May 17', 'Wed, Jun 9']],
        ['the 20-day hold’s sell day from the calendar where the file gives none', { sell_on_20d: null }, ['Tue, May 11', 'Fri, May 14', 'Tue, May 18', 'Tue, Jun 8']],
        ['the 20-day hold’s sell day from the calendar where the file has no column for it', { sell_on_20d: undefined }, ['Tue, May 11', 'Fri, May 14', 'Tue, May 18', 'Tue, Jun 8']],
        ['every day from the calendar where the file gives none', NONE, ['Mon, May 10', 'Thu, May 13', 'Mon, May 17', 'Tue, Jun 8']],
    ])('takes %s, as When does, on two holds and on three', (what, missing, [buy, three, five, twenty]) => {
        const calls = [{ ...chipPicksOf()[0], ...LATER, ...missing }];

        expect(callOf(calls)).toBe(`Buy the four on ${buy} at 9:40 AM. Sell them at 3:40 PM on ${three} (3 days) or ${five} (5 days).`);
        expect(daysOf({ calls: calls })).toEqual(chipDaysOn('Fri, May 7', buy, three, five));
        expect(callOf(calls, THREE_HOLDS))
            .toBe(`Buy the four on ${buy} at 9:40 AM. Sell them at 3:40 PM on ${three} (3 days), ${five} (5 days) or ${twenty} (20 days).`);
        expect(daysOf({ calls: calls, holds: THREE_HOLDS })).toEqual(chipDaysOn('Fri, May 7', buy, three, five, twenty));
    });

    it('names the next trading day after a night with no buy call, where the file gives no buy day', () => {
        expect(callOf(chipPicksOf({ nights: 0 }).map((row) => ({ ...row, buy_on: null })))).toBe(NO_BUY_CALL);
    });

    it('marks each day and time to be kept on one line, and each sentence of a buy call to start a line of its own where both don’t fit', () => {
        const texts = (selector) => [...callsCard().querySelectorAll(selector)].map((part) => part.textContent);
        const { rerender } = render(chipCall());

        expect(texts('.model-chip-sentence')).toEqual([
            'Buy the four on Mon, May 10 at 9:40 AM.',
            'Sell them at 3:40 PM on Thu, May 13 (3 days) or Mon, May 17 (5 days).',
        ]);
        expect(texts('.model-chip-kept')).toEqual(['Mon, May 10', '9:40 AM', '3:40 PM', 'Thu, May 13 (3 days)', 'Mon, May 17 (5 days)']);

        rerender(chipCall({ holds: THREE_HOLDS }));

        expect(texts('.model-chip-sentence')).toEqual([
            'Buy the four on Mon, May 10 at 9:40 AM.',
            'Sell them at 3:40 PM on Thu, May 13 (3 days), Mon, May 17 (5 days) or Tue, Jun 8 (20 days).',
        ]);
        expect(texts('.model-chip-kept')).toEqual(['Mon, May 10', '9:40 AM', '3:40 PM', 'Thu, May 13 (3 days)', 'Mon, May 17 (5 days)', 'Tue, Jun 8 (20 days)']);

        rerender(chipCall({ calls: chipPicksOf({ nights: 0 }) }));

        expect(texts('.model-chip-kept')).toEqual(['Tue, Dec 29']);
    });

    it.each([
        ['a reader signed out', { reader: false, calls: undefined }],
        ['a session the api no longer takes', { calls: PICKS_SIGNED_OUT }],
        ['a reader the page takes for signed out, once the api no longer takes the session', { reader: false, calls: PICKS_SIGNED_OUT }],
    ])('shows the ways to sign in and up in its place to %s', (who, props) => {
        render(chipCall(props));

        const card = screen.getByRole('region', { name: 'Tonight’s call' });
        const message = card.querySelector('.model-calls-message');

        expect(message.querySelector('.model-calls-message-title')).toHaveTextContent(/^Sign in to see tonight’s call$/);
        expect(message.lastChild.textContent).toBe('Its newest call is for signed-in readers. Sign in or Sign up.');
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(card.lastChild).toBe(message);
        expect(callShown()).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it.each([
        ['the session is looked at', { reader: null, calls: undefined }],
        ['a signed-in reader’s calls are on their way', { calls: undefined }],
    ])('has a bar in its place while %s, and says it is loading, until the calls are in', (what, props) => {
        const { rerender } = render(chipCall(props));

        expect(screen.getByRole('status')).toHaveTextContent('Loading the calls…');
        expect(within(callsCard()).getByRole('heading', { level: 5 })).toHaveTextContent(/^Tonight’s call$/);
        expect(callsCard().querySelectorAll('.model-chip-call .graph-pending-bar')).toHaveLength(1);
        expect(callsCard().querySelector('.model-chip-call')).toHaveAttribute('aria-hidden', 'true');
        expect(callShown()).toBe('');

        rerender(chipCall());

        expect(screen.queryByRole('status')).toBeNull();
        expect(callsCard().querySelector('.graph-pending-bar')).toBeNull();
        expect(callShown()).toBe(BUY_CALL);
    });

    it.each([
        ['the api answers none', NO_PICKS],
        ['their file has no rows', []],
    ])('says formula-chip-equipment hasn’t published any calls yet where %s', (why, calls) => {
        render(chipCall({ calls: calls }));

        const message = callsCard().querySelector('.model-calls-message');

        expect(message.querySelector('.model-calls-message-title')).toHaveTextContent(/^No calls yet$/);
        expect(message.lastChild.textContent).toBe('formula-chip-equipment hasn’t published any calls yet.');
        expect(callsCard().lastChild).toBe(message);
        expect(callShown()).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('says calls that could not be read could not be', () => {
        render(chipCall({ calls: PICKS_FAILED }));

        const line = screen.getByText('The calls could not be read. Try again in a few minutes.');

        expect(line).toHaveClass('model-status', 'model-status-empty');
        expect(callsCard().lastChild).toBe(line);
        expect(callShown()).toBeNull();
    });
});

describe('the call options under tonight’s call, on a Chip equipment moves model’s page', () => {
    //
    // the lines of the part on May 7, as the issue words them (#395): when to sell
    // the call options, what it says of each of the four after its name, and how
    // many shares one is for
    //
    const LEAD = 'Or buy a call option on each, and sell them on Tue, Jun 8 (20 days):';
    const SAID = [
        '$310 call option, expiring Jul 16, 2027. $58.20 a share, $5,820 for one.',
        '$145 call option, expiring Jul 16, 2027. $27.40 a share, $2,740 for one.',
        '$190 call option, expiring Jul 16, 2027. $38.10 a share, $3,810 for one.',
        'no call option that night.',
    ];
    const CLOSING = 'One call option is for 100 shares. The prices are from the night of the call.';

    //
    // the lines of the four, each called what `called` gives, its name or its id,
    // with what May 7 says of it, or what a case does
    //
    const NAMES = CHIP_PICKS.map((pick) => pick.name);
    const IDS = CHIP_PICKS.map((pick) => pick.id);
    const linesOf = (called, said = SAID) => called.map((name, at) => `${name}: ${said[at]}`);

    //
    // the calls of a format 21 file, May 7's the newest, with what a case changes of
    // that night alone
    //
    const tonight = (changes) => chipPicksOf({ format: 21 }).map((row, at) => (at ? row : { ...row, ...changes }));

    //
    // that night's call options as the file has them, in the reverse of its order,
    // and with no price for the stocks a case names
    //
    const OPTIONS = tonight()[0].options;
    const REVERSED = Object.fromEntries(Object.entries(OPTIONS).reverse());
    const unpriced = (...ids) => ({ ...OPTIONS, ...Object.fromEntries(ids.map((id) => [id, { ...OPTIONS[id], last_ask: null }])) });

    //
    // the card on three holds with those calls, or what a case hands it. Then its
    // part with the call options, or null where there is none, that part's lines as
    // they read, and the name each stock's line starts with
    //
    const withOptions = (props) => chipCall({ calls: tonight(), holds: THREE_HOLDS, ...props });
    const part = () => callsCard().querySelector('.model-chip-options');
    const lines = () => [...part().querySelectorAll('p, li')].map((line) => line.textContent);
    const names = () => [...part().querySelectorAll('.model-chip-options-name')];

    it('list the four after a buy call, each with its call option’s strike, its expiration and what it costs, or that it had none that night, in the issue’s words: May 7’s', () => {
        render(withOptions());

        expect(callShown()).toBe(BUY_CALL_ON_THREE);
        expect(lines()).toEqual([
            'Or buy a call option on each, and sell them on Tue, Jun 8 (20 days):',
            'Applied Materials: $310 call option, expiring Jul 16, 2027. $58.20 a share, $5,820 for one.',
            'KLA: $145 call option, expiring Jul 16, 2027. $27.40 a share, $2,740 for one.',
            'Lam Research: $190 call option, expiring Jul 16, 2027. $38.10 a share, $3,810 for one.',
            'Teradyne: no call option that night.',
            'One call option is for 100 shares. The prices are from the night of the call.',
        ]);
    });

    it('give all four theirs on a night each had one, with a strike to the cent where it isn’t in whole dollars: Thu Jan 28’s, sold Mon Mar 1', () => {
        render(withOptions({ calls: chipPicksOf({ nights: 18, format: 21 }) }));

        expect(callShown()).toBe('Buy the four on Fri, Jan 29 at 9:40 AM. Sell them at 3:40 PM on Wed, Feb 3 (3 days), Fri, Feb 5 (5 days) or Mon, Mar 1 (20 days).');
        expect(lines()).toEqual([
            'Or buy a call option on each, and sell them on Mon, Mar 1 (20 days):',
            'Applied Materials: $310 call option, expiring Apr 16, 2027. $61.40 a share, $6,140 for one.',
            'KLA: $130 call option, expiring Apr 16, 2027. $24.79 a share, $2,479 for one.',
            'Lam Research: $185 call option, expiring Apr 16, 2027. $40.90 a share, $4,090 for one.',
            'Teradyne: $112.50 call option, expiring Apr 16, 2027. $23.36 a share, $2,336 for one.',
            'One call option is for 100 shares. The prices are from the night of the call.',
        ]);
    });

    it('set the thousands of a strike apart, and name the year one expires in', () => {
        render(withOptions({ calls: tonight({ options: { ...OPTIONS, TER: { strike: 1250, expiry: '2028-01-21', last_ask: 212.4 } } }) }));

        expect(lines()).toEqual([
            LEAD,
            ...linesOf(NAMES, [...SAID.slice(0, 3), '$1,250 call option, expiring Jan 21, 2028. $212.40 a share, $21,240 for one.']),
            CLOSING,
        ]);
    });

    it('stand under the two sentences, each stock an item of a list, its name first, between when to sell them and how many shares one is for', () => {
        render(withOptions());

        const stocks = within(callsCard()).getAllByRole('listitem');

        expect([...callsCard().children].map((each) => each.className)).toEqual(['model-card-head', 'model-chip-call', 'model-chip-options']);
        expect([...part().children].map((each) => [each.tagName, each.className])).toEqual([
            ['P', 'model-chip-options-lead'],
            ['UL', 'model-chip-options-list'],
            ['P', 'model-chip-options-note'],
        ]);
        expect(stocks).toHaveLength(4);
        expect(stocks).toEqual([...part().children[1].children]);
        expect(stocks.map((stock) => stock.firstChild)).toEqual(names());
        expect(names().map((name) => name.textContent)).toEqual(['Applied Materials:', 'KLA:', 'Lam Research:', 'Teradyne:']);
    });

    it.each([
        ['none of the four had one that night, though older nights have theirs', { calls: tonight({ options: { AMAT: null, KLAC: null, LRCX: null, TER: null } }) }, BUY_CALL_ON_THREE],
        ['none of the summary’s four had one that night, though another stock of the file’s has', { calls: tonight({ options: { AMAT: null, OTHER: OPTIONS.AMAT } }) }, BUY_CALL_ON_THREE],
        ['the file has none', { calls: chipPicksOf({ format: 21, options: false }) }, BUY_CALL_ON_THREE],
        ['the file is one from before format 21', { calls: chipPicksOf() }, BUY_CALL_ON_THREE],
        ['the listing gives the model no 20-day hold', { holds: TWO_HOLDS }, BUY_CALL],
        ['the night has no buy call, though the file has its call options: Wed Jan 20’s', { calls: chipPicksOf({ nights: 12, format: 21 }) }, 'No buy call for Thu, Jan 21.'],
        ['the reader is signed out', { reader: false }, null],
        ['the api no longer takes their session', { calls: PICKS_SIGNED_OUT }, null],
        ['the calls are on their way', { calls: undefined }, ''],
        ['the calls could not be read', { calls: PICKS_FAILED }, null],
    ])('are not there at all where %s', (why, props, call) => {
        render(withOptions(props));

        expect(callShown()).toBe(call);
        expect(part()).toBeNull();
        expect(callsCard().textContent).not.toMatch(/option/i);
    });

    it('are in the order of the summary’s picks, whatever the file’s', () => {
        const { rerender } = render(withOptions({ calls: tonight({ options: REVERSED }) }));

        expect(lines()).toEqual([LEAD, ...linesOf(NAMES), CLOSING]);

        rerender(withOptions({ picks: CHIP_PICKS.slice().reverse() }));

        expect(lines()).toEqual([LEAD, ...linesOf(NAMES).reverse(), CLOSING]);
    });

    it('have a line for every one of the summary’s picks, one the file has no columns for too', () => {
        const { AMAT, KLAC, LRCX } = OPTIONS;

        render(withOptions({ calls: tonight({ options: { AMAT, KLAC, LRCX } }) }));

        expect(lines()).toEqual([LEAD, ...linesOf(NAMES), CLOSING]);
    });

    it('name a stock by its id where the summary has no name for it', () => {
        render(withOptions({ picks: [CHIP_PICKS[0], { id: 'KLAC' }, CHIP_PICKS[2], { id: 'TER', name: null }] }));

        expect(lines()).toEqual([LEAD, ...linesOf(['Applied Materials', 'KLAC', 'Lam Research', 'TER']), CLOSING]);
    });

    it.each([
        ['could not be had', null],
        ['names none', []],
    ])('are the file’s, in its order and by their ids, where the summary %s', (why, picks) => {
        const { rerender } = render(withOptions({ picks: picks }));

        expect(lines()).toEqual([LEAD, ...linesOf(IDS), CLOSING]);

        rerender(withOptions({ picks: picks, calls: tonight({ options: REVERSED }) }));

        expect(lines()).toEqual([LEAD, ...linesOf(IDS).reverse(), CLOSING]);
    });

    it('have a bar where each name will be while the summary is on its way, with no ids, and the names in their place once it is in, so nothing moves', () => {
        const said = () => names().map((name) => name.parentNode.textContent.slice(name.textContent.length));
        const { rerender } = render(withOptions({ picks: undefined }));

        expect(names().map((name) => name.querySelectorAll('.graph-pending-bar').length)).toEqual([1, 1, 1, 1]);
        expect(said()).toEqual(SAID.map((words) => ` ${words}`));
        expect(part().textContent).not.toMatch(/AMAT|KLAC|LRCX|TER/);
        expect([lines()[0], lines()[5]]).toEqual([LEAD, CLOSING]);

        rerender(withOptions({ picks: undefined, calls: tonight({ options: REVERSED }) }));

        expect(said()).toEqual(SAID.map((words) => ` ${words}`).reverse());

        rerender(withOptions());

        expect(part().querySelector('.graph-pending-bar')).toBeNull();
        expect(lines()).toEqual([LEAD, ...linesOf(NAMES), CLOSING]);
    });

    it.each([
        ['the file has no prices, as for a reader who isn’t an admin', chipPicksOf({ format: 21, prices: false })],
        ['that night has none, though older nights have theirs', tonight({ options: unpriced('AMAT', 'KLAC', 'LRCX') })],
    ])('leave out what each costs, and the line on the prices, where %s', (why, calls) => {
        render(withOptions({ calls: calls }));

        expect(lines()).toEqual([
            'Or buy a call option on each, and sell them on Tue, Jun 8 (20 days):',
            'Applied Materials: $310 call option, expiring Jul 16, 2027.',
            'KLA: $145 call option, expiring Jul 16, 2027.',
            'Lam Research: $190 call option, expiring Jul 16, 2027.',
            'Teradyne: no call option that night.',
        ]);
        expect(part().querySelector('.model-chip-options-note')).toBeNull();
    });

    it('have a dash for a price the file doesn’t give, where another of that night’s has its own', () => {
        const applied = '$310 call option, expiring Jul 16, 2027. – a share, – for one.';
        const kla = '$145 call option, expiring Jul 16, 2027. – a share, – for one.';
        const { rerender } = render(withOptions({ calls: tonight({ options: unpriced('KLAC') }) }));

        expect(lines()).toEqual([LEAD, ...linesOf(NAMES, [SAID[0], kla, SAID[2], SAID[3]]), CLOSING]);

        rerender(withOptions({ calls: tonight({ options: unpriced('AMAT', 'KLAC') }) }));

        expect(lines()).toEqual([LEAD, ...linesOf(NAMES, [applied, kla, SAID[2], SAID[3]]), CLOSING]);
    });

    it.each([
        ['the day the file gives', '2027-06-09', 'Wed, Jun 9 (20 days)'],
        ['the calendar’s where it gives none', null, 'Tue, Jun 8 (20 days)'],
    ])('are sold on the 20-day hold’s sell day, as its shares are: %s', (what, day, sell) => {
        render(withOptions({ calls: tonight({ sell_on_20d: day }) }));

        expect(callShown()).toBe(`Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May 13 (3 days), Mon, May 17 (5 days) or ${sell}.`);
        expect(lines()[0]).toBe(`Or buy a call option on each, and sell them on ${sell}:`);
    });

    it('mark each day and each price to be kept on one line', () => {
        render(withOptions());

        expect([...part().querySelectorAll('.model-chip-kept')].map((each) => each.textContent)).toEqual([
            'Tue, Jun 8 (20 days)',
            'Jul 16, 2027', '$58.20 a share', '$5,820 for one',
            'Jul 16, 2027', '$27.40 a share', '$2,740 for one',
            'Jul 16, 2027', '$38.10 a share', '$3,810 for one',
        ]);
    });

    it('never say call alone for an option: the one call they name is the model’s, in the night of the call', () => {
        render(withOptions());

        expect(part().textContent.match(/call options?/g)).toHaveLength(6);
        expect(part().textContent.replace(/call options?|the night of the call/g, '')).not.toMatch(/call/i);
    });
});

describe('the When card, on a Chip equipment moves model’s page', () => {
    it('gives four days, each under its name and over what happens on it: the night of the newest call, the day a buy call buys, and the day each hold is sold and scored', () => {
        render(<ChipWhen calls={chipPicksOf()} today={chipToday()} holds={TWO_HOLDS} />);

        const card = document.querySelector('.model-stat.model-picks-when.model-chip-when');

        expect(card.querySelector('.model-stat-label')).toHaveTextContent(/^When$/);
        expect([...card.querySelectorAll('.model-picks-when-row')].map((row) => [...row.children].map((cell) => cell.className)))
            .toEqual(Array(4).fill(['model-picks-when-name', 'model-picks-when-day', 'model-picks-when-time']));
        expect(card).not.toHaveClass('model-chip-when-more');
        expect(daysOf({ calls: chipPicksOf() })).toEqual(MAY_7);
    });

    it('gives a fifth for a 20-day hold, sold Tue Jun 8, past Memorial Day, and says by its class that it has more than four', () => {
        const { container } = render(<ChipWhen calls={chipPicksOf({ format: 21 })} today={chipToday()} holds={THREE_HOLDS} />);

        expect(container.firstChild).toHaveClass('model-stat', 'model-picks-when', 'model-chip-when', 'model-chip-when-more');
        expect([...container.querySelectorAll('.model-picks-when-row')].map((row) => [...row.children].map((cell) => cell.className)))
            .toEqual(Array(5).fill(['model-picks-when-name', 'model-picks-when-day', 'model-picks-when-time']));
        expect([...container.querySelectorAll('.model-picks-when-row:last-child .model-chip-kept')].map((kept) => kept.textContent))
            .toEqual(['20-day hold', 'Jun 8', '3:40 PM bid']);
        expect(daysOf({ calls: chipPicksOf({ format: 21 }), holds: THREE_HOLDS })).toEqual(MAY_7_ON_THREE);
    });

    it.each([
        ['signed out, or whose calls are on their way', undefined],
        ['whose session the api no longer takes', PICKS_SIGNED_OUT],
        ['with no calls yet', NO_PICKS],
        ['whose calls have no rows', []],
        ['whose calls could not be read', PICKS_FAILED],
    ])('is of the newest trading day before today, by the calendar, Mon Dec 28 on Tue Dec 29, sold Mon Jan 4 and Wed Jan 6, past New Year’s Day, and Thu Jan 28 on a 20-day hold, for a reader %s', (who, calls) => {
        expect(daysOf({ calls: calls, today: chipToday(0) })).toEqual(DEC_28);
        expect(daysOf({ calls: calls, today: chipToday(0), holds: THREE_HOLDS })).toEqual(DEC_28_ON_THREE);
    });

    it.each([
        ['Sat May 8, a weekend, for Fri May 7', '2027-05-08', MAY_7_ON_THREE],
        ['Sun May 9, for the same Friday', '2027-05-09', MAY_7_ON_THREE],
        ['Mon May 10, over the weekend, for that Friday still', '2027-05-10', MAY_7_ON_THREE],
        ['Mon Jan 4, for Thu Dec 31, past New Year’s Day', '2027-01-04', chipDaysOn('Thu, Dec 31', 'Mon, Jan 4', 'Thu, Jan 7', 'Mon, Jan 11', 'Tue, Feb 2')],
        ['Mon Jan 18, a holiday, for Fri Jan 15, bought that Tuesday', '2027-01-18', chipDaysOn('Fri, Jan 15', 'Tue, Jan 19', 'Fri, Jan 22', 'Tue, Jan 26', 'Wed, Feb 17')],
        ['Mon Mar 29, for Thu Mar 25, past Good Friday', '2027-03-29', chipDaysOn('Thu, Mar 25', 'Mon, Mar 29', 'Thu, Apr 1', 'Mon, Apr 5', 'Mon, Apr 26')],
    ])('counts the calendar’s days over weekends and holidays, on two holds and on three, on %s', (what, today, days) => {
        expect(daysOf({ today: today })).toEqual(days.slice(0, 4));
        expect(daysOf({ today: today, holds: THREE_HOLDS })).toEqual(days);
    });

    it('is the last trading day before a retired model’s retire day, not a night it never called: Fri Feb 26 for Mon Mar 1, bought that Monday and sold Thu Mar 4 and Mon Mar 8, and Tue Mar 30 on a 20-day hold, past Good Friday', () => {
        const retired = chipDaysOn('Fri, Feb 26', 'Mon, Mar 1', 'Thu, Mar 4', 'Mon, Mar 8', 'Tue, Mar 30');

        expect(daysOf({ retired: '2027-03-01' })).toEqual(retired.slice(0, 4));
        expect(daysOf({ calls: NO_PICKS, retired: '2027-03-01' })).toEqual(retired.slice(0, 4));
        expect(daysOf({ retired: '2027-03-01', holds: THREE_HOLDS })).toEqual(retired);
    });

    it('is the newest trading day before today where a model retires today or later', () => {
        expect(daysOf({ retired: chipToday() })).toEqual(MAY_7);
        expect(daysOf({ retired: '2027-05-20' })).toEqual(MAY_7);
    });

    it('is the newest night of a signed-in reader’s calls, where a retired model’s are in: Wed Jan 20', () => {
        const days = chipDaysOn('Wed, Jan 20', 'Thu, Jan 21', 'Tue, Jan 26', 'Thu, Jan 28', 'Fri, Feb 19');

        expect(daysOf({ calls: chipPicksOf({ nights: 12 }), retired: '2027-03-01' })).toEqual(days.slice(0, 4));
        expect(daysOf({ calls: chipPicksOf({ nights: 12, format: 21 }), retired: '2027-03-01', holds: THREE_HOLDS })).toEqual(days);
    });
});

describe('the styles of a Chip equipment moves model’s two cards', () => {
    //
    // the partial with its comments taken out, as stylesheet.test.js reads it: jsdom
    // lays nothing out, so what can be held is what each rule says
    //
    const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

    it('draw tonight’s call larger than its card’s 18px title, on a phone too, and keep each day and time on one line', () => {
        expect(scss).toMatch(/\.model-page \.model-card-head \{[^}]*h5 \{[^}]*font-size: 18px;/);
        expect(scss).toMatch(/\.model-chip-call \{[^}]*font-size: 22px;/);
        expect(scss.match(/\.model-chip-call \{[^}]*font-size/g)).toHaveLength(1);
        expect(scss).toMatch(/\.model-chip-sentence \{\s*display: inline-block;\s*\}/);
        expect(scss).toMatch(/\.model-chip-kept \{\s*white-space: nowrap;\s*\}/);
    });

    it('stand When’s four days side by side, each at the top of its part and with rows of its own, which Safari needs, on a phone too but for the narrowest', () => {
        const wide = scss.search(/\.model-chip-when \.model-picks-when-rows \{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
        const phone = scss.search(/@media \(max-width: 767\.98px\) \{\s*\.model-page > \.model-chip-when \{[^}]*\}\s*\.model-chip-when \.model-picks-when-rows \{\s*column-gap: 8px;\s*\}/);
        const narrowest = scss.search(/@media \(max-width: 359\.98px\) \{\s*\.model-chip-when \.model-picks-when-rows \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);

        expect(wide).toBeGreaterThan(-1);
        expect(phone).toBeGreaterThan(wide);
        expect(narrowest).toBeGreaterThan(phone);
        expect(scss).toMatch(/@media \(min-width: 360px\) and \(max-width: 399\.98px\) \{\s*\.model-chip-when \.model-picks-when-time \.model-chip-kept \{\s*white-space: normal;/);
        expect(scss).toMatch(/\.model-chip-when \.model-picks-when-row \{\s*align-content: start;\s*grid-template-columns: minmax\(0, 1fr\);\s*row-gap: 1px;\s*\}/);
    });

    //
    // the rules of five days weigh the same as those of four, so they win by coming
    // after the last of them (#395)
    //
    it('stand its five days, with a 20-day hold, side by side on a wide screen, and two by two on a phone of any width, with every name, day and time on a line as it fits', () => {
        const four = scss.lastIndexOf('.model-chip-when .model-picks-when-');
        const wide = scss.search(/@media \(min-width: 768px\) \{\s*\.model-chip-when-more \.model-picks-when-rows \{[^}]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);/);
        const phone = scss.search(/@media \(max-width: 767\.98px\) \{\s*\.model-chip-when-more \.model-picks-when-rows \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);

        expect(four).toBeGreaterThan(-1);
        expect(wide).toBeGreaterThan(four);
        expect(phone).toBeGreaterThan(four);
        expect(scss.slice(phone)).toMatch(/\.model-chip-when-more \.model-picks-when-name \{\s*min-height: 0;\s*\}/);
        expect(scss.slice(phone)).toMatch(/\.model-chip-when-more \.model-picks-when-name \.model-chip-kept,\s*\.model-chip-when-more \.model-picks-when-day \.model-chip-kept \{\s*display: inline;\s*\}/);
        expect(scss.slice(phone)).toMatch(/\.model-chip-when-more \.model-picks-when-time \.model-chip-kept \{\s*white-space: nowrap;\s*\}/);
    });

    it('list the call options under the call, in smaller type than its 22px, each stock on a line of its own with its name a step heavier', () => {
        expect(scss).toMatch(/\.model-chip-options \{[^}]*font-size: 14px;/);
        expect(scss).toMatch(/\.model-chip-options-list \{\s*display: grid;[^}]*list-style: none;[^}]*padding: 0;/);
        expect(scss).toMatch(/\.model-chip-options-name \{[^}]*font-weight: 600;/);
        expect(scss).toMatch(/\.model-chip-options-note \{[^}]*font-size: 13px;/);
    });
});

describe('tonight’s call, on a VIX moves model’s page (#398)', () => {
    it('says where the VIX closed, and for each hold which way it’s called, the chance that it closes higher, and the day that’s judged on, in the issue’s words: May 7’s', () => {
        render(vixCall());

        const card = screen.getByRole('region', { name: 'Tonight’s call' });

        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent(/^Tonight’s call$/);
        expect(vixLines()).toEqual(TREES_CALL);
        expect([...card.children].map((part) => part.className)).toEqual(['model-card-head', 'model-vix-call']);
        expect(within(card).getAllByRole('listitem').map((item) => item.querySelector('strong').textContent)).toEqual(['5 days: up.', '20 days: down.']);
        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('says the other trained model’s the same way, on that night and on its first', () => {
        expect(vixLinesOf({ name: MLP_VIX })).toEqual([
            'The VIX closed at 16.20 on Fri, May 7.',
            '5 days: up. A 57.2% chance that it closes higher than that on Fri, May 14.',
            '20 days: down. A 43.0% chance that it closes higher than that on Mon, Jun 7.',
        ]);
        expect(vixLinesOf({ name: MLP_VIX, calls: vixPicksOf({ name: MLP_VIX, nights: 0 }) })).toEqual([
            'The VIX closed at 17.35 on Mon, Jan 4.',
            '5 days: up. A 53.0% chance that it closes higher than that on Mon, Jan 11.',
            '20 days: up. A 58.0% chance that it closes higher than that on Tue, Feb 2.',
        ]);
    });

    it('says the formula’s call with no chance, as it gives none', () => {
        expect(vixLinesOf({ name: FORMULA_VIX, calls: vixPicksOf({ name: FORMULA_VIX, nights: 12 }) })).toEqual([
            'The VIX closed at 18.12 on Wed, Jan 27.',
            '5 days: up, higher than that on Wed, Feb 3.',
            '20 days: up, higher than that on Thu, Feb 25.',
        ]);

        render(vixCall({ name: FORMULA_VIX, calls: vixPicksOf({ name: FORMULA_VIX, tonight: 'up' }) }));

        expect(vixLines()).toEqual([
            'The VIX closed at 16.20 on Fri, May 7.',
            '5 days: up, higher than that on Fri, May 14.',
            '20 days: up, higher than that on Mon, Jun 7.',
        ]);
        expect([...callsCard().querySelectorAll('strong')].map((way) => way.textContent)).toEqual(['5 days: up,', '20 days: up,']);
    });

    it('says a night without a call has none, and that the formula makes one only on some nights', () => {
        expect(vixLinesOf({ name: FORMULA_VIX, calls: vixPicksOf({ name: FORMULA_VIX, nights: 0 }) })).toEqual(['No call for Mon, Jan 4.', NO_VIX_CALL[1]]);

        render(vixCall({ name: FORMULA_VIX }));

        expect(vixLines()).toEqual(NO_VIX_CALL);
        expect(callsCard().lastChild).toHaveClass('model-vix-none');
        expect(callsCard().querySelector('.model-chip-call')).toHaveTextContent(/^No call for Fri, May 7\.$/);
        expect(callsCard()).not.toHaveTextContent('16.20');
    });

    //
    // May 7's row with what a case changes of it
    //
    const tonight = (changes, name = TREES_VIX) => [{ ...vixPicksOf({ name: name })[0], ...changes }];

    it('says only that there is none for a model with a call every night, where the file has none that night', () => {
        expect(vixLinesOf({ calls: tonight({ call_5d: null, chance_5d: null, call_20d: null, chance_20d: null }) })).toEqual(['No call for Fri, May 7.']);
    });

    it('says a hold alone has no call, beside the other’s', () => {
        expect(vixLinesOf({ calls: tonight({ call_20d: null, chance_20d: null }) })).toEqual([...TREES_CALL.slice(0, 2), '20 days: no call.']);
        expect(vixLinesOf({ calls: tonight({ call_5d: null, chance_5d: null }) })).toEqual([TREES_CALL[0], '5 days: no call.', TREES_CALL[2]]);
    });

    it('says a call down with no chance as lower', () => {
        expect(vixLinesOf({ calls: tonight({ call_5d: 'down', chance_5d: null }) })[1]).toBe('5 days: down, lower than that on Fri, May 14.');
    });

    it.each([
        [0.08, 'An 8.0%'],
        [0.113, 'An 11.3%'],
        [0.18, 'An 18.0%'],
        [0.8, 'An 80.0%'],
        [0.856, 'An 85.6%'],
        [0, 'A 0.0%'],
        [0.018, 'A 1.8%'],
        [0.1, 'A 10.0%'],
        [0.12, 'A 12.0%'],
        [0.481, 'A 48.1%'],
        [0.78, 'A 78.0%'],
        [1, 'A 100.0%'],
    ])('gives a chance of %p the article its number is read with: %s', (chance, printed) => {
        expect(vixLinesOf({ calls: tonight({ chance_5d: chance }) })[1]).toBe(`5 days: up. ${printed} chance that it closes higher than that on Fri, May 14.`);
    });

    it('takes the days the file gives, and the calendar’s where it gives none, as When does', () => {
        const later = { ends_on_5d: '2027-05-17', ends_on_20d: '2027-06-08' };
        const none = { ends_on_5d: null, ends_on_20d: undefined };
        const daysIn = (calls) => vixLinesOf({ calls: calls }).slice(1).map((line) => line.match(/ on (.*)\.$/)[1]);

        expect(daysIn(tonight(later))).toEqual(['Mon, May 17', 'Tue, Jun 8']);
        expect(vixDaysOf({ calls: tonight(later) })).toEqual(vixDaysOn('Fri, May 7', 'Mon, May 17', 'Tue, Jun 8'));
        expect(daysIn(tonight(none))).toEqual(['Fri, May 14', 'Mon, Jun 7']);
        expect(vixDaysOf({ calls: tonight(none) })).toEqual(vixDaysOn('Fri, May 7', 'Fri, May 14', 'Mon, Jun 7'));
    });

    it('is the newest night’s alone of the 60 the calls hold, found by its day, whatever order they come in', () => {
        const calls = vixPicksOf();

        expect(calls).toHaveLength(60);
        expect(vixLinesOf({ calls: calls.slice().reverse() })).toEqual(TREES_CALL);
        expect(vixLinesOf({ calls: calls.slice(1) })[0]).toBe('The VIX closed at 16.05 on Thu, May 6.');
    });

    it('is a card the link on /model lands on, by its id, and asks for nothing itself', () => {
        render(vixCall());

        expect(callsCard()).toBe(screen.getByRole('region', { name: 'Tonight’s call' }));
        expect(callsCard()).toHaveClass('model-card', 'model-calls-card');
        expect(signedIn).not.toHaveBeenCalled();
        expect(loadCallPicks).not.toHaveBeenCalled();
    });

    it('marks where the VIX closed and each day to be kept on one line', () => {
        const kept = () => [...callsCard().querySelectorAll('.model-chip-kept')].map((part) => part.textContent);
        const { rerender } = render(vixCall());

        expect(kept()).toEqual(['16.20', 'Fri, May 7', 'Fri, May 14', 'Mon, Jun 7']);

        rerender(vixCall({ name: FORMULA_VIX }));

        expect(kept()).toEqual(['Fri, May 7']);
    });

    it.each([
        ['a reader signed out', { reader: false, calls: undefined }],
        ['a reader signed out, of the formula', { name: FORMULA_VIX, reader: false, calls: undefined }],
        ['a session the api no longer takes', { calls: PICKS_SIGNED_OUT }],
    ])('shows the ways to sign in and up in its place to %s', (who, props) => {
        render(vixCall(props));

        const message = callsCard().querySelector('.model-calls-message');

        expect(message.querySelector('.model-calls-message-title')).toHaveTextContent(/^Sign in to see tonight’s call$/);
        expect(message.lastChild.textContent).toBe('Its newest call is for signed-in readers. Sign in or Sign up.');
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(callsCard().lastChild).toBe(message);
        expect(vixLines()).toEqual([]);
        expect(screen.queryByRole('status')).toBeNull();
    });

    it.each([
        ['the session is looked at', { reader: null, calls: undefined }],
        ['a signed-in reader’s calls are on their way', { calls: undefined }],
    ])('has bars in its place while %s, as many as its lines, and says it is loading, until the calls are in', (what, props) => {
        [[TREES_VIX, 3, '.model-vix-call', TREES_CALL], [FORMULA_VIX, 2, '.model-vix-none', NO_VIX_CALL]].forEach(([name, count, place, lines]) => {
            const { rerender, unmount } = render(vixCall({ name: name, ...props }));

            expect(screen.getByRole('status')).toHaveTextContent('Loading the calls…');
            expect(callsCard().querySelectorAll(`${place} .graph-pending-bar`)).toHaveLength(count);
            expect(callsCard().querySelector(place)).toHaveAttribute('aria-hidden', 'true');
            expect(callsCard().querySelector(place)).toHaveTextContent(/^$/);

            rerender(vixCall({ name: name }));

            expect(screen.queryByRole('status')).toBeNull();
            expect(callsCard().querySelector('.graph-pending-bar')).toBeNull();
            expect(vixLines()).toEqual(lines);
            unmount();
        });
    });

    it.each([
        ['the api answers none', NO_PICKS],
        ['their file has no rows', []],
    ])('says the model hasn’t published any calls yet where %s', (why, calls) => {
        render(vixCall({ calls: calls }));

        const message = callsCard().querySelector('.model-calls-message');

        expect(message.querySelector('.model-calls-message-title')).toHaveTextContent(/^No calls yet$/);
        expect(message.lastChild.textContent).toBe('trees-vix hasn’t published any calls yet.');
        expect(callsCard().lastChild).toBe(message);
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('says calls that could not be read could not be', () => {
        render(vixCall({ calls: PICKS_FAILED }));

        const line = screen.getByText('The calls could not be read. Try again in a few minutes.');

        expect(line).toHaveClass('model-status', 'model-status-empty');
        expect(callsCard().lastChild).toBe(line);
    });
});

describe('tonight’s expected move, on a VIX moves model’s page, from format 23 (#403)', () => {
    const sizes = () => [...callsCard().querySelectorAll('.model-vix-size')].map((line) => line.textContent);

    it('says under each hold’s call how far the VIX is expected to move, either way, to a tenth of a point', () => {
        render(vixCall({ calls: vixPicksOf({ sized: true }) }));

        expect(sizes()).toEqual(['Expected move: about 3.0 points, either way.', 'Expected move: about 4.0 points, either way.']);
        expect(vixLines().slice(1)).toEqual([
            `${TREES_CALL[1]}Expected move: about 3.0 points, either way.`,
            `${TREES_CALL[2]}Expected move: about 4.0 points, either way.`,
        ]);
    });

    it('rounds to a tenth, and says 0 as 0.0', () => {
        const row = vixPicksOf({ sized: true })[0];

        render(vixCall({ calls: [{ ...row, size_5d: 2.649, size_20d: 0 }] }));

        expect(sizes()).toEqual(['Expected move: about 2.6 points, either way.', 'Expected move: about 0.0 points, either way.']);
    });

    it('says it under a call with no chance, and not on a hold with no call or no expected move', () => {
        const row = vixPicksOf({ sized: true })[0];

        const { unmount } = render(vixCall({ calls: [{ ...row, chance_5d: null, call_20d: null, chance_20d: null }] }));
        expect(sizes()).toEqual(['Expected move: about 3.0 points, either way.']);
        unmount();

        render(vixCall({ calls: [{ ...row, size_5d: null }] }));
        expect(sizes()).toEqual(['Expected move: about 4.0 points, either way.']);
    });

    it('says nothing of it for a format 22 file, or for the formula, whose lines read as they did', () => {
        expect(vixLinesOf({})).toEqual(TREES_CALL);

        const { unmount } = render(vixCall({ calls: vixPicksOf() }));
        expect(sizes()).toEqual([]);
        unmount();

        render(vixCall({ name: FORMULA_VIX, calls: vixPicksOf({ name: FORMULA_VIX, tonight: 'up', sized: true }) }));
        expect(callsCard().querySelectorAll('.model-vix-call li')).toHaveLength(2);
        expect(sizes()).toEqual([]);
    });

    it('stands on a line of its own under the call', () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8');

        expect(scss).toMatch(/\.model-vix-call \.model-vix-size \{\s*display: block;/);
    });
});

describe('the When card, on a VIX moves model’s page (#398)', () => {
    //
    // the days of May 7's calls, the 20-day hold's past Memorial Day, and of the first
    // night's, past Martin Luther King, Jr. Day
    //
    const FRIDAY = vixDaysOn('Fri, May 7', 'Fri, May 14', 'Mon, Jun 7');
    const FIRST = vixDaysOn('Mon, Jan 4', 'Mon, Jan 11', 'Tue, Feb 2');

    it('gives three days, each under its name and over what happens on it: the night of the newest call, and the day each hold ends and is scored', () => {
        const { container } = render(<VixWhen calls={vixPicksOf()} today={vixToday()} holds={VIX_HOLDS} />);

        expect(container.firstChild).toHaveClass('model-stat', 'model-picks-when', 'model-chip-when', 'model-vix-when');
        expect(container.querySelector('.model-stat-label')).toHaveTextContent(/^When$/);
        expect([...container.querySelectorAll('.model-picks-when-row')].map((row) => [...row.children].map((cell) => cell.className)))
            .toEqual(Array(3).fill(['model-picks-when-name', 'model-picks-when-day', 'model-picks-when-time']));
        expect(vixDaysOf({ calls: vixPicksOf() })).toEqual(FRIDAY);
        expect(vixDaysOf({ calls: vixPicksOf({ name: FORMULA_VIX }) })).toEqual(FRIDAY);
    });

    it.each([
        ['signed out, or whose calls are on their way', undefined],
        ['whose session the api no longer takes', PICKS_SIGNED_OUT],
        ['with no calls yet', NO_PICKS],
        ['whose calls have no rows', []],
        ['whose calls could not be read', PICKS_FAILED],
    ])('is of the newest trading day before today, by the calendar, for a reader %s', (who, calls) => {
        expect(vixDaysOf({ calls: calls })).toEqual(FRIDAY);
        expect(vixDaysOf({ calls: calls, today: vixToday(0) })).toEqual(FIRST);
    });

    it.each([
        ['Mon May 10, over the weekend, for Fri May 7 still', '2027-05-10', FRIDAY],
        ['Mon Jan 18, a holiday, for Fri Jan 15, whose 20 days run past Washington’s Birthday too', '2027-01-18', vixDaysOn('Fri, Jan 15', 'Mon, Jan 25', 'Tue, Feb 16')],
        ['Mon Mar 29, for Thu Mar 25, past Good Friday', '2027-03-29', vixDaysOn('Thu, Mar 25', 'Fri, Apr 2', 'Fri, Apr 23')],
    ])('counts the calendar’s days over weekends and holidays, on %s', (what, today, days) => {
        expect(vixDaysOf({ today: today })).toEqual(days);
    });

    it('is the newest night the model made calls on, where it said nothing for a later one', () => {
        expect(vixDaysOf({ calls: vixPicksOf(), today: '2027-05-11' })).toEqual(FRIDAY);
        expect(vixDaysOf({ today: '2027-05-11' })).toEqual(vixDaysOn('Mon, May 10', 'Mon, May 17', 'Tue, Jun 8'));
    });

    it('is the last trading day before a retired model’s retire day, not a night it never called, and the newest before today where that day hasn’t come', () => {
        expect(vixDaysOf({ retired: '2027-03-01' })).toEqual(vixDaysOn('Fri, Feb 26', 'Fri, Mar 5', 'Mon, Mar 29'));
        expect(vixDaysOf({ retired: vixToday() })).toEqual(FRIDAY);
    });
});

describe('the styles of a VIX moves model’s two cards (#398)', () => {
    const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

    //
    // each rule weighs the same as the Chip equipment moves model's it takes the place
    // of, so it wins by coming after the last of them
    //
    it('stand its three days side by side on a phone of any width, each name on one line', () => {
        const chips = scss.lastIndexOf('.model-chip-when');
        const days = scss.search(/\.model-vix-when \.model-picks-when-rows \{\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);

        expect(chips).toBeGreaterThan(-1);
        expect(days).toBeGreaterThan(chips);
        expect(scss.slice(days)).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.model-vix-when \.model-picks-when-name \{\s*min-height: 0;/);
    });

    it('draw which way each hold is called larger and bolder than its words, on a line of its own on a phone', () => {
        const wide = scss.search(/\.model-vix-call \{[^@]*strong \{[^}]*font-size: 18px;\s*font-weight: 600;/);
        const phone = scss.search(/@media \(max-width: 767\.98px\) \{\s*\.model-vix-call \{[^@]*strong \{\s*display: block;/);

        expect(wide).toBeGreaterThan(-1);
        expect(phone).toBeGreaterThan(wide);
    });
});
