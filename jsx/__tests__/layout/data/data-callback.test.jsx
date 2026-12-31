/**
 * data-callback.test.jsx: what the data layout does with a worker's answer.
 *
 * data.test.jsx covers the listing a visitor sees before any data arrives. This
 * covers the other half: callbackGetData, which picks a worker per stream and
 * keeps what comes back for the ring -- the rows, the key they group by, the
 * count and the month -- none of which is reachable through the rendered page,
 * because the workers never answer under jsdom. How the rows become the ring's
 * groups is distribution-tree.test.js's to pin; this pins that the page hands
 * them over.
 *
 * So the worker is mocked to capture the instance, and its onmessage is called
 * directly with the payloads the real workers post. The component is driven through
 * a ref, which is not how a component should usually be tested -- but callbackGetData
 * is a public method invoked by the loaders, and this is the boundary it presents.
 *
 * Note: setState from onmessage happens outside React's event system, so every
 *       delivery is wrapped in act() or the update is not flushed before assertions.
 */

import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

global.__workers = [];

jest.mock('../../../import/worker/web-worker.js', () => ({
    __esModule: true,
    default: function WorkerBuilderMock(script) {
        this.script = script;
        this.postMessage = jest.fn();
        this.terminate = jest.fn();
        global.__workers.push(this);
    },
}));

import DataLayout, { distributionNames, namedGroups } from '../../../import/layout/data/data.jsx';
import { KEY, VERSION } from '../../../import/general/layout-preference.js';

function setup() {
    const held = React.createRef();

    render(
        <MemoryRouter>
            <DataLayout ref={held} />
        </MemoryRouter>
    );

    return held.current;
}

//
// deliver a payload the way the real worker does, and flush the resulting setState.
//
function deliver(worker, data) {
    act(() => {
        worker.onmessage({ data });
    });
}

beforeEach(() => {
    jest.clearAllMocks();
    global.__workers.length = 0;
});

describe('choosing a worker', () => {
    it.each([
        ['stock-market'],
        ['stock-split'],
        ['us-national-weather'],
        ['bls'],
        ['sec'],
        ['housing'],
        ['rates'],
        ['daily-close'],
        ['stock-tickers'],
    ])('builds a worker for %s', (stream) => {
        const page = setup();

        page.callbackGetData({ stream: stream });

        expect(global.__workers).toHaveLength(1);
    });

    it('gives the two stock streams the same worker script', () => {
        //
        // stock-market and stock-split share one worker; the other three each have
        // their own. Worth pinning because the shared branch is an array membership
        // test, easy to break by adding a stream to the wrong list.
        //
        const page = setup();

        page.callbackGetData({ stream: 'stock-market' });
        page.callbackGetData({ stream: 'stock-split' });

        expect(global.__workers[0].script).toBe(global.__workers[1].script);
    });

    it('gives the S&P 500 Tickers the Options\' worker, whose columns they answer in (#400)', () => {
        const page = setup();

        page.callbackGetData({ stream: 'stock-market' });
        page.callbackGetData({ stream: 'stock-tickers' });

        expect(global.__workers[0].script).toBe(global.__workers[1].script);
    });

    it('gives the housing market, consumer rates (#344) and daily closes (#397) the bls worker, whose shape they answer in', () => {
        const page = setup();

        page.callbackGetData({ stream: 'bls' });
        page.callbackGetData({ stream: 'housing' });
        page.callbackGetData({ stream: 'rates' });
        page.callbackGetData({ stream: 'daily-close' });

        expect(global.__workers[1].script).toBe(global.__workers[0].script);
        expect(global.__workers[2].script).toBe(global.__workers[0].script);
        expect(global.__workers[3].script).toBe(global.__workers[0].script);
    });

    it('gives a different stream a different worker script', () => {
        const page = setup();

        page.callbackGetData({ stream: 'bls' });
        page.callbackGetData({ stream: 'sec' });

        expect(global.__workers[0].script).not.toBe(global.__workers[1].script);
    });

    it('posts the item and the stringified validators', () => {
        //
        // the validators cross the worker boundary as SOURCE TEXT, because a function
        // cannot be structured-cloned. The worker rebuilds them with new Function().
        //
        const page = setup();
        const item = { stream: 'bls', 'data-distribution': [] };

        page.callbackGetData(item);

        const [posted] = global.__workers[0].postMessage.mock.calls[0];
        expect(posted.item).toBe(item);
        ['stringifiedTrim', 'stringifiedCheckValidInt', 'stringifiedCheckValidObject',
            'stringifiedCheckValidArray', 'stringifiedCheckValidString'].forEach(key => {
            expect(typeof posted[key]).toBe('string');
        });
    });

    it('builds nothing for an unrecognised stream, and says so', () => {
        const page = setup();
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        page.callbackGetData({ stream: 'not-a-stream' });

        expect(global.__workers).toHaveLength(0);
        expect(quiet.mock.calls.flat().join(' ')).toContain('worker=null');

        quiet.mockRestore();
    });

    it.each([
        ['an item with no stream key', {}],
        ['undefined', undefined],
        ['null', null],
    ])('builds nothing for %s', (name, item) => {
        const page = setup();
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        page.callbackGetData(item);

        expect(global.__workers).toHaveLength(0);

        quiet.mockRestore();
    });

    it('logs when the worker itself errors', () => {
        const page = setup();
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        page.callbackGetData({ stream: 'bls' });
        global.__workers[0].onerror(new Error('worker died'));

        expect(quiet.mock.calls.flat().join(' ')).toContain('could not process data-distribution');

        quiet.mockRestore();
    });
});

