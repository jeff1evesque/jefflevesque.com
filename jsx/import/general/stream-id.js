/**
 * stream-id.js: the one id each stream goes by on this site.
 *
 * A stream used to go by several names, and each page converted between them
 * itself: 'StockMarket' in the urls the site linked, 'stockmarket' in requests
 * to the performance api, 'stock-market' in the alarm page's own state and in
 * file names. Two of those conversions were wrong. The /stream page linked
 * '/stream/StockMarketStockSplit/trigger', which the trigger page matched
 * against 'stocksplit' and so drew nothing; and two alarm pages were labeled
 * with an id, 'stock-market' and 'us-national-weather', that the label lookup
 * did not know.
 *
 * So each stream has one id, and this module owns the list. The urls, the
 * requests, the per-stream state keys and the tables keyed by a stream all use
 * it, and nothing else has to convert anything.
 *
 * Note: every name a stream has gone by still leads to it -- see
 *       canonicalStream. A bookmark or a shared link keeps working, and is
 *       replaced with the url that uses the id; see route/canonical-stream.jsx.
 */

export const STOCK_MARKET = 'stock-market';
export const STOCK_SPLIT = 'stock-split';
export const BLS = 'bls';
export const SEC = 'sec';
export const US_NATIONAL_WEATHER = 'us-national-weather';

//
// the XBRL numbers the S&P 500 companies filed, the SEC's second feed (#211).
// A row of its own on both listings, though the performance api counts its runs
// under the sec stream -- see performanceStream in api-url.js
//
export const SEC_COMPANYFACTS = 'sec-companyfacts';

//
// the S&P 500's stocks quoted every minute of the trading day (#314), beside
// stock-market's 20-minute run. The performance api answers it as
// 'stocktickers', and takes this id as its alias
//
export const STOCK_TICKERS = 'stock-tickers';

//
// four closing prices (#397): the VIX, the VVIX -- the volatility of the VIX
// (#404) -- the S&P 500 index, and EWY, a US-listed fund of Korean stocks, the one
// it began with (#388). Two runs each weekday, the second a backup. stock-market
// and stock-tickers quote the stocks in the S&P 500, and none of the four is one. The performance api answers it as 'dailyclose',
// and takes this id as its alias
//
export const DAILY_CLOSE = 'daily-close';

//
// the housing market and national consumer rates (#344): one row each, which
// opens into its feeds -- see stream-feeds.js. The performance and datalake
// apis both answer to these ids as they are
//
export const HOUSING = 'housing';
export const RATES = 'rates';

//
// in the order the /stream and /data listings draw them: section by section, as
// /stream's headings group them (#346) -- see stream-sections.js. /data lists
// only the streams with a dataset -- see DATASETS in api-url.js
//
export const STREAMS = [
    STOCK_MARKET, STOCK_TICKERS, DAILY_CLOSE, STOCK_SPLIT, SEC, SEC_COMPANYFACTS, BLS, HOUSING, RATES,
    US_NATIONAL_WEATHER
];

//
// every name a stream has gone by, with its case and its hyphens taken off, and
// the id it names. Taking the hyphens off is what lets one entry answer for an
// id and for the name it replaced -- 'stock-market' and 'stockmarket' are one
// key here.
//
// Note: 'stocksplit' is here as well as 'stockmarketstocksplit'. The trigger
//       page matched on it, and a url carrying it is a url someone could hold.
//
// Note: a Map rather than an object, so that a name such as 'constructor' finds
//       nothing rather than something on Object.prototype.
//
const NAMES = new Map([
    ['stockmarket', STOCK_MARKET],
    ['stocktickers', STOCK_TICKERS],
    ['dailyclose', DAILY_CLOSE],
    ['stockmarketstocksplit', STOCK_SPLIT],
    ['stocksplit', STOCK_SPLIT],
    ['bls', BLS],
    ['sec', SEC],
    ['seccompanyfacts', SEC_COMPANYFACTS],
    ['housing', HOUSING],
    ['rates', RATES],
    ['usnationalweather', US_NATIONAL_WEATHER],
]);

/**
 * the id a name refers to, or null when it refers to no stream.
 *
 * Takes the id itself, or any name the stream has gone by, in any casing:
 * 'StockMarket', 'stockmarket', 'StockMarketStockSplit', 'StockSplit',
 * 'USNationalWeather', 'BLS'.
 */
export function canonicalStream(name) {
    if (typeof name !== 'string') {
        return null;
    }

    return NAMES.get(name.toLowerCase().replace(/-/g, '')) || null;
}
