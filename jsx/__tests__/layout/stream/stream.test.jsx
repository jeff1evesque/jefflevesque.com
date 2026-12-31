/**
 * stream.test.jsx: /stream, every stream as a row of bars.
 *
 * This does not attempt line coverage. What it covers is the contract a visitor
 * actually sees: which streams have rows, under which labels, what each row shows
 * before any data has arrived, which rates are offered, and the icons over the
 * rows. The bars themselves are stream-bars.test.js's and stream-rows.test.jsx's.
 *
 * The labels are the valuable part. They come from stream-name.js, which is unit
 * tested separately -- this is what proves the component actually routes its ids
 * through it rather than rendering raw ids like 'stock-split'. The two
 * are otherwise free to drift.
 *
 * Note: get-data.js is mocked, and by default never answers, which is the
 *       genuine "before any data arrives" state. The cases about failure put the
 *       real one back, and meet setup.js's fetch, which answers not-ok.
 *
 * Note: the component is not redux-connected -- redux/container/stream/stream.jsx
 *       wraps it -- so it renders standalone with no Provider.
 */

//
// the reader's subscriptions, for the bells. Signed out unless a case says
// otherwise -- and the api's session reader imports Amplify, which jest cannot load
// unmocked.
//
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(),
}));

jest.mock('../../../import/general/get-data.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

import React from 'react';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { listSubscriptions } from '../../../import/general/account-api.js';
import getData from '../../../import/general/get-data.js';
import { KEY, VERSION } from '../../../import/general/listing-preference.js';
import { STREAMS, SEC_COMPANYFACTS } from '../../../import/general/stream-id.js';
import { performanceStream } from '../../../import/general/api-url.js';
import {
    WINDOW_CHOICES,
    localInstant,
    pageWindow,
    stepChoice,
    windowChoices,
} from '../../../import/general/rolling-window.js';
import StreamLayout from '../../../import/layout/stream/stream.jsx';
import * as streamRows from '../../../import/layout/stream/stream-rows.jsx';

//
// each stream's name, by its id. A case that expects the rows in the page's
// own order reads that order off STREAMS, so it follows stream-id.js wherever
// it puts a stream (#346)
//
const NAMES = {
    'stock-market': 'S&P 500 Options',
    'stock-tickers': 'S&P 500 Tickers',
    'daily-close': 'Daily Closes',
    'stock-split': 'Stock Splits',
    sec: 'SEC Filings',
    'sec-companyfacts': 'SEC Company Facts',
    bls: 'Bureau of Labor Statistics',
    housing: 'Housing Market',
    rates: 'Consumer Rates',
    'us-national-weather': 'US Weather Alerts',
};

function setup(props = {}) {
    return render(
        <MemoryRouter>
            <StreamLayout {...props} />
        </MemoryRouter>
    );
}

function bodyText() {
    return document.body.textContent.replace(/\s+/g, ' ');
}

//
// the rows' names, top to bottom
//
function rowNames() {
    return [...document.querySelectorAll('.stream-row .stream-row-title')]
        .map((title) => title.firstChild.textContent);
}

//
// the rate button pressed
//
function pressedRate() {
    return document.querySelector('.stream-rate[aria-pressed="true"]').textContent;
}

const { default: realGetData } = jest.requireActual('../../../import/general/get-data.js');

beforeEach(() => {
    window.history.replaceState({}, '', '/');
    getData.mockReset();
});

afterAll(() => {
    window.history.replaceState({}, '', '/');
});

describe('the stream rows', () => {
    it('gives every stream a row, in the order stream-id.js lists them', () => {
        setup();

        expect(bodyText()).toContain('Streams');
        expect(rowNames()).toEqual(STREAMS.map((stream) => NAMES[stream]));
    });

    it('says how often each stream runs, from its schedule, and first, for the daily closes alone, which four they are (#397, #404)', () => {
        const SCHEDULES = {
            'stock-market': 'weekdays, every 20 min',
            'stock-tickers': 'weekdays, every minute',
            'daily-close': 'EWY, VIX, VVIX, S&P 500 · weekdays, twice a day',
            'stock-split': 'weekdays, once a day',
            sec: 'weekdays, every 5 min',
            'sec-companyfacts': 'Mon-Sat, once a day',
            bls: 'once a day',
            housing: 'once a day',
            rates: 'once a day',
            'us-national-weather': 'daily, every 5 min',
        };

        setup();

        const schedules = [...document.querySelectorAll('.stream-row-schedule')].map((cell) => cell.textContent);

        expect(schedules).toEqual(STREAMS.map((stream) => SCHEDULES[stream]));
    });

    it('renders each stream under its display label, not its id', () => {
        //
        // the ids are 'stock-market', 'stock-tickers', 'daily-close', 'stock-split',
        // 'bls', 'sec', 'sec-companyfacts' and 'us-national-weather'. Every one has
        // to reach stream-name.js on the way to the screen, or the listing shows raw
        // identifiers.
        //
        setup();

        expect(screen.getByText('S&P 500 Options')).toBeInTheDocument();
        expect(screen.getByText('S&P 500 Tickers')).toBeInTheDocument();
        expect(screen.getByText('Daily Closes')).toBeInTheDocument();
        expect(screen.getByText('Stock Splits')).toBeInTheDocument();
        expect(screen.getByText('Bureau of Labor Statistics')).toBeInTheDocument();
        expect(screen.getByText('SEC Filings')).toBeInTheDocument();
        expect(screen.getByText('SEC Company Facts')).toBeInTheDocument();
        expect(screen.getByText('US Weather Alerts')).toBeInTheDocument();
    });

    it('never leaks a raw stream id to the screen', () => {
        setup();

        const text = bodyText();
        expect(text).not.toContain('stock-market');
        expect(text).not.toContain('stock-tickers');
        expect(text).not.toContain('daily-close');
        expect(text).not.toContain('stock-split');
        expect(text).not.toContain('sec-companyfacts');
        expect(text).not.toContain('us-national-weather');
    });

    it('distinguishes the stock streams', () => {
        //
        // they sit adjacent in the listing. The split feed differs from the other
        // two only in scope, which is the whole reason stream-name.js matches on
        // the WHOLE id rather than a prefix: a prefix match would label the split
        // feed 'S&P 500 Options'. The two S&P 500 streams are labeled for which
        // one each is (#314).
        //
        setup();

        expect(screen.getByText('S&P 500 Options')).toBeInTheDocument();
        expect(screen.getByText('S&P 500 Tickers')).toBeInTheDocument();
        expect(screen.getByText('Stock Splits')).toBeInTheDocument();
    });
});

describe('each row before data arrives', () => {
    it('heads the rows with the stream, health, coverage and total records, once each', () => {
        setup();

        const headings = [...document.querySelectorAll('.stream-rows-sort')].map((button) => button.firstChild.textContent);

        expect(headings).toEqual(['Stream', 'Health', 'Coverage', 'Total Records']);
    });

    it('shows n/a rather than a zero or a blank', () => {
        //
        // 'n/a' and 0 mean different things here: one is "not measured yet", the
        // other is "measured, and nothing arrived". Rendering 0 before the first
        // response would read as an outage.
        //
        setup();

        const figures = [...document.querySelectorAll('.stream-row-figure')].map((cell) => cell.textContent);

        expect(figures).toHaveLength(3 * STREAMS.length);
        expect(figures.every((figure) => figure === 'n/a')).toBe(true);
        document.querySelectorAll('.stream-row').forEach((row) => {
            expect(row.textContent).not.toContain('0%');
        });
    });

    it('marks every row loading until its report arrives', () => {
        setup();

        const lines = [...document.querySelectorAll('.stream-row-status')].map((line) => line.textContent);

        expect(lines).toEqual(STREAMS.map(() => 'Loading'));
        expect(document.querySelectorAll('.stream-row-spinner')).toHaveLength(STREAMS.length);
    });
});

describe('the rate', () => {
    it('offers exactly the rates the window has sizes for, coarsest first', () => {
        //
        // these mirror ROLLING_WINDOW in rolling-window.js, which carries minute,
        // hour, day and month -- and deliberately no per-second rate, since ingest
        // is not frequent enough for one to carry signal.
        //
        setup();

        const rates = [...document.querySelectorAll('.stream-rate')].map((button) => button.textContent);

        expect(rates).toEqual(['Month', 'Day', 'Hour', 'Minute']);
    });

    it('opens by the day', () => {
        setup();

        expect(pressedRate()).toBe('Day');
        expect(bodyText()).toContain('Last 20 Days, one bar per day');
    });

    it('opens at the rate an address names', () => {
        window.history.replaceState({}, '', '/?rate=hour');
        setup();

        expect(pressedRate()).toBe('Hour');
    });

    it('opens by the day when the address names no rate it offers', () => {
        window.history.replaceState({}, '', '/?rate=second');
        setup();

        expect(pressedRate()).toBe('Day');
    });

    it('redraws every row at a rate chosen', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Hour' }));

        expect(pressedRate()).toBe('Hour');
        expect(bodyText()).toContain('Last 24 Hours, one bar per hour');
        expect(document.querySelectorAll('.stream-row')[0].querySelectorAll('.stream-bar-slot')).toHaveLength(24);
    });

    it('draws a bar per interval of the window at each rate', () => {
        [['Month', 12], ['Day', 20], ['Hour', 24], ['Minute', 60]].forEach(([rate, bars]) => {
            window.history.replaceState({}, '', `/?rate=${rate.toLowerCase()}`);
            const { unmount } = setup();

            document.querySelectorAll('.stream-row').forEach((row) => {
                expect(row.querySelectorAll('.stream-bar-slot')).toHaveLength(bars);
            });

            unmount();
        });
    });
});