describe('the partition count', () => {
    function partitionsFor(page, data) {
        page.callbackGetData({ stream: 'bls' });
        deliver(global.__workers[0], data);
        return page.state.partitions_bls;
    }

    it('is recorded against the stream it belongs to', () => {
        const page = setup();

        expect(partitionsFor(page, { count: 7, selected_stream: 'bls' })).toBe(7);
    });

    it('accepts zero, which is a real answer', () => {
        //
        // zero partitions differs from 'not measured yet', which the listing shows as
        // n/a -- so a falsy-check here would lose the distinction.
        //
        const page = setup();

        expect(partitionsFor(page, { count: 0, selected_stream: 'bls' })).toBe(0);
    });

    it.each([
        ['a fractional count', { count: 1.5, selected_stream: 'bls' }],
        ['a numeric string', { count: '7', selected_stream: 'bls' }],
        ['no selected_stream', { count: 7 }],
        ['an empty selected_stream', { count: 7, selected_stream: '' }],
    ])('ignores %s', (name, data) => {
        //
        // the guard demands a whole number AND a stream to file it under. Anything
        // else is dropped silently, and the value is left at its initial 'n/a' -- so
        // the listing keeps saying "not measured" rather than showing a wrong figure.
        //
        const page = setup();

        expect(partitionsFor(page, data)).toBe('n/a');
    });

    it('keys the count by the stream the worker names, which is the id it was handed', () => {
        //
        // the worker echoes the stream the page asked about, and the page asks by
        // id, so the id is what comes back. It used to be lower-cased on the way
        // in, against a capitalized name the page no longer holds.
        //
        const page = setup();
        page.callbackGetData({ stream: 'bls' });

        deliver(global.__workers[0], { count: 3, selected_stream: 'bls' });

        expect(page.state.partitions_bls).toBe(3);
    });
});

