/**
 * api-url.js: the requests this application makes to its four public apis and to
 *             the account api, and where each api is documented.
 *
 *     performance       read by /stream                        Stream, Interval, Timezone,
 *                                                              Group (#344)
 *                       its archive, the published files       (none)
 *     datalake          read by /data                          Data, Scale
 *     knowledge-graph   read by /graph and /                   (the id, in the path)
 *                       its tables, read by /graph/retrieval   Day, Limit
 *                         and one path per question            Text, Uri, Symbol
 *     model             read by /model and /model/:model       Model, Report
 *                       its picks, read by /model/:model/picks Model, Report, Ticker
 *                         and /model/:model/zips (#350)        Model, Report
 *     alarms            read by /stream/:stream/alarm          stream
 *                         and /model/:model/alarm              model
 *     account           read by both alarm pages, /stream,     (the stream or the
 *                         /model, /model/:model and              model, and the alarm,
 *                         /:user/settings                        in the path)
 *
 * The account api is the one that is not public. It answers only a signed-in
 * reader, whose ID token each request carries -- see account-api.js -- so its base
 * is under '/v1/private' rather than beside the others in ENDPOINTS. The list of
 * alarms that can be subscribed to is the same for everyone, and is public. The
 * model api has a private path too (#290): an options model's picks, which it
 * serves to a signed-in reader alone, and on the same path a home-values model's
 * predictions for every ZIP code (#350), asked for with no Ticker.
 *
 * The knowledge graph has two shapes. It answers what a build IS on two paths
 * taking their id in the path, and what the published tables CONTAIN on more, one
 * per question, each taking only that question's values. Separate builders for that
 * reason.
 *
 * The model api is the one built after the pages that read it (#243): its OpenAPI
 * document is the contract it is built to, and until it answers, /model says it has
 * no models to show.
 *
 * Every url a page fetches from these apis is built here, and so is the link that
 * shows a reader the request behind what the page draws. One builder for both is
 * the point of the module: a link assembled apart from the request it describes is
 * one refactor away from describing a different request.
 *
 * Note: the parameters are the ones this application sends, and each is declared
 *       in its api's OpenAPI document under documentation/api/openapi/.
 *       api-url.test.js reads those documents and fails when the two disagree, so
 *       a parameter cannot be added here without being documented there.
 */

import {
    STOCK_MARKET,
    STOCK_SPLIT,
    BLS,
    SEC,
    SEC_COMPANYFACTS,
    HOUSING,
    RATES,
    US_NATIONAL_WEATHER,
    canonicalStream,
} from './stream-id.js';
import { hasFeeds } from './stream-feeds.js';
import { localInstant } from './rolling-window.js';

const API = 'https://api.jefflevesque.com/v1/public';

const ENDPOINTS = {
    performance: `${API}/performance`,
    performanceArchive: `${API}/performance/archive`,
    datalake: `${API}/datalake`,
    knowledgeGraph: `${API}/knowledge-graph`,
    knowledgeGraphTables: `${API}/knowledge-graph/tables`,
    model: `${API}/model`,
    alarms: `${API}/alarms`,
};

//
// the account api: a signed-in reader's own data, each part under a path that names
// it. Here, the alarms they subscribe to (#256). Private, so apart from ENDPOINTS --
// see the note above.
//
const NOTIFICATIONS = 'https://api.jefflevesque.com/v1/private/notifications';

//
// the model api's private path (#290): an options model's picks, and a home-values
// model's predictions for every ZIP code (#350), which it serves only to a
// signed-in reader, as the account api serves a reader's own data. Apart from
// ENDPOINTS for the same reason.
//
const MODEL_PICKS = 'https://api.jefflevesque.com/v1/private/model';

//
// the documentation site, and each api's reference page on it. Moving the site is
// a change to this one constant.
//
const DOCUMENTATION = 'https://jeff1evesque.github.io/jefflevesque.com';

