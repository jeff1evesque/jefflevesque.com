/**
 * refiner-fixtures.test.js: what the refiner models' fixtures promise (#376),
 * which the pages' tests stand on.
 *
 * Format 16's listing adds the task of refiner moves, its two models and the
 * type 'mlp', and names the weather task "Alert counts"; its other models are
 * format14ListingOf's. Each refiner model's listing entry, summary, history,
 * track record and calls are the real worker's reading of the api's, at one of
 * two moments. With results, the morning of Thu Jun 24, 2027: 105 scored
 * nights, Mon Dec 21, 2026 to Fri May 21, 2027, each written on its sell day,
 * 21 trading days later, the first on Fri Jan 22; 7 monthly attempts, each gone
 * live, the live one Jun 1's, trained on 4,612 days and validated on the 250
 * trading days to Fri Apr 30; the MLP's 0.675 against always up's 0.65, over
 * both its picks, and the GNN's 0.75 against 0.35, over Valero; each pick's
 * figures over every scored night, the MLP's as the issue gives them; and the
 * newest 60 nights' calls, the newest 21 not in yet. Without, the morning of
 * Tue Dec 22, 2026: the first night's calls, and nothing scored.
 */

import modelReport from '../../../import/worker/model/report.js';
import { marketHoliday } from '../../../import/general/market-calendar.js';
import { tradingDaysAfter } from '../../../import/layout/model/scores.js';
import {
    MLP_TYPE,
    MODEL_CATEGORIES,
    MODEL_TYPES,
    REFINER_MODELS,
    REFINER_TASK,
    WEATHER_TASK,
    callPicksCsv,
    callPicksOf,
    format14ListingOf,
    format16ListingOf,
    format16ListingReport,
    refinerEntry,
    refinerHistoryCsv,
    refinerHistoryOf,
    refinerModelOf,
    refinerSummaryOf,
    refinerSummaryReport,
    refinerTrackCsv,
    refinerTrackOf,
} from '../../../test-support/model-fixtures.js';

//
// what the worker posts for one message, run in this process as
// worker/model-report.test.js runs it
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

//
// a csv's lines, each its cells by column. None of these csvs quotes a cell
//
function linesOf(csv) {
    const [header, ...lines] = csv.split('\n');
    const columns = header.split(',');

    return lines.map((line) => Object.fromEntries(line.split(',').map((cell, at) => [columns[at], cell])));
}

//
// a csv cell's number, or null for an empty one
//
function numberIn(cell) {
    return cell === '' ? null : Number(cell);
}

//
// a csv cell that says yes or no, as 1 or 0, or true or false: true or false,
// or null for an empty one
//
function flagIn(cell) {
    return cell === '' ? null : cell === '1' || cell === 'true';
}

//
// `row` without `keys`
//
function without(row, keys) {
    return Object.fromEntries(Object.entries(row).filter(([key]) => !keys.includes(key)));
}

//
// whether the market opened on a 'YYYY-MM-DD' day, as the site's calendar has
// it: a weekday that isn't a market holiday
//
function opens(day) {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();

    return weekday !== 0 && weekday !== 6 && !marketHoliday(day);
}

const MLP = 'mlp-refinery-floods';
const GNN = 'gnn-refinery-floods';

//
// a set of scores as the worker reads a refiner model's: up/down accuracy
// alone, the rest null
//
function accUp(value) {
    return { loss: null, auc_up: null, auc_beats: null, acc_up: value, up_log_loss: null, beats_log_loss: null, move_pinball: null };
}

//
// a night of a refiner model's trend as the worker reads a format 16
// summary's: the acc_up pair alone, and the rest null
//
function upPoint(day, acc, base) {
    return { day: day, loss: null, auc_up: null, acc_up: acc, baseline_loss: null, baseline_auc_up: null, baseline_acc_up: base };
}

//
// the mean log loss of `calls`, each a pick's call as a track record row's
// by_pick has it, from the chance in `field`: -ln of the chance it gave the
// move the pick made, averaged over the calls (#376)
//
function meanLogLoss(calls, field) {
    return calls.reduce((sum, call) => sum - Math.log(call.went_up ? call[field] : 1 - call[field]), 0) / calls.length;
}

//
// the up/down AUC of `calls` from the chance in `field`, worked out from ranks
// as the Mann-Whitney U is (#376): every call ranked by its chance, lowest 1,
// tied calls sharing the mean of their ranks, and the ranks of the calls whose
// pick went up summed. Null where none went up or none went down
//
function rankAuc(calls, field) {
    const sorted = calls.map((call) => call[field]).sort((a, b) => a - b);
    const rankOf = (value) => (sorted.indexOf(value) + sorted.lastIndexOf(value)) / 2 + 1;
    const rose = calls.filter((call) => call.went_up);
    const fell = calls.length - rose.length;

    if (!rose.length || !fell) {
        return null;
    }

    const ranks = rose.reduce((sum, call) => sum + rankOf(call[field]), 0);

    return (ranks - (rose.length * (rose.length + 1)) / 2) / (rose.length * fell);
}

//
// `value` to 4 places, as the fixtures write format 17's scores
//
function places(value) {
    return Number(value.toFixed(4));
}

