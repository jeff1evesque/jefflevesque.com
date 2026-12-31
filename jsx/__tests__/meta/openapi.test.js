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

//
// the columns the Model API page marks as sent only to an admin (#378), in the
// order `text` lists them: every column named in a list item that says so
//
function adminColumnsOf(text) {
    return text.match(/^- [\s\S]*?(?=\n- |\n\n)/gm)
        .filter((item) => /only to an admin/.test(item.replace(/\s+/g, ' ')))
        .flatMap((item) => [...new Set(item.match(/`\w+`/g))].map((name) => name.slice(1, -1)));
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

    it('leaves the picks\' columns to the Model API page, which names every one for signed-in readers (#290), and the two only an admin gets (#378)', () => {
        const page = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
        const section = page.slice(page.indexOf('## Signed-in readers: the picks'), page.indexOf('### A home-values model\'s predictions'));

        expect(section).toMatch(/^## Signed-in readers: the picks\n\n`GET https:\/\/api\.jefflevesque\.com\/v1\/private\/model\?Model=<name>&Report=picks`/);
        expect(section).toContain('Authorization: Bearer <ID token>');
        ['day', 'hold', 'rank', 'ticker', 'contract', 'call_put', 'strike', 'expiry', 'buy_on', 'sell_on',
            'last_bid', 'last_ask', 'chance', 'usual_chance', 'gain_low', 'gain_middle', 'gain_high']
            .forEach((column) => expect(section).toContain(`\`${column}\``));
        expect(adminColumnsOf(section)).toEqual(['last_bid', 'last_ask']);
        expect(section.replace(/\s+/g, ' ')).toContain('For everyone but an admin, `last_bid` and `last_ask` are left out, headings and all, not sent empty, so a script should read columns by name, not by position.');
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
        //
        // and from format 16, a refiner model's monthly version, which goes
        // live on schedule (#376)
        //
        expect(reason.enum).toEqual(['ahead_of_baseline', 'ahead_of_live', 'first', 'monthly_refit']);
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
        // a fifth since the weather model's (#370), 2 weeks, a sixth since the
        // refiner models' (#376), 20 trading days, and a seventh since the chip
        // equipment model's (#393), 3 and 5 trading days, and 20 (#395)
        //
        expect(holds.anyOf).toHaveLength(8);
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
        expect(answers).toMatch(/^### Answers\n\nThe private path answers the picks, the predictions, the pairs and the calls alike:\n\n\| Status \| When \|\n/);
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
        //
        // and from format 16, mlp, the refiner models' new type (#376)
        //
        expect(types.items.properties.id.enum).toEqual([...TYPES, 'mlp', 'trees']);
        expect(type.enum).toEqual([...TYPES, 'mlp', 'trees']);
        [types, type].forEach((each) => expect(each.description).toMatch(/^From format 13/));
        expect(page).toContain('"types": [{"id": "gnn", "name": "Graph neural network"}, {"id": "rnn", "name": "Recurrent neural network"}, {"id": "linear", "name": "Linear regression"}, {"id": "formula", "name": "Formula"}, {"id": "mlp", "name": "MLP"}, {"id": "trees", "name": "Boosted trees"}]');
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

        //
        // a 20d alone is a refiner model's hold from format 16 (#376), so the
        // option-pairs shape alone is held to both
        //
        expect(ajv().compile({ ...holds, anyOf: [pairs] })({ '20d': hold })).toBe(false);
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

    it('documents an option-pairs model\'s pairs for signed-in readers: no Ticker, its columns, the three only an admin gets and an example without them (#378), and a 404 before its first, among the answers it shares with the picks', () => {
        const section = text.slice(text.indexOf('### An option-pairs model\'s pairs'), text.indexOf('### A weather model\'s predictions for each state'));
        const answers = text.slice(text.indexOf('### Answers'), text.indexOf('## Errors'));
        const COLUMNS = [
            'day', 'rank', 'ticker', 'call', 'put', 'strike', 'expiry', 'buy_on', 'sell_on_20d', 'sell_on_30d',
            'stock_price', 'last_bid', 'last_ask', 'priced_move', 'usual_move', 'chance',
        ];
        const PRICES = ['stock_price', 'last_bid', 'last_ask'];
        const [, csv] = /```\n([^`]*)```/.exec(section);
        const [header, ...lines] = csv.trim().split('\n').map((line) => line.split(','));

        expect(section).toMatch(/^### An option-pairs model's pairs\n/);
        COLUMNS.forEach((column) => expect(section).toContain(`\`${column}\``));

        //
        // the three prices go only to an admin (#378), and no column in the page's
        // lists is marked so but these and the picks' two. A chip equipment model's
        // are in a table, from format 21 (#395). The example is what everyone else
        // gets: a header and a row without them, each cell under its heading
        //
        expect(adminColumnsOf(section)).toEqual(PRICES);
        expect(adminColumnsOf(text)).toEqual(['last_bid', 'last_ask', ...PRICES]);
        expect(page).toContain('For everyone but an admin, `stock_price`, `last_bid` and `last_ask` are left out, headings and all, not sent empty, so a script should read columns by name, not by position.');
        expect(page).toContain('both sent only to an admin. An option is for 100 shares, so one of each costs 100 times `last_ask`;');
        expect(header).toEqual(COLUMNS.filter((column) => !PRICES.includes(column)));
        expect(lines.map((cells) => cells.length)).toEqual([header.length]);
        expect(csvRowsOf(csv)).toEqual([{
            day: '2026-12-11',
            rank: '1',
            ticker: 'MU',
            call: 'MU    270219C00760000',
            put: 'MU    270219P00760000',
            strike: '760.0',
            expiry: '2027-02-19',
            buy_on: '2026-12-14',
            sell_on_20d: '2027-01-13',
            sell_on_30d: '2027-01-28',
            priced_move: '0.0343',
            usual_move: '0.0424',
            chance: '0.6502',
        }]);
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
    //
    // from format 16 a refiner model's summary comes between the weather
    // model's and any other model's (#376), and from format 20 the chip
    // equipment model's after it (#393)
    //
    const [listing, summary, , , , anySummary] = media.schema.properties.report.anyOf;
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
        //
        // followed by the chip equipment model's, from format 20 (#393)
        //
        expect(listing.properties.average_days.description).toMatch(/From format 14, a weather model averages its latest 13 scored weeks instead, and needs 13 before it is no longer New: its summary's average_days, not this\. /);
        expect(listing.description).toMatch(/from format 13, types, and from format 14, categories\.$/);
        expect(page).toContain('From format 14, a weather model averages its latest 13 scored weeks instead, and is New until it has 13: the 13 is its summary\'s `average_days`, not the listing\'s.');
    });

    it('documents a weather model\'s entry by week: its scored weeks, loss alone against the better simple guess, its weeks by their Mondays, and its one hold, 2w', () => {
        const live = model.properties.live.properties;

        expect(model.properties).not.toHaveProperty('noaa');
        //
        // followed by the chip equipment model's, from format 20 (#393)
        //
        expect(model.properties.scored_days.description).toMatch(/From format 14, a weather model's are weeks: its scored weeks\. /);
        //
        // each followed by a refiner model's, from format 16 (#376)
        //
        expect(model.properties.score.description).toMatch(/From format 14, a weather model's are its 2w hold's: loss alone, the other three null, averaged over its latest 13 scored weeks, whatever average_days says\. /);
        expect(model.properties.baseline.description).toMatch(/A weather model's is the better of its two simple guesses each week, the one with the lower loss: the usual count for that week of the year, or last week's count carried forward\. /);
        expect(live.kind.description).toMatch(/From format 14, a weather model's is first, then weekly, for the version made on a Monday night\. /);
        expect(live.days.description).toMatch(/From format 14, a weather model's count weeks, and its first and last are each a week's Monday, YYYY-MM-DD\./);
        expect(live.held_out.description).toContain('From format 14, a weather model\'s days are the weeks it was tested on, each its Monday, and its baseline_loss the baseline\'s.');
        expect(model.properties.holds.description).toMatch(/From format 14, a weather model has 2w alone, .*; its own score and baseline are its 2w's\. Here w means weeks\. /);
        expect(model.properties.down.description).toContain('Always null for a home-values model, which is never taken down, and from format 14 for a weather model, which is never taken down either.');
        expect(model.properties.behind.description).toContain('Always empty for a home-values model, and from format 14 for a weather model.');
        expect(page).toContain('From format 14, a **weather model**\'s entry counts weeks: in it, as in its summary, each field named `days` counts weeks, and each week is its Monday, `YYYY-MM-DD`.');
        expect(page).toContain('`baseline` is the better simple guess\'s loss each week, the lower of the two.');
        expect(page).toContain('`live.held_out.days` are the weeks the version was tested on, each its Monday.');
        expect(page).toContain('- `holds` has its one hold, `2w`, whose `days` counts its scored weeks.');
        expect(page).toContain('- `down` is always `null`, and `behind` is always empty: it is never taken down.');
        expect(page).toContain('From format 14, a weather model\'s is `2w` alone, below, and from format 16 a refiner model\'s is `20d` alone, below too. From format 20, a chip equipment model\'s are `3d` and `5d`, and from format 21 `20d` too, over every scored night, below as well.');
    });

    it('documents the 2w hold, a fifth shape of holds, and refuses one without its scores or under another name', () => {
        const holds = model.properties.holds;
        const [, , , , weekly] = holds.anyOf;
        const valid = ajv().compile(holds);
        const hold = { days: 4, score: null, baseline: null };

        //
        // and a sixth since the refiner models' (#376), and a seventh since
        // the chip equipment model's (#393)
        //
        expect(holds.anyOf).toHaveLength(8);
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
        expect(page).toContain('`report` is an object: one model\'s summary. From format 14, `/model` and a weather model\'s page read a weather model\'s summary, from format 16, `/model` and a refiner model\'s page read a refiner model\'s, from format 20, `/model` and a chip equipment model\'s page read a chip equipment model\'s, and from format 22, `/model` and a VIX model\'s page read a VIX model\'s, all below. No page reads any other model\'s, so its fields are not listed here.');
        expect(page).toContain('| `Report` | `summary`, `history`, `track-record` | `summary` for a weather model\'s row on `/model` and its page, from format 16 a refiner model\'s, from format 20 a chip equipment model\'s, and from format 22 a VIX model\'s;');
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
        const section = text.slice(text.indexOf('### A weather model\'s predictions for each state'), text.indexOf('### A refiner model\'s calls'));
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
        expect(application).toContain('Fetched by `loadListing`, `loadSummary`, `loadReport`, `loadOptionPicks`, `loadZipPicks`, `loadPairPicks`, `loadStatePicks`, `loadCallPicks`, `loadChipPicks` and `loadVixPicks`');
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

        expect(listed).toContain('15: NOAA\'s week-2 hazards outlook beside a weather model: a track record\'s noaa_loss, and noaa in a summary\'s averages; and a weather model\'s predictions for each state over its newest 53 predicted weeks, with each state\'s alerts, noaa and noaa_risk. 16: ');
        expect(text).toMatch(/\| 15 \| NOAA's week-2 hazards outlook beside a weather model: a track record's `noaa_loss`, and a summary's `averages\.noaa`; and a weather model's predictions for each state over its newest 53 predicted weeks, with each state's `alerts`, `noaa` and `noaa_risk` \|\n\| 16 \| /);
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
        const section = text.slice(text.indexOf('### A weather model\'s predictions for each state'), text.indexOf('### A refiner model\'s calls'));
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

//
// the two refiner models, which call Valero, and five refiners averaged, up or
// down each night, from flood alerts where the refineries are (#376). The
// page's examples are made up, as the issue gives them: mlp-refinery-floods'
// entry in the listing and its summary on the morning of Thu Jun 24, 2027, with
// 105 scored nights, Dec 21, 2026 to May 21, 2027, and its version of Jun 1 live
//
describe('model.md, format 16: the refiner listing and summary (#376)', () => {
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const page = text.replace(/\s+/g, ' ');
    const PICK_KEYS = ['name', 'nights', 'right', 'always_up', 'leaned_up_nights', 'rose_leaned_up', 'other_nights', 'rose_other', 'windows'];

    //
    // the market holidays from May 2026 to May 2027, the days these examples
    // span: Memorial Day, Juneteenth, Independence Day, observed on Friday,
    // Labor Day, Thanksgiving, Christmas, New Year's Day, Martin Luther King Jr.
    // Day, Presidents' Day and Good Friday
    //
    const HOLIDAYS = [
        '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
        '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26',
    ];

    //
    // the JSON the page shows in the ```json block that starts with `start`
    //
    function shownJson(start) {
        const from = text.indexOf(`\`\`\`json\n${start}`) + '```json\n'.length;

        return JSON.parse(text.slice(from, text.indexOf('```', from)));
    }

    //
    // the trading days from `first` to `last`, both 'YYYY-MM-DD' and both in
    //
    function tradingDaysOf(first, last) {
        const days = [];

        for (let at = new Date(`${first}T12:00:00Z`); at <= new Date(`${last}T12:00:00Z`); at.setUTCDate(at.getUTCDate() + 1)) {
            const day = at.toISOString().slice(0, 10);

            if (at.getUTCDay() % 6 !== 0 && !HOLIDAYS.includes(day)) {
                days.push(day);
            }
        }

        return days;
    }

    //
    // whether a share given to 3 places is a whole number of `nights`
    //
    function isShareOf(share, nights) {
        return Math.abs(share - Math.round(share * nights) / nights) < 0.0005;
    }

    const task = shownJson('{"id": "refiner-moves"');
    const entry = shownJson('{"name": "mlp-refinery-floods"');
    const summary = shownJson('{"picks": ');
    const fields = text.slice(text.indexOf('From format 16, a refiner model\'s summary counts nights.'), text.indexOf('## Response: a history'));

    it('names format 16, and what it added', () => {
        expect(text).toMatch(/\| 16 \| the refiner task, `refiner-moves`: its models' entries, with the hold `20d` and `live`'s `held_out` with the `reason` `monthly_refit`, and their summary, with its `picks` and `averages\.picks`;/);
        expect(text).toMatch(/Also the type `mlp`, with `types` listing only the types in use, and the weather task's `name`, "Alert counts" \|$/m);
    });

    it('says what a refiner model calls, how it is scored beside always calling up, its two picks, its no-floods copy, and that each monthly version goes live with no test', () => {
        expect(page).toContain('From format 16, a refiner model calls, each night, whether a pick goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later: Valero\'s stock, and five refiners\' stocks averaged. It says only up or down, not how far');
        expect(page).toContain('A refiner model\'s, from format 16, is `acc_up` alone: up/down accuracy.');
        expect(page).toContain('Its `acc_up` is each night\'s share of its picks called right, averaged over its latest 20 scored nights. Higher is better. Its baseline is always calling up: the same average of each night\'s share of its picks that went up.');
        expect(page).toContain('| Valero | `VLO` | Valero\'s stock |');
        expect(page).toContain('| Five refiners | `refiners5` | Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66, their five moves averaged |');
        expect(page).toContain('mlp-refinery-floods calls both picks, so each night\'s share is of two. gnn-refinery-floods calls `VLO` alone.');
        expect(page).toContain('Each refiner model also trains a copy of itself with every flood number set to 0: its no-floods copy.');
        expect(page).toContain('A refiner model\'s new version is built from scratch on the first night of each month instead, and goes live at once, with no test.');
        expect(page).toContain('Its loss on its validation days, which it never trained on, is reported beside its no-floods copy\'s, but there\'s no test it has to pass first.');
        expect(page).toContain('a weather model\'s predictions for each state, and a refiner model\'s, a chip equipment model\'s and a VIX model\'s nightly calls: see');
    });

    it('documents the refiner task, sorted by id between option-picks and weather-alerts, the type mlp after the four before it, and the weather task named Alert counts', () => {
        const ids = ['weather-alerts', task.id, 'option-picks'];

        expect(task).toEqual({ id: 'refiner-moves', name: 'Refiner moves', description: expect.any(String), scores: ['acc_up'] });
        expect(task.description).toMatch(/^Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later\./);
        expect([...ids].sort()).toEqual(['option-picks', 'refiner-moves', 'weather-alerts']);
        expect(page).toContain('From format 16 it lists only the types in use, in this order, with the new `mlp`, "MLP", last, and from format 22 `trees`, "Boosted trees", after it:');
        expect(page).toContain('| `type` | from format 13, what type of model it is: one of the `id`s in `types`, `gnn`, `rnn`, `linear` or `formula`, from format 16 `mlp`, or from format 22 `trees` |');
        expect(page).toContain('From format 16, Refiner moves, `refiner-moves`, comes between Option picks, `option-picks`, and the weather task, `weather-alerts`, and `/model` lists it after Option picks, before Home values.');
        expect(page).toContain('Also from format 16, the weather task\'s `name` is "Alert counts". `/model` shows each task\'s `name` as the listing gives it.');
    });

    it('shows mlp-refinery-floods\' entry as the issue gives it: acc_up alone on its 20d hold, its monthly version live with the reason monthly_refit, and every attempt live', () => {
        const NONE = { loss: null, auc_up: null, auc_beats: null };
        const { days, held_out: heldOut } = entry.live;
        const validation = tradingDaysOf('2026-05-04', '2027-04-30');

        expect(entry).toMatchObject({ task: 'refiner-moves', type: 'mlp', category: 'finance', started: '2026-12-21', retired: null, scored_days: 105, down: null, behind: [] });
        expect(entry.live).toMatchObject({ since: '2027-06-01', version: '20270601_mlp-refinery-floods', kind: 'monthly', fine_tune: null });
        expect(days).toEqual({ training: 4612, stopping: 250, first: '2008-01-02', last: '2027-04-30' });
        expect(heldOut).toEqual({ days: ['2026-05-04', '...', '2027-04-30'], loss: 0.6874, replaced_loss: null, baseline_loss: 0.6921, reason: 'monthly_refit' });
        expect(entry.attempts).toEqual({ total: 7, went_live: 7 });
        expect([entry.score, entry.baseline]).toEqual([{ ...NONE, acc_up: 0.675 }, { ...NONE, acc_up: 0.65 }]);
        expect(entry.holds).toEqual({ '20d': { days: entry.scored_days, score: { acc_up: entry.score.acc_up }, baseline: { acc_up: entry.baseline.acc_up } } });

        //
        // the dates add up: 250 validation days, its stopping days, the newest
        // its last; and 105 scored nights from its started to May 21
        //
        expect([validation.length, validation[validation.length - 1]]).toEqual([days.stopping, days.last]);
        expect(tradingDaysOf(entry.started, '2027-05-21')).toHaveLength(entry.scored_days);
        expect(page).toContain('From format 16, a **refiner model**\'s entry has only the fields every model\'s has.');
        expect(page).toContain('- `scored_days` counts the nights that have a result in.');
        expect(page).toContain('- `live.kind` is `first` for its first version, then `monthly`.');
        expect(page).toContain('- `live.held_out` is the live version\'s validation days, its stopping days, which it never trained on: `days`, those days; `loss`, its loss on them; `baseline_loss`, its no-floods copy\'s loss on them; `replaced_loss`, `null`; and `reason`, `monthly_refit`.');
        expect(page).toContain('- `attempts.total` always equals `attempts.went_live`: each monthly version goes live.');
        expect(page).toContain('- `down` is `null`, and `behind` is empty.');
        expect(page).toContain('The `held_out` days are cut short here: the listing gives all 250, May 4, 2026 to Apr 30, 2027.');
        expect(page).toContain('From format 16, a refiner model\'s is `monthly_refit`, below.');
    });

    it('shows mlp-refinery-floods\' summary: its two picks, the averages its entry has, each pick\'s figures over every scored night adding up, and a trend of its last 60 nights', () => {
        const { averages, trend } = summary;
        const [oldest, cut, newest] = trend;

        expect(summary.picks).toEqual([{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }]);
        expect(summary).toMatchObject({ status: 'live', average_days: 20 });
        expect(averages).toEqual({ days: 20, '20d_days': 20, model: { acc_up: entry.score.acc_up }, baseline: { acc_up: entry.baseline.acc_up }, picks: expect.any(Object) });
        expect(Object.keys(averages.picks)).toEqual(summary.picks.map((pick) => pick.id));
        summary.picks.forEach(({ id, name }) => {
            const pick = averages.picks[id];

            expect({ id, keys: Object.keys(pick) }).toEqual({ id, keys: PICK_KEYS });
            expect({ id, name: pick.name, nights: pick.nights }).toEqual({ id, name, nights: entry.scored_days });
            expect({ id, nights: pick.leaned_up_nights + pick.other_nights }).toEqual({ id, nights: pick.nights });
            expect({ id, windows: pick.windows }).toEqual({ id, windows: Math.floor(pick.nights / 20) });

            //
            // each share is of whole nights, and the nights it went up are
            // those the floods pushed it toward up and the others
            //
            [['right', pick.nights], ['always_up', pick.nights], ['rose_leaned_up', pick.leaned_up_nights], ['rose_other', pick.other_nights]].forEach(([key, nights]) => {
                expect({ id, key, whole: isShareOf(pick[key], nights) }).toEqual({ id, key, whole: true });
            });
            expect(Math.round(pick.rose_leaned_up * pick.leaned_up_nights) + Math.round(pick.rose_other * pick.other_nights)).toBe(Math.round(pick.always_up * pick.nights));
        });
        expect([oldest.day, cut, newest.day]).toEqual(['2027-02-26', '...', '2027-05-21']);
        expect(tradingDaysOf(oldest.day, newest.day)).toHaveLength(60);
        expect(newest).toEqual({ day: newest.day, score: averages.model, baseline: averages.baseline });
        ['picks', 'status', 'average_days', 'averages', 'days', '20d_days', 'model', 'baseline', 'trend', 'day', 'score', ...PICK_KEYS].forEach((field) => {
            expect({ field, named: fields.includes(`\`${field}\``) }).toEqual({ field, named: true });
        });
        expect(page).toContain('From format 16, a refiner model\'s summary counts nights. It has the fields of the model\'s entry in the listing, and:');
        expect(page).toContain('| `status` | `new` until it has 20 scored nights, then `live`, or `retired` for a retired model |');
        expect(page).toContain('| `windows` | `nights` divided by 20, rounded down: the separate 20-day windows so far |');
        expect(page).toContain('Nights next to each other share most of their 20 days, so `windows` counts the separate 20-day windows. About 12 fit in a year, a number the summary doesn\'t give.');
        expect(page).toContain('Valero was called right on 60 of its 105 nights, 0.571, and went up on 57 of them, 0.543. The floods pushed its call toward up on 39 nights, and it went up on 26 of those, 0.667, against 31 of the other 66, 0.470.');
    });
});

//
// the Refiner moves models (#376), which call each night whether Valero, and
// five refiners averaged, go up over 20 trading days. Their examples are made
// up, with the issue's values: the listing, and mlp-refinery-floods' summary,
// history and track record, on the morning of Thu Jun 24, 2027, after the run
// that scored its 105th night, May 21; and gnn-refinery-floods' summary while
// it was New, on the morning of Tue Feb 9, 2027, with 12 scored nights
//
describe('model.json, format 16: the Refiner moves models (#376)', () => {
    const document = documentOf('model');
    const operation = document.paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    //
    // from format 20 the chip equipment model's summary comes between a refiner
    // model's and any other model's (#393)
    //
    const [listing, , refiner, , , anySummary, csv] = media.schema.properties.report.anyOf;
    const model = listing.properties.models.items;
    const live = model.properties.live.properties;
    const holds = model.properties.holds;
    const report = media.examples['list-format-16'].value.report;
    const named = (name) => report.models.find((each) => each.name === name);
    const summarized = media.examples['refiner-summary'].value.report;
    const summarizedNew = media.examples['refiner-summary-new'].value.report;
    const headerOf = (example) => media.examples[example].value.report.split('\n')[0].split(',');
    const rowsOf = (example) => csvRowsOf(media.examples[example].value.report);
    const MODELS = ['gnn-refinery-floods', 'mlp-refinery-floods'];
    const PICKS = ['VLO', 'refiners5'];
    const HISTORY = [
        'day', 'kind', 'went_live', 'reason', 'attempt', 'fitting_days', 'stopping_days', 'started',
        'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss',
    ];
    const TRACK = ['day', 'version', 'picks', 'acc_up', 'baseline_acc_up'].concat(
        PICKS.flatMap((pick) => ['chance', 'chance_none', 'return', 'went_up', 'right', 'leaned_up'].map((column) => `${pick}_${column}`))
    );
    const FIGURES = ['name', 'nights', 'right', 'always_up', 'leaned_up_nights', 'rose_leaned_up', 'other_nights', 'rose_other', 'windows'];

    //
    // the issue's entry for mlp-refinery-floods, its 250 held_out days left
    // out, as the issue cuts them short
    //
    const ISSUE_ENTRY = {
        name: 'mlp-refinery-floods', task: 'refiner-moves', type: 'mlp', category: 'finance',
        description: 'MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are',
        started: '2026-12-21', retired: null, scored_days: 105, down: null, behind: [],
        live: {
            since: '2027-06-01', version: '20270601_mlp-refinery-floods', kind: 'monthly', fine_tune: null,
            days: { training: 4612, stopping: 250, first: '2008-01-02', last: '2027-04-30' },
            held_out: { days: [], loss: 0.6874, replaced_loss: null, baseline_loss: 0.6921, reason: 'monthly_refit' },
        },
        attempts: { total: 7, went_live: 7 },
        score: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.675 },
        baseline: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.65 },
        holds: { '20d': { days: 105, score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } } },
    };

    //
    // the issue's averages for mlp-refinery-floods, over its 105 scored nights
    //
    const ISSUE_AVERAGES = {
        days: 20, '20d_days': 20, model: { acc_up: 0.675 }, baseline: { acc_up: 0.65 },
        picks: {
            VLO: { name: 'Valero', nights: 105, right: 0.571, always_up: 0.543, leaned_up_nights: 39, rose_leaned_up: 0.667, other_nights: 66, rose_other: 0.47, windows: 5 },
            refiners5: { name: 'Five refiners', nights: 105, right: 0.552, always_up: 0.562, leaned_up_nights: 36, rose_leaned_up: 0.639, other_nights: 69, rose_other: 0.522, windows: 5 },
        },
    };

    //
    // the average of a list of numbers
    //
    function averageOf(values) {
        return values.reduce((total, value) => total + Number(value), 0) / values.length;
    }

    //
    // the share of `rows` whose `column` is '1', as a pick's figures count it
    //
    function shareOf(rows, column) {
        return rows.filter((row) => row[column] === '1').length / rows.length;
    }

    //
    // whether `day`, 'YYYY-MM-DD', is a weekday
    //
    function isWeekday(day) {
        return new Date(`${day}T12:00:00Z`).getUTCDay() % 6 !== 0;
    }

    it('names format 16, and what it added', () => {
        const listed = listing.properties.format_version.description;

        expect(listed).toContain('16: the refiner task, refiner-moves: its models\' listing entries, with the hold 20d and live\'s held_out\'s reason monthly_refit, and the model type mlp; a refiner model\'s summary, with its picks and each pick\'s averages;');
        expect(listed).toContain('its history, a row per monthly attempt, with fitting_days and stopping_days as counts; its track record, with picks and each pick\'s columns; and its calls, for signed-in readers.');
    });

    it('documents mlp, a type of its own, after the four before it, and Refiner moves\' place among the tasks, with the weather task named Alert counts', () => {
        const types = listing.properties.types;
        const tasks = listing.properties.tasks;

        expect(types.items.properties.id.enum.slice(-2)).toEqual(['mlp', 'trees']);
        expect(model.properties.type.enum.slice(-2)).toEqual(['mlp', 'trees']);
        expect(types.items.properties.id.description).toMatch(/; from format 16, mlp, a multilayer perceptron; or from format 22, trees, boosted trees\.$/);
        expect(types.items.properties.name.description).toMatch(/Formula, from format 16, MLP or, from format 22, Boosted trees\.$/);
        expect(types.description).toContain('It lists only the types its models use, in this order: gnn, rnn, linear, formula, from format 16, mlp, and from format 22, trees. Left out before format 13.');
        //
        // followed by Chip equipment moves' place, from format 20 (#393)
        //
        expect(tasks.description).toMatch(/From format 16, Refiner moves, refiner-moves, comes between Option picks and weather-alerts, which the listing names Alert counts from format 16\. \/model lists Refiner moves after the other tasks that count days, before Home values\. /);
        expect(['weather-alerts', 'refiner-moves', 'option-picks'].sort()).toEqual(['option-picks', 'refiner-moves', 'weather-alerts']);
    });

    it('documents a refiner model\'s entry: acc_up alone against always calling up, a monthly version live on schedule, and its validation days beside its no-floods copy\'s', () => {
        const heldOut = live.held_out;

        //
        // each followed by the chip equipment model's, from format 20 (#393),
        // but for its held-out days, which that model has none of
        //
        expect(model.properties.score.description).toMatch(/From format 16, a refiner model's are its 20d hold's: acc_up alone, the other three null, each night's share of its picks called right, averaged over its latest 20 scored nights\. /);
        expect(model.properties.baseline.description).toMatch(/A refiner model's is always calling up: its acc_up is each night's share of its picks that went up\. /);
        expect(live.kind.enum).toContain('monthly');
        expect(live.kind.description).toMatch(/From format 16, a refiner model's is first, then monthly, for the version made on the first night of a month\. /);
        expect(live.version).toMatchObject({ type: 'string' });
        expect(model.properties.live.required).not.toContain('version');
        expect(heldOut.description).toMatch(/From format 16, a refiner model's days are its validation days, those its live\.days counts as stopping, which decide nothing: it goes live on schedule\. Its baseline_loss is its no-floods copy's, the same model trained with every flood number set to 0, and its replaced_loss is null\./);
        expect(heldOut.properties.reason.enum.slice(-1)).toEqual(['monthly_refit']);
        expect(heldOut.properties.reason.description).toContain('From format 16, monthly_refit: a refiner model\'s monthly version, which goes live on schedule, whatever its scores. Left out before format 11.');
        expect(model.properties.attempts.description).toContain('A refiner model\'s went_live always equals its total: each of its monthly attempts goes live.');
        expect(model.properties.down.description).toMatch(/From format 16, always null for a refiner model too\. /);
        expect(model.properties.behind.description).toMatch(/From format 16, always empty for a refiner model too\. /);
        expect(holds.description).toMatch(/From format 16, a refiner model has 20d alone, held 20 trading days; its own score and baseline are its 20d's, acc_up alone\. .*Left out before format 5\.$/);
    });

    it('documents the 20d hold, a sixth shape of holds, with acc_up alone, and refuses one without its scores', () => {
        const shape = holds.anyOf[5];
        const valid = ajv().compile(holds);
        const scored = (score) => ({ '20d': { days: 105, score: score, baseline: { acc_up: 0.65 } } });

        expect(shape.title).toBe('A refiner model\'s hold, from format 16');
        expect(shape.required).toEqual(['20d']);
        expect(Object.keys(shape.properties)).toEqual(['20d']);
        expect(shape.properties['20d'].required).toEqual(['days', 'score', 'baseline']);
        ['score', 'baseline'].forEach((side) => expect({ side, required: shape.properties['20d'].properties[side].required }).toEqual({ side, required: ['acc_up'] }));
        expect(shape.properties['20d'].description).toContain('scored once the sell day\'s prices are in, by the run that night, 21 trading days after the night');
        expect(valid(scored({ acc_up: 0.675 }))).toBe(true);
        expect(valid({ '20d': { days: 0, score: { acc_up: null }, baseline: { acc_up: null } } })).toBe(true);
        expect(valid(scored({}))).toBe(false);
        expect(valid({ '20d': { days: 105, score: { acc_up: 0.675 } } })).toBe(false);
        MODELS.forEach((name) => expect({ name, valid: valid(named(name).holds) }).toEqual({ name, valid: true }));
    });

    it('shows a format 16 listing, held to the listing\'s own schema: the Refiner moves task, the types in use, gnn first, and both models', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const mlp = named('mlp-refinery-floods');
        const order = model.properties.type.enum;
        const ids = report.types.map((type) => type.id);

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(validate({ ...report, types: [{ id: 'perceptron', name: 'Perceptron' }] })).toBe(false);
        expect(validate({ ...report, models: [{ ...mlp, holds: { '20d': { days: 105, score: {}, baseline: { acc_up: 0.65 } } } }] })).toBe(false);
        expect(validate({ ...report, models: [{ ...mlp, live: { ...mlp.live, held_out: { ...mlp.live.held_out, reason: 'on_schedule' } } }] })).toBe(false);
        expect(report.format_version).toBe(16);
        expect(report.tasks).toEqual([{
            id: 'refiner-moves',
            name: 'Refiner moves',
            description: 'Whether Valero\'s stock, and five refiners\' stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. Predicted every night from flood alerts where refineries are, and scored once the sell day\'s prices are in.',
            scores: ['acc_up'],
        }]);
        expect(report.types).toEqual([{ id: 'gnn', name: 'Graph neural network' }, { id: 'mlp', name: 'MLP' }]);
        expect(ids).toEqual(order.filter((id) => ids.includes(id)));
        expect(report.categories).toEqual([{ id: 'finance', name: 'Finance' }]);
        expect(report.models.map((each) => each.name)).toEqual(MODELS);
        expect(report.models[0].type).toBe(order[0]);
        expect(report.models[0].category).toBe(model.properties.category.enum[0]);
        report.models.forEach((each) => expect({ name: each.name, typed: ids.includes(each.type) }).toEqual({ name: each.name, typed: true }));
    });

    it('shows mlp-refinery-floods as the issue gives it, with all 250 of its validation days, and gnn-refinery-floods beside it', () => {
        const mlp = named('mlp-refinery-floods');
        const days = mlp.live.held_out.days;

        expect({ ...mlp, live: { ...mlp.live, held_out: { ...mlp.live.held_out, days: [] } } }).toEqual(ISSUE_ENTRY);
        expect(days).toHaveLength(mlp.live.days.stopping);
        expect([days[0], days[days.length - 1]]).toEqual(['2026-05-04', mlp.live.days.last]);
        expect(days).toEqual([...new Set(days)].sort());
        expect(days.every(isWeekday)).toBe(true);
        report.models.forEach((each) => {
            expect({ name: each.name, live: each.live }).toMatchObject({ name: each.name, live: { since: '2027-06-01', kind: 'monthly', fine_tune: null } });
            expect(each.live.held_out).toMatchObject({ replaced_loss: null, reason: 'monthly_refit' });
            expect(each.live.held_out.days).toEqual(days);
            expect(each.attempts.total).toBe(each.attempts.went_live);
            expect(each).toMatchObject({ task: 'refiner-moves', category: 'finance', retired: null, down: null, behind: [] });
            expect(each.holds).toEqual({ '20d': { days: each.scored_days, score: { acc_up: each.score.acc_up }, baseline: { acc_up: each.baseline.acc_up } } });
            expect([each.score.loss, each.score.auc_up, each.score.auc_beats]).toEqual([null, null, null]);
        });
        expect(named('gnn-refinery-floods').type).toBe('gnn');
    });

    it('documents a refiner model\'s summary, which /model and its page read, and still any other model\'s, which no page reads', () => {
        const averages = refiner.properties.averages;
        const validate = ajv().compile(refiner);

        expect(refiner.description).toMatch(/^Asked with Model and Report=summary, from format 16, of a refiner model: its summary, which \/model reads for the model's row, and the model's page reads too\. It has the model's fields from the listing/);
        expect(refiner.required).toEqual(['picks', 'status', 'average_days', 'averages', 'trend']);
        expect(refiner.properties.picks.items.properties.id.enum).toEqual(PICKS);
        expect(refiner.properties.status.enum).toEqual(['new', 'live', 'retired']);
        expect(averages.required).toEqual(['days', '20d_days', 'model', 'baseline', 'picks']);
        ['model', 'baseline'].forEach((side) => expect({ side, required: averages.properties[side].required }).toEqual({ side, required: ['acc_up'] }));
        PICKS.forEach((pick) => expect({ pick, required: averages.properties.picks.properties[pick].required }).toEqual({ pick, required: FIGURES }));
        expect(averages.properties.picks.properties.VLO.properties.windows.description).toMatch(/^How many separate 20-day windows its nights make so far: nights \/\/ 20\./);
        expect(refiner.properties.trend).toMatchObject({ type: 'array', maxItems: 60 });
        expect(refiner.properties.trend.items.required).toEqual(['day', 'score', 'baseline']);
        expect(validate(media.examples['weather-summary'].value.report)).toBe(false);
        expect(validate({ ...summarized, status: 'down' })).toBe(false);
        expect(validate({ ...summarized, picks: [] })).toBe(false);
        expect(validate({ ...summarized, picks: [{ id: 'XOM', name: 'Exxon Mobil' }] })).toBe(false);
        expect(validate({ ...summarized, averages: { ...summarized.averages, picks: { VLO: { name: 'Valero', nights: 105 } } } })).toBe(false);
        expect(anySummary).toEqual({ type: 'object', description: 'Asked with Model and Report=summary, of any other model: its summary. No page reads it, so its fields are not listed here.' });
        expect(csv.type).toBe('string');
    });

    it('shows mlp-refinery-floods\' summary, held to its schema: the listing\'s fields, its two picks, and the issue\'s averages', () => {
        const validate = ajv().compile(refiner);
        const valid = validate(summarized);
        const mlp = named('mlp-refinery-floods');

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        Object.entries(mlp).forEach(([key, value]) => expect({ key, value: summarized[key] }).toEqual({ key, value }));
        expect(summarized.picks).toEqual([{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }]);
        expect([summarized.status, summarized.average_days]).toEqual(['live', 20]);
        expect(summarized.averages).toEqual(ISSUE_AVERAGES);
        expect(summarized.trend).toHaveLength(60);
        expect(summarized.trend[summarized.trend.length - 1]).toEqual({ day: '2027-05-21', score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } });
    });

    it('shows gnn-refinery-floods\' summary while it was New, first, as the status list opens on new: Valero alone, over its first 12 scored nights', () => {
        const validate = ajv().compile(refiner);
        const valid = validate(summarizedNew);
        const { VLO } = summarizedNew.averages.picks;

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(summarizedNew.status).toBe(refiner.properties.status.enum[0]);
        expect(summarizedNew).toMatchObject({ name: 'gnn-refinery-floods', type: 'gnn', scored_days: 12, average_days: 20, attempts: { total: 3, went_live: 3 } });
        expect(summarizedNew.live).toMatchObject({ since: '2027-02-01', kind: 'monthly', days: { training: 4529, stopping: 250, last: '2026-12-30' } });
        expect(summarizedNew.picks).toEqual([{ id: 'VLO', name: 'Valero' }]);
        expect(Object.keys(summarizedNew.averages.picks)).toEqual(['VLO']);
        expect([summarizedNew.averages.days, summarizedNew.averages['20d_days']]).toEqual([12, 12]);
        expect([VLO.nights, VLO.leaned_up_nights + VLO.other_nights, VLO.windows]).toEqual([12, 12, 0]);
        expect(summarizedNew.trend.map((entry) => entry.day).slice(0, 2)).toEqual(['2026-12-21', '2026-12-22']);
        expect(summarizedNew.trend).toHaveLength(12);
        expect(summarizedNew.trend[11]).toEqual({ day: '2027-01-07', score: { acc_up: summarizedNew.averages.model.acc_up }, baseline: { acc_up: summarizedNew.averages.baseline.acc_up } });
        expect(summarizedNew.holds['20d']).toEqual({ days: 12, score: summarizedNew.averages.model, baseline: summarizedNew.averages.baseline });
    });

    it('averages the track record\'s nights to the summary\'s averages, trend and pick figures, and the listing\'s score', () => {
        const rows = rowsOf('refiner-track-record');
        const newest = rows.slice(-summarized.average_days);
        const { averages } = summarized;

        expect(rows).toHaveLength(named('mlp-refinery-floods').scored_days);
        expect(averages.model.acc_up).toBeCloseTo(averageOf(newest.map((row) => row.acc_up)), 4);
        expect(averages.baseline.acc_up).toBeCloseTo(averageOf(newest.map((row) => row.baseline_acc_up)), 4);
        expect(summarized.trend.map((entry) => entry.day)).toEqual(rows.slice(-60).map((row) => row.day));
        summarized.trend.forEach((entry) => {
            const at = rows.findIndex((row) => row.day === entry.day);
            const nights = rows.slice(Math.max(0, at + 1 - summarized.average_days), at + 1);

            expect(entry.score.acc_up).toBeCloseTo(averageOf(nights.map((row) => row.acc_up)), 4);
            expect(entry.baseline.acc_up).toBeCloseTo(averageOf(nights.map((row) => row.baseline_acc_up)), 4);
        });
        PICKS.forEach((pick) => {
            const figures = averages.picks[pick];
            const leaned = rows.filter((row) => row[`${pick}_leaned_up`] === '1');
            const other = rows.filter((row) => row[`${pick}_leaned_up`] === '0');

            expect({ pick, nights: figures.nights, leaned: figures.leaned_up_nights, other: figures.other_nights, windows: figures.windows })
                .toEqual({ pick, nights: rows.length, leaned: leaned.length, other: other.length, windows: Math.floor(rows.length / 20) });
            expect(figures.right).toBeCloseTo(shareOf(rows, `${pick}_right`), 3);
            expect(figures.always_up).toBeCloseTo(shareOf(rows, `${pick}_went_up`), 3);
            expect(figures.rose_leaned_up).toBeCloseTo(shareOf(leaned, `${pick}_went_up`), 3);
            expect(figures.rose_other).toBeCloseTo(shareOf(other, `${pick}_went_up`), 3);
        });
    });

    it('shows mlp-refinery-floods\' history: a row per monthly attempt, each built from scratch and live at once, its days as counts, and the issue\'s row for Jun 1', () => {
        const rows = rowsOf('refiner-history');
        const newest = rows[rows.length - 1];
        const mlp = named('mlp-refinery-floods');

        expect(headerOf('refiner-history')).toEqual(HISTORY);
        expect(rows.map((row) => row.day)).toEqual(['2026-12-21', '2027-01-04', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-03', '2027-06-01']);
        expect(media.examples['refiner-history'].value.report).toContain('\n2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6921\n');
        rows.forEach((row) => {
            expect(row).toMatchObject({ kind: 'monthly', went_live: 'true', reason: 'monthly_refit', attempt: `${row.day.replace(/-/g, '')}_mlp-refinery-floods`, stopping_days: '250' });
            expect({ day: row.day, counts: /^\d+$/.test(row.fitting_days) && /^\d+$/.test(row.stopping_days) }).toEqual({ day: row.day, counts: true });
        });
        expect(mlp.attempts).toEqual({ total: rows.length, went_live: rows.length });
        expect(mlp.started).toBe(rows[0].day);
        expect(mlp.live).toMatchObject({ since: newest.day, version: newest.attempt, days: { training: Number(newest.fitting_days), stopping: Number(newest.stopping_days) } });
        expect(mlp.live.held_out).toMatchObject({ loss: Number(newest.attempt_loss), baseline_loss: Number(newest.baseline_loss), reason: newest.reason });
        expect(said).toContain(`From format 16, a refiner model's history has a row per monthly attempt, oldest first: one on the first night of each month, and its first, whatever night that was. Its columns are ${HISTORY.slice(0, -1).join(', ')} and ${HISTORY[HISTORY.length - 1]}.`);
        expect(said).toContain('kind is always monthly, went_live always true and reason monthly_refit: each attempt is built from scratch and goes live at once, whatever its scores.');
        expect(said).toContain('baseline_loss its no-floods copy\'s on the same days: the same model, trained with every flood number set to 0. It has no live_loss.');
        expect(said).toContain('From format 16, monthly_refit: a refiner model\'s monthly attempt, which goes live on schedule, whatever its scores.');
    });

    it('shows mlp-refinery-floods\' track record: a row per scored night, each pick\'s call and how it did, and the issue\'s row for May 21', () => {
        const rows = rowsOf('refiner-track-record');
        const nights = rowsOf('refiner-history');

        expect(headerOf('refiner-track-record')).toEqual(TRACK);
        expect([rows[0].day, rows[rows.length - 1].day]).toEqual(['2026-12-21', '2027-05-21']);
        expect(media.examples['refiner-track-record'].value.report).toContain('\n2027-05-21,20270503_mlp-refinery-floods,2,0.5,0.5,0.5612,0.5655,-0.0183,0,0,0,0.5288,0.5301,0.0214,1,1,0\n');
        rows.forEach((row) => {
            const charge = nights.filter((night) => night.day <= row.day).pop();

            expect({ day: row.day, version: row.version, picks: row.picks }).toEqual({ day: row.day, version: charge.attempt, picks: '2' });
            expect(Number(row.acc_up)).toBeCloseTo(averageOf(PICKS.map((pick) => row[`${pick}_right`])), 6);
            expect(Number(row.baseline_acc_up)).toBeCloseTo(averageOf(PICKS.map((pick) => row[`${pick}_went_up`])), 6);
            PICKS.forEach((pick) => {
                const chance = Number(row[`${pick}_chance`]);
                const wentUp = row[`${pick}_went_up`] === '1';

                expect({ day: row.day, pick, right: row[`${pick}_right`] === '1', leaned: row[`${pick}_leaned_up`] === '1', rose: Number(row[`${pick}_return`]) > 0 })
                    .toEqual({ day: row.day, pick, right: (chance > 0.5) === wentUp, leaned: chance > Number(row[`${pick}_chance_none`]), rose: wentUp });
            });
        });
        expect(said).toContain('From format 16, a refiner model\'s track record has a row per night, written once its 20 trading days are over, by the run on its sell day, 21 trading days after the night.');
        expect(said).toContain('<pick>_leaned_up, 1 where <pick>_chance is higher than <pick>_chance_none, the floods pushing the call toward up, else 0. gnn-refinery-floods calls Valero alone, so its refiners5 columns are empty. A night not in yet has no row.');
    });

    it('says what a refiner model calls and how it is scored, and that its calls are served to signed-in readers alone', () => {
        const parameter = operation.parameters.find((each) => each.name === 'Report');

        expect(said).toContain('From format 16, a refiner model, of the task refiner-moves, calls each night whether each of its picks goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later: VLO, Valero, and refiners5, five refiners averaged, Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66.');
        expect(said).toContain('On the first night of each month a new version is trained again from scratch, and goes live at once: its loss on its validation days is reported beside its copy\'s, but it doesn\'t have to beat anything to go live.');
        expect(parameter.schema.enum).toEqual(['summary', 'history', 'track-record']);
        expect(parameter.description).toContain('or a refiner model\'s monthly attempt; or track-record, one row per day it predicted, a home-values model\'s month, a weather model\'s scored week, or a refiner model\'s night.');
        expect(operation.description).toContain('A refiner model\'s history has a row per monthly attempt, and its track record a row per night, once its 20 trading days are over.');
        expect(operation.description).toMatch(/From format 14, so is a weather model's prediction for each state\. From format 16, so are a refiner model's calls\. /);
        expect(document.info.description).toContain('From format 16, a refiner model calls each night whether Valero, and five refiners averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later');
        expect(document.info.description).toContain('and from format 15 its newest 53 predicted weeks. From format 16, so are a refiner model\'s calls.');
    });

    it('starts each of its examples\' summaries with what sets it apart, the two summaries right after the format 16 listing, the New one first, and each report right after the weather model\'s', () => {
        const names = Object.keys(media.examples);

        expect(media.examples['list-format-16'].summary).toMatch(/^Format 16 listing: /);
        expect(media.examples['refiner-summary-new'].summary).toMatch(/^gnn-refinery-floods summary: New /);
        expect(media.examples['refiner-summary'].summary).toMatch(/^mlp-refinery-floods summary: /);
        expect(media.examples['refiner-history'].summary).toMatch(/^mlp-refinery-floods history: /);
        expect(media.examples['refiner-track-record'].summary).toMatch(/^mlp-refinery-floods track record: /);
        expect(names.indexOf('list-format-16')).toBe(names.indexOf('weather-summary-noaa') + 1);
        expect(names.indexOf('refiner-summary-new')).toBe(names.indexOf('list-format-16') + 1);
        expect(names.indexOf('refiner-summary')).toBe(names.indexOf('refiner-summary-new') + 1);
        expect(names.indexOf('refiner-history')).toBe(names.indexOf('weather-history') + 1);
        expect(names.indexOf('refiner-track-record')).toBe(names.indexOf('weather-track-record-noaa') + 1);
    });
});

//
// the chip equipment model, which says each night whether to buy four makers of
// chip equipment, each call scored on two holds, 3 and 5 trading days (#393),
// and from format 21 on a third, 20 trading days, at the end here (#395). Its
// format 20 examples are the issue's numbers, completed: the listing and its
// summary on the morning of Sat May 8, 2027, with 87 scored nights, Dec 28, 2026
// to May 3, 2027, and its summary while it was New, on the morning of Wed Jan 6,
// with the first two of them. They are made up, but for its test on past years,
// whose numbers are real, so its years are cut to 2026, the one the issue gives
//
describe('model.json, format 20: the Chip equipment moves model (#393)', () => {
    const document = documentOf('model');
    const operation = document.paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const [listing, , , chip, , anySummary] = media.schema.properties.report.anyOf;
    const model = listing.properties.models.items;
    const live = model.properties.live.properties;
    const holds = model.properties.holds;
    const report = media.examples['list-format-20'].value.report;
    const [listed] = report.models;
    const summarized = media.examples['chip-summary'].value.report;
    const summarizedNew = media.examples['chip-summary-new'].value.report;
    const track = media.examples['chip-track-record'].value.report;
    const rows = csvRowsOf(track);
    const HOLDS = ['3d', '5d'];
    const SCORES = ['call_gain', 'call_wins'];
    const STOCKS = ['AMAT', 'KLAC', 'LRCX', 'TER'];
    const SCORED = ['stocks', 'call_gain', 'call_wins', 'baseline_call_gain', 'baseline_call_wins'];
    const TRACK = ['day', 'version', 'call', ...SCORED].concat(
        HOLDS.flatMap((hold) => [...SCORED, ...STOCKS.map((stock) => `${stock}_gain`)].map((column) => `${column}_${hold}`))
    );

    //
    // the six averages a summary gives a set of: the 3-day hold's under their
    // plain names, then each hold's own
    //
    const AVERAGED = ['', '_3d', '_5d'].flatMap((end) => SCORES.map((score) => `${score}${end}`));

    //
    // how many trading days after a night each hold's sell day is, the buy day
    // being the first of them, the 20-day hold's from format 21 (#395), and the
    // market holidays those days pass over: New Year's Day, Martin Luther King Jr.
    // Day, Washington's Birthday, Good Friday and Memorial Day
    //
    const SOLD = { '3d': 4, '5d': 6, '20d': 21 };
    const HOLIDAYS = ['2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31'];

    //
    // the issue's two scores on each hold, the model's and every night's
    //
    const ISSUE_HOLDS = {
        '3d': { days: 87, score: { call_gain: 0.0098, call_wins: 0.6667 }, baseline: { call_gain: 0.005, call_wins: 0.6207 } },
        '5d': { days: 85, score: { call_gain: 0.0135, call_wins: 0.6111 }, baseline: { call_gain: 0.0073, call_wins: 0.5647 } },
    };

    //
    // the issue's test on past years, with the one year it gives
    //
    const ISSUE_CHECK = {
        first: '2016-01-04', last: '2026-12-24', copies: 1000,
        holds: {
            '3d': {
                trades: 294, gain: 0.008834, wins: 0.598639, baseline_trades: 2758, baseline_gain: 0.003363, baseline_wins: 0.548949,
                copies_as_good: 0.011, years: [{ year: 2026, trades: 22, gain: 0.024995, wins: 0.772727, baseline_gain: 0.000746 }],
            },
            '5d': {
                trades: 203, gain: 0.011253, wins: 0.600985, baseline_trades: 2756, baseline_gain: 0.006202, baseline_wins: 0.578737,
                copies_as_good: 0.062, years: [{ year: 2026, trades: 15, gain: 0.011465, wins: 0.6, baseline_gain: 0.00276 }],
            },
        },
    };

    //
    // the issue's track record: its header, a buy call scored on the 3 and the
    // 5-day hold, a night without one, and a night with no 5-day result yet
    //
    const ISSUE_ROWS = [
        'day,version,call,stocks,call_gain,call_wins,baseline_call_gain,baseline_call_wins,stocks_3d,call_gain_3d,call_wins_3d,baseline_call_gain_3d,baseline_call_wins_3d,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,stocks_5d,call_gain_5d,call_wins_5d,baseline_call_gain_5d,baseline_call_wins_5d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d',
        '2027-04-19,20261228_formula-chip-equipment,buy,4,0.018,1,0.018,1,4,0.018,1,0.018,1,0.0082,0.0261,0.0174,0.0203,4,0.04635,1,0.04635,1,0.0362,0.0646,0.0279,0.0567',
        '2027-04-29,20261228_formula-chip-equipment,,4,,,-0.012175,0,4,,,-0.012175,0,-0.0096,-0.0044,-0.0305,-0.0042,4,,,-0.001525,0,0.0069,0.0063,-0.0341,0.0148',
        '2027-05-03,20261228_formula-chip-equipment,,4,,,-0.0033,0,4,,,-0.0033,0,0.0011,0.0037,-0.0188,0.0008,,,,,,,,,',
    ];

    //
    // the day `count` trading days after the night `night`, both 'YYYY-MM-DD'
    //
    function tradingDaysAfter(night, count) {
        const at = new Date(`${night}T12:00:00Z`);

        for (let left = count; left > 0;) {
            at.setUTCDate(at.getUTCDate() + 1);

            if (at.getUTCDay() % 6 !== 0 && !HOLIDAYS.includes(at.toISOString().slice(0, 10))) {
                left -= 1;
            }
        }

        return at.toISOString().slice(0, 10);
    }

    //
    // the track record's nights with a result on `hold` once the night
    // `newest` has run
    //
    function scoredBy(newest, hold) {
        return rows.filter((row) => tradingDaysAfter(row.day, SOLD[hold]) <= newest);
    }

    //
    // whether `value`, to 4 places, is the average of `cells`, a column's own,
    // or null where there are none
    //
    function isAverage(value, cells) {
        return cells.length
            ? value !== null && Math.abs(value - cells.reduce((total, cell) => total + Number(cell), 0) / cells.length) < 0.000051
            : value === null;
    }

    //
    // how many separate trades `calls`, nights with a buy call, make on `hold`:
    // the next counts once its buy day is after the last one's sell day
    //
    function separateTrades(calls, hold) {
        let last = '';

        return calls.filter((row) => {
            const counts = tradingDaysAfter(row.day, 1) > last;

            last = counts ? tradingDaysAfter(row.day, SOLD[hold]) : last;

            return counts;
        }).length;
    }

    it('names format 20, and what it added', () => {
        expect(listing.properties.format_version.description).toContain(' 20: the chip equipment task, chip-moves: its model\'s listing entry, with the holds 3d and 5d and the scores call_gain and call_wins; its summary, with its picks, each hold\'s averages and check, a test on past years; its history, one row, with the reason fixed_rule; its track record, with call, stocks and each stock\'s gain, and _3d and _5d columns; and its calls, for signed-in readers. 21: ');
    });

    it('documents Chip equipment moves\' place among the tasks: first by id in the listing, and after Refiner moves on /model', () => {
        expect(listing.properties.tasks.description).toMatch(/From format 20, Chip equipment moves, chip-moves, comes first, before Home values\. \/model lists it after Refiner moves, before Home values\./);
        expect(['home-values', 'chip-moves'].sort()).toEqual(['chip-moves', 'home-values']);
    });

    it('documents a chip equipment model\'s entry: its two scores over every scored night, null until a buy call is scored, its one version, and never taken down', () => {
        ['score', 'baseline'].forEach((side) => {
            const { properties, required } = model.properties[side];

            expect({ side, last: Object.keys(properties).slice(-2) }).toEqual({ side, last: SCORES });
            SCORES.forEach((score) => {
                expect({ side, score, type: properties[score].type, required: required.includes(score) }).toEqual({ side, score, type: ['number', 'null'], required: false });
                expect(properties[score].description).toMatch(/^From format 20, for a chip equipment model: /);
            });
        });
        SCORES.forEach((score) => expect(model.properties.score.properties[score].description).toMatch(/Null until its first scored buy call\.$/));
        expect(model.properties.score.description).toMatch(/From format 20, a chip equipment model's are its 3d hold's: call_gain and call_wins, the four stock scores null, over every scored night since it started, not its latest average_days\. Both are null too until its first scored buy call, while its baseline already has numbers\./);
        expect(model.properties.baseline.description).toMatch(/A chip equipment model's is its own two scores over every scored night, with a buy call or without one\./);
        expect(listing.properties.average_days.description).toMatch(/From format 20, a chip equipment model averages every scored night since it started instead, so its summary's average_days is null\. It still needs this many, 20 nights with a 3-day result, before it is no longer New\./);
        expect(model.properties.scored_days.description).toMatch(/From format 20, a chip equipment model's are its nights with a 3-day result, with a buy call or without one\. A night when none of its four stocks has a result keeps its row, but isn't counted\./);
        expect(live.kind.description).toMatch(/From format 20, a chip equipment model's is always first: it never trains, so its first version is its only one\./);
        expect(live.days.description).toContain('null for tables-pairs, a formula, which learns from nothing, and from format 20, null or left out for formula-chip-equipment, a formula too.');
        expect(live.held_out.description).toContain('null for a version with no row in its history, and from format 20, null or left out for a chip equipment model, which has no go-live check.');
        expect(model.properties.attempts.description).toMatch(/A chip equipment model's are both 1: it never trains, so no attempt follows its first\./);
        expect(model.properties.down.description).toMatch(/From format 20, always null for a chip equipment model too\./);
        expect(model.properties.behind.description).toMatch(/From format 20, always empty for a chip equipment model too\./);
    });

    it('documents its 3 and 5-day holds, a seventh shape of holds, and refuses a set that is not whole, or a hold without both its scores', () => {
        const shape = holds.anyOf[6];
        const valid = ajv().compile(holds);
        const none = { days: 0, score: null, baseline: null };
        const [three, five] = HOLDS.map((hold) => ISSUE_HOLDS[hold]);

        expect(holds.anyOf.indexOf(shape)).toBe(6);
        expect(shape.title).toBe('A chip equipment model\'s holds, from format 20');
        expect(shape.required).toEqual(HOLDS);
        //
        // and a third since format 21, which a listing before it leaves out (#395)
        //
        expect(Object.keys(shape.properties)).toEqual([...HOLDS, '20d']);
        Object.values(shape.properties).forEach((hold) => {
            expect(hold.required).toEqual(['days', 'score', 'baseline']);
            ['score', 'baseline'].forEach((side) => {
                expect({ side, type: hold.properties[side].type, required: hold.properties[side].required }).toEqual({ side, type: ['object', 'null'], required: SCORES });
                expect(hold.properties[side].description).toMatch(/Null before its first scored night\.$/);
            });
        });
        expect(shape.properties['3d'].description).toMatch(/whose scores are the model's own score and baseline\. A night's result comes in on the night of its sell day, 4 trading days after it, so a model's first comes in 4 trading days after its started: Jan 4, 2027 for one that started on Dec 28, 2026\.$/);
        expect(shape.properties['5d'].description).toMatch(/A night's result comes in 6 trading days after it, 2 after its 3-day result, so a model's first comes in 6 trading days after its started: Jan 6, 2027 for one that started on Dec 28, 2026\.$/);
        expect(HOLDS.map((hold) => tradingDaysAfter('2026-12-28', SOLD[hold]))).toEqual(['2027-01-04', '2027-01-06']);
        expect(holds.description).toMatch(/From format 20, a chip equipment model has 3d and 5d instead, held 3 and 5 trading days; its own score and baseline are its 3d's, call_gain and call_wins alone\. .*Left out before format 5\.$/);

        //
        // before any result, before the first on the 5-day hold, with none of
        // either hold's a buy call, and as the issue gives them
        //
        expect(valid({ '3d': none, '5d': none })).toBe(true);
        expect(valid(summarizedNew.holds)).toBe(true);
        expect(valid(ISSUE_HOLDS)).toBe(true);
        expect(valid({ '3d': three })).toBe(false);
        expect(valid({ '3d': three, '20d': five })).toBe(false);
        expect(valid({ '3d': three, '5d': { ...five, score: { call_gain: 0.0135 } } })).toBe(false);
        expect(valid({ '3d': three, '5d': { days: 85, score: five.score } })).toBe(false);
    });

    it('shows a format 20 listing, held to the listing\'s own schema: the Chip equipment moves task, and its one model as the issue gives it', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const none = { loss: null, auc_up: null, auc_beats: null, acc_up: null };

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(validate({ ...report, models: [{ ...listed, holds: { '3d': listed.holds['3d'] } }] })).toBe(false);
        expect(validate({ ...report, models: [{ ...listed, score: { ...listed.score, call_gain: '+0.98%' } }] })).toBe(false);
        expect([report.format_version, report.average_days]).toEqual([20, 20]);
        expect(report.tasks).toHaveLength(1);
        expect(report.tasks[0]).toMatchObject({ id: 'chip-moves', name: 'Chip equipment moves', scores: SCORES });
        expect(report.types).toEqual([{ id: 'formula', name: 'Formula' }]);
        expect(report.categories).toEqual([{ id: 'finance', name: 'Finance' }]);
        expect(report.models).toHaveLength(1);
        expect(listed).toEqual({
            name: 'formula-chip-equipment', task: 'chip-moves', type: 'formula', category: 'finance',
            description: 'Formula that says each night whether to buy four makers of chip equipment on the next trading day, scored over 3 and 5 trading days',
            started: '2026-12-28', retired: null, scored_days: 87, down: null, behind: [],
            live: { since: '2026-12-28', went_live_on: '2026-12-29', kind: 'first' },
            attempts: { total: 1, went_live: 1 },
            score: { ...none, ...ISSUE_HOLDS['3d'].score },
            baseline: { ...none, ...ISSUE_HOLDS['3d'].baseline },
            holds: ISSUE_HOLDS,
        });
    });

    it('documents a chip equipment model\'s summary, which /model and its page read: its averages on each hold, its test on past years and its trend, and still any other model\'s', () => {
        const { averages, check, trend } = chip.properties;
        const validate = ajv().compile(chip);

        expect(chip.description).toMatch(/^Asked with Model and Report=summary, from format 20, of a chip equipment model: its summary, which \/model reads for the model's row, and the model's page reads too\. It has the model's fields from the listing/);
        expect(chip.required).toEqual(['picks', 'status', 'average_days', 'averages', 'check', 'trend']);
        expect(chip.properties.picks.items.properties.id.enum).toEqual(STOCKS);
        expect(chip.properties.status.enum).toEqual(['new', 'live', 'retired']);
        expect(chip.properties.average_days).toMatchObject({ type: ['integer', 'null'], description: expect.stringMatching(/^Null: its averages take in every scored night since it started/) });
        expect(averages.required).toEqual(['days', '3d_days', '5d_days', 'model', 'baseline', 'holds']);
        [averages.properties.model, averages.properties.baseline, trend.items.properties.score, trend.items.properties.baseline].forEach((set) => {
            expect(set.required).toEqual(AVERAGED);
            AVERAGED.forEach((name) => expect({ name, type: set.properties[name].type }).toEqual({ name, type: ['number', 'null'] }));
        });
        HOLDS.forEach((hold) => {
            const figures = averages.properties.holds.properties[hold];
            const tested = check.properties.holds.properties[hold];

            expect(figures.required).toEqual(['days', 'call_nights', 'trades', 'picks']);
            expect(figures.properties.picks.additionalProperties.required).toEqual(['name', 'call_gain', 'gain']);
            expect(tested.required).toEqual(['trades', 'gain', 'wins', 'baseline_trades', 'baseline_gain', 'baseline_wins', 'copies_as_good', 'years']);
            expect(tested.properties.years.items.required).toEqual(['year', 'trades', 'gain', 'wins', 'baseline_gain']);
        });
        expect(check.description).toMatch(/^A test on past years, before the model started, not its own calls: /);
        expect(check.description).toMatch(/Each hold has passes and recent too, which no page reads, so they are not listed here\.$/);

        //
        // a summary with those two in each hold, as the api gives them, is taken
        // all the same
        //
        const given = Object.entries(ISSUE_CHECK.holds).map(([hold, tested]) => [hold, { ...tested, passes: true, recent: { first: '2022-01-03' } }]);

        expect(validate({ ...summarized, check: { ...ISSUE_CHECK, holds: Object.fromEntries(given) } })).toBe(true);
        expect(trend).toMatchObject({ type: 'array', maxItems: 60 });
        expect(validate(media.examples['refiner-summary'].value.report)).toBe(false);
        expect(validate({ ...summarized, status: 'down' })).toBe(false);
        expect(validate({ ...summarized, picks: [{ id: 'VLO', name: 'Valero' }] })).toBe(false);
        expect(validate({ ...summarized, averages: { ...summarized.averages, model: ISSUE_HOLDS['3d'].score } })).toBe(false);
        expect(validate({ ...summarized, check: { ...ISSUE_CHECK, holds: { '3d': ISSUE_CHECK.holds['3d'] } } })).toBe(false);
        expect(anySummary.description).toMatch(/of any other model: its summary\. No page reads it/);
    });

    it('shows its summary while it was New, first, as the status list opens on new: two nights without a buy call, so its own scores are null, and nothing yet on the 5-day hold', () => {
        const validate = ajv().compile(chip);
        const valid = validate(summarizedNew);
        const { averages } = summarizedNew;

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(summarizedNew.status).toBe(chip.properties.status.enum[0]);
        expect(summarizedNew).toMatchObject({ name: 'formula-chip-equipment', scored_days: 2, average_days: null, live: listed.live, attempts: listed.attempts });
        expect(summarizedNew.score).toMatchObject({ call_gain: null, call_wins: null });
        expect(summarizedNew.holds).toEqual({
            '3d': { days: 2, score: { call_gain: null, call_wins: null }, baseline: { call_gain: averages.baseline.call_gain, call_wins: 0.5 } },
            '5d': { days: 0, score: null, baseline: null },
        });
        expect(AVERAGED.map((name) => averages.model[name])).toEqual([null, null, null, null, null, null]);
        expect([averages.baseline.call_gain_5d, averages.baseline.call_wins_5d]).toEqual([null, null]);
        HOLDS.forEach((hold) => expect(averages.holds[hold]).toMatchObject({ call_nights: 0, trades: 0 }));
        expect(summarizedNew.trend.map((entry) => entry.day)).toEqual(['2026-12-28', '2026-12-29']);
        expect(summarizedNew.check).toEqual(ISSUE_CHECK);
    });

    it('shows its summary with 87 scored nights, held to its schema: the listing\'s fields, its four stocks, and the issue\'s averages, test on past years and entry for Apr 29', () => {
        const validate = ajv().compile(chip);
        const valid = validate(summarized);
        const { averages } = summarized;
        const setOf = (side) => Object.fromEntries(['3d', '3d', '5d'].flatMap((hold, at) => SCORES.map((score) => [`${score}${['', '_3d', '_5d'][at]}`, ISSUE_HOLDS[hold][side][score]])));

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        Object.entries(listed).forEach(([key, value]) => expect({ key, value: summarized[key] }).toEqual({ key, value }));
        expect(summarized.picks).toEqual([{ id: 'AMAT', name: 'Applied Materials' }, { id: 'KLAC', name: 'KLA' }, { id: 'LRCX', name: 'Lam Research' }, { id: 'TER', name: 'Teradyne' }]);
        expect([summarized.status, summarized.average_days]).toEqual(['live', null]);
        expect([averages.days, averages['3d_days'], averages['5d_days']]).toEqual([87, 87, 85]);
        expect(averages.model).toEqual(setOf('score'));
        expect(averages.baseline).toEqual(setOf('baseline'));
        HOLDS.forEach((hold) => {
            expect(averages.holds[hold]).toMatchObject({ days: ISSUE_HOLDS[hold].days, call_nights: 18, trades: 5 });
            expect(Object.entries(averages.holds[hold].picks).map(([id, { name }]) => ({ id: id, name: name }))).toEqual(summarized.picks);
        });
        expect(averages.holds['3d'].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0139, gain: 0.0036 });
        expect(averages.holds['5d'].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0223, gain: 0.0047 });
        expect(summarized.check).toEqual(ISSUE_CHECK);
        expect(summarized.trend).toHaveLength(60);
        expect(summarized.trend.find((entry) => entry.day === '2027-04-29')).toEqual({
            day: '2027-04-29',
            score: setOf('score'),
            baseline: { ...setOf('baseline'), call_gain: 0.0055, call_wins: 0.6353, call_gain_3d: 0.0055, call_wins_3d: 0.6353 },
        });

        //
        // each share of the test's is of a whole number: 176 of 294 trades and
        // 17 of 2026's 22 on the 3-day hold, and 11 of the 1,000 copies
        //
        HOLDS.forEach((hold) => {
            const tested = ISSUE_CHECK.holds[hold];
            const [year] = tested.years;

            [[tested.wins, tested.trades], [tested.baseline_wins, tested.baseline_trades], [tested.copies_as_good, ISSUE_CHECK.copies], [year.wins, year.trades]].forEach(([share, of]) => {
                expect({ hold, share, whole: Math.abs(share * of - Math.round(share * of)) < 0.002 }).toEqual({ hold, share, whole: true });
            });
        });
    });

    it('averages the track record\'s nights to each summary\'s averages, counts, stocks and trend: every night since it started, on each hold', () => {
        [[summarized, '2027-05-07'], [summarizedNew, '2027-01-05']].forEach(([{ averages, trend }, newest]) => {
            const [three, five] = HOLDS.map((hold) => scoredBy(newest, hold));

            [['3d', three], ['5d', five]].forEach(([hold, nights]) => {
                const calls = nights.filter((row) => row.call === 'buy');
                const figures = averages.holds[hold];

                expect({ newest, hold, days: averages[`${hold}_days`], figures: [figures.days, figures.call_nights, figures.trades] })
                    .toEqual({ newest, hold, days: nights.length, figures: [nights.length, calls.length, separateTrades(calls, hold)] });
                SCORES.forEach((score) => {
                    const cellsOf = (some) => some.map((row) => row[`baseline_${score}_${hold}`]);

                    expect({ newest, hold, score, own: isAverage(averages.model[`${score}_${hold}`], cellsOf(calls)), every: isAverage(averages.baseline[`${score}_${hold}`], cellsOf(nights)) })
                        .toEqual({ newest, hold, score, own: true, every: true });
                });
                STOCKS.forEach((stock) => {
                    const cellsOf = (some) => some.map((row) => row[`${stock}_gain_${hold}`]);

                    expect({ newest, hold, stock, own: isAverage(figures.picks[stock].call_gain, cellsOf(calls)), every: isAverage(figures.picks[stock].gain, cellsOf(nights)) })
                        .toEqual({ newest, hold, stock, own: true, every: true });
                });

                //
                // each entry's averages end with its own night, and are null on
                // a hold that night has no result on yet
                //
                trend.forEach((entry) => {
                    const upTo = nights.some((row) => row.day === entry.day) ? nights.filter((row) => row.day <= entry.day) : [];

                    SCORES.forEach((score) => {
                        const cellsOf = (some) => some.map((row) => row[`baseline_${score}_${hold}`]);

                        expect({ day: entry.day, hold, score, own: isAverage(entry.score[`${score}_${hold}`], cellsOf(upTo.filter((row) => row.call === 'buy'))), every: isAverage(entry.baseline[`${score}_${hold}`], cellsOf(upTo)) })
                            .toEqual({ day: entry.day, hold, score, own: true, every: true });
                    });
                });
            });
            expect(trend.map((entry) => entry.day)).toEqual(three.slice(-60).map((row) => row.day));
            [averages.model, averages.baseline, ...trend.flatMap((entry) => [entry.score, entry.baseline])].forEach((set) => {
                expect(SCORES.map((score) => set[score])).toEqual(SCORES.map((score) => set[`${score}_3d`]));
            });
        });
    });

    it('shows its track record: a row per night, with a buy call or without one, the plain columns the 3-day hold\'s, the 5-day hold\'s empty for the newest two, and the issue\'s three rows', () => {
        expect(track.split('\n')[0].split(',')).toEqual(TRACK);
        ISSUE_ROWS.forEach((line) => expect({ line, shown: track.split('\n').includes(line) }).toEqual({ line, shown: true }));
        expect(rows).toHaveLength(listed.scored_days);
        expect([rows[0].day, rows[rows.length - 1].day]).toEqual([listed.started, '2027-05-03']);
        expect(rows.filter((row) => row.call === 'buy')).toHaveLength(18);
        expect(tradingDaysAfter('2027-05-04', SOLD['3d']) > '2027-05-07').toBe(true);
        rows.forEach((row, at) => {
            expect({ day: row.day, next: at === 0 || row.day === tradingDaysAfter(rows[at - 1].day, 1) }).toEqual({ day: row.day, next: true });
            expect(row).toMatchObject({ version: '20261228_formula-chip-equipment', call: expect.stringMatching(/^(buy)?$/) });
            SCORED.forEach((column) => expect({ day: row.day, column, cell: row[column] }).toEqual({ day: row.day, column, cell: row[`${column}_3d`] }));
            HOLDS.forEach((hold) => {
                const isIn = tradingDaysAfter(row.day, SOLD[hold]) <= '2027-05-07';
                const cells = TRACK.filter((column) => column.endsWith(`_${hold}`)).map((column) => row[column]);
                const gain = row[`baseline_call_gain_${hold}`];

                if (!isIn) {
                    expect({ day: row.day, hold, cells: cells.join('') }).toEqual({ day: row.day, hold, cells: '' });
                    return;
                }

                expect({ day: row.day, hold, stocks: row[`stocks_${hold}`], won: row[`baseline_call_wins_${hold}`] }).toEqual({ day: row.day, hold, stocks: '4', won: Number(gain) > 0 ? '1' : '0' });
                expect(Number(gain)).toBeCloseTo(STOCKS.reduce((total, stock) => total + Number(row[`${stock}_gain_${hold}`]), 0) / 4, 6);
                SCORES.forEach((score) => {
                    expect({ day: row.day, hold, score, cell: row[`${score}_${hold}`] }).toEqual({ day: row.day, hold, score, cell: row.call === 'buy' ? row[`baseline_${score}_${hold}`] : '' });
                });
            });
        });
    });

    it('documents its track record: when a row is written and its 5-day columns filled in, the nights without a buy call, and the nights with no row', () => {
        expect(said).toContain('From format 20, a chip equipment model\'s track record has a row per night, with a buy call or without one, written once its 3-day hold is over, by the run on its sell day, 4 trading days after the night.');
        expect(said).toContain('both empty on a night with no buy call; and baseline_call_gain and baseline_call_wins, the same two after any night, with a buy call or without one.');
        expect(said).toContain('The _3d columns repeat the plain ones. A night\'s _5d columns are empty until its 5-day hold is over, 2 trading days after its row is written.');
        expect(said).toContain('A night when none of the four has one keeps its row, with no scores, and isn\'t counted. A night not in yet has no row. Now and then the model says nothing for a night, which then has none either.');
    });

    it('shows its history: one row, for its one version, with the reason fixed_rule and only the columns every history has', () => {
        const history = media.examples['chip-history'].value.report;
        const [row, ...more] = csvRowsOf(history);

        expect(history).toBe('day,kind,went_live,reason,attempt\n2026-12-28,first,true,fixed_rule,20261228_formula-chip-equipment\n');
        expect(more).toHaveLength(listed.attempts.total - 1);
        expect(row).toMatchObject({ day: listed.live.since, kind: listed.live.kind, attempt: rows[0].version });
        expect(media.examples['chip-history'].summary).toMatch(/with only the columns every history has$/);
        ['pairs-history', 'weather-history', 'refiner-history'].forEach((name) => {
            expect(media.examples[name].value.report.split('\n')[0].split(',')).toEqual(expect.arrayContaining(Object.keys(row)));
        });
        expect(said).toContain('From format 20, fixed_rule: a chip equipment model\'s one version, a formula, which never trains and has no go-live check to pass.');
        expect(said).toContain('From format 20, a chip equipment model\'s history has one row, for its one version: it\'s a formula, so it never trains, and no attempt follows the first. day is its first night, kind is first, went_live is true and reason is fixed_rule');
    });

    it('says what a chip equipment model calls and how it is scored, and that its calls are served to signed-in readers alone', () => {
        const parameter = operation.parameters.find((each) => each.name === 'Report');

        expect(said).toContain('From format 20, a chip equipment model, of the task chip-moves, says each night whether to buy the stocks of four makers of chip equipment at the 9:40 AM ask on the next trading day: Applied Materials (AMAT), KLA (KLAC), Lam Research (LRCX) and Teradyne (TER).');
        expect(said).toContain('It has two holds, 3d and 5d, the four sold at the 3:40 PM bid 3 or 5 trading days later, each scored on its own. It makes one call a night, so its buy calls are the same on both.');
        expect(said).toContain('All of them count every scored night since the model started, not its latest 20, as buy calls can be few and far between. Once a night is scored its baseline has numbers, but its own two are null until its first scored buy call.');
        expect(parameter.schema.enum).toEqual(['summary', 'history', 'track-record']);
        expect(parameter.description).toContain('From format 20, a chip equipment model\'s history has one row, and its track record a row per night.');
        expect(operation.description).toContain('A chip equipment model\'s history has one row, and its track record a row per night, once its 3-day hold is over.');
        expect(operation.description).toMatch(/From format 20, so are a chip equipment model's calls\./);
        expect(document.info.description).toContain('From format 20, a chip equipment model, a formula, says each night whether to buy the stocks of four makers of chip equipment at the 9:40 AM ask on the next trading day');
        expect(document.info.description).toContain('From format 20, so are a chip equipment model\'s calls.');
    });

    it('starts each of its examples\' summaries with what sets it apart, the listing and the two summaries right after the refiner models\' own, the New one first, and each report right after theirs', () => {
        const names = Object.keys(media.examples);

        expect(media.examples['list-format-20'].summary).toMatch(/^Format 20 listing: /);
        expect(media.examples['chip-summary-new'].summary).toMatch(/^Format 20 summary, New: formula-chip-equipment /);
        expect(media.examples['chip-summary'].summary).toMatch(/^formula-chip-equipment summary: Live /);
        expect(media.examples['chip-history'].summary).toMatch(/^formula-chip-equipment history: /);
        expect(media.examples['chip-track-record'].summary).toMatch(/^formula-chip-equipment track record: /);
        ['chip-summary-new', 'chip-summary'].forEach((name) => expect(media.examples[name].summary).toMatch(/its test on past years,? cut to 2026$/));
        expect(names.indexOf('list-format-20')).toBe(names.indexOf('refiner-summary') + 1);
        //
        // the listing and the New summary each followed by format 21's (#395)
        //
        expect(names.indexOf('chip-summary-new')).toBe(names.indexOf('list-format-20') + 2);
        expect(names.indexOf('chip-summary')).toBe(names.indexOf('chip-summary-new') + 2);
        expect(names.indexOf('chip-history')).toBe(names.indexOf('refiner-history') + 1);
        expect(names.indexOf('chip-track-record')).toBe(names.indexOf('refiner-track-record') + 1);
    });

    //
    // format 21: a third result of the same calls, the four sold 20 trading days
    // after they are bought, and beside it what one call option on each of them made
    // over the same days (#395). Its examples are format 20's again, the same nights
    // and the same calls, with what the format adds. With 87 scored nights, 70 have
    // a 20-day result, Dec 28, 2026 to Apr 8, 2027, 14 of them with a buy call. They
    // are made up too, but for the test on past years
    //
    describe('format 21: its 20-day hold, and what one call option on each stock made over the same days (#395)', () => {
        const LONG = '20d';
        const report21 = media.examples['list-format-21'].value.report;
        const [listed21] = report21.models;
        const summarized21 = media.examples['chip-summary-20d'].value.report;
        const summarizedNew21 = media.examples['chip-summary-new-20d'].value.report;
        const track21 = media.examples['chip-track-record-20d'].value.report;
        const rows21 = csvRowsOf(track21);

        //
        // the 20-day hold in the listing, what the call options made on it, and the
        // issue's test on past years on it, with the one year the examples give
        //
        const TWENTY = { days: 70, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } };
        const OPTIONS = {
            days: 70, call_nights: 14, score: { call_gain: 0.1214, call_wins: 0.7857 }, baseline: { call_gain: 0.0387, call_wins: 0.5571 },
            picks: {
                AMAT: { name: 'Applied Materials', call_gain: 0.1051, gain: 0.0302 },
                KLAC: { name: 'KLA', call_gain: 0.1629, gain: 0.0418 },
                LRCX: { name: 'Lam Research', call_gain: 0.0987, gain: 0.0455 },
                TER: { name: 'Teradyne', call_gain: 0.1189, gain: 0.0373 },
            },
        };
        const TESTED = {
            trades: 74, gain: 0.055474, wins: 0.662162, baseline_trades: 2741, baseline_gain: 0.027333, baseline_wins: 0.622036,
            copies_as_good: 0.002, years: [{ year: 2026, trades: 5, gain: 0.15427, wins: 0.8, baseline_gain: 0.010049 }],
        };

        //
        // the 18 columns the issue adds at the end of each row of the track record:
        // nine for the shares, and the same nine for the call options. Each nine are
        // how many of the four have a gain, the model's two scores, the baseline's
        // two, and each stock's gain
        //
        const ADDED = 'stocks_20d,call_gain_20d,call_wins_20d,baseline_call_gain_20d,baseline_call_wins_20d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,options_20d,option_gain_20d,option_wins_20d,baseline_option_gain_20d,baseline_option_wins_20d,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d'.split(',');
        const RESULTS = { shares: ADDED.slice(0, 9), options: ADDED.slice(9) };

        //
        // `value` with nothing of the 20-day hold, at any depth
        //
        function without20d(value) {
            if (typeof value !== 'object' || value === null) {
                return value;
            }

            return Array.isArray(value)
                ? value.map(without20d)
                : Object.fromEntries(Object.entries(value).filter(([key]) => !key.includes(LONG)).map(([key, each]) => [key, without20d(each)]));
        }

        //
        // the summary with 87 scored nights, with `changed` in its 20-day averages
        //
        function summaryWith(changed) {
            const { averages } = summarized21;

            return { ...summarized21, averages: { ...averages, holds: { ...averages.holds, [LONG]: { ...averages.holds[LONG], ...changed } } } };
        }

        it('names format 21, and what it added', () => {
            expect(listing.properties.format_version.description).toContain(' 21: a chip equipment model\'s third hold, 20d, in its listing entry, in its summary\'s averages, check and trend, in its track record\'s _20d columns and in its calls. Also what one call option on each of its four stocks made over the same 20 trading days: options in its summary\'s averages.holds.20d, nine columns at the end of its track record, options_20d the first of them, and each stock\'s call option in its calls. 22: ');
        });

        it('documents its 20-day hold beside the other two, which a listing can leave out, and refuses one without both its scores', () => {
            const shape = holds.anyOf[6];
            const hold = shape.properties[LONG];
            const valid = ajv().compile({ type: 'object', ...shape });

            expect(hold.required).toEqual(['days', 'score', 'baseline']);
            expect(hold.description).toMatch(/^From format 21: the 20-day hold, to the 3:40 PM bid 20 trading days later\. A night's result comes in 21 trading days after it, 17 after its 3-day result, so a model's first comes in 21 trading days after its started: Jan 28, 2027 for one that started on Dec 28, 2026\. /);
            expect(hold.description).toMatch(/Its scores are the stocks' own: what call options on them made is in the model's summary and track record\. Left out before format 21\.$/);
            expect(tradingDaysAfter('2026-12-28', SOLD[LONG])).toBe('2027-01-28');
            expect(SOLD[LONG] - SOLD['3d']).toBe(17);
            expect(holds.description).toMatch(/From format 21, it has 20d too, held 20 trading days\./);

            //
            // with no 20-day hold, before its first result, before its first buy call
            // with one, and as the examples have it
            //
            expect(valid(ISSUE_HOLDS)).toBe(true);
            expect(valid(summarizedNew21.holds)).toBe(true);
            expect(valid({ ...ISSUE_HOLDS, [LONG]: { ...TWENTY, score: { call_gain: null, call_wins: null } } })).toBe(true);
            expect(valid({ ...ISSUE_HOLDS, [LONG]: TWENTY })).toBe(true);
            expect(valid({ '3d': ISSUE_HOLDS['3d'], [LONG]: TWENTY })).toBe(false);
            expect(valid({ ...ISSUE_HOLDS, [LONG]: { ...TWENTY, score: { call_gain: 0.0331 } } })).toBe(false);
            expect(valid({ ...ISSUE_HOLDS, [LONG]: { days: 70, score: TWENTY.score } })).toBe(false);
        });

        it('still takes a format 20 listing and its summaries, with no 20-day hold, and a summary whose 20-day hold has no call options', () => {
            const takesListing = ajv().compile(listing);
            const takesSummary = ajv().compile(chip);
            const { options, ...shares } = summarized21.averages.holds[LONG];

            [report, summarized, summarizedNew].forEach((before) => expect(JSON.stringify(before)).not.toMatch(/20d|option/));
            expect([takesListing(report), takesSummary(summarized), takesSummary(summarizedNew)]).toEqual([true, true, true]);
            expect(options).toEqual(OPTIONS);
            expect(takesSummary({ ...summarized21, averages: { ...summarized21.averages, holds: { ...summarized21.averages.holds, [LONG]: shares } } })).toBe(true);
        });

        it('shows a format 21 listing, held to the listing\'s own schema: its model\'s three holds, 3 days first, and nothing of the call options', () => {
            const validate = ajv().compile(listing);
            const valid = validate(report21);

            expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
            expect([report21.format_version, report21.average_days]).toEqual([21, 20]);
            expect(report21.tasks).toEqual([{ ...report.tasks[0], description: expect.stringContaining('to sell at the 3:40 PM bid 3, 5 or 20 trading days later.') }]);
            expect(report21.models).toEqual([{
                ...listed,
                description: 'Formula that says when to buy four chip equipment stocks, to sell them 3, 5 or 20 trading days later',
                holds: { ...ISSUE_HOLDS, [LONG]: TWENTY },
            }]);
            expect(Object.keys(listed21.holds)).toEqual([...HOLDS, LONG]);
            expect(JSON.stringify(report21)).not.toContain('option');
        });

        it('documents its 20-day averages, trend and test in its summary, and the call options, none of them required, and refuses any that isn\'t whole', () => {
            const { averages, check, trend } = chip.properties;
            const figures = averages.properties.holds.properties[LONG];
            const { options } = figures.properties;
            const tested = check.properties.holds.properties[LONG];
            const validate = ajv().compile(chip);

            expect(chip.description).toContain('From format 21, each of those has the 20-day hold too, and its averages have what one call option on each stock made over those 20 days.');
            expect(averages.description).toMatch(/From format 21, it has the 20-day hold's too: 20d_days, the names ending _20d, and 20d in holds\. Those are left out before format 21\.$/);
            expect({ type: averages.properties['20d_days'].type, required: averages.required.includes('20d_days') }).toEqual({ type: 'integer', required: false });
            [averages.properties.model, averages.properties.baseline, trend.items.properties.score, trend.items.properties.baseline].forEach((set) => {
                SCORES.map((score) => `${score}_20d`).forEach((name) => {
                    expect({ name, type: set.properties[name].type, required: set.required.includes(name) }).toEqual({ name, type: ['number', 'null'], required: false });
                });
            });
            expect([averages.properties.holds.required, check.properties.holds.required]).toEqual([HOLDS, HOLDS]);
            expect(figures.required).toEqual(['days', 'call_nights', 'trades', 'picks']);
            expect(options.required).toEqual(['days', 'call_nights', 'score', 'baseline', 'picks']);
            expect(options.properties.picks.additionalProperties.required).toEqual(['name', 'call_gain', 'gain']);
            expect(options.description).toMatch(/^What one call option on each stock made over the same 20 trading days, bought and sold at the same times as its shares\. A gain here is a share of what the call option cost: 0\.1214 is \+12\.14%, and -1 is all of it lost\. A stock without a call option that night is left out of the night's average\.$/);
            HOLDS.forEach((hold) => expect(averages.properties.holds.properties[hold].properties).not.toHaveProperty('options'));
            expect(tested.required).toEqual(check.properties.holds.properties['5d'].required);
            expect(tested.description).toBe('From format 21: the 20-day hold\'s. It\'s with the stocks\' shares, as there are no option prices from those years.');
            ['score', 'baseline'].forEach((side) => {
                expect(trend.items.properties[side].description).toMatch(/From format 21, the _20d ones are null on a night with no 20-day result yet, as on the newest 17\.$/);
            });

            expect(validate(summaryWith({}))).toBe(true);
            expect(validate(summaryWith({ days: '70' }))).toBe(false);
            expect(validate(summaryWith({ picks: undefined }))).toBe(false);
            expect(validate(summaryWith({ options: { days: 70, call_nights: 14 } }))).toBe(false);
            expect(validate(summaryWith({ options: { ...OPTIONS, score: { call_gain: 0.1214 } } }))).toBe(false);
            expect(validate(summaryWith({ options: { ...OPTIONS, picks: { KLAC: 0.1629 } } }))).toBe(false);
            expect(validate({ ...summarized21, check: { ...ISSUE_CHECK, holds: { ...ISSUE_CHECK.holds, [LONG]: { trades: 74, years: TESTED.years } } } })).toBe(false);
        });

        it('shows its summary while it was New: no 20-day result yet, so counts of 0 and no gains, with the shares and with the call options, and the test on past years already there', () => {
            const validate = ajv().compile(chip);
            const valid = validate(summarizedNew21);
            const { averages, trend } = summarizedNew21;
            const none = { call_gain: null, call_wins: null };
            const figures = averages.holds[LONG];

            expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
            expect([summarizedNew21.status, summarizedNew21.scored_days]).toEqual(['new', 2]);
            expect(summarizedNew21.holds[LONG]).toEqual({ days: 0, score: null, baseline: null });
            expect(averages['20d_days']).toBe(0);
            expect(figures).toMatchObject({ days: 0, call_nights: 0, trades: 0, options: { days: 0, call_nights: 0, score: none, baseline: none } });
            [figures.picks, figures.options.picks].forEach((picks) => {
                expect(Object.entries(picks).map(([id, pick]) => ({ id: id, ...pick }))).toEqual(summarizedNew21.picks.map((stock) => ({ ...stock, call_gain: null, gain: null })));
            });
            [averages.model, averages.baseline, ...trend.flatMap((entry) => [entry.score, entry.baseline])].forEach((set) => {
                expect(SCORES.map((score) => set[`${score}_20d`])).toEqual([null, null]);
            });
            expect(summarizedNew21.check.holds[LONG]).toEqual(TESTED);
        });

        it('shows its summary with 87 scored nights: the listing\'s fields, 70 nights with a 20-day result, 14 of them a buy call, what the shares and the call options made, and its test on past years', () => {
            const validate = ajv().compile(chip);
            const valid = validate(summarized21);
            const { averages, check, trend } = summarized21;

            expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
            Object.entries(listed21).forEach(([key, value]) => expect({ key, value: summarized21[key] }).toEqual({ key, value }));
            expect(averages['20d_days']).toBe(TWENTY.days);
            [['model', 'score'], ['baseline', 'baseline']].forEach(([set, side]) => {
                expect({ set, gain: averages[set].call_gain_20d, wins: averages[set].call_wins_20d }).toEqual({ set, gain: TWENTY[side].call_gain, wins: TWENTY[side].call_wins });
            });
            expect(averages.holds[LONG]).toMatchObject({ days: 70, call_nights: 14, trades: 2, options: OPTIONS });
            expect(averages.holds[LONG].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0436, gain: 0.0156 });
            HOLDS.forEach((hold) => expect(averages.holds[hold]).not.toHaveProperty('options'));
            expect(check).toEqual({ ...ISSUE_CHECK, holds: { ...ISSUE_CHECK.holds, [LONG]: TESTED } });
            expect(trend.filter((entry) => entry.baseline.call_gain_20d === null).map((entry) => entry.day)).toEqual(rows21.slice(-17).map((row) => row.day));

            //
            // each share of the test's is of a whole number: 49 of 74 trades, 4 of
            // 2026's 5, and 2 of the 1,000 copies
            //
            [[TESTED.wins, 74, 49], [TESTED.baseline_wins, 2741, 1705], [TESTED.years[0].wins, 5, 4], [TESTED.copies_as_good, ISSUE_CHECK.copies, 2]].forEach(([share, of, count]) => {
                expect({ share, count: Math.abs(share * of - count) < 0.002 }).toEqual({ share, count: true });
            });
        });

        it('gives the same numbers as format 20\'s examples on the 3 and 5-day holds: each is the old one, with the 20-day hold added', () => {
            expect(without20d({ ...report21, format_version: 20, tasks: report.tasks, models: [{ ...listed21, description: listed.description }] })).toEqual(report);
            [[summarized21, summarized], [summarizedNew21, summarizedNew]].forEach(([after, before]) => {
                expect(without20d({ ...after, description: before.description })).toEqual(before);
            });
            expect(track21.split('\n').map((line) => line.split(',').slice(0, TRACK.length).join(','))).toEqual(track.split('\n'));
        });

        it('averages the track record\'s nights to each summary\'s 20-day averages, with the shares and with the call options: the counts, the scores, each stock and the trend', () => {
            [[summarized21, '2027-05-07'], [summarizedNew21, '2027-01-05']].forEach(([{ averages, trend }, newest]) => {
                const nights = rows21.filter((row) => tradingDaysAfter(row.day, SOLD[LONG]) <= newest);
                const calls = nights.filter((row) => row.call === 'buy');
                const cellsOf = (some, column) => some.map((row) => row[column]).filter((cell) => cell !== '');
                const scoresOf = (set) => ({ call_gain: set.call_gain_20d, call_wins: set.call_wins_20d });
                const figures = averages.holds[LONG];
                const made = {
                    shares: { ...figures, score: scoresOf(averages.model), baseline: scoresOf(averages.baseline) },
                    options: figures.options,
                };

                expect({ newest, days: averages['20d_days'], trades: figures.trades }).toEqual({ newest, days: nights.length, trades: separateTrades(calls, LONG) });
                Object.entries(RESULTS).forEach(([result, [, , , gain, wins, ...gains]]) => {
                    const { days, call_nights: callNights, score, baseline, picks } = made[result];

                    expect({ newest, result, counts: [days, callNights] }).toEqual({ newest, result, counts: [nights.length, calls.length] });
                    [['call_gain', gain], ['call_wins', wins]].forEach(([key, column]) => {
                        expect({ newest, column, own: isAverage(score[key], cellsOf(calls, column)), every: isAverage(baseline[key], cellsOf(nights, column)) })
                            .toEqual({ newest, column, own: true, every: true });
                    });
                    STOCKS.forEach((stock, at) => {
                        expect({ newest, column: gains[at], own: isAverage(picks[stock].call_gain, cellsOf(calls, gains[at])), every: isAverage(picks[stock].gain, cellsOf(nights, gains[at])) })
                            .toEqual({ newest, column: gains[at], own: true, every: true });
                    });
                });
                trend.forEach((entry) => {
                    const upTo = nights.some((row) => row.day === entry.day) ? nights.filter((row) => row.day <= entry.day) : [];

                    SCORES.forEach((score) => {
                        const column = `baseline_${score}_20d`;

                        expect({ day: entry.day, score, own: isAverage(entry.score[`${score}_20d`], cellsOf(upTo.filter((row) => row.call === 'buy'), column)), every: isAverage(entry.baseline[`${score}_20d`], cellsOf(upTo, column)) })
                            .toEqual({ day: entry.day, score, own: true, every: true });
                    });
                });
            });
        });

        it('shows its track record with 18 columns more at the end of each row, the 20-day hold\'s nine and then the call options\', all empty for the newest 17 nights', () => {
            const isOut = (row) => ADDED.every((column) => row[column] === '');

            expect(track21.split('\n')[0].split(',')).toEqual([...TRACK, ...ADDED]);
            expect(rows21.filter(isOut).map((row) => row.day)).toEqual(rows21.slice(-17).map((row) => row.day));
            expect(rows21[rows21.length - 18].day).toBe('2027-04-08');
            rows21.forEach((row) => {
                expect({ day: row.day, isOut: isOut(row) }).toEqual({ day: row.day, isOut: tradingDaysAfter(row.day, SOLD[LONG]) > '2027-05-07' });
            });
            rows21.filter((row) => !isOut(row)).forEach((row) => Object.entries(RESULTS).forEach(([result, columns]) => {
                const [count, gain, wins, baselineGain, baselineWins, ...gains] = columns.map((column) => row[column]);
                const given = gains.filter((cell) => cell !== '').map(Number);

                expect({ day: row.day, result, count, won: baselineWins }).toEqual({ day: row.day, result, count: String(given.length), won: Number(baselineGain) > 0 ? '1' : '0' });
                expect(Number(baselineGain)).toBeCloseTo(given.reduce((total, each) => total + each, 0) / given.length, 6);
                expect({ day: row.day, result, own: [gain, wins] }).toEqual({ day: row.day, result, own: row.call === 'buy' ? [baselineGain, baselineWins] : ['', ''] });
                expect({ day: row.day, result, lost: Math.min(...given) >= -1 }).toEqual({ day: row.day, result, lost: true });
            }));

            //
            // the nights with a stock that had no call option, whose average is the
            // other three's
            //
            expect(rows21.filter((row) => row.stocks_20d !== row.options_20d).map((row) => [row.day, row.stocks_20d, row.options_20d, STOCKS.filter((stock) => row[`${stock}_option_gain_20d`] === '')])).toEqual([
                ['2027-02-05', '4', '3', ['TER']],
                ['2027-02-10', '4', '3', ['TER']],
                ['2027-03-18', '4', '3', ['LRCX']],
                ['2027-04-07', '4', '3', ['TER']],
            ]);
        });

        it('documents its track record\'s 18 columns: when they fill in, the 20-day hold\'s nine and the call options\' nine, and -1 for a call option that lost all it cost', () => {
            expect(said).toContain('From format 21, each row ends with 18 more columns, all empty until the night\'s 20-day hold is over, 17 trading days after its row is written.');
            expect(said).toContain('The first nine are the 20-day hold\'s own, in the same order as the 5-day hold\'s: stocks_20d, call_gain_20d, call_wins_20d, baseline_call_gain_20d and baseline_call_wins_20d, then AMAT_gain_20d, KLAC_gain_20d, LRCX_gain_20d and TER_gain_20d.');
            expect(said).toContain('The last nine are for one call option on each of the four, over the same 20 trading days. options_20d is how many of the four call options have a gain. option_gain_20d is what they made, averaged, and option_wins_20d is 1 where that made money and 0 where it didn\'t, both empty on a night with no buy call. baseline_option_gain_20d and baseline_option_wins_20d are the same two after any night, with a buy call or without one.');
            expect(said).toContain('A call option\'s gain is a share of what it cost, so -1 is all of it lost.');
            ADDED.forEach((column) => expect({ column, named: said.includes(column) }).toEqual({ column, named: true }));
        });

        it('says its buy calls are the same on the third hold, what a call option on each of the four is, and where its result is given', () => {
            expect(said).toContain('From format 21, it has a third hold, 20d, the four sold at the 3:40 PM bid 20 trading days later, after the same buy calls. A night\'s 20-day result comes in 21 trading days after it');
            expect(said).toContain('On that hold each call is also scored with one call option on each of the four, in place of its shares. The stock is already above the option\'s strike, and the option has about two months left. It\'s bought and sold at the same times as the shares, and its gain is a share of what it cost.');
            expect(said).toContain('That is a second result beside the shares\': the summary gives it as options, and the track record in columns of its own, but the listing has nothing about it. check has the 20-day hold too, with the shares, as there are no option prices from those years.');
            expect(document.info.description).toContain('and each call is scored twice: sold at the 3:40 PM bid 3 trading days later, and 5. From format 21, each call is scored a third time, sold 20 trading days later, beside what one call option on each of the four made over the same days.');
        });

        it('puts each of its examples right after format 20\'s, its summary starting with the format', () => {
            const names = Object.keys(media.examples);

            [['list-format-21', 'list-format-20'], ['chip-summary-new-20d', 'chip-summary-new'], ['chip-summary-20d', 'chip-summary'], ['chip-track-record-20d', 'chip-track-record']].forEach(([after, before]) => {
                expect({ after, at: names.indexOf(after) }).toEqual({ after, at: names.indexOf(before) + 1 });
            });
            expect(media.examples['list-format-21'].summary).toMatch(/^Format 21 listing: /);
            expect(media.examples['chip-summary-new-20d'].summary).toMatch(/^Format 21 summary, New: formula-chip-equipment /);
            expect(media.examples['chip-summary-20d'].summary).toMatch(/^Format 21 summary, Live: formula-chip-equipment /);
            expect(media.examples['chip-track-record-20d'].summary).toMatch(/^Format 21 track record: formula-chip-equipment's /);
        });
    });
});

//
// the issue's VIX moves models (#398), as format 22 gives them: formula-vix's entry
// in the listing, cut to the scores it has, what its summary adds to that, and rows
// of trees-vix's track record and of its own. They're made up, on the morning of
// Sat, May 8, 2027, but for the test on past years, with the one year it gives
//
const VIX_ENTRY = {
    name: 'formula-vix', task: 'vix-moves', type: 'formula', category: 'finance', scored_days: 81,
    live: { since: '2027-01-04', went_live_on: '2027-01-05', kind: 'first' }, attempts: { total: 1, went_live: 1 },
    score: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.6667 }, baseline: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.5556 },
    holds: {
        '5d': { days: 81, score: { acc_up: 0.6667 }, baseline: { acc_up: 0.5556 } },
        '20d': { days: 67, score: { acc_up: 0.7143 }, baseline: { acc_up: 0.5714 } },
    },
};
const VIX_SUMMARY = {
    status: 'live', average_days: null,
    averages: {
        days: 81, '5d_days': 81, '20d_days': 67,
        model: { acc_up: 0.6667, acc_up_5d: 0.6667, acc_up_20d: 0.7143 },
        baseline: { acc_up: 0.5556, acc_up_5d: 0.5556, acc_up_20d: 0.5714 },
        holds: { '5d': { days: 81, call_nights: 9 }, '20d': { days: 67, call_nights: 7 } },
    },
    check: {
        first: '1996-01-02', last: '2026-12-29',
        holds: {
            '5d': {
                nights: 899, acc_up: 0.686318, baseline_acc_up: 0.63515, years_ahead: 11, years_behind: 6,
                years: [{ year: 2026, nights: 28, acc_up: 0.642857, baseline_acc_up: 0.75 }],
                shared: { nights: 899, acc_up: 0.686318, baseline_acc_up: 0.63515 },
            },
            '20d': {
                nights: 898, acc_up: 0.738307, baseline_acc_up: 0.63029, years_ahead: 12, years_behind: 2,
                years: [{ year: 2026, nights: 28, acc_up: 0.607143, baseline_acc_up: 0.607143 }],
                shared: { nights: 898, acc_up: 0.738307, baseline_acc_up: 0.63029 },
            },
        },
    },
};
const VIX_TREND = {
    day: '2027-04-30',
    score: { acc_up: 0.6667, acc_up_5d: 0.6667, acc_up_20d: null },
    baseline: { acc_up: 0.5556, acc_up_5d: 0.5556, acc_up_20d: null },
};
const VIX_TRACK = 'day,version,close,acc_up,baseline_acc_up,call_5d,close_5d,acc_up_5d,baseline_acc_up_5d,call_20d,close_20d,acc_up_20d,baseline_acc_up_20d';
const VIX_ROWS = {
    'trees-vix': [
        '2027-04-09,20270401_trees-vix,17.42,1,0,down,16.80,1,0,down,16.20,1,1',
        '2027-04-29,20270401_trees-vix,16.05,,,up,16.05,,,,,,',
        '2027-04-30,20270401_trees-vix,15.90,0,1,down,16.20,0,1,,,,',
    ],
    'formula-vix': [
        '2027-04-09,20270104_formula-vix,17.42,,,,16.80,,,,16.20,,',
        '2027-04-30,20270104_formula-vix,15.90,1,1,up,16.20,1,1,,,,',
    ],
};

//
// the columns of a VIX moves model's history (#398)
//
const VIX_HISTORY = 'day,kind,went_live,reason,attempt,fitting_days,started,training_seconds,total_seconds';

//
// words that would say what a VIX moves model reads or how it decides, which no page
// or document says (#398): each says only what was called, when, and how it turned out
//
const VIX_SAYS_HOW = /\binputs?\b|\bfeatures?\b|\breads\b|\bthresholds?\b|\brules?\b|\blooks at\b|\bbased on\b|\bdecides\b/i;

//
// a row of a VIX moves model's track record on `hold`, by the reading table (#398)
//
function vixReading(row, hold) {
    const has = ['close', 'call', 'acc_up'].map((column) => (row[`${column}_${hold}`] === '' ? 'empty' : 'there')).join(', ');

    return {
        'empty, empty, empty': 'not in yet',
        'there, empty, empty': 'no call',
        'there, there, empty': 'exactly where it was',
        'there, there, there': 'right or wrong',
    }[has];
}

//
// model.json's VIX moves models, from format 22 (#398): three, each saying after
// each trading day whether the VIX will close higher 5 and 20 trading days later
// than it closed that day. The examples are formula-vix and trees-vix on the morning
// of Sat, May 8, 2027: 82 nights have a 5-day result, Jan 4 to Apr 30, 2027, and 81
// of them count, as on Apr 29 the VIX closed exactly where it was. 67 have a 20-day
// one, to Apr 9. The New one is formula-vix on Thu, Jan 28, with 12 nights scored
//
describe('model.json, format 22: the VIX moves models (#398)', () => {
    const document = documentOf('model');
    const operation = document.paths['/model'].get;
    const media = operation.responses['200'].content['application/json'];
    const said = operation.responses['200'].description;
    const [listing, , , , vix, anySummary] = media.schema.properties.report.anyOf;
    const model = listing.properties.models.items;
    const live = model.properties.live.properties;
    const holds = model.properties.holds;
    const report = media.examples['list-format-22'].value.report;
    const summarized = media.examples['vix-summary'].value.report;
    const summarizedNew = media.examples['vix-summary-new'].value.report;
    const everyNight = media.examples['vix-summary-every-night'].value.report;
    const HOLDS = { '5d': 5, '20d': 20 };
    const TRACKS = { 'trees-vix': 'vix-track-record', 'formula-vix': 'vix-track-record-some-nights' };
    const rowsOf = (name) => csvRowsOf(media.examples[TRACKS[name]].value.report);

    //
    // the nights of `rows` that count on `hold`: its result is in, and the VIX
    // didn't close exactly where it was
    //
    function counted(rows, hold) {
        return rows.filter((row) => row[`close_${hold}`] !== '' && row[`close_${hold}`] !== row.close);
    }

    //
    // whether `value`, to 4 places, is the share of `rows` with a 1 in `column`,
    // of those with a 1 or a 0, or null where none has either
    //
    function isShare(value, rows, column) {
        const cells = rows.map((row) => row[column]).filter((cell) => cell !== '');

        return cells.length
            ? value !== null && Math.abs(value - cells.filter((cell) => cell === '1').length / cells.length) < 0.000051
            : value === null;
    }

    it('names format 22, and what it added', () => {
        expect(listing.properties.format_version.description).toContain(' 22: the VIX task, vix-moves: its models\' listing entries, with the holds 5d and 20d and the score acc_up; their summary, with each hold\'s averages and check, a test on past years; their history, with fitting_days and no stopping_days; their track record, with close, and call_5d, close_5d, call_20d and close_20d; and their calls, for signed-in readers. Also the type trees. 23:');
    });

    it('names format 23, trees-vix\'s and mlp-vix\'s expected move, last (#403)', () => {
        expect(listing.properties.format_version.description).toContain(' 23: trees-vix\'s and mlp-vix\'s expected move: size_5d, moved_5d, size_20d and moved_20d in their calls, and size_miss and usual_size_miss in their summary\'s averages.holds. It goes up with any change');
    });

    it('documents trees, the new type, last among the types, and VIX moves\' place among the tasks', () => {
        const types = listing.properties.types;

        expect(types.items.properties.id.enum.slice(-1)).toEqual(['trees']);
        expect(model.properties.type.enum.slice(-1)).toEqual(['trees']);
        expect(types.description).toContain('It lists only the types its models use, in this order: gnn, rnn, linear, formula, from format 16, mlp, and from format 22, trees.');
        expect(listing.properties.tasks.description).toMatch(/From format 22, VIX moves, vix-moves, comes between Refiner moves and weather-alerts\. \/model lists it after Chip equipment moves, before Home values\.$/);
        expect(['weather-alerts', 'vix-moves', 'refiner-moves'].sort()).toEqual(['refiner-moves', 'vix-moves', 'weather-alerts']);
    });

    it('documents a VIX model\'s entry: one score over every scored night, the same nights for its baseline, no go-live check, and never taken down', () => {
        expect(listing.properties.average_days.description).toMatch(/From format 22, a VIX model averages every scored night since it started too\. It needs this many, 20 nights with a 5-day result, with a call or without one, before it is no longer New\.$/);
        expect(model.properties.scored_days.description).toMatch(/From format 22, a VIX model's are its nights with a 5-day result, with a call or without one\. A night the VIX closed exactly where it was keeps its row, but isn't counted\.$/);
        expect(model.properties.score.description).toMatch(/From format 22, a VIX model's are its 5d hold's: acc_up alone, the other three null, the share of its calls that were right, over every scored night since it started, not its latest average_days\. It is null until the first of its calls has a result\.$/);
        expect(model.properties.baseline.description).toMatch(/A VIX model's is one simple guess, the same for all three models, scored on the same nights as the model: its acc_up is null while the model's is\.$/);
        expect(live.kind.description).toMatch(/From format 22, a VIX model's is first, then monthly, for the version made on the first night of a month\. formula-vix's is always first, as it never trains\.$/);
        expect(live.days.description).toMatch(/From format 22, null for formula-vix, a formula, and the other two VIX models have no stopping\.$/);
        expect(live.days.required).toEqual(['training', 'first', 'last']);
        expect(live.held_out.description).toMatch(/From format 22, null for a VIX model, which has no go-live check\.$/);
        expect(model.properties.attempts.description).toMatch(/So does a VIX model's: each of its versions goes live, and formula-vix has one\.$/);
        expect(model.properties.down.description).toMatch(/From format 22, always null for a VIX model too\.$/);
        expect(model.properties.behind.description).toMatch(/From format 22, always empty for a VIX model too\.$/);
    });

    it('documents its 5 and 20-day holds, an eighth shape of holds, put last, and refuses a set that is not whole, or a hold without its score', () => {
        const shape = holds.anyOf[7];
        const valid = ajv().compile({ type: 'object', ...shape });
        const [five, twenty] = Object.keys(HOLDS).map((hold) => VIX_ENTRY.holds[hold]);

        expect(holds.anyOf).toHaveLength(8);
        expect(shape.title).toBe('A VIX model\'s holds, from format 22');
        expect(shape.required).toEqual(Object.keys(HOLDS));
        expect(valid(VIX_ENTRY.holds)).toBe(true);
        expect(valid({ '5d': { days: 12, score: { acc_up: null }, baseline: { acc_up: null } }, '20d': { days: 0, score: null, baseline: null } })).toBe(true);
        expect(valid({ '5d': five })).toBe(false);
        expect(valid({ '20d': twenty })).toBe(false);
        expect(valid({ '5d': five, '20d': { ...twenty, score: {} } })).toBe(false);
        expect(valid({ '5d': { score: five.score, baseline: five.baseline }, '20d': twenty })).toBe(false);
        expect(shape.properties['5d'].description).toMatch(/A night's result comes in 5 trading days after it, on the night the hold ends: Jan 11 for the night of Jan 4, 2027\.$/);
        expect(shape.properties['20d'].description).toMatch(/A night's result comes in 20 trading days after it, on the night the hold ends: Feb 2 for the night of Jan 4, 2027\.$/);
        expect(holds.description).toMatch(/From format 22, a VIX model has 5d and 20d instead\. Nothing is bought, so each is counted from the night of the call; its own score and baseline are its 5d's, acc_up alone\. Left out before format 5\.$/);
    });

    it('shows a format 22 listing, held to its schema: the task, the types and the category in use, and the three models, formula-vix as the issue gives it', () => {
        const validate = ajv().compile(listing);
        const valid = validate(report);
        const [trees, mlp, formula] = report.models;

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect([report.format_version, report.average_days]).toEqual([22, 20]);
        expect(report.tasks).toEqual([{ id: 'vix-moves', name: 'VIX moves', description: expect.stringMatching(/^Whether the VIX will close higher 5 and 20 trading days later than it closed that day\./), scores: ['acc_up'] }]);
        expect(report.types).toEqual([{ id: 'formula', name: 'Formula' }, { id: 'mlp', name: 'MLP' }, { id: 'trees', name: 'Boosted trees' }]);
        expect(report.categories).toEqual([{ id: 'finance', name: 'Finance' }]);
        expect(report.models.map(({ name, type }) => [name, type])).toEqual([['trees-vix', 'trees'], ['mlp-vix', 'mlp'], ['formula-vix', 'formula']]);
        expect(formula).toMatchObject({ ...VIX_ENTRY, started: '2027-01-04', retired: null });
        expect(formula.live).toMatchObject({ days: null, held_out: null });
        [trees, mlp].forEach((trained) => {
            expect(trained.live).toMatchObject({ since: '2027-05-03', went_live_on: '2027-05-04', kind: 'monthly', held_out: null });
            expect(Object.keys(trained.live.days)).toEqual(['training', 'first', 'last']);
            expect(trained.attempts).toEqual({ total: 5, went_live: 5 });
        });
        report.models.forEach((entry) => {
            expect(entry).toMatchObject({ category: 'finance', scored_days: entry.holds['5d'].days, down: null, behind: [] });
            [['score', entry.score], ['baseline', entry.baseline]].forEach(([side, set]) => {
                expect(set).toEqual({ loss: null, auc_up: null, auc_beats: null, ...entry.holds['5d'][side] });
            });
        });
    });

    it('documents a VIX model\'s summary, before any other model\'s, which /model and its page read: its averages on each hold, its test on past years and its trend', () => {
        const validate = ajv().compile(vix);
        const { check } = summarized;

        expect(vix.description).toMatch(/^Asked with Model and Report=summary, from format 22, of a VIX model: its summary, which \/model reads for the model's row, and the model's page reads too\./);
        expect(vix.required).toEqual(['status', 'average_days', 'averages', 'check', 'trend']);
        expect(vix.properties.check.description).toMatch(/^A test on past years, before the model started, not its own calls: /);
        expect(vix.properties.trend).toMatchObject({ type: 'array', maxItems: 60 });
        expect(anySummary.description).toMatch(/of any other model: its summary\. No page reads it/);
        ['chip-summary-20d', 'refiner-summary', 'weather-summary'].forEach((name) => expect({ name, valid: validate(media.examples[name].value.report) }).toEqual({ name, valid: false }));
        expect(validate({ ...summarized, status: 'down' })).toBe(false);
        expect(validate({ ...summarized, check: { ...check, holds: { '5d': check.holds['5d'] } } })).toBe(false);
        expect(validate({ ...summarized, check: { ...check, holds: { ...check.holds, '20d': { ...check.holds['20d'], shared: undefined } } } })).toBe(false);
    });

    it('shows its summary while it was New, first, as the status list opens on new: 12 nights without a call, so neither it nor the baseline has a score, and nothing yet on the 20-day hold', () => {
        const validate = ajv().compile(vix);
        const valid = validate(summarizedNew);
        const none = { acc_up: null, acc_up_5d: null, acc_up_20d: null };

        expect({ errors: valid ? null : validate.errors }).toEqual({ errors: null });
        expect(summarizedNew.status).toBe(vix.properties.status.enum[0]);
        expect(summarizedNew).toMatchObject({ name: 'formula-vix', scored_days: 12, average_days: null });
        expect([summarizedNew.score.acc_up, summarizedNew.baseline.acc_up]).toEqual([null, null]);
        expect(summarizedNew.holds).toEqual({
            '5d': { days: 12, score: { acc_up: null }, baseline: { acc_up: null } },
            '20d': { days: 0, score: null, baseline: null },
        });
        expect(summarizedNew.averages).toEqual({
            days: 12, '5d_days': 12, '20d_days': 0, model: none, baseline: none,
            holds: { '5d': { days: 12, call_nights: 0 }, '20d': { days: 0, call_nights: 0 } },
        });
        expect(summarizedNew.trend).toEqual(rowsOf('formula-vix').slice(0, 12).map((row) => ({ day: row.day, score: none, baseline: none })));
        expect(summarizedNew.check).toEqual(VIX_SUMMARY.check);
    });

    it('shows its summary with 81 scored nights, held to its schema: the listing\'s fields, and the issue\'s averages, test on past years and newest night', () => {
        const validate = ajv().compile(vix);

        [[summarized, 'formula-vix'], [everyNight, 'trees-vix']].forEach(([shown, name]) => {
            const valid = validate(shown);
            const listed = report.models.find((entry) => entry.name === name);

            expect({ name, errors: valid ? null : validate.errors }).toEqual({ name, errors: null });
            Object.entries(listed).forEach(([key, value]) => expect({ name, key, value: shown[key] }).toEqual({ name, key, value }));
            expect(shown.trend).toHaveLength(60);
        });
        expect(summarized).toMatchObject(VIX_SUMMARY);
        expect(summarized.trend[59]).toEqual(VIX_TREND);

        //
        // trees-vix has a call every night, so its test is over every night, and
        // `shared` sets it beside formula-vix on formula-vix's nights, where the
        // baseline is the same
        //
        Object.keys(HOLDS).forEach((hold) => {
            const { nights, shared } = everyNight.check.holds[hold];
            const theirs = VIX_SUMMARY.check.holds[hold].shared;

            expect({ hold, more: nights > theirs.nights }).toEqual({ hold, more: true });
            expect({ hold, nights: shared.nights, baseline: shared.baseline_acc_up }).toEqual({ hold, nights: theirs.nights, baseline: theirs.baseline_acc_up });
        });
        expect(everyNight.check.holds['5d'].nights).toBe(7776);
    });

    it('averages the track record\'s nights to each summary\'s averages, counts and trend: every night since it started, on each hold', () => {
        [[summarized, 'formula-vix'], [everyNight, 'trees-vix']].forEach(([{ averages, trend }, name]) => {
            const rows = rowsOf(name);

            Object.keys(HOLDS).forEach((hold) => {
                const nights = counted(rows, hold);

                expect({ name, hold, days: averages[`${hold}_days`], ...averages.holds[hold] })
                    .toEqual({ name, hold, days: nights.length, call_nights: nights.filter((row) => row[`call_${hold}`] !== '').length });
                [['model', 'acc_up'], ['baseline', 'baseline_acc_up']].forEach(([set, column]) => {
                    expect({ name, hold, set, share: isShare(averages[set][`acc_up_${hold}`], nights, `${column}_${hold}`) }).toEqual({ name, hold, set, share: true });
                });

                //
                // each entry's averages end with its own night, and are null on
                // a hold that night has no result on yet
                //
                trend.forEach((entry) => {
                    const upTo = nights.some((row) => row.day === entry.day) ? nights.filter((row) => row.day <= entry.day) : [];

                    [['score', 'acc_up'], ['baseline', 'baseline_acc_up']].forEach(([set, column]) => {
                        expect({ name, day: entry.day, hold, set, share: isShare(entry[set][`acc_up_${hold}`], upTo, `${column}_${hold}`) }).toEqual({ name, day: entry.day, hold, set, share: true });
                    });
                });
            });
            expect(trend.map((entry) => entry.day)).toEqual(counted(rows, '5d').slice(-60).map((row) => row.day));
            [averages.model, averages.baseline, ...trend.flatMap((entry) => [entry.score, entry.baseline])].forEach((set) => expect(set.acc_up).toBe(set.acc_up_5d));
        });
    });

    it('shows its track records: a row per night, with a call or without one, the plain columns the 5-day hold\'s, and the issue\'s rows', () => {
        const [trees, formula] = ['trees-vix', 'formula-vix'].map(rowsOf);

        ['trees-vix', 'formula-vix'].forEach((name) => {
            const lines = media.examples[TRACKS[name]].value.report.split('\n');
            const rows = rowsOf(name);

            expect(lines[0]).toBe(VIX_TRACK);
            VIX_ROWS[name].forEach((line) => expect({ name, line, shown: lines.includes(line) }).toEqual({ name, line, shown: true }));
            expect([rows.length, rows[0].day, rows[81].day]).toEqual([82, '2027-01-04', '2027-04-30']);
            rows.forEach((row, at) => {
                expect({ day: row.day, plain: [row.acc_up, row.baseline_acc_up] }).toEqual({ day: row.day, plain: [row.acc_up_5d, row.baseline_acc_up_5d] });

                Object.entries(HOLDS).forEach(([hold, days]) => {
                    const [close, call, right, baseline] = ['close', 'call', 'acc_up', 'baseline_acc_up'].map((column) => row[`${column}_${hold}`]);
                    const then = rows[at + days];

                    //
                    // the VIX closed where it did on the night the hold ended, and the
                    // call was right where it said which way that was
                    //
                    if (then && close !== '') {
                        expect({ day: row.day, hold, close }).toEqual({ day: row.day, hold, close: then.close });
                    }

                    expect({ day: row.day, hold, known: vixReading(row, hold) !== undefined, baseline: baseline !== '' }).toEqual({ day: row.day, hold, known: true, baseline: right !== '' });

                    if (right !== '') {
                        expect({ day: row.day, hold, right }).toEqual({ day: row.day, hold, right: (Number(close) > Number(row.close)) === (call === 'up') ? '1' : '0' });
                    } else if (call !== '') {
                        expect({ day: row.day, hold, close }).toEqual({ day: row.day, hold, close: row.close });
                    }
                });
            });
        });

        //
        // the three models' nights and closes are the same, and so is the baseline on
        // the nights two of them are scored on. Only trees-vix says down
        //
        trees.forEach((row, at) => {
            const same = formula[at];

            expect([same.day, same.close, same.close_5d, same.close_20d]).toEqual([row.day, row.close, row.close_5d, row.close_20d]);
            Object.keys(HOLDS).filter((hold) => same[`acc_up_${hold}`] !== '').forEach((hold) => {
                expect({ day: row.day, hold, baseline: same[`baseline_acc_up_${hold}`] }).toEqual({ day: row.day, hold, baseline: row[`baseline_acc_up_${hold}`] });
            });
        });
        expect([...new Set(trees.map((row) => row.call_5d))].sort()).toEqual(['down', 'up']);
        expect([...new Set(formula.map((row) => row.call_5d))].sort()).toEqual(['', 'up']);
    });

    it('documents its track record: when a row is written, each hold\'s four columns, and how to read the empty ones', () => {
        expect(said).toContain('From format 22, a VIX model\'s track record has a row per night, with a call or without one, written once its 5-day hold is over, 5 trading days after the night.');
        expect(said).toContain('The same four come again for the 20-day hold, ending _20d, empty until it is over, 15 trading days after the row is written.');
        expect(said).toContain('A hold with no close isn\'t over yet. One with a close and no call had no call that night. One with both and no acc_up is a night the VIX closed exactly where it was, which doesn\'t count. The baseline\'s acc_up is there only where the model\'s is.');
    });

    it('shows its history: a row per version, each live on schedule, the newest of them the live one, with no scores', () => {
        const history = media.examples['vix-history'].value.report;
        const rows = csvRowsOf(history);
        const [trees] = report.models;

        expect(history.split('\n')[0]).toBe(VIX_HISTORY);
        expect(rows).toHaveLength(trees.attempts.total);
        expect(rows.map((row) => row.kind)).toEqual(['first', 'monthly', 'monthly', 'monthly', 'monthly']);
        rows.forEach((row) => expect(row).toMatchObject({ went_live: 'true', reason: 'monthly_refit', attempt: `${row.day.replace(/-/g, '')}_trees-vix` }));
        expect(rows[4]).toMatchObject({ day: trees.live.since, kind: trees.live.kind, fitting_days: String(trees.live.days.training) });
        expect(rows.map((row) => row.attempt)).toEqual(expect.arrayContaining([...new Set(rowsOf('trees-vix').map((row) => row.version))]));
        expect(said).toContain('From format 22, a VIX model\'s history has a row per version, oldest first: its first, then for trees-vix and mlp-vix, one on the first night of each month. formula-vix never trains, so it has one row.');
        expect(said).toContain('From format 22, trees-vix\'s and mlp-vix\'s versions have monthly_refit too, and formula-vix\'s one version fixed_rule.');
    });

    it('says what a VIX model calls and how it is scored, and that its calls are served to signed-in readers alone', () => {
        const parameter = operation.parameters.find((each) => each.name === 'Report');
        const paragraph = said.split('\n\n').find((each) => each.startsWith('From format 22, a VIX model, of the task vix-moves, '));

        expect(paragraph).toContain('says after each trading day whether the VIX will close higher 5 and 20 trading days later than it closed that day.');
        expect(paragraph).toContain('Nothing is bought, so each is counted from the night of the call, and a night\'s results come in 5 and 20 trading days after it.');
        expect(paragraph).toContain('A night the VIX closes exactly where it was doesn\'t count, nor does a night without a call. The baseline is one simple guess, the same for all three models, scored on the same nights as the model.');
        expect(parameter.schema.enum).toEqual(['summary', 'history', 'track-record']);
        expect(parameter.description).toContain('From format 22, a VIX model\'s history has a row per version, and its track record a row per night.');
        expect(operation.description).toContain('A VIX model\'s history has a row per version, and its track record a row per night, once its 5-day hold is over.');
        expect(operation.description).toMatch(/From format 22, so are a VIX model's calls\.$/);
        expect(document.info.description).toContain('From format 22, three VIX models say, after each trading day, whether the VIX will close higher 5 and 20 trading days later than it closed that day.');
        expect(document.info.description).toContain('From format 22, so are a VIX model\'s calls.');
        expect(paragraph).not.toMatch(VIX_SAYS_HOW);
    });

    it('starts each of its examples\' summaries with what sets it apart, the listing and the summaries right after the chip equipment model\'s, the New one first, and each report right after its', () => {
        const names = Object.keys(media.examples);

        [
            ['list-format-22', 'chip-summary-20d', /^Format 22 listing: /],
            ['vix-summary-new', 'list-format-22', /^Format 22 summary, New: formula-vix /],
            ['vix-summary', 'vix-summary-new', /^formula-vix summary: Live /],
            ['vix-summary-every-night', 'vix-summary', /^trees-vix summary: Live /],
            ['vix-history', 'chip-history', /^trees-vix history: /],
            ['vix-track-record', 'chip-track-record-20d', /^trees-vix track record: /],
            ['vix-track-record-some-nights', 'vix-track-record', /^formula-vix track record: /],
        ].forEach(([name, before, start]) => {
            expect({ name, at: names.indexOf(name) }).toEqual({ name, at: names.indexOf(before) + 1 });
            expect(media.examples[name].summary).toMatch(start);
        });
    });
});

//
// the refiner models' reports and calls (#376): a history with a row per
// monthly attempt, a track record with a row per night once its 20-day hold has
// sold, and the calls a signed-in reader is served, and how the pages read
// them. The page's examples are made up, as the issue gives them, around the
// morning of Thu Jun 24, 2027: mlp-refinery-floods' attempt of the night of Tue
// Jun 1, its row for the night of Fri May 21, written by the run on its sell
// day, Wed Jun 23, and its calls of that night, not scored yet
//
describe('model.md, format 16: the refiner history, track record and calls (#376)', () => {
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const flat = (value) => value.replace(/\s+/g, ' ');
    const page = flat(text);
    const PICKS = ['VLO', 'refiners5'];
    const HISTORY = [
        'day', 'kind', 'went_live', 'reason', 'attempt', 'fitting_days', 'stopping_days', 'started',
        'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss',
    ];
    const PICK_COLUMNS = ['chance', 'chance_none', 'return', 'went_up', 'right', 'leaned_up'];
    const TRACK = ['day', 'version', 'picks', 'acc_up', 'baseline_acc_up']
        .concat(PICKS.flatMap((pick) => PICK_COLUMNS.map((column) => `${pick}_${column}`)));
    const CALLS = ['day', 'pick', 'name', 'buy_on', 'sell_on', 'chance', 'chance_none', 'call', 'lean', 'return', 'went_up', 'right'];

    //
    // the market holidays from the night of May 21, 2027 to Jul 23, the sell
    // day of the calls of Jun 23: Memorial Day, Juneteenth, observed on Friday,
    // and Independence Day, observed on Monday
    //
    const HOLIDAYS = ['2027-05-31', '2027-06-18', '2027-07-05'];

    //
    // the page from `from` up to the next `to` after it
    //
    function sectionOf(from, to) {
        const start = text.indexOf(from);

        return text.slice(start, text.indexOf(to, start));
    }

    //
    // the day `count` trading days after the night `night`, both 'YYYY-MM-DD'
    //
    function tradingDaysAfter(night, count) {
        const at = new Date(`${night}T12:00:00Z`);

        for (let left = count; left > 0;) {
            at.setUTCDate(at.getUTCDate() + 1);

            if (at.getUTCDay() % 6 !== 0 && !HOLIDAYS.includes(at.toISOString().slice(0, 10))) {
                left -= 1;
            }
        }

        return at.toISOString().slice(0, 10);
    }

    //
    // the csv the page shows in `section`'s first ``` block: its header, and
    // its rows keyed by it
    //
    function shownIn(section) {
        const [, csv] = /```\n([^`]*)```/.exec(section);

        return { header: csv.split('\n')[0].split(','), rows: csvRowsOf(csv) };
    }

    const history = sectionOf('From format 16, a refiner model\'s history', '## Response: a track record');
    const track = sectionOf('From format 16, a refiner model\'s track record', 'The pages work out each day\'s average themselves');
    const calls = sectionOf('### A refiner model\'s calls', '### Answers');
    const answers = sectionOf('### Answers', '## Errors');
    const application = flat(sectionOf('## In the application', '## Try it'));

    it('documents a refiner model\'s history: a row per monthly attempt, each live on schedule, the days it used as counts, and its no-floods copy\'s loss beside its own', () => {
        const { header, rows } = shownIn(history);
        const [row] = rows;
        const from = text.indexOf('```json\n{"name": "mlp-refinery-floods"') + '```json\n'.length;
        const { live } = JSON.parse(text.slice(from, text.indexOf('```', from)));
        const morning = new Date(`${row.day}T12:00:00Z`);

        morning.setUTCDate(morning.getUTCDate() + 1);
        expect(header).toEqual(HISTORY);
        HISTORY.forEach((column) => expect({ column, named: history.includes(`\`${column}\``) }).toEqual({ column, named: true }));
        expect(rows).toEqual([{
            day: '2027-06-01',
            kind: 'monthly',
            went_live: 'true',
            reason: 'monthly_refit',
            attempt: '20270601_mlp-refinery-floods',
            fitting_days: '4612',
            stopping_days: '250',
            started: '2027-06-02T05:41:12+00:00',
            training_seconds: '231.4',
            total_seconds: '249.0',
            attempt_loss: '0.6874',
            baseline_loss: '0.6921',
        }]);

        //
        // the first night of June, named for it, and run early the next morning,
        // UTC. It's the live version of mlp-refinery-floods' entry in the listing
        // above: its days counted there, and its losses on its validation days
        //
        expect(row.started.slice(0, 10)).toBe(morning.toISOString().slice(0, 10));
        expect([live.since, live.version]).toEqual([row.day, row.attempt]);
        expect([live.days.training, live.days.stopping]).toEqual([Number(row.fitting_days), Number(row.stopping_days)]);
        expect([live.held_out.loss, live.held_out.baseline_loss, live.held_out.reason]).toEqual([Number(row.attempt_loss), Number(row.baseline_loss), row.reason]);
        expect(flat(history)).toContain('From format 16, a refiner model\'s history has a row per monthly attempt, oldest first: its first, whatever night that was, then one on the first night of each month. Each attempt is a new version, built from scratch, and it goes live at once: there\'s no test it has to pass first.');
        expect(flat(history)).toContain('| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is `monthly`, `went_live` is `true`, and `reason` is `monthly_refit`: it went live on schedule |');
        expect(flat(history)).toContain('| `fitting_days` | how many days it trained on, as one count |');
        expect(flat(history)).toContain('| `stopping_days` | how many days it was validated on, as one count: the days that decided when it stopped, which it never trained on |');
        expect(flat(history)).toContain('| `attempt_loss` | its loss on its validation days |');
        expect(flat(history)).toContain('| `baseline_loss` | its no-floods copy\'s loss on the same days |');
        expect(flat(history)).toContain('Here `fitting_days` and `stopping_days` are counts, not lists: a refiner model\'s history lists no days. The listing\'s `live.held_out.days` lists the live version\'s validation days.');
        expect(flat(history)).toContain('It is the baseline in the history alone: in the listing and the track record, the baseline is always calling up. The history has no `live_loss`, and no `acc_up`');
        expect(flat(history)).toContain('It trained on 4,612 days and was validated on 250, and its loss on them, 0.6874, was below its no-floods copy\'s, 0.6921:');
        expect(page).toContain('| `monthly_refit` | from format 16, a refiner model\'s, and from format 22, trees-vix\'s and mlp-vix\'s: went live on schedule, as each monthly version does, with no test to pass |');
        expect(page).toContain('or from format 12, `monthly`, a home-values model\'s monthly retrain, as from format 16 a refiner model\'s monthly attempt is, or from format 13, `check`');
    });

    it('documents a refiner model\'s track record: a row per night once its 20-day hold has sold, each pick\'s columns, VLO then refiners5, and the night\'s share of its picks right', () => {
        const { header, rows } = shownIn(track);
        const [row] = rows;
        const named = ['day', 'version', 'picks', 'acc_up', 'baseline_acc_up'].concat(PICK_COLUMNS.map((column) => `<pick>_${column}`));

        expect(header).toEqual(TRACK);
        named.forEach((column) => expect({ column, named: track.includes(`\`${column}\``) }).toEqual({ column, named: true }));
        expect(rows).toHaveLength(1);
        expect(row.day).toBe('2027-05-21');

        //
        // made by the version of the first night of May, Mon May 3, and written
        // by the run on its sell day: bought on the next trading day, Mon May
        // 24, and sold 20 trading days after that, Wed Jun 23
        //
        expect(row.version).toBe(`${tradingDaysAfter('2027-04-30', 1).replace(/-/g, '')}_mlp-refinery-floods`);
        expect([tradingDaysAfter(row.day, 1), tradingDaysAfter(row.day, 21)]).toEqual(['2027-05-24', '2027-06-23']);

        //
        // each pick's call is up where its chance is over 0.5, right where that
        // is the way it went, and pushed toward up where its chance is over its
        // no-floods copy's. The night's acc_up is the share of its picks called
        // right, and baseline_acc_up the share that went up
        //
        const picked = PICKS.map((pick) => {
            const chance = Number(row[`${pick}_chance`]);
            const up = row[`${pick}_went_up`] === '1';

            expect({ pick, right: row[`${pick}_right`] }).toEqual({ pick, right: (chance > 0.5) === up ? '1' : '0' });
            expect({ pick, leaned: row[`${pick}_leaned_up`] }).toEqual({ pick, leaned: chance > Number(row[`${pick}_chance_none`]) ? '1' : '0' });
            expect({ pick, rose: Number(row[`${pick}_return`]) > 0 }).toEqual({ pick, rose: up });

            return { right: row[`${pick}_right`] === '1', up: up };
        });

        expect(Number(row.picks)).toBe(PICKS.length);
        expect(Number(row.acc_up)).toBe(picked.filter((pick) => pick.right).length / PICKS.length);
        expect(Number(row.baseline_acc_up)).toBe(picked.filter((pick) => pick.up).length / PICKS.length);
        expect(flat(track)).toContain('From format 16, a refiner model\'s track record has a row per predicted night, oldest first.');
        expect(flat(track)).toContain('A night\'s row is written once that 20-day hold has sold: by the run on the sell day, about 21 trading days after the night.');
        expect(flat(track)).toContain('| `acc_up`, `baseline_acc_up` | the share of the night\'s picks called right, and the share that went up: always up\'s score |');
        expect(flat(track)).toContain('| `<pick>_return` | the pick\'s return, bought at the 9:40 AM ask and sold at the 3:40 PM bid: `0.032` is +3.2%. `refiners5`\'s is its five stocks\' returns averaged as log returns, then turned back into a return |');
        expect(flat(track)).toContain('| `<pick>_leaned_up` | `1` where `<pick>_chance` is higher than `<pick>_chance_none`, else `0`: whether the floods pushed the call toward up |');
        expect(flat(track)).toContain('`<pick>` is `VLO`, Valero, then `refiners5`, five refiners averaged: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66. The call is up where `<pick>_chance` is over 0.5, and down otherwise.');
        expect(flat(track)).toContain('gnn-refinery-floods calls Valero alone, so its `refiners5` columns are empty. A night not in yet has no row, and no public file lists those nights.');
        expect(flat(track)).toContain('mlp-refinery-floods\' row for the night of Fri, May 21, 2027, with made-up values, written by the run on Wed, Jun 23.');
        expect(page).toContain('A refiner model\'s are worked out from its track record, over its latest 20 rows, but its row\'s trend line on `/model` is its summary\'s `trend`.');
    });

    it('documents a refiner model\'s calls for signed-in readers: no Ticker, its newest 60 nights, newest first and VLO before refiners5, empty results until scored, and a 404 before its first', () => {
        const { header, rows } = shownIn(calls);

        expect(calls).toMatch(/^### A refiner model's calls\n/);
        expect(header).toEqual(CALLS);
        CALLS.forEach((column) => expect({ column, named: calls.includes(`\`${column}\``) }).toEqual({ column, named: true }));
        expect(rows.map((row) => [row.day, row.pick, row.name])).toEqual([['2027-06-23', 'VLO', 'Valero'], ['2027-06-23', 'refiners5', 'Five refiners']]);

        //
        // bought on the next trading day, Thu Jun 24, and sold 20 trading days
        // after that, Fri Jul 23; called up where its chance is over 0.5, and
        // pushed toward up where it's over its no-floods copy's, each to 4
        // places; and not scored until its sell day
        //
        rows.forEach((row) => {
            const chance = Number(row.chance);

            expect({ pick: row.pick, days: [row.buy_on, row.sell_on] }).toEqual({ pick: row.pick, days: [tradingDaysAfter(row.day, 1), tradingDaysAfter(row.day, 21)] });
            expect({ pick: row.pick, call: row.call }).toEqual({ pick: row.pick, call: chance > 0.5 ? 'up' : 'down' });
            expect({ pick: row.pick, lean: row.lean }).toEqual({ pick: row.pick, lean: chance > Number(row.chance_none) ? 'up' : 'down' });
            expect({ pick: row.pick, places: [row.chance, row.chance_none].map((cell) => cell.split('.')[1].length) }).toEqual({ pick: row.pick, places: [4, 4] });
            expect({ pick: row.pick, scored: [row.return, row.went_up, row.right] }).toEqual({ pick: row.pick, scored: ['', '', ''] });
        });
        expect(rows[0].sell_on).toBe('2027-07-23');
        expect(calls).not.toContain('| Status |');
        expect(flat(calls)).toContain('From format 16, the same request answers a refiner model\'s calls, with no `Ticker`, as for a weather model: `Model=mlp-refinery-floods&Report=picks`.');
        expect(flat(calls)).toContain('A CSV string with a header row, of its newest 60 predicted nights: the newest night first, and each night\'s `VLO` row before its `refiners5` row.');
        expect(flat(calls)).toContain('- `call`, `up` where `chance` is over 0.5, else `down`;');
        expect(flat(calls)).toContain('- `lean`, `up` where `chance` is higher than `chance_none`, so the floods pushed the call toward up, else `down`;');
        expect(flat(calls)).toContain('and `went_up` and `right`, `true` or `false`, where a track record has `1` or `0`. All three are empty until the night is scored, on its sell day, so the newest nights\' are always empty.');
        expect(flat(calls)).toContain('mlp-refinery-floods\' newest night after the run on Wednesday night, Jun 23, 2027, with made-up values. Neither call is scored yet:');
        expect(flat(calls)).toContain('They are the model\'s guesses, not trading advice.');
        expect(page).toContain('From format 16, so are a refiner model\'s calls.');
        expect(page).toContain('a weather model\'s own page, `/model/<name>`, its predictions for each state, and a refiner model\'s own page its calls.');
        expect(answers).toMatch(/\| 200 \| the picks, the predictions, the pairs or the calls, as above,/);
        expect(answers).toMatch(/\| 404 \| .*; a refiner model before its first calls; a weather model before its first prediction; .*\|/);
    });

    it('says how the pages read a refiner model: its row\'s summary and track record, its page\'s three reports and, signed in, its calls, and its bell, whose alarm waits on a replaced_loss', () => {
        expect(application).toContain('a weather model\'s predictions for each state and a refiner model\'s calls are the same request, with no `Ticker`.');
        expect(application).toContain('The picks, the predictions, the pairs and the calls are asked as the signed-in reader');
        expect(application).toContain('reads a weather model\'s summary, and from format 16 a refiner model\'s.');
        expect(application).toContain('Weather alerts, which the listing names Alert counts from format 16, is a list of its own, after Home values, with no hold picker.');
        expect(application).toContain('From format 16, Refiner moves is a list of its own, after Option picks and before Home values, with no hold picker.');
        expect(application).toContain('Its row reads its summary and its track record: its trend line is the summary\'s `trend`, and a comparison of two refiner models draws their track records.');
        expect(application).toContain('It is New until it has 20 scored nights, "New \u00b7 day 5 of 20".');
        expect(application).toContain('Each refiner model\'s page reads its summary, its history and its track record.');
        expect(application).toContain('for the live version the days it used, from the listing\'s `live.days` and `live.held_out.days`, since the history counts days but lists none.');
        expect(application).toContain('It marks the nights not in yet: the trading days after the track record\'s newest night, up to the newest trading day before today, since no file lists them.');
        expect(application).toContain('A refiner model\'s calls, on its page, are for signed-in readers, and show the newest night\'s rows alone, a row for each pick. A signed-out reader sees a line asking them to sign in, and no request is made.');
        expect(application).toContain('Each refiner model has a bell, on its row and its page, as the other trained models do. Its alarm can go off only on a go-live whose `live.held_out` gives a `replaced_loss`, which format 16 leaves `null`.');
        expect(application).not.toContain('Neither refiner model has a bell');
    });

    it('says the list and both refiner pages offer Loss, Up/down AUC and Up/down accuracy, a dash for the first two until format 17, each beside its own baseline', () => {
        expect(application).toContain('The list and both refiner models\' pages offer three scores: Loss, Up/down AUC and Up/down accuracy.');
        expect(application).toContain('Loss and Up/down AUC show a dash until the listing gives them, from format 17, and the list opens on the first score in the task\'s `scores`.');
        expect(application).toContain('A refiner model\'s row and page give the picked score beside its baseline, from the listing: always calling up for `acc_up`, and the same model trained without the floods for `loss` and `auc_up`.');
        expect(application).toContain('Its track record is drawn night by night, the picked score beside its baseline, with the picked pick\'s call each night. On Up/down accuracy, those are the 20-night averages of `acc_up` and `baseline_acc_up`.');
        expect(application).not.toContain('It has one score, Up/down accuracy');
    });
});

//
// the guide's refiner models, scored three ways (#376): Loss and Up/down AUC
// beside the same model trained without the floods, and Up/down accuracy beside
// always calling up, each in words a visitor reads on its own
//
describe('models.md, the refiner models\' three scores (#376)', () => {
    const guide = fs.readFileSync(path.join(OPENAPI, '..', '..', 'guide', 'models.md'), 'utf8');
    const words = guide.slice(guide.indexOf('## The refiner models'), guide.indexOf('## The home values model')).replace(/\s+/g, ' ');

    it('says what each score measures and which way is better, over the last 20 scored nights, and each one\'s baseline', () => {
        expect(words).toContain('**Its scores,** each over the last 20 scored nights, and over both picks for mlp-refinery-floods:');
        expect(words).toContain('- **Loss:** how far off its chances of going up were. Lower is better, and a 50% chance on every pick scores 0.693.');
        expect(words).toContain('- **Up/down AUC:** how well its chances rank the calls that went up above the ones that went down. 0.5 is a coin flip, and higher is better.');
        expect(words).toContain('- **Up/down accuracy:** the percent of its calls that were right. Higher is better.');
        expect(words).toContain('**Its baseline,** the numbers the model is compared against: for Loss and Up/down AUC, the same model trained without the floods; for Up/down accuracy, always calling up, which is right as often as the picks went up.');
    });
});

//
// the date a live version went live (#384), beside the day it was built from,
// which both the document and its page called the night it went live
//
describe('model.json and model.md, format 19: the date a live version went live (#384)', () => {
    const listing = documentOf('model').paths['/model'].get.responses['200'].content['application/json'].schema.properties.report.anyOf[0];
    const live = listing.properties.models.items.properties.live;
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');

    //
    // the page's row for `live`, in its table of a model's fields
    //
    const row = text.split('\n').find((line) => line.startsWith('| `live` | '));

    it('names format 19, and what it added, in the same words in both lists', () => {
        const added = 'live\'s went_live_on, the date the live version went live';

        expect(listing.properties.format_version.description).toContain(` 19: ${added}. `);
        expect(text.replace(/`/g, '')).toContain(`\n| 19 | ${added} |\n`);
    });

    it('documents went_live_on after since, as a day or null, which a listing need not have', () => {
        const added = live.properties.went_live_on;

        expect(Object.keys(live.properties).slice(0, 2)).toEqual(['since', 'went_live_on']);
        expect(added.type).toEqual(['string', 'null']);
        expect(live.required).not.toContain('went_live_on');
        expect(added.description).toMatch(/^From format 19: the date the version went live, Eastern time, as YYYY-MM-DD, or null where it isn't known\./);
        expect(added.description).toMatch(/the morning after since on most nights, or days later when the run was late: the versions built from 2026-12-24 went live on 2026-12-27\.$/);
    });

    it('takes a live version with the date, with null for it, or without it, and refuses a date that is not text', () => {
        const valid = ajv().compile(live);
        const version = { since: '2026-12-24', kind: 'weekly' };

        expect(valid({ ...version, went_live_on: '2026-12-27' })).toBe(true);
        expect(valid({ ...version, went_live_on: null })).toBe(true);
        expect(valid(version)).toBe(true);
        expect(valid({ ...version, went_live_on: 20261227 })).toBe(false);
    });

    it('calls since the day the version was built from, not the night it went live, in the document and on the page', () => {
        const { description } = live.properties.since;

        expect(description).toMatch(/^The day the version was built from, as YYYY-MM-DD: the day of its row in its history\./);
        expect(description).not.toMatch(/night it went live/);
        expect(row).toContain('`since`, the day it was built from, not the night it went live, and `kind`,');
    });

    it('says on the page when a version goes live: the morning after since, or days later after a late run', () => {
        expect(row).toContain('From format 19, `went_live_on`, the date it went live, Eastern time: the morning after `since` on most nights, or days later when the run was late.');
        expect(row).toContain('The versions built from 2026-12-24 went live on 2026-12-27. `null` where it isn\'t known.');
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

describe('knowledge-graph.json and its page, the four questions about stock prices (#378)', () => {
    const document = documentOf('knowledge-graph');
    const page = fs.readFileSync(path.join(OPENAPI, '..', 'knowledge-graph.md'), 'utf8');
    const start = page.indexOf('## For an admin: stock prices\n');
    const end = page.indexOf('\n## ', start);
    const section = page.slice(start, end);
    const elsewhere = page.slice(0, start) + page.slice(end);
    const FOUR = [
        ['quotes', '`Symbol`, `Day`'],
        ['last-quotes', '`Day`'],
        ['minute-quotes', '`Symbol`, `Day`, optionally `From` and `To`'],
        ['minute-quotes-at', '`Day`, `Time`'],
    ];

    it.each(FOUR)('leaves %s out of the document, since Try it out asks the public address', (question) => {
        expect(Object.keys(document.paths)).not.toContain(`/knowledge-graph/tables/${question}`);
    });

    it.each(FOUR)('gives %s its private address on the page, and what it takes', (question, takes) => {
        expect(section).toContain(`\nGET https://api.jefflevesque.com/v1/private/knowledge-graph/tables/${question}\n`);
        expect(section).toContain(`\n| \`tables/${question}\` | ${takes} |`);
        expect(page).not.toContain(`/v1/public/knowledge-graph/tables/${question}`);
    });

    it('gives the token their requests carry, who is refused, that no cache keeps an answer, and their sample questions', () => {
        expect(section).toContain('\n```\nAuthorization: Bearer <ID token>\n```\n');
        expect(section).toMatch(/^\| 200 \|.*`Cache-Control: private, no-store`/m);
        expect(section).toMatch(/^\| 401 \| no valid ID token/m);
        expect(section).toMatch(/^\| 403 \| anyone signed in who is not an admin; and at the public address, anyone at all \|$/m);
        expect(section).toContain('\n### Sample questions\n');
    });

    it('names none of the four in the parts about the public address, and counts the operations Try it has', () => {
        //
        // `market/quotes` and `market-quotes`, which those parts do name, are a
        // vocabulary rather than a question
        //
        expect(elsewhere).not.toMatch(/(`|tables\/)(last-|minute-)?quotes|minute quotes/);
        expect(elsewhere).toContain('\nEight operations, one for each call');
        expect(operationsOf(document)).toHaveLength(8);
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

//
// the guide's chip equipment model (#393): what it calls and when, each call's
// three results, the call options beside the third (#395), what its scores are
// set beside, that it never trains, and what "Before it started" is, in words a
// visitor who has never traded reads on their own. Then the guide's lines on every
// model, which have to hold for it too
//
describe('guide/models.md: the chip equipment model, and the lines on every model (#393)', () => {
    const guide = fs.readFileSync(path.join(OPENAPI, '..', '..', 'guide', 'models.md'), 'utf8');
    const page = guide.replace(/\s+/g, ' ');
    const words = guide.slice(guide.indexOf('## The chip equipment model'), guide.indexOf('## The VIX models')).replace(/\s+/g, ' ');

    it('comes right after the refiner models, and before the VIX models and the home values model', () => {
        const headings = guide.match(/^## .+$/gm);
        const first = headings.indexOf('## The refiner models');

        expect(headings.slice(first, first + 4)).toEqual([
            '## The refiner models',
            '## The chip equipment model',
            '## The VIX models',
            '## The home values model',
        ]);
    });

    it('says what it calls, each call\'s three results, 3, 5 and 20 trading days later, why 3 days comes first, and when a result comes in', () => {
        expect(words).toContain('Each night, formula-chip-equipment says whether to buy the stocks of four makers of chip equipment on the next trading day: Applied Materials, KLA, Lam Research and Teradyne.');
        expect(words).toContain('**Its holds:** 3, 5 and 20 trading days. The four are bought at 9:40 AM at the ask, the price a buyer pays. They\'re sold 3, 5 or 20 trading days later, at 3:40 PM at the bid, the price a seller gets. A call says when to buy, not when to sell, so each one has three results, and the buy calls are the same on every hold.');
        expect(words).toContain('The longer the hold, the fewer separate trades it has, and the longer it takes to judge. So the 3-day hold comes first on the model\'s page.');
        expect(words).toContain('For the model\'s first night, Monday, Dec 28, 2026, the buy day is Tuesday, Dec 29, and the sell days are Monday, Jan 4, Wednesday, Jan 6, and Thursday, Jan 28, 2027.');
    });

    it('says what the call options are, on 20 days alone and beside the shares\' result, that one can lose all it cost, and that only an admin sees what it costs (#395)', () => {
        expect(words).toContain('**Call options:** on 20 days, each call is also scored with a call option on each of the four, in place of its shares. The stock is already above the option\'s strike, and the option has about two months left. It\'s bought and sold at the same times as the shares, and its gain is a share of what it cost.');
        expect(words).toContain('A call option costs less than its stock and moves much more, up and down. It can lose all it cost. This is a second number beside the shares\' result: the two scores above are the shares\'.');
        expect(words).toContain('On every hold the test is with the shares: there are no option prices from those years.');
        expect(words).toContain('A buy call also comes with a call option on each of the four, to buy instead and hold 20 trading days: its strike and the day it expires, or that the stock has none that night. Only an admin sees what a call option costs.');
    });

    it('says what each score measures, and sets both beside buying the four every night, over every scored night since it started', () => {
        expect(words).toContain('**Its two scores,** worked out on each hold. Higher is better: - **Gain per buy call:** what the four made, on average, after a buy call. - **Buy calls that made money:** the share of its buy calls after which the four, averaged, made money.');
        expect(words).toContain('**Its baseline,** the numbers the model is compared against: the same two scores for buying the four every night, with a buy call or without one.');
        expect(words).toContain('buy calls can be few and far between, so the scores and the baseline take in every scored night since the model started, not just the last 20.');
    });

    it('says it never trains, that "Before it started" is a test on past years, with none of its figures, and that its calls aren\'t advice', () => {
        expect(words).toContain('it\'s a formula, so nothing in it is learned from data.');
        expect(words).toContain('**"Before it started":** this part of the page is a test on past years, not the model\'s own calls.');
        expect(words).toContain('The test isn\'t part of the scores, and it can\'t say how the model\'s calls will do.');
        expect(words).toContain('Every call is the model\'s guess, not trading advice.');
        expect(words).not.toMatch(/%|\d\.\d/);
    });

    it('keeps the lines on every model true of it: no new version, never taken down, and New until 20 nights have a 3-day result', () => {
        expect(page).toContain('Each night the trainer makes a new version of every model but twelve:');
        expect(page).toContain('and three formulas, tables-pairs, [formula-chip-equipment](#the-chip-equipment-model) and formula-vix, none.');
        expect(page).toContain('tables-housing is never taken down, because these checks count trading days. Nor are linear-flood-alerts, the two refiner models, formula-chip-equipment and the three VIX models.');
        expect(page).toContain('formula-chip-equipment is New until it has 20 nights with a 3-day result, though its scores always take in every scored night.');
    });
});

//
// model.md's chip equipment model (#393), which says each night whether to buy
// four makers of chip equipment, each call scored 3 and 5 trading days later. In
// format 21 it is scored 20 trading days later too, with the shares and with one
// call option on each of the four (#395). Here are its entry in the listing, its
// summary, its one-row history, its track record and its calls, and how the
// pages read them. The page's examples are in format 21, and made up but for the
// test on past years: formula-chip-equipment on the morning of Sat, May 8, 2027,
// after the run of Fri, May 7, with 87 nights scored on the 3-day hold, Dec 28,
// 2026 to May 3, 2027, 85 on the 5-day hold, to Apr 29, and 70 on the 20-day
// hold, to Apr 8. 18 of them had a buy call, and 14 of those have a 20-day result
//
describe('model.md, formats 20 and 21: the chip equipment model\'s entry, summary, history, track record and calls (#393, #395)', () => {
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const flat = (value) => value.replace(/\s+/g, ' ');
    const page = flat(text);
    const NEWEST_RUN = '2027-05-07';
    const STOCKS = [
        { id: 'AMAT', name: 'Applied Materials' },
        { id: 'KLAC', name: 'KLA' },
        { id: 'LRCX', name: 'Lam Research' },
        { id: 'TER', name: 'Teradyne' },
    ];

    //
    // how many trading days after a night each hold's sell day is, when the
    // night's result on it comes in: bought on the first of them, and sold 3, 5
    // or 20 trading days after that
    //
    const SOLD = { '3d': 4, '5d': 6, '20d': 21 };
    const HOLDS = Object.keys(SOLD);

    //
    // on each hold, the newest night with a result, how many of the nights with
    // one had a buy call, and how many separate trades those make
    //
    const NEWEST = { '3d': '2027-05-03', '5d': '2027-04-29', '20d': '2027-04-08' };
    const CALL_NIGHTS = { '3d': 18, '5d': 18, '20d': 14 };
    const TRADES = { '3d': 5, '5d': 5, '20d': 2 };

    //
    // the market holidays from the model's first night, Dec 28, 2026, to Jun 8,
    // 2027, the last sell day of the call of May 7: New Year's Day, Martin Luther
    // King Jr. Day, Presidents' Day, Good Friday and Memorial Day
    //
    const HOLIDAYS = ['2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31'];

    //
    // the columns of its track record, the plain ones first and then each
    // hold's, and of its calls. The call options', on the 20-day hold, come last
    // in both (#395)
    //
    const SCORES = ['call_gain', 'call_wins'];
    const SCORED = ['stocks', ...SCORES, ...SCORES.map((score) => `baseline_${score}`)];
    const GAINS = STOCKS.map((stock) => `${stock.id}_gain`);
    const TERMS = ['strike', 'expiry', 'last_ask'];
    const OPTION_SCORED = ['options_20d', 'option_gain_20d', 'option_wins_20d', 'baseline_option_gain_20d', 'baseline_option_wins_20d'];
    const OPTION_GAINS = STOCKS.map((stock) => `${stock.id}_option_gain_20d`);
    const onHold = (columns, hold) => columns.map((column) => `${column}_${hold}`);
    const onHolds = (columns) => HOLDS.flatMap((hold) => onHold(columns, hold));
    const TRACK = ['day', 'version', 'call', ...SCORED, ...onHolds([...SCORED, ...GAINS]), ...OPTION_SCORED, ...OPTION_GAINS];
    const CALLS = [
        'day', 'buy_on', ...onHolds(['sell_on']), 'call', ...onHolds([...GAINS, 'gain', 'won']),
        ...STOCKS.flatMap((stock) => TERMS.map((term) => `${stock.id}_option_${term}`)), ...OPTION_GAINS, 'option_gain_20d', 'option_won_20d',
    ];

    //
    // the page from `from` up to the next `to` after it
    //
    function sectionOf(from, to) {
        const start = text.indexOf(from);

        return text.slice(start, text.indexOf(to, start));
    }

    //
    // the JSON the page shows in the ```json block that starts with `start`
    //
    function shownJson(start) {
        const from = text.indexOf(`\`\`\`json\n${start}`) + '```json\n'.length;

        return JSON.parse(text.slice(from, text.indexOf('```', from)));
    }

    //
    // the csv the page shows in `section`'s first ``` block: its header, and
    // its rows keyed by it
    //
    function shownIn(section) {
        const [, csv] = /```\n([^`]*)```/.exec(section);

        return { header: csv.split('\n')[0].split(','), rows: csvRowsOf(csv) };
    }

    //
    // the day `count` trading days after the night `night`, both 'YYYY-MM-DD'
    //
    function tradingDaysAfter(night, count) {
        const at = new Date(`${night}T12:00:00Z`);

        for (let left = count; left > 0;) {
            at.setUTCDate(at.getUTCDate() + 1);

            if (at.getUTCDay() % 6 !== 0 && !HOLIDAYS.includes(at.toISOString().slice(0, 10))) {
                left -= 1;
            }
        }

        return at.toISOString().slice(0, 10);
    }

    //
    // every night with a result on `hold` once the newest run is in, from the
    // model's first: each trading day whose sell day has come
    //
    function scoredNights(hold) {
        const nights = [];

        for (let night = entry.started; tradingDaysAfter(night, SOLD[hold]) <= NEWEST_RUN; night = tradingDaysAfter(night, 1)) {
            nights.push(night);
        }

        return nights;
    }

    //
    // whether a share given to 4 places is a whole number of `nights`
    //
    function isShareOf(share, nights) {
        return Math.abs(share - Math.round(share * nights) / nights) < 0.000051;
    }

    //
    // the average of `values`
    //
    function averageOf(values) {
        return values.reduce((total, value) => total + value, 0) / values.length;
    }

    //
    // every key in `value`, at any depth
    //
    function keysOf(value) {
        if (typeof value !== 'object' || value === null) {
            return [];
        }

        return (Array.isArray(value) ? [] : Object.keys(value)).concat(Object.values(value).flatMap(keysOf));
    }

    const task = shownJson('{"id": "chip-moves"');
    const entry = shownJson('{"name": "formula-chip-equipment"');
    const summary = shownJson('{"status": "live", "average_days": null');
    const listed = flat(sectionOf('From format 20, a **chip equipment model**\'s entry', 'From format 22, a **VIX model**\'s entry'));
    const summarized = flat(sectionOf('From format 20, a chip equipment model\'s summary', 'From format 22, a VIX model\'s summary'));
    const history = sectionOf('From format 20, a chip equipment model\'s history', 'From format 22, a VIX model\'s history');
    const track = sectionOf('From format 20, a chip equipment model\'s track record', 'From format 22, a VIX model\'s track record');
    const calls = sectionOf('### A chip equipment model\'s calls', '### A VIX model\'s calls');
    const answers = sectionOf('### Answers', '## Errors');
    const application = flat(sectionOf('## In the application', '## Try it'));

    //
    // a set of a summary's averages, `side` a hold's `score` or its `baseline`:
    // the 3-day hold's under their plain names, then each hold's own
    //
    function averagesOf(side) {
        return Object.fromEntries([['', '3d'], ...HOLDS.map((hold) => [`_${hold}`, hold])].flatMap(([end, hold]) => (
            SCORES.map((score) => [`${score}${end}`, entry.holds[hold][side][score]])
        )));
    }

    it('names format 20, and what it added', () => {
        expect(text).toMatch(/^\| 20 \| the chip equipment task, `chip-moves`: its model's entry, with the scores `call_gain` and `call_wins` and the holds `3d` and `5d`, and its summary, with its `picks`, `averages\.holds` and `check`;/m);
        expect(text).toMatch(/; a history's `kind` `first` and `reason` `fixed_rule`; a track record's `call`, and its `_3d` and `_5d` columns, each stock's among them, such as `KLAC_gain_3d`; and a chip equipment model's calls, for signed-in readers \|$/m);
    });

    it('names format 21, and what it added (#395)', () => {
        expect(text).toMatch(/^\| 21 \| a chip equipment model's 20-day hold: `20d` in its entry's `holds` and in its summary's `averages\.holds` and `check\.holds`, `20d_days` in the summary's `averages`, and the names ending `_20d` in its summary, its track record and its calls\. /m);
        expect(text).toMatch(/ Over the same 20 days, also one call option on each of its four stocks: `options` in the summary's `averages\.holds\.20d`, columns such as `KLAC_option_gain_20d` in the track record and the calls, and columns such as `KLAC_option_strike` in the calls \|$/m);
    });

    it('says what a chip equipment model calls, its two scores beside buying the four every night, its three holds, and when its first results come in', () => {
        expect(page).toContain('From format 20, a chip equipment model says, each night, whether to buy four makers of chip equipment at the 9:40 AM ask on the next trading day: Applied Materials, KLA, Lam Research and Teradyne. Each call has two results: what the four made when sold at the 3:40 PM bid 3 trading days later, and 5. From format 21 it has a third, 20 trading days later, and beside that one, what one call option on each of the four made over the same days.');
        expect(page).toContain('A chip equipment model\'s, from format 20, are two. Each night it says whether to buy four stocks, and when it says to buy them, that\'s a buy call. Each score is set beside its own baseline, buying the four every night:');
        expect(page).toContain('| `call_gain` | the four\'s average gain after a buy call, as a share: `0.0098` is +0.98%. Higher is better | their average gain after every night, with a buy call or without one |');
        expect(page).toContain('| `call_wins` | the share of its buy calls that made money, the four averaged. Higher is better | the same share of every night, with a buy call or without one |');
        expect(text).toContain(STOCKS.map((stock) => `| ${stock.name} | \`${stock.id}\` |\n`).join(''));
        expect(page).toContain('Each call is scored on two holds, and from format 21 on three, each beside its own baseline:');
        expect(page).toContain('| `3d` | 3:40 PM 3 trading days later | 4 trading days after the night | | `5d` | 3:40 PM 5 trading days later | 6 trading days after the night | | `20d`, from format 21 | 3:40 PM 20 trading days later | 21 trading days after the night |');
        expect(page).toContain('It\'s one call, so the buy calls are the same on every hold. The 3-day hold is the main one: the listing\'s own scores are that hold\'s. A night with no buy call is scored too, for the baseline.');
        expect(page).toContain('Both scores take in every scored night since the model started, not just its latest 20, as buy calls can be few and far between.');
        expect(HOLDS.map((hold) => tradingDaysAfter(entry.started, SOLD[hold]))).toEqual(['2027-01-04', '2027-01-06', '2027-01-28']);
        expect(page).toContain('Its first night is Mon, Dec 28, 2026. Its first 3-day result comes in on Mon, Jan 4, 2027, its first 5-day result on Wed, Jan 6, and its first 20-day result, the call options\' with it, on Thu, Jan 28.');
    });

    it('says what the call options are: one on each of the four over the same 20 days, a second number beside the shares\', and not one of the model\'s scores (#395)', () => {
        expect(page).toContain('From format 21, each night is also scored on the 20-day hold with one call option on each of the four, in place of its shares. The stock is already above the option\'s strike, and the option has about two months left. It\'s bought and sold at the same times as the shares, and its gain is a share of what it cost: `-1` is all of it lost.');
        expect(page).toContain('This is a second number beside the shares\' 20-day result, not one of the model\'s scores, and the listing doesn\'t give it. The summary, the track record and the calls do, each below.');
        expect(keysOf(entry)).not.toContain('options');
    });

    it('says it never trains, so it has no new version and no go-live check, and that it is never taken down', () => {
        expect(page).toContain('A chip equipment model is a formula too: nothing in it is learned from data. It never trains or gets a new version, and it has no go-live check. A change to it would be a new model, with its own name.');
        expect(page).toContain('A home-values model is never taken down, and neither is a weather model, a refiner model, a chip equipment model or a VIX model.');
    });

    it('documents the chip equipment task, the first by id in the listing, and after Refiner moves on /model', () => {
        expect(task).toEqual({ id: 'chip-moves', name: 'Chip equipment moves', description: expect.any(String), scores: SCORES });
        expect(task.description).toMatch(/^When to buy four makers of chip equipment, Applied Materials, KLA, Lam Research and Teradyne: at the 9:40 AM ask on the next trading day, to sell at the 3:40 PM bid 3, 5 or 20 trading days later\./);
        expect(['weather-alerts', 'refiner-moves', 'home-values', task.id].sort()[0]).toBe('chip-moves');
        expect(page).toContain('The listing sorts tasks by `id`, so from format 12 Home values, `home-values`, comes first, or from format 20 second, after Chip equipment moves, below.');
        expect(page).toContain('From format 20, Chip equipment moves, `chip-moves`, comes first, and `/model` lists it after Refiner moves, before Home values. Its scores are `call_gain` and `call_wins`. From format 21 its `description` names all three holds, where format 20\'s says "3 or 5 trading days later":');
    });

    it('shows formula-chip-equipment\'s entry as the issue gives it: its own scores the 3-day hold\'s, each over every scored night, and its one version live since its first night', () => {
        const NONE = { loss: null, auc_up: null, auc_beats: null, acc_up: null };
        const { holds } = entry;

        expect(entry).toMatchObject({ task: 'chip-moves', type: 'formula', category: 'finance', started: '2026-12-28', retired: null, scored_days: 87, down: null, behind: [] });
        expect(entry.description).toBe('Formula that says when to buy four chip equipment stocks, to sell them 3, 5 or 20 trading days later');
        expect(entry.live).toEqual({ since: entry.started, went_live_on: '2026-12-29', kind: 'first' });
        expect(entry.attempts).toEqual({ total: 1, went_live: 1 });
        expect(holds).toEqual({
            '3d': { days: 87, score: { call_gain: 0.0098, call_wins: 0.6667 }, baseline: { call_gain: 0.005, call_wins: 0.6207 } },
            '5d': { days: 85, score: { call_gain: 0.0135, call_wins: 0.6111 }, baseline: { call_gain: 0.0073, call_wins: 0.5647 } },
            '20d': { days: 70, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } },
        });
        expect([entry.score, entry.baseline]).toEqual([{ ...NONE, ...holds['3d'].score }, { ...NONE, ...holds['3d'].baseline }]);

        //
        // each hold's days are the nights whose sell day has come, and each share
        // is of whole nights: the model's of those with a buy call, and the
        // baseline's of them all
        //
        HOLDS.forEach((hold) => {
            const nights = scoredNights(hold);
            const { days, score, baseline } = holds[hold];

            expect({ hold: hold, days: days, newest: nights[nights.length - 1] }).toEqual({ hold: hold, days: nights.length, newest: NEWEST[hold] });
            expect({ hold: hold, whole: [isShareOf(score.call_wins, CALL_NIGHTS[hold]), isShareOf(baseline.call_wins, days)] }).toEqual({ hold: hold, whole: [true, true] });
        });
        expect(listed).toContain('There is one, formula-chip-equipment, its `type` `formula` and its `category` `finance`.');
        expect(listed).toContain('- `scored_days` counts its nights with a 3-day result.');
        expect(listed).toContain('- `score` and `baseline` are its `3d` hold\'s: `call_gain` and `call_wins`, beside `loss`, `auc_up`, `auc_beats` and `acc_up`, which are always `null`. The model\'s are over every scored night with a buy call since it started, and the baseline\'s over every scored night.');
        expect(listed).toContain('- `holds` are `3d` and `5d`, and from format 21 `20d`. Each has `days`, how many nights have a result on it, and its own `score` and `baseline`, of `call_gain` and `call_wins` alone.');
        expect(listed).toContain('- `live.kind` is always `first`, as it never gets a new version. `live.since` is its first night, and `live.went_live_on` the day after. `live.days`, `live.fine_tune` and `live.held_out` are `null` or left out: it never trains, and has no go-live check.');
        expect(listed).toContain('- `down` is always `null`, and `behind` is always empty: it is never taken down.');
        expect(listed).toContain('Its 87 nights with a 3-day result run from Dec 28, 2026, its `started`, to May 3, 2027, the 85 with a 5-day result to Apr 29, and the 70 with a 20-day result to Apr 8. 18 nights had a buy call.');
        expect(listed).toContain('Over 3 days the four made money after 12 of those 18, 0.6667, and after 54 of all 87 nights, 0.6207. Over 5 days they did after 11 of the 18, 0.6111, and after 48 of all 85, 0.5647.');
        expect(listed).toContain('14 of the 18 have a 20-day result. Over 20 days the four made money after 11 of those 14, 0.7857, and after 47 of all 70, 0.6714.');
    });

    it('says what is null, and when: a hold before its first result, the model\'s scores until a night with a buy call has one, and the newest two nights on the 5-day hold and 17 on the 20-day hold', () => {
        expect(listed).toContain('- Before its first result, a hold is `{"days": 0, "score": null, "baseline": null}`. After that, until a night with a buy call has a result on it, its `score` is `{"call_gain": null, "call_wins": null}` while its `baseline` has numbers.');
        expect(listed).toContain('- The entry\'s own `score` and `baseline` go by the 3-day hold: both are `null` before its first result. After that, until a night with a buy call has one, `call_gain` and `call_wins` are `null` in `score` alone.');
        expect(summarized).toContain('- `averages` is there from the first night. Before a hold\'s first result, its counts are 0, and its scores and each stock\'s gains are `null`.');
        expect(summarized).toContain('- After that, until a night with a buy call has a result on it, `call_nights` and `trades` are 0, and the model\'s scores and each stock\'s `call_gain` are `null`. The baseline\'s scores and each stock\'s `gain` are numbers.');
        expect(summarized).toContain('- `options` goes the same way, by its own `days` and `call_nights`.');
        expect(summarized).toContain('- `trend` is empty before the first 3-day result. The numbers in its `score` are `null` until a night with a buy call has a result. Its `_5d` numbers are `null` on a night with no 5-day result yet, as the newest two are, and from format 21 its `_20d` numbers on a night with no 20-day result yet, as the newest 17 are.');
        expect(HOLDS.map((hold) => entry.scored_days - scoredNights(hold).length)).toEqual([0, 2, 17]);
        expect(page).toContain('From format 20, a chip equipment model averages every scored night since it started instead, so its summary\'s `average_days` is `null`. It is New until it has 20 nights with a 3-day result.');
    });

    it('shows its summary: its four stocks, the averages its entry has, each stock\'s averaging to them, and a trend whose newest two nights have no 5-day result yet, and newest three no 20-day one', () => {
        const { averages, trend } = summary;
        const [cut, ...newest] = trend;
        const [three, five, twenty] = HOLDS.map(scoredNights);

        expect(Object.keys(summary)).toEqual(['status', 'average_days', 'picks', 'averages', 'check', 'trend']);
        expect(summary.picks).toEqual(STOCKS);
        expect([averages.days, averages['3d_days'], averages['5d_days'], averages['20d_days']]).toEqual([three.length, three.length, five.length, twenty.length]);
        expect([averages.model, averages.baseline]).toEqual([averagesOf('score'), averagesOf('baseline')]);
        HOLDS.forEach((hold) => {
            const { days, call_nights: callNights, trades, picks } = averages.holds[hold];
            const { score, baseline } = entry.holds[hold];

            expect({ hold: hold, counts: [days, callNights, trades] }).toEqual({ hold: hold, counts: [entry.holds[hold].days, CALL_NIGHTS[hold], TRADES[hold]] });
            expect(Object.entries(picks).map(([id, pick]) => ({ id: id, name: pick.name }))).toEqual(STOCKS);
            expect(averageOf(Object.values(picks).map((pick) => pick.call_gain))).toBeCloseTo(score.call_gain, 4);
            expect(averageOf(Object.values(picks).map((pick) => pick.gain))).toBeCloseTo(baseline.call_gain, 4);
        });

        //
        // the newest three of its 60 nights. None of them had a buy call, so the
        // model's averages stay as they were, and the baseline's take in one more
        // night each time
        //
        expect(cut).toBe('...');
        expect(newest.map((each) => each.day)).toEqual(three.slice(-3));
        expect(three.slice(-60)[0]).toBe('2027-02-05');
        newest.forEach((each) => {
            const isIn = five.includes(each.day);
            const ofFive = (set) => SCORES.map((score) => set[`${score}_5d`]);
            const out = { call_gain_20d: null, call_wins_20d: null };

            expect({ day: each.day, score: each.score }).toEqual({ day: each.day, score: { ...averages.model, ...(isIn ? {} : { call_gain_5d: null, call_wins_5d: null }), ...out } });
            expect({ day: each.day, five: ofFive(each.baseline) }).toEqual({ day: each.day, five: isIn ? ofFive(averages.baseline) : [null, null] });
            expect(each.baseline).toMatchObject(out);
            expect({ day: each.day, whole: isShareOf(each.baseline.call_wins, three.indexOf(each.day) + 1) }).toEqual({ day: each.day, whole: true });
            expect({ day: each.day, plain: SCORES.map((score) => each.baseline[score]) }).toEqual({ day: each.day, plain: SCORES.map((score) => each.baseline[`${score}_3d`]) });
        });
        expect(newest.filter((each) => each.score.call_gain_5d === null).map((each) => each.day)).toEqual(['2027-04-30', '2027-05-03']);
        expect(newest[newest.length - 1].baseline).toMatchObject({ call_gain: averages.baseline.call_gain, call_wins: averages.baseline.call_wins });
    });

    it('shows what the call options made in its 20-day hold alone, over the same nights as the shares, and names each of their fields (#395)', () => {
        const { '20d': twenty, ...others } = summary.averages.holds;
        const { options } = twenty;

        expect(options).toEqual({
            days: 70,
            call_nights: 14,
            score: { call_gain: 0.1214, call_wins: 0.7857 },
            baseline: { call_gain: 0.0387, call_wins: 0.5571 },
            picks: {
                AMAT: { name: 'Applied Materials', call_gain: 0.1051, gain: 0.0302 },
                KLAC: { name: 'KLA', call_gain: 0.1629, gain: 0.0418 },
                LRCX: { name: 'Lam Research', call_gain: 0.0987, gain: 0.0455 },
                TER: { name: 'Teradyne', call_gain: 0.1189, gain: 0.0373 },
            },
        });
        expect(Object.values(others).some((hold) => 'options' in hold)).toBe(false);
        expect([options.days, options.call_nights]).toEqual([twenty.days, twenty.call_nights]);
        expect([isShareOf(options.score.call_wins, options.call_nights), isShareOf(options.baseline.call_wins, options.days)]).toEqual([true, true]);

        //
        // on every night with a buy call all four stocks had a call option, so the
        // stocks' averages come to the score. On other nights a stock now and then
        // had none, so theirs needn't come to the baseline
        //
        expect(averageOf(Object.values(options.picks).map((pick) => pick.call_gain))).toBeCloseTo(options.score.call_gain, 4);
        expect(summarized).toContain('| `options` | from format 21, in `20d` alone: what one call option on each stock made over the same 20 days, below |');
        expect(summarized).toContain('Everything but `options` is about the shares. In `options`, a gain is a share of what the call option cost, so `-1` is all of it lost:');
        expect(summarized).toContain('| `days` | how many nights have a result for the call options | | `call_nights` | how many of them had a buy call |');
        expect(summarized).toContain('| `score` | `call_gain`, the average gain of one call option on each of the four after a buy call, and `call_wins`, the share of those nights the four call options, averaged, made money | | `baseline` | the same two after every night with a result, with a buy call or without one |');
        expect(summarized).toContain('| `picks` | each stock\'s averages, keyed by its `id`: its `name`, `call_gain`, its call option\'s average gain after a buy call, and `gain`, its average gain after every night with a result |');
    });

    it('names each of its summary\'s fields, and says what a separate trade is, and that its averages and trend take in every scored night', () => {
        const { model, baseline, holds } = summary.averages;
        const { KLAC: kla } = holds['3d'].picks;
        const { options } = holds['20d'];
        const percent = (share) => `${(share * 100).toFixed(2)}%`;

        [...new Set(keysOf(summary))].filter((key) => !/_(3|5|20)d$/.test(key)).forEach((key) => {
            expect({ key: key, named: summarized.includes(`\`${key}\``) }).toEqual({ key: key, named: true });
        });
        expect(summarized).toContain('From format 20, a chip equipment model\'s summary counts nights too. It has the fields of the model\'s entry in the listing, and:');
        expect(summarized).toContain('| `status` | `new` until it has 20 nights with a 3-day result, then `live`, or `retired` for a retired model |');
        expect(summarized).toContain('| `average_days` | `null`: its averages take in every scored night since it started |');
        expect(summarized).toContain('| `averages` | `days` and `3d_days`, how many nights have a 3-day result, `5d_days`, how many have a 5-day one, and from format 21 `20d_days`, how many have a 20-day one;');
        expect(summarized).toContain('`call_gain` and `call_wins`, the 3-day hold\'s, and each again for every hold, ending `_3d`, `_5d` and from format 21 `_20d`; and `holds`, each hold\'s figures, keyed `3d`, `5d` and from format 21 `20d`, below |');
        expect(summarized).toContain('| `trend` | one entry per night with a 3-day result, up to the newest 60: `day`, the night, and `score` and `baseline`, the model\'s and the baseline\'s scores, named as in `averages`. Each is averaged from the first scored night to that one |');
        expect(summarized).toContain('| `trades` | how many separate trades those buy calls make: the next one counts once its buy day is after the last one\'s sell day |');
        expect(summarized).toContain('Nights next to each other share most of their days, so `trades` counts the separate trades.');
        expect(summarized).toContain('Its 18 nights with a buy call make 5 separate trades on the 3 and the 5-day hold, and the 14 of them with a 20-day result make 2 on that one.');
        expect(summarized).toContain(`On the 3-day hold, KLA made ${percent(kla.call_gain)} on average after a buy call, against ${percent(kla.gain)} after every night.`);
        expect(summarized).toContain(`On the 20-day hold, the four made ${percent(model.call_gain_20d)} on average after a buy call, against ${percent(baseline.call_gain_20d)} after every night, and one call option on each of them made ${percent(options.score.call_gain)}, against ${percent(options.baseline.call_gain)}.`);
    });

    it('documents its check, a test on past years: the issue\'s figures on each hold, beside buying the four every morning and the copies with their dates mixed up', () => {
        const { check } = summary;

        expect(check).toEqual({
            first: '2016-01-04',
            last: '2026-12-24',
            copies: 1000,
            holds: {
                '3d': {
                    trades: 294, gain: 0.008834, wins: 0.598639, baseline_trades: 2758, baseline_gain: 0.003363, baseline_wins: 0.548949, copies_as_good: 0.011,
                    years: ['...', { year: 2026, trades: 22, gain: 0.024995, wins: 0.772727, baseline_gain: 0.000746 }],
                },
                '5d': {
                    trades: 203, gain: 0.011253, wins: 0.600985, baseline_trades: 2756, baseline_gain: 0.006202, baseline_wins: 0.578737, copies_as_good: 0.062,
                    years: ['...', { year: 2026, trades: 15, gain: 0.011465, wins: 0.6, baseline_gain: 0.00276 }],
                },
                '20d': {
                    trades: 74, gain: 0.055474, wins: 0.662162, baseline_trades: 2741, baseline_gain: 0.027333, baseline_wins: 0.622036, copies_as_good: 0.002,
                    years: ['...', { year: 2026, trades: 5, gain: 0.15427, wins: 0.8, baseline_gain: 0.010049 }],
                },
            },
        });
        expect(HOLDS.map((hold) => Math.round(check.holds[hold].copies_as_good * check.copies))).toEqual([11, 62, 2]);
        expect(summarized).toContain('`check` is a test on past years, not the model\'s own calls:');
        expect(summarized).toContain('A copy is the same test with its dates mixed up, so whatever it makes is luck |');
        expect(summarized).toContain('| `copies_as_good` | the share of its copies that made as much: `0.011` is 11 of 1,000. The fewer, the better |');
        expect(summarized).toContain('On every hold the test is with the shares: there are no option prices from those years. Each hold also has `passes` and `recent`, which nothing on the site reads.');
        expect(summarized).toContain('In the test on past years, 11 of the 1,000 copies made as much on the 3-day hold, 62 on the 5-day hold and 2 on the 20-day hold.');
    });

    it('documents its history: one row, for its one version, live since its first night with the reason fixed_rule, which no page reads', () => {
        const { header, rows } = shownIn(history);

        expect(header).toEqual(['day', 'kind', 'went_live', 'reason', 'attempt']);
        expect(rows).toEqual([{ day: '2026-12-28', kind: 'first', went_live: 'true', reason: 'fixed_rule', attempt: '20261228_formula-chip-equipment' }]);
        expect(rows.map((row) => [row.day, row.kind])).toEqual([[entry.live.since, entry.live.kind]]);
        expect(rows).toHaveLength(entry.attempts.total);
        expect(flat(history)).toContain('From format 20, a chip equipment model\'s history has one row, its one version\'s, since it never trains. Its `day` is the model\'s first night, its `kind` `first`, its `went_live` `true` and its `reason` `fixed_rule`. Its scores are in the track record. No page of the site reads this history.');
        expect(page).toContain('or from format 20, `first`, a chip equipment model\'s one version, as from format 22 a VIX model\'s first is');
        expect(page).toContain('| `fixed_rule` | from format 20, a chip equipment model\'s, and from format 22, formula-vix\'s: its one version, a formula that never trains, went live with no go-live check |');
    });

    it('documents its track record: a row per night once its 3-day hold has sold, its own scores on a buy call alone, its 5-day columns filled in 2 trading days later, and its 20-day ones, the call options\' with them, 21 after the night', () => {
        const { header, rows } = shownIn(track);
        const [{ attempt }] = shownIn(history).rows;

        //
        // each of a night's results: the hold it comes in with, and its columns. The
        // call options' come in with the 20-day hold (#395)
        //
        const RESULTS = [...HOLDS.map((hold) => [hold, onHold([...SCORED, ...GAINS], hold)]), ['20d', [...OPTION_SCORED, ...OPTION_GAINS]]];

        expect(header).toEqual(TRACK);
        [
            'day', 'version', 'call', ...SCORED, ...HOLDS.map((hold) => `_${hold}`), ...HOLDS.map((hold) => `<stock>_gain_${hold}`),
            ...OPTION_SCORED, '<stock>_option_gain_20d', ...STOCKS.map((stock) => stock.id),
        ].forEach((column) => {
            expect({ column: column, named: track.includes(`\`${column}\``) }).toEqual({ column: column, named: true });
        });
        expect(rows.map((row) => [row.day, row.version, row.call])).toEqual([['2027-04-01', attempt, 'buy'], ['2027-04-07', attempt, ''], ['2027-04-29', attempt, ''], ['2027-05-03', attempt, '']]);

        //
        // two nights with a result on every hold, one whose 20-day hold hasn't sold
        // yet, and the newest, whose 5-day hold hasn't either
        //
        expect(rows.map((row) => HOLDS.filter((hold) => tradingDaysAfter(row.day, SOLD[hold]) > NEWEST_RUN))).toEqual([[], [], ['20d'], ['5d', '20d']]);
        rows.forEach((row) => {
            expect({ day: row.day, plain: SCORED.map((column) => row[column]) }).toEqual({ day: row.day, plain: SCORED.map((column) => row[`${column}_3d`]) });
            RESULTS.forEach(([hold, columns]) => {
                const cells = columns.map((column) => row[column]);
                const [count, gain, wins, baselineGain, baselineWins, ...gains] = cells;
                const given = gains.filter((cell) => cell !== '').map(Number);
                const at = { day: row.day, column: columns[0] };

                if (tradingDaysAfter(row.day, SOLD[hold]) > NEWEST_RUN) {
                    expect({ ...at, cells: cells }).toEqual({ ...at, cells: cells.map(() => '') });
                    return;
                }

                expect({ ...at, count: count }).toEqual({ ...at, count: String(given.length) });
                expect(averageOf(given)).toBeCloseTo(Number(baselineGain), 6);
                expect({ ...at, wins: baselineWins }).toEqual({ ...at, wins: Number(baselineGain) > 0 ? '1' : '0' });
                expect({ ...at, own: [gain, wins] }).toEqual({ ...at, own: row.call === 'buy' ? [baselineGain, baselineWins] : ['', ''] });
            });
        });

        //
        // all four stocks have a gain on every hold that's in. On Apr 7 Teradyne had
        // no call option, so three do there
        //
        expect(rows.map((row) => [...onHolds(['stocks']), 'options_20d'].map((column) => row[column]))).toEqual([['4', '4', '4', '4'], ['4', '4', '4', '3'], ['4', '4', '', ''], ['4', '', '', '']]);
        expect(rows[1].TER_option_gain_20d).toBe('');
        expect(flat(track)).toContain('From format 20, a chip equipment model\'s track record has a row per night, oldest first, with a buy call or without one. A night\'s row is written by the run on its 3-day sell day, 4 trading days after the night, and its `_5d` cells fill in 2 trading days later.');
        expect(flat(track)).toContain('Both are empty on a night without a buy call |');
        expect(flat(track)).toContain('The plain ones repeat the 3-day hold\'s |');
        expect(flat(track)).toContain('From format 21, each row ends with 18 more, its `_20d` cells: nine for the shares, then nine for the call options. They fill in 21 trading days after the night.');
        expect(flat(track)).toContain('| `options_20d` | from format 21, how many of the four call options have a gain. One without is left out of the average |');
        expect(flat(track)).toContain('| from format 21, what each stock\'s call option made: `-1` is all of its cost lost. Empty where it has no gain, as for a stock with no call option that night |');
        expect(flat(track)).toContain('A night\'s `_5d` cells are empty until its 5-day result is in, as the newest two rows\' are, and its `_20d` cells until its 20-day result is, as the newest 17 rows\' are. A night with no gain for any of the four keeps its row, with no scores, and isn\'t counted. Now and then the model says nothing for a night, which then has no row here or in its calls, below.');
    });

    it('documents its calls for signed-in readers: no Ticker, a row per night, the newest first, each hold\'s sell day, and its results empty until then', () => {
        const { header, rows } = shownIn(calls);
        const recorded = shownIn(track).rows;
        const named = CALLS.filter((column) => !TERMS.some((term) => column.endsWith(`_option_${term}`)));

        expect(calls).toMatch(/^### A chip equipment model's calls\n/);

        //
        // the four last asking prices go only to an admin (#395), so the example is
        // what everyone else gets
        //
        expect(header).toEqual(CALLS.filter((column) => !column.endsWith('_last_ask')));
        [...named, ...TERMS.map((term) => `<stock>_option_${term}`)].forEach((column) => {
            expect({ column: column, named: calls.includes(`\`${column}\``) }).toEqual({ column: column, named: true });
        });
        expect(rows.map((row) => [row.day, row.call])).toEqual([['2027-05-07', 'buy'], ['2027-05-03', ''], ['2027-04-29', ''], ['2027-04-07', '']]);

        //
        // each night's days by the calendar, and what the four made on it, as its
        // track record's row has it, with `won` spelled out
        //
        rows.forEach((row) => {
            const scored = recorded.find((each) => each.day === row.day);

            expect({ day: row.day, days: [row.buy_on, ...HOLDS.map((hold) => row[`sell_on_${hold}`])] }).toEqual({ day: row.day, days: [1, ...Object.values(SOLD)].map((count) => tradingDaysAfter(row.day, count)) });
            HOLDS.forEach((hold) => {
                const cells = [...GAINS, 'gain', 'won'].map((column) => row[`${column}_${hold}`]);
                const made = row[`sell_on_${hold}`] > NEWEST_RUN
                    ? cells.map(() => '')
                    : [...GAINS.map((column) => scored[`${column}_${hold}`]), scored[`baseline_call_gain_${hold}`], String(scored[`baseline_call_wins_${hold}`] === '1')];

                expect({ day: row.day, hold: hold, cells: cells }).toEqual({ day: row.day, hold: hold, cells: made });
            });
        });
        expect(calls).not.toContain('| Status |');
        expect(flat(calls)).toContain('From format 20, the same request answers a chip equipment model\'s calls, with no `Ticker`, as for a refiner model: `Model=formula-chip-equipment&Report=picks`.');
        expect(flat(calls)).toContain('A CSV string with a header row, of its newest 60 nights, a row per night, the newest first. Now and then the model says nothing for a night, which then has no row here or in the track record.');
        expect(flat(calls)).toContain('Each row is one night\'s call on the four stocks, the same call for every hold:');
        expect(flat(calls)).toContain('A night without a buy call has its days and its gains too, and from format 21 its call options, for the baseline. A hold\'s six columns are empty until the night is scored on it, on that hold\'s sell day, so the newest nights\' are always empty. What the call options made comes in on the 20-day hold\'s sell day.');
        expect(flat(calls)).toContain('They are the model\'s guesses, not trading advice.');
        expect(page).toContain('From format 20, so are a chip equipment model\'s, and from format 22, a VIX model\'s.');
        expect(answers).toMatch(/\| 404 \| .*; a chip equipment model or a VIX model before its first call; .*\|/);
    });

    it('documents each stock\'s call option in its calls: its strike and expiration, empty for a stock with none that night, its last asking price for an admin alone, and what it made (#395)', () => {
        const { rows } = shownIn(calls);
        const recorded = shownIn(track).rows;

        //
        // each night's three or four, a stock's cells all there or all empty, and
        // what they made as the night's track record's row has it, with `won`
        // spelled out
        //
        expect(rows.map((row) => STOCKS.filter(({ id }) => row[`${id}_option_strike`] === '').map(({ id }) => id))).toEqual([['TER'], [], [], ['TER']]);
        rows.forEach((row) => {
            const scored = recorded.find((each) => each.day === row.day);
            const made = [...OPTION_GAINS, 'option_gain_20d', 'option_won_20d'].map((column) => row[column]);

            STOCKS.forEach(({ id }) => {
                const [strike, expiry] = [row[`${id}_option_strike`], row[`${id}_option_expiry`]];

                expect({ day: row.day, id: id, whole: strike === '' ? expiry === '' : Number(strike) > 0 && expiry > row.sell_on_20d }).toEqual({ day: row.day, id: id, whole: true });
            });
            expect({ day: row.day, made: made }).toEqual({
                day: row.day,
                made: row.sell_on_20d > NEWEST_RUN
                    ? made.map(() => '')
                    : [...OPTION_GAINS.map((column) => scored[column]), scored.baseline_option_gain_20d, String(scored.baseline_option_wins_20d === '1')],
            });
        });
        expect(rows[0]).toMatchObject({ sell_on_20d: '2027-06-08', AMAT_option_strike: '310', KLAC_option_strike: '145', LRCX_option_strike: '190', AMAT_option_expiry: '2027-07-16' });
        expect(flat(calls)).toContain('| each stock\'s call option that night: its strike, in dollars, the day it expires, and the night\'s last asking price, in dollars a share, sent only to an admin. One call option is for 100 shares, so at `58.2` it costs $5,820. A stock\'s three cells stand together, and are empty when it has no call option that night |');
        expect(flat(calls)).toContain('| what each call option made, bought and sold at the same times as the shares, as a share of what it cost: `-1` is all of it lost |');
        expect(flat(calls)).toContain('For everyone but an admin, the four `<stock>_option_last_ask` columns are left out, headings and all, not sent empty, so a script should read columns by name, not by position.');
    });

    it('says how the pages read it: its row and its page its summary and track record, neither its history, its newest call for signed-in readers, and no bell', () => {
        expect(application).toContain('A home-values model\'s predictions, an option-pairs model\'s pairs, a weather model\'s predictions for each state and a refiner model\'s calls are the same request, with no `Ticker`. So are a chip equipment model\'s calls, and a VIX model\'s.');
        expect(application).toContain('From format 20 it reads a chip equipment model\'s too, and works out its averages over every scored night, and from format 22 a VIX model\'s.');
        expect(application).toContain('From format 20, Chip equipment moves is a list of its own, after Refiner moves and before Home values. The list and the page offer both scores, `call_gain` first, and the holds the listing gives the model: 3 days first, then 5 days, then, from format 21, 20 days. On the list, 5 and 20 days can\'t be picked until each has a result. On the page they can.');
        expect(application).toContain('A chip equipment model\'s row and page give the picked score on the picked hold beside its baseline, from the listing\'s `holds`. Both read its summary and its track record, and neither reads its history.');
        expect(application).toContain('It is New until it has 20 nights with a 3-day result, "New \u00b7 day 5 of 20". Before a hold\'s first result, its row and page say when that comes in: 4 trading days after its first night, its `started`, for the 3-day hold, 6 for the 5-day hold and 21 for the 20-day hold.');
        expect(application).toContain('Its newest call, on its page, is for signed-in readers. A signed-out reader sees a line asking them to sign in, and no request is made. Its page also names the call\'s night, its buy day and each hold\'s sell day, from its `buy_on`, `sell_on_3d`, `sell_on_5d` and `sell_on_20d`, or from the calendar of trading days where there are no calls to read.');
        expect(application).toContain('It has no bell, as a formula has none. It can\'t be compared while no other model has its task.');
        expect(page).toContain('`history` for every model\'s page but a chip equipment model\'s and a VIX model\'s;');
        expect(page).toContain('A chip equipment model\'s are worked out over every row so far, whatever `average_days` says: the model\'s over those with a buy call, the baseline\'s over them all, and each hold\'s over those with its result in. Its row\'s trend line is its summary\'s `trend` too.');
    });

    it('shows the same data as the OpenAPI document\'s format 21 examples: the task, the entry, the summary but for the years and nights cut here, and the track record\'s rows (#395)', () => {
        const { examples } = documentOf('model').paths['/model'].get.responses['200'].content['application/json'];
        const documented = examples['chip-summary-20d'].value.report;
        const { check, trend, ...rest } = summary;
        const [, csv] = /```\n([^`]*)```/.exec(track);

        expect(examples['list-format-21'].value.report).toMatchObject({ tasks: [task], models: [entry] });
        Object.entries(rest).forEach(([key, value]) => expect({ key, value: documented[key] }).toEqual({ key, value }));

        //
        // `trend` and each hold's `years` start with '...' where the page cuts them
        //
        expect(documented.trend.slice(-3)).toEqual(trend.slice(1));
        expect({ ...check, holds: Object.fromEntries(HOLDS.map((hold) => [hold, { ...check.holds[hold], years: check.holds[hold].years.slice(1) }])) }).toEqual(documented.check);
        expect(examples['chip-track-record-20d'].value.report.split('\n')).toEqual(expect.arrayContaining(csv.trim().split('\n')));
    });

    it('says where its page shows the call options: under a buy call, on a card on 20 days, and in the track record\'s table, each left out where there are none (#395)', () => {
        expect(application).toContain('From format 21, its page shows the call options in three places. Under a buy call, a signed-in reader sees all four stocks, in the order of the summary\'s `picks`, each with its call option\'s strike and expiration, from the calls, or that it has none that night.');
        expect(application).toContain('An admin also sees what each one costs, from `<stock>_option_last_ask`. The list is left out on a night when none of the four has one.');
        expect(application).toContain('On 20 days, a card gives the averages in the summary\'s `options`. The track record\'s table has a column of `baseline_option_gain_20d`. Each is left out where its report has no call options, and all three where the listing gives no `20d`.');
    });
});

//
// model.md's VIX moves models (#398), from format 22: the task, the type trees, their
// score and holds, formula-vix's entry and summary, a row of each kind of history,
// both models' track records with how to read their empty cells, and trees-vix's
// calls, and how the pages read them. All of it is the issue's, and the same as the
// OpenAPI document's examples
//
describe('model.md, format 22: the VIX models\' entry, summary, history, track record and calls (#398)', () => {
    const text = fs.readFileSync(path.join(OPENAPI, '..', 'model.md'), 'utf8');
    const flat = (value) => value.replace(/\s+/g, ' ');
    const page = flat(text);
    const { examples } = documentOf('model').paths['/model'].get.responses['200'].content['application/json'];

    //
    // the page from `from` up to the next `to` after it
    //
    function sectionOf(from, to) {
        const start = text.indexOf(from);

        return text.slice(start, text.indexOf(to, start));
    }

    //
    // the JSON the page shows in the ```json block that starts with `start`
    //
    function shownJson(start) {
        const from = text.indexOf(`\`\`\`json\n${start}`) + '```json\n'.length;

        return JSON.parse(text.slice(from, text.indexOf('```', from)));
    }

    //
    // the lines of each ``` block of `section`
    //
    function blocksOf(section) {
        return [...section.matchAll(/```\n([^`]*)```/g)].map(([, csv]) => csv.trim().split('\n'));
    }

    const scored = flat(sectionOf('A VIX model\'s, from format 22, is `acc_up` alone', 'A stock model\'s `loss` is not a single log loss.'));
    const listed = sectionOf('From format 22, a **VIX model**\'s entry', '**`format_version`** is a whole number');
    const summarized = sectionOf('From format 22, a VIX model\'s summary', '## Response: a history');
    const history = sectionOf('From format 22, a VIX model\'s history', '## Response: a track record');
    const track = sectionOf('From format 22, a VIX model\'s track record', 'The pages work out each day\'s average themselves');
    const calls = sectionOf('### A VIX model\'s calls', '### Answers');
    const answers = sectionOf('### Answers', '## Errors');
    const application = flat(sectionOf('- From format 22, VIX moves is a list of its own', '## Try it'));
    const entry = shownJson('{"name": "formula-vix"');
    const summary = shownJson('{"status": "live", "average_days": null,\n "averages": {"days": 81');

    it('documents the VIX task, sorted by id between refiner-moves and weather-alerts, and the type trees, last', () => {
        const { tasks, types } = examples['list-format-22'].value.report;

        expect([shownJson('{"id": "vix-moves"')]).toEqual(tasks);
        expect(page).toContain('From format 22, VIX moves, `vix-moves`, comes between Refiner moves, `refiner-moves`, and the weather task, `weather-alerts`, and `/model` lists it after Chip equipment moves, before Home values. Its one score is `acc_up`:');
        expect(page).toContain('| 22 | the VIX task, `vix-moves`: its models\' entries, with the score `acc_up` and the holds `5d` and `20d`, and their summary, with its `averages.holds` and `check`;');
        expect(page).toContain('Also the type `trees` | | 23 |');
        expect(page).toContain('| 23 | trees-vix\'s and mlp-vix\'s expected move: `size_5d`, `moved_5d`, `size_20d` and `moved_20d` in their calls, and `size_miss` and `usual_size_miss` in their summary\'s `averages.holds` | It goes up with any change to the reports\' keys or columns');
        expect(types.map(({ id, name }) => page.includes(`{"id": "${id}", "name": "${name}"}`))).toEqual([true, true, true]);
    });

    it('says what each model calls, its one score, the baseline\'s, and when each hold\'s result comes in, counted from the night itself', () => {
        expect(page).toContain('From format 22, a VIX model says, after each trading day, whether the VIX will close higher 5 and 20 trading days later than it closed that day. Nothing is bought or sold.');
        expect(scored).toContain('the share of its calls that were right. Higher is better. Its baseline is one simple guess, the same for all three models, scored on the same nights.');
        expect(scored).toContain('| trees-vix, mlp-vix | up or down every night, each with its chance that the VIX closes higher |');
        expect(scored).toContain('| formula-vix | up on some nights, about 29 a year on past years, and no call on the others. It never says down, and gives no chance |');
        expect(scored).toContain('| `5d` | whether the VIX closes higher 5 trading days later than it closed that day | 5 trading days after the night |');
        expect(scored).toContain('| `20d` | the same, 20 trading days later | 20 trading days after the night |');
        expect(scored).toContain('A night the VIX closes exactly where it was doesn\'t count, nor does a night without a call. The models\' first night is Mon, Jan 4, 2027. Its 5-day result comes in on Mon, Jan 11, and its 20-day result on Tue, Feb 2.');
    });

    it('says trees-vix and mlp-vix are built again each month and always go live, formula-vix never trains, and none is ever taken down', () => {
        expect(page).toContain('Two of the three VIX models, trees-vix and mlp-vix, are built from scratch on the first night of each month instead, and the new version always goes live, with no test. The third, formula-vix, is a formula, and never trains.');
        expect(page).toContain('From format 22, a VIX model averages every scored night too, and is New until it has 20 nights with a 5-day result, with a call or without one.');
        expect(flat(listed)).toContain('- `down` is always `null`, and `behind` is always empty: it is never taken down.');
    });

    it('shows formula-vix\'s entry as the issue gives it, as the OpenAPI listing does, and what is null before a first result and before a first call', () => {
        const documented = examples['list-format-22'].value.report.models.find((each) => each.name === 'formula-vix');

        expect(entry).toMatchObject(VIX_ENTRY);
        expect(documented).toMatchObject(entry);
        expect(flat(listed)).toContain('Before its first result, a hold is `{"days": 0, "score": null, "baseline": null}`. After that, until a call of its own has a result, its `score` and its `baseline` are both `{"acc_up": null}`.');
        expect(flat(listed)).toContain('`live.held_out` is `null` for all three: there\'s no go-live check.');

        //
        // the words under it: 6 and 5 of its 9 calls right, and 5 and 4 of its 7
        //
        expect(flat(listed)).toContain('It was right on 6 of those 9, 0.6667, and the baseline on 5, 0.5556. On 20 days, 7 of the 67 did. It was right on 5 of those 7, 0.7143, and the baseline on 4, 0.5714.');
        [[6, 9, entry.score], [5, 9, entry.baseline], [5, 7, entry.holds['20d'].score], [4, 7, entry.holds['20d'].baseline]].forEach(([right, of, { acc_up: share }]) => {
            expect(Number((right / of).toFixed(4))).toBe(share);
        });
    });

    it('shows formula-vix\'s summary as the issue gives it, as the OpenAPI example does but for the years and nights cut here', () => {
        const documented = examples['vix-summary'].value.report;
        const { check, trend, ...rest } = summary;
        const holds = Object.fromEntries(Object.entries(check.holds).map(([hold, { years, ...held }]) => [hold, { ...held, years: years.slice(1) }]));

        expect({ ...rest, check: { ...check, holds } }).toEqual(VIX_SUMMARY);
        Object.entries(rest).forEach(([key, value]) => expect({ key, value: documented[key] }).toEqual({ key, value }));
        expect(documented.check).toEqual({ ...check, holds });
        expect(trend.slice(1)).toEqual([VIX_TREND]);
        expect(documented.trend.slice(-1)).toEqual(trend.slice(1));
        expect(documented.trend[0].day).toBe('2027-02-03');
        expect(documented.trend.filter((each) => each.score.acc_up_20d === null)).toHaveLength(14);
        expect(flat(summarized)).toContain('Its `acc_up_20d` is `null` on a night with no 20-day result yet, as on the newest 14 below.');
        expect(flat(summarized)).toContain('`check` is a test on past years, not the model\'s own calls:');
        expect(flat(summarized)).toContain('For trees-vix and mlp-vix, each month of the test was called by a version that had learned only from the months before it.');
    });

    it('documents its history: a row per version, each live with no test, formula-vix\'s one, and no page that reads it', () => {
        const [[header, trees], [formula]] = blocksOf(history);

        expect(header).toBe(VIX_HISTORY);
        expect(examples['vix-history'].value.report.split('\n')).toEqual(expect.arrayContaining([header, trees]));
        expect(csvRowsOf(`${header}\n${formula}`)).toEqual([expect.objectContaining({ day: entry.live.since, kind: 'first', went_live: 'true', reason: 'fixed_rule', fitting_days: '', training_seconds: '' })]);
        expect(flat(history)).toContain('formula-vix never trains, so it has one row.');
        expect(flat(history)).toContain('It has no scores: they\'re in the track record. No page of the site reads this history.');
    });

    it('shows both kinds of track record as the issue gives them, and how to read a hold\'s empty cells', () => {
        const [trees, formula] = blocksOf(track);
        const rows = csvRowsOf(trees.concat(formula).join('\n'));

        expect(trees).toEqual([VIX_TRACK, ...VIX_ROWS['trees-vix']]);
        expect(formula).toEqual(VIX_ROWS['formula-vix']);
        expect(rows.map((row) => [vixReading(row, '5d'), vixReading(row, '20d')])).toEqual([
            ['right or wrong', 'right or wrong'],
            ['exactly where it was', 'not in yet'],
            ['right or wrong', 'not in yet'],
            ['no call', 'no call'],
            ['right or wrong', 'not in yet'],
        ]);
        [
            '| empty | empty | empty | not in yet |',
            '| there | empty | empty | no call that night |',
            '| there | there | empty | the VIX closed exactly where it was, so the night doesn\'t count |',
            '| there | there | `1` or `0` | right or wrong |',
        ].forEach((line) => expect(track.split('\n')).toContain(line));
        expect(flat(track)).toContain('`baseline_acc_up_5d` is there only where `acc_up_5d` is.');
        expect(page).toContain('A VIX model\'s are worked out over every row so far as well, each hold\'s over those with its `acc_up`, the baseline\'s over the same ones, and its row\'s trend line is its summary\'s `trend`.');
    });

    it('documents its calls for signed-in readers: no Ticker, a row per night, the newest first, a chance that is always of closing higher, and results empty until a hold ends', () => {
        const [lines] = blocksOf(calls);
        const rows = csvRowsOf(lines.join('\n'));
        const tracked = csvRowsOf(examples['vix-track-record'].value.report);

        expect(lines).toEqual([
            'day,close,ends_on_5d,call_5d,chance_5d,close_5d,right_5d,ends_on_20d,call_20d,chance_20d,close_20d,right_20d',
            '2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,',
            '2027-04-30,15.90,2027-05-07,down,0.472,16.20,false,2027-05-28,up,0.551,,',
            '2027-04-09,17.42,2027-04-16,down,0.398,16.80,true,2027-05-07,down,0.412,16.20,true',
        ]);

        //
        // the same calls and results as the track record's, where a night is in both
        //
        rows.slice(1).forEach((row) => {
            const same = tracked.find((each) => each.day === row.day);

            expect([row.close, row.call_5d, row.close_5d, { true: '1', false: '0' }[row.right_5d]]).toEqual([same.close, same.call_5d, same.close_5d, same.acc_up_5d]);
        });
        rows.forEach((row) => ['5d', '20d'].forEach((hold) => {
            expect({ day: row.day, hold, call: row[`call_${hold}`] }).toEqual({ day: row.day, hold, call: Number(row[`chance_${hold}`]) > 0.5 ? 'up' : 'down' });
        }));
        expect(flat(calls)).toContain('with no `Ticker`, as for a chip equipment model: `Model=trees-vix&Report=picks`.');
        expect(flat(calls)).toContain('- `chance_5d`, its chance that the VIX closes higher, even on a night it says down: `0.472` is 47.2%;');
        expect(flat(calls)).toContain('A night without a call has no `call`, `chance` or `right`, but has its days, and its closes once they\'re in. formula-vix never has a `chance`.');
        expect(flat(calls)).toContain('They are the model\'s guesses, not trading advice.');
        expect(answers).toMatch(/\| 404 \| .* or a VIX model before its first call; .*\|/);
        expect(page).toContain('A chip equipment model\'s own page shows its newest call, and a VIX model\'s its newest night\'s.');
    });

    it('says how the pages read it: its summary and track record, not its history, a comparison on the nights every model in it made a call, and no bell', () => {
        expect(application).toContain('after Chip equipment moves and before Home values, its rows in the listing\'s order, not best first: each model\'s score is over its own calls.');
        expect(application).toContain('On the list, 20 days can\'t be picked until it has a result. On a model\'s page it can.');
        expect(application).toContain('Both read its summary and its track record, and neither reads its history.');
        expect(application).toContain('formula-vix\'s count, "9 calls in 81 nights", is `call_nights` and `days`, in `averages.holds`.');
        expect(application).toContain('A comparison of VIX models counts only the nights when every model in it made a call that has a result on the hold, worked out from their track records.');
        expect(application).toContain('"On past years", under the chart, is from each summary\'s `check`: `shared` where formula-vix is one of them, and every night where it isn\'t.');
        expect(application).toContain('A signed-out reader sees a line asking them to sign in, and no request is made.');
        expect(application).toContain('It has no bell: a bell says a new version was ahead of the one before it, and that isn\'t measured here.');
        expect(page).toContain('`loadCallPicks`, `loadChipPicks` and `loadVixPicks`, in');
    });

    it('never says what a VIX model reads or how it decides', () => {
        const said = [scored, listed, summarized, track, calls].map(flat);

        said.forEach((section) => {
            expect(section.length).toBeGreaterThan(500);
            expect(section).not.toMatch(VIX_SAYS_HOW);
        });
    });
});

//
// the guide's VIX models (#398): what they call, how they're graded, when they're
// retrained, how they're compared, and the lines on every model, three of which are
// now theirs too
//
describe('guide/models.md: the VIX models, and the lines on every model (#398)', () => {
    const guide = fs.readFileSync(path.join(OPENAPI, '..', '..', 'guide', 'models.md'), 'utf8');
    const page = guide.replace(/\s+/g, ' ');
    const words = guide.slice(guide.indexOf('## The VIX models'), guide.indexOf('## The home values model')).replace(/\s+/g, ' ');

    it('comes right after the chip equipment model, and before the home values model', () => {
        const headings = guide.match(/^## .+$/gm);
        const at = headings.indexOf('## The VIX models');

        expect(headings.slice(at - 1, at + 2)).toEqual(['## The chip equipment model', '## The VIX models', '## The home values model']);
    });

    it('says what the VIX is and what each model calls, and that formula-vix makes no call on most nights', () => {
        expect(words).toContain('The VIX measures how much the S&P 500 is expected to move, up or down, over the next 30 days. After each trading day, three models each say whether the VIX will close higher 5 and 20 trading days later than it closed that day:');
        expect(words).toContain('- **trees-vix** and **mlp-vix** say up or down every night, each with its chance that the VIX closes higher.');
        expect(words).toContain('- **formula-vix** says up on some nights, about 29 a year on past years, and makes no call on the others. It never says down, and it gives no chance.');
    });

    it('says how a call is graded: the share right over every scored night, beside one simple guess, on the night each hold ends', () => {
        expect(words).toContain('**Their score,** up/down accuracy: the share of a model\'s calls that were right, over every scored night since it started, not just the last 20. Higher is better. A night the VIX closes exactly where it was doesn\'t count, nor does a night without a call.');
        expect(words).toContain('one simple guess, the same for all three models, scored on the same nights.');
        expect(words).toContain('on the night the hold ends. For the models\' first night, Monday, Jan 4, 2027, that\'s Monday, Jan 11, and Tuesday, Feb 2.');
        expect(words).toContain('So a comparison on /model counts only the nights when every model in it made a call.');
    });

    it('says when they\'re retrained, that none is ever taken down or has an alarm, that "Before it started" is a test, and that their calls aren\'t advice', () => {
        expect(words).toContain('trees-vix and mlp-vix are built from scratch on the first night of each month, and the new version always goes live. formula-vix is a formula, so nothing in it is learned from data, and it never trains. None of the three is ever taken down, and none has an alarm.');
        expect(words).toContain('this part of each model\'s page is a test on past years, 1996 to 2026, not the model\'s own calls.');
        expect(words).toContain('On 20 days, only about 12 results a year don\'t overlap, so it takes years to tell a good model from a lucky one.');
        expect(words).toContain('They\'re the model\'s guesses, not trading advice.');
        expect(words).not.toMatch(VIX_SAYS_HOW);
    });

    it('keeps the lines on every model true of them: six types, a version a month or none, never taken down, and New until 20 nights have a 5-day result', () => {
        expect(page).toContain('Each model is one of six types: a graph neural network, a recurrent neural network, a linear regression, a formula, an MLP, which is a plain neural network, or boosted trees.');
        expect(page).toContain('the two [refiner models](#the-refiner-models) and two of the [VIX models](#the-vix-models) one a month, and three formulas,');
        expect(page).toContain('**The VIX models\' monthly versions:** trees-vix and mlp-vix each get one, built from scratch on the first night of each month. It always goes live, with no test to pass. formula-vix never gets a new version.');
        expect(page).toContain('Nor are linear-flood-alerts, the two refiner models, formula-chip-equipment and the three VIX models.');
        expect(page).toContain('Each VIX model is New until it has 20 nights with a 5-day result, with a call or without one.');
    });
});
