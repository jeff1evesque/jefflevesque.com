/**
 * api-examples.test.js: the documented examples, read by the application's own code.
 *
 * openapi.test.js holds each example in documentation/api/openapi/ to its schema. This
 * holds it to the reader that matters more: the loader that parses the real response
 * for a page. An example the application could not read would document an api this
 * site does not use -- and the reader copying it would find out, not this suite.
 *
 * Note: react-papaparse is NOT mocked here. get-data.test.js and
 *       get-data-distribution.test.js mock it, which is right for testing dispatch,
 *       but parsing the documented csv is the whole point of this suite.
 *
 * Note: fetch is stubbed to answer with the documented body, so what reaches the
 *       loader is byte for byte what a reader of the documentation sees.
 */

const fs = require('fs');
const path = require('path');

import getData from '../../import/general/get-data.js';
import getBlsDistribution from '../../import/general/get-data/distribution/bls.js';
import getSecCompanyFactsDistribution from '../../import/general/get-data/distribution/sec-companyfacts.js';
import { getGraphListing, getGraphById } from '../../import/general/get-graph-schema.js';
import { getTableDays, getTableDay } from '../../import/general/get-graph-tables.js';
import {
    DAYS as RETRIEVAL,
    DAY_DETAILS,
    buildDay,
    graphSources,
    sourceTypes,
    outsideGraph,
    whenRange,
} from '../../import/layout/graph/source.js';
import filterSchema from '../../import/animation/filter-schema.js';
import { sourceNamespace } from '../../import/animation/encoding.js';
import { loadArchiveListing, archiveFiles } from '../../import/general/archive-links.js';
import { performanceUrl, datalakeUrl } from '../../import/general/api-url.js';
import modelReport from '../../import/worker/model/report.js';
import { LOSS_PARTS, MINUTE_LOSS_PARTS, SCORES, holdsOf, listedHolds, scoresFor, statusOf, tradesOptions } from '../../import/layout/model/scores.js';
import { chipModelOf, chipPicksCsv, chipSummaryOf, chipTrackCsv } from '../../test-support/model-fixtures.js';

const OPENAPI = path.join(__dirname, '..', '..', '..', 'documentation', 'api', 'openapi');

function successOf(name, route = null) {
    const document = JSON.parse(fs.readFileSync(path.join(OPENAPI, `${name}.json`), 'utf8'));
    const [first] = Object.keys(document.paths);

    return document.paths[route || first].get.responses['200'].content['application/json'];
}

function answering(body) {
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(body),
    });
}

const realFetch = global.fetch;

afterEach(() => {
    global.fetch = realFetch;
});

describe('performance, as the /stream page loads it', () => {
    it('parses into rows carrying the columns the chart reads', async () => {
        //
        // the documented request is the S&P 500's, by its id, so this loads it
        // the way the page loads that stream.
        //
        answering(successOf('performance').examples.now.value);
        const callback = jest.fn();

        await getData(
            'stock-market-ingest',
            performanceUrl('stock-market', 'day', 'America/New_York'),
            callback,
            true,
            'stock-market',
            'stock-market'
        );

        const { data } = callback.mock.calls[0][0];
        const rows = data.filter(row => row.group_by);

        expect(rows).toHaveLength(2);
        rows.forEach(row => {
            ['group_by', 'window_start', 'total_success', 'total_fail'].forEach(column => {
                expect(row[column]).toBeTruthy();
            });
        });
        expect(rows[0]).toMatchObject({ group_by: 'price', total_success: '9481', total_fail: '0' });
    });

    it('reads an earlier window the same way: one row per source and hour of Sep 17', async () => {
        //
        // the example of an End: the S&P 500's two sources, by the hour, through
        // the hours the market is open on Sep 17
        //
        answering(successOf('performance').examples.earlier.value);
        const callback = jest.fn();

        await getData(
            'stock-market-ingest',
            performanceUrl('stock-market', 'hour', 'America/New_York'),
            callback,
            true,
            'stock-market',
            'stock-market'
        );

        const { data } = callback.mock.calls[0][0];
        const rows = data.filter(row => row.group_by);
        const hours = rows.map(row => row.window_start);

        expect(new Set(rows.map(row => row.group_by))).toEqual(new Set(['options', 'price']));
        expect(hours.every(hour => hour.startsWith('2026-09-17 '))).toBe(true);
        expect(new Set(hours).size * 2).toBe(rows.length);
        rows.forEach(row => {
            ['group_by', 'window_start', 'total_success', 'total_fail'].forEach(column => {
                expect(row[column]).toBeTruthy();
            });
        });
    });

    it('reads the sec report\'s two series, the company facts\' a row per run (#211)', async () => {
        //
        // the company facts' row of /stream asks the sec stream, as the filings'
        // row does, and reads its own series out of the one report
        //
        answering(successOf('performance').examples.companyfacts.value);
        const callback = jest.fn();

        await getData(
            'sec-ingest',
            performanceUrl('sec-companyfacts', 'day', 'America/New_York'),
            callback,
            true,
            'companyfacts',
            'sec-companyfacts'
        );

        const { data, source, stream } = callback.mock.calls[0][0];
        const rows = data.filter(row => row.group_by);

        expect({ source, stream }).toEqual({ source: 'companyfacts', stream: 'sec-companyfacts' });
        expect(new Set(rows.map(row => row.group_by))).toEqual(new Set(['sec', 'companyfacts']));
        expect(rows.filter(row => row.group_by === 'companyfacts')).toEqual([
            expect.objectContaining({ total_success: '500', total_fail: '0' }),
        ]);
    });

    it('hands the page nothing, rather than a failure, when the window holds no rows', async () => {
        answering({ report: null });
        const callback = jest.fn();

        await getData('bls-ingest', performanceUrl('bls', 'day', 'UTC'), callback, true, 'bls', 'bls');

        expect(callback).toHaveBeenCalledWith({ data: null, source: 'bls', stream: 'bls' });
    });
});

describe('the performance archive, as each alarm page loads it', () => {
    const media = successOf('performance', '/performance/archive');

    it('offers every stream the documented files, linked where they are served', async () => {
        //
        // the example holds one file for most streams and none for a stream with
        // no archive, as housing and rates have none (#348), so each stream reads
        // back exactly its own -- including the three filed under a folder that
        // is not their stream id.
        //
        answering(media.example);

        const listing = await loadArchiveListing();

        listing.streams.forEach((stream) => {
            const urls = listing.archives
                .filter((archive) => archive.stream === stream)
                .map((archive) => archive.url);

            expect({ stream, files: archiveFiles(listing, stream).map((file) => file.href) })
                .toEqual({ stream, files: urls });
        });
    });

    it('offers no file for housing or rates, which the documented listing names with none (#348)', async () => {
        answering(media.example);

        const listing = await loadArchiveListing();

        ['housing', 'rates'].forEach((stream) => {
            expect({ stream, listed: listing.streams.includes(stream), files: archiveFiles(listing, stream) })
                .toEqual({ stream, listed: true, files: [] });
        });
    });

    it('labels the documented files as the page always has', async () => {
        answering(media.example);

        const listing = await loadArchiveListing();

        expect(archiveFiles(listing, 'sec').map((file) => file.label)).toEqual(['09/2025.csv']);
        expect(archiveFiles(listing, 'stock-market').map((file) => file.label)).toEqual(['2025.csv']);
    });
});