describe('the distribution payload', () => {
    const PAYLOAD = {
        selected_stream: 'bls',
        aggregate_key: 'category',
        records: 42,
        data_distribution: [
            { category: 'Reports', cpi: 5, ppi: 3 },
            { category: 'Surveys', cpi: 2, ppi: 8 },
        ],
    };

    function load(page, overrides = {}) {
        page.callbackGetData({ stream: 'bls' });
        deliver(global.__workers[0], { ...PAYLOAD, ...overrides });
        return page.state;
    }

    it('records the row count for the stream', () => {
        const page = setup();

        expect(load(page).records_bls).toBe(42);
    });

    it('marks the stream as loaded', () => {
        //
        // the flag the listing reads to stop showing n/a.
        //
        const page = setup();

        expect(load(page).promise_get_data_bls).toBe(true);
    });

    it('stores the aggregate key PER STREAM', () => {
        //
        // all five streams load in parallel, so a single shared aggregate_key would
        // end up holding whichever answered last and the x-axis would point at a
        // column the selected stream does not have.
        //
        const page = setup();

        expect(load(page).aggregate_key_bls).toBe('category');
    });

    it('keeps the rows as the worker answered them', () => {
        const page = setup();

        expect(load(page).data_distribution_bls).toEqual(PAYLOAD.data_distribution);
    });

    it('draws the ring from them, grouped by the key it was handed', () => {
        const page = setup();
        load(page);

        const tree = page.treeFor('bls', 'light');
        expect(tree.groups.map((group) => group.name)).toEqual(['Surveys', 'Reports']);
        expect(tree.total).toBe(18);
    });

    it('builds the tree once for the same rows and theme, and again for another theme', () => {
        //
        // pointing at the ring renders the page on every move, and rebuilding
        // the tree each time would hand the ring a new one it has to lay out
        //
        const page = setup();
        load(page);

        const light = page.treeFor('bls', 'light');
        expect(page.treeFor('bls', 'light')).toBe(light);
        expect(page.treeFor('bls', 'dark')).not.toBe(light);
    });

    it('ignores a payload with no aggregate_key', () => {
        const page = setup();

        expect(load(page, { aggregate_key: null }).promise_get_data_bls).toBe(false);
    });

    it('ignores a payload with no data_distribution', () => {
        const page = setup();

        expect(load(page, { data_distribution: null }).promise_get_data_bls).toBe(false);
    });

    it('drops an answer to a request a newer one has replaced, before any worker', () => {
        //
        // a month stepped off while its answer was on the way
        //
        const page = setup();

        page.callbackGetData({ stream: 'bls' }, () => false);

        expect(global.__workers).toHaveLength(0);
    });

    it('drops a worker\'s rows once a newer request has replaced the one they answer', () => {
        const page = setup();
        let latest = true;

        page.callbackGetData({ stream: 'bls' }, () => latest);
        latest = false;
        deliver(global.__workers[0], PAYLOAD);

        expect(page.state.records_bls).not.toBe(42);
        expect(page.state.promise_get_data_bls).toBe(false);
    });
});

describe('the chart on the page', () => {
    //
    // the S&P 500's month, landed: Energy holds two industries, Utilities one
    //
    function landed() {
        const page = setup();
        page.callbackGetData({ stream: 'stock-market' });

        deliver(global.__workers[0], {
            selected_stream: 'stock-market',
            aggregate_key: 'sector',
            records: 9,
            data_distribution: [
                { sector: 'Energy', Refining: 3, 'Oil & Gas Storage': 2 },
                { sector: 'Utilities', 'Water Utilities': 4 },
            ],
        });

        return page;
    }

    const kept = () => (JSON.parse(window.localStorage.getItem(KEY) || '{}').data || {}).wide;
    const names = () => [...document.querySelectorAll('text.cube-chart-name')].map((name) => name.textContent);

    beforeEach(() => {
        window.localStorage.clear();
    });

    afterAll(() => {
        window.localStorage.clear();
    });

    it('draws a bar for each group of the stream on screen once its answer lands', () => {
        landed();

        //
        // a wide screen's bars of cubes: Energy holds two industries, so its bar
        // lists them, where Utilities holds one and has nothing under it to list
        //
        expect([...document.querySelectorAll('rect.cube-chart-bar')].map((bar) => bar.getAttribute('data-name')))
            .toEqual(['Energy', 'Utilities']);
        expect(document.querySelector('rect.cube-chart-bar[data-name="Energy"]'))
            .toHaveAttribute('aria-label', 'Energy, 5 records, 56% of all. Lists its 2 industries');
        expect(document.querySelector('rect.cube-chart-bar[data-name="Utilities"]')).not.toHaveAttribute('role');
    });

    it('folds the chart\'s names until they are asked for, and keeps them shown once they are (#167)', () => {
        const page = landed();

        expect(names()).toEqual([]);
        expect(kept()).toBeUndefined();

        fireEvent.click(screen.getByRole('button', { name: 'Show the sector names' }));

        expect(names()).toEqual(['Energy', 'Utilities']);
        expect(page.state.names_shown).toBe(true);
        expect(kept()).toEqual({ fold: { names: false }, size: {} });

        fireEvent.click(screen.getByRole('button', { name: 'Hide the sector names' }));

        expect(kept()).toEqual({ fold: { names: true }, size: {} });
    });

    it('opens with the names shown where this browser kept them shown (#167)', () => {
        window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, data: { wide: { fold: { names: false } } } }));

        const page = landed();

        expect(page.state.names_shown).toBe(true);
        expect(names()).toEqual(['Energy', 'Utilities']);
    });
});