//
// the night of each monthly attempt, and the morning each ran, when its
// version took over
//
const NIGHTS = ['2026-12-21', '2027-01-04', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-03', '2027-06-01'];
const MORNINGS = ['2026-12-22', '2027-01-05', '2027-02-02', '2027-03-02', '2027-04-02', '2027-05-04', '2027-06-02'];

//
// mlp-refinery-floods' entry as the issue gives it, its 250 validation days cut
// down to the first and the last
//
const ISSUE_ENTRY = `{"name": "mlp-refinery-floods", "task": "refiner-moves", "type": "mlp", "category": "finance",
 "description": "MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are",
 "started": "2026-12-21", "retired": null, "scored_days": 105, "down": null, "behind": [],
 "live": {"since": "2027-06-01", "version": "20270601_mlp-refinery-floods", "kind": "monthly", "fine_tune": null,
          "days": {"training": 4612, "stopping": 250, "first": "2008-01-02", "last": "2027-04-30"},
          "held_out": {"days": ["2026-05-04", "2027-04-30"], "loss": 0.6874, "replaced_loss": null,
                       "baseline_loss": 0.6921, "reason": "monthly_refit"}},
 "attempts": {"total": 7, "went_live": 7},
 "score": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.675},
 "baseline": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.650},
 "holds": {"20d": {"days": 105, "score": {"acc_up": 0.675}, "baseline": {"acc_up": 0.650}}}}`;

//
// its summary's averages as the issue gives them
//
const ISSUE_AVERAGES = `{"days": 20, "20d_days": 20,
             "model": {"acc_up": 0.675}, "baseline": {"acc_up": 0.650},
             "picks": {"VLO": {"name": "Valero", "nights": 105, "right": 0.571, "always_up": 0.543,
                               "leaned_up_nights": 39, "rose_leaned_up": 0.667, "other_nights": 66,
                               "rose_other": 0.470, "windows": 5},
                       "refiners5": {"name": "Five refiners", "nights": 105, "right": 0.552, "always_up": 0.562,
                                     "leaned_up_nights": 36, "rose_leaned_up": 0.639, "other_nights": 69,
                                     "rose_other": 0.522, "windows": 5}}}`;

//
// the lines of its track record, its history and its calls the issue gives
//
const ISSUE_TRACK_LINE = '2027-05-21,20270503_mlp-refinery-floods,2,0.5,0.5,0.5612,0.5655,-0.0183,0,0,0,0.5288,0.5301,0.0214,1,1,0';
const ISSUE_HISTORY_LINE = '2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6921';
const ISSUE_CALL_LINES = [
    '2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,',
    '2027-06-23,refiners5,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,',
];

//
// the columns of a track record, a history and the calls, as the issue gives
// them
//
const TRACK_HEADER = 'day,version,picks,acc_up,baseline_acc_up,VLO_chance,VLO_chance_none,VLO_return,VLO_went_up,VLO_right,VLO_leaned_up,'
    + 'refiners5_chance,refiners5_chance_none,refiners5_return,refiners5_went_up,refiners5_right,refiners5_leaned_up';
const HISTORY_HEADER = 'day,kind,went_live,reason,attempt,fitting_days,stopping_days,started,training_seconds,total_seconds,attempt_loss,baseline_loss';
const CALLS_HEADER = 'day,pick,name,buy_on,sell_on,chance,chance_none,call,lean,return,went_up,right';

//
// and from format 17 (#376): the track record's loss and up/down AUC before its
// acc_up, the baseline's alike, then each pick's columns as before; and the
// history's live_loss after attempt_loss, and the attempt's two AUCs at its end
//
const TRACK_HEADER_17 = 'day,version,picks,loss,auc_up,acc_up,baseline_loss,baseline_auc_up,baseline_acc_up,'
    + TRACK_HEADER.split(',').slice(5).join(',');
const HISTORY_HEADER_17 = 'day,kind,went_live,reason,attempt,fitting_days,stopping_days,started,training_seconds,total_seconds,'
    + 'attempt_loss,live_loss,baseline_loss,attempt_auc_up,baseline_auc_up';

//
// with format 17, May 21's line of mlp-refinery-floods' track record, and Jun
// 1's of its history
//
const TRACK_LINE_17 = '2027-05-21,20270503_mlp-refinery-floods,2,0.7304,0.5357,0.5,0.7341,0.4313,0.5,0.5612,0.5655,-0.0183,0,0,0,0.5288,0.5301,0.0214,1,1,0';
const HISTORY_LINE_17 = '2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6862,0.6921,0.5437,0.5262';

describe('REFINER_TASK, MLP_TYPE and REFINER_MODELS (#376)', () => {
    it('name the task as the issue does, scored on up/down accuracy alone, the type the site names MLP, and the task\'s two models', () => {
        expect(REFINER_TASK).toEqual({
            id: 'refiner-moves',
            name: 'Refiner moves',
            description: 'Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. Predicted every night from flood alerts where refineries are, and scored once the sell day’s prices are in.',
            scores: ['acc_up'],
        });
        expect(MLP_TYPE).toEqual({ id: 'mlp', name: 'MLP' });
        expect(REFINER_MODELS).toEqual([MLP, GNN]);
    });
});

describe('refinerModelOf and refinerEntry (#376)', () => {
    it('is the real worker\'s reading of the api\'s entry: the MLP, in finance, started Dec 21, 2026, 105 scored nights, live since Tue Jun 1, 2027, a monthly retrain, 7 of 7 attempts, and 0.675 against always up\'s 0.65 on its one hold', () => {
        const model = refinerModelOf();

        expect(model).toEqual({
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
                held_out: { days: model.live.held_out.days, loss: 0.6874, baseline_loss: 0.6921, replaced_loss: null, reason: 'monthly_refit' },
            },
            attempts: { total: 7, went_live: 7 },
            score: accUp(0.675),
            baseline: accUp(0.65),
            down: null,
            behind: [],
            holds: { '20d': { days: 105, score: accUp(0.675), baseline: accUp(0.65) } },
        });
        expect(model).toEqual(run({ kind: 'list', report: format16ListingReport() }).models.find((each) => each.name === MLP));
    });

    it('is the issue\'s entry before the worker reads it, field by field and in its order, but for the whole of its 250 validation days', () => {
        const entry = refinerEntry();
        const days = entry.live.held_out.days;
        const cut = { ...entry, live: { ...entry.live, held_out: { ...entry.live.held_out, days: [days[0], days[days.length - 1]] } } };

        expect(JSON.stringify(cut)).toBe(JSON.stringify(JSON.parse(ISSUE_ENTRY)));
        expect(days).toHaveLength(250);
        expect(refinerEntry(MLP)).toEqual(entry);
    });

    it('validates the live version on the 250 trading days to Fri Apr 30, 2027, from Mon May 4, 2026, one after another on the market\'s calendar, and trained it on the 4,612 before them from Jan 2, 2008: every day whose result was in by the night of Jun 1', () => {
        const { days, held_out: heldOut } = refinerModelOf().live;

        expect(heldOut.days).toHaveLength(250);
        expect([heldOut.days[0], heldOut.days[249]]).toEqual(['2026-05-04', '2027-04-30']);
        heldOut.days.slice(1).forEach((day, at) => expect(day).toBe(tradingDaysAfter(heldOut.days[at], 1)));
        heldOut.days.forEach((day) => expect(opens(day)).toBe(true));
        expect(days).toEqual({ training: 4612, stopping: heldOut.days.length, first: '2008-01-02', last: heldOut.days[249] });
        expect(tradingDaysAfter(days.last, 21)).toBe('2027-06-01');
    });

    it('gives the GNN its own type, description and figures: 0.75 against always up\'s 0.35, over Valero alone, its live version\'s loss 0.6866 against 0.6918, on the same days as the MLP\'s', () => {
        const gnn = refinerModelOf(GNN);
        const mlp = refinerModelOf();
        const others = ['name', 'type', 'description', 'score', 'baseline', 'holds', 'live'];

        expect([gnn.name, gnn.type, gnn.description]).toEqual([
            GNN,
            'gnn',
            'Graph neural network that calls Valero up or down over 20 trading days, from new flood alerts in the refinery counties of all 48 contiguous states, each state joined to the states it borders',
        ]);
        expect([gnn.score, gnn.baseline]).toEqual([accUp(0.75), accUp(0.35)]);
        expect(gnn.holds).toEqual({ '20d': { days: 105, score: accUp(0.75), baseline: accUp(0.35) } });
        expect([gnn.live.held_out.loss, gnn.live.held_out.baseline_loss]).toEqual([0.6866, 0.6918]);
        expect({ ...gnn.live, held_out: without(gnn.live.held_out, ['loss', 'baseline_loss']) })
            .toEqual({ ...mlp.live, held_out: without(mlp.live.held_out, ['loss', 'baseline_loss']) });
        expect(without(gnn, others)).toEqual(without(mlp, others));
        expect(gnn).toEqual(run({ kind: 'list', report: format16ListingReport() }).models.find((each) => each.name === GNN));
    });

    it('is as on the morning of Tue Dec 22, 2026 without results: none scored, live since Dec 21, its first version, 1 of 1 attempts, no score yet, and validated on the 250 trading days to Thu Nov 19, 2026, from Fri Nov 21, 2025, past that year\'s Thanksgiving and Christmas', () => {
        const model = refinerModelOf(MLP, { results: false });
        const { days } = model.live.held_out;

        expect(model).toEqual({
            ...refinerModelOf(),
            scored_days: 0,
            live: {
                since: '2026-12-21',
                went_live_on: null,
                kind: 'first',
                days: { training: 4502, stopping: 250, first: '2008-01-02', last: '2026-11-19' },
                fine_tune: null,
                held_out: { days: days, loss: 0.6871, baseline_loss: 0.6903, replaced_loss: null, reason: 'monthly_refit' },
            },
            attempts: { total: 1, went_live: 1 },
            score: accUp(null),
            baseline: accUp(null),
            holds: { '20d': { days: 0, score: accUp(null), baseline: accUp(null) } },
        });
        expect(days).toHaveLength(250);
        expect([days[0], days[249]]).toEqual(['2025-11-21', '2026-11-19']);
        expect(days.filter((day) => day < '2026-01-01')).toHaveLength(27);
        days.forEach((day) => expect([0, 6]).not.toContain(new Date(`${day}T12:00:00Z`).getUTCDay()));
        days.filter((day) => day >= '2026-01-01').forEach((day) => expect(opens(day)).toBe(true));
        ['2025-11-27', '2025-12-25'].forEach((day) => expect(days).not.toContain(day));
        expect(tradingDaysAfter('2026-11-19', 21)).toBe('2026-12-21');
        expect(refinerModelOf(GNN, { results: false }).live.held_out).toEqual({ days: days, loss: 0.6862, baseline_loss: 0.6907, replaced_loss: null, reason: 'monthly_refit' });
    });

    it('takes overrides in place of any field, and leaves the rest', () => {
        expect(refinerModelOf(GNN, { scored_days: 13, retired: '2027-06-23' })).toEqual({ ...refinerModelOf(GNN), scored_days: 13, retired: '2027-06-23' });
        expect(refinerModelOf(MLP, { results: false, scored_days: 6 })).toEqual({ ...refinerModelOf(MLP, { results: false }), scored_days: 6 });
    });
});

