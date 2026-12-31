/**
 * model-report.test.js: the model api's web-worker (#243).
 *
 * It reads the listing of models and a model's two csv reports, and works out
 * each day's averages of a track record, over the listing's `average_days`
 * (#293). From format 12 it reads a home-values model's reports by month, and
 * its picks, whose csv quotes any cell that holds a comma (#350). The holds of
 * 5-minute moves are minutes, and tables-gnn-prices' reports have the columns of
 * scores it will never have, empty (#361). From format 13 the listing names the
 * types of model, and the pairs models have holds of 20 and 30 trading days, a
 * formula's go-live checks, and a file of the night's pairs (#365). From format
 * 14 it names the categories of model, and a weather model counts weeks: it
 * reads the model's summary, its track record has a row per week, beside two
 * simple guesses and, once the api has it, NOAA's outlook, and its file of
 * predictions a row per state (#370). From format 15 the summary sets NOAA's
 * outlook's average beside the model's over the same weeks, and the file has a
 * row per state for each of the newest weeks predicted, with the state's
 * alerts that week and NOAA's count and risk (#370). From format 16 the listing
 * has the refiner models, which call Valero and five refiners up or down over
 * 20 trading days: their one hold, and how a refiner model's live version did
 * on its validation days; a summary that names their picks, with each pick's
 * averages; a history of monthly attempts that count their days; a track
 * record with each pick's call on each night; and a file of their calls
 * (#376). From format 17 they give their loss and up/down AUC beside their
 * accuracy, each night's AUC already pooled over the nights an average takes
 * in, so it is never averaged again (#376). From format 19 a live version has
 * the date it went live beside the day it was built from (#384). A file of picks
 * or of pairs that leaves the prices out reads as having none (#378).
 *
 * From format 20 the listing has the chip equipment model, which says each night
 * whether to buy four stocks, on two holds, 3 and 5 trading days (#393): its
 * entry and its summary before its first result, before a buy call has one, and
 * after, on each hold; a track record whose averages take in every scored night
 * so far, with nights of no buy call, of no 5-day result yet and of none of the
 * four's gains, and with a trading day it has no row for; and a file of its
 * calls. From format 21 it has a third hold, 20 trading days, and beside that
 * hold's result, what one call option on each of the four made over the same
 * days (#395). Its entry, its summary, its track record and its calls are read
 * with that hold and without it, and all but its entry with the call options and
 * without them. A stock with no call option on a night has none, not one of $0.
 *
 * From format 22 the listing has the VIX models, which say each night whether the
 * VIX will close higher 5 and 20 trading days later than it closed that day (#398):
 * their entries, their summaries, with a test of each on past years, a track record
 * with each night's calls and where the VIX closed, and a file of their calls. One of
 * them makes no call on most nights, so a night can have a result and no score, and
 * its averages are carried over it. A night the VIX closed exactly where it was
 * counts for no call either.
 *
 * Most of the cases below drive the imported function in this process, the way
 * the stream workers' tests do: it assigns self.onmessage, and the handler is
 * handed a synthetic event.
 *
 * The last block runs it as the bundle does. A worker is built from the
 * function's TEXT -- see web-worker.js -- so anything it reaches for outside
 * itself, a helper babel adds included, is not there when it runs. That block
 * builds the file with the project's own babel config, takes the function's
 * text, and runs it with nothing in scope but the language's built-ins, `self`
 * and `console` -- see test-support/built-worker.js. Under coverage the
 * imported copy carries istanbul's counters, which is why the built one is
 * transformed from the file rather than imported.
 */

import path from 'path';
import modelReport from '../../import/worker/model/report.js';
import { builtText, runBuilt } from '../../test-support/built-worker.js';
import {
    CHIP_MODEL,
    CHIP_TASK,
    CHIP_TASK_21,
    FORMULA_VIX,
    MLP_VIX,
    TREES_TYPE,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    chipEntry,
    chipPicksCsv,
    chipSummaryReport,
    chipTrackCsv,
    pricesHistoryOf,
    vixEntry,
    vixPicksCsv,
    vixSummaryReport,
    vixTrackCsv,
    weekdays as weekdaysFrom,
} from '../../test-support/model-fixtures.js';

const SOURCE = path.join(__dirname, '../../import/worker/model/report.js');

//
// what the worker posts for one message, run in this process
//
function run(data) {
    const posted = [];
    const realPostMessage = self.postMessage;

    self.postMessage = (answer) => posted.push(answer);

    try {
        modelReport();
        self.onmessage({ data: data });
    } finally {
        self.postMessage = realPostMessage;
        self.onmessage = null;
    }

    return posted[0];
}

const SCORES = ['loss', 'auc_up', 'auc_beats', 'acc_up'];

//
// the three scores loss adds up (#265), and how a set of scores reads where it
// does not give them: the listing, and a report written before them
//
const PARTS = ['up_log_loss', 'beats_log_loss', 'move_pinball'];
const NO_PARTS = { up_log_loss: null, beats_log_loss: null, move_pinball: null };

//
// a csv from a header and its rows
//
function csv(header, rows) {
    return [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

const TRACK_HEADER = ['day', ...SCORES, ...SCORES.map((score) => `baseline_${score}`)];

//
// a track record row whose loss is `loss`, the other scores fixed, and the
// baseline's loss `base`
//
function trackRow(day, loss, base = 1.7) {
    return [day, loss, 0.55, 0.52, 0.53, base, 0.5, 0.5, 0.5];
}

//
// how many days a row's average of loss takes in on each hold its record has
// (#363), by the hold's key: { '1d': 20, '5d': 3 }
//
function heldCounts(row) {
    return Object.fromEntries(Object.entries(row.average_counts)
        .filter(([name]) => name.startsWith('loss_'))
        .map(([name, count]) => [name.slice('loss_'.length), count]));
}

function listingOf(models, tasks = [{ id: 'direction', name: 'Next-day direction', description: 'Up or down' }]) {
    return { tasks: tasks, models: models };
}

function entry(overrides = {}) {
    return {
        name: 'pt-gnn',
        task: 'direction',
        description: 'A graph model',
        started: '2026-09-01',
        retired: null,
        scored_days: 30,
        live: { since: '2026-10-10', kind: 'nightly' },
        attempts: { total: 30, went_live: 4 },
        score: { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54 },
        baseline: { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52 },
        ...overrides,
    };
}

describe('the listing', () => {
    it('reads every model as the pages draw it', () => {
        const answer = run({ kind: 'list', report: listingOf([entry()]) });

        expect(answer.kind).toBe('list');
        expect(answer.name).toBeNull();
        expect(answer.models).toEqual([{
            name: 'pt-gnn',
            task: 'direction',
            description: 'A graph model',
            started: '2026-09-01',
            retired: null,
            scored_days: 30,
            average_days: 20,
            live: { since: '2026-10-10', went_live_on: null, kind: 'nightly', days: null, fine_tune: null },
            attempts: { total: 30, went_live: 4 },
            score: { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54, ...NO_PARTS },
            baseline: { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52, ...NO_PARTS },
            down: null,
            behind: [],
        }]);
        expect(answer.tasks).toEqual([{ id: 'direction', name: 'Next-day direction', description: 'Up or down' }]);
        expect(answer.average_days).toBe(20);
    });

    it('reads no parts of loss, which the listing does not carry (#265)', () => {
        const [model] = run({ kind: 'list', report: listingOf([entry()]) }).models;

        expect(model.score).toMatchObject(NO_PARTS);
        expect(model.baseline).toMatchObject(NO_PARTS);
    });

    it('passes over a model with no name or no task, and a name listed twice', () => {
        const answer = run({
            kind: 'list',
            report: listingOf([entry(), entry({ name: '' }), entry({ name: 'x', task: ' ' }), entry({ description: 'again' }), 'junk', null]),
        });

        expect(answer.models.map((model) => model.description)).toEqual(['A graph model']);
    });

    it('keeps the listing\'s order of tasks, names one it does not describe by its id, and drops one with no models', () => {
        const answer = run({
            kind: 'list',
            report: listingOf(
                [entry({ name: 'a', task: 'beats' }), entry({ name: 'b', task: 'mystery' }), entry({ name: 'c' })],
                [
                    { id: 'direction', name: 'Next-day direction', description: '' },
                    { id: 'empty', name: 'Nothing here', description: '' },
                    { id: 'beats', name: '', description: 'Beat the average' },
                    { id: 'beats', name: 'Twice', description: '' },
                    { name: 'no id' },
                ],
            ),
        });

        expect(answer.tasks).toEqual([
            { id: 'direction', name: 'Next-day direction', description: '' },
            { id: 'beats', name: 'beats', description: 'Beat the average' },
            { id: 'mystery', name: 'mystery', description: '' },
        ]);
    });

    it('reads what is missing or malformed as nothing, rather than as a guess', () => {
        const [model] = run({
            kind: 'list',
            report: {
                models: [entry({
                    description: 7,
                    started: 'soon',
                    retired: '2026-10-01',
                    scored_days: -3,
                    live: { since: 'yesterday', kind: 'yearly' },
                    attempts: { total: 2.5, went_live: '' },
                    score: { loss: '', auc_up: 'NaN', auc_beats: null, acc_up: '0.5' },
                    baseline: [1, 2],
                })],
            },
        }).models;

        expect(model).toMatchObject({
            description: '',
            started: null,
            retired: '2026-10-01',
            scored_days: 0,
            live: { since: null, kind: null },
            attempts: { total: 0, went_live: 0 },
            score: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.5 },
            baseline: null,
        });
    });

    it('passes over a task that is not an object, and reads a model\'s scores that are not an object as none', () => {
        const answer = run({ kind: 'list', report: listingOf([entry({ score: 'high', baseline: null })], ['direction', null, { id: 'direction', name: 'Next-day direction', description: '' }]) });

        expect(answer.tasks).toEqual([{ id: 'direction', name: 'Next-day direction', description: '' }]);
        expect(answer.models[0]).toMatchObject({ score: null, baseline: null });
    });

    it('reads a live block or an attempts block that is not an object as empty', () => {
        const [model] = run({ kind: 'list', report: listingOf([entry({ live: 'x', attempts: null })]) }).models;

        expect(model.live).toEqual({ since: null, went_live_on: null, kind: null, days: null, fine_tune: null });
        expect(model.attempts).toEqual({ total: 0, went_live: 0 });
    });

    it('answers no tasks, no models, no format_version, no average_days, no types and no categories for a listing that is not one', () => {
        [null, 'text', [], { models: 'none', format_version: 14, average_days: 30, categories: [] }].forEach((report) => {
            expect(run({ kind: 'list', report: report })).toEqual({
                kind: 'list', name: null, tasks: null, models: null, format_version: null, average_days: null, types: null, categories: null,
            });
        });
    });

    it('lists no models for an empty listing, which is not a failure', () => {
        expect(run({ kind: 'list', report: { models: [] } })).toEqual({
            kind: 'list', name: null, tasks: [], models: [], format_version: 0, average_days: 20, types: [], categories: [],
        });
    });

    describe('average_days, how many scored days a model\'s scores average, from format 4 on (#293)', () => {
        //
        // a listing of two models, giving `days` -- or not giving any at all
        // where it is undefined
        //
        function giving(days) {
            const report = listingOf([entry(), entry({ name: 'b', scored_days: 25 })]);

            if (days !== undefined) {
                report.average_days = days;
            }

            return run({ kind: 'list', report: report });
        }

        it('passes the listing\'s on, and gives it to every model, so whatever has a model has its number', () => {
            const answer = giving(30);

            expect(answer.average_days).toBe(30);
            expect(answer.models.map((model) => model.average_days)).toEqual([30, 30]);
        });

        it('passes on any whole number of 1 or more', () => {
            expect(giving(1).average_days).toBe(1);
            expect(giving(60).models[1].average_days).toBe(60);
        });

        it.each([
            ['given none, as before format 4', undefined],
            ['given as text', '30'],
            ['a fraction', 2.5],
            ['zero', 0],
            ['below zero', -20],
            ['null', null],
            ['not a number at all', { days: 30 }],
            ['infinite', Infinity],
        ])('reads one %s as 20, as the trainer averaged before it said', (name, days) => {
            const answer = giving(days);

            expect(answer.average_days).toBe(20);
            expect(answer.models.map((model) => model.average_days)).toEqual([20, 20]);
        });

        it('reads everything else the same, whatever it gives', () => {
            const without = (models) => models.map(({ average_days, ...rest }) => rest);

            expect(without(giving(30).models)).toEqual(without(giving(undefined).models));
            expect(giving(30).tasks).toEqual(giving(undefined).tasks);
        });
    });

    describe('format_version, the layout every model report follows (#248)', () => {
        const asBefore = run({ kind: 'list', report: listingOf([entry(), entry({ name: 'b', task: 'beats' })]) });

        //
        // a listing of the same tasks and models, giving `version` -- or not
        // giving one at all where it is undefined
        //
        function giving(version) {
            const report = listingOf([entry(), entry({ name: 'b', task: 'beats' })]);

            if (version !== undefined) {
                report.format_version = version;
            }

            return run({ kind: 'list', report: report });
        }

        it.each([0, 1, 2])('passes a listing\'s format_version %p on', (version) => {
            expect(giving(version).format_version).toBe(version);
        });

        it.each([
            ['given none', undefined],
            ['given as text', '1'],
            ['a fraction', 1.5],
            ['below zero', -1],
            ['null', null],
            ['not a number at all', { version: 1 }],
            ['infinite', Infinity],
        ])('reads one %s as 0, the reports as first published', (name, version) => {
            expect(giving(version).format_version).toBe(0);
        });

        it.each([undefined, 1, '1', 1.5, -1, null])('reads the tasks and models the same, given %p', (version) => {
            const answer = giving(version);

            expect(answer.tasks).toEqual(asBefore.tasks);
            expect(answer.models).toEqual(asBefore.models);
        });
    });

    describe('a live version taken down, and how close each check is, from format 2 on (#263)', () => {
        const DOWN = { since: '2026-10-19', days: 1, in_a_row: 5 };
        const BEHIND = [
            { days: 1, in_a_row: 5, limit: 5 },
            { days: 5, in_a_row: 0, limit: 10 },
            { days: 20, in_a_row: null, limit: 5 },
        ];

        //
        // the one model a listing of `overrides` reads as
        //
        const read = (overrides) => run({ kind: 'list', report: listingOf([entry(overrides)]) }).models[0];

        it('keeps the night it was taken down, the check that did it, and every check, as one taken down for doing worse', () => {
            const model = read({ down: DOWN, behind: BEHIND });

            expect(model.down).toEqual({ ...DOWN, reason: 'worse' });
            expect(model.behind).toEqual(BEHIND);
        });

        it('reads a model whose live version is live as none taken down, and a listing before format 2 as giving no checks', () => {
            expect(read({ down: null, behind: BEHIND }).down).toBeNull();
            expect(read({})).toMatchObject({ down: null, behind: [] });
        });

        it.each([
            ['names no night', { ...DOWN, since: null }],
            ['names a night that is not a day', { ...DOWN, since: 'last night' }],
            ['is not an object', 'yes'],
            ['is a list', [DOWN]],
        ])('reads one that %s as none, rather than as a guess', (name, down) => {
            expect(read({ down: down }).down).toBeNull();
        });

        it.each([
            ['gives its check as text', { ...DOWN, days: '1' }, { days: null }],
            ['gives a check of no days', { ...DOWN, days: 0 }, { days: null }],
            ['gives a fraction of a day', { ...DOWN, days: 1.5 }, { days: null }],
            ['gives none in a row', { ...DOWN, in_a_row: 0 }, { in_a_row: null }],
            ['gives its count as text', { ...DOWN, in_a_row: '5' }, { in_a_row: null }],
        ])('reads one that %s as taken down, with that count as none, rather than as live (#295)', (name, down, counts) => {
            expect(read({ down: down }).down).toEqual({ ...DOWN, reason: 'worse', ...counts });
        });

        it('trims the night it names, as every other day', () => {
            expect(read({ down: { ...DOWN, since: ' 2026-10-19 ' } }).down.since).toBe('2026-10-19');
        });

        it('passes over a check that is not whole, and keeps the rest in the listing\'s order', () => {
            const model = read({
                behind: [
                    BEHIND[0],
                    { days: 5, in_a_row: -1, limit: 10 },
                    { days: 5, in_a_row: 1.5, limit: 10 },
                    { days: 5, in_a_row: '2', limit: 10 },
                    { days: 5, limit: 10 },
                    { days: 0, in_a_row: 1, limit: 10 },
                    { days: 20, in_a_row: 1, limit: '5' },
                    'each day',
                    null,
                    BEHIND[2],
                ],
            });

            expect(model.behind).toEqual([BEHIND[0], BEHIND[2]]);
        });

        it('reads checks that are not a list as none', () => {
            expect(read({ behind: { days: 1, in_a_row: 2, limit: 5 } }).behind).toEqual([]);
        });
    });

    describe('why a live version was taken down, from format 4 on (#295)', () => {
        const SINCE = '2026-10-23';

        //
        // the take-down a format 4 listing of one model taken down `down` reads as
        //
        const read = (down) => run({ kind: 'list', report: { format_version: 4, ...listingOf([entry({ down: down })]) } }).models[0].down;

        it('keeps one for doing worse, with the check that did it', () => {
            expect(read({ since: SINCE, reason: 'worse', days: 5, in_a_row: 10 }))
                .toEqual({ since: SINCE, reason: 'worse', days: 5, in_a_row: 10 });
        });

        it.each(['not_ahead', 'track_record'])('keeps one for %s, which names no check', (reason) => {
            expect(read({ since: SINCE, reason: reason, days: null, in_a_row: null }))
                .toEqual({ since: SINCE, reason: reason, days: null, in_a_row: null });
        });

        it('reads one that leaves its counts out as one with none', () => {
            expect(read({ since: SINCE, reason: 'not_ahead' })).toEqual({ since: SINCE, reason: 'not_ahead', days: null, in_a_row: null });
        });

        it.each([
            ['gives none', undefined],
            ['is null', null],
            ['is one it does not know', 'bored'],
            ['is not text', 2],
            ['is in capitals', 'NOT_AHEAD'],
        ])('reads one whose reason %s as one for doing worse, as every one before format 4', (name, reason) => {
            const down = { since: SINCE, days: 1, in_a_row: 5 };

            if (reason !== undefined) {
                down.reason = reason;
            }

            expect(read(down)).toEqual({ since: SINCE, reason: 'worse', days: 1, in_a_row: 5 });
        });

        it('keeps the hold an options model\'s was of, whatever the reason', () => {
            expect(read({ since: SINCE, reason: 'track_record', days: null, in_a_row: null, hold: 5 }))
                .toEqual({ since: SINCE, reason: 'track_record', days: null, in_a_row: null, hold: 5 });
        });
    });

    describe('what a live version learned from, from format 4 on (#295)', () => {
        const DAYS = { training: 7, stopping: 3, first: '2026-10-05', last: '2026-10-19' };

        //
        // the live version a listing of one model whose live version learned from
        // `days` reads as
        //
        const read = (days) => run({ kind: 'list', report: listingOf([entry({ live: { since: '2026-10-23', kind: 'first', days: days } })]) }).models[0].live;

        it('keeps the days it trained on, those that decided when it stopped, and the first and last of them', () => {
            expect(read(DAYS)).toEqual({ since: '2026-10-23', went_live_on: null, kind: 'first', days: DAYS, fine_tune: null });
        });

        it('keeps a version that learned from one day, and trims the days it names, as every other day', () => {
            expect(read({ training: 1, stopping: 0, first: ' 2026-10-19', last: '2026-10-19 ' }).days)
                .toEqual({ training: 1, stopping: 0, first: '2026-10-19', last: '2026-10-19' });
        });

        it.each([['text', '3'], ['a fraction', 2.5], ['below zero', -1], ['left out', undefined]])(
            'reads the days that decided when it stopped, given as %s, as none, and keeps the rest',
            (name, stopping) => {
                expect(read({ ...DAYS, stopping: stopping }).days).toEqual({ ...DAYS, stopping: null });
            },
        );

        it.each([
            ['gives none, as before format 4', undefined],
            ['is null', null],
            ['is not an object', '7 days'],
            ['is a list', [DAYS]],
            ['gives the days it trained on as text', { ...DAYS, training: '7' }],
            ['gives a fraction of a day', { ...DAYS, training: 6.5 }],
            ['trained on no days', { ...DAYS, training: 0 }],
            ['names no first day', { ...DAYS, first: null }],
            ['names a last day that is not a day', { ...DAYS, last: 'yesterday' }],
        ])('reads one that %s as none, rather than as a guess', (name, days) => {
            expect(read(days).days).toBeNull();
        });
    });

    describe('the check of the live version\'s fine-tune, from format 6 on (#315)', () => {
        const CHECK = { passed: true, by: 0.0021, slack: 0.005 };

        //
        // the check a listing of one model whose live version's fine-tune was
        // checked as `check` reads as
        //
        const read = (check) => run({ kind: 'list', report: listingOf([entry({ live: { since: '2026-10-28', kind: 'nightly', fine_tune: check } })]) }).models[0].live.fine_tune;

        it('keeps whether it passed, by how much it beat the tested model, and how much worse it may do', () => {
            expect(read(CHECK)).toEqual(CHECK);
            expect(read({ passed: false, by: -0.0079, slack: 0.005 })).toEqual({ passed: false, by: -0.0079, slack: 0.005 });
            expect(read({ ...CHECK, slack: 0 })).toEqual({ ...CHECK, slack: 0 });
        });

        it.each([
            ['gives none, as before format 6', undefined],
            ['is null', null],
            ['is not an object', 'passed'],
            ['says whether it passed as text', { ...CHECK, passed: 'true' }],
            ['gives no gap', { ...CHECK, by: null }],
            ['gives a gap that is not a number', { ...CHECK, by: 'small' }],
            ['gives no slack', { ...CHECK, slack: undefined }],
            ['gives a slack below zero', { ...CHECK, slack: -0.005 }],
        ])('reads one that %s as none, rather than as a guess', (name, check) => {
            expect(read(check)).toBeNull();
        });
    });
});

describe('the history', () => {
    const header = ['day', 'kind', 'went_live',
        ...SCORES.map((score) => `attempt_${score}`),
        ...SCORES.map((score) => `live_${score}`),
        ...SCORES.map((score) => `baseline_${score}`)];

    function night(day, kind, went, loss) {
        return [day, kind, went, loss, 0.55, 0.52, 0.53, 1.62, 0.54, 0.51, 0.52, 1.66, 0.5, 0.5, 0.51];
    }

    it('reads every night, oldest first, and names the model it was asked for', () => {
        const answer = run({
            kind: 'history',
            name: 'pt-gnn',
            report: csv(header, [night('2026-10-13', 'nightly', 'false', 1.63), night('2026-10-12', 'weekly', 'true', 1.6)]),
        });

        expect(answer.kind).toBe('history');
        expect(answer.name).toBe('pt-gnn');
        expect(answer.rows).toEqual([
            {
                day: '2026-10-12',
                tested: '2026-10-13',
                from: null,
                from_tuned: false,
                charge: null,
                kind: 'weekly',
                went_live: true,
                trained_again: null,
                held_out_days: [],
                training_days: null,
                studied_days: [],
                stopping_days: [],
                skipped_days: [],
                pending_days: [],
                unpicked_days: [],
                trained_again_days: [],
                started: null,
                training_seconds: null,
                total_seconds: null,
                trained_again_seconds: null,
                attempt: { loss: 1.6, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, ...NO_PARTS },
                live: { loss: 1.62, auc_up: 0.54, auc_beats: 0.51, acc_up: 0.52, ...NO_PARTS },
                baseline: { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.51, ...NO_PARTS },
            },
            expect.objectContaining({ day: '2026-10-13', tested: '2026-10-14', from: '2026-10-13', charge: '2026-10-13', kind: 'nightly', went_live: false }),
        ]);
    });

    describe('each night\'s test (#318)', () => {
        const tests = ['day', 'kind', 'went_live', 'held_out_days', 'training_days', 'started', 'trained_again', 'trained_again_seconds', 'attempt_loss'];

        //
        // a night of a format 6 history, its cells as the trainer writes them,
        // each but its day overridden by name
        //
        function tested(day, cells = {}) {
            const row = {
                kind: 'nightly',
                went_live: 'false',
                held_out_days: '2026-10-20 2026-10-21 2026-10-22',
                training_days: '10',
                started: '',
                trained_again: '',
                trained_again_seconds: '',
                attempt_loss: '0.576',
                ...cells,
            };

            return [day, ...tests.slice(1).map((name) => row[name])];
        }

        const read = (...nights) => run({ kind: 'history', report: csv(tests, nights) }).rows;

        it.each([
            ['the morning after', '2026-10-27T09:32:33+00:00', '2026-10-27'],
            ['the evening before, in New York', '2026-10-28T02:30:00+00:00', '2026-10-27'],
            ['a weekend afternoon', '2026-10-17T17:46:21+00:00', '2026-10-17'],
            ['its own offset', '2026-10-27T05:32:33-04:00', '2026-10-27'],
        ])('names a night for the morning its test ran, in Eastern time: %s', (when, started, morning) => {
            const [row] = read(tested('2026-10-26', { started: started }));

            expect(row.tested).toBe(morning);
        });

        it.each([
            ['no start', ''],
            ['text that is not an instant', 'soon'],
            ['an instant with no offset', '2026-10-27T09:32:33'],
        ])('names a night with %s for the day after its own', (what, started) => {
            const [friday, monday] = read(tested('2026-10-23', { started: started }), tested('2026-10-26', { started: started }));

            expect([friday.tested, monday.tested]).toEqual(['2026-10-24', '2026-10-27']);
        });

        it('says for a nightly update the morning the version it started from took over: the newest night before it that went live', () => {
            const rows = read(
                tested('2026-10-21', { kind: 'weekly', went_live: 'true', started: '2026-10-22T09:50:05+00:00' }),
                tested('2026-10-22', { went_live: 'true', started: '2026-10-23T10:22:26+00:00' }),
                tested('2026-10-23', { kind: 'weekly', went_live: 'true', started: '2026-10-24T10:23:41+00:00' }),
                tested('2026-10-26', { went_live: 'true', started: '2026-10-27T09:32:33+00:00' }),
                tested('2026-10-27', { started: '2026-10-28T09:39:38+00:00' }),
                tested('2026-10-28', { started: '2026-10-29T09:40:00+00:00' }),
            );

            expect(rows.map((row) => row.from)).toEqual([null, '2026-10-22', null, '2026-10-24', '2026-10-27', '2026-10-27']);
        });

        it('says none for a nightly update with no night before it that went live, nor for a weekly retrain, which starts from scratch', () => {
            const rows = read(tested('2026-10-21'), tested('2026-10-22'), tested('2026-10-23', { kind: 'weekly' }));

            expect(rows.map((row) => row.from)).toEqual([null, null, null]);
            expect(rows.map((row) => row.from_tuned)).toEqual([false, false, false]);
        });

        it('says whether the version a nightly update started from went live fine-tuned, as tables-options\' Oct 28 and 29 nights did not (#336)', () => {
            const rows = read(
                tested('2026-10-27', { went_live: 'true', trained_again: 'true', started: '2026-10-28T10:36:41+00:00' }),
                tested('2026-10-28', { went_live: 'true', trained_again: 'false', started: '2026-10-29T10:12:33+00:00' }),
                tested('2026-10-29', { went_live: 'true', trained_again: 'false', started: '2026-10-30T10:58:10+00:00' }),
                tested('2026-10-30', { kind: 'weekly', went_live: 'true', trained_again: 'true', started: '2026-10-31T13:32:03+00:00' }),
                tested('2026-11-02', { started: '2026-11-03T10:40:00+00:00' }),
            );

            expect(rows.map((row) => [row.from, row.from_tuned])).toEqual([
                [null, false],
                ['2026-10-28', true],
                ['2026-10-29', false],
                [null, false],
                ['2026-10-31', true],
            ]);
        });

        it('goes by the newest night that went live, not one kept back after it, fine-tuned or not (#336)', () => {
            const rows = read(
                tested('2026-10-27', { went_live: 'true', trained_again: 'true', started: '2026-10-28T10:36:41+00:00' }),
                tested('2026-10-28', { went_live: 'false', trained_again: 'false', started: '2026-10-29T10:12:33+00:00' }),
                tested('2026-10-29', { started: '2026-10-30T10:58:10+00:00' }),
            );

            expect(rows.map((row) => [row.from, row.from_tuned])).toEqual([
                [null, false],
                ['2026-10-28', true],
                ['2026-10-28', true],
            ]);
        });

        it('says for every night the morning the version in charge took over: the newest night before it that went live, for a weekly retrain too (#334)', () => {
            const rows = read(
                tested('2026-10-21', { kind: 'weekly', went_live: 'true', started: '2026-10-22T09:50:05+00:00' }),
                tested('2026-10-22', { went_live: 'true', started: '2026-10-23T10:22:26+00:00' }),
                tested('2026-10-23', { kind: 'weekly', went_live: 'true', started: '2026-10-24T10:23:41+00:00' }),
                tested('2026-10-26', { went_live: 'true', started: '2026-10-27T09:32:33+00:00' }),
                tested('2026-10-27', { started: '2026-10-28T09:39:38+00:00' }),
                tested('2026-10-28', { started: '2026-10-29T09:40:00+00:00' }),
            );

            expect(rows.map((row) => row.charge)).toEqual([null, '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-27', '2026-10-27']);
        });

        it('says no version in charge for a night with no night before it that went live, as a model\'s first (#334)', () => {
            const rows = read(tested('2026-10-21'), tested('2026-10-22'), tested('2026-10-23', { kind: 'weekly' }));

            expect(rows.map((row) => row.charge)).toEqual([null, null, null]);
        });

        it('lists its test days, oldest first, each a day, and passes over anything that is not one', () => {
            const [listed, sorted, spaced, bad, none] = read(
                tested('2026-10-26'),
                tested('2026-10-27', { held_out_days: '2026-10-23 2026-10-21 2026-10-22' }),
                tested('2026-10-28', { held_out_days: '  2026-10-22   2026-10-23 2026-10-26 ' }),
                tested('2026-10-29', { held_out_days: '2026-10-23 Oct-26 2026-10-27x 2026-10-26' }),
                tested('2026-10-30', { held_out_days: '' }),
            );

            expect(listed.held_out_days).toEqual(['2026-10-20', '2026-10-21', '2026-10-22']);
            expect(sorted.held_out_days).toEqual(['2026-10-21', '2026-10-22', '2026-10-23']);
            expect(spaced.held_out_days).toEqual(['2026-10-22', '2026-10-23', '2026-10-26']);
            expect(bad.held_out_days).toEqual(['2026-10-23', '2026-10-26']);
            expect(none.held_out_days).toEqual([]);
        });

        it('lists the days it studied, used to stop, skipped, had no results for yet and left unpicked, once the trainer writes them, and none until then', () => {
            const lists = ['studied_days', 'stopping_days', 'skipped_days', 'pending_days', 'unpicked_days'];
            const cells = ['2026-10-12 2026-10-06 2026-10-08', '2026-10-05 2026-10-07', '2026-10-16', '2026-10-23 2026-10-26', '2026-10-09 not-a-day'];
            const [written] = run({ kind: 'history', report: csv(tests.concat(lists), [tested('2026-10-26').concat(cells)]) }).rows;
            const [older] = read(tested('2026-10-26'));

            expect(lists.map((name) => written[name])).toEqual([
                ['2026-10-06', '2026-10-08', '2026-10-12'],
                ['2026-10-05', '2026-10-07'],
                ['2026-10-16'],
                ['2026-10-23', '2026-10-26'],
                ['2026-10-09'],
            ]);
            lists.forEach((name) => expect(older[name]).toEqual([]));
        });

        it('lists the days its fine-tuning trained on, from format 8, oldest first, and none where there was no fine-tuning or no column (#334)', () => {
            const columns = tests.concat(['trained_again_days']);
            const [tuned, untuned] = run({
                kind: 'history',
                report: csv(columns, [
                    tested('2026-10-30', { trained_again: 'true' }).concat(['2026-10-28 2026-10-05 2026-10-26 2026-10-15 2026-10-27 2026-10-07']),
                    tested('2026-10-31', { trained_again: 'false' }).concat(['']),
                ]),
            }).rows;
            const [older] = read(tested('2026-10-26'));

            expect(tuned.trained_again_days).toEqual(['2026-10-05', '2026-10-07', '2026-10-15', '2026-10-26', '2026-10-27', '2026-10-28']);
            expect(untuned.trained_again_days).toEqual([]);
            expect(older.trained_again_days).toEqual([]);
        });

        it.each([
            ['10', 10], ['1', 1], ['0', null], ['2.5', null], ['-3', null], ['', null], ['ten', null],
        ])('reads training_days %p as %p: a whole count of at least one day', (cell, days) => {
            const [row] = read(tested('2026-10-26', { training_days: cell }));

            expect(row.training_days).toBe(days);
        });

        it.each([
            ['657.7', 657.7], ['0', 0], ['4.1', 4.1], ['', null], ['-3', null], ['abc', null],
        ])('reads trained_again_seconds %p as %p: seconds, none where there was no second pass', (cell, seconds) => {
            const [row] = read(tested('2026-10-27', { trained_again: 'true', trained_again_seconds: cell }));

            expect(row.trained_again_seconds).toBe(seconds);
        });
    });

    describe('trained_again, from the trainer\'s format 6 (#315)', () => {
        const sixth = ['day', 'kind', 'went_live', 'trained_again', ...header.slice(3)];

        function judged(day, went, again) {
            return [day, 'nightly', went, again, ...night(day, 'nightly', went, 1.6).slice(3)];
        }

        it.each([
            ['true', true], ['True', true], ['1', true],
            ['false', false], ['False', false], ['0', false],
            ['', null], [' ', null], ['yes', null],
        ])('reads trained_again %p as %p', (cell, again) => {
            const [row] = run({ kind: 'history', report: csv(sixth, [judged('2026-10-27', 'true', cell)]) }).rows;

            expect(row.trained_again).toBe(again);
        });

        it('reads a night before format 6, its cell empty, as one the live version judged too', () => {
            const rows = run({
                kind: 'history',
                report: csv(sixth, [judged('2026-10-26', 'false', ''), judged('2026-10-27', 'false', 'false')]),
            }).rows;

            expect(rows.map((row) => row.trained_again)).toEqual([null, false]);
        });
    });

    it.each([
        ['true', true], ['True', true], ['1', true],
        ['false', false], ['False', false], ['0', false], ['', false], ['yes', false],
    ])('reads went_live %p as %p', (cell, went) => {
        const [row] = run({ kind: 'history', report: csv(header, [night('2026-10-12', 'nightly', cell, 1.6)]) }).rows;

        expect(row.went_live).toBe(went);
    });

    it('reads a night as a weekly retrain only where it says so', () => {
        const rows = run({
            kind: 'history',
            report: csv(header, [night('2026-10-12', 'WEEKLY', 'true', 1.6), night('2026-10-13', 'retrain', 'true', 1.6)]),
        }).rows;

        expect(rows.map((row) => row.kind)).toEqual(['weekly', 'nightly']);
    });

    it('keeps the later row of a night written twice, and passes over a row with no day', () => {
        const rows = run({
            kind: 'history',
            report: csv(header, [
                night('2026-10-12', 'nightly', 'false', 1.7),
                night('not a day', 'nightly', 'true', 1.5),
                night('2026-10-12', 'nightly', 'true', 1.6),
            ]),
        }).rows;

        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ went_live: true, attempt: { loss: 1.6 } });
    });

    it.each([
        ['a month that is not one', '2026-13-01'],
        ['a day past the end of its month', '2026-02-32'],
        ['the 30th of February', '2026-02-30'],
        ['the 29th of February in a year with no leap day', '2026-02-29'],
    ])('passes over a night written for %s, and keeps the others, rather than failing them all', (name, day) => {
        const rows = run({
            kind: 'history',
            report: csv(header, [night(day, 'nightly', 'true', 1.5), night('2026-10-12', 'weekly', 'true', 1.6), night('2026-10-13', 'nightly', 'false', 1.7)]),
        }).rows;

        expect(rows.map((row) => [row.day, row.tested, row.charge])).toEqual([
            ['2026-10-12', '2026-10-13', null],
            ['2026-10-13', '2026-10-14', '2026-10-13'],
        ]);
    });

    it('keeps the 29th of February in a leap year', () => {
        const [row] = run({ kind: 'history', report: csv(header, [night('2028-02-29', 'nightly', 'true', 1.6)]) }).rows;

        expect(row).toMatchObject({ day: '2028-02-29', tested: '2028-03-01' });
    });

    it('goes by day alone, so a history whose header names a month and no day has no nights, as before (#350)', () => {
        ['month,kind,went_live\n2026-10-01,monthly,true\n2026-11-01,monthly,false', 'month,kind,went_live\n2026-13-01,monthly,true'].forEach((report) => {
            expect(run({ kind: 'history', report: report }).rows).toEqual([]);
        });
    });

    it('reads an empty cell, and a row cut short, as no score rather than zero', () => {
        const rows = run({
            kind: 'history',
            report: `${header.join(',')}\r\n2026-10-12,nightly,false,,0.5\r\n\r\n`,
        }).rows;

        expect(rows[0].attempt).toEqual({ loss: null, auc_up: 0.5, auc_beats: null, acc_up: null, ...NO_PARTS });
        expect(rows[0].baseline.loss).toBeNull();
    });

    describe('as the trainer writes it from 2026-10-15 on (#247)', () => {
        //
        // today's history carries columns the pages do not read, a score they
        // do not draw among them, and from 2026-10-15 on, the attempt's times
        // right after training_days
        //
        const today = ['day', 'kind', 'went_live', 'attempt', 'held_out_days', 'training_days'];
        const extra = ['attempt_acc_beats', 'live_acc_beats', 'baseline_acc_beats'];
        const timed = [...today, 'started', 'training_seconds', 'total_seconds', ...header.slice(3), ...extra];

        function timedNight(day, started, training, total) {
            return [day, 'nightly', 'false', '1', '3', '250', started, training, total, ...night(day, 'nightly', 'false', 1.6).slice(3), 0.5, 0.5, 0.5];
        }

        it('reads when each night started, as text, and how long it trained and took, in seconds', () => {
            const [row] = run({
                kind: 'history',
                report: csv(timed, [timedNight('2026-10-15', '2026-10-16T07:58:10+00:00', '437.2', '532.4')]),
            }).rows;

            expect(row).toMatchObject({
                day: '2026-10-15',
                started: '2026-10-16T07:58:10+00:00',
                training_seconds: 437.2,
                total_seconds: 532.4,
                attempt: { loss: 1.6, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53 },
            });
        });

        it('reads an older night\'s empty cells as no times, rather than zero or empty text', () => {
            const rows = run({
                kind: 'history',
                report: csv(timed, [
                    timedNight('2026-10-14', '', '', ''),
                    timedNight('2026-10-15', '2026-10-16T07:58:10+00:00', '437.2', '532.4'),
                ]),
            }).rows;

            expect(rows[0]).toMatchObject({ day: '2026-10-14', started: null, training_seconds: null, total_seconds: null });
            expect(rows[1].total_seconds).toBe(532.4);
        });

        it('still reads today\'s history, without the columns, as it did, with no times', () => {
            const before = [...today, ...header.slice(3), ...extra];
            const [row] = run({
                kind: 'history',
                report: csv(before, [['2026-10-13', 'weekly', 'True', '1', '3', '250', ...night('2026-10-13', 'weekly', 'True', 1.6).slice(3), 0.5, 0.5, 0.5]]),
            }).rows;

            expect(row).toEqual({
                day: '2026-10-13',
                tested: '2026-10-14',
                from: null,
                from_tuned: false,
                charge: null,
                kind: 'weekly',
                went_live: true,
                version: '1',
                trained_again: null,
                held_out_days: [],
                training_days: 250,
                studied_days: [],
                stopping_days: [],
                skipped_days: [],
                pending_days: [],
                unpicked_days: [],
                trained_again_days: [],
                started: null,
                training_seconds: null,
                total_seconds: null,
                trained_again_seconds: null,
                attempt: { loss: 1.6, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, ...NO_PARTS },
                live: { loss: 1.62, auc_up: 0.54, auc_beats: 0.51, acc_up: 0.52, ...NO_PARTS },
                baseline: { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.51, ...NO_PARTS },
            });
        });
    });
});

describe('the track record', () => {
    //
    // `count` trading days from 2026-09-01, a weekday each, so a weekend is a gap
    //
    function weekdays(count) {
        const days = [];
        const at = new Date('2026-09-01T12:00:00Z');

        while (days.length < count) {
            if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6) {
                days.push(at.toISOString().slice(0, 10));
            }

            at.setUTCDate(at.getUTCDate() + 1);
        }

        return days;
    }

    it('averages each day over the rows so far, while there are fewer than 20', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(TRACK_HEADER, [trackRow('2026-10-12', 1.6, 1.7), trackRow('2026-10-13', 1.8, 1.6)]),
        }).rows;

        expect(rows[0]).toMatchObject({ day: '2026-10-12', average: { loss: 1.6 }, average_counts: { loss: 1 }, baseline_average: { loss: 1.7 }, baseline_average_counts: { loss: 1 } });
        expect(rows[1].average_counts.loss).toBe(2);
        expect(rows[1].average.loss).toBeCloseTo(1.7);
        expect(rows[1].baseline_average.loss).toBeCloseTo(1.65);
        expect(rows[1].score).toEqual({ loss: 1.8, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, ...NO_PARTS });
        expect(rows[1].baseline).toEqual({ loss: 1.6, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.5, ...NO_PARTS });
    });

    it('averages each day over its last 20 rows once there are more', () => {
        const days = weekdays(25);
        const rows = run({
            kind: 'track-record',
            report: csv(TRACK_HEADER, days.map((day, at) => trackRow(day, at + 1))),
        }).rows;

        //
        // rows 6 to 25 hold losses 6 to 25, whose mean is 15.5
        //
        expect(rows[24].average_counts.loss).toBe(20);
        expect(rows[24].average.loss).toBeCloseTo(15.5);
        expect(rows[19].average.loss).toBeCloseTo(10.5);
    });

    it('counts a model\'s scored days, not the calendar: a day it was not running neither counts nor shortens the window', () => {
        //
        // a fortnight off in the middle: the 20 rows ending at the last still
        // reach back across it
        //
        const before = weekdays(10);
        const after = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06',
            '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13'];
        const rows = run({
            kind: 'track-record',
            report: csv(TRACK_HEADER, before.concat(after).map((day) => trackRow(day, day < '2026-10-01' ? 1 : 3))),
        }).rows;

        expect(rows).toHaveLength(20);
        expect(rows[19].average_counts.loss).toBe(20);
        expect(rows[19].average.loss).toBeCloseTo(2);
    });

    it('leaves a day with no score out of the average rather than reading it as zero', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(TRACK_HEADER, [trackRow('2026-10-12', 1.6), trackRow('2026-10-13', ''), trackRow('2026-10-14', 1.8)]),
        }).rows;

        expect(rows[1].score.loss).toBeNull();
        expect(rows[1].average.loss).toBeCloseTo(1.6);
        expect(rows[2].average.loss).toBeCloseTo(1.7);
        expect(rows[2].average_counts.loss).toBe(2);
    });

    it('averages to nothing where no day so far has the score', () => {
        const [row] = run({ kind: 'track-record', report: csv(TRACK_HEADER, [trackRow('2026-10-12', '')]) }).rows;

        expect(row.average.loss).toBeNull();
    });

    describe('over the days the listing says, from format 4 on (#293)', () => {
        //
        // 25 days whose losses are 1 to 25, asked for with `days` -- or with
        // none at all where it is undefined
        //
        function averagedOver(days) {
            const asked = { kind: 'track-record', report: csv(TRACK_HEADER, weekdays(25).map((day, at) => trackRow(day, at + 1))) };

            if (days !== undefined) {
                asked.average_days = days;
            }

            return run(asked).rows;
        }

        it('averages each day over the last average_days rows it is sent with', () => {
            const rows = averagedOver(3);

            //
            // the last three hold losses 23 to 25, and the three ending at the
            // eleventh 9 to 11
            //
            expect(rows[24].average_counts.loss).toBe(3);
            expect(rows[24].average.loss).toBeCloseTo(24);
            expect(rows[10].average.loss).toBeCloseTo(10);
            expect(rows[1].average_counts.loss).toBe(2);
        });

        it('averages over every row so far while there are fewer than it says', () => {
            const rows = averagedOver(30);

            expect(rows[24].average_counts.loss).toBe(25);
            expect(rows[24].average.loss).toBeCloseTo(13);
        });

        it.each([
            ['sent with none', undefined],
            ['sent with null, as the pages send for no listing', null],
            ['sent with text', '3'],
            ['sent with zero', 0],
            ['sent with a fraction', 2.5],
        ])('averages over 20, %s', (name, days) => {
            const rows = averagedOver(days);

            expect(rows[24].average_counts.loss).toBe(20);
            expect(rows[24].average.loss).toBeCloseTo(15.5);
        });
    });

    describe('the check a day\'s score set off, from format 2 on (#263)', () => {
        const header = [...TRACK_HEADER, 'down_days', 'down_in_a_row'];

        it('reads the check on the day whose score set it off, and none on every other day', () => {
            const rows = run({
                kind: 'track-record',
                report: csv(header, [[...trackRow('2026-10-15', 1.8), '', ''], [...trackRow('2026-10-16', 1.8), 1, 5]]),
            }).rows;

            expect(rows[0]).toMatchObject({ day: '2026-10-15', down_days: null, down_in_a_row: null });
            expect(rows[1]).toMatchObject({ day: '2026-10-16', down_days: 1, down_in_a_row: 5 });
        });

        it('reads a track record written before the columns as no check on any day', () => {
            const [row] = run({ kind: 'track-record', report: csv(TRACK_HEADER, [trackRow('2026-10-15', 1.8)]) }).rows;

            expect(row).toMatchObject({ down_days: null, down_in_a_row: null });
        });

        it.each([['0'], ['1.5'], ['-5'], ['five']])('reads a cell of %p as none', (cell) => {
            const [row] = run({ kind: 'track-record', report: csv(header, [[...trackRow('2026-10-15', 1.8), cell, cell]]) }).rows;

            expect(row).toMatchObject({ down_days: null, down_in_a_row: null });
        });
    });
});

describe('loss\'s three parts, beside the four scores (#265)', () => {
    //
    // a track record as the trainer writes one: the four scores, the model's and
    // the baseline's, and loss's three parts, each loss their sum
    //
    const header = [...TRACK_HEADER, ...PARTS, ...PARTS.map((part) => `baseline_${part}`)];
    const BASE = [0.705, 0.693, 0.262];
    const sum = (values) => values.reduce((total, value) => total + value, 0);

    function partsDay(day, parts, base = BASE) {
        return [day, sum(parts), 0.55, 0.52, 0.53, sum(base), 0.5, 0.5, 0.5, ...parts, ...base];
    }

    //
    // `count` weekdays from 2026-09-01, as the track record's own cases count them
    //
    function weekdays(count) {
        const days = [];
        const at = new Date('2026-09-01T12:00:00Z');

        while (days.length < count) {
            if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6) {
                days.push(at.toISOString().slice(0, 10));
            }

            at.setUTCDate(at.getUTCDate() + 1);
        }

        return days;
    }

    it('reads each part from a track record, the model\'s and the baseline\'s', () => {
        const [row] = run({ kind: 'track-record', report: csv(header, [partsDay('2026-10-12', [0.72, 0.7, 0.29])]) }).rows;

        expect(row.score).toMatchObject({ auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, up_log_loss: 0.72, beats_log_loss: 0.7, move_pinball: 0.29 });
        expect(row.score.loss).toBeCloseTo(1.71);
        expect(row.baseline).toMatchObject({ up_log_loss: 0.705, beats_log_loss: 0.693, move_pinball: 0.262 });
        expect(row.average).toEqual(row.score);
    });

    it('averages each part over the same 20 days as loss, so the three add up to its average', () => {
        const parts = (at) => [0.7 + at * 0.001, 0.69 + (at % 3) * 0.01, 0.25 + (at % 5) * 0.005];
        const rows = run({
            kind: 'track-record',
            report: csv(header, weekdays(25).map((day, at) => partsDay(day, parts(at), [0.705, 0.693, 0.25 + at * 0.002]))),
        }).rows;
        const last = rows[24];
        const mean = (values) => sum(values) / values.length;

        //
        // the 20 rows ending at the 25th: the 6th to the 25th
        //
        PARTS.forEach((part, which) => {
            expect(last.average[part]).toBeCloseTo(mean([...Array(20).keys()].map((at) => parts(at + 5)[which])), 10);
        });
        expect(last.average_counts.loss).toBe(20);
        expect(sum(PARTS.map((part) => last.average[part]))).toBeCloseTo(last.average.loss, 10);
        expect(sum(PARTS.map((part) => last.baseline_average[part]))).toBeCloseTo(last.baseline_average.loss, 10);
    });

    it('leaves a day without a part out of that part\'s average, as it does a day without a score', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(header, [
                partsDay('2026-10-12', [0.72, 0.7, 0.29]),
                partsDay('2026-10-13', [0.74, 0.7, 0.29]).map((cell, at) => (at === header.indexOf('up_log_loss') ? '' : cell)),
            ]),
        }).rows;

        expect(rows[1].score.up_log_loss).toBeNull();
        expect(rows[1].average.up_log_loss).toBeCloseTo(0.72);
        expect(rows[1].average.beats_log_loss).toBeCloseTo(0.7);
    });

    it('reads each part from a history, under each of its three prefixes', () => {
        const history = ['day', 'kind', 'went_live',
            ...['attempt_', 'live_', 'baseline_'].reduce((columns, prefix) => columns.concat([...SCORES, ...PARTS].map((score) => `${prefix}${score}`)), [])];
        const [row] = run({
            kind: 'history',
            report: csv(history, [[
                '2026-10-12', 'nightly', 'false',
                1.6, 0.55, 0.52, 0.53, 0.72, 0.62, 0.26,
                1.62, 0.54, 0.51, 0.52, 0.71, 0.64, 0.27,
                1.66, 0.5, 0.5, 0.51, 0.705, 0.693, 0.262,
            ]]),
        }).rows;

        expect(row.attempt).toMatchObject({ up_log_loss: 0.72, beats_log_loss: 0.62, move_pinball: 0.26 });
        expect(row.live).toMatchObject({ up_log_loss: 0.71, beats_log_loss: 0.64, move_pinball: 0.27 });
        expect(row.baseline).toMatchObject({ up_log_loss: 0.705, beats_log_loss: 0.693, move_pinball: 0.262 });
    });

    it('reads a track record written before them as no parts, on any day or in any average', () => {
        const [row] = run({ kind: 'track-record', report: csv(TRACK_HEADER, [trackRow('2026-10-15', 1.8)]) }).rows;

        ['score', 'baseline', 'average', 'baseline_average'].forEach((field) => expect(row[field]).toMatchObject(NO_PARTS));
        expect(row.average.loss).toBeCloseTo(1.8);
    });
});

describe('an options model, and every model\'s top 10, from format 3 on (#279)', () => {
    const OPTIONS = ['loss', 'profit_auc', 'top10_gain', 'top10_wins'];
    const HOLDS = ['_1d', '_5d', '_20d'];

    //
    // an options model's track record: its four scores, then each again for
    // every hold, the model's and the baseline's. The plain columns repeat the
    // 1-day hold's, and a day's 5 and 20-day columns are empty until they are in
    //
    const columns = (prefix) => [...OPTIONS, ...HOLDS.flatMap((hold) => OPTIONS.map((score) => `${score}${hold}`))]
        .map((score) => `${prefix}${score}`);
    const header = ['day', ...columns(''), ...columns('baseline_'), 'down_days', 'down_in_a_row'];

    function optionsDay(day, loss, held = { _1d: true, _5d: true, _20d: false }) {
        const scores = (base) => {
            const plain = [base, 0.56, 0.012, 6];

            return [...plain, ...HOLDS.flatMap((hold) => (held[hold] ? plain : ['', '', '', '']))];
        };

        return [day, ...scores(loss), ...scores(1.1), '', ''];
    }

    const read = (overrides) => run({ kind: 'list', report: listingOf([entry(overrides)]) }).models[0];

    it('reads an options model\'s scores in the listing, the four stock scores null, and passes over a name it does not know', () => {
        const model = read({
            score: { loss: 0.84, auc_up: null, auc_beats: null, acc_up: null, profit_auc: 0.55, top10_gain: 0.031, top10_wins: 6.2, sharpe: 1.4 },
        });

        expect(model.score).toEqual({
            loss: 0.84,
            auc_up: null,
            auc_beats: null,
            acc_up: null,
            ...NO_PARTS,
            profit_auc: 0.55,
            top10_gain: 0.031,
            top10_wins: 6.2,
        });
    });

    it('reads a stock model\'s top 10 beside its four scores, and nothing of what the listing does not give', () => {
        const model = read({ score: { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54, top10_gain: 0.0004, top10_wins: '5.5' } });

        expect(model.score).toMatchObject({ top10_gain: 0.0004, top10_wins: 5.5 });
        expect(model.score).not.toHaveProperty('profit_auc');
        expect(model.score).not.toHaveProperty('loss_1d');
    });

    it('reads a score the listing gives as anything but a number as none', () => {
        expect(read({ score: { loss: 1, profit_auc: 'high', top10_gain: '', top10_wins: null } }).score)
            .toMatchObject({ profit_auc: null, top10_gain: null, top10_wins: null });
    });

    it('reads every hold\'s columns of a track record, and each one\'s 20-day average over the days it has', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(header, [
                optionsDay('2026-10-12', 0.8),
                optionsDay('2026-10-13', 0.9),
                optionsDay('2026-10-14', 0.7, { _1d: true, _5d: false, _20d: false }),
            ]),
        }).rows;

        expect(rows[0].score).toMatchObject({ loss: 0.8, loss_1d: 0.8, loss_5d: 0.8, profit_auc_5d: 0.56, top10_gain_1d: 0.012, top10_wins_1d: 6 });
        expect(rows[0].score).toMatchObject({ loss_20d: null, top10_gain_20d: null });
        expect(rows[2].score.loss_5d).toBeNull();
        expect(rows[2].average.loss_1d).toBeCloseTo(0.8);
        expect(rows[2].average.loss_5d).toBeCloseTo(0.85);
        expect(rows[2].average.loss_20d).toBeNull();
        expect(rows[2].baseline_average.loss_5d).toBeCloseTo(1.1);
        expect(rows[2].score).toMatchObject({ auc_up: null, ...NO_PARTS });
    });

    it('drops a column whose name it does not know, as it always has', () => {
        const [row] = run({
            kind: 'track-record',
            report: csv(['day', 'loss', 'loss_2d', 'share_up_5d', 'top10_gain_combined', 'top10_gain_1d'], [['2026-10-12', 0.8, 0.7, 0.5, 0.01, 0.01]]),
        }).rows;

        expect(Object.keys(row.score).sort()).toEqual([...SCORES, ...PARTS, 'top10_gain_1d'].sort());
    });

    it('averages each hold over its own days, and says how many, an options model\'s as a stock model\'s (#300)', () => {
        const rows = run({
            kind: 'track-record',
            average_days: 2,
            report: csv(header, [
                optionsDay('2026-10-12', 0.8),
                optionsDay('2026-10-13', 0.9),
                optionsDay('2026-10-14', 0.7, { _1d: true, _5d: false, _20d: false }),
            ]),
        }).rows;

        //
        // the last two days are the 13th's and the 14th's, but the 5-day hold's
        // last two with a result are the 12th's and the 13th's
        //
        expect(rows[2].average.loss).toBeCloseTo(0.8);
        expect(rows[2].average.loss_5d).toBeCloseTo(0.85);
        expect(heldCounts(rows[2])).toEqual({ '1d': 2, '5d': 2, '20d': 0 });
    });

    //
    // the two an options model's loss adds up (#322), for each hold, the
    // model's and the baseline's, after the columns `header` has: the chance's
    // log loss, `loss` less 0.1, and the gain's pinball loss, 0.1, so the two add
    // up to the hold's loss
    //
    const PARTS_OF_OPTIONS = ['profit_log_loss', 'gain_pinball'];
    const withParts = [...header, ...['', 'baseline_'].flatMap((prefix) => HOLDS.flatMap((hold) => PARTS_OF_OPTIONS.map((part) => `${prefix}${part}${hold}`)))];

    function partsDay(day, loss, held) {
        const parts = (base) => HOLDS.flatMap((hold) => (held[hold] ? [Number((base - 0.1).toFixed(2)), 0.1] : ['', '']));

        return [...optionsDay(day, loss, held), ...parts(loss), ...parts(1.1)];
    }

    it('reads the two its loss adds up on each hold, and averages them as the hold\'s other columns, adding up to its loss (#322)', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(withParts, [
                partsDay('2026-10-12', 0.8, { _1d: true, _5d: true, _20d: false }),
                partsDay('2026-10-13', 0.9, { _1d: true, _5d: true, _20d: false }),
                partsDay('2026-10-14', 0.7, { _1d: true, _5d: false, _20d: false }),
            ]),
        }).rows;

        expect(rows[0].score).toMatchObject({ profit_log_loss_1d: 0.7, gain_pinball_1d: 0.1, profit_log_loss_5d: 0.7, gain_pinball_20d: null });
        expect(rows[0].baseline).toMatchObject({ profit_log_loss_1d: 1, gain_pinball_5d: 0.1 });
        expect(rows[2].score).not.toHaveProperty('profit_log_loss');
        expect(rows[2].average.profit_log_loss_1d + rows[2].average.gain_pinball_1d).toBeCloseTo(rows[2].average.loss_1d, 10);
        expect(rows[2].average.profit_log_loss_5d + rows[2].average.gain_pinball_5d).toBeCloseTo(rows[2].average.loss_5d, 10);
        expect(rows[2].baseline_average.profit_log_loss_5d + rows[2].baseline_average.gain_pinball_5d).toBeCloseTo(1.1, 10);
        expect(rows[2].average.profit_log_loss_20d).toBeNull();
    });

    it('reads none of the two from a track record without their columns, as one before them', () => {
        const [row] = run({ kind: 'track-record', report: csv(header, [optionsDay('2026-10-12', 0.8)]) }).rows;

        PARTS_OF_OPTIONS.forEach((part) => HOLDS.forEach((hold) => expect(row.score).not.toHaveProperty(`${part}${hold}`)));
    });

    it('reads the top 10 in a stock model\'s history, under each prefix', () => {
        const [row] = run({
            kind: 'history',
            report: 'day,kind,went_live,attempt_loss,attempt_top10_gain,live_top10_gain,baseline_top10_wins\n2026-10-15,nightly,false,1.6,0.002,0.001,4.8',
        }).rows;

        expect(row.attempt).toMatchObject({ loss: 1.6, top10_gain: 0.002 });
        expect(row.live.top10_gain).toBe(0.001);
        expect(row.baseline.top10_wins).toBe(4.8);
        expect(row.live).not.toHaveProperty('top10_wins');
    });

    it('keeps the scores a task names, each once, in the listing\'s order', () => {
        const answer = run({
            kind: 'list',
            report: listingOf([entry(), entry({ name: 'o', task: 'options' })], [
                { id: 'direction', name: 'Next-day direction', description: '', scores: ['loss', 'auc_up', ' top10_gain ', 'loss', '', 7] },
                { id: 'options', name: 'Option picks', description: '', scores: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'] },
            ]),
        });

        expect(answer.tasks).toEqual([
            { id: 'direction', name: 'Next-day direction', description: '', scores: ['loss', 'auc_up', 'top10_gain'] },
            { id: 'options', name: 'Option picks', description: '', scores: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'] },
        ]);
    });

    it('gives a task no scores where the listing names none, as one before format 3', () => {
        const answer = run({
            kind: 'list',
            report: listingOf([entry()], [{ id: 'direction', name: 'Next-day direction', description: '', scores: 'loss' }]),
        });

        expect(answer.tasks[0]).not.toHaveProperty('scores');
    });

    describe('the hold a check is of', () => {
        const DOWN = { since: '2026-10-19', days: 1, in_a_row: 5 };

        it('keeps the hold of a live version taken down, and of each check', () => {
            const model = read({
                down: { ...DOWN, hold: 5 },
                behind: [{ days: 1, in_a_row: 5, limit: 5, hold: 5 }, { days: 20, in_a_row: null, limit: 5, hold: 20 }],
            });

            expect(model.down).toEqual({ ...DOWN, reason: 'worse', hold: 5 });
            expect(model.behind).toEqual([{ days: 1, in_a_row: 5, limit: 5, hold: 5 }, { days: 20, in_a_row: null, limit: 5, hold: 20 }]);
        });

        it('reads a hold given as null as no hold, as a stock model\'s checks have', () => {
            const model = read({ down: { ...DOWN, hold: null }, behind: [{ days: 1, in_a_row: 0, limit: 5, hold: null }] });

            expect(model.down).toEqual({ ...DOWN, reason: 'worse' });
            expect(model.behind).toEqual([{ days: 1, in_a_row: 0, limit: 5 }]);
        });

        it.each([['text', '5'], ['none', 0], ['a fraction', 1.5]])('reads a take-down whose hold is %s as one of no hold, still taken down (#295), and passes over such a check', (name, hold) => {
            const model = read({ down: { ...DOWN, hold: hold }, behind: [{ days: 1, in_a_row: 0, limit: 5, hold: hold }, { days: 5, in_a_row: 0, limit: 10 }] });

            expect(model.down).toEqual({ ...DOWN, reason: 'worse' });
            expect(model.behind).toEqual([{ days: 5, in_a_row: 0, limit: 10 }]);
        });
    });

    describe('the picks', () => {
        const PICKS = ['day', 'hold', 'rank', 'ticker', 'contract', 'call_put', 'strike', 'expiry', 'buy_on', 'sell_on',
            'last_bid', 'last_ask', 'chance', 'usual_chance', 'gain_low', 'gain_middle', 'gain_high'];

        function pick(hold, rank, ticker = 'AAPL') {
            return ['2026-10-21', hold, rank, ticker, `${ticker}  261120C00230000`, 'Call', 230, '2026-11-20', '2026-10-22',
                hold === 1 ? '2026-10-23' : '2026-10-29', 4.1, 4.35, 0.62, 0.48, -0.35, 0.12, 0.8];
        }

        it('reads every pick, each hold\'s apart and best first, its contract\'s name with its spaces', () => {
            const rows = run({
                kind: 'option-picks',
                name: 'pt-options',
                report: csv(PICKS, [pick(5, 2), pick(1, 2, 'MSFT'), pick(5, 1), pick(1, 1)]),
            }).rows;

            expect(rows.map((row) => [row.hold, row.rank, row.ticker])).toEqual([[1, 1, 'AAPL'], [1, 2, 'MSFT'], [5, 1, 'AAPL'], [5, 2, 'AAPL']]);
            expect(rows[0]).toEqual({
                day: '2026-10-21',
                hold: 1,
                rank: 1,
                ticker: 'AAPL',
                contract: 'AAPL  261120C00230000',
                call_put: 'call',
                strike: 230,
                expiry: '2026-11-20',
                buy_on: '2026-10-22',
                sell_on: '2026-10-23',
                last_bid: 4.1,
                last_ask: 4.35,
                chance: 0.62,
                usual_chance: 0.48,
                gain_low: -0.35,
                gain_middle: 0.12,
                gain_high: 0.8,
            });
        });

        it('reads a cell it cannot read as none, and passes over a row with no day, hold, rank or stock', () => {
            const rows = run({
                kind: 'option-picks',
                report: csv(PICKS, [
                    pick(1, 1).map((cell, at) => (['last_bid', 'expiry'].includes(PICKS[at]) ? '' : cell)),
                    pick(1, 2).map((cell, at) => (PICKS[at] === 'day' ? 'tonight' : cell)),
                    pick(0, 3),
                    pick(1, 1.5),
                    pick(1, 4, ''),
                ]),
            }).rows;

            expect(rows).toHaveLength(1);
            expect(rows[0]).toMatchObject({ rank: 1, last_bid: null, expiry: null, last_ask: 4.35 });
        });

        //
        // the file of anyone but an admin: the api leaves the bid and the ask out
        // of it, headings included (#378)
        //
        it('reads a file with no bid or ask as having none on every row, and every other field as before (#378)', () => {
            const picks = [pick(5, 2), pick(1, 2, 'MSFT'), pick(5, 1), pick(1, 1)];
            const kept = (cells) => cells.filter((cell, at) => !['last_bid', 'last_ask'].includes(PICKS[at]));
            const read = (report) => run({ kind: 'option-picks', name: 'pt-options', report: report }).rows;
            const rows = read(csv(kept(PICKS), picks.map(kept)));

            expect(kept(PICKS)).toHaveLength(PICKS.length - 2);
            expect(rows).toEqual(read(csv(PICKS, picks)).map((row) => ({ ...row, last_bid: null, last_ask: null })));
            expect(rows[0]).toMatchObject({ ticker: 'AAPL', strike: 230, sell_on: '2026-10-23', chance: 0.62, gain_high: 0.8 });
        });

        it.each([
            ['answered with null', null],
            ['empty', ''],
            ['a header alone', PICKS.join(',')],
            ['missing its hold and rank', 'day,ticker\n2026-10-21,AAPL'],
            ['not text', { rows: [] }],
        ])('gives none for picks %s', (name, report) => {
            expect(run({ kind: 'option-picks', report: report }).rows).toBeNull();
        });
    });
});

describe('a stock model\'s holds and Combined, from format 5 on (#300)', () => {
    //
    // a stock model's scores, in the order the trainer writes them, its top 10's
    // among them, and the ones Combined has: every one but the top 10's
    //
    const STOCK = [...SCORES, 'top10_gain', 'top10_wins', ...PARTS];
    const COMBINED = [...SCORES, ...PARTS];
    const ENDS = ['_1d', '_5d', '_20d'];

    //
    // a format 5 track record: today's columns, the 1-day hold's, then each
    // hold's again under its ending, with how many stocks it scored and their
    // average gain, which the pages do not read, then Combined's
    //
    const named = (scores) => [...scores, ...scores.map((score) => `baseline_${score}`)];
    const header = [
        'day', 'version', 'stocks', 'all_gain', 'down_days', 'down_in_a_row', 'down_hold',
        ...named(STOCK),
        ...ENDS.flatMap((end) => ['stocks', 'all_gain', ...named(STOCK)].map((name) => `${name}${end}`)),
        ...named(COMBINED).map((name) => `${name}_combined`),
    ];

    //
    // a hold's scores on a day its loss is `loss`, as `scores` lists them: loss's
    // parts add up to it, and the rest are fixed
    //
    const scoresAt = (scores, loss) => scores.map((score) => ({
        loss: loss,
        auc_up: 0.55,
        auc_beats: 0.52,
        acc_up: 0.53,
        top10_gain: 0.0012,
        top10_wins: 5.5,
        up_log_loss: 0.7,
        beats_log_loss: 0.69,
        move_pinball: loss - 1.39,
    })[score]);

    //
    // a day whose 1, 5 and 20-day losses are `losses`, each hold's null until its
    // result is in, and the baseline's 1.66 on each. Combined is in with the
    // 20-day result, the average of the three
    //
    function heldDay(day, losses, down = ['', '', '']) {
        const hold = (end) => (losses[end] === null
            ? Array(2 + 2 * STOCK.length).fill('')
            : [503, 0.001, ...scoresAt(STOCK, losses[end]), ...scoresAt(STOCK, 1.66)]);
        const combined = losses._20d === null
            ? Array(2 * COMBINED.length).fill('')
            : [...scoresAt(COMBINED, (losses._1d + losses._5d + losses._20d) / 3), ...scoresAt(COMBINED, 1.66)];

        return [day, '20261019_pt-gnn', 503, 0.001, ...down, ...scoresAt(STOCK, losses._1d), ...scoresAt(STOCK, 1.66), ...ENDS.flatMap(hold), ...combined];
    }

    //
    // `count` weekdays from 2026-09-01, as the track record's own cases count them
    //
    function weekdays(count) {
        const days = [];
        const at = new Date('2026-09-01T12:00:00Z');

        while (days.length < count) {
            if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6) {
                days.push(at.toISOString().slice(0, 10));
            }

            at.setUTCDate(at.getUTCDate() + 1);
        }

        return days;
    }

    //
    // `count` days, the 1-day loss 1 to `count`, the 5-day loss 101 on, and the
    // 20-day 201 on, each hold in on the days `in5` and `in20` say
    //
    function recordOf(count, in5, in20, averageDays = undefined) {
        const asked = {
            kind: 'track-record',
            report: csv(header, weekdays(count).map((day, at) => heldDay(day, {
                _1d: at + 1,
                _5d: in5(at) ? 101 + at : null,
                _20d: in20(at) ? 201 + at : null,
            }))),
        };

        if (averageDays !== undefined) {
            asked.average_days = averageDays;
        }

        return run(asked).rows;
    }

    const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;
    const from = (first, last) => [...Array(last - first + 1).keys()].map((at) => first + at);

    it('reads each hold\'s scores, loss\'s parts among them, and Combined\'s, the model\'s and the baseline\'s', () => {
        const [row] = run({ kind: 'track-record', report: csv(header, [heldDay('2026-10-12', { _1d: 1.6, _5d: 1.7, _20d: 1.8 })]) }).rows;

        expect(row.score).toMatchObject({
            loss: 1.6,
            loss_1d: 1.6,
            loss_5d: 1.7,
            loss_20d: 1.8,
            auc_up_5d: 0.55,
            auc_beats_20d: 0.52,
            acc_up_1d: 0.53,
            top10_gain_5d: 0.0012,
            top10_wins_20d: 5.5,
            up_log_loss_5d: 0.7,
            beats_log_loss_20d: 0.69,
            auc_up_combined: 0.55,
            up_log_loss_combined: 0.7,
        });
        expect(row.score.loss_combined).toBeCloseTo(1.7);
        expect(row.score.move_pinball_20d).toBeCloseTo(0.41);
        expect(row.baseline).toMatchObject({ loss_5d: 1.66, loss_combined: 1.66, auc_up_20d: 0.55, up_log_loss_1d: 0.7 });
    });

    it('reads no top 10 for Combined, and none of a hold\'s stocks or gain, which the pages do not draw', () => {
        const [row] = run({ kind: 'track-record', report: csv(header, [heldDay('2026-10-12', { _1d: 1.6, _5d: 1.7, _20d: 1.8 })]) }).rows;

        expect(row.score).not.toHaveProperty('top10_gain_combined');
        expect(row.score).not.toHaveProperty('stocks_5d');
        expect(row.score).not.toHaveProperty('all_gain_5d');
    });

    it('averages each hold over its own latest 20 days with a result, not over the record\'s last 20 rows', () => {
        //
        // 25 days, the 5-day result in for the first 20: the record's last 20 rows
        // are its 6th to its 25th, and only 15 of them have a 5-day result
        //
        const rows = recordOf(25, (at) => at < 20, (at) => at < 5);
        const last = rows[24];

        expect(last.average_counts.loss).toBe(20);
        expect(last.average.loss).toBeCloseTo(mean(from(6, 25)));
        expect(last.average.loss_1d).toBeCloseTo(mean(from(6, 25)));
        expect(last.average.loss_5d).toBeCloseTo(mean(from(101, 120)));
        expect(last.average.loss_20d).toBeCloseTo(mean(from(201, 205)));
        expect(heldCounts(last)).toEqual({ '1d': 20, '5d': 20, '20d': 5, combined: 5 });
    });

    it('counts the days each average takes in, not the days it looks back over, on a hold that started late (#363)', () => {
        //
        // the 5-day hold's first result is the 16th day's, as tables-gnn's was on
        // 2026-11-02: that day's average is of it alone, where the 1-day hold's is
        // of all 16
        //
        const rows = recordOf(40, (at) => at >= 15, () => false);
        const countsOn = (at, name) => [rows[at].average_counts[name], rows[at].baseline_average_counts[name]];

        expect(countsOn(14, 'loss_5d')).toEqual([0, 0]);
        expect(countsOn(15, 'loss_5d')).toEqual([1, 1]);
        expect(countsOn(15, 'loss_1d')).toEqual([16, 16]);
        expect(rows[15].average.loss_5d).toBe(rows[15].score.loss_5d);
        expect(countsOn(17, 'loss_5d')).toEqual([3, 3]);
        expect(countsOn(33, 'loss_5d')).toEqual([19, 19]);
        expect(countsOn(34, 'loss_5d')).toEqual([20, 20]);
        expect(countsOn(39, 'auc_up_5d')).toEqual([20, 20]);
        expect(countsOn(39, 'loss_20d')).toEqual([0, 0]);
    });

    it('counts the days a score added later has, on a hold every day has a result on (#363)', () => {
        //
        // the top 10's in from the 7th day, as tables-gnn's were on 2026-10-20
        //
        const days = weekdays(10).map((day, index) => {
            const row = heldDay(day, { _1d: 1.6, _5d: null, _20d: null });

            return row.map((cell, column) => (index < 6 && header[column].includes('top10') ? '' : cell));
        });
        const rows = run({ kind: 'track-record', report: csv(header, days) }).rows;

        expect(rows.map((row) => row.average_counts.loss_1d)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        ['top10_gain', 'top10_gain_1d', 'top10_wins_1d'].forEach((name) => {
            expect(rows.map((row) => row.average_counts[name])).toEqual([0, 0, 0, 0, 0, 0, 1, 2, 3, 4]);
            expect(rows.map((row) => row.baseline_average_counts[name])).toEqual([0, 0, 0, 0, 0, 0, 1, 2, 3, 4]);
        });
        expect(rows[5].average.top10_gain_1d).toBeNull();
    });

    it('counts the model\'s days and the baseline\'s apart, where one has a score the other has not (#363)', () => {
        const rows = run({
            kind: 'track-record',
            report: 'day,loss,baseline_loss\n2026-10-12,1.6,\n2026-10-13,1.7,1.66\n2026-10-14,1.8,1.68',
        }).rows;

        expect(rows.map((row) => [row.average_counts.loss, row.baseline_average_counts.loss])).toEqual([[1, 0], [2, 1], [3, 2]]);
        expect(rows[0].baseline_average.loss).toBeNull();
    });

    it('averages each hold over every day with a result so far, while it has fewer, as of each day', () => {
        const rows = recordOf(10, (at) => at < 6, (at) => at < 2);

        expect(rows[3].average.loss_5d).toBeCloseTo(mean(from(101, 104)));
        expect(heldCounts(rows[3])).toEqual({ '1d': 4, '5d': 4, '20d': 2, combined: 2 });
        expect(rows[9].average.loss_5d).toBeCloseTo(mean(from(101, 106)));
        expect(rows[9].average_counts.loss_5d).toBe(6);
    });

    it('averages each hold over the days the listing says, from format 4 on (#293)', () => {
        const rows = recordOf(25, (at) => at < 20, () => true, 3);

        expect(rows[24].average.loss).toBeCloseTo(24);
        expect(rows[24].average.loss_5d).toBeCloseTo(119);
        expect(heldCounts(rows[24])).toEqual({ '1d': 3, '5d': 3, '20d': 3, combined: 3 });
    });

    it('averages a hold no day has a result for yet to nothing, over no days', () => {
        const rows = recordOf(8, (at) => at < 3, () => false);
        const last = rows[7];

        expect(last.average.loss_20d).toBeNull();
        expect(last.average.top10_gain_20d).toBeNull();
        expect(last.average.loss_combined).toBeNull();
        expect(last.baseline_average.loss_combined).toBeNull();
        expect(heldCounts(last)).toEqual({ '1d': 8, '5d': 3, '20d': 0, combined: 0 });
    });

    it('averages a hold\'s parts and its baseline over the same days as its loss, so the parts add up to it', () => {
        const rows = recordOf(25, (at) => at < 20, (at) => at < 5);
        const last = rows[24];
        const parts = (average, end) => PARTS.reduce((total, part) => total + average[`${part}${end}`], 0);

        ['_1d', '_5d', '_20d', '_combined'].forEach((end) => {
            expect(parts(last.average, end)).toBeCloseTo(last.average[`loss${end}`], 10);
            expect(parts(last.baseline_average, end)).toBeCloseTo(last.baseline_average[`loss${end}`], 10);
        });
        expect(last.baseline_average.loss_5d).toBeCloseTo(1.66);
    });

    it('reads the hold whose scores set a take-down off, and none on every other day', () => {
        const rows = run({
            kind: 'track-record',
            report: csv(header, [
                heldDay('2026-10-15', { _1d: 1.7, _5d: 1.8, _20d: null }),
                heldDay('2026-10-16', { _1d: 1.7, _5d: 1.8, _20d: null }, [1, 5, 5]),
            ]),
        }).rows;

        expect(rows[0]).toMatchObject({ down_days: null, down_in_a_row: null, down_hold: null });
        expect(rows[1]).toMatchObject({ down_days: 1, down_in_a_row: 5, down_hold: 5 });
    });

    it('reads a record before format 5 as it did: no hold and no down_hold', () => {
        const [row] = run({
            kind: 'track-record',
            report: csv([...TRACK_HEADER, 'down_days', 'down_in_a_row'], [[...trackRow('2026-10-15', 1.8), 1, 5]]),
        }).rows;

        expect(heldCounts(row)).toEqual({});
        expect(row.down_hold).toBeNull();
        expect(Object.keys(row.score).sort()).toEqual([...SCORES, ...PARTS].sort());
    });

    describe('in the listing', () => {
        //
        // a format 5 stock model's holds: the 1-day hold's scores, the listing's
        // own, the 5-day hold's over its 15 days so far, and the 20-day hold and
        // Combined with none yet
        //
        const ONE = { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54, top10_gain: 0.0014, top10_wins: 5.6 };
        const BASE = { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52, top10_gain: 0.0003, top10_wins: 5.1 };
        const HOLDS = {
            '1d': { days: 30, score: ONE, baseline: BASE },
            '5d': { days: 15, score: { ...ONE, loss: 1.65, top10_gain: 0.004 }, baseline: { ...BASE, top10_gain: 0.001 } },
            '20d': { days: 0, score: null, baseline: null },
            combined: { days: 0, score: null, baseline: null },
        };

        const read = (holds) => run({ kind: 'list', report: { format_version: 5, ...listingOf([entry({ holds: holds })]) } }).models[0];

        it('reads each hold\'s days and scores, as the listing\'s own scores are read', () => {
            expect(read(HOLDS).holds).toEqual({
                '1d': { days: 30, score: { ...ONE, ...NO_PARTS }, baseline: { ...BASE, ...NO_PARTS } },
                '5d': { days: 15, score: { ...ONE, loss: 1.65, top10_gain: 0.004, ...NO_PARTS }, baseline: { ...BASE, top10_gain: 0.001, ...NO_PARTS } },
                '20d': { days: 0, score: null, baseline: null },
                combined: { days: 0, score: null, baseline: null },
            });
        });

        it('reads Combined\'s scores, which have no top 10', () => {
            const holds = read({ combined: { days: 3, score: { loss: 1.64, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.54 }, baseline: BASE } }).holds;

            expect(holds.combined.score).toEqual({ loss: 1.64, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.54, ...NO_PARTS });
            expect(holds.combined.score).not.toHaveProperty('top10_gain');
        });

        it('reads an options model\'s three holds', () => {
            const score = { loss: 0.84, auc_up: null, auc_beats: null, acc_up: null, profit_auc: 0.55, top10_gain: 0.031, top10_wins: 6.2 };
            const holds = read({ '1d': { days: 9, score: score, baseline: score }, '5d': { days: 4, score: score, baseline: score }, '20d': { days: 0, score: null, baseline: null } }).holds;

            expect(Object.keys(holds)).toEqual(['1d', '5d', '20d']);
            expect(holds['5d']).toMatchObject({ days: 4, score: { profit_auc: 0.55, top10_wins: 6.2 } });
        });

        it('reads a listing before format 5, which gives none, as it did: no holds at all', () => {
            const model = run({ kind: 'list', report: listingOf([entry()]) }).models[0];

            expect(model).not.toHaveProperty('holds');
        });

        it('passes over a hold it does not know and one that is not an object, and reads what it cannot as none', () => {
            expect(read({ '2d': HOLDS['5d'], '5d': 'soon', combined: { days: 'some', score: 'high', baseline: [1, 2] } }).holds)
                .toEqual({ combined: { days: 0, score: null, baseline: null } });
        });

        it.each([
            ['not an object', 'all three'],
            ['a list', [HOLDS['1d']]],
            ['null', null],
            ['an object of no hold it knows', { '2d': HOLDS['5d'], one: HOLDS['1d'] }],
        ])('reads holds that are %s as none', (name, holds) => {
            expect(read(holds)).not.toHaveProperty('holds');
        });

        it('keeps the hold of a stock model\'s take-down, and of each check, as an options model\'s', () => {
            const model = run({
                kind: 'list',
                report: {
                    format_version: 5,
                    ...listingOf([entry({
                        down: { since: '2026-11-12', reason: 'track_record', days: null, in_a_row: null, hold: 20 },
                        behind: [{ days: 1, in_a_row: 2, limit: 5, hold: 1 }, { days: 1, in_a_row: null, limit: 5, hold: 20 }],
                    })]),
                },
            }).models[0];

            expect(model.down).toEqual({ since: '2026-11-12', reason: 'track_record', days: null, in_a_row: null, hold: 20 });
            expect(model.behind).toEqual([{ days: 1, in_a_row: 2, limit: 5, hold: 1 }, { days: 1, in_a_row: null, limit: 5, hold: 20 }]);
        });
    });
});

//
// tables-housing's track record as the trainer writes it, from format 12
// (#350): a row per month, keyed by `month`, naming the version that predicted
// it and how many ZIP codes it scored, then its loss, the baseline's -- the
// better simple guess's -- and each simple guess's, on its 1-month hold, and
// all five again for its 3 and 12-month holds, each empty until scored
//
const MONTH_HOLD = ['zips', 'loss', 'baseline_loss', 'no_change_loss', 'carried_loss'];
const HOUSING_TRACK = ['month', 'version', ...MONTH_HOLD, ...['_3m', '_12m'].flatMap((end) => MONTH_HOLD.map((name) => `${name}${end}`))];
const HOUSING_VERSION = '20261120_tables-housing';

//
// a hold's five cells on a month: how many ZIP codes it scored, the model's
// loss, the better guess's, no change's and carried forward's -- or five empty
// cells, for a hold not scored yet
//
const heldFor = (zips, loss, noChange, carried) => [zips, loss, Math.min(noChange, carried), noChange, carried];
const NOT_YET = ['', '', '', '', ''];

function housingMonth(month, one, three = NOT_YET, twelve = NOT_YET) {
    return [month, HOUSING_VERSION, ...one, ...three, ...twelve];
}

//
// its first five scored months, October 2026 to February 2027: the 3-month
// hold scored for the oldest three, and the 12-month hold for none yet
//
const HOUSING_MONTHS = csv(HOUSING_TRACK, [
    housingMonth('2026-10-01', heldFor(26414, 0.004, 0.0049, 0.0042), heldFor(26380, 0.011, 0.015, 0.013)),
    housingMonth('2026-11-01', heldFor(26415, 0.0041, 0.005, 0.0043), heldFor(26381, 0.0112, 0.0152, 0.0128)),
    housingMonth('2026-12-01', heldFor(26416, 0.0042, 0.0051, 0.0044), heldFor(26382, 0.0114, 0.0154, 0.0126)),
    housingMonth('2027-01-01', heldFor(26417, 0.0043, 0.0052, 0.0045)),
    housingMonth('2027-02-01', heldFor(26418, 0.0044, 0.0053, 0.0046)),
]);

//
// a set of scores that gives loss alone, as the listing gives a home-values
// model's: the stock scores and loss's parts null. And a home-values model's
// set from a report: its loss on each hold, and how many months its averages take
// in (#363)
//
const lossAlone = (loss) => ({ loss: loss, auc_up: null, auc_beats: null, acc_up: null, ...NO_PARTS });
const lossOf = (one, three, twelve) => ({ ...lossAlone(one), loss_3m: three, loss_12m: twelve });
const lossCounts = (one, three, twelve) => Object.fromEntries(Object.entries(lossOf(one, three, twelve)).map(([name, count]) => [name, count || 0]));

//
// tables-housing's history as the trainer writes it, from format 12 (#350): a
// row per monthly retrain, each built from scratch the first night after a
// housing market month counts, with the losses of the new version, the version
// in charge, the better simple guess and each guess, on its 3 test months
//
const HOUSING_SETS = ['attempt', 'live', 'baseline', 'no_change', 'carried'];
const HOUSING_HISTORY = ['day', 'month', 'kind', 'went_live', 'reason', 'attempt', 'held_out_months', 'training_months',
    'studied_months', 'stopping_months', 'started', 'training_seconds', 'total_seconds', 'zips', 'zips_3m', 'zips_12m',
    ...['', '_3m', '_12m'].flatMap((end) => HOUSING_SETS.map((set) => `${set}_loss${end}`))];

const HOUSING_NIGHTS = csv(HOUSING_HISTORY, [
    ['2026-11-20', '2026-10-01', 'monthly', 'true', 'ahead_of_baseline', '20261120_tables-housing',
        '2026-07-01 2026-08-01 2026-09-01', '123', '2026-03-01 2026-01-01 2026-02-01', '2026-04-01 2026-05-01 2026-06-01',
        '2026-11-21T09:40:12+00:00', '812.4', '905.1', '26300', '26290', '',
        0.0041, '', 0.0045, 0.0052, 0.0045,
        0.0108, '', 0.0131, 0.0153, 0.0131,
        '', '', '', '', ''],
    ['2026-12-21', '2026-11-01', 'monthly', 'false', 'behind_baseline', '20261221_tables-housing',
        '2026-08-01 2026-09-01 2026-10-01', '124', '2026-02-01 2026-03-01 2026-04-01', '2026-05-01 2026-06-01 2026-07-01',
        '2026-12-22T09:41:00+00:00', '820.2', '915.7', '26310', '26300', '',
        0.0047, 0.0043, 0.0044, 0.0051, 0.0044,
        0.0121, 0.0111, 0.0118, 0.0149, 0.0118,
        '', '', '', '', ''],
    ['2027-01-20', '2026-12-01', 'Monthly', 'False', 'same_for_every_zip', '20270120_tables-housing',
        '2026-09-01 2026-10-01 2026-11-01', '125', '', '', '', '', '', '26320', '26310', '',
        0.004, 0.0042, 0.0043, 0.005, 0.0043,
        '', '', '', '', '',
        '', '', '', '', ''],
]);

//
// tables-gnn-rates' history as the trainer writes it, from format 12 (#350):
// whether each night's new version reads the rates, and its four scores again
// with the rates hidden, empty where it does not read them
//
const RATES_HISTORY = ['day', 'kind', 'went_live', 'reason', 'attempt', 'rates',
    ...['attempt_', 'live_', 'baseline_', 'no_rates_'].flatMap((prefix) => SCORES.map((score) => `${prefix}${score}`))];

function ratesNight(day, reads, loss, without = ['', '', '', '']) {
    return [day, 'nightly', 'true', 'ahead_of_live', `${day.replace(/-/g, '')}_tables-gnn-rates`, reads,
        loss, 0.55, 0.52, 0.53, 1.62, 0.54, 0.51, 0.52, 1.66, 0.5, 0.5, 0.51, ...without];
}

const RATES_NIGHTS = csv(RATES_HISTORY, [
    ratesNight('2026-12-01', 'false', 1.6),
    ratesNight('2026-12-02', 'false', 1.61),
    ratesNight('2026-12-03', 'true', 1.59, [1.6, 0.54, 0.52, 0.52]),
    ratesNight('2026-12-04', 'True', 1.58, [1.61, 0.53, 0.51, 0.52]),
]);

//
// the rates a rates model's newest predictions read, as the listing gives them
// from format 12 (#350)
//
const RATES = {
    day: '2026-12-04',
    rates: [
        { series: 'apor_30y', level: 6.08, change_1w: -0.04, change_4w: -0.13, date: '2026-11-30' },
        { series: 'apor_15y', level: 5.39, change_1w: -0.03, change_4w: -0.11, date: '2026-11-30' },
        { series: 'prime', level: 7.5, change_1w: 0, change_4w: -0.25, date: '2026-12-02' },
    ],
};

//
// tables-housing's picks as the trainer writes them, from format 12 (#350): a
// row per ZIP code, any cell that holds a comma quoted -- a metro's name, often
// -- and a hold the version in charge does not predict left empty
//
const ZIP_HEADER = 'day,month,zip,city,county,metro,state,value,last_change,predicted_1m,predicted_3m,predicted_12m';
const ZIP_PICKS = [
    ZIP_HEADER,
    '2026-12-21,2026-11-01,10001,New York,New York County,"New York-Newark-Jersey City, NY-NJ-PA",NY,1251000,-0.0012,0.0008,0.0021,0.009',
    '2026-12-21,2026-11-01,02139,Cambridge,Middlesex County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350',
    '2026-12-21,2026-11-01,99950,Ketchikan,Ketchikan Gateway Borough,,AK,385000,0.001,0.0005,0.0012,',
    '2026-12-21,2026-11-01,00501,Holtsville,Suffolk County,"New York-Newark-Jersey City, NY-NJ-PA",NY,412300,0.002,0.001,0.003,0.012',
    '2026-12-21,2026-11-01,79936,,,,TX,231000,0.0005,0.0011,0.003,0.01',
].join('\n');

describe('a home-values model, by month, from format 12 on (#350)', () => {
    describe('its track record', () => {
        //
        // `count` months from October 2026 on, each written as its first day
        //
        const monthsFrom = (count) => [...Array(count).keys()].map((at) => {
            const month = 9 + at;

            return `${2026 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}-01`;
        });

        //
        // 15 months, October 2026 to December 2027, asked for with
        // `averageDays` -- or with none where it is undefined. The 1-month
        // loss is 1 to 15, no change's 21 on and carried forward's 11 on, so the
        // baseline is carried forward's. The 3-month hold is scored for the
        // oldest 13, its loss 101 on, and the 12-month hold for the oldest 3,
        // its loss 201 on
        //
        function fifteen(averageDays) {
            const asked = {
                kind: 'track-record',
                report: csv(HOUSING_TRACK, monthsFrom(15).map((month, at) => housingMonth(
                    month,
                    heldFor(26000 + at, at + 1, at + 21, at + 11),
                    at < 13 ? heldFor(25900 + at, 101 + at, 131 + at, 116 + at) : NOT_YET,
                    at < 3 ? heldFor(25800 + at, 201 + at, 231 + at, 216 + at) : NOT_YET,
                ))),
            };

            if (averageDays !== undefined) {
                asked.average_days = averageDays;
            }

            return run(asked).rows;
        }

        const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;
        const from = (first, last) => [...Array(last - first + 1).keys()].map((at) => first + at);

        it('keeps a row per month, keyed by its month, with both simple guesses\' scores beside the baseline\'s', () => {
            const rows = run({ kind: 'track-record', report: HOUSING_MONTHS }).rows;

            expect(rows.map((row) => row.day)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01']);
            expect(rows[0]).toEqual({
                day: '2026-10-01',
                month: '2026-10-01',
                version: HOUSING_VERSION,
                zips: 26414,
                zips_3m: 26380,
                zips_12m: null,
                score: lossOf(0.004, 0.011, null),
                baseline: lossOf(0.0042, 0.013, null),
                no_change: lossOf(0.0049, 0.015, null),
                carried: lossOf(0.0042, 0.013, null),
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
                average: lossOf(0.004, 0.011, null),
                average_counts: lossCounts(1, 1, 0),
                baseline_average: lossOf(0.0042, 0.013, null),
                baseline_average_counts: lossCounts(1, 1, 0),
                no_change_average: lossOf(0.0049, 0.015, null),
                carried_average: lossOf(0.0042, 0.013, null),
            });
        });

        it('averages both simple guesses over the same months as the model, and each longer hold over its own scored months', () => {
            const february = run({ kind: 'track-record', average_days: 20, report: HOUSING_MONTHS }).rows[4];

            expect(february).toMatchObject({ day: '2027-02-01', month: '2027-02-01', zips: 26418, zips_3m: null, average_counts: { loss: 5 } });
            expect(heldCounts(february)).toEqual({ '3m': 3, '12m': 0 });
            expect(february.average.loss).toBeCloseTo(0.0042, 10);
            expect(february.baseline_average.loss).toBeCloseTo(0.0044, 10);
            expect(february.no_change_average.loss).toBeCloseTo(0.0051, 10);
            expect(february.carried_average.loss).toBeCloseTo(0.0044, 10);
            expect(february.average.loss_3m).toBeCloseTo(0.0112, 10);
            expect(february.no_change_average.loss_3m).toBeCloseTo(0.0152, 10);
            expect(february.carried_average.loss_3m).toBeCloseTo(0.0128, 10);
            expect(february.average.loss_12m).toBeNull();
            expect(february.carried_average.loss_12m).toBeNull();
        });

        it.each([
            ['the listing\'s 20', 20],
            ['3', 3],
            ['none', undefined],
            ['null, as the pages send for no listing', null],
        ])('averages over its latest 12 scored months, sent with %s', (name, averageDays) => {
            const rows = fifteen(averageDays);
            const last = rows[14];

            expect(rows.map((row) => row.average_counts.loss)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 12, 12]);
            expect(rows[11].average.loss).toBeCloseTo(mean(from(1, 12)));
            expect(last.average.loss).toBeCloseTo(mean(from(4, 15)));
            expect(last.baseline_average.loss).toBeCloseTo(mean(from(14, 25)));
            expect(last.no_change_average.loss).toBeCloseTo(mean(from(24, 35)));
            expect(last.carried_average.loss).toBeCloseTo(mean(from(14, 25)));
        });

        it('averages its 3 and 12-month holds over their own latest 12 scored months, as a day hold is averaged', () => {
            const last = fifteen(20)[14];

            //
            // the 3-month hold is scored for the oldest 13 months: its latest 12
            // are the 2nd to the 13th
            //
            expect(last.average.loss_3m).toBeCloseTo(mean(from(102, 113)));
            expect(last.baseline_average.loss_3m).toBeCloseTo(mean(from(117, 128)));
            expect(last.no_change_average.loss_3m).toBeCloseTo(mean(from(132, 143)));
            expect(last.carried_average.loss_3m).toBeCloseTo(mean(from(117, 128)));
            expect(last.average.loss_12m).toBeCloseTo(mean(from(201, 203)));
            expect(last.no_change_average.loss_12m).toBeCloseTo(mean(from(231, 233)));
            expect(heldCounts(last)).toEqual({ '3m': 12, '12m': 3 });
        });

        it('keeps the later row of a month written twice, passes over a row with no month or one not on the calendar, and puts them oldest first', () => {
            const rows = run({
                kind: 'track-record',
                report: csv(HOUSING_TRACK, [
                    housingMonth('2026-11-01', heldFor(26415, 0.0041, 0.005, 0.0043)),
                    housingMonth('October', heldFor(1, 9, 9, 9)),
                    housingMonth('2026-13-01', heldFor(1, 9, 9, 9)),
                    housingMonth('2026-10-01', heldFor(26414, 0.009, 0.0049, 0.0042)),
                    housingMonth('2026-10-01', heldFor(26414, 0.004, 0.0049, 0.0042)),
                ]),
            }).rows;

            expect(rows.map((row) => [row.month, row.score.loss])).toEqual([['2026-10-01', 0.004], ['2026-11-01', 0.0041]]);
        });

        it.each([
            ['26418', 26418], ['0', 0], ['', null], ['2.5', null], ['-1', null], ['many', null],
        ])('reads a count of ZIP codes of %p as %p', (cell, zips) => {
            const [row] = run({ kind: 'track-record', report: csv(HOUSING_TRACK, [housingMonth('2026-10-01', [cell, 0.004, 0.0042, 0.0049, 0.0042])]) }).rows;

            expect(row.zips).toBe(zips);
        });

        it('goes by day where the header names a day, whether or not it names a month too, and averages over the days it is sent with', () => {
            const rows = run({
                kind: 'track-record',
                average_days: 2,
                report: csv(['day', 'month', 'loss'], [['2026-10-12', '2026-10-01', 1], ['2026-10-13', '2026-10-01', 2], ['2026-10-14', '2026-10-01', 3]]),
            }).rows;

            expect(rows.map((row) => row.day)).toEqual(['2026-10-12', '2026-10-13', '2026-10-14']);
            expect(rows[2]).toMatchObject({ month: '2026-10-01', average: { loss: 2.5 }, average_counts: { loss: 2 } });
        });

        it('never reads a column of minutes as months: the minutes model\'s 15 and 30-minute ones are its holds, and its plain ones its 5-minute hold (#361)', () => {
            const minutes = ['day', 'loss', 'loss_5m', 'loss_15m', 'loss_30m', 'baseline_loss', 'baseline_loss_5m', 'baseline_loss_15m', 'baseline_loss_30m', 'auc_up_15m'];
            const days = [...Array(22).keys()].map((at) => `2026-11-${String(at + 1).padStart(2, '0')}`);
            const rows = run({
                kind: 'track-record',
                report: csv(minutes, days.map((day, at) => [day, at + 1, 0.6, 0.61, 0.62, 0.7, 0.7, 0.7, 0.7, 0.5])),
            }).rows;
            const last = rows[21];

            expect(Object.keys(last.score).sort()).toEqual([...SCORES, ...PARTS, 'auc_up_15m', 'loss_15m', 'loss_30m'].sort());
            expect(Object.keys(last.baseline).sort()).toEqual([...SCORES, ...PARTS, 'loss_15m', 'loss_30m'].sort());
            expect(heldCounts(last)).toEqual({ '15m': 20, '30m': 20 });
            expect(last).not.toHaveProperty('month');
            expect(last.average_counts.loss).toBe(20);
            expect(last.average.loss).toBeCloseTo(mean(from(3, 22)));
        });
    });

    describe('in the listing', () => {
        //
        // tables-housing's holds, 1, 3 and 12 months, the 12-month hold not
        // scored yet
        //
        const HOLDS = {
            '1m': { days: 5, score: { loss: 0.0042 }, baseline: { loss: 0.0044 } },
            '3m': { days: 3, score: { loss: 0.0112 }, baseline: { loss: 0.0128 } },
            '12m': { days: 0, score: null, baseline: null },
        };

        function housing(overrides = {}) {
            return entry({
                name: 'tables-housing',
                task: 'home-values',
                description: 'Each ZIP code\'s home value',
                started: '2026-11-20',
                scored_days: 5,
                live: { since: '2026-11-21', kind: 'first', days: { training: 120, stopping: 3, first: '2016-04-01', last: '2026-06-01' } },
                attempts: { total: 1, went_live: 1 },
                score: { loss: 0.0042 },
                baseline: { loss: 0.0044 },
                holds: HOLDS,
                ...overrides,
            });
        }

        const read = (...models) => run({ kind: 'list', report: { format_version: 12, average_days: 20, ...listingOf(models) } });

        it('reads its holds of 1, 3 and 12 months, each as a day hold is read, and averages its latest 12 scored months, not the listing\'s 20', () => {
            const answer = read(housing(), entry());
            const [model, daily] = answer.models;

            expect(model.holds).toEqual({
                '1m': { days: 5, score: lossAlone(0.0042), baseline: lossAlone(0.0044) },
                '3m': { days: 3, score: lossAlone(0.0112), baseline: lossAlone(0.0128) },
                '12m': { days: 0, score: null, baseline: null },
            });
            expect(model.average_days).toBe(12);
            expect(daily.average_days).toBe(20);
            expect(answer.average_days).toBe(20);
            expect(model.live).toEqual({
                since: '2026-11-21', went_live_on: null, kind: 'first', days: { training: 120, stopping: 3, first: '2016-04-01', last: '2026-06-01' }, fine_tune: null,
            });
        });

        it('keeps `monthly`, a monthly retrain, as its live version\'s kind, as before for every other kind', () => {
            const kinds = read(
                housing({ live: { since: '2026-12-22', kind: 'monthly' } }),
                entry({ name: 'a', live: { since: '2026-12-01', kind: 'weekly' } }),
                entry({ name: 'b', live: { since: '2026-12-01', kind: 'Monthly' } }),
            ).models.map((model) => model.live.kind);

            expect(kinds).toEqual(['monthly', 'weekly', null]);
        });

        it('reads its holds in months alone, the minutes model\'s in minutes alone (#361), and every other model\'s in days alone', () => {
            const MINUTES = { '5m': { days: 20 }, '15m': { days: 20 }, '30m': { days: 18 } };
            const [model, daily, minutes] = read(
                housing({ holds: { ...HOLDS, ...MINUTES, '1d': HOLDS['1m'], combined: HOLDS['1m'] } }),
                entry({ holds: { '1d': { days: 30 }, '1m': { days: 5 }, '3m': { days: 3 }, '12m': { days: 0 }, ...MINUTES } }),
                entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: { ...HOLDS, ...MINUTES, '1d': { days: 20 }, combined: { days: 20 } } }),
            ).models;

            expect(Object.keys(model.holds)).toEqual(['1m', '3m', '12m']);
            expect(Object.keys(daily.holds)).toEqual(['1d']);
            expect(Object.keys(minutes.holds)).toEqual(['5m', '15m', '30m']);
            expect(minutes.average_days).toBe(20);
        });

        it('gives it no holds where the listing gives none in months', () => {
            expect(read(housing({ holds: { '1d': HOLDS['1m'] } })).models[0]).not.toHaveProperty('holds');
        });
    });

    describe('its history, a monthly retrain each month', () => {
        const rows = run({ kind: 'history', report: HOUSING_NIGHTS }).rows;

        it('reads each retrain\'s month, its months as a day model\'s days, its ZIP codes and both simple guesses\' losses', () => {
            expect(rows[0]).toEqual({
                day: '2026-11-20',
                month: '2026-10-01',
                kind: 'monthly',
                went_live: true,
                reason: 'ahead_of_baseline',
                version: '20261120_tables-housing',
                tested: '2026-11-21',
                from: null,
                from_tuned: false,
                charge: null,
                trained_again: null,
                started: '2026-11-21T09:40:12+00:00',
                training_seconds: 812.4,
                total_seconds: 905.1,
                trained_again_seconds: null,
                held_out_days: [],
                training_days: null,
                studied_days: [],
                stopping_days: [],
                skipped_days: [],
                pending_days: [],
                unpicked_days: [],
                trained_again_days: [],
                held_out_months: ['2026-07-01', '2026-08-01', '2026-09-01'],
                training_months: 123,
                studied_months: ['2026-01-01', '2026-02-01', '2026-03-01'],
                stopping_months: ['2026-04-01', '2026-05-01', '2026-06-01'],
                zips: 26300,
                zips_3m: 26290,
                zips_12m: null,
                attempt: lossOf(0.0041, 0.0108, null),
                live: lossOf(null, null, null),
                baseline: lossOf(0.0045, 0.0131, null),
                no_change: lossOf(0.0052, 0.0153, null),
                carried: lossOf(0.0045, 0.0131, null),
            });
        });

        it('keeps `monthly` as each night\'s kind, in capitals or not, never `nightly`, so none starts from the version before it', () => {
            expect(rows.map((row) => row.kind)).toEqual(['monthly', 'monthly', 'monthly']);
            expect(rows.map((row) => row.from)).toEqual([null, null, null]);
            expect(rows.map((row) => row.from_tuned)).toEqual([false, false, false]);
        });

        it('says the morning the version in charge took over, and why each was kept back', () => {
            expect(rows.map((row) => row.charge)).toEqual([null, '2026-11-21', '2026-11-21']);
            expect(rows.map((row) => [row.went_live, row.reason])).toEqual([
                [true, 'ahead_of_baseline'],
                [false, 'behind_baseline'],
                [false, 'same_for_every_zip'],
            ]);
            expect(rows[2]).toMatchObject({ tested: '2027-01-21', studied_months: [], stopping_months: [], started: null, attempt: lossOf(0.004, null, null) });
        });
    });
});

describe('the rates models, from format 12 on (#350)', () => {
    describe('in the listing', () => {
        const read = (rates) => run({ kind: 'list', report: { format_version: 12, ...listingOf([entry({ name: 'tables-gnn-rates', rates: rates })]) } }).models[0];

        it('keeps the rates its newest predictions read: their day, and each rate\'s level, changes and date', () => {
            expect(read(RATES).rates).toEqual(RATES);
        });

        it('gives none where the listing leaves them out, before the version in charge reads them', () => {
            expect(read(undefined)).not.toHaveProperty('rates');
            expect(run({ kind: 'list', report: listingOf([entry()]) }).models[0]).not.toHaveProperty('rates');
        });

        it('reads a rate\'s number or date it cannot read as none, keeps its series as text, and passes over one with no series', () => {
            const rates = read({
                day: ' 2026-12-04 ',
                rates: [{ series: ' prime ', level: '7.5', change_1w: 'flat', change_4w: null, date: 'Dec 2' }, { level: 6.08 }, { series: ' ' }, null, 'apor_30y'],
            }).rates;

            expect(rates).toEqual({ day: '2026-12-04', rates: [{ series: 'prime', level: 7.5, change_1w: null, change_4w: null, date: null }] });
        });

        it.each([
            ['null', null],
            ['not an object', 'prime'],
            ['a list', [RATES]],
            ['of no day', { rates: RATES.rates }],
            ['of a day that is not one', { ...RATES, day: 'Friday' }],
            ['not a list of rates', { ...RATES, rates: RATES.rates[0] }],
            ['no rates', { ...RATES, rates: [] }],
            ['no rate that names a series', { ...RATES, rates: [{ level: 6.08 }, { series: '' }] }],
        ])('gives none for rates that are %s', (name, rates) => {
            expect(read(rates)).not.toHaveProperty('rates');
        });
    });

    describe('in the history', () => {
        const rows = run({ kind: 'history', report: RATES_NIGHTS }).rows;

        it('reads whether each night\'s new version reads the rates, and its scores with them hidden, none where it does not read them', () => {
            expect(rows.map((row) => row.rates)).toEqual([false, false, true, true]);
            expect(rows[0].no_rates).toEqual({ loss: null, auc_up: null, auc_beats: null, acc_up: null, ...NO_PARTS });
            expect(rows[2].no_rates).toEqual({ loss: 1.6, auc_up: 0.54, auc_beats: 0.52, acc_up: 0.52, ...NO_PARTS });
            expect(rows[2].attempt).toEqual({ loss: 1.59, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, ...NO_PARTS });
        });

        it('names each night\'s new version from its attempt, and says why it went live', () => {
            expect(rows.map((row) => row.version)).toEqual([
                '20261201_tables-gnn-rates', '20261202_tables-gnn-rates', '20261203_tables-gnn-rates', '20261204_tables-gnn-rates',
            ]);
            expect(rows.map((row) => row.reason)).toEqual(['ahead_of_live', 'ahead_of_live', 'ahead_of_live', 'ahead_of_live']);
        });

        it('reads an options rates model\'s scores with the rates hidden, its own four', () => {
            const [row] = run({
                kind: 'history',
                report: 'day,kind,went_live,rates,attempt_loss,no_rates_loss,no_rates_profit_auc,no_rates_top10_gain,no_rates_top10_wins\n2026-12-03,nightly,true,true,0.84,0.86,0.54,0.028,5.9',
            }).rows;

            expect(row.no_rates).toEqual({ loss: 0.86, auc_up: null, auc_beats: null, acc_up: null, ...NO_PARTS, profit_auc: 0.54, top10_gain: 0.028, top10_wins: 5.9 });
        });

        it.each([
            ['true', true], ['True', true], ['1', true],
            ['false', false], ['FALSE', false], ['0', false],
            ['', null], ['maybe', null],
        ])('reads a rates cell of %p as %p, as trained_again is read', (cell, rates) => {
            const [row] = run({ kind: 'history', report: `day,kind,went_live,rates\n2026-12-03,nightly,true,${cell}` }).rows;

            expect(row.rates).toBe(rates);
        });

        it.each([
            'first', 'ahead_of_baseline', 'behind_baseline', 'ahead_of_live', 'behind_live', 'same_for_every_stock', 'same_for_every_zip',
        ])('keeps a reason of %p', (reason) => {
            const [row] = run({ kind: 'history', report: `day,kind,went_live,reason\n2026-12-03,nightly,true,${reason}` }).rows;

            expect(row.reason).toBe(reason);
        });

        it.each([['empty', ''], ['in capitals', 'AHEAD_OF_LIVE'], ['one it does not know', 'bored']])('reads a reason that is %s as none', (name, reason) => {
            const [row] = run({ kind: 'history', report: `day,kind,went_live,reason\n2026-12-03,nightly,true,${reason}` }).rows;

            expect(row.reason).toBeNull();
        });

        it('reads an empty attempt as no name, and a history without these columns as before, with none of them', () => {
            const [unnamed] = run({ kind: 'history', report: 'day,kind,went_live,attempt\n2026-12-03,nightly,true,' }).rows;
            const [before] = run({ kind: 'history', report: 'day,kind,went_live,attempt_loss\n2026-12-03,nightly,true,1.6' }).rows;

            expect(unnamed.version).toBeNull();
            ['version', 'reason', 'rates', 'no_rates', 'month', 'held_out_months', 'training_months', 'zips', 'no_change', 'carried']
                .forEach((key) => expect(before).not.toHaveProperty(key));
        });
    });

    describe('in the track record', () => {
        it('names the version that predicted each day, none for an empty cell, and only where the record has the column', () => {
            const rows = run({ kind: 'track-record', report: csv(['version', ...TRACK_HEADER], [['20261203_tables-gnn-rates', ...trackRow('2026-12-04', 1.6)], ['', ...trackRow('2026-12-07', 1.6)]]) }).rows;
            const [before] = run({ kind: 'track-record', report: csv(TRACK_HEADER, [trackRow('2026-12-04', 1.6)]) }).rows;

            expect(rows.map((row) => row.version)).toEqual(['20261203_tables-gnn-rates', null]);
            expect(before).not.toHaveProperty('version');
            expect(before).not.toHaveProperty('no_change_average');
        });
    });
});

describe('a home-values model\'s picks, the zip-picks kind (#350)', () => {
    it('reads every ZIP code\'s predictions, in ZIP code order, each ZIP code as text, so 02139 keeps its leading zero', () => {
        const answer = run({ kind: 'zip-picks', name: 'tables-housing', report: ZIP_PICKS });

        expect(answer.name).toBe('tables-housing');
        expect(answer.rows.map((row) => row.zip)).toEqual(['00501', '02139', '10001', '79936', '99950']);
        expect(answer.rows[1]).toEqual({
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
    });

    it('reads a hold it does not predict as none, never 0, and a place the housing market leaves unnamed as empty', () => {
        const rows = run({ kind: 'zip-picks', report: ZIP_PICKS }).rows;
        const byZip = (zip) => rows.find((row) => row.zip === zip);

        expect(byZip('99950')).toMatchObject({ metro: '', state: 'AK', predicted_3m: 0.0012, predicted_12m: null });
        expect(byZip('79936')).toMatchObject({ city: '', county: '', metro: '', state: 'TX', value: 231000 });
        expect(byZip('10001').last_change).toBe(-0.0012);
    });

    it.each([
        ['that lost its leading zero', '2139'],
        ['of six digits', '021390'],
        ['of nine', '02139-4307'],
        ['that is not digits', 'ABCDE'],
        ['that is empty', ''],
    ])('passes over a row whose ZIP code is %s', (name, zip) => {
        const rows = run({ kind: 'zip-picks', report: `${ZIP_PICKS}\n2026-12-21,2026-11-01,${zip},Cambridge,Middlesex County,,MA,1,0,0,0,0` }).rows;

        expect(rows.map((row) => row.zip)).toEqual(['00501', '02139', '10001', '79936', '99950']);
    });

    it('reads a cell it cannot read as none, and keeps a row with a ZIP code whatever else it lacks', () => {
        const [row] = run({ kind: 'zip-picks', report: `${ZIP_HEADER}\n soon , ,02139` }).rows;

        expect(row).toEqual({
            day: null,
            month: null,
            zip: '02139',
            city: '',
            county: '',
            metro: '',
            state: '',
            value: null,
            last_change: null,
            predicted_1m: null,
            predicted_3m: null,
            predicted_12m: null,
        });
    });

    it.each([
        ['answered with null', null],
        ['empty', ''],
        ['a header alone', ZIP_HEADER],
        ['with no row that has a ZIP code', `${ZIP_HEADER}\n2026-12-21,2026-11-01,,Cambridge`],
        ['with no ZIP code column', 'day,month,city\n2026-12-21,2026-11-01,Cambridge'],
        ['not text', { rows: [] }],
    ])('gives none for picks %s', (name, report) => {
        expect(run({ kind: 'zip-picks', report: report }).rows).toBeNull();
    });
});

describe('csv cells in quotes, read as python\'s csv module reads them (#350)', () => {
    const picked = (line) => run({ kind: 'zip-picks', report: `${ZIP_HEADER}\n${line}` }).rows[0];

    it('reads a quoted cell whole, the comma in it too, and keeps the columns after it in place', () => {
        expect(picked('2026-12-21,2026-11-01,02139,Cambridge,Middlesex County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350'))
            .toMatchObject({ metro: 'Boston-Cambridge-Newton, MA-NH', state: 'MA', value: 905120, last_change: 0.0031, predicted_12m: 0.035 });
    });

    it('reads two quotes in a row inside a quoted cell as one, and a cell of a comma alone as a comma', () => {
        expect(picked('2026-12-21,2026-11-01,02139,"The ""Port""","Middlesex County",",",MA,905120,0.0031,0.0042,0.0110,0.0350'))
            .toMatchObject({ city: 'The "Port"', county: 'Middlesex County', metro: ',', state: 'MA', value: 905120 });
    });

    it('reads a quoted empty cell as empty, and a quoted number as the number', () => {
        expect(picked('2026-12-21,2026-11-01,"02139","","",,MA,"905120",0.0031,0.0042,"",0.0350'))
            .toMatchObject({ zip: '02139', city: '', county: '', value: 905120, predicted_3m: null, predicted_12m: 0.035 });
    });

    it('reads a quote that is never closed as holding the rest of the line', () => {
        expect(picked('2026-12-21,2026-11-01,02139,"Cambridge,Middlesex County,MA,905120'))
            .toMatchObject({ zip: '02139', city: 'Cambridge,Middlesex County,MA,905120', county: '', value: null });
    });

    it('reads a quote inside a cell that is not quoted as a quote, and the cells after it in place, as it always has', () => {
        const [night] = run({ kind: 'history', report: 'day,kind,went_live,attempt,attempt_loss,live_loss,baseline_loss\n2026-10-26,nightly,false,pt-gnn 5" run,1.6,1.62,1.66' }).rows;
        const [pick] = run({ kind: 'option-picks', report: 'day,hold,rank,ticker,contract,call_put,strike,chance\n2026-10-30,1,1,AAPL,AAPL 5" C,C,200,0.61' }).rows;

        expect(night).toMatchObject({ version: 'pt-gnn 5" run', attempt: { loss: 1.6 }, live: { loss: 1.62 }, baseline: { loss: 1.66 } });
        expect(pick).toMatchObject({ contract: 'AAPL 5" C', call_put: 'c', strike: 200, chance: 0.61 });
        expect(picked('2026-12-21,2026-11-01,02139,Cambridge 5" Sq,Middlesex County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350'))
            .toMatchObject({ city: 'Cambridge 5" Sq', county: 'Middlesex County', metro: 'Boston-Cambridge-Newton, MA-NH', state: 'MA', value: 905120, predicted_12m: 0.035 });
    });

    it('reads on after a quoted cell\'s closing quote to the comma, and a quote after a space as a quote', () => {
        expect(picked('2026-12-21,2026-11-01,02139,"Cambridge"port, "Middlesex, County",MA'))
            .toMatchObject({ city: 'Cambridgeport', county: '"Middlesex', metro: 'County"', state: 'MA' });
    });

    it('reads a quoted cell in every report, a history\'s and a track record\'s too', () => {
        const [night] = run({ kind: 'history', report: 'day,kind,went_live,attempt,attempt_loss\n2026-10-26,nightly,false,"20261026_pt-gnn, again",1.6' }).rows;
        const [day] = run({ kind: 'track-record', report: '"day",version,loss\n"2026-10-12","20261009_pt-gnn",1.6' }).rows;

        expect(night).toMatchObject({ version: '20261026_pt-gnn, again', attempt: { loss: 1.6 } });
        expect(day).toMatchObject({ day: '2026-10-12', version: '20261009_pt-gnn', score: { loss: 1.6 } });
    });

    it('splits a line with no quote on every comma, as before, so a comma left unquoted moves the cells after it', () => {
        expect(picked('2026-12-21,2026-11-01,02139,Cambridge,Middlesex County,Boston-Cambridge-Newton, MA-NH,MA,905120'))
            .toMatchObject({ metro: 'Boston-Cambridge-Newton', state: 'MA-NH', value: null });
    });
});

describe('a format 11 report, which reads as before (#350)', () => {
    it('reads a format 11 listing as before: holds in days, the listing\'s average_days, and no rates -- but the minutes model\'s holds, which are read now (#361)', () => {
        const holds = {
            '1d': { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } },
            '5d': { days: 25, score: { loss: 1.62 }, baseline: { loss: 1.66 } },
            '20d': { days: 0, score: null, baseline: null },
            combined: { days: 0, score: null, baseline: null },
        };
        const answer = run({
            kind: 'list',
            report: {
                format_version: 11,
                average_days: 20,
                ...listingOf([
                    entry({ name: 'tables-gnn', live: { since: '2026-11-30', kind: 'weekly' }, holds: holds }),
                    entry({ name: 'tables-minutes', task: 'next-5-minutes', live: { since: '2026-11-06', kind: 'first' }, holds: { '5m': holds['1d'] } }),
                ]),
            },
        });
        expect(answer.models[0]).toEqual({
            name: 'tables-gnn',
            task: 'direction',
            description: 'A graph model',
            started: '2026-09-01',
            retired: null,
            scored_days: 30,
            average_days: 20,
            live: { since: '2026-11-30', went_live_on: null, kind: 'weekly', days: null, fine_tune: null },
            attempts: { total: 30, went_live: 4 },
            score: { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54, ...NO_PARTS },
            baseline: { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52, ...NO_PARTS },
            down: null,
            behind: [],
            holds: {
                '1d': { days: 30, score: lossAlone(1.6), baseline: lossAlone(1.66) },
                '5d': { days: 25, score: lossAlone(1.62), baseline: lossAlone(1.66) },
                '20d': { days: 0, score: null, baseline: null },
                combined: { days: 0, score: null, baseline: null },
            },
        });
        expect(answer.models[1].holds).toEqual({ '5m': { days: 30, score: lossAlone(1.6), baseline: lossAlone(1.66) } });
        expect(answer.models[1]).not.toHaveProperty('rates');
        expect(answer.models[1]).toMatchObject({ name: 'tables-minutes', average_days: 20, live: { since: '2026-11-06', kind: 'first', days: null, fine_tune: null } });
    });

    it('reads a format 11 track record and history as before, adding only `version` and `reason`, from the columns they always had', () => {
        const [day] = run({ kind: 'track-record', report: csv(['day', 'version', ...TRACK_HEADER.slice(1)], [['2026-12-04', '20261203_tables-gnn', ...trackRow('', 1.6).slice(1)]]) }).rows;
        const [night] = run({ kind: 'history', report: 'day,kind,went_live,reason,attempt,attempt_loss\n2026-12-03,nightly,true,ahead_of_live,20261203_tables-gnn,1.6' }).rows;

        expect(Object.keys(day).sort()).toEqual(['average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'day', 'down_days', 'down_hold', 'down_in_a_row', 'score', 'version']);
        expect(Object.keys(night).filter((key) => ['version', 'reason', 'rates', 'no_rates', 'month', 'zips', 'no_change', 'carried'].includes(key)))
            .toEqual(['version', 'reason']);
        expect(day.average).toEqual({ loss: 1.6, auc_up: 0.55, auc_beats: 0.52, acc_up: 0.53, ...NO_PARTS });
    });
});

//
// a set of columns, and the baseline's of each after them, as a track record
// writes a hold's (#361)
//
const withBaselines = (scores) => [...scores, ...scores.map((score) => `baseline_${score}`)];

describe('the model of 5-minute moves, whose holds are minutes (#361)', () => {
    describe('in the listing', () => {
        const ONE = { loss: 1.3854, auc_up: 0.515, auc_beats: 0.501, acc_up: 0.522, top10_gain: -0.0021, top10_wins: 2.2 };
        const BASE = { loss: 1.3861, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.527, top10_gain: -0.0015, top10_wins: 2.5 };
        const MINUTE_HOLDS = {
            '5m': { days: 21, score: ONE, baseline: BASE },
            '15m': { days: 20, score: { ...ONE, loss: 1.3876 }, baseline: { ...BASE, loss: 1.3863 } },
            '30m': { days: 0, score: null, baseline: null },
        };

        const read = (holds, task = 'next-5-minutes') => run({
            kind: 'list',
            report: { format_version: 12, average_days: 20, ...listingOf([entry({ name: 'tables-minutes', task: task, holds: holds })]) },
        }).models[0];

        it('reads its 5, 15 and 30-minute holds, each as a hold of days is read, over the listing\'s average_days', () => {
            const model = read(MINUTE_HOLDS);

            expect(model.holds).toEqual({
                '5m': { days: 21, score: { ...ONE, ...NO_PARTS }, baseline: { ...BASE, ...NO_PARTS } },
                '15m': { days: 20, score: { ...ONE, loss: 1.3876, ...NO_PARTS }, baseline: { ...BASE, loss: 1.3863, ...NO_PARTS } },
                '30m': { days: 0, score: null, baseline: null },
            });
            expect(model.average_days).toBe(20);
        });

        it.each(['next-day-move', 'option-picks', 'home-values', 'next-5-minutes-again'])('reads none of them for a model of the task %s', (task) => {
            expect(read(MINUTE_HOLDS, task)).not.toHaveProperty('holds');
        });

        it('passes over a hold it does not know and one that is not an object, and reads what it cannot as none', () => {
            expect(read({ '5m': { days: 'some', score: 'high', baseline: [1, 2] }, '15m': 'soon', '60m': MINUTE_HOLDS['5m'] }).holds)
                .toEqual({ '5m': { days: 0, score: null, baseline: null } });
        });

        it.each([
            ['null', null],
            ['not given', undefined],
            ['a list', [MINUTE_HOLDS['5m']]],
            ['of days and months alone', { '5d': MINUTE_HOLDS['5m'], combined: MINUTE_HOLDS['5m'], '3m': MINUTE_HOLDS['5m'] }],
        ])('gives it no holds for ones that are %s', (name, holds) => {
            expect(read(holds)).not.toHaveProperty('holds');
        });
    });

    describe('in its track record', () => {
        //
        // its columns as the trainer writes them: its scores and the baseline's on
        // the 5-minute hold, then the same again for 15 and 30 minutes. Loss adds
        // up two parts, and there is no size of the move
        //
        const MINUTE_SCORES = [...SCORES, 'top10_gain', 'top10_wins', 'up_log_loss', 'beats_log_loss'];
        const ENDS = ['', '_15m', '_30m'];
        const HEADER = ['day', 'version', ...ENDS.flatMap((end) => withBaselines(MINUTE_SCORES).map((name) => `${name}${end}`))];

        //
        // a hold's cells on a day its loss is `loss` and the baseline's `base`: its
        // parts add up to it, and the rest are fixed
        //
        const cellsAt = (loss, base) => [
            loss, 0.515, 0.501, 0.522, -0.0021, 2.2, loss - 0.6931, 0.6931,
            base, 0.5, 0.5, 0.527, -0.0015, 2.5, base - 0.6931, 0.6931,
        ];

        //
        // `count` days of November 2026, the 5-minute loss 1 on, the 15-minute 101
        // on and the 30-minute 201 on, each against a baseline 50 higher. The
        // 30-minute hold's cells are empty past the first `thirty` days
        //
        const linesOf = (count, thirty = count) => [...Array(count).keys()].map((at) => [
            `2026-11-${String(at + 1).padStart(2, '0')}`, '20261030_tables-minutes',
            ...cellsAt(1 + at, 51 + at),
            ...cellsAt(101 + at, 151 + at),
            ...(at < thirty ? cellsAt(201 + at, 251 + at) : Array(2 * MINUTE_SCORES.length).fill('')),
        ]);
        const recordOf = (lines) => run({ kind: 'track-record', name: 'tables-minutes', average_days: 20, report: csv(HEADER, lines) }).rows;

        const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;
        const from = (first, last) => [...Array(last - first + 1).keys()].map((at) => first + at);

        it('reads its 5-minute hold off the plain columns, and its 15 and 30-minute holds off their own, the baseline\'s too', () => {
            const [row] = recordOf(linesOf(1));

            expect(row.score).toMatchObject({ loss: 1, loss_15m: 101, loss_30m: 201, auc_up_15m: 0.515, acc_up_30m: 0.522, top10_gain_15m: -0.0021, top10_wins_30m: 2.2 });
            expect(row.score.up_log_loss_15m).toBeCloseTo(100.3069, 10);
            expect(row.score.beats_log_loss_30m).toBe(0.6931);
            expect(row.baseline).toMatchObject({ loss: 51, loss_15m: 151, loss_30m: 251, top10_wins_15m: 2.5 });
            expect(row).not.toHaveProperty('month');
        });

        it('averages each hold over its latest 20 days, and says over how many each longer one is', () => {
            const last = recordOf(linesOf(25))[24];

            expect(last.average_counts.loss).toBe(20);
            expect(heldCounts(last)).toEqual({ '15m': 20, '30m': 20 });
            expect(last.average.loss).toBeCloseTo(mean(from(6, 25)));
            expect(last.average.loss_15m).toBeCloseTo(mean(from(106, 125)));
            expect(last.average.loss_30m).toBeCloseTo(mean(from(206, 225)));
            expect(last.baseline_average.loss_15m).toBeCloseTo(mean(from(156, 175)));
        });

        it('averages a hold over the days that have it alone, and over none until one does', () => {
            const some = recordOf(linesOf(10, 4))[9];
            const none = recordOf(linesOf(3, 0))[2];

            expect(heldCounts(some)).toEqual({ '15m': 10, '30m': 4 });
            expect(some.average.loss_30m).toBeCloseTo(mean(from(201, 204)));
            expect(heldCounts(none)).toEqual({ '15m': 3, '30m': 0 });
            expect([none.score.loss_30m, none.average.loss_30m, none.baseline_average.loss_30m]).toEqual([null, null, null]);
        });

        it('reads its days oldest first, in whatever order they are written', () => {
            expect(recordOf(linesOf(25).reverse())).toEqual(recordOf(linesOf(25)));
        });

        it('gives loss two parts that add up to it on each hold, and no size of the move', () => {
            const last = recordOf(linesOf(25))[24];

            ENDS.forEach((end) => {
                [last.average, last.baseline_average].forEach((set) => {
                    expect(set[`up_log_loss${end}`] + set[`beats_log_loss${end}`]).toBeCloseTo(set[`loss${end}`], 10);
                });
            });
            expect(last.average.move_pinball).toBeNull();
            expect(last.average).not.toHaveProperty('move_pinball_15m');
        });
    });
});

describe('tables-gnn-prices\' reports, where all it doesn\'t predict is empty (#361)', () => {
    describe('its track record', () => {
        //
        // the columns every Stock moves model's has: the plain ones, the 1, 5 and
        // 20-day holds', and Combined's, which has no top 10
        //
        const STOCK = [...SCORES, ...PARTS, 'top10_gain', 'top10_wins'];
        const COMBINED = [...SCORES, ...PARTS];
        const HEADER = ['day', 'version',
            ...['', '_1d', '_5d', '_20d'].flatMap((end) => withBaselines(STOCK).map((name) => `${name}${end}`)),
            ...withBaselines(COMBINED).map((name) => `${name}_combined`)];

        //
        // a day its size of the move scored `move` against the baseline's `base`:
        // the plain columns and the 1-day hold's, which are the same, loss's other
        // two parts the baseline's. The top 10's cells and the longer holds' are
        // empty
        //
        const cellsAt = (move) => [1.3862 + move, 0.5, 0.5, 0.518, 0.6931, 0.6931, move, '', ''];
        const dayOf = (day, move, base) => {
            const one = [...cellsAt(move), ...cellsAt(base)];

            return [day, '20261211_tables-gnn-prices', ...one, ...one, ...Array(4 * STOCK.length + 2 * COMBINED.length).fill('')];
        };

        const read = (lines) => run({ kind: 'track-record', name: 'tables-gnn-prices', average_days: 20, report: csv(HEADER, lines) }).rows;
        const [, , last] = read([dayOf('2026-12-11', 0.26, 0.264), dayOf('2026-12-14', 0.262, 0.266), dayOf('2026-12-15', 0.258, 0.262)]);

        it('averages its size of the move and its loss over the days scored, beside the baseline\'s, alike on the 1-day hold', () => {
            expect(last.average_counts.loss).toBe(3);
            expect(last.average.move_pinball).toBeCloseTo(0.26, 10);
            expect(last.baseline_average.move_pinball).toBeCloseTo(0.264, 10);
            expect(last.average.loss).toBeCloseTo(1.6462, 10);
            expect(last.average.move_pinball_1d).toBe(last.average.move_pinball);
            expect([last.average.up_log_loss, last.average.beats_log_loss]).toEqual([last.baseline_average.up_log_loss, last.baseline_average.beats_log_loss]);
        });

        it('reads the holds and the top 10 it has no score on as none, over no days', () => {
            expect(heldCounts(last)).toEqual({ '1d': 3, '5d': 0, '20d': 0, combined: 0 });
            ['loss_5d', 'move_pinball_20d', 'loss_combined', 'top10_gain', 'top10_wins_1d'].forEach((key) => {
                expect([key, last.score[key], last.average[key], last.baseline_average[key]]).toEqual([key, null, null, null]);
            });
        });

        it('has no day before its first is scored, when its record is a header alone', () => {
            expect(read([])).toEqual([]);
        });
    });

    it('is listed with every hold the api gives it, the three it will never have among them, as scores.js leaves those out', () => {
        const none = { days: 0, score: null, baseline: null };
        const model = run({
            kind: 'list',
            report: {
                format_version: 12,
                average_days: 20,
                ...listingOf([entry({
                    name: 'tables-gnn-prices',
                    task: 'next-day-move',
                    scored_days: 0,
                    live: { since: '2026-12-11', kind: 'first', days: { training: 400, stopping: 100, first: '2024-12-05', last: '2026-12-04' } },
                    score: null,
                    baseline: null,
                    holds: { '1d': none, '5d': none, '20d': none, combined: none },
                })]),
            },
        }).models[0];

        expect(model.holds).toEqual({ '1d': none, '5d': none, '20d': none, combined: none });
        expect(model).toMatchObject({ scored_days: 0, score: null, baseline: null, live: { kind: 'first', days: { training: 400, stopping: 100 } } });
    });

    it('reads its first attempt: 400 days trained on, 100 of validation, 3 of test, 1 not in yet and 2 left out', () => {
        const [first] = pricesHistoryOf(1);
        const spans = ['studied_days', 'stopping_days', 'held_out_days', 'pending_days']
            .map((key) => [key, first[key].length, first[key][0], first[key][first[key].length - 1]]);

        expect(spans).toEqual([
            ['studied_days', 400, '2024-12-05', '2026-07-14'],
            ['stopping_days', 100, '2026-07-16', '2026-12-04'],
            ['held_out_days', 3, '2026-12-08', '2026-12-10'],
            ['pending_days', 1, '2026-12-11', '2026-12-11'],
        ]);
        expect(first.unpicked_days).toEqual(['2026-07-15', '2026-12-07']);
        expect(first).toMatchObject({
            kind: 'weekly',
            went_live: true,
            reason: 'ahead_of_baseline',
            version: '20261211_tables-gnn-prices',
            tested: '2026-12-12',
            charge: null,
            from: null,
            training_days: 500,
            skipped_days: [],
            trained_again: false,
            total_seconds: 2.1,
        });
        expect([first.attempt.move_pinball, first.baseline.move_pinball, first.live.move_pinball]).toEqual([0.2599, 0.2637, null]);
    });
});

//
// the pairs task as a format 13 listing names it (#365), and the types of model
// the listing names
//
const PAIRS_TASK = {
    id: 'option-pairs',
    name: 'Option pairs',
    description: 'Pairs of S&P 500 options, a call and a put on the same stock, picked to do better than the night’s other pairs: bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 or 30 trading days later, scored once the sell day’s prices are in.',
    scores: ['loss', 'top10_right', 'top10_gain', 'top10_wins'],
};
const MODEL_TYPES = [
    { id: 'gnn', name: 'Graph neural network' },
    { id: 'rnn', name: 'Recurrent neural network' },
    { id: 'linear', name: 'Linear regression' },
    { id: 'formula', name: 'Formula' },
];

//
// a pairs model's scores, in the order the trainer writes them, and what a set
// of them reads as beside them: the stock scores and loss's parts, which it
// has none of, null, as an options model's are
//
const PAIR_SCORES = ['loss', 'top10_right', 'top10_gain', 'top10_wins'];
const NO_STOCK = { auc_up: null, auc_beats: null, acc_up: null, ...NO_PARTS };

//
// tables-pairs as a format 13 listing gives it before its first result: its 20
// and 30-day holds with no scored night, no scores, and a check on each hold
//
function pairsEntry(overrides = {}) {
    return entry({
        name: 'tables-pairs',
        task: 'option-pairs',
        type: 'formula',
        description: 'Finds S&P 500 stocks whose options are priced for smaller moves than the stock usually makes, to buy a call and a put together',
        started: '2026-12-14',
        scored_days: 0,
        live: { since: '2026-12-14', kind: 'first', days: null, fine_tune: null },
        attempts: { total: 1, went_live: 1 },
        score: null,
        baseline: null,
        down: null,
        behind: [{ days: 20, in_a_row: null, limit: 5, hold: 20 }, { days: 20, in_a_row: null, limit: 5, hold: 30 }],
        holds: { '20d': { days: 0, score: null, baseline: null }, '30d': { days: 0, score: null, baseline: null } },
        ...overrides,
    });
}

//
// a format 13 listing of `models`: the task of stock moves and the pairs task,
// and the types of model, each of `extra` in place of the listing's own
//
function thirteen(models, extra = {}) {
    return run({
        kind: 'list',
        report: {
            format_version: 13,
            average_days: 20,
            types: MODEL_TYPES,
            ...listingOf(models, [{ id: 'next-day-move', name: 'Stock moves', description: '' }, PAIRS_TASK]),
            ...extra,
        },
    });
}

//
// the nights tables-pairs' go-live check tested each hold on: the newest 20
// with a 20-day result, Oct 14 to Nov 11, and the 17 with a 30-day result, Oct
// 5 to Oct 28 -- the issue's table. Oct 16 is in neither
//
const TWENTY_NIGHTS = weekdaysFrom(21, '2026-10-14').filter((day) => day !== '2026-10-16');
const THIRTY_NIGHTS = weekdaysFrom(18, '2026-10-05').filter((day) => day !== '2026-10-16');

//
// tables-pairs' history as the trainer writes it, from format 13 (#365): a row
// per go-live check, its scores the 20-day hold's and again, ending `_30d`, the
// 30-day hold's. The check on the night of Fri Dec 11 went live: a formula
// learns nothing, so it has no days to train on, and there was no live version
// to test it against. Its top 10 got 7.3 of 10 right on the 20-day hold, and
// gained +12.7% where all 100 pairs lost 5.4%, and on the 30-day hold 7.5 and
// +38.6%, against +3.0%
//
const PAIRS_HISTORY = ['day', 'kind', 'went_live', 'reason', 'attempt', 'held_out_days', 'held_out_days_30d', 'training_days',
    'studied_days', 'started', 'training_seconds', 'total_seconds',
    ...['', '_30d'].flatMap((end) => ['attempt', 'live', 'baseline'].flatMap((set) => PAIR_SCORES.map((score) => `${set}_${score}${end}`)))];
const PAIRS_NIGHTS = csv(PAIRS_HISTORY, [[
    '2026-12-11', 'check', 'true', 'ahead_of_baseline', '20261211_tables-pairs', TWENTY_NIGHTS.join(' '), THIRTY_NIGHTS.join(' '), '',
    '', '2026-12-12T09:41:07+00:00', '', '41.6',
    0.6712, 7.3, 0.127, 6.8, '', '', '', '', 0.6931, 5, -0.054, 4.6,
    0.6698, 7.5, 0.386, 7.1, '', '', '', '', 0.6931, 5, 0.03, 4.9,
]]);

//
// a pairs model's track record as the trainer writes it, from format 13
// (#365): each night's version and checks, then how many pairs each hold
// graded, what all of them made, and its scores and the baseline's -- the
// 20-day hold's in the plain columns, and again for each hold under its ending
//
const PAIR_HOLD = ['pairs', 'all_gain', ...withBaselines(PAIR_SCORES)];
const PAIRS_TRACK = ['day', 'version', 'down_days', 'down_in_a_row', 'down_hold',
    ...['', '_20d', '_30d'].flatMap((end) => PAIR_HOLD.map((name) => `${name}${end}`))];

//
// a hold's cells on a night its top 10 got `right` of 10 right and gained
// `gain`, and its `pairs` pairs `all`: the top 10's loss and wins fixed, and
// the baseline's a coin flip's loss and 5 right, the gain of all of them, and
// 4.6 wins -- or empty cells, for a hold whose result is not in yet
//
const pairCells = (right, gain, all, pairs = 100) => [pairs, all, 0.6702, right, gain, 6, 0.6931, 5, all, 4.6];
const NOT_IN = Array(PAIR_HOLD.length).fill('');

function pairsNight(day, twenty, thirty = null) {
    const plain = pairCells(...twenty);

    return [day, '20261211_tables-pairs', '', '', '', ...plain, ...plain, ...(thirty ? pairCells(...thirty) : NOT_IN)];
}

//
// 25 nights from 2026-10-01, a weekday each: on the 20-day hold the top 10 got
// 5.0 right on, a tenth more each night, and gained 10% on, a point more each
// night, where all 100 lost 3%; on the 30-day hold 6.0 on and 30% on, where all
// 100 gained 2% -- in for the oldest 15 nights alone, as the newest 10's 30-day
// results are not in yet
//
const PAIRS_RECORD = csv(PAIRS_TRACK, weekdaysFrom(25, '2026-10-01').map((day, at) => pairsNight(
    day,
    [5 + at / 10, 0.1 + at / 100, -0.03],
    at < 15 ? [6 + at / 10, 0.3 + at / 100, 0.02] : null,
)));

//
// tables-pairs' file of the night's pairs, as the api answers it (#365): a row
// per stock, each contract's name holding spaces. MU is the night's best, the
// issue's row, then DELL and AMD; AAPL and BRK.B are in the 100 but not the 10
// best; and ABBV and XOM are outside the 100, with no rank and no chance
//
const PAIR_HEADER = 'day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,stock_price,last_bid,last_ask,priced_move,usual_move,chance';
const PAIRS_FILE = [
    PAIR_HEADER,
    '2026-12-11,,XOM,XOM   270219C00110000,XOM   270219P00110000,110.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,112.27,8.71,8.95,0.0161,0.0149,',
    '2026-12-11,37,AAPL,AAPL  270219C00235000,AAPL  270219P00235000,235.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,236.12,18.05,18.4,0.0172,0.0168,0.4901',
    '2026-12-11,2,DELL,DELL  270219C00140000,DELL  270219P00140000,140.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,141.1,16.05,16.4,0.0251,0.0322,0.6488',
    '2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,182.7,189.5,0.0343,0.0424,0.6502',
    '2026-12-11,61,BRK.B,BRKB  270219C00490000,BRKB  270219P00490000,490.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,489.3,29.1,29.6,0.0124,0.0118,0.4812',
    '2026-12-11,,ABBV,ABBV  270219C00230000,ABBV  270219P00230000,230.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,228.4,17.2,17.65,0.0158,0.0139,',
    '2026-12-11,3,AMD,AMD   270219C00190000,AMD   270219P00190000,190.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,187.65,21.4,21.95,0.0263,0.0333,0.6431',
].join('\n');

//
// MU's pair as the pages get it
//
const MU = {
    day: '2026-12-11',
    rank: 1,
    ticker: 'MU',
    call: 'MU    270219C00760000',
    put: 'MU    270219P00760000',
    strike: 760,
    expiry: '2027-02-19',
    buy_on: '2026-12-14',
    sell_on_20d: '2027-01-13',
    sell_on_30d: '2027-01-28',
    stock_price: 756.29,
    last_bid: 182.7,
    last_ask: 189.5,
    priced_move: 0.0343,
    usual_move: 0.0424,
    chance: 0.6502,
};

describe('the option-pairs models, and the types of model, from format 13 on (#365)', () => {
    describe('in the listing', () => {
        it('passes the types of model the listing names on, in its order, and gives each model its own', () => {
            const answer = thirteen([entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn' }), pairsEntry()]);

            expect(answer.types).toEqual(MODEL_TYPES);
            expect(answer.models.map((model) => [model.name, model.type])).toEqual([['tables-gnn', 'gnn'], ['tables-pairs', 'formula']]);
            expect(answer.tasks.map((task) => task.id)).toEqual(['next-day-move', 'option-pairs']);
        });

        it('reads a pairs model before its first result: its task, its 20 and 30-day holds with no scored night, and no scores', () => {
            const answer = thirteen([pairsEntry()]);

            expect(answer.tasks).toEqual([PAIRS_TASK]);
            expect(answer.models).toEqual([{
                name: 'tables-pairs',
                task: 'option-pairs',
                type: 'formula',
                description: 'Finds S&P 500 stocks whose options are priced for smaller moves than the stock usually makes, to buy a call and a put together',
                started: '2026-12-14',
                retired: null,
                scored_days: 0,
                average_days: 20,
                live: { since: '2026-12-14', went_live_on: null, kind: 'first', days: null, fine_tune: null },
                attempts: { total: 1, went_live: 1 },
                score: null,
                baseline: null,
                down: null,
                behind: [{ days: 20, in_a_row: null, limit: 5, hold: 20 }, { days: 20, in_a_row: null, limit: 5, hold: 30 }],
                holds: { '20d': { days: 0, score: null, baseline: null }, '30d': { days: 0, score: null, baseline: null } },
            }]);
        });

        it('reads its scores on each hold once they are in, top10_right among them, and its own as the 20-day hold\'s', () => {
            const twenty = { loss: 0.6702, top10_right: 7.1, top10_gain: 0.142, top10_wins: 6.4 };
            const coin = { loss: 0.6931, top10_right: 5, top10_gain: -0.029, top10_wins: 4.6 };
            const thirty = { loss: 0.6688, top10_right: 7.6, top10_gain: 0.361, top10_wins: 7.2 };
            const [model] = thirteen([pairsEntry({
                scored_days: 20,
                score: twenty,
                baseline: coin,
                holds: { '20d': { days: 20, score: twenty, baseline: coin }, '30d': { days: 10, score: thirty, baseline: { ...coin, top10_gain: 0.031 } } },
            })]).models;

            expect(model.score).toEqual({ ...twenty, ...NO_STOCK });
            expect(model.baseline).toEqual({ ...coin, ...NO_STOCK });
            expect(model.holds).toEqual({
                '20d': { days: 20, score: { ...twenty, ...NO_STOCK }, baseline: { ...coin, ...NO_STOCK } },
                '30d': { days: 10, score: { ...thirty, ...NO_STOCK }, baseline: { ...coin, top10_gain: 0.031, ...NO_STOCK } },
            });
        });

        it('reads a pairs model\'s holds in its 20 and 30 days alone, and a 30d on any other task\'s model as none of its holds', () => {
            const held = { days: 5, score: null, baseline: null };
            const all = { '1d': held, '5d': held, '20d': held, '30d': held, combined: held, '1m': held, '5m': held, '30m': held };
            const models = thirteen([
                pairsEntry({ holds: all }),
                entry({ name: 'tables-gnn', task: 'next-day-move', holds: all }),
                entry({ name: 'tables-options', task: 'option-picks', holds: all }),
                entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: all }),
                entry({ name: 'tables-housing', task: 'home-values', holds: all }),
            ]).models;

            expect(models.map((model) => [model.name, Object.keys(model.holds)])).toEqual([
                ['tables-pairs', ['20d', '30d']],
                ['tables-gnn', ['1d', '5d', '20d', 'combined']],
                ['tables-options', ['1d', '5d', '20d', 'combined']],
                ['tables-minutes', ['5m', '30m']],
                ['tables-housing', ['1m']],
            ]);
            expect(thirteen([pairsEntry({ holds: { '1d': held, combined: held } })]).models[0]).not.toHaveProperty('holds');
        });

        it('passes over a type with no id or no name, or that is not an object, and an id named twice, and trims the rest', () => {
            const answer = thirteen([entry()], {
                types: [
                    { id: ' gnn ', name: ' Graph neural network ' },
                    { id: 'rnn' },
                    { name: 'Formula' },
                    { id: '', name: 'Nothing' },
                    { id: 'linear', name: ' ' },
                    { id: 7, name: 'Seven' },
                    { id: 'rnn', name: ['Recurrent neural network'] },
                    'formula',
                    null,
                    [{ id: 'gnn', name: 'Graph neural network' }],
                    { id: 'gnn', name: 'Again' },
                    { id: 'formula', name: 'Formula', models: 1 },
                ],
            });

            expect(answer.types).toEqual([{ id: 'gnn', name: 'Graph neural network' }, { id: 'formula', name: 'Formula' }]);
        });

        it.each([
            ['names none, as one before format 13', undefined],
            ['names them as null', null],
            ['names them as text', 'gnn'],
            ['names them as an object', { gnn: 'Graph neural network' }],
        ])('gives no types for a listing that %s', (name, types) => {
            const report = { format_version: 13, ...listingOf([entry()]) };

            if (types !== undefined) {
                report.types = types;
            }

            expect(run({ kind: 'list', report: report }).types).toEqual([]);
        });

        it('gives a model its type only where the listing gives one as text, trimmed, whether or not the listing names that type', () => {
            const models = thirteen([
                entry({ name: 'a', type: ' rnn ' }),
                entry({ name: 'b', type: 'quantum' }),
                entry({ name: 'c' }),
                entry({ name: 'd', type: '' }),
                entry({ name: 'e', type: ' ' }),
                entry({ name: 'f', type: 7 }),
                entry({ name: 'g', type: null }),
                entry({ name: 'h', type: { id: 'gnn' } }),
            ]).models;

            expect(models.slice(0, 2).map((model) => model.type)).toEqual(['rnn', 'quantum']);
            models.slice(2).forEach((model) => expect(model).not.toHaveProperty('type'));
        });

        it('reads a format 12 listing as it did, with no types and no model\'s type, and its models at format 13 the same but for their type', () => {
            const held = { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } };
            const models = [
                entry({ name: 'tables-gnn', task: 'next-day-move', live: { since: '2026-11-30', kind: 'weekly' }, holds: { '1d': held, '5d': held, '20d': held, combined: held } }),
                entry({ name: 'tables-options', task: 'option-picks', score: { loss: 0.84, profit_auc: 0.55, top10_gain: 0.031, top10_wins: 6.2 }, holds: { '1d': held, '5d': held, '20d': held } }),
                entry({ name: 'tables-housing', task: 'home-values', holds: { '1m': held, '3m': held, '12m': held } }),
                entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: { '5m': held, '15m': held, '30m': held } }),
                entry({ name: 'tables-gnn-rates', task: 'next-day-move', rates: RATES }),
            ];
            const twelve = run({ kind: 'list', report: { format_version: 12, average_days: 20, ...listingOf(models) } });
            const typed = thirteen(models.map((model) => ({ ...model, type: 'gnn' })));

            expect(twelve.types).toEqual([]);
            twelve.models.forEach((model) => expect(model).not.toHaveProperty('type'));
            expect(typed.models).toEqual(twelve.models.map((model) => ({ ...model, type: 'gnn' })));
        });
    });

    describe('in the history', () => {
        it('reads tables-pairs\' go-live check: its kind, the nights each hold was tested on, and each score again ending _30d', () => {
            const [check] = run({ kind: 'history', name: 'tables-pairs', report: PAIRS_NIGHTS }).rows;

            expect(check).toEqual({
                day: '2026-12-11',
                kind: 'check',
                went_live: true,
                reason: 'ahead_of_baseline',
                version: '20261211_tables-pairs',
                tested: '2026-12-12',
                from: null,
                from_tuned: false,
                charge: null,
                trained_again: null,
                started: '2026-12-12T09:41:07+00:00',
                training_seconds: null,
                total_seconds: 41.6,
                trained_again_seconds: null,
                held_out_days: TWENTY_NIGHTS,
                held_out_days_30d: THIRTY_NIGHTS,
                training_days: null,
                studied_days: [],
                stopping_days: [],
                skipped_days: [],
                pending_days: [],
                unpicked_days: [],
                trained_again_days: [],
                attempt: { loss: 0.6712, top10_right: 7.3, top10_gain: 0.127, top10_wins: 6.8, ...NO_STOCK, loss_30d: 0.6698, top10_right_30d: 7.5, top10_gain_30d: 0.386, top10_wins_30d: 7.1 },
                live: { loss: null, top10_right: null, top10_gain: null, top10_wins: null, ...NO_STOCK, loss_30d: null, top10_right_30d: null, top10_gain_30d: null, top10_wins_30d: null },
                baseline: { loss: 0.6931, top10_right: 5, top10_gain: -0.054, top10_wins: 4.6, ...NO_STOCK, loss_30d: 0.6931, top10_right_30d: 5, top10_gain_30d: 0.03, top10_wins_30d: 4.9 },
            });
            expect([check.held_out_days.length, check.held_out_days[0], check.held_out_days[19]]).toEqual([20, '2026-10-14', '2026-11-11']);
            expect([check.held_out_days_30d.length, check.held_out_days_30d[0], check.held_out_days_30d[16]]).toEqual([17, '2026-10-05', '2026-10-28']);
        });

        it('reads a check as a check, in capitals or not, and never as a nightly update, so none starts from the version before it', () => {
            const rows = run({
                kind: 'history',
                report: 'day,kind,went_live\n2026-12-04,check,true\n2026-12-07,CHECK,false\n2026-12-08,Weekly,true\n2026-12-09,checked,false',
            }).rows;

            expect(rows.map((row) => [row.kind, row.from, row.charge])).toEqual([
                ['check', null, null],
                ['check', null, '2026-12-05'],
                ['weekly', null, '2026-12-05'],
                ['nightly', '2026-12-09', '2026-12-09'],
            ]);
        });

        it('gives a night held_out_days_30d only where the history has the column, so every other model\'s reads as it did', () => {
            const [pairs] = run({ kind: 'history', report: 'day,kind,went_live,held_out_days,held_out_days_30d\n2026-12-11,check,false,2026-11-10 2026-11-11,' }).rows;
            const [stock] = run({ kind: 'history', report: 'day,kind,went_live,held_out_days,attempt_loss\n2026-12-03,nightly,true,2026-11-30 2026-12-01 2026-12-02,1.6' }).rows;

            expect(pairs).toMatchObject({ held_out_days: ['2026-11-10', '2026-11-11'], held_out_days_30d: [] });
            expect(stock).not.toHaveProperty('held_out_days_30d');
            expect(Object.keys(stock.attempt).sort()).toEqual([...SCORES, ...PARTS].sort());
        });
    });

    describe('in the track record', () => {
        const recordOf = (report) => run({ kind: 'track-record', name: 'tables-pairs', average_days: 20, report: report }).rows;

        it('reads a night\'s scores on both holds, the plain ones the 20-day hold\'s, with how many pairs each graded and what all of them made', () => {
            const [row] = recordOf(csv(PAIRS_TRACK, [pairsNight('2026-10-01', [7, 0.142, -0.029], [8, 0.386, 0.03, 98])]));

            expect(row).toMatchObject({
                day: '2026-10-01',
                version: '20261211_tables-pairs',
                pairs: 100,
                pairs_20d: 100,
                pairs_30d: 98,
                all_gain: -0.029,
                all_gain_20d: -0.029,
                all_gain_30d: 0.03,
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
            });
            expect(row.score).toEqual({
                loss: 0.6702, top10_right: 7, top10_gain: 0.142, top10_wins: 6, ...NO_STOCK,
                loss_20d: 0.6702, top10_right_20d: 7, top10_gain_20d: 0.142, top10_wins_20d: 6,
                loss_30d: 0.6702, top10_right_30d: 8, top10_gain_30d: 0.386, top10_wins_30d: 6,
            });
            expect(row.baseline).toEqual({
                loss: 0.6931, top10_right: 5, top10_gain: -0.029, top10_wins: 4.6, ...NO_STOCK,
                loss_20d: 0.6931, top10_right_20d: 5, top10_gain_20d: -0.029, top10_wins_20d: 4.6,
                loss_30d: 0.6931, top10_right_30d: 5, top10_gain_30d: 0.03, top10_wins_30d: 4.6,
            });
            expect(row.average).toEqual(row.score);
            expect(heldCounts(row)).toEqual({ '20d': 1, '30d': 1 });
        });

        it('averages each hold over its own nights: the 30-day hold\'s over the 15 it has a result on, as the newest 10 have none yet', () => {
            const rows = recordOf(PAIRS_RECORD);
            const last = rows[24];

            expect(last.score).toMatchObject({ top10_right: 7.4, top10_right_20d: 7.4, loss_30d: null, top10_right_30d: null, top10_gain_30d: null });
            expect(last).toMatchObject({ pairs_20d: 100, pairs_30d: null, all_gain_20d: -0.03, all_gain_30d: null });
            expect(heldCounts(last)).toEqual({ '20d': 20, '30d': 15 });
            expect(last.average_counts).toMatchObject({ top10_right: 20, top10_right_20d: 20, top10_right_30d: 15, top10_gain_30d: 15 });
            expect(last.baseline_average_counts).toMatchObject({ top10_gain_20d: 20, top10_gain_30d: 15 });
            expect(last.average.top10_right).toBeCloseTo(6.45, 10);
            expect(last.average.top10_right_20d).toBeCloseTo(6.45, 10);
            expect(last.average.top10_gain_20d).toBeCloseTo(0.245, 10);
            expect(last.average.top10_right_30d).toBeCloseTo(6.7, 10);
            expect(last.average.top10_gain_30d).toBeCloseTo(0.37, 10);
            expect(last.baseline_average.top10_right_30d).toBe(5);
            expect(last.baseline_average.top10_gain_30d).toBeCloseTo(0.02, 10);
        });

        it('counts each night\'s 30-day averages over the nights in so far, and holds them once the newest have none', () => {
            const rows = recordOf(PAIRS_RECORD);
            const upTo = (count, last) => [...Array(count).keys()].map((at) => at + 1).concat(Array(rows.length - count).fill(last));

            expect(rows.map((row) => row.average_counts.loss_20d)).toEqual(upTo(20, 20));
            expect(rows.map((row) => row.average_counts.loss_30d)).toEqual(upTo(15, 15));
            expect(rows.map((row) => row.baseline_average_counts.top10_right_30d)).toEqual(upTo(15, 15));
            expect(rows.slice(15).map((row) => row.score.top10_right_30d)).toEqual(Array(10).fill(null));
        });

        it.each([
            ['100', 100, '-0.029', -0.029],
            ['0', 0, '0', 0],
            ['', null, '', null],
            ['2.5', null, 'n/a', null],
            ['-1', null, '0.031', 0.031],
        ])('reads a count of pairs of %p as %p, and a gain of all of them of %p as %p', (pairs, count, gain, all) => {
            const [row] = recordOf(`day,pairs,all_gain,loss\n2026-10-01,${pairs},${gain},0.6702`);

            expect(row).toMatchObject({ pairs: count, all_gain: all });
        });

        it('reads the counts and the gains only where the record has their columns, and never a stock model\'s gain, which the pages do not read', () => {
            const [pairs] = recordOf('day,pairs,loss,top10_right,loss_30d\n2026-10-01,100,0.6702,7,0.6688');
            const [stock] = recordOf('day,stocks,all_gain,loss,stocks_20d,all_gain_20d,loss_20d\n2026-10-01,503,0.001,1.6,503,0.004,1.7');

            expect(pairs.pairs).toBe(100);
            ['pairs_20d', 'pairs_30d', 'all_gain', 'all_gain_20d', 'all_gain_30d'].forEach((key) => expect(pairs).not.toHaveProperty(key));
            ['pairs', 'all_gain', 'all_gain_20d', 'stocks'].forEach((key) => expect(stock).not.toHaveProperty(key));
        });

        it.each([
            [
                'a stock model\'s',
                'day,version,stocks,all_gain,loss,baseline_loss,stocks_1d,all_gain_1d,loss_1d,baseline_loss_1d,stocks_20d,all_gain_20d,loss_20d,baseline_loss_20d,loss_combined\n2026-12-04,20261203_tables-gnn,503,0.001,1.6,1.66,503,0.001,1.6,1.66,,,,,',
                { '1d': 1, '20d': 0, combined: 0 },
            ],
            [
                'an options model\'s',
                'day,version,loss,profit_auc,top10_gain,top10_wins,loss_1d,loss_5d,loss_20d,baseline_loss\n2026-12-04,20261203_tables-options,0.84,0.55,0.031,6,0.84,,,0.9',
                { '1d': 1, '5d': 0, '20d': 0 },
            ],
            [
                'the 5-minute model\'s',
                'day,version,marks,stocks,all_gain,loss,loss_15m,loss_30m,baseline_loss\n2026-12-04,20261203_tables-minutes,78,503,0.0001,1.385,1.387,1.388,1.386',
                { '15m': 1, '30m': 1 },
            ],
        ])('reads %s track record as before, with no key and no hold it did not have', (name, report, holds) => {
            const [row] = run({ kind: 'track-record', report: report }).rows;

            expect(Object.keys(row).sort()).toEqual(['average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'day', 'down_days', 'down_hold', 'down_in_a_row', 'score', 'version']);
            expect(heldCounts(row)).toEqual(holds);
        });

        it('reads tables-housing\'s reports as before, by month, with no key and no hold they did not have', () => {
            const [month] = run({ kind: 'track-record', report: HOUSING_MONTHS }).rows;
            const [night] = run({ kind: 'history', report: HOUSING_NIGHTS }).rows;

            expect(Object.keys(month).sort()).toEqual([
                'average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'carried', 'carried_average', 'day',
                'down_days', 'down_hold', 'down_in_a_row', 'month', 'no_change', 'no_change_average', 'score', 'version', 'zips', 'zips_12m', 'zips_3m',
            ]);
            expect(heldCounts(month)).toEqual({ '3m': 1, '12m': 0 });
            expect(night).not.toHaveProperty('held_out_days_30d');
        });
    });

    describe('the night\'s pairs, the pair-picks kind', () => {
        it('reads every stock\'s pair, the ranked first, best first, then the rest by ticker, each contract\'s name with its spaces', () => {
            const answer = run({ kind: 'pair-picks', name: 'tables-pairs', report: PAIRS_FILE });

            expect(answer.name).toBe('tables-pairs');
            expect(answer.rows.map((row) => [row.rank, row.ticker])).toEqual([[1, 'MU'], [2, 'DELL'], [3, 'AMD'], [37, 'AAPL'], [61, 'BRK.B'], [null, 'ABBV'], [null, 'XOM']]);
            expect(answer.rows[0]).toEqual(MU);
        });

        it('reads a stock outside the 100 with no rank and no chance, and the rest of its pair as any other\'s', () => {
            const xom = run({ kind: 'pair-picks', report: PAIRS_FILE }).rows[6];

            expect(xom).toEqual({
                day: '2026-12-11',
                rank: null,
                ticker: 'XOM',
                call: 'XOM   270219C00110000',
                put: 'XOM   270219P00110000',
                strike: 110,
                expiry: '2027-02-19',
                buy_on: '2026-12-14',
                sell_on_20d: '2027-01-13',
                sell_on_30d: '2027-01-28',
                stock_price: 112.27,
                last_bid: 8.71,
                last_ask: 8.95,
                priced_move: 0.0161,
                usual_move: 0.0149,
                chance: null,
            });
        });

        it('passes over a row with no day or no stock, reads a rank that is not one as none, and a cell it cannot read as none', () => {
            const rows = run({
                kind: 'pair-picks',
                report: [
                    PAIR_HEADER,
                    '2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,,189.5,0.0343,0.0424,0.6502',
                    'tonight,2,DELL,DELL  270219C00140000',
                    ',3,AMD,AMD   270219C00190000',
                    '2026-12-11,4, ,RCL   270219C00260000',
                    '2026-12-11,0,CMG,CMG   270219C00052000',
                    '2026-12-11,5.5,INTC,INTC  270219C00042000',
                    '2026-12-11,ten,NVDA,NVDA  270219C00170000,,170,Feb 19',
                ].join('\n'),
            }).rows;

            expect(rows.map((row) => [row.rank, row.ticker])).toEqual([[1, 'MU'], [null, 'CMG'], [null, 'INTC'], [null, 'NVDA']]);
            expect(rows[0]).toEqual({ ...MU, last_bid: null });
            expect(rows[3]).toMatchObject({ call: 'NVDA  270219C00170000', put: '', strike: 170, expiry: null, buy_on: null, stock_price: null, chance: null });
        });

        //
        // the file of anyone but an admin: the api leaves the stock's price, the
        // bid and the ask out of it, headings included (#378)
        //
        it('reads a file with no prices as having none on every row, and every other field as before (#378)', () => {
            const columns = PAIR_HEADER.split(',');
            const kept = (line) => line.split(',').filter((cell, at) => !['stock_price', 'last_bid', 'last_ask'].includes(columns[at])).join(',');
            const read = (report) => run({ kind: 'pair-picks', name: 'tables-pairs', report: report }).rows;
            const rows = read(PAIRS_FILE.split('\n').map(kept).join('\n'));

            expect(kept(PAIR_HEADER)).toBe('day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,priced_move,usual_move,chance');
            expect(rows).toEqual(read(PAIRS_FILE).map((row) => ({ ...row, stock_price: null, last_bid: null, last_ask: null })));
            expect(rows[0]).toEqual({ ...MU, stock_price: null, last_bid: null, last_ask: null });
        });

        it.each([
            ['answered with null', null],
            ['empty', ''],
            ['a header alone', PAIR_HEADER],
            ['with no row that names a night and a stock', `${PAIR_HEADER}\n2026-12-11,1,,MU    270219C00760000\n,2,DELL`],
            ['not text', { rows: [] }],
        ])('gives none for a file %s', (name, report) => {
            expect(run({ kind: 'pair-picks', report: report }).rows).toBeNull();
        });
    });
});

//
// the task of weather alerts as a format 14 listing names it (#370), and the
// categories of model the listing names
//
const WEATHER_TASK = {
    id: 'weather-alerts',
    name: 'Weather alerts',
    description: 'Each contiguous state’s number of flood alerts in the Monday-to-Sunday week that starts the Monday after it runs, one for each event in each county or forecast zone: predicted each Monday night, scored once that week is over.',
    scores: ['loss'],
};
const MODEL_CATEGORIES = [{ id: 'finance', name: 'Finance' }, { id: 'weather', name: 'Weather' }];

//
// linear-flood-alerts' scores on its one hold, of 2 weeks, as a format 14
// listing gives them (#370): over its 4 scored weeks, its loss and the
// baseline's, as its plain scores are
//
const WEATHER_HELD = { days: 4, score: { loss: 0.912 }, baseline: { loss: 1.016 } };

//
// linear-flood-alerts as a format 14 listing gives it (#370), as the api
// documents it: a linear regression in the weather category, 4 weeks scored,
// its one hold, and how its live version did on its held-out weeks, which the
// worker reads of a refiner model alone (#376)
//
function weatherEntry(overrides = {}) {
    return entry({
        name: 'linear-flood-alerts',
        task: 'weather-alerts',
        type: 'linear',
        category: 'weather',
        description: 'Linear regression on each state’s last 4 weeks of flood alerts and the time of year',
        started: '2026-11-09',
        scored_days: 4,
        live: {
            since: '2026-11-30',
            kind: 'weekly',
            days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' },
            fine_tune: null,
            held_out: { days: ['2026-11-09', '2026-11-16', '2026-11-23'], loss: 0.921, replaced_loss: 0.936, baseline_loss: 1.017, reason: 'ahead_of_baseline' },
        },
        attempts: { total: 6, went_live: 2 },
        score: { loss: 0.912 },
        baseline: { loss: 1.016 },
        holds: { '2w': WEATHER_HELD },
        down: null,
        behind: [],
        ...overrides,
    });
}

//
// a format 14 listing of `models`: the task of stock moves and the task of
// weather alerts, and the types and the categories of model, each of `extra`
// in place of the listing's own
//
function fourteen(models, extra = {}) {
    return run({
        kind: 'list',
        report: {
            format_version: 14,
            average_days: 20,
            types: MODEL_TYPES,
            categories: MODEL_CATEGORIES,
            ...listingOf(models, [{ id: 'next-day-move', name: 'Stock moves', description: '' }, WEATHER_TASK]),
            ...extra,
        },
    });
}

//
// a weather model's summary as the api answers it (#370): 'new', 4 scored
// weeks of the 13 its averages take in, each average's loss, and again as its
// one hold's, `loss_2w`, and its trend, an entry per scored week, each the
// averages over the weeks up to it. The api has no NOAA's outlook yet
//
const SUMMARY = {
    status: 'new',
    average_days: 13,
    averages: {
        days: 4,
        '2w_days': 4,
        model: { loss: 0.912, loss_2w: 0.912, alerts: 280.25 },
        baseline: { loss: 1.016, loss_2w: 1.016 },
        usual: { loss: 1.016, loss_2w: 1.016 },
        last_week: { loss: 1.145, loss_2w: 1.145 },
    },
    trend: [
        { day: '2026-11-16', score: { loss: 0.981 }, baseline: { loss: 1.052 } },
        { day: '2026-11-23', score: { loss: 0.9275 }, baseline: { loss: 1.02 } },
        { day: '2026-11-30', score: { loss: 0.9307 }, baseline: { loss: 1.0237 } },
        { day: '2026-12-07', score: { loss: 0.912 }, baseline: { loss: 1.016 } },
    ],
};

//
// the same summary as the pages get it
//
const SUMMARY_READ = {
    status: 'new',
    average_days: 13,
    averages: {
        days: 4,
        model: { loss: 0.912, alerts: 280.25 },
        baseline: { loss: 1.016 },
        usual: { loss: 1.016 },
        last_week: { loss: 1.145 },
        noaa: null,
    },
    trend: [
        { day: '2026-11-16', loss: 0.981, baseline: 1.052 },
        { day: '2026-11-23', loss: 0.9275, baseline: 1.02 },
        { day: '2026-11-30', loss: 0.9307, baseline: 1.0237 },
        { day: '2026-12-07', loss: 0.912, baseline: 1.016 },
    ],
};

//
// NOAA's outlook's average as format 15's summary gives it (#370): its loss
// over the newest scored weeks NOAA issued an outlook for, 3 of the 4, and
// again as its one hold's, `loss_2w`; how many weeks that is; and the model's
// loss over those same weeks, `model_loss`
//
const NOAA_AVERAGE = { loss: 1.036, loss_2w: 1.036, weeks: 3, model_loss: 0.9247 };

//
// what the worker reads off a summary with `averages` in place of its own,
// and its own `trend`
//
function averagesOf(averages) {
    return run({ kind: 'summary', report: { ...SUMMARY, averages: averages } }).summary.averages;
}

//
// a weather model's history as the trainer writes it, from format 14 (#370):
// a row per Monday night, each naming the newest finished week it learned
// from, the Monday 7 days before it, the weeks it was tested on, how many it
// trained on, and its losses on its test weeks beside the two simple guesses'.
// Nov 9's, the first, went live, with no live version to test against, and
// Nov 16's was kept back
//
const WEEK_HISTORY = ['day', 'week', 'kind', 'went_live', 'reason', 'attempt', 'held_out_weeks', 'training_weeks', 'started',
    'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss', 'baseline_usual_loss', 'baseline_last_week_loss'];
const WEATHER_VERSION = '20261109_linear-flood-alerts';
const WEATHER_NIGHTS = csv(WEEK_HISTORY, [
    ['2026-11-09', '2026-11-02', 'weekly', 'true', 'ahead_of_baseline', WEATHER_VERSION, '2026-10-19 2026-10-26 2026-11-02', 550,
        '2026-11-10T03:12:44+00:00', 52.6, 71.3, 0.947, 1.038, 1.038, 1.192],
    ['2026-11-16', '2026-11-09', 'weekly', 'false', 'behind_baseline', '20261116_linear-flood-alerts', '2026-10-26 2026-11-02 2026-11-09', 551,
        '2026-11-17T03:11:58+00:00', 53.4, 72.1, 1.058, 1.041, 1.041, 1.168],
]);

//
// the first of them, with `cells` in place of its own, as a history of its
// own
//
function firstNight(cells) {
    const header = [...WEEK_HISTORY];
    const row = WEATHER_NIGHTS.split('\n')[1].split(',');

    Object.entries(cells).forEach(([column, cell]) => {
        row[header.indexOf(column)] = cell;
    });

    return run({ kind: 'history', report: csv(header, [row]) }).rows[0];
}

//
// a weather model's track record as the trainer writes it, from format 14
// (#370): a row per scored week, keyed by the Monday it starts, with the
// version that predicted it, the week's alerts across the 48 states, and its
// loss, the baseline's -- the lower guess's -- and each simple guess's
//
const WEEK_TRACK = ['week', 'version', 'alerts', 'loss', 'baseline_loss', 'baseline_usual_loss', 'baseline_last_week_loss'];
const LIVE_VERSION = '20261130_linear-flood-alerts';

//
// the issue's 4 weeks, Nov 16 to Dec 7, 2026: the model's loss 0.912 on
// average, usual's 1.016, the baseline's, and last week's 1.145. Nov 9's
// version predicted the first 3, and Nov 30's Dec 7's
//
const WEATHER_WEEKS = [
    ['2026-11-16', WEATHER_VERSION, 312, 0.981, 1.052, 1.052, 1.204],
    ['2026-11-23', WEATHER_VERSION, 268, 0.874, 0.988, 0.988, 1.087],
    ['2026-11-30', WEATHER_VERSION, 290, 0.937, 1.031, 1.031, 1.162],
    ['2026-12-07', LIVE_VERSION, 251, 0.856, 0.993, 0.993, 1.127],
];
const WEATHER_RECORD = csv(WEEK_TRACK, WEATHER_WEEKS);

//
// the same weeks once the api has NOAA's outlook's loss, in a column of its
// own: 1.036 on average over the 3 weeks NOAA issued an outlook for -- none
// the week of Nov 23, whose cell is empty
//
const NOAA_TRACK = [...WEEK_TRACK, 'noaa_loss'];
const NOAA_LOSSES = [1.041, '', 1.024, 1.043];
const NOAA_RECORD = csv(NOAA_TRACK, WEATHER_WEEKS.map((week, at) => [...week, NOAA_LOSSES[at]]));

//
// a weather model's file of predictions, as the api answers it in format 14
// (#370): a row per state, in no order of its own, each count written as the
// trainer writes a float. Alabama's is the api's own example: usual 6.51,
// predicted 7.26, and 17 last week, written 17.0
//
const STATE_HEADER = 'week,state,usual,predicted,last_week';
const STATES_FILE = [
    STATE_HEADER,
    '2026-12-21,WA,14.38,19.92,29.0',
    '2026-12-21,AL,6.51,7.26,17.0',
    '2026-12-21,OR,10.27,14.39,21.0',
    '2026-12-21,MT,1.07,0.91,1.0',
    '2026-12-21,CO,0.41,0.41,0.0',
].join('\n');

//
// the file in format 15 (#370), as the api answers it after the run early
// Tuesday, Dec 29, 2026: a row per state for each of the newest weeks it
// predicted -- here 4 of its 53, and 3 states -- the newest week first, then
// by state, with three columns more. `alerts`, the state's alerts that week,
// is empty for the two newest weeks, which aren't over, and each week's
// `last_week` is the alerts of the week two before it, the newest over when it
// was predicted. `noaa`, NOAA's count for the state, and `noaa_risk`, the
// strongest area NOAA's outlook marks on it, in NOAA's words, are empty the
// week of Dec 28, which NOAA issued no outlook for. Alabama's three newest
// weeks are the issue's own example, with NOAA's added
//
const FORMAT_15_HEADER = `${STATE_HEADER},alerts,noaa,noaa_risk`;
const WEEKS_FILE = [
    FORMAT_15_HEADER,
    '2027-01-04,AL,5.9,6.4,9.0,,7.8,heavy precipitation',
    '2027-01-04,CO,0.38,0.35,0.0,,0.0,none',
    '2027-01-04,WA,13.9,18.2,31.0,,21.4,flooding likely',
    '2026-12-28,AL,6.2,6.9,12.0,,,',
    '2026-12-28,CO,0.4,0.39,1.0,,,',
    '2026-12-28,WA,14.1,18.95,27.0,,,',
    '2026-12-21,AL,6.51,7.26,17.0,9,8.0,heavy precipitation',
    '2026-12-21,CO,0.41,0.41,0.0,0.0,0.4,none',
    '2026-12-21,WA,14.38,19.92,29.0,31.0,23.1,flooding possible',
    '2026-12-14,AL,6.31,7.04,8.0,12.0,7.0,none',
    '2026-12-14,CO,0.4,0.42,0.0,1.0,0.4,none',
    '2026-12-14,WA,14.2,18.6,22.0,27.0,20.5,flooding occurring or imminent',
].join('\n');

//
// what a row of a file with none of format 15's columns has of them
//
const NO_FORMAT_15 = { alerts: null, noaa: null, noaa_risk: null };

//
// Alabama's and Washington's predictions as the pages get them, from format
// 14's file, which has no alerts and nothing of NOAA's
//
const AL = { week: '2026-12-21', state: 'AL', usual: 6.51, predicted: 7.26, last_week: 17, ...NO_FORMAT_15 };
const WA = { week: '2026-12-21', state: 'WA', usual: 14.38, predicted: 19.92, last_week: 29, ...NO_FORMAT_15 };

//
// Alabama's 4 weeks as the pages get them from format 15's file, newest first
//
const AL_WEEKS = [
    { week: '2027-01-04', state: 'AL', usual: 5.9, predicted: 6.4, last_week: 9, alerts: null, noaa: 7.8, noaa_risk: 'heavy precipitation' },
    { week: '2026-12-28', state: 'AL', usual: 6.2, predicted: 6.9, last_week: 12, alerts: null, noaa: null, noaa_risk: null },
    { week: '2026-12-21', state: 'AL', usual: 6.51, predicted: 7.26, last_week: 17, alerts: 9, noaa: 8, noaa_risk: 'heavy precipitation' },
    { week: '2026-12-14', state: 'AL', usual: 6.31, predicted: 7.04, last_week: 8, alerts: 12, noaa: 7, noaa_risk: 'none' },
];

describe('the weather model, and the categories of model, from format 14 on (#370)', () => {
    describe('in the listing', () => {
        it('reads the weather model as the pages draw it: its category, its one hold of 2 weeks, and no average_days, nor its held-out weeks', () => {
            const answer = fourteen([weatherEntry()]);

            expect(answer.tasks).toEqual([WEATHER_TASK]);
            expect(answer.models).toEqual([{
                name: 'linear-flood-alerts',
                task: 'weather-alerts',
                type: 'linear',
                category: 'weather',
                description: 'Linear regression on each state’s last 4 weeks of flood alerts and the time of year',
                started: '2026-11-09',
                retired: null,
                scored_days: 4,
                live: {
                    since: '2026-11-30', went_live_on: null, kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null,
                },
                attempts: { total: 6, went_live: 2 },
                score: { loss: 0.912, ...NO_STOCK },
                baseline: { loss: 1.016, ...NO_STOCK },
                holds: { '2w': { days: 4, score: { loss: 0.912, ...NO_STOCK }, baseline: { loss: 1.016, ...NO_STOCK } } },
                down: null,
                behind: [],
            }]);
        });

        it('passes the categories the listing names on, in its order, and gives each model its own category, and every model but the weather one the listing\'s average_days', () => {
            const answer = fourteen([entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', category: 'finance' }), weatherEntry()]);

            expect(answer.categories).toEqual(MODEL_CATEGORIES);
            expect(answer.average_days).toBe(20);
            expect(answer.types).toEqual(MODEL_TYPES);
            expect(answer.models.map((model) => [model.name, model.category, model.average_days])).toEqual([
                ['tables-gnn', 'finance', 20],
                ['linear-flood-alerts', 'weather', undefined],
            ]);
        });

        it('passes over a category with no id or no name, or that is not an object, and an id named twice, and trims the rest, as it does a type', () => {
            const answer = fourteen([entry()], {
                categories: [
                    { id: ' finance ', name: ' Finance ' },
                    { id: 'weather' },
                    { name: 'Weather' },
                    { id: '', name: 'Nothing' },
                    { id: 'sports', name: 7 },
                    'weather',
                    null,
                    { id: 'finance', name: 'Again' },
                    { id: 'weather', name: 'Weather', models: 1 },
                ],
            });

            expect(answer.categories).toEqual(MODEL_CATEGORIES);
        });

        it.each([
            ['names none', 14, undefined],
            ['names them as null', 14, null],
            ['names them as text', 14, 'finance'],
            ['names them as an object', 14, { finance: 'Finance' }],
            ['is format 13, naming them all the same', 13, MODEL_CATEGORIES],
            ['gives no format, naming them all the same', undefined, MODEL_CATEGORIES],
        ])('gives no categories for a listing that %s', (name, format, categories) => {
            const report = listingOf([entry()]);

            if (format !== undefined) {
                report.format_version = format;
            }

            if (categories !== undefined) {
                report.categories = categories;
            }

            expect(run({ kind: 'list', report: report }).categories).toEqual([]);
        });

        it('gives a model its category only where the listing gives one as text, trimmed, whether or not the listing names that category', () => {
            const models = fourteen([
                entry({ name: 'a', category: ' weather ' }),
                entry({ name: 'b', category: 'sports' }),
                entry({ name: 'c' }),
                entry({ name: 'd', category: '' }),
                entry({ name: 'e', category: ' ' }),
                entry({ name: 'f', category: 7 }),
                entry({ name: 'g', category: null }),
                entry({ name: 'h', category: { id: 'finance' } }),
            ]).models;

            expect(models.slice(0, 2).map((model) => model.category)).toEqual(['weather', 'sports']);
            models.slice(2).forEach((model) => expect(model).not.toHaveProperty('category'));
        });

        it('reads no average_weeks, and gives a weather model no average_days, whatever the listing or its entry says: its summary has its number of weeks', () => {
            const models = [
                entry({ name: 'tables-gnn', task: 'next-day-move' }),
                entry({ name: 'tables-housing', task: 'home-values' }),
                weatherEntry({ average_days: 13, average_weeks: 13 }),
            ];
            const answer = fourteen(models, { average_weeks: 26, average_days: 30 });

            expect(answer).not.toHaveProperty('average_weeks');
            expect(answer.average_days).toBe(30);
            expect(answer.models.map((model) => model.average_days)).toEqual([30, 12, undefined]);
            expect(answer.models[2]).not.toHaveProperty('average_days');
        });

        it.each([
            ['how it did beside NOAA\'s outlook', { weeks: 3, loss: 1.036, model_loss: 0.9247 }],
            ['null', null],
            ['text', 'better'],
        ])('reads no noaa given as %s, on a weather model or any other', (name, noaa) => {
            const models = fourteen([weatherEntry({ noaa: noaa }), entry({ name: 'tables-gnn', task: 'next-day-move', noaa: noaa })]).models;

            models.forEach((model) => expect(model).not.toHaveProperty('noaa'));
        });

        it('reads a weather model\'s holds in its one hold of 2 weeks alone, as any model\'s, and a 2w on any other task\'s model as none of its holds', () => {
            const held = { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } };
            const [weather, stock, other] = fourteen([
                weatherEntry({ holds: { '2w': WEATHER_HELD, '1d': held, '1w': held, '1m': held, '20d': held, combined: held } }),
                entry({ name: 'tables-gnn', task: 'next-day-move', holds: { '1d': held, '2w': WEATHER_HELD } }),
                entry({ name: 'b', holds: { '2w': WEATHER_HELD } }),
            ]).models;

            expect(weather.holds).toEqual({ '2w': { days: 4, score: { loss: 0.912, ...NO_STOCK }, baseline: { loss: 1.016, ...NO_STOCK } } });
            expect(Object.keys(stock.holds)).toEqual(['1d']);
            expect(other).not.toHaveProperty('holds');
        });

        it('reads a weather model\'s hold before its first scored week, and has no holds where it gives none of 2 weeks', () => {
            const [before, none, given] = fourteen([
                weatherEntry({ scored_days: 0, score: null, baseline: null, holds: { '2w': { days: 0, score: null, baseline: null } } }),
                weatherEntry({ name: 'b', holds: { '1w': WEATHER_HELD } }),
                weatherEntry({ name: 'c', holds: undefined }),
            ]).models;

            expect(before).toMatchObject({ scored_days: 0, score: null, baseline: null, holds: { '2w': { days: 0, score: null, baseline: null } } });
            expect(none).not.toHaveProperty('holds');
            expect(given).not.toHaveProperty('holds');
        });

        it('reads a format 13 listing exactly as before: no categories, and no model\'s category, and every model\'s average_days', () => {
            const held = { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } };
            const models = [
                entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', holds: { '1d': held, '5d': held, '20d': held, combined: held } }),
                entry({ name: 'tables-housing', task: 'home-values', type: 'gnn', holds: { '1m': held, '3m': held, '12m': held } }),
                pairsEntry(),
            ];
            const answer = thirteen(models);
            const keys = ['attempts', 'average_days', 'baseline', 'behind', 'description', 'down', 'holds', 'live', 'name', 'retired', 'score', 'scored_days', 'started', 'task', 'type'];

            expect(Object.keys(answer).sort()).toEqual(['average_days', 'categories', 'format_version', 'kind', 'models', 'name', 'tasks', 'types']);
            expect(answer).toMatchObject({ format_version: 13, average_days: 20, types: MODEL_TYPES, categories: [] });
            answer.models.forEach((model) => expect(Object.keys(model).sort()).toEqual(keys));
            expect(answer.models.map((model) => model.average_days)).toEqual([20, 12, 20]);
            expect(fourteen(models.map((model) => ({ ...model, category: 'finance' }))).models)
                .toEqual(answer.models.map((model) => ({ ...model, category: 'finance' })));
        });
    });

    describe('its summary, the summary kind', () => {
        it('reads a weather model\'s summary as the pages draw it, with no NOAA\'s outlook where the api has none', () => {
            expect(run({ kind: 'summary', name: 'linear-flood-alerts', report: SUMMARY })).toEqual({
                kind: 'summary',
                name: 'linear-flood-alerts',
                summary: SUMMARY_READ,
            });
        });

        it('reads NOAA\'s outlook\'s average from format 15: its loss, how many weeks it takes in, and the model\'s loss over those same weeks', () => {
            expect(averagesOf({ ...SUMMARY.averages, noaa: NOAA_AVERAGE })).toEqual({ ...SUMMARY_READ.averages, noaa: { loss: 1.036, weeks: 3, model_loss: 0.9247 } });
        });

        it.each([
            [{ loss: 1.016 }, { loss: 1.016 }],
            [{ loss_2w: 1.016 }, { loss: 1.016 }],
            [{ loss: 1.016, loss_2w: 1.2 }, { loss: 1.016 }],
            [{ loss: null, loss_2w: 1.2 }, { loss: 1.2 }],
            [{ loss: '1.016', loss_2w: 1.2 }, { loss: 1.2 }],
            [{ loss: 0 }, { loss: 0 }],
            [{ loss: 1.016, weeks: 4 }, { loss: 1.016 }],
            [{ loss: '1.016' }, null],
            [{ loss: Infinity, loss_2w: NaN }, null],
            [{}, null],
            [null, null],
            [[1.016], null],
            ['1.016', null],
            [1.016, null],
        ])('reads an average of %p as %p, the baseline\'s and each guess\'s alike', (given, read) => {
            ['baseline', 'usual', 'last_week'].forEach((set) => {
                expect(averagesOf({ ...SUMMARY.averages, [set]: given })[set]).toEqual(read);
            });
        });

        it.each([
            [NOAA_AVERAGE, { loss: 1.036, weeks: 3, model_loss: 0.9247 }],
            [{ loss: 1.036, weeks: 3, model_loss: 0.9247 }, { loss: 1.036, weeks: 3, model_loss: 0.9247 }],
            [{ loss: 0.9, loss_2w: 0.9, weeks: 13, model_loss: 1.1 }, { loss: 0.9, weeks: 13, model_loss: 1.1 }],
            [{ loss: 0, weeks: 1, model_loss: 0 }, { loss: 0, weeks: 1, model_loss: 0 }],
            [{ loss: 1.036 }, { loss: 1.036, weeks: null, model_loss: null }],
            [{ ...NOAA_AVERAGE, loss: null }, null],
            [{ loss_2w: 1.036, weeks: 3, model_loss: 0.9247 }, null],
            [{ ...NOAA_AVERAGE, loss: '1.036' }, null],
            [{ ...NOAA_AVERAGE, loss: Infinity }, null],
            [{ ...NOAA_AVERAGE, loss: NaN }, null],
            [{ loss: null, loss_2w: null, weeks: 0, model_loss: null }, null],
            [{}, null],
            [null, null],
            [[1.036], null],
            ['1.036', null],
            [1.036, null],
        ])('reads NOAA\'s average of %p as %p: none until its loss is a number, whatever its loss_2w', (given, read) => {
            expect(averagesOf({ ...SUMMARY.averages, noaa: given }).noaa).toEqual(read);
        });

        it.each([
            [3, 3],
            [1, 1],
            [13, 13],
            [0, null],
            [-3, null],
            [2.5, null],
            ['3', null],
            [Infinity, null],
            [NaN, null],
            [null, null],
            [undefined, null],
        ])('reads how many weeks NOAA\'s average takes in, of %p, as %p: a whole number of at least 1, or none', (weeks, read) => {
            expect(averagesOf({ ...SUMMARY.averages, noaa: { ...NOAA_AVERAGE, weeks: weeks } }).noaa).toEqual({ loss: 1.036, weeks: read, model_loss: 0.9247 });
        });

        it.each([
            [0.9247, 0.9247],
            [1.2, 1.2],
            [0, 0],
            ['0.9247', null],
            [Infinity, null],
            [NaN, null],
            [null, null],
            [undefined, null],
            [{ loss: 0.9247 }, null],
        ])('reads the model\'s loss over NOAA\'s weeks, of %p, as %p: a number, or none', (modelLoss, read) => {
            expect(averagesOf({ ...SUMMARY.averages, noaa: { ...NOAA_AVERAGE, model_loss: modelLoss } }).noaa).toEqual({ loss: 1.036, weeks: 3, model_loss: read });
        });

        it.each([
            [{ loss: 0.912, alerts: 280.25 }, { loss: 0.912, alerts: 280.25 }],
            [{ loss_2w: 0.912, alerts: 0 }, { loss: 0.912, alerts: 0 }],
            [{ loss: 0.912 }, { loss: 0.912, alerts: null }],
            [{ loss: 0.912, alerts: '280' }, { loss: 0.912, alerts: null }],
            [{ loss: 0.912, alerts: Infinity }, { loss: 0.912, alerts: null }],
            [{ alerts: 280.25 }, null],
            [null, null],
        ])('reads the model\'s average of %p, with the alerts in an average week, as %p', (given, read) => {
            expect(averagesOf({ ...SUMMARY.averages, model: given }).model).toEqual(read);
        });

        it.each([
            [{ days: 4, '2w_days': 3 }, 4],
            [{ '2w_days': 3 }, 3],
            [{ days: '4', '2w_days': 3 }, 3],
            [{ days: null, '2w_days': 0 }, 0],
            [{ days: 0 }, 0],
            [{ days: 13 }, 13],
            [{ days: 4.5 }, null],
            [{ days: -1, '2w_days': -1 }, null],
            [{ '2w_days': '3' }, null],
            [{}, null],
        ])('reads how many weeks its averages take in from %p as %p: its days, or its one hold\'s where it gives none', (given, days) => {
            expect(averagesOf({ ...SUMMARY.averages, days: undefined, '2w_days': undefined, ...given }).days).toBe(days);
        });

        it.each([
            ['new', 'new'],
            [' live ', 'live'],
            ['', null],
            [7, null],
            [null, null],
            [undefined, null],
        ])('reads a status of %p as %p', (status, read) => {
            expect(run({ kind: 'summary', report: { ...SUMMARY, status: status } }).summary.status).toBe(read);
        });

        it.each([
            [13, 13],
            [1, 1],
            [26, 26],
            [0, null],
            ['13', null],
            [12.5, null],
            [-13, null],
            [Infinity, null],
            [null, null],
        ])('reads how many weeks it averages, average_days, of %p as %p', (days, read) => {
            expect(run({ kind: 'summary', report: { ...SUMMARY, average_days: days } }).summary.average_days).toBe(read);
        });

        it('reads its trend oldest first, passing over an entry with no day on the calendar or that is not an object, and keeping the later entry of a day given twice', () => {
            const trend = [
                SUMMARY.trend[1],
                SUMMARY.trend[0],
                { day: '2026-13-07', score: { loss: 0.9 }, baseline: { loss: 1 } },
                { day: 'Nov 30', score: { loss: 0.9 }, baseline: { loss: 1 } },
                { score: { loss: 0.9 }, baseline: { loss: 1 } },
                null,
                '2026-11-30',
                ['2026-11-30'],
                { day: ' 2026-12-07 ' },
                { day: '2026-11-23', score: { loss_2w: 0.93 }, baseline: { loss: '1.02' } },
            ];

            expect(run({ kind: 'summary', report: { ...SUMMARY, trend: trend } }).summary.trend).toEqual([
                { day: '2026-11-16', loss: 0.981, baseline: 1.052 },
                { day: '2026-11-23', loss: 0.93, baseline: null },
                { day: '2026-12-07', loss: null, baseline: null },
            ]);
        });

        it.each([
            ['not given', undefined],
            ['null', null],
            ['text', 'none'],
            ['an object', { '2026-11-16': 0.981 }],
            ['empty', []],
        ])('gives an empty trend for one %s', (name, trend) => {
            expect(run({ kind: 'summary', report: { ...SUMMARY, trend: trend } }).summary.trend).toEqual([]);
        });

        it('keeps every number and every entry as the api gives them, whatever their count, and whatever the page asks to average over', () => {
            const week = (at) => new Date(Date.UTC(2026, 10, 16 + at * 7)).toISOString().slice(0, 10);
            const trend = [...Array(60).keys()].map((at) => ({ day: week(at), score: { loss: 0.9 }, baseline: { loss: 1 } }));
            const read = run({ kind: 'summary', average_days: 2, report: { ...SUMMARY, status: 'live', average_days: 26, averages: { ...SUMMARY.averages, days: 26 }, trend: trend } }).summary;

            expect([read.status, read.average_days, read.averages.days, read.trend.length]).toEqual(['live', 26, 26, 60]);
            expect(run({ kind: 'summary', average_days: 2, report: SUMMARY }).summary).toEqual(SUMMARY_READ);
        });

        it('reads a summary with nothing in it, or averages that are not an object, as nothing known', () => {
            const nothing = { days: null, model: null, baseline: null, usual: null, last_week: null, noaa: null };

            expect(run({ kind: 'summary', report: {} }).summary).toEqual({ status: null, average_days: null, averages: nothing, trend: [] });
            [null, 'none', [SUMMARY.averages]].forEach((averages) => {
                expect(averagesOf(averages)).toEqual(nothing);
            });
        });

        it.each([
            ['answered with null', null],
            ['not answered at all', undefined],
            ['text', 'summary'],
            ['its json as text', JSON.stringify(SUMMARY)],
            ['a list', [SUMMARY]],
            ['a number', 13],
        ])('gives no summary for one %s', (name, report) => {
            expect(run({ kind: 'summary', name: 'linear-flood-alerts', report: report })).toEqual({ kind: 'summary', name: 'linear-flood-alerts', summary: null });
        });
    });

    describe('in the history', () => {
        it('reads each Monday night\'s newest finished week, the weeks it was tested on, how many it trained on, and the two simple guesses\' scores beside the baseline\'s', () => {
            const [first, second] = run({ kind: 'history', name: 'linear-flood-alerts', report: WEATHER_NIGHTS }).rows;

            expect(first).toMatchObject({
                day: '2026-11-09',
                week: '2026-11-02',
                kind: 'weekly',
                went_live: true,
                reason: 'ahead_of_baseline',
                version: WEATHER_VERSION,
                held_out: ['2026-10-19', '2026-10-26', '2026-11-02'],
                training_weeks: 550,
                tested: '2026-11-09',
                from: null,
                charge: null,
                training_seconds: 52.6,
                total_seconds: 71.3,
                attempt: { loss: 0.947, ...NO_STOCK },
                baseline: { loss: 1.038, ...NO_STOCK },
                usual: { loss: 1.038, ...NO_STOCK },
                last_week: { loss: 1.192, ...NO_STOCK },
            });
            expect(second).toMatchObject({
                day: '2026-11-16',
                week: '2026-11-09',
                went_live: false,
                reason: 'behind_baseline',
                held_out: ['2026-10-26', '2026-11-02', '2026-11-09'],
                training_weeks: 551,
                from: null,
                charge: '2026-11-09',
            });
        });

        it('reads no version in charge\'s scores, the history having no live_loss, and none of the days a daily model\'s night names', () => {
            const [night] = run({ kind: 'history', report: WEATHER_NIGHTS }).rows;

            expect(night.live).toEqual({ loss: null, ...NO_STOCK });
            expect(night).toMatchObject({ held_out_days: [], training_days: null, stopping_days: [] });
            ['noaa', 'no_change', 'carried', 'no_rates', 'month', 'held_out_months', 'training_months'].forEach((key) => expect(night).not.toHaveProperty(key));
        });

        it.each([
            ['2026-11-09 2026-11-16 2026-11-23', ['2026-11-09', '2026-11-16', '2026-11-23']],
            ['2026-11-23 2026-11-09  2026-11-16', ['2026-11-09', '2026-11-16', '2026-11-23']],
            ['2026-11-09 soon 2026-11-16', ['2026-11-09', '2026-11-16']],
            ['', []],
            ['none', []],
        ])('reads the weeks a night was tested on, %p, as %p', (weeks, read) => {
            expect(firstNight({ held_out_weeks: weeks }).held_out).toEqual(read);
        });

        it.each([
            ['550', 550],
            ['1', 1],
            ['550.0', 550],
            ['', null],
            ['0', null],
            ['550.5', null],
            ['many', null],
        ])('reads how many weeks a night trained on, %p, as %p', (weeks, read) => {
            expect(firstNight({ training_weeks: weeks }).training_weeks).toBe(read);
        });

        it('reads a week that is not a day as none', () => {
            expect(firstNight({ week: 'soon' }).week).toBeNull();
        });

        it('reads a guess only where the history has its loss under the baseline\'s name', () => {
            const [night] = run({ kind: 'history', report: 'day,week,usual_loss,last_week_loss,baseline_usual_loss\n2026-11-09,2026-11-02,1.1,1.2,1.038' }).rows;

            expect(night.usual).toEqual({ loss: 1.038, ...NO_STOCK });
            expect(night).not.toHaveProperty('last_week');
        });

        it('gives a night its week, its tested weeks, its training weeks and its guesses only where the history has their columns, so every other history reads as before', () => {
            const [stock] = run({ kind: 'history', report: 'day,kind,went_live,attempt_loss,baseline_loss\n2026-12-03,nightly,true,1.6,1.66' }).rows;

            ['week', 'held_out', 'training_weeks', 'usual', 'last_week', 'noaa'].forEach((key) => expect(stock).not.toHaveProperty(key));
        });

        it('goes by day alone, so a history whose header names a week and no day has no nights', () => {
            expect(run({ kind: 'history', report: 'week,kind,went_live\n2026-11-16,weekly,true' }).rows).toEqual([]);
        });
    });

    describe('in the track record', () => {
        const recordOf = (report, averageDays) => run({ kind: 'track-record', name: 'linear-flood-alerts', average_days: averageDays, report: report }).rows;

        it('reads a row per scored week, keyed by its Monday as its day and its week alike, with its version and that week\'s alerts', () => {
            const rows = recordOf(WEATHER_RECORD);

            expect(rows.map((row) => [row.day, row.week, row.version, row.alerts])).toEqual([
                ['2026-11-16', '2026-11-16', WEATHER_VERSION, 312],
                ['2026-11-23', '2026-11-23', WEATHER_VERSION, 268],
                ['2026-11-30', '2026-11-30', WEATHER_VERSION, 290],
                ['2026-12-07', '2026-12-07', LIVE_VERSION, 251],
            ]);
            expect(rows[0]).toMatchObject({ down_days: null, down_in_a_row: null, down_hold: null });
        });

        it('reads the two simple guesses\' scores beside the baseline\'s, from the baseline\'s columns, and no NOAA\'s on any week where the record has no column of its loss', () => {
            const rows = recordOf(WEATHER_RECORD);

            expect(rows[0]).toMatchObject({
                score: { loss: 0.981, ...NO_STOCK },
                baseline: { loss: 1.052, ...NO_STOCK },
                usual: { loss: 1.052, ...NO_STOCK },
                last_week: { loss: 1.204, ...NO_STOCK },
            });
            rows.forEach((row) => expect(row.noaa).toBeNull());
        });

        it('reads NOAA\'s outlook\'s loss once the record has its column, as { loss }, none for a week NOAA issued no outlook for', () => {
            const rows = recordOf(NOAA_RECORD);

            expect(rows.map((row) => row.noaa)).toEqual([{ loss: 1.041 }, { loss: null }, { loss: 1.024 }, { loss: 1.043 }]);
            expect(rows[3]).toMatchObject({ score: { loss: 0.856, ...NO_STOCK }, usual: { loss: 0.993, ...NO_STOCK }, alerts: 251 });
        });

        it.each([
            ['1.041', 1.041],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads NOAA\'s loss of %p as %p', (cell, loss) => {
            const [row] = recordOf(`week,loss,noaa_loss\n2026-11-16,0.981,${cell}`);

            expect(row.noaa).toEqual({ loss: loss });
        });

        it('averages each over the weeks so far, as of each week, NOAA\'s over those with an outlook alone', () => {
            const rows = recordOf(NOAA_RECORD, 13);
            const last = rows[3];

            expect(rows.map((row) => row.average_counts.loss)).toEqual([1, 2, 3, 4]);
            expect(last.average.loss).toBeCloseTo(0.912, 10);
            expect(last.baseline_average.loss).toBeCloseTo(1.016, 10);
            expect(last.usual_average.loss).toBeCloseTo(1.016, 10);
            expect(last.last_week_average.loss).toBeCloseTo(1.145, 10);
            expect(last.noaa_average.loss).toBeCloseTo(1.036, 10);
            expect(rows[1].noaa_average.loss).toBeCloseTo(1.041, 10);
            expect(recordOf(WEATHER_RECORD, 13)[3]).not.toHaveProperty('noaa_average');
        });

        it('averages over the newest weeks the message says, or over 20 where it says none, as the page asks, NOAA\'s over the weeks among them with an outlook', () => {
            const week = (at) => new Date(Date.UTC(2026, 10, 16 + at * 7)).toISOString().slice(0, 10);
            const weeks = [...Array(25).keys()].map((at) => [week(at), WEATHER_VERSION, 300, 0.9 + at / 100, 1, 1, 1.2, at === 0 || at === 24 ? 1.1 : '']);
            const rows = recordOf(csv(NOAA_TRACK, weeks));
            const last = rows[24];

            expect(last.average_counts.loss).toBe(20);
            expect(last.average.loss).toBeCloseTo(0.9 + 0.145, 10);
            expect(last.noaa_average.loss).toBeCloseTo(1.1, 10);
            expect(rows[23].noaa_average.loss).toBeNull();
            expect(rows[2].noaa_average.loss).toBeCloseTo(1.1, 10);
            expect(recordOf(csv(NOAA_TRACK, weeks), 2)[24].average.loss).toBeCloseTo(1.135, 10);
        });

        it('keeps the later row of a week written twice, passes over one with no week or not on the calendar, and keeps them in order of their weeks', () => {
            const rows = recordOf(csv(NOAA_TRACK, [
                [...WEATHER_WEEKS[1], ''],
                ['2026-13-02', WEATHER_VERSION, 300, 0.9, 1, 1, 1.2, 1],
                [...WEATHER_WEEKS[0], 1.041],
                ['', WEATHER_VERSION, 300, 0.9, 1, 1, 1.2, 1],
                ['2026-11-23', LIVE_VERSION, 267, 0.875, 0.988, 0.988, 1.087, 1.012],
            ]));

            expect(rows.map((row) => [row.week, row.version, row.alerts, row.noaa.loss])).toEqual([
                ['2026-11-16', WEATHER_VERSION, 312, 1.041],
                ['2026-11-23', LIVE_VERSION, 267, 1.012],
            ]);
        });

        it.each([
            ['312', 312],
            ['312.0', 312],
            ['0', 0],
            ['', null],
            ['312.5', null],
            ['-1', null],
            ['many', null],
        ])('reads a week\'s alerts of %p as %p', (alerts, count) => {
            const [row] = recordOf(`week,alerts,loss\n2026-11-16,${alerts},0.981`);

            expect(row.alerts).toBe(count);
        });

        it('has no holds, and nothing it was not written with', () => {
            const [row] = recordOf(WEATHER_RECORD);
            const [outlook] = recordOf(NOAA_RECORD);
            const keys = [
                'alerts', 'average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'day', 'down_days', 'down_hold', 'down_in_a_row',
                'last_week', 'last_week_average', 'noaa', 'score', 'usual', 'usual_average', 'version', 'week',
            ];

            expect(Object.keys(row).sort()).toEqual(keys);
            expect(Object.keys(outlook).sort()).toEqual([...keys, 'noaa_average'].sort());
            expect(heldCounts(row)).toEqual({});
        });

        it('reads each guess only where the record has its loss under the baseline\'s name, so a record without one reads without it', () => {
            const [row] = recordOf('week,loss,baseline_usual_loss,usual_loss,last_week_loss\n2026-11-16,0.981,1.052,1.1,1.2');

            expect(row.usual).toEqual({ loss: 1.052, ...NO_STOCK });
            expect(row.noaa).toBeNull();
            ['last_week', 'last_week_average', 'noaa_average', 'no_change', 'carried'].forEach((key) => expect(row).not.toHaveProperty(key));
        });

        it('gives NOAA\'s outlook to a record by week alone, so one by day or by month reads as before, whatever its columns', () => {
            const [daily] = run({ kind: 'track-record', report: 'day,week,loss,noaa_loss\n2026-11-17,2026-11-16,0.981,1.041' }).rows;
            const [monthly] = run({ kind: 'track-record', report: 'month,week,loss\n2026-11-01,2026-11-16,0.981' }).rows;

            expect([daily.day, daily.week]).toEqual(['2026-11-17', '2026-11-16']);
            expect([monthly.day, monthly.month, monthly.week]).toEqual(['2026-11-01', '2026-11-01', '2026-11-16']);
            [daily, monthly].forEach((row) => expect(row).not.toHaveProperty('noaa'));
        });
    });

    describe('a weather model\'s predictions for each state, the state-picks kind', () => {
        it('reads format 14\'s file, a row per state in the order of their two letters, with no alerts and nothing of NOAA\'s on any row', () => {
            const answer = run({ kind: 'state-picks', name: 'linear-flood-alerts', report: STATES_FILE });

            expect(answer.name).toBe('linear-flood-alerts');
            expect(answer.rows.map((row) => row.state)).toEqual(['AL', 'CO', 'MT', 'OR', 'WA']);
            expect(answer.rows[0]).toEqual(AL);
            expect(answer.rows[4]).toEqual(WA);
            expect(answer.rows.map((row) => row.last_week)).toEqual([17, 0, 1, 21, 29]);
            answer.rows.forEach((row) => expect(Object.keys(row)).toEqual(['week', 'state', 'usual', 'predicted', 'last_week', 'alerts', 'noaa', 'noaa_risk']));
            answer.rows.forEach((row) => expect(row).toMatchObject(NO_FORMAT_15));
        });

        it('reads every row of format 15\'s file, a row per state for each week, the newest week first, then by state, whatever order the file is in', () => {
            const [header, ...lines] = WEEKS_FILE.split('\n');
            const rows = run({ kind: 'state-picks', report: WEEKS_FILE }).rows;

            expect(rows.map((row) => `${row.week} ${row.state}`)).toEqual([
                '2027-01-04 AL', '2027-01-04 CO', '2027-01-04 WA',
                '2026-12-28 AL', '2026-12-28 CO', '2026-12-28 WA',
                '2026-12-21 AL', '2026-12-21 CO', '2026-12-21 WA',
                '2026-12-14 AL', '2026-12-14 CO', '2026-12-14 WA',
            ]);
            expect(rows.filter((row) => row.state === 'AL')).toEqual(AL_WEEKS);
            rows.forEach((row) => expect(Object.keys(row)).toEqual(['week', 'state', 'usual', 'predicted', 'last_week', 'alerts', 'noaa', 'noaa_risk']));
            [lines.slice().reverse(), lines.slice(6).concat(lines.slice(0, 6)), lines.slice().sort()].forEach((shuffled) => {
                expect(run({ kind: 'state-picks', report: [header, ...shuffled].join('\n') }).rows).toEqual(rows);
            });
        });

        it('reads each week\'s alerts and NOAA\'s count as numbers, 0 as 0, and none where the cell is empty: a week not over, or one NOAA issued no outlook for', () => {
            const rows = run({ kind: 'state-picks', report: WEEKS_FILE }).rows;
            const of = (state, key) => rows.filter((row) => row.state === state).map((row) => row[key]);

            expect(of('AL', 'alerts')).toEqual([null, null, 9, 12]);
            expect(of('CO', 'alerts')).toEqual([null, null, 0, 1]);
            expect(of('WA', 'alerts')).toEqual([null, null, 31, 27]);
            expect(of('AL', 'noaa')).toEqual([7.8, null, 8, 7]);
            expect(of('CO', 'noaa')).toEqual([0, null, 0.4, 0.4]);
            expect(of('WA', 'noaa')).toEqual([21.4, null, 23.1, 20.5]);
            expect(of('WA', 'noaa_risk')).toEqual(['flooding likely', null, 'flooding possible', 'flooding occurring or imminent']);
            expect(of('CO', 'last_week')).toEqual([0, 1, 0, 0]);
        });

        it.each([
            ['17.0', 17],
            ['9', 9],
            ['7.8', 7.8],
            ['0.0', 0],
            ['0', 0],
            ['', null],
            [' ', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads a state\'s alerts and NOAA\'s count of %p as %p, keeping the row', (cell, read) => {
            const [row] = run({ kind: 'state-picks', report: `${FORMAT_15_HEADER}\n2026-12-21,WA,14.38,19.92,29.0,${cell},${cell},flooding possible` }).rows;

            expect(row).toEqual({ ...WA, alerts: read, noaa: read, noaa_risk: 'flooding possible' });
        });

        it.each([
            ['none', 'none'],
            ['heavy precipitation', 'heavy precipitation'],
            ['flooding possible', 'flooding possible'],
            ['flooding likely', 'flooding likely'],
            ['flooding occurring or imminent', 'flooding occurring or imminent'],
            ['None', 'none'],
            ['Heavy Precipitation', 'heavy precipitation'],
            [' FLOODING LIKELY ', 'flooding likely'],
            ['flooding  occurring   or imminent', 'flooding occurring or imminent'],
            ['flooding\tpossible', 'flooding possible'],
            ['', null],
            ['slight', null],
            ['moderate', null],
            ['high', null],
            ['flooding', null],
            ['heavy-precipitation', null],
            ['flooding possible or likely', null],
            ['3', null],
        ])('reads NOAA\'s risk of %p as %p: one of NOAA\'s words, in capitals or not, or none', (risk, read) => {
            const [row] = run({ kind: 'state-picks', report: `${FORMAT_15_HEADER}\n2026-12-21,WA,14.38,19.92,29.0,31.0,23.1,${risk}` }).rows;

            expect(row.noaa_risk).toBe(read);
        });

        it('reads a state in capitals, and passes over a row whose state is not two letters, or that predicts nothing', () => {
            const rows = run({
                kind: 'state-picks',
                report: [
                    STATE_HEADER,
                    '2026-12-21, al ,6.51,7.26,17.0',
                    '2026-12-21,T1,2.8,2.5,3.0',
                    '2026-12-21,TEX,2.8,2.5,3.0',
                    '2026-12-21,,2.8,2.5,3.0',
                    '2026-12-21,ID,2.57,,4.0',
                    '2026-12-21,KY,7.93,many,13.0',
                    '2026-12-21,ND,0.22,0.0,0.0',
                ].join('\n'),
            }).rows;

            expect(rows.map((row) => [row.state, row.predicted])).toEqual([['AL', 7.26], ['ND', 0]]);
            expect(rows[0]).toEqual(AL);
        });

        it('keeps the later row of a state written twice in a week, but not one that predicts nothing', () => {
            const rows = run({
                kind: 'state-picks',
                report: [
                    STATE_HEADER,
                    '2026-12-21,AL,6.4,7.1,16.0',
                    '2026-12-21,WA,14.38,19.92,29.0',
                    '2026-12-21,al,6.51,7.26,17.0',
                    '2026-12-21,WA,14.4,,30.0',
                ].join('\n'),
            }).rows;

            expect(rows).toEqual([AL, WA]);
        });

        it('keeps a state\'s row for each week it is written for, each with its own alerts and NOAA\'s, and the later of two in the same week', () => {
            const rows = run({
                kind: 'state-picks',
                report: [
                    FORMAT_15_HEADER,
                    '2026-12-21,AL,6.4,7.1,16.0,8,7.9,none',
                    '2026-12-14,AL,6.31,7.04,8.0,12.0,7.0,none',
                    '2026-12-21,al,6.51,7.26,17.0,9,8.0,heavy precipitation',
                    '2026-12-21,AL,6.6,,17.0,10,8.1,flooding likely',
                ].join('\n'),
            }).rows;

            expect(rows).toEqual(AL_WEEKS.slice(2));
        });

        it('reads last week\'s count and the usual as numbers, 17.0 as 17, and a cell it cannot read as none, keeping the row, and puts a row with no week last', () => {
            const rows = run({
                kind: 'state-picks',
                report: [
                    STATE_HEADER,
                    'Monday,AL,6.51,7.26,',
                    '2026-12-21,AZ,,0.79,2.5',
                    '2026-12-21,AR,n/a,3.41,seven',
                    '2026-12-21,CA,12.64,17.47',
                    '2026-12-21,CO,0.41,0.41,0.0',
                ].join('\n'),
            }).rows;

            expect(rows).toEqual([
                { week: '2026-12-21', state: 'AR', usual: null, predicted: 3.41, last_week: null, ...NO_FORMAT_15 },
                { week: '2026-12-21', state: 'AZ', usual: null, predicted: 0.79, last_week: 2.5, ...NO_FORMAT_15 },
                { week: '2026-12-21', state: 'CA', usual: 12.64, predicted: 17.47, last_week: null, ...NO_FORMAT_15 },
                { week: '2026-12-21', state: 'CO', usual: 0.41, predicted: 0.41, last_week: 0, ...NO_FORMAT_15 },
                { week: null, state: 'AL', usual: 6.51, predicted: 7.26, last_week: null, ...NO_FORMAT_15 },
            ]);
        });

        it.each([
            'Monday',
            '',
            '2026-12',
            '12/21/2026',
            '2026-13-01',
            '2026-02-30',
        ])('reads a week of %p, not a day on the calendar, as none, and puts its rows after every week\'s, by state, as no week is newer', (week) => {
            const rows = run({
                kind: 'state-picks',
                report: [
                    FORMAT_15_HEADER,
                    `${week},WA,14.4,19.9,29.0,,,`,
                    '2026-12-14,AL,6.31,7.04,8.0,12.0,7.0,none',
                    `${week},CO,0.4,0.4,0.0,,,`,
                    '2026-12-21,AL,6.51,7.26,17.0,9,8.0,heavy precipitation',
                ].join('\n'),
            }).rows;

            expect(rows.map((row) => [row.week, row.state])).toEqual([['2026-12-21', 'AL'], ['2026-12-14', 'AL'], [null, 'CO'], [null, 'WA']]);
        });

        it.each([
            ['answered with null', null],
            ['empty', ''],
            ['a header alone', STATE_HEADER],
            ['of format 15, a header alone', FORMAT_15_HEADER],
            ['with no row that names a state and a prediction', `${STATE_HEADER}\n2026-12-21,,1.2,1.6,1.0\n2026-12-21,TX,6.12,,12.0`],
            ['of format 15 with no row that names a state and a prediction', `${FORMAT_15_HEADER}\n2026-12-21,,1.2,1.6,1.0,2.0,1.5,none\n2026-12-14,TX,6.12,,12.0,14.0,6.0,none`],
            ['not text', { rows: [] }],
        ])('gives none for a file %s', (name, report) => {
            expect(run({ kind: 'state-picks', report: report }).rows).toBeNull();
        });
    });
});

//
// the task of refiner moves as a format 16 listing names it (#376), with its
// one score, and the types of model, with the one it brings, an MLP
//
const REFINERS_TASK = {
    id: 'refiner-moves',
    name: 'Refiner moves',
    description: 'Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. Predicted every night from flood alerts where refineries are, and scored once the sell day’s prices are in.',
    scores: ['acc_up'],
};
const REFINER_TYPES = [...MODEL_TYPES, { id: 'mlp', name: 'MLP' }];
const MLP = 'mlp-refinery-floods';
const GNN = 'gnn-refinery-floods';

//
// the tasks of a format 16 listing: stock moves, refiner moves, and weather
// alerts, which the listing now names Alert counts
//
const SIXTEEN_TASKS = [{ id: 'next-day-move', name: 'Stock moves', description: '' }, REFINERS_TASK, { ...WEATHER_TASK, name: 'Alert counts' }];

//
// a set of scores as the worker reads a refiner model's: acc_up alone, and
// every other score and loss's three parts null
//
const accuracy = (acc) => ({ loss: null, auc_up: null, auc_beats: null, acc_up: acc, ...NO_PARTS });

//
// how mlp-refinery-floods' live version did on its validation days, as a
// format 16 listing gives it (#376): 4 of its 250 days, out of order, its loss
// on them, and its copy's that reads no floods, the baseline's. It replaced no
// version it was tested against, and went live on schedule
//
const REFINER_HELD_OUT = {
    days: ['2027-04-30', '2026-05-04', '2027-04-29', '2026-05-05'],
    loss: 0.6874,
    replaced_loss: null,
    baseline_loss: 0.6921,
    reason: 'monthly_refit',
};

//
// the same as the pages get it, the days oldest first
//
const REFINER_HELD_READ = {
    days: ['2026-05-04', '2026-05-05', '2027-04-29', '2027-04-30'],
    loss: 0.6874,
    baseline_loss: 0.6921,
    replaced_loss: null,
    reason: 'monthly_refit',
};

//
// mlp-refinery-floods as a format 16 listing gives it (#376), the issue's
// example: an MLP in the finance category, 105 nights scored, its accuracy over
// the newest 20 of them beside always calling up's, on its one hold of 20
// trading days as on its plain scores, and its live version the monthly
// retrain of the night of Jun 1, 2027
//
function refinerEntry(overrides = {}) {
    return entry({
        name: MLP,
        task: 'refiner-moves',
        type: 'mlp',
        category: 'finance',
        description: 'MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are',
        started: '2026-12-21',
        retired: null,
        scored_days: 105,
        down: null,
        behind: [],
        live: {
            since: '2027-06-01',
            version: '20270601_mlp-refinery-floods',
            kind: 'monthly',
            fine_tune: null,
            days: { training: 4612, stopping: 250, first: '2008-01-02', last: '2027-04-30' },
            held_out: REFINER_HELD_OUT,
        },
        attempts: { total: 7, went_live: 7 },
        score: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.675 },
        baseline: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.65 },
        holds: { '20d': { days: 105, score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } } },
        ...overrides,
    });
}

//
// its live block with `held_out` in place of its own, or with none at all
// where it is undefined
//
function refinerLive(heldOut) {
    const live = { ...refinerEntry().live };

    if (heldOut === undefined) {
        delete live.held_out;
    } else {
        live.held_out = heldOut;
    }

    return live;
}

//
// a format 16 listing of `models`: the tasks of stock moves, refiner moves and
// weather alerts, and the types of model, with the MLP, and the categories,
// each of `extra` in place of the listing's own
//
function sixteen(models, extra = {}) {
    return run({
        kind: 'list',
        report: {
            format_version: 16,
            average_days: 20,
            types: REFINER_TYPES,
            categories: MODEL_CATEGORIES,
            ...listingOf(models, SIXTEEN_TASKS),
            ...extra,
        },
    });
}

//
// mlp-refinery-floods as the pages get it
//
const MLP_READ = {
    name: MLP,
    task: 'refiner-moves',
    type: 'mlp',
    category: 'finance',
    description: 'MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are',
    started: '2026-12-21',
    retired: null,
    scored_days: 105,
    average_days: 20,
    live: {
        since: '2027-06-01',
        went_live_on: null,
        kind: 'monthly',
        days: { training: 4612, stopping: 250, first: '2008-01-02', last: '2027-04-30' },
        fine_tune: null,
        held_out: REFINER_HELD_READ,
    },
    attempts: { total: 7, went_live: 7 },
    score: accuracy(0.675),
    baseline: accuracy(0.65),
    holds: { '20d': { days: 105, score: accuracy(0.675), baseline: accuracy(0.65) } },
    down: null,
    behind: [],
};

//
// a stock model's live version's held-out days, as a listing has given them
// for every model since format 10, and the worker reads of a refiner model
// alone
//
const STOCK_HELD_OUT = { days: ['2026-12-15', '2026-12-14', '2026-12-16'], loss: 1.6, replaced_loss: 1.62, baseline_loss: 1.66, reason: 'ahead_of_live' };

//
// each pick's averages over every scored night, as the issue's summary gives
// them (#376): Valero's and the five refiners', over 105 nights
//
const VLO_AVERAGES = {
    name: 'Valero', nights: 105, right: 0.571, always_up: 0.543, leaned_up_nights: 39, rose_leaned_up: 0.667, other_nights: 66, rose_other: 0.47, windows: 5,
};
const REFINERS5_AVERAGES = {
    name: 'Five refiners', nights: 105, right: 0.552, always_up: 0.562, leaned_up_nights: 36, rose_leaned_up: 0.639, other_nights: 69, rose_other: 0.522, windows: 5,
};

//
// mlp-refinery-floods' summary as the api answers it (#376): the listing's
// fields, which the worker reads none of here; its picks, Valero and five
// refiners averaged; 'live', with its averages over its newest 20 scored
// nights, given as days and again as its one hold's, `20d_days`, and each
// pick's over all 105; and its trend, here the newest 3 of its 60 nights,
// each an average over the 20 nights up to it
//
const REFINER_SUMMARY = {
    name: MLP,
    task: 'refiner-moves',
    scored_days: 105,
    status: 'live',
    average_days: 20,
    picks: [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }],
    averages: {
        days: 20,
        '20d_days': 20,
        model: { acc_up: 0.675 },
        baseline: { acc_up: 0.65 },
        picks: { VLO: VLO_AVERAGES, refiners5: REFINERS5_AVERAGES },
    },
    trend: [
        { day: '2027-05-19', score: { acc_up: 0.65 }, baseline: { acc_up: 0.625 } },
        { day: '2027-05-20', score: { acc_up: 0.6625 }, baseline: { acc_up: 0.6375 } },
        { day: '2027-05-21', score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } },
    ],
};

//
// one of a refiner model's averages as the worker reads a format 16 summary's
// (#376): acc_up alone, and from format 17 its loss and its up/down AUC
// beside it, null where the summary gives none
//
const upOnly = (acc) => ({ loss: null, auc_up: null, acc_up: acc });

//
// a night of its trend as the worker reads a format 16 summary's: the acc_up
// pair alone, the model's and the baseline's, and the rest null
//
const upPoint = (day, acc, base) => ({ day: day, loss: null, auc_up: null, acc_up: acc, baseline_loss: null, baseline_auc_up: null, baseline_acc_up: base });

//
// the same summary as the pages get it
//
const REFINER_SUMMARY_READ = {
    status: 'live',
    average_days: 20,
    picks: [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }],
    averages: {
        days: 20,
        model: upOnly(0.675),
        baseline: upOnly(0.65),
        usual: null,
        last_week: null,
        noaa: null,
        picks: { VLO: VLO_AVERAGES, refiners5: REFINERS5_AVERAGES },
    },
    trend: [
        upPoint('2027-05-19', 0.65, 0.625),
        upPoint('2027-05-20', 0.6625, 0.6375),
        upPoint('2027-05-21', 0.675, 0.65),
    ],
};

//
// what the worker reads off a refiner model's summary
//
const refinerSummaryOf = (report) => run({ kind: 'summary', report: report }).summary;

//
// what it reads off the averages of one, `averages` in place of its own
//
const refinerAveragesOf = (averages) => refinerSummaryOf({ ...REFINER_SUMMARY, averages: averages }).averages;

//
// mlp-refinery-floods' history as the trainer writes it, from format 16
// (#376): a row per monthly attempt, oldest first, each built from scratch on
// the first night of its month and gone live on schedule. Each counts the days
// it fit on and was validated on, rather than listing them, and gives its loss
// on its validation days beside its copy's that reads no floods. Its first, on
// the night it started, Dec 21, 2026; May 3, 2027's, which made May's calls;
// and Jun 1's, the issue's row, live
//
const REFINER_HISTORY = ['day', 'kind', 'went_live', 'reason', 'attempt', 'fitting_days', 'stopping_days', 'started',
    'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss'];
const REFINER_NIGHTS = csv(REFINER_HISTORY, [
    ['2026-12-21', 'monthly', 'true', 'monthly_refit', '20261221_mlp-refinery-floods', 4512, 250, '2026-12-22T05:40:02+00:00', 228.1, 246.3, 0.6902, 0.6915],
    ['2027-05-03', 'monthly', 'true', 'monthly_refit', '20270503_mlp-refinery-floods', 4592, 250, '2027-05-04T05:39:48+00:00', 230.2, 247.9, 0.6881, 0.693],
    ['2027-06-01', 'monthly', 'true', 'monthly_refit', '20270601_mlp-refinery-floods', 4612, 250, '2027-06-02T05:41:12+00:00', 231.4, '249.0', 0.6874, 0.6921],
]);

//
// a refiner model's track record as the trainer writes it, from format 16
// (#376): a row per night, written once its 20 trading days are over, with the
// version that made its calls, how many picks have a result, the share of them
// called right and the share that went up, and for each pick, VLO then
// refiners5, the model's chance and its copy's, its return, and whether it went
// up, was called right and leaned up, `1` or `0`
//
const PICK_COLUMNS = ['chance', 'chance_none', 'return', 'went_up', 'right', 'leaned_up'];
const REFINER_TRACK = ['day', 'version', 'picks', 'acc_up', 'baseline_acc_up',
    ...['VLO', 'refiners5'].flatMap((pick) => PICK_COLUMNS.map((column) => `${pick}_${column}`))];
const MAY_VERSION = '20270503_mlp-refinery-floods';

//
// the issue's night, Fri May 21, 2027: Valero called up and went down, and the
// five refiners called up and went up, the floods pushing each call toward
// down -- one of two right, and one of two up
//
const MAY_21 = ['2027-05-21', MAY_VERSION, 2, 0.5, 0.5, 0.5612, 0.5655, -0.0183, 0, 0, 0, 0.5288, 0.5301, 0.0214, 1, 1, 0];

//
// the GNN's row for the same night: Valero alone, its five refiners' cells
// empty -- called up and went down, so none right and none up
//
const GNN_NIGHT = ['2027-05-21', '20270503_gnn-refinery-floods', 1, 0, 0, 0.5612, 0.5655, -0.0183, 0, 0, 0, '', '', '', '', '', ''];

//
// 25 nights from Mon May 3, 2027, a weekday each: Valero called up and went up
// every night, and the five refiners went down every night, called down on
// even nights and up on odd ones -- both right, then one, so the newest 20
// average 0.75, against always up's 0.5
//
const REFINER_RECORD = csv(REFINER_TRACK, weekdaysFrom(25, '2027-05-03').map((day, at) => {
    const both = at % 2 === 0;

    return [day, MAY_VERSION, 2, both ? 1 : 0.5, 0.5, 0.61, 0.58, 0.012, 1, 1, 1, both ? 0.48 : 0.52, 0.53, -0.004, 0, both ? 1 : 0, 0];
}));

//
// mlp-refinery-floods' calls as the api answers them (#376), for signed-in
// readers: its newest nights, the newest first, Valero before the five
// refiners. The night of Wed Jun 23, 2027 is not scored yet, so its return,
// went_up and right are empty; May 21's is, the issue's night
//
const CALLS_HEADER = 'day,pick,name,buy_on,sell_on,chance,chance_none,call,lean,return,went_up,right';
const CALLS_FILE = [
    CALLS_HEADER,
    '2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,',
    '2027-06-23,refiners5,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,',
    '2027-05-21,VLO,Valero,2027-05-24,2027-06-23,0.5612,0.5655,up,down,-0.018300,false,false',
    '2027-05-21,refiners5,Five refiners,2027-05-24,2027-06-23,0.5288,0.5301,up,down,0.021400,true,true',
].join('\n');

//
// Valero's call on the night of Jun 23 as the pages get it, and the five
// refiners' on May 21, scored
//
const VLO_CALL = {
    day: '2027-06-23',
    pick: 'VLO',
    name: 'Valero',
    buy_on: '2027-06-24',
    sell_on: '2027-07-23',
    chance: 0.6123,
    chance_none: 0.5601,
    call: 'up',
    lean: 'up',
    return: null,
    went_up: null,
    right: null,
};
const REFINERS5_SCORED = {
    day: '2027-05-21',
    pick: 'refiners5',
    name: 'Five refiners',
    buy_on: '2027-05-24',
    sell_on: '2027-06-23',
    chance: 0.5288,
    chance_none: 0.5301,
    call: 'up',
    lean: 'down',
    return: 0.0214,
    went_up: true,
    right: true,
};

describe('the refiner models, from format 16 on (#376)', () => {
    describe('in the listing', () => {
        it('reads a refiner model as the pages draw it: its task with its one score, its MLP type, its one hold of 20 trading days, and how its live version did on its validation days', () => {
            const answer = sixteen([refinerEntry()]);

            expect(answer).toMatchObject({ format_version: 16, average_days: 20, types: REFINER_TYPES, categories: MODEL_CATEGORIES });
            expect(answer.tasks).toEqual([REFINERS_TASK]);
            expect(answer.models).toEqual([MLP_READ]);
        });

        it('reads the GNN beside it as any model of the task, and names the weather task as the listing does, Alert counts', () => {
            const description = 'Graph neural network that predicts whether Valero goes up over 20 trading days, from floods where refineries are in each state and the states it borders';
            const answer = sixteen([
                entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', category: 'finance' }),
                refinerEntry(),
                refinerEntry({ name: GNN, type: 'gnn', description: description }),
                weatherEntry(),
            ]);

            expect(answer.tasks.map((task) => [task.id, task.name])).toEqual([
                ['next-day-move', 'Stock moves'], ['refiner-moves', 'Refiner moves'], ['weather-alerts', 'Alert counts'],
            ]);
            expect(answer.models.map((model) => [model.name, model.task, model.type, model.average_days])).toEqual([
                ['tables-gnn', 'next-day-move', 'gnn', 20],
                [MLP, 'refiner-moves', 'mlp', 20],
                [GNN, 'refiner-moves', 'gnn', 20],
                ['linear-flood-alerts', 'weather-alerts', 'linear', undefined],
            ]);
            expect(answer.models[2]).toEqual({ ...MLP_READ, name: GNN, type: 'gnn', description: description });
        });

        it('reads a refiner model before its first result: no scored night, its accuracy and always up\'s null, and its first version\'s validation days', () => {
            const nothing = { loss: null, auc_up: null, auc_beats: null, acc_up: null };
            const [model, none] = sixteen([
                refinerEntry({
                    scored_days: 0,
                    live: { ...refinerLive(REFINER_HELD_OUT), since: '2026-12-21', kind: 'first' },
                    attempts: { total: 1, went_live: 1 },
                    score: nothing,
                    baseline: nothing,
                    holds: { '20d': { days: 0, score: { acc_up: null }, baseline: { acc_up: null } } },
                }),
                refinerEntry({ name: GNN, scored_days: 0, score: null, baseline: null, holds: { '20d': { days: 0, score: null, baseline: null } } }),
            ]).models;

            expect(model).toEqual({
                ...MLP_READ,
                scored_days: 0,
                live: { ...MLP_READ.live, since: '2026-12-21', kind: 'first' },
                attempts: { total: 1, went_live: 1 },
                score: accuracy(null),
                baseline: accuracy(null),
                holds: { '20d': { days: 0, score: accuracy(null), baseline: accuracy(null) } },
            });
            expect(none).toMatchObject({ scored_days: 0, score: null, baseline: null, holds: { '20d': { days: 0, score: null, baseline: null } } });
        });

        it('reads a refiner model\'s holds in its 20 days alone, and a 1d, 30d, 2w or combined on it as none of its holds', () => {
            const held = { days: 5, score: { acc_up: 0.6 }, baseline: { acc_up: 0.55 } };
            const all = { '1d': held, '5d': held, '20d': held, '30d': held, combined: held, '2w': held, '1m': held };
            const [refiner, stock, pairs] = sixteen([
                refinerEntry({ holds: all }),
                entry({ name: 'tables-gnn', task: 'next-day-move', holds: all }),
                entry({ name: 'tables-pairs', task: 'option-pairs', holds: all }),
            ]).models;

            expect(refiner.holds).toEqual({ '20d': { days: 5, score: accuracy(0.6), baseline: accuracy(0.55) } });
            expect(Object.keys(stock.holds)).toEqual(['1d', '5d', '20d', 'combined']);
            expect(Object.keys(pairs.holds)).toEqual(['20d', '30d']);
            expect(sixteen([refinerEntry({ holds: { '1d': held, combined: held } })]).models[0]).not.toHaveProperty('holds');
        });

        it.each([
            ['as the api gives it', REFINER_HELD_OUT, REFINER_HELD_READ],
            ['with no days', { ...REFINER_HELD_OUT, days: [] }, { ...REFINER_HELD_READ, days: [] }],
            [
                'with days that are not days on the calendar',
                { ...REFINER_HELD_OUT, days: ['2027-04-30', 'soon', 7, null, '2026-13-01', '2026-02-30', ' 2026-05-04 ', ['2026-05-05']] },
                { ...REFINER_HELD_READ, days: ['2026-05-04', '2027-04-30'] },
            ],
            ['with its days as text, not a list', { ...REFINER_HELD_OUT, days: '2026-05-04 2027-04-30' }, { ...REFINER_HELD_READ, days: [] }],
            [
                'with losses that are not numbers',
                { ...REFINER_HELD_OUT, loss: '0.6874', baseline_loss: Infinity, replaced_loss: NaN },
                { ...REFINER_HELD_READ, loss: null, baseline_loss: null, replaced_loss: null },
            ],
            [
                'with the loss of a version it replaced, and why it went live ahead of it',
                { ...REFINER_HELD_OUT, loss: 0, replaced_loss: 0.6902, reason: 'ahead_of_live' },
                { ...REFINER_HELD_READ, loss: 0, replaced_loss: 0.6902, reason: 'ahead_of_live' },
            ],
            ['with a reason to trim', { ...REFINER_HELD_OUT, reason: ' monthly_refit ' }, REFINER_HELD_READ],
            ['with a reason this does not know, as text', { ...REFINER_HELD_OUT, reason: 'on_schedule' }, { ...REFINER_HELD_READ, reason: 'on_schedule' }],
            ['with no reason', { ...REFINER_HELD_OUT, reason: '' }, { ...REFINER_HELD_READ, reason: null }],
            ['with a reason that is not text', { ...REFINER_HELD_OUT, reason: 7 }, { ...REFINER_HELD_READ, reason: null }],
            ['empty', {}, { days: [], loss: null, baseline_loss: null, replaced_loss: null, reason: null }],
        ])('reads a live version\'s held_out given %s', (name, given, read) => {
            const [model] = sixteen([refinerEntry({ live: refinerLive(given) })]).models;

            expect(model.live.held_out).toEqual(read);
        });

        it.each([
            ['gives none', undefined],
            ['gives it as null, as for a version with no row in its history', null],
            ['gives it as text', 'monthly_refit'],
            ['gives it as a list', [REFINER_HELD_OUT]],
            ['gives it as a number', 0.6874],
        ])('carries no held_out for a live version the listing %s', (name, heldOut) => {
            const [model] = sixteen([refinerEntry({ live: refinerLive(heldOut) })]).models;

            expect(model.live).toEqual({ since: '2027-06-01', went_live_on: null, kind: 'monthly', days: MLP_READ.live.days, fine_tune: null });
        });

        it('gives no other model\'s live version its held_out, which the listing has given every model since format 10, so a stock, pairs or weather model\'s reads exactly as before', () => {
            const [stock, pairs, weather] = sixteen([
                entry({ name: 'tables-gnn', task: 'next-day-move', live: { since: '2026-12-17', kind: 'nightly', held_out: STOCK_HELD_OUT } }),
                entry({ name: 'tables-pairs', task: 'option-pairs', live: { since: '2026-12-14', kind: 'first', held_out: STOCK_HELD_OUT } }),
                weatherEntry(),
            ]).models;

            [stock, pairs, weather].forEach((model) => expect(model.live).not.toHaveProperty('held_out'));
            expect(stock.live).toEqual({ since: '2026-12-17', went_live_on: null, kind: 'nightly', days: null, fine_tune: null });
            expect(weather.live).toEqual({
                since: '2026-11-30', went_live_on: null, kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null,
            });
        });

        it.each([
            ['format 15', 15],
            ['format 10, the first to give a live version\'s held_out', 10],
            ['no format at all', undefined],
        ])('reads every model of a format 16 listing exactly as a listing of %s does, a refiner model with its held_out either way', (name, format) => {
            const models = [
                entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', category: 'finance', live: { since: '2026-12-17', kind: 'nightly', held_out: STOCK_HELD_OUT } }),
                weatherEntry(),
                refinerEntry(),
            ];
            const before = sixteen(models, { format_version: format }).models;
            const after = sixteen(models).models;

            expect(after).toEqual(before);
            [after, before].forEach((read) => {
                expect(read.map((model) => 'held_out' in model.live)).toEqual([false, false, true]);
                expect(read[2].live.held_out).toEqual(REFINER_HELD_READ);
            });
        });
    });

    describe('its summary, the summary kind', () => {
        it('reads a refiner model\'s summary as the pages draw it: its picks in its order, its accuracy beside always up\'s, each pick\'s over every scored night, and its trend', () => {
            expect(run({ kind: 'summary', name: MLP, report: REFINER_SUMMARY })).toEqual({ kind: 'summary', name: MLP, summary: REFINER_SUMMARY_READ });
        });

        it('reads the GNN\'s, which calls Valero alone', () => {
            const read = refinerSummaryOf({
                ...REFINER_SUMMARY,
                name: GNN,
                picks: [{ id: 'VLO', name: 'Valero' }],
                averages: { ...REFINER_SUMMARY.averages, picks: { VLO: VLO_AVERAGES } },
            });

            expect(read).toEqual({
                ...REFINER_SUMMARY_READ,
                picks: [{ id: 'VLO', name: 'Valero' }],
                averages: { ...REFINER_SUMMARY_READ.averages, picks: { VLO: VLO_AVERAGES } },
            });
        });

        it('reads one before its first result: new, of no nights, with no accuracy, no pick scored yet, and no trend', () => {
            const unscored = { name: 'Valero', nights: 0, right: null, always_up: null, leaned_up_nights: 0, rose_leaned_up: null, other_nights: 0, rose_other: null, windows: 0 };
            const read = refinerSummaryOf({
                ...REFINER_SUMMARY,
                status: 'new',
                averages: { days: 0, '20d_days': 0, model: { acc_up: null }, baseline: { acc_up: null }, picks: { VLO: unscored } },
                trend: [],
            });

            expect(read).toEqual({
                status: 'new',
                average_days: 20,
                picks: REFINER_SUMMARY_READ.picks,
                averages: { days: 0, model: null, baseline: null, usual: null, last_week: null, noaa: null, picks: { VLO: unscored } },
                trend: [],
            });
        });

        it('reads its picks in the summary\'s order, trimmed, passing over an entry with no id or that is not an object, and an id given twice, and naming one with no name by its id', () => {
            const picks = [
                { id: ' refiners5 ', name: ' Five refiners ' },
                { name: 'No id' },
                { id: '', name: 'Empty' },
                { id: ' ', name: 'Blank' },
                { id: 7, name: 'Seven' },
                'VLO',
                null,
                ['VLO'],
                { id: 'VLO', name: 'Valero' },
                { id: 'VLO', name: 'Again' },
                { id: 'refiners5', name: 'Again' },
                { id: 'XOM' },
                { id: 'CVX', name: 7 },
            ];

            expect(refinerSummaryOf({ ...REFINER_SUMMARY, picks: picks }).picks).toEqual([
                { id: 'refiners5', name: 'Five refiners' },
                { id: 'VLO', name: 'Valero' },
                { id: 'XOM', name: 'XOM' },
                { id: 'CVX', name: 'CVX' },
            ]);
        });

        it('reads a summary whose picks are an empty list as a refiner model\'s that calls none', () => {
            expect(refinerSummaryOf({ ...REFINER_SUMMARY, picks: [] })).toEqual({ ...REFINER_SUMMARY_READ, picks: [] });
        });

        it.each([
            [105, 105],
            [0, 0],
            [5.5, null],
            [-1, null],
            ['105', null],
            [Infinity, null],
            [null, null],
            [undefined, null],
        ])('reads a pick\'s count of nights, %p, as %p, and its other counts alike', (count, read) => {
            const pick = { ...VLO_AVERAGES, nights: count, leaned_up_nights: count, other_nights: count, windows: count };

            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, picks: { VLO: pick } }).picks.VLO)
                .toEqual({ ...VLO_AVERAGES, nights: read, leaned_up_nights: read, other_nights: read, windows: read });
        });

        it.each([
            [0.571, 0.571],
            [0, 0],
            [1, 1],
            ['0.571', null],
            [Infinity, null],
            [NaN, null],
            [null, null],
            [undefined, null],
        ])('reads a pick\'s share called right, %p, as %p, and its other shares alike', (share, read) => {
            const pick = { ...VLO_AVERAGES, right: share, always_up: share, rose_leaned_up: share, rose_other: share };

            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, picks: { VLO: pick } }).picks.VLO)
                .toEqual({ ...VLO_AVERAGES, right: read, always_up: read, rose_leaned_up: read, rose_other: read });
        });

        it.each([
            ['Valero', 'Valero'],
            [' Valero ', 'Valero'],
            ['', null],
            [7, null],
            [null, null],
        ])('reads a pick\'s name of %p as %p', (name, read) => {
            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, picks: { VLO: { ...VLO_AVERAGES, name: name } } }).picks.VLO.name).toBe(read);
        });

        it('keeps each pick\'s averages the summary gives, by its id, passing over those that are not an object', () => {
            const picks = { VLO: VLO_AVERAGES, refiners5: null, XOM: 'none', CVX: [VLO_AVERAGES], MPC: 105, PSX: { nights: 3 } };

            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, picks: picks }).picks).toEqual({
                VLO: VLO_AVERAGES,
                PSX: { name: null, nights: 3, right: null, always_up: null, leaned_up_nights: null, rose_leaned_up: null, other_nights: null, rose_other: null, windows: null },
            });
        });

        it.each([
            ['not given', undefined],
            ['null', null],
            ['text', 'VLO'],
            ['a list', [VLO_AVERAGES]],
        ])('gives no pick\'s averages for averages.picks %s', (name, picks) => {
            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, picks: picks }).picks).toEqual({});
        });

        it.each([
            [{ days: 20, '20d_days': 18 }, 20],
            [{ '20d_days': 18 }, 18],
            [{ days: '20', '20d_days': 18 }, 18],
            [{ days: null, '20d_days': 0 }, 0],
            [{ days: 0 }, 0],
            [{ days: 4.5 }, null],
            [{ days: -1, '20d_days': -1 }, null],
            [{ '2w_days': 4 }, null],
            [{}, null],
        ])('reads how many nights its averages take in from %p as %p: its days, or its one hold\'s where it gives none', (given, days) => {
            expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, days: undefined, '20d_days': undefined, ...given }).days).toBe(days);
        });

        it.each([
            [{ acc_up: 0.675 }, upOnly(0.675)],
            [{ acc_up: 0 }, upOnly(0)],
            [{ acc_up: 0.675, loss: 0.6874, alerts: 3 }, { loss: 0.6874, auc_up: null, acc_up: 0.675 }],
            [{ acc_up: null }, null],
            [{ acc_up: '0.675' }, null],
            [{ acc_up: Infinity }, null],
            [{ acc_up_20d: 0.675 }, null],
            [{ loss: 0.6874 }, { loss: 0.6874, auc_up: null, acc_up: null }],
            [{}, null],
            [null, null],
            [[0.675], null],
            ['0.675', null],
        ])('reads an average of %p as %p, the model\'s and the baseline\'s alike', (given, read) => {
            ['model', 'baseline'].forEach((set) => {
                expect(refinerAveragesOf({ ...REFINER_SUMMARY.averages, [set]: given })[set]).toEqual(read);
            });
        });

        it('reads none of a weather model\'s guesses, nor NOAA\'s, whatever the summary gives', () => {
            const averages = refinerAveragesOf({ ...REFINER_SUMMARY.averages, usual: { loss: 1.016 }, last_week: { loss: 1.145 }, noaa: { loss: 1.036, weeks: 3 } });

            expect(averages).toMatchObject({ usual: null, last_week: null, noaa: null });
        });

        it('reads its trend oldest first, passing over an entry with no day on the calendar or that is not an object, keeping the later entry of a day given twice, and an accuracy that is not a number as none', () => {
            const trend = [
                REFINER_SUMMARY.trend[2],
                REFINER_SUMMARY.trend[0],
                { day: '2027-13-01', score: { acc_up: 0.6 }, baseline: { acc_up: 0.6 } },
                { day: 'May 20', score: { acc_up: 0.6 }, baseline: { acc_up: 0.6 } },
                { score: { acc_up: 0.6 }, baseline: { acc_up: 0.6 } },
                null,
                '2027-05-20',
                ['2027-05-20'],
                { day: ' 2027-05-24 ' },
                { day: '2027-05-20', score: { acc_up: '0.6625' }, baseline: { acc_up: 0.6375 } },
                { day: '2027-05-25', score: { loss: 0.69 }, baseline: 0.65 },
            ];

            expect(refinerSummaryOf({ ...REFINER_SUMMARY, trend: trend }).trend).toEqual([
                upPoint('2027-05-19', 0.65, 0.625),
                upPoint('2027-05-20', null, 0.6375),
                upPoint('2027-05-21', 0.675, 0.65),
                upPoint('2027-05-24', null, null),
                { ...upPoint('2027-05-25', null, null), loss: 0.69 },
            ]);
        });

        it.each([
            ['not given', undefined],
            ['null', null],
            ['text', 'none'],
            ['an object', { '2027-05-21': 0.675 }],
            ['empty', []],
        ])('gives an empty trend for one %s', (name, trend) => {
            expect(refinerSummaryOf({ ...REFINER_SUMMARY, trend: trend }).trend).toEqual([]);
        });

        it('reads its status and how many nights it averages as a weather model\'s are', () => {
            expect(refinerSummaryOf({ ...REFINER_SUMMARY, status: ' new ', average_days: 20 })).toMatchObject({ status: 'new', average_days: 20 });
            expect(refinerSummaryOf({ ...REFINER_SUMMARY, status: 7, average_days: '20' })).toMatchObject({ status: null, average_days: null });
        });

        it('reads one with nothing else in it, or averages that are not an object, as nothing known', () => {
            const nothing = { days: null, model: null, baseline: null, usual: null, last_week: null, noaa: null, picks: {} };

            expect(refinerSummaryOf({ picks: [] })).toEqual({ status: null, average_days: null, picks: [], averages: nothing, trend: [] });
            [null, 'none', [REFINER_SUMMARY.averages]].forEach((averages) => {
                expect(refinerAveragesOf(averages)).toEqual(nothing);
            });
        });

        it.each([
            ['gives none', undefined],
            ['gives them as null', null],
            ['gives them as text', 'VLO'],
            ['gives them as an object', { VLO: 'Valero' }],
        ])('reads a summary whose picks are not a list, as a weather model\'s is, exactly as before: one that %s', (name, picks) => {
            const report = { ...SUMMARY };

            if (picks !== undefined) {
                report.picks = picks;
            }

            expect(run({ kind: 'summary', report: report }).summary).toEqual(SUMMARY_READ);
        });

        it('takes a weather model\'s number of weeks from its own hold\'s key alone, never a refiner model\'s', () => {
            const averages = { ...SUMMARY.averages, days: undefined, '2w_days': undefined, '20d_days': 4 };

            expect(run({ kind: 'summary', report: { ...SUMMARY, averages: averages } }).summary.averages.days).toBeNull();
        });
    });

    describe('in the history', () => {
        it('reads each monthly attempt: that it went live on schedule, its version, when it ran, how long it took, its loss beside its copy\'s that reads no floods, and how many days it fit on and was validated on', () => {
            const rows = run({ kind: 'history', name: MLP, report: REFINER_NIGHTS }).rows;

            expect(rows[2]).toEqual({
                day: '2027-06-01',
                kind: 'monthly',
                went_live: true,
                reason: 'monthly_refit',
                version: '20270601_mlp-refinery-floods',
                trained_again: null,
                started: '2027-06-02T05:41:12+00:00',
                tested: '2027-06-02',
                from: null,
                from_tuned: false,
                charge: '2027-05-04',
                held_out_days: [],
                training_days: null,
                studied_days: [],
                stopping_days: [],
                skipped_days: [],
                pending_days: [],
                unpicked_days: [],
                trained_again_days: [],
                training_seconds: 231.4,
                total_seconds: 249,
                trained_again_seconds: null,
                attempt: { ...accuracy(null), loss: 0.6874 },
                live: accuracy(null),
                baseline: { ...accuracy(null), loss: 0.6921 },
                fitting_count: 4612,
                stopping_count: 250,
            });
            expect(rows.map((row) => [row.day, row.tested, row.version, row.fitting_count, row.stopping_count, row.from, row.charge])).toEqual([
                ['2026-12-21', '2026-12-22', '20261221_mlp-refinery-floods', 4512, 250, null, null],
                ['2027-05-03', '2027-05-04', '20270503_mlp-refinery-floods', 4592, 250, null, '2026-12-22'],
                ['2027-06-01', '2027-06-02', '20270601_mlp-refinery-floods', 4612, 250, null, '2027-05-04'],
            ]);
        });

        it.each([
            ['4612', 4612],
            ['4612.0', 4612],
            ['0', 0],
            ['', null],
            ['4612.5', null],
            ['-1', null],
            ['many', null],
            ['2026-05-04 2026-05-05', null],
        ])('reads a count of days of %p as %p, the days fit on and those validated on alike', (cell, read) => {
            const [night] = run({ kind: 'history', report: `day,kind,went_live,fitting_days,stopping_days\n2027-06-01,monthly,true,${cell},${cell}` }).rows;

            expect([night.fitting_count, night.stopping_count]).toEqual([read, read]);
        });

        it('counts the days only where the history has a fitting_days column, so every other history reads as before, its stopping_days a list', () => {
            const [stock] = run({ kind: 'history', report: 'day,kind,went_live,stopping_days,attempt_loss\n2026-12-03,nightly,true,2026-11-30 2026-12-01,1.6' }).rows;
            const [counted] = run({ kind: 'history', report: 'day,kind,went_live,fitting_days\n2027-06-01,monthly,true,4612' }).rows;

            expect(stock.stopping_days).toEqual(['2026-11-30', '2026-12-01']);
            ['fitting_count', 'stopping_count'].forEach((key) => expect(stock).not.toHaveProperty(key));
            expect(counted).toMatchObject({ fitting_count: 4612, stopping_count: null, stopping_days: [] });
        });

        it.each([
            ['monthly_refit', 'monthly_refit'],
            [' monthly_refit ', 'monthly_refit'],
            ['first', 'first'],
            ['ahead_of_baseline', 'ahead_of_baseline'],
            ['Monthly_Refit', null],
            ['monthly', null],
            ['on_schedule', null],
            ['', null],
        ])('reads a reason of %p as %p', (cell, reason) => {
            const [night] = run({ kind: 'history', report: `day,kind,went_live,reason\n2027-06-01,monthly,true,${cell}` }).rows;

            expect(night.reason).toBe(reason);
        });
    });

    describe('in the track record', () => {
        const recordOf = (report, averageDays = 20) => run({ kind: 'track-record', name: MLP, average_days: averageDays, report: report }).rows;

        it('reads a night\'s call on each pick: how many have a result, and each one\'s chance beside its copy\'s, its return, and whether it went up, was called right and leaned up', () => {
            const [row] = recordOf(csv(REFINER_TRACK, [MAY_21]));
            const counted = { loss: 0, auc_up: 0, auc_beats: 0, acc_up: 1, up_log_loss: 0, beats_log_loss: 0, move_pinball: 0 };

            expect(row).toEqual({
                day: '2027-05-21',
                version: MAY_VERSION,
                score: accuracy(0.5),
                baseline: accuracy(0.5),
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
                pick_count: 2,
                by_pick: {
                    VLO: { chance: 0.5612, chance_none: 0.5655, return: -0.0183, went_up: false, right: false, leaned_up: false },
                    refiners5: { chance: 0.5288, chance_none: 0.5301, return: 0.0214, went_up: true, right: true, leaned_up: false },
                },
                average: accuracy(0.5),
                average_counts: counted,
                baseline_average: accuracy(0.5),
                baseline_average_counts: counted,
            });
            expect(heldCounts(row)).toEqual({});
        });

        it('reads the GNN\'s, whose five refiners\' cells are empty, with Valero\'s call alone', () => {
            const [row] = run({ kind: 'track-record', name: GNN, report: csv(REFINER_TRACK, [GNN_NIGHT]) }).rows;

            expect(row).toMatchObject({ pick_count: 1, score: accuracy(0), baseline: accuracy(0) });
            expect(row.by_pick).toEqual({ VLO: { chance: 0.5612, chance_none: 0.5655, return: -0.0183, went_up: false, right: false, leaned_up: false } });
        });

        it('leaves a pick out of a night\'s calls on the nights its chance is empty alone, whatever else the night has of it', () => {
            const rows = recordOf(csv(REFINER_TRACK, [
                MAY_21,
                ['2027-05-24', MAY_VERSION, 1, 1, 1, '', 0.5655, 0.01, 1, '', 1, 0.48, 0.53, 0.02, 1, 1, 0],
                ['2027-05-25', MAY_VERSION, 0, '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
            ]));

            expect(rows.map((row) => Object.keys(row.by_pick))).toEqual([['VLO', 'refiners5'], ['refiners5'], []]);
            expect(rows.map((row) => row.pick_count)).toEqual([2, 1, 0]);
        });

        it.each([
            ['1', true],
            ['0', false],
            ['true', true],
            ['false', false],
            ['True', true],
            ['FALSE', false],
            ['', null],
            ['yes', null],
            ['2', null],
        ])('reads whether a pick went up, was called right and leaned up, of %p, as %p', (cell, read) => {
            const [row] = recordOf(`day,acc_up,VLO_chance,VLO_went_up,VLO_right,VLO_leaned_up\n2027-05-21,0.5,0.5612,${cell},${cell},${cell}`);

            expect(row.by_pick.VLO).toEqual({ chance: 0.5612, chance_none: null, return: null, went_up: read, right: read, leaned_up: read });
        });

        it.each([
            ['0.5655', 0.5655],
            ['-0.0183', -0.0183],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads a pick\'s copy\'s chance and its return, of %p, as %p', (cell, read) => {
            const [row] = recordOf(`day,acc_up,VLO_chance,VLO_chance_none,VLO_return\n2027-05-21,0.5,0.5612,${cell},${cell}`);

            expect(row.by_pick.VLO).toMatchObject({ chance: 0.5612, chance_none: read, return: read });
        });

        it.each([
            ['0.5612', 0.5612],
            ['0', 0],
            ['n/a', null],
        ])('keeps a pick on a night whose chance is %p, read as %p, as its cell is not empty', (cell, read) => {
            const [row] = recordOf(`day,acc_up,VLO_chance,VLO_right\n2027-05-21,0.5,${cell},1`);

            expect(row.by_pick.VLO).toEqual({ chance: read, chance_none: null, return: null, went_up: null, right: true, leaned_up: null });
        });

        it.each([
            ['2', 2],
            ['1', 1],
            ['0', 0],
            ['2.0', 2],
            ['', null],
            ['1.5', null],
            ['-1', null],
            ['two', null],
        ])('reads how many picks have a result, %p, as %p', (cell, read) => {
            const [row] = recordOf(`day,picks,acc_up,VLO_chance\n2027-05-21,${cell},0.5,0.5612`);

            expect(row.pick_count).toBe(read);
        });

        it('names its picks by the columns ending _chance, in the header\'s order, and none by those ending _chance_none, nor by a column named _chance alone', () => {
            const [row] = recordOf('day,acc_up,refiners5_chance,refiners5_right,VLO_chance_none,VLO_chance,_chance,XOM_chance_none\n2027-05-21,0.5,0.5288,1,0.5655,0.5612,0.5,0.6');

            expect(Object.keys(row.by_pick)).toEqual(['refiners5', 'VLO']);
            expect(row.by_pick).toEqual({
                refiners5: { chance: 0.5288, chance_none: null, return: null, went_up: null, right: true, leaned_up: null },
                VLO: { chance: 0.5612, chance_none: 0.5655, return: null, went_up: null, right: null, leaned_up: null },
            });
            expect(row.pick_count).toBeNull();
        });

        it('averages its accuracy and always up\'s over the nights the listing says, as any record\'s are', () => {
            const rows = recordOf(REFINER_RECORD);
            const last = rows[24];

            expect(rows.map((row) => row.average_counts.acc_up)).toEqual([...Array(20).keys()].map((at) => at + 1).concat(Array(5).fill(20)));
            expect(last.average.acc_up).toBeCloseTo(0.75, 10);
            expect(last.baseline_average.acc_up).toBeCloseTo(0.5, 10);
            expect(last).toMatchObject({ average_counts: { loss: 0, acc_up: 20 }, average: { loss: null } });
            expect(rows[1].average.acc_up).toBeCloseTo(0.75, 10);
            expect(recordOf(REFINER_RECORD, 3)[24].average.acc_up).toBeCloseTo(2.5 / 3, 10);
            expect(last.by_pick.refiners5).toEqual({ chance: 0.48, chance_none: 0.53, return: -0.004, went_up: false, right: true, leaned_up: false });
        });

        it('keeps the later row of a night written twice, and passes over one with no night or not on the calendar', () => {
            const rows = recordOf(csv(REFINER_TRACK, [
                MAY_21,
                ['2027-13-01', ...MAY_21.slice(1)],
                ['', ...MAY_21.slice(1)],
                ['2027-05-21', '20270601_mlp-refinery-floods', ...MAY_21.slice(2, 5), 0.6, ...MAY_21.slice(6)],
            ]));

            expect(rows.map((row) => [row.day, row.version, row.by_pick.VLO.chance])).toEqual([['2027-05-21', '20270601_mlp-refinery-floods', 0.6]]);
        });

        it('gives a night its pick_count and by_pick only where the record has a column ending _chance, so every other record reads as before, whatever its picks column holds', () => {
            const [stock] = run({ kind: 'track-record', report: 'day,version,picks,acc_up,baseline_acc_up\n2027-05-21,20270503_tables-gnn,503,0.54,0.52' }).rows;

            expect(Object.keys(stock).sort()).toEqual([
                'average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'day', 'down_days', 'down_hold', 'down_in_a_row', 'score', 'version',
            ]);
        });
    });

    describe('its calls, the call-picks kind', () => {
        it('reads every night\'s calls, the newest night first, each night\'s in the file\'s order, Valero\'s before the five refiners\'', () => {
            const answer = run({ kind: 'call-picks', name: MLP, report: CALLS_FILE });

            expect(answer.name).toBe(MLP);
            expect(answer.rows.map((row) => [row.day, row.pick])).toEqual([
                ['2027-06-23', 'VLO'], ['2027-06-23', 'refiners5'], ['2027-05-21', 'VLO'], ['2027-05-21', 'refiners5'],
            ]);
            expect(answer.rows[0]).toEqual(VLO_CALL);
            expect(answer.rows[1]).toEqual({ ...VLO_CALL, pick: 'refiners5', name: 'Five refiners', chance: 0.4712, chance_none: 0.493, call: 'down', lean: 'down' });
            expect(answer.rows[2]).toMatchObject({ call: 'up', lean: 'down', return: -0.0183, went_up: false, right: false });
            expect(answer.rows[3]).toEqual(REFINERS5_SCORED);
            answer.rows.forEach((row) => expect(Object.keys(row)).toEqual([
                'day', 'pick', 'name', 'buy_on', 'sell_on', 'chance', 'chance_none', 'call', 'lean', 'return', 'went_up', 'right',
            ]));
        });

        it('keeps the newest night first whatever order the file is in, and each night\'s calls in the order the file has them', () => {
            const [header, ...lines] = CALLS_FILE.split('\n');
            const order = (shuffled) => run({ kind: 'call-picks', report: [header, ...shuffled].join('\n') }).rows.map((row) => `${row.day} ${row.pick}`);

            expect(order([lines[2], lines[1], lines[3], lines[0]])).toEqual(['2027-06-23 refiners5', '2027-06-23 VLO', '2027-05-21 VLO', '2027-05-21 refiners5']);
            expect(order(lines.slice().reverse())).toEqual(['2027-06-23 refiners5', '2027-06-23 VLO', '2027-05-21 refiners5', '2027-05-21 VLO']);
        });

        it.each([
            ['up', 'up'],
            ['down', 'down'],
            ['UP', 'up'],
            [' Down ', 'down'],
            ['', null],
            ['sideways', null],
            ['1', null],
        ])('reads a call and the floods\' push on it of %p as %p', (cell, read) => {
            const [row] = run({ kind: 'call-picks', report: `${CALLS_HEADER}\n2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,${cell},${cell},,,` }).rows;

            expect([row.call, row.lean]).toEqual([read, read]);
        });

        it.each([
            ['true', true],
            ['True', true],
            ['1', true],
            ['false', false],
            ['FALSE', false],
            ['0', false],
            ['', null],
            ['yes', null],
        ])('reads whether a pick went up and was called right, of %p, as %p', (cell, read) => {
            const [row] = run({ kind: 'call-picks', report: `${CALLS_HEADER}\n2027-05-21,VLO,Valero,2027-05-24,2027-06-23,0.5612,0.5655,up,down,-0.0183,${cell},${cell}` }).rows;

            expect([row.went_up, row.right]).toEqual([read, read]);
        });

        it.each([
            ['0.6123', 0.6123],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads a chance, the copy\'s chance and a return of %p as %p, keeping the row', (cell, read) => {
            const [row] = run({ kind: 'call-picks', report: `${CALLS_HEADER}\n2027-06-23,VLO,Valero,2027-06-24,2027-07-23,${cell},${cell},up,up,${cell},,` }).rows;

            expect([row.chance, row.chance_none, row.return]).toEqual([read, read, read]);
        });

        it('passes over a row with no night, or one not on the calendar, or with no pick, and reads a buy or sell day that is not one, and any cell missing, as none', () => {
            const rows = run({
                kind: 'call-picks',
                report: [
                    CALLS_HEADER,
                    '2027-06-22,VLO,,2027-06-23,2027-07-22,0.55,0.54,up,up,,,',
                    '2027-06-23,VLO,Valero,2027-06-24,soon,0.6123,0.5601,up,up,,,',
                    ',VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,',
                    '2027-06-23,,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,',
                    'tonight,VLO,Valero',
                    '2027-13-01,VLO,Valero',
                    '2027-02-30,refiners5,Five refiners',
                    '2027-06-23, refiners5 , Five refiners ,2027-02-30,2027-07-23',
                ].join('\n'),
            }).rows;

            expect(rows).toEqual([
                { ...VLO_CALL, sell_on: null },
                {
                    day: '2027-06-23', pick: 'refiners5', name: 'Five refiners', buy_on: null, sell_on: '2027-07-23',
                    chance: null, chance_none: null, call: null, lean: null, return: null, went_up: null, right: null,
                },
                { ...VLO_CALL, day: '2027-06-22', name: '', buy_on: '2027-06-23', sell_on: '2027-07-22', chance: 0.55, chance_none: 0.54 },
            ]);
        });

        it.each([
            ['answered with null', null],
            ['not answered at all', undefined],
            ['empty', ''],
            ['a header alone', CALLS_HEADER],
            ['with no row that names a night and a pick', `${CALLS_HEADER}\n2027-06-23,,Valero\n,VLO,Valero\nsoon,VLO,Valero`],
            ['not text', { rows: [] }],
            ['a number', 4],
        ])('gives none for a file %s', (name, report) => {
            expect(run({ kind: 'call-picks', report: report }).rows).toBeNull();
        });
    });
});

//
// the task of refiner moves as a format 17 listing names it (#376): its loss
// and its up/down AUC before its up/down accuracy, loss first, as every other
// task's
//
const REFINERS_TASK_17 = { ...REFINERS_TASK, scores: ['loss', 'auc_up', 'acc_up'] };

//
// mlp-refinery-floods' scores as format 17 gives them (#376), the model's and
// the baseline's: its log loss averaged over its newest 20 scored nights, its
// up/down AUC, its newest night's, already pooled over those 20, and its acc_up
// -- the baseline's loss and AUC its no-floods copy's, and its acc_up always
// up's, as before
//
const SCORES_17 = { loss: 0.6577, auc_up: 0.5357, acc_up: 0.675 };
const BASELINE_17 = { loss: 0.6784, auc_up: 0.4313, acc_up: 0.65 };

//
// how its live version did on its validation days as format 17 gives it: with
// the loss there of the version it replaced, and its up/down AUC there beside
// its copy's
//
const HELD_OUT_17 = { ...REFINER_HELD_OUT, replaced_loss: 0.6862, auc_up: 0.5437, baseline_auc_up: 0.5262 };

//
// a format 17 listing of `models`, as sixteen's, its refiner task with its
// three scores
//
function seventeen(models) {
    return run({
        kind: 'list',
        report: {
            format_version: 17,
            average_days: 20,
            types: REFINER_TYPES,
            categories: MODEL_CATEGORIES,
            ...listingOf(models, [SIXTEEN_TASKS[0], REFINERS_TASK_17, SIXTEEN_TASKS[2]]),
        },
    });
}

//
// its summary as format 17 answers it: its averages and each night of its trend
// with its loss and its up/down AUC beside its acc_up. May 19's AUC isn't in, as
// one whose nights have no pick that went down
//
const SUMMARY_17 = {
    ...REFINER_SUMMARY,
    averages: { ...REFINER_SUMMARY.averages, model: SCORES_17, baseline: BASELINE_17 },
    trend: [
        { day: '2027-05-19', score: { loss: 0.6612, auc_up: null, acc_up: 0.65 }, baseline: { loss: 0.6801, auc_up: null, acc_up: 0.625 } },
        { day: '2027-05-20', score: { loss: 0.6594, auc_up: 0.5294, acc_up: 0.6625 }, baseline: { loss: 0.6797, auc_up: 0.4412, acc_up: 0.6375 } },
        { day: '2027-05-21', score: SCORES_17, baseline: BASELINE_17 },
    ],
};

//
// its history as format 17 writes it: the loss of the live version each
// attempt would replace, on the attempt's validation days, after the attempt's,
// and at the end the attempt's up/down AUC there beside its copy's. Dec 21's,
// the first, replaced none and was made before format 17, so all three are
// empty
//
const HISTORY_17 = [...REFINER_HISTORY.slice(0, -1), 'live_loss', 'baseline_loss', 'attempt_auc_up', 'baseline_auc_up'];
const LIVE_LOSSES_17 = [null, 0.6893, 0.6862];
const AUCS_17 = [[null, null], [0.5509, 0.5334], [0.5437, 0.5262]];
const NIGHTS_17 = csv(HISTORY_17, REFINER_NIGHTS.split('\n').slice(1).map((line, at) => {
    const cells = line.split(',');

    return [...cells.slice(0, -1), LIVE_LOSSES_17[at] === null ? '' : LIVE_LOSSES_17[at], cells[cells.length - 1], ...AUCS_17[at].map((auc) => (auc === null ? '' : auc))];
}));

//
// its track record as format 17 writes it: its loss, up/down AUC and acc_up,
// then the baseline's, then each pick's columns, as format 16's. The 25 nights
// of REFINER_RECORD, each with a loss of 0.6 or 0.7 by turns, and an AUC that
// climbs from 0.52 on its third night, after two with none, to 0.74 on its
// newest -- the baseline's a loss of 0.69 and an AUC from 0.46 to 0.57
//
const TRACK_17 = ['day', 'version', 'picks', 'loss', 'auc_up', 'acc_up', 'baseline_loss', 'baseline_auc_up', 'baseline_acc_up', ...REFINER_TRACK.slice(5)];
const RECORD_17 = csv(TRACK_17, weekdaysFrom(25, '2027-05-03').map((day, at) => {
    const both = at % 2 === 0;
    const auc = (value) => (at < 2 ? '' : value.toFixed(3));

    return [day, MAY_VERSION, 2, both ? 0.6 : 0.7, auc(0.5 + at / 100), both ? 1 : 0.5, 0.69, auc(0.45 + at / 200), 0.5,
        0.61, 0.58, 0.012, 1, 1, 1, both ? 0.48 : 0.52, 0.53, -0.004, 0, both ? 1 : 0, 0];
}));

describe('the refiner models from format 17 on: their loss and up/down AUC (#376)', () => {
    describe('in the listing', () => {
        it('reads the task\'s three scores, loss first, and a refiner model\'s loss and up/down AUC beside its acc_up, on its plain scores and its one hold', () => {
            const answer = seventeen([refinerEntry({
                score: { ...SCORES_17, auc_beats: null },
                baseline: { ...BASELINE_17, auc_beats: null },
                holds: { '20d': { days: 105, score: SCORES_17, baseline: BASELINE_17 } },
            })]);
            const read = (set) => ({ ...set, auc_beats: null, ...NO_PARTS });

            expect(answer.tasks).toEqual([REFINERS_TASK_17]);
            expect(answer.models).toEqual([{
                ...MLP_READ,
                score: read(SCORES_17),
                baseline: read(BASELINE_17),
                holds: { '20d': { days: 105, score: read(SCORES_17), baseline: read(BASELINE_17) } },
            }]);
        });

        it('reads a hold that gives acc_up alone with no loss or AUC, as the pages then take its plain scores\'', () => {
            const [model] = seventeen([refinerEntry({ score: SCORES_17, baseline: BASELINE_17 })]).models;

            expect(model.holds).toEqual(MLP_READ.holds);
            expect(model.score).toEqual({ ...SCORES_17, auc_beats: null, ...NO_PARTS });
        });

        it('reads the loss of the version a live version replaced as a number, and passes over its AUCs on its validation days, which no page draws', () => {
            const [model] = seventeen([refinerEntry({ live: refinerLive(HELD_OUT_17) })]).models;
            const [first] = seventeen([refinerEntry({ live: refinerLive({ ...HELD_OUT_17, replaced_loss: null, auc_up: null, baseline_auc_up: null }) })]).models;

            expect(model.live.held_out).toEqual({ ...REFINER_HELD_READ, replaced_loss: 0.6862 });
            expect(first.live.held_out).toEqual(REFINER_HELD_READ);
        });
    });

    describe('its summary', () => {
        it('reads its averages and each night of its trend with its loss and up/down AUC beside its acc_up, the model\'s and the baseline\'s, an AUC not in yet as none', () => {
            const read = refinerSummaryOf(SUMMARY_17);

            expect(read).toEqual({
                ...REFINER_SUMMARY_READ,
                averages: { ...REFINER_SUMMARY_READ.averages, model: SCORES_17, baseline: BASELINE_17 },
                trend: [
                    { day: '2027-05-19', loss: 0.6612, auc_up: null, acc_up: 0.65, baseline_loss: 0.6801, baseline_auc_up: null, baseline_acc_up: 0.625 },
                    { day: '2027-05-20', loss: 0.6594, auc_up: 0.5294, acc_up: 0.6625, baseline_loss: 0.6797, baseline_auc_up: 0.4412, baseline_acc_up: 0.6375 },
                    { day: '2027-05-21', loss: 0.6577, auc_up: 0.5357, acc_up: 0.675, baseline_loss: 0.6784, baseline_auc_up: 0.4313, baseline_acc_up: 0.65 },
                ],
            });
            read.trend.forEach((point) => expect(Object.keys(point)).toEqual(['day', 'loss', 'auc_up', 'acc_up', 'baseline_loss', 'baseline_auc_up', 'baseline_acc_up']));
            expect(Object.keys(read.averages.model)).toEqual(['loss', 'auc_up', 'acc_up']);
        });

        it.each([
            [SCORES_17, SCORES_17],
            [{ ...SCORES_17, auc_up: null }, { ...SCORES_17, auc_up: null }],
            [{ auc_up: 0.5357 }, { loss: null, auc_up: 0.5357, acc_up: null }],
            [{ loss: 0, auc_up: 0, acc_up: 0 }, { loss: 0, auc_up: 0, acc_up: 0 }],
            [{ ...SCORES_17, auc_beats: 0.51, up_log_loss: 0.6, alerts: 3 }, SCORES_17],
            [{ loss: '0.6577', auc_up: Infinity, acc_up: NaN }, null],
            [{ loss_20d: 0.6577, auc_up_20d: 0.5357, auc_beats: 0.51 }, null],
        ])('reads a format 17 average of %p as %p, the model\'s and the baseline\'s alike', (given, read) => {
            ['model', 'baseline'].forEach((set) => {
                expect(refinerAveragesOf({ ...SUMMARY_17.averages, [set]: given })[set]).toEqual(read);
            });
        });

        it('reads each score of a night of its trend on its own, one that is not a number as none, and a set that is not an object as none of them', () => {
            const trend = [
                { day: '2027-05-20', score: { loss: '0.6594', auc_up: 0.5294, acc_up: 0.6625 }, baseline: { loss: 0.6797, auc_up: Infinity, acc_up: null } },
                { day: '2027-05-21', score: null, baseline: [BASELINE_17] },
            ];

            expect(refinerSummaryOf({ ...SUMMARY_17, trend: trend }).trend).toEqual([
                { day: '2027-05-20', loss: null, auc_up: 0.5294, acc_up: 0.6625, baseline_loss: 0.6797, baseline_auc_up: null, baseline_acc_up: null },
                upPoint('2027-05-21', null, null),
            ]);
        });
    });

    describe('in the history', () => {
        it('reads each attempt\'s up/down AUC beside its copy\'s, and the loss of the live version it would replace, each null where it is empty, and the rest as format 16\'s', () => {
            const before = run({ kind: 'history', name: MLP, report: REFINER_NIGHTS }).rows;
            const after = run({ kind: 'history', name: MLP, report: NIGHTS_17 }).rows;

            expect(NIGHTS_17.split('\n')[3]).toBe('2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6862,0.6921,0.5437,0.5262');
            expect(after).toEqual(before.map((row, at) => ({
                ...row,
                attempt: { ...row.attempt, auc_up: AUCS_17[at][0] },
                live: { ...row.live, loss: LIVE_LOSSES_17[at] },
                baseline: { ...row.baseline, auc_up: AUCS_17[at][1] },
            })));
            expect(after[2]).toMatchObject({ attempt: { loss: 0.6874, auc_up: 0.5437 }, live: { loss: 0.6862 }, baseline: { loss: 0.6921, auc_up: 0.5262 } });
        });
    });

    describe('in the track record', () => {
        const recordOf = (report, averageDays = 20) => run({ kind: 'track-record', name: MLP, average_days: averageDays, report: report }).rows;

        it('reads each night\'s loss and up/down AUC beside its acc_up, the model\'s and the baseline\'s, and each pick\'s call as format 16\'s', () => {
            const rows = recordOf(RECORD_17);
            const before = recordOf(REFINER_RECORD);

            expect(rows[24].score).toEqual({ loss: 0.6, auc_up: 0.74, auc_beats: null, acc_up: 1, ...NO_PARTS });
            expect(rows[24].baseline).toEqual({ loss: 0.69, auc_up: 0.57, auc_beats: null, acc_up: 0.5, ...NO_PARTS });
            expect(rows.map((row) => [row.score.auc_up, row.baseline.auc_up]).slice(0, 3)).toEqual([[null, null], [null, null], [0.52, 0.46]]);
            rows.forEach((row, at) => {
                expect([row.day, row.version, row.pick_count, row.by_pick]).toEqual([before[at].day, before[at].version, before[at].pick_count, before[at].by_pick]);
                expect(row.score.acc_up).toBe(before[at].score.acc_up);
            });
        });

        it('averages its loss over the nights the listing says, as its acc_up, but takes each night\'s up/down AUC as its own average, already pooled over them, never averaged again', () => {
            const rows = recordOf(RECORD_17);
            const last = rows[24];

            expect(last.average.loss).toBeCloseTo(0.65, 10);
            expect(last.baseline_average.loss).toBeCloseTo(0.69, 10);
            expect(last.average.acc_up).toBeCloseTo(0.75, 10);
            expect([last.average.auc_up, last.baseline_average.auc_up]).toEqual([0.74, 0.57]);
            rows.forEach((row) => {
                expect(row.average.auc_up).toBe(row.score.auc_up);
                expect(row.baseline_average.auc_up).toBe(row.baseline.auc_up);
            });
            expect(recordOf(RECORD_17, 3)[24].average.auc_up).toBe(0.74);
            expect(recordOf(RECORD_17, 3)[24].average.acc_up).toBeCloseTo(2.5 / 3, 10);
        });

        it('says each night\'s AUC takes in the nights it pools, as many as an average does, and none where it has none', () => {
            const rows = recordOf(RECORD_17);
            const pooled = [0, 0, ...[...Array(17).keys()].map((at) => at + 3), ...Array(6).fill(20)];

            expect(rows.map((row) => row.average_counts.auc_up)).toEqual(pooled);
            expect(rows.map((row) => row.baseline_average_counts.auc_up)).toEqual(pooled);
            expect(rows.map((row) => row.average_counts.loss)).toEqual([...Array(20).keys()].map((at) => at + 1).concat(Array(5).fill(20)));
            expect(recordOf(RECORD_17, 3).map((row) => row.average_counts.auc_up)).toEqual([0, 0, ...Array(23).fill(3)]);
        });

        it('averages the AUC of a record with no column ending _chance, a stock model\'s, over its rows as before', () => {
            const stock = recordOf(csv(TRACK_17.slice(0, 9), RECORD_17.split('\n').slice(1).map((line) => line.split(',').slice(0, 9))));
            const last = stock[24];

            expect(last).not.toHaveProperty('by_pick');
            expect(last.average.auc_up).toBeCloseTo(0.645, 10);
            expect(last.average_counts.auc_up).toBe(20);
            expect(stock[2].average.auc_up).toBe(0.52);
        });
    });
});

//
// a format 19 listing (#384) of three live versions, each with the date it went
// live beside the day it was built from: pt-options', built from Thu Dec 24,
// 2026 and live on Sun Dec 27, as its run was late; the weather model's, live
// the next morning; and a refiner model's, live a week later
//
const WENT_LIVE = {
    kind: 'list',
    report: {
        format_version: 19,
        average_days: 20,
        types: REFINER_TYPES,
        categories: MODEL_CATEGORIES,
        ...listingOf([
            entry({ name: 'pt-options', task: 'option-picks', live: { since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly' } }),
            weatherEntry({ live: { ...weatherEntry().live, since: '2026-12-21', went_live_on: '2026-12-22' } }),
            refinerEntry({ live: { ...refinerLive(REFINER_HELD_OUT), since: '2026-12-11', went_live_on: '2026-12-18', kind: 'first' } }),
        ]),
    },
};

describe('the date a live version went live, from format 19 on (#384)', () => {
    //
    // the live version a format 19 listing of one model reads as, built from Thu
    // Dec 24, 2026, with `live` over its own
    //
    const read = (live) => run({
        kind: 'list',
        report: { format_version: 19, average_days: 20, ...listingOf([entry({ live: { since: '2026-12-24', kind: 'weekly', ...live } })]) },
    }).models[0].live;

    it('keeps it as a day beside the day the version was built from, which stays as it was', () => {
        expect(read({ went_live_on: '2026-12-27' })).toEqual({ since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly', days: null, fine_tune: null });
    });

    it('trims it, as it does the day the version was built from', () => {
        expect(read({ since: ' 2026-12-24', went_live_on: ' 2026-12-27 ' })).toMatchObject({ since: '2026-12-24', went_live_on: '2026-12-27' });
    });

    it.each([
        ['left out, as before format 19', undefined],
        ['given as null, where the trainer doesn\'t know the date', null],
        ['given as a word', 'yesterday'],
        ['given as empty text', ''],
        ['given as a number', 20261227],
        ['given as a time and not a day', '2026-12-27T14:41:05+00:00'],
        ['given as an object', { day: '2026-12-27' }],
    ])('reads null, and leaves the day the version was built from as it was, for one %s', (name, date) => {
        expect(read({ went_live_on: date })).toEqual({ since: '2026-12-24', went_live_on: null, kind: 'weekly', days: null, fine_tune: null });
    });

    it('reads a weather model\'s and a refiner model\'s as any other\'s, beside all else their live versions have', () => {
        const [options, weather, refiner] = run(WENT_LIVE).models;

        expect(options.live).toEqual({ since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly', days: null, fine_tune: null });
        expect(weather.live).toEqual({
            since: '2026-12-21', went_live_on: '2026-12-22', kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null,
        });
        expect(refiner.live).toEqual({ ...MLP_READ.live, since: '2026-12-11', went_live_on: '2026-12-18', kind: 'first' });
    });
});

//
// a set of scores as the worker reads the chip equipment model's (#393): its own
// two, and every score it never has null
//
const callScores = (gain, wins) => ({ loss: null, auc_up: null, auc_beats: null, acc_up: null, ...NO_PARTS, call_gain: gain, call_wins: wins });
const NO_CALLS = callScores(null, null);

//
// a night's in its track record: `three` over 3 days, its plain scores and again
// ending _3d, and `five` over 5, ending _5d, each [gain, wins], or none
//
const NO_SCORES = [null, null];
const nightScores = (three = NO_SCORES, five = NO_SCORES) => ({
    ...callScores(...three), call_gain_3d: three[0], call_wins_3d: three[1], call_gain_5d: five[0], call_wins_5d: five[1],
});

//
// the four stocks it says whether to buy, as its summary names them
//
const FOUR_STOCKS = [
    { id: 'AMAT', name: 'Applied Materials' },
    { id: 'KLAC', name: 'KLA' },
    { id: 'LRCX', name: 'Lam Research' },
    { id: 'TER', name: 'Teradyne' },
];

//
// one hold's averages before any night has a result on it: each count 0, and
// each gain and share null. Its `options` are null too, as only the 20-day hold
// has any, from format 21 (#395)
//
const HOLD_UNSCORED = {
    days: 0,
    call_nights: 0,
    trades: 0,
    score: null,
    baseline: null,
    picks: Object.fromEntries(FOUR_STOCKS.map(({ id, name }) => [id, { name: name, call_gain: null, gain: null }])),
    options: null,
};

//
// its track record as the trainer writes it (#393): a row per night, written on
// the night of its 3-day sell day, its plain columns the 3-day hold's. The
// issue's three nights: Mon Apr 19, 2027's buy call; Thu Apr 29, with no buy
// call; and Mon May 3, with none, whose 5-day result is not in yet
//
const CHIP_TRACK_HEADER = 'day,version,call,stocks,call_gain,call_wins,baseline_call_gain,baseline_call_wins'
    + ',stocks_3d,call_gain_3d,call_wins_3d,baseline_call_gain_3d,baseline_call_wins_3d,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d'
    + ',stocks_5d,call_gain_5d,call_wins_5d,baseline_call_gain_5d,baseline_call_wins_5d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d';
const CHIP_VERSION = '20261228_formula-chip-equipment';
const CHIP_RECORD = [
    CHIP_TRACK_HEADER,
    `2027-04-19,${CHIP_VERSION},buy,4,0.018,1,0.018,1,4,0.018,1,0.018,1,0.0082,0.0261,0.0174,0.0203,4,0.04635,1,0.04635,1,0.0362,0.0646,0.0279,0.0567`,
    `2027-04-29,${CHIP_VERSION},,4,,,-0.012175,0,4,,,-0.012175,0,-0.0096,-0.0044,-0.0305,-0.0042,4,,,-0.001525,0,0.0069,0.0063,-0.0341,0.0148`,
    `2027-05-03,${CHIP_VERSION},,4,,,-0.0033,0,4,,,-0.0033,0,0.0011,0.0037,-0.0188,0.0008,,,,,,,,,`,
].join('\n');

//
// a night's cells on one hold of its record, from its call and what the four made
// on it. A gain is a share, null where the result is not in yet, or 'none' where it
// is in and none of the four has one. Each stock's own gains, which the worker does
// not read, are left out
//
const CHIP_HOLD_COLUMNS = ['stocks', 'call_gain', 'call_wins', 'baseline_call_gain', 'baseline_call_wins'];

function chipCells(call, gain) {
    if (gain === null || gain === 'none') {
        return [gain === null ? '' : 0, '', '', '', ''];
    }

    const made = [gain, gain > 0 ? 1 : 0];

    return [4, ...(call === 'buy' ? made : ['', '']), ...made];
}

//
// a longer record of it, from `nights`, each [the night, its call, what the four
// made over 3 days, and over 5] -- see chipCells
//
function chipRecordOf(nights) {
    return csv(
        ['day', 'version', 'call', ...['', '_3d', '_5d'].flatMap((end) => CHIP_HOLD_COLUMNS.map((column) => `${column}${end}`))],
        nights.map(([day, call, three, five]) => [day, CHIP_VERSION, call, ...chipCells(call, three), ...chipCells(call, three), ...chipCells(call, five)]),
    );
}

//
// 30 nights of it from Mon Dec 28, 2026, a weekday each. The four made 0.001
// more each night over 3 days, from 0.001, and 0.01 more over 5, from 0.01, whose
// newest two are not in yet. It said to buy on the 6th, the 7th and the 29th, one
// of the newest two
//
const CHIP_CALL_NIGHTS = [5, 6, 28];
const CHIP_THIRTY = chipRecordOf(weekdaysFrom(30, '2026-12-28').map((day, at) => [
    day,
    CHIP_CALL_NIGHTS.includes(at) ? 'buy' : '',
    (at + 1) / 1000,
    at < 28 ? (at + 1) / 100 : null,
]));

//
// its calls as the api answers them (#393), for signed-in readers: its newest
// nights, the newest first, the issue's three. May 7's is a buy call with no
// result in yet, May 3's has its 3-day one, and Apr 29's both
//
const CHIP_CALLS_HEADER = 'day,buy_on,sell_on_3d,sell_on_5d,call'
    + ',AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d';
const CHIP_CALLS = [
    CHIP_CALLS_HEADER,
    '2027-05-07,2027-05-10,2027-05-13,2027-05-17,buy,,,,,,,,,,,,',
    '2027-05-03,2027-05-04,2027-05-07,2027-05-11,,0.0011,0.0037,-0.0188,0.0008,-0.0033,false,,,,,,',
    '2027-04-29,2027-04-30,2027-05-05,2027-05-07,,-0.0096,-0.0044,-0.0305,-0.0042,-0.012175,false,0.0069,0.0063,-0.0341,0.0148,-0.001525,false',
].join('\n');

//
// the same as the pages get them
//
const CHIP_CALLS_READ = [
    {
        day: '2027-05-07', buy_on: '2027-05-10', sell_on_3d: '2027-05-13', sell_on_5d: '2027-05-17',
        call: 'buy', gain_3d: null, won_3d: null, gain_5d: null, won_5d: null,
    },
    {
        day: '2027-05-03', buy_on: '2027-05-04', sell_on_3d: '2027-05-07', sell_on_5d: '2027-05-11',
        call: null, gain_3d: -0.0033, won_3d: false, gain_5d: null, won_5d: null,
    },
    {
        day: '2027-04-29', buy_on: '2027-04-30', sell_on_3d: '2027-05-05', sell_on_5d: '2027-05-07',
        call: null, gain_3d: -0.012175, won_3d: false, gain_5d: -0.001525, won_5d: false,
    },
];

describe('the chip equipment model, from format 20 on (#393)', () => {
    describe('in the listing', () => {
        //
        // a format 20 listing of `models`, with the task of chip equipment moves
        // before format 16's
        //
        const twenty = (models) => run({
            kind: 'list',
            report: {
                format_version: 20,
                average_days: 20,
                types: REFINER_TYPES,
                categories: MODEL_CATEGORIES,
                ...listingOf(models, [CHIP_TASK, ...SIXTEEN_TASKS]),
            },
        });
        const unscored = { days: 0, score: null, baseline: null };

        it.each([
            ['before its first result: no scores of its own, nor on either hold', 0, null, null, unscored, unscored],
            [
                'once nights have a 3-day result, none with a buy call: its two scores null beside every night\'s, and none on its 5-day hold yet', 2,
                NO_CALLS, callScores(0.003, 0.5),
                { days: 2, score: NO_CALLS, baseline: callScores(0.003, 0.5) },
                unscored,
            ],
            [
                'before a buy call has a result on either hold: its two scores null on both, beside every night\'s', 12,
                NO_CALLS, callScores(0.0044, 0.5833),
                { days: 12, score: NO_CALLS, baseline: callScores(0.0044, 0.5833) },
                { days: 10, score: NO_CALLS, baseline: callScores(0.0121, 0.6) },
            ],
            [
                'once buy calls have results: its two scores on each hold beside every night\'s, its own the 3-day hold\'s', 87,
                callScores(0.0098, 0.6667), callScores(0.005, 0.6207),
                { days: 87, score: callScores(0.0098, 0.6667), baseline: callScores(0.005, 0.6207) },
                { days: 85, score: callScores(0.0135, 0.6111), baseline: callScores(0.0073, 0.5647) },
            ],
        ])('reads its entry %s', (name, nights, score, baseline, three, five) => {
            const answer = twenty([chipEntry({ nights: nights })]);

            expect(answer.format_version).toBe(20);
            expect(answer.tasks).toEqual([CHIP_TASK]);
            expect(answer.models).toEqual([{
                name: 'formula-chip-equipment',
                task: 'chip-moves',
                type: 'formula',
                category: 'finance',
                description: chipEntry().description,
                started: '2026-12-28',
                retired: null,
                scored_days: nights,
                average_days: 20,
                live: { since: '2026-12-28', went_live_on: '2026-12-29', kind: 'first', days: null, fine_tune: null },
                attempts: { total: 1, went_live: 1 },
                score: score,
                baseline: baseline,
                holds: { '3d': three, '5d': five },
                down: null,
                behind: [],
            }]);
        });

        it('reads its holds in its 3, 5 and 20 days alone, and a 3d on any other task\'s model as none of its holds', () => {
            const held = { days: 5, score: null, baseline: null };
            const all = { '1d': held, '3d': held, '5d': held, '20d': held, '30d': held, combined: held, '2w': held, '1m': held, '3m': held, '5m': held, '30m': held };
            const models = twenty([
                { ...chipEntry(), holds: all },
                entry({ name: 'tables-gnn', task: 'next-day-move', holds: all }),
                entry({ name: 'tables-options', task: 'option-picks', holds: all }),
                pairsEntry({ holds: all }),
                refinerEntry({ holds: all }),
                weatherEntry({ holds: all }),
                entry({ name: 'tables-housing', task: 'home-values', holds: all }),
                entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: all }),
            ]).models;

            expect(models.map((model) => [model.name, Object.keys(model.holds)])).toEqual([
                [CHIP_MODEL, ['3d', '5d', '20d']],
                ['tables-gnn', ['1d', '5d', '20d', 'combined']],
                ['tables-options', ['1d', '5d', '20d', 'combined']],
                ['tables-pairs', ['20d', '30d']],
                [MLP, ['20d']],
                ['linear-flood-alerts', ['2w']],
                ['tables-housing', ['1m', '3m']],
                ['tables-minutes', ['5m', '30m']],
            ]);
            expect(twenty([{ ...chipEntry(), holds: { '1d': held, '30d': held, combined: held } }]).models[0]).not.toHaveProperty('holds');
        });

        it('reads a stock, a pairs, a refiner and a weather model beside it exactly as a listing without it does', () => {
            const held = { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } };
            const others = [
                entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', holds: { '1d': held, '5d': held, '20d': held, combined: held } }),
                pairsEntry(),
                refinerEntry(),
                weatherEntry(),
            ];
            const read = twenty([...others, chipEntry()]).models;

            expect(read.slice(0, 4)).toEqual(sixteen(others).models);
            expect(read[2]).toEqual(MLP_READ);
            read.slice(0, 4).forEach((model) => {
                [model.score, model.baseline].filter(Boolean).forEach((set) => ['call_gain', 'call_wins'].forEach((score) => expect(set).not.toHaveProperty(score)));
            });
        });
    });

    describe('its summary, the summary kind', () => {
        const summaryOf = (report) => run({ kind: 'summary', name: CHIP_MODEL, report: report }).summary;
        const SCORED = chipSummaryReport();

        //
        // what it reads with `averages`, or `check`, in place of the summary's own
        //
        const averagesOf = (averages) => summaryOf({ ...SCORED, averages: averages }).averages;
        const checkOf = (check) => summaryOf({ ...SCORED, check: check }).check;

        //
        // a night of its trend as the pages get it, from the model's scores over 3
        // days and over 5, and the baseline's, each [gain, wins]
        //
        const trendPoint = (day, three, five, baseThree, baseFive) => {
            const point = { day: day };

            [['', three, five], ['baseline_', baseThree, baseFive]].forEach(([prefix, overThree, overFive]) => {
                ['call_gain', 'call_wins'].forEach((score, at) => {
                    point[`${prefix}${score}`] = overThree[at];
                    point[`${prefix}${score}_3d`] = overThree[at];
                    point[`${prefix}${score}_5d`] = overFive[at];
                });
            });

            return point;
        };

        it('reads it once buy calls have results, as the pages draw it: its picks, each hold\'s nights, buy calls, trades and scores beside every night\'s, and each stock\'s', () => {
            const answer = run({ kind: 'summary', name: CHIP_MODEL, report: SCORED });
            const { averages, trend, ...rest } = answer.summary;

            expect([answer.kind, answer.name]).toEqual(['summary', CHIP_MODEL]);
            expect(rest).toEqual({ status: 'live', average_days: null, picks: FOUR_STOCKS, check: answer.summary.check });
            expect(averages).toEqual({
                days: 87,
                holds: {
                    '3d': {
                        days: 87,
                        call_nights: 18,
                        trades: 5,
                        score: { call_gain: 0.0098, call_wins: 0.6667 },
                        baseline: { call_gain: 0.005, call_wins: 0.6207 },
                        picks: SCORED.averages.holds['3d'].picks,
                        options: null,
                    },
                    '5d': {
                        days: 85,
                        call_nights: 18,
                        trades: 5,
                        score: { call_gain: 0.0135, call_wins: 0.6111 },
                        baseline: { call_gain: 0.0073, call_wins: 0.5647 },
                        picks: SCORED.averages.holds['5d'].picks,
                        options: null,
                    },
                },
            });
            expect(averages.holds['3d'].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0139, gain: 0.0036 });
            expect(averages.holds['5d'].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0223, gain: 0.0047 });
            expect(trend).toHaveLength(60);
            expect(trend[57]).toEqual(trendPoint('2027-04-29', [0.0098, 0.6667], [0.0135, 0.6111], [0.0055, 0.6353], [0.0073, 0.5647]));
            expect(trend[59]).toEqual(trendPoint('2027-05-03', [0.0098, 0.6667], NO_SCORES, [0.005, 0.6207], NO_SCORES));
        });

        it('reads it before its first result: new, of no nights on either hold, each count 0 and each gain and share null, never 0, its test on past years there already, and no trend', () => {
            expect(summaryOf(chipSummaryReport({ nights: 0 }))).toEqual({
                status: 'new',
                average_days: null,
                picks: FOUR_STOCKS,
                averages: { days: 0, holds: { '3d': HOLD_UNSCORED, '5d': HOLD_UNSCORED } },
                check: summaryOf(SCORED).check,
                trend: [],
            });
        });

        it('reads it with results over 3 days alone, none of a buy call: every night\'s scores on that hold and none of its own, and nothing on the 5-day hold yet', () => {
            const { averages, trend } = summaryOf(chipSummaryReport({ nights: 2 }));

            expect(averages.days).toBe(2);
            expect(averages.holds['3d']).toMatchObject({ days: 2, call_nights: 0, trades: 0, score: null, baseline: { call_gain: 0.003, call_wins: 0.5 } });
            expect(averages.holds['5d']).toEqual(HOLD_UNSCORED);
            Object.values(averages.holds['3d'].picks).forEach((stock) => {
                expect(stock.call_gain).toBeNull();
                expect(stock.gain).toEqual(expect.any(Number));
            });
            expect(trend).toEqual([
                trendPoint('2026-12-28', NO_SCORES, NO_SCORES, [-0.0069, 0], NO_SCORES),
                trendPoint('2026-12-29', NO_SCORES, NO_SCORES, [0.003, 0.5], NO_SCORES),
            ]);
        });

        it('reads it before a buy call has a result on either hold: none of its own scores on both, every night\'s on each, and the newest two nights of its trend with no 5-day scores', () => {
            const { averages, trend } = summaryOf(chipSummaryReport({ nights: 12 }));

            expect(averages.holds['3d']).toMatchObject({ days: 12, call_nights: 0, trades: 0, score: null, baseline: { call_gain: 0.0044, call_wins: 0.5833 } });
            expect(averages.holds['5d']).toMatchObject({ days: 10, call_nights: 0, trades: 0, score: null, baseline: { call_gain: 0.0121, call_wins: 0.6 } });
            expect(trend).toHaveLength(12);
            expect(trend[9]).toMatchObject({ day: '2027-01-11', call_gain_5d: null, baseline_call_gain_5d: 0.0121, baseline_call_wins_5d: 0.6 });
            trend.slice(10).forEach((point) => expect(point).toMatchObject({ baseline_call_gain_3d: expect.any(Number), baseline_call_gain_5d: null, baseline_call_wins_5d: null }));
        });

        it('is told by its task, before its picks, which a refiner model\'s are a list of too, so a refiner model\'s reads exactly as before', () => {
            expect(summaryOf({ ...SCORED, task: ' chip-moves ' })).toEqual(summaryOf(SCORED));
            expect(refinerSummaryOf(REFINER_SUMMARY)).toEqual(REFINER_SUMMARY_READ);
            expect(refinerSummaryOf(SUMMARY_17).averages.model).toEqual(SCORES_17);

            ['refiner-moves', 'next-day-move', undefined, null, 7].forEach((task) => {
                const read = summaryOf({ ...SCORED, task: task });

                expect(read).not.toHaveProperty('check');
                expect(read.averages).toMatchObject({ days: 87, model: null, usual: null });
            });
            expect(run({ kind: 'summary', report: SUMMARY }).summary).toEqual(SUMMARY_READ);
        });

        it('reads its picks in the summary\'s order, whatever order that is, and none where they are not a list', () => {
            expect(summaryOf({ ...SCORED, picks: FOUR_STOCKS.slice().reverse() }).picks).toEqual(FOUR_STOCKS.slice().reverse());
            expect(summaryOf({ ...SCORED, picks: [{ id: 'KLAC' }, null, { name: 'No id' }] }).picks).toEqual([{ id: 'KLAC', name: 'KLAC' }]);
            [undefined, null, 'KLAC', { KLAC: 'KLA' }].forEach((picks) => {
                expect(summaryOf({ ...SCORED, picks: picks })).toEqual({ ...summaryOf(SCORED), picks: [] });
            });
        });

        it('keeps a number of nights to average where it gives one, which no summary of it does yet', () => {
            expect(summaryOf({ ...SCORED, status: ' new ', average_days: 20 })).toMatchObject({ status: 'new', average_days: 20 });
            expect(summaryOf({ ...SCORED, status: 7, average_days: '20' })).toMatchObject({ status: null, average_days: null });
        });

        it.each([
            [87, 87],
            [0, 0],
            [5.5, null],
            [-1, null],
            ['87', null],
            [Infinity, null],
            [null, null],
            [undefined, null],
        ])('reads a count of %p, of nights, buy calls or trades, as %p', (count, read) => {
            const hold = { ...SCORED.averages.holds['5d'], days: count, call_nights: count, trades: count };
            const averages = averagesOf({ ...SCORED.averages, days: count, holds: { ...SCORED.averages.holds, '5d': hold } });

            expect(averages.days).toBe(read);
            expect(averages.holds['5d']).toMatchObject({ days: read, call_nights: read, trades: read });
            expect(averages.holds['3d'].days).toBe(87);
        });

        it.each([
            [{ call_gain_3d: 0.0098, call_wins_3d: 0.6667 }, { call_gain: 0.0098, call_wins: 0.6667 }, null],
            [{ call_gain_5d: -0.0135, call_wins_5d: 0 }, null, { call_gain: -0.0135, call_wins: 0 }],
            [{ call_gain_3d: 0, call_wins_3d: null, call_gain_5d: null, call_wins_5d: 1 }, { call_gain: 0, call_wins: null }, { call_gain: null, call_wins: 1 }],
            [{ call_gain_3d: null, call_wins_3d: null, call_gain_5d: null, call_wins_5d: null }, null, null],
            [{ call_gain_3d: '0.0098', call_wins_3d: Infinity }, null, null],
            [{ call_gain: 0.0098, call_wins: 0.6667, loss: 1.6 }, null, null],
            [{}, null, null],
            [null, null, null],
            [[0.0098], null, null],
            ['0.0098', null, null],
        ])('reads averages of %p as %p over 3 days and %p over 5, the model\'s and the baseline\'s alike', (given, three, five) => {
            [['model', 'score'], ['baseline', 'baseline']].forEach(([set, field]) => {
                const { holds } = averagesOf({ ...SCORED.averages, [set]: given });

                expect([holds['3d'][field], holds['5d'][field]]).toEqual([three, five]);
            });
        });

        it('keeps each stock\'s averages a hold gives, by its id, one that is not a number as none, passing over those that are not an object', () => {
            const picks = {
                TER: { name: ' Teradyne ', call_gain: 0, gain: -0.0041 },
                AMAT: { name: 7, call_gain: '0.0139', gain: Infinity, rank: 1 },
                KLAC: null,
                LRCX: [0.01],
                XYZ: {},
            };
            const { holds } = averagesOf({ ...SCORED.averages, holds: { '3d': { ...SCORED.averages.holds['3d'], picks: picks }, '5d': { days: 85, picks: 'none' } } });

            expect(holds['3d'].picks).toEqual({
                TER: { name: 'Teradyne', call_gain: 0, gain: -0.0041 },
                AMAT: { name: null, call_gain: null, gain: null },
                XYZ: { name: null, call_gain: null, gain: null },
            });
            expect(holds['5d'].picks).toEqual({});
        });

        it.each([
            ['gives no averages', undefined],
            ['gives them as null', null],
            ['gives them as text', 'none'],
            ['gives none of its holds', { holds: {} }],
            ['gives its holds as null', { holds: null }],
            ['gives its holds as a list', { holds: [87, 85] }],
            ['gives each hold as something other than an object', { holds: { '3d': 87, '5d': null } }],
        ])('has its 3-day and its 5-day hold, with nothing known of either, and no 20-day one, for one that %s', (name, averages) => {
            const nothing = { days: null, call_nights: null, trades: null, score: null, baseline: null, picks: {}, options: null };

            expect(averagesOf(averages)).toEqual({ days: null, holds: { '3d': nothing, '5d': nothing } });
        });

        it('reads one with nothing but its task as nothing known, rather than failing', () => {
            const read = summaryOf({ task: 'chip-moves' });

            expect(read).toMatchObject({ status: null, average_days: null, picks: [], check: null, trend: [] });
            expect(Object.keys(read.averages.holds)).toEqual(['3d', '5d']);
        });

        describe('its test on past years, its check', () => {
            it('reads its days, its copies and each hold\'s totals, and none of what the pages do not draw', () => {
                const { holds, ...rest } = checkOf(SCORED.check);
                const { years: threeYears, ...three } = holds['3d'];
                const { years: fiveYears, ...five } = holds['5d'];

                expect(rest).toEqual({ first: '2016-01-04', last: '2026-12-24', copies: 1000 });
                expect(three).toEqual({
                    trades: 294, gain: 0.008834, wins: 0.598639, baseline_trades: 2758, baseline_gain: 0.003363, baseline_wins: 0.548949, copies_as_good: 0.011,
                });
                expect(five).toEqual({
                    trades: 203, gain: 0.011253, wins: 0.600985, baseline_trades: 2756, baseline_gain: 0.006202, baseline_wins: 0.578737, copies_as_good: 0.062,
                });
                expect([threeYears, fiveYears].map((years) => years.map((year) => year.year))).toEqual(Array(2).fill([...Array(11).keys()].map((at) => 2016 + at)));
                expect(threeYears[10]).toEqual({ year: 2026, trades: 22, gain: 0.024995, wins: 0.772727, baseline_gain: 0.000746 });
                expect(fiveYears[10]).toEqual({ year: 2026, trades: 15, gain: 0.011465, wins: 0.6, baseline_gain: 0.00276 });
            });

            it.each([
                ['gives none', undefined],
                ['gives it as null', null],
                ['gives it as text', 'none'],
                ['gives it as a list', [294]],
            ])('is none for a summary that %s, and the rest reads as it did', (name, check) => {
                const report = { ...SCORED };

                if (check === undefined) {
                    delete report.check;
                } else {
                    report.check = check;
                }

                expect(summaryOf(report)).toEqual({ ...summaryOf(SCORED), check: null });
            });

            it('has none for a hold it does not give, or gives as something other than an object, and keeps the other', () => {
                const { '3d': three, '5d': five } = SCORED.check.holds;
                const read = checkOf(SCORED.check).holds;

                expect(checkOf({ ...SCORED.check, holds: { '3d': three } }).holds).toEqual({ '3d': read['3d'], '5d': null });
                expect(checkOf({ ...SCORED.check, holds: { '3d': null, '5d': five } }).holds).toEqual({ '3d': null, '5d': read['5d'] });
                expect(checkOf({ ...SCORED.check, holds: { '3d': 294, '5d': [five] } }).holds).toEqual({ '3d': null, '5d': null });
                [undefined, null, 'both'].forEach((holds) => expect(checkOf({ ...SCORED.check, holds: holds }).holds).toEqual({ '3d': null, '5d': null }));
            });

            it('reads each number it does not give, or that is not one, as none, never 0, and a 0 as 0', () => {
                const nothing = { trades: null, gain: null, wins: null, baseline_trades: null, baseline_gain: null, baseline_wins: null, copies_as_good: null, years: [] };
                const odd = { trades: 2.5, gain: '0.01', wins: Infinity, baseline_trades: -1, baseline_gain: null, baseline_wins: 'half', copies_as_good: '0.011', years: 'none' };
                const zeros = { trades: 0, gain: 0, wins: 0, baseline_trades: 0, baseline_gain: 0, baseline_wins: 0, copies_as_good: 0, years: [] };

                expect(checkOf({ holds: { '3d': {}, '5d': odd } })).toEqual({ first: null, last: null, copies: null, holds: { '3d': nothing, '5d': nothing } });
                expect(checkOf({ first: '2016-13-01', last: ' 2026-12-24 ', copies: '1000', holds: { '3d': zeros } }))
                    .toEqual({ first: null, last: '2026-12-24', copies: null, holds: { '3d': zeros, '5d': null } });
            });

            it('reads its years oldest first, whatever order they come in, one with no trades as 0 of them with no gain or share, and passes over one that names no year', () => {
                const years = [
                    { year: 2026, trades: 22, gain: 0.024995, wins: 0.772727, baseline_gain: 0.000746 },
                    { year: 2019, trades: 0, gain: null, wins: null, baseline_gain: 0.004 },
                    { year: '2018', trades: 25, gain: 0.003, wins: 0.56, baseline_gain: 0.0004 },
                    { trades: 25, gain: 0.003 },
                    { year: 2020, trades: 28, gain: 0.01 },
                    null,
                    2021,
                    { year: 2016, trades: 27, gain: -0.009902, wins: 0.592593, baseline_gain: '0.004' },
                    { year: 2020, trades: 29, gain: 0.014456, wins: 0.607143, baseline_gain: 0.006732 },
                ];

                expect(checkOf({ ...SCORED.check, holds: { '3d': { ...SCORED.check.holds['3d'], years: years } } }).holds['3d'].years).toEqual([
                    { year: 2016, trades: 27, gain: -0.009902, wins: 0.592593, baseline_gain: null },
                    { year: 2019, trades: 0, gain: null, wins: null, baseline_gain: 0.004 },
                    { year: 2020, trades: 29, gain: 0.014456, wins: 0.607143, baseline_gain: 0.006732 },
                    { year: 2026, trades: 22, gain: 0.024995, wins: 0.772727, baseline_gain: 0.000746 },
                ]);
            });
        });

        it('reads its trend oldest first, passing over an entry with no day on the calendar or that is not an object, keeping the later entry of a day given twice, and a score that is not a number as none', () => {
            const [older, newer] = SCORED.trend.slice(56, 58);
            const nothing = trendPoint('2027-05-04', NO_SCORES, NO_SCORES, NO_SCORES, NO_SCORES);
            const trend = [
                newer,
                { day: older.day, score: { call_gain: 0.5 }, baseline: {} },
                { ...older, day: '2027-13-01' },
                { score: older.score, baseline: older.baseline },
                null,
                '2027-04-28',
                { day: '2027-05-04', score: { call_gain: '0.0098', call_wins_3d: Infinity }, baseline: [0.005] },
                older,
            ];
            const read = summaryOf({ ...SCORED, trend: trend }).trend;

            expect(read).toEqual([...summaryOf(SCORED).trend.slice(56, 58), nothing]);
            expect(Object.keys(read[0]).sort()).toEqual(Object.keys(nothing).sort());
            expect(Object.keys(nothing)).toHaveLength(13);
            [undefined, null, 'none', { '2027-04-29': 0.0098 }].forEach((given) => expect(summaryOf({ ...SCORED, trend: given }).trend).toEqual([]));
        });
    });

    describe('in the track record', () => {
        const recordOf = (report, averageDays = 20) => run({ kind: 'track-record', name: CHIP_MODEL, average_days: averageDays, report: report }).rows;
        const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

        //
        // how many nights an average takes in, of a score on each hold
        //
        const countsOf = (counts) => [counts.call_gain, counts.call_wins, counts.call_gain_3d, counts.call_wins_3d, counts.call_gain_5d, counts.call_wins_5d];

        it('reads a night with a buy call: its call, how many of the four have a gain, and what they made on each hold, as its own scores and the baseline\'s', () => {
            const [row] = recordOf(CHIP_RECORD);
            const made = nightScores([0.018, 1], [0.04635, 1]);
            const counted = Object.fromEntries(Object.keys(made).map((score) => [score, made[score] === null ? 0 : 1]));

            expect(row).toEqual({
                day: '2027-04-19',
                version: '20261228_formula-chip-equipment',
                call: 'buy',
                stocks: 4,
                stocks_3d: 4,
                stocks_5d: 4,
                score: made,
                baseline: made,
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
                average: made,
                average_counts: counted,
                baseline_average: made,
                baseline_average_counts: counted,
            });
        });

        it('reads a night with no buy call with none of its own scores, never 0, beside what the four made after it, which its own averages do not count and the baseline\'s do', () => {
            const [, row] = recordOf(CHIP_RECORD);

            expect(row).toMatchObject({ day: '2027-04-29', call: null, stocks: 4, stocks_3d: 4, stocks_5d: 4 });
            expect(row.score).toEqual(nightScores());
            expect(row.baseline).toEqual(nightScores([-0.012175, 0], [-0.001525, 0]));
            expect(row.average).toEqual(nightScores([0.018, 1], [0.04635, 1]));
            expect(countsOf(row.average_counts)).toEqual([1, 1, 1, 1, 1, 1]);
            expect(countsOf(row.baseline_average_counts)).toEqual([2, 2, 2, 2, 2, 2]);
            expect(row.baseline_average.call_gain_3d).toBeCloseTo((0.018 - 0.012175) / 2, 10);
            expect(row.baseline_average.call_gain_5d).toBeCloseTo((0.04635 - 0.001525) / 2, 10);
            expect(row.baseline_average.call_wins_5d).toBe(0.5);
        });

        it('reads a night with no 5-day result yet with none of the four counted on that hold, and leaves it out of that hold\'s averages alone', () => {
            const [, before, row] = recordOf(CHIP_RECORD);

            expect(row).toMatchObject({ day: '2027-05-03', call: null, stocks: 4, stocks_3d: 4, stocks_5d: null });
            expect(row.baseline).toEqual(nightScores([-0.0033, 0]));
            expect(countsOf(row.baseline_average_counts)).toEqual([3, 3, 3, 3, 2, 2]);
            expect(row.baseline_average.call_gain_3d).toBeCloseTo((0.018 - 0.012175 - 0.0033) / 3, 10);
            expect(row.baseline_average.call_gain_5d).toBe(before.baseline_average.call_gain_5d);
            expect(row.baseline_average.call_wins_5d).toBe(0.5);
        });

        it('reads a night none of the four has a gain for as 0 of them, not as one not in yet, with no scores, and counts it in no average', () => {
            const rows = recordOf(chipRecordOf([
                ['2027-01-27', 'buy', 0.01, 0.02],
                ['2027-01-28', 'buy', 'none', 'none'],
                ['2027-01-29', '', 'none', 'none'],
                ['2027-02-01', '', 0.03, 'none'],
                ['2027-02-02', '', 0.05, null],
            ]));

            expect(rows.map((row) => [row.call, row.stocks, row.stocks_3d, row.stocks_5d])).toEqual([
                ['buy', 4, 4, 4], ['buy', 0, 0, 0], [null, 0, 0, 0], [null, 4, 4, 0], [null, 4, 4, null],
            ]);
            [rows[1], rows[2]].forEach((row) => {
                expect([row.score, row.baseline]).toEqual([nightScores(), nightScores()]);
                expect(row.average).toEqual(rows[0].average);
                expect(row.baseline_average).toEqual(rows[0].baseline_average);
                expect(countsOf(row.baseline_average_counts)).toEqual([1, 1, 1, 1, 1, 1]);
            });
            expect(rows[4].baseline_average.call_gain_3d).toBeCloseTo(0.03, 10);
            expect(rows[4].baseline_average.call_gain_5d).toBe(0.02);
            expect(countsOf(rows[4].baseline_average_counts)).toEqual([3, 3, 3, 3, 1, 1]);
        });

        it('reads a record that skips a trading day, a night it said nothing for, as the nights it has, and averages over those alone', () => {
            //
            // Thu Jan 28 and Fri Feb 5, 2027 have no row
            //
            const nights = [
                ['2027-01-27', 'buy', 0.01, 0.02],
                ['2027-01-29', '', 0.03, 0.06],
                ['2027-02-01', 'buy', -0.02, -0.05],
                ['2027-02-02', '', 0.06, 0.01],
                ['2027-02-03', '', 0.02, null],
                ['2027-02-04', '', 0.02, null],
                ['2027-02-08', 'buy', 0.04, null],
            ];
            const rows = recordOf(chipRecordOf(nights));
            const last = rows[6];

            expect(rows.map((row) => [row.day, row.call, row.stocks_5d])).toEqual(nights.map(([day, call, , five]) => [day, call || null, five === null ? null : 4]));
            expect(countsOf(last.baseline_average_counts)).toEqual([7, 7, 7, 7, 4, 4]);
            expect(countsOf(last.average_counts)).toEqual([3, 3, 3, 3, 2, 2]);
            expect(last.baseline_average.call_gain_3d).toBeCloseTo(0.16 / 7, 10);
            expect(last.baseline_average.call_gain_5d).toBeCloseTo(0.01, 10);
            expect(last.average.call_gain_3d).toBeCloseTo(0.01, 10);
            expect(last.average.call_gain_5d).toBeCloseTo(-0.015, 10);
            expect(last.average.call_wins_3d).toBeCloseTo(2 / 3, 10);
        });

        it('has no average before a night has a result with the score, over no nights', () => {
            const [none, noCall] = recordOf(chipRecordOf([['2026-12-28', '', 'none', null], ['2026-12-29', '', 0.013, null]]));

            expect([none.average, none.baseline_average]).toEqual([nightScores(), nightScores()]);
            expect(countsOf(none.baseline_average_counts)).toEqual([0, 0, 0, 0, 0, 0]);
            expect(noCall.average).toEqual(nightScores());
            expect(noCall.baseline_average).toEqual(nightScores([0.013, 1]));
            expect(countsOf(noCall.average_counts)).toEqual([0, 0, 0, 0, 0, 0]);
        });

        it('averages every scored night so far on each hold, not the newest 20: its own scores over its buy calls, and the baseline\'s over every night', () => {
            const rows = recordOf(CHIP_THIRTY);
            const last = rows[29];
            const upTo = (count) => [...Array(count).keys()].map((at) => at + 1);

            expect(countsOf(last.baseline_average_counts)).toEqual([30, 30, 30, 30, 28, 28]);
            expect(last.baseline_average.call_gain_3d).toBeCloseTo(mean(upTo(30)) / 1000, 10);
            expect(last.baseline_average.call_gain_5d).toBeCloseTo(mean(upTo(28)) / 100, 10);
            expect(countsOf(last.average_counts)).toEqual([3, 3, 3, 3, 2, 2]);
            expect(last.average.call_gain_3d).toBeCloseTo(mean([6, 7, 29]) / 1000, 10);
            expect(last.average.call_gain_5d).toBeCloseTo(mean([6, 7]) / 100, 10);
            rows.forEach((row, at) => {
                expect(row.baseline_average_counts).toMatchObject({ call_gain_3d: at + 1, call_gain_5d: Math.min(at + 1, 28) });
                expect(row.baseline_average.call_gain_3d).toBeCloseTo(mean(upTo(at + 1)) / 1000, 10);
                expect(row.average_counts.call_gain_3d).toBe(CHIP_CALL_NIGHTS.filter((night) => night <= at).length);
            });
        });

        it('averages its plain columns as its 3-day hold\'s, which they repeat, on every night', () => {
            recordOf(CHIP_THIRTY).forEach((row) => {
                [[row.average, row.average_counts], [row.baseline_average, row.baseline_average_counts]].forEach(([average, counts]) => {
                    expect([average.call_gain, average.call_wins]).toEqual([average.call_gain_3d, average.call_wins_3d]);
                    expect([counts.call_gain, counts.call_wins]).toEqual([counts.call_gain_3d, counts.call_wins_3d]);
                });
            });
        });

        it.each([1, 3, 60, undefined])('averages every night whatever number the listing gives for a model\'s scored days: %p', (days) => {
            expect(run({ kind: 'track-record', name: CHIP_MODEL, average_days: days, report: CHIP_THIRTY }).rows).toEqual(recordOf(CHIP_THIRTY));
        });

        it.each([2, 12, 87])('comes to the listing\'s scores on each hold, on its newest of %p nights', (nights) => {
            const rows = recordOf(chipTrackCsv({ nights: nights }));
            const last = rows[rows.length - 1];
            const { holds } = chipEntry({ nights: nights });

            expect(rows).toHaveLength(nights);
            Object.keys(holds).forEach((key) => {
                [['score', 'average'], ['baseline', 'baseline_average']].forEach(([set, average]) => {
                    ['call_gain', 'call_wins'].forEach((score) => {
                        const listed = holds[key][set] && holds[key][set][score];
                        const worked = last[average][`${score}_${key}`];

                        expect(worked === null ? null : Number(worked.toFixed(4))).toBe(listed);
                    });
                });
                expect(last.baseline_average_counts[`call_gain_${key}`]).toBe(holds[key].days);
            });
        });

        it('has no rows before its first result, where its file is its header alone', () => {
            expect(recordOf(chipTrackCsv({ nights: 0 }))).toEqual([]);
            expect(recordOf(CHIP_TRACK_HEADER)).toEqual([]);
        });

        it.each([
            ['buy', 'buy'],
            ['BUY', 'buy'],
            [' buy ', 'buy'],
            ['', null],
            ['sell', null],
            ['none', null],
            ['1', null],
        ])('reads a call of %p as %p', (cell, read) => {
            const [row] = recordOf(`day,call,baseline_call_gain\n2027-04-19,${cell},0.018`);

            expect(row.call).toBe(read);
        });

        it.each([
            ['4', 4],
            ['4.0', 4],
            ['1', 1],
            ['0', 0],
            ['0.0', 0],
            ['', null],
            ['3.5', null],
            ['-1', null],
            ['four', null],
        ])('reads how many of the four have a gain, %p, as %p, on each hold', (cell, read) => {
            const [row] = recordOf(`day,stocks,stocks_3d,stocks_5d,stocks_20d,baseline_call_gain\n2027-04-19,${cell},${cell},${cell},${cell},0.018`);

            expect([row.stocks, row.stocks_3d, row.stocks_5d, row.stocks_20d]).toEqual([read, read, read, read]);
        });

        it('says what it does not have of a night\'s call and counts as none, and keeps the later row of a night written twice', () => {
            const rows = recordOf('day,baseline_call_gain\n2027-04-20,0.063325\n2027-04-19,0.01\n2027-04-19,0.018\n2027-13-01,0.02');

            expect(rows.map((row) => [row.day, row.baseline.call_gain, row.call, row.stocks, row.stocks_3d, row.stocks_5d])).toEqual([
                ['2027-04-19', 0.018, null, null, null, null], ['2027-04-20', 0.063325, null, null, null, null],
            ]);
            expect(rows[1].baseline_average.call_gain).toBeCloseTo((0.018 + 0.063325) / 2, 10);
        });

        it('gives a night a call and its counts only where the record has a baseline_call_gain, so a stock, a pairs and a refiner model\'s read as before, over their newest 20 days', () => {
            const header = ['day', 'call', 'stocks', 'stocks_3d', 'stocks_5d', 'stocks_20d', 'baseline_option_gain_20d', 'loss', 'loss_5d', 'baseline_loss', 'baseline_loss_5d'];
            const stock = recordOf(csv(header, weekdaysFrom(25).map((day, at) => [day, 'buy', 503, 503, 503, 503, 0.01, at + 1, at < 22 ? at + 101 : '', 1.7, 1.7])));
            const pairs = recordOf(PAIRS_RECORD);
            const refiner = recordOf(RECORD_17);

            [stock, pairs, refiner].forEach((rows) => rows.forEach((row) => {
                ['call', 'stocks', 'stocks_3d', 'stocks_5d', 'stocks_20d', 'baseline_option_gain_20d'].forEach((key) => expect(row).not.toHaveProperty(key));
            }));
            expect(Object.keys(stock[24]).sort()).toEqual([
                'average', 'average_counts', 'baseline', 'baseline_average', 'baseline_average_counts', 'day', 'down_days', 'down_hold', 'down_in_a_row', 'score',
            ]);
            expect([stock[24].average.loss, stock[24].average.loss_5d]).toEqual([15.5, 112.5]);
            expect(stock[24].average_counts).toMatchObject({ loss: 20, loss_5d: 20 });
            expect(heldCounts(pairs[24])).toEqual({ '20d': 20, '30d': 15 });
            expect(refiner[24].average_counts).toMatchObject({ loss: 20, auc_up: 20, acc_up: 20 });
        });
    });

    describe('its calls, the chip-picks kind', () => {
        const callsOf = (report) => run({ kind: 'chip-picks', name: CHIP_MODEL, report: report }).rows;

        it('reads every night\'s call, the newest first: the days the four are bought and sold on each hold, and on a hold it is scored on, what they made and whether that was money made', () => {
            const answer = run({ kind: 'chip-picks', name: CHIP_MODEL, report: CHIP_CALLS });

            expect(answer).toEqual({ kind: 'chip-picks', name: CHIP_MODEL, rows: CHIP_CALLS_READ });
            answer.rows.forEach((row) => expect(Object.keys(row)).toEqual([
                'day', 'buy_on', 'sell_on_3d', 'sell_on_5d', 'call', 'gain_3d', 'won_3d', 'gain_5d', 'won_5d',
            ]));
        });

        it('keeps the newest night first whatever order the file is in, and the later row of a night written twice', () => {
            const [header, ...lines] = CHIP_CALLS.split('\n');
            const again = '2027-05-03,2027-05-04,2027-05-07,2027-05-11,buy';

            expect(callsOf([header, ...lines.slice().reverse()].join('\n'))).toEqual(CHIP_CALLS_READ);
            expect(callsOf([header, lines[1], lines[0], lines[2], again].join('\n'))).toEqual([
                CHIP_CALLS_READ[0],
                { ...CHIP_CALLS_READ[1], call: 'buy', gain_3d: null, won_3d: null },
                CHIP_CALLS_READ[2],
            ]);
        });

        it('reads a file with no row for a night it said nothing for, its newest included, as the nights it has', () => {
            const [header, , ...lines] = CHIP_CALLS.split('\n');

            expect(callsOf([header, ...lines].join('\n'))).toEqual(CHIP_CALLS_READ.slice(1));
        });

        it.each([
            [0, 1, '2026-12-28', null],
            [2, 6, '2027-01-05', null],
            [12, 16, '2027-01-20', null],
            [87, 60, '2027-05-07', 'buy'],
        ])('reads its file with %p nights scored: %p nights, the newest %p\'s first, its call %p, and no result in yet', (nights, count, day, call) => {
            const rows = callsOf(chipPicksCsv({ nights: nights }));

            expect(rows).toHaveLength(count);
            expect(rows[0]).toMatchObject({ day: day, call: call, gain_3d: null, won_3d: null, gain_5d: null, won_5d: null });
            expect(rows.filter((row) => row.gain_3d !== null)).toHaveLength(Math.max(0, count - (nights ? 4 : 1)));
        });

        it.each([
            ['0.018', 0.018],
            ['-0.0033', -0.0033],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads what the four made, %p, as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,call,gain_3d,gain_5d,gain_20d\n2027-04-19,buy,${cell},${cell},${cell}`);

            expect([row.gain_3d, row.gain_5d, row.gain_20d]).toEqual([read, read, read]);
        });

        it.each([
            ['true', true],
            ['True', true],
            ['1', true],
            ['false', false],
            ['FALSE', false],
            ['0', false],
            ['', null],
            ['yes', null],
        ])('reads whether that was money made, %p, as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,call,won_3d,won_5d,won_20d\n2027-04-19,buy,${cell},${cell},${cell}`);

            expect([row.won_3d, row.won_5d, row.won_20d]).toEqual([read, read, read]);
        });

        it.each([
            ['buy', 'buy'],
            [' Buy ', 'buy'],
            ['', null],
            ['hold', null],
        ])('reads a call of %p as %p', (cell, read) => {
            expect(callsOf(`day,call\n2027-04-19,${cell}`)[0].call).toBe(read);
        });

        it('passes over a row with no night, or one not on the calendar, and reads a day that is not one, and any cell missing, as none', () => {
            expect(callsOf([
                CHIP_CALLS_HEADER,
                ',2027-05-10,2027-05-13,2027-05-17,buy',
                'tonight,2027-05-10,2027-05-13,2027-05-17,buy',
                '2027-13-01,2027-05-10,2027-05-13,2027-05-17,buy',
                '2027-05-06,soon,2027-02-30',
                '2027-05-07,2027-05-10,2027-05-13,2027-05-17,buy',
            ].join('\n'))).toEqual([
                CHIP_CALLS_READ[0],
                { ...CHIP_CALLS_READ[0], day: '2027-05-06', buy_on: null, sell_on_3d: null, sell_on_5d: null, call: null },
            ]);
        });

        it.each([
            ['answered with null', null],
            ['not answered at all', undefined],
            ['empty', ''],
            ['a header alone', CHIP_CALLS_HEADER],
            ['with no row that names a night', `${CHIP_CALLS_HEADER}\n,2027-05-10\nsoon,2027-05-10,2027-05-13`],
            ['not text', { rows: [] }],
            ['a number', 4],
        ])('gives none for a file %s', (name, report) => {
            expect(callsOf(report)).toBeNull();
        });

        it('leaves a refiner model\'s calls as they were, a row per night and pick', () => {
            expect(run({ kind: 'call-picks', name: MLP, report: CALLS_FILE }).rows[0]).toEqual(VLO_CALL);
            expect(run({ kind: 'call-picks', name: MLP, report: CHIP_CALLS }).rows).toBeNull();
        });
    });
});

//
// a set of the chip equipment model's scores as format 21 gives one (#395):
// `three` over 3 days, plain and again ending _3d, `five` over 5, ending _5d, and
// `twenty` over 20, ending _20d, each [gain, wins], or none
//
const scoreSet = (three = NO_SCORES, five = NO_SCORES, twenty = NO_SCORES) => ({
    call_gain: three[0],
    call_wins: three[1],
    call_gain_3d: three[0],
    call_wins_3d: three[1],
    call_gain_5d: five[0],
    call_wins_5d: five[1],
    call_gain_20d: twenty[0],
    call_wins_20d: twenty[1],
});

//
// the same as its track record gives a night's, with every score it never has
// null
//
const nightSet = (three, five, twenty) => ({ ...NO_CALLS, ...scoreSet(three, five, twenty) });

//
// each of the four stocks' averages on one hold, by its id, from its two gains:
// on the nights with a buy call, and on every night
//
const stocksOf = (...gains) => Object.fromEntries(FOUR_STOCKS.map(({ id, name }, at) => [id, { name: name, call_gain: gains[at][0], gain: gains[at][1] }]));

//
// what one call option on each of the four made over 20 days, as its summary
// gives it in that hold (#395): how many nights have a result, how many of those
// have a buy call, the four's average gain and the share of nights they made
// money, on the buy calls and on every night, and each stock's. A gain is a share
// of what the call option cost
//
const CALL_OPTIONS = {
    days: 70,
    call_nights: 14,
    score: { call_gain: 0.1214, call_wins: 0.7857 },
    baseline: { call_gain: 0.0387, call_wins: 0.5571 },
    picks: stocksOf([0.1051, 0.0302], [0.1629, 0.0418], [0.0987, 0.0455], [0.1189, 0.0373]),
};

//
// its test on past years on the 20-day hold (#395), with three of its years
//
const CHECK_20D = {
    trades: 74,
    gain: 0.055474,
    wins: 0.662162,
    baseline_trades: 2741,
    baseline_gain: 0.027333,
    baseline_wins: 0.622036,
    copies_as_good: 0.002,
    years: [
        { year: 2018, trades: 9, gain: -0.016351, wins: 0.333333, baseline_gain: -0.022003 },
        { year: 2025, trades: 11, gain: 0.07257, wins: 0.727273, baseline_gain: 0.068081 },
        { year: 2026, trades: 5, gain: 0.15427, wins: 0.8, baseline_gain: 0.010049 },
    ],
};

//
// its summary as format 21 answers it (#395): 87 nights with a 3-day result, 85
// with a 5-day one and 70 with a 20-day one, 14 of those with a buy call. Its
// trend is three of its nights: Thu Apr 8, 2027, the newest with a 20-day result,
// Thu Apr 29, the newest with a 5-day one, and Mon May 3, with a 3-day one alone
//
const SUMMARY_21 = {
    task: 'chip-moves',
    status: 'live',
    average_days: null,
    picks: FOUR_STOCKS,
    averages: {
        days: 87,
        '3d_days': 87,
        '5d_days': 85,
        '20d_days': 70,
        model: scoreSet([0.0098, 0.6667], [0.0135, 0.6111], [0.0331, 0.7857]),
        baseline: scoreSet([0.005, 0.6207], [0.0073, 0.5647], [0.0142, 0.6714]),
        holds: {
            '3d': { days: 87, call_nights: 18, trades: 5, picks: stocksOf([0.0081, 0.0052], [0.0139, 0.0036], [0.0094, 0.0061], [0.0078, 0.0051]) },
            '5d': { days: 85, call_nights: 18, trades: 5, picks: stocksOf([0.0112, 0.0081], [0.0223, 0.0047], [0.0096, 0.0088], [0.0109, 0.0076]) },
            '20d': {
                days: 70,
                call_nights: 14,
                trades: 2,
                picks: stocksOf([0.0288, 0.0121], [0.0436, 0.0156], [0.0274, 0.0163], [0.0326, 0.0128]),
                options: CALL_OPTIONS,
            },
        },
    },
    check: {
        first: '2016-01-04',
        last: '2026-12-24',
        copies: 1000,
        passes: 3,
        holds: {
            '3d': { trades: 294, gain: 0.008834, wins: 0.598639, baseline_trades: 2758, baseline_gain: 0.003363, baseline_wins: 0.548949, copies_as_good: 0.011, years: [] },
            '5d': { trades: 203, gain: 0.011253, wins: 0.600985, baseline_trades: 2756, baseline_gain: 0.006202, baseline_wins: 0.578737, copies_as_good: 0.062, years: [] },
            '20d': { ...CHECK_20D, passes: true, recent: { first: '2022-01-03', trades: 35, gain: 0.072419 } },
        },
    },
    trend: [
        { day: '2027-04-08', score: scoreSet([0.0025, 0.5714], [0.004, 0.5], [0.0331, 0.7857]), baseline: scoreSet([0.0032, 0.6], [0.0047, 0.5286], [0.0142, 0.6714]) },
        { day: '2027-04-29', score: scoreSet([0.0098, 0.6667], [0.0135, 0.6111]), baseline: scoreSet([0.0055, 0.6353], [0.0073, 0.5647]) },
        { day: '2027-05-03', score: scoreSet([0.0098, 0.6667]), baseline: scoreSet([0.005, 0.6207]) },
    ],
};

//
// its track record as format 21 writes it (#395), with 18 columns after format
// 20's: nine of the shares over 20 days, and nine of the call options over the
// same days, all empty until the 20-day result is in. Tue Feb 16, 2027's buy call
// has one, and so has Thu Mar 18, with no buy call, and with a call option on three
// of the four. CHIP_RECORD's three nights have none yet, Apr 19's buy call among
// them
//
const CHIP_TRACK_HEADER_21 = CHIP_TRACK_HEADER
    + ',stocks_20d,call_gain_20d,call_wins_20d,baseline_call_gain_20d,baseline_call_wins_20d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d'
    + ',options_20d,option_gain_20d,option_wins_20d,baseline_option_gain_20d,baseline_option_wins_20d'
    + ',AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d';
const NOT_IN_20D = ','.repeat(18);
const CHIP_RECORD_21 = [
    CHIP_TRACK_HEADER_21,
    `2027-02-16,${CHIP_VERSION},buy,4,-0.0033,0,-0.0033,0,4,-0.0033,0,-0.0033,0,-0.0167,-0.0282,0.0017,0.03,4,-0.006725,0,-0.006725,0,-0.0058,-0.0205,-0.0378,0.0372`
        + ',4,0.0425,1,0.0425,1,0.0575,0.0699,-0.0011,0.0437,4,0.145975,1,0.145975,1,0.2344,0.2905,-0.0912,0.1502',
    `2027-03-18,${CHIP_VERSION},,4,,,0.01155,1,4,,,0.01155,1,0.0219,-0.0313,0.0197,0.0359,4,,,-0.014525,0,-0.0067,-0.0346,-0.0242,0.0074`
        + ',4,,,-0.01135,0,0.0096,0.0093,-0.0039,-0.0604,3,,,-0.109233,0,0.0029,0.0031,,-0.3337',
    ...CHIP_RECORD.split('\n').slice(1).map((line) => `${line}${NOT_IN_20D}`),
].join('\n');

//
// a longer record of it, from `nights`, as chipRecordOf's, each with two more: what
// the four made over 20 days, and what one call option on each made (#395)
//
const CHIP_OPTION_COLUMNS = ['options', 'option_gain', 'option_wins', 'baseline_option_gain', 'baseline_option_wins'];

function chipRecord21Of(nights) {
    return csv(
        ['day', 'version', 'call', ...['', '_3d', '_5d', '_20d'].flatMap((end) => CHIP_HOLD_COLUMNS.map((column) => `${column}${end}`)), ...CHIP_OPTION_COLUMNS.map((column) => `${column}_20d`)],
        nights.map(([day, call, three, five, twenty, option]) => [day, CHIP_VERSION, call, ...[three, three, five, twenty, option].flatMap((gain) => chipCells(call, gain))]),
    );
}

//
// CHIP_THIRTY's 30 nights as format 21 writes them (#395). The oldest 13 have a
// 20-day result, two of them with a buy call: the four made 0.02 more each night,
// from 0.02, and one call option on each 0.1 more, from -1, all of what it cost
// lost
//
const CHIP_THIRTY_21 = chipRecord21Of(weekdaysFrom(30, '2026-12-28').map((day, at) => [
    day,
    CHIP_CALL_NIGHTS.includes(at) ? 'buy' : '',
    (at + 1) / 1000,
    at < 28 ? (at + 1) / 100 : null,
    at < 13 ? (at + 1) / 50 : null,
    at < 13 ? (at - 10) / 10 : null,
]));

//
// its calls as format 21 answers them (#395): the day the four are sold after 20
// trading days, what they made by then, and each one's call option that night, its
// strike, the day it expires and its last asking price, there before any result is
// in. May 7's is a buy call with no result yet, and with no call option on
// Teradyne. May 3's has its 3-day result alone, and Apr 1's, a buy call, all three
//
const CHIP_CALLS_HEADER_21 = 'day,buy_on,sell_on_3d,sell_on_5d,sell_on_20d,call'
    + ',AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d'
    + ',AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,gain_20d,won_20d'
    + ',AMAT_option_strike,AMAT_option_expiry,AMAT_option_last_ask,KLAC_option_strike,KLAC_option_expiry,KLAC_option_last_ask'
    + ',LRCX_option_strike,LRCX_option_expiry,LRCX_option_last_ask,TER_option_strike,TER_option_expiry,TER_option_last_ask'
    + ',AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d,option_gain_20d,option_won_20d';
const CHIP_CALLS_21 = [
    CHIP_CALLS_HEADER_21,
    '2027-05-07,2027-05-10,2027-05-13,2027-05-17,2027-06-08,buy,,,,,,,,,,,,,,,,,,,310,2027-07-16,58.2,145,2027-07-16,27.4,190,2027-07-16,38.1,,,,,,,,,',
    '2027-05-03,2027-05-04,2027-05-07,2027-05-11,2027-06-02,,0.0011,0.0037,-0.0188,0.0008,-0.0033,false,,,,,,,,,,,,,310,2027-07-16,58.7,145,2027-07-16,27.28,190,2027-07-16,42,112.5,2027-07-16,23.22,,,,,,',
    '2027-04-01,2027-04-02,2027-04-07,2027-04-09,2027-04-30,buy,-0.0113,-0.0085,-0.0297,-0.0221,-0.0179,false,-0.0213,-0.0017,-0.0346,-0.0205,-0.019525,false'
        + ',0.1226,0.1162,0.1117,0.0467,0.0993,true,280,2027-06-17,56.3,130,2027-06-17,24.92,180,2027-06-17,39.4,110,2027-06-17,22.36,0.5399,0.509,0.4908,0.1545,0.42355,true',
].join('\n');

//
// the same as the pages get them
//
const CHIP_CALLS_21_READ = [
    {
        day: '2027-05-07', buy_on: '2027-05-10', sell_on_3d: '2027-05-13', sell_on_5d: '2027-05-17', sell_on_20d: '2027-06-08',
        call: 'buy', gain_3d: null, won_3d: null, gain_5d: null, won_5d: null, gain_20d: null, won_20d: null,
        options: {
            AMAT: { strike: 310, expiry: '2027-07-16', last_ask: 58.2 },
            KLAC: { strike: 145, expiry: '2027-07-16', last_ask: 27.4 },
            LRCX: { strike: 190, expiry: '2027-07-16', last_ask: 38.1 },
            TER: null,
        },
    },
    {
        day: '2027-05-03', buy_on: '2027-05-04', sell_on_3d: '2027-05-07', sell_on_5d: '2027-05-11', sell_on_20d: '2027-06-02',
        call: null, gain_3d: -0.0033, won_3d: false, gain_5d: null, won_5d: null, gain_20d: null, won_20d: null,
        options: {
            AMAT: { strike: 310, expiry: '2027-07-16', last_ask: 58.7 },
            KLAC: { strike: 145, expiry: '2027-07-16', last_ask: 27.28 },
            LRCX: { strike: 190, expiry: '2027-07-16', last_ask: 42 },
            TER: { strike: 112.5, expiry: '2027-07-16', last_ask: 23.22 },
        },
    },
    {
        day: '2027-04-01', buy_on: '2027-04-02', sell_on_3d: '2027-04-07', sell_on_5d: '2027-04-09', sell_on_20d: '2027-04-30',
        call: 'buy', gain_3d: -0.0179, won_3d: false, gain_5d: -0.019525, won_5d: false, gain_20d: 0.0993, won_20d: true,
        options: {
            AMAT: { strike: 280, expiry: '2027-06-17', last_ask: 56.3 },
            KLAC: { strike: 130, expiry: '2027-06-17', last_ask: 24.92 },
            LRCX: { strike: 180, expiry: '2027-06-17', last_ask: 39.4 },
            TER: { strike: 110, expiry: '2027-06-17', last_ask: 22.36 },
        },
    },
];

//
// `report`, a csv, without the columns `dropped` picks out by their names, as one
// written without them
//
function withoutColumns(report, dropped) {
    const [header, ...lines] = report.split('\n').map((line) => line.split(','));
    const kept = (cells) => cells.filter((cell, at) => !dropped(header[at]));

    return csv(kept(header), lines.map(kept));
}

describe('the chip equipment model from format 21 on: its 20-day hold, and what one call option on each of the four made over it (#395)', () => {
    describe('in the listing', () => {
        const { '3d': three, '5d': five } = chipEntry().holds;

        //
        // the model as a listing of `format` gives it, with `holds`
        //
        const listed = (holds, format = 21) => run({
            kind: 'list',
            report: { format_version: format, average_days: 20, ...listingOf([{ ...chipEntry(), holds: holds }], [CHIP_TASK]) },
        }).models[0];

        it.each([
            ['before its first result: no nights, and no scores', { days: 0, score: null, baseline: null }, { days: 0, score: null, baseline: null }],
            [
                'once nights have a 20-day result, none with a buy call: its two scores null beside every night\'s',
                { days: 10, score: { call_gain: null, call_wins: null }, baseline: { call_gain: 0.0579, call_wins: 1 } },
                { days: 10, score: NO_CALLS, baseline: callScores(0.0579, 1) },
            ],
            [
                'once buy calls have a 20-day result: its two scores beside every night\'s',
                { days: 70, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } },
                { days: 70, score: callScores(0.0331, 0.7857), baseline: callScores(0.0142, 0.6714) },
            ],
        ])('reads its 20-day hold after the other two, and all else as without it, %s', (name, given, read) => {
            const without = listed({ '3d': three, '5d': five });
            const model = listed({ '20d': given, '3d': three, '5d': five });

            expect(model).toEqual({ ...without, holds: { ...without.holds, '20d': read } });
            expect(Object.keys(model.holds)).toEqual(['3d', '5d', '20d']);
        });

        it('has no 20-day hold where the listing gives none, as a format 20 one does not', () => {
            [20, 21].forEach((format) => {
                expect(Object.keys(listed({ '3d': three, '5d': five }, format).holds)).toEqual(['3d', '5d']);
                expect(Object.keys(listed({ '3d': three, '5d': five, '20d': null }, format).holds)).toEqual(['3d', '5d']);
            });
        });
    });

    describe('its summary', () => {
        const summaryOf = (report) => run({ kind: 'summary', name: CHIP_MODEL, report: report }).summary;

        //
        // the summary with `averages` over its own
        //
        const averaging = (averages) => ({ ...SUMMARY_21, averages: { ...SUMMARY_21.averages, ...averages } });

        //
        // what it reads of its 20-day hold with `hold` in place of the summary's,
        // and of that hold's call options with `options`
        //
        const holdOf = (hold) => summaryOf(averaging({ holds: { ...SUMMARY_21.averages.holds, '20d': hold } })).averages.holds['20d'];
        const optionsOf = (options) => holdOf({ ...SUMMARY_21.averages.holds['20d'], options: options }).options;

        //
        // the keys of the holds its averages have, of those its test on past years
        // has, and of the 20-day scores a night of its trend has
        //
        const holdsIn = (report) => {
            const { averages, check, trend } = summaryOf(report);

            return [Object.keys(averages.holds), Object.keys(check.holds), Object.keys(trend[0]).filter((score) => score.endsWith('_20d'))];
        };

        //
        // a night of its trend as the pages get it, from the model's set of scores
        // and the baseline's -- see scoreSet
        //
        const pointOf = (day, score, baseline) => ({
            day: day,
            ...score,
            ...Object.fromEntries(Object.entries(baseline).map(([name, value]) => [`baseline_${name}`, value])),
        });

        it('reads its 20-day hold after the other two: its nights, buy calls, trades and scores beside every night\'s, each stock\'s, and what the call options made, which no other hold has', () => {
            const { averages, check, trend, ...rest } = summaryOf(SUMMARY_21);
            const { '3d': three, '5d': five, '20d': twenty } = SUMMARY_21.averages.holds;

            expect(rest).toEqual({ status: 'live', average_days: null, picks: FOUR_STOCKS });
            expect(averages).toEqual({
                days: 87,
                holds: {
                    '3d': { ...three, score: { call_gain: 0.0098, call_wins: 0.6667 }, baseline: { call_gain: 0.005, call_wins: 0.6207 }, options: null },
                    '5d': { ...five, score: { call_gain: 0.0135, call_wins: 0.6111 }, baseline: { call_gain: 0.0073, call_wins: 0.5647 }, options: null },
                    '20d': { ...twenty, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 }, options: CALL_OPTIONS },
                },
            });
            expect(Object.keys(averages.holds)).toEqual(['3d', '5d', '20d']);
            expect(averages.holds['20d'].picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.0436, gain: 0.0156 });
            expect(averages.holds['20d'].options.picks.KLAC).toEqual({ name: 'KLA', call_gain: 0.1629, gain: 0.0418 });
        });

        it('reads its test on past years on the 20-day hold as on the other two, with none of what the pages do not draw', () => {
            expect(summaryOf(SUMMARY_21).check).toEqual({
                first: '2016-01-04',
                last: '2026-12-24',
                copies: 1000,
                holds: { '3d': SUMMARY_21.check.holds['3d'], '5d': SUMMARY_21.check.holds['5d'], '20d': CHECK_20D },
            });
        });

        it('reads each night of its trend with its 20-day scores and the baseline\'s, null on a night with a 3 and a 5-day result and no 20-day one yet', () => {
            const { trend } = summaryOf(SUMMARY_21);

            expect(trend).toHaveLength(3);
            expect(trend[0]).toEqual({
                day: '2027-04-08',
                call_gain: 0.0025,
                call_wins: 0.5714,
                call_gain_3d: 0.0025,
                call_wins_3d: 0.5714,
                call_gain_5d: 0.004,
                call_wins_5d: 0.5,
                call_gain_20d: 0.0331,
                call_wins_20d: 0.7857,
                baseline_call_gain: 0.0032,
                baseline_call_wins: 0.6,
                baseline_call_gain_3d: 0.0032,
                baseline_call_wins_3d: 0.6,
                baseline_call_gain_5d: 0.0047,
                baseline_call_wins_5d: 0.5286,
                baseline_call_gain_20d: 0.0142,
                baseline_call_wins_20d: 0.6714,
            });
            expect(trend[1]).toEqual(pointOf('2027-04-29', scoreSet([0.0098, 0.6667], [0.0135, 0.6111]), scoreSet([0.0055, 0.6353], [0.0073, 0.5647])));
            expect(trend[2]).toEqual(pointOf('2027-05-03', scoreSet([0.0098, 0.6667]), scoreSet([0.005, 0.6207])));
        });

        it('reads a 20-day score of its trend that is not a number, or not given, as none, and a 0 as 0', () => {
            const trend = [
                { day: '2027-04-08', score: { call_gain_20d: '0.0331', call_wins_20d: Infinity }, baseline: { call_gain_20d: 0, call_wins_20d: 1 } },
                { day: '2027-04-09', score: { call_gain_5d: 0.0072 }, baseline: null },
            ];

            expect(summaryOf({ ...SUMMARY_21, trend: trend }).trend).toEqual([
                pointOf('2027-04-08', scoreSet(), scoreSet(NO_SCORES, NO_SCORES, [0, 1])),
                pointOf('2027-04-09', scoreSet(NO_SCORES, [0.0072, null]), scoreSet()),
            ]);
        });

        it('reads it before its first 20-day result: no nights on that hold, each count 0 and each gain and share null, for the shares and for the call options, and its test on past years there already', () => {
            const { picks } = HOLD_UNSCORED;
            const none = { call_gain: null, call_wins: null };
            const options = { days: 0, call_nights: 0, score: none, baseline: none, picks: picks };
            const { averages, check, trend } = summaryOf({
                ...averaging({
                    '20d_days': 0,
                    model: scoreSet([0.0098, 0.6667], [0.0135, 0.6111]),
                    baseline: scoreSet([0.005, 0.6207], [0.0073, 0.5647]),
                    holds: { ...SUMMARY_21.averages.holds, '20d': { days: 0, call_nights: 0, trades: 0, picks: picks, options: options } },
                }),
                trend: SUMMARY_21.trend.slice(1),
            });

            expect(averages.holds).toEqual({
                ...summaryOf(SUMMARY_21).averages.holds,
                '20d': { ...HOLD_UNSCORED, options: { days: 0, call_nights: 0, score: null, baseline: null, picks: picks } },
            });
            expect(check.holds['20d']).toEqual(CHECK_20D);
            trend.forEach((point) => expect(point).toMatchObject({ call_gain_20d: null, baseline_call_gain_20d: null }));
        });

        it('reads it before a buy call has a 20-day result: every night\'s scores and each stock\'s gains there, and none of its own, for the shares and for the call options', () => {
            const picks = stocksOf([null, 0.1062], [null, -0.0515], [null, 0.0959], [null, 0.0809]);
            const optionPicks = stocksOf([null, 0.4945], [null, -0.2844], [null, 0.4472], [null, 0.378]);
            const options = { days: 10, call_nights: 0, score: { call_gain: null, call_wins: null }, baseline: { call_gain: 0.2588, call_wins: 1 }, picks: optionPicks };
            const { averages } = summaryOf(averaging({
                '20d_days': 10,
                model: scoreSet([0.0098, 0.6667], [0.0135, 0.6111]),
                baseline: scoreSet([0.005, 0.6207], [0.0073, 0.5647], [0.0579, 1]),
                holds: { ...SUMMARY_21.averages.holds, '20d': { days: 10, call_nights: 0, trades: 0, picks: picks, options: options } },
            }));

            expect(averages.holds['20d']).toEqual({
                days: 10,
                call_nights: 0,
                trades: 0,
                score: null,
                baseline: { call_gain: 0.0579, call_wins: 1 },
                picks: picks,
                options: { days: 10, call_nights: 0, score: null, baseline: { call_gain: 0.2588, call_wins: 1 }, picks: optionPicks },
            });
        });

        it('has the 20-day hold in its averages and its trend only where its averages give one, and in its test on past years only where that does, so a format 20 summary has none', () => {
            const { '20d': averaged, ...averagedHolds } = SUMMARY_21.averages.holds;
            const { '20d': checked, ...checkedHolds } = SUMMARY_21.check.holds;
            const averagesWithout = averaging({ holds: averagedHolds });
            const checkWithout = { ...SUMMARY_21.check, holds: checkedHolds };
            const two = ['3d', '5d'];
            const three = ['3d', '5d', '20d'];
            const scores = ['call_gain_20d', 'call_wins_20d', 'baseline_call_gain_20d', 'baseline_call_wins_20d'];

            expect(holdsIn(SUMMARY_21)).toEqual([three, three, scores]);
            expect(holdsIn(averagesWithout)).toEqual([two, three, []]);
            expect(holdsIn({ ...SUMMARY_21, check: checkWithout })).toEqual([three, two, scores]);
            expect(holdsIn({ ...averagesWithout, check: checkWithout })).toEqual([two, two, []]);
            expect(holdsIn(chipSummaryReport())).toEqual([two, two, []]);
        });

        it.each([
            ['null', null],
            ['text', '20d'],
            ['a number', 70],
            ['a list', [CHECK_20D]],
        ])('has no 20-day hold where its averages and its test on past years give one as %s', (name, given) => {
            const report = {
                ...averaging({ holds: { ...SUMMARY_21.averages.holds, '20d': given } }),
                check: { ...SUMMARY_21.check, holds: { ...SUMMARY_21.check.holds, '20d': given } },
            };

            expect(holdsIn(report)).toEqual([['3d', '5d'], ['3d', '5d'], []]);
        });

        it.each([
            ['left out', undefined],
            ['null', null],
            ['text', 'none'],
            ['a number', 14],
            ['a list', [CALL_OPTIONS]],
        ])('has no call options on its 20-day hold, and all else of it, where they are %s', (name, options) => {
            const { options: given, ...hold } = SUMMARY_21.averages.holds['20d'];

            expect(holdOf(options === undefined ? hold : { ...hold, options: options })).toEqual({ ...summaryOf(SUMMARY_21).averages.holds['20d'], options: null });
        });

        it.each([
            [14, 14],
            [0, 0],
            [5.5, null],
            [-1, null],
            ['14', null],
            [null, null],
            [undefined, null],
        ])('reads a count of %p, of the call options\' nights and of those with a buy call, as %p', (count, read) => {
            expect(optionsOf({ ...CALL_OPTIONS, days: count, call_nights: count })).toEqual({ ...CALL_OPTIONS, days: read, call_nights: read });
        });

        it.each([
            [{ call_gain: 0.1214, call_wins: 0.7857 }, { call_gain: 0.1214, call_wins: 0.7857 }],
            [{ call_gain: -1, call_wins: 0 }, { call_gain: -1, call_wins: 0 }],
            [{ call_gain: 0, call_wins: null }, { call_gain: 0, call_wins: null }],
            [{ call_wins: 1 }, { call_gain: null, call_wins: 1 }],
            [{ call_gain: 0.1214, call_wins: 0.7857, loss: 1.6 }, { call_gain: 0.1214, call_wins: 0.7857 }],
            [{ call_gain: null, call_wins: null }, null],
            [{ call_gain: '0.1214', call_wins: Infinity }, null],
            [{ call_gain_20d: 0.1214, call_wins_20d: 0.7857 }, null],
            [{}, null],
            [null, null],
            [undefined, null],
            [[0.1214], null],
            ['0.1214', null],
        ])('reads the call options\' scores of %p as %p, on the buy calls and on every night alike, -1 as all they cost lost', (given, read) => {
            ['score', 'baseline'].forEach((set) => {
                expect(optionsOf({ ...CALL_OPTIONS, [set]: given })).toEqual({ ...CALL_OPTIONS, [set]: read });
            });
        });

        it('keeps what each stock\'s call option made, by the stock\'s id, -1 as all it cost lost and one that is not a number as none, passing over those that are not an object', () => {
            const picks = {
                TER: { name: ' Teradyne ', call_gain: -1, gain: 0 },
                AMAT: { name: 7, call_gain: '0.1051', gain: Infinity, strike: 310 },
                KLAC: null,
                LRCX: [0.0987],
                XYZ: {},
            };

            expect(optionsOf({ ...CALL_OPTIONS, picks: picks }).picks).toEqual({
                TER: { name: 'Teradyne', call_gain: -1, gain: 0 },
                AMAT: { name: null, call_gain: null, gain: null },
                XYZ: { name: null, call_gain: null, gain: null },
            });
            [undefined, null, 'none', [picks]].forEach((given) => expect(optionsOf({ ...CALL_OPTIONS, picks: given }).picks).toEqual({}));
        });

        it('reads call options with nothing in them as nothing known, rather than failing', () => {
            expect(optionsOf({})).toEqual({ days: null, call_nights: null, score: null, baseline: null, picks: {} });
        });
    });

    describe('in the track record', () => {
        const recordOf = (report) => run({ kind: 'track-record', name: CHIP_MODEL, average_days: 20, report: report }).rows;

        //
        // how many nights an average takes in on each hold, of what the four made and
        // of the share of nights they made money
        //
        const countsOf = (counts) => ['_3d', '_5d', '_20d'].map((end) => [counts[`call_gain${end}`], counts[`call_wins${end}`]]);

        it('reads a night with a 20-day result: how many of the four have a gain on that hold, what they made, as its own scores and the baseline\'s, and what one call option on each made', () => {
            const [row] = recordOf(CHIP_RECORD_21);
            const made = nightSet([-0.0033, 0], [-0.006725, 0], [0.0425, 1]);
            const counted = Object.fromEntries(Object.keys(made).map((score) => [score, made[score] === null ? 0 : 1]));

            expect(row).toEqual({
                day: '2027-02-16',
                version: '20261228_formula-chip-equipment',
                call: 'buy',
                stocks: 4,
                stocks_3d: 4,
                stocks_5d: 4,
                stocks_20d: 4,
                baseline_option_gain_20d: 0.145975,
                score: made,
                baseline: made,
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
                average: made,
                average_counts: counted,
                baseline_average: made,
                baseline_average_counts: counted,
            });
        });

        it('reads a night with no buy call with none of its own scores over 20 days, beside what the four made and what one call option on each made', () => {
            const [, row] = recordOf(CHIP_RECORD_21);

            expect(row).toMatchObject({ day: '2027-03-18', call: null, stocks_20d: 4, baseline_option_gain_20d: -0.109233 });
            expect(row.score).toEqual(nightSet());
            expect(row.baseline).toEqual(nightSet([0.01155, 1], [-0.014525, 0], [-0.01135, 0]));
            expect(row.average).toEqual(nightSet([-0.0033, 0], [-0.006725, 0], [0.0425, 1]));
            expect(countsOf(row.average_counts)).toEqual([[1, 1], [1, 1], [1, 1]]);
            expect(countsOf(row.baseline_average_counts)).toEqual([[2, 2], [2, 2], [2, 2]]);
            expect(row.baseline_average.call_gain_20d).toBeCloseTo((0.0425 - 0.01135) / 2, 10);
            expect(row.baseline_average.call_wins_20d).toBe(0.5);
        });

        it('reads a night with a 3 and a 5-day result and no 20-day one yet, a buy call\'s included, and one with a 3-day result alone, with nothing on that hold, and leaves them out of its averages', () => {
            const [, before, ...rows] = recordOf(CHIP_RECORD_21);

            expect(rows.map((row) => [row.day, row.call, row.stocks_3d, row.stocks_5d, row.stocks_20d, row.baseline_option_gain_20d])).toEqual([
                ['2027-04-19', 'buy', 4, 4, null, null], ['2027-04-29', null, 4, 4, null, null], ['2027-05-03', null, 4, null, null, null],
            ]);
            expect(rows.map((row) => row.score)).toEqual([nightSet([0.018, 1], [0.04635, 1]), nightSet(), nightSet()]);
            expect(rows.map((row) => row.baseline)).toEqual([nightSet([0.018, 1], [0.04635, 1]), nightSet([-0.012175, 0], [-0.001525, 0]), nightSet([-0.0033, 0])]);
            expect(rows.map((row) => countsOf(row.average_counts))).toEqual(Array(3).fill([[2, 2], [2, 2], [1, 1]]));
            expect(rows.map((row) => countsOf(row.baseline_average_counts))).toEqual([[[3, 3], [3, 3], [2, 2]], [[4, 4], [4, 4], [2, 2]], [[5, 5], [4, 4], [2, 2]]]);
            rows.forEach((row) => ['average', 'baseline_average'].forEach((set) => ['call_gain_20d', 'call_wins_20d'].forEach((score) => {
                expect(row[set][score]).toBe(before[set][score]);
            })));
        });

        it('averages its 20-day hold over every night with a 20-day result, its own scores over the buy calls among them, and reads all else as without the hold', () => {
            const rows = recordOf(CHIP_THIRTY_21);
            const before = recordOf(CHIP_THIRTY);
            const last = rows[29];

            expect(countsOf(last.baseline_average_counts)).toEqual([[30, 30], [28, 28], [13, 13]]);
            expect(countsOf(last.average_counts)).toEqual([[3, 3], [2, 2], [2, 2]]);
            expect(last.baseline_average.call_gain_20d).toBeCloseTo(0.14, 10);
            expect(last.average.call_gain_20d).toBeCloseTo(0.13, 10);
            expect([last.baseline_average.call_wins_20d, last.average.call_wins_20d]).toEqual([1, 1]);
            rows.forEach((row, at) => {
                const nights = Math.min(at + 1, 13);

                expect(row.baseline_average_counts.call_gain_20d).toBe(nights);
                expect(row.baseline_average.call_gain_20d).toBeCloseTo((nights + 1) / 100, 10);
                expect(row).toMatchObject(before[at]);
            });
        });

        it('says what one call option on each of the four made after each night with a 20-day result, from -1, all of what it cost lost, and none after that', () => {
            expect(recordOf(CHIP_THIRTY_21).map((row) => row.baseline_option_gain_20d)).toEqual([
                -1, -0.9, -0.8, -0.7, -0.6, -0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, ...Array(17).fill(null),
            ]);
        });

        it('reads a night none of the four has a 20-day gain for as 0 of them, counted in no average, and one with no call option on any of them by its shares alone', () => {
            const rows = recordOf(chipRecord21Of([
                ['2027-01-27', 'buy', 0.01, 0.02, 0.05, -1],
                ['2027-01-28', 'buy', 0.01, 0.02, 'none', 'none'],
                ['2027-01-29', '', 0.03, 0.06, 0.07, 'none'],
                ['2027-02-01', '', 0.03, 0.06, null, null],
            ]));

            expect(rows.map((row) => [row.stocks_20d, row.baseline.call_gain_20d, row.baseline_option_gain_20d])).toEqual([
                [4, 0.05, -1], [0, null, null], [4, 0.07, null], [null, null, null],
            ]);
            expect(rows.map((row) => row.baseline_average_counts.call_gain_20d)).toEqual([1, 1, 2, 2]);
            expect(rows[3].baseline_average.call_gain_20d).toBeCloseTo(0.06, 10);
            expect(rows[3].average.call_gain_20d).toBe(0.05);
        });

        it('reads a record whose 20-day cells are all empty, as before the first 20-day result, with nothing on that hold and an average of it over no nights, and all else as without the hold', () => {
            const before = recordOf(CHIP_RECORD);
            const rows = recordOf([CHIP_TRACK_HEADER_21, ...CHIP_RECORD.split('\n').slice(1).map((line) => `${line}${NOT_IN_20D}`)].join('\n'));

            expect(rows).toHaveLength(3);
            rows.forEach((row, at) => {
                expect(row).toMatchObject({ ...before[at], stocks_20d: null, baseline_option_gain_20d: null });
                [row.score, row.baseline, row.average, row.baseline_average].forEach((set) => expect(set).toMatchObject({ call_gain_20d: null, call_wins_20d: null }));
                [row.average_counts, row.baseline_average_counts].forEach((counts) => expect(countsOf(counts)[2]).toEqual([0, 0]));
            });
        });

        it('gives a night stocks_20d, its 20-day scores and baseline_option_gain_20d each only where the record has its column, so a format 20 record has none of them', () => {
            const rows = recordOf(CHIP_RECORD_21);
            const shares = recordOf(withoutColumns(CHIP_RECORD_21, (column) => column.includes('option')));

            expect(shares).toEqual(rows.map(({ baseline_option_gain_20d, ...rest }) => rest));
            shares.forEach((row) => expect(row).not.toHaveProperty('baseline_option_gain_20d'));
            recordOf(CHIP_RECORD).forEach((row) => {
                [row, row.score, row.baseline, row.average, row.average_counts, row.baseline_average, row.baseline_average_counts].forEach((read) => {
                    expect(Object.keys(read).filter((key) => key.endsWith('_20d'))).toEqual([]);
                });
            });
        });

        it.each([
            ['0.145975', 0.145975],
            ['-0.109233', -0.109233],
            ['-1', -1],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads what one call option on each of the four made, %p, as %p, a share of what it cost', (cell, read) => {
            const [row] = recordOf(`day,baseline_call_gain,baseline_option_gain_20d\n2027-04-01,0.018,${cell}`);

            expect(row.baseline_option_gain_20d).toBe(read);
        });
    });

    describe('its calls, the chip-picks kind', () => {
        const callsOf = (report) => run({ kind: 'chip-picks', name: CHIP_MODEL, report: report }).rows;

        it('reads each night\'s third sell day, what the four made by it, and the call option on each of them that night, with a buy call or without one', () => {
            const answer = run({ kind: 'chip-picks', name: CHIP_MODEL, report: CHIP_CALLS_21 });

            expect(answer).toEqual({ kind: 'chip-picks', name: CHIP_MODEL, rows: CHIP_CALLS_21_READ });
            answer.rows.forEach((row) => {
                expect(Object.keys(row).sort()).toEqual([
                    'buy_on', 'call', 'day', 'gain_20d', 'gain_3d', 'gain_5d', 'options', 'sell_on_20d', 'sell_on_3d', 'sell_on_5d', 'won_20d', 'won_3d', 'won_5d',
                ]);
                expect(Object.keys(row.options)).toEqual(['AMAT', 'KLAC', 'LRCX', 'TER']);
            });
        });

        it('has a null for a stock with no call option that night, not one of $0, and for each of the four on a night with none at all', () => {
            const [row] = callsOf(`${CHIP_CALLS_HEADER_21}\n2027-05-07,2027-05-10,2027-05-13,2027-05-17,2027-06-08,buy`);

            expect(callsOf(CHIP_CALLS_21)[0].options.TER).toBeNull();
            expect(row).toEqual({ ...CHIP_CALLS_21_READ[0], options: { AMAT: null, KLAC: null, LRCX: null, TER: null } });
        });

        it.each([
            ['310,2027-07-16,58.2', { strike: 310, expiry: '2027-07-16', last_ask: 58.2 }],
            ['92.5,2027-07-16,0', { strike: 92.5, expiry: '2027-07-16', last_ask: 0 }],
            ['310,2027-07-16,', { strike: 310, expiry: '2027-07-16', last_ask: null }],
            ['310,2027-07-16,n/a', { strike: 310, expiry: '2027-07-16', last_ask: null }],
            ['310,,58.2', { strike: 310, expiry: null, last_ask: 58.2 }],
            ['310,2027-13-01,58.2', { strike: 310, expiry: null, last_ask: 58.2 }],
            [',,', null],
            [',2027-07-16,58.2', null],
            ['n/a,2027-07-16,58.2', null],
        ])('reads a call option\'s strike, expiration and last asking price of %p as %p', (cells, read) => {
            const [row] = callsOf(`day,call,KLAC_option_strike,KLAC_option_expiry,KLAC_option_last_ask\n2027-05-07,buy,${cells}`);

            expect(row.options).toEqual({ KLAC: read });
        });

        it('gives each call option a last_ask of null in a file with no _option_last_ask columns, and reads all else as with them', () => {
            const rows = callsOf(withoutColumns(CHIP_CALLS_21, (column) => column.endsWith('_option_last_ask')));

            expect(rows).toEqual(CHIP_CALLS_21_READ.map((row) => ({
                ...row,
                options: Object.fromEntries(Object.entries(row.options).map(([id, option]) => [id, option && { ...option, last_ask: null }])),
            })));
            expect(rows[0].options).toEqual({
                AMAT: { strike: 310, expiry: '2027-07-16', last_ask: null },
                KLAC: { strike: 145, expiry: '2027-07-16', last_ask: null },
                LRCX: { strike: 190, expiry: '2027-07-16', last_ask: null },
                TER: null,
            });
        });

        it('names the stocks by the columns ending _option_strike, in the file\'s order, and none by any other column', () => {
            const [row] = callsOf('day,TER_option_strike,_option_strike,AMAT_option_strike,AMAT_option_expiry,KLAC_option_last_ask,LRCX_option_strikes\n2027-05-07,95,10,310,2027-07-16,27.4,190');

            expect(Object.keys(row.options)).toEqual(['TER', 'AMAT']);
            expect(row.options).toEqual({
                TER: { strike: 95, expiry: null, last_ask: null },
                AMAT: { strike: 310, expiry: '2027-07-16', last_ask: null },
            });
        });

        it('has no call options for a night in a file without their columns, and reads all else as with them', () => {
            const rows = callsOf(withoutColumns(CHIP_CALLS_21, (column) => column.includes('option')));

            expect(rows).toEqual(CHIP_CALLS_21_READ.map(({ options, ...rest }) => rest));
            rows.forEach((row) => expect(row).not.toHaveProperty('options'));
        });

        it('reads a format 20 file with no third sell day, no 20-day result and no call options, and all else the same', () => {
            const format20 = withoutColumns(CHIP_CALLS_21, (column) => column.endsWith('_20d') || column.includes('option'));
            const rows = callsOf(format20);

            expect(format20.split('\n')[0]).toBe(CHIP_CALLS_HEADER);
            expect(rows).toEqual(CHIP_CALLS_21_READ.map(({ sell_on_20d, gain_20d, won_20d, options, ...rest }) => rest));
            rows.forEach((row) => ['sell_on_20d', 'gain_20d', 'won_20d', 'options'].forEach((key) => expect(row).not.toHaveProperty(key)));
        });

        it.each([
            ['2027-06-08', '2027-06-08'],
            [' 2027-06-08 ', '2027-06-08'],
            ['', null],
            ['soon', null],
            ['2027-02-30', null],
        ])('reads a third sell day of %p as %p', (cell, read) => {
            expect(callsOf(`day,call,sell_on_20d\n2027-05-07,buy,${cell}`)[0].sell_on_20d).toBe(read);
        });
    });
});

//
// a set of a VIX model's scores, as the pages get it from the listing (#398): the
// share of its calls that were right, `share`, and none of the other scores
//
const rightOf = (share) => ({ loss: null, auc_up: null, auc_beats: null, acc_up: share, ...NO_PARTS });

//
// the same from a night of its track record, where `five` is the 5-day hold's, which
// the plain column repeats, and `twenty` the 20-day hold's
//
const rightOn = (five = null, twenty = null) => ({ ...rightOf(five), acc_up_5d: five, acc_up_20d: twenty });

//
// how many nights an average of each score takes in, `five` of them on the 5-day hold
// and `twenty` on the 20-day one
//
const nightsIn = (five, twenty) => Object.fromEntries(Object.keys(rightOn())
    .map((score) => [score, { acc_up: five, acc_up_5d: five, acc_up_20d: twenty }[score] || 0]));

//
// formula-vix's summary as the issue gives it, cut to one year and night, and what the
// pages get from it
//
const VIX_SUMMARY = {
    name: FORMULA_VIX,
    task: 'vix-moves',
    status: 'live',
    average_days: null,
    averages: {
        days: 81,
        '5d_days': 81,
        '20d_days': 67,
        model: { acc_up: 0.6667, acc_up_5d: 0.6667, acc_up_20d: 0.7143 },
        baseline: { acc_up: 0.5556, acc_up_5d: 0.5556, acc_up_20d: 0.5714 },
        holds: { '5d': { days: 81, call_nights: 9 }, '20d': { days: 67, call_nights: 7 } },
    },
    check: {
        first: '1996-01-02',
        last: '2026-12-29',
        holds: {
            '5d': {
                nights: 899,
                acc_up: 0.686318,
                baseline_acc_up: 0.63515,
                years_ahead: 11,
                years_behind: 6,
                years: [{ year: 2026, nights: 28, acc_up: 0.642857, baseline_acc_up: 0.75 }],
                shared: { nights: 899, acc_up: 0.686318, baseline_acc_up: 0.63515 },
            },
            '20d': {
                nights: 898,
                acc_up: 0.738307,
                baseline_acc_up: 0.63029,
                years_ahead: 12,
                years_behind: 2,
                years: [{ year: 2026, nights: 28, acc_up: 0.607143, baseline_acc_up: 0.607143 }],
                shared: { nights: 898, acc_up: 0.738307, baseline_acc_up: 0.63029 },
            },
        },
    },
    trend: [{
        day: '2027-04-30',
        score: { acc_up: 0.6667, acc_up_5d: 0.6667, acc_up_20d: null },
        baseline: { acc_up: 0.5556, acc_up_5d: 0.5556, acc_up_20d: null },
    }],
};
const VIX_SUMMARY_READ = {
    status: 'live',
    average_days: null,
    averages: {
        days: 81,
        holds: {
            '5d': { days: 81, call_nights: 9, score: { acc_up: 0.6667 }, baseline: { acc_up: 0.5556 } },
            '20d': { days: 67, call_nights: 7, score: { acc_up: 0.7143 }, baseline: { acc_up: 0.5714 } },
        },
    },
    check: VIX_SUMMARY.check,
    trend: [{
        day: '2027-04-30',
        acc_up: 0.6667,
        acc_up_5d: 0.6667,
        acc_up_20d: null,
        baseline_acc_up: 0.5556,
        baseline_acc_up_5d: 0.5556,
        baseline_acc_up_20d: null,
    }],
};

//
// the track record of trees-vix, and of formula-vix, as the issue gives them: a night
// both holds are over on, one the VIX closed exactly where it was, one with its 5-day
// result alone, and for formula-vix one without a call
//
const VIX_TRACK_HEADER = 'day,version,close,acc_up,baseline_acc_up,call_5d,close_5d,acc_up_5d,baseline_acc_up_5d,call_20d,close_20d,acc_up_20d,baseline_acc_up_20d';
const TREES_RECORD = [
    VIX_TRACK_HEADER,
    '2027-04-09,20270401_trees-vix,17.42,1,0,down,16.80,1,0,down,16.20,1,1',
    '2027-04-29,20270401_trees-vix,16.05,,,up,16.05,,,,,,',
    '2027-04-30,20270401_trees-vix,15.90,0,1,down,16.20,0,1,,,,',
].join('\n');
const FORMULA_RECORD = [
    VIX_TRACK_HEADER,
    '2027-04-09,20270104_formula-vix,17.42,,,,16.80,,,,16.20,,',
    '2027-04-30,20270104_formula-vix,15.90,1,1,up,16.20,1,1,,,,',
].join('\n');

//
// a track record of `nights`, each its day, where the VIX closed, and on each hold its
// four columns: the call, where the VIX closed at the hold's end, whether the call was
// right and whether the baseline was, '' where the night has none. A hold left out is
// not over yet
//
const NOT_OVER = ['', '', '', ''];

function vixRecordOf(nights) {
    return csv(VIX_TRACK_HEADER.split(','), nights.map(([day, close, five = NOT_OVER, twenty = NOT_OVER]) => (
        [day, '20270104_trees-vix', close, five[2], five[3], ...five, ...twenty]
    )));
}

//
// 30 nights, more than the 20 the listing gives, each with a 5-day result and the
// first 15 with a 20-day one. On the nights NO_CALL_AT counts it made no call, and on
// TIE_AT's the VIX closed exactly where it was 5 trading days later
//
const NO_CALL_AT = [0, 7, 8];
const TIE_AT = 11;
const VIX_THIRTY = vixRecordOf(weekdaysFrom(30, '2027-01-04').map((day, at) => {
    const called = (close, right, baseline) => (NO_CALL_AT.includes(at) ? ['', close, '', ''] : ['up', close, right, baseline]);

    return [
        day,
        '17.00',
        at === TIE_AT ? ['up', '17.00', '', ''] : called('17.50', at % 3 ? 1 : 0, at % 2),
        at < 15 ? called('18.00', at % 4 ? 1 : 0, at % 5 ? 1 : 0) : NOT_OVER,
    ];
}));

//
// trees-vix's calls as the issue gives them, and what the pages get from them: tonight's,
// one with its 5-day result alone, and one with both
//
const VIX_CALLS_HEADER = 'day,close,ends_on_5d,call_5d,chance_5d,close_5d,right_5d,ends_on_20d,call_20d,chance_20d,close_20d,right_20d';
const VIX_CALLS = [
    VIX_CALLS_HEADER,
    '2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,',
    '2027-04-30,15.90,2027-05-07,down,0.472,16.20,false,2027-05-28,up,0.551,,',
    '2027-04-09,17.42,2027-04-16,down,0.398,16.80,true,2027-05-07,down,0.412,16.20,true',
].join('\n');
const VIX_CALLS_READ = [
    {
        day: '2027-05-07',
        close: 16.2,
        ends_on_5d: '2027-05-14',
        call_5d: 'up',
        chance_5d: 0.534,
        close_5d: null,
        right_5d: null,
        ends_on_20d: '2027-06-07',
        call_20d: 'down',
        chance_20d: 0.439,
        close_20d: null,
        right_20d: null,
    },
    {
        day: '2027-04-30',
        close: 15.9,
        ends_on_5d: '2027-05-07',
        call_5d: 'down',
        chance_5d: 0.472,
        close_5d: 16.2,
        right_5d: false,
        ends_on_20d: '2027-05-28',
        call_20d: 'up',
        chance_20d: 0.551,
        close_20d: null,
        right_20d: null,
    },
    {
        day: '2027-04-09',
        close: 17.42,
        ends_on_5d: '2027-04-16',
        call_5d: 'down',
        chance_5d: 0.398,
        close_5d: 16.8,
        right_5d: true,
        ends_on_20d: '2027-05-07',
        call_20d: 'down',
        chance_20d: 0.412,
        close_20d: 16.2,
        right_20d: true,
    },
];

//
// the columns of a track record's row that a VIX model's alone has
//
const VIX_COLUMNS = ['close', 'call_5d', 'close_5d', 'call_20d', 'close_20d'];

describe('the VIX models, from format 22 on (#398)', () => {
    describe('in the listing', () => {
        //
        // a format 22 listing of `models`, with the task of VIX moves before format
        // 16's, and trees after the other types
        //
        const twentyTwo = (models) => run({
            kind: 'list',
            report: {
                format_version: 22,
                average_days: 20,
                types: [...REFINER_TYPES, TREES_TYPE],
                categories: MODEL_CATEGORIES,
                ...listingOf(models, [VIX_TASK, ...SIXTEEN_TASKS]),
            },
        });
        const unscored = { days: 0, score: null, baseline: null };
        const first = { since: '2027-01-04', went_live_on: '2027-01-05', kind: 'first', fine_tune: null };
        const trainedOn = { training: 9020, stopping: null, first: '1990-12-03', last: '2026-12-24' };

        it.each([
            [
                'trees-vix\'s before its first result: no score of its own, nor on either hold',
                { name: TREES_VIX, nights: 0 }, { ...first, days: trainedOn }, 1, null, null, unscored, unscored,
            ],
            [
                'trees-vix\'s once nights have a 5-day result: its share right on that hold beside the baseline\'s, a baseline right on none of them 0, not none',
                { name: TREES_VIX, nights: 2 }, { ...first, days: trainedOn }, 1, 0.5, 0,
                { days: 2, score: rightOf(0.5), baseline: rightOf(0) },
                unscored,
            ],
            [
                'formula-vix\'s once nights have a 5-day result and none has a call: its nights counted, and its share right and the baseline\'s none, never 0',
                { name: FORMULA_VIX, nights: 12 }, { ...first, days: null }, 1, null, null,
                { days: 12, score: rightOf(null), baseline: rightOf(null) },
                unscored,
            ],
            [
                'mlp-vix\'s once both holds have results: its shares on each hold beside the baseline\'s, its own the 5-day hold\'s',
                { name: MLP_VIX, nights: 81 },
                { since: '2027-05-03', went_live_on: '2027-05-04', kind: 'monthly', days: { ...trainedOn, training: 9100, last: '2027-04-26' }, fine_tune: null }, 5, 0.5926, 0.5802,
                { days: 81, score: rightOf(0.5926), baseline: rightOf(0.5802) },
                { days: 67, score: rightOf(0.597), baseline: rightOf(0.5821) },
            ],
            [
                'formula-vix\'s once both holds have results, as the issue gives it',
                { name: FORMULA_VIX, nights: 81 }, { ...first, days: null }, 1, 0.6667, 0.5556,
                { days: 81, score: rightOf(0.6667), baseline: rightOf(0.5556) },
                { days: 67, score: rightOf(0.7143), baseline: rightOf(0.5714) },
            ],
        ])('reads %s', (name, chosen, live, attempts, score, baseline, five, twenty) => {
            const answer = twentyTwo([vixEntry(chosen)]);

            expect(answer.format_version).toBe(22);
            expect(answer.tasks).toEqual([VIX_TASK]);
            expect(answer.models).toEqual([{
                name: chosen.name,
                task: 'vix-moves',
                type: { [TREES_VIX]: 'trees', [MLP_VIX]: 'mlp', [FORMULA_VIX]: 'formula' }[chosen.name],
                category: 'finance',
                description: vixEntry(chosen).description,
                started: '2027-01-04',
                retired: null,
                scored_days: chosen.nights,
                average_days: 20,
                live: live,
                attempts: { total: attempts, went_live: attempts },
                score: chosen.nights ? rightOf(score) : null,
                baseline: chosen.nights ? rightOf(baseline) : null,
                holds: { '5d': five, '20d': twenty },
                down: null,
                behind: [],
            }]);
        });

        it('keeps the three in the listing\'s order, and names their types, boosted trees last', () => {
            const answer = twentyTwo(VIX_MODELS.map((name) => vixEntry({ name: name })));

            expect(answer.models.map((model) => [model.name, model.type])).toEqual([['trees-vix', 'trees'], ['mlp-vix', 'mlp'], ['formula-vix', 'formula']]);
            expect(answer.types).toEqual([...REFINER_TYPES, { id: 'trees', name: 'Boosted trees' }]);
        });

        it('reads its holds in its 5 and 20 days alone, in that order, and every other task\'s models with the holds they had', () => {
            const held = { days: 5, score: null, baseline: null };
            const all = { combined: held, '1d': held, '3d': held, '20d': held, '5d': held, '30d': held, '2w': held, '1m': held, '3m': held, '5m': held, '30m': held };
            const models = twentyTwo([
                { ...vixEntry(), holds: all },
                entry({ name: 'tables-gnn', task: 'next-day-move', holds: all }),
                entry({ name: 'tables-options', task: 'option-picks', holds: all }),
                pairsEntry({ holds: all }),
                refinerEntry({ holds: all }),
                { ...chipEntry(), holds: all },
                weatherEntry({ holds: all }),
                entry({ name: 'tables-housing', task: 'home-values', holds: all }),
                entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: all }),
            ]).models;

            expect(models.map((model) => [model.name, Object.keys(model.holds)])).toEqual([
                [TREES_VIX, ['5d', '20d']],
                ['tables-gnn', ['1d', '5d', '20d', 'combined']],
                ['tables-options', ['1d', '5d', '20d', 'combined']],
                ['tables-pairs', ['20d', '30d']],
                [MLP, ['20d']],
                [CHIP_MODEL, ['3d', '5d', '20d']],
                ['linear-flood-alerts', ['2w']],
                ['tables-housing', ['1m', '3m']],
                ['tables-minutes', ['5m', '30m']],
            ]);
            expect(twentyTwo([{ ...vixEntry(), holds: { '1d': held, '3d': held, combined: held } }]).models[0]).not.toHaveProperty('holds');
        });

        it('reads a stock, a pairs, a refiner, a weather and the chip equipment model beside it exactly as a listing without it does', () => {
            const held = { days: 30, score: { loss: 1.6 }, baseline: { loss: 1.66 } };
            const others = [
                entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', holds: { '1d': held, '5d': held, '20d': held, combined: held } }),
                pairsEntry(),
                refinerEntry(),
                weatherEntry(),
                chipEntry({ format: 21 }),
            ];
            const read = twentyTwo([...others, ...VIX_MODELS.map((name) => vixEntry({ name: name }))]).models;

            expect(read).toHaveLength(8);
            expect(read.slice(0, 5)).toEqual(sixteen(others).models);
            expect(read[2]).toEqual(MLP_READ);
        });
    });

    describe('its summary, the summary kind', () => {
        const summaryOf = (report) => run({ kind: 'summary', name: FORMULA_VIX, report: report }).summary;

        //
        // what it reads with `averages`, or `check`, in place of the summary's own
        //
        const averagesOf = (averages) => summaryOf({ ...VIX_SUMMARY, averages: averages }).averages;
        const checkOf = (check) => summaryOf({ ...VIX_SUMMARY, check: check }).check;

        it('reads the issue\'s, as the pages draw it: each hold\'s nights, how many of them had a call, its share right beside the baseline\'s, its test on past years, and its trend', () => {
            expect(run({ kind: 'summary', name: FORMULA_VIX, report: VIX_SUMMARY })).toEqual({ kind: 'summary', name: FORMULA_VIX, summary: VIX_SUMMARY_READ });
        });

        it('reads it before its first result: new, of no nights and no calls on either hold, each share null, never 0, its test on past years there already, and no trend', () => {
            VIX_MODELS.forEach((name) => {
                const report = vixSummaryReport({ name: name, nights: 0 });
                const none = { days: 0, call_nights: 0, score: null, baseline: null };

                expect(summaryOf(report)).toEqual({
                    status: 'new',
                    average_days: null,
                    averages: { days: 0, holds: { '5d': none, '20d': none } },
                    check: report.check,
                    trend: [],
                });
            });
        });

        it('reads it with nights scored and none with a call: the nights counted, none of them with a call, and no share, the model\'s or the baseline\'s, on the hold or in its trend', () => {
            const { averages, trend } = summaryOf(vixSummaryReport({ name: FORMULA_VIX, nights: 12 }));

            expect(averages).toEqual({
                days: 12,
                holds: {
                    '5d': { days: 12, call_nights: 0, score: null, baseline: null },
                    '20d': { days: 0, call_nights: 0, score: null, baseline: null },
                },
            });
            expect(trend).toHaveLength(12);
            trend.forEach(({ day, ...shares }) => expect(new Set(Object.values(shares))).toEqual(new Set([null])));
        });

        it('reads it with a 5-day result alone: that hold\'s share right, one of 0 as 0, and nothing on the 20-day hold yet, its trend\'s included', () => {
            const { averages, trend } = summaryOf(vixSummaryReport({ name: MLP_VIX, nights: 2 }));

            expect(averages.holds).toEqual({
                '5d': { days: 2, call_nights: 2, score: { acc_up: 0 }, baseline: { acc_up: 0 } },
                '20d': { days: 0, call_nights: 0, score: null, baseline: null },
            });
            expect(trend).toHaveLength(2);
            trend.forEach((point) => expect(point).toMatchObject({ acc_up: 0, acc_up_5d: 0, acc_up_20d: null, baseline_acc_up_20d: null }));
        });

        it('is told by its task, before its picks, and leaves a weather, a refiner and the chip equipment model\'s summaries as they were', () => {
            expect(summaryOf({ ...VIX_SUMMARY, task: ' vix-moves ', picks: [{ id: 'KLAC', name: 'KLA' }] })).toEqual(VIX_SUMMARY_READ);

            ['weather-alerts', 'next-day-move', undefined, null, 22].forEach((task) => expect(summaryOf({ ...VIX_SUMMARY, task: task })).not.toHaveProperty('check'));
            expect(run({ kind: 'summary', report: SUMMARY }).summary).toEqual(SUMMARY_READ);
            expect(refinerSummaryOf(REFINER_SUMMARY)).toEqual(REFINER_SUMMARY_READ);
            expect(refinerSummaryOf(SUMMARY_17).averages.model).toEqual(SCORES_17);

            const chip = run({ kind: 'summary', report: SUMMARY_21 }).summary;

            expect([chip.picks, Object.keys(chip.averages.holds), chip.check.holds['20d']]).toEqual([FOUR_STOCKS, ['3d', '5d', '20d'], CHECK_20D]);
        });

        it('keeps a number of nights to average where it gives one, which no summary of it does yet', () => {
            expect(summaryOf({ ...VIX_SUMMARY, status: ' new ', average_days: 20 })).toMatchObject({ status: 'new', average_days: 20 });
            expect(summaryOf({ ...VIX_SUMMARY, status: 7, average_days: '20' })).toMatchObject({ status: null, average_days: null });
        });

        it.each([
            [81, 81],
            [0, 0],
            [5.5, null],
            [-1, null],
            ['81', null],
            [Infinity, null],
            [null, null],
            [undefined, null],
        ])('reads a count of %p, of nights, of those with a call or of years, as %p', (count, read) => {
            const averages = averagesOf({ ...VIX_SUMMARY.averages, days: count, holds: { ...VIX_SUMMARY.averages.holds, '20d': { days: count, call_nights: count } } });
            const hold = { ...VIX_SUMMARY.check.holds['5d'], nights: count, years_ahead: count, years_behind: count, shared: { nights: count, acc_up: 0.6, baseline_acc_up: 0.5 } };
            const past = checkOf({ holds: { '5d': hold } }).holds['5d'];

            expect(averages.days).toBe(read);
            expect(averages.holds['20d']).toMatchObject({ days: read, call_nights: read, score: { acc_up: 0.7143 } });
            expect(averages.holds['5d']).toEqual(VIX_SUMMARY_READ.averages.holds['5d']);
            expect(past).toEqual({ ...hold, nights: read, years_ahead: read, years_behind: read, shared: { nights: read, acc_up: 0.6, baseline_acc_up: 0.5 } });
        });

        it.each([
            [{ acc_up_5d: 0.6667, acc_up_20d: 0.7143 }, { acc_up: 0.6667 }, { acc_up: 0.7143 }],
            [{ acc_up_5d: 0, acc_up_20d: 1 }, { acc_up: 0 }, { acc_up: 1 }],
            [{ acc_up_5d: 0.6667, acc_up_20d: null }, { acc_up: 0.6667 }, null],
            [{ acc_up_20d: 0.7143 }, null, { acc_up: 0.7143 }],
            [{ acc_up_5d: '0.6667', acc_up_20d: Infinity }, null, null],
            [{ acc_up: 0.6667, loss: 1.6 }, null, null],
            [{}, null, null],
            [null, null, null],
            [[0.6667], null, null],
            ['0.6667', null, null],
        ])('reads averages of %p as %p over 5 days and %p over 20, the model\'s and the baseline\'s alike', (given, five, twenty) => {
            [['model', 'score'], ['baseline', 'baseline']].forEach(([set, field]) => {
                const { holds } = averagesOf({ ...VIX_SUMMARY.averages, [set]: given });

                expect([holds['5d'][field], holds['20d'][field]]).toEqual([five, twenty]);
            });
        });

        it.each([
            ['gives no averages', undefined],
            ['gives them as null', null],
            ['gives them as text', 'none'],
            ['gives none of its holds', { holds: {} }],
            ['gives its holds as null', { holds: null }],
            ['gives its holds as a list', { holds: [81, 67] }],
            ['gives each hold as something other than an object', { holds: { '5d': 81, '20d': null } }],
        ])('has both its holds, with nothing known of either, for one that %s', (name, averages) => {
            const nothing = { days: null, call_nights: null, score: null, baseline: null };

            expect(averagesOf(averages)).toEqual({ days: null, holds: { '5d': nothing, '20d': nothing } });
        });

        it('reads one with nothing but its task as nothing known, rather than failing', () => {
            const nothing = { days: null, call_nights: null, score: null, baseline: null };

            expect(summaryOf({ task: 'vix-moves' })).toEqual({
                status: null, average_days: null, averages: { days: null, holds: { '5d': nothing, '20d': nothing } }, check: null, trend: [],
            });
        });

        describe('its test on past years, its check', () => {
            it('reads its days, and on each hold its nights with a call, the share right beside the baseline\'s, the years ahead and behind, each year, and the nights all three made a call on', () => {
                VIX_MODELS.forEach((name) => {
                    const { check } = vixSummaryReport({ name: name });
                    const read = checkOf(check);

                    expect(read).toEqual(check);
                    expect([read.first, read.last, Object.keys(read.holds)]).toEqual(['1996-01-02', '2026-12-29', ['5d', '20d']]);
                });

                const { '5d': five } = checkOf(vixSummaryReport({ name: TREES_VIX }).check).holds;

                expect(five).toMatchObject({ nights: 7776, acc_up: 0.604038, baseline_acc_up: 0.582047, years_ahead: 25, years_behind: 6 });
                expect(five.shared).toEqual({ nights: 899, acc_up: 0.674082, baseline_acc_up: 0.63515 });
            });

            it.each([
                ['gives none', undefined],
                ['gives it as null', null],
                ['gives it as text', 'none'],
                ['gives it as a list', [899]],
            ])('is none for a summary that %s, and the rest reads as it did', (name, check) => {
                const report = { ...VIX_SUMMARY };

                if (check === undefined) {
                    delete report.check;
                } else {
                    report.check = check;
                }

                expect(summaryOf(report)).toEqual({ ...VIX_SUMMARY_READ, check: null });
            });

            it('has none for a hold it does not give, or gives as something other than an object, and keeps the other', () => {
                const { '5d': five, '20d': twenty } = VIX_SUMMARY.check.holds;

                expect(checkOf({ ...VIX_SUMMARY.check, holds: { '5d': five } }).holds).toEqual({ '5d': five, '20d': null });
                expect(checkOf({ ...VIX_SUMMARY.check, holds: { '5d': null, '20d': twenty, '1d': five } }).holds).toEqual({ '5d': null, '20d': twenty });
                expect(checkOf({ ...VIX_SUMMARY.check, holds: { '5d': 899, '20d': [twenty] } }).holds).toEqual({ '5d': null, '20d': null });
                [undefined, null, 'both'].forEach((holds) => expect(checkOf({ ...VIX_SUMMARY.check, holds: holds }).holds).toEqual({ '5d': null, '20d': null }));
            });

            it('reads each number it does not give, or that is not one, as none, never 0, a 0 as 0, and nights all three made a call on that it does not give as none', () => {
                const nothing = { nights: null, acc_up: null, baseline_acc_up: null };
                const zeros = { nights: 0, acc_up: 0, baseline_acc_up: 0 };
                const odd = { nights: 2.5, acc_up: '0.68', baseline_acc_up: Infinity };

                expect(checkOf({ holds: { '5d': {}, '20d': { ...odd, years_ahead: '11', years_behind: -1, years: 'none', shared: odd } } })).toEqual({
                    first: null,
                    last: null,
                    holds: {
                        '5d': { ...nothing, years_ahead: null, years_behind: null, years: [], shared: null },
                        '20d': { ...nothing, years_ahead: null, years_behind: null, years: [], shared: nothing },
                    },
                });
                expect(checkOf({ first: '1996-13-01', last: ' 2026-12-29 ', holds: { '5d': { ...zeros, years_ahead: 0, years_behind: 0, years: [], shared: zeros } } })).toEqual({
                    first: null,
                    last: '2026-12-29',
                    holds: { '5d': { ...zeros, years_ahead: 0, years_behind: 0, years: [], shared: zeros }, '20d': null },
                });
                [null, 'none', [899]].forEach((shared) => {
                    expect(checkOf({ holds: { '5d': { ...VIX_SUMMARY.check.holds['5d'], shared: shared } } }).holds['5d'].shared).toBeNull();
                });
            });

            it('reads its years oldest first, whatever order they come in, one without a call as 0 nights with no shares, passes over one that names no year, and keeps the later of a year given twice', () => {
                const years = [
                    { year: 2026, nights: 28, acc_up: 0.642857, baseline_acc_up: 0.75 },
                    { year: 2008, nights: 0, acc_up: null, baseline_acc_up: null },
                    { year: '2009', nights: 12, acc_up: 0.5, baseline_acc_up: 0.5 },
                    { nights: 12, acc_up: 0.5 },
                    { year: 2020, nights: 40, acc_up: 0.6 },
                    null,
                    2021,
                    { year: 1996, nights: 31, acc_up: 0.7, baseline_acc_up: '0.6' },
                    { year: 2020, nights: 41, acc_up: 0.609756, baseline_acc_up: 0.658537 },
                ];

                expect(checkOf({ holds: { '20d': { ...VIX_SUMMARY.check.holds['20d'], years: years } } }).holds['20d'].years).toEqual([
                    { year: 1996, nights: 31, acc_up: 0.7, baseline_acc_up: null },
                    { year: 2008, nights: 0, acc_up: null, baseline_acc_up: null },
                    { year: 2020, nights: 41, acc_up: 0.609756, baseline_acc_up: 0.658537 },
                    { year: 2026, nights: 28, acc_up: 0.642857, baseline_acc_up: 0.75 },
                ]);
            });
        });

        it('reads its trend oldest first, passing over an entry with no day on the calendar or that is not an object, keeping the later entry of a day given twice, and a share that is not a number as none', () => {
            const [newest] = VIX_SUMMARY.trend;
            const older = { day: '2027-04-09', score: { acc_up: 0.7143, acc_up_5d: 0.7143, acc_up_20d: 0.7143 }, baseline: { acc_up: 0.5714, acc_up_5d: 0.5714, acc_up_20d: 0.5714 } };
            const trend = [
                newest,
                { day: older.day, score: { acc_up: 0.5 }, baseline: {} },
                { ...older, day: '2027-13-01' },
                { score: older.score, baseline: older.baseline },
                null,
                '2027-04-28',
                { day: '2027-05-03', score: { acc_up: '0.6667', acc_up_5d: Infinity }, baseline: [0.5556] },
                older,
            ];

            expect(summaryOf({ ...VIX_SUMMARY, trend: trend }).trend).toEqual([
                { day: '2027-04-09', acc_up: 0.7143, acc_up_5d: 0.7143, acc_up_20d: 0.7143, baseline_acc_up: 0.5714, baseline_acc_up_5d: 0.5714, baseline_acc_up_20d: 0.5714 },
                VIX_SUMMARY_READ.trend[0],
                { day: '2027-05-03', acc_up: null, acc_up_5d: null, acc_up_20d: null, baseline_acc_up: null, baseline_acc_up_5d: null, baseline_acc_up_20d: null },
            ]);
            [undefined, null, 'none', { '2027-04-30': 0.6667 }].forEach((given) => expect(summaryOf({ ...VIX_SUMMARY, trend: given }).trend).toEqual([]));
        });
    });

    describe('in the track record', () => {
        const recordOf = (report, averageDays = 20) => run({ kind: 'track-record', name: TREES_VIX, average_days: averageDays, report: report }).rows;
        const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

        //
        // how many nights a row's average takes in on each hold
        //
        const countsOf = (counts) => [counts.acc_up_5d, counts.acc_up_20d];

        it('reads the issue\'s night that is over on both holds: where the VIX closed that night and at each hold\'s end, which way it called, and whether it and the baseline were right', () => {
            const [row] = recordOf(TREES_RECORD);

            expect(row).toEqual({
                day: '2027-04-09',
                version: '20270401_trees-vix',
                close: 17.42,
                call_5d: 'down',
                close_5d: 16.8,
                call_20d: 'down',
                close_20d: 16.2,
                score: rightOn(1, 1),
                baseline: rightOn(0, 1),
                down_days: null,
                down_in_a_row: null,
                down_hold: null,
                average: rightOn(1, 1),
                average_counts: nightsIn(1, 1),
                baseline_average: rightOn(0, 1),
                baseline_average_counts: nightsIn(1, 1),
            });
        });

        it('reads the issue\'s other nights: one the VIX closed exactly where it was, one with no 20-day result yet, and formula-vix\'s without a call', () => {
            const [, same, newest] = recordOf(TREES_RECORD);
            const [noCall, called] = recordOf(FORMULA_RECORD);

            expect(same).toMatchObject({ day: '2027-04-29', close: 16.05, call_5d: 'up', close_5d: 16.05, call_20d: null, close_20d: null, score: rightOn(), baseline: rightOn() });
            expect(newest).toMatchObject({ day: '2027-04-30', close: 15.9, call_5d: 'down', close_5d: 16.2, call_20d: null, close_20d: null, score: rightOn(0), baseline: rightOn(1) });
            expect(noCall).toMatchObject({ day: '2027-04-09', close: 17.42, call_5d: null, close_5d: 16.8, call_20d: null, close_20d: 16.2, score: rightOn(), baseline: rightOn() });
            expect(called).toMatchObject({ day: '2027-04-30', close: 15.9, call_5d: 'up', close_5d: 16.2, call_20d: null, close_20d: null, score: rightOn(1), baseline: rightOn(1) });
        });

        //
        // the issue's table of how to read a hold's columns: the call, where the VIX
        // closed at the hold's end, whether the call was right and whether the baseline
        // was
        //
        const TABLE = [
            ['not in yet', ['', '', '', ''], [null, null, null, null]],
            ['no call', ['', '16.80', '', ''], [null, 16.8, null, null]],
            ['the VIX closed exactly where it was', ['up', '17.42', '', ''], ['up', 17.42, null, null]],
            ['right', ['down', '16.80', '1', '0'], ['down', 16.8, 1, 0]],
            ['wrong', ['up', '16.80', '0', '1'], ['up', 16.8, 0, 1]],
        ];

        it.each(TABLE)('reads each row of the issue\'s table on the 5-day hold, and averages only a right or a wrong: %s', (name, cells, [call, close, right, baseline]) => {
            const [row] = recordOf(vixRecordOf([['2027-04-09', '17.42', cells]]));
            const counted = right === null ? 0 : 1;

            expect(row).toMatchObject({ close: 17.42, call_5d: call, close_5d: close, call_20d: null, close_20d: null });
            expect([row.score, row.baseline]).toEqual([rightOn(right), rightOn(baseline)]);
            expect([row.average, row.baseline_average]).toEqual([rightOn(right), rightOn(baseline)]);
            expect([row.average_counts, row.baseline_average_counts]).toEqual([nightsIn(counted, 0), nightsIn(counted, 0)]);
        });

        it.each(TABLE)('reads each row of the issue\'s table on the 20-day hold, and averages only a right or a wrong: %s', (name, cells, [call, close, right, baseline]) => {
            const [row] = recordOf(vixRecordOf([['2027-04-09', '17.42', ['down', '16.80', '1', '1'], cells]]));
            const counted = right === null ? 0 : 1;

            expect(row).toMatchObject({ close: 17.42, call_5d: 'down', close_5d: 16.8, call_20d: call, close_20d: close });
            expect([row.score, row.baseline]).toEqual([rightOn(1, right), rightOn(1, baseline)]);
            expect([row.average, row.baseline_average]).toEqual([rightOn(1, right), rightOn(1, baseline)]);
            expect([row.average_counts, row.baseline_average_counts]).toEqual([nightsIn(1, counted), nightsIn(1, counted)]);
        });

        it('averages every scored night so far on each hold, not the newest 20, the model\'s and the baseline\'s over the same nights', () => {
            const rows = recordOf(VIX_THIRTY);

            expect(rows).toHaveLength(30);
            rows.forEach((row, at) => {
                const upTo = rows.slice(0, at + 1);

                ['acc_up_5d', 'acc_up_20d'].forEach((score) => {
                    [['score', 'average'], ['baseline', 'baseline_average']].forEach(([set, average]) => {
                        const shares = upTo.map((night) => night[set][score]).filter((share) => share !== null);

                        expect(row[`${average}_counts`][score]).toBe(shares.length);

                        if (shares.length) {
                            expect(row[average][score]).toBeCloseTo(mean(shares), 10);
                        } else {
                            expect(row[average][score]).toBeNull();
                        }
                    });
                });
            });
            expect(countsOf(rows[29].average_counts)).toEqual([26, 12]);
            expect(countsOf(rows[29].baseline_average_counts)).toEqual([26, 12]);
        });

        it('has no average, never 0, before its first call has a result, over no nights', () => {
            const [first, second] = recordOf(VIX_THIRTY);

            expect([first.average, first.baseline_average]).toEqual([rightOn(), rightOn()]);
            expect([first.average_counts, first.baseline_average_counts]).toEqual([nightsIn(0, 0), nightsIn(0, 0)]);
            expect(second.average).toEqual(rightOn(1, 1));
        });

        it('carries its averages over a night without a call, over one the VIX closed exactly where it was, and on a hold over the nights that are not over', () => {
            const rows = recordOf(VIX_THIRTY);
            const carried = (at, scores) => ['average', 'average_counts', 'baseline_average', 'baseline_average_counts'].forEach((field) => {
                scores.forEach((score) => expect(rows[at][field][score]).toBe(rows[at - 1][field][score]));
            });

            [7, 8].forEach((at) => {
                expect(rows[at]).toMatchObject({ call_5d: null, close_5d: 17.5, call_20d: null, close_20d: 18 });
                carried(at, ['acc_up', 'acc_up_5d', 'acc_up_20d']);
            });
            expect(rows[TIE_AT]).toMatchObject({ call_5d: 'up', close: 17, close_5d: 17, call_20d: 'up', close_20d: 18 });
            carried(TIE_AT, ['acc_up', 'acc_up_5d']);
            expect(rows[TIE_AT].average_counts.acc_up_20d).toBe(rows[TIE_AT - 1].average_counts.acc_up_20d + 1);
            rows.slice(15).forEach((row, at) => carried(15 + at, ['acc_up_20d']));
        });

        it('averages its plain column as its 5-day hold\'s, which it repeats, on every night', () => {
            recordOf(VIX_THIRTY).forEach((row) => {
                [row.score, row.baseline, row.average, row.average_counts, row.baseline_average, row.baseline_average_counts].forEach((set) => {
                    expect(set.acc_up).toBe(set.acc_up_5d);
                });
            });
        });

        it.each([1, 3, 60, undefined])('averages every night whatever number the listing gives for a model\'s scored days: %p', (days) => {
            expect(run({ kind: 'track-record', name: TREES_VIX, average_days: days, report: VIX_THIRTY }).rows).toEqual(recordOf(VIX_THIRTY));
        });

        it.each([2, 12, 81].flatMap((nights) => VIX_MODELS.map((name) => [name, nights])))('comes to the listing\'s shares on each hold on its newest night: %s with %p nights scored', (name, nights) => {
            const rows = recordOf(vixTrackCsv({ name: name, nights: nights }));
            const last = rows[rows.length - 1];
            const { holds } = vixEntry({ name: name, nights: nights });
            const { averages } = vixSummaryReport({ name: name, nights: nights });

            Object.keys(holds).forEach((key) => {
                [['score', 'average'], ['baseline', 'baseline_average']].forEach(([set, average]) => {
                    const listed = holds[key][set] && holds[key][set].acc_up;
                    const worked = last[average][`acc_up_${key}`];

                    expect(worked === null ? null : Number(worked.toFixed(4))).toBe(listed);
                });
                expect(last.average_counts[`acc_up_${key}`]).toBe(averages.holds[key].call_nights);
                expect(rows.filter((row) => row[`close_${key}`] !== null && row[`close_${key}`] !== row.close)).toHaveLength(holds[key].days);
            });
        });

        it('has no rows before its first result, where its file is its header alone', () => {
            expect(recordOf(vixTrackCsv({ nights: 0 }))).toEqual([]);
            expect(recordOf(VIX_TRACK_HEADER)).toEqual([]);
        });

        it.each([
            ['up', 'up'],
            ['down', 'down'],
            ['UP', 'up'],
            [' Down ', 'down'],
            ['', null],
            ['none', null],
            ['higher', null],
            ['1', null],
        ])('reads a call of %p as %p, on each hold', (cell, read) => {
            const [row] = recordOf(`day,call_5d,call_20d\n2027-04-30,${cell},${cell}`);

            expect([row.call_5d, row.call_20d]).toEqual([read, read]);
        });

        it.each([
            ['16.20', 16.2],
            ['16', 16],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads where the VIX closed, %p, as %p, that night and at each hold\'s end', (cell, read) => {
            const [row] = recordOf(`day,close,call_5d,close_5d,close_20d\n2027-04-30,${cell},up,${cell},${cell}`);

            expect([row.close, row.close_5d, row.close_20d]).toEqual([read, read, read]);
        });

        it.each([
            ['1', 1, 1],
            ['0', 0, 1],
            ['1.0', 1, 1],
            ['', null, 0],
            ['n/a', null, 0],
            ['true', null, 0],
        ])('reads whether a call was right, %p, as %p, and averages it over %p nights', (cell, read, nights) => {
            const [row] = recordOf(`day,call_5d,acc_up_5d,baseline_acc_up_5d\n2027-04-30,up,${cell},${cell}`);

            expect([row.score.acc_up_5d, row.baseline.acc_up_5d, row.average.acc_up_5d]).toEqual([read, read, read]);
            expect([row.average_counts.acc_up_5d, row.baseline_average_counts.acc_up_5d]).toEqual([nights, nights]);
        });

        it('reads a night whose other columns are missing as none of them, and nights out of order oldest first, passing over one not on the calendar and keeping the later row of a night written twice', () => {
            const rows = recordOf('day,call_5d,acc_up\n2027-04-30,down,0\n2027-04-28,up,0\n2027-13-01,up,1\n,up,1\n2027-04-28,down,1');

            expect(rows.map((row) => [row.day, row.call_5d, row.score.acc_up, row.average.acc_up])).toEqual([['2027-04-28', 'down', 1, 1], ['2027-04-30', 'down', 0, 0.5]]);
            rows.forEach((row) => expect(row).toMatchObject({ close: null, close_5d: null, call_20d: null, close_20d: null }));
        });

        it('reads a record that skips a trading day, a night it said nothing for, as the nights it has, and averages over those alone', () => {
            //
            // Tue Jan 26, 2027 has no row
            //
            const rows = recordOf(vixRecordOf([
                ['2027-01-25', '17.00', ['up', '17.50', 1, 1]],
                ['2027-01-27', '17.20', ['down', '17.50', 0, 1]],
                ['2027-01-28', '17.10', ['up', '17.50', 1, 0]],
            ]));

            expect(rows.map((row) => row.day)).toEqual(['2027-01-25', '2027-01-27', '2027-01-28']);
            expect(rows[2].average.acc_up_5d).toBeCloseTo(2 / 3, 10);
            expect(rows[2].baseline_average.acc_up_5d).toBeCloseTo(2 / 3, 10);
            expect(countsOf(rows[2].average_counts)).toEqual([3, 0]);
        });

        it('is told by its call_5d column, so a stock, a pairs, a refiner, a weather and the chip equipment model\'s have none of its columns, and average as they did', () => {
            const header = ['day', 'close', 'close_5d', 'call_20d', 'close_20d', 'acc_up', 'acc_up_5d', 'baseline_acc_up', 'baseline_acc_up_5d'];
            const stock = recordOf(csv(header, weekdaysFrom(25).map((day, at) => [day, 16.2, 16.2, 'up', 16.2, at < 5 ? 0 : 1, at < 5 ? 0 : 1, 1, 1])));
            const pairs = recordOf(PAIRS_RECORD);
            const refiner = recordOf(RECORD_17);
            const weather = recordOf(WEATHER_RECORD, 13);
            const chip = recordOf(CHIP_RECORD_21);

            [stock, pairs, refiner, weather, chip].forEach((rows) => {
                expect(rows.length).toBeGreaterThan(0);
                rows.forEach((row) => VIX_COLUMNS.forEach((column) => expect(row).not.toHaveProperty(column)));
            });
            expect(stock[24].average).toMatchObject({ acc_up: 1, acc_up_5d: 1 });
            expect(stock[24].average_counts).toMatchObject({ acc_up: 20, acc_up_5d: 20 });
            expect(heldCounts(pairs[24])).toEqual({ '20d': 20, '30d': 15 });
            expect(refiner[24].average_counts).toMatchObject({ loss: 20, auc_up: 20, acc_up: 20 });
            expect(chip[0].call).toBe('buy');
        });
    });

    describe('its calls, the vix-picks kind', () => {
        const callsOf = (report) => run({ kind: 'vix-picks', name: TREES_VIX, report: report }).rows;

        it('reads the issue\'s, the newest first: where the VIX closed each night, and on each hold the day it ends, the call, the chance the VIX closes higher, and once it is over where it closed and whether the call was right', () => {
            const answer = run({ kind: 'vix-picks', name: TREES_VIX, report: VIX_CALLS });

            expect(answer).toEqual({ kind: 'vix-picks', name: TREES_VIX, rows: VIX_CALLS_READ });
            answer.rows.forEach((row) => expect(Object.keys(row)).toEqual(VIX_CALLS_HEADER.split(',')));
        });

        it('reads a night without a call with no call, no chance and nothing right or wrong, never false, before its holds are over and after', () => {
            const none = { call_5d: null, chance_5d: null, right_5d: null, call_20d: null, chance_20d: null, right_20d: null };

            expect(callsOf([
                VIX_CALLS_HEADER,
                '2027-05-07,16.20,2027-05-14,,,,,2027-06-07,,,,',
                '2027-04-09,17.42,2027-04-16,,,16.80,,2027-05-07,,,16.20,',
            ].join('\n'))).toEqual([{ ...VIX_CALLS_READ[0], ...none }, { ...VIX_CALLS_READ[2], ...none }]);
        });

        it('reads a call with no chance, as formula-vix\'s have, as that call', () => {
            const [row] = callsOf(`${VIX_CALLS_HEADER}\n2027-04-30,15.90,2027-05-07,up,,16.20,true,2027-05-28,up,,,`);

            expect(row).toEqual({ ...VIX_CALLS_READ[1], call_5d: 'up', chance_5d: null, right_5d: true, chance_20d: null });
        });

        it('has a call the VIX closed exactly where it was on as neither right nor wrong', () => {
            const [row] = callsOf(`${VIX_CALLS_HEADER}\n2027-04-29,16.05,2027-05-06,up,0.521,16.05,,2027-05-27,up,0.548,,`);

            expect(row).toMatchObject({ close: 16.05, call_5d: 'up', close_5d: 16.05, right_5d: null, call_20d: 'up', close_20d: null, right_20d: null });
        });

        it('keeps the newest night first whatever order the file is in, and the later row of a night written twice', () => {
            const [header, ...lines] = VIX_CALLS.split('\n');
            const again = '2027-04-30,15.90,2027-05-07,up,0.501,,,2027-05-28,up,0.551,,';

            expect(callsOf([header, ...lines.slice().reverse()].join('\n'))).toEqual(VIX_CALLS_READ);
            expect(callsOf([header, lines[1], lines[0], lines[2], again].join('\n'))).toEqual([
                VIX_CALLS_READ[0],
                { ...VIX_CALLS_READ[1], call_5d: 'up', chance_5d: 0.501, close_5d: null, right_5d: null },
                VIX_CALLS_READ[2],
            ]);
        });

        it('reads a file with no row for a night it said nothing for, its newest included, as the nights it has', () => {
            const [header, , ...lines] = VIX_CALLS.split('\n');

            expect(callsOf([header, ...lines].join('\n'))).toEqual(VIX_CALLS_READ.slice(1));
        });

        it.each([
            [0, 1, '2027-01-04', 0, 0],
            [2, 7, '2027-01-12', 2, 0],
            [12, 17, '2027-01-27', 12, 0],
            [81, 60, '2027-05-07', 55, 40],
        ])('reads its file with %p nights scored: %p nights, the newest %p\'s first, %p of them over on 5 days and %p on 20', (nights, count, day, five, twenty) => {
            VIX_MODELS.forEach((name) => {
                const rows = callsOf(vixPicksCsv({ name: name, nights: nights }));

                expect(rows).toHaveLength(count);
                expect(rows[0]).toMatchObject({ day: day, close_5d: null, right_5d: null, close_20d: null, right_20d: null });
                expect([rows.filter((row) => row.close_5d !== null).length, rows.filter((row) => row.close_20d !== null).length]).toEqual([five, twenty]);
            });
        });

        it.each([
            ['0.534', 0.534],
            ['1', 1],
            ['0', 0],
            ['', null],
            ['n/a', null],
            ['Infinity', null],
        ])('reads a chance, or where the VIX closed, of %p as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,close,chance_5d,close_5d,chance_20d,close_20d\n2027-05-07,${cell},${cell},${cell},${cell},${cell}`);

            expect([row.close, row.chance_5d, row.close_5d, row.chance_20d, row.close_20d]).toEqual([read, read, read, read, read]);
        });

        it.each([
            ['up', 'up'],
            [' Down ', 'down'],
            ['', null],
            ['flat', null],
        ])('reads a call of %p as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,call_5d,call_20d\n2027-05-07,${cell},${cell}`);

            expect([row.call_5d, row.call_20d]).toEqual([read, read]);
        });

        it.each([
            ['true', true],
            ['True', true],
            ['1', true],
            ['false', false],
            ['FALSE', false],
            ['0', false],
            ['', null],
            ['yes', null],
        ])('reads whether a call was right, %p, as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,right_5d,right_20d\n2027-05-07,${cell},${cell}`);

            expect([row.right_5d, row.right_20d]).toEqual([read, read]);
        });

        it.each([
            ['2027-05-14', '2027-05-14'],
            [' 2027-05-14 ', '2027-05-14'],
            ['', null],
            ['soon', null],
            ['2027-02-30', null],
        ])('reads the day a hold ends, %p, as %p, on each hold', (cell, read) => {
            const [row] = callsOf(`day,ends_on_5d,ends_on_20d\n2027-05-07,${cell},${cell}`);

            expect([row.ends_on_5d, row.ends_on_20d]).toEqual([read, read]);
        });

        it('passes over a row with no night, or one not on the calendar, and reads any cell missing as none', () => {
            const nothing = Object.fromEntries(VIX_CALLS_HEADER.split(',').map((column) => [column, null]));

            expect(callsOf([
                VIX_CALLS_HEADER,
                ',16.20,2027-05-14,up',
                'tonight,16.20,2027-05-14,up',
                '2027-13-01,16.20,2027-05-14,up',
                '2027-05-06,16.05',
                '2027-05-07',
            ].join('\n'))).toEqual([{ ...nothing, day: '2027-05-07' }, { ...nothing, day: '2027-05-06', close: 16.05 }]);
        });

        it.each([
            ['answered with null', null],
            ['not answered at all', undefined],
            ['empty', ''],
            ['a header alone', VIX_CALLS_HEADER],
            ['with no row that names a night', `${VIX_CALLS_HEADER}\n,16.20\nsoon,16.20,2027-05-14`],
            ['not text', { rows: [] }],
            ['a number', 4],
        ])('gives none for a file %s', (name, report) => {
            expect(callsOf(report)).toBeNull();
        });

        it('leaves the chip equipment model\'s calls and a refiner model\'s as they were', () => {
            expect(run({ kind: 'chip-picks', name: CHIP_MODEL, report: CHIP_CALLS_21 }).rows).toEqual(CHIP_CALLS_21_READ);
            expect(run({ kind: 'call-picks', name: MLP, report: CALLS_FILE }).rows[0]).toEqual(VLO_CALL);
        });
    });
});

describe('a report with nothing in it, and one that is not a report', () => {
    it.each(['history', 'track-record'])('%s answered with null, or with no rows, has none yet', (kind) => {
        expect(run({ kind: kind, report: null }).rows).toEqual([]);
        expect(run({ kind: kind }).rows).toEqual([]);
        expect(run({ kind: kind, report: '' }).rows).toEqual([]);
        expect(run({ kind: kind, report: TRACK_HEADER.join(',') }).rows).toEqual([]);
    });

    it.each(['history', 'track-record'])('%s answered with something other than text is not one', (kind) => {
        expect(run({ kind: kind, report: { rows: [] } }).rows).toBeNull();
    });

    it('answers a kind it does not know with no rows', () => {
        expect(run({ kind: 'forecast', report: 'day\n2026-10-12' })).toEqual({ kind: 'forecast', name: null, rows: null });
    });

    it('answers a message that is not an object', () => {
        expect(run('history')).toEqual({ kind: undefined, name: null, rows: null });
    });
});

describe('the worker as the bundle builds it', () => {
    //
    // the file as babel-loader hands it to webpack, under the project's .babelrc,
    // and the exported function's text, as WorkerBuilder takes it, run as a blob
    // runs it: `(${text})()`, with only `self` and `console` in scope
    //
    it('needs nothing from outside its own text', () => {
        expect(() => runBuilt(SOURCE, { kind: 'list', report: listingOf([entry()]) })).not.toThrow();
    });

    it('carries none of the helpers babel writes for a spread, for...of or typeof', () => {
        expect(builtText(SOURCE)).not.toMatch(/_typeof|_toConsumableArray|_createForOfIteratorHelper|_objectSpread|_defineProperty/);
    });

    it('answers as the imported function does', () => {
        const messages = [
            { kind: 'list', report: listingOf([entry(), entry({ name: 'b', task: 'beats' })]) },
            { kind: 'list', report: { format_version: 1, tasks: [], models: [entry()] } },
            { kind: 'list', report: { format_version: '1', models: [] } },
            {
                kind: 'list',
                report: {
                    format_version: 2,
                    tasks: [],
                    models: [entry({
                        down: { since: '2026-10-19', days: 1, in_a_row: 5 },
                        behind: [{ days: 1, in_a_row: 5, limit: 5 }, { days: 20, in_a_row: null, limit: 5 }, { days: 0 }],
                    }), entry({ name: 'b', down: { since: 'soon' } })],
                },
            },
            { kind: 'history', name: 'pt-gnn', report: 'day,kind,went_live,attempt_loss\n2026-10-12,weekly,True,1.6' },
            {
                kind: 'history',
                report: 'day,kind,went_live,started,training_seconds,total_seconds,attempt_loss\n2026-10-14,nightly,false,,,,1.6\n2026-10-15,nightly,true,2026-10-16T07:58:10+00:00,437.2,532.4,1.59',
            },
            { kind: 'track-record', report: csv(TRACK_HEADER, [trackRow('2026-10-12', 1.6), trackRow('2026-10-13', 1.8)]) },
            {
                kind: 'track-record',
                report: csv([...TRACK_HEADER, 'down_days', 'down_in_a_row'], [[...trackRow('2026-10-15', 1.8), '', ''], [...trackRow('2026-10-16', 1.8), 5, 10]]),
            },
            {
                kind: 'track-record',
                report: csv([...TRACK_HEADER, ...PARTS], [[...trackRow('2026-10-15', 1.71), 0.72, 0.7, 0.29], [...trackRow('2026-10-16', 1.7), 0.71, '', 0.29]]),
            },
            { kind: 'history', report: 'day,kind,went_live,attempt_loss,attempt_up_log_loss,live_move_pinball\n2026-10-15,nightly,false,1.6,0.72,0.27' },
            {
                kind: 'history',
                report: [
                    'day,kind,went_live,held_out_days,training_days,started,trained_again,trained_again_seconds,attempt_loss',
                    '2026-10-23,weekly,true,2026-10-20 2026-10-21 2026-10-22,10,2026-10-24T09:49:35+00:00,,,1.67',
                    '2026-10-26,nightly,false,2026-10-21 2026-10-22 2026-10-23,11,,,,1.68',
                    '2026-10-27,nightly,true,2026-10-26 2026-10-22 x 2026-10-23,12,2026-10-28T02:30:00+00:00,true,657.7,1.677',
                ].join('\n'),
            },
            { kind: 'track-record', report: 4 },
            {
                kind: 'list',
                report: {
                    format_version: 3,
                    tasks: [{ id: 'options', name: 'Option picks', description: '', scores: ['loss', 'profit_auc', 'loss'] }, { id: 'x', scores: 'no' }],
                    models: [entry({
                        task: 'options',
                        score: { loss: 0.8, auc_up: null, profit_auc: 0.55, top10_gain: 0.03, top10_wins: 6 },
                        down: { since: '2026-10-19', days: 1, in_a_row: 5, hold: 5 },
                        behind: [{ days: 1, in_a_row: 5, limit: 5, hold: 5 }, { days: 5, in_a_row: 0, limit: 10, hold: null }, { days: 5, in_a_row: 0, limit: 10, hold: 'x' }],
                    })],
                },
            },
            {
                kind: 'track-record',
                report: 'day,loss,loss_1d,loss_5d,top10_gain_20d,baseline_loss_5d\n2026-10-12,0.8,0.8,0.9,,1.1\n2026-10-13,0.7,0.7,,,1.2',
            },
            {
                kind: 'option-picks',
                report: 'day,hold,rank,ticker,contract,call_put,strike\n2026-10-21,5,1,AAPL,AAPL  261120C00230000,Put,230\n2026-10-21,1,1,MSFT,MSFT  261120C00500000,call,500',
            },
            { kind: 'option-picks', report: '' },
            { kind: 'list', report: { format_version: 4, average_days: 30, tasks: [], models: [entry(), entry({ name: 'b', scored_days: 25 })] } },
            { kind: 'list', report: { format_version: 4, average_days: '30', models: [entry()] } },
            {
                kind: 'list',
                report: {
                    format_version: 4,
                    average_days: 20,
                    models: [
                        entry({
                            live: { since: '2026-10-23', kind: 'first', days: { training: 7, stopping: 3, first: '2026-10-05', last: '2026-10-19' } },
                            down: { since: '2026-10-23', reason: 'not_ahead', days: null, in_a_row: null },
                        }),
                        entry({
                            name: 'b',
                            live: { since: '2026-10-23', kind: 'first', days: { training: '7', first: '2026-10-05' } },
                            down: { since: '2026-10-23', reason: 'bored', days: 'x', hold: 'y' },
                        }),
                    ],
                },
            },
            {
                kind: 'track-record',
                average_days: 2,
                report: csv(TRACK_HEADER, [trackRow('2026-10-12', 1.6), trackRow('2026-10-13', 1.8), trackRow('2026-10-14', 1.7)]),
            },
            {
                kind: 'track-record',
                average_days: 2,
                report: [
                    'day,down_days,down_in_a_row,down_hold,loss,loss_1d,loss_5d,up_log_loss_5d,loss_20d,loss_combined,auc_up_combined,baseline_loss_5d,baseline_loss_combined',
                    '2026-10-12,,,,1.6,1.6,1.7,0.7,1.8,1.7,0.55,1.66,1.66',
                    '2026-10-13,,,,1.62,1.62,1.71,0.71,,,,1.66,',
                    '2026-10-14,1,5,5,1.64,1.64,,,,,,,',
                ].join('\n'),
            },
            {
                kind: 'list',
                report: {
                    format_version: 5,
                    average_days: 20,
                    models: [
                        entry({
                            holds: {
                                '1d': { days: 30, score: { loss: 1.6, top10_gain: 0.001 }, baseline: { loss: 1.66 } },
                                '5d': { days: 15, score: { loss: 1.65 }, baseline: 'x' },
                                combined: { days: 0, score: null, baseline: null },
                                '2d': { days: 4 },
                            },
                            down: { since: '2026-11-12', reason: 'track_record', days: null, in_a_row: null, hold: 20 },
                        }),
                        entry({ name: 'b', holds: 'all' }),
                    ],
                },
            },
            {
                kind: 'list',
                report: {
                    format_version: 12,
                    average_days: 20,
                    models: [
                        entry({
                            name: 'tables-housing',
                            task: 'home-values',
                            live: { since: '2026-12-22', kind: 'monthly', days: { training: 120, stopping: 3, first: '2016-04-01', last: '2026-06-01' } },
                            holds: { '1m': { days: 5, score: { loss: 0.0042 }, baseline: { loss: 0.0044 } }, '3m': { days: 3 }, '12m': { days: 0, score: null, baseline: null }, '1d': { days: 9 } },
                        }),
                        entry({ name: 'tables-gnn-rates', rates: RATES }),
                        entry({ name: 'tables-options-rates', task: 'options', rates: { day: '2026-12-04', rates: [{ series: 'prime', level: '7.5' }, { level: 1 }] } }),
                        entry({ name: 'tables-minutes', task: 'next-5-minutes', holds: { '5m': { days: 20 }, '15m': { days: 20 } }, rates: { day: 'soon', rates: [] } }),
                        entry({ name: 'b', holds: { '1d': { days: 30 }, '5m': { days: 20 } } }),
                    ],
                },
            },
            {
                kind: 'track-record',
                name: 'tables-minutes',
                average_days: 2,
                report: [
                    'day,loss,up_log_loss,loss_15m,up_log_loss_15m,loss_30m,baseline_loss,baseline_loss_15m,baseline_loss_30m',
                    '2026-11-13,1.385,0.6919,1.387,0.6939,,1.386,1.387,',
                    '2026-11-12,1.384,0.6909,1.386,0.6929,1.388,1.386,1.387,1.388',
                    '2026-11-16,1.386,0.6929,1.388,0.6949,1.39,1.386,1.387,1.388',
                ].join('\n'),
            },
            { kind: 'track-record', average_days: 20, report: HOUSING_MONTHS },
            { kind: 'history', name: 'tables-housing', report: HOUSING_NIGHTS },
            { kind: 'history', name: 'tables-gnn-rates', report: RATES_NIGHTS },
            {
                kind: 'zip-picks',
                name: 'tables-housing',
                report: [
                    ZIP_PICKS,
                    '2026-12-21,2026-11-01,02140,"The ""Port""","Middlesex County",",",MA,"905120",,0.0042,"",',
                    '2026-12-21,2026-11-01,2139,Cambridge,Middlesex County,,MA,1,0,0,0,0',
                    '2026-12-21,2026-11-01,02141,"Cambridge,Middlesex County,MA,905120',
                ].join('\n'),
            },
            { kind: 'zip-picks', report: ZIP_HEADER },
            {
                kind: 'zip-picks',
                report: `${ZIP_HEADER}\n2026-12-21,2026-11-01,02139,Cambridge 5" Sq,"Middlesex"x, "Boston, MA",MA,905120,0.0031,0.0042,0.0110,0.0350`,
            },
            { kind: 'history', report: 'day,kind,went_live,attempt,attempt_loss,live_loss\n2026-10-26,nightly,false,pt-gnn 5" run,1.6,1.62' },
            { kind: 'option-picks', report: 'day,hold,rank,ticker,contract,call_put,strike,chance\n2026-10-30,1,1,AAPL,AAPL 5" C,C,200,0.61' },
            { kind: 'history', report: 'month,kind,went_live\n2026-13-01,monthly,true\n2026-11-01,monthly,false' },
            { kind: 'history', report: 'day,kind,went_live\n2026-13-01,nightly,true\n2026-02-30,nightly,true\n2026-10-12,weekly,true\n2026-10-13,nightly,false' },
            { kind: 'track-record', report: 'month,loss\n2026-11-01,2\n2026-13-01,9\n2026-10-01,1' },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });
    });

    it('reads format 12 from its text alone: a track record by month, a rates history and a home-values model\'s picks (#350)', () => {
        const [track] = runBuilt(SOURCE, { kind: 'track-record', report: HOUSING_MONTHS });
        const [nights] = runBuilt(SOURCE, { kind: 'history', report: RATES_NIGHTS });
        const [picks] = runBuilt(SOURCE, { kind: 'zip-picks', report: ZIP_PICKS });

        expect(track.rows[4]).toMatchObject({ day: '2027-02-01', month: '2027-02-01', zips: 26418, average_counts: { loss: 5, loss_3m: 3, loss_12m: 0 } });
        expect(track.rows[4].carried_average.loss).toBeCloseTo(0.0044, 10);
        expect(nights.rows.map((row) => [row.version, row.rates, row.no_rates.loss])).toEqual([
            ['20261201_tables-gnn-rates', false, null],
            ['20261202_tables-gnn-rates', false, null],
            ['20261203_tables-gnn-rates', true, 1.6],
            ['20261204_tables-gnn-rates', true, 1.61],
        ]);
        expect(picks.rows.map((row) => row.zip)).toEqual(['00501', '02139', '10001', '79936', '99950']);
        expect(picks.rows[1]).toMatchObject({ metro: 'Boston-Cambridge-Newton, MA-NH', state: 'MA', predicted_12m: 0.035 });
    });

    it('reads format 13 from its text alone, as the imported function does: the types of model, the pairs models\' reports and the night\'s pairs (#365)', () => {
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 13,
                    average_days: 20,
                    types: [...MODEL_TYPES, { id: 'gnn', name: 'Again' }, { id: 'none' }, null],
                    ...listingOf([
                        pairsEntry({ holds: { '20d': { days: 20, score: { loss: 0.6702, top10_right: 7.1 }, baseline: { loss: 0.6931, top10_right: 5 } }, '30d': { days: 0 }, '1d': { days: 9 } } }),
                        entry({ name: 'tables-gnn', task: 'next-day-move', type: ' gnn ', holds: { '1d': { days: 30 }, '30d': { days: 20 } } }),
                        entry({ name: 'b', type: 7 }),
                    ], [PAIRS_TASK]),
                },
            },
            { kind: 'history', name: 'tables-pairs', report: PAIRS_NIGHTS },
            { kind: 'history', report: 'day,kind,went_live\n2026-12-04,Check,true\n2026-12-07,checked,false' },
            { kind: 'track-record', name: 'tables-pairs', average_days: 20, report: PAIRS_RECORD },
            { kind: 'track-record', report: 'day,stocks,all_gain,loss,all_gain_20d,loss_20d\n2026-10-01,503,0.001,1.6,0.004,1.7' },
            { kind: 'pair-picks', name: 'tables-pairs', report: PAIRS_FILE },
            { kind: 'pair-picks', report: PAIR_HEADER },
            { kind: 'pair-picks', report: 4 },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed] = runBuilt(SOURCE, messages[0]);
        const [record] = runBuilt(SOURCE, messages[3]);
        const [pairs] = runBuilt(SOURCE, messages[5]);

        expect(listed.types).toEqual(MODEL_TYPES);
        expect(listed.models.map((model) => [model.type, Object.keys(model.holds || {})])).toEqual([['formula', ['20d', '30d']], ['gnn', ['1d']], [undefined, []]]);
        expect(heldCounts(record.rows[24])).toEqual({ '20d': 20, '30d': 15 });
        expect(pairs.rows.map((row) => row.ticker)).toEqual(['MU', 'DELL', 'AMD', 'AAPL', 'BRK.B', 'ABBV', 'XOM']);
        expect(pairs.rows[0]).toEqual(MU);
    });

    it('reads format 14 from its text alone, as the imported function does: the categories, the weather model\'s summary, its reports and its predictions for each state (#370)', () => {
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 14,
                    average_days: 20,
                    average_weeks: 13,
                    types: MODEL_TYPES,
                    categories: [...MODEL_CATEGORIES, { id: 'weather', name: 'Again' }, { id: 'none' }, null],
                    ...listingOf([
                        weatherEntry({ holds: { '2w': WEATHER_HELD, '1d': { days: 4 } }, noaa: { weeks: 3, loss: 1.036, model_loss: 0.9247 } }),
                        weatherEntry({ name: 'b', holds: { '2w': { days: 0, score: null, baseline: null } } }),
                        entry({ name: 'tables-gnn', task: 'next-day-move', type: 'gnn', category: ' finance ', holds: { '1d': { days: 30 }, '2w': WEATHER_HELD } }),
                        entry({ name: 'c', category: 7 }),
                    ], [WEATHER_TASK]),
                },
            },
            { kind: 'list', report: { format_version: 13, average_weeks: 0, categories: MODEL_CATEGORIES, ...listingOf([weatherEntry({ noaa: 'x' })]) } },
            { kind: 'summary', name: 'linear-flood-alerts', report: SUMMARY },
            {
                kind: 'summary',
                report: {
                    ...SUMMARY,
                    averages: { '2w_days': 4, model: { loss_2w: 0.912, alerts: '280' }, usual: [1.016], noaa: { loss: 1.036 } },
                    trend: [SUMMARY.trend[1], null, { day: '2026-13-07' }, SUMMARY.trend[0], { day: '2026-11-23', score: { loss_2w: 0.93 } }],
                },
            },
            { kind: 'summary', report: { status: 7, average_days: '13', averages: 'none', trend: 'none' } },
            { kind: 'summary', report: 'summary' },
            { kind: 'summary', report: null },
            { kind: 'history', name: 'linear-flood-alerts', report: WEATHER_NIGHTS },
            { kind: 'track-record', name: 'linear-flood-alerts', report: WEATHER_RECORD },
            { kind: 'track-record', name: 'linear-flood-alerts', report: NOAA_RECORD },
            { kind: 'track-record', average_days: 2, report: 'week,alerts,loss,noaa_loss\n2026-11-23,268.5,0.874,\n2026-11-16,312,0.981,1.041\n2026-13-01,300,1,1' },
            { kind: 'state-picks', name: 'linear-flood-alerts', report: STATES_FILE },
            { kind: 'state-picks', report: `${STATE_HEADER}\n2026-12-21,tx,6.12,5.39,12.0\n2026-12-21,T1,1,1,1.0\n2026-12-21,TX,6.1,5.4,12.0` },
            { kind: 'state-picks', report: STATE_HEADER },
            { kind: 'state-picks', report: 4 },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed] = runBuilt(SOURCE, messages[0]);
        const [summarized] = runBuilt(SOURCE, messages[2]);
        const [record] = runBuilt(SOURCE, messages[9]);
        const [states] = runBuilt(SOURCE, messages[11]);
        const [twice] = runBuilt(SOURCE, messages[12]);

        expect(listed.categories).toEqual(MODEL_CATEGORIES);
        expect(listed).not.toHaveProperty('average_weeks');
        expect(listed.models.map((model) => [model.name, model.category, model.average_days, Object.keys(model.holds || {})])).toEqual([
            ['linear-flood-alerts', 'weather', undefined, ['2w']],
            ['b', 'weather', undefined, ['2w']],
            ['tables-gnn', 'finance', 20, ['1d']],
            ['c', undefined, 20, []],
        ]);
        listed.models.forEach((model) => expect(model).not.toHaveProperty('noaa'));
        expect(summarized.summary).toEqual(SUMMARY_READ);
        expect(record.rows.map((row) => [row.week, row.alerts, row.noaa.loss])).toEqual([
            ['2026-11-16', 312, 1.041], ['2026-11-23', 268, null], ['2026-11-30', 290, 1.024], ['2026-12-07', 251, 1.043],
        ]);
        expect(record.rows[3].noaa_average.loss).toBeCloseTo(1.036, 10);
        expect(record.rows[3].last_week_average.loss).toBeCloseTo(1.145, 10);
        expect(states.rows.map((row) => row.state)).toEqual(['AL', 'CO', 'MT', 'OR', 'WA']);
        expect(states.rows[0]).toEqual(AL);
        states.rows.forEach((row) => expect(row).toMatchObject(NO_FORMAT_15));
        expect(twice.rows).toEqual([{ week: '2026-12-21', state: 'TX', usual: 6.1, predicted: 5.4, last_week: 12, ...NO_FORMAT_15 }]);
    });

    it('reads format 15 from its text alone, as the imported function does: NOAA\'s average in the summary, and each state\'s weeks with their alerts and NOAA\'s count and risk (#370)', () => {
        const messages = [
            { kind: 'summary', name: 'linear-flood-alerts', report: { ...SUMMARY, averages: { ...SUMMARY.averages, noaa: NOAA_AVERAGE } } },
            { kind: 'summary', report: { ...SUMMARY, averages: { ...SUMMARY.averages, noaa: { loss_2w: 1.036, weeks: 3, model_loss: 0.9247 } } } },
            { kind: 'summary', report: { ...SUMMARY, averages: { ...SUMMARY.averages, noaa: { loss: 1.036, weeks: 2.5, model_loss: '0.9247' } } } },
            { kind: 'state-picks', name: 'linear-flood-alerts', report: WEEKS_FILE },
            { kind: 'state-picks', report: [FORMAT_15_HEADER, ...WEEKS_FILE.split('\n').slice(1).reverse()].join('\n') },
            {
                kind: 'state-picks',
                report: [
                    FORMAT_15_HEADER,
                    'Monday,TX,6.1,5.4,12.0,,,',
                    '2026-12-21,tx,6.12,5.39,12.0,11.0,5.9, Flooding  POSSIBLE ',
                    '2026-12-21,TX,6.1,5.4,12.0,12,6.0,moderate',
                    '2026-12-14,TX,6.0,5.3,9.0,,,',
                    '2026-12-21,T1,1,1,1.0,1,1.0,none',
                ].join('\n'),
            },
            { kind: 'state-picks', report: FORMAT_15_HEADER },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [summarized] = runBuilt(SOURCE, messages[0]);
        const [unscored] = runBuilt(SOURCE, messages[1]);
        const [unread] = runBuilt(SOURCE, messages[2]);
        const [states] = runBuilt(SOURCE, messages[4]);
        const [odd] = runBuilt(SOURCE, messages[5]);

        expect(summarized.summary).toEqual({ ...SUMMARY_READ, averages: { ...SUMMARY_READ.averages, noaa: { loss: 1.036, weeks: 3, model_loss: 0.9247 } } });
        expect(unscored.summary.averages.noaa).toBeNull();
        expect(unread.summary.averages.noaa).toEqual({ loss: 1.036, weeks: null, model_loss: null });
        expect(states.rows.map((row) => row.week)).toEqual([
            ...Array(3).fill('2027-01-04'), ...Array(3).fill('2026-12-28'), ...Array(3).fill('2026-12-21'), ...Array(3).fill('2026-12-14'),
        ]);
        expect(states.rows.filter((row) => row.state === 'AL')).toEqual(AL_WEEKS);
        expect(odd.rows.map((row) => [row.week, row.state, row.alerts, row.noaa, row.noaa_risk])).toEqual([
            ['2026-12-21', 'TX', 12, 6, null],
            ['2026-12-14', 'TX', null, null, null],
            [null, 'TX', null, null, null],
        ]);
    });

    it('reads format 16 from its text alone, as the imported function does: the refiner models in the listing, their summary, history and track record, and their calls (#376)', () => {
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 16,
                    average_days: 20,
                    types: REFINER_TYPES,
                    categories: MODEL_CATEGORIES,
                    ...listingOf([
                        refinerEntry(),
                        refinerEntry({
                            name: GNN,
                            type: 'gnn',
                            live: refinerLive({ days: ['2027-04-30', 'soon', '2026-13-01', ' 2026-05-04 '], loss: '0.6874', baseline_loss: 0.6921, reason: 7 }),
                            holds: { '20d': { days: 105, score: { acc_up: 0.6 }, baseline: { acc_up: '0.65' } }, '1d': { days: 9 } },
                        }),
                        refinerEntry({ name: 'c', live: refinerLive(null), score: null, holds: { combined: { days: 3 } } }),
                        entry({ name: 'tables-gnn', task: 'next-day-move', live: { since: '2026-12-17', kind: 'nightly', held_out: STOCK_HELD_OUT } }),
                        weatherEntry(),
                    ], SIXTEEN_TASKS),
                },
            },
            { kind: 'list', report: { format_version: 15, ...listingOf([refinerEntry(), weatherEntry()], SIXTEEN_TASKS) } },
            { kind: 'summary', name: MLP, report: REFINER_SUMMARY },
            {
                kind: 'summary',
                report: {
                    ...REFINER_SUMMARY,
                    picks: [{ id: ' VLO ' }, null, { id: 'VLO', name: 'Again' }, { name: 'No id' }],
                    averages: { '20d_days': 18, model: { acc_up: '0.675' }, baseline: { acc_up: 0 }, picks: { VLO: { nights: 2.5, right: '0.5', windows: 0 }, refiners5: 'none' } },
                    trend: [REFINER_SUMMARY.trend[2], null, { day: '2027-13-01' }, REFINER_SUMMARY.trend[0], { day: '2027-05-19', score: 0.6 }],
                },
            },
            { kind: 'summary', report: { picks: [] } },
            { kind: 'summary', report: { ...SUMMARY, picks: 'VLO' } },
            { kind: 'history', name: MLP, report: REFINER_NIGHTS },
            { kind: 'history', report: 'day,kind,went_live,reason,fitting_days,stopping_days\n2027-06-01,MONTHLY,True,monthly_refit,4612.0,\n2027-05-03,monthly,true,refit,many,250' },
            { kind: 'track-record', name: MLP, average_days: 20, report: REFINER_RECORD },
            { kind: 'track-record', name: GNN, report: csv(REFINER_TRACK, [GNN_NIGHT, ['2027-05-24', ...GNN_NIGHT.slice(1, 5), '', ...GNN_NIGHT.slice(6)]]) },
            { kind: 'track-record', report: 'day,picks,acc_up,refiners5_chance,refiners5_went_up,VLO_chance_none,_chance\n2027-05-21,two,0.5,0.5288,True,0.5655,0.5' },
            { kind: 'call-picks', name: MLP, report: CALLS_FILE },
            { kind: 'call-picks', report: `${CALLS_HEADER}\n2027-05-21,VLO,Valero,soon,2027-06-23,0.5612,,UP,Down,n/a,True,0\n,refiners5\n2027-06-23,refiners5,Five refiners` },
            { kind: 'call-picks', report: CALLS_HEADER },
            { kind: 'call-picks', report: 4 },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed] = runBuilt(SOURCE, messages[0]);
        const [summarized] = runBuilt(SOURCE, messages[2]);
        const [nights] = runBuilt(SOURCE, messages[6]);
        const [record] = runBuilt(SOURCE, messages[8]);
        const [calls] = runBuilt(SOURCE, messages[11]);

        expect(listed.models[0]).toEqual(MLP_READ);
        expect(listed.models.map((model) => [model.name, model.live.held_out && model.live.held_out.days, Object.keys(model.holds || {})])).toEqual([
            [MLP, REFINER_HELD_READ.days, ['20d']],
            [GNN, ['2026-05-04', '2027-04-30'], ['20d']],
            ['c', undefined, []],
            ['tables-gnn', undefined, []],
            ['linear-flood-alerts', undefined, ['2w']],
        ]);
        expect(summarized.summary).toEqual(REFINER_SUMMARY_READ);
        expect(nights.rows.map((row) => [row.reason, row.fitting_count, row.stopping_count, row.charge])).toEqual([
            ['monthly_refit', 4512, 250, null],
            ['monthly_refit', 4592, 250, '2026-12-22'],
            ['monthly_refit', 4612, 250, '2027-05-04'],
        ]);
        expect(record.rows[24].average.acc_up).toBeCloseTo(0.75, 10);
        expect(Object.keys(record.rows[24].by_pick)).toEqual(['VLO', 'refiners5']);
        expect(calls.rows).toEqual([VLO_CALL, { ...VLO_CALL, pick: 'refiners5', name: 'Five refiners', chance: 0.4712, chance_none: 0.493, call: 'down', lean: 'down' }, ...run(messages[11]).rows.slice(2)]);
        expect(calls.rows[3]).toEqual(REFINERS5_SCORED);
    });

    it('reads format 17 from its text alone, as the imported function does: a refiner model\'s loss and up/down AUC in the listing, its summary, history and track record (#376)', () => {
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 17,
                    average_days: 20,
                    types: REFINER_TYPES,
                    categories: MODEL_CATEGORIES,
                    ...listingOf([
                        refinerEntry({ live: refinerLive(HELD_OUT_17), score: SCORES_17, baseline: BASELINE_17, holds: { '20d': { days: 105, score: SCORES_17, baseline: BASELINE_17 } } }),
                    ], [REFINERS_TASK_17]),
                },
            },
            { kind: 'summary', name: MLP, report: SUMMARY_17 },
            {
                kind: 'summary',
                report: {
                    ...SUMMARY_17,
                    averages: { model: { loss: '0.6577', auc_up: 0.5357 }, baseline: { auc_up: null, acc_up: Infinity } },
                    trend: [{ day: '2027-05-21', score: { auc_up: 0.5357, loss: '0.66' }, baseline: null }, null],
                },
            },
            { kind: 'history', name: MLP, report: NIGHTS_17 },
            { kind: 'track-record', name: MLP, average_days: 20, report: RECORD_17 },
            { kind: 'track-record', name: MLP, average_days: 3, report: RECORD_17 },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed] = runBuilt(SOURCE, messages[0]);
        const [summarized] = runBuilt(SOURCE, messages[1]);
        const [odd] = runBuilt(SOURCE, messages[2]);
        const [record] = runBuilt(SOURCE, messages[4]);

        expect(listed.tasks[0].scores).toEqual(['loss', 'auc_up', 'acc_up']);
        expect(listed.models[0].live.held_out).toEqual({ ...REFINER_HELD_READ, replaced_loss: 0.6862 });
        expect(listed.models[0].holds['20d'].score).toMatchObject(SCORES_17);
        expect(summarized.summary.averages.model).toEqual(SCORES_17);
        expect(summarized.summary.trend[2]).toEqual({ day: '2027-05-21', loss: 0.6577, auc_up: 0.5357, acc_up: 0.675, baseline_loss: 0.6784, baseline_auc_up: 0.4313, baseline_acc_up: 0.65 });
        expect([odd.summary.averages.model, odd.summary.averages.baseline]).toEqual([{ loss: null, auc_up: 0.5357, acc_up: null }, null]);
        expect(odd.summary.trend).toEqual([{ ...upPoint('2027-05-21', null, null), auc_up: 0.5357 }]);
        expect([record.rows[24].average.auc_up, record.rows[24].baseline_average.auc_up]).toEqual([0.74, 0.57]);
        expect(record.rows.map((row) => row.average_counts.auc_up).slice(0, 4)).toEqual([0, 0, 3, 4]);
        expect(record.rows[24].average.loss).toBeCloseTo(0.65, 10);
    });

    it('reads format 19 from its text alone, as the imported function does: the date each live version went live (#384)', () => {
        const [listed] = runBuilt(SOURCE, WENT_LIVE);

        expect(listed).toEqual(run(WENT_LIVE));
        expect(listed.models.map((model) => [model.name, model.live.since, model.live.went_live_on])).toEqual([
            ['pt-options', '2026-12-24', '2026-12-27'],
            ['linear-flood-alerts', '2026-12-21', '2026-12-22'],
            [MLP, '2026-12-11', '2026-12-18'],
        ]);
    });

    it('reads format 20 from its text alone, as the imported function does: the chip equipment model in the listing, its summary, its track record and its calls (#393)', () => {
        const moments = [0, 2, 12, 87];
        const scored = chipSummaryReport();
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 20,
                    average_days: 20,
                    types: REFINER_TYPES,
                    categories: MODEL_CATEGORIES,
                    ...listingOf([
                        ...moments.map((nights) => ({ ...chipEntry({ nights: nights }), name: `after ${nights}` })),
                        entry({ name: 'tables-gnn', task: 'next-day-move', holds: { '3d': { days: 5 }, '5d': { days: 5 } } }),
                        refinerEntry(),
                    ], [CHIP_TASK, ...SIXTEEN_TASKS]),
                },
            },
            ...moments.map((nights) => ({ kind: 'summary', name: CHIP_MODEL, report: chipSummaryReport({ nights: nights }) })),
            { kind: 'summary', report: { task: 'chip-moves' } },
            {
                kind: 'summary',
                report: {
                    ...scored,
                    picks: 'KLAC',
                    averages: { days: 2.5, model: { call_gain_3d: 0, call_wins_5d: '1' }, holds: { '3d': { days: 87, picks: { KLAC: null, TER: { gain: 0.1 } } }, '5d': 4 } },
                    check: { first: 'soon', copies: 1000, holds: { '5d': { years: [{ year: 2026, trades: 15 }, null, { year: 2016 }, { trades: 1 }] } } },
                    trend: [scored.trend[1], null, scored.trend[0], { day: '2027-13-01' }],
                },
            },
            ...moments.map((nights) => ({ kind: 'track-record', name: CHIP_MODEL, average_days: 20, report: chipTrackCsv({ nights: nights }) })),
            { kind: 'track-record', name: CHIP_MODEL, average_days: 3, report: CHIP_THIRTY },
            { kind: 'track-record', report: 'day,call,stocks,baseline_call_gain\n2027-04-19,Buy,4.0,0.018\n2027-04-20,sell,x,' },
            ...moments.map((nights) => ({ kind: 'chip-picks', name: CHIP_MODEL, report: chipPicksCsv({ nights: nights }) })),
            { kind: 'chip-picks', report: `${CHIP_CALLS_HEADER}\n2027-05-06,soon\n,2027-05-10\n2027-05-07,2027-05-10,2027-05-13,2027-05-17,BUY,,,,,n/a,True` },
            { kind: 'chip-picks', report: CHIP_CALLS_HEADER },
            { kind: 'chip-picks', report: 4 },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed] = runBuilt(SOURCE, messages[0]);
        const [summarized] = runBuilt(SOURCE, messages[4]);
        const [record] = runBuilt(SOURCE, messages[10]);
        const [calls] = runBuilt(SOURCE, { kind: 'chip-picks', name: CHIP_MODEL, report: CHIP_CALLS });

        expect(listed.models.map((model) => [model.name, Object.keys(model.holds), model.score && model.score.call_gain])).toEqual([
            ['after 0', ['3d', '5d'], null],
            ['after 2', ['3d', '5d'], null],
            ['after 12', ['3d', '5d'], null],
            ['after 87', ['3d', '5d'], 0.0098],
            ['tables-gnn', ['5d'], undefined],
            [MLP, ['20d'], undefined],
        ]);
        expect(summarized.summary.averages.holds['5d'].score).toEqual({ call_gain: 0.0135, call_wins: 0.6111 });
        expect(summarized.summary.check.holds['3d'].years[0].year).toBe(2016);
        expect(record.rows).toHaveLength(87);
        expect(record.rows[86]).toMatchObject({ stocks_5d: null, baseline_average_counts: { call_gain_3d: 87, call_gain_5d: 85 }, average_counts: { call_gain_5d: 18 } });
        expect(calls.rows).toEqual(CHIP_CALLS_READ);
    });

    it('reads format 21 from its text alone, as the imported function does: the chip equipment model\'s 20-day hold in the listing, its summary, its track record and its calls, and what the call options made (#395)', () => {
        const moments = [0, 12, 27, 87];
        const { '20d': hold } = SUMMARY_21.averages.holds;
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 21,
                    average_days: 20,
                    types: REFINER_TYPES,
                    categories: MODEL_CATEGORIES,
                    ...listingOf([
                        ...moments.map((nights) => ({ ...chipEntry({ nights: nights, format: 21 }), name: `after ${nights}` })),
                        refinerEntry(),
                    ], [CHIP_TASK_21, ...SIXTEEN_TASKS]),
                },
            },
            { kind: 'summary', name: CHIP_MODEL, report: SUMMARY_21 },
            { kind: 'track-record', name: CHIP_MODEL, average_days: 20, report: CHIP_RECORD_21 },
            { kind: 'chip-picks', name: CHIP_MODEL, report: CHIP_CALLS_21 },
            ...moments.map((nights) => ({ kind: 'summary', name: CHIP_MODEL, report: chipSummaryReport({ nights: nights, format: 21 }) })),
            {
                kind: 'summary',
                report: {
                    ...SUMMARY_21,
                    averages: { holds: { '20d': { ...hold, options: { days: 2.5, score: { call_gain: -1 }, baseline: [0.1], picks: { KLAC: null, TER: { gain: '0.1' } } } } } },
                    check: { holds: { '20d': 4 } },
                },
            },
            { kind: 'summary', report: { ...SUMMARY_21, averages: { holds: { '20d': { options: [CALL_OPTIONS] } } }, check: null } },
            ...moments.map((nights) => ({ kind: 'track-record', name: CHIP_MODEL, average_days: 20, report: chipTrackCsv({ nights: nights, format: 21 }) })),
            { kind: 'track-record', name: CHIP_MODEL, average_days: 3, report: CHIP_THIRTY_21 },
            ...moments.map((nights) => ({ kind: 'chip-picks', name: CHIP_MODEL, report: chipPicksCsv({ nights: nights, format: 21 }) })),
            { kind: 'chip-picks', report: withoutColumns(CHIP_CALLS_21, (column) => column.endsWith('_option_last_ask')) },
            { kind: 'chip-picks', report: withoutColumns(CHIP_CALLS_21, (column) => column.includes('option')) },
            { kind: 'chip-picks', report: `${CHIP_CALLS_HEADER_21}\n2027-05-07,,,,soon,buy` },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed, summarized, record, calls] = messages.slice(0, 4).map((data) => runBuilt(SOURCE, data)[0]);
        const { averages, check, trend } = summarized.summary;

        expect(listed.models.map((model) => [model.name, Object.keys(model.holds), model.holds['20d'].days])).toEqual([
            ['after 0', ['3d', '5d', '20d'], 0],
            ['after 12', ['3d', '5d', '20d'], 0],
            ['after 27', ['3d', '5d', '20d'], 10],
            ['after 87', ['3d', '5d', '20d'], 70],
            [MLP, ['20d'], MLP_READ.holds['20d'].days],
        ]);
        expect(averages.holds['20d']).toEqual({ ...hold, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } });
        expect(check.holds['20d']).toEqual(CHECK_20D);
        expect(trend.map((night) => night.call_gain_20d)).toEqual([0.0331, null, null]);
        expect(record.rows.map((row) => [row.stocks_20d, row.baseline_option_gain_20d, row.average_counts.call_gain_20d, row.baseline_average_counts.call_gain_20d])).toEqual([
            [4, 0.145975, 1, 1], [4, -0.109233, 1, 2], [null, null, 1, 2], [null, null, 1, 2], [null, null, 1, 2],
        ]);
        expect(calls.rows).toEqual(CHIP_CALLS_21_READ);
    });

    it('reads format 22 from its text alone, as the imported function does: the VIX models\' two holds in the listing, their summaries, their track records and their calls (#398)', () => {
        const chosen = [0, 2, 12, 81].flatMap((nights) => VIX_MODELS.map((name) => ({ name: name, nights: nights })));
        const messages = [
            {
                kind: 'list',
                report: {
                    format_version: 22,
                    average_days: 20,
                    types: [...REFINER_TYPES, TREES_TYPE],
                    categories: MODEL_CATEGORIES,
                    ...listingOf([
                        ...chosen.map((each) => ({ ...vixEntry(each), name: `${each.name} after ${each.nights}` })),
                        entry({ name: 'tables-gnn', task: 'next-day-move', holds: { '5d': { days: 5, score: { loss: 1.6 }, baseline: { loss: 1.66 } } } }),
                        refinerEntry(),
                    ], [VIX_TASK, ...SIXTEEN_TASKS]),
                },
            },
            { kind: 'summary', name: FORMULA_VIX, report: VIX_SUMMARY },
            { kind: 'track-record', name: TREES_VIX, average_days: 20, report: TREES_RECORD },
            { kind: 'vix-picks', name: TREES_VIX, report: VIX_CALLS },
            ...chosen.map((each) => ({ kind: 'summary', name: each.name, report: vixSummaryReport(each) })),
            { kind: 'summary', report: { task: 'vix-moves' } },
            {
                kind: 'summary',
                report: {
                    ...VIX_SUMMARY,
                    averages: { days: 2.5, model: [0.6], baseline: { acc_up_5d: '0.5' }, holds: { '5d': 4 } },
                    check: { first: 'soon', holds: { '5d': { nights: -1, years: [{ year: 2026 }, { year: 2025, nights: 1 }, 4], shared: 899 } } },
                    trend: [null, { day: '2027-04-30' }],
                },
            },
            { kind: 'summary', report: { ...VIX_SUMMARY, check: null } },
            ...chosen.map((each) => ({ kind: 'track-record', name: each.name, average_days: 20, report: vixTrackCsv(each) })),
            { kind: 'track-record', name: FORMULA_VIX, average_days: 20, report: FORMULA_RECORD },
            { kind: 'track-record', name: TREES_VIX, average_days: 3, report: VIX_THIRTY },
            ...chosen.map((each) => ({ kind: 'vix-picks', name: each.name, report: vixPicksCsv(each) })),
            { kind: 'vix-picks', report: `${VIX_CALLS_HEADER}\n2027-05-07,n/a,soon,flat,,,yes` },
            { kind: 'vix-picks', report: '' },
            { kind: 'vix-picks', report: null },
        ];

        messages.forEach((data) => {
            expect(runBuilt(SOURCE, data)[0]).toEqual(run(data));
        });

        const [listed, summarized, record, calls] = messages.slice(0, 4).map((data) => runBuilt(SOURCE, data)[0]);

        expect(listed.models.map((model) => [model.name, Object.keys(model.holds), model.holds['20d'] && model.holds['20d'].days])).toEqual([
            ...chosen.map(({ name, nights }) => [`${name} after ${nights}`, ['5d', '20d'], nights === 81 ? 67 : 0]),
            ['tables-gnn', ['5d'], undefined],
            [MLP, ['20d'], MLP_READ.holds['20d'].days],
        ]);
        expect(summarized.summary).toEqual(VIX_SUMMARY_READ);
        expect(record.rows.map((row) => [row.day, row.close, row.call_5d, row.close_5d, row.average.acc_up_5d, row.average_counts.acc_up_5d])).toEqual([
            ['2027-04-09', 17.42, 'down', 16.8, 1, 1], ['2027-04-29', 16.05, 'up', 16.05, 1, 1], ['2027-04-30', 15.9, 'down', 16.2, 0.5, 2],
        ]);
        expect(calls.rows).toEqual(VIX_CALLS_READ);
    });
});

describe('the VIX models\' expected move, from format 23 (#403)', () => {
    const SIZED_HEADER = `${VIX_CALLS_HEADER},size_5d,moved_5d,size_20d,moved_20d`;
    const callsOf = (report) => run({ kind: 'vix-picks', name: TREES_VIX, report: report }).rows;
    const holdsOf = (holds) => run({ kind: 'summary', name: TREES_VIX, report: { ...VIX_SUMMARY, averages: { ...VIX_SUMMARY.averages, holds: holds } } })
        .summary.averages.holds;

    it('keeps each hold\'s expected move, and once it is over how far the VIX moved, beside what it read before', () => {
        const [newest, older] = callsOf([
            SIZED_HEADER,
            '2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,,2.6,,4.1,',
            '2027-04-09,17.42,2027-04-16,down,0.398,16.80,true,2027-05-07,down,0.412,16.20,true,1.8,0.62,3.3,1.22',
        ].join('\n'));

        expect(newest).toEqual({ ...VIX_CALLS_READ[0], size_5d: 2.6, moved_5d: null, size_20d: 4.1, moved_20d: null });
        expect(older).toEqual({ ...VIX_CALLS_READ[2], size_5d: 1.8, moved_5d: 0.62, size_20d: 3.3, moved_20d: 1.22 });
    });

    it('reads an empty cell, text, or a number below 0 as none, and 0 as 0', () => {
        const [row] = callsOf(`${SIZED_HEADER}\n2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,,0,-1,soon,`);

        expect(row).toMatchObject({ size_5d: 0, moved_5d: null, size_20d: null, moved_20d: null });
    });

    it('gives the formula\'s empty cells as none, and a format 22 file no such fields at all', () => {
        const [formula] = callsOf(vixPicksCsv({ name: FORMULA_VIX, sized: true }));
        const [older] = callsOf(VIX_CALLS);

        expect(formula).toMatchObject({ size_5d: null, moved_5d: null, size_20d: null, moved_20d: null });
        ['size_5d', 'moved_5d', 'size_20d', 'moved_20d'].forEach((field) => expect(older).not.toHaveProperty(field));
    });

    it('reads the made-up story\'s, each night\'s move being how far the VIX closed from that night\'s close', () => {
        callsOf(vixPicksCsv({ name: TREES_VIX, sized: true })).forEach((row) => {
            ['5d', '20d'].forEach((hold) => {
                expect(row[`size_${hold}`]).toBeGreaterThan(0);
                expect(row[`moved_${hold}`]).toBe(row[`close_${hold}`] === null
                    ? null
                    : Math.round(Math.abs(row[`close_${hold}`] - row.close) * 100) / 100);
            });
        });
    });

    it('keeps a hold\'s average miss and the usual move\'s, in points', () => {
        const holds = holdsOf({
            '5d': { ...VIX_SUMMARY.averages.holds['5d'], size_miss: 1.2, usual_size_miss: 1.5 },
            '20d': VIX_SUMMARY.averages.holds['20d'],
        });

        expect(holds['5d']).toEqual({ ...VIX_SUMMARY_READ.averages.holds['5d'], size_miss: 1.2, usual_size_miss: 1.5 });
        expect(holds['20d']).toEqual(VIX_SUMMARY_READ.averages.holds['20d']);
    });

    it.each([[0, 0], [-1, null], ['1.2', null], [null, null], [Infinity, null]])('reads a miss of %p as %p', (given, read) => {
        const holds = holdsOf({ '5d': { ...VIX_SUMMARY.averages.holds['5d'], size_miss: given, usual_size_miss: given } });

        expect(holds['5d']).toMatchObject({ size_miss: read, usual_size_miss: read });
    });

    it('reads the made-up story\'s on both holds once a night is over on them, and none for the formula', () => {
        const read = (name, nights) => run({ kind: 'summary', name: name, report: vixSummaryReport({ name: name, nights: nights, sized: true }) })
            .summary.averages.holds;

        expect(read(TREES_VIX, 81)['5d'].size_miss).toBeGreaterThan(0);
        expect(read(TREES_VIX, 81)['20d'].usual_size_miss).toBeGreaterThan(0);
        expect(read(TREES_VIX, 0)['5d']).not.toHaveProperty('size_miss');
        expect(read(FORMULA_VIX, 81)['5d']).not.toHaveProperty('size_miss');
    });
});