describe('a wide screen\'s month (#230)', () => {
    it('draws no figure boxes: its listing gives Records and Partitions beside the chart', () => {
        const page = setup();
        page.callbackGetData({ stream: 'stock-market' });

        deliver(global.__workers[0], {
            selected_stream: 'stock-market',
            aggregate_key: 'sector',
            records: 9,
            data_distribution: [{ sector: 'Energy', Refining: 9 }],
        });

        expect(document.querySelector('.cube-chart')).not.toBeNull();
        expect(document.querySelector('.stream-focus-figures')).toBeNull();
    });
});

describe('the housing market and consumer rates on the chart (#344)', () => {
    //
    // the rows as the bls worker answers them: housing a row per feed, keyed by
    // 'series', each its one source's; rates a row per source, keyed by
    // 'category', each holding its feeds
    //
    const HOUSING_ROWS = [
        { series: 'home_value', housing: 29820 },
        { series: 'home_value_forecast', housing: 70176 },
        { series: 'for_sale', housing: 21564 },
        { series: 'asking_price', housing: 13604 },
        { series: 'price_cuts', housing: 13606 },
        { series: 'new_listings', housing: 13322 },
        { series: 'rent', housing: 8355 },
        { series: 'sale_price', housing: 4673 },
        { series: 'days_to_pending', housing: 3579 },
        { series: 'for_sale_weekly', housing: 80160 },
        { series: 'asking_price_weekly', housing: 47632 },
        { series: 'price_cuts_weekly', housing: 47632 },
    ];

    const RATES_ROWS = [
        { category: 'fed', prime_rate: 20, consumer_credit_terms: 3 },
        { category: 'fdic', national_rates: 11 },
        { category: 'cfpb', apor_fixed: 200, apor_adjustable: 200 },
        { category: 'fhfa', nmdb_rate: 6 },
        { category: 'ncua', rates: 9 },
    ];

    function landed(stream, aggregate_key, rows) {
        const page = setup();
        page.callbackGetData({ stream: stream });

        deliver(global.__workers[0], {
            selected_stream: stream,
            aggregate_key: aggregate_key,
            records: 1,
            data_distribution: rows,
        });

        return page.treeFor(stream, 'light');
    }

    it('charts housing a bar per feed, each named as /stream names it, all in one color', () => {
        const tree = landed('housing', 'series', HOUSING_ROWS);
        const names = tree.groups.map((group) => group.name);

        expect(names).toHaveLength(12);
        expect(names).toEqual(expect.arrayContaining(['Home value', 'Price cuts, weekly', 'Days to pending']));
        expect(names.join(' ')).not.toMatch(/_/);
        expect(tree.nested).toBe(false);
        expect(new Set(tree.groups.map((group) => group.members[0].shade)).size).toBe(1);
        expect(tree.groups[0].members.map((member) => member.name)).toEqual(['Housing market']);
    });

    it('charts rates a bar per source, named by its role, stacked by its feeds\' names', () => {
        const tree = landed('rates', 'category', RATES_ROWS);
        const by_name = Object.fromEntries(tree.groups.map((group) => [group.name, group]));

        expect(Object.keys(by_name).sort()).toEqual([
            'Central bank',
            'Consumer finance regulator',
            'Credit union regulator',
            'Deposit insurer',
            'Housing finance agency',
        ]);
        expect(by_name['Central bank'].members.map((member) => member.name))
            .toEqual(['Prime rate', 'Consumer credit terms']);
        expect(by_name['Credit union regulator'].members.map((member) => member.name))
            .toEqual(['Credit union rates']);
        expect(tree.nested).toBe(true);
    });

    it('keeps each rates feed in one color whichever source holds the most', () => {
        const tree = landed('rates', 'category', RATES_ROWS);
        const shades = tree.groups.flatMap((group) => group.members.map((member) => member.shade));

        expect(new Set(shades).size).toBe(7);
        expect(tree.ordered.map((member) => member.name)).toEqual([
            'Prime rate',
            'Consumer credit terms',
            'National deposit rates',
            'Average prime offer rate, fixed',
            'Average prime offer rate, adjustable',
            'Mortgage rates',
            'Credit union rates',
        ]);
    });

    it('keeps the rows the worker answered under their codes', () => {
        const page = setup();
        page.callbackGetData({ stream: 'rates' });
        deliver(global.__workers[0], {
            selected_stream: 'rates', aggregate_key: 'category', records: 1, data_distribution: RATES_ROWS,
        });

        expect(page.state.data_distribution_rates).toBe(RATES_ROWS);
        expect(page.state.records_rates).toBe(1);
    });
});