describe('format16ListingOf and format16ListingReport (#376)', () => {
    it('is format 14\'s listing with the type mlp, the task of refiner moves and its two models added, and the weather task named Alert counts', () => {
        const listing = format16ListingOf();

        expect([listing.format_version, listing.average_days]).toEqual([16, 20]);
        expect(listing.types).toEqual(MODEL_TYPES.concat([MLP_TYPE]));
        expect(listing.categories).toEqual(MODEL_CATEGORIES);
        expect(listing.tasks.map((task) => [task.id, task.name])).toEqual([
            ['home-values', 'Home values'],
            ['next-5-minutes', '5-minute moves'],
            ['next-day-move', 'Stock moves'],
            ['option-pairs', 'Option pairs'],
            ['option-picks', 'Option picks'],
            ['refiner-moves', 'Refiner moves'],
            ['weather-alerts', 'Alert counts'],
        ]);
        expect(listing.tasks[5]).toEqual(REFINER_TASK);
        expect(listing.tasks[6]).toEqual({ ...WEATHER_TASK, name: 'Alert counts' });
        expect(listing.models.map((model) => model.name)).toEqual(format14ListingOf().models.map((model) => model.name).concat(REFINER_MODELS));
        expect(listing.models.slice(-2)).toEqual([refinerModelOf(MLP), refinerModelOf(GNN)]);
    });

    it('reads format 14\'s models exactly as format 14 does: the refiner models alone carry their live version\'s validation days, though the api gives the weather model\'s too', () => {
        const models = format16ListingOf().models;

        expect(models.slice(0, -2)).toEqual(format14ListingOf().models);
        models.forEach((model) => expect('held_out' in model.live).toBe(model.task === REFINER_TASK.id));
        expect(format16ListingReport().models.find((model) => model.task === WEATHER_TASK.id).live.held_out).toEqual({
            days: ['2026-11-09', '2026-11-16', '2026-11-23'],
            loss: 0.921,
            replaced_loss: 0.936,
            baseline_loss: 1.017,
            reason: 'ahead_of_baseline',
        });
    });

    it('has the refiner models before their first result without results, and is otherwise the same', () => {
        const listing = format16ListingOf({ results: false });
        const withResults = format16ListingOf();

        expect(listing.models.slice(-2)).toEqual([refinerModelOf(MLP, { results: false }), refinerModelOf(GNN, { results: false })]);
        expect({ ...listing, models: listing.models.slice(0, -2) }).toEqual({ ...withResults, models: withResults.models.slice(0, -2) });
    });

    it('is written as the api writes it: format 16, its types in their order with mlp last, its tasks by id, the refiner models\' entries refinerEntry\'s, and no model with average_days', () => {
        const report = format16ListingReport();

        expect([report.format_version, report.average_days]).toEqual([16, 20]);
        expect(report.types.map((type) => type.id)).toEqual(['gnn', 'rnn', 'linear', 'formula', 'mlp']);
        expect(report.tasks.map((task) => task.id)).toEqual(report.tasks.map((task) => task.id).sort());
        expect(report.models.slice(-2)).toEqual([refinerEntry(MLP), refinerEntry(GNN)]);
        expect(format16ListingReport({ results: false }).models.slice(-2)).toEqual([refinerEntry(MLP, { results: false }), refinerEntry(GNN, { results: false })]);
        report.models.forEach((model) => expect(model).not.toHaveProperty('average_days'));
    });
});