beforeEach(() => {
    listSubscriptions.mockReset();
    listSubscriptions.mockResolvedValue(null);
});

describe('each row\'s bell', () => {
    //
    // it leads to the stream's alarm page either way, and says whether the reader
    // is subscribed to any of the stream's alarms: ringing, and green, when they
    // are -- see '.control-icon.subscribed' in _article.scss
    //
    const bell = (stream) => document.querySelector(`a[href="/stream/${stream}/alarm"] svg`);
    const HELD = { alarm: 'ingest', since: '2026-09-26T12:00:00Z', terms: '2026-09' };

    it('is the plain bell for a reader who is signed out', async () => {
        setup();

        await waitFor(() => expect(listSubscriptions).toHaveBeenCalled());

        STREAMS.forEach((stream) => {
            expect(bell(stream)).toHaveAttribute('data-testid', 'NotificationsIcon');
            expect(bell(stream)).not.toHaveClass('subscribed');
        });
    });

    it('is drawn for the company facts too, now their alarm exists (#214)', async () => {
        //
        // #211 left it off while the alarms api answered their id 'no such stream'
        //
        setup();

        await waitFor(() => expect(listSubscriptions).toHaveBeenCalled());

        expect(screen.getByRole('link', { name: 'Alarms for SEC Company Facts' }))
            .toHaveAttribute('href', `/stream/${SEC_COMPANYFACTS}/alarm`);
        expect(document.querySelectorAll('.stream-row a[href$="/alarm"]')).toHaveLength(STREAMS.length);
    });

    it('rings for the company facts, for a reader subscribed to their alarm', async () => {
        listSubscriptions.mockResolvedValue([{ ...HELD, stream: SEC_COMPANYFACTS }]);

        setup();

        expect(await screen.findByLabelText('Subscribed to 1 alarm')).toBe(bell(SEC_COMPANYFACTS));
    });

    it('rings for a stream the reader is subscribed to, saying how many', async () => {
        listSubscriptions.mockResolvedValue([{ ...HELD, stream: 'bls' }]);

        setup();

        expect(await screen.findByLabelText('Subscribed to 1 alarm')).toBe(bell('bls'));
        expect(bell('bls')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
        expect(bell('bls')).toHaveClass('control-icon', 'notification', 'subscribed');
    });

    it('counts every alarm the reader holds on the stream', async () => {
        listSubscriptions.mockResolvedValue([
            { ...HELD, stream: 'sec' },
            { ...HELD, stream: 'sec', alarm: 'another' },
        ]);

        setup();

        expect(await screen.findByLabelText('Subscribed to 2 alarms')).toBe(bell('sec'));
    });

    it('lights no bell for a model\'s alarm, even one sharing a stream\'s id (#255)', async () => {
        //
        // the list holds a model's subscriptions too, which name a model and no
        // stream: a model called 'bls' is not the bls stream
        //
        listSubscriptions.mockResolvedValue([
            { model: 'bls', alarm: 'live', since: '2026-10-18T12:00:00Z', terms: '2026-10' },
            { ...HELD, stream: 'sec' },
        ]);

        setup();

        expect(await screen.findByLabelText('Subscribed to 1 alarm')).toBe(bell('sec'));

        STREAMS.filter((stream) => stream !== 'sec').forEach((stream) => {
            expect(bell(stream)).toHaveAttribute('data-testid', 'NotificationsIcon');
        });
    });

    it('leaves the bell of every other stream as it was', async () => {
        listSubscriptions.mockResolvedValue([{ ...HELD, stream: 'bls' }]);

        setup();

        await screen.findByLabelText('Subscribed to 1 alarm');

        STREAMS.filter((stream) => stream !== 'bls').forEach((stream) => {
            expect(bell(stream)).toHaveAttribute('data-testid', 'NotificationsIcon');
        });
    });

    it('still leads to the stream\'s alarm page when it rings', async () => {
        listSubscriptions.mockResolvedValue([{ ...HELD, stream: 'bls' }]);

        setup();

        expect((await screen.findByLabelText('Subscribed to 1 alarm')).closest('a'))
            .toHaveAttribute('href', '/stream/bls/alarm');
    });

    it('stays plain when the subscriptions could not be listed', async () => {
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        listSubscriptions.mockRejectedValue(new Error('busy, try again'));

        setup();

        await waitFor(() => expect(quiet).toHaveBeenCalledWith(expect.stringContaining('busy, try again')));
        expect(bell('bls')).toHaveAttribute('data-testid', 'NotificationsIcon');

        quiet.mockRestore();
    });
});

describe('the sort, kept for the next visit', () => {
    //
    // kept in localStorage, which lasts the whole of this file, so each case
    // starts from an empty one -- see listing-preference.js
    //
    beforeEach(() => {
        window.localStorage.clear();
    });

    afterAll(() => {
        window.localStorage.clear();
    });

    const keep = (sort) => window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, stream: { sort: sort } }));
    const kept = () => (JSON.parse(window.localStorage.getItem(KEY) || '{}').stream || {}).sort;
    const pressed = () => [...document.querySelectorAll('.stream-rows-sort[aria-pressed="true"]')]
        .map((button) => button.firstChild.textContent);

    it('opens in the page\'s own order when nothing is kept', () => {
        setup();

        expect(pressed()).toEqual([]);
        expect(screen.getByRole('button', { name: /^Sort: / })).toHaveAccessibleName('Sort: Your order');
    });

    it('opens sorted as the reader left it', () => {
        keep({ key: 'total', dir: 'asc' });

        setup();

        expect(pressed()).toEqual(['Total Records']);
        expect(screen.getByRole('button', { name: /^Sort: / }))
            .toHaveAccessibleName('Sort: Total Records, fewest first');
    });

    it('opens sorted by name as the reader left it, A to Z inside each section (#216, #346)', () => {
        keep({ key: 'name', dir: 'asc' });

        setup();

        expect(pressed()).toEqual(['Stream']);
        expect(rowNames()).toEqual([
            'Daily Closes', 'S&P 500 Options', 'S&P 500 Tickers', 'Stock Splits',
            'SEC Company Facts', 'SEC Filings',
            'Bureau of Labor Statistics', 'Consumer Rates', 'Housing Market',
            'US Weather Alerts',
        ]);
    });

    it('keeps a sort by name the reader chooses', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Stream' }));

        expect(kept()).toEqual({ key: 'name', dir: 'asc' });
    });

    it('keeps a sort the reader chooses, and lets it go on the third click', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Health' }));
        expect(kept()).toEqual({ key: 'health', dir: 'desc' });

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Health' }));
        expect(kept()).toEqual({ key: 'health', dir: 'asc' });

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Health' }));
        expect(kept()).toBeUndefined();
    });

    it('keeps a sort chosen from the phone\'s button', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: /^Sort: / }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Coverage, highest first' }));

        expect(kept()).toEqual({ key: 'coverage', dir: 'desc' });
    });

    it('ignores a kept sort naming a figure it no longer offers', () => {
        keep({ key: 'lag', dir: 'desc' });

        setup();

        expect(pressed()).toEqual([]);
    });
});

