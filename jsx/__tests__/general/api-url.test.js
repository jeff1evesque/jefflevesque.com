/**
 * api-url.test.js: the requests to the three public apis and the account api, and where
 * they are documented.
 *
 * Two things are held here. The urls are built exactly as the pages have always built
 * them -- the page suites assert the same urls from the outside, through the loaders --
 * and every query parameter a builder sends is one its api's OpenAPI document declares,
 * read from the document rather than retyped here. A parameter added to a request
 * without being documented fails this suite, and so does a documented one no request
 * sends.
 *
 * Note: the documents are read with fs rather than imported, for the same reason
 *       issue-templates.test.js reads its templates that way: they live outside jsx/,
 *       and what is under test is the file in the repository.
 */

const fs = require('fs');
const path = require('path');

import {
    performanceUrl,
    performanceArchiveUrl,
    datalakeUrl,
    knowledgeGraphUrl,
    knowledgeGraphTablesUrl,
    modelUrl,
    modelPicksUrl,
    alarmsUrl,
    modelAlarmsUrl,
    subscriptionsUrl,
    subscriptionUrl,
    modelSubscriptionUrl,
    API,
    ENDPOINTS,
    NOTIFICATIONS,
    MODEL_PICKS,
    DOCUMENTATION,
    API_DOCS,
    GUIDES,
    DATASETS,
    PERFORMANCE_STREAMS,
    TABLES_VALUES,
    MODEL_REPORTS,
    TICKER,
    performanceStream,
} from '../../import/general/api-url.js';
import { STREAMS, STOCK_TICKERS, DAILY_CLOSE, HOUSING, RATES, canonicalStream } from '../../import/general/stream-id.js';
import { hasFeeds } from '../../import/general/stream-feeds.js';

//
// every stream the /stream page asks the performance api for: one per row, where
// the company facts' row asks for the sec stream, as the filings' does (#211)
//
const PERFORMANCE_ASKED = [...new Set(STREAMS.map(performanceStream))].sort();

const OPENAPI = path.join(__dirname, '..', '..', '..', 'documentation', 'api', 'openapi');

function documentOf(name) {
    return JSON.parse(fs.readFileSync(path.join(OPENAPI, `${name}.json`), 'utf8'));
}

//
// a document may describe more than one operation -- the knowledge graph's two
// calls are two paths -- so everything below reads across all of them rather
// than off the first.
//
function operationsOf(document) {
    return Object.entries(document.paths).map(([route, item]) => ({ route, operation: item.get }));
}

function parametersOf(document, where) {
    return operationsOf(document).flatMap(({ operation }) =>
        (operation.parameters || []).filter(p => where === undefined || p.in === where)
    );
}

function declared(document) {
    return [...new Set(parametersOf(document, 'query').map(p => p.name))].sort();
}

//
// the same, for one route. The knowledge graph's document now holds routes that
// disagree about query strings -- its two build routes refuse one, and its tables
// route is nothing but one -- so a document-wide answer describes neither.
//
function declaredFor(document, route) {
    const { operation } = operationsOf(document).find(entry => entry.route === route);

    return [...new Set((operation.parameters || [])
        .filter(parameter => parameter.in === 'query')
        .map(parameter => parameter.name))].sort();
}

function parameterOf(document, name) {
    return parametersOf(document).find(p => p.name === name);
}

function sent(...urls) {
    return [...new Set(urls.flatMap(url => [...new URL(String(url)).searchParams.keys()]))].sort();
}

//
// the path each url asks for, with the document's own server prefix removed, so
// it can be held against the routes the document templates.
//
function routeSent(document, url) {
    const [{ url: server }] = document.servers;

    return String(url).slice(server.length);
}

