/**
 * data.jsx: data article listing page
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 */

import React, { Component } from 'react';
import BeatLoader from 'react-spinners/BeatLoader';
import PuffLoader from 'react-spinners/PuffLoader';
import BarChartIcon from '@mui/icons-material/BarChart';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArticleListing from '../../general/article-listing.jsx';
import CubeChart from '../../general/cube-chart.jsx';
import CubeRows, { openedGroup } from '../../general/cube-rows.jsx';
import FigureBoxes, { shortCount } from '../../general/figure-boxes.jsx';
import distributionTree from '../../general/distribution-tree.js';
import trim from '../../general/trim-object.js';
import { default as getStockMarketDistribution } from '../../general/get-data/distribution/stock-market.js';
import { default as getUsWeatherAlertDistribution } from '../../general/get-data/distribution/us-weather-alert.js';
import { default as getBlsDistribution } from '../../general/get-data/distribution/bls.js';
import { default as getSecDistribution } from '../../general/get-data/distribution/sec.js';
import { default as getSecCompanyFactsDistribution } from '../../general/get-data/distribution/sec-companyfacts.js';
import getData from '../../general/get-data.js';
import { datalakeUrl, API_DOCS, DATASETS } from '../../general/api-url.js';
import ApiLinks from '../../general/api-links.jsx';
import { isMobile } from 'react-device-detect';
import checkValidObject from '../../validator/valid-object.js';
import checkValidString from '../../validator/valid-string.js';
import checkValidInt from '../../validator/valid-int.js';
import checkValidArray from '../../validator/valid-array.js';
import is_local from '../../../is_local.js';
import WorkerBuilder from '../../worker/web-worker.js';
import { default as workerStockMarket } from '../../worker/data/distribution/stock-market.js';
import { default as workerUSWeatherAlert } from '../../worker/data/distribution/us-weather-alert.js';
import { default as workerBls } from '../../worker/data/distribution/bls.js';
import { default as workerSec } from '../../worker/data/distribution/sec.js';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../../formatter/boundary-error.jsx';
import streamName, { streamCoverage } from '../../general/stream-name.js';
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
} from '../../general/stream-id.js';
import { STREAM_FEEDS, SOURCE_LABELS } from '../../general/stream-feeds.js';
import { themeColors, translucent } from '../../general/colors.js';
import { readChart, writeChart, readOrder, writeOrder } from '../../general/listing-preference.js';
import { readLayout, writeLayout } from '../../general/layout-preference.js';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import chartHeight from '../../general/chart-height.js';
import scrollMargin from '../../general/scroll-margin.js';

//
// the streams this page lists: those with a datalake dataset, in the order
// /stream lists them. All ten have one since the S&P 500 Tickers' (#400) --
// see DATASETS in api-url.js
//
const DATA_STREAMS = STREAMS.filter((stream) => Boolean(DATASETS[stream]));

{/*

    whether a stream's datalake table carries an rdf column, so the listing can
    say which sources are queryable as a graph rather than only as rows.

    source of truth is the stored rows, NOT the catalog: bls writes a 'triples'
    column that its table definition does not expose, so reading the catalog
    alone reports it as absent.

        the stock market's quotes               rdf_turtle
        the weather alerts                      rdf_turtle
        the sec filings                         triples
        the sec company facts' daily snapshot   rdf_turtle
        the bls feeds, as scraped               triples   (not in the catalog)
        the stock splits                        (none -- processed, never scraped)

    the housing market and consumer rates (#344) carry one too: every stored
    row of both holds a Turtle value, checked by reading them (#346). the daily
    closes carry none (#397), and nor do the S&P 500 Tickers (#400)

    kept as a constant because it is a property of the stored data, not of the
    query the api runs, so nothing in the response reports it

*/}
const RDF_ENABLED = {
    [STOCK_MARKET]: true,
    [STOCK_TICKERS]: false,
    [DAILY_CLOSE]: false,
    [STOCK_SPLIT]: false,
    [BLS]: true,
    [SEC]: true,
    [SEC_COMPANYFACTS]: true,
    [HOUSING]: true,
    [RATES]: true,
    [US_NATIONAL_WEATHER]: true
};

function rdf_enabled(stream) {
    return RDF_ENABLED[stream] === true;
}

{/*

    how many months to step back when bls is selected.

    the date defaults to today, which is right for stock-market -- that data
    exists today. bls is the opposite: a reading is published the period AFTER
    the one it measures, so no bls row is ever labeled with the current month.
    the 12 aug 2026 cpi release carries JULY numbers, 4 aug jolts carries JUNE.
    landing on today therefore lands on the one month guaranteed to be empty,
    and the page reads 'Records 0' against a table holding 345,467 rows.

    the lag is not uniform across the ten feeds, so this offset is a compromise
    rather than a rule. measured against the stored 2026 rows:

        offset 1 (july)   4 of 10 feeds,  3,619 rows   cpi empsit ppi realer
        offset 2 (june)   8 of 10 feeds, 11,882 rows   + jolts laus metro ximpim

    every one of those is a MONTHLY series -- the difference is how long after
    the month ends bls publishes it. cpi and ppi take about two weeks, so the
    august release covers july. jolts/laus/metro/ximpim take about five, so
    their august release covers JUNE. eci and wkyeng are quarterly and only
    land in jan/apr/jul/oct.

    2 is chosen for the eight, not the four. no single month carries all ten
    outside a quarter start.

*/}
export const BLS_PUBLICATION_LAG_MONTHS = 2;

{/*

    what the listing says about that lag.

    deliberately NOT a rendering of BLS_PUBLICATION_LAG_MONTHS. that 2 is the
    landing offset, chosen above for the eight feeds rather than the four, so
    printing it would read '2 months' directly beneath a comment that just
    measured cpi and ppi at one. the range is the honest description of the
    spread, which makes these two separate facts that happen to be adjacent

*/}
export const BLS_PUBLICATION_LAG_LABEL = '1-2 months';

{/*

    the publication lag a stream carries, for the listing detail.

    only bls qualifies: it is the one feed whose current month is always empty,
    so its row would otherwise read 'Records 0' with nothing to say the month is
    unpublished rather than the stream unpopulated. a stream absent from this map
    renders no 'Lag' row rather than an empty one -- renderDetail prunes null,
    which is the same mechanism that keeps 'Coverage' on three of the nine rows

*/}
const STREAM_LAG = {
    [BLS]: BLS_PUBLICATION_LAG_LABEL
};

function stream_lag(stream) {
    return STREAM_LAG[stream] || null;
}

{/*

    the date bls should land on when it is selected, or null to leave the
    current selection alone.

    only shifts FROM the current month, which makes it idempotent: clicking bls
    twice must not walk two months back, and a month the reader chose
    deliberately is theirs. so this moves the landing point without overriding
    the date filter -- picking august by hand still shows august, and still
    reports 0, because no bls row is labeled august.

    exported and pure so the rule can be tested without driving the component:
    the arithmetic has to go through a Date rather than subtracting from the
    month number, or december underflows into month -1 of the same year.

*/}
export function blsLandingDate(selected, now, lag = BLS_PUBLICATION_LAG_MONTHS) {
    if (!(selected instanceof Date) || !(now instanceof Date)) {
        return null;
    }

    const on_current_month = selected.getMonth() === now.getMonth()
        && selected.getFullYear() === now.getFullYear();

    if (!on_current_month) {
        return null;
    }

    const shifted = new Date(selected.getTime());
    shifted.setMonth(shifted.getMonth() - lag);

    return shifted;
}


{/*

    how long the loader takes to fade once the query resolves. the element stays
    mounted and animates its opacity, so the dots ease out as the chart arrives
    rather than being unmounted mid-frame

*/}
const LOADER_FADE_MS = 450;


