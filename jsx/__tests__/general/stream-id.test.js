/**
 * stream-id.test.js: the one id each stream goes by, and every name that leads
 * to it.
 *
 * A stream used to go by several names -- 'StockMarket' in the site's urls,
 * 'stockmarket' in its requests, 'stock-market' in one page's own state -- and
 * each page converted between them itself, two of them wrongly. What is held
 * here is the list the site uses now, and that every name a stream has gone by
 * still finds it: those names are in bookmarks and in links other people have
 * shared.
 */

import {
    STOCK_MARKET,
    STOCK_TICKERS,
    DAILY_CLOSE,
    STOCK_SPLIT,
    BLS,
    SEC,
    SEC_COMPANYFACTS,
    HOUSING,
    RATES,
    US_NATIONAL_WEATHER,
    STREAMS,
    canonicalStream,
} from '../../import/general/stream-id.js';

describe('the ids', () => {
    it('are the six the performance api answers to', () => {
        //
        // 'stock-tickers' is the minute poll's (#314), which the api answers as
        // 'stocktickers' and takes by this id as well
        //
        expect([STOCK_MARKET, STOCK_TICKERS, STOCK_SPLIT, BLS, SEC, US_NATIONAL_WEATHER])
            .toEqual(['stock-market', 'stock-tickers', 'stock-split', 'bls', 'sec', 'us-national-weather']);
    });

    it('and EWY\'s daily close, which it answers as \'dailyclose\' and takes by this id as well (#388)', () => {
        expect(DAILY_CLOSE).toBe('daily-close');
    });

    it('and the company facts, which it answers as a series of sec (#211)', () => {
        expect(SEC_COMPANYFACTS).toBe('sec-companyfacts');
    });

    it('and the housing market and consumer rates, by the names both apis answer to (#344)', () => {
        expect(HOUSING).toBe('housing');
        expect(RATES).toBe('rates');
    });

    it('are listed in the order the /stream and /data listings draw them', () => {
        //
        // section by section, as /stream's headings group them (#346): the stock
        // market's, the minute poll right after the 20-minute run so the two S&P
        // 500 streams sit side by side (#314), then EWY's daily close (#388); the
        // SEC's filings and company facts; the economy's, bls then the housing
        // market and consumer rates (#344); and the weather last
        //
        expect(STREAMS).toEqual([
            'stock-market', 'stock-tickers', 'daily-close', 'stock-split', 'sec', 'sec-companyfacts',
            'bls', 'housing', 'rates', 'us-national-weather',
        ]);
    });

    it('are lower-case words joined by hyphens, which is what the urls and the api take', () => {
        //
        // the documented archive id is 'stream/yyyy', matched by '^[a-z-]+/...',
        // and a url segment needs no encoding when it is only these characters.
        //
        STREAMS.forEach((id) => {
            expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
        });
    });
});

describe('canonicalStream', () => {
    it.each(STREAMS)('takes the id %s as it is', (id) => {
        expect(canonicalStream(id)).toBe(id);
    });

    it.each([
        ['StockMarket', 'stock-market'],
        ['stockmarket', 'stock-market'],
        ['STOCKMARKET', 'stock-market'],
        ['Stock-Market', 'stock-market'],
        ['StockMarketStockSplit', 'stock-split'],
        ['stockmarketstocksplit', 'stock-split'],
        ['StockSplit', 'stock-split'],
        ['stocksplit', 'stock-split'],
        ['USNationalWeather', 'us-national-weather'],
        ['usnationalweather', 'us-national-weather'],
        ['BLS', 'bls'],
        ['SEC', 'sec'],
        ['SecCompanyFacts', 'sec-companyfacts'],
        ['stocktickers', 'stock-tickers'],
        ['StockTickers', 'stock-tickers'],
        ['Stock-Tickers', 'stock-tickers'],
        ['dailyclose', 'daily-close'],
        ['DailyClose', 'daily-close'],
        ['Daily-Close', 'daily-close'],
        ['Housing', 'housing'],
        ['HOUSING', 'housing'],
        ['Rates', 'rates'],
        ['RATES', 'rates'],
    ])('finds %s, a name the stream went by, as %s', (name, id) => {
        //
        // 'StockSplit' and 'stocksplit' too: the trigger page matched on
        // 'stocksplit', and its test routed to '/stream/StockSplit/trigger'.
        //
        expect(canonicalStream(name)).toBe(id);
    });

    it('keeps the two stock streams apart', () => {
        //
        // the whole name is matched, not a prefix: 'stockmarketstocksplit' is not
        // a 'stockmarket' that picked up a suffix.
        //
        expect(canonicalStream('stockmarketstocksplit')).not.toBe(STOCK_MARKET);
        expect(canonicalStream('stocktickers')).not.toBe(STOCK_MARKET);
        expect(canonicalStream('stock')).toBeNull();
        expect(canonicalStream('tickers')).toBeNull();
        expect(canonicalStream('stockmarketstock')).toBeNull();
    });

    it.each([
        'no-such-stream', '', 'us-weather-alert', 'weather', 'market', 'companyfacts',
        'housing/home_value', 'ncua/rates', 'fed', 'rate', 'close',
    ])(
        'finds no stream for %p',
        (name) => {
            //
            // 'us-weather-alert' is the weather stream's DATASET, which is the
            // datalake's name for its data and not a name the stream went by.
            // 'companyfacts' is the series the performance api answers the
            // company facts under, and not a name either (#211). Nor is a
            // feed's series, nor its source (#344): 'ncua/rates' is a feed of
            // the rates stream, not the stream. Nor is 'close', the series of
            // EWY's daily close
            //
            expect(canonicalStream(name)).toBeNull();
        }
    );

    it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
        'finds no stream for %p, which an object lookup would have',
        (name) => {
            expect(canonicalStream(name)).toBeNull();
        }
    );

    it.each([null, undefined, 42, {}, []])('finds no stream for %p, which is not a name', (name) => {
        expect(canonicalStream(name)).toBeNull();
    });
});