const API_DOCS = {
    performance: `${DOCUMENTATION}/api/performance/`,
    datalake: `${DOCUMENTATION}/api/datalake/`,
    knowledgeGraph: `${DOCUMENTATION}/api/knowledge-graph/`,
    account: `${DOCUMENTATION}/api/account/`,
};

//
// the documentation's guides, for readers rather than callers: what the models
// predict and how they're graded, linked from /model in place of its intro (#296)
//
const GUIDES = {
    models: `${DOCUMENTATION}/guide/models/`,
};

//
// the terms a reader accepts by subscribing to an alarm, as a page of the
// documentation: linked from every page's footer (#202). The text is
// notice-terms.jsx's, and a test holds the two alike
//
const TERMS = `${DOCUMENTATION}/terms/`;

//
// the datalake's name for each stream's dataset, keyed by stream id. Both pages
// that ask the datalake read their dataset from here.
//
// The two are different names for different things, even where they are the same
// string. They used to differ for three of the five, and a page that sent the
// stream id ('stockmarket') was answered with a 400. They differ for one now --
// the weather stream's dataset is 'us-weather-alert' -- and the datalake's names
// are its own, so they are not assumed to stay alike.
//
// Note: the stock tickers have no dataset yet (#314), so /data does not list
//       them, and /stream does
//
// Note: the housing market and consumer rates datasets (#344) are named as their
//       streams are. Both answer in the bls dataset's shape, a row per category
//       and series, counted by the day each row was stored
//
const DATASETS = {
    [STOCK_MARKET]: 'stock-market',
    [STOCK_SPLIT]: 'stock-split',
    [BLS]: 'bls',
    [SEC]: 'sec',
    [SEC_COMPANYFACTS]: 'sec-companyfacts',
    [HOUSING]: 'housing',
    [RATES]: 'rates',
    [US_NATIONAL_WEATHER]: 'us-weather-alert',
};

//
// the performance api's stream for each row of /stream whose runs it counts
// under another: the company facts are a second feed of the sec stream, and
// answered as its series 'companyfacts', beside the filings' 'sec' (#211). Their
// row and the filings' read one report.
//
// Note: the stock tickers are asked for by their own id, 'stock-tickers', which
//       the api takes for 'stocktickers' (#314). The hyphenated id is the one
//       its migration to hyphenated ids keeps, so it is not mapped here
//
// Note: the housing market and consumer rates rows (#344) are asked for by
//       their own ids, the same strings as the api's. They are mapped anyway,
//       so a rename on either side is a change to this one table, as the
//       company facts' would be
//
const PERFORMANCE_STREAMS = {
    [SEC_COMPANYFACTS]: SEC,
    [HOUSING]: 'housing',
    [RATES]: 'rates',
};

/**
 * the stream the performance api is asked for, for a row of /stream: the row's
 * own id, but where its runs are counted under another stream's.
 */
export function performanceStream(stream) {
    const id = canonicalStream(stream);

    return PERFORMANCE_STREAMS[id] || id;
}

function withParams(base, params) {
    const url = new URL(base);

    Object.keys(params).forEach((key) => url.searchParams.append(key, params[key]));

    return url;
}

/**
 * one stream's ingest performance over its trailing window, bucketed by `interval`
 * and measured on `timezone`'s calendar.
 *
 * Note: the zone travels with the request rather than being applied to the answer.
 *       A trailing 20 days ending at 22:00 in Tokyo is not the same 20 dates as one
 *       ending at 09:00 in New York.
 *
 * Note: the stream is sent by its id, whatever name it was handed by -- see
 *       canonicalStream. A name that is no stream's is sent lower-cased, as
 *       given, and the api answers it with a 400 that names what it accepts.
 *
 * Note: and a row whose runs are counted under another stream asks for that
 *       one: the company facts' row asks for the sec stream -- see
 *       performanceStream.
 *
 * Note: `end`, when given, ends the window there rather than now -- the api's
 *       `End` (#159). A Date is sent with the viewer's own offset, so it names the
 *       wall-clock time the page drew it at; see localInstant. Without one, the
 *       request is exactly what it always was.
 *
 * Note: a row that opens into its feeds -- see stream-feeds.js -- asks for one
 *       series per feed, 'Group=feed', each named '<source>/<feed>' (#344). The
 *       row's bar sums them, which is what the default 'Group=host' would have
 *       answered, so one request serves the row and its sub-rows. Every other
 *       row's request is exactly what it always was: the api answers 'Group=feed'
 *       on a stream without feeds with a 400, so it is never sent to one. The
 *       'This request' menu is built here too, so it shows the Group it sent.
 */