{/*

    the listing's columns: each dataset's fields, as the table lays them out --
    see listing-table.jsx. Its counts sort; what it is and where it is stored
    only name it.

*/}
const LISTING_COLUMNS = [
    { key: 'Type', pill: true },
    { key: 'Coverage' },
    { key: 'Lag' },
    { key: 'Records', numeric: true, sortable: true },
    { key: 'Partitions', numeric: true, sortable: true },
    { key: 'RDF', on: 'Available' },
];


{/*

    what the charts call a stream's groups, what each group holds, and what it
    counts, singular and plural: 'Show 4 more sectors', '19 industries',
    '3,125,430 records'. A stream missing from this map is named by its aggregate
    key, so a new stream still draws with a name rather than with none

*/}
const DISTRIBUTION_NAMES = {
    [STOCK_MARKET]: { group: ['sector', 'sectors'], member: ['industry', 'industries'], unit: ['record', 'records'] },
    [STOCK_TICKERS]: { group: ['sector', 'sectors'], member: ['industry', 'industries'], unit: ['record', 'records'] },
    //
    // the daily closes are charted a bar per price, a cube for each day it was
    // saved (#397)
    //
    [DAILY_CLOSE]: { group: ['price', 'prices'], member: ['category', 'categories'], unit: ['record', 'records'] },
    [STOCK_SPLIT]: { group: ['day', 'days'], member: ['ticker', 'tickers'], unit: ['split', 'splits'] },
    [BLS]: { group: ['series', 'series'], member: ['category', 'categories'], unit: ['record', 'records'] },
    [SEC]: { group: ['form', 'forms'], member: ['category', 'categories'], unit: ['filing', 'filings'] },
    [SEC_COMPANYFACTS]: { group: ['form', 'forms'], member: ['status', 'statuses'], unit: ['fact', 'facts'] },
    //
    // the housing market is charted a bar per feed, each its one source's, and
    // the consumer rates a bar per source, stacked by its feeds (#344)
    //
    [HOUSING]: { group: ['feed', 'feeds'], member: ['source', 'sources'], unit: ['record', 'records'] },
    [RATES]: { group: ['source', 'sources'], member: ['feed', 'feeds'], unit: ['record', 'records'] },
    [US_NATIONAL_WEATHER]: {
        group: ['severity', 'severities'],
        member: ['event type', 'event types'],
        unit: ['event', 'events'],
    },
};

export function distributionNames(stream, aggregate_key) {
    if (DISTRIBUTION_NAMES[stream]) {
        return DISTRIBUTION_NAMES[stream];
    }

    const group = checkValidString(aggregate_key) ? aggregate_key : 'group';

    return { group: [group, `${group}s`], member: ['member', 'members'], unit: ['record', 'records'] };
}


{/*

    the members a stream's charts keep in one place and one color in every group
    -- see distribution-tree.js. The company facts' statuses: a number filed for
    the first time, filed again with the same value, and filed again with
    another (#211). A stream absent from this map colors its members by size

*/}
const MEMBER_ORDER = {
    [SEC_COMPANYFACTS]: ['new', 'repeated', 'changed'],
    //
    // and the consumer rates' feeds, in the order /stream lists them, so a feed
    // wears one color in its source's bar whichever month it is, and a phone's
    // legend names each once (#344). Seven feeds, within the chart's eight colors
    //
    [RATES]: STREAM_FEEDS[RATES].map((each) => each.feed),
};

{/*

    and the names the charts give members, where the api's are not the page's:
    the company facts' statuses, which the api writes in lower case, beside
    forms, sectors and severities named with a capital (#230). Their order and
    colors still go by the api's

*/}
const MEMBER_NAMES = {
    [SEC_COMPANYFACTS]: { new: 'New', repeated: 'Repeated', changed: 'Changed' },
    //
    // the housing market's one source and the consumer rates' feeds, which the
    // api names by code: 'housing', 'prime_rate'. The page names them as
    // /stream does -- see stream-feeds.js (#344)
    //
    [HOUSING]: { housing: SOURCE_LABELS.housing },
    [RATES]: Object.fromEntries(STREAM_FEEDS[RATES].map((each) => [each.feed, each.label])),
    //
    // and the daily closes' one category (#397)
    //
    [DAILY_CLOSE]: { close: 'Closing price' },
};


{/*

    and the names the charts give groups, where the api's are codes rather than
    words (#344): the housing market's bars are its feeds, 'home_value' read
    'Home value', and the consumer rates' its sources, named by their role,
    'fed' read 'Central bank' -- see SOURCE_LABELS in stream-feeds.js. A group
    takes its name, and its key, the bar's and an address's '?group=', from the
    rows, so the rows are named before the tree is built from them -- see
    namedGroups. A stream absent from this map keeps the api's names

*/}
const GROUP_NAMES = {
    [HOUSING]: Object.fromEntries(STREAM_FEEDS[HOUSING].map((each) => [each.feed, each.label])),
    [RATES]: Object.fromEntries(
        Array.from(new Set(STREAM_FEEDS[RATES].map((each) => each.source)))
            .map((source) => [source, SOURCE_LABELS[source] || source])
    ),
    //
    // the daily closes' bars are their prices, and the api names the indexes by
    // symbol. EWY is its own name, and so is any symbol not named here (#397, #404)
    //
    [DAILY_CLOSE]: { $VIX: 'VIX', $VVIX: 'VVIX', $SPX: 'S&P 500' },
};

{/*

    `rows` with each row's `key` named as `names` names it: a copy of each row
    the names hold, and the rest as they came. Looked up as the names' own, so
    a group named 'constructor' is not named by the object's

*/}
export function namedGroups(rows, key, names) {
    if (!Array.isArray(rows) || !names) {
        return rows;
    }

    return rows.map((row) => (
        row && typeof row === 'object' && Object.prototype.hasOwnProperty.call(names, row[key])
            ? { ...row, [key]: names[row[key]] }
            : row
    ));
}


{/*

    thousands separators for the listing counts: a record count runs to eight
    digits, and a bare run of numerals is read digit by digit rather than at a
    glance.

    Note: the counts sit at 'n/a' until the query resolves, so anything that is
          not a finite number passes through untouched rather than rendering as
          'NaN'. the empty string and null are excluded explicitly because
          Number() coerces both to 0

*/}
function format_count(value) {
    if (value === null || value === undefined || value === '') {
        return value;
    }

    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric.toLocaleString() : value;
}


{/*

    a word as a figure's name starts it: 'Filings', 'Severities'

*/}
function capitalized(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
}


{/*

    the 'Records' value, qualified when a zero is the publication lag rather than
    an empty stream.

    bls is the case. the 'Lag' row above already states the reason, but it sits
    BESIDE the number rather than on it: 'Lag 1-2 months' and 'Records 0' are two
    facts the reader has to join, and 'RDF Available' further along the same row
    reads as a live capability, which invites taking the 0 as the stream itself
    being empty. attaching the qualifier to the number it qualifies closes that.

    deliberately NOT applied to 'Partitions', which is zero for the same reason
    at the same time: saying it twice in one row reads as two findings rather
    than one, and the count that matters is the one the chart is drawn from.

    two gates, and both are load-bearing:

        the stream declares a lag     only bls does. a lag is the only thing that
                                      makes a published month look unpublished,
                                      so a stream without one has no excuse to
                                      offer for a zero

        the month is inside it        a zero for march 2024 is not 'unpublished',
                                      it is ABSENT -- a genuine hole in the
                                      datalake -- and the qualifier would excuse
                                      it. the window runs 0..lag: the current
                                      month is the always-empty one, and the
                                      picker's maxDate keeps the reader from
                                      selecting past it

    everything else falls through to format_count untouched, 'n/a' and the empty
    string from a failed query included. neither is zero, and a stream that
    reported nothing must not claim it measured nothing

*/}
export function recordsLabel(stream, value, selected, now, lag = BLS_PUBLICATION_LAG_MONTHS) {
    const formatted = format_count(value);

    if (!stream_lag(stream) || !(selected instanceof Date) || !(now instanceof Date)) {
        return formatted;
    }

    if (value === null || value === undefined || value === '' || Number(value) !== 0) {
        return formatted;
    }

    {/*

        the year term carries the difference across january rather than
        subtracting the month numbers, which underflows: january 2027 against
        november 2026 is 1 - 11 = -10 by month number alone, and 2 by this

    */}
    const months_behind = (now.getFullYear() - selected.getFullYear()) * 12
        + (now.getMonth() - selected.getMonth());

    return months_behind <= lag ? `${formatted} (unpublished)` : formatted;
}