describe('the window menu between the arrows (#222)', () => {
    const menu = () => screen.getByRole('combobox', { name: 'Window' });
    const chosen = () => menu().options[menu().selectedIndex].textContent;
    const addressEnd = () => new URLSearchParams(window.location.search).get('end');
    const earlier = () => screen.getByRole('button', { name: 'Earlier 24 hours' });

    it('sits between the arrows, naming the window on screen', () => {
        setup();

        const pager = document.querySelector('.stream-pager');

        expect([...pager.children].map((child) => child.className)).toEqual(['stream-page', 'stream-window-menu', 'stream-page']);
        expect(chosen()).toBe(windowChoices('day', null)[0].label);
    });

    it('offers the window ending now first, then the whole periods before it', () => {
        window.history.replaceState({}, '', '/?rate=month');

        setup();

        expect(menu().options).toHaveLength(WINDOW_CHOICES.month + 1);
        expect(menu().options[0].textContent).toBe('Last 12 mo');
    });

    it('shows the window a choice names, and the address names it', () => {
        window.history.replaceState({}, '', '/?rate=hour');

        setup();

        const choice = windowChoices('hour', null)[2];

        fireEvent.change(menu(), { target: { value: '2' } });

        expect(chosen()).toBe(choice.label);
        expect(addressEnd()).toBe(localInstant(choice.end));
    });

    describe('where it is on screen', () => {
        const real = window.matchMedia;

        beforeEach(() => {
            window.matchMedia = jest.fn(() => ({ matches: true }));
        });

        afterEach(() => {
            window.matchMedia = real;
        });

        it('steps the arrows through its choices: back from now is yesterday', () => {
            window.history.replaceState({}, '', '/?rate=hour');

            setup();

            fireEvent.click(earlier());

            expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 767.98px)');
            expect(addressEnd()).toBe(localInstant(stepChoice('hour', null, -1)));
            expect(chosen()).toBe(windowChoices('hour', null)[1].label);
        });
    });

    it('leaves a wide screen\'s arrows paging a whole window, with Now', () => {
        window.history.replaceState({}, '', '/?rate=hour');

        setup();

        fireEvent.click(earlier());

        expect(addressEnd()).toBe(localInstant(pageWindow('hour', null, -1)));
        expect(screen.getByRole('button', { name: 'Now' })).toBeInTheDocument();
    });
});