describe('refinerSummaryOf and refinerSummaryReport (#376)', () => {
    it('is the real worker\'s reading of the api\'s summary: live, of 20 nights, both picks, the listing\'s 0.675 against always up\'s 0.65, each pick\'s figures over all 105 nights as the issue gives them, and a trend of the newest 60 nights', () => {
        const summary = refinerSummaryOf();

        expect(without(summary, ['trend'])).toEqual({
            status: 'live',
            average_days: 20,
            picks: [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }],
            averages: {
                days: 20,
                model: { loss: null, auc_up: null, acc_up: 0.675 },
                baseline: { loss: null, auc_up: null, acc_up: 0.65 },
                usual: null,
                last_week: null,
                noaa: null,
                picks: {
                    VLO: { name: 'Valero', nights: 105, right: 0.571, always_up: 0.543, leaned_up_nights: 39, rose_leaned_up: 0.667, other_nights: 66, rose_other: 0.47, windows: 5 },
                    refiners5: { name: 'Five refiners', nights: 105, right: 0.552, always_up: 0.562, leaned_up_nights: 36, rose_leaned_up: 0.639, other_nights: 69, rose_other: 0.522, windows: 5 },
                },
            },
        });
        expect(summary.trend).toHaveLength(60);
        expect([summary.trend[0].day, summary.trend[59]]).toEqual(['2027-02-26', upPoint('2027-05-21', 0.675, 0.65)]);
        expect(summary).toEqual(run({ kind: 'summary', report: refinerSummaryReport(), name: MLP }).summary);
    });

    it('is written as the issue writes one: the listing\'s fields, then its picks, status, average_days, averages -- its nights again as 20d_days, each share to 3 places -- and trend', () => {
        const report = refinerSummaryReport();

        expect(Object.keys(report)).toEqual(Object.keys(refinerEntry()).concat(['picks', 'status', 'average_days', 'averages', 'trend']));
        expect(without(report, ['picks', 'status', 'average_days', 'averages', 'trend'])).toEqual(refinerEntry());
        expect(report.picks).toEqual([{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }]);
        expect(JSON.stringify(report.averages)).toBe(JSON.stringify(JSON.parse(ISSUE_AVERAGES)));
        expect(report.trend[59]).toEqual({ day: '2027-05-21', score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } });
    });

    it('gives the GNN Valero alone: 59.0% called right against 54.3% for always up, 32 nights the floods pushed toward up, 68.8% of them up, and 73 others, 47.9% up -- and its own 0.75 against 0.35', () => {
        const summary = refinerSummaryOf(GNN);

        expect(summary.picks).toEqual([{ id: 'VLO', name: 'Valero' }]);
        expect(summary.averages.picks).toEqual({
            VLO: { name: 'Valero', nights: 105, right: 0.59, always_up: 0.543, leaned_up_nights: 32, rose_leaned_up: 0.688, other_nights: 73, rose_other: 0.479, windows: 5 },
        });
        expect([summary.averages.model, summary.averages.baseline]).toEqual([{ loss: null, auc_up: null, acc_up: 0.75 }, { loss: null, auc_up: null, acc_up: 0.35 }]);
        expect(summary.trend[59]).toEqual(upPoint('2027-05-21', 0.75, 0.35));
        expect(summary).toEqual(run({ kind: 'summary', report: refinerSummaryReport(GNN), name: GNN }).summary);
    });

    it('agrees with the track record: its averages and its trend are the track record\'s 20-night averages as of each night, and each pick\'s figures are its rows\'', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name);
            const { averages, picks, trend } = refinerSummaryOf(name);

            expect(trend.map((entry) => entry.day)).toEqual(rows.slice(-60).map((row) => row.day));
            trend.forEach((entry, at) => {
                expect(entry.acc_up).toBeCloseTo(rows[45 + at].average.acc_up, 10);
                expect(entry.baseline_acc_up).toBeCloseTo(rows[45 + at].baseline_average.acc_up, 10);
            });
            expect(averages.model.acc_up).toBeCloseTo(rows[104].average.acc_up, 10);
            expect(averages.baseline.acc_up).toBeCloseTo(rows[104].baseline_average.acc_up, 10);

            picks.forEach(({ id }) => {
                const calls = rows.map((row) => row.by_pick[id]);
                const leaned = calls.filter((call) => call.leaned_up);
                const other = calls.filter((call) => !call.leaned_up);
                const shareOf = (some, field) => some.filter((call) => call[field]).length / some.length;
                const figures = averages.picks[id];

                expect([figures.nights, figures.leaned_up_nights, figures.other_nights, figures.windows])
                    .toEqual([calls.length, leaned.length, other.length, Math.floor(calls.length / 20)]);
                expect(figures.right).toBeCloseTo(shareOf(calls, 'right'), 3);
                expect(figures.always_up).toBeCloseTo(shareOf(calls, 'went_up'), 3);
                expect(figures.rose_leaned_up).toBeCloseTo(shareOf(leaned, 'went_up'), 3);
                expect(figures.rose_other).toBeCloseTo(shareOf(other, 'went_up'), 3);
            });
        });
    });

    it('agrees with the listing: its averages are the listing\'s scores, its nights the listing\'s scored nights, and New until 20 of them, with results and without', () => {
        REFINER_MODELS.forEach((name) => {
            [true, false].forEach((results) => {
                const model = refinerModelOf(name, { results: results });
                const { averages, status } = refinerSummaryOf(name, { results: results });

                expect(averages.model ? averages.model.acc_up : null).toBe(model.score.acc_up);
                expect(averages.baseline ? averages.baseline.acc_up : null).toBe(model.baseline.acc_up);
                Object.values(averages.picks).forEach((figures) => expect(figures.nights).toBe(model.scored_days));
                expect(averages.days).toBe(Math.min(model.scored_days, model.average_days));
                expect(status).toBe(model.scored_days < model.average_days ? 'new' : 'live');
            });
        });
    });

    it('has nothing scored without results: New, no average, each pick of no night, and no trend, but its picks', () => {
        const none = (name) => ({ name: name, nights: 0, right: null, always_up: null, leaned_up_nights: 0, rose_leaned_up: null, other_nights: 0, rose_other: null, windows: 0 });

        expect(refinerSummaryOf(MLP, { results: false })).toEqual({
            status: 'new',
            average_days: 20,
            picks: [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }],
            averages: { days: 0, model: null, baseline: null, usual: null, last_week: null, noaa: null, picks: { VLO: none('Valero'), refiners5: none('Five refiners') } },
            trend: [],
        });
        expect(refinerSummaryOf(GNN, { results: false }).averages.picks).toEqual({ VLO: none('Valero') });
        expect(refinerSummaryReport(MLP, { results: false }).averages).toMatchObject({ days: 0, '20d_days': 0, model: { acc_up: null }, baseline: { acc_up: null } });
    });
});

