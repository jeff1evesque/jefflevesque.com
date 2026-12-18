/**
 * openapi.test.js: the three OpenAPI documents the documentation site renders.
 *
 * Each document drives a Swagger UI on the site, and its examples are what a reader
 * takes the api to answer. A document that no longer parses renders nothing; an
 * example that does not match its own schema documents a response the api does not
 * give. Neither fails anything on the site itself, so both are caught here.
 *
 * Note: under meta/, beside issue-templates.test.js and for its reason -- this is about
 *       files in the repository rather than a module in import/, so it imports nothing
 *       from import/ and moves no coverage figure. Whether the application sends the
 *       parameters these documents declare is api-url.test.js's question, and whether
 *       it can read the examples is asked in each loader's own suite.
 *
 * Note: OpenAPI 3.1 schemas are JSON Schema 2020-12, so ajv validates them as they are.
 *       'allowUnionTypes' because the documents say "a string, or null" as
 *       type: ["string", "null"], which strict mode would otherwise report through
 *       console.warn -- and setup.js fails a test on unexpected console output.
 */

const fs = require('fs');
const path = require('path');
const Ajv2020 = require('ajv/dist/2020');

const OPENAPI = path.join(__dirname, '..', '..', '..', 'documentation', 'api', 'openapi');
const SERVER = 'https://api.jefflevesque.com/v1/public';
const DOCUMENTS = ['performance', 'datalake', 'knowledge-graph', 'model'];

//
// a document as it is written: a response every operation gives -- the 429 of a
// request past the rate limit (#210) -- is written once, under components, and
// referred to by each operation
//
function rawDocumentOf(name) {
    return JSON.parse(fs.readFileSync(path.join(OPENAPI, `${name}.json`), 'utf8'));
}

//
// what a '#/...' reference points at, in `document`
//
function pointedAt(document, ref) {
    return ref.slice(2).split('/').reduce((node, key) => node[key], document);
}

//
// a document as Swagger UI reads it, each operation's referred response in its
// place, so the checks below read every response alike
//
function documentOf(name) {
    const document = rawDocumentOf(name);

    Object.values(document.paths).forEach((item) => {
        Object.values(item).forEach((operation) => {
            Object.entries(operation.responses || {}).forEach(([status, response]) => {
                if (response && typeof response.$ref === 'string' && response.$ref.startsWith('#/')) {
                    operation.responses[status] = pointedAt(document, response.$ref);
                }
            });
        });
    });

    return document;
}

//
// the one format a document names: an ISO 8601 date-time, which the performance
// api's End takes. With its offset, since End names an instant and the api refuses
// one without -- strict mode refuses a format it was not told of, rather than
// ignoring it.
//
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

function ajv() {
    return new Ajv2020({
        strict: true,
        allowUnionTypes: true,
        allErrors: true,
        formats: { 'date-time': DATE_TIME },
    });
}

//
// every example in a media type object -- or in a parameter, which carries them the
// same way -- named: the single 'example', or each of 'examples' by its key.
//
function examplesOf(media) {
    const named = Object.entries(media.examples || {}).map(([name, e]) => [name, e.value]);

    return 'example' in media ? [['example', media.example], ...named] : named;
}

function operationsOf(document) {
    return Object.entries(document.paths).flatMap(([route, item]) =>
        Object.entries(item).map(([method, operation]) => ({ route, method, operation }))
    );
}

describe.each(DOCUMENTS)('%s.json', (name) => {
    const document = documentOf(name);

    it('declares OpenAPI 3.1', () => {
        expect(document.openapi).toMatch(/^3\.1\.\d+$/);
    });

    it('names itself', () => {
        expect(document.info.title).toBeTruthy();
        expect(document.info.version).toBe('v1');
    });

    it('is served from the public api, and only from there', () => {
        //
        // Swagger UI sends Try it out to the first server, so a stale or local one here
        // would send the reader's requests somewhere else.
        //
        expect(document.servers).toEqual([{ url: SERVER }]);
    });

    it('offers only GET', () => {
        //
        // the apis answer a plain GET from any origin, and refuse the CORS preflight
        // any other method would need -- a documented POST could not be tried.
        //
        operationsOf(document).forEach(({ route, method }) => {
            expect({ route, method }).toEqual({ route, method: 'get' });
        });
    });

    it('takes its parameters from the query string or the path, each described', () => {
        operationsOf(document).forEach(({ route, operation }) => {
            (operation.parameters || []).forEach(parameter => {
                expect(['query', 'path']).toContain(parameter.in);
                expect(parameter.description).toBeTruthy();

                //
                // a path parameter is part of the address rather than something
                // that can be left off, and OpenAPI requires it be declared so.
                // Swagger UI reads it too: an optional one renders a field the
                // reader can clear into a url that does not exist.
                //
                if (parameter.in === 'path') {
                    expect({ parameter: parameter.name, required: parameter.required })
                        .toEqual({ parameter: parameter.name, required: true });
                    expect(route).toContain(`{${parameter.name}}`);
                }
            });
        });
    });

    it('declares a parameter for every templated segment in its route', () => {
        //
        // the other direction: a '{graph}' in the path with no parameter behind
        // it is a route Swagger UI cannot build a request for.
        //
        operationsOf(document).forEach(({ route, operation }) => {
            const templated = [...route.matchAll(/{([^}]+)}/g)].map(([, name]) => name);
            const declared = (operation.parameters || [])
                .filter(parameter => parameter.in === 'path')
                .map(parameter => parameter.name);

            expect({ route, templated: templated.sort() }).toEqual({ route, templated: declared.sort() });
        });
    });

    it('shows an example of every successful response', () => {
        //
        // successful is a 200 or, where the answer is where to find something
        // rather than the thing itself, a 302 -- the performance archive's
        // files, which are served by the website.
        //
        operationsOf(document).forEach(({ route, operation }) => {
            const success = operation.responses['200'] || operation.responses['302'];

            expect({ route, success: Boolean(success) }).toEqual({ route, success: true });
            expect(examplesOf(success.content['application/json']).length).toBeGreaterThan(0);
        });
    });

    it('says where every redirect points', () => {
        //
        // a 302 is only an answer together with its Location, and Swagger UI
        // renders the headers a response declares -- undeclared, the page would
        // document a redirect to nowhere.
        //
        operationsOf(document).forEach(({ route, operation }) => {
            Object.entries(operation.responses)
                .filter(([status]) => status.startsWith('3'))
                .forEach(([status, response]) => {
                    const location = (response.headers || {}).Location || {};

                    expect({ route, status, described: Boolean(location.description), schema: location.schema })
                        .toEqual({ route, status, described: true, schema: { type: 'string' } });
                });
        });
    });

    it('answers every response, errors included, in the report envelope', () => {
        operationsOf(document).forEach(({ operation }) => {
            Object.entries(operation.responses).forEach(([status, response]) => {
                const schema = response.content['application/json'].schema;
                expect({ status, required: schema.required }).toEqual({ status, required: ['report'] });
            });
        });
    });

    it('answers every operation with a 429 past the rate limit, written once and shared (#210)', () => {
        operationsOf(rawDocumentOf(name)).forEach(({ route, operation }) => {
            expect({ route, ref: (operation.responses['429'] || {}).$ref })
                .toEqual({ route, ref: '#/components/responses/RateLimited' });
        });
    });

    it('says in that 429 how long to wait, and the limit and window in force (#210)', () => {
        //
        // a caller reads the numbers from the answer, so a change to the limit or
        // its window needs no change in a client
        //
        const limited = document.components.responses.RateLimited;
        const wait = limited.headers['Retry-After'];
        const [[, example]] = examplesOf(limited.content['application/json']);

        expect(wait.description).toBeTruthy();
        expect(wait.schema).toEqual({ type: 'integer' });
        expect(Object.keys(example.report).sort()).toEqual(['error', 'limit', 'window_seconds']);
    });

    it('has examples that match their own schemas', () => {
        operationsOf(document).forEach(({ operation }) => {
            Object.entries(operation.responses).forEach(([status, response]) => {
                const media = response.content['application/json'];
                const validate = ajv().compile(media.schema);

                examplesOf(media).forEach(([example, value]) => {
                    const valid = validate(value);
                    expect({ status, example, errors: valid ? null : validate.errors })
                        .toEqual({ status, example, errors: null });
                });
            });
        });
    });

    it('has parameter examples that match their own schemas', () => {
        operationsOf(document).forEach(({ operation }) => {
            (operation.parameters || []).forEach(parameter => {
                //
                // a parameter is described either by a schema of its own or, for a
                // structured one like the datalake's Scale, by a media type. Either
                // way it carries a single 'example', or several named ones.
                //
                const source = parameter.content ? parameter.content['application/json'] : parameter;
                const validate = ajv().compile(source.schema);
                const examples = examplesOf(source);

                //
                // an unexemplified parameter used to fail the validation below, by
                // way of an undefined example. Asserted rather than left implicit,
                // now that a parameter can carry its examples either way.
                //
                expect({ parameter: parameter.name, exemplified: examples.length > 0 })
                    .toEqual({ parameter: parameter.name, exemplified: true });

                examples.forEach(([example, value]) => {
                    expect({ parameter: parameter.name, example, valid: validate(value) })
                        .toEqual({ parameter: parameter.name, example, valid: true });
                });
            });
        });
    });

    it('gives each parameter, header and response one example or named ones, never both (#348)', () => {
        //
        // OpenAPI allows either, not both. Named examples written in place of a
        // single one leave the document invalid if the single one stays behind.
        //
        operationsOf(document).forEach(({ route, operation }) => {
            const holders = [
                ...(operation.parameters || []).flatMap((parameter) => [
                    [parameter.name, parameter],
                    ...Object.values(parameter.content || {}).map((media) => [parameter.name, media]),
                ]),
                ...Object.entries(operation.responses).flatMap(([status, response]) => [
                    ...Object.entries(response.headers || {}).map(([header, value]) => [`${status} ${header}`, value]),
                    ...Object.values(response.content || {}).map((media) => [status, media]),
                ]),
            ];

            holders.forEach(([at, holder]) => {
                expect({ route, at, both: 'example' in holder && 'examples' in holder })
                    .toEqual({ route, at, both: false });
            });
        });
    });
});

describe('model.json, from format 2 on (#263)', () => {
    const responses = documentOf('model').paths['/model'].get.responses;
    const media = responses['200'].content['application/json'];
    const listing = media.schema.properties.report.anyOf[0];
    const model = listing.properties.models.items;

    it('documents on each model whether its live version was taken down, and when and by which check', () => {
        const down = model.properties.down;

        expect(down.type).toEqual(['object', 'null']);
        expect(down.required).toEqual(['since', 'days', 'in_a_row']);
        expect(model.required).not.toContain('down');
    });

    it('documents on each model how close each check is to taking it down', () => {
        const behind = model.properties.behind;

        expect(behind.type).toBe('array');
        expect(behind.items.required).toEqual(['days', 'in_a_row', 'limit']);
        expect(behind.items.properties.in_a_row.type).toEqual(['integer', 'null']);
        expect(model.required).not.toContain('behind');
    });

    it('names format 2, the track record\'s two columns, and what live is for a model taken down', () => {
        expect(listing.properties.format_version.description).toMatch(/2: a model's down and behind, and a track record's down_days and down_in_a_row/);
        expect(responses['200'].description).toMatch(/down_days and down_in_a_row/);
        expect(model.properties.live.description).toMatch(/taken down/);
    });

    it('shows a model taken down in the listing\'s example, and the two columns in the track record\'s', () => {
        //
        // a listing of format 3 since #279, which still holds what format 2 added
        //
        const models = media.examples.list.value.report.models;

        expect(media.examples.list.value.report.format_version).toBeGreaterThanOrEqual(2);
        expect(models.filter((each) => each.down)).toHaveLength(1);
        expect(media.examples['track-record'].value.report.split('\n')[0]).toMatch(/,down_days,down_in_a_row$/);
    });
});