describe('the daily closes on the chart (#397)', () => {
    //
    // the page once the bls worker has answered a month of them: a row per price,
    // keyed by 'series', each its one category's, and the trading days saved
    //
    function landed(closes, days) {
        const page = setup();

        page.callbackGetData({ stream: 'daily-close' });
        deliver(global.__workers[0], {
            selected_stream: 'daily-close',
            aggregate_key: 'series',
            records: Object.values(closes).reduce((sum, count) => sum + count, 0),
            data_distribution: Object.entries(closes).map(([series, count]) => ({ series: series, close: count })),
        });
        deliver(global.__workers[0], { selected_stream: 'daily-close', count: days });

        return page.treeFor('daily-close', 'light');
    }

    const bars = (tree) => Object.fromEntries(tree.groups.map((group) => [group.name, group.value]));

    //
    // its row of the listing, by column
    //
    function listed() {
        const row = [...document.querySelectorAll('.listing-table tbody tr')]
            .find((each) => each.querySelector('th').textContent === 'Daily Closes');

        return Object.fromEntries([...row.querySelectorAll('td[data-label]')]
            .map((cell) => [cell.dataset.label, cell.textContent.trim()]));
    }

    it('draws a bar for each price, named as /stream names it, all in one color', () => {
        const tree = landed({ EWY: 21, $VIX: 21, $VVIX: 21, $SPX: 21 }, 21);

        expect(bars(tree)).toEqual({ EWY: 21, VIX: 21, VVIX: 21, 'S&P 500': 21 });
        expect(tree.nested).toBe(false);
        expect(new Set(tree.groups.map((group) => group.members[0].shade)).size).toBe(1);
        expect(tree.groups[0].members.map((member) => member.name)).toEqual(['Closing price']);
    });

    it('lists what they cover, the records and trading days saved, and no RDF', () => {
        landed({ EWY: 21, $VIX: 21, $VVIX: 21, $SPX: 21 }, 21);

        expect(listed()).toEqual(expect.objectContaining({
            Coverage: 'EWY, VIX, VVIX, S&P 500', Records: '84', Partitions: '21', RDF: 'None',
        }));
    });

    it('draws the month the two indexes joined in, whose counts differ from EWY\'s', () => {
        expect(bars(landed({ EWY: 20, $VIX: 18, $SPX: 18 }, 20))).toEqual({ EWY: 20, VIX: 18, 'S&P 500': 18 });
        expect(listed()).toEqual(expect.objectContaining({ Records: '56', Partitions: '20' }));
    });

    it('names the VVIX\'s bar VVIX, in the month it joined, whose count differs from the rest\'s (#404)', () => {
        expect(bars(landed({ EWY: 21, $VIX: 21, $VVIX: 2, $SPX: 21 }, 21)))
            .toEqual({ EWY: 21, VIX: 21, VVIX: 2, 'S&P 500': 21 });
        expect(listed()).toEqual(expect.objectContaining({ Records: '65', Partitions: '21' }));
    });

    it('shows a symbol it has no name for as the api sends it', () => {
        expect(bars(landed({ EWY: 21, $NDX: 3 }, 21))).toEqual({ EWY: 21, $NDX: 3 });
    });

    it('draws no bar, and counts none, in a month with nothing saved', () => {
        expect(landed({}, 0).groups).toEqual([]);
        expect(listed()).toEqual(expect.objectContaining({ Records: '0', Partitions: '0' }));
    });
});