describe('datalake, as the /data page loads it', () => {
    it('parses both sections into rows', async () => {
        answering(successOf('datalake').examples.bls.value);
        const callback = jest.fn();

        await getBlsDistribution('data-distribution', datalakeUrl('bls', 2026, 8), callback, true, 'bls', 'bls');

        const answered = Object.assign({}, ...callback.mock.calls.map(([item]) => item));

        expect(answered['data-distribution']).toEqual([
            { category: 'Reports', series: 'EMPSIT', total_records: '626' },
            { category: 'Reports', series: 'REALER', total_records: '36' },
            { category: 'Reports', series: 'XIMPIM', total_records: '1752' },
        ]);
        expect(answered.partition).toEqual([{ count: '5' }]);
    });

    it('parses the company facts\' rows, a form a row per status (#211)', async () => {
        //
        // read by the filings' own parse: the two answer one shape, the company
        // facts' categories their statuses
        //
        answering(successOf('datalake').examples['sec-companyfacts'].value);
        const callback = jest.fn();

        await getSecCompanyFactsDistribution(
            'data-distribution',
            datalakeUrl('sec-companyfacts', 2026, 8),
            callback,
            true,
            'sec-companyfacts',
            'sec-companyfacts'
        );

        const answered = Object.assign({}, ...callback.mock.calls.map(([item]) => item));
        const rows = answered['data-distribution'];

        expect(rows).toHaveLength(28);
        expect(rows).toContainEqual({ category: 'new', form: '10-Q', total_records: '41970' });
        expect(rows).toContainEqual({ category: 'repeated', form: '10-Q', total_records: '37190' });
        expect(new Set(rows.map((row) => row.category))).toEqual(new Set(['new', 'repeated', 'changed']));
        expect(rows.reduce((sum, row) => sum + Number(row.total_records), 0)).toBe(97343);
        expect(answered.partition).toEqual([{ count: '21' }]);
        expect(answered.stream).toBe('sec-companyfacts');
    });
});

describe('knowledge graph, as the /graph page loads it', () => {
    //
    // two operations now, so each example is read off the route that documents
    // it rather than out of one media object.
    //
    const listingMedia = successOf('knowledge-graph', '/knowledge-graph');
    const schemaMedia = successOf('knowledge-graph', '/knowledge-graph/{graph}');

    it('reads the listing, and the default build it names', async () => {
        answering(listingMedia.example);

        const listing = await getGraphListing();

        expect(listing.default).toBe(listing.graphs[0].id);
        expect(listing.graphs[0]).toMatchObject({ nodes: 9982993, edges: 74831988, error: null });
    });

    it('reads every build the listing documents, not only the default', async () => {
        //
        // the example shows three builds because the api serves several; a
        // single-entry example read as the whole listing is what /graph's picker
        // exists for.
        //
        answering(listingMedia.example);

        const listing = await getGraphListing();

        expect(listing.graphs.length).toBeGreaterThan(1);
        expect(listing.graphs.map(g => g.id)).toContain(listing.default);
    });

    it('reads each build\'s schema version, and a day of its own only from 1.5', async () => {
        //
        // the Training graph names a build by the day it holds. From 1.5 that is
        // the listing's `day`; an older build's is null, and the page reads its
        // day off the published days instead. A documented day the page would
        // not take as the build's own would document a listing it reads wrong.
        //
        answering(listingMedia.example);

        const listing = await getGraphListing();

        listing.graphs.forEach((build) => {
            expect({ id: build.id, version: typeof build.schema_version })
                .toEqual({ id: build.id, version: 'string' });
            expect({ id: build.id, day: build.day })
                .toEqual({ id: build.id, day: buildDay({ ...build, run: null }, null) });
        });
    });

    it('documents a build older than 1.5, whose day is null', async () => {
        answering(listingMedia.example);

        const listing = await getGraphListing();

        expect(listing.graphs.some((build) => build.day === null)).toBe(true);
    });

    it('reads a build\'s schema and cuts it to a drawable slice', async () => {
        answering(schemaMedia.examples['1.3'].value);

        const schema = await getGraphById('all-sources.2026-09.20260916T171546Z.1024d');
        const drawn = filterSchema(schema, 60);

        expect(Object.keys(drawn.node_types).sort()).toEqual(['cpi_Category', 'cpi_OneMonthPercentChange']);
        expect(Object.keys(drawn.edge_types)).toHaveLength(1);
    });

    it('resolves the documented uris to the vocabulary that colors them', async () => {
        //
        // the example is what a reader copies, and its uris are what the graph
        // reads a namespace out of -- which is the color channel for both the
        // front page and /graph. A documented uri the namespace rule disagrees
        // with is a documented api this site would draw wrong.
        //
        // 'bls/cpi' rather than 'bls': the builder nests a vocabulary under the
        // source that publishes it, and one source publishes ten of them. The
        // first segment alone would pool them into one color.
        //
        answering(schemaMedia.examples['1.3'].value);

        const schema = await getGraphById('all-sources.2026-09.20260916T171546Z.1024d');
        const drawn = Object.entries(schema.node_types)
            .map(([id, meta]) => sourceNamespace(meta, id));

        expect([...new Set(drawn)]).toEqual(['bls/cpi']);
    });

    it('reads a 1.6 build\'s company facts: the source in its graph, and CompanyFact under it (#211)', async () => {
        //
        // the Training graph's Sources row reads sources_in_graph from a schema of
        // 1.4 or later, and the canvas files CompanyFact under the vocabulary its
        // uri names, sec/companyfacts
        //
        answering(schemaMedia.examples['1.6'].value);

        const schema = await getGraphById('all-sources.2026-10.20261006T050015Z.1024d');

        expect(graphSources({ sources: [] }, schema)).toBe('bls, market, sec, sec-companyfacts');
        expect(sourceNamespace(schema.node_types.companyfacts_CompanyFact, 'companyfacts_CompanyFact'))
            .toBe('sec/companyfacts');
        expect(Object.keys(filterSchema(schema, 60).node_types).sort())
            .toEqual(['companyfacts_CompanyFact', 'filings_Issuer']);
    });
});

