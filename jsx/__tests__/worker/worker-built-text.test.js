/**
 * worker-built-text.test.js: the data-distribution workers, run from their
 * built text alone (#346).
 *
 * WorkerBuilder runs a worker from its exported function's TEXT -- see
 * web-worker.js -- so a helper the build writes beside the function is not
 * there when it runs. The bls worker built an object with a computed key, which
 * babel builds as a call to `_defineProperty`, a helper at the top of the file.
 * In the page the worker threw before it posted anything, and /data drew no
 * chart for bls, the housing market or the consumer rates. distribution-bls.test.js
 * could not see it: it calls the function in its own module, where the helper
 * is.
 *
 * So each worker under data/distribution/ is built here as the bundle builds
 * it, and its text is run in a context holding nothing but `self`, `console`
 * and the language's built-ins -- see test-support/built-worker.js -- on a
 * month shaped as the api answers it. worker-guard.test.js reads every
 * worker's built text for such a helper.
 *
 * Note: the workers are built from their files, not imported, so these run
 *       with coverage on as with it off.
 */

import path from 'path';
import { WORKERS, runBuilt, workerFiles } from '../../test-support/built-worker.js';

//
// uninstrumented copies of the five validators -- see validator-source.js
//
import {
    checkValidArray,
    checkValidInt,
    checkValidObject,
    checkValidString,
    trim
} from '../../test-support/validator-source.js';

const DISTRIBUTION = path.join(WORKERS, 'data', 'distribution');
const BLS_WORKER = path.join(DISTRIBUTION, 'bls.js');
const SEC_WORKER = path.join(DISTRIBUTION, 'sec.js');
const STOCK_MARKET_WORKER = path.join(DISTRIBUTION, 'stock-market.js');
const WEATHER_WORKER = path.join(DISTRIBUTION, 'us-weather-alert.js');

//
// the message data.jsx posts a distribution worker: one section of the api's
// answer as the loader parsed it, tagged with its stream, and the validators as
// text
//
function message(item) {
    return {
        item: item,
        stringifiedTrim: trim.toString(),
        stringifiedCheckValidInt: checkValidInt.toString(),
        stringifiedCheckValidObject: checkValidObject.toString(),
        stringifiedCheckValidArray: checkValidArray.toString(),
        stringifiedCheckValidString: checkValidString.toString(),
    };
}

//
// a month's distribution section for `stream`, the loader naming the stream as
// its source too
//
function distribution(stream, rows) {
    return message({ 'data-distribution': rows, source: stream, stream: stream });
}

//
// a consumer rates month as the datalake api answers it, parsed as the loader
// parses it: every value text, the category the source and the series the feed.
// Seven rows over five sources and 82,171 records, as the live api answered
// (#346); how the records split across the feeds is made up
//
const RATES = [
    ['fed', 'prime_rate', 18250],
    ['fed', 'consumer_credit_terms', 2915],
    ['fdic', 'national_rates', 4862],
    ['cfpb', 'apor_fixed', 25350],
    ['cfpb', 'apor_adjustable', 25350],
    ['fhfa', 'nmdb_rate', 3744],
    ['ncua', 'rates', 1700],
].map(([category, series, total]) => ({ category: category, series: series, total_records: String(total) }));

//
// a housing market month, its category always 'housing' and its series the
// feed. Twelve rows and 24,987,960 records, as the live api answered (#346);
// how the records split across the feeds is made up
//
const HOUSING = [
    ['home_value', 7354560],
    ['home_value_forecast', 210528],
    ['for_sale', 1293840],
    ['asking_price', 816240],
    ['price_cuts', 816360],
    ['new_listings', 799320],
    ['rent', 1002600],
    ['sale_price', 560760],
    ['days_to_pending', 429480],
    ['for_sale_weekly', 6412800],
    ['asking_price_weekly', 2645736],
    ['price_cuts_weekly', 2645736],
].map(([series, total]) => ({ category: 'housing', series: series, total_records: String(total) }));

//
// a bls month as production answers it, the loader's own sample: one category,
// 'Reports', and a row per release family, counting its releases that month
//
const BLS = [
    ['CPI', 1],
    ['PPI', 1],
    ['EMPSIT', 1],
    ['JOLTS', 1],
    ['LAUS', 1],
    ['METRO', 1],
    ['REALER', 1],
    ['XIMPIM', 1],
    ['WKYENG', 2],
    ['ECI', 1],
].map(([series, total]) => ({ total_records: String(total), category: 'Reports', series: series }));

//
// the names an answer's groups are stacked by
//
function members(answer) {
    return [...new Set(answer.data_distribution.flatMap((group) => Object.keys(group)
        .filter((key) => key !== answer.aggregate_key)))];
}

it('has a month for every data-distribution worker', () => {
    //
    // a worker added below data/distribution/ needs a month of its own here
    //
    expect(workerFiles(DISTRIBUTION)).toEqual([BLS_WORKER, SEC_WORKER, STOCK_MARKET_WORKER, WEATHER_WORKER]);
});

