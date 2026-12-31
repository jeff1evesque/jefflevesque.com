/**
 * stream-name.test.js: stream id to the label a visitor sees.
 *
 * The id is load-bearing well beyond the label: it is the path of the alarm and
 * trigger pages, the '?item=' deep link, the 'Stream' sent to the performance
 * api, and the suffix of every per-stream state key. So only the rendered label
 * is swapped, and an unknown id must pass through untouched rather than becoming
 * empty -- a blank title is worse than a raw id.
 */

import streamName, { streamCoverage } from '../../import/general/stream-name.js';
import { STREAMS } from '../../import/general/stream-id.js';

describe('streamName', () => {
    it('labels every stream it knows, by its id', () => {
        expect(streamName('stock-market')).toBe('S&P 500 Options');
        expect(streamName('stock-tickers')).toBe('S&P 500 Tickers');
        expect(streamName('daily-close')).toBe('Daily Closes');
        expect(streamName('stock-split')).toBe('Stock Splits');
        expect(streamName('us-national-weather')).toBe('US Weather Alerts');
        expect(streamName('bls')).toBe('Bureau of Labor Statistics');
        expect(streamName('sec')).toBe('SEC Filings');
        expect(streamName('sec-companyfacts')).toBe('SEC Company Facts');
        expect(streamName('housing')).toBe('Housing Market');
        expect(streamName('rates')).toBe('Consumer Rates');
    });

    it('labels every stream in the listing, so none is drawn by its bare id', () => {
        STREAMS.forEach((id) => {
            expect(streamName(id)).not.toBe(id);
        });
    });

    it('labels the housing market and consumer rates for what they hold (#344)', () => {
        //
        // under any casing, like every other stream; and a feed's series is not
        // a stream, so it passes through as any unknown name does
        //
        expect(streamName('Housing')).toBe('Housing Market');
        expect(streamName('RATES')).toBe('Consumer Rates');
        expect(streamName('ncua/rates')).toBe('ncua/rates');
    });

    it('finds the label under any name the stream has gone by', () => {
        //
        // the alarm page used to rename 'StockMarket' to 'stock-market' for
        // itself and look that up here, which knew the stream only as
        // 'stockmarket' -- so the page offered to 'Download raw stock-market
        // ingest performance metrics'. Every name leads to the id now, and the
        // id to the label.
        //
        expect(streamName('StockMarket')).toBe('S&P 500 Options');
        expect(streamName('stockmarket')).toBe('S&P 500 Options');
        expect(streamName('STOCKMARKET')).toBe('S&P 500 Options');
        expect(streamName('stocktickers')).toBe('S&P 500 Tickers');
        expect(streamName('StockTickers')).toBe('S&P 500 Tickers');
        expect(streamName('dailyclose')).toBe('Daily Closes');
        expect(streamName('StockMarketStockSplit')).toBe('Stock Splits');
        expect(streamName('USNationalWeather')).toBe('US Weather Alerts');
    });

    it('matches the whole name, so the two stock streams stay distinct', () => {
        //
        // 'stockmarketstocksplit' is not a 'stockmarket' that picked up a suffix.
        // A prefix match would label the split feed 'S&P 500 Options', which is
        // exactly the wrong scope.
        //
        expect(streamName('stock-split')).not.toBe('S&P 500 Options');
        expect(streamName('stockmarketstocksplit')).toBe('Stock Splits');
    });

    it('says which of the two S&P 500 streams each is (#314)', () => {
        //
        // both carry the S&P 500, so neither is labeled for the index alone: the
        // 20-minute run for its option chains, the minute poll for its tickers
        //
        expect(streamName('stock-market')).not.toBe(streamName('stock-tickers'));
        expect(streamName('stock-market')).not.toBe('S&P 500');
        expect(streamName('stock-tickers')).not.toBe('S&P 500');
    });

    it('passes an unknown id through unchanged', () => {
        expect(streamName('somethingelse')).toBe('somethingelse');
        expect(streamName('constructor')).toBe('constructor');
        expect(streamName('')).toBe('');
    });

    it('passes a non-string through untouched', () => {
        //
        // returned as-is rather than coerced: the caller may hand this a null
        // before a stream is selected, and 'null' as a title is worse than
        // rendering nothing.
        //
        expect(streamName(null)).toBeNull();
        expect(streamName(undefined)).toBeUndefined();
        expect(streamName(42)).toBe(42);
    });
});

describe('streamCoverage', () => {
    it('states the universe for the four streams that need it', () => {
        //
        // only the stock streams qualify: they sit adjacent in the listing, and
        // the split feed differs from the two S&P 500 streams precisely in
        // scope, which the titles alone leave ambiguous. The daily closes' title
        // names none of the four prices it is (#397, #404).
        //
        expect(streamCoverage('stock-market')).toBe('S&P 500');
        expect(streamCoverage('stock-tickers')).toBe('S&P 500');
        expect(streamCoverage('daily-close')).toBe('EWY, VIX, VVIX, S&P 500');
        expect(streamCoverage('stock-split')).toBe('Market-wide');
    });

    it('finds it under any name the stream has gone by, like the label', () => {
        expect(streamCoverage('StockMarket')).toBe('S&P 500');
        expect(streamCoverage('stockmarketstocksplit')).toBe('Market-wide');
        expect(streamCoverage('dailyclose')).toBe('EWY, VIX, VVIX, S&P 500');
    });

    it('returns null for a stream with no coverage note', () => {
        //
        // null rather than '' so the caller renders no 'Coverage' row at all
        // rather than an empty one.
        //
        expect(streamCoverage('bls')).toBeNull();
        expect(streamCoverage('sec')).toBeNull();
        expect(streamCoverage('us-national-weather')).toBeNull();
        expect(streamCoverage('unknown')).toBeNull();
    });

    it('states none for the housing market or consumer rates, whose feeds are a count, not a universe (#344)', () => {
        expect(streamCoverage('housing')).toBeNull();
        expect(streamCoverage('rates')).toBeNull();
    });

    it('returns null for a non-string', () => {
        expect(streamCoverage(null)).toBeNull();
        expect(streamCoverage(undefined)).toBeNull();
        expect(streamCoverage(42)).toBeNull();
    });
});