describe('knowledge graph tables, as the Retrieval graph loads a day', () => {
    //
    // three documented answers make a day: the days, and one day's node types and
    // edge types asked side by side. Each is read off its own route, and the two
    // halves of a day are answered by path -- they are asked at once, and nothing
    // promises which arrives first.
    //
    const days = successOf('knowledge-graph', '/knowledge-graph/tables/days');
    const nodeTypes = successOf('knowledge-graph', '/knowledge-graph/tables/node-types');
    const edgeTypes = successOf('knowledge-graph', '/knowledge-graph/tables/edge-types');

    function answeringByPath(byPath) {
        global.fetch = jest.fn((url) => Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve(byPath[new URL(String(url)).pathname.split('/').pop()]),
        }));
    }

    it('reads the documented days, newest first', async () => {
        answering(days.example);

        const listed = (await getTableDays()).map((row) => row.day);

        expect(listed.length).toBeGreaterThan(1);
        expect(listed).toEqual([...listed].sort().reverse());
    });

    it('reads each documented day with the run that published it, and when', async () => {
        //
        // the Retrieval graph's Run and Published rows read these. A documented
        // row that gives neither would read null for both, which the page shows
        // as 'n/a', the way it shows a build's missing run -- and every row the
        // api answers now gives both.
        //
        answering(days.example);

        const listed = await getTableDays();

        expect(listed).toEqual(days.example.report.rows.map((row) => ({
            day: row.day,
            run: typeof row.run === 'string' ? row.run : null,
            tables_started: typeof row.tables_started === 'string' ? row.tables_started : null,
            tables_finished: typeof row.tables_finished === 'string' ? row.tables_finished : null,
            published: typeof row.published === 'string' ? row.published : null,
            sources: Array.isArray(row.sources) ? row.sources : null,
        })));
        listed.forEach((row) => {
            expect({ day: row.day, run: typeof row.run, published: typeof row.published })
                .toEqual({ day: row.day, run: 'string', published: 'string' });
        });
    });

    it('documents when each day\'s tables were written, as the Processing data row reads it', async () => {
        //
        // the Retrieval graph's Processing data row runs from a day's run to when
        // its tables were finished (#289), and a day published before the builder
        // recorded them carries both table times as null, which the page shows as
        // a range ending 'n/a'. A documented row that left them out would document
        // an answer the api no longer gives
        //
        answering(days.example);

        const { choices } = await RETRIEVAL.list();
        const read = (label, choice) => DAY_DETAILS.find((row) => row.label === label).read(choice);

        days.example.report.rows.forEach((row) => {
            expect({ day: row.day, documented: 'tables_started' in row && 'tables_finished' in row })
                .toEqual({ day: row.day, documented: true });
        });
        expect(choices.map((choice) => [choice.id, read('Processing data', choice)]))
            .toEqual(days.example.report.rows.map((row) => [row.day, whenRange(row.run, row.tables_finished)]));
    });

    it('documents each day\'s sources, null for the days published before the builder recorded them', async () => {
        //
        // the Retrieval graph's Sources row reads the list, and falls back to a
        // day's vocabularies where it is null. The builder has recorded them from
        // 2026-09-29, so every day from it lists them, and none before it
        //
        answering(days.example);

        const listed = await getTableDays();

        days.example.report.rows.forEach((row) => {
            expect({ day: row.day, documented: 'sources' in row }).toEqual({ day: row.day, documented: true });
        });
        listed.forEach((row) => {
            expect({ day: row.day, listed: Array.isArray(row.sources) })
                .toEqual({ day: row.day, listed: row.day >= '2026-09-29' });
        });
    });

    it('documents a day that holds the company facts, and names them as the Sources row does (#211)', async () => {
        answering(days.example);

        const listed = await getTableDays();
        const first = listed.find((row) => (row.sources || []).includes('sec-companyfacts'));

        expect(first.day).toBe('2026-10-05');
        expect(first.sources).toEqual(['bls', 'market', 'noaa', 'sec', 'sec-companyfacts', 'stock-split']);

        //
        // and a day whose rows hold CompanyFact, under sec/companyfacts, holds the
        // source in its graph: it is not noted as outside it, as the split feed
        // is, and the canvas is handed its one type to draw
        //
        const types = {
            companyfacts_CompanyFact: { count: 15600, entities: 0, facts: 0, vocabulary: 'sec/companyfacts' },
            filings_Issuer: { count: 3412, entities: 3412, facts: 0, vocabulary: 'sec/filings' },
        };

        expect(outsideGraph(first, types)).not.toContain('sec-companyfacts');
        expect(outsideGraph(first, types)).toContain('stock-split');
        expect(sourceTypes(first, types)).toContainEqual(['companyfacts_CompanyFact']);
    });

    it('reads the documented node and edge types as one day', async () => {
        answeringByPath({ 'node-types': nodeTypes.example, 'edge-types': edgeTypes.example });

        const day = await getTableDay('2026-09-23');

        expect(Object.keys(day.node_types)).toEqual(
            nodeTypes.example.report.rows.map((row) => row.node_type)
        );
        expect(Object.keys(day.edge_types)).toHaveLength(edgeTypes.example.report.rows.length);
    });

    it('documents node types that say what can be looked up in them', async () => {
        //
        // the day loader refuses a node type without its entities and facts, so a
        // documented answer that left them out would document a day this site
        // could not draw.
        //
        answeringByPath({ 'node-types': nodeTypes.example, 'edge-types': edgeTypes.example });

        const day = await getTableDay('2026-09-23');

        Object.values(day.node_types).forEach((type) => {
            expect(typeof type.entities).toBe('number');
            expect(typeof type.facts).toBe('number');
        });
    });
});

