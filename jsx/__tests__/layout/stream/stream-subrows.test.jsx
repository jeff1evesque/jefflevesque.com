/**
 * stream-subrows.test.jsx: a row that opens into its feeds (#344).
 *
 * Housing and rates are read one series per feed ('Group=feed'), and each is
 * one row that a button after its name opens into a sub-row per feed: housing
 * 12, rates 7 under 5 source headings. Each sub-row reads its own series out of
 * the row's response, and is graded on its feed's own schedule, so a monday
 * feed is not missed on a tuesday. The row's bar still sums every feed. Which
 * rows are open is kept in the address, '?open=housing,rates', replaced rather
 * than pushed.
 *
 * Note: the dates are local, and the schedules eastern, which the TZ pin in
 *       jest.config.js makes one zone. The window is the twenty days to
 *       Wednesday 2026-09-30, noon: its mondays are the 14th, 21st and 28th.
 */

jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(),
}));

jest.mock('../../../import/general/get-data.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { listSubscriptions } from '../../../import/general/account-api.js';
import getData from '../../../import/general/get-data.js';
import THROUGHPUT_KEY from '../../../import/general/throughput-key.js';
import { STREAMS } from '../../../import/general/stream-id.js';
import { SOURCE_LABELS, feedSeries } from '../../../import/general/stream-feeds.js';
import StreamLayout, { feedRows } from '../../../import/layout/stream/stream.jsx';
import StreamRows from '../../../import/layout/stream/stream-rows.jsx';

const FIELD = 'window_start';
const NOW = new Date(2026, 8, 30, 12, 0, 0);
const day = (d) => new Date(2026, 8, d);

//
// a row of the row's scaled response: every series named, with its records and
// what was due
//
function item(date, figures) {
    const out = { [FIELD]: date };

    Object.entries(figures).forEach(([series, [records, throughput]]) => {
        out[series] = records;
        out[`${series}${THROUGHPUT_KEY}`] = throughput;
    });

    return out;
}

//
// the rates stream's response over the window: the prime rate on weekdays, the
// mortgage rate on mondays, the rest every day. The prime rate lost a tenth of
// its records on the 29th
//
function ratesData() {
    const rows = [];

    for (let d = 11; d <= 29; d += 1) {
        const weekday = day(d).getDay();
        const figures = {};

        feedSeries('rates').forEach((series) => {
            if (series === 'fed/prime_rate' && (weekday === 0 || weekday === 6)) {
                return;
            }

            if (series === 'fhfa/nmdb_rate' && weekday !== 1) {
                return;
            }

            figures[series] = series === 'fed/prime_rate' && d === 29 ? [18, 20] : [20, 20];
        });

        rows.push(item(day(d), figures));
    }

    return rows;
}

//
// the rates response with one feed's series taken out of the days before
// 'from' -- every day, by default: the feed wrote nothing in the window while
// its siblings ran
//
function without(series, from = 31) {
    return ratesData().map((row) => {
        if (row[FIELD].getDate() >= from) {
            return row;
        }

        const { [series]: records, [`${series}${THROUGHPUT_KEY}`]: throughput, ...rest } = row;

        return rest;
    });
}

function housingData() {
    const rows = [];

    for (let d = 11; d <= 29; d += 1) {
        rows.push(item(day(d), Object.fromEntries(feedSeries('housing').map((series) => [series, [5, 5]]))));
    }

    return rows;
}

describe('a feed\'s sub-row, as feedRows reads it', () => {
    const rates = feedRows('rates', ratesData(), 'day', FIELD, NOW);
    const housing = feedRows('housing', housingData(), 'day', FIELD, NOW);
    const at = (feeds, series) => feeds.find((feed) => feed.series === series);
    const bar = (feed, d) => feed.bars.find((b) => b.start.valueOf() === day(d).valueOf());

    it('is one per feed, in the order stream-feeds.js lists them', () => {
        expect(housing.map((feed) => feed.series)).toEqual(feedSeries('housing'));
        expect(rates.map((feed) => feed.series)).toEqual(feedSeries('rates'));
        expect(housing).toHaveLength(12);
        expect(rates).toHaveLength(7);
    });

    it('carries what the focus view lists, by the names it reads', () => {
        expect(at(rates, 'fed/prime_rate')).toMatchObject({
            series: 'fed/prime_rate',
            stream: 'fed/prime_rate',
            parent: 'rates',
            name: 'Prime rate',
            label: 'Prime rate',
            cadence: 'each business day',
            source: 'fed',
            sourceLabel: SOURCE_LABELS.fed,
            schedule: 'weekdays, once a day',
            status: 'done',
        });
        expect(at(rates, 'fhfa/nmdb_rate').schedule).toBe('Mondays');
    });

    it('draws its own series, not the row\'s sum', () => {
        expect(bar(at(rates, 'fed/prime_rate'), 29)).toMatchObject({ kind: 'reported', records: 18, failed: 2 });
        expect(bar(at(housing, 'housing/rent'), 29)).toMatchObject({ kind: 'reported', records: 5 });
    });

    it('states its own figures: the prime rate lost 2 of its 260 records', () => {
        expect(at(rates, 'fed/prime_rate').figures.health).toBe('99.23%');
        expect(at(rates, 'fdic/national_rates').figures.health).toBe('100.00%');
        expect(at(rates, 'fdic/national_rates').figures.total).toBe((20 * 19).toLocaleString());
    });

    it('does not mark a monday feed missed on any other day', () => {
        const nmdb = at(rates, 'fhfa/nmdb_rate');

        expect(nmdb.bars.filter((b) => b.kind === 'missed')).toEqual([]);
        expect(bar(nmdb, 22).kind).toBe('off');
        expect(bar(nmdb, 28).kind).toBe('reported');
        expect(nmdb.figures.coverage).toBe('100.00%');
    });

    it('does not mark the weekday feed missed on a weekend', () => {
        const prime = at(rates, 'fed/prime_rate');

        expect(prime.bars.filter((b) => b.kind === 'missed')).toEqual([]);
        expect(bar(prime, 27).kind).toBe('off');
    });

    describe('a feed that wrote nothing while its siblings ran', () => {
        const dead = feedRows('rates', without('ncua/rates'), 'day', FIELD, NOW);
        const ncua = at(dead, 'ncua/rates');

        it('is missed on each day it was due, from its stream\'s first run', () => {
            expect(ncua.bars.filter((b) => b.kind === 'missed')).toHaveLength(19);
            expect(bar(ncua, 11).kind).toBe('missed');
            expect(bar(ncua, 29).kind).toBe('missed');
            expect(bar(ncua, 30).kind).toBe('pending');
            expect(ncua.bars.filter((b) => b.kind === 'off')).toEqual([]);
        });

        it('states its coverage as none, not n/a, and its health n/a', () => {
            expect(ncua.figures.coverage).toBe('0.00%');
            expect(ncua.figures.health).toBe('n/a');
            expect(ncua.figures.total).toBe('n/a');
        });

        it('leaves its siblings as they were', () => {
            ['fed/prime_rate', 'fhfa/nmdb_rate', 'fdic/national_rates'].forEach((series) => {
                expect(at(dead, series)).toEqual(at(rates, series));
            });
        });

        it('still does not mark a monday feed missed on another day, nor a weekday one on a weekend', () => {
            const nmdb = at(feedRows('rates', without('fhfa/nmdb_rate'), 'day', FIELD, NOW), 'fhfa/nmdb_rate');
            const prime = at(feedRows('rates', without('fed/prime_rate'), 'day', FIELD, NOW), 'fed/prime_rate');

            expect(nmdb.bars.filter((b) => b.kind === 'missed').map((b) => b.start)).toEqual([day(14), day(21), day(28)]);
            expect(bar(nmdb, 22).kind).toBe('off');
            expect(bar(prime, 26).kind).toBe('off');
            expect(bar(prime, 27).kind).toBe('off');
            expect(bar(prime, 25).kind).toBe('missed');
        });
    });

    it('is missed before its own first row, from its stream\'s, and its coverage counts it', () => {
        const late = at(feedRows('rates', without('cfpb/apor_fixed', 20), 'day', FIELD, NOW), 'cfpb/apor_fixed');

        expect(bar(late, 11).kind).toBe('missed');
        expect(bar(late, 19).kind).toBe('missed');
        expect(bar(late, 20).kind).toBe('reported');
        //
        // 10 of the 20 days due, the 30th among them, as the row's own
        // coverage counts the day still filling
        //
        expect(late.figures.coverage).toBe('50.00%');
        expect(late.figures.health).toBe('100.00%');
    });

    it('reads n/a for each figure before the report is in', () => {
        const empty = feedRows('rates', [], 'day', FIELD, NOW, NOW, 'loading');

        expect(empty.every((feed) => feed.status === 'loading')).toBe(true);
        expect(empty.every((feed) => Object.values(feed.figures).every((figure) => figure === 'n/a'))).toBe(true);
    });

    it('is none for a stream with no feeds', () => {
        expect(feedRows('bls', [], 'day', FIELD, NOW)).toEqual([]);
    });
});

describe('the sub-rows in the list', () => {
    const row = (stream, name, feeds, open = false) => ({
        stream: stream,
        name: name,
        schedule: 'once a day',
        status: 'done',
        bars: [],
        figures: { health: 'n/a', coverage: 'n/a', total: 'n/a' },
        feeds: feeds,
        open: open,
    });

    const ROWS = (open = []) => [
        row('bls', 'Bureau of Labor Statistics', null),
        row('housing', 'Housing Market', feedRows('housing', housingData(), 'day', FIELD, NOW), open.includes('housing')),
        row('rates', 'Consumer Rates', feedRows('rates', ratesData(), 'day', FIELD, NOW), open.includes('rates')),
    ];

    const button = (name) => screen.getByRole('button', { name: name });

    it('gives a row with feeds a button naming how many, collapsed, and no other row one', () => {
        render(<StreamRows rows={ROWS()} rate='day' />);

        expect(button('12 feeds')).toHaveAttribute('aria-expanded', 'false');
        expect(button('7 feeds')).toHaveAttribute('aria-expanded', 'false');
        expect(document.querySelectorAll('.stream-row-feeds')).toHaveLength(2);
        expect(document.querySelector('.stream-row[data-stream="bls"] .stream-row-feeds')).toBeNull();
    });

    it('points the button at the box its feeds open in, there while closed and hidden', () => {
        render(<StreamRows rows={ROWS()} rate='day' />);

        const box = document.getElementById(button('7 feeds').getAttribute('aria-controls'));

        expect(box).not.toBeNull();
        expect(box).toHaveAttribute('hidden');
        expect(document.querySelectorAll('.stream-subrow')).toHaveLength(0);
    });

    it('asks the page to open the row', () => {
        const onToggleFeeds = jest.fn();

        render(<StreamRows rows={ROWS()} rate='day' onToggleFeeds={onToggleFeeds} />);
        fireEvent.click(button('12 feeds'));

        expect(onToggleFeeds).toHaveBeenCalledWith('housing');
    });

    it('opens housing into its 12 feeds, with no headings, under its row', () => {
        render(<StreamRows rows={ROWS(['housing'])} rate='day' />);

        const housing = document.querySelector('.stream-row[data-stream="housing"]');

        expect(button('12 feeds')).toHaveAttribute('aria-expanded', 'true');
        expect(housing.querySelectorAll('.stream-subrow')).toHaveLength(12);
        expect(housing.querySelectorAll('.stream-subrow-heading')).toHaveLength(0);
        expect([...housing.querySelectorAll('.stream-subrow-title')].map((title) => title.textContent).slice(0, 2))
            .toEqual(['Home value', 'Home value forecast']);
    });

    it('opens rates into its 7 feeds, under its 5 sources named by role', () => {
        render(<StreamRows rows={ROWS(['rates'])} rate='day' />);

        const rates = document.querySelector('.stream-row[data-stream="rates"]');
        const headings = [...rates.querySelectorAll('.stream-subrow-heading')].map((heading) => heading.textContent);

        expect(rates.querySelectorAll('.stream-subrow')).toHaveLength(7);
        expect(headings).toEqual(['fed', 'fdic', 'cfpb', 'fhfa', 'ncua'].map((source) => SOURCE_LABELS[source]));

        //
        // a heading is a label: no bars of its own
        //
        rates.querySelectorAll('.stream-subrow-heading').forEach((heading) => {
            expect(heading.querySelector('.stream-row-bars')).toBeNull();
        });

        //
        // the central bank's two feeds sit under its heading, before the next
        //
        const order = [...rates.querySelector('.stream-subrows').children]
            .map((child) => child.classList.contains('stream-subrow-heading') ? child.textContent : child.dataset.series);

        expect(order.slice(0, 4)).toEqual([SOURCE_LABELS.fed, 'fed/prime_rate', 'fed/consumer_credit_terms', SOURCE_LABELS.fdic]);
    });

    it('gives each sub-row its own bars and its own figures', () => {
        render(<StreamRows rows={ROWS(['rates'])} rate='day' />);

        const prime = document.querySelector('.stream-subrow[data-series="fed/prime_rate"]');

        expect(prime.querySelectorAll('.stream-bar-slot')).toHaveLength(20);
        expect(prime.querySelector('.stream-subrow-bars')).not.toBeNull();
        expect([...prime.querySelectorAll('.stream-row-figure')].map((cell) => cell.textContent)[0]).toBe('99.23%');
        expect(screen.getByRole('img', { name: /^Prime rate, .*Sep 29: 18 records, 2 failed/ })).toBeInTheDocument();
    });

    it('states no figure on a sub-row while its row is loading, as the row does not', () => {
        const loading = {
            ...row('rates', 'Consumer Rates', feedRows('rates', [], 'day', FIELD, NOW, NOW, 'loading'), true),
            status: 'loading',
        };

        render(<StreamRows rows={[loading]} rate='day' />);

        const subrows = [...document.querySelectorAll('.stream-subrow')];

        expect(subrows).toHaveLength(7);
        subrows.forEach((subrow) => {
            expect([...subrow.querySelectorAll('.stream-row-figure')].map((cell) => cell.textContent))
                .toEqual(['', '', '']);
            expect(subrow.querySelector('.stream-row-pick-value').textContent).toBe('');
        });
    });

    it('keeps the count of rows the same, open or closed', () => {
        render(<StreamRows rows={ROWS(['housing', 'rates'])} rate='day' />);

        expect(document.querySelectorAll('.stream-row')).toHaveLength(3);
    });

    it('counts the rows under their section\'s heading, not their feeds (#346)', () => {
        render(<StreamRows rows={ROWS(['housing', 'rates'])} rate='day' />);

        expect(document.querySelectorAll('.stream-section')).toHaveLength(1);
        expect(screen.getByRole('button', { name: 'Economy 3 streams' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('tells the section\'s heading from a source\'s: one a button over the rows, the other a label in a row (#346)', () => {
        render(<StreamRows rows={ROWS(['rates'])} rate='day' />);

        const section = document.querySelector('.stream-section[data-section="economy"]');
        const rates = document.querySelector('.stream-row[data-stream="rates"]');

        expect(section.querySelector(':scope > .stream-section-heading').tagName).toBe('BUTTON');
        expect(rates.querySelector('.stream-section-heading')).toBeNull();
        expect(rates.querySelectorAll('.stream-subrow-heading')).toHaveLength(5);
        rates.querySelectorAll('.stream-subrow-heading').forEach((heading) => {
            expect(heading.tagName).toBe('DIV');
        });
    });

    it('keeps an open row\'s feeds in its section while the section is folded, hidden with it (#346)', () => {
        render(<StreamRows rows={ROWS(['rates'])} rate='day' folds={['economy']} />);

        const body = document.getElementById('stream-section-economy');

        expect(body).toHaveAttribute('hidden');
        expect(body.querySelectorAll('.stream-subrow')).toHaveLength(7);
        expect(screen.queryByRole('button', { name: '7 feeds' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Economy 3 streams' })).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('the rows open, in the address', () => {
    beforeEach(() => {
        window.history.replaceState({}, '', '/stream');
        getData.mockReset();
        listSubscriptions.mockResolvedValue([]);
    });

    afterAll(() => {
        window.history.replaceState({}, '', '/');
    });

    const setup = () => render(<MemoryRouter><StreamLayout /></MemoryRouter>);
    const open = () => new URLSearchParams(window.location.search).get('open');

    it('still draws one row per stream', () => {
        setup();

        expect(document.querySelectorAll('.stream-row')).toHaveLength(STREAMS.length);
        expect(screen.getByRole('button', { name: '12 feeds' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('button', { name: '7 feeds' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens the rows an address names, and ignores what is not a stream with feeds', () => {
        window.history.replaceState({}, '', '/stream?open=rates,nothing,bls,housing');

        setup();

        expect(screen.getByRole('button', { name: '12 feeds' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: '7 feeds' })).toHaveAttribute('aria-expanded', 'true');
        expect(document.querySelectorAll('.stream-subrow')).toHaveLength(19);
        expect(document.querySelectorAll('.stream-subrow-heading')).toHaveLength(5);
    });

    it('opens a row by any name its stream has gone by, in any case, and from each open=', () => {
        window.history.replaceState({}, '', '/stream?open=RATES&open=Housing');

        setup();

        expect(screen.getByRole('button', { name: '12 feeds' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: '7 feeds' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('writes the ids back lower case, in one open=', () => {
        window.history.replaceState({}, '', '/stream?open=RATES&open=Housing');

        setup();
        fireEvent.click(screen.getByRole('button', { name: '12 feeds' }));
        fireEvent.click(screen.getByRole('button', { name: '12 feeds' }));

        expect(new URLSearchParams(window.location.search).getAll('open')).toEqual(['housing,rates']);
    });

    it('writes what is opened and closed into the address, replacing it rather than pushing', () => {
        window.history.replaceState({}, '', '/stream?rate=day');
        setup();

        const length = window.history.length;

        fireEvent.click(screen.getByRole('button', { name: '7 feeds' }));
        expect(window.location.search).toBe('?rate=day&open=rates');

        fireEvent.click(screen.getByRole('button', { name: '12 feeds' }));
        expect(open()).toBe('housing,rates');
        expect(window.location.search).toContain('open=housing,rates');

        fireEvent.click(screen.getByRole('button', { name: '7 feeds' }));
        expect(open()).toBe('housing');

        fireEvent.click(screen.getByRole('button', { name: '12 feeds' }));
        expect(open()).toBeNull();
        expect(window.location.search).toBe('?rate=day');

        expect(window.history.length).toBe(length);
    });

    it('round-trips: the address it writes opens the same rows', () => {
        const first = setup();

        fireEvent.click(screen.getByRole('button', { name: '7 feeds' }));
        first.unmount();

        setup();

        expect(screen.getByRole('button', { name: '7 feeds' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: '12 feeds' })).toHaveAttribute('aria-expanded', 'false');
        expect(document.querySelectorAll('.stream-subrow')).toHaveLength(7);
    });

    it('asks for each feed row once, as it does every other stream', () => {
        setup();

        const asked = getData.mock.calls.map((call) => call[5]);

        expect(asked.filter((stream) => stream === 'housing')).toHaveLength(1);
        expect(asked.filter((stream) => stream === 'rates')).toHaveLength(1);
        expect(getData.mock.calls.find((call) => call[5] === 'rates')[0]).toBe('rates-ingest');
    });
});
