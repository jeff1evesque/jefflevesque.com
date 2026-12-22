/**
 * pairs-page.test.jsx: /model/:model/pairs, an option pairs model's pairs for
 * the night, for signed-in readers (#365): the When boxes, the 10 best pairs,
 * a stock found by its ticker, its record and the page's foot, and what the page
 * says where there are none to show. From #370, the model's category's badge in
 * the heading. From #378, the page where the file has no prices.
 *
 * The model api is replaced at source.js, so each case says what the listing and
 * the pairs answer, and the session at account-api.js. The pairs are the real
 * worker's reading of the night's file, made the night of Fri Dec 11, 2026 --
 * see model-fixtures.js's pairPicksOf -- and New York's day is Sun Dec 13, 2026,
 * the day before their buy day, unless a case moves it -- see scores.js's
 * newYorkToday.
 */

jest.mock('../../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadPairPicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
}));
jest.mock('../../../import/layout/model/scores.js', () => ({
    ...jest.requireActual('../../../import/layout/model/scores.js'),
    newYorkToday: jest.fn(),
}));

import fs from 'fs';
import path from 'path';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import PairsPageRoute, {
    DEAR,
    MISSING,
    PairFound,
    PairsPage,
    PairsTable,
    TITLE,
    UNRANKED,
    bestOf,
    chanceWords,
    dollarsOf,
    eachOf,
    hasPrices,
    moveWords,
    placeWords,
    rightWords,
    strikeOf,
    widestOf,
} from '../../../import/layout/model/pairs-page.jsx';
import {
    NO_PICKS,
    PICKS_FAILED,
    PICKS_SIGNED_OUT,
    loadListing,
    loadPairPicks,
} from '../../../import/layout/model/source.js';
import { signedIn } from '../../../import/general/account-api.js';
import { newYorkToday } from '../../../import/layout/model/scores.js';
import {
    MODEL_TYPES,
    PAIRS_TASK,
    TASKS,
    format13Of,
    format14ListingOf,
    modelOf,
    pairPicksOf,
    pairsModelOf,
} from '../../../test-support/model-fixtures.js';

//
// the listing: a stock model, pt-gnn, and the three pairs models, each with
// `results` -- see pairsModelOf
//
function listingWith(models = null, results = 'both') {
    return {
        tasks: TASKS.concat([PAIRS_TASK]),
        types: MODEL_TYPES,
        format_version: 13,
        average_days: 20,
        models: models || [
            modelOf({ name: 'pt-gnn' }),
            pairsModelOf('tables-pairs', results),
            pairsModelOf('tables-pairs-trained', results),
            pairsModelOf('tables-pairs-lstm', results),
        ],
    };
}

//
// `rows` as the worker reads them from the file the model api sends anyone but
// an admin, which has none of the three price columns (#378) -- see
// pairs-fixtures.test.js, where the worker reads one
//
function withoutPrices(rows = pairPicksOf()) {
    return rows.map((row) => ({ ...row, stock_price: null, last_bid: null, last_ask: null }));
}

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

//
// what the api and the session answer: the listing, whether a reader is signed
// in, and the night's pairs
//
function answer({ listing = listingWith(), reader = true, picks = pairPicksOf() } = {}) {
    loadListing.mockResolvedValue(listing);
    signedIn.mockResolvedValue(reader);
    loadPairPicks.mockResolvedValue(picks);
}

async function open(name = 'tables-pairs') {
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <PairsPage name={name} />
            </MemoryRouter>
        );
    });

    return view;
}