describe('the order the reader drags the rows into, kept for the next visit (#218)', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    afterAll(() => {
        window.localStorage.clear();
    });

    const keep = (stored) => window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, stream: stored }));
    const kept = () => (JSON.parse(window.localStorage.getItem(KEY) || '{}').stream || {}).order;
    const reset = () => screen.queryByRole('button', { name: 'Reset order' });
    const move = (name, key) => fireEvent.keyDown(screen.getByRole('button', { name: `Move ${name}` }), { key: key });

    const ORDER = ['bls', 'stock-market', 'stock-split', 'sec', 'sec-companyfacts', 'us-national-weather'];

    it('opens in the order the reader left the rows in, section by section (#346)', () => {
        keep({ order: ORDER });

        setup();

        //
        // the stock tickers, which the order kept before them does not name, go
        // at its end (#314), and so do EWY's daily close, and housing and rates
        // (#344) -- see listing-preference.js. Each section draws its rows in
        // the order kept, and the sections in their own order, so bls, first in
        // the order, heads the economy's rows (#346)
        //
        expect(rowNames()).toEqual([
            'S&P 500 Options', 'Stock Splits', 'S&P 500 Tickers', 'Daily Closes',
            'SEC Filings', 'SEC Company Facts',
            'Bureau of Labor Statistics', 'Housing Market', 'Consumer Rates',
            'US Weather Alerts',
        ]);
    });

    it('opens in an order kept before #152, which is the reader\'s still', () => {
        //
        // two rows of one section: an order of rows from two sections, 'sec'
        // before 'bls', draws as the page's own order does under the headings
        // (#346)
        //
        keep({ chart: 'sec', order: ['stock-split', 'stock-market'] });

        setup();

        expect(rowNames().slice(0, 3)).toEqual(['Stock Splits', 'S&P 500 Options', 'S&P 500 Tickers']);
    });

    it('keeps a row the reader moves', () => {
        setup();

        move('S&P 500 Options', 'ArrowDown');

        expect(rowNames().slice(0, 2)).toEqual(['S&P 500 Tickers', 'S&P 500 Options']);
        expect(kept()).toEqual(['stock-tickers', 'stock-market', ...STREAMS.slice(2)]);
    });

    it('offers Reset order only once the reader\'s order differs from the page\'s', () => {
        setup();

        expect(reset()).toBeNull();

        move('S&P 500 Options', 'ArrowDown');
        expect(reset()).not.toBeNull();

        move('S&P 500 Options', 'ArrowUp');
        expect(reset()).toBeNull();
    });

    it('puts the page\'s order back from the pill, which goes', () => {
        keep({ order: ORDER });

        setup();

        fireEvent.click(reset());

        expect(rowNames()[0]).toBe('S&P 500 Options');
        expect(kept()).toBeUndefined();
        expect(reset()).toBeNull();
    });

    it('puts the page\'s order back from the sort button\'s last choice', () => {
        keep({ order: ORDER });

        setup();

        fireEvent.click(screen.getByRole('button', { name: /^Sort: / }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Reset order' }));

        expect(rowNames()[0]).toBe('S&P 500 Options');
        expect(kept()).toBeUndefined();
    });

    it('lets a kept sort win, offering no Reset order, until the sort is let go', () => {
        keep({ order: ORDER, sort: { key: 'name', dir: 'desc' } });

        setup();

        expect(rowNames().slice(0, 3)).toEqual(['Stock Splits', 'S&P 500 Tickers', 'S&P 500 Options']);
        expect(reset()).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /^Sort: / }));
        expect(screen.queryByRole('menuitem', { name: 'Reset order' })).toBeNull();

        fireEvent.click(screen.getByRole('menuitem', { name: 'Your order' }));

        expect(rowNames().slice(0, 3)).toEqual(['S&P 500 Options', 'Stock Splits', 'S&P 500 Tickers']);
        expect(reset()).not.toBeNull();
    });

    it('puts a stream added since the kept order last in its section, until Reset order is pressed (#388)', () => {
        //
        // the rows as a reader dragged them before EWY's was added: it joins at
        // the end of Stock market, where the page puts it after the S&P 500's
        // tickers
        //
        keep({
            order: [
                'stock-tickers', 'stock-market', 'stock-split', 'sec', 'sec-companyfacts',
                'bls', 'housing', 'rates', 'us-national-weather',
            ],
        });

        setup();

        expect(rowNames().slice(0, 4))
            .toEqual(['S&P 500 Tickers', 'S&P 500 Options', 'Stock Splits', 'Daily Closes']);

        fireEvent.click(reset());

        expect(rowNames().slice(0, 4))
            .toEqual(['S&P 500 Options', 'S&P 500 Tickers', 'Daily Closes', 'Stock Splits']);
    });

    it('offers no Reset order for a kept order that differs from the page\'s only across sections (#346)', () => {
        //
        // the page's own order before it had sections, the bls row before the
        // SEC's, as a reader who dragged a row and dragged it back kept it.
        // Under the headings it puts every row where the page's order does
        //
        // Note: with EWY's daily close where the page puts it. An order kept
        //       without it has it last in Stock market, and offers Reset order
        //
        // Note: stored as the browser holds it. An order saved before this
        //       change was saved as version 1 (#346)
        //
        const before = [
            'stock-market', 'stock-tickers', 'daily-close', 'stock-split', 'bls', 'sec', 'sec-companyfacts',
            'housing', 'rates', 'us-national-weather',
        ];

        window.localStorage.setItem(KEY, JSON.stringify({ v: 1, stream: { order: before } }));

        setup();

        expect(rowNames()).toEqual(STREAMS.map((stream) => NAMES[stream]));
        expect(reset()).toBeNull();

        //
        // and it is still the order kept: a row moved and moved back is
        // written back into it, the bls row still before the SEC's (#346)
        //
        move('S&P 500 Options', 'ArrowDown');
        move('S&P 500 Options', 'ArrowUp');

        expect(kept()).toEqual(before);
        expect(reset()).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /^Sort: / }));
        expect(screen.queryByRole('menuitem', { name: 'Reset order' })).toBeNull();
    });

    it('offers Reset order for a kept order that moves rows inside a section, wherever the rest are', () => {
        keep({ order: ['sec-companyfacts', 'bls', 'sec'] });

        setup();

        expect(rowNames().slice(4, 6)).toEqual(['SEC Company Facts', 'SEC Filings']);
        expect(reset()).not.toBeNull();
    });
});