describe('performanceUrl', () => {
    it('asks for one stream at one interval on the viewer\'s calendar', () => {
        expect(String(performanceUrl('bls', 'day', 'America/New_York'))).toBe(
            'https://api.jefflevesque.com/v1/public/performance'
            + '?Stream=bls&Interval=day&Timezone=America%2FNew_York'
        );
    });

    it.each([
        ['stock-market', 'stock-market'],
        ['StockMarket', 'stock-market'],
        ['stockmarketstocksplit', 'stock-split'],
        ['USNationalWeather', 'us-national-weather'],
        ['BLS', 'bls'],
    ])('sends %s as the stream id %s', (name, id) => {
        //
        // the api answers to the ids, and to the old names only for now. Whatever
        // a caller hands this, the request names the stream by its id.
        //
        expect(performanceUrl(name, 'day', 'UTC').searchParams.get('Stream')).toBe(id);
    });

    it('sends a name that is no stream\'s as it was given, lower-cased', () => {
        //
        // there is no id to send, and the api's 400 names the ones it accepts --
        // which says more than a request that was quietly never made.
        //
        expect(performanceUrl('Nope', 'day', 'UTC').searchParams.get('Stream')).toBe('nope');
    });

    it('asks for the sec stream for the company facts, whose runs it counts as a series of its own (#211)', () => {
        //
        // the api has no stream 'sec-companyfacts': it answers the company facts
        // as the sec report's series 'companyfacts', beside the filings' 'sec'.
        // Both rows ask the one request, and each reads its own series.
        //
        expect(String(performanceUrl('sec-companyfacts', 'day', 'UTC')))
            .toBe(String(performanceUrl('sec', 'day', 'UTC')));
        expect(performanceUrl('SecCompanyFacts', 'day', 'UTC').searchParams.get('Stream')).toBe('sec');
    });

    it('lower-cases the interval, which the page holds capitalized', () => {
        expect(performanceUrl('bls', 'Month', 'UTC').searchParams.get('Interval')).toBe('month');
    });

    it('sends the time zone as given', () => {
        expect(performanceUrl('bls', 'day', 'Asia/Tokyo').searchParams.get('Timezone')).toBe('Asia/Tokyo');
    });

    it('sends End for a window that has ended, with the viewer\'s own offset', () => {
        //
        // jest.config.js pins New York, so a September evening is -04:00
        //
        const url = performanceUrl('bls', 'hour', 'America/New_York', new Date(2026, 8, 17, 23));

        expect(url.searchParams.get('End')).toBe('2026-09-17T23:00:00-04:00');
        expect(String(url)).toContain('End=2026-09-17T23%3A00%3A00-04%3A00');
    });

    it('sends an End it is handed as text as it is', () => {
        expect(performanceUrl('bls', 'hour', 'UTC', '2026-09-17T23:00:00Z').searchParams.get('End'))
            .toBe('2026-09-17T23:00:00Z');
    });

    it('sends no End for the window ending now', () => {
        expect(performanceUrl('bls', 'day', 'UTC').searchParams.has('End')).toBe(false);
        expect(performanceUrl('bls', 'day', 'UTC', null).searchParams.has('End')).toBe(false);
    });

    it('encodes a + offset, which a query string would read as a space', () => {
        expect(String(performanceUrl('bls', 'day', 'Asia/Kolkata', '2026-09-17T23:00:00+05:30')))
            .toContain('End=2026-09-17T23%3A00%3A00%2B05%3A30');
    });

    it('can be pointed elsewhere', () => {
        expect(String(performanceUrl('bls', 'day', 'UTC', null, 'https://example.com/p')))
            .toMatch(/^https:\/\/example\.com\/p\?Stream=bls/);
    });
});

describe('the housing market and consumer rates streams (#344)', () => {
    it('are datasets of their own, named as their streams are', () => {
        expect(DATASETS[HOUSING]).toBe('housing');
        expect(DATASETS[RATES]).toBe('rates');
        expect(datalakeUrl(DATASETS[RATES], 2026, 12).searchParams.get('Data')).toBe('rates');
    });

    it('are asked of the performance api by their own ids', () => {
        expect(performanceStream('housing')).toBe('housing');
        expect(performanceStream('rates')).toBe('rates');
        expect(performanceStream('Housing')).toBe('housing');
    });

    it.each([HOUSING, RATES])('asks for %s one series per feed, with Group=feed', (stream) => {
        //
        // the row's bar sums the feeds, which is what Group=host would have
        // answered, so one request serves the row and its sub-rows
        //
        expect(String(performanceUrl(stream, 'day', 'America/New_York'))).toBe(
            'https://api.jefflevesque.com/v1/public/performance'
            + `?Stream=${stream}&Interval=day&Timezone=America%2FNew_York&Group=feed`
        );
    });

    it('sends Group=feed with an End too, and in the \'This request\' link', () => {
        //
        // the menu over the rows links performanceUrl itself, so the link a
        // reader opens is the request the row made, Group and all
        //
        const url = performanceUrl(RATES, 'hour', 'America/New_York', new Date(2026, 8, 17, 23));

        expect(url.searchParams.get('Group')).toBe('feed');
        expect(url.searchParams.get('End')).toBe('2026-09-17T23:00:00-04:00');
    });

    it('sends no Group for any stream without feeds, whose request is as it always was', () => {
        //
        // the api answers Group=feed on such a stream with a 400 -- bls takes
        // it, but its row does not open into feeds, so it is not sent there
        // either
        //
        STREAMS.filter((stream) => !hasFeeds(stream)).forEach((stream) => {
            expect(performanceUrl(stream, 'day', 'UTC').searchParams.has('Group')).toBe(false);
        });
        expect(String(performanceUrl('bls', 'day', 'UTC')))
            .toBe('https://api.jefflevesque.com/v1/public/performance?Stream=bls&Interval=day&Timezone=UTC');
        expect(performanceUrl('Nope', 'day', 'UTC').searchParams.has('Group')).toBe(false);
    });

    it('sends Group only with a value the document enumerates, to a stream the document says takes it', () => {
        const group = parameterOf(documentOf('performance'), 'Group');

        expect(group.schema.enum).toEqual(['host', 'feed']);
        expect(group.schema.default).toBe('host');
        [HOUSING, RATES].forEach((stream) => {
            expect(group.description).toContain(stream);
            expect(group.schema.enum).toContain(performanceUrl(stream, 'day', 'UTC').searchParams.get('Group'));
        });
    });
});

