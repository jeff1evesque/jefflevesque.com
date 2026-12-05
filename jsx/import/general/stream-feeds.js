/**
 * stream-feeds.js: the feeds a stream opens into on /stream (#344).
 *
 * A stream listed here is drawn as one row that a reader can open into a
 * sub-row per feed. Its request asks the performance api for one series per
 * feed ('Group=feed'), and each series is named '<source>/<feed>'. The row's
 * own bar is the sum of every feed, which is what the per-source answer would
 * have been, so the row and its sub-rows come from one request.
 *
 * Note: 'source' is the part of the series before the '/'. A stream whose
 *       feeds come from more than one source groups its sub-rows under a
 *       heading per source, labelled by SOURCE_LABELS. Sources are named by
 *       their role, not by who they are.
 *
 * Note: 'cadence' is how often the source posts new figures, which is not how
 *       often the feed runs: every housing feed runs once a day. The feed's
 *       run schedule is FEED_SCHEDULE in ingest-schedule.js, keyed by 'series'.
 */

import { HOUSING, RATES } from './stream-id.js';

const feed = (source, name, label, cadence) => ({
    series: `${source}/${name}`,
    source,
    feed: name,
    label,
    cadence,
});

export const STREAM_FEEDS = {
    [HOUSING]: [
        feed('housing', 'home_value', 'Home value', 'monthly'),
        feed('housing', 'home_value_forecast', 'Home value forecast', 'monthly'),
        feed('housing', 'for_sale', 'For sale', 'monthly'),
        feed('housing', 'asking_price', 'Asking price', 'monthly'),
        feed('housing', 'price_cuts', 'Price cuts', 'monthly'),
        feed('housing', 'new_listings', 'New listings', 'monthly'),
        feed('housing', 'rent', 'Rent', 'monthly'),
        feed('housing', 'sale_price', 'Sale price', 'monthly, a month behind'),
        feed('housing', 'days_to_pending', 'Days to pending', 'monthly'),
        feed('housing', 'for_sale_weekly', 'For sale, weekly', 'weekly'),
        feed('housing', 'asking_price_weekly', 'Asking price, weekly', 'weekly'),
        feed('housing', 'price_cuts_weekly', 'Price cuts, weekly', 'weekly'),
    ],
    [RATES]: [
        feed('fed', 'prime_rate', 'Prime rate', 'each business day'),
        feed('fed', 'consumer_credit_terms', 'Consumer credit terms', 'quarterly'),
        feed('fdic', 'national_rates', 'National deposit rates', 'monthly'),
        feed('cfpb', 'apor_fixed', 'Average prime offer rate, fixed', 'weekly'),
        feed('cfpb', 'apor_adjustable', 'Average prime offer rate, adjustable', 'weekly'),
        feed('fhfa', 'nmdb_rate', 'Mortgage rates', 'quarterly, about 9 months late'),
        feed('ncua', 'rates', 'Credit union rates', 'quarterly, about a year late'),
    ],
};

//
// a source's heading among its stream's sub-rows. A stream with one source
// draws no heading
//
export const SOURCE_LABELS = {
    housing: 'Housing market',
    fed: 'Central bank',
    fdic: 'Deposit insurer',
    cfpb: 'Consumer finance regulator',
    fhfa: 'Housing finance agency',
    ncua: 'Credit union regulator',
};

export function hasFeeds(stream) {
    return Object.prototype.hasOwnProperty.call(STREAM_FEEDS, stream);
}

export function streamFeeds(stream) {
    return hasFeeds(stream) ? STREAM_FEEDS[stream] : [];
}

//
// every series a stream's response holds, in the order its sub-rows draw
//
export function feedSeries(stream) {
    return streamFeeds(stream).map((f) => f.series);
}

//
// the stream's feeds grouped by source, in first-seen order:
// [{ source, label, feeds: [...] }]
//
export function feedsBySource(stream) {
    const groups = [];
    for (const f of streamFeeds(stream)) {
        let group = groups.find((g) => g.source === f.source);
        if (!group) {
            group = { source: f.source, label: SOURCE_LABELS[f.source] || f.source, feeds: [] };
            groups.push(group);
        }
        group.feeds.push(f);
    }
    return groups;
}