describe('the bls worker, for bls, the housing market and the consumer rates', () => {
    it('charts the consumer rates a bar per source: 7 rows over 5 sources, 5 groups and 82,171 records', () => {
        expect(runBuilt(BLS_WORKER, distribution('rates', RATES))).toEqual([{
            aggregate_key: 'category',
            records: 82171,
            data_distribution: [
                { category: 'fed', prime_rate: 18250, consumer_credit_terms: 2915 },
                { category: 'fdic', national_rates: 4862 },
                { category: 'cfpb', apor_fixed: 25350, apor_adjustable: 25350 },
                { category: 'fhfa', nmdb_rate: 3744 },
                { category: 'ncua', rates: 1700 },
            ],
            selected_source: 'rates',
            selected_stream: 'rates',
        }]);
    });

    it('charts the housing market a bar per feed: 12 rows, 12 groups and 24,987,960 records', () => {
        const posted = runBuilt(BLS_WORKER, distribution('housing', HOUSING));
        const [answer] = posted;

        expect(posted).toHaveLength(1);
        expect(answer.aggregate_key).toBe('series');
        expect(answer.data_distribution).toHaveLength(12);
        expect(answer.data_distribution[0]).toEqual({ series: 'home_value', housing: 7354560 });
        expect(members(answer)).toEqual(['housing']);
        expect(answer.records).toBe(24987960);
        expect(answer.selected_stream).toBe('housing');
    });

    it('charts bls a bar per release family, all of its one category', () => {
        const posted = runBuilt(BLS_WORKER, distribution('bls', BLS));
        const [answer] = posted;

        expect(posted).toHaveLength(1);
        expect(answer.aggregate_key).toBe('series');
        expect(answer.data_distribution.map((group) => group.series)).toEqual(BLS.map((row) => row.series));
        expect(answer.data_distribution).toContainEqual({ series: 'WKYENG', Reports: 2 });
        expect(members(answer)).toEqual(['Reports']);
        expect(answer.records).toBe(11);
        expect(answer.selected_stream).toBe('bls');
    });

    it.each([
        ['rates', 7],
        ['housing', 12],
    ])('counts the %s partitions, a feed with rows each: %i', (stream, count) => {
        const partition = message({ partition: [{ count: String(count) }], source: stream, stream: stream });

        expect(runBuilt(BLS_WORKER, partition)).toEqual([{ count: count, selected_stream: stream }]);
    });
});

describe('the other data-distribution workers', () => {
    it('charts the filings a bar per form', () => {
        const rows = [
            ['4', 15230],
            ['8-K', 9820],
            ['10-Q', 7610],
            ['13F-HR', 1210],
        ].map(([form, total]) => ({ total_records: String(total), category: 'Filings', form: form }));

        expect(runBuilt(SEC_WORKER, distribution('sec', rows))).toEqual([{
            aggregate_key: 'form',
            records: 33870,
            data_distribution: [
                { form: 'Form 4', Filings: 15230 },
                { form: 'Form 8-K', Filings: 9820 },
                { form: 'Form 10-Q', Filings: 7610 },
                { form: 'Form 13F-HR', Filings: 1210 },
            ],
            selected_source: 'sec',
            selected_stream: 'sec',
        }]);
    });

    it('charts the stock market a bar per sector, stacked by industry', () => {
        const rows = [
            ['Communication Services', 'Advertising', 2, 128848],
            ['Communication Services', 'Broadcasting', 3, 122782],
            ['Energy', 'Integrated Oil & Gas', 2, 236384],
        ].map(([sector, industry, tickers, total]) => ({
            sector: sector,
            industry: industry,
            total_tickers: String(tickers),
            total_records: String(total),
        }));

        expect(runBuilt(STOCK_MARKET_WORKER, distribution('stock-market', rows))).toEqual([{
            aggregate_key: 'sector',
            records: 488014,
            data_distribution: [
                { sector: 'Communication Services', Advertising: 128848, Broadcasting: 122782 },
                { sector: 'Energy', 'Integrated Oil & Gas': 236384 },
            ],
            selected_source: 'stock-market',
            selected_stream: 'stock-market',
        }]);
    });

    it('charts the weather alerts a bar per severity, stacked by event', () => {
        const rows = [
            [8266, 'Moderate', 'Special Weather Statement'],
            [941, 'Moderate', 'Heat Advisory'],
            [259, 'Extreme', 'Tornado Warning'],
            [2604, 'Minor', 'Small Craft Advisory'],
        ].map(([total, severity, event]) => ({ total_events: String(total), severity: severity, event: event }));

        expect(runBuilt(WEATHER_WORKER, distribution('us-national-weather', rows))).toEqual([{
            aggregate_key: 'severity',
            records: 12070,
            data_distribution: [
                { severity: 'Moderate', 'Special Weather Statement': 8266, 'Heat Advisory': 941 },
                { severity: 'Extreme', 'Tornado Warning': 259 },
                { severity: 'Minor', 'Small Craft Advisory': 2604 },
            ],
            selected_source: 'us-national-weather',
            selected_stream: 'us-national-weather',
        }]);
    });
});