describe('the S&P 500 Tickers (#400)', () => {
    it('have a dataset of their own, named as the stream is, so /data lists them', () => {
        expect(DATASETS[STOCK_TICKERS]).toBe('stock-tickers');
        expect(datalakeUrl(DATASETS[STOCK_TICKERS], 2026, 11).searchParams.get('Data')).toBe('stock-tickers');
    });

    it('leave every stream with a dataset, so /data lists all ten', () => {
        expect(STREAMS.filter((stream) => !DATASETS[stream])).toEqual([]);
    });
});

describe('the daily closes (#388)', () => {
    it.each([DAILY_CLOSE, 'dailyclose'])('is asked for by its own id, given %s', (name) => {
        expect(String(performanceUrl(name, 'day', 'America/New_York'))).toBe(
            'https://api.jefflevesque.com/v1/public/performance'
            + '?Stream=daily-close&Interval=day&Timezone=America%2FNew_York'
        );
    });

    it('have a dataset of their own, named as the stream is, so /data lists them (#397)', () => {
        expect(DATASETS[DAILY_CLOSE]).toBe('daily-close');
        expect(datalakeUrl(DATASETS[DAILY_CLOSE], 2027, 1).searchParams.get('Data')).toBe('daily-close');
    });
});

describe('performanceArchiveUrl', () => {
    it('asks for the whole listing, with nothing on the query string', () => {
        //
        // one request for every stream, and the api refuses a query string on
        // any archive route -- so nothing is sent to narrow it.
        //
        const url = performanceArchiveUrl();

        expect(String(url)).toBe('https://api.jefflevesque.com/v1/public/performance/archive');
        expect([...url.searchParams.keys()]).toEqual([]);
    });

    it('can be pointed elsewhere', () => {
        expect(String(performanceArchiveUrl('https://example.com/a'))).toBe('https://example.com/a');
    });
});

describe('datalakeUrl', () => {
    it('asks for one dataset over one month', () => {
        const url = datalakeUrl('bls', 2026, '08');

        expect(url.origin + url.pathname).toBe('https://api.jefflevesque.com/v1/public/datalake');
        expect(url.searchParams.get('Data')).toBe('bls');
        expect(JSON.parse(url.searchParams.get('Scale'))).toEqual({ year: 2026, month: '08' });
    });

    it('zero-pads a month given as a number', () => {
        //
        // the pages hold the month as a number from a date picker, and the api reads a
        // two-digit string -- '7' names no month it holds.
        //
        expect(JSON.parse(datalakeUrl('bls', 2026, 7).searchParams.get('Scale')).month).toBe('07');
    });

    it('serializes the scale as the pages always have', () => {
        expect(datalakeUrl('bls', 2026, 9).searchParams.get('Scale')).toBe('{"year":2026,"month":"09"}');
    });

    it('can be pointed elsewhere', () => {
        expect(String(datalakeUrl('bls', 2026, 9, 'https://example.com/d')))
            .toMatch(/^https:\/\/example\.com\/d\?Data=bls/);
    });
});

describe('the sec stream\'s two datasets (#211)', () => {
    it('names the filings and the company facts, each a dataset of its own', () => {
        expect(DATASETS.sec).toBe('sec');
        expect(DATASETS['sec-companyfacts']).toBe('sec-companyfacts');
        expect(datalakeUrl(DATASETS['sec-companyfacts'], 2026, 8).searchParams.get('Data')).toBe('sec-companyfacts');
    });

    it('asks the performance api for both under the sec stream', () => {
        expect(performanceStream('sec')).toBe('sec');
        expect(performanceStream('sec-companyfacts')).toBe('sec');
    });

    it('asks for every other stream by its own id', () => {
        STREAMS.filter((stream) => !(stream in PERFORMANCE_STREAMS)).forEach((stream) => {
            expect(performanceStream(stream)).toBe(stream);
        });
        expect(performanceStream('nope')).toBeNull();
    });
});

describe('knowledgeGraphUrl', () => {
    it('asks for the listing when given no build', () => {
        expect(String(knowledgeGraphUrl())).toBe(ENDPOINTS.knowledgeGraph);
        expect(String(knowledgeGraphUrl(null))).toBe(ENDPOINTS.knowledgeGraph);
        expect(String(knowledgeGraphUrl(''))).toBe(ENDPOINTS.knowledgeGraph);
    });

    it('asks for one build at its own path, not by a query parameter', () => {
        const url = knowledgeGraphUrl('all-sources.2026-09.20260916T171546Z.1024d');

        expect(String(url)).toBe(
            `${ENDPOINTS.knowledgeGraph}/all-sources.2026-09.20260916T171546Z.1024d`
        );
        expect([...url.searchParams.keys()]).toEqual([]);
    });

    it('sends an id unchanged, however it is shaped', () => {
        //
        // ids are opaque: a caller that reshaped one would be guessing at a format it
        // does not own. On a path that means encoding rather than passing through --
        // an unencoded '/' would address a different resource, and an unencoded '?'
        // would put the rest of the id on the query string, which the api refuses.
        //
        const url = knowledgeGraphUrl('a b/c?d');

        expect(String(url)).toBe(`${ENDPOINTS.knowledgeGraph}/a%20b%2Fc%3Fd`);
        expect(decodeURIComponent(String(url).slice(ENDPOINTS.knowledgeGraph.length + 1))).toBe('a b/c?d');
        expect([...url.searchParams.keys()]).toEqual([]);
    });

    it('can be pointed elsewhere', () => {
        expect(String(knowledgeGraphUrl('x', 'https://example.com/g'))).toBe('https://example.com/g/x');
    });
});

