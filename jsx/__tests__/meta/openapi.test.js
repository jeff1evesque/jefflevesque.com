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

        expect(holds.anyOf).toHaveLength(3);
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
        const section = page.slice(page.indexOf('### A home-values model\'s predictions'), page.indexOf('### Answers'));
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
        expect(answers).toMatch(/^### Answers\n\nThe private path answers the picks and the predictions alike:\n\n\| Status \| When \|\n/);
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