export function performanceUrl(stream, interval, timezone, end = null, base = ENDPOINTS.performance) {
    return withParams(base, {
        Stream: performanceStream(stream) || String(stream).toLowerCase(),
        Interval: String(interval).toLowerCase(),
        Timezone: timezone,
        ...(end ? { End: end instanceof Date ? localInstant(end) : String(end) } : {}),
        ...(hasFeeds(canonicalStream(stream)) ? { Group: 'feed' } : {}),
    });
}

/**
 * the listing of the csvs each stream has published: a file per year or per
 * month, each with the url it is served from.
 *
 * Note: the page links each file's `url` rather than asking the api for it. The
 *       api answers `archive/<stream>/<year>[/<month>]` with a redirect to that
 *       same url, but a link to the api is cross-origin, and a browser ignores
 *       `download` on one -- the file would open instead of saving.
 */
export function performanceArchiveUrl(base = ENDPOINTS.performanceArchive) {
    return new URL(base);
}

/**
 * one dataset's record distribution, and its partition count, for a month.
 *
 * Note: `data` is a DATASET name -- 'stock-market', 'stock-split', 'bls', 'sec',
 *       'sec-companyfacts', 'housing', 'rates', 'us-weather-alert' -- not a
 *       stream id. Read it from
 *       DATASETS: the two differ for the weather stream, and the api answers a
 *       name it does not know with a 400.
 */
export function datalakeUrl(data, year, month, base = ENDPOINTS.datalake) {
    return withParams(base, {
        Data: data,
        Scale: JSON.stringify({ year: year, month: String(month).padStart(2, '0') }),
    });
}

/**
 * the listing of published knowledge graph builds or, given an id from that
 * listing, one build's schema.
 *
 * Note: the id is a path segment rather than a query parameter. The api answers
 *       the two on separate paths, and refuses a query string on either -- a
 *       '?Graph=' left over from the previous shape is a 400 rather than
 *       something ignored.
 *
 * Note: encoded, though an id from the listing never needs it. Ids are opaque,
 *       so this does not get to assume what is in one.
 */
export function knowledgeGraphUrl(graph = null, base = ENDPOINTS.knowledgeGraph) {
    return graph ? new URL(`${base}/${encodeURIComponent(graph)}`) : new URL(base);
}

//
// each question of the tables: the path it is asked on, and what it takes there.
//
// the api refuses a value meaningless to the operation rather than ignoring it, so
// sending one is a 400 -- the lists are held here so it is refused before the
// request instead.
//
// 'Limit' is accepted by every question but Days and left out of the lists, being a
// ceiling on the answer rather than part of the question. Days takes nothing at
// all, a Limit included: it is every published day, a year of them at most, and
// the api refuses a value it would have to ignore.
//
// 'Day' on EdgeTypes and Find narrows them to that day, where each row appears
// once. Without it they read every day in the window, and a row comes back once
// for every day that holds it, with nothing on it saying which.
//
// the operation used to be an 'Operation' parameter on one path. It moved because
// operations taking different parameter sets cannot be described on one path:
// OpenAPI gives a flat parameter list per path, so a document of that shape
// permitted requests the api rejects, and the rendered form on the documentation
// site built one every time.
//
const TABLES_VALUES = {
    Days: { path: 'days', values: [], limit: false },
    EdgeTypes: { path: 'edge-types', values: ['Day'] },
    NodeTypes: { path: 'node-types', values: ['Day'] },
    Find: { path: 'find', values: ['Text', 'Day'] },
    Facts: { path: 'facts', values: ['Uri', 'Day'] },
    Neighborhood: { path: 'neighborhood', values: ['Uri', 'Day'] },
    Quotes: { path: 'quotes', values: ['Symbol', 'Day'] },
    LastQuotes: { path: 'last-quotes', values: ['Day'] },
    //
    // one stock's minutes through a day, or from 'From' to 'To' of it, and every
    // stock at the minute 'Time' names: 'HH:MM' eastern (#314)
    //
    MinuteQuotes: { path: 'minute-quotes', values: ['Symbol', 'Day', 'From', 'To'] },
    MinuteQuotesAt: { path: 'minute-quotes-at', values: ['Day', 'Time'] },
};