{/*

    the dataset an address names ('?item=sec'), or null: when it names none, or
    names one that is not a dataset (#165). Every screen charts it, and a phone
    shows it on its own, in place of the listing (#235). As /stream's
    linkedItem reads its own

*/}
export function linkedDataset(search) {
    const asked = new URLSearchParams(search).get('item');

    return DATA_STREAMS.includes(asked) ? asked : null;
}


{/*

    the group an address names open ('?item=stock-split&group=Day+1'), or null
    where it names none: a phone's row, open in place of a dataset's groups
    (#232), and a wide screen's bar, its list open under the chart (#235).
    Whether the month holds it, and whether it opens, is the chart's to say --
    see openedGroup in cube-rows.jsx, and openedBar in cube-chart.jsx

*/}
export function linkedGroup(search) {
    const asked = new URLSearchParams(search).get('group');

    return asked ? asked : null;
}


{/*

    the month an address names ('?month=2026-09'), as its first day, where it
    is one the month menu offers, `first`'s to `last`'s; null where the address
    names none, or names a month in any other form, or one the menu does not
    offer (#235)

*/}
export function linkedMonth(search, first, last) {
    const asked = new URLSearchParams(search).get('month');

    return monthsBetween(first, last).find((month) => keyOf(month) === asked) || null;
}


{/*

    the month the address names for the month on screen, '2026-09', or null
    for none (#235). None on `own`, the month the page opens on by itself,
    which a link leaves out as /stream's leaves out a window ending now. Bls
    charted names its month on any month, since a link naming none opens bls a
    step back off this one -- see blsLandingDate

*/}
export function addressMonth(yyyy, mm, own, stream) {
    const shown = monthKey(yyyy, mm);

    return shown === own && stream !== BLS ? null : shown;
}


{/*

    the names this page writes in its address, in the order it writes them
    (#235)

*/}
const ADDRESS_NAMES = ['item', 'month', 'group'];