describe('the sections folded under their headings, in the address (#346)', () => {
    //
    // the page itself, held to read what it keeps and to fold a section as a
    // heading does. The headings are stream-rows.jsx's, and
    // stream-sections.test.jsx clicks them
    //
    function mount(address) {
        window.history.replaceState({}, '', address);

        const held = React.createRef();
        const view = render(
            <MemoryRouter>
                <StreamLayout ref={held} />
            </MemoryRouter>
        );

        return { page: held.current, ...view };
    }

    const fold = (page, section) => act(() => page.toggleSection(section));
    const address = () => new URLSearchParams(window.location.search);

    //
    // the browser's back or forward button, landing on `path` -- see
    // stream-focus.test.jsx
    //
    function land(path) {
        act(() => {
            window.history.replaceState({}, '', path);
            window.dispatchEvent(new window.PopStateEvent('popstate', { state: {} }));
        });
    }

    beforeEach(() => {
        window.localStorage.clear();
    });

    afterAll(() => {
        window.localStorage.clear();
    });

    it('opens on every section when the address folds none', () => {
        const { page } = mount('/stream');

        expect(page.state.folds).toEqual([]);
    });

    it('folds the sections an address names, case aside, from one list or several fold=', () => {
        const { page } = mount('/stream?fold=Weather&fold=sec,nope');

        expect(page.state.folds).toEqual(['sec', 'weather']);
    });

    it('reads \'other\' as a section, ignores any other name, and keeps the sections\' order', () => {
        const { page } = mount('/stream?fold=OTHER,%20Stocks%20,bls,,stock-market');

        expect(page.state.folds).toEqual(['stocks', 'other']);
    });

    it('hands the rows the sections folded, and its own way to fold one', () => {
        const rows = jest.spyOn(streamRows, 'default');

        try {
            const { page } = mount('/stream?fold=sec');
            const handed = () => rows.mock.calls[rows.mock.calls.length - 1][0];

            expect(handed().folds).toEqual(['sec']);
            expect(handed().onToggleSection).toBe(page.toggleSection);

            act(() => handed().onToggleSection('weather'));

            expect(handed().folds).toEqual(['sec', 'weather']);
        } finally {
            rows.mockRestore();
        }
    });

    it('writes a fold into the address, in the sections\' order, replacing it rather than pushing', () => {
        const { page } = mount('/stream?rate=day');
        const length = window.history.length;

        fold(page, 'weather');
        expect(window.location.search).toBe('?rate=day&fold=weather');

        fold(page, 'sec');
        expect(window.location.search).toBe('?rate=day&fold=sec,weather');
        expect(page.state.folds).toEqual(['sec', 'weather']);

        fold(page, 'weather');
        expect(window.location.search).toBe('?rate=day&fold=sec');

        expect(window.history.length).toBe(length);
    });

    it('takes fold out of the address once nothing is folded, keeping everything else it carries', () => {
        const { page } = mount('/stream?rate=hour&end=2026-09-17T23:00:00-04:00&open=rates#rows');

        fold(page, 'economy');

        expect(address().get('fold')).toBe('economy');
        expect(address().get('rate')).toBe('hour');
        expect(address().get('end')).toBe('2026-09-17T23:00:00-04:00');
        expect(address().get('open')).toBe('rates');
        expect(window.location.hash).toBe('#rows');

        fold(page, 'economy');

        expect(address().has('fold')).toBe(false);
        expect(address().get('rate')).toBe('hour');
        expect(address().get('end')).toBe('2026-09-17T23:00:00-04:00');
        expect(address().get('open')).toBe('rates');
        expect(window.location.hash).toBe('#rows');
    });

    it('leaves no bare ? once the last fold goes from an address that carried nothing else', () => {
        const { page } = mount('/stream');

        fold(page, 'stocks');
        expect(window.location.search).toBe('?fold=stocks');

        fold(page, 'stocks');
        expect(window.location.href).toBe(`${window.location.origin}/stream`);
    });

    it('folds nothing for an id that is no section\'s', () => {
        const { page } = mount('/stream?fold=sec');

        fold(page, 'nope');

        expect(page.state.folds).toEqual(['sec']);
        expect(window.location.search).toBe('?fold=sec');
    });

    it('leaves a row open into its feeds in a folded section, open still when the section opens', () => {
        const { page } = mount('/stream?open=rates');

        fold(page, 'economy');

        expect(page.state.open).toEqual(['rates']);
        expect(address().get('open')).toBe('rates');

        fold(page, 'economy');

        expect(page.state.open).toEqual(['rates']);
        expect(screen.getByRole('button', { name: '7 feeds' })).toHaveAttribute('aria-expanded', 'true');
        expect(document.querySelectorAll('.stream-subrow')).toHaveLength(7);
    });

    it('keeps nothing for the next visit: the address is all that holds a fold', () => {
        const first = mount('/stream');

        fold(first.page, 'sec');
        expect(window.localStorage.length).toBe(0);
        first.unmount();

        const { page } = mount('/stream');

        expect(page.state.folds).toEqual([]);
    });

    it('still counts every stream beside the title, a folded section\'s too', () => {
        mount('/stream?fold=stocks,sec,economy,weather');

        expect(document.querySelector('.stream-rows-count').textContent).toBe(String(STREAMS.length));
        expect(document.querySelectorAll('.stream-row')).toHaveLength(STREAMS.length);
    });

    it('reads the folds again when the back or forward button lands on another address', () => {
        const { page } = mount('/stream?fold=sec');

        land('/stream?fold=weather,stocks');
        expect(page.state.folds).toEqual(['stocks', 'weather']);

        land('/stream');
        expect(page.state.folds).toEqual([]);
        expect(window.location.search).toBe('');
    });
});