/**
 * one question of the published tables: which days are published, which links
 * exist and how many nodes of each type a day holds, which entities match some
 * text, what is held about one entity, what one entity is linked to within a day,
 * one stock's quotes through a day or every stock's last, and one stock's minutes
 * or every stock at one minute.
 *
 * Note: 'Day' is required by Neighborhood, NodeTypes, Quotes, LastQuotes,
 *       MinuteQuotes and MinuteQuotesAt, and optional for the rest. That asymmetry is the api's, and it is real -- the
 *       numeric ids the tables join on are renumbered daily, so an edge only means
 *       anything joined within its own day, and a node counted across days is
 *       counted once for every day that holds it. Uris are stable across days,
 *       which is what a caller follows instead.
 *
 * Note: a value the named operation does not take throws here rather than being
 *       sent. The api answers one with a 400, so the alternative is a request that
 *       can only fail.
 *
 * Note: the operation names a PATH, not a parameter. Callers pass the same names
 *       they always did -- 'EdgeTypes', 'Find' -- and the segment is this module's
 *       business, so a renamed segment is a change here and nowhere else.
 */
export function knowledgeGraphTablesUrl(operation, values = {}, base = ENDPOINTS.knowledgeGraphTables) {
    const asked = TABLES_VALUES[operation];

    if (!asked) {
        throw new Error(`knowledgeGraphTablesUrl: no such operation '${operation}'`);
    }

    const takes = asked.limit === false ? asked.values : [...asked.values, 'Limit'];
    const given = Object.keys(values).filter((name) => values[name] !== undefined && values[name] !== null && values[name] !== '');
    const unexpected = given.filter((name) => !takes.includes(name));

    if (unexpected.length) {
        throw new Error(`knowledgeGraphTablesUrl: ${operation} does not take ${unexpected.sort().join(', ')}`);
    }

    return withParams(`${base}/${asked.path}`, given.reduce(
        (sent, name) => Object.assign(sent, { [name]: values[name] }),
        {}
    ));
}

//
// the reports the model pages read of each model on the public path: one row per
// nightly training attempt, and one row per day it predicted (#243), and from
// #370 a weather model's summary, which the api answered before any page asked
// for it (#245). An options model's picks are on the private path, for a
// signed-in reader alone -- see modelPicksUrl (#290) -- and so are a home-values
// model's predictions for every ZIP code (#350)
//
const MODEL_REPORTS = ['history', 'track-record', 'summary'];

//
// a stock's symbol, as the api takes one with the picks (#279): AAPL, or BRK.B
// for a share class
//
const TICKER = /^[A-Z]{1,5}(\.[A-Z])?$/;

/**
 * the listing of models or, given a model from that listing and one of its
 * reports, that report (#243).
 *
 * Note: `Model` and `Report` go together. The api answers one without the other
 *       with a 400, so asking for either alone throws here rather than being
 *       sent, as an operation's unwanted value does for the tables. So does a
 *       report the api does not keep, and the picks, which the public path no
 *       longer answers (#290).
 *
 * Note: the name is sent as the listing gave it. Names are the api's, so this
 *       does not get to assume what is in one.
 */