describe('refinerTrackOf and refinerTrackCsv (#376)', () => {
    it('holds 105 nights, Mon Dec 21, 2026 to Fri May 21, 2027, one after another on the market\'s calendar, Christmas, New Year\'s Day and the rest passed over', () => {
        const days = refinerTrackOf().map((row) => row.day);

        expect(days).toHaveLength(105);
        expect([days[0], days[104]]).toEqual(['2026-12-21', '2027-05-21']);
        days.slice(1).forEach((day, at) => expect(day).toBe(tradingDaysAfter(days[at], 1)));
        days.forEach((day) => expect(opens(day)).toBe(true));
        ['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26'].forEach((day) => expect(days).not.toContain(day));
        expect(refinerTrackOf(GNN).map((row) => row.day)).toEqual(days);
    });

    it('has each night\'s result once its 20 trading days are over, on its sell day 21 trading days later: Dec 21\'s on Fri Jan 22, and May 21\'s on Wed Jun 23, leaving the 21 nights after it not in yet on Thu Jun 24', () => {
        const days = refinerTrackOf().map((row) => row.day);
        const called = [...new Set(callPicksOf().map((row) => row.day))];

        expect(tradingDaysAfter(days[0], 21)).toBe('2027-01-22');
        expect(tradingDaysAfter(days[104], 21)).toBe('2027-06-23');
        expect(called.filter((day) => day > days[104])).toHaveLength(21);
        called.filter((day) => day > days[104]).forEach((day) => expect(tradingDaysAfter(day, 21) > '2027-06-23').toBe(true));
    });

    it('names the version that made each night\'s calls: the newest monthly attempt made on or before it, May 21\'s May 3\'s', () => {
        const versions = refinerHistoryOf();

        refinerTrackOf().forEach((row) => {
            expect(row.version).toBe(versions.filter((night) => night.day <= row.day).pop().version);
        });
        expect(refinerTrackOf().pop().version).toBe('20270503_mlp-refinery-floods');
        expect(refinerTrackOf(GNN)[0].version).toBe('20261221_gnn-refinery-floods');
    });

    it('writes May 21\'s line as the issue does, under the issue\'s columns', () => {
        const lines = refinerTrackCsv().split('\n');

        expect(lines[0]).toBe(TRACK_HEADER);
        expect(lines[105]).toBe(ISSUE_TRACK_LINE);
        expect(refinerTrackCsv(GNN).split('\n')[0]).toBe(TRACK_HEADER);
    });

    it('calls up where the chance is over 0.5, pushed toward up where it\'s above the copy\'s, right where the call matched the move, with a return above 0 where the pick went up', () => {
        REFINER_MODELS.forEach((name) => {
            refinerTrackOf(name).forEach((row) => {
                Object.values(row.by_pick).forEach((call) => {
                    expect(call.chance).not.toBe(0.5);
                    expect(call.leaned_up).toBe(call.chance > call.chance_none);
                    expect(call.right).toBe((call.chance > 0.5) === call.went_up);
                    expect(call.return > 0).toBe(call.went_up);
                    [call.chance, call.chance_none].forEach((chance) => expect(Number(chance.toFixed(4))).toBe(chance));
                });
            });
        });
    });

    it('scores each night as the share of its picks called right, and that went up, averaged over up to 20 rows: the MLP\'s 0.675 against 0.65 on May 21, over both picks, and the GNN\'s 0.75 against 0.35, over Valero', () => {
        [[MLP, 2, 0.675, 0.65], [GNN, 1, 0.75, 0.35]].forEach(([name, picks, model, baseline]) => {
            const rows = refinerTrackOf(name);
            const last = rows[104];

            rows.forEach((row, at) => {
                const calls = Object.values(row.by_pick);

                expect([row.pick_count, calls.length]).toEqual([picks, picks]);
                expect(row.score.acc_up).toBe(calls.filter((call) => call.right).length / picks);
                expect(row.baseline.acc_up).toBe(calls.filter((call) => call.went_up).length / picks);
                expect(row.average_counts.acc_up).toBe(Math.min(at + 1, 20));
            });
            expect([last.average.acc_up, last.baseline_average.acc_up]).toEqual([model, baseline]);
        });
    });

    it('gives Valero the same move and return whichever model called it, and leaves the GNN\'s refiners5 columns empty, so its rows have none', () => {
        const mlp = refinerTrackOf(MLP);

        refinerTrackOf(GNN).forEach((row, at) => {
            expect(Object.keys(row.by_pick)).toEqual(['VLO']);
            expect([row.by_pick.VLO.went_up, row.by_pick.VLO.return]).toEqual([mlp[at].by_pick.VLO.went_up, mlp[at].by_pick.VLO.return]);
        });
        linesOf(refinerTrackCsv(GNN)).forEach((line) => {
            ['chance', 'chance_none', 'return', 'went_up', 'right', 'leaned_up'].forEach((column) => expect(line[`refiners5_${column}`]).toBe(''));
        });
    });

    it('is the real worker\'s reading of its csv, its averages over the listing\'s 20 rows, and agrees with it line by line', () => {
        REFINER_MODELS.forEach((name) => {
            const csv = refinerTrackCsv(name);
            const rows = refinerTrackOf(name);

            expect(rows).toEqual(run({ kind: 'track-record', report: csv, name: name, average_days: 20 }).rows);
            linesOf(csv).forEach((line, at) => {
                const row = rows[at];

                expect([row.day, row.version, row.pick_count, row.score.acc_up, row.baseline.acc_up])
                    .toEqual([line.day, line.version, Number(line.picks), Number(line.acc_up), Number(line.baseline_acc_up)]);
                Object.keys(row.by_pick).forEach((id) => {
                    expect(row.by_pick[id]).toEqual({
                        chance: numberIn(line[`${id}_chance`]),
                        chance_none: numberIn(line[`${id}_chance_none`]),
                        return: numberIn(line[`${id}_return`]),
                        went_up: flagIn(line[`${id}_went_up`]),
                        right: flagIn(line[`${id}_right`]),
                        leaned_up: flagIn(line[`${id}_leaned_up`]),
                    });
                });
            });
        });
    });

    it('has no rows with no nights, its csv a header alone; has its first nights with fewer; and goes round the 105 nights again after them', () => {
        expect(refinerTrackOf(MLP, 0)).toEqual([]);
        expect(refinerTrackCsv(GNN, 0)).toBe(TRACK_HEADER);
        expect(refinerTrackOf(MLP, 10)).toEqual(refinerTrackOf().slice(0, 10));
        expect(refinerTrackOf(MLP, 10).map((row) => row.average_counts.acc_up)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

        const longer = refinerTrackOf(MLP, 110);

        expect(longer).toHaveLength(110);
        expect(longer[105].day).toBe('2027-05-24');
        longer.slice(105).forEach((row, at) => {
            expect(row.by_pick.VLO.went_up).toBe(longer[at].by_pick.VLO.went_up);
            expect(row.version).toBe('20270503_mlp-refinery-floods');
        });
    });
});

describe('refinerHistoryOf and refinerHistoryCsv (#376)', () => {
    it('holds 7 monthly attempts, the first night and then the first trading day of each month, each gone live as a monthly refit, the first too', () => {
        REFINER_MODELS.forEach((name) => {
            const nights = refinerHistoryOf(name);

            expect(nights.map((night) => [night.day, night.kind, night.went_live, night.reason])).toEqual(NIGHTS.map((day) => [day, 'monthly', true, 'monthly_refit']));
            nights.slice(1).forEach((night) => {
                const month = `${night.day.slice(0, 8)}01`;

                expect(night.day).toBe(opens(month) ? month : tradingDaysAfter(month, 1));
            });
        });
    });

    it('names each for its night, as the track record does, and for the morning after, when it ran -- Jun 1\'s on Wed Jun 2 -- each in charge from then until the next', () => {
        [[MLP, '05:41:12'], [GNN, '05:45:37']].forEach(([name, clock]) => {
            const nights = refinerHistoryOf(name);

            expect(nights.map((night) => night.version)).toEqual(NIGHTS.map((day) => `${day.replace(/-/g, '')}_${name}`));
            expect(nights.map((night) => night.started)).toEqual(MORNINGS.map((day) => `${day}T${clock}+00:00`));
            expect(nights.map((night) => night.tested)).toEqual(MORNINGS);
            expect(nights.map((night) => night.charge)).toEqual([null].concat(MORNINGS.slice(0, -1)));
            nights.forEach((night) => expect([night.from, night.from_tuned]).toEqual([null, false]));
        });
    });

    it('counts its days rather than listing them: 4,502 trained on for Dec 21\'s, up to 4,612 for Jun 1\'s, each validated on 250', () => {
        REFINER_MODELS.forEach((name) => {
            refinerHistoryOf(name).forEach((night, at) => {
                expect([night.fitting_count, night.stopping_count]).toEqual([[4502, 4510, 4529, 4548, 4570, 4592, 4612][at], 250]);
                expect([night.stopping_days, night.held_out_days, night.training_days]).toEqual([[], [], null]);
            });
        });
    });

    it('built the MLP\'s in about 4 minutes, Jun 1\'s in 4 min 09 s, and the GNN\'s in about 11, each scored on its validation days beside its no-floods copy, the MLP\'s of Mar 1 worse than its copy', () => {
        const mlp = refinerHistoryOf(MLP);
        const gnn = refinerHistoryOf(GNN);

        expect(mlp.map((night) => night.total_seconds)).toEqual([232, 227, 245, 238, 251, 242, 249]);
        expect(gnn.map((night) => night.total_seconds)).toEqual([680, 694, 658, 701, 686, 709, 697]);
        mlp.concat(gnn).forEach((night) => expect(night.training_seconds).toBeLessThan(night.total_seconds));
        expect(mlp.map((night) => [night.attempt.loss, night.baseline.loss])).toEqual([
            [0.6871, 0.6903], [0.6884, 0.6899], [0.6866, 0.6912], [0.6902, 0.6897], [0.6879, 0.6908], [0.6858, 0.6894], [0.6874, 0.6921],
        ]);
        expect(gnn.map((night) => [night.attempt.loss, night.baseline.loss])).toEqual([
            [0.6862, 0.6907], [0.689, 0.6904], [0.6871, 0.6915], [0.6895, 0.6901], [0.6868, 0.691], [0.6861, 0.6899], [0.6866, 0.6918],
        ]);
        expect(mlp.filter((night) => night.attempt.loss > night.baseline.loss).map((night) => night.day)).toEqual(['2027-03-01']);
        expect(gnn.filter((night) => night.attempt.loss > night.baseline.loss)).toEqual([]);
        mlp.concat(gnn).forEach((night) => expect(night.live).toEqual(accUp(null)));
    });

    it('agrees with the listing, with results and without: its attempts, all gone live, and its newest the live version, trained on its count of days, its losses held_out\'s', () => {
        REFINER_MODELS.forEach((name) => {
            [[true, 7], [false, 1]].forEach(([results, months]) => {
                const model = refinerModelOf(name, { results: results });
                const nights = refinerHistoryOf(name, months);
                const newest = nights[nights.length - 1];

                expect(model.attempts).toEqual({ total: nights.length, went_live: nights.filter((night) => night.went_live).length });
                expect([model.live.since, model.live.kind]).toEqual([newest.day, months > 1 ? 'monthly' : 'first']);
                expect([model.live.days.training, model.live.days.stopping]).toEqual([newest.fitting_count, newest.stopping_count]);
                expect(model.live.held_out.days).toHaveLength(newest.stopping_count);
                expect([model.live.held_out.loss, model.live.held_out.baseline_loss, model.live.held_out.reason])
                    .toEqual([newest.attempt.loss, newest.baseline.loss, newest.reason]);
                expect(model.started).toBe(nights[0].day);
            });
        });
    });

    it('is the real worker\'s reading of its csv, under the issue\'s columns, and agrees with it line by line, Jun 1\'s line as the issue writes it', () => {
        REFINER_MODELS.forEach((name) => {
            const csv = refinerHistoryCsv(name);
            const nights = refinerHistoryOf(name);

            expect(nights).toEqual(run({ kind: 'history', report: csv, name: name }).rows);
            expect(csv.split('\n')[0]).toBe(HISTORY_HEADER);
            linesOf(csv).forEach((line, at) => {
                expect([nights[at].day, nights[at].kind, String(nights[at].went_live), nights[at].reason, nights[at].version, nights[at].started])
                    .toEqual([line.day, line.kind, line.went_live, line.reason, line.attempt, line.started]);
                expect([nights[at].fitting_count, nights[at].stopping_count]).toEqual([Number(line.fitting_days), Number(line.stopping_days)]);
                expect([nights[at].training_seconds, nights[at].total_seconds, nights[at].attempt.loss, nights[at].baseline.loss])
                    .toEqual([line.training_seconds, line.total_seconds, line.attempt_loss, line.baseline_loss].map(numberIn));
            });
        });
        expect(refinerHistoryCsv().split('\n')[7]).toBe(ISSUE_HISTORY_LINE);
        expect(refinerHistoryOf(MLP, 3)).toEqual(refinerHistoryOf().slice(0, 3));
    });
});

describe('callPicksOf and callPicksCsv (#376)', () => {
    it('holds the newest 60 nights, Tue Mar 30 to Wed Jun 23, 2027, the newest first, each night\'s Valero before its five refiners, and the GNN\'s Valero alone', () => {
        const mlp = callPicksOf();
        const gnn = callPicksOf(GNN);
        const days = [...new Set(mlp.map((row) => row.day))];

        expect(mlp).toHaveLength(120);
        expect(days).toHaveLength(60);
        expect([days[0], days[59]]).toEqual(['2027-06-23', '2027-03-30']);
        days.slice(1).forEach((day, at) => expect(tradingDaysAfter(day, 1)).toBe(days[at]));
        mlp.forEach((row, at) => expect([row.day, row.pick, row.name]).toEqual([days[Math.floor(at / 2)], ...(at % 2 ? ['refiners5', 'Five refiners'] : ['VLO', 'Valero'])]));
        expect(gnn.map((row) => [row.day, row.pick, row.name])).toEqual(days.map((day) => [day, 'VLO', 'Valero']));
    });

    it('buys each on the trading day after its night and sells it 20 trading days after that, on the market\'s calendar', () => {
        REFINER_MODELS.forEach((name) => {
            [true, false].forEach((results) => {
                callPicksOf(name, { results: results }).forEach((row) => {
                    expect([row.buy_on, row.sell_on]).toEqual([tradingDaysAfter(row.day, 1), tradingDaysAfter(row.day, 21)]);
                    expect(tradingDaysAfter(row.buy_on, 20)).toBe(row.sell_on);
                });
            });
        });
    });

    it('writes Jun 23\'s lines as the issue does, under the issue\'s columns, and the GNN\'s Valero up, 58% against 54% without the floods', () => {
        const lines = callPicksCsv().split('\n');

        expect(lines[0]).toBe(CALLS_HEADER);
        expect(lines.slice(1, 3)).toEqual(ISSUE_CALL_LINES);
        expect(callPicksOf().slice(0, 2)).toEqual([
            { day: '2027-06-23', pick: 'VLO', name: 'Valero', buy_on: '2027-06-24', sell_on: '2027-07-23', chance: 0.6123, chance_none: 0.5601, call: 'up', lean: 'up', return: null, went_up: null, right: null },
            { day: '2027-06-23', pick: 'refiners5', name: 'Five refiners', buy_on: '2027-06-24', sell_on: '2027-07-23', chance: 0.4712, chance_none: 0.493, call: 'down', lean: 'down', return: null, went_up: null, right: null },
        ]);
        expect(callPicksCsv(GNN).split('\n')[1]).toBe('2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.5817,0.5402,up,up,,,');
    });

    it('calls up where the chance is over 0.5, and has the floods push it toward up where the chance is above the copy\'s', () => {
        REFINER_MODELS.forEach((name) => {
            callPicksOf(name).forEach((row) => {
                expect(row.call).toBe(row.chance > 0.5 ? 'up' : 'down');
                expect(row.lean).toBe(row.chance > row.chance_none ? 'up' : 'down');
            });
        });
    });

    it('has its oldest 39 nights scored, each as the track record has it, and its newest 21, May 24 on, not in yet', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name);
            const calls = callPicksOf(name);

            calls.forEach((call) => {
                const row = rows.find((each) => each.day === call.day);
                const scored = row ? row.by_pick[call.pick] : null;

                expect([call.chance, call.chance_none]).toEqual(row ? [scored.chance, scored.chance_none] : [call.chance, call.chance_none]);
                expect([call.return, call.went_up, call.right]).toEqual(row ? [scored.return, scored.went_up, scored.right] : [null, null, null]);
                expect(call.lean === 'up').toBe(row ? scored.leaned_up : call.chance > call.chance_none);
            });
            expect([...new Set(calls.filter((call) => call.went_up !== null).map((call) => call.day))]).toHaveLength(39);
            expect(calls.filter((call) => call.went_up === null).map((call) => call.day).pop()).toBe('2027-05-24');
        });
    });

    it('holds Mon Dec 21\'s calls alone without results, bought on Tue Dec 22 and sold on Fri Jan 22, 2027, none scored, at the chances the track record\'s first row has', () => {
        const mlp = callPicksOf(MLP, { results: false });
        const gnn = callPicksOf(GNN, { results: false });

        expect(mlp).toEqual([
            { day: '2026-12-21', pick: 'VLO', name: 'Valero', buy_on: '2026-12-22', sell_on: '2027-01-22', chance: 0.5904, chance_none: 0.5387, call: 'up', lean: 'up', return: null, went_up: null, right: null },
            { day: '2026-12-21', pick: 'refiners5', name: 'Five refiners', buy_on: '2026-12-22', sell_on: '2027-01-22', chance: 0.5216, chance_none: 0.5298, call: 'up', lean: 'down', return: null, went_up: null, right: null },
        ]);
        expect(gnn).toEqual([
            { day: '2026-12-21', pick: 'VLO', name: 'Valero', buy_on: '2026-12-22', sell_on: '2027-01-22', chance: 0.5731, chance_none: 0.5862, call: 'up', lean: 'down', return: null, went_up: null, right: null },
        ]);
        [[MLP, mlp], [GNN, gnn]].forEach(([name, calls]) => {
            const first = refinerTrackOf(name, 1)[0];

            calls.forEach((call) => expect([call.chance, call.chance_none]).toEqual([first.by_pick[call.pick].chance, first.by_pick[call.pick].chance_none]));
        });
    });

    it('is the real worker\'s reading of its csv, with each chance to 4 places and each return to 6, and agrees with it line by line', () => {
        REFINER_MODELS.forEach((name) => {
            [true, false].forEach((results) => {
                const csv = callPicksCsv(name, { results: results });
                const rows = callPicksOf(name, { results: results });

                expect(rows).toEqual(run({ kind: 'call-picks', report: csv, name: name }).rows);
                linesOf(csv).forEach((line, at) => {
                    expect(line.chance).toMatch(/^0\.\d{4}$/);
                    expect(line.chance_none).toMatch(/^0\.\d{4}$/);
                    expect(line.return).toMatch(/^(-?0\.\d{6})?$/);
                    expect(rows[at]).toEqual({
                        day: line.day,
                        pick: line.pick,
                        name: line.name,
                        buy_on: line.buy_on,
                        sell_on: line.sell_on,
                        chance: Number(line.chance),
                        chance_none: Number(line.chance_none),
                        call: line.call,
                        lean: line.lean,
                        return: numberIn(line.return),
                        went_up: flagIn(line.went_up),
                        right: flagIn(line.right),
                    });
                });
            });
        });
    });
});