//
// the table's rows, each as its cells' text
//
function tableRows() {
    const table = screen.getByRole('table', { name: 'The 10 best pairs' });

    return [...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// the table's headings
//
function headings() {
    return screen.getAllByRole('columnheader').map((cell) => cell.textContent);
}

//
// a part's boxes, each as its parts' text
//
function boxesIn(selector) {
    return [...document.querySelectorAll(`${selector} .model-pairs-box`)]
        .map((box) => [...box.children].map((part) => part.textContent));
}

//
// a row's two bars, each as its kind and its width
//
function barsOf(row) {
    return [...row.querySelectorAll('.model-pairs-bar')].map((bar) => [bar.className, bar.style.width]);
}

//
// the stock found, as its lines' text
//
function foundLines() {
    const found = document.querySelector('.model-pairs-found');

    return found ? [...found.children].map((line) => line.textContent) : null;
}

async function lookUp(text) {
    const box = screen.getByRole('textbox', { name: 'Ticker' });

    await userEvent.clear(box);

    if (text) {
        await userEvent.type(box, text);
    }

    return box;
}

beforeEach(() => {
    loadListing.mockReset();
    loadPairPicks.mockReset();
    signedIn.mockReset();
    newYorkToday.mockReset();
    newYorkToday.mockReturnValue('2026-12-13');
});

describe('signed out', () => {
    it('says the pairs are for signed-in readers, with the ways to sign in and up, and asks for no file', async () => {
        answer({ reader: false });
        await open();

        const message = screen.getByRole('region', { name: 'Sign in to see the pairs' });

        expect(message).toHaveTextContent('Option pairs are for signed-in readers. Sign in or Sign up.');
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(loadPairPicks).not.toHaveBeenCalled();
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('keeps the heading, the model\'s status and the way back to its page', async () => {
        answer({ reader: false });
        await open();

        expect(screen.getByRole('heading', { level: 4, name: TITLE })).toBeInTheDocument();
        expect(TITLE).toBe('Option Pairs');
        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent('Live');
        expect(screen.getByRole('link', { name: '‹ tables-pairs' })).toHaveAttribute('href', '/model/tables-pairs');
    });

    it.each([
        ['tables-pairs', 'Formula'],
        ['tables-pairs-trained', 'Linear regression'],
        ['tables-pairs-lstm', 'RNN'],
    ])('has %s\'s type in a badge after its status (#368): %s', async (name, said) => {
        answer();
        await open(name);

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual(['', 'model-pill model-pill-live', 'model-pill model-pill-type']);
        expect(parts[2]).toHaveTextContent(new RegExp(`^${said}$`));
    });

    it('has no type badge before format 13, nor for a model whose type the listing doesn\'t name (#368)', async () => {
        answer({ listing: { ...listingWith(), format_version: 12 } });

        const view = await open();

        expect(document.querySelector('.model-heading .model-pill-live')).not.toBeNull();
        expect(document.querySelector('.model-pill-type')).toBeNull();
        view.unmount();

        answer({ listing: listingWith([pairsModelOf('tables-pairs', 'both', { type: 'transformer' })]) });
        await open();

        expect(document.querySelector('.model-heading .model-pill-live')).not.toBeNull();
        expect(document.querySelector('.model-pill-type')).toBeNull();
    });

    it.each([
        ['tables-pairs', 'Formula'],
        ['tables-pairs-trained', 'Linear regression'],
        ['tables-pairs-lstm', 'RNN'],
    ])('has %s\'s category in a badge right after its type\'s, from format 14 (#370)', async (name, said) => {
        answer({ listing: format14ListingOf() });
        await open(name);

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual([
            '',
            'model-pill model-pill-live',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
        ]);
        expect(parts[2]).toHaveTextContent(new RegExp(`^${said}$`));
        expect(parts[3]).toHaveTextContent(/^Finance$/);
    });

    it('has no category badge with a format 13 listing, and its type\'s as it was (#370)', async () => {
        answer({ listing: format13Of(format14ListingOf()) });
        await open();

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual(['', 'model-pill model-pill-live', 'model-pill model-pill-type']);
        expect(document.querySelector('.model-pill-category')).toBeNull();
    });

    it('has no category badge while the listing is on its way (#370)', async () => {
        loadListing.mockReturnValue(new Promise(() => {}));
        signedIn.mockResolvedValue(true);
        await open();

        expect(document.querySelector('.model-heading .graph-pending-bar')).not.toBeNull();
        expect(document.querySelector('.model-pill-category')).toBeNull();
    });

    it('says so too where the api no longer takes the reader\'s session', async () => {
        answer({ picks: PICKS_SIGNED_OUT });
        await open();

        expect(loadPairPicks).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('region', { name: 'Sign in to see the pairs' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('the 10 best pairs', () => {
    it('asks for the night\'s file once, by the model\'s name', async () => {
        answer();
        await open();

        expect(loadPairPicks).toHaveBeenCalledTimes(1);
        expect(loadPairPicks).toHaveBeenCalledWith('tables-pairs');
    });

    it('lists the 10 best in rank order, each figure as the issue words it', async () => {
        answer();
        await open();

        const rows = tableRows();

        expect(rows.map((row) => row[1].split('at ')[0])).toEqual(['MU', 'DELL', 'AMD', 'RCL', 'INTC', 'CMG', 'NVDA', 'SHW', 'CBOE', 'MO']);
        expect(rows[0]).toEqual([
            '1',
            'MUat $756.29',
            'the $760 call and the $760 put' + 'expiring Feb 19, 2027',
            '$189.50 a share' + '$18,950 for one of each',
            '3.43% a day' + '4.24% a day',
            '65%',
        ]);
        expect(rows.map((row) => row[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    });

    it('shows none of the night\'s other pairs, ranked past the 10 or not at all', async () => {
        answer();
        await open();

        const table = screen.getByRole('table', { name: 'The 10 best pairs' });

        ['AAPL', 'BRK.B', 'XOM'].forEach((ticker) => {
            expect(within(table).queryByText(ticker)).toBeNull();
        });
    });

    it('names its columns, the last two as a phone\'s card names them', async () => {
        answer();
        await open();

        const table = screen.getByRole('table', { name: 'The 10 best pairs' });
        const [first] = table.querySelectorAll('tbody tr');

        expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
            '#', 'Stock', 'Buy', 'Cost', 'Its move, priced and usual', 'Chance it does better than the middle pair',
        ]);
        expect(first.querySelector('.model-pair-moves')).toHaveAttribute('data-label', 'Its move, priced and usual');
        expect(first.querySelector('.model-pair-chance')).toHaveAttribute('data-label', 'Chance it does better than the middle pair');
        expect(within(first).getByRole('rowheader')).toHaveTextContent('MUat $756.29');
    });

    it('draws each pair\'s two moves as two bars on one scale, the largest move shown filling its track', async () => {
        answer();
        await open();

        const rows = [...screen.getByRole('table', { name: 'The 10 best pairs' }).querySelectorAll('tbody tr')];

        //
        // MU's usual 4.24% is the largest of the 20, and MO's are the smallest
        //
        expect(barsOf(rows[0])).toEqual([
            ['model-pairs-bar model-pairs-priced', `${(0.0343 / 0.0424) * 100}%`],
            ['model-pairs-bar model-pairs-usual', '100%'],
        ]);
        expect(barsOf(rows[9])).toEqual([
            ['model-pairs-bar model-pairs-priced', `${(0.014 / 0.0424) * 100}%`],
            ['model-pairs-bar model-pairs-usual', `${(0.0171 / 0.0424) * 100}%`],
        ]);
        expect(within(rows[0]).getByRole('img', { name: 'Priced for 3.43% a day, usually moves 4.24% a day' })).toBeInTheDocument();
    });

    it('names the two bars in a key over the table', async () => {
        answer();
        await open();

        const key = screen.getByRole('list', { name: 'The bars' });

        expect(within(key).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['priced for', 'usually moves']);
        expect(key.querySelector('.model-pairs-priced')).not.toBeNull();
        expect(key.querySelector('.model-pairs-usual')).not.toBeNull();
    });

    it('gives a strike of dollars and cents to the cent', async () => {
        answer();
        await open();

        expect(tableRows()[9][2]).toBe('the $57.50 call and the $57.50 put' + 'expiring Feb 19, 2027');
    });

    it('gives a dash where the file leaves out a move, an expiry or a day, and draws no bar for the move', async () => {
        const rows = pairPicksOf().map((row) => (row.ticker === 'MU' ? { ...row, priced_move: null, expiry: null, sell_on_30d: null } : row));

        answer({ picks: rows });
        await open();

        const [first] = screen.getByRole('table', { name: 'The 10 best pairs' }).querySelectorAll('tbody tr');

        expect(tableRows()[0][2]).toBe('the $760 call and the $760 put' + 'expiring –');
        expect(tableRows()[0][4]).toBe('–' + '4.24% a day');
        expect(barsOf(first)).toEqual([['model-pairs-bar model-pairs-usual', '100%']]);
        expect(boxesIn('.model-pairs-when')[3]).toEqual(['Sell both, 30-day hold', '–', 'at 3:40 PM, at the bid']);

        await lookUp('MU');

        expect(foundLines().slice(1)).toEqual([
            'Buy the $760 call and the $760 put, expiring –: $189.50 a share, $18,950 for one of each. Chance it does better than the middle pair: 65%.',
            'Its options are priced for –. It usually moves 4.24% a day.',
        ]);
    });
});

describe('when to buy and sell', () => {
    it('gives the day the pairs were made from, the buy day and each hold\'s sell day, a box each', async () => {
        answer();
        await open();

        expect(screen.getByRole('region', { name: 'When to buy and sell' })).toBeInTheDocument();
        expect(boxesIn('.model-pairs-when')).toEqual([
            ['Made from', 'Fri, Dec 11'],
            ['Buy both', 'Mon, Dec 14', 'at 9:40 AM, at the ask'],
            ['Sell both, 20-day hold', 'Wed, Jan 13', 'at 3:40 PM, at the bid'],
            ['Sell both, 30-day hold', 'Thu, Jan 28', 'at 3:40 PM, at the bid'],
        ]);
    });

    it('has no hold picker, as the pairs are the same on both holds', async () => {
        answer();
        await open();

        expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('says the pairs are older than their buy day once it has passed in New York, and not before', async () => {
        answer();
        newYorkToday.mockReturnValue('2026-12-14');
        const first = await open();

        expect(document.querySelector('.model-picks-older')).toBeNull();
        first.unmount();

        newYorkToday.mockReturnValue('2026-12-15');
        await open();

        expect(document.querySelector('.model-picks-older')).toHaveTextContent(
            'These pairs were made from the data of Fri, Dec 11, to buy on Mon, Dec 14. That day has passed, and tables-pairs hasn’t published newer ones yet.',
        );
        expect(screen.getByRole('table', { name: 'The 10 best pairs' })).toBeInTheDocument();
    });
});

describe('find a stock', () => {
    it('is a box named Ticker, an example in it, finding nothing until a ticker is typed', async () => {
        answer();
        await open();

        const box = screen.getByRole('textbox', { name: 'Ticker' });

        expect(box).toHaveAttribute('placeholder', 'AAPL');
        expect(box).toHaveValue('');
        expect(foundLines()).toBeNull();
        expect(screen.queryByText(MISSING)).toBeNull();
    });

    it('finds a stock among the 10 best as it is typed, in any case, with its place and its pair', async () => {
        answer();
        await open();
        await lookUp('amd');

        expect(foundLines()).toEqual([
            'AMD at $187.65, number 3 of the 10 best',
            'Buy the $190 call and the $190 put, expiring Feb 19, 2027: $36.10 a share, $3,610 for one of each. Chance it does better than the middle pair: 64%.',
            'Its options are priced for 2.63% a day. It usually moves 3.33% a day.',
        ]);
    });

    it('finds MU as the table gives it', async () => {
        answer();
        await open();
        await lookUp('MU');

        expect(foundLines()).toEqual([
            'MU at $756.29, number 1 of the 10 best',
            'Buy the $760 call and the $760 put, expiring Feb 19, 2027: $189.50 a share, $18,950 for one of each. Chance it does better than the middle pair: 65%.',
            'Its options are priced for 3.43% a day. It usually moves 4.24% a day.',
        ]);
    });

    it('finds a stock inside the 100 and past the 10, by its place among the 100', async () => {
        answer();
        await open();
        await lookUp('AAPL');

        expect(foundLines()).toEqual([
            'AAPL at $236.12, number 37 of the 100',
            'Buy the $235 call and the $235 put, expiring Feb 19, 2027: $29.65 a share, $2,965 for one of each. Chance it does better than the middle pair: 52%.',
            'Its options are priced for 1.72% a day. It usually moves 1.68% a day.',
        ]);
    });

    it('says a stock outside the 100 costs too much to trade, and still shows its two moves', async () => {
        answer();
        await open();
        await lookUp('xom');

        expect(foundLines()).toEqual([
            'XOM at $112.27, outside the 100',
            DEAR,
            'Its options are priced for 1.61% a day. It usually moves 1.49% a day.',
        ]);
        expect(DEAR).toBe('It costs too much to trade: its gap between the buy and sell prices isn’t among the night’s 100 smallest.');
    });

    it('reads a ticker as the picks page does, so BRK/B finds BRK.B', async () => {
        answer();
        await open();
        await lookUp(' brk/b ');

        expect(foundLines()[0]).toBe('BRK.B at $489.30, number 61 of the 100');
    });

    it('says there is no pair for a stock the file has none for, and finds nothing for a blank box', async () => {
        answer();
        await open();
        await lookUp('ZZZZ');

        expect(screen.getByRole('status')).toHaveTextContent('No pair for this stock tonight.');
        expect(MISSING).toBe('No pair for this stock tonight.');
        expect(foundLines()).toBeNull();

        await lookUp('   ');

        expect(screen.queryByText(MISSING)).toBeNull();
        expect(foundLines()).toBeNull();
    });
});

describe('a file with no prices, as anyone but an admin gets it (#378)', () => {
    it('has a table of its other columns, no price under a ticker, and the rest of each pair as an admin\'s has it', async () => {
        answer();

        const admin = await open();
        const priced = tableRows();

        admin.unmount();
        answer({ picks: withoutPrices() });
        await open();

        expect(headings()).toEqual(['#', 'Stock', 'Buy', 'Its move, priced and usual', 'Chance it does better than the middle pair']);
        expect(tableRows()[0]).toEqual([
            '1',
            'MU',
            'the $760 call and the $760 put' + 'expiring Feb 19, 2027',
            '3.43% a day' + '4.24% a day',
            '65%',
        ]);
        expect(tableRows()).toEqual(priced.map(([rank, stock, buy, cost, moves, chance]) => [rank, stock.split('at ')[0], buy, moves, chance]));
    });

    it('leaves no gap for them: by its class, the table needs less width, and a phone\'s card has no row for the cost', async () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

        //
        // each rule is as strong as the table's own, so the later one holds: these
        // come after the table's, and the width before a phone's, which has none
        //
        const widths = [
            scss.search(/\.model-pairs-table \{[^}]*min-width: 820px;/),
            scss.search(/\.model-pairs-no-prices \{\s*min-width: 660px;\s*\}/),
            scss.search(/\.model-pairs-table \{\s*min-width: 0;\s*\}/),
        ];
        const cards = [
            scss.search(/\.model-pairs-table tr \{[^}]*'cost cost'/),
            scss.search(/\.model-pairs-no-prices tr \{\s*grid-template-areas:\s*'rank stock'\s*'buy buy'\s*'moves moves'\s*'chance chance';\s*\}/),
        ];

        expect(widths.concat(cards)).not.toContain(-1);
        expect(widths).toEqual(widths.slice().sort((a, b) => a - b));
        expect(cards).toEqual(cards.slice().sort((a, b) => a - b));

        answer();

        const admin = await open();

        expect(screen.getByRole('table').className).toBe('model-pairs-table');

        admin.unmount();
        answer({ picks: withoutPrices() });
        await open();

        expect(screen.getByRole('table').className).toBe('model-pairs-table model-pairs-no-prices');
    });

    it.each([
        ['one of the 10 best', 'AMD', [
            'AMD number 3 of the 10 best',
            'Buy the $190 call and the $190 put, expiring Feb 19, 2027. Chance it does better than the middle pair: 64%.',
            'Its options are priced for 2.63% a day. It usually moves 3.33% a day.',
        ]],
        ['one past the 10, in the 100', 'AAPL', [
            'AAPL number 37 of the 100',
            'Buy the $235 call and the $235 put, expiring Feb 19, 2027. Chance it does better than the middle pair: 52%.',
            'Its options are priced for 1.72% a day. It usually moves 1.68% a day.',
        ]],
        ['one outside the 100', 'XOM', [
            'XOM outside the 100',
            DEAR,
            'Its options are priced for 1.61% a day. It usually moves 1.49% a day.',
        ]],
    ])('finds a stock, %s, with its place, its pair and its two moves, and no price', async (name, ticker, lines) => {
        answer({ picks: withoutPrices() });
        await open();
        await lookUp(ticker);

        expect(foundLines()).toEqual(lines);
    });

    it.each(['AMD', 'AAPL', 'XOM'])('has no price on the page, in its words or its labels, nor a dash for one, with %s looked up', async (ticker) => {
        answer({ picks: withoutPrices() });
        await open();
        await lookUp(ticker);

        const page = document.querySelector('.model-pairs-page').innerHTML;

        expect(page).not.toMatch(/Cost|–|at \$|a share|for one of each/);

        //
        // the strikes say what to buy, and are the only dollars left. The ask and
        // the bid a pair is graded at are no price, so they stay
        //
        expect(page.replace(/the \$[\d.,]+ (call|put)/g, '')).not.toContain('$');
        expect(page).toContain('at 9:40 AM, at the ask');
        expect(page).toContain('at 3:40 PM, at the bid');
    });

    it('gives a dash for a price missing from a file that has them, in the table and for a stock found', async () => {
        const missing = { MU: { stock_price: null }, DELL: { last_bid: null, last_ask: null } };

        answer({ picks: pairPicksOf().map((row) => ({ ...row, ...missing[row.ticker] })) });
        await open();

        expect(headings()).toContain('Cost');
        expect(tableRows().slice(0, 2).map((row) => [row[1], row[3]])).toEqual([
            ['MUat –', '$189.50 a share' + '$18,950 for one of each'],
            ['DELLat $141.10', '– a share' + '– for one of each'],
        ]);

        await lookUp('MU');

        expect(foundLines()[0]).toBe('MU at –, number 1 of the 10 best');

        await lookUp('DELL');

        expect(foundLines().slice(0, 2)).toEqual([
            'DELL at $141.10, number 2 of the 10 best',
            'Buy the $140 call and the $140 put, expiring Feb 19, 2027: – a share, – for one of each. Chance it does better than the middle pair: 64%.',
        ]);
    });

    it('asks the whole file, so the 10 best and a stock found with no price each keep their dashes where another stock has one', async () => {
        answer({ picks: pairPicksOf().flatMap((row) => (row.ticker === 'XOM' ? [row] : withoutPrices([row]))) });
        await open();

        expect(headings()).toContain('Cost');
        expect(tableRows()).toHaveLength(10);
        tableRows().forEach((row) => {
            expect(row[1]).toMatch(/at –$/);
            expect(row[3]).toBe('– a share' + '– for one of each');
        });

        await lookUp('AAPL');

        expect(foundLines().slice(0, 2)).toEqual([
            'AAPL at –, number 37 of the 100',
            'Buy the $235 call and the $235 put, expiring Feb 19, 2027: – a share, – for one of each. Chance it does better than the middle pair: 52%.',
        ]);
    });

    it('has the table and a stock found show prices only where they are told the file has them', () => {
        const [mu] = pairPicksOf();
        const [bare] = withoutPrices([mu]);
        const table = render(<PairsTable rows={[mu]} prices />);

        expect(headings()).toContain('Cost');
        table.rerender(<PairsTable rows={[bare]} prices={false} />);
        expect(headings()).not.toContain('Cost');
        table.rerender(<PairsTable rows={[bare]} prices />);
        expect(tableRows()[0][3]).toBe('– a share' + '– for one of each');
        table.unmount();

        const found = render(<PairFound row={mu} prices />);

        expect(foundLines()[0]).toBe('MU at $756.29, number 1 of the 10 best');
        found.rerender(<PairFound row={bare} prices={false} />);
        expect(foundLines()[0]).toBe('MU number 1 of the 10 best');
        found.rerender(<PairFound row={bare} prices />);
        expect(foundLines()[0]).toBe('MU at –, number 1 of the 10 best');
    });

    it('is one where no row has a stock\'s price or a pair\'s last ask', () => {
        const none = { stock_price: null, last_bid: null, last_ask: null };

        expect(hasPrices([none, { ...none, stock_price: 756.29 }])).toBe(true);
        expect(hasPrices([none, { ...none, last_ask: 189.5 }])).toBe(true);
        expect(hasPrices([none, { ...none, last_bid: 182.7 }])).toBe(false);
        expect(hasPrices([none, {}])).toBe(false);
        expect(hasPrices([])).toBe(false);
    });
});

describe('its record', () => {
    it('gives how its 10 best have done on each hold, beside a coin flip and all 100', async () => {
        answer();
        await open();

        expect(screen.getByRole('region', { name: 'How its 10 best have done' })).toBeInTheDocument();
        expect(boxesIn('.model-pairs-record')).toEqual([
            ['20-day hold, last 20 nights', '7.1 of 10 right', 'a coin flip gets 5', 'Gained +14.2% on average, against −2.9% for all 100'],
            ['30-day hold, 14 nights so far', '7.5 of 10 right', 'a coin flip gets 5', 'Gained +33.7% on average, against +1.9% for all 100'],
        ]);
    });

    it('says when each hold\'s first result comes in, before it has one', async () => {
        answer({ listing: listingWith(null, 'none') });
        await open();

        expect(boxesIn('.model-pairs-record')).toEqual([
            ['20-day hold', 'First result on Thu, Jan 14'],
            ['30-day hold', 'First result on Fri, Jan 29'],
        ]);
    });

    it('gives a hold\'s results beside the other\'s first day, and a night as one', async () => {
        const model = pairsModelOf('tables-pairs', 'twenty');

        answer({ listing: listingWith([{ ...model, holds: { ...model.holds, '20d': { ...model.holds['20d'], days: 1 } } }]) });
        await open();

        const [twenty, thirty] = boxesIn('.model-pairs-record');

        expect(twenty[0]).toBe('20-day hold, 1 night so far');
        expect(twenty[1]).toMatch(/^\d\.\d of 10 right$/);
        expect(thirty).toEqual(['30-day hold', 'First result on Fri, Jan 29']);
    });

    it('gives a dash for a figure the listing leaves out', async () => {
        const model = pairsModelOf('tables-pairs', 'both');
        const held = model.holds['20d'];

        answer({ listing: listingWith([{ ...model, holds: { ...model.holds, '20d': { ...held, score: { ...held.score, top10_right: null }, baseline: null } } }]) });
        await open();

        expect(boxesIn('.model-pairs-record')[0]).toEqual([
            '20-day hold, last 20 nights', '– of 10 right', 'a coin flip gets 5', 'Gained +14.2% on average, against – for all 100',
        ]);
    });

    it('says when each result comes in where its first day has passed with none in yet', async () => {
        answer({ listing: listingWith(null, 'none') });
        newYorkToday.mockReturnValue('2027-02-01');
        await open();

        expect(boxesIn('.model-pairs-record')).toEqual([
            ['20-day hold', 'No 20-day results yet: each one comes in 21 trading days after its prediction.'],
            ['30-day hold', 'No 30-day results yet: each one comes in 31 trading days after its prediction.'],
        ]);
    });

    it('gives a box for each of the pairs\' holds where the listing gives the model none', async () => {
        answer({ listing: listingWith([pairsModelOf('tables-pairs', 'none', { holds: null })]) });
        await open();

        expect(boxesIn('.model-pairs-record')).toEqual([
            ['20-day hold', 'First result on Thu, Jan 14'],
            ['30-day hold', 'First result on Fri, Jan 29'],
        ]);
    });

    it('ends the page with its foot', async () => {
        answer();
        await open();

        expect(document.querySelector('.model-pairs-foot')).toHaveTextContent('The model’s guesses, not trading advice.');
        expect(document.querySelector('.model-pairs-page').lastElementChild).toHaveClass('model-pairs-foot');
    });
});

describe('where there are no pairs to show', () => {
    it('says a model has none yet where the api has none', async () => {
        answer({ picks: NO_PICKS });
        await open();

        expect(screen.getByRole('region', { name: 'No pairs yet' })).toHaveTextContent('tables-pairs hasn’t published any pairs yet.');
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('says the same of a file with no rows', async () => {
        answer({ picks: [] });
        await open();

        expect(screen.getByRole('region', { name: 'No pairs yet' })).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    //
    // a file whose rows rank none of the 10 best still has the night's days and
    // its stocks, so only the 10 best's card says so (#365)
    //
    it('keeps the days and the lookup of a file with none of the 10 best in it, and says none is ranked', async () => {
        answer({ picks: pairPicksOf().filter((row) => row.rank === null || row.rank > 10) });
        await open();

        const best = screen.getByRole('region', { name: 'The 10 best pairs' });

        expect(UNRANKED).toBe('None of tonight’s pairs is ranked.');
        expect(best).toHaveTextContent(UNRANKED);
        expect(within(best).queryByRole('table')).toBeNull();
        expect(screen.queryByRole('region', { name: 'No pairs yet' })).toBeNull();
        expect(document.querySelector('.model-pairs-page')).toHaveTextContent('Buy both');
        expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('finds a stock in a file with none of the 10 best in it', async () => {
        answer({ picks: pairPicksOf().filter((row) => row.rank === null) });
        await open();

        await userEvent.type(screen.getByRole('textbox'), 'XOM');

        expect(screen.getByRole('region', { name: 'Find a stock' })).toHaveTextContent(DEAR);
    });

    it('says the pairs could not be read where the file could not be', async () => {
        answer({ picks: PICKS_FAILED });
        await open();

        expect(screen.getByText('The pairs could not be read. Try again in a few minutes.')).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('says why a formula taken down has none, shows its record, and asks for no file', async () => {
        const down = { since: '2027-01-20', days: 1, in_a_row: 5, hold: 20 };

        answer({ listing: listingWith([pairsModelOf('tables-pairs', 'both', { down: down })]) });
        await open();

        const message = screen.getByRole('region', { name: 'No pairs while tables-pairs is down' });

        expect(message.querySelector('p').textContent).toBe(
            'tables-pairs was taken down on Jan 20: its 20-day hold did worse than the baseline 5 scored days in a row. It makes no pairs until it passes a go-live check again.',
        );
        expect(boxesIn('.model-pairs-record')[0][1]).toBe('7.1 of 10 right');
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says a trained model taken down makes none until a new version beats the baseline', async () => {
        const down = { since: '2027-01-20', days: 1, in_a_row: 5, hold: 20 };

        answer({ listing: listingWith([pairsModelOf('tables-pairs-trained', 'both', { down: down })]) });
        await open('tables-pairs-trained');

        expect(screen.getByRole('region', { name: 'No pairs while tables-pairs-trained is down' }).querySelector('p').textContent).toBe(
            'tables-pairs-trained was taken down on Jan 20: its 20-day hold did worse than the baseline 5 scored days in a row. It makes no pairs until a new version beats the baseline on the days it was tested on.',
        );
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says a retired model makes none, and asks for no file', async () => {
        answer({ listing: listingWith([pairsModelOf('tables-pairs', 'both', { retired: '2027-01-04' })]) });
        await open();

        expect(screen.getByRole('region', { name: 'No pairs' })).toHaveTextContent('tables-pairs retired Jan 4. It no longer runs, so it makes no pairs.');
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says a model of another task picks no pairs, and asks for no file', async () => {
        answer();
        await open('pt-gnn');

        expect(screen.getByRole('heading', { level: 4, name: 'No pairs' })).toBeInTheDocument();
        expect(screen.getByText('pt-gnn doesn’t pick option pairs. Only an option pairs model has pairs.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ pt-gnn' })).toHaveAttribute('href', '/model/pt-gnn');
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says there is no model by a name the listing does not hold, and leads back to every model', async () => {
        answer();
        await open('nope');

        expect(screen.getByRole('heading', { level: 4, name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByText('There is no model named “nope”.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('says there are no models to show where the listing could not be had', async () => {
        answer({ listing: null });
        await open();

        expect(screen.getByText('No models to show yet.')).toBeInTheDocument();
        expect(loadPairPicks).not.toHaveBeenCalled();
    });
});

describe('while on its way', () => {
    it('draws its shape under its heading while the listing is on its way, the way back by the name', async () => {
        const listing = deferred();

        loadListing.mockReturnValue(listing.promise);
        signedIn.mockResolvedValue(true);
        loadPairPicks.mockResolvedValue(pairPicksOf());
        await open();

        expect(screen.getByRole('heading', { level: 4, name: TITLE })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Loading the pairs…');
        expect(document.querySelector('.model-pairs-pending')).not.toBeNull();
        expect(document.querySelector('.model-heading .model-pill')).toBeNull();
        expect(document.querySelector('.model-heading .graph-pending-bar')).not.toBeNull();
        expect(screen.getByRole('link', { name: '‹ tables-pairs' })).toHaveAttribute('href', '/model/tables-pairs');
        expect(loadPairPicks).not.toHaveBeenCalled();

        await act(async () => {
            listing.resolve(listingWith());
        });

        expect(screen.getByRole('table', { name: 'The 10 best pairs' })).toBeInTheDocument();
        expect(document.querySelector('.model-pairs-pending')).toBeNull();
    });

    it('draws it too while the pairs are on their way, under the model\'s status', async () => {
        const picks = deferred();

        loadListing.mockResolvedValue(listingWith());
        signedIn.mockResolvedValue(true);
        loadPairPicks.mockReturnValue(picks.promise);
        await open();

        expect(document.querySelector('.model-pairs-pending')).not.toBeNull();
        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent('Live');
        expect(screen.queryByRole('table')).toBeNull();

        await act(async () => {
            picks.resolve(pairPicksOf());
        });

        expect(tableRows()).toHaveLength(10);
    });

    it('lets go of answers that land after the page has gone', async () => {
        const listing = deferred();
        const reader = deferred();

        loadListing.mockReturnValue(listing.promise);
        signedIn.mockReturnValue(reader.promise);

        const view = await open();

        view.unmount();

        await act(async () => {
            listing.resolve(listingWith());
            reader.resolve(true);
        });

        expect(loadPairPicks).not.toHaveBeenCalled();
    });

    it('lets go of the pairs too, where they land after the page has gone', async () => {
        const picks = deferred();

        loadListing.mockResolvedValue(listingWith());
        signedIn.mockResolvedValue(true);
        loadPairPicks.mockReturnValue(picks.promise);

        const view = await open();

        view.unmount();

        await act(async () => {
            picks.resolve(pairPicksOf());
        });

        expect(loadPairPicks).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.model-pairs-page')).toBeNull();
    });
});

describe('the route', () => {
    it('reads the model\'s name from the address', async () => {
        answer();

        await act(async () => {
            render(
                <MemoryRouter initialEntries={['/model/tables-pairs-lstm/pairs']}>
                    <Routes>
                        <Route path='/model/:model/pairs' element={<PairsPageRoute />} />
                    </Routes>
                </MemoryRouter>
            );
        });

        expect(loadPairPicks).toHaveBeenCalledWith('tables-pairs-lstm');
        expect(screen.getByRole('link', { name: '‹ tables-pairs-lstm' })).toHaveAttribute('href', '/model/tables-pairs-lstm');
        expect(tableRows()).toHaveLength(10);
    });
});

describe('the words for a pair', () => {
    it('gives dollars to the cent, with a comma in the thousands, and a dash for none', () => {
        expect(dollarsOf(189.5)).toBe('$189.50');
        expect(dollarsOf(3512.4)).toBe('$3,512.40');
        expect(dollarsOf(null)).toBe('–');
    });

    it('gives a whole strike in dollars and any other to the cent, and a dash for none', () => {
        expect(strikeOf(760)).toBe('$760');
        expect(strikeOf(1250)).toBe('$1,250');
        expect(strikeOf(57.5)).toBe('$57.50');
        expect(strikeOf(undefined)).toBe('–');
    });

    it('gives what one of each costs, 100 shares of the two, to the dollar', () => {
        expect(eachOf(189.5)).toBe('$18,950');
        expect(eachOf(7.555)).toBe('$756');
        expect(eachOf(null)).toBe('–');
    });

    it('gives a move a day to two places, a chance as a whole percent, and a record\'s right to a tenth', () => {
        expect(moveWords(0.0343)).toBe('3.43% a day');
        expect(moveWords(null)).toBe('–');
        expect(chanceWords(0.6502)).toBe('65%');
        expect(chanceWords(null)).toBe('–');
        expect(rightWords(7.1)).toBe('7.1');
        expect(rightWords(7)).toBe('7.0');
        expect(rightWords(undefined)).toBe('–');
    });

    it('gives a stock\'s place among the night\'s pairs', () => {
        expect(placeWords(3)).toBe('number 3 of the 10 best');
        expect(placeWords(10)).toBe('number 10 of the 10 best');
        expect(placeWords(11)).toBe('number 11 of the 100');
        expect(placeWords(null)).toBe('outside the 100');
    });

    it('takes the 10 best by rank, best first, whatever order the rows come in', () => {
        const rows = [{ ticker: 'C', rank: 2 }, { ticker: 'X', rank: null }, { ticker: 'A', rank: 11 }, { ticker: 'B', rank: 1 }, { ticker: 'Z', rank: 0 }];

        expect(bestOf(rows).map((row) => row.ticker)).toEqual(['B', 'C']);
    });

    it('scales the bars by the largest move shown, and by 1 where none has one', () => {
        expect(widestOf([{ priced_move: 0.02, usual_move: 0.03 }, { priced_move: 0.05, usual_move: null }])).toBe(0.05);
        expect(widestOf([{ priced_move: null, usual_move: null }])).toBe(1);
        expect(widestOf([])).toBe(1);
    });
});