export function modelUrl(model = null, report = null, base = ENDPOINTS.model) {
    if (!model && !report) {
        return new URL(base);
    }

    if (!model || !MODEL_REPORTS.includes(report)) {
        throw new Error(`modelUrl: a Model needs a Report of ${MODEL_REPORTS.join(' or ')}, given '${model}' and '${report}'`);
    }

    return withParams(base, { Model: model, Report: report });
}

/**
 * an options model's picks, on the model api's private path (#290): each hold's
 * top 10 or, with `ticker`, one stock's options, best first. Asked as the
 * signed-in reader, whose ID token the request carries -- see account-api.js.
 *
 * The same request with no `ticker` serves a home-values model's predictions
 * (#350), tables-housing's: its newest month's, a row for every ZIP code, read
 * by /model/:model/zips. The api takes no Ticker for such a model, and the page
 * never sends one.
 *
 * Note: a model, and a ticker that is a stock's symbol, or none. Anything else
 *       throws here rather than being sent, as modelUrl refuses what the api
 *       would answer with a 400.
 */
export function modelPicksUrl(model, ticker = null, base = MODEL_PICKS) {
    if (!model) {
        throw new Error(`modelPicksUrl: the picks are a model's, given '${model}'`);
    }

    if (ticker && !TICKER.test(ticker)) {
        throw new Error(`modelPicksUrl: a Ticker is a stock's symbol, like AAPL or BRK.B, given '${ticker}'`);
    }

    return withParams(base, ticker ? { Model: model, Report: 'picks', Ticker: ticker } : { Model: model, Report: 'picks' });
}

/**
 * the alarms a stream has, which a signed-in reader may subscribe to: the same list
 * for everyone, so public, and the list the alarm page counts as well as offers.
 *
 * Note: 'stream' in lower case, as the account api names it -- not 'Stream', as the
 *       performance api does. Each api's parameters are its own.
 */
export function alarmsUrl(stream, base = ENDPOINTS.alarms) {
    return withParams(base, { stream: stream });
}

/**
 * the alarms a model has (#255): the same list for everyone, so public, as a
 * stream's are. None for a retired model, which is no longer trained.
 *
 * Note: 'model', where a stream's are asked for by 'stream'. The account api
 *       answers one or the other, and refuses a request naming both.
 */
export function modelAlarmsUrl(model, base = ENDPOINTS.alarms) {
    return withParams(base, { model: model });
}

/**
 * the signed-in reader's subscriptions, a stream's and a model's alike. Who they
 * are is read from the token the request carries, so nothing here names them.
 */
export function subscriptionsUrl(base = NOTIFICATIONS) {
    return new URL(base);
}

/**
 * one subscription of the signed-in reader's to a stream's alarm: PUT subscribes,
 * DELETE unsubscribes.
 *
 * Note: both ids are path segments, and encoded. Every stream and alarm id the api
 *       holds is lower-case letters, digits and hyphens, but an id is not this
 *       module's to assume, and a '/' in one would name a different path.
 */
export function subscriptionUrl(stream, alarm, base = NOTIFICATIONS) {
    return new URL(`${base}/stream/${encodeURIComponent(stream)}/${encodeURIComponent(alarm)}`);
}

/**
 * one subscription of the signed-in reader's to a model's alarm (#255), as a
 * stream's is. Under 'model' rather than 'stream', so a stream and a model of
 * the same name are never the same subscription.
 *
 * Note: the name and the alarm are encoded, as a stream's ids are, and for the
 *       same reason.
 */
export function modelSubscriptionUrl(model, alarm, base = NOTIFICATIONS) {
    return new URL(`${base}/model/${encodeURIComponent(model)}/${encodeURIComponent(alarm)}`);
}

export {
    API,
    ENDPOINTS,
    NOTIFICATIONS,
    MODEL_PICKS,
    DOCUMENTATION,
    API_DOCS,
    GUIDES,
    TERMS,
    DATASETS,
    PERFORMANCE_STREAMS,
    TABLES_VALUES,
    MODEL_REPORTS,
    TICKER,
};