{/*

    the address with the page's `names` in it: each set, in one order after
    everything else the address carries, which is kept, or taken out where it
    is null. PUSHED where the change is a step of its own, a phone opening a
    dataset or a group or going back from one, so the back button -- or a
    phone's back gesture -- returns to where the reader was. Put in place of the
    address otherwise: a new month, and anything on a wide screen, where nothing
    opens in place of anything else, so Back leaves the page, as it leaves
    /stream after a new window (#235). An address that already says it is left
    as it is

*/}
function writeAddress(names, replace) {
    const params = new URLSearchParams(window.location.search);

    ADDRESS_NAMES.forEach((name) => params.delete(name));
    ADDRESS_NAMES.forEach((name) => {
        if (names[name]) {
            params.set(name, names[name]);
        }
    });

    const search = params.toString();
    const address = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;

    if (address === `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        return;
    }

    if (replace) {
        window.history.replaceState(window.history.state, '', address);
    } else {
        window.history.pushState(window.history.state, '', address);
    }
}


{/*

    a month as the page keys it, '2026-09', from a year and a month as state
    holds them: the month a number, or the two digits the constructor pads it to

*/}
export function monthKey(yyyy, mm) {
    return `${Number(yyyy)}-${String(Number(mm)).padStart(2, '0')}`;
}


{/*

    a date's month as the page keys it, '2026-09'

*/}
function keyOf(date) {
    return monthKey(date.getFullYear(), date.getMonth() + 1);
}


{/*

    every month from `first`'s to `last`'s, newest first, each as its first
    day: the months the month menu offers

*/}
export function monthsBetween(first, last) {
    const months = [];
    const at = new Date(last.getFullYear(), last.getMonth(), 1);
    const stop = new Date(first.getFullYear(), first.getMonth(), 1);

    while (at >= stop) {
        months.push(new Date(at.getTime()));
        at.setMonth(at.getMonth() - 1);
    }

    return months;
}


{/*

    a month as the month menu names it, 'September 2026'

*/}
function monthName(date) {
    return `${getData('list-months')[date.getMonth()]} ${date.getFullYear()}`;
}


{/*

    where this page keeps how its chart is arranged -- see
    layout-preference.js. Only a wide screen draws the bars of cubes, so only
    it has the names to fold (#167)

*/}
const LAYOUT = ['data', 'wide'];

{/*

    and where it keeps how a phone's rows of cubes are arranged: whether the
    stock splits' legend is folded away over them (#192), and the company
    facts' (#230)

*/}
const PHONE_LAYOUT = ['data', 'phone'];


class DataLayout extends Component {
    //
    // the page's theme, which the charts' colors are drawn for, and the loading
    // chip's green is drawn in. See theme-mode.jsx.
    //
    static contextType = ThemeModeContext;

    constructor() {
        super();

        const now = new Date();
        const today = new Date(now.toLocaleString('en-US', {timeZone: 'America/New_York'}));
        const day_of_week = today.getDay();

        {/*

            Note: 6 = Saturday, 0 = Sunday. The stock-split feed produces its
                  listing Monday to Friday, holidays included

        */}

        {/*

            step the date itself back off the weekend, rather than subtracting
            from the day number. the day number alone underflows its month --
            saturday the 1st gave '00' and sunday the 1st gave '-1', naming a
            partition that cannot exist, and leaving month and year on the new
            month with no way to fall back into the old one. shifting the Date
            carries all three parts over the boundary together

        */}

        const selected = new Date(today.getTime());

        if (day_of_week === 6) {
            selected.setDate(selected.getDate() - 1);
        } else if (day_of_week === 0) {
            selected.setDate(selected.getDate() - 2);
        }

        {/*

            the stream the page opens on: the one this reader last charted here,
            and otherwise the first -- see listing-preference.js. bls opens a step
            back off the current month, as choosing it from the listing does, since
            its current month never holds a row -- see blsLandingDate.

        */}
        //
        // a dataset the address names charts ahead of the remembered one, and
        // on a phone opens on its own -- see linkedDataset (#165). On a wide
        // screen too, so a phone's link opens the same dataset there (#235)
        //
        const linked = linkedDataset(window.location.search);
        const opening = linked || readChart('data', DATA_STREAMS) || STOCK_MARKET;

        //
        // and a group of it the address names opens once its month comes, where
        // the month holds it (#232) -- see linkedGroup
        //
        const linked_group = linked ? linkedGroup(window.location.search) : null;

        //
        // the first month the month menu offers, January three years back
        //
        const first = new Date(new Date(selected.getFullYear() - 3, 0, 1).toLocaleString('en-US', {timeZone: 'America/New_York'}));

        //
        // and a month the address names, which the page opens on, bls's step
        // or not: a link opens the month it names (#235) -- see linkedMonth
        //
        const linked_month = linkedMonth(window.location.search, first, today);
        const landing = opening === BLS ? blsLandingDate(today, today) : null;
        const opened = linked_month || landing || selected;

        const dd = String(opened.getDate()).padStart(2, '0');
        const mm = String(opened.getMonth() + 1).padStart(2, '0'); // january is 0
        const yyyy = opened.getFullYear();
        {/*

            each stream by its id, which is also its name everywhere on this
            page: the listing's names and links, and the per-stream state keys.
            See stream-id.js. The page used to name each stream twice -- a
            capitalized name for the listing, lower-cased for everything else.

        */}
        const streams = DATA_STREAMS;

        let list_article = [];
        streams.forEach((stream) => {
            const loader = <PuffLoader color='#228B22' size={isMobile ? 2 : 3} speedMultiplier='0.5' />;

            list_article.push({
                'name': stream,
                'link': `?item=${stream}`,
                'detail': {
                    'Type': 'Hive',
                    /*

                        the two stock streams are adjacent and differ only in
                        universe, which the titles no longer carry: state it
                        rather than leaving 'SP500' next to 'Stock Splits' to
                        imply the splits are index members. they are not

                    */
                    ...(streamCoverage(stream) ? { 'Coverage': streamCoverage(stream) } : {}),
                    /*

                        before 'Records' rather than after: bls carries no row
                        for the current month, so the count this lands on is
                        always 0. the qualifier has to be met on the way to that
                        number, not after it has already registered as an empty
                        stream

                    */
                    ...(stream_lag(stream) ? { 'Lag': stream_lag(stream) } : {}),
                    'Records': 'n/a',
                    'Partitions': 'n/a',
                    'RDF': rdf_enabled(stream) ? 'Available' : 'None'
                },
                'loader': loader,
                'control_tray': this.getControlTray(stream)
            });
        });

        this.updateStreamListing = this.updateStreamListing.bind(this);
        this.listing = this.listing.bind(this);
        this.phoneHeader = this.phoneHeader.bind(this);
        this.callbackGetData = this.callbackGetData.bind(this);
        this.downloadData = this.downloadData.bind(this);

        this.getControlTray = this.getControlTray.bind(this);
        this.reset_stream = this.reset_stream.bind(this);
        this.updateChartHeight = this.updateChartHeight.bind(this);
        this.reorderListing = this.reorderListing.bind(this);
        this.keepNames = this.keepNames.bind(this);
        this.keepRowsSort = this.keepRowsSort.bind(this);
        this.keepFold = this.keepFold.bind(this);
        this.treeFor = this.treeFor.bind(this);
        this.figures = this.figures.bind(this);
        this.chart = this.chart.bind(this);
        this.openDataset = this.openDataset.bind(this);
        this.showListing = this.showListing.bind(this);
        this.openGroup = this.openGroup.bind(this);
        this.onAddress = this.onAddress.bind(this);
        this.pickMonth = this.pickMonth.bind(this);
        this.monthControl = this.monthControl.bind(this);
        this.apiLinks = this.apiLinks.bind(this);

        //
        // the page, which a dataset opened on a phone scrolls back to the top of
        //
        this.page = React.createRef();

        //
        // the tree each stream's chart was last drawn from, with the rows, key and
        // theme it was built for -- see treeFor
        //
        this.trees = {};

        //
        // the latest request made for each stream's month -- see downloadData
        //
        this.requests = {};

        //
        // whether the change being made is a step of its own in the address,
        // which the back button steps back over, rather than one put in its
        // place -- see componentDidUpdate (#235)
        //
        this.step = false;

        this.state = {
            local: is_local,
            promise_data_distribution: false,
            'promise_get_data_stock-market': false,
            'promise_get_data_stock-tickers': false,
            'promise_get_data_daily-close': false,
            'promise_get_data_stock-split': false,
            promise_get_data_bls: false,
            promise_get_data_sec: false,
            'promise_get_data_sec-companyfacts': false,
            promise_get_data_housing: false,
            promise_get_data_rates: false,
            'promise_get_data_us-national-weather': false,
            //
            // whether each stream's partitions have come in for the month it
            // was last asked for. They come apart from its records, so a phone's
            // Partitions box waits for its own -- see figures (#230)
            //
            ...Object.fromEntries(DATA_STREAMS.map((stream) => [`promise_partitions_${stream}`, false])),
            promise_list_ticker_complete: false,
            item: 'n/a',
            ticker: 'n/a',
            tickers: null,
            aggregate_key: 'n/a',
            date: `${mm}/${dd}/${yyyy}`,
            start_date: today,
            dd: dd,
            mm: mm,
            yyyy: yyyy,
            now: today,
            //
            // Note: from the year it is, not the year the page opens on, which bls
            //       can step back into the last one -- see `landing` above.
            //
            min_date: first,
            selected_date: linked_month || landing || today,
            //
            // the month the page opens on by itself: this one, or the last on a
            // weekend that starts a month. A link leaves it out of the address
            // -- see addressMonth (#235)
            //
            own_month: keyOf(selected),
            //
            // whether the month on screen is bls's step back off the latest
            // month -- from opening on bls, or choosing it -- rather than one
            // the reader picked. Only bls is lagged: charting another dataset
            // while it is goes back to the latest month (#198). A link naming
            // the month bls steps to is that step, so the page goes on as the
            // one it was copied from would (#235)
            //
            bls_stepped: Boolean(landing) && (!linked_month || keyOf(linked_month) === keyOf(landing)),
            streams: streams,
            selected_stream: opening,
            //
            // the order this reader dragged the listing into, or null for the
            // page's own -- see listing-preference.js
            //
            listing_order: readOrder('data', DATA_STREAMS),
            //
            // whether the chart's group names are shown under it (#167): folded
            // into a green bar unless this browser kept them shown
            //
            names_shown: readLayout(...LAYOUT).fold.names === false,
            //
            // the order a phone's rows were put in from their titles, by
            // dataset, for the rest of the visit: the next month opens sorted
            // the same way, and another dataset in its own order (#192)
            //
            rows_sort: {},
            //
            // which of a phone's legends over the rows are folded away, by name:
            // the stock splits' sectors (#192) and the company facts' statuses
            // (#230). Each is shown unless this browser folded it away
            //
            folds: readLayout(...PHONE_LAYOUT).fold,
            list_article: list_article,
            //
            // each stream's datalake dataset, which is its own name for the data
            // -- see DATASETS
            //
            data_map: Object.fromEntries(DATA_STREAMS.map((stream) => [stream, [DATASETS[stream]]])),
            'records_stock-market': 'n/a',
            'records_stock-tickers': 'n/a',
            'records_daily-close': 'n/a',
            'records_stock-split': 'n/a',
            records_bls: 'n/a',
            records_sec: 'n/a',
            'records_sec-companyfacts': 'n/a',
            records_housing: 'n/a',
            records_rates: 'n/a',
            'records_us-national-weather': 'n/a',
            'partitions_stock-market': 'n/a',
            'partitions_stock-tickers': 'n/a',
            'partitions_daily-close': 'n/a',
            'partitions_stock-split': 'n/a',
            partitions_bls: 'n/a',
            partitions_sec: 'n/a',
            'partitions_sec-companyfacts': 'n/a',
            partitions_housing: 'n/a',
            partitions_rates: 'n/a',
            'partitions_us-national-weather': 'n/a',
            'data_distribution_stock-market': [],
            'data_distribution_stock-tickers': [],
            'data_distribution_daily-close': [],
            'data_distribution_stock-split': [],
            data_distribution_bls: [],
            data_distribution_sec: [],
            'data_distribution_sec-companyfacts': [],
            data_distribution_housing: [],
            data_distribution_rates: [],
            'data_distribution_us-national-weather': [],
            listing_graphic_title: opening,
            //
            // the dataset a phone shows on its own, in place of the listing, or
            // null while it shows the listing -- see openDataset (#165)
            //
            opened: isMobile ? linked : null,
            //
            // the group of it open, by its key, or null -- see openGroup: a
            // phone's, in place of its groups (#232), and a wide screen's bar,
            // its list under the chart (#235)
            //
            open_group: linked_group,
            artifact_link: 'https://www.jefflevesque.com/artifact',
            chart_height: chartHeight()
        }
    }

    componentDidMount() {
        this.state.streams.forEach((stream) => {
            this.downloadData(stream);
        });

        window.addEventListener('resize', this.updateChartHeight);

        //
        // a phone follows the address, which holds the dataset it shows on its
        // own; this page's own path, so the back button landing on another
        // page's address is left to that page -- see onAddress. A wide screen
        // writes its address only in place, so it has no steps to follow (#235)
        //
        if (isMobile) {
            this.path = window.location.pathname;
            window.addEventListener('popstate', this.onAddress);
        }
    }

    //
    // the address, as what it names changes (#235): put in place of the
    // address, or a step of its own where the change was one -- see `step`.
    // Nothing is written until the reader changes something, so a page opened
    // on '/data' keeps that address, as /stream's does
    //
    componentDidUpdate(prevProps, prevState) {
        const was = this.address(prevState);
        const names = this.address();
        const step = this.step;

        this.step = false;

        if (ADDRESS_NAMES.some((name) => was[name] !== names[name])) {
            writeAddress(names, !step);
        }
    }

    componentWillUnmount() {
        window.removeEventListener('resize', this.updateChartHeight);
        window.removeEventListener('popstate', this.onAddress);
    }

    //
    // the page's names in its address, for what `state` shows -- see
    // writeAddress (#235): the dataset charted, or on a phone the one open on
    // its own; the month, where a link has to name it -- see addressMonth; and
    // the group open
    //
    address(state = this.state) {
        return {
            item: isMobile ? state.opened : state.selected_stream,
            month: addressMonth(state.yyyy, state.mm, state.own_month, state.selected_stream),
            group: state.open_group,
        };
    }

    //
    // chart `stream`: the dataset the chart, the header and the api icons are
    // for, downloaded again for the month on screen
    //
    chart(stream) {
        {/*

            selecting bls steps the date back off the current month, which never
            holds bls data -- see BLS_PUBLICATION_LAG_MONTHS.

            only from the CURRENT month, so the step is idempotent: clicking bls
            twice must not walk two months back, and a month the reader chose
            deliberately is left alone. that also means the date picker keeps
            working normally for bls -- this moves the landing point, it does not
            override the filter

        */}
        const shifted = stream === BLS
            ? blsLandingDate(this.state.selected_date, this.state.now)
            : null;

        {/*

            and only bls is lagged: another dataset charted while the month on
            screen is bls's step goes back to the latest month. A month the
            reader picked by hand stays, whichever dataset is charted (#198)

        */}
        const restored = stream !== BLS && this.state.bls_stepped ? this.state.now : null;
        const month = shifted || restored;

        this.setState({
            selected_stream: stream,
            // keep the mobile chart header in sync with the selected
            // stream (was stuck on the default, the S&P 500)
            listing_graphic_title: stream,
            //
            // a group of another dataset is none of this one's (#232)
            //
            open_group: null,
            [`promise_get_data_${stream}`]: false,
            ...(month ? {
                selected_date: month,
                dd: String(month.getDate()).padStart(2, '0'),
                mm: month.getMonth() + 1,
                yyyy: month.getFullYear(),
                bls_stepped: Boolean(shifted)
            } : {})
        }, () => {
            this.updateStreamListing();
            this.reset_stream(stream);

            {/*

                a change of month, by bls's step or back again, downloads every
                dataset, as the month control does, so every row of the listing
                counts the month on screen. Downloading only the charted one
                left the other rows on the latest month's counts (#198)

            */}
            if (month) {
                this.state.streams.forEach((each) => {
                    this.downloadData(each);
                });
            } else {
                this.downloadData(stream);
            }
        });
    }

    //
    // on a phone, `stream` on its own, in place of the listing: pushed into the
    // address, so Back returns to the listing, and scrolled to its top, since
    // its graph icon may sit far down the listing (#165). Only the listing has
    // the icons, so no dataset is open yet. The top is out of sight above the
    // screen, or under the phone's pinned header, whose height the page's
    // scroll margin holds (#177).
    //
    // Note: scrollIntoView is guarded, since jsdom has none
    //
    openDataset(stream) {
        this.step = true;

        this.setState({ opened: stream, open_group: null }, () => {
            const page = this.page.current;

            if (page && typeof page.scrollIntoView === 'function' && page.getBoundingClientRect().top < scrollMargin(page)) {
                page.scrollIntoView({ block: 'start' });
            }
        });
    }

    //
    // the listing again, from the bar over a dataset shown on its own (#165)
    //
    showListing() {
        this.step = true;
        this.setState({ opened: null, open_group: null });
    }

    //
    // a group of the dataset opened in place of its groups, from its row, or
    // the groups again, from the green bar or the group's × -- by its key, or
    // null -- as a step in the address, so Back closes it as the bar does
    // (#232). A wide screen's bar opens its list under the chart, in place of
    // nothing, so its address is put in place rather than stepped (#235)
    //
    openGroup(group) {
        if (group === this.state.open_group) {
            return;
        }

        this.step = isMobile;
        this.setState({ open_group: group });
    }

    //
    // the back or forward button, landing on another of this page's addresses:
    // a phone shows the dataset it names on its own, charting it where it is not
    // the one charted, or the listing where it names none, and the group of it
    // the address names open (#232). An address on another page is that page's
    // to draw. Only a phone listens (#165)
    //
    // Note: the month on screen stays. A month is no step in the address, so
    //       the one an address Back lands on names is only the month it was
    //       left on, and the address is written again with the month on
    //       screen, so it says what the page shows (#235)
    //
    onAddress() {
        if (window.location.pathname !== this.path) {
            return;
        }

        const opened = linkedDataset(window.location.search);

        if (opened && opened !== this.state.selected_stream) {
            this.chart(opened);
        }

        this.setState(
            { opened: opened, open_group: opened ? linkedGroup(window.location.search) : null },
            () => writeAddress(this.address(), true)
        );
    }

    //
    // the reader's new order of the listing, kept for their next visit; null puts
    // the page's own order back
    //
    reorderListing(order) {
        this.setState({ listing_order: order });
        writeOrder('data', order);
    }

    //
    // the chart's names shown or folded, kept for this browser's next visit,
    // and for the chart drawn again for another dataset or month (#167)
    //
    keepNames(shown) {
        this.setState({ names_shown: shown });
        writeLayout(...LAYOUT, { fold: { names: !shown } });
    }

    //
    // a phone's rows sorted from their titles, or put back in their own order,
    // kept for the dataset while the reader steps from month to month (#192)
    //
    keepRowsSort(stream, sort) {
        this.setState((state) => ({ rows_sort: { ...state.rows_sort, [stream]: sort } }));
    }

    //
    // a phone's legend folded away or shown again, by name, kept for this
    // browser's next visit with the other legend's, as a wide screen keeps its
    // names (#192, #230). Every fold is written together, since a write takes
    // the place of the one before
    //
    keepFold(name, folded) {
        const folds = { ...this.state.folds, [name]: folded };

        this.setState({ folds: folds });
        writeLayout(...PHONE_LAYOUT, { fold: folds });
    }

    //
    // the chart height follows the viewport, so it has to be recomputed rather
    // than read once: a fixed pixel height handed to recharts does not react to
    // a resize the way its own 'aspect' would
    //
    updateChartHeight() {
        const height = chartHeight();

        if (height !== this.state.chart_height) {
            this.setState({ chart_height: height });
        }
    }

    reset_stream(selected_stream=null) {
        const stream = selected_stream || this.state.selected_stream;

        this.setState({
            [`chart_data_${stream}`]: [],
            [`records_${stream}`]: 'n/a',
            [`partitions_${stream}`]: 'n/a'
        });
    }

    updateStreamListing(s=null) {
        const streams = s ? s : this.state.streams;
        let list_article = [];

        streams.forEach((stream) => {
            const loader = ! this.state[`promise_get_data_${stream}`]
                ? <PuffLoader color='#228B22' size={isMobile ? 2 : 3} speedMultiplier='0.5' />
                : null;

            list_article.push({
                'name': stream,
                'link': `?item=${stream}`,
                'detail': {
                    'Type': 'Hive',
                    ...(streamCoverage(stream) ? { 'Coverage': streamCoverage(stream) } : {}),
                    ...(stream_lag(stream) ? { 'Lag': stream_lag(stream) } : {}),
                    'Records': recordsLabel(
                        stream,
                        this.state[`records_${stream}`],
                        this.state.selected_date,
                        this.state.now
                    ),
                    'Partitions': format_count(this.state[`partitions_${stream}`]),
                    'RDF': rdf_enabled(stream) ? 'Available' : 'None'
                },
                'loader': loader,
                'control_tray': this.getControlTray(stream)
            });
        });

        this.setState({ list_article: list_article });
    }

    getControlTray(stream) {
        const font_size = isMobile ? 'medium' : 'large';

        {/*

            Note: the listing is first built in the constructor, before there is
                  any state to read -- no chart button there is pressed yet.

        */}
        const charted = !!this.state && this.state.selected_stream === stream;

        return(
            <div className='control-tray'>
                {/*

                    a button named for what it does to which stream, so a keyboard
                    reaches it and a screen reader says it. It was a span with a
                    click handler, which did neither.

                */}
                <button
                    type='button'
                    className='border-circle-radius control-button'
                    aria-label={`Chart ${streamName(stream)}`}
                    aria-pressed={charted}
                    onClick={() => {
                        //
                        // kept, so the page opens on this chart next time -- see
                        // listing-preference.js
                        //
                        writeChart('data', stream);
                        this.chart(stream);

                        //
                        // a phone opens the dataset on its own, in place of
                        // the listing (#165)
                        //
                        if (isMobile) {
                            this.openDataset(stream);
                        }
                    }}
                >
                    <BarChartIcon
                        className='control-icon chart'
                        fontSize={font_size}
                    />
                </button>
            </div>
        );
    }

    downloadData(type) {
        //
        // this request, as the stream's latest: an answer to an earlier one --
        // a month the reader has since stepped off -- is dropped, so a slow one
        // cannot land over the month on screen
        //
        const request = (this.requests[type] || 0) + 1;
        this.requests[type] = request;
        const current = () => this.requests[type] === request;

        this.setState({
            [`promise_get_data_${type}`]: false,
            [`promise_partitions_${type}`]: false
        });

        this.state.data_map[type].forEach((dataset) => {
            if (DATA_STREAMS.includes(type)) {
                //
                // built by api-url.js, which also builds the 'This request' link
                // under the chart, so the link names this exact request
                //
                const url = datalakeUrl(dataset, this.state.yyyy, this.state.mm);

                //
                // the S&P 500 Tickers answer in the Options' columns, and are
                // read by the Options' loader and worker (#400)
                //
                if ([STOCK_MARKET, STOCK_TICKERS, STOCK_SPLIT].includes(type)) {
                    getStockMarketDistribution(
                        'data-distribution',
                        this.state.local ? null : url,
                        (item) => this.callbackGetData(item, current),
                        true,
                        type,
                        type
                    );
                } else if (type === US_NATIONAL_WEATHER) {
                    getUsWeatherAlertDistribution(
                        'data-distribution',
                        this.state.local ? null : url,
                        (item) => this.callbackGetData(item, current),
                        true,
                        type,
                        type
                    );
                } else if ([DAILY_CLOSE, BLS, HOUSING, RATES].includes(type)) {
                    //
                    // the housing market, the consumer rates (#344) and the daily
                    // closes (#397) answer in the bls dataset's shape, so its loader
                    // reads them, each served its own sample off the network
                    //
                    getBlsDistribution(
                        'data-distribution',
                        this.state.local ? null : url,
                        (item) => this.callbackGetData(item, current),
                        true,
                        type,
                        type
                    );
                } else if (type === SEC) {
                    getSecDistribution(
                        'data-distribution',
                        this.state.local ? null : url,
                        (item) => this.callbackGetData(item, current),
                        true,
                        type,
                        type
                    );
                } else if (type === SEC_COMPANYFACTS) {
                    getSecCompanyFactsDistribution(
                        'data-distribution',
                        this.state.local ? null : url,
                        (item) => this.callbackGetData(item, current),
                        true,
                        type,
                        type
                    );
                } else {
                    console.log(`Error (data-distribution): ${type} NOT valid for get-data`);
                }
            }
        });
    }

    callbackGetData(item, current = () => true) {
        if (!current()) {
            return;
        }

        if (item && checkValidObject('stream', item)) {
            if ([STOCK_MARKET, STOCK_TICKERS, STOCK_SPLIT].includes(item.stream)) {
                var worker = new WorkerBuilder(workerStockMarket);
            } else if (item.stream === US_NATIONAL_WEATHER) {
                var worker = new WorkerBuilder(workerUSWeatherAlert);
            } else if ([DAILY_CLOSE, BLS, HOUSING, RATES].includes(item.stream)) {
                //
                // and its worker charts them: housing a bar per feed, rates a
                // bar per source (#344), and the daily closes a bar per price
                // (#397)
                //
                var worker = new WorkerBuilder(workerBls);
            } else if (item.stream === SEC || item.stream === SEC_COMPANYFACTS) {
                //
                // the company facts are the filings' shape, and read alike (#211)
                //
                var worker = new WorkerBuilder(workerSec);
            } else {
                var worker = null;
            }
        } else {
            var worker = null;
        }

        if (worker) {
            worker.onerror = (err) => {
                console.log('Error (web-worker): could not process data-distribution data');
                console.log(err);
            };

            worker.onmessage = (event) => {
                if (!current()) {
                    return;
                }

                if (
                    checkValidObject('data', event)
                    && event.data
                    && checkValidObject('count', event.data)
                    && typeof event.data.count === 'number'
                    && (event.data.count % 1) === 0
                    && 'selected_stream' in event.data
                    && event.data.selected_stream
                ) {
                    const selected_stream = event.data.selected_stream;
                    this.setState({
                        [`partitions_${selected_stream}`]: event.data.count,
                        [`promise_partitions_${selected_stream}`]: true
                    }, () => {
                        this.updateStreamListing();
                    });
                }

                if (
                    checkValidObject('data', event)
                    && event.data
                    && 'selected_stream' in event.data
                    && event.data.selected_stream
                    && 'data_distribution' in event.data
                    && event.data.data_distribution
                    && 'aggregate_key' in event.data
                    && event.data.aggregate_key
                ) {
                    const selected_stream = event.data.selected_stream;
                    const aggregate_key = event.data.aggregate_key;

                    {/*

                        this.state.mm is 'getMonth() + 1', which IS the calendar month
                        and not a compensation for anything. the note that used to sit
                        here claimed the storage layout indexed months from 0, which the
                        writer contradicts: the scraper files each month under its
                        two-digit calendar number, and the catalog's months run 1 to 12,
                        so '08' is august. the datalake api counts months from 1 as well.

                        so 'downloadData' asks the datalake api for the month state.mm
                        names, and this labels that same month.

                    */}
                    {/*

                        'list-months' is indexed from 0, so what is computed here is an
                        INDEX and not a month number: 'mm - 1' names the month state.mm
                        refers to.

                        it read 'mm - 2', one month behind the partition actually
                        fetched, on the since-disproven premise above that the request
                        lagged a month. that also forced a January special case -- 'mm -
                        2' being -1 there -- which wrapped the label to December of the
                        previous year. mm is 1..12, so 'mm - 1' is 0..11: it cannot
                        leave the array, and no wrap can be needed.

                    */}
                    const month_index = parseInt(this.state.mm) - 1;
                    const yyyy = this.state.yyyy;

                    {/*

                        aggregate_key is stored per stream: on the first load every
                        stream downloads in parallel, so a single shared key would end
                        up holding whichever stream answered last, and the chart would
                        group the selected stream's rows by a column they do not have.

                        the rows are kept as the worker answered them. The chart is
                        drawn from a tree built as the page renders -- see treeFor --
                        because its colors follow the page's theme, which can change
                        with the rows already on screen

                    */}
                    this.setState({
                        [`records_${selected_stream}`]: event.data.records,
                        'Month': getData('list-months')[month_index],
                        'Year': yyyy,
                        [`aggregate_key_${selected_stream}`]: aggregate_key,
                        [`data_distribution_${selected_stream}`]: event.data.data_distribution,
                        [`promise_get_data_${selected_stream}`]: true
                    }, () => {
                        this.updateStreamListing();
                    });
                }
            };

            {/*

                web-worker cannot accept functions as postMessage arguments:

                  - https://stackoverflow.com/a/47804656

            */}

            worker.postMessage({
                item: item,
                stringifiedTrim: trim.toString(),
                stringifiedCheckValidInt: checkValidInt.toString(),
                stringifiedCheckValidObject: checkValidObject.toString(),
                stringifiedCheckValidArray: checkValidArray.toString(),
                stringifiedCheckValidString: checkValidString.toString()
            });
        } else {
            console.log('Error (data): worker=null')
        }
    }

    //
    // the tree a stream's chart is drawn from: its groups, what each holds, and
    // their colors -- see distribution-tree.js. Built again only when the rows,
    // the key they are grouped by or the page's theme change, so pointing at the
    // chart does not rebuild it on every render
    //
    treeFor(stream, theme) {
        const rows = this.state[`data_distribution_${stream}`];
        const key = this.state[`aggregate_key_${stream}`];
        const held = this.trees[stream];

        if (held && held.rows === rows && held.key === key && held.theme === theme) {
            return held.tree;
        }

        const tree = distributionTree(
            namedGroups(rows, key, GROUP_NAMES[stream]),
            key,
            theme,
            MEMBER_ORDER[stream] || [],
            MEMBER_NAMES[stream] || {}
        );
        this.trees[stream] = { rows: rows, key: key, theme: theme, tree: tree };

        return tree;
    }

    //
    // a phone's three boxes for `stream`'s month, over its rows (#230): the
    // month's total, named for what the rows count, as their column is --
    // Records, Splits, Filings, Facts or Events -- in the blue /stream draws its
    // Total Records in, since it is the rows added up; how many rows the month
    // holds, named for them; and its partitions, as the listing counts them.
    // Each reads n/a while its month is on its way, rather than the last
    // month's number, and Partitions waits for its own answer, which comes
    // apart from the rows'
    //
    figures(stream) {
        const names = distributionNames(stream, this.state[`aggregate_key_${stream}`]);
        const loaded = this.state[`promise_get_data_${stream}`];
        const counted = loaded && this.state[`promise_partitions_${stream}`];
        const records = this.state[`records_${stream}`];
        const total = loaded ? format_count(records) : 'n/a';
        const rows = loaded ? format_count(this.treeFor(stream, this.context.theme).groups.length) : 'n/a';
        const unit = capitalized(names.unit[1]);
        const group = capitalized(names.group[1]);

        return [
            {
                key: 'total',
                label: `Total ${unit}`,
                short: unit,
                note: `All the ${names.unit[1]} below, added up`,
                value: total,
                shortValue: shortCount(total),
                tone: loaded && typeof records === 'number' ? 'total' : null,
            },
            {
                key: 'rows',
                label: group,
                note: `One row per ${names.group[0]}, below`,
                value: rows,
            },
            {
                key: 'partitions',
                label: 'Partitions',
                note: 'Partitions the month is stored in',
                value: counted ? format_count(this.state[`partitions_${stream}`]) : 'n/a',
            },
        ];
    }

    //
    // the month the page shows, from the month control: every stream downloaded
    // again for it. A month picked by hand is the reader's, and stays when
    // another dataset is charted, bls's step or not (#198)
    //
    pickMonth(date) {
        //
        // and closes a group left open, which the next month may not hold: out
        // of the address too (#232), which takes the month in its place, since
        // a month is no step in it (#235)
        //
        this.setState({
            selected_date: date,
            mm: date.getMonth() + 1,
            yyyy: date.getFullYear(),
            bls_stepped: false,
            open_group: null
        }, () => {
            this.state.streams.forEach((stream) => {
                this.downloadData(stream);
            });
        });
    }

    //
    // the month: a month back, a menu of every month the data holds, and a month
    // forward. On a phone, in the title rows of the listing and of a dataset on
    // its own, in place of a Filter that opened a page of its own, where the
    // month was a picker and an Apply button away. On a wide screen, in the
    // column beside the listing, in place of that picker's calendar (#192). The
    // arrows stop at the first month and at this one
    //
    monthControl() {
        const months = monthsBetween(this.state.min_date, this.state.now);
        const shown = monthKey(this.state.yyyy, this.state.mm);
        const at = months.findIndex((month) => keyOf(month) === shown);
        const later = at > 0 ? months[at - 1] : null;
        const earlier = at !== -1 && at < months.length - 1 ? months[at + 1] : null;

        return (
            <div className='data-month' role='group' aria-label='Month'>
                <button
                    type='button'
                    className='data-month-step'
                    aria-label={earlier ? `Earlier month, ${monthName(earlier)}` : 'Earlier month'}
                    disabled={!earlier}
                    onClick={() => this.pickMonth(earlier)}
                >
                    <ChevronLeftIcon fontSize='inherit' />
                </button>
                <label className='data-month-menu'>
                    <span className='visually-hidden'>Month</span>
                    <select
                        value={shown}
                        onChange={(event) => this.pickMonth(months.find((month) => keyOf(month) === event.target.value))}
                    >
                        {months.map((month) => (
                            <option key={keyOf(month)} value={keyOf(month)}>{monthName(month)}</option>
                        ))}
                    </select>
                </label>
                <button
                    type='button'
                    className='data-month-step'
                    aria-label={later ? `Later month, ${monthName(later)}` : 'Later month'}
                    disabled={!later}
                    onClick={() => this.pickMonth(later)}
                >
                    <ChevronRightIcon fontSize='inherit' />
                </button>
            </div>
        );
    }

    //
    // the api's documentation, and the url downloadData fetches for `stream` and
    // the month on screen, so the request opens the response the chart was
    // drawn from: over the chart, and on a phone at the end of its month row
    // (#185)
    //
    apiLinks(stream) {
        return (
            <ApiLinks
                docs={API_DOCS.datalake}
                request={datalakeUrl(this.state.data_map[stream][0], this.state.yyyy, this.state.mm)}
                size={isMobile ? 'medium' : 'large'}
            />
        );
    }

    //
    // a phone's dataset title: the dataset's name over its chart, with the month
    // control under it -- which says the month, as '(2026/09)' after the name
    // did -- and at the end of the month row the api icons, which the chart's own
    // head drew over it until #185. A tablet's too, since #192: its month was a
    // calendar in a column beside the listing, which is gone.
    //
    // Under the month, the month in three figures, as /stream draws a stream's
    // (#230) -- see figures. The listing's Records and Partitions go once a
    // dataset is open, so the month's total was nowhere on a phone's screen.
    // A tablet draws them as /stream's wide screen does, one ruled row
    //
    phoneHeader() {
        const header = this.state.listing_graphic_title
            ? (
                <div className='listing-graphic-title'>
                    <h5>{streamName(this.state.listing_graphic_title)}</h5>
                </div>
            ) : '';

        return (
            <div className='d-flex filter-month filter'>
                {header}
                <div className='data-month-row'>
                    {this.monthControl()}
                    {this.apiLinks(this.state.selected_stream)}
                </div>
                <FigureBoxes figures={this.figures(this.state.selected_stream)} />
            </div>
        );
    }

    listing(actions=null) {
        return (
            <div className='col listing'>
                <ArticleListing
                    title='Data'
                    actions={actions}
                    left_column={false}
                    list_article={this.state.list_article}
                    stream_labels={true}
                    columns={LISTING_COLUMNS}
                    name_label='Dataset'
                    order={this.state.listing_order}
                    onReorder={this.reorderListing}
                    name='data'
                    selected_identifier={this.state.selected_stream}
                />
            </div>
        )
    }

    render() {
        const stream = this.state.selected_stream;

        {/*

            a phone shows its listing alone, with the month in the listing's
            title row, until a dataset's graph icon opens that dataset on its own,
            in place of the listing (#165). A wide screen shows both, as it did

        */}
        const opened = isMobile ? this.state.opened : null;
        const listing_first = Boolean(isMobile) && ! opened;

        const filter_column = isMobile && ! listing_first ? this.phoneHeader() : null;

        //
        // over the chart while the month on screen is on its way.
        //
        // visible strictly while the query is in flight, so the dots begin fading
        // the moment the chart lands rather than sitting on top of one that has
        // already drawn.
        //
        // there was a minimum hold here to stop a fast response flickering, but a
        // cache hit measures ~500ms end to end -- long enough to read as loading
        // on its own -- so the hold only bought an overlay on a finished chart
        //
        const loader_visible = ! this.state[`promise_get_data_${stream}`];

        //
        // kept mounted and faded with opacity rather than unmounted: removing the
        // node cannot be transitioned, which is what made it vanish abruptly.
        // 'pointerEvents: none' keeps the invisible layer from eating chart hovers
        //
        const loader = (
            <div
                style={{
                    //
                    // cover the box the chart gives it, and center within it
                    //
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    //
                    // above the chart and whatever it positions over itself
                    //
                    zIndex: 10,
                    opacity: loader_visible ? 1 : 0,
                    transition: `opacity ${LOADER_FADE_MS}ms ease-out`,
                    pointerEvents: 'none'
                }}
            >
                {/*

                    a chip behind the dots, not a full-area wash: it restores a
                    known surface under them, so they hold their 5.72:1 whatever
                    color of the chart is behind, and it is sized to the dots so
                    the chart still shows around it

                */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: isMobile ? '14px 18px' : '18px 24px',
                        borderRadius: 999,
                        background: translucent(themeColors(this.context.theme)['white-1'], 0.92),
                        boxShadow: '0 1px 6px rgba(0, 0, 0, 0.12)'
                    }}
                >
                    <BeatLoader
                        //
                        // the app's ui accent -- the same green as the selected
                        // row's left border -- rather than 'colors_categorical[0]'.
                        // that slot is the first *series* color, so chrome and
                        // data were sharing one value: a legend swatch and a
                        // loading state meant different things in the same blue.
                        // it also measures better on the chip below, 5.72:1
                        // against the old 4.42:1 -- and on a dark page it is the
                        // dark theme's lighter green, for the same reason
                        //
                        color={themeColors(this.context.theme)['green-6']}
                        margin={5}
                        size={isMobile ? 20 : 30}
                        speedMultiplier={0.75}
                    />
                </div>
            </div>
        );

        //
        // the chart: a wide screen's always, now its Data Distribution switch
        // is gone (#192), and a phone's once a dataset is opened on its own
        //
        if (! isMobile || opened) {
            const month = `${getData('list-months')[parseInt(this.state.mm) - 1]} ${this.state.yyyy}`;
            const chart = {
                tree: this.treeFor(stream, this.context.theme),
                names: distributionNames(stream, this.state[`aggregate_key_${stream}`]),
                caption: month,
                overlay: loader,
                actions: this.apiLinks(stream),
            };

            {/*

                a wide screen draws the stacked bars of cubes, and a phone the
                same bars laid on their side, a row each, since a row of bars
                standing up does not fit a phone's width -- see cube-chart.jsx
                and cube-rows.jsx.

                keyed by the stream and the month on screen, so choosing another
                closes a group or a list left open on the last one rather than
                carrying it over to rows that may not hold it

            */}
            var data_distribution = (
                <div className='col-lg-12 mx-auto'>
                    {isMobile ? (
                        <CubeRows
                            key={`${stream}|${this.state.yyyy}|${this.state.mm}`}
                            {...chart}
                            actions={null}
                            sort={this.state.rows_sort[stream] || null}
                            onSort={(sort) => this.keepRowsSort(stream, sort)}
                            folds={this.state.folds}
                            onFold={this.keepFold}
                            open={this.state.open_group}
                            onOpen={this.openGroup}
                        />
                    ) : (
                        <CubeChart
                            key={`${stream}|${this.state.yyyy}|${this.state.mm}`}
                            {...chart}
                            height={this.state.chart_height}
                            namesShown={this.state.names_shown}
                            onNames={this.keepNames}
                            open={this.state.open_group}
                            onOpen={this.openGroup}
                        />
                    )}
                </div>
            );
        } else {
            var data_distribution = null
        }

        {/*

            the listing, with the month in its title row: a phone's while it shows
            the listing alone, and a wide screen's always (#192)

        */}
        const listing = ! opened
            ? this.listing(listing_first || ! isMobile ? this.monthControl() : null)
            : null;

        {/*

            the way back from a dataset on its own to the listing, as /stream's
            "All streams" bar is on a phone (#165) -- one step at a time: from a
            group open on its own, back to the dataset's groups, named for them,
            "All days" or "All sectors", as its × goes (#232)

        */}
        const group = opened ? openedGroup(this.treeFor(stream, this.context.theme), this.state.open_group) : null;
        const back = opened
            ? (
                <div className='data-back-row'>
                    <button
                        type='button'
                        className='data-back'
                        onClick={group ? () => this.openGroup(null) : this.showListing}
                    >
                        <ChevronLeftIcon fontSize='inherit' />
                        {group
                            ? `All ${distributionNames(stream, this.state[`aggregate_key_${stream}`]).group[1]}`
                            : 'All data'}
                    </button>
                </div>
            ) : null;

        return (
            <ErrorBoundary FallbackComponent={ErrorFallback}>
                <div className='container data-listing' ref={this.page}>
                    <div className='row listing-graphic'>
                        {back}
                        {filter_column}
                        {data_distribution}
                    </div>
                    <div className='row listing-general'>
                        {listing}
                    </div>
                </div>
            </ErrorBoundary>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default DataLayout;