describe('the refiner fixtures with format 17: loss and up/down AUC (#376)', () => {
    const SEVENTEEN = { format: 17 };

    //
    // a score of a set to 4 places, or null, as the listing gives it, beside
    // the worker's track record row
    //
    const expectClose = (value, expected) => (expected === null ? expect(value).toBeNull() : expect(value).toBeCloseTo(expected, 4));

    it('leave every helper as format 16 has it by default', () => {
        REFINER_MODELS.forEach((name) => {
            expect(refinerEntry(name, { format: 16 })).toEqual(refinerEntry(name));
            expect(refinerModelOf(name, { format: 16 })).toEqual(refinerModelOf(name));
            expect(refinerSummaryReport(name, { format: 16 })).toEqual(refinerSummaryReport(name));
            expect(refinerTrackCsv(name, 105, { format: 16 })).toBe(refinerTrackCsv(name));
            expect(refinerHistoryCsv(name, 7, { format: 16 })).toBe(refinerHistoryCsv(name));
        });
    });

    it('write the track record under format 17\'s columns, loss and auc_up before acc_up, the baseline\'s alike, then each pick\'s, May 21\'s line as the trainer would', () => {
        REFINER_MODELS.forEach((name) => {
            const [header, ...lines] = refinerTrackCsv(name, 105, SEVENTEEN).split('\n');

            expect(header).toBe(TRACK_HEADER_17);
            expect(lines).toHaveLength(105);
        });
        expect(refinerTrackCsv(MLP, 105, SEVENTEEN).split('\n')[105]).toBe(TRACK_LINE_17);
        expect(refinerTrackCsv(GNN, 0, SEVENTEEN)).toBe(TRACK_HEADER_17);
        expect(refinerTrackOf(MLP, 0, SEVENTEEN)).toEqual([]);
    });

    it('score each night\'s loss as the mean log loss of its picks\' chances against whether each went up, and the baseline\'s of their no-floods chances, to 4 places', () => {
        REFINER_MODELS.forEach((name) => {
            refinerTrackOf(name, 105, SEVENTEEN).forEach((row) => {
                const calls = Object.values(row.by_pick);

                expect(row.score.loss).toBeCloseTo(meanLogLoss(calls, 'chance'), 4);
                expect(row.baseline.loss).toBeCloseTo(meanLogLoss(calls, 'chance_none'), 4);
                [row.score.loss, row.baseline.loss].forEach((loss) => expect(places(loss)).toBe(loss));
            });
        });

        const [may21] = refinerTrackOf(MLP, 105, SEVENTEEN).slice(-1);

        expect(may21.score.loss).toBeCloseTo((-Math.log(1 - 0.5612) - Math.log(0.5288)) / 2, 4);
    });

    it('pool each night\'s up/down AUC over the picks of that night and the 19 before it, ties counting half, empty where none went up or none went down: the GNN\'s first 5 nights, and 12 from Mar 16, 2027', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name, 105, SEVENTEEN);

            rows.forEach((row, at) => {
                const calls = rows.slice(Math.max(0, at - 19), at + 1).flatMap((each) => Object.values(each.by_pick));

                expectClose(row.score.auc_up, rankAuc(calls, 'chance'));
                expectClose(row.baseline.auc_up, rankAuc(calls, 'chance_none'));
            });
        });

        const empty = refinerTrackOf(GNN, 105, SEVENTEEN).filter((row) => row.score.auc_up === null).map((row) => row.day);

        expect(empty).toHaveLength(17);
        expect(empty.slice(0, 5)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28']);
        expect([empty[5], empty[16]]).toEqual(['2027-03-16', '2027-04-01']);
        expect(refinerTrackOf(MLP, 105, SEVENTEEN).filter((row) => row.score.auc_up === null)).toEqual([]);
        expect(rankAuc([{ chance: 0.7, went_up: true }, { chance: 0.6, went_up: false }, { chance: 0.55, went_up: true }], 'chance')).toBe(0.5);
    });

    it('are read by the worker with the loss averaged over the 20 rows up to each night, as acc_up is, and each night\'s AUC its own average, never averaged again', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name, 105, SEVENTEEN);

            rows.forEach((row, at) => {
                const recent = rows.slice(Math.max(0, at - 19), at + 1);

                expect(row.average.loss).toBeCloseTo(recent.reduce((sum, each) => sum + each.score.loss, 0) / recent.length, 10);
                expect(row.baseline_average.loss).toBeCloseTo(recent.reduce((sum, each) => sum + each.baseline.loss, 0) / recent.length, 10);
                expect([row.average.auc_up, row.baseline_average.auc_up]).toEqual([row.score.auc_up, row.baseline.auc_up]);
                expect(row.average_counts.auc_up).toBe(row.score.auc_up === null ? 0 : recent.length);
            });
        });
    });

    it('keep format 16\'s nights, versions, calls and acc_up, adding the two scores alone', () => {
        REFINER_MODELS.forEach((name) => {
            const sixteen = refinerTrackOf(name);

            refinerTrackOf(name, 105, SEVENTEEN).forEach((row, at) => {
                const before = sixteen[at];

                expect([row.day, row.version, row.pick_count, row.by_pick, row.score.acc_up, row.baseline.acc_up, row.average.acc_up, row.baseline_average.acc_up])
                    .toEqual([before.day, before.version, before.pick_count, before.by_pick, before.score.acc_up, before.baseline.acc_up, before.average.acc_up, before.baseline_average.acc_up]);
            });
        });
    });

    it('give the listing its newest night\'s scores: its loss averaged over the 20 nights to it, its AUC that night\'s own, each beside its no-floods copy\'s, and acc_up as format 16\'s', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name, 105, SEVENTEEN);
            const latest = rows.slice(-20);
            const calls = latest.flatMap((row) => Object.values(row.by_pick));
            const lossOver = (field) => latest.reduce((sum, row) => sum + meanLogLoss(Object.values(row.by_pick), field), 0) / latest.length;
            const entry = refinerEntry(name, SEVENTEEN);
            const sixteen = refinerEntry(name);

            expect(entry.score.loss).toBeCloseTo(lossOver('chance'), 3);
            expect(entry.baseline.loss).toBeCloseTo(lossOver('chance_none'), 3);
            expect([entry.score.loss, entry.baseline.loss]).toEqual([places(rows[104].average.loss), places(rows[104].baseline_average.loss)]);
            expect(entry.score.auc_up).toBeCloseTo(rankAuc(calls, 'chance'), 4);
            expect(entry.baseline.auc_up).toBeCloseTo(rankAuc(calls, 'chance_none'), 4);
            expect([entry.score.auc_up, entry.baseline.auc_up]).toEqual([rows[104].score.auc_up, rows[104].baseline.auc_up]);
            expect([entry.score.auc_beats, entry.score.acc_up, entry.baseline.acc_up]).toEqual([null, sixteen.score.acc_up, sixteen.baseline.acc_up]);
            expect(entry.holds).toEqual({
                '20d': { days: 105, score: without(entry.score, ['auc_beats']), baseline: without(entry.baseline, ['auc_beats']) },
            });
            expect(without(entry, ['score', 'baseline', 'holds', 'live'])).toEqual(without(sixteen, ['score', 'baseline', 'holds', 'live']));
        });
        expect(refinerEntry(MLP, SEVENTEEN).score).toEqual({ loss: 0.6577, auc_up: 0.5357, auc_beats: null, acc_up: 0.675 });
        expect(refinerEntry(MLP, SEVENTEEN).baseline).toEqual({ loss: 0.6784, auc_up: 0.4313, auc_beats: null, acc_up: 0.65 });
        expect(refinerEntry(GNN, SEVENTEEN).score).toEqual({ loss: 0.6463, auc_up: 0.7253, auc_beats: null, acc_up: 0.75 });
        expect(refinerEntry(GNN, SEVENTEEN).baseline).toEqual({ loss: 0.6799, auc_up: 0.5055, auc_beats: null, acc_up: 0.35 });
    });

    it('give the live version its history\'s newest attempt\'s replaced loss and AUCs, the worker reading the replaced loss alone, and none of them for a first version', () => {
        REFINER_MODELS.forEach((name) => {
            [[true, 7], [false, 1]].forEach(([results, months]) => {
                const options = { results: results, format: 17 };
                const heldOut = refinerEntry(name, options).live.held_out;
                const newest = refinerHistoryOf(name, months, SEVENTEEN).pop();
                const sixteen = refinerModelOf(name, { results: results });

                expect([heldOut.replaced_loss, heldOut.auc_up, heldOut.baseline_auc_up]).toEqual([newest.live.loss, newest.attempt.auc_up, newest.baseline.auc_up]);
                expect(refinerModelOf(name, options).live).toEqual({ ...sixteen.live, held_out: { ...sixteen.live.held_out, replaced_loss: newest.live.loss } });
            });
        });
        expect(refinerModelOf(MLP, SEVENTEEN).live.held_out.replaced_loss).toBe(0.6862);
        expect(refinerModelOf(GNN, SEVENTEEN).live.held_out.replaced_loss).toBe(0.6869);
        expect(refinerModelOf(MLP, { results: false, format: 17 }).live.held_out.replaced_loss).toBeNull();
    });

    it('are read by the worker from format 17\'s listing, its task\'s scores loss first, and take overrides as format 16\'s', () => {
        REFINER_MODELS.forEach((name) => {
            const entry = refinerEntry(name, SEVENTEEN);
            const model = refinerModelOf(name, SEVENTEEN);
            const parts = { up_log_loss: null, beats_log_loss: null, move_pinball: null };

            expect([model.score, model.baseline]).toEqual([{ ...entry.score, ...parts }, { ...entry.baseline, ...parts }]);
            expect(model.holds['20d'].score).toEqual({ ...entry.score, ...parts });
            expect(without(model, ['score', 'baseline', 'holds', 'live'])).toEqual(without(refinerModelOf(name), ['score', 'baseline', 'holds', 'live']));
        });
        expect(refinerModelOf(GNN, { format: 17, scored_days: 13 })).toEqual({ ...refinerModelOf(GNN, SEVENTEEN), scored_days: 13 });
    });

    it('have no score before the first result: each null in the listing, and the summary\'s averages none', () => {
        const none = { loss: null, auc_up: null, acc_up: null };

        REFINER_MODELS.forEach((name) => {
            const options = { results: false, format: 17 };
            const entry = refinerEntry(name, options);

            expect([entry.score, entry.baseline]).toEqual([{ ...none, auc_beats: null }, { ...none, auc_beats: null }]);
            expect(entry.holds).toEqual({ '20d': { days: 0, score: none, baseline: none } });
            expect(refinerSummaryReport(name, options).averages).toMatchObject({ model: none, baseline: none });
            expect(refinerSummaryOf(name, options)).toMatchObject({ status: 'new', averages: { days: 0, model: null, baseline: null }, trend: [] });
        });
    });

    it('give the summary the listing\'s scores, and a trend of the newest 60 nights, each with its scores as of that night, the track record\'s to 4 places', () => {
        REFINER_MODELS.forEach((name) => {
            const rows = refinerTrackOf(name, 105, SEVENTEEN);
            const entry = refinerEntry(name, SEVENTEEN);
            const summary = refinerSummaryOf(name, SEVENTEEN);
            const sixteen = refinerSummaryOf(name);

            expect(summary.averages.model).toEqual(without(entry.score, ['auc_beats']));
            expect(summary.averages.baseline).toEqual(without(entry.baseline, ['auc_beats']));
            expect(summary.trend).toHaveLength(60);
            summary.trend.forEach((point, at) => {
                const row = rows[45 + at];

                expect(point).toEqual({
                    day: row.day,
                    loss: places(row.average.loss),
                    auc_up: row.average.auc_up,
                    acc_up: sixteen.trend[at].acc_up,
                    baseline_loss: places(row.baseline_average.loss),
                    baseline_auc_up: row.baseline_average.auc_up,
                    baseline_acc_up: sixteen.trend[at].baseline_acc_up,
                });
            });
            expect(without(summary, ['averages', 'trend'])).toEqual(without(sixteen, ['averages', 'trend']));
            expect(without(summary.averages, ['model', 'baseline'])).toEqual(without(sixteen.averages, ['model', 'baseline']));
        });
        expect(refinerSummaryReport(MLP, SEVENTEEN).trend[59]).toEqual({
            day: '2027-05-21',
            score: { loss: 0.6577, auc_up: 0.5357, acc_up: 0.675 },
            baseline: { loss: 0.6784, auc_up: 0.4313, acc_up: 0.65 },
        });
        expect(refinerSummaryReport(GNN, SEVENTEEN).trend.filter((entry) => entry.score.auc_up === null).map((entry) => entry.day))
            .toEqual(refinerTrackOf(GNN, 105, SEVENTEEN).slice(45).filter((row) => row.score.auc_up === null).map((row) => row.day));
    });

    it('write the history under format 17\'s columns, live_loss after attempt_loss and the AUCs last, Dec 21\'s empty, and Jun 1\'s line as the trainer would', () => {
        const lines = refinerHistoryCsv(MLP, 7, SEVENTEEN).split('\n');

        expect(lines[0]).toBe(HISTORY_HEADER_17);
        expect(lines[7]).toBe(HISTORY_LINE_17);
        expect(linesOf(lines.join('\n'))[0]).toMatchObject({ live_loss: '', attempt_auc_up: '', baseline_auc_up: '' });
        expect(refinerHistoryOf(MLP, 3, SEVENTEEN)).toEqual(refinerHistoryOf(MLP, 7, SEVENTEEN).slice(0, 3));
    });

    it('read each attempt\'s AUCs and the live version\'s loss beside format 16\'s figures, the AUC above its copy\'s where its loss is below, and beating both on Feb 1, Apr 1 and May 3 -- and for the GNN, Jun 1 too', () => {
        REFINER_MODELS.forEach((name) => {
            const sixteen = refinerHistoryOf(name);
            const nights = refinerHistoryOf(name, 7, SEVENTEEN);

            nights.forEach((night, at) => {
                const was = { ...night, attempt: { ...night.attempt, auc_up: null }, live: { ...night.live, loss: null }, baseline: { ...night.baseline, auc_up: null } };

                expect(was).toEqual(sixteen[at]);
            });
            expect([nights[0].live.loss, nights[0].attempt.auc_up, nights[0].baseline.auc_up]).toEqual([null, null, null]);
            nights.slice(1).forEach((night) => {
                [night.live.loss, night.attempt.auc_up, night.baseline.auc_up].forEach((value) => expect(typeof value).toBe('number'));
                expect(night.attempt.auc_up > night.baseline.auc_up).toBe(night.attempt.loss < night.baseline.loss);
            });
        });

        const beat = (name) => refinerHistoryOf(name, 7, SEVENTEEN)
            .filter((night) => night.live.loss !== null && night.attempt.loss < night.live.loss && night.attempt.loss < night.baseline.loss)
            .map((night) => night.day);

        expect(beat(MLP)).toEqual(['2027-02-01', '2027-04-01', '2027-05-03']);
        expect(beat(GNN)).toEqual(['2027-02-01', '2027-04-01', '2027-05-03', '2027-06-01']);
    });
});