describe('the controls on each row', () => {
    it('names every row\'s controls for the stream they act on', () => {
        setup();

        expect(screen.getByRole('link', { name: 'Triggers for S&P 500 Options' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Alarms for SEC Filings' }))
            .toHaveAttribute('href', '/stream/sec/alarm');
    });

    it('gives the stock tickers a bell and no triggers, which stay the stock market\'s (#314)', () => {
        setup();

        expect(screen.getByRole('link', { name: 'Alarms for S&P 500 Tickers' }))
            .toHaveAttribute('href', '/stream/stock-tickers/alarm');
        expect(screen.queryByRole('link', { name: 'Triggers for S&P 500 Tickers' })).toBeNull();
        expect(screen.getAllByRole('link', { name: /^Triggers for / })).toHaveLength(1);
    });

    it('gives EWY\'s daily close a bell to its alarm page, and no triggers (#388)', () => {
        setup();

        expect(screen.getByRole('link', { name: 'Alarms for Daily Closes' }))
            .toHaveAttribute('href', '/stream/daily-close/alarm');
        expect(screen.queryByRole('link', { name: 'Triggers for Daily Closes' })).toBeNull();
    });

    it('has no chart button, since every stream is drawn at once', () => {
        setup();

        expect(screen.queryByRole('button', { name: /^Chart / })).toBeNull();
    });

    it('shows the stream an address names on its own (#161)', () => {
        window.history.replaceState({}, '', '/?item=bls');
        setup();

        expect(document.querySelector('.stream-focus').dataset.stream).toBe('bls');
        expect(document.querySelectorAll('.stream-row')).toHaveLength(0);
    });
});

describe('the icons over the rows', () => {
    it('link the performance docs', () => {
        setup();

        expect(screen.getByRole('link', { name: 'API docs' }).getAttribute('href')).toMatch(/performance/);
    });

    it('open a list of the requests, one per stream, at the rate on screen', async () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'This request' }));

        const items = await screen.findAllByRole('menuitem');

        expect(items.map((item) => item.textContent)).toEqual(STREAMS.map((stream) => NAMES[stream]));
        items.forEach((item, index) => {
            const url = new URL(item.getAttribute('href'));

            expect(url.searchParams.get('Stream')).toBe(performanceStream(STREAMS[index]));
            expect(url.searchParams.get('Interval')).toBe('day');
            expect(item).toHaveAttribute('target', '_blank');
        });
    });

    it('link the company facts to the request the filings were drawn from (#211)', async () => {
        //
        // one report holds both: the filings are its series 'sec', and the
        // company facts its series 'companyfacts'
        //
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'This request' }));

        const items = await screen.findAllByRole('menuitem');
        const href = (name) => items.find((item) => item.textContent === name).getAttribute('href');

        expect(href('SEC Company Facts')).toBe(href('SEC Filings'));
        expect(new URL(href('SEC Company Facts')).searchParams.get('Stream')).toBe('sec');
    });

    it('have no refresh button', () => {
        setup();

        expect(document.querySelector('.refresh, .refresh-disabled')).toBeNull();
    });

    it('draw no area chart and no listing table', () => {
        setup();

        expect(document.querySelector('.area-chart-parent')).toBeNull();
        expect(document.querySelector('.listing-table')).toBeNull();
    });
});

describe('resilience', () => {
    it('mounts with no props at all', () => {
        //
        // the redux container supplies its props; a missing one must not stop the
        // rows rendering, since the shell is useful before any data loads.
        //
        expect(() => setup()).not.toThrow();
    });

    it('says every row could not load when every request fails, and keeps the page', async () => {
        //
        // the real loader, against setup.js's fetch, which answers not-ok: the state
        // after a total api outage. Each row says so, and offers to ask again.
        //
        getData.mockImplementation(realGetData);
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        setup();

        expect(await screen.findAllByText('Could not load this stream.')).toHaveLength(STREAMS.length);
        expect(screen.getAllByRole('button', { name: /^Retry / })).toHaveLength(STREAMS.length);
        expect(screen.getByText('S&P 500 Options')).toBeInTheDocument();

        quiet.mockRestore();
    });

    it('says the same when the network rejects outright', async () => {
        const original = global.fetch;
        global.fetch = () => Promise.reject(new Error('offline'));
        getData.mockImplementation(realGetData);
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        try {
            setup();

            expect(await screen.findAllByText('Could not load this stream.')).toHaveLength(STREAMS.length);
        } finally {
            global.fetch = original;
            quiet.mockRestore();
        }
    });
});