describe('knowledgeGraphTablesUrl', () => {
    it('asks each operation on its own path, and sends no Operation', () => {
        //
        // the operation moved into the path because operations taking different
        // parameter sets cannot be described on one. Sending it as well would be
        // a parameter the path does not take, which the api answers with a 400.
        //
        expect(knowledgeGraphTablesUrl('Days').pathname)
            .toBe('/v1/public/knowledge-graph/tables/days');
        expect(knowledgeGraphTablesUrl('EdgeTypes').pathname)
            .toBe('/v1/public/knowledge-graph/tables/edge-types');
        expect(knowledgeGraphTablesUrl('NodeTypes', { Day: '2026-09-23' }).pathname)
            .toBe('/v1/public/knowledge-graph/tables/node-types');
        expect(knowledgeGraphTablesUrl('Find', { Text: 'a' }).pathname)
            .toBe('/v1/public/knowledge-graph/tables/find');
        expect(knowledgeGraphTablesUrl('Facts', { Uri: 'urn:x' }).pathname)
            .toBe('/v1/public/knowledge-graph/tables/facts');
        expect(knowledgeGraphTablesUrl('Neighborhood', { Uri: 'urn:x', Day: '2026-09-18' }).pathname)
            .toBe('/v1/public/knowledge-graph/tables/neighborhood');

        expect(sent(knowledgeGraphTablesUrl('EdgeTypes'))).toEqual([]);
        expect(sent(knowledgeGraphTablesUrl('Days'))).toEqual([]);
    });

    it('sends each operation the values that operation takes', () => {
        expect(sent(knowledgeGraphTablesUrl('Find', { Text: 'apple' })))
            .toEqual(['Text']);
        expect(sent(knowledgeGraphTablesUrl('Facts', { Uri: 'urn:x' })))
            .toEqual(['Uri']);
        expect(sent(knowledgeGraphTablesUrl('Neighborhood', { Uri: 'urn:x', Day: '2026-09-18' })))
            .toEqual(['Day', 'Uri']);
        expect(sent(knowledgeGraphTablesUrl('NodeTypes', { Day: '2026-09-23' })))
            .toEqual(['Day']);
    });

    it('narrows the edge types and a search to one day, when asked', () => {
        //
        // across the window each row comes back once per day that holds it, with
        // nothing on it saying which. One day holds each once.
        //
        expect(sent(knowledgeGraphTablesUrl('EdgeTypes', { Day: '2026-09-23' })))
            .toEqual(['Day']);
        expect(sent(knowledgeGraphTablesUrl('Find', { Text: 'nvidia', Day: '2026-09-23' })))
            .toEqual(['Day', 'Text']);
    });

    it('refuses an operation the api does not offer, rather than sending it', () => {
        //
        // the api answers an unknown operation with a 400 and never echoes it
        // back, so a request built from one can only fail.
        //
        expect(() => knowledgeGraphTablesUrl('Snapshots')).toThrow(/no such operation/);
        expect(() => knowledgeGraphTablesUrl()).toThrow(/no such operation/);
    });

    it.each([
        ['Quotes', { Symbol: 'NVDA', Day: '2026-09-23' }],
        ['LastQuotes', { Day: '2026-09-23' }],
        ['MinuteQuotes', { Symbol: 'AAPL', Day: '2026-10-26', From: '10:00', To: '10:30' }],
        ['MinuteQuotesAt', { Day: '2026-10-26', Time: '10:31' }],
    ])('refuses %s, about stock prices, as any name it does not know (#378)', (operation, values) => {
        //
        // the api answers these four only to an admin, on its private path, and
        // on the public one with a 403. No page asks them.
        //
        expect(() => knowledgeGraphTablesUrl(operation, values)).toThrow(`no such operation '${operation}'`);
    });

    it('refuses a value the named operation does not take', () => {
        //
        // the same 400, for the same reason: the api refuses a parameter
        // meaningless to the operation rather than ignoring it.
        //
        expect(() => knowledgeGraphTablesUrl('EdgeTypes', { Uri: 'urn:x' }))
            .toThrow(/EdgeTypes does not take Uri/);
        expect(() => knowledgeGraphTablesUrl('Find', { Uri: 'urn:x' }))
            .toThrow(/Find does not take Uri/);
        expect(() => knowledgeGraphTablesUrl('NodeTypes', { Day: '2026-09-23', Uri: 'urn:x' }))
            .toThrow(/NodeTypes does not take Uri/);
    });

    it('takes a Limit on every operation but the days, being a ceiling rather than a question', () => {
        expect(sent(knowledgeGraphTablesUrl('EdgeTypes', { Limit: 10 })))
            .toEqual(['Limit']);
        expect(knowledgeGraphTablesUrl('EdgeTypes', { Limit: 10 }).searchParams.get('Limit'))
            .toBe('10');
    });

    it('refuses anything at all on the days, a Limit included', () => {
        //
        // every published day is the answer, a year of them at most, and the api
        // refuses a value it would have to ignore.
        //
        expect(() => knowledgeGraphTablesUrl('Days', { Limit: 10 }))
            .toThrow(/Days does not take Limit/);
        expect(() => knowledgeGraphTablesUrl('Days', { Day: '2026-09-23' }))
            .toThrow(/Days does not take Day/);
    });

    it('leaves out a value that was not given', () => {
        //
        // 'Day' is optional for Facts, and an empty one sent as '' is a 400
        // rather than an omission.
        //
        expect(sent(knowledgeGraphTablesUrl('Facts', { Uri: 'urn:x', Day: null })))
            .toEqual(['Uri']);
        expect(sent(knowledgeGraphTablesUrl('Facts', { Uri: 'urn:x', Day: '' })))
            .toEqual(['Uri']);
    });

    it('encodes a value rather than interpolating it', () => {
        const url = knowledgeGraphTablesUrl('Find', { Text: 'a b&c=d' });

        expect(url.searchParams.get('Text')).toBe('a b&c=d');
        expect(String(url)).toContain('Text=a+b%26c%3Dd');
    });

    it('can be pointed elsewhere', () => {
        expect(String(knowledgeGraphTablesUrl('EdgeTypes', {}, 'https://example.com/t')))
            .toBe('https://example.com/t/edge-types');
    });
});