describe('model, as /model and /model/:model read it (#243)', () => {
    const media = successOf('model');

    //
    // what the model pages' worker makes of an answer, run in this process --
    // see worker/model-report.test.js. A track record is averaged over the
    // listing's `average_days`, where one is given (#350)
    //
    function read(kind, body, name = null, averageDays = null) {
        const posted = [];
        const realPostMessage = self.postMessage;

        self.postMessage = (answer) => posted.push(answer);
        modelReport();
        self.onmessage({ data: { kind: kind, report: body.report, name: name, average_days: averageDays } });
        self.postMessage = realPostMessage;
        self.onmessage = null;

        return posted[0];
    }

    const listing = read('list', media.examples.list.value);
    const fiveDay = () => listing.models.find((model) => model.name === 'pt-gnn-5day');

    it('reads the listing: every model, each with a task the listing describes', () => {
        expect(listing.models.length).toBeGreaterThan(1);
        listing.models.forEach((model) => {
            expect(listing.tasks.map((task) => task.id)).toContain(model.task);
            expect(model.live.kind).not.toBeNull();
            expect(model.score).not.toBeNull();
        });
    });

    it('lists models of every status, so a reader sees each shape', () => {
        expect([...new Set(listing.models.map(statusOf))].sort()).toEqual(['down', 'live', 'new', 'retired']);
    });

    it('reads the listing\'s format_version, and the documented reports have the columns it added (#248, #263, #279)', () => {
        const header = (report) => media.examples[report].value.report.split('\n')[0].split(',');

        expect(listing.format_version).toBe(3);
        expect(header('history')).toEqual(expect.arrayContaining(['started', 'training_seconds', 'total_seconds']));
        expect(header('history')).toEqual(expect.arrayContaining(['attempt_top10_gain', 'live_top10_wins', 'baseline_top10_gain']));
        expect(header('track-record')).toEqual(expect.arrayContaining(['down_days', 'down_in_a_row', 'top10_gain', 'baseline_top10_wins']));
    });

    it('reads a model taken down, and every model\'s checks, as format 2 gives them (#263), an options model\'s on each hold (#279)', () => {
        const down = listing.models.filter((model) => model.down);

        expect(down.map((model) => model.name)).toEqual(['tables-gnn-5day']);
        // a listing before format 4 gives no reason, and every take-down was for doing worse (#295)
        expect(down[0].down).toEqual({ since: '2026-10-16', reason: 'worse', days: 1, in_a_row: 5 });
        listing.models.forEach((model) => {
            const holds = [...new Set(model.behind.map((check) => check.hold || null))];

            holds.forEach((hold) => {
                expect(model.behind.filter((check) => (check.hold || null) === hold).map((check) => check.days)).toEqual([1, 5, 20]);
            });
        });
        expect(fiveDay().behind[2].in_a_row).toBeNull();
    });

    it('reads the documented track record as no day taking its live version down', () => {
        const rows = read('track-record', media.examples['track-record'].value, 'pt-gnn-5day').rows;

        rows.forEach((row) => expect(row).toMatchObject({ down_days: null, down_in_a_row: null }));
    });

    it('reads the history: every night, and as many went live as the listing says', () => {
        const rows = read('history', media.examples.history.value, 'pt-gnn-5day').rows;

        expect(rows).toHaveLength(fiveDay().attempts.total);
        expect(rows.filter((row) => row.went_live)).toHaveLength(fiveDay().attempts.went_live);
        expect(rows.some((row) => row.kind === 'weekly')).toBe(true);
        rows.forEach((row) => {
            ['attempt', 'live', 'baseline'].forEach((field) => {
                Object.values(row[field]).forEach((value) => expect(Number.isFinite(value)).toBe(true));
            });
        });
    });

    it('reads the track record: as many days as the listing scored, averaging to its score', () => {
        const rows = read('track-record', media.examples['track-record'].value, 'pt-gnn-5day').rows;
        const last = rows[rows.length - 1];

        expect(rows).toHaveLength(fiveDay().scored_days);
        SCORES.forEach(({ key }) => {
            expect(last.average[key]).toBeCloseTo(fiveDay().score[key], 3);
            expect(last.baseline_average[key]).toBeCloseTo(fiveDay().baseline[key], 3);
        });
    });

    describe('loss\'s three parts (#265)', () => {
        const sum = (scores) => LOSS_PARTS.reduce((total, part) => total + scores[part.key], 0);

        it('reads them in the history, each side\'s adding up to its loss', () => {
            read('history', media.examples.history.value, 'pt-gnn-5day').rows.forEach((row) => {
                ['attempt', 'live', 'baseline'].forEach((field) => expect(sum(row[field])).toBeCloseTo(row[field].loss, 4));
            });
        });

        it('reads them in the track record, so the newest day\'s 20-day averages add up to the listing\'s score', () => {
            const rows = read('track-record', media.examples['track-record'].value, 'pt-gnn-5day').rows;
            const last = rows[rows.length - 1];

            rows.forEach((row) => {
                expect(sum(row.score)).toBeCloseTo(row.score.loss, 4);
                expect(sum(row.baseline)).toBeCloseTo(row.baseline.loss, 4);
            });
            expect(sum(last.average)).toBeCloseTo(fiveDay().score.loss, 3);
            expect(sum(last.baseline_average)).toBeCloseTo(fiveDay().baseline.loss, 3);
        });

        it('reads none in the listing, which carries only loss', () => {
            listing.models.forEach((model) => {
                LOSS_PARTS.forEach((part) => expect(model.score[part.key]).toBeNull());
            });
        });
    });

    describe('an options model, and every stock model\'s top 10, from format 3 on (#279)', () => {
        const options = () => listing.models.find((model) => model.name === 'pt-options');
        const optionsTask = () => listing.tasks.find((task) => task.id === options().task);

        it('reads the options task\'s scores, and each stock task\'s, as the pages offer them', () => {
            expect(scoresFor(optionsTask())).toEqual(['loss', 'profit_auc', 'top10_gain', 'top10_wins']);
            expect(tradesOptions(optionsTask())).toBe(true);
            expect(scoresFor(listing.tasks.find((task) => task.id === fiveDay().task)))
                .toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up', 'top10_gain', 'top10_wins']);
        });

        it('reads the options model\'s own scores, the stock scores none, and each of its checks on its hold', () => {
            const model = options();

            expect(model.score).toMatchObject({ auc_up: null, auc_beats: null, acc_up: null });
            ['loss', 'profit_auc', 'top10_gain', 'top10_wins'].forEach((key) => {
                expect(Number.isFinite(model.score[key])).toBe(true);
                expect(Number.isFinite(model.baseline[key])).toBe(true);
            });
            expect(model.behind.map((check) => check.hold)).toEqual([1, 1, 1, 5, 5, 5, 20, 20, 20]);
            expect(statusOf(model)).toBe('new');
        });

        it('reads the stock model\'s top 10 in its track record, averaging to the listing\'s', () => {
            const rows = read('track-record', media.examples['track-record'].value, 'pt-gnn-5day').rows;
            const last = rows[rows.length - 1];

            ['top10_gain', 'top10_wins'].forEach((key) => {
                expect(last.average[key]).toBeCloseTo(fiveDay().score[key], 5);
                expect(last.baseline_average[key]).toBeCloseTo(fiveDay().baseline[key], 5);
            });
        });

        it('reads the options model\'s track record: as many days as the listing scored, its plain columns the 1-day hold\'s, averaging to the listing\'s', () => {
            const rows = read('track-record', media.examples['option-picks-track-record'].value, 'pt-options').rows;
            const last = rows[rows.length - 1];

            expect(rows).toHaveLength(options().scored_days);
            expect(holdsOf(rows).map((hold) => hold.days)).toEqual([1, 5, 20]);
            ['loss', 'profit_auc', 'top10_gain', 'top10_wins'].forEach((key) => {
                rows.forEach((row) => expect(row.score[key]).toBe(row.score[`${key}_1d`]));
                expect(last.average[key]).toBeCloseTo(options().score[key], 5);
                expect(last.baseline_average[key]).toBeCloseTo(options().baseline[key], 5);
            });
        });

        it('reads the 5-day hold\'s results for the days old enough to have them, and none yet of the 20-day hold\'s', () => {
            const rows = read('track-record', media.examples['option-picks-track-record'].value, 'pt-options').rows;
            const days = (column) => rows.filter((row) => row.score[column] !== null).map((row) => row.day);

            expect(days('loss_5d')).toEqual(['2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-12']);
            expect(days('loss_20d')).toEqual([]);
            expect(rows[rows.length - 1].average.loss_20d).toBeNull();
        });
    });

    //
    // format 12 (#350): tables-housing, a home-values model, which counts months
    // where the others count days, and tables-gnn-rates, a rates model, each
    // example read as the pages read it
    //
    describe('format 12: a home-values model, and a rates model (#350)', () => {
        const listed = read('list', media.examples['list-format-12'].value);
        const named = (name) => listed.models.find((model) => model.name === name);
        const written = (name) => media.examples['list-format-12'].value.report.models.find((model) => model.name === name);
        const track = (averageDays) => read('track-record', media.examples['housing-track-record'].value, 'tables-housing', averageDays).rows;
        const history = (example, name) => read('history', media.examples[example].value, name).rows;

        it('reads the listing: tables-housing averaging 12 months, its holds in months alone, and tables-gnn-rates keeping its rates', () => {
            const housing = named('tables-housing');

            expect(listed.format_version).toBe(12);
            expect(listed.tasks.map((task) => task.id)).toEqual(['home-values', 'next-day-move']);
            expect(housing).toMatchObject({ task: 'home-values', average_days: 12, scored_days: 0, score: null, baseline: null });
            expect(housing.live.kind).toBe('first');
            expect(Object.keys(housing.holds)).toEqual(['1m', '3m', '12m']);
            Object.values(housing.holds).forEach((hold) => expect(hold).toEqual({ days: 0, score: null, baseline: null }));
            expect(named('tables-gnn-rates')).toMatchObject({ average_days: 20, rates: written('tables-gnn-rates').rates });
            expect(Object.keys(named('tables-gnn-rates').holds)).toEqual(['1d', '5d', '20d', 'combined']);
            expect(named('tables-gnn')).not.toHaveProperty('rates');
        });

        it('reads tables-housing\'s track record by month: each month\'s version and ZIP codes, and both simple guesses beside the better one', () => {
            const rows = track(20);

            expect(rows.map((row) => row.month)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01']);
            rows.forEach((row) => {
                expect(row.day).toBe(row.month);
                expect(row.version).toMatch(/^\d{8}_tables-housing$/);
                expect(row).toMatchObject({ down_days: null, down_in_a_row: null, down_hold: null, zips_12m: null });
                expect(row.baseline.loss).toBe(Math.min(row.no_change.loss, row.carried.loss));
            });
            expect(rows[rows.length - 1]).toMatchObject({ month: '2027-02-01', zips: 26418 });
        });

        it('averages its latest 12 months, whatever average_days was sent: 0.0042, beside no change\'s 0.0051 and carried forward\'s 0.0044', () => {
            [20, 3].forEach((averageDays) => {
                const rows = track(averageDays);
                const newest = rows[rows.length - 1];

                expect(rows.map((row) => row.average_counts.loss)).toEqual([1, 2, 3, 4, 5]);
                expect(newest.average.loss).toBeCloseTo(0.0042, 6);
                expect(newest.baseline_average.loss).toBeCloseTo(0.0044, 6);
                expect(newest.no_change_average.loss).toBeCloseTo(0.0051, 6);
                expect(newest.carried_average.loss).toBeCloseTo(0.0044, 6);
            });
        });

        it('averages each longer hold over its own scored months: the 3-month hold\'s three, and none yet of the 12-month hold\'s', () => {
            const newest = track(20).pop();

            expect(newest.average_counts).toMatchObject({ loss_3m: 3, loss_12m: 0 });
            expect(newest.average.loss_3m).toBeCloseTo((0.0098 + 0.0105 + 0.0101) / 3, 6);
            expect(newest.no_change_average.loss_3m).toBeCloseTo((0.0141 + 0.0148 + 0.0144) / 3, 6);
            expect(newest.average.loss_12m).toBeNull();
        });

        it('reads tables-housing\'s history: a monthly retrain a month, with its months, its ZIP codes and both simple guesses', () => {
            const rows = history('housing-history', 'tables-housing');

            expect(rows).toHaveLength(6);
            expect(rows.filter((row) => row.went_live).map((row) => row.month)).toEqual(['2026-10-01', '2026-12-01', '2027-02-01']);
            expect(rows[1]).toMatchObject({ day: '2026-12-21', month: '2026-11-01', reason: 'same_for_every_zip', version: '20261221_tables-housing' });
            rows.forEach((row) => {
                expect(row).toMatchObject({ kind: 'monthly', from: null, zips_12m: null });
                expect(row.held_out_months).toHaveLength(3);
                expect(row.stopping_months).toHaveLength(3);
                expect(row.training_months).toBe(row.studied_months.length + 3);
                ['loss', 'loss_3m'].forEach((key) => expect(row.baseline[key]).toBe(Math.min(row.no_change[key], row.carried[key])));
            });
            expect(rows[0]).toMatchObject({ charge: null, live: expect.objectContaining({ loss: null }) });
            expect(rows.slice(1).every((row) => row.charge !== null)).toBe(true);
        });

        it('reads tables-gnn-rates\' history: whether each night\'s new version reads the rates, and its scores without them where it does', () => {
            const rows = history('rates-history', 'tables-gnn-rates');
            const model = written('tables-gnn-rates');
            const newest = rows.filter((row) => row.went_live).pop();

            expect(rows).toHaveLength(model.attempts.total);
            expect(rows.filter((row) => row.went_live)).toHaveLength(model.attempts.went_live);
            expect(rows.map((row) => row.rates)).toEqual([false, false, false, true, true, true, true, true, true]);
            expect(rows.map((row) => row.reason)).toEqual([
                'ahead_of_baseline', 'behind_baseline', 'behind_baseline', 'ahead_of_baseline', 'behind_baseline',
                'same_for_every_stock', 'ahead_of_baseline', 'behind_baseline', 'behind_baseline',
            ]);
            rows.forEach((row) => {
                expect(row.version).toBe(`${row.day.replace(/-/g, '')}_tables-gnn-rates`);
                ['loss', 'auc_up', 'auc_beats', 'acc_up'].forEach((key) => expect(row.no_rates[key] === null).toBe(!row.rates));
            });
            expect(newest).toMatchObject({ day: model.live.since, held_out_days: model.live.held_out.days, reason: model.live.held_out.reason });
            expect([newest.attempt.loss, newest.live.loss, newest.baseline.loss])
                .toEqual([model.live.held_out.loss, model.live.held_out.replaced_loss, model.live.held_out.baseline_loss]);
        });

        it('reads the predictions the Model API page shows: each ZIP code kept as text, and a quoted metro read whole', () => {
            const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
            const [, csv] = /```\n(day,month,zip,[^`]*)```/.exec(page);
            const rows = read('zip-picks', { report: csv }, 'tables-housing').rows;

            expect(rows.map((row) => row.zip)).toEqual(['02139', '04945', '07030']);
            expect(rows[0]).toEqual({
                day: '2026-12-21',
                month: '2026-11-01',
                zip: '02139',
                city: 'Cambridge',
                county: 'Middlesex County',
                metro: 'Boston-Cambridge-Newton, MA-NH',
                state: 'MA',
                value: 905120,
                last_change: 0.0031,
                predicted_1m: 0.0042,
                predicted_3m: 0.011,
                predicted_12m: 0.035,
            });
            expect(rows[1]).toMatchObject({ metro: '', state: 'ME' });
            expect(rows[2].metro).toBe('New York-Newark-Jersey City, NY-NJ-PA');
        });
    });

    //
    // the 5-minute model (#361), whose holds are minutes: each example read as
    // the pages read it
    //
    describe('the 5-minute model, its holds in minutes (#361)', () => {
        const HOLDS = ['5m', '15m', '30m'];

        it('reads the listing: its scores on each of its three holds, its own the 5-minute hold\'s', () => {
            const [minutes] = read('list', media.examples['list-minutes'].value).models;

            expect(Object.keys(minutes.holds)).toEqual(HOLDS);
            expect(minutes.holds['5m'].score).toEqual(minutes.score);
            HOLDS.forEach((hold) => expect(Number.isFinite(minutes.holds[hold].score.loss)).toBe(true));
        });

        it('reads its track record: the same three holds, each one\'s two parts adding up to its loss', () => {
            const rows = read('track-record', media.examples['minutes-track-record'].value, 'tables-minutes', 20).rows;

            expect(rows).toHaveLength(3);
            expect(holdsOf(rows).map((hold) => hold.days)).toEqual(HOLDS);
            rows.forEach((row) => ['', '_15m', '_30m'].forEach((end) => {
                expect(MINUTE_LOSS_PARTS.reduce((total, part) => total + row.score[`${part.key}${end}`], 0)).toBeCloseTo(row.score[`loss${end}`], 4);
            }));
        });
    });

    //
    // format 20 (#393): the chip equipment model, each of whose calls has two
    // results in this format, 3 and 5 trading days on. Its buy calls can be few and
    // far between, so its scores are over every scored night, not the last 20. Each
    // example is read as the pages read it, but for its history, which none of them
    // reads
    //
    describe('format 20: the chip equipment model, each call scored over 3 and 5 days (#393)', () => {
        const NAME = 'formula-chip-equipment';
        const CALL_SCORES = ['call_gain', 'call_wins'];
        const HOLDS = ['3d', '5d'];
        const listed = read('list', media.examples['list-format-20'].value);
        const [model] = listed.models;
        const summaryOf = (example) => read('summary', media.examples[example].value, NAME).summary;
        const track = (averageDays) => read('track-record', media.examples['chip-track-record'].value, NAME, averageDays).rows;

        it('reads the listing: one model, Live, with its two scores on each of its two holds, its own the 3-day hold\'s', () => {
            expect(listed.format_version).toBe(20);
            expect(listed.tasks.map((task) => scoresFor(task))).toEqual([CALL_SCORES]);
            expect(listed.models.map((each) => each.name)).toEqual([NAME]);
            expect([model.scored_days, model.average_days, statusOf(model)]).toEqual([87, 20, 'live']);
            expect(Object.keys(model.holds)).toEqual(HOLDS);
            expect([model.holds['3d'].score, model.holds['3d'].baseline]).toEqual([model.score, model.baseline]);
            HOLDS.forEach((hold) => CALL_SCORES.forEach((key) => {
                expect(Number.isFinite(model.holds[hold].score[key])).toBe(true);
                expect(Number.isFinite(model.holds[hold].baseline[key])).toBe(true);
            }));
        });

        it('reads its summary: the listing\'s scores on each hold, its four stocks, its test on past years, and a trend whose newest two nights have no 5-day result', () => {
            const { status, average_days: averageDays, picks, averages, check, trend } = summaryOf('chip-summary');
            const stocks = picks.map((pick) => pick.id);

            expect([status, averageDays, averages.days]).toEqual([statusOf(model), null, model.scored_days]);
            expect(stocks).toEqual(['AMAT', 'KLAC', 'LRCX', 'TER']);
            HOLDS.forEach((hold) => {
                const { days, call_nights: calls, trades, score, baseline, picks: gains } = averages.holds[hold];

                expect([days, calls, trades]).toEqual([model.holds[hold].days, 18, 5]);
                expect(model.holds[hold]).toMatchObject({ score: score, baseline: baseline });
                expect(Object.keys(gains)).toEqual(stocks);
                expect(check.holds[hold].years.map((each) => each.year)).toEqual([2026]);
            });
            expect(check).toMatchObject({ first: '2016-01-04', last: '2026-12-24', copies: 1000 });
            expect(trend).toHaveLength(60);
            expect(trend.filter((night) => night.baseline_call_gain_5d === null).map((night) => night.day)).toEqual(['2027-04-30', '2027-05-03']);
        });

        it('reads its summary while it was New: two nights with no buy call, so only its baseline has scores over 3 days, and nothing has any over 5', () => {
            const { status, averages, trend } = summaryOf('chip-summary-new');

            expect([status, statusOf({ ...model, scored_days: averages.days })]).toEqual(['new', 'new']);
            expect(averages.holds['3d']).toMatchObject({ days: 2, call_nights: 0, trades: 0, score: null, baseline: { call_gain: 0.003, call_wins: 0.5 } });
            expect(averages.holds['5d']).toMatchObject({ days: 0, call_nights: 0, trades: 0, score: null, baseline: null });
            expect(trend.map((night) => night.day)).toEqual(['2026-12-28', '2026-12-29']);
        });

        it('reads its track record: its own scores on the nights with a buy call alone, its baseline\'s on every night, and its plain columns the 3-day hold\'s', () => {
            const rows = track(20);

            expect(rows).toHaveLength(model.scored_days);
            expect(rows.filter((row) => row.call === 'buy')).toHaveLength(18);
            expect(holdsOf(rows).map((hold) => hold.days)).toEqual([3, 5]);
            rows.forEach((row) => CALL_SCORES.forEach((key) => {
                expect([row.score[key], row.baseline[key]]).toEqual([row.score[`${key}_3d`], row.baseline[`${key}_3d`]]);
                expect(Number.isFinite(row.baseline[key])).toBe(true);
                HOLDS.forEach((hold) => {
                    expect(row.score[`${key}_${hold}`]).toBe(row.call === 'buy' ? row.baseline[`${key}_${hold}`] : null);
                });
            }));
            expect(rows.filter((row) => row.stocks_5d === null).map((row) => row.day)).toEqual(['2027-04-30', '2027-05-03']);
        });

        it('averages its track record over every scored night, whatever average_days was sent: to the listing\'s scores on each hold, and to its summary\'s trend', () => {
            const { trend } = summaryOf('chip-summary');

            [20, 3].forEach((averageDays) => {
                const rows = track(averageDays);
                const newest = rows[rows.length - 1];

                HOLDS.forEach((hold) => CALL_SCORES.forEach((key) => {
                    expect(newest.average[`${key}_${hold}`]).toBeCloseTo(model.holds[hold].score[key], 4);
                    expect(newest.baseline_average[`${key}_${hold}`]).toBeCloseTo(model.holds[hold].baseline[key], 4);
                }));
                trend.forEach((night) => {
                    const row = rows.find((each) => each.day === night.day);

                    CALL_SCORES.forEach((key) => {
                        expect(row.average[key]).toBeCloseTo(night[key], 4);
                        expect(row.baseline_average[key]).toBeCloseTo(night[`baseline_${key}`], 4);
                    });
                });
            });
        });

        it('reads calls with none of format 21\'s columns: a buy call not scored yet, a night with its 3-day result alone, and two with both, and no word of a third hold or of call options (#395)', () => {
            const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
            const [, csv] = /```\n(day,buy_on,sell_on_3d,[^`]*)```/.exec(page);
            const [header, ...rows] = csv.trim().split('\n').map((line) => line.split(','));

            //
            // the page's calls are in format 21, so its columns are left out here
            //
            const isBefore = header.map((column) => !/_20d$|_option_/.test(column));
            const before = [header, ...rows].map((cells) => cells.filter((cell, at) => isBefore[at]).join(',')).join('\n');

            expect(read('chip-picks', { report: before }, NAME).rows).toStrictEqual([
                { day: '2027-05-07', buy_on: '2027-05-10', sell_on_3d: '2027-05-13', sell_on_5d: '2027-05-17', call: 'buy', gain_3d: null, won_3d: null, gain_5d: null, won_5d: null },
                { day: '2027-05-03', buy_on: '2027-05-04', sell_on_3d: '2027-05-07', sell_on_5d: '2027-05-11', call: null, gain_3d: -0.0033, won_3d: false, gain_5d: null, won_5d: null },
                { day: '2027-04-29', buy_on: '2027-04-30', sell_on_3d: '2027-05-05', sell_on_5d: '2027-05-07', call: null, gain_3d: -0.012175, won_3d: false, gain_5d: -0.001525, won_5d: false },
                { day: '2027-04-07', buy_on: '2027-04-08', sell_on_3d: '2027-04-13', sell_on_5d: '2027-04-15', call: null, gain_3d: 0.0213, won_3d: true, gain_5d: 0.051525, won_5d: true },
            ]);
        });
    });

    //
    // format 21 (#395): the same model's third result for each call, 20 trading
    // days on, and beside it what one call option on each of its four stocks made
    // over the same days. Its examples are format 20's with what the format adds
    //
    describe('format 21: its 20-day hold, and what one call option on each stock made over the same days (#395)', () => {
        const NAME = 'formula-chip-equipment';
        const CALL_SCORES = ['call_gain', 'call_wins'];
        const HOLDS = ['3d', '5d', '20d'];
        const [, calls] = /```\n(day,buy_on,sell_on_3d,[^`]*)```/.exec(fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8'));
        const listed = read('list', media.examples['list-format-21'].value);
        const [model] = listed.models;
        const summaryOf = (example) => read('summary', media.examples[example].value, NAME).summary;
        const track = read('track-record', media.examples['chip-track-record-20d'].value, NAME, 20).rows;

        it('reads the listing: one model, with its two scores on each of its three holds, 3 days first, its own the 3-day hold\'s', () => {
            expect(listed.format_version).toBe(21);
            expect(listed.models.map((each) => each.name)).toEqual([NAME]);
            expect(Object.keys(model.holds)).toEqual(HOLDS);
            expect(listedHolds(model).map((hold) => hold.label)).toEqual(['3 days', '5 days', '20 days']);
            expect([model.holds['3d'].score, model.holds['3d'].baseline]).toEqual([model.score, model.baseline]);
            expect(HOLDS.map((hold) => model.holds[hold].days)).toEqual([87, 85, 70]);
            HOLDS.forEach((hold) => CALL_SCORES.forEach((key) => {
                expect(Number.isFinite(model.holds[hold].score[key])).toBe(true);
                expect(Number.isFinite(model.holds[hold].baseline[key])).toBe(true);
            }));
        });

        it('reads its summary: the listing\'s scores on each hold, what the call options made on the 20-day hold alone, and a trend whose newest 17 nights have no 20-day result', () => {
            const { picks, averages, check, trend } = summaryOf('chip-summary-20d');
            const { call_nights: callNights, trades, options } = averages.holds['20d'];

            expect([Object.keys(averages.holds), Object.keys(check.holds)]).toEqual([HOLDS, HOLDS]);
            HOLDS.forEach((hold) => {
                const { days, score, baseline } = averages.holds[hold];

                expect(model.holds[hold]).toMatchObject({ days: days, score: score, baseline: baseline });
            });
            expect([callNights, trades]).toEqual([14, 2]);
            expect(['3d', '5d'].map((hold) => averages.holds[hold].options)).toEqual([null, null]);
            expect(options).toMatchObject({ days: 70, call_nights: 14, score: { call_gain: 0.1214, call_wins: 0.7857 }, baseline: { call_gain: 0.0387, call_wins: 0.5571 } });
            expect(Object.entries(options.picks).map(([id, { name }]) => ({ id: id, name: name }))).toEqual(picks);
            expect(options.picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.1629, gain: 0.0418 });
            expect(check.holds['20d']).toMatchObject({ trades: 74, gain: 0.055474, copies_as_good: 0.002, years: [{ year: 2026, trades: 5 }] });
            expect(trend.filter((night) => night.baseline_call_gain_20d === null).map((night) => night.day)).toEqual(track.slice(-17).map((row) => row.day));
        });

        it('reads its summary while it was New: no night has a 20-day result, so neither the shares nor the call options have a score, and the test on past years is there', () => {
            const { averages, check, trend } = summaryOf('chip-summary-new-20d');
            const none = { days: 0, call_nights: 0, score: null, baseline: null };

            expect(averages.holds['20d']).toMatchObject({ ...none, trades: 0, options: none });
            expect(check.holds['20d'].trades).toBe(74);
            expect(trend.map((night) => night.baseline_call_gain_20d)).toEqual([null, null]);
        });

        it('reads its track record: how many stocks have a 20-day gain, what the shares and the call options made on every night with one, and averages that come to the listing\'s and the summary\'s', () => {
            const { options } = summaryOf('chip-summary-20d').averages.holds['20d'];
            const scored = track.slice(0, -17);
            const newest = track[track.length - 1];

            expect(track).toHaveLength(model.scored_days);
            expect(holdsOf(track).map((hold) => hold.days)).toEqual([3, 5, 20]);
            expect(scored).toHaveLength(model.holds['20d'].days);
            scored.forEach((row) => {
                expect({ day: row.day, stocks: row.stocks_20d, options: Number.isFinite(row.baseline_option_gain_20d) }).toEqual({ day: row.day, stocks: 4, options: true });
                CALL_SCORES.forEach((key) => {
                    expect(row.score[`${key}_20d`]).toBe(row.call === 'buy' ? row.baseline[`${key}_20d`] : null);
                });
            });
            track.slice(-17).forEach((row) => {
                expect(row).toMatchObject({ stocks_20d: null, baseline_option_gain_20d: null, baseline: { call_gain_20d: null, call_wins_20d: null } });
            });
            CALL_SCORES.forEach((key) => {
                expect(newest.average[`${key}_20d`]).toBeCloseTo(model.holds['20d'].score[key], 4);
                expect(newest.baseline_average[`${key}_20d`]).toBeCloseTo(model.holds['20d'].baseline[key], 4);
            });
            expect(scored.reduce((total, row) => total + row.baseline_option_gain_20d, 0) / scored.length).toBeCloseTo(options.baseline.call_gain, 4);
        });

        it('reads the calls the Model API page shows, the newest first: a buy call not scored yet, then a night with its 3-day result alone, one with its 5-day result too, and one with all three, each with its call options', () => {
            //
            // the page leaves out the last asking prices, as the api does for
            // everyone but an admin, and Teradyne has no call option on two nights
            //
            const optionOf = (strike, expiry) => ({ strike: strike, expiry: expiry, last_ask: null });

            expect(read('chip-picks', { report: calls }, NAME).rows).toEqual([
                {
                    day: '2027-05-07', buy_on: '2027-05-10', sell_on_3d: '2027-05-13', sell_on_5d: '2027-05-17', sell_on_20d: '2027-06-08', call: 'buy',
                    gain_3d: null, won_3d: null, gain_5d: null, won_5d: null, gain_20d: null, won_20d: null,
                    options: { AMAT: optionOf(310, '2027-07-16'), KLAC: optionOf(145, '2027-07-16'), LRCX: optionOf(190, '2027-07-16'), TER: null },
                },
                {
                    day: '2027-05-03', buy_on: '2027-05-04', sell_on_3d: '2027-05-07', sell_on_5d: '2027-05-11', sell_on_20d: '2027-06-02', call: null,
                    gain_3d: -0.0033, won_3d: false, gain_5d: null, won_5d: null, gain_20d: null, won_20d: null,
                    options: { AMAT: optionOf(310, '2027-07-16'), KLAC: optionOf(145, '2027-07-16'), LRCX: optionOf(190, '2027-07-16'), TER: optionOf(112.5, '2027-07-16') },
                },
                {
                    day: '2027-04-29', buy_on: '2027-04-30', sell_on_3d: '2027-05-05', sell_on_5d: '2027-05-07', sell_on_20d: '2027-05-28', call: null,
                    gain_3d: -0.012175, won_3d: false, gain_5d: -0.001525, won_5d: false, gain_20d: null, won_20d: null,
                    options: { AMAT: optionOf(300, '2027-07-16'), KLAC: optionOf(145, '2027-07-16'), LRCX: optionOf(195, '2027-07-16'), TER: optionOf(112.5, '2027-07-16') },
                },
                {
                    day: '2027-04-07', buy_on: '2027-04-08', sell_on_3d: '2027-04-13', sell_on_5d: '2027-04-15', sell_on_20d: '2027-05-06', call: null,
                    gain_3d: 0.0213, won_3d: true, gain_5d: 0.051525, won_5d: true, gain_20d: 0.0572, won_20d: true,
                    options: { AMAT: optionOf(280, '2027-06-17'), KLAC: optionOf(130, '2027-06-17'), LRCX: optionOf(175, '2027-06-17'), TER: null },
                },
            ]);
        });

        it('still reads format 20\'s examples with two holds, and nothing of a third or of call options', () => {
            const [before] = read('list', media.examples['list-format-20'].value).models;
            const rows = read('track-record', media.examples['chip-track-record'].value, NAME, 20).rows;

            expect(Object.keys(before.holds)).toEqual(['3d', '5d']);
            ['chip-summary', 'chip-summary-new'].forEach((example) => {
                const { averages, check, trend } = summaryOf(example);

                expect([Object.keys(averages.holds), Object.keys(check.holds)]).toEqual([['3d', '5d'], ['3d', '5d']]);
                expect(Object.values(averages.holds).map((hold) => hold.options)).toEqual([null, null]);
                expect(trend.flatMap((night) => Object.keys(night)).filter((key) => key.endsWith('_20d'))).toEqual([]);
            });
            expect(holdsOf(rows).map((hold) => hold.days)).toEqual([3, 5]);
            rows.forEach((row) => expect('stocks_20d' in row || 'baseline_option_gain_20d' in row).toBe(false));
        });

        it('has the numbers of the examples the pages\' own tests draw: the same scores, summaries and track record, and the same calls without their prices', () => {
            const drawn = chipModelOf({ format: 21 });

            //
            // `summary` with its test on past years cut to the newest, as the
            // documented ones are
            //
            const cut = (summary) => ({
                ...summary,
                check: {
                    ...summary.check,
                    holds: Object.fromEntries(Object.entries(summary.check.holds).map(([hold, tested]) => [hold, { ...tested, years: tested.years.slice(-1) }])),
                },
            });

            ['description', 'started', 'scored_days', 'score', 'baseline', 'holds'].forEach((key) => {
                expect({ key, value: model[key] }).toEqual({ key, value: drawn[key] });
            });
            expect(summaryOf('chip-summary-20d')).toEqual(cut(chipSummaryOf({ format: 21 })));
            expect(summaryOf('chip-summary-new-20d')).toEqual(cut(chipSummaryOf({ nights: 2, format: 21 })));
            expect(media.examples['chip-track-record-20d'].value.report.trim()).toBe(chipTrackCsv({ format: 21 }).trim());
            expect(chipPicksCsv({ format: 21, prices: false }).split('\n')).toEqual(expect.arrayContaining(calls.trim().split('\n')));
        });
    });
});
