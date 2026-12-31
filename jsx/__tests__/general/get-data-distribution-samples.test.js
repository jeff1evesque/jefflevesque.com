/**
 * get-data-distribution-samples.test.js: the housing market, consumer rates (#344)
 * and daily closes (#397) samples, and the S&P 500 Tickers' (#400), read by the real
 * parser.
 *
 * get-data-distribution.test.js mocks the parser, so it can say which sample the
 * bls loader hands it, but not what that sample parses to. This parses each, as
 * the page does off the network, and runs the rows through the bls worker, so a
 * sample that drifted from the api's shape -- a column renamed, a row dropped --
 * is caught here rather than on localhost.
 *
 * Note: the worker is driven directly, as distribution-bls.test.js drives it --
 *       see that suite for why.
 */

import getBls from '../../import/general/get-data/distribution/bls.js';
import blsWorker from '../../import/worker/data/distribution/bls.js';
import getStockMarket from '../../import/general/get-data/distribution/stock-market.js';
import stockMarketWorker from '../../import/worker/data/distribution/stock-market.js';
import {
    checkValidArray,
    checkValidInt,
    checkValidObject,
    checkValidString,
    trim
} from '../../test-support/validator-source.js';

//
// the sample's two sections, as the loader calls back with them
//
async function sample(stream, loader = getBls) {
    const sections = {};

    await loader('data-distribution', null, (item) => Object.assign(sections, item), true, stream, stream);

    return sections;
}

//
// what the bls worker posts for `item`
//
function work(item, worker = blsWorker) {
    const posted = [];
    const real = self.postMessage;

    self.postMessage = (message) => posted.push(message);
    worker();
    self.onmessage({
        data: {
            item,
            stringifiedTrim: trim.toString(),
            stringifiedCheckValidInt: checkValidInt.toString(),
            stringifiedCheckValidObject: checkValidObject.toString(),
            stringifiedCheckValidArray: checkValidArray.toString(),
            stringifiedCheckValidString: checkValidString.toString(),
        },
    });
    self.postMessage = real;
    self.onmessage = null;

    return posted;
}

describe('the housing market sample', () => {
    it('parses to the twelve feeds, all its one source\'s, and twelve partitions', async () => {
        const sections = await sample('housing');

        expect(sections['data-distribution']).toHaveLength(12);
        expect(sections['data-distribution'].map((row) => row.category.trim())).toEqual(Array(12).fill('housing'));
        expect(sections.partition[0].count).toBe('12');
    });

    it('charts as twelve bars, a feed each, holding the month\'s example numbers', async () => {
        const [distribution, partitions] = work(await sample('housing'));

        expect(distribution.aggregate_key).toBe('series');
        expect(distribution.data_distribution).toHaveLength(12);
        expect(distribution.data_distribution).toContainEqual({ series: 'for_sale_weekly', housing: 80160 });
        expect(distribution.records).toBe(354123);
        expect(partitions.count).toBe(12);
    });
});

describe('the consumer rates sample', () => {
    it('charts as a bar per source that stored rows, stacked by its feeds', async () => {
        const [distribution, partitions] = work(await sample('rates'));

        expect(distribution.aggregate_key).toBe('category');
        expect(distribution.data_distribution).toEqual([
            { category: 'fed', prime_rate: 20 },
            { category: 'fdic', national_rates: 11 },
            { category: 'cfpb', apor_fixed: 200, apor_adjustable: 200 },
        ]);
        expect(distribution.records).toBe(431);
        expect(partitions.count).toBe(4);
    });
});

describe('the daily closes sample (#397, #404)', () => {
    it('charts as a bar per price, each saved on all of the month\'s trading days', async () => {
        const [distribution, partitions] = work(await sample('daily-close'));

        expect(distribution.aggregate_key).toBe('series');
        expect(distribution.data_distribution).toEqual([
            { series: 'EWY', close: 21 },
            { series: '$VIX', close: 21 },
            { series: '$VVIX', close: 21 },
            { series: '$SPX', close: 21 },
        ]);
        expect(distribution.records).toBe(84);
        expect(partitions.count).toBe(21);
    });
});

describe('the S&P 500 Tickers sample (#400)', () => {
    it('charts as a bar per sector, about 4 million prices on 21 trading days', async () => {
        const [distribution, partitions] = work(await sample('stock-tickers', getStockMarket), stockMarketWorker);

        expect(distribution.aggregate_key).toBe('sector');
        expect(distribution.data_distribution.map((row) => row.sector)).toEqual([
            'Communication Services', 'Consumer Discretionary', 'Consumer Staples', 'Energy', 'Financials',
            'Health Care', 'Industrials', 'Information Technology', 'Materials', 'Real Estate', 'Utilities',
        ]);
        expect(distribution.data_distribution[7]).toEqual(expect.objectContaining({ Semiconductors: 114660 }));
        expect(distribution.records).toBe(4086810);
        expect(partitions.count).toBe(21);
    });
});