describe('the S&P 500 Tickers on the chart (#400)', () => {
    //
    // the page once the Options' worker has answered a month of them: a row per
    // sector, its industries' prices saved, and the trading days saved
    //
    function landed(stream, sectors, days) {
        const page = setup();
        const rows = Object.entries(sectors).map(([sector, industries]) => ({ sector: sector, ...industries }));

        page.callbackGetData({ stream: stream });
        deliver(global.__workers[0], {
            selected_stream: stream,
            aggregate_key: 'sector',
            records: rows.reduce((sum, row) => sum + Object.values(row).filter(Number.isFinite)
                .reduce((each, count) => each + count, 0), 0),
            data_distribution: rows,
        });
        deliver(global.__workers[0], { selected_stream: stream, count: days });

        return page.treeFor(stream, 'light');
    }

    const bars = (tree) => Object.fromEntries(tree.groups.map((group) => [group.name, group.value]));

    //
    // a row of the listing, by column
    //
    function listed(name) {
        const row = [...document.querySelectorAll('.listing-table tbody tr')]
            .find((each) => each.querySelector('th').textContent === name);

        return Object.fromEntries([...row.querySelectorAll('td[data-label]')]
            .map((cell) => [cell.dataset.label, cell.textContent.trim()]));
    }

    const month = {
        'Information Technology': { Semiconductors: 114660, 'Systems Software': 49140 },
        Utilities: { 'Water Utilities': 8190 },
    };

    it('draws a bar for each sector, its industries in it, each in a color of its own', () => {
        const tree = landed('stock-tickers', month, 21);

        expect(bars(tree)).toEqual({ 'Information Technology': 163800, Utilities: 8190 });
        expect(tree.nested).toBe(true);

        const technology = tree.groups.find((group) => group.name === 'Information Technology');

        expect(technology.members.map((member) => member.name).sort()).toEqual(['Semiconductors', 'Systems Software']);
        expect(new Set(technology.members.map((member) => member.shade)).size).toBe(2);
    });

    it('lists what they cover, the prices and trading days saved, and no RDF', () => {
        landed('stock-tickers', month, 21);

        expect(listed('S&P 500 Tickers')).toEqual(expect.objectContaining({
            Coverage: 'S&P 500', Records: '171,990', Partitions: '21', RDF: 'None',
        }));
    });

    it('leaves the Options\' row as it was', () => {
        landed('stock-tickers', month, 21);

        expect(listed('S&P 500 Options')).toEqual(expect.objectContaining({
            Coverage: 'S&P 500', Records: 'n/a', Partitions: 'n/a', RDF: 'Available',
        }));
    });

    it('draws the Options as before, from the same columns', () => {
        expect(bars(landed('stock-market', month, 20))).toEqual({ 'Information Technology': 163800, Utilities: 8190 });
        expect(listed('S&P 500 Options')).toEqual(expect.objectContaining({ Records: '171,990', Partitions: '20' }));
        expect(listed('S&P 500 Tickers')).toEqual(expect.objectContaining({ Records: 'n/a', Partitions: 'n/a' }));
    });

    it('draws no bar, and counts none, in a month with nothing saved, as before October 2026', () => {
        expect(landed('stock-tickers', {}, 0).groups).toEqual([]);
        expect(listed('S&P 500 Tickers')).toEqual(expect.objectContaining({ Records: '0', Partitions: '0' }));
    });
});

describe('namedGroups', () => {
    it('names each row the names hold, as a copy, and leaves the rest as they came', () => {
        const rows = [{ series: 'rent', housing: 2 }, { series: 'other', housing: 1 }];
        const named = namedGroups(rows, 'series', { rent: 'Rent' });

        expect(named).toEqual([{ series: 'Rent', housing: 2 }, { series: 'other', housing: 1 }]);
        expect(rows[0].series).toBe('rent');
        expect(named[1]).toBe(rows[1]);
    });

    it('does not name a row by the names object\'s own properties', () => {
        const rows = [{ series: 'constructor', housing: 1 }];

        expect(namedGroups(rows, 'series', {})[0]).toBe(rows[0]);
    });

    it('passes rows through where there are no names, or no rows', () => {
        const rows = [{ series: 'CPI', Reports: 1 }];

        expect(namedGroups(rows, 'series', undefined)).toBe(rows);
        expect(namedGroups(null, 'series', { a: 'A' })).toBeNull();
        expect(namedGroups([null], 'series', { a: 'A' })).toEqual([null]);
    });
});