describe('alarmsUrl', () => {
    it('asks for one stream\'s alarms, on the public path', () => {
        expect(String(alarmsUrl('bls')))
            .toBe('https://api.jefflevesque.com/v1/public/alarms?stream=bls');
    });

    it('names the stream in lower case, as the account api does', () => {
        //
        // 'stream', where the performance api takes 'Stream'. Each api's parameters
        // are its own, and a capitalized one would be a stream it never reads.
        //
        expect([...alarmsUrl('stock-market').searchParams.keys()]).toEqual(['stream']);
    });

    it('encodes a stream rather than interpolating it', () => {
        expect(alarmsUrl('a&b').searchParams.get('stream')).toBe('a&b');
    });

    it('can be pointed elsewhere', () => {
        expect(String(alarmsUrl('sec', 'https://example.com/alarms')))
            .toBe('https://example.com/alarms?stream=sec');
    });
});

describe('modelAlarmsUrl (#255)', () => {
    it('asks for one model\'s alarms, on the same public path as a stream\'s', () => {
        expect(String(modelAlarmsUrl('pt-gnn')))
            .toBe('https://api.jefflevesque.com/v1/public/alarms?model=pt-gnn');
    });

    it('names the model alone, never a stream beside it, which the api refuses', () => {
        expect([...modelAlarmsUrl('tables-gnn').searchParams.keys()]).toEqual(['model']);
    });

    it('encodes a name rather than interpolating it', () => {
        const url = modelAlarmsUrl('a&b c');

        expect(url.searchParams.get('model')).toBe('a&b c');
        expect(url.search).toBe('?model=a%26b+c');
    });

    it('can be pointed elsewhere', () => {
        expect(String(modelAlarmsUrl('pt-gnn', 'https://example.com/alarms')))
            .toBe('https://example.com/alarms?model=pt-gnn');
    });
});

describe('the account api', () => {
    it('lives under the private tier, apart from the public endpoints', () => {
        //
        // it answers only a signed-in reader. ENDPOINTS holds the public ones, which
        // answer anyone -- see 'keeps every endpoint under the one public api'.
        //
        expect(NOTIFICATIONS).toBe('https://api.jefflevesque.com/v1/private/notifications');
        expect(Object.values(ENDPOINTS)).not.toContain(NOTIFICATIONS);
    });

    it('lists the reader\'s subscriptions, naming no one', () => {
        //
        // who is asking is read from the token the request carries, so nothing in
        // the url says it
        //
        expect(String(subscriptionsUrl()))
            .toBe('https://api.jefflevesque.com/v1/private/notifications');
    });

    it('names one subscription by its stream and alarm, in the path', () => {
        expect(String(subscriptionUrl('us-national-weather', 'ingest')))
            .toBe('https://api.jefflevesque.com/v1/private/notifications/stream/us-national-weather/ingest');
    });

    it('encodes both ids, so neither can name another path', () => {
        const url = subscriptionUrl('a/b', 'c d');

        expect(url.pathname).toBe('/v1/private/notifications/stream/a%2Fb/c%20d');
    });

    it('can be pointed elsewhere', () => {
        expect(String(subscriptionsUrl('https://example.com/notifications')))
            .toBe('https://example.com/notifications');
        expect(String(subscriptionUrl('bls', 'ingest', 'https://example.com/notifications')))
            .toBe('https://example.com/notifications/stream/bls/ingest');
        expect(String(modelSubscriptionUrl('pt-gnn', 'live', 'https://example.com/notifications')))
            .toBe('https://example.com/notifications/model/pt-gnn/live');
    });

    it('names one of a model\'s subscriptions by its name and alarm, under model (#255)', () => {
        expect(String(modelSubscriptionUrl('tables-gnn', 'live')))
            .toBe('https://api.jefflevesque.com/v1/private/notifications/model/tables-gnn/live');
    });

    it('encodes a model\'s name and alarm, so neither can name another path', () => {
        expect(modelSubscriptionUrl('a/b', 'c d').pathname).toBe('/v1/private/notifications/model/a%2Fb/c%20d');
    });

    it('never names a stream\'s subscription for a model of the same name', () => {
        //
        // a stream and a model may share a name. Each kind has its own segment,
        // so subscribing to one is never subscribing to the other
        //
        expect(modelSubscriptionUrl('bls', 'ingest').pathname).not.toBe(subscriptionUrl('bls', 'ingest').pathname);
    });
});