describe('model.json, from format 3 on (#279)', () => {
    const operation = documentOf('model').paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const listing = media.schema.properties.report.anyOf[0];
    const model = listing.properties.models.items;
    const parameter = (name) => operation.parameters.find((each) => each.name === name);
    const headerOf = (example) => media.examples[example].value.report.split('\n')[0].split(',');
    const errors = (status) => Object.values(operation.responses[status].content['application/json'].examples)
        .map((example) => example.value.report.error);

    it('asks for no picks on the public path, nor takes a Ticker: the picks are a signed-in reader\'s (#290)', () => {
        expect(parameter('Report').schema.enum).toEqual(['summary', 'history', 'track-record']);
        expect(parameter('Ticker')).toBeUndefined();
        expect(Object.keys(media.examples)).not.toContain('picks');
        expect(operation.description).toMatch(/Report=picks is a 403 here: an options model's picks are for signed-in readers, on \/v1\/private\/model/);
    });

    it('says a task\'s scores, and keeps the four stock scores required beside the three it adds', () => {
        const task = listing.properties.tasks.items;

        expect(task.properties.scores).toMatchObject({ type: 'array', items: { type: 'string' } });
        expect(task.required).not.toContain('scores');
        ['score', 'baseline'].forEach((side) => {
            expect(model.properties[side].required).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
            ['profit_auc', 'top10_gain', 'top10_wins'].forEach((key) => {
                expect(model.properties[side].properties[key].type).toEqual(['number', 'null']);
            });
        });
    });

    it('says which hold a take-down and each check ran on, a whole number of days or null, and need not', () => {
        const down = model.properties.down;
        const check = model.properties.behind.items;

        [down, check].forEach((each) => {
            expect(each.properties.hold).toMatchObject({ type: ['integer', 'null'], minimum: 1 });
            expect(each.required).not.toContain('hold');
        });
    });

    it('names format 3, and what it added', () => {
        expect(listing.properties.format_version.description).toMatch(/3: a task's scores; the top 10's scores, profit_auc and an options model's track record's hold columns; the hold of down and of each check in behind; and the picks/);
    });

    it('describes an options model\'s track record\'s holds', () => {
        const described = operation.responses['200'].description;

        expect(described).toMatch(/<score>_1d, <score>_5d and <score>_20d/);
        expect(described).toMatch(/Its plain columns repeat the 1-day hold's/);
    });

    it('leaves the picks\' columns to the Model API page, which names every one for signed-in readers (#290)', () => {
        const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
        const section = page.slice(page.indexOf('## Signed-in readers: the picks'), page.indexOf('## Errors'));

        expect(section).toMatch(/^## Signed-in readers: the picks\n\n`GET https:\/\/api\.jefflevesque\.com\/v1\/private\/model\?Model=<name>&Report=picks`/);
        expect(section).toContain('Authorization: Bearer <ID token>');
        ['day', 'hold', 'rank', 'ticker', 'contract', 'call_put', 'strike', 'expiry', 'buy_on', 'sell_on',
            'last_bid', 'last_ask', 'chance', 'usual_chance', 'gain_low', 'gain_middle', 'gain_high']
            .forEach((column) => expect(section).toContain(`\`${column}\``));
        expect(operation.responses['200'].description).not.toMatch(/picks, an options model's picks/);
    });

    it('shows a listing of both tasks, and an options model\'s track record with a set of columns for each hold', () => {
        const report = media.examples.list.value.report;
        const options = report.tasks.find((task) => task.scores.includes('profit_auc'));

        expect(report.format_version).toBe(3);
        expect(options.scores).toEqual(['loss', 'profit_auc', 'top10_gain', 'top10_wins']);
        expect(report.tasks.find((task) => task.id === 'next-day').scores)
            .toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up', 'top10_gain', 'top10_wins']);
        expect(report.models.filter((each) => each.task === options.id).map((each) => each.name)).toEqual(['pt-options']);
        ['_1d', '_5d', '_20d'].forEach((hold) => {
            expect(headerOf('option-picks-track-record')).toEqual(expect.arrayContaining([`loss${hold}`, `top10_gain${hold}`, `baseline_profit_auc${hold}`]));
        });
    });

    it('answers what is wrong with a request, and the picks with a 403, in the api\'s own words (#290)', () => {
        expect(errors('400')).toEqual([
            'Model and Report go together, and Report is summary, history, track-record or picks.',
            'Model, Report and Ticker are the only parameters.',
            'Model, Report and Ticker may each be given once.',
        ]);
        expect(errors('403')).toEqual(['The picks are for signed-in readers, at /v1/private/model.']);
        expect(errors('404')).toEqual(['There is no model named nope.']);
    });

    it('says the api serves scores alone, and the picks to signed-in readers on a path of their own (#290)', () => {
        expect(documentOf('model').info.description).toMatch(/Scores alone: an options model's nightly picks are served to signed-in readers, on \/v1\/private\/model/);
    });
});

describe('model.json, from format 5 on (#300)', () => {
    const operation = documentOf('model').paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const listing = media.schema.properties.report.anyOf[0];
    const model = listing.properties.models.items;
    const headerOf = (example) => media.examples[example].value.report.split('\n')[0].split(',');

    //
    // a stock model's scores, as its track record writes them, and the ones
    // Combined has: every one but the top 10's
    //
    const STOCK = ['loss', 'auc_up', 'auc_beats', 'acc_up', 'top10_gain', 'top10_wins', 'up_log_loss', 'beats_log_loss', 'move_pinball'];
    const COMBINED = ['loss', 'auc_up', 'auc_beats', 'acc_up', 'up_log_loss', 'beats_log_loss', 'move_pinball'];
    const PARTS = ['up_log_loss', 'beats_log_loss', 'move_pinball'];
    const named = (scores) => [...scores, ...scores.map((score) => `baseline_${score}`)];

    //
    // the format 5 track record's rows, each keyed by its header, every cell as
    // written: an empty one is a result not in yet
    //
    const header = headerOf('track-record-holds');
    const rows = media.examples['track-record-holds'].value.report.trim().split('\n').slice(1)
        .map((line) => Object.fromEntries(line.split(',').map((cell, at) => [header[at], cell])));
    const report = media.examples['list-holds'].value.report;
    const held = report.models.find((each) => each.name === 'tables-gnn-2');

    it('names format 5, and what it added', () => {
        expect(listing.properties.format_version.description).toMatch(/5: a stock model's track record's hold and Combined columns, and its down_hold; the hold of a stock model's down and of each check in its behind; and each model's holds/);
    });

    it('documents each model\'s scores on each hold, which a listing before format 5 has none of', () => {
        //
        // a stock or options model's holds, the first of the three shapes a
        // model's holds take, since a home-values model's are months (#350) and
        // the 5-minute model's minutes (#361)
        //
        const holds = model.properties.holds;
        const [days] = holds.anyOf;

        expect(holds.type).toBe('object');
        expect(days.required).toEqual(['1d', '5d', '20d']);
        expect(Object.keys(days.properties)).toEqual(['1d', '5d', '20d', 'combined']);
        expect(model.required).not.toContain('holds');
        Object.entries(days.properties).forEach(([key, hold]) => {
            expect({ key, required: hold.required }).toEqual({ key, required: ['days', 'score', 'baseline'] });
            expect(hold.properties.days).toMatchObject({ type: 'integer', minimum: 0 });
            ['score', 'baseline'].forEach((side) => {
                expect({ key, side, type: hold.properties[side].type }).toEqual({ key, side, type: ['object', 'null'] });
            });
        });
        expect(days.properties.combined.description).toMatch(/no top10_gain or top10_wins/);
        expect(model.properties.score.description).toMatch(/An options model's are its 1-day hold's, and from format 5 a stock model's are too/);
    });

    it('says a stock model\'s take-down and each of its checks name their hold, and a take-down for not_ahead none', () => {
        const down = model.properties.down.properties.hold.description;
        const check = model.properties.behind.items.properties.hold.description;

        [down, check].forEach((each) => expect(each).toMatch(/and from format 5 for a stock model too/));
        expect(down).toMatch(/a take-down for worse or track_record names the hold it was on, and one for not_ahead names none, since an attempt is judged on the 1-day hold/);
        expect(model.properties.behind.description).toMatch(/and a stock model from format 5/);
    });

    it('describes a stock model\'s holds, its track record\'s columns for each and for Combined, and its down_hold', () => {
        const described = operation.responses['200'].description;

        expect(described).toMatch(/From format 5, a stock model's track record has a set of columns for each hold too/);
        expect(described).toMatch(/stocks, all_gain and each score, loss's three parts among them/);
        expect(described).toMatch(/The _1d columns repeat the plain ones/);
        expect(described).toMatch(/columns ending _combined: loss, up_log_loss, beats_log_loss, move_pinball, auc_up, auc_beats and acc_up, each the average of the day's 1, 5 and 20-day ones/);
        expect(described).toMatch(/The top 10 has no Combined: a 20-day gain and a 1-day gain aren't the same kind of number/);
        expect(described).toMatch(/And it has down_hold/);
        expect(described).toMatch(/from 9:40 AM on the next trading day to 3:40 PM 5 or 20 trading days later/);
        expect(described).toMatch(/An attempt is still judged on the 1-day hold alone, so a stock model's history is as it was/);
    });

    it('shows a format 5 listing: the stock task renamed under its id, and each model\'s holds, Combined a stock model\'s alone', () => {
        const stocks = report.tasks.find((task) => task.id === 'next-day-move');

        expect(report.format_version).toBe(5);
        expect(media.examples.list.value.report.format_version).toBe(3);
        expect(stocks.name).toBe('Stock moves');
        expect(stocks.description).toMatch(/to 3:40 PM that day, or 5 or 20 trading days later/);
        expect(report.models.map((each) => each.task).sort()).toEqual(['next-day-move', 'option-picks']);
        report.models.forEach((each) => {
            const holds = each.task === 'next-day-move' ? ['1d', '5d', '20d', 'combined'] : ['1d', '5d', '20d'];

            expect({ name: each.name, holds: Object.keys(each.holds) }).toEqual({ name: each.name, holds: holds });
            expect(each.holds['1d'].days).toBe(each.scored_days);
            ['score', 'baseline'].forEach((side) => {
                Object.entries(each.holds['1d'][side]).forEach(([key, value]) => {
                    expect({ name: each.name, side, key, value: each[side][key] }).toEqual({ name: each.name, side, key, value });
                });
            });
            expect(each.behind.map((check) => check.hold)).toEqual([1, 1, 1, 5, 5, 5, 20, 20, 20]);
        });
    });

    it('shows a stock model\'s format 5 track record: every column it had, each hold\'s, Combined\'s with no top 10, and down_hold', () => {
        expect(header).toEqual(expect.arrayContaining(headerOf('track-record')));
        ['_1d', '_5d', '_20d'].forEach((hold) => {
            expect(header).toEqual(expect.arrayContaining(['stocks', 'all_gain', ...named(STOCK)].map((name) => `${name}${hold}`)));
        });
        expect(header).toEqual(expect.arrayContaining(named(COMBINED).map((name) => `${name}_combined`)));
        expect(header.filter((name) => name.endsWith('_combined') && name.includes('top10'))).toEqual([]);
        expect(header).toEqual(expect.arrayContaining(['stocks', 'all_gain', 'down_days', 'down_in_a_row', 'down_hold']));
        expect(rows.every((row) => header.every((name) => name in row))).toBe(true);
    });

    it('repeats the plain columns as the 1-day hold\'s', () => {
        rows.forEach((row) => {
            ['stocks', 'all_gain', ...named(STOCK)].forEach((name) => {
                expect({ day: row.day, name, cell: row[`${name}_1d`] }).toEqual({ day: row.day, name, cell: row[name] });
            });
        });
    });

    it('leaves the newest five days\' 5-day columns empty, and every 20-day and Combined one, their results not in yet', () => {
        const empty = (row, end) => header.filter((name) => name.endsWith(end)).every((name) => row[name] === '');
        const full = (row, end) => header.filter((name) => name.endsWith(end)).every((name) => row[name] !== '');

        rows.forEach((row, at) => {
            const newest = at >= rows.length - 5;

            expect({ day: row.day, in: full(row, '_5d'), out: empty(row, '_5d') }).toEqual({ day: row.day, in: !newest, out: newest });
            expect({ day: row.day, twenty: empty(row, '_20d'), combined: empty(row, '_combined') }).toEqual({ day: row.day, twenty: true, combined: true });
        });
        expect(rows.filter((row) => row.loss_5d !== '')).toHaveLength(5);
    });

    it('adds up loss\'s three parts to its loss on every hold and Combined, the baseline\'s as well', () => {
        rows.forEach((row) => {
            ['', 'baseline_'].forEach((prefix) => {
                ['', '_1d', '_5d', '_20d', '_combined'].forEach((end) => {
                    const loss = row[`${prefix}loss${end}`];
                    const parts = PARTS.map((part) => row[`${prefix}${part}${end}`]);
                    const adds = loss === ''
                        ? parts.every((part) => part === '')
                        : Math.abs(parts.reduce((total, part) => total + Number(part), 0) - Number(loss)) < 0.00005;

                    expect({ day: row.day, prefix, end, adds }).toEqual({ day: row.day, prefix, end, adds: true });
                });
            });
        });
    });

    it('counts and averages each of the listing\'s holds over the track record\'s days with its result in', () => {
        expect(held.scored_days).toBe(rows.length);
        ['1d', '5d', '20d', 'combined'].forEach((hold) => {
            const scored = rows.filter((row) => row[`loss_${hold}`] !== '').slice(-report.average_days);

            expect({ hold, days: held.holds[hold].days }).toEqual({ hold, days: scored.length });

            [['score', ''], ['baseline', 'baseline_']].forEach(([side, prefix]) => {
                if (!scored.length) {
                    expect({ hold, side, scores: held.holds[hold][side] }).toEqual({ hold, side, scores: null });
                    return;
                }

                Object.entries(held.holds[hold][side]).forEach(([key, value]) => {
                    const mean = scored.reduce((total, row) => total + Number(row[`${prefix}${key}_${hold}`]), 0) / scored.length;

                    expect({ hold, side, key, close: Math.abs(mean - value) < 0.000005 }).toEqual({ hold, side, key, close: true });
                });
            });
        });
    });
});

describe('model.json, from format 10 on (#326)', () => {
    const media = documentOf('model').paths['/model'].get.responses['200'].content['application/json'];
    const live = media.schema.properties.report.anyOf[0].properties.models.items.properties.live;
    const report = media.examples['list-held-out'].value.report;
    const held = Object.fromEntries(report.models.map((each) => [each.name, each.live.held_out]));

    it('documents on each live version how it did on the days its go-live was decided on, beside the version it replaced and the baseline', () => {
        const heldOut = live.properties.held_out;

        expect(heldOut.type).toEqual(['object', 'null']);
        expect(heldOut.required).toEqual(['days', 'loss', 'replaced_loss', 'baseline_loss']);
        expect(heldOut.properties.replaced_loss.type).toEqual(['number', 'null']);
        expect(heldOut.description).toMatch(/^From format 10/);
        expect(live.required).not.toContain('held_out');
    });

    it('shows it in a listing of format 10: one go-live ahead of the version it replaced, which sets the alarm off, and one ahead of the baseline alone', () => {
        const ahead = (each) => each.loss < each.replaced_loss && each.loss < each.baseline_loss;

        expect(report.format_version).toBe(10);
        expect(Object.values(held).map((each) => each.days.length)).toEqual([3, 3]);
        expect(Object.values(held).every((each) => each.loss < each.baseline_loss)).toBe(true);
        expect([ahead(held['pt-options']), ahead(held['pt-gnn'])]).toEqual([true, false]);
    });
});

describe('model.json, formats 6 to 10, and a history\'s lists of days (#330)', () => {
    const responses = documentOf('model').paths['/model'].get.responses;
    const media = responses['200'].content['application/json'];
    const listed = media.schema.properties.report.anyOf[0].properties.format_version.description;
    const LISTS = ['studied_days', 'stopping_days', 'unpicked_days', 'skipped_days', 'pending_days', 'trained_again_days'];

    //
    // the format 9 history's rows, each keyed by its header, every cell as written
    //
    const [header, ...lines] = media.examples['history-days'].value.report.trim().split('\n');
    const rows = lines.map((line) => Object.fromEntries(line.split(',').map((cell, at) => [header.split(',')[at], cell])));

    it('names formats 6 to 10, and what each added', () => {
        expect(listed).toMatch(/6: training again: a history's trained_again, trained_again_seconds, stopping_tested_loss and stopping_again_loss; a track record's tested_ scores; live's fine_tune; and live's days/);
        expect(listed).toMatch(/7: the 5-minute task, next-5-minutes, and its reports' columns\./);
        expect(listed).toMatch(/8: a history's studied_days, stopping_days, skipped_days, pending_days and trained_again_days\./);
        expect(listed).toMatch(/9: a history's unpicked_days, and its skipped_days counted from the attempt's oldest day to learn from/);
        expect(listed).toMatch(/10: live's held_out\./);
    });

    it('describes a history\'s attempt, and each of its lists of days with the format that added it', () => {
        const said = responses['200'].description;

        expect(said).toMatch(/went_live, true when it replaced the live version; attempt, the attempt's name/);
        expect(said).toMatch(/from format 8, five lists of days, each YYYY-MM-DD with a space between them, empty for attempts made before format 8: studied_days/);
        expect(said).toMatch(/from format 9, unpicked_days/);
        LISTS.forEach((list) => expect({ list, said: said.includes(`${list}, `) }).toEqual({ list, said: true }));
    });

    it('shows them in a history of format 9: each a list of days or empty, none before format 8, and the second run\'s days where it had one', () => {
        const DAYS = /^(\d{4}-\d{2}-\d{2}( \d{4}-\d{2}-\d{2})*)?$/;
        const listing = rows.filter((row) => row.studied_days);

        expect(header.split(',')).toEqual(expect.arrayContaining(['attempt', ...LISTS]));
        rows.forEach((row) => LISTS.forEach((list) => expect({ day: row.day, list, days: DAYS.test(row[list]) }).toEqual({ day: row.day, list, days: true })));
        expect(LISTS.map((list) => rows[0][list])).toEqual(['', '', '', '', '', '']);
        expect(listing.length).toBeGreaterThan(0);
        expect(listing.map((row) => Boolean(row.trained_again_days))).toEqual(listing.map((row) => Boolean(row.trained_again_seconds)));
        expect(listing.some((row) => row.trained_again_days)).toBe(true);
    });
});

describe('model.json, the scores nothing reads, and the listing\'s updated (#332)', () => {
    const responses = documentOf('model').paths['/model'].get.responses;
    const media = responses['200'].content['application/json'];
    const listing = media.schema.properties.report.anyOf[0];

    //
    // the scores a history and a track record carry beyond each task's own and
    // loss's parts: a stock model's 16 and an options model's 2
    //
    const STOCK = [
        'share_up', 'up_brier', 'up_precision', 'up_recall', 'up_f1',
        'beats_brier', 'beats_accuracy', 'beats_precision', 'beats_recall', 'beats_f1',
        'move_pinball_p10', 'move_pinball_p50', 'move_pinball_p90',
        'move_inside_p10_p90', 'move_auc_bigger_than_expected', 'move_rank_correlation',
    ];
    const OPTIONS = ['share_profit', 'gain_inside_p10_p90'];

    it('names each score a history and a track record carry beyond the task\'s, and says nothing reads them or decides by them', () => {
        const said = responses['200'].description;

        [...STOCK, ...OPTIONS].forEach((score) => expect({ score, named: new RegExp(`\\b${score}\\b`).test(said) }).toEqual({ score, named: true }));
        expect(said).toMatch(/A history and a track record carry more scores, which nothing on the site reads and none of which decides anything: going live and taking a version down go by loss\./);
    });

    it('describes the listing\'s updated, a date-time a listing need not carry, and shows it in the format 10 example', () => {
        expect(listing.properties.updated).toMatchObject({ type: 'string', format: 'date-time' });
        expect(listing.required).not.toContain('updated');
        expect(media.examples['list-held-out'].value.report.updated).toBe('2026-10-30T10:58:39+00:00');
    });
});

describe('model.json, loss\'s three parts (#265)', () => {
    const PARTS = ['up_log_loss', 'beats_log_loss', 'move_pinball'];
    const responses = documentOf('model').paths['/model'].get.responses;
    const examples = responses['200'].content['application/json'].examples;

    //
    // an example csv's rows, each keyed by its header
    //
    function rowsOf(report) {
        const [header, ...lines] = examples[report].value.report.trim().split('\n').map((line) => line.split(','));

        return lines.map((cells) => Object.fromEntries(header.map((name, at) => [name, cells[at]])));
    }

    it('says loss is the three added up, and names each one\'s column', () => {
        expect(responses['200'].description).toMatch(/Loss is three scores added up/);
        PARTS.forEach((part) => expect(responses['200'].description).toContain(part));
    });

    it.each([['history', ['attempt_', 'live_', 'baseline_']], ['track-record', ['', 'baseline_']]])(
        'shows each part in the %s\'s example, under every prefix, adding up to its loss',
        (report, prefixes) => {
            rowsOf(report).forEach((row) => {
                prefixes.forEach((prefix) => {
                    const parts = PARTS.reduce((total, part) => total + Number(row[`${prefix}${part}`]), 0);

                    expect({ report, day: row.day, prefix, gap: Math.abs(parts - Number(row[`${prefix}loss`])) < 0.00005 })
                        .toEqual({ report, day: row.day, prefix, gap: true });
                });
            });
        },
    );
});

//
// formats 11 and 12 (#350): why an attempt went live or was kept back; a
// home-values model, which counts months where the others count days; and the
// rates models' rates. Each format 12 example is held to what the data will
// have, and the Model API page to what the issue says it adds
//
describe('model.json, formats 11 and 12 (#350)', () => {
    const operation = documentOf('model').paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const listing = media.schema.properties.report.anyOf[0];
    const model = listing.properties.models.items;
    const live = model.properties.live;
    const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const flat = (text) => text.replace(/\s+/g, ' ');
    const report = media.examples['list-format-12'].value.report;
    const named = (name) => report.models.find((each) => each.name === name);
    const headerOf = (example) => media.examples[example].value.report.split('\n')[0].split(',');
    const rowsOf = (example) => csvRowsOf(media.examples[example].value.report);
    const LOSSES = ['loss', 'baseline_loss', 'no_change_loss', 'carried_loss'];
    const NO_RATES = ['no_rates_loss', 'no_rates_auc_up', 'no_rates_auc_beats', 'no_rates_acc_up'];

    //
    // the month `n` months after `month`, each written YYYY-MM-01
    //
    function monthsAfter(month, n) {
        const [year, at] = month.split('-').map(Number);
        const months = year * 12 + at - 1 + n;

        return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, '0')}-01`;
    }

    //
    // the better of the two simple guesses, on a row's hold that has a loss
    //
    function betterGuess(row, end) {
        return Math.min(Number(row[`no_change_loss${end}`]), Number(row[`carried_loss${end}`]));
    }

    it('names formats 11 and 12, and what each added', () => {
        const listed = listing.properties.format_version.description;

        expect(listed).toMatch(/11: a history's reason, and live's held_out's: why an attempt went live or was kept back/);
        expect(listed).toMatch(/12: the home-values task, home-values, and its model's listing entry and reports by month/);
        expect(listed).toMatch(/a rates model's rates in the listing, and rates and no_rates_<score> in its history/);
        expect(page).toMatch(/\| 11 \| a history's `reason`, and `live`'s `held_out`'s/);
        expect(page).toMatch(/\| 12 \| the home-values task, `home-values`/);
    });

    it('names each reason an attempt went live or was kept back, and what the rule before format 11 decided', () => {
        const reason = live.properties.held_out.properties.reason;

        expect(said).toMatch(/From format 11, reason, after went_live: why the attempt went live or was kept back\./);
        expect(said).toMatch(/same_for_every_stock: it was kept back, though ahead of the baseline, for giving every stock the same answer\./);
        expect(said).toMatch(/From format 12, same_for_every_zip: a home-values model's kept back/);
        expect(said).toMatch(/ahead_of_live, it went live for beating the live version, not the baseline; behind_live, it was kept back for losing to the live version, though ahead of the baseline; or first/);
        ['ahead_of_baseline', 'behind_baseline', 'same_for_every_stock', 'same_for_every_zip', 'ahead_of_live', 'behind_live']
            .forEach((each) => expect({ each, page: page.includes(`| \`${each}\` |`) || page.includes(`\`${each}\`, it`) }).toEqual({ each, page: true }));
        expect(reason.enum).toEqual(['ahead_of_baseline', 'ahead_of_live', 'first']);
        expect(reason.description).toMatch(/^From format 11/);
        expect(live.properties.held_out.required).not.toContain('reason');
    });

    it('takes monthly as a live version\'s kind and a history\'s, a home-values model\'s monthly retrain', () => {
        expect(live.properties.kind.enum).toEqual(['first', 'nightly', 'weekly', 'monthly']);
        expect(said).toMatch(/kind, nightly for a nightly update or weekly for a weekly retrain, or from format 12, monthly, a home-values model's monthly retrain;/);
        expect(flat(page)).toContain('`kind`, `nightly` for a nightly update or `weekly` for a weekly retrain, or from format 12, `monthly`');
    });

    it('documents a home-values model\'s holds in months, beside the others\' in days, and refuses a set of either that is not whole', () => {
        const holds = model.properties.holds;
        const [, months] = holds.anyOf;
        const valid = ajv().compile(holds);
        const hold = { days: 0, score: null, baseline: null };

        //
        // a fourth shape since the option-pairs models' (#365), 20 and 30 days,
        // and a fifth since the weather model's (#370), 2 weeks
        //
        expect(holds.anyOf).toHaveLength(5);
        expect(months.required).toEqual(['1m', '3m', '12m']);
        expect(Object.keys(months.properties)).toEqual(['1m', '3m', '12m']);
        Object.values(months.properties).forEach((each) => expect(each.required).toEqual(['days', 'score', 'baseline']));
        expect(months.properties['3m'].description).toMatch(/once January 2027 counts, from Feb 20, 2027/);
        expect(months.properties['12m'].description).toMatch(/once October 2027 counts, from Nov 20, 2027/);
        expect(valid({ '1m': hold, '3m': hold, '12m': hold })).toBe(true);
        expect(valid({ '1d': hold, '5d': hold, '20d': hold })).toBe(true);
        expect(valid({ '1m': hold, '3m': hold })).toBe(false);
        expect(flat(page)).toContain('Here `m` means months, unlike the 5-minute task\'s `5m`, `15m` and `30m`');
    });

    it('documents a rates model\'s rates, left out until its live version reads them, with the credit for each source', () => {
        const rates = model.properties.rates;
        const rate = rates.properties.rates.items;

        expect(model.required).not.toContain('rates');
        expect(rates.required).toEqual(['day', 'rates']);
        expect(rate.required).toEqual(['series', 'level', 'change_1w', 'change_4w', 'date']);
        expect(rate.properties.series.enum).toEqual(['apor_30y', 'apor_15y', 'prime']);
        expect(rates.description).toMatch(/Left out until the model's live version reads the rates\. Mortgage rates: the CFPB\. Prime rate: the Federal Reserve\.$/);
        expect(page).toContain('Mortgage rates: the CFPB. Prime rate: the Federal Reserve.');
    });

    it('names each rates model\'s no_rates_ columns, and a home-values model\'s columns in its history and its track record', () => {
        [...NO_RATES, 'no_rates_profit_auc', 'no_rates_top10_gain', 'no_rates_top10_wins'].forEach((column) => {
            expect({ column, said: said.includes(column), page: page.includes(`\`${column}\``) }).toEqual({ column, said: true, page: true });
        });
        expect(said).toContain('Its columns are day, month, kind, went_live, reason, attempt, held_out_months, training_months, studied_months, stopping_months, started, training_seconds, total_seconds, zips, zips_3m and zips_12m');
        expect(said).toContain('Its columns are month, as YYYY-MM-01; version; zips');
        expect(said).toMatch(/Its averages are over its latest 12 scored months, whatever average_days says/);
        ['held_out_months', 'training_months', 'studied_months', 'stopping_months', 'zips_3m', 'no_change_loss', 'carried_loss']
            .forEach((column) => expect({ column, page: page.includes(`\`${column}\``) }).toEqual({ column, page: true }));
    });

    it('shows a format 12 listing: Home values first, tables-housing by month before its first scored one, and the rates beside a model that reads none', () => {
        const ids = report.tasks.map((task) => task.id);
        const housing = named('tables-housing');
        const rated = named('tables-gnn-rates');

        expect(report.format_version).toBe(12);
        expect(ids).toEqual([...ids].sort());
        expect(report.tasks[0]).toMatchObject({ id: 'home-values', name: 'Home values', scores: ['loss'] });
        expect(housing).toMatchObject({ task: 'home-values', scored_days: 0, score: null, baseline: null, down: null, behind: [] });
        expect(housing.live).toMatchObject({ kind: 'first', fine_tune: null, days: { last: '2026-06-01' } });
        expect(housing.live.held_out.days).toEqual(['2026-07-01', '2026-08-01', '2026-09-01']);
        expect(Object.keys(housing.holds)).toEqual(['1m', '3m', '12m']);
        Object.values(housing.holds).forEach((hold) => expect(hold).toEqual({ days: 0, score: null, baseline: null }));
        expect(rated.rates.day).toBe('2026-12-04');
        expect(rated.rates.rates.map((rate) => rate.series)).toEqual(['apor_30y', 'apor_15y', 'prime']);
        expect(rated.rates.rates[0]).toEqual({ series: 'apor_30y', level: 6.08, change_1w: -0.04, change_4w: -0.13, date: '2026-11-30' });
        expect(rated.rates.rates[2].date).toBe('2026-12-02');
        expect(named('tables-gnn')).not.toHaveProperty('rates');
        expect(flat(page)).toContain('`score` and `baseline` are its `1m` hold\'s: `loss` alone');
    });

    it('holds the format 12 listing to the listing\'s own schema, which a summary\'s, any object at all, can\'t stand in for', () => {
        //
        // a report is the listing, a summary or a csv, and a summary is any
        // object, so the check of every example above passes any listing at
        // all. The listing's schema, compiled alone, holds this one to it
        //
        const validate = ajv().compile(listing);
        const valid = validate(report);

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(validate({ ...report, models: [{ name: 'tables-housing' }] })).toBe(false);
    });

    it('shows tables-gnn-rates\' history: rates after the baseline\'s scores, just before its scores without the rates, and those exactly where it reads them', () => {
        const header = headerOf('rates-history');
        const rows = rowsOf('rates-history');
        const baseline = header.map((column) => column.startsWith('baseline_')).lastIndexOf(true);

        expect(header.slice(baseline + 1)).toEqual(['rates', ...NO_RATES]);
        expect(flat(page)).toContain('a rates model\'s history has `rates`, just before the `no_rates_<score>` columns');
        expect(said).toContain('a rates model\'s history ends with rates,');
        expect(rows.map((row) => row.rates)).toEqual(['false', 'false', 'false', 'true', 'true', 'true', 'true', 'true', 'true']);
        rows.forEach((row) => {
            const ahead = Number(row.baseline_loss) - Number(row.attempt_loss) >= 0.0005;

            NO_RATES.forEach((column) => expect({ day: row.day, column, empty: row[column] === '' }).toEqual({ day: row.day, column, empty: row.rates === 'false' }));
            expect({ day: row.day, live: row.went_live === 'true' }).toEqual({ day: row.day, live: row.reason === 'ahead_of_baseline' });
            expect({ day: row.day, ahead }).toEqual({ day: row.day, ahead: ['ahead_of_baseline', 'same_for_every_stock'].includes(row.reason) });
            ['attempt_', 'live_', 'baseline_'].filter((prefix) => row[`${prefix}loss`]).forEach((prefix) => {
                const parts = ['up_log_loss', 'beats_log_loss', 'move_pinball'].reduce((total, part) => total + Number(row[`${prefix}${part}`]), 0);

                expect({ day: row.day, prefix, gap: Math.abs(parts - Number(row[`${prefix}loss`])) < 0.00005 }).toEqual({ day: row.day, prefix, gap: true });
            });
        });
    });

    it('matches tables-gnn-rates\' live version in the listing to the night it went live', () => {
        const rows = rowsOf('rates-history');
        const night = rows.filter((row) => row.went_live === 'true').pop();
        const rated = named('tables-gnn-rates');
        const trained = new Set([...night.studied_days.split(' '), ...night.trained_again_days.split(' ')]);

        expect(rated.attempts).toEqual({ total: rows.length, went_live: rows.filter((row) => row.went_live === 'true').length });
        expect(rated.live).toMatchObject({ since: night.day, kind: night.kind });
        expect(rated.live.days).toEqual({ training: trained.size, stopping: 0, first: [...trained].sort()[0], last: [...trained].sort().pop() });
        expect(rated.live.held_out).toEqual({
            days: night.held_out_days.split(' '),
            loss: Number(night.attempt_loss),
            replaced_loss: Number(night.live_loss),
            baseline_loss: Number(night.baseline_loss),
            reason: night.reason,
        });
    });

    it('shows tables-housing\'s history: a monthly retrain each month, tested on the 3 months before its own, its ZIP codes counted once for each test month, each loss beside its 3 and 12-month ones, kept back unless it beats the better simple guess', () => {
        const rows = rowsOf('housing-history');
        const COLUMNS = [
            'day', 'month', 'kind', 'went_live', 'reason', 'attempt', 'held_out_months', 'training_months', 'studied_months',
            'stopping_months', 'started', 'training_seconds', 'total_seconds', 'zips', 'zips_3m', 'zips_12m',
        ];
        const SCORED = ['attempt', 'live', 'baseline', 'no_change', 'carried'].flatMap((side) => ['', '_3m', '_12m'].map((end) => `${side}_loss${end}`));

        expect(headerOf('housing-history')).toEqual([...COLUMNS, ...SCORED]);
        expect(flat(page)).toContain('| `zips` | how many ZIP codes the 1-month hold was scored on, counted once for each test month');
        expect(said).toContain('zips is how many ZIP codes the 1-month hold was scored on, counted once for each test month');
        expect(said).toContain('each followed by its own _3m and _12m: attempt_loss, attempt_loss_3m, attempt_loss_12m, live_loss and so on');
        expect(rows[0]).toMatchObject({ day: '2026-11-20', month: '2026-10-01', live_loss: '', reason: 'ahead_of_baseline' });
        expect(rows.map((row) => row.reason)).toContain('same_for_every_zip');
        rows.forEach((row) => {
            const studied = row.studied_months.split(' ');

            //
            // zips counts the 1-month hold's ZIP codes once for each of the 3
            // test months, and zips_3m only the oldest test month's, the one
            // month the 3-month hold covers
            //
            expect({ day: row.day, thrice: Math.abs(Number(row.zips) / Number(row.zips_3m) - 3) < 0.05 }).toEqual({ day: row.day, thrice: true });
            expect(row).toMatchObject({
                kind: 'monthly',
                attempt: `${row.day.replace(/-/g, '')}_tables-housing`,
                held_out_months: [-3, -2, -1].map((n) => monthsAfter(row.month, n)).join(' '),
                stopping_months: [-6, -5, -4].map((n) => monthsAfter(row.month, n)).join(' '),
                zips_12m: '',
            });
            expect(studied.pop()).toBe(monthsAfter(row.month, -7));
            expect(Number(row.training_months)).toBe(row.studied_months.split(' ').length + 3);
            expect(row.day >= `${monthsAfter(row.month, 1).slice(0, 8)}20`).toBe(true);
            expect({ day: row.day, live: row.went_live === 'true' }).toEqual({ day: row.day, live: row.reason === 'ahead_of_baseline' });
            expect({ day: row.day, beat: Number(row.attempt_loss) < Number(row.baseline_loss) }).toEqual({ day: row.day, beat: row.reason !== 'behind_baseline' });
            ['', '_3m'].forEach((end) => expect(Number(row[`baseline_loss${end}`])).toBe(betterGuess(row, end)));
            ['attempt', 'live', 'baseline', 'no_change', 'carried'].forEach((side) => expect(row[`${side}_loss_12m`]).toBe(''));
        });
    });

    it('shows tables-housing\'s track record by month: October 2026 on, each month\'s version the one in charge, the 3-month hold\'s in for the oldest three', () => {
        const rows = rowsOf('housing-track-record');
        const retrains = rowsOf('housing-history');

        expect(headerOf('housing-track-record')).toEqual(['month', 'version', ...['', '_3m', '_12m'].flatMap((end) => [`zips${end}`, ...LOSSES.map((loss) => `${loss}${end}`)])]);
        expect(rows.map((row) => row.month)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01']);
        expect(rows.map((row) => Boolean(row.loss_3m))).toEqual([true, true, true, false, false]);
        expect(rows[rows.length - 1]).toMatchObject({ month: '2027-02-01', zips: '26418' });
        rows.forEach((row) => {
            const charge = retrains.filter((retrain) => retrain.went_live === 'true' && retrain.month <= row.month).pop();

            expect({ month: row.month, version: row.version }).toEqual({ month: row.month, version: charge.attempt });
            ['', '_3m'].filter((end) => row[`loss${end}`]).forEach((end) => expect(Number(row[`baseline_loss${end}`])).toBe(betterGuess(row, end)));
            ['zips_12m', ...LOSSES.map((loss) => `${loss}_12m`)].forEach((column) => expect(row[column]).toBe(''));
        });
    });

    it('documents a home-values model\'s predictions for signed-in readers: its columns, no Ticker, and a 404 before its first, among the answers it shares with the picks', () => {
        const section = page.slice(page.indexOf('### A home-values model\'s predictions'), page.indexOf('### An option-pairs model\'s pairs'));
        const answers = page.slice(page.indexOf('### Answers'), page.indexOf('## Errors'));
        const COLUMNS = ['day', 'month', 'zip', 'city', 'county', 'metro', 'state', 'value', 'last_change', 'predicted_1m', 'predicted_3m', 'predicted_12m'];

        expect(section).toMatch(/^### A home-values model's predictions\n/);
        COLUMNS.forEach((column) => expect(section).toContain(`\`${column}\``));
        expect(section).toContain(`\n${COLUMNS.join(',')}\n`);
        expect(section).toContain(',"Boston-Cambridge-Newton, MA-NH",');
        expect(section).toMatch(/\n2026-12-21,2026-11-01,0\d{4},/);
        expect(flat(section)).toContain('with no `Ticker`: `Model=tables-housing&Report=picks`');
        expect(section).toContain('Home values: housing market');
        expect(section).not.toContain('| Status |');
        expect(answers).toMatch(/^### Answers\n\nThe private path answers the picks, the predictions and the pairs alike:\n\n\| Status \| When \|\n/);
        expect(answers).toMatch(/\| 404 \| .*; or a home-values model before its first prediction \|/);
        expect(flat(page)).toContain('answers `Report=picks` with a 403: an options model\'s picks, and a home-values model\'s predictions, are for signed-in readers');
        expect(operation.parameters.find((each) => each.name === 'Report').schema.enum).toEqual(['summary', 'history', 'track-record']);
    });

    it('starts each example\'s summary with what sets it apart, as a closed list of examples shows about its first 25 characters', () => {
        const starts = Object.values(media.examples).map((each) => each.summary.slice(0, 25));

        expect(new Set(starts).size).toBe(starts.length);
        expect(media.examples['list-format-12'].summary).toMatch(/^Format 12 listing: /);
        expect(media.examples['rates-history'].summary).toMatch(/^tables-gnn-rates history: /);
        expect(media.examples['housing-history'].summary).toMatch(/^tables-housing history: /);
        expect(media.examples['housing-track-record'].summary).toMatch(/^tables-housing track record: /);
    });
});

//
// the 5-minute model, whose holds are minutes, and tables-gnn-prices, which has
// one hold and one of its loss's three parts (#361). The 5-minute model's two
// examples are the api's own answers, their scores to 5 decimals
//
describe('model.json, the 5-minute model\'s holds, and what tables-gnn-prices predicts (#361)', () => {
    const operation = documentOf('model').paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const listing = media.schema.properties.report.anyOf[0];
    const holds = listing.properties.models.items.properties.holds;
    const report = media.examples['list-minutes'].value.report;
    const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8').replace(/\s+/g, ' ');
    const HOLDS = ['5m', '15m', '30m'];

    it('documents the 5-minute model\'s holds in minutes, beside the others\' in days and in months, and refuses a set that is not whole', () => {
        const [, , minutes] = holds.anyOf;
        const valid = ajv().compile(holds);
        const hold = { days: 0, score: null, baseline: null };

        expect(minutes.required).toEqual(HOLDS);
        expect(Object.keys(minutes.properties)).toEqual(HOLDS);
        Object.values(minutes.properties).forEach((each) => expect(each.required).toEqual(['days', 'score', 'baseline']));
        expect(minutes.properties['5m'].description).toMatch(/9:35 AM to 3:55 PM/);
        expect(minutes.properties['15m'].description).toMatch(/Its last mark is 3:45 PM/);
        expect(minutes.properties['30m'].description).toMatch(/Its last mark is 3:30 PM/);
        expect(valid({ '5m': hold, '15m': hold, '30m': hold })).toBe(true);
        expect(valid({ '5m': hold, '15m': hold })).toBe(false);
        expect(valid({ '3m': hold, '15m': hold, '30m': hold })).toBe(false);
        expect(page).toContain('Here `m` means minutes, unlike a home-values model\'s `1m`, `3m` and `12m`');
    });

    it('shows them in a listing, held to the listing\'s own schema: scores on each, the 5-minute hold\'s its own, and checks that name no hold', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const [minutes] = report.models;

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(report.tasks.map((task) => task.id)).toEqual(['next-5-minutes']);
        expect(minutes).toMatchObject({ name: 'tables-minutes', task: 'next-5-minutes' });
        expect(Object.keys(minutes.holds)).toEqual(HOLDS);
        expect(minutes.holds['5m']).toEqual({ days: minutes.scored_days, score: minutes.score, baseline: minutes.baseline });
        expect(minutes.behind.map((check) => 'hold' in check)).toEqual([false, false, false]);
        expect(page).toContain('or of the 5-minute model, which is checked on its 5-minute hold alone');
    });

    it('shows its track record: the 5-minute hold in the plain columns, the same again for the 15 and 30-minute holds, and loss the sum of two parts on each', () => {
        const rows = csvRowsOf(media.examples['minutes-track-record'].value.report);
        const ONCE = ['day', 'version', 'down_days', 'down_in_a_row', 'down_hold'];
        const header = Object.keys(rows[0]);
        const plain = header.filter((name) => !/_\d+m$/.test(name));
        const again = plain.filter((name) => !ONCE.includes(name));

        expect(header).toEqual([...plain, ...again.map((name) => `${name}_15m`), ...again.map((name) => `${name}_30m`)]);
        expect(header.filter((name) => /move_pinball|_combined$|^tested_/.test(name))).toEqual([]);
        expect(again).toEqual(expect.arrayContaining(['marks', 'stocks', 'all_gain', 'loss', 'top10_gain', 'baseline_loss']));
        rows.forEach((row) => {
            expect([row.marks, row.marks_15m, row.marks_30m]).toEqual(['77', '75', '72']);
            ['', '_15m', '_30m'].forEach((end) => ['', 'baseline_'].forEach((prefix) => {
                const parts = Number(row[`${prefix}up_log_loss${end}`]) + Number(row[`${prefix}beats_log_loss${end}`]);

                expect({ day: row.day, prefix, end, adds: Math.abs(parts - Number(row[`${prefix}loss${end}`])) < 0.00005 })
                    .toEqual({ day: row.day, prefix, end, adds: true });
            }));
        });
    });

    it('says tables-gnn-prices has scores on its 1-day hold alone, and the baseline\'s for two of its loss\'s three parts', () => {
        expect(holds.description).toMatch(/tables-gnn-prices, a stock model, predicts the 1-day hold alone, so only its 1d ever has scores/);
        expect(page).toContain('tables-gnn-prices has a stock model\'s four, but predicts the 1-day hold alone, so only its `1d` ever has scores');
        expect(said).toContain('its up_log_loss and beats_log_loss are the baseline\'s');
        expect(page).toContain('Its `up_log_loss` and `beats_log_loss` are the baseline\'s');
    });
});

//
// the option-pairs models, whose 10 best pairs each night are a call and a put
// on the same stock held 20 or 30 trading days, and each model's type (#365).
// Their examples are made up, around the night the three went live, Mon Dec
// 14, 2026: the listing that night, tables-pairs' go-live check, and its track
// record on the night of Fri Jan 29, 2027, its first 30-day result's
//
describe('model.json, format 13: the option-pairs models, and each model\'s type (#365)', () => {
    const document = documentOf('model');
    const operation = document.paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const listing = media.schema.properties.report.anyOf[0];
    const model = listing.properties.models.items;
    const holds = model.properties.holds;
    const report = media.examples['list-format-13'].value.report;
    const named = (name) => report.models.find((each) => each.name === name);
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const page = text.replace(/\s+/g, ' ');
    const PAIRS = ['tables-pairs', 'tables-pairs-trained', 'tables-pairs-lstm'];
    const SCORES = ['loss', 'top10_right', 'top10_gain', 'top10_wins'];
    const TYPES = ['gnn', 'rnn', 'linear', 'formula'];
    const HOLDS = ['20d', '30d'];

    //
    // the weekdays from `first` to `last`, both 'YYYY-MM-DD': each a trading day
    // over the weeks of 2026 these examples check, which hold no market holiday
    //
    function weekdaysOf(first, last) {
        const days = [];

        for (let at = new Date(`${first}T12:00:00Z`); at <= new Date(`${last}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + 1)) {
            if (at.getUTCDay() % 6 !== 0) {
                days.push(at.toISOString().slice(0, 10));
            }
        }

        return days;
    }

    //
    // a share as the page writes a gain: 0.127 is +12.7%
    //
    function percent(value) {
        return `${Number(value) > 0 ? '+' : ''}${(Number(value) * 100).toFixed(1)}%`;
    }

    it('names format 13, and what it added', () => {
        const listed = listing.properties.format_version.description;

        expect(listed).toMatch(/13: each model's type, and the listing's types; the option-pairs task, option-pairs: its models' holds 20d and 30d, its score top10_right/);
        expect(listed).toMatch(/and an option-pairs model's pairs, for signed-in readers\. 14: /);
        expect(text).toMatch(/\| 13 \| each model's `type`, and the listing's `types`; the option-pairs task, `option-pairs`/);
    });

    it('documents the listing\'s types and each model\'s type, one of their ids, which a listing before format 13 has neither of', () => {
        const types = listing.properties.types;
        const type = model.properties.type;
        const keys = Object.keys(listing.properties);

        expect(keys.indexOf('types')).toBe(keys.indexOf('tasks') + 1);
        expect(listing.required).not.toContain('types');
        expect(model.required).not.toContain('type');
        expect(types.items.required).toEqual(['id', 'name']);
        expect(types.items.properties.id.enum).toEqual(TYPES);
        expect(type.enum).toEqual(TYPES);
        [types, type].forEach((each) => expect(each.description).toMatch(/^From format 13/));
        expect(page).toContain('"types": [{"id": "gnn", "name": "Graph neural network"}, {"id": "rnn", "name": "Recurrent neural network"}, {"id": "linear", "name": "Linear regression"}, {"id": "formula", "name": "Formula"}]');
        expect(page).toContain('| `type` | from format 13, what type of model it is: one of the `id`s in `types`');
    });

    it('documents top10_right beside the other scores, and an option-pairs model\'s holds, 20 and 30 days, refusing a set that is not whole', () => {
        const [, , , pairs] = holds.anyOf;
        const valid = ajv().compile(holds);
        const hold = { days: 0, score: null, baseline: null };

        ['score', 'baseline'].forEach((side) => {
            const scores = model.properties[side];

            expect({ side, type: scores.properties.top10_right.type }).toEqual({ side, type: ['number', 'null'] });
            expect(scores.required).not.toContain('top10_right');
        });
        expect(pairs.title).toBe('An option-pairs model\'s holds, from format 13');
        expect(pairs.required).toEqual(HOLDS);
        expect(Object.keys(pairs.properties)).toEqual(HOLDS);
        Object.values(pairs.properties).forEach((each) => expect(each.required).toEqual(['days', 'score', 'baseline']));
        //
        // a model's first result counted from its started, the first night it
        // predicted, which a weekly retrain taking over doesn't move, as it
        // moves live.since
        //
        expect(pairs.properties['20d'].description).toMatch(/A night's result comes in 21 trading days after it, so a model's first comes in 21 trading days after the night it went live, its started: Jan 14, 2027 for one that started on Dec 14, 2026\./);
        expect(pairs.properties['30d'].description).toMatch(/A night's result comes in 31 trading days after it, 10 after its 20-day result, so a model's first comes in 31 trading days after its started: Jan 29, 2027/);
        expect(page).toContain('until its first result: 21 trading days after the night the model went live, its `started`, for the 20-day hold, and 31 for the 30-day hold');
        expect(page).not.toMatch(/first result[^.]*`live\.since`/);
        expect(valid({ '20d': hold, '30d': hold })).toBe(true);
        expect(valid({ '20d': hold })).toBe(false);
        expect(holds.description).toMatch(/From format 13, an option-pairs model has 20d and 30d instead, held 20 and 30 trading days; its own score and baseline are its 20d's/);
        expect(page).toContain('| `20d` | 3:40 PM 20 trading days later | 21 trading days after the night |');
        expect(page).toContain('| `30d` | 3:40 PM 30 trading days later | 31 trading days after the night |');
    });

    it('says an option-pairs model\'s take-down and each of its checks name their hold, 20 or 30', () => {
        const down = model.properties.down.properties.hold.description;
        const check = model.properties.behind.items.properties.hold.description;

        [down, check].forEach((each) => expect(each).toMatch(/and from format 5 for a stock model too, and from format 13 for an option-pairs model, 20 or 30\./));
        expect(model.properties.behind.description).toMatch(/as does an option-pairs model from format 13, on its 20 and 30-day holds/);
        expect(page).toContain('and from format 13 an option-pairs model, on its 20 and 30-day holds');
    });

    it('shows a format 13 listing, held to the listing\'s own schema: its types, and the option-pairs task\'s four scores', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const ids = report.tasks.map((task) => task.id);
        const task = report.tasks.find((each) => each.id === 'option-pairs');

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(validate({ ...report, types: [{ id: 'gnn' }] })).toBe(false);
        expect(validate({ ...report, types: [{ id: 'forest', name: 'Random forest' }] })).toBe(false);
        expect(report.format_version).toBe(13);
        expect(report.types.map((type) => type.id)).toEqual(TYPES);
        expect(report.types.map((type) => type.name)).toEqual(['Graph neural network', 'Recurrent neural network', 'Linear regression', 'Formula']);
        expect(ids).toEqual(['next-day-move', 'option-pairs']);
        expect(task).toMatchObject({ name: 'Option pairs', scores: SCORES });
        expect(task.description).toMatch(/bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 or 30 trading days later/);
        expect(page).toContain('From format 13, Option pairs, `option-pairs`, comes between Stock moves, `next-day-move`, and Option picks, `option-picks`');
        expect(page).toContain('names them `loss`, `top10_right`, `top10_gain` and `top10_wins`, and `/model` offers `top10_right` first, and opens on it');
    });

    it('gives every model in it a type among the listing\'s, the first model the first type, and each option-pairs model its own', () => {
        const ids = report.types.map((type) => type.id);

        report.models.forEach((each) => expect({ name: each.name, typed: ids.includes(each.type) }).toEqual({ name: each.name, typed: true }));
        expect(report.models[0].type).toBe(model.properties.type.enum[0]);
        expect(PAIRS.map((name) => named(name).type)).toEqual(['formula', 'linear', 'rnn']);
        expect(page).toContain('tables-pairs uses a formula, its `type` `formula`; tables-pairs-trained adds a linear regression, `linear`; and tables-pairs-lstm a recurrent neural network, `rnn`');
        expect(page).toContain('tables-gnn-prices\' `type` is `linear`, and every other one\'s `gnn`');
    });

    it('shows each option-pairs model the night it went live: no result yet on either hold, checks on both, and nothing learned for the formula', () => {
        PAIRS.forEach((name) => {
            const pairs = named(name);

            expect(pairs).toMatchObject({ task: 'option-pairs', started: '2026-12-14', retired: null, scored_days: 0, score: null, baseline: null, down: null });
            expect(pairs.live).toMatchObject({ since: '2026-12-14', kind: 'first', fine_tune: null });
            expect(pairs.attempts).toEqual({ total: 1, went_live: 1 });
            expect(Object.keys(pairs.holds)).toEqual(HOLDS);
            HOLDS.forEach((hold) => expect(pairs.holds[hold]).toEqual({ days: 0, score: null, baseline: null }));
            expect([...new Set(pairs.behind.map((check) => check.hold))]).toEqual([20, 30]);
            expect(pairs.behind.every((check) => check.in_a_row === null)).toBe(true);
        });
        expect(named('tables-pairs').live.days).toBeNull();
        expect(named('tables-pairs-trained').live.days).toEqual(named('tables-pairs-lstm').live.days);
        expect(page).toContain('`live.days` is always `null` for tables-pairs: a formula learns from nothing');
    });

    it('shows tables-pairs\' go-live check: 20 nights checked for the 20-day hold and 17 for the 30-day hold, each score again ending _30d, and none of a version in charge', () => {
        const csv = media.examples['pairs-history'].value.report;
        const header = csv.split('\n')[0].split(',');
        const rows = csvRowsOf(csv);
        const [check] = rows;
        const twenty = check.held_out_days.split(' ');
        const thirty = check.held_out_days_30d.split(' ');
        const whole = (value, nights) => Math.abs(Number(value) * nights - Math.round(Number(value) * nights)) < 0.005;

        expect(rows).toHaveLength(1);
        expect(check).toMatchObject({ day: '2026-12-14', kind: 'check', went_live: 'true', reason: 'ahead_of_baseline', attempt: '20261214_tables-pairs', training_days: '', studied_days: '' });
        expect(header.indexOf('held_out_days_30d')).toBe(header.indexOf('held_out_days') + 1);
        ['attempt_', 'live_', 'baseline_'].forEach((prefix) => SCORES.forEach((score) => {
            expect(header).toEqual(expect.arrayContaining([`${prefix}${score}`, `${prefix}${score}_30d`]));
        }));
        header.filter((column) => column.startsWith('live_')).forEach((column) => expect({ column, cell: check[column] }).toEqual({ column, cell: '' }));

        //
        // the nights the Before it went live card names: 20, Oct 14 to Nov 11,
        // and 17, Oct 5 to Oct 28, Tue Oct 20 with no pairs in neither
        //
        expect(twenty).toEqual(weekdaysOf('2026-10-14', '2026-11-11').filter((night) => night !== '2026-10-20'));
        expect(thirty).toEqual(weekdaysOf('2026-10-05', '2026-10-28').filter((night) => night !== '2026-10-20'));
        expect([twenty.length, thirty.length]).toEqual([20, 17]);

        //
        // and its figures: 7.3 right, +12.7% against -5.4% for all 100 on the
        // 20-day hold, and 7.5, +38.6% against +3.0% on the 30-day hold. Each
        // night's count of 10 is whole, so each average is of whole counts
        //
        expect([Number(check.attempt_top10_right).toFixed(1), percent(check.attempt_top10_gain), percent(check.baseline_top10_gain)]).toEqual(['7.3', '+12.7%', '-5.4%']);
        expect([Number(check.attempt_top10_right_30d).toFixed(1), percent(check.attempt_top10_gain_30d), percent(check.baseline_top10_gain_30d)]).toEqual(['7.5', '+38.6%', '+3.0%']);
        [['', twenty], ['_30d', thirty]].forEach(([end, nights]) => {
            ['top10_right', 'top10_wins'].forEach((score) => expect({ end, score, whole: whole(check[`attempt_${score}${end}`], nights.length) }).toEqual({ end, score, whole: true }));
            expect([check[`baseline_top10_right${end}`], check[`baseline_loss${end}`]]).toEqual(['5.0', '0.6931']);
            expect(Number(check[`attempt_loss${end}`])).toBeLessThan(0.6931);
        });
        expect(named('tables-pairs').live.since).toBe(check.day);
        expect(named('tables-pairs').attempts).toEqual({ total: rows.length, went_live: 1 });
    });

    it('shows tables-pairs\' track record on the night of Fri Jan 29, 2027: a row for each night with its 20-day result in, the plain columns the 20-day hold\'s, and the 30-day hold\'s in for the oldest alone', () => {
        const csv = media.examples['pairs-track-record'].value.report;
        const header = csv.split('\n')[0].split(',');
        const rows = csvRowsOf(csv);
        const ONCE = ['day', 'version', 'down_days', 'down_in_a_row', 'down_hold'];
        const plain = header.filter((name) => !/_[23]0d$/.test(name) && !ONCE.includes(name));
        const [check] = csvRowsOf(media.examples['pairs-history'].value.report);
        const NIGHTS = [
            '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18',
            '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28', '2026-12-29',
        ];

        expect(plain).toEqual(['pairs', 'all_gain', ...SCORES, ...SCORES.map((score) => `baseline_${score}`)]);
        expect(header).toEqual(expect.arrayContaining(['_20d', '_30d'].flatMap((end) => plain.map((name) => `${name}${end}`))));
        expect(header).toHaveLength(ONCE.length + plain.length * 3);
        expect(header.filter((name) => /^tested_|_combined$|_1d$|_5d$/.test(name))).toEqual([]);
        expect(rows.map((row) => row.day)).toEqual(NIGHTS);
        expect(rows[0].day).toBe(named('tables-pairs').started);
        rows.forEach((row, at) => {
            expect({ day: row.day, version: row.version }).toEqual({ day: row.day, version: check.attempt });
            plain.forEach((name) => {
                expect({ day: row.day, name, cell: row[name] }).toEqual({ day: row.day, name, cell: row[`${name}_20d`] });
                expect({ day: row.day, name, filled: row[`${name}_30d`] !== '' }).toEqual({ day: row.day, name, filled: at < rows.length - 10 });
            });
            ['', '_30d'].filter((end) => row[`pairs${end}`]).forEach((end) => {
                expect({ day: row.day, end, gain: row[`all_gain${end}`] }).toEqual({ day: row.day, end, gain: row[`baseline_top10_gain${end}`] });
                expect([row[`baseline_top10_right${end}`], row[`baseline_loss${end}`]]).toEqual(['5.0', '0.6931']);
            });
        });
        expect(page).toContain('A night\'s `_30d` cells fill in 10 trading days after its row is written');
    });

    it('says what an option-pairs model picks and how it is scored, and what its history and its track record hold', () => {
        expect(said).toMatch(/From format 13, an option-pairs model, of the task option-pairs, picks each night's 10 best pairs of S&P 500 options/);
        expect(said).toContain('top10_right, how many of each night\'s 10 best pairs did better than the middle one of its 100, 0 to 10, beside a coin flip\'s 5');
        expect(said).toContain('Its loss has no parts.');
        expect(said).toContain('so a model\'s first results come 21 and 31 trading days after its started, the first night it predicted.');
        expect(said).toContain('Each version is tested on both holds, each on its newest 20 nights whose results are in, not on the newest 3 days as a stock model\'s is.');
        expect(said).toContain('It goes live when it beats a coin flip on both holds, over the newest 20 nights with results, and is taken down when it stays behind on either.');
        expect(page).toContain('An option-pairs model\'s version is tested on both its holds, each on its newest 20 nights whose results are in, and goes live when it beats a coin flip on both.');
        expect(said).toMatch(/kind is check for tables-pairs, a formula, which learns nothing, and weekly for the weekly retrains of tables-pairs-trained and tables-pairs-lstm/);
        expect(said).toContain('held_out_days are the nights its 20-day hold was checked on, and held_out_days_30d its 30-day hold\'s');
        expect(said).toMatch(/Each comes again ending _20d and _30d, and so do pairs, how many pairs were graded, and all_gain, what they all made/);
        expect(page).toContain('or from format 13, `check`, a formula\'s go-live check');
        expect(page).toContain('This `loss` has no parts');
    });

    it('documents an option-pairs model\'s pairs for signed-in readers: no Ticker, its columns, and a 404 before its first, among the answers it shares with the picks', () => {
        const section = text.slice(text.indexOf('### An option-pairs model\'s pairs'), text.indexOf('### A weather model\'s predictions for each state'));
        const answers = text.slice(text.indexOf('### Answers'), text.indexOf('## Errors'));
        const COLUMNS = [
            'day', 'rank', 'ticker', 'call', 'put', 'strike', 'expiry', 'buy_on', 'sell_on_20d', 'sell_on_30d',
            'stock_price', 'last_bid', 'last_ask', 'priced_move', 'usual_move', 'chance',
        ];

        expect(section).toMatch(/^### An option-pairs model's pairs\n/);
        COLUMNS.forEach((column) => expect(section).toContain(`\`${column}\``));
        expect(section).toContain(`\n${COLUMNS.join(',')}\n`);
        expect(section).toContain('\n2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,182.7,189.5,0.0343,0.0424,0.6502\n');
        expect(section.replace(/\s+/g, ' ')).toContain('with no `Ticker`, as for a home-values model: `Model=tables-pairs&Report=picks`');
        expect(section).not.toContain('| Status |');
        expect(answers).toMatch(/\| 404 \| .*; an option-pairs model before its first pairs; or a home-values model before its first prediction \|/);
        expect(page).toContain('`/model/<name>/pairs` the pairs');
        expect(operation.parameters.find((each) => each.name === 'Report').schema.enum).not.toContain('picks');
        expect(operation.description).toContain('and so are a home-values model\'s predictions and an option-pairs model\'s pairs.');
        expect(document.info.description).toContain('a home-values model\'s newest predictions for each ZIP code and an option-pairs model\'s newest pairs, as the Model API page says.');
    });

    it('starts each of its examples\' summaries with what sets it apart', () => {
        expect(media.examples['list-format-13'].summary).toMatch(/^Format 13 listing: /);
        expect(media.examples['pairs-history'].summary).toMatch(/^tables-pairs history: /);
        expect(media.examples['pairs-track-record'].summary).toMatch(/^tables-pairs track record: /);
    });
});

//
// the weather model, which counts weeks, and each model's category (#370). Its
// examples are made up, around its first six Monday nights, Nov 9 to Dec 14,
// 2026: the listing and its summary on the morning of Tue Dec 15, its history,
// and its track record's 4 scored weeks, Nov 16 to Dec 13. A history's week is
// the newest finished week a run learned from, and it predicts the week two
// weeks later; a track record's week, and the predictions', is the week
// predicted. NOAA's outlook is not served yet: the documents name the three
// fields a later change adds, and the examples have none of them
//
describe('model.json, formats 14 and 15: the weather model by week, its summary, NOAA beside it, and each model\'s category (#370)', () => {
    const document = documentOf('model');
    const operation = document.paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const [listing, summary, anySummary] = media.schema.properties.report.anyOf;
    const model = listing.properties.models.items;
    const report = media.examples['list-format-14'].value.report;
    const weather = report.models.find((each) => each.name === 'linear-flood-alerts');
    const summarized = media.examples['weather-summary'].value.report;
    const summarizedNoaa = media.examples['weather-summary-noaa'].value.report;
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const guide = fs.readFileSync(path.join(OPENAPI, '..', '..', 'guide', 'models.md'), 'utf8');
    const flat = (value) => value.replace(/\s+/g, ' ');
    const page = flat(text);
    const headerOf = (example) => media.examples[example].value.report.split('\n')[0].split(',');
    const rowsOf = (example) => csvRowsOf(media.examples[example].value.report);
    const CATEGORIES = ['finance', 'weather'];
    const HISTORY = [
        'day', 'week', 'kind', 'went_live', 'reason', 'attempt', 'held_out_weeks', 'training_weeks', 'started',
        'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss', 'baseline_usual_loss',
        'baseline_last_week_loss',
    ];
    const TRACK = ['week', 'version', 'alerts', 'loss', 'baseline_loss', 'baseline_usual_loss', 'baseline_last_week_loss'];
    const PICKS = ['week', 'state', 'usual', 'predicted', 'last_week'];

    //
    // the predictions' columns from format 15: format 14's, then each state's
    // alerts that week, NOAA's count and NOAA's risk
    //
    const PICKS_15 = PICKS.concat(['alerts', 'noaa', 'noaa_risk']);

    //
    // the summary's averages, each beside the track record's column it averages
    //
    const AVERAGED = {
        model: 'loss',
        baseline: 'baseline_loss',
        usual: 'baseline_usual_loss',
        last_week: 'baseline_last_week_loss',
    };

    //
    // NOAA's three fields, which format 15 adds: a track record's column, a
    // summary's average, and a column of the predictions for each state
    //
    const NOAA_FIELDS = ['noaa_loss', 'noaa', 'noaa_risk'];

    //
    // NOAA's risk in a state from format 15, in NOAA's words, weakest first: the
    // strongest area its outlook marks on any part of the state
    //
    const RISKS = ['none', 'heavy precipitation', 'flooding possible', 'flooding likely', 'flooding occurring or imminent'];

    //
    // which days the model and NOAA's outlook each look at, as both pages say it,
    // word for word
    //
    const TIMING = 'The model uses alerts up to Sunday and predicts the Monday-to-Sunday week that starts 8 days later. NOAA\'s outlook here is the one it issues the next day, Monday, for days 8 to 14 ahead: that week\'s Tuesday to the Monday after. So NOAA has seen one more day of weather than the model.';

    //
    // the day `count` days after the day `day`, both 'YYYY-MM-DD', or before it
    // for a negative count
    //
    function daysAfter(day, count) {
        const at = new Date(`${day}T12:00:00Z`);

        at.setUTCDate(at.getUTCDate() + count);

        return at.toISOString().slice(0, 10);
    }

    //
    // the Monday `count` weeks after the Monday `week`
    //
    function weeksAfter(week, count) {
        return daysAfter(week, count * 7);
    }

    //
    // whether `day` is a Monday, which a weather model names each week by
    //
    function isMonday(day) {
        return new Date(`${day}T12:00:00Z`).getUTCDay() === 1;
    }

    //
    // the Mondays from the Monday `first` to `last`, both in, each a week a
    // weather model counts
    //
    function mondaysOf(first, last) {
        const mondays = [];

        for (let week = first; week <= last; week = weeksAfter(week, 1)) {
            mondays.push(week);
        }

        return mondays;
    }

    //
    // the average of a csv's cells, each a number
    //
    function averageOf(cells) {
        return cells.reduce((total, cell) => total + Number(cell), 0) / cells.length;
    }

    //
    // the csv the page shows in `section`'s one ``` block, each line ending in
    // a newline, as an example's report writes its lines
    //
    function shownIn(section) {
        const from = section.indexOf('```\n') + 4;

        return section.slice(from, section.indexOf('```', from));
    }

    //
    // every csv the page shows in `section`, one for each ``` block, in order,
    // as shownIn reads the first -- for a section with no ```json block, whose
    // closing fence would read as an opening one
    //
    function allShownIn(section) {
        return [...section.matchAll(/```\n([^`]*)```/g)].map(([, csv]) => csv);
    }

    it('names format 14, and what it added', () => {
        const listed = listing.properties.format_version.description;

        expect(listed).toMatch(/14: each model's category, and the listing's categories; the weather task, weather-alerts: its model's listing entry, with the hold 2w, and its summary and reports by week, a history's week, held_out_weeks and training_weeks, a track record's week and alerts/);
        expect(listed).toMatch(/and in both, baseline_usual_loss and baseline_last_week_loss; and a weather model's predictions for each state, for signed-in readers\. 15: /);
        expect(text).toMatch(/\| 14 \| each model's `category`, and the listing's `categories`; the weather task, `weather-alerts`: its model's entry, with the hold `2w`, and its summary and reports by week/);
        expect(text).toMatch(/and in both, `baseline_usual_loss` and `baseline_last_week_loss`; and a weather model's predictions for each state, for signed-in readers \|\n\| 15 \| /);
    });

    it('documents the listing\'s categories and each model\'s category, one of their ids, which a listing before format 14 has neither of', () => {
        const categories = listing.properties.categories;
        const category = model.properties.category;
        const keys = Object.keys(listing.properties);

        expect(keys.indexOf('categories')).toBe(keys.indexOf('types') + 1);
        expect(listing.required).not.toContain('categories');
        expect(model.required).not.toContain('category');
        expect(categories.items.required).toEqual(['id', 'name']);
        expect(categories.items.properties.id.enum).toEqual(CATEGORIES);
        expect(category.enum).toEqual(CATEGORIES);
        [categories, category].forEach((each) => expect(each.description).toMatch(/^From format 14.*Left out before format 14\.$/));
        expect(categories.description).toMatch(/^From format 14: the categories of the models it lists,/);
        expect(category.description).toContain('weather for a weather model, and finance for every other one');
        expect(page).toContain('"categories": [{"id": "finance", "name": "Finance"}, {"id": "weather", "name": "Weather"}]');
        expect(page).toContain('From format 14 it also has `categories`, the categories of the models it lists, each an `id` and a `name`, in the order `/model`\'s Category filter lists them. Each model\'s `category` is one of the `id`s');
        expect(page).toContain('| `category` | from format 14, which category it is in: one of the `id`s in `categories`, `finance` or `weather`. A weather model\'s is `weather`, and every other one\'s `finance` |');
    });

    it('has no average_weeks: a weather model\'s 13 is its summary\'s average_days, and the listing\'s stays the daily models\' 20', () => {
        expect(listing.properties).not.toHaveProperty('average_weeks');
        expect(report).not.toHaveProperty('average_weeks');
        expect([report.average_days, summarized.average_days]).toEqual([20, 13]);
        expect(listing.properties.average_days.description).toMatch(/From format 14, a weather model averages its latest 13 scored weeks instead, and needs 13 before it is no longer New: its summary's average_days, not this\.$/);
        expect(listing.description).toMatch(/from format 13, types, and from format 14, categories\.$/);
        expect(page).toContain('From format 14, a weather model averages its latest 13 scored weeks instead, and is New until it has 13: the 13 is its summary\'s `average_days`, not the listing\'s.');
    });

    it('documents a weather model\'s entry by week: its scored weeks, loss alone against the better simple guess, its weeks by their Mondays, and its one hold, 2w', () => {
        const live = model.properties.live.properties;

        expect(model.properties).not.toHaveProperty('noaa');
        expect(model.properties.scored_days.description).toMatch(/From format 14, a weather model's are weeks: its scored weeks\.$/);
        expect(model.properties.score.description).toMatch(/From format 14, a weather model's are its 2w hold's: loss alone, the other three null, averaged over its latest 13 scored weeks, whatever average_days says\.$/);
        expect(model.properties.baseline.description).toMatch(/A weather model's is the better of its two simple guesses each week, the one with the lower loss: the usual count for that week of the year, or last week's count carried forward\.$/);
        expect(live.kind.description).toMatch(/From format 14, a weather model's is first, then weekly, for the version made on a Monday night\.$/);
        expect(live.days.description).toMatch(/From format 14, a weather model's count weeks, and its first and last are each a week's Monday, YYYY-MM-DD\.$/);
        expect(live.held_out.description).toContain('From format 14, a weather model\'s days are the weeks it was tested on, each its Monday, and its baseline_loss the baseline\'s.');
        expect(model.properties.holds.description).toMatch(/From format 14, a weather model has 2w alone, .*; its own score and baseline are its 2w's\. Here w means weeks\. Left out before format 5\.$/);
        expect(model.properties.down.description).toContain('Always null for a home-values model, which is never taken down, and from format 14 for a weather model, which is never taken down either.');
        expect(model.properties.behind.description).toContain('Always empty for a home-values model, and from format 14 for a weather model.');
        expect(page).toContain('From format 14, a **weather model**\'s entry counts weeks: in it, as in its summary, each field named `days` counts weeks, and each week is its Monday, `YYYY-MM-DD`.');
        expect(page).toContain('`baseline` is the better simple guess\'s loss each week, the lower of the two.');
        expect(page).toContain('`live.held_out.days` are the weeks the version was tested on, each its Monday.');
        expect(page).toContain('- `holds` has its one hold, `2w`, whose `days` counts its scored weeks.');
        expect(page).toContain('- `down` is always `null`, and `behind` is always empty: it is never taken down.');
        expect(page).toContain('From format 14, a weather model\'s is `2w` alone, below |');
    });

    it('documents the 2w hold, a fifth shape of holds, and refuses one without its scores or under another name', () => {
        const holds = model.properties.holds;
        const [, , , , weekly] = holds.anyOf;
        const valid = ajv().compile(holds);
        const hold = { days: 4, score: null, baseline: null };

        expect(holds.anyOf).toHaveLength(5);
        expect(weekly.title).toBe('A weather model\'s hold, from format 14');
        expect(weekly.required).toEqual(['2w']);
        expect(Object.keys(weekly.properties)).toEqual(['2w']);
        expect(weekly.properties['2w'].required).toEqual(['days', 'score', 'baseline']);
        expect(weekly.properties['2w'].properties.days.description).toBe('How many scored weeks it has: the weeks whose result is in.');
        expect(valid({ '2w': hold })).toBe(true);
        expect(valid(weather.holds)).toBe(true);
        expect(valid({ '2w': { days: 4, score: null } })).toBe(false);
        expect(valid({ '1w': hold })).toBe(false);
        expect(valid({})).toBe(false);
    });

    it('shows a format 14 listing, held to the listing\'s own schema: its categories, and Weather alerts last', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const ids = report.tasks.map((task) => task.id);
        const task = report.tasks[ids.length - 1];

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(validate({ ...report, categories: [{ id: 'weather' }] })).toBe(false);
        expect(validate({ ...report, categories: [{ id: 'sports', name: 'Sports' }] })).toBe(false);
        expect(validate({ ...report, models: [{ ...weather, category: 'sports' }] })).toBe(false);
        expect(validate({ ...report, models: [{ ...weather, holds: { '2w': { days: 4, score: weather.score } } }] })).toBe(false);
        expect(report.format_version).toBe(14);
        expect(report.categories).toEqual([{ id: 'finance', name: 'Finance' }, { id: 'weather', name: 'Weather' }]);
        expect(report.models[0].category).toBe(model.properties.category.enum[0]);
        expect(ids).toEqual([...ids].sort());
        expect(task).toMatchObject({ id: 'weather-alerts', name: 'Weather alerts', scores: ['loss'] });
        expect(task.description).toBe('Each contiguous state\u2019s number of flood alerts in the Monday-to-Sunday week that starts the following Monday, one for each event in each county or forecast zone: predicted each Monday night from the alerts through the Sunday before, and scored once that week is over.');
        expect(page).toContain('From format 14, Weather alerts, `weather-alerts`, comes last, and `/model` lists it last too, after Home values.');
    });

    it('gives every model in it a category among the listing\'s, weather for the weather model alone, and none of them a noaa', () => {
        const ids = report.categories.map((category) => category.id);

        report.models.forEach((each) => {
            expect({ name: each.name, filed: ids.includes(each.category) }).toEqual({ name: each.name, filed: true });
            expect({ name: each.name, category: each.category }).toEqual({ name: each.name, category: each.task === 'weather-alerts' ? 'weather' : 'finance' });
            expect({ name: each.name, noaa: 'noaa' in each }).toEqual({ name: each.name, noaa: false });
        });
    });

    it('shows linear-flood-alerts in it: New with 4 scored weeks of 13, its first version still live, tested on the weeks after those it learned from, and its 2w hold its own scores', () => {
        const days = weather.live.days;
        const nights = rowsOf('weather-history');
        const first = nights.find((night) => night.day === weather.live.since);

        expect(weather).toMatchObject({ task: 'weather-alerts', type: 'linear', category: 'weather', started: '2026-11-09', retired: null, scored_days: 4, down: null, behind: [] });
        expect(weather.scored_days).toBeLessThan(summarized.average_days);
        expect(weather.live).toMatchObject({ since: '2026-11-09', kind: 'first', fine_tune: null });
        expect([isMonday(days.first), isMonday(days.last)]).toEqual([true, true]);
        expect(days.training + days.stopping).toBe(mondaysOf(days.first, days.last).length);
        expect(days.training + days.stopping).toBe(Number(first.training_weeks));
        expect(weather.live.held_out).toEqual({
            days: first.held_out_weeks.split(' '),
            loss: Number(first.attempt_loss),
            replaced_loss: null,
            baseline_loss: Number(first.baseline_loss),
            reason: first.reason,
        });

        //
        // it never trained on the weeks it was tested on: they follow the last
        // it learned from, up to the newest finished week of the night it was
        // made
        //
        expect(weather.live.held_out.days).toEqual(mondaysOf(weeksAfter(days.last, 1), first.week));
        expect(weather.score).toEqual({ loss: 0.912, auc_up: null, auc_beats: null, acc_up: null });
        expect(weather.baseline).toEqual({ loss: 1.016, auc_up: null, auc_beats: null, acc_up: null });
        expect(weather.holds).toEqual({ '2w': { days: weather.scored_days, score: weather.score, baseline: weather.baseline } });
    });

    it('shows the page the same linear-flood-alerts as the listing', () => {
        const from = text.indexOf('```json\n{"name": "linear-flood-alerts"') + '```json\n'.length;

        expect(JSON.parse(text.slice(from, text.indexOf('```', from)))).toEqual(weather);
        expect(page).toContain('Its 4 scored weeks, Nov 16 to Dec 13, 2026, average 0.912, beside the baseline\'s 1.016. Its first version, made on Monday night, Nov 9, is still the live one.');
    });

    it('documents a weather model\'s summary, which /model and its page read, and still any other model\'s, which no page reads', () => {
        const averages = summary.properties.averages;
        const validate = ajv().compile(summary);

        expect(summary.description).toMatch(/^Asked with Model and Report=summary, from format 14, of a weather model: its summary, which \/model reads for the model's row, and the model's page reads too\./);
        expect(summary.required).toEqual(['status', 'average_days', 'averages', 'trend']);
        expect(summary.properties.status.enum).toEqual(['new', 'live']);
        expect(averages.required).toEqual(['days', '2w_days', ...Object.keys(AVERAGED)]);
        expect(averages.properties.model.required).toEqual(['loss', 'loss_2w', 'alerts']);
        ['baseline', 'usual', 'last_week'].forEach((guess) => {
            expect({ guess, required: averages.properties[guess].required }).toEqual({ guess, required: ['loss', 'loss_2w'] });
        });
        expect(summary.properties.trend).toMatchObject({ type: 'array', maxItems: 52 });
        expect(summary.properties.trend.items.required).toEqual(['day', 'score', 'baseline']);
        expect(validate({ ...summarized, status: 'down' })).toBe(false);
        expect(validate({ ...summarized, averages: { ...summarized.averages, model: { loss: 0.912, loss_2w: 0.912 } } })).toBe(false);
        expect(validate({ ...summarized, trend: [{ day: '2026-11-16', score: { loss: 0.981 } }] })).toBe(false);
        expect(anySummary).toEqual({ type: 'object', description: 'Asked with Model and Report=summary, of any other model: its summary. No page reads it, so its fields are not listed here.' });
        expect(page).toContain('`report` is an object: one model\'s summary. From format 14, `/model` and a weather model\'s page read a weather model\'s summary, below. No page reads any other model\'s, so its fields are not listed here.');
        expect(page).toContain('| `Report` | `summary`, `history`, `track-record` | `summary` for a weather model\'s row on `/model` and its page;');
    });

    it('shows linear-flood-alerts\' format 14 summary, held to its schema: New, with none of NOAA\'s fields, as the page shows it', () => {
        const validate = ajv().compile(summary);
        const valid = validate(summarized);
        const from = text.indexOf('```json\n{"status": "new"') + '```json\n'.length;
        const fields = text.slice(text.indexOf('A weather model\'s summary counts weeks:'), text.indexOf('Its one hold is `2w`'));

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(summarized.status).toBe(summary.properties.status.enum[0]);
        expect(JSON.parse(text.slice(from, text.indexOf('```', from)))).toEqual(summarized);
        expect(NOAA_FIELDS.filter((field) => JSON.stringify(summarized).includes(`"${field}"`))).toEqual([]);
        ['status', 'average_days', 'averages', 'days', '2w_days', 'alerts', 'trend', 'day', 'score', 'noaa', ...Object.keys(AVERAGED)].forEach((field) => {
            expect({ field, named: fields.includes(`\`${field}\``) }).toEqual({ field, named: true });
        });
        expect(page).toContain('Its one hold is `2w`, so `2w_days` is the same as `days`, and each `loss_2w` the same as its `loss`.');
    });

    it('averages the track record\'s weeks to the summary\'s averages and trend, and the listing\'s score and baseline', () => {
        const rows = rowsOf('weather-track-record');
        const newest = rows.slice(-summarized.average_days);
        const { averages } = summarized;

        expect(summarized.status).toBe(rows.length < summarized.average_days ? 'new' : 'live');
        expect([averages.days, averages['2w_days'], weather.scored_days]).toEqual([newest.length, newest.length, rows.length]);
        Object.entries(AVERAGED).forEach(([guess, column]) => {
            expect(averages[guess].loss).toBeCloseTo(averageOf(newest.map((row) => row[column])), 4);
            expect({ guess, loss_2w: averages[guess].loss_2w }).toEqual({ guess, loss_2w: averages[guess].loss });
        });
        expect(averages.model.alerts).toBeCloseTo(averageOf(newest.map((row) => row.alerts)), 4);
        expect([weather.score.loss, weather.baseline.loss]).toEqual([averages.model.loss, averages.baseline.loss]);
        expect(summarized.trend.map((entry) => entry.day)).toEqual(rows.map((row) => row.week));
        summarized.trend.forEach((entry, at) => {
            const weeks = rows.slice(Math.max(0, at + 1 - summarized.average_days), at + 1);

            expect(entry.score.loss).toBeCloseTo(averageOf(weeks.map((row) => row.loss)), 4);
            expect(entry.baseline.loss).toBeCloseTo(averageOf(weeks.map((row) => row.baseline_loss)), 4);
        });
        expect(summarized.trend[summarized.trend.length - 1]).toEqual({ day: rows[rows.length - 1].week, score: { loss: averages.model.loss }, baseline: { loss: averages.baseline.loss } });
        expect(page).toContain('A weather model\'s are not worked out from its track record: the pages take its averages from the listing and its summary, and its trend line from its summary\'s `trend`.');
    });

    it('shows linear-flood-alerts\' history: a row per Monday night, each naming the newest finished week it learned from, the week before its night, and kept back unless it beats its baseline', () => {
        const rows = rowsOf('weather-history');

        expect(headerOf('weather-history')).toEqual(HISTORY);
        expect(rows.map((row) => row.day)).toEqual(mondaysOf('2026-11-09', '2026-12-14'));
        rows.forEach((row) => {
            const tested = row.held_out_weeks.split(' ');

            //
            // the run early Tuesday, UTC, is named by the Monday, and learned
            // from the alerts through the Sunday before
            //
            expect(row).toMatchObject({ week: weeksAfter(row.day, -1), kind: 'weekly', attempt: `${row.day.replace(/-/g, '')}_linear-flood-alerts` });
            expect({ day: row.day, started: row.started.slice(0, 10) }).toEqual({ day: row.day, started: daysAfter(row.day, 1) });
            expect({ day: row.day, tested: tested.every((week) => isMonday(week) && week <= row.week) }).toEqual({ day: row.day, tested: true });
            expect({ day: row.day, live: row.went_live === 'true' }).toEqual({ day: row.day, live: row.reason === 'ahead_of_baseline' });
            expect({ day: row.day, beat: Number(row.attempt_loss) < Number(row.baseline_loss) }).toEqual({ day: row.day, beat: row.went_live === 'true' });

            //
            // the baseline is the better guess each week, so over the held-out
            // weeks it does no worse than either guess alone
            //
            expect(Number(row.baseline_loss)).toBeLessThanOrEqual(Math.min(Number(row.baseline_usual_loss), Number(row.baseline_last_week_loss)));
        });
        expect(weather.attempts).toEqual({ total: rows.length, went_live: rows.filter((row) => row.went_live === 'true').length });
        expect(weather.live.since).toBe(rows.filter((row) => row.went_live === 'true').pop().day);
        expect(weather.started).toBe(rows[0].day);
        expect(said).toContain(`From format 14, a weather model's history has a row per run, oldest first: one each Monday night, and its first, whatever night that was. Its columns are ${HISTORY.slice(0, -1).join(', ')} and ${HISTORY[HISTORY.length - 1]}.`);
        expect(said).toContain('It has no live_loss. Its reason is ahead_of_baseline where it went live, its loss on the held-out weeks below the baseline\'s, or behind_baseline where it was kept back for not beating it.');
    });

    it('says which week each report\'s week is: a history\'s the newest finished week its run learned from, and a track record\'s and the predictions\' the week predicted, two weeks later', () => {
        const history = flat(text.slice(text.indexOf('From format 14, a weather model\'s history'), text.indexOf('## Response: a track record')));

        expect(history).toContain('| `day` | the night it ran, named by that night\'s day, as `YYYY-MM-DD`: the run early Tuesday, Dec 22, 2026, UTC, has `2026-12-21`, the Monday |');
        expect(history).toContain('| `week` | the newest finished week it learned from, as its Monday. It predicts the week two weeks later, `week` plus 14 days: that run has `week` `2026-12-14`, and predicts the week of Dec 28 |');
        expect(history).toContain('Only a history\'s `week` is the newest finished week. A track record\'s `week`, and the predictions\', is the week predicted.');
        expect(history).toContain('The first run works the same way: the run early Saturday, Dec 19, 2026, UTC, builds the night of Friday, Dec 18, so it has `day` `2026-12-18` and `week` `2026-12-07`, and predicts the week of Dec 21.');

        //
        // the dates it gives add up: each predicted week is its run's week plus
        // 14 days, and the first run's night is a Friday
        //
        expect([weeksAfter('2026-12-14', 2), weeksAfter('2026-12-07', 2)]).toEqual(['2026-12-28', '2026-12-21']);
        expect([isMonday('2026-12-21'), isMonday('2026-12-18'), daysAfter('2026-12-18', 3)]).toEqual([true, false, '2026-12-21']);
        expect(said).toContain('day is the night it ran, named by that night\'s day: the run early Tuesday, Dec 22, 2026, UTC, has 2026-12-21, the Monday. week is the newest finished week it learned from, as its Monday, and it predicts the week two weeks later, week plus 14 days: that run has week 2026-12-14, and predicts the week of Dec 28.');
        expect(said).toContain('Only a history\'s week is the newest finished week: a track record\'s week, and the predictions\', is the week predicted.');
        expect(page).toContain('| `week` | the week predicted and scored, as its Monday, `YYYY-MM-DD` |');
        expect(page).toContain('- `week`, the week it predicts, as its Monday, as in a track record;');
    });

    it('shows linear-flood-alerts\' track record by week: each the week predicted, two weeks after the history\'s week of the night that predicted it, by the version in charge that night', () => {
        const rows = rowsOf('weather-track-record');
        const nights = rowsOf('weather-history');
        const predicted = nights.map((night) => weeksAfter(night.week, 2));

        expect(headerOf('weather-track-record')).toEqual(TRACK);
        expect(rows.map((row) => row.week)).toEqual(mondaysOf('2026-11-16', '2026-12-07'));
        expect(predicted).toEqual(expect.arrayContaining(rows.map((row) => row.week)));
        rows.forEach((row) => {
            const night = nights[predicted.indexOf(row.week)];
            const charge = nights.filter((each) => each.went_live === 'true' && each.day <= night.day).pop();

            expect({ week: row.week, version: row.version }).toEqual({ week: row.week, version: charge.attempt });
            expect({ week: row.week, alerts: /^\d+$/.test(row.alerts) }).toEqual({ week: row.week, alerts: true });
            expect(Number(row.baseline_loss)).toBe(Math.min(Number(row.baseline_usual_loss), Number(row.baseline_last_week_loss)));

            //
            // scored by the run the Monday night after the week ends
            //
            expect({ week: row.week, scored: nights.some((each) => each.day === weeksAfter(row.week, 1)) }).toEqual({ week: row.week, scored: true });
        });

        //
        // the weeks predicted but not over yet, which have no row: the pages
        // find them from the history, each row's week plus 14 days
        //
        expect(predicted.filter((week) => week > rows[rows.length - 1].week)).toEqual(['2026-12-14', '2026-12-21']);
        expect(said).toContain('From format 14, a weather model\'s track record has a row per scored week instead, keyed by week, not day, and added once that week is over, by the run the Monday night after it ends.');
        expect(said).toContain('A week predicted but not over yet has no row: it is a history row\'s week plus 14 days. It has no down_days or down_in_a_row. From format 15, it also has noaa_loss');
    });

    it('names every column of a weather model\'s history and track record in the page\'s tables, and shows the examples\' first rows', () => {
        const history = text.slice(text.indexOf('From format 14, a weather model\'s history'), text.indexOf('## Response: a track record'));
        const track = text.slice(text.indexOf('From format 14, a weather model\'s track record'), text.indexOf('The pages work out each day\'s average themselves'));

        HISTORY.forEach((column) => expect({ column, named: history.includes(`\`${column}\``) }).toEqual({ column, named: true }));
        TRACK.forEach((column) => expect({ column, named: track.includes(`\`${column}\``) }).toEqual({ column, named: true }));
        expect(flat(history)).toContain('| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is always `weekly` |');
        expect(flat(history)).toContain('| `baseline_usual_loss`, `baseline_last_week_loss` | each simple guess\'s |');
        expect(flat(history)).toContain('It has no `live_loss`.');
        expect(flat(track)).toContain('| `alerts` | how many flood alerts the 48 states had that week, all together: one for each event in each county or forecast zone |');
        expect(flat(track)).toContain('| `baseline_loss` | the lower of the two simple guesses\' losses |');

        //
        // the page shows a track record as format 15 writes it, with noaa_loss
        //
        [['weather-history', history], ['weather-track-record-noaa', track]].forEach(([example, section]) => {
            const shown = shownIn(section);

            expect(shown.split('\n').length).toBeGreaterThan(2);
            expect({ example, shown: media.examples[example].value.report.slice(0, shown.length) }).toEqual({ example, shown });
        });
    });

    it('says what a weather model predicts and how it is scored: loss alone, against two simple guesses, the better each week its baseline, and NOAA\'s three fields named', () => {
        expect(said).toContain('From format 14, a weather model, of the task weather-alerts, predicts each Monday night how many flood alerts each of the 48 contiguous states will have in the Monday-to-Sunday week that starts the following Monday, counting one for each event in each county or forecast zone. Weeks are in UTC. It learns from the alerts through the Sunday before, and its one hold, 2w, is scored once that week is over, by the run the Monday night after it ends, 2 weeks after the prediction.');
        expect(said).toContain('Its baseline is the better guess each week, the one with the lower loss, and an attempt goes live when its loss on its held-out weeks beats the baseline\'s. It is never taken down.');
        expect(page).toContain('A weather model\'s, from format 14, is `loss` alone: how far its predicted counts were from the real ones, over the 48 states. Lower is better.');
        expect(page).toContain('| Usual for the time of year | `baseline_usual_loss` | each state has its average count for that week of the year |');
        expect(page).toContain('| Last week\'s count, carried forward | `baseline_last_week_loss` | each state has its count in the newest finished week when the prediction was made |');
        expect(page).toContain('Its baseline is the better guess each week, the one with the lower loss, as `baseline_loss`. It predicts one hold, in weeks:');
        expect(page).toContain('| `2w` | the Monday-to-Sunday week that starts the following Monday | the Monday night after that week ends, 2 weeks after the prediction |');
        expect(page).toContain('The run on Monday night, Dec 21, 2026 reads the alerts through Sunday, Dec 20, and predicts Dec 28 to Jan 3. The run on Monday night, Jan 4, 2027 scores that week.');
        expect([weeksAfter('2026-12-21', 1), daysAfter('2026-12-28', 6), weeksAfter('2026-12-28', 1)]).toEqual(['2026-12-28', '2027-01-03', '2027-01-04']);
        NOAA_FIELDS.forEach((field) => expect({ field, named: page.includes(`\`${field}\``) }).toEqual({ field, named: true }));
    });

    it('documents a weather model\'s predictions for signed-in readers: no Ticker, its columns, format 14\'s newest week sorted by state, and a 404 before its first', () => {
        const section = text.slice(text.indexOf('### A weather model\'s predictions for each state'), text.indexOf('### Answers'));
        const answers = text.slice(text.indexOf('### Answers'), text.indexOf('## Errors'));
        const [, fourteen] = allShownIn(section);
        const shown = csvRowsOf(fourteen);
        const states = shown.map((row) => row.state);
        const nights = rowsOf('weather-history');

        expect(section).toMatch(/^### A weather model's predictions for each state\n/);
        PICKS.forEach((column) => expect(section).toContain(`\`${column}\``));
        expect(fourteen.split('\n')[0]).toBe(PICKS.join(','));
        expect(fourteen).toContain('\n2026-12-21,AL,6.51,7.26,17.0\n');
        expect(states).toEqual([...states].sort());

        //
        // format 14's file: the newest prediction of the history above, the
        // night of Dec 14's, for its week plus 14 days
        //
        expect(shown.map((row) => row.week)).toEqual(shown.map(() => weeksAfter(nights[nights.length - 1].week, 2)));
        expect(flat(section)).toContain('with no `Ticker`, as for a home-values model: `Model=linear-flood-alerts&Report=picks`. A CSV string with a header row.');
        expect(flat(section)).toContain('Format 14\'s holds the newest week alone, one row per contiguous state, 48, sorted by state.');
        expect(flat(section)).toContain('`last_week`, the state\'s count in the newest week over when the week was predicted, carried forward, e.g. `17.0`;');
        expect(flat(section)).toContain('It has no column for how far a state is over its usual: the page works that out from `predicted` and `usual`.');
        expect(flat(section)).toContain('Format 14\'s file has no `alerts`, `noaa` or `noaa_risk`. The prediction made on Monday night, Dec 14, 2026 is for Dec 21 to Dec 27, and its `last_week` is Dec 7 to Dec 13\'s count');
        expect(section).not.toContain('| Status |');
        expect(answers).toMatch(/\| 404 \| .*; a weather model before its first prediction; .*\|/);
        expect(page).toContain('and from format 14 a weather model\'s predictions for each state, are served to signed-in readers alone');
        expect(operation.parameters.find((each) => each.name === 'Report').schema.enum).toEqual(['summary', 'history', 'track-record']);
        expect(operation.description).toContain('From format 14, so is a weather model\'s prediction for each state.');
    });

    it('says how the pages read a weather model: its summary, its 2w hold, and the table of the states, the newest week\'s, for signed-in readers', () => {
        const application = flat(text.slice(text.indexOf('## In the application'), text.indexOf('## Try it')));

        expect(application).toContain('which refuses `Model` without `summary`, `history` or `track-record`, the reports the pages read');
        expect(application).toContain('Fetched by `loadListing`, `loadSummary`, `loadReport`, `loadOptionPicks`, `loadZipPicks`, `loadPairPicks` and `loadStatePicks`');
        expect(application).toContain('"New \u00b7 week 4 of 13", the 13 read from its summary\'s `average_days`.');
        expect(application).toContain('Its row\'s trend line is its summary\'s `trend`.');
        expect(application).toContain('Its page\'s table of the states, from the predictions, is for signed-in readers, and shows the newest week\'s rows alone. A signed-out reader sees a line asking them to sign in, and no request is made.');
    });

    it('names nothing of the contract it replaced: no week after next, average_weeks, states column, or a simple guess\'s loss without baseline_', () => {
        [['model.md', text], ['model.json', JSON.stringify(document)]].forEach(([name, each]) => {
            expect({ name, old: each.match(/week after next|average_weeks|(?<![a-z_])(usual_loss|last_week_loss)|,states,/g) }).toEqual({ name, old: null });
        });
    });

    it('names format 15, and what it added: NOAA beside a weather model, and its predictions over 53 weeks', () => {
        const listed = listing.properties.format_version.description;

        expect(listed).toContain('15: NOAA\'s week-2 hazards outlook beside a weather model: a track record\'s noaa_loss, and noaa in a summary\'s averages; and a weather model\'s predictions for each state over its newest 53 predicted weeks, with each state\'s alerts, noaa and noaa_risk. It goes up');
        expect(text).toMatch(/\| 15 \| NOAA's week-2 hazards outlook beside a weather model: a track record's `noaa_loss`, and a summary's `averages\.noaa`; and a weather model's predictions for each state over its newest 53 predicted weeks, with each state's `alerts`, `noaa` and `noaa_risk` \|\n\nIt goes up/);
        expect(document.info.description).toContain('The listing says what category each model is in, finance or weather. From format 15, a weather model is set beside NOAA\'s week-2 hazards outlook too.');
        expect(document.info.description).toContain('From format 14, so is a weather model\'s newest prediction for each state, and from format 15 its newest 53 predicted weeks.');
    });

    it('says that from format 15 a weather model is set beside NOAA\'s outlook, and which days each looks at, word for word', () => {
        expect(said).toContain(`From format 15, it is set beside NOAA's week-2 hazards outlook too, turned into a count for each state and scored the same way. ${TIMING} Format 15 adds noaa_loss to its track record, noaa to its summary's averages, and noaa and noaa_risk to its predictions for each state, as the Model API page says.`);
        expect(page).toContain(`From format 15, it is set beside NOAA's week-2 hazards outlook too, turned into a count for each state and scored the same way. ${TIMING} Format 15 adds \`noaa_loss\` to a track record, \`noaa\` to a summary's \`averages\`, and \`noaa\` and \`noaa_risk\` to the predictions for each state, each below.`);

        //
        // the days add up: the alerts up to Sunday, Dec 20, and the model's week
        // from 8 days later, Monday, Dec 28; NOAA's outlook of the next day,
        // Monday, Dec 21, for days 8 to 14 ahead, Tuesday, Dec 29, to Monday,
        // Jan 4
        //
        expect([daysAfter('2026-12-20', 8), daysAfter('2026-12-21', 8), daysAfter('2026-12-21', 14)]).toEqual(['2026-12-28', '2026-12-29', '2027-01-04']);
        expect([isMonday('2026-12-21'), isMonday('2026-12-28'), isMonday('2027-01-04')]).toEqual([true, true, true]);
    });

    it('keeps NOAA\'s averages out of the listing, which has no averages: they are in a weather model\'s summary alone', () => {
        const entry = text.slice(text.indexOf('From format 14, a **weather model**\'s entry'), text.indexOf('**`format_version`**'));

        expect(Object.keys(model.properties).filter((key) => /averages|noaa/.test(key))).toEqual([]);
        expect(JSON.stringify(model)).not.toMatch(/noaa/i);
        report.models.forEach((each) => {
            expect({ name: each.name, averages: 'averages' in each }).toEqual({ name: each.name, averages: false });
        });
        expect(entry).not.toMatch(/noaa/i);
        expect(summary.properties.averages.properties).toHaveProperty('noaa');
    });

    it('documents the summary\'s noaa beside usual and last_week: NOAA\'s loss over the latest 13 scored weeks with a noaa_loss, how many weeks, and the model\'s over those same weeks', () => {
        const averages = summary.properties.averages;
        const noaa = averages.properties.noaa;
        const validate = ajv().compile(summary);
        const given = (set) => ({ ...summarizedNoaa, averages: { ...summarizedNoaa.averages, noaa: set } });

        expect(Object.keys(averages.properties).slice(-3)).toEqual(['usual', 'last_week', 'noaa']);
        expect(averages.required).not.toContain('noaa');
        expect(averages.description).toMatch(/From format 15, noaa averages weeks of its own\.$/);
        expect(noaa.required).toEqual(['loss', 'loss_2w', 'weeks', 'model_loss']);
        expect(Object.keys(noaa.properties)).toEqual(noaa.required);
        expect(noaa.properties.weeks).toMatchObject({ type: 'integer', minimum: 0 });
        expect(noaa.description).toMatch(/^From format 15: NOAA's week-2 hazards outlook's, beside usual and last_week, .* Left out before format 15\.$/);
        expect(noaa.description).toContain('over weeks of its own: the latest 13 scored weeks that have a noaa_loss. Compare model_loss with noaa.loss, not averages.model.loss, and say "over {weeks} weeks".');
        expect(noaa.properties.loss.description).toBe('NOAA\'s average loss over the latest 13 scored weeks that have a noaa_loss. Lower is better. Null before the first such week.');
        expect(noaa.properties.weeks.description).toBe('How many weeks that is.');
        expect(noaa.properties.model_loss.description).toBe('The model\'s average loss over those same weeks.');

        //
        // a noaa without its weeks or the model's loss over them is refused, as
        // is a part of a week; one whose losses are null, as before NOAA's first
        // scored week, is not
        //
        expect(validate(given({ loss: 0.9257, loss_2w: 0.9257 }))).toBe(false);
        expect(validate(given({ ...summarizedNoaa.averages.noaa, weeks: 2.5 }))).toBe(false);
        expect(validate(given({ loss: null, loss_2w: null, weeks: 0, model_loss: null }))).toBe(true);
        expect(page).toContain('`usual` and `last_week`, each simple guess\'s `loss` and `loss_2w`; and from format 15, beside them, `noaa`, NOAA\'s outlook\'s, over weeks of its own, below |');
        expect(page).toContain('From format 15, `averages` also has `noaa`, NOAA\'s outlook\'s, beside `usual` and `last_week`. It averages weeks of its own:');
        expect(page).toContain('| `loss` | NOAA\'s average loss over the latest 13 scored weeks that have a `noaa_loss`, and `null` before the first such week |');
        expect(page).toContain('| `loss_2w` | the same, on its one hold, `2w` |');
        expect(page).toContain('| `weeks` | how many weeks that is |');
        expect(page).toContain('| `model_loss` | the model\'s average loss over those same weeks |');
        expect(page).toContain('Compare `model_loss` with `noaa.loss`, not `averages.model.loss`, and say "over {weeks} weeks".');
    });

    it('shows linear-flood-alerts\' format 15 summary, held to its schema: format 14\'s, with NOAA\'s averages over the weeks of the format 15 track record that have a noaa_loss, as the page shows them', () => {
        const validate = ajv().compile(summary);
        const valid = validate(summarizedNoaa);
        const { noaa } = summarizedNoaa.averages;
        const scored = rowsOf('weather-track-record-noaa');
        const outlooked = scored.filter((row) => row.noaa_loss !== '').slice(-13);
        const from = text.indexOf('```json\n"noaa": ') + '```json\n'.length;

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(summarizedNoaa).toEqual({ ...summarized, averages: { ...summarized.averages, noaa: noaa } });
        expect(scored.map((row) => row.week)).toEqual(summarized.trend.map((entry) => entry.day));
        expect(outlooked.map((row) => row.week)).toEqual(['2026-11-16', '2026-11-30', '2026-12-07']);
        expect(noaa.weeks).toBe(outlooked.length);
        expect(noaa.loss).toBeCloseTo(averageOf(outlooked.map((row) => row.noaa_loss)), 4);
        expect(noaa.loss_2w).toBe(noaa.loss);
        expect(noaa.model_loss).toBeCloseTo(averageOf(outlooked.map((row) => row.loss)), 4);

        //
        // the model's own loss takes in the week NOAA has none for, so it isn't
        // the one to set beside NOAA's
        //
        expect(summarizedNoaa.averages.model.loss).toBeCloseTo(averageOf(scored.map((row) => row.loss)), 4);
        expect(summarizedNoaa.averages.model.loss).not.toBe(noaa.model_loss);
        expect(JSON.parse(`{${text.slice(from, text.indexOf('```', from))}}`)).toEqual({ noaa: noaa });
        expect(page).toContain('With the format 15 track record below, whose `noaa_loss` is 0.958, empty, 0.962 and 0.857 for its 4 weeks, the same summary has:');
        expect(page).toContain('Both are over the weeks of Nov 16, Nov 30 and Dec 7. The model\'s own `loss`, 0.912, takes in the week of Nov 23 too.');
    });

    it('shows linear-flood-alerts\' format 15 track record: format 14\'s weeks with noaa_loss, NOAA\'s loss that week, empty for a week without NOAA', () => {
        const scored = rowsOf('weather-track-record-noaa');
        const track = flat(text.slice(text.indexOf('From format 14, a weather model\'s track record'), text.indexOf('The pages work out each day\'s average themselves')));

        expect(headerOf('weather-track-record-noaa')).toEqual(TRACK.concat(['noaa_loss']));
        expect(scored.map(({ noaa_loss, ...rest }) => rest)).toEqual(rowsOf('weather-track-record'));
        expect(scored.map((row) => row.noaa_loss)).toEqual(['0.958', '', '0.962', '0.857']);
        expect(track).toContain('| `noaa_loss` | from format 15, NOAA\'s loss that week, scored the same way as the model\'s. Empty for a week without NOAA: every week predicted before format 15, and any week NOAA issued no outlook for |');
        expect(track).toContain('In format 15, NOAA issued no outlook for the week of Nov 23, so its `noaa_loss` is empty:');
        expect(track).toContain('Format 14\'s has no `noaa_loss` column.');
        expect(said).toContain('From format 15, it also has noaa_loss, NOAA\'s loss that week, scored the same way as the model\'s: empty for a week without NOAA, every week predicted before format 15, and any week NOAA issued no outlook for.');
    });

    it('documents format 15\'s predictions for each state: the newest 53 predicted weeks, newest first then by state, with each state\'s alerts, NOAA\'s count and NOAA\'s risk in NOAA\'s words', () => {
        const section = text.slice(text.indexOf('### A weather model\'s predictions for each state'), text.indexOf('### Answers'));
        const shown = allShownIn(section);
        const [fifteen, fourteen] = shown;
        const weeks = csvRowsOf(fifteen);
        const [newest, , scored] = weeks;
        const words = flat(section);

        expect(shown).toHaveLength(2);
        expect(fifteen.split('\n')[0]).toBe(PICKS_15.join(','));
        PICKS_15.forEach((column) => expect(section).toContain(`\`${column}\``));

        //
        // Alabama's rows after the run on Monday night, Dec 28: the week it
        // predicts, two weeks after the newest week over, then a week back at a
        // time, newest first
        //
        expect(weeks.map((row) => row.state)).toEqual(['AL', 'AL', 'AL']);
        expect(weeks.map((row) => row.week)).toEqual([weeksAfter('2026-12-21', 2), weeksAfter('2026-12-21', 1), '2026-12-21']);

        //
        // the two newest weeks aren't over, so their alerts are empty; the
        // newest's last_week is the alerts of the newest week over; and that
        // week's row is format 14's for AL, now with its alerts
        //
        expect(weeks.map((row) => row.alerts)).toEqual(['', '', '9']);
        expect(Number(newest.last_week)).toBe(Number(scored.alerts));
        expect(fourteen.split('\n')).toContain(PICKS.map((column) => scored[column]).join(','));

        //
        // NOAA's count is a number in each, and its risk one of NOAA's words
        //
        weeks.forEach((row) => {
            expect({ week: row.week, noaa: row.noaa !== '' && Number.isFinite(Number(row.noaa)) }).toEqual({ week: row.week, noaa: true });
            expect({ week: row.week, risk: RISKS.includes(row.noaa_risk) }).toEqual({ week: row.week, risk: true });
        });
        expect(words).toContain('A CSV string with a header row. From format 15, it holds the newest 53 predicted weeks, not just the newest: one row per week and contiguous state, the newest week first, then by state.');
        expect(words).toContain('Each row is one state\'s week:');
        expect(words).toContain('- from format 15, `alerts`, the state\'s actual flood alerts that week: `0` for a state with none, and empty for a week not scored yet. The two newest weeks are always empty, because a week is predicted before the week before it is over;');
        expect(words).toContain('- from format 15, `noaa`, NOAA\'s count for the state that week, e.g. `8.0`;');
        expect(words).toContain(`- from format 15, \`noaa_risk\`, the strongest area NOAA's outlook marks on any part of the state, in NOAA's words. From weakest to strongest: ${RISKS.slice(0, -1).map((risk) => `\`${risk}\``).join(', ')} and \`${RISKS[RISKS.length - 1]}\`. Empty means there's no NOAA data that week.`);
        expect(words).toContain('Alabama\'s rows after the run on Monday night, Dec 28, 2026, which predicts Jan 4 to Jan 10. The week of Jan 4\'s `last_week` is the week of Dec 21\'s `alerts`, the newest week over when it was predicted:');
    });

    it('says how the pages read NOAA and each state\'s weeks: nothing of NOAA\'s until the summary\'s averages.noaa.loss isn\'t null, NOAA\'s average from the summary, and counts alone for a state', () => {
        const application = flat(text.slice(text.indexOf('## In the application'), text.indexOf('## Try it')));

        expect(application).toContain('The pages show nothing of NOAA\'s until the summary\'s `averages.noaa.loss` isn\'t null, whatever the track record and the predictions hold.');
        expect(application).toContain('a line beside the loss, from the summary\'s `averages.noaa`, its `model_loss` beside its `loss`, "over 3 weeks" where `weeks` is 3; a line on the chart from the track record\'s `noaa_loss`; NOAA\'s risk in the table of the states, in NOAA\'s words, from the predictions\' `noaa_risk`; and NOAA\'s count in each state\'s weeks, from their `noaa`.');
        expect(application).toContain('From format 15, a signed-in reader also sees each state\'s weeks once they\'re over, under that table: what the model predicted beside the state\'s `alerts`. Counts only, with no score for one state: the model\'s score is the one for all 48 states together. A format 14 file, with one week and no `alerts`, shows the table alone.');
        expect(application).not.toMatch(/listing's `(averages|noaa)/);
    });

    it('says in the guide, in plain words, that NOAA comes in format 15, which days it looks at, and how its count is made', () => {
        const words = flat(guide);

        expect(words).toContain(`**NOAA's outlook:** it comes in format 15 of the [model API](../api/model.md). The model's row and page show nothing of NOAA's until the model's summary has NOAA's loss as a number, \`averages.noaa.loss\`. From then on, they also show how the model did against NOAA's week-2 hazards outlook. ${TIMING} A week with no outlook is left out of that comparison.`);
        expect(words).toContain('**How NOAA\'s count is made:** NOAA\'s outlook marks areas on a map, not counts. To score it the same way as the model, each state\'s NOAA areas are turned into a count by a straight line fitted on NOAA\'s past outlooks since 2011. It\'s the same kind of straight line as the model.');
        expect(words).toContain('There\'s no score for one state.');
    });

    it('names no winner between the model and NOAA\'s outlook in any of the docs, and its examples come out level', () => {
        const { noaa } = summarizedNoaa.averages;

        [['model.md', text], ['model.json', JSON.stringify(document)], ['models.md', guide]].forEach(([name, each]) => {
            expect({ name, claim: flat(each).match(/(beats?|better than|fewer misses than|more misses than|ahead of|behind)[^.:;]{0,40}NOAA/gi) }).toEqual({ name, claim: null });
        });

        //
        // as a row works it out: how far the model's loss is under or over
        // NOAA's, as a share of NOAA's, rounds to none -- "as many misses"
        //
        expect(Math.round((100 * Math.abs(noaa.loss - noaa.model_loss)) / noaa.loss)).toBe(0);
    });

    it('names nothing of NOAA\'s old contract: not served yet, a later change, shaped like usual, Fridays, or a risk of slight, moderate or high', () => {
        [['model.md', text], ['model.json', JSON.stringify(document)], ['models.md', guide]].forEach(([name, each]) => {
            expect({ name, old: flat(each).match(/not served yet|later change|shaped like usual|Fridays|isn't given it yet|\bslight\b|\bmoderate\b|`high`/gi) }).toEqual({ name, old: null });
        });
    });

    it('starts each of its examples\' summaries with what sets it apart, the weather summary right after the format 14 listing, and each format 15 example right after its format 14 one', () => {
        const names = Object.keys(media.examples);

        expect(media.examples['list-format-14'].summary).toMatch(/^Format 14 listing: /);
        expect(media.examples['weather-summary'].summary).toMatch(/^linear-flood-alerts summary: /);
        expect(media.examples['weather-summary-noaa'].summary).toMatch(/^Format 15 summary: linear-flood-alerts' /);
        expect(media.examples['weather-history'].summary).toMatch(/^linear-flood-alerts history: /);
        expect(media.examples['weather-track-record'].summary).toMatch(/^linear-flood-alerts track record: /);
        expect(media.examples['weather-track-record-noaa'].summary).toMatch(/^Format 15 track record: linear-flood-alerts' /);
        expect(names.indexOf('weather-summary')).toBe(names.indexOf('list-format-14') + 1);
        expect(names.indexOf('weather-summary-noaa')).toBe(names.indexOf('weather-summary') + 1);
        expect(names.indexOf('weather-track-record-noaa')).toBe(names.indexOf('weather-track-record') + 1);
    });
});

describe('knowledge-graph.json, the two lists a night adds to (#269)', () => {
    const paths = documentOf('knowledge-graph').paths;

    it.each(['/knowledge-graph', '/knowledge-graph/tables/days'])('keeps %s five minutes, then only through an error, never stale while refetched', (route) => {
        const header = paths[route].get.responses['200'].headers['Cache-Control'];

        expect(header.schema).toEqual({ type: 'string' });
        expect(header.example).toBe('public, max-age=300, stale-if-error=86400');
        expect(header.description).not.toMatch(/usable stale/);
    });
});

describe('knowledge-graph.json, when each graph started and finished (#285)', () => {
    const paths = documentOf('knowledge-graph').paths;
    const media = (route) => paths[route].get.responses['200'].content['application/json'];
    const build = media('/knowledge-graph').schema.properties.report.properties.graphs.items.properties;
    const metadata = media('/knowledge-graph/{graph}').schema.properties.report.properties.build_metadata.properties;
    const day = media('/knowledge-graph/tables/days').schema.properties.report.properties.rows.items;
    const ROW = ['day', 'run', 'tables_started', 'tables_finished', 'published', 'sources'];

    it('says the listing\'s built is when the build started, and that a schema from 1.10 says when it finished', () => {
        expect(build.built.description).toMatch(/^When the build started, in UTC/);
        expect(build.built.description).toContain('build_metadata.build_finished_timestamp');
        expect(metadata.build_finished_timestamp.type).toBe('string');
        expect(metadata.build_finished_timestamp.description).toMatch(/From schema version 1\.10, and absent before it/);
    });

    it('documents when each day\'s tables were written, between its run and when its upload started', () => {
        expect(Object.keys(day.properties)).toEqual(ROW);
        ['tables_started', 'tables_finished'].forEach((field) => {
            expect({ field, type: day.properties[field].type }).toEqual({ field, type: ['string', 'null'] });
        });
        expect(day.required).toEqual(['day']);
        expect(day.properties.published.description).toMatch(/^When the run began uploading the day/);
    });

    it('shows both on every documented day', () => {
        media('/knowledge-graph/tables/days').example.report.rows.forEach((row) => {
            expect({ day: row.day, fields: Object.keys(row) }).toEqual({ day: row.day, fields: ROW });
        });
    });
});

//
// each feed of the bls, housing and rates streams, named <source>/<feed> as the
// performance api's Group=feed names it; Group=host answers one series per
// source instead. bls's are lower case here, where the datalake writes its bls
// series in upper case. The datalake's housing and rates rows name the same
// feeds, the category the source and the series the feed
//
const FEEDS = {
    bls: ['cpi', 'eci', 'empsit', 'jolts', 'laus', 'metro', 'ppi', 'realer', 'wkyeng', 'ximpim']
        .map((feed) => `bls/${feed}`),
    housing: [
        'home_value', 'home_value_forecast', 'for_sale', 'asking_price', 'price_cuts', 'new_listings',
        'rent', 'sale_price', 'days_to_pending', 'for_sale_weekly', 'asking_price_weekly', 'price_cuts_weekly',
    ].map((feed) => `housing/${feed}`),
    rates: [
        'fed/prime_rate', 'fed/consumer_credit_terms', 'fdic/national_rates',
        'cfpb/apor_fixed', 'cfpb/apor_adjustable', 'fhfa/nmdb_rate', 'ncua/rates',
    ],
};

//
// a csv's rows, each keyed by its header. None for a report that is null, as
// the performance api's is for a window with no rows
//
function csvRowsOf(csv) {
    if (typeof csv !== 'string') {
        return [];
    }

    const [header, ...lines] = csv.trim().split('\n').map((line) => line.split(','));

    return lines.map((cells) => Object.fromEntries(header.map((name, at) => [name, cells[at]])));
}

//
// whether there is a name at all, and every one is among those allowed
//
function onlyOf(names, allowed) {
    return names.length > 0 && names.every((name) => allowed.includes(name));
}

//
// the datalake's housing and rates examples, each found by what it holds rather
// than by its name: every row one of the dataset's feeds, its category the
// source, always housing for housing, and its series the feed
//
describe('datalake.json, the housing and rates examples (#348)', () => {
    const operation = documentOf('datalake').paths['/datalake'].get;
    const parameter = (name) => operation.parameters.find((each) => each.name === name);
    const examples = examplesOf(operation.responses['200'].content['application/json']);

    it('offers housing and rates as Data examples, and still bls', () => {
        expect(examplesOf(parameter('Data')).map(([, value]) => value))
            .toEqual(expect.arrayContaining(['bls', 'housing', 'rates']));
    });

    it('offers more than one period as Scale', () => {
        const periods = examplesOf(parameter('Scale').content['application/json'])
            .map(([, value]) => JSON.stringify(value));

        expect(new Set(periods).size).toBeGreaterThanOrEqual(2);
    });

    it.each(['housing', 'rates'])('shows a %s answer, every row one of its feeds', (dataset) => {
        const shown = examples.filter(([, { report }]) => onlyOf(
            csvRowsOf(report['data-distribution']).map((row) => `${row.category}/${row.series}`),
            FEEDS[dataset]
        ));

        expect({ dataset, shown: shown.length > 0 }).toEqual({ dataset, shown: true });
    });
});

//
// the performance api's housing and rates examples, and Group's, each report
// found by the series it holds rather than by its name. By host, the default,
// a stream answers one series per source: housing for housing, and fed, fdic,
// cfpb, fhfa and ncua for rates. By feed, it answers one per feed
//
describe('performance.json, the housing and rates examples, and Group\'s (#348)', () => {
    const paths = documentOf('performance').paths;
    const operation = paths['/performance'].get;
    const parameter = (name) => operation.parameters.find((each) => each.name === name);
    const mediaOf = (route, status) => paths[route].get.responses[status].content['application/json'];

    //
    // the series each stream answers by each Group: by feed its feeds, and by
    // host the sources they come from
    //
    const SERIES = Object.fromEntries(Object.entries(FEEDS).map(([stream, feeds]) => [stream, {
        host: [...new Set(feeds.map((feed) => feed.split('/')[0]))],
        feed: feeds,
    }]));

    it('offers housing and rates as Stream examples', () => {
        expect(examplesOf(parameter('Stream')).map(([, value]) => value))
            .toEqual(expect.arrayContaining(['housing', 'rates']));
    });

    it('offers host and feed as Group examples', () => {
        expect(examplesOf(parameter('Group')).map(([, value]) => value))
            .toEqual(expect.arrayContaining(['host', 'feed']));
    });

    it.each([
        ['housing', 'host'],
        ['housing', 'feed'],
        ['rates', 'host'],
        ['bls', 'feed'],
    ])('shows %s by %s, each series named as the api names it', (stream, group) => {
        const shown = examplesOf(mediaOf('/performance', '200')).filter(([, { report }]) => onlyOf(
            csvRowsOf(report).map((row) => row.group_by),
            SERIES[stream][group]
        ));

        expect({ stream, group, shown: shown.length > 0 }).toEqual({ stream, group, shown: true });
    });

    it('lists housing and rates among the archive\'s streams, with no files', () => {
        //
        // the listing names every stream the api carries, whether or not it has
        // published anything, and nothing publishes these two
        //
        examplesOf(mediaOf('/performance/archive', '200')).forEach(([example, { report }]) => {
            const files = report.archives.filter((entry) => ['housing', 'rates'].includes(entry.stream));

            expect({ example, streams: report.streams, files })
                .toEqual({ example, streams: expect.arrayContaining(['housing', 'rates']), files: [] });
        });
    });

    it('shows the 404 for a housing archive, in the api\'s words', () => {
        //
        // a file the listing does not name is a 404 that names the id asked
        // for: a year's on the year's path, a month's on the month's
        //
        const HOUSING = {
            '/performance/archive/{stream}/{year}': /^archive housing\/\d{4} NOT in the listing$/,
            '/performance/archive/{stream}/{year}/{month}': /^archive housing\/\d{4}\/\d{2} NOT in the listing$/,
        };
        const said = Object.keys(HOUSING).flatMap((route) => examplesOf(mediaOf(route, '404'))
            .map(([, { report }]) => ({ route, report })));

        expect({ said, housing: said.some(({ route, report }) => HOUSING[route].test(report)) })
            .toEqual({ said, housing: true });
    });
});

describe('the guard itself', () => {
    it('rejects an example that does not match', () => {
        //
        // a validator that accepted everything would pass every assertion above.
        //
        const validate = ajv().compile(
            documentOf('performance').paths['/performance'].get.responses['200'].content['application/json'].schema
        );

        expect(validate({ report: 42 })).toBe(false);
        expect(validate({})).toBe(false);
    });

    it('has a redirect to hold to its Location', () => {
        //
        // only the performance archive answers with one, so without this the
        // redirect case above could pass by having nothing to check.
        //
        const redirects = operationsOf(documentOf('performance'))
            .filter(({ operation }) => operation.responses['302'])
            .map(({ route }) => route);

        expect(redirects).toEqual([
            '/performance/archive/{stream}/{year}',
            '/performance/archive/{stream}/{year}/{month}',
        ]);
    });

    it('holds a date-time to an offset', () => {
        //
        // the performance api's End refuses a date-time with no offset, so the
        // documentation may not show one
        //
        const validate = ajv().compile({ type: 'string', format: 'date-time' });

        expect(validate('2026-09-17T23:00:00-04:00')).toBe(true);
        expect(validate('2026-09-17T23:00:00Z')).toBe(true);
        expect(validate('2026-09-17T23:00:00')).toBe(false);
        expect(validate('2026-09-17')).toBe(false);
    });

    it('shows End answering an earlier window', () => {
        //
        // the second example of the performance report is the one End asks for:
        // Sep 17 by the hour, every row inside that day
        //
        const operation = documentOf('performance').paths['/performance'].get;
        const end = operation.parameters.find((parameter) => parameter.name === 'End');
        const earlier = operation.responses['200'].content['application/json'].examples.earlier.value.report;
        const days = earlier.trim().split('\n').slice(1).map((line) => line.split(',')[1].slice(0, 10));

        expect(end.example).toBe('2026-09-17T23:00:00-04:00');
        expect(days.length).toBeGreaterThan(0);
        expect(new Set(days)).toEqual(new Set(['2026-09-17']));
    });

    it('finds both kinds of example', () => {
        expect(examplesOf({ example: 1, examples: { a: { value: 2 } } })).toEqual([['example', 1], ['a', 2]]);
        expect(examplesOf({})).toEqual([]);
    });
});
