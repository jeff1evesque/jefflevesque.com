/**
 * daily-close-sample.js: the daily closes dataset's month, as the datalake api
 * answers it, for the bls loader to serve off the network (#397).
 *
 * Note: the daily closes answer in the bls dataset's shape -- a row per category
 *       and series -- so they are read by the bls loader and worker, as the
 *       housing market is. Only this sample is their own.
 *
 * Note: 'category' is always 'close', and 'series' is the price's symbol: '$VIX'
 *       is the VIX, '$VVIX' the VVIX (#404), and '$SPX' the S&P 500. A row counts
 *       the days that price was saved, once each, so a month of 21 trading days
 *       holds 84 records.
 *
 * Note: 'count' is the trading days saved that month.
 *
 */

const distribution = `category,series,total_records
    close,EWY,21
    close,$VIX,21
    close,$VVIX,21
    close,$SPX,21
,,`;

const count = `count\n21,,`;

export default { distribution, count };