describe('modelUrl (#243)', () => {
    it('asks for the listing with no parameters', () => {
        expect(String(modelUrl())).toBe('https://api.jefflevesque.com/v1/public/model');
    });

    it.each(MODEL_REPORTS)('asks for a model\'s %s by its name', (report) => {
        expect(String(modelUrl('pt-gnn-5day', report)))
            .toBe(`https://api.jefflevesque.com/v1/public/model?Model=pt-gnn-5day&Report=${report}`);
    });

    it('keeps the reports the pages read on the public path, a weather model\'s summary among them (#370), but not the picks, a signed-in reader\'s (#290)', () => {
        expect(MODEL_REPORTS).toEqual(['history', 'track-record', 'summary']);
    });

    it('refuses the picks on the public path, which answers them to no one (#290)', () => {
        expect(() => modelUrl('pt-options', 'picks')).toThrow(/a Model needs a Report of history or track-record/);
    });
});

describe('modelPicksUrl (#290)', () => {
    it('asks for an options model\'s picks on the model api\'s private path', () => {
        expect(MODEL_PICKS).toBe('https://api.jefflevesque.com/v1/private/model');
        expect(String(modelPicksUrl('pt-options')))
            .toBe('https://api.jefflevesque.com/v1/private/model?Model=pt-options&Report=picks');
    });

    it('asks for one stock\'s picks by its symbol, a share class\'s with its dot (#279)', () => {
        expect(String(modelPicksUrl('pt-options', 'AAPL')))
            .toBe('https://api.jefflevesque.com/v1/private/model?Model=pt-options&Report=picks&Ticker=AAPL');
        expect(modelPicksUrl('pt-options', 'BRK.B').searchParams.get('Ticker')).toBe('BRK.B');
    });

    it.each(['aapl', 'BRK/B', 'TOOLONG', 'BRK.BB', 'A1', ' AAPL'])('refuses %p, which is not a stock\'s symbol (#279)', (ticker) => {
        expect(() => modelPicksUrl('pt-options', ticker)).toThrow(/a Ticker is a stock's symbol, like AAPL or BRK.B/);
    });

    it('refuses picks of no model', () => {
        expect(() => modelPicksUrl(null)).toThrow(/the picks are a model's/);
    });

    it('can be asked of another base', () => {
        expect(String(modelPicksUrl('pt-options', null, 'https://example.test/model')))
            .toBe('https://example.test/model?Model=pt-options&Report=picks');
    });

    it('holds a symbol to the pattern the Model API page gives it', () => {
        const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');

        expect(page).toContain(`\`${TICKER.source}\``);
    });
});

describe('modelUrl\'s names and refusals (#243)', () => {

    it('escapes a name as the query string needs it', () => {
        expect(String(modelUrl('a b&c', 'history'))).toBe(`${ENDPOINTS.model}?Model=a+b%26c&Report=history`);
    });

    it.each([
        ['a model with no report', 'pt-gnn', null],
        ['a report with no model', null, 'history'],
        ['a report the api does not keep', 'pt-gnn', 'forecast'],
    ])('refuses %s, which the api would answer with a 400', (label, model, report) => {
        expect(() => modelUrl(model, report)).toThrow(/a Model needs a Report of history or track-record/);
    });

    it('can be asked of another base', () => {
        expect(String(modelUrl('m', 'history', 'https://example.com/model'))).toBe('https://example.com/model?Model=m&Report=history');
    });
});

describe('the endpoints and the documentation', () => {
    it('keeps every endpoint under the one public api', () => {
        Object.values(ENDPOINTS).forEach(endpoint => expect(endpoint.startsWith(`${API}/`)).toBe(true));
    });

    it('links each api to its page on the documentation site', () => {
        expect(API_DOCS).toEqual({
            performance: `${DOCUMENTATION}/api/performance/`,
            datalake: `${DOCUMENTATION}/api/datalake/`,
            knowledgeGraph: `${DOCUMENTATION}/api/knowledge-graph/`,
            account: `${DOCUMENTATION}/api/account/`,
        });
    });

    it('has a documentation page source for every page it links to', () => {
        //
        // the site builds api/performance/ from documentation/api/performance.md, so a
        // link with no page behind it would 404 however the site is deployed.
        //
        const pages = path.join(__dirname, '..', '..', '..', 'documentation', 'api');

        Object.values(API_DOCS).forEach(link => {
            const page = link.slice(`${DOCUMENTATION}/api/`.length, -1);
            expect({ page, exists: fs.existsSync(path.join(pages, `${page}.md`)) })
                .toEqual({ page, exists: true });
        });
    });

    it('links the models\' guide, which /model links in place of its intro (#296), to a page that exists', () => {
        const guides = path.join(__dirname, '..', '..', '..', 'documentation', 'guide');

        expect(GUIDES).toEqual({ models: `${DOCUMENTATION}/guide/models/` });

        Object.values(GUIDES).forEach(link => {
            const page = link.slice(`${DOCUMENTATION}/guide/`.length, -1);
            expect({ page, exists: fs.existsSync(path.join(guides, `${page}.md`)) })
                .toEqual({ page, exists: true });
        });
    });
});

describe('what is sent is what is documented', () => {
    it('performance: exactly the parameters its report route declares', () => {
        //
        // per route, now that the document holds the archive's routes too. They
        // take no query string, so a document-wide answer would still agree --
        // but only by accident.
        //
        // Note: End is sent for a window that has ended (#159), and the window
        //       ending now leaves it off, which is what the api reads as now.
        //
        // Note: Group is sent only for a stream that opens into its feeds
        //       (#344), and every other stream's request leaves it off, which
        //       the api reads as Group=host.
        //
        const declared = declaredFor(documentOf('performance'), '/performance');

        expect(sent(performanceUrl(HOUSING, 'day', 'UTC', new Date(2026, 8, 17)))).toEqual(declared);
        expect(sent(performanceUrl('bls', 'day', 'UTC', new Date(2026, 8, 17))))
            .toEqual(declared.filter((name) => name !== 'Group'));
        expect(sent(performanceUrl('bls', 'day', 'UTC')))
            .toEqual(declared.filter((name) => !['End', 'Group'].includes(name)));
    });

    it('performance archive: sends no query parameter, because its routes declare none', () => {
        const document = documentOf('performance');

        expect(sent(performanceArchiveUrl())).toEqual([]);
        expect(declaredFor(document, '/performance/archive')).toEqual([]);
        expect(declaredFor(document, '/performance/archive/{stream}/{year}')).toEqual([]);
        expect(declaredFor(document, '/performance/archive/{stream}/{year}/{month}')).toEqual([]);
    });

    it('performance: asks for the routes its document templates, save the archive\'s files', () => {
        //
        // the two file routes are documented and never built. The page links
        // each file where the listing says it is served: the api would answer
        // with a redirect to that same url, but a link to the api is
        // cross-origin, and a browser ignores `download` on one.
        //
        const document = documentOf('performance');
        const report = performanceUrl('bls', 'day', 'UTC');

        expect(Object.keys(document.paths).sort()).toEqual([
            '/performance',
            '/performance/archive',
            '/performance/archive/{stream}/{year}',
            '/performance/archive/{stream}/{year}/{month}',
        ]);
        expect(routeSent(document, report.origin + report.pathname)).toBe('/performance');
        expect(routeSent(document, performanceArchiveUrl())).toBe('/performance/archive');
    });

    it('model: the listing sends nothing, and a report exactly what the document declares (#243)', () => {
        //
        // the picks, and the Ticker only they take, are asked on the private path
        // (#290), which the document does not describe
        //
        const document = documentOf('model');

        expect(sent(modelUrl())).toEqual([]);
        MODEL_REPORTS.forEach((report) => {
            expect(sent(modelUrl('pt-gnn', report))).toEqual(declared(document));
        });
    });

    it('model: asks for the one route its document templates, and a report its Report enumerates', () => {
        const document = documentOf('model');
        const documented = parameterOf(document, 'Report').schema.enum;

        expect(Object.keys(document.paths)).toEqual(['/model']);
        expect(routeSent(document, modelUrl())).toBe('/model');
        expect(documented).toEqual(expect.arrayContaining(MODEL_REPORTS));

        //
        // and every one it enumerates is one a page reads, a weather model's
        // summary among them since #370
        //
        expect(documented.filter((report) => !MODEL_REPORTS.includes(report))).toEqual([]);
    });

    it('datalake: exactly the parameters its document declares', () => {
        expect(sent(datalakeUrl('bls', 2026, 8))).toEqual(declared(documentOf('datalake')));
    });

    it('knowledge graph: its build routes send no query parameter, because they declare none', () => {
        //
        // the id moved to the path, and the api refuses a query string on either
        // build route -- so 'declared' being empty is the assertion, not an
        // omission. Asked per route rather than per document, because the tables
        // route below is nothing but a query string.
        //
        const document = documentOf('knowledge-graph');

        expect(sent(knowledgeGraphUrl(), knowledgeGraphUrl('x'))).toEqual([]);
        expect(declaredFor(document, '/knowledge-graph')).toEqual([]);
        expect(declaredFor(document, '/knowledge-graph/{graph}')).toEqual([]);
    });

    it.each([
        ['Days', 'days', {}],
        ['EdgeTypes', 'edge-types', { Day: '2026-09-23', Limit: 10 }],
        ['NodeTypes', 'node-types', { Day: '2026-09-23', Limit: 10 }],
        ['Find', 'find', { Text: 'apple', Day: '2026-09-23', Limit: 10 }],
        ['Facts', 'facts', { Uri: 'urn:x', Day: '2026-09-18', Limit: 10 }],
        ['Neighborhood', 'neighborhood', { Uri: 'urn:x', Day: '2026-09-18', Limit: 10 }],
    ])('knowledge graph tables: %s sends exactly what its own route declares', (operation, segment, values) => {
        //
        // per route, which is the point of the split. One route with a flat list
        // could only say that all four parameters are optional, which permitted
        // every combination the api rejects -- asked here the way the api
        // actually answers, one contract at a time.
        //
        expect(sent(knowledgeGraphTablesUrl(operation, values)))
            .toEqual(declaredFor(documentOf('knowledge-graph'), `/knowledge-graph/tables/${segment}`));
    });

    it('knowledge graph: asks for each of the routes its document templates, none of them about stock prices (#378)', () => {
        //
        // the path replaces the query string as the thing that has to agree, so
        // it is checked the same way: what the application builds, against what
        // the document says exists.
        //
        const document = documentOf('knowledge-graph');
        const routes = Object.keys(document.paths).sort();

        expect(routes).toEqual([
            '/knowledge-graph',
            '/knowledge-graph/tables/days',
            '/knowledge-graph/tables/edge-types',
            '/knowledge-graph/tables/facts',
            '/knowledge-graph/tables/find',
            '/knowledge-graph/tables/neighborhood',
            '/knowledge-graph/tables/node-types',
            '/knowledge-graph/{graph}',
        ]);
        expect(routeSent(document, knowledgeGraphUrl())).toBe('/knowledge-graph');
        expect(routeSent(document, knowledgeGraphUrl('an-id')).replace(/\/[^/]+$/, '/{graph}'))
            .toBe('/knowledge-graph/{graph}');

        //
        // every operation, not a sample: a builder asking for a route the
        // document does not template is the failure this exists to catch, and
        // it can happen to one operation at a time.
        //
        Object.keys(TABLES_VALUES).forEach((operation) => {
            expect(routes).toContain(routeSent(document, knowledgeGraphTablesUrl(operation)));
        });
    });

    it('every stream a page asks performance about is a documented Stream', () => {
        expect(PERFORMANCE_ASKED)
            .toEqual([...parameterOf(documentOf('performance'), 'Stream').schema.enum].sort());
    });

    it('every stream a page looks up in the archive is one the listing documents', () => {
        //
        // the alarm page finds a stream's files by its stream id, so a listing
        // that named its streams any other way would offer every stream nothing
        // -- quietly, as 'Nothing published yet'. The company facts have no
        // alarm page, and their runs are the sec stream's (#211).
        //
        const document = documentOf('performance');
        const report = document.paths['/performance/archive'].get
            .responses['200'].content['application/json'].schema.properties.report;

        expect(PERFORMANCE_ASKED).toEqual([...report.properties.streams.items.enum].sort());
        expect(PERFORMANCE_ASKED)
            .toEqual([...parameterOf(document, 'stream').schema.enum].sort());
    });

    it('every other list of streams in the performance document holds the same ones', () => {
        //
        // each file's own stream, the example listing, and the stream of both
        // archive routes: a stream added to some of the lists and not to the rest
        // would leave the document at odds with itself
        //
        const document = documentOf('performance');
        const listing = document.paths['/performance/archive'].get.responses['200'].content['application/json'];
        const lists = [
            listing.schema.properties.report.properties.archives.items.properties.stream.enum,
            listing.example.report.streams,
            ...parametersOf(document, 'path').filter(({ name }) => name === 'stream').map(({ schema }) => schema.enum),
        ];

        expect(lists).toHaveLength(4);
        lists.forEach((list) => {
            expect([...list].sort()).toEqual(PERFORMANCE_ASKED);
        });
    });

    it('the 400 for a stream the api does not know names every one it does', () => {
        //
        // by the api's own names, which run the words together. Each leads to a
        // stream's id
        //
        const { report } = documentOf('performance').paths['/performance'].get
            .responses['400'].content['application/json'].examples['unknown stream'].value;
        const named = report.split('expected one of ')[1].split(', ');

        expect(named.map(canonicalStream).sort()).toEqual(PERFORMANCE_ASKED);
    });

    it('every dataset a page asks the datalake about is a documented Data', () => {
        //
        // the fault this guards: a page sent the STREAM id 'stockmarket' where the
        // datalake names the dataset 'stock-market', and was answered with a 400.
        //
        expect(Object.values(DATASETS).sort())
            .toEqual([...parameterOf(documentOf('datalake'), 'Data').schema.enum].sort());
    });

    it('every rate the stream page offers is a documented Interval', () => {
        const documented = parameterOf(documentOf('performance'), 'Interval').schema.enum;

        ['Month', 'Day', 'Hour', 'Minute'].forEach(rate => {
            expect(documented).toContain(performanceUrl('bls', rate, 'UTC').searchParams.get('Interval'));
        });
    });
});
