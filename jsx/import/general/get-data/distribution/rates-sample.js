/**
 * rates-sample.js: the consumer rates dataset's month, as the datalake api
 * answers it, for the bls loader to serve off the network (#344).
 *
 * Note: the consumer rates dataset answers in the bls dataset's shape -- a row
 *       per category and series -- so it is read by the bls loader and worker
 *       rather than by a copy of either. Only this sample is its own.
 *
 * Note: 'category' is the source's code and 'series' the feed. The codes are
 *       the api's values, never the page's words: the page names a source by
 *       its role -- see SOURCE_LABELS in stream-feeds.js.
 *
 * Note: a month holds only the feeds that stored rows in it, and 'count' is how
 *       many: four here, from three of the five sources.
 *
 */

const distribution = `category,series,total_records
    fed,prime_rate,20
    fdic,national_rates,11
    cfpb,apor_fixed,200
    cfpb,apor_adjustable,200
,,`;

const count = `count\n4,,`;

export default { distribution, count };