describe('the names the ring uses', () => {
    it.each([
        ['stock-market', 'sectors', 'industries', 'records'],
        ['stock-split', 'days', 'tickers', 'splits'],
        ['bls', 'series', 'categories', 'records'],
        ['sec', 'forms', 'categories', 'filings'],
        ['housing', 'feeds', 'sources', 'records'],
        ['rates', 'sources', 'feeds', 'records'],
        ['daily-close', 'prices', 'categories', 'records'],
        ['us-national-weather', 'severities', 'event types', 'events'],
    ])('names %s\'s groups, members and counts', (stream, groups, members, unit) => {
        const named = distributionNames(stream, 'ignored');

        expect([named.group[1], named.member[1], named.unit[1]]).toEqual([groups, members, unit]);
    });

    it('names a stream it does not know by the key its rows are grouped by', () => {
        expect(distributionNames('new-stream', 'region')).toEqual({
            group: ['region', 'regions'],
            member: ['member', 'members'],
            unit: ['record', 'records'],
        });
    });

    it('falls back to groups when there is no key either', () => {
        expect(distributionNames('new-stream', undefined).group).toEqual(['group', 'groups']);
    });
});

describe('the month label', () => {
    function monthFor(page, mm, yyyy) {
        act(() => {
            page.setState({ mm: mm, yyyy: yyyy });
        });

        page.callbackGetData({ stream: 'bls' });
        deliver(global.__workers[0], {
            selected_stream: 'bls',
            aggregate_key: 'category',
            records: 1,
            data_distribution: [{ category: 'A', total: 1 }],
        });

        return { month: page.state.Month, year: page.state.Year };
    }

    it('labels the month the request actually asked the datalake api for', () => {
        //
        // The label used to index 'list-months' at 'mm - 2', so mm=4 (April) rendered
        // 'March' -- one month behind the partition downloadData asks for, which is
        // 'month: mm' and therefore April itself.
        //
        // It was pinned rather than judged on the reading that the distribution lags a
        // month. It does not: the scraper files each month under its calendar number,
        // the catalog's months run 1 to 12, and the datalake api counts months from 1
        // as well. So 'getMonth() + 1' names the month being fetched, and the index is
        // 'mm - 1'.
        //
        const page = setup();

        expect(monthFor(page, 4, 2026).month).toBe('April');
    });

    it('stays in the same year in January', () => {
        //
        // January used to roll back to 2025 to accompany a December label. With
        // 'mm - 1' the index is 0 rather than -1, so the year it belongs to is the one
        // state.yyyy already holds.
        //
        const page = setup();

        expect(monthFor(page, 1, 2026).year).toBe(2026);
    });

    it('labels January as January', () => {
        //
        // Corrected twice over. The January branch first set the month to the string
        // '12', read as:
        //
        //     getData('list-months')[parseInt('12')]
        //
        // 'list-months' holds twelve names at indices 0-11, so index 12 was undefined
        // and the page showed no month at all for the whole of January. That was
        // corrected to index 11, which rendered 'December' -- still wrong, just wrong
        // in the same direction as every other month.
        //
        // 'mm - 1' removes the special case outright: mm is 1..12, so the index is
        // 0..11 and cannot leave the array.
        //
        const page = setup();

        expect(monthFor(page, 1, 2026)).toEqual({ month: 'January', year: 2026 });
    });

    it('resolves a month name for every other starting month', () => {
        const page = setup();

        for (let mm = 2; mm <= 12; mm++) {
            expect(monthFor(page, mm, 2026).month).toEqual(expect.any(String));
        }
    });
});

describe('the listing rebuild', () => {
    //
    // updateStreamListing rebuilds list_article from scratch every time counts
    // arrive, so the per-stream detail bullets exist in two places: the constructor's
    // map and this one. data.test.jsx only ever sees the constructor's, because it
    // asserts against the pre-data render.
    //
    // That gap is the whole failure mode. A bullet added to the constructor alone
    // renders correctly on load and then vanishes the instant the first count lands,
    // which is both the common case and the one a mount-time test cannot see.
    //
    it('keeps the bls lag bullet when counts replace n/a', () => {
        const page = setup();

        act(() => {
            page.setState({ records_bls: 345467, partitions_bls: 10 });
        });

        act(() => {
            page.updateStreamListing();
        });

        // the counts really did replace 'n/a', so the rebuild under test ran
        expect(screen.getByText('345,467')).toBeInTheDocument();

        expect(screen.getAllByText('Lag')).toHaveLength(1);
        expect(screen.getByText('1-2 months')).toBeInTheDocument();
    });

    it('leaves the other four streams without a lag bullet after a rebuild', () => {
        //
        // the asymmetry has to survive the rebuild too: stream_lag() returning null
        // must still prune the row rather than render an empty one.
        //
        const page = setup();

        act(() => {
            page.updateStreamListing();
        });

        expect(screen.getAllByText('Lag')).toHaveLength(1);
    });
});
