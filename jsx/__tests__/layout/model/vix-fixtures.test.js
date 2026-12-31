/**
 * vix-fixtures.test.js: what the VIX moves models' fixtures promise (#398), which the
 * pages' tests stand on.
 *
 * From format 22 the listing has the task of VIX moves and its three models: trees-vix
 * and mlp-vix, which say up or down every night, with a chance, and formula-vix, which
 * says up on some nights and makes no call on the others. Each call says whether the
 * VIX will close higher 5 and 20 trading days later than it closed that night. Their
 * listing entries, summaries, histories, track records and calls come as the api
 * answers them and as the real worker reads them, at one of four moments of one
 * made-up story, by how many nights have a 5-day result that counts:
 *
 *     nights    today                20-day    formula-vix's calls with a result
 *     0         Tue Jan 5, 2027      0         none
 *     2         Wed Jan 13, 2027     0         none
 *     12        Thu Jan 28, 2027     0         none
 *     81        Sat May 8, 2027      67        9 on 5 days, 7 on 20
 *
 * The three tell one story: the VIX closed where it closed whichever of them is asked,
 * and on a night two of them made a call, the baseline's is the same for both. At 81
 * every number the issue gives comes out as it gives it, and every average, at every
 * moment, is what the track record's own rows average to.
 */

import modelReport from '../../../import/worker/model/report.js';
import { newestNight, statusOf, tradingDaysAfter } from '../../../import/layout/model/scores.js';
import {
    FORMULA_VIX,
    MLP_TYPE,
    MLP_VIX,
    MODEL_CATEGORIES,
    MODEL_TYPES,
    TREES_TYPE,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    format21ListingOf,
    format21ListingReport,
    format22ListingOf,
    format22ListingReport,
    vixEntry,
    vixHistoryCsv,
    vixModelOf,
    vixPicksCsv,
    vixPicksOf,
    vixSummaryOf,
    vixSummaryReport,
    vixToday,
    vixTrackCsv,
    vixTrackOf,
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
// `rows` by their day
//
function byDay(rows) {
    return Object.fromEntries(rows.map((row) => [row.day, row]));
}

//
// the share of `cells`, each '1' or '0', that are '1', to 4 places as the listing has
// it, or null for none
//
function shareOf(cells) {
    return cells.length ? Number((cells.filter((cell) => cell === '1').length / cells.length).toFixed(4)) : null;
}

//
// whether every object in `value`, a report as json, has its keys in alphabetical
// order, as the api's files have them
//
function inKeyOrder(value) {
    if (value === null || typeof value !== 'object') {
        return true;
    }

    const keys = Object.keys(value);

    return (Array.isArray(value) || keys.join() === keys.slice().sort().join()) && Object.values(value).every(inKeyOrder);
}

//
// the two that make a call every night, and the holds by the names the reports give
// them, with how many trading days each one is
//
const TRAINED = [TREES_VIX, MLP_VIX];
const HOLDS = { '5d': 5, '20d': 20 };
const EACH_HOLD = Object.keys(HOLDS);

//
// the four moments: how many nights have a 5-day result that counts, today in New York,
// the newest night made and how many are made by then, how many rows the track record
// has, how many nights count on each hold, how many of those formula-vix made a call on,
// and what the listing says of them
//
const MOMENTS = [
    { nights: 0, today: '2027-01-05', newest: '2027-01-04', made: 1, rows: 0, days: { '5d': 0, '20d': 0 }, calls: { '5d': 0, '20d': 0 }, status: 'new' },
    { nights: 2, today: '2027-01-13', newest: '2027-01-12', made: 7, rows: 2, days: { '5d': 2, '20d': 0 }, calls: { '5d': 0, '20d': 0 }, status: 'new' },
    { nights: 12, today: '2027-01-28', newest: '2027-01-27', made: 17, rows: 12, days: { '5d': 12, '20d': 0 }, calls: { '5d': 0, '20d': 0 }, status: 'new' },
    { nights: 81, today: '2027-05-08', newest: '2027-05-07', made: 87, rows: 82, days: { '5d': 81, '20d': 67 }, calls: { '5d': 9, '20d': 7 }, status: 'live' },
];

//
// each of those moments for each model
//
const CASES = MOMENTS.flatMap((moment) => VIX_MODELS.map((name) => ({ ...moment, name: name })));

//
// the night the VIX closed exactly where it was 5 trading days later
//
const SAME_NIGHT = '2027-04-29';

//
// formula-vix's entry in the listing as the issue gives it, in part, and what its
// summary adds, cut to one year and night
//
const ISSUE_ENTRY = JSON.parse(`{"name": "formula-vix", "task": "vix-moves", "type": "formula", "category": "finance", "scored_days": 81,
 "live": {"since": "2027-01-04", "went_live_on": "2027-01-05", "kind": "first"}, "attempts": {"total": 1, "went_live": 1},
 "score": {"acc_up": 0.6667}, "baseline": {"acc_up": 0.5556},
 "holds": {"5d": {"days": 81, "score": {"acc_up": 0.6667}, "baseline": {"acc_up": 0.5556}},
           "20d": {"days": 67, "score": {"acc_up": 0.7143}, "baseline": {"acc_up": 0.5714}}}}`);
const ISSUE_SUMMARY = JSON.parse(`{"status": "live", "average_days": null,
 "averages": {"days": 81, "5d_days": 81, "20d_days": 67,
  "model": {"acc_up": 0.6667, "acc_up_5d": 0.6667, "acc_up_20d": 0.7143},
  "baseline": {"acc_up": 0.5556, "acc_up_5d": 0.5556, "acc_up_20d": 0.5714},
  "holds": {"5d": {"days": 81, "call_nights": 9}, "20d": {"days": 67, "call_nights": 7}}},
 "check": {"first": "1996-01-02", "last": "2026-12-29", "holds": {
  "5d": {"nights": 899, "acc_up": 0.686318, "baseline_acc_up": 0.63515, "years_ahead": 11, "years_behind": 6,
   "years": [{"year": 2026, "nights": 28, "acc_up": 0.642857, "baseline_acc_up": 0.75}],
   "shared": {"nights": 899, "acc_up": 0.686318, "baseline_acc_up": 0.63515}},
  "20d": {"nights": 898, "acc_up": 0.738307, "baseline_acc_up": 0.63029, "years_ahead": 12, "years_behind": 2,
   "years": [{"year": 2026, "nights": 28, "acc_up": 0.607143, "baseline_acc_up": 0.607143}],
   "shared": {"nights": 898, "acc_up": 0.738307, "baseline_acc_up": 0.63029}}}},
 "trend": [{"day": "2027-04-30", "score": {"acc_up": 0.6667, "acc_up_5d": 0.6667, "acc_up_20d": null},
            "baseline": {"acc_up": 0.5556, "acc_up_5d": 0.5556, "acc_up_20d": null}}]}`);

//
// the header of the track records and lines of two of them, and of the calls, as the
// issue gives them
//
const ISSUE_TRACK_HEADER = 'day,version,close,acc_up,baseline_acc_up,call_5d,close_5d,acc_up_5d,baseline_acc_up_5d,call_20d,close_20d,acc_up_20d,baseline_acc_up_20d';
const ISSUE_TRACK = {
    [TREES_VIX]: [
        '2027-04-09,20270401_trees-vix,17.42,1,0,down,16.80,1,0,down,16.20,1,1',
        '2027-04-29,20270401_trees-vix,16.05,,,up,16.05,,,,,,',
        '2027-04-30,20270401_trees-vix,15.90,0,1,down,16.20,0,1,,,,',
    ],
    [FORMULA_VIX]: [
        '2027-04-09,20270104_formula-vix,17.42,,,,16.80,,,,16.20,,',
        '2027-04-30,20270104_formula-vix,15.90,1,1,up,16.20,1,1,,,,',
    ],
};
const ISSUE_PICKS_HEADER = 'day,close,ends_on_5d,call_5d,chance_5d,close_5d,right_5d,ends_on_20d,call_20d,chance_20d,close_20d,right_20d';
const ISSUE_PICK = '2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,';

describe('the VIX moves models\' story (#398)', () => {
    it.each(MOMENTS)('is told on $today, with $nights nights scored on 5 days: its newest night is $newest', ({ nights, today, newest, made }) => {
        expect(vixToday(nights)).toBe(today);
        expect(newestNight(today)).toBe(newest);
        VIX_MODELS.forEach((name) => {
            const calls = linesOf(vixPicksCsv({ name: name, nights: nights }));

            expect(calls[0].day).toBe(newest);
            expect(calls).toHaveLength(Math.min(made, 60));
        });
    });

    it('is told at the last moment unless asked for another', () => {
        expect(vixToday()).toBe('2027-05-08');
        expect(vixEntry()).toEqual(vixEntry({ name: TREES_VIX, nights: 81 }));
        expect(vixSummaryReport()).toEqual(vixSummaryReport({ name: TREES_VIX, nights: 81 }));
        [vixTrackCsv, vixHistoryCsv, vixPicksCsv].forEach((csvOf) => expect(csvOf()).toBe(csvOf({ name: TREES_VIX, nights: 81 })));
    });

    it.each(MOMENTS)('has the VIX close where it closed in all three models, with $nights nights scored', ({ nights, rows }) => {
        const closes = (name) => linesOf(vixTrackCsv({ name: name, nights: nights })).map((line) => [line.day, line.close, line.close_5d, line.close_20d]);
        const called = (name) => linesOf(vixPicksCsv({ name: name, nights: nights }))
            .map((line) => [line.day, line.close, line.ends_on_5d, line.close_5d, line.ends_on_20d, line.close_20d]);

        expect(closes(TREES_VIX)).toHaveLength(rows);
        [MLP_VIX, FORMULA_VIX].forEach((name) => {
            expect(closes(name)).toEqual(closes(TREES_VIX));
            expect(called(name)).toEqual(called(TREES_VIX));
        });
    });

    it('has the same baseline for every model on a night they all made a call, on both holds', () => {
        const records = VIX_MODELS.map((name) => byDay(linesOf(vixTrackCsv({ name: name }))));

        EACH_HOLD.forEach((hold) => {
            const column = `baseline_acc_up_${hold}`;
            const shared = Object.keys(records[0]).filter((day) => records.every((record) => record[day][column] !== ''));
            const trained = Object.keys(records[0]).filter((day) => records[0][day][column] !== '');

            expect(shared).toHaveLength({ '5d': 9, '20d': 7 }[hold]);
            shared.forEach((day) => expect(new Set(records.map((record) => record[day][column])).size).toBe(1));
            expect(trained).toHaveLength({ '5d': 81, '20d': 67 }[hold]);
            trained.forEach((day) => expect(records[1][day][column]).toBe(records[0][day][column]));
        });
    });

    it('has a later moment add nights and never change one', () => {
        VIX_MODELS.forEach((name) => {
            const last = byDay(linesOf(vixTrackCsv({ name: name })));

            [2, 12].forEach((nights) => linesOf(vixTrackCsv({ name: name, nights: nights })).forEach((line) => {
                const filled = Object.fromEntries(Object.keys(line).filter((column) => line[column] !== '').map((column) => [column, line[column]]));

                expect(last[line.day]).toMatchObject(filled);
            }));
        });
    });

    it('counts each hold from the night itself, past the holidays: Mon, Jan 4\'s end on Mon, Jan 11 and Tue, Feb 2', () => {
        const [first] = linesOf(vixPicksCsv({ nights: 0 }));

        expect([first.day, first.ends_on_5d, first.ends_on_20d]).toEqual(['2027-01-04', '2027-01-11', '2027-02-02']);
        linesOf(vixPicksCsv()).forEach((line) => {
            EACH_HOLD.forEach((hold) => expect(line[`ends_on_${hold}`]).toBe(tradingDaysAfter(line.day, HOLDS[hold])));
        });
    });
});

describe('their track records (#398)', () => {
    const recordOf = (name, nights = 81) => linesOf(vixTrackCsv({ name: name, nights: nights }));

    it('have the lines the issue gives, as it writes them', () => {
        Object.keys(ISSUE_TRACK).forEach((name) => {
            const [header, ...lines] = vixTrackCsv({ name: name }).split('\n');

            expect(header).toBe(ISSUE_TRACK_HEADER);
            ISSUE_TRACK[name].forEach((line) => expect(lines).toContain(line));
        });
    });

    it.each(CASES)('have a row for each night whose 5 days are over, oldest first: $name with $nights nights scored', ({ name, nights, rows, days, calls }) => {
        const lines = recordOf(name, nights);
        const count = (test) => lines.filter(test).length;

        expect(lines).toHaveLength(rows);
        expect(lines.map((line) => line.day)).toEqual(lines.map((line) => line.day).sort());
        lines.forEach((line) => expect(line.close_5d).not.toBe(''));
        EACH_HOLD.forEach((hold) => {
            const counts = count((line) => line[`close_${hold}`] !== '' && line[`close_${hold}`] !== line.close);

            expect(counts).toBe(days[hold]);
            expect(count((line) => line[`acc_up_${hold}`] !== '')).toBe(name === FORMULA_VIX ? calls[hold] : days[hold]);
        });
    });

    it('say what became of each night in one of the four ways, and in each of them at the last moment', () => {
        const ways = { waiting: 0, 'no-call': 0, same: 0, judged: 0 };

        VIX_MODELS.forEach((name) => recordOf(name).forEach((line) => EACH_HOLD.forEach((hold) => {
            const [call, then, right, baseline] = ['call', 'close', 'acc_up', 'baseline_acc_up'].map((column) => line[`${column}_${hold}`]);

            if (then === '') {
                expect([call, right, baseline]).toEqual(['', '', '']);
                ways.waiting += 1;
            } else if (call === '') {
                expect([right, baseline]).toEqual(['', '']);
                ways['no-call'] += 1;
            } else if (then === line.close) {
                expect([right, baseline]).toEqual(['', '']);
                ways.same += 1;
            } else {
                expect(right).toBe((Number(then) > Number(line.close)) === (call === 'up') ? '1' : '0');
                expect(['1', '0']).toContain(baseline);
                ways.judged += 1;
            }
        })));

        expect(ways).toEqual({ waiting: 45, 'no-call': 133, same: 2, judged: 81 + 81 + 9 + 67 + 67 + 7 });
    });

    it('repeat the 5-day hold\'s in the columns with no ending', () => {
        VIX_MODELS.forEach((name) => recordOf(name).forEach((line) => {
            expect([line.acc_up, line.baseline_acc_up]).toEqual([line.acc_up_5d, line.baseline_acc_up_5d]);
        }));
    });

    it('have a call every night for the two trained ones, and for the formula up on some and none on the rest, never down', () => {
        TRAINED.forEach((name) => recordOf(name).forEach((line) => expect(['up', 'down']).toContain(line.call_5d)));

        const calls = recordOf(FORMULA_VIX).map((line) => line.call_5d);

        expect(calls.filter((call) => call === 'up')).toHaveLength(9);
        expect(calls.filter((call) => call !== 'up' && call !== '')).toEqual([]);
        recordOf(FORMULA_VIX).filter((line) => line.close_20d !== '').forEach((line) => expect(line.call_20d).toBe(line.call_5d));
    });

    it('have one night the VIX closed exactly where it was, which counts for no call', () => {
        VIX_MODELS.forEach((name) => {
            const same = recordOf(name).filter((line) => line.close_5d === line.close);

            expect(same.map((line) => line.day)).toEqual([SAME_NIGHT]);
            expect(same[0]).toMatchObject({ close: '16.05', close_5d: '16.05', acc_up_5d: '', baseline_acc_up_5d: '' });
            expect(same[0].call_5d === '').toBe(name === FORMULA_VIX);
        });
        expect(recordOf(TREES_VIX).filter((line) => line.close_20d === line.close)).toEqual([]);
    });

    it('have no 20-day result on the newest 15 nights, from Mon, Apr 12', () => {
        VIX_MODELS.forEach((name) => {
            const waiting = recordOf(name).filter((line) => line.close_20d === '');

            expect(waiting).toHaveLength(15);
            expect([waiting[0].day, waiting[14].day]).toEqual(['2027-04-12', '2027-04-30']);
        });
    });

    it('are a header alone before the first result', () => {
        VIX_MODELS.forEach((name) => {
            expect(vixTrackCsv({ name: name, nights: 0 })).toBe(ISSUE_TRACK_HEADER);
            expect(vixTrackOf({ name: name, nights: 0 })).toEqual([]);
        });
    });
});

describe('their listing entries (#398)', () => {
    it('are the issue\'s for formula-vix', () => {
        expect(vixEntry({ name: FORMULA_VIX })).toMatchObject(ISSUE_ENTRY);
    });

    it.each(CASES)('count and average what the track record\'s rows do: $name with $nights nights scored', ({ name, nights, days }) => {
        const entry = vixEntry({ name: name, nights: nights });
        const lines = linesOf(vixTrackCsv({ name: name, nights: nights }));

        expect(entry.scored_days).toBe(days['5d']);
        EACH_HOLD.forEach((hold) => {
            const judged = lines.filter((line) => line[`acc_up_${hold}`] !== '');
            const held = entry.holds[hold];

            expect(held.days).toBe(days[hold]);
            expect(held.score).toEqual(days[hold] ? { acc_up: shareOf(judged.map((line) => line[`acc_up_${hold}`])) } : null);
            expect(held.baseline).toEqual(days[hold] ? { acc_up: shareOf(judged.map((line) => line[`baseline_acc_up_${hold}`])) } : null);
        });
        expect(entry.score).toEqual(days['5d'] ? { loss: null, auc_up: null, auc_beats: null, ...entry.holds['5d'].score } : null);
        expect(entry.baseline).toEqual(days['5d'] ? { loss: null, auc_up: null, auc_beats: null, ...entry.holds['5d'].baseline } : null);
    });

    it('have the shares the issue gives for the three at the last moment, with one baseline for the two trained ones', () => {
        const sharesOf = (name) => EACH_HOLD.map((hold) => {
            const { score, baseline } = vixEntry({ name: name }).holds[hold];

            return [score.acc_up, baseline.acc_up];
        });

        expect(VIX_MODELS.map(sharesOf)).toEqual([
            [[0.6049, 0.5802], [0.6119, 0.5821]],
            [[0.5926, 0.5802], [0.597, 0.5821]],
            [[0.6667, 0.5556], [0.7143, 0.5714]],
        ]);
    });

    it('have a score of none for the formula while nights are scored and it has made no call, beside a baseline of none', () => {
        [2, 12].forEach((nights) => {
            const { score, baseline, holds } = vixEntry({ name: FORMULA_VIX, nights: nights });

            expect([score.acc_up, baseline.acc_up]).toEqual([null, null]);
            expect(holds['5d']).toEqual({ days: nights, score: { acc_up: null }, baseline: { acc_up: null } });
            expect(holds['20d']).toEqual({ days: 0, score: null, baseline: null });
        });
    });

    it('are of the task of VIX moves, each of its own type, in Finance, never taken down nor behind', () => {
        expect(VIX_MODELS.map((name) => vixEntry({ name: name }).type)).toEqual(['trees', 'mlp', 'formula']);
        VIX_MODELS.forEach((name) => {
            expect(vixEntry({ name: name })).toMatchObject({ name: name, task: VIX_TASK.id, category: 'finance', started: '2027-01-04', retired: null, down: null, behind: [] });
        });
    });

    it('have a live version made on the first night of the month for the two trained ones, and the formula\'s first for good', () => {
        TRAINED.forEach((name) => {
            expect(vixEntry({ name: name }).live).toMatchObject({ since: '2027-05-03', went_live_on: '2027-05-04', kind: 'monthly', held_out: null, days: { first: '1990-12-03', last: '2027-04-26' } });
            expect(vixEntry({ name: name, nights: 12 }).live).toMatchObject({ since: '2027-01-04', went_live_on: '2027-01-05', kind: 'first' });
            expect(vixEntry({ name: name }).attempts).toEqual({ total: 5, went_live: 5 });
        });
        MOMENTS.forEach(({ nights }) => {
            const { live, attempts } = vixEntry({ name: FORMULA_VIX, nights: nights });

            expect(live).toMatchObject({ since: '2027-01-04', went_live_on: '2027-01-05', kind: 'first', days: null, held_out: null });
            expect(attempts).toEqual({ total: 1, went_live: 1 });
        });
    });

    it.each(CASES)('are read by the worker with their two holds, and are $status with $nights nights scored: $name', ({ name, nights, days, status }) => {
        const model = vixModelOf({ name: name, nights: nights });

        expect(Object.keys(model.holds)).toEqual(EACH_HOLD);
        expect(EACH_HOLD.map((hold) => model.holds[hold].days)).toEqual(EACH_HOLD.map((hold) => days[hold]));
        expect(model.average_days).toBe(20);
        expect(statusOf(model)).toBe(status);
        expect(vixSummaryOf({ name: name, nights: nights }).status).toBe(status);
    });

    it('take a field of a test\'s own in place of theirs', () => {
        expect(vixModelOf({ name: MLP_VIX, scored_days: 19, retired: '2027-05-01' })).toEqual({ ...vixModelOf({ name: MLP_VIX }), scored_days: 19, retired: '2027-05-01' });
    });
});

describe('the format 22 listing (#398)', () => {
    it('is format 21\'s with the task in its place by id, the three models last, in one order, and trees after every other type', () => {
        const before = format21ListingReport();
        const report = format22ListingReport();

        expect(report.format_version).toBe(22);
        expect(report.tasks.map((task) => task.id)).toEqual(before.tasks.map((task) => task.id).concat([VIX_TASK.id]).sort());
        expect(report.tasks.find((task) => task.id === VIX_TASK.id)).toEqual(VIX_TASK);
        expect(report.models.slice(0, -3)).toEqual(before.models);
        expect(report.models.slice(-3).map((model) => model.name)).toEqual(['trees-vix', 'mlp-vix', 'formula-vix']);
        expect(report.types).toEqual(MODEL_TYPES.concat([MLP_TYPE, TREES_TYPE]));
        expect(report.types[report.types.length - 1]).toEqual({ id: 'trees', name: 'Boosted trees' });
        expect(report.categories).toEqual(MODEL_CATEGORIES);
    });

    it.each(MOMENTS)('is read by the worker with every other model as it was, with $nights nights scored', ({ nights }) => {
        const listing = format22ListingOf({ nights: nights });

        expect(listing.format_version).toBe(22);
        expect(listing.models.slice(0, -3)).toEqual(format21ListingOf().models);
        expect(listing.models.slice(-3)).toEqual(VIX_MODELS.map((name) => vixModelOf({ name: name, nights: nights })));
        expect(listing.tasks.filter((task) => task.id !== VIX_TASK.id)).toEqual(format21ListingOf().tasks);
    });
});

describe('their summaries (#398)', () => {
    it('are the issue\'s for formula-vix, but for the years and nights it leaves out', () => {
        const { check, trend, ...report } = vixSummaryReport({ name: FORMULA_VIX });
        const { check: issueCheck, trend: issueTrend, ...issue } = ISSUE_SUMMARY;

        expect(report).toMatchObject(issue);
        expect(trend[trend.length - 1]).toEqual(issueTrend[0]);
        expect([check.first, check.last]).toEqual([issueCheck.first, issueCheck.last]);
        EACH_HOLD.forEach((hold) => {
            const { years, ...totals } = check.holds[hold];
            const { years: issueYears, ...issueTotals } = issueCheck.holds[hold];

            expect(totals).toEqual(issueTotals);
            expect(years[years.length - 1]).toEqual(issueYears[0]);
        });
    });

    it.each(CASES)('count and average what the listing does, and how many nights had a call: $name with $nights nights scored', ({ name, nights, days, calls }) => {
        const { averages } = vixSummaryReport({ name: name, nights: nights });
        const { holds } = vixEntry({ name: name, nights: nights });

        expect(averages.days).toBe(days['5d']);
        EACH_HOLD.forEach((hold) => {
            const called = name === FORMULA_VIX ? calls[hold] : days[hold];

            expect(averages[`${hold}_days`]).toBe(days[hold]);
            expect(averages.holds[hold]).toEqual({ days: days[hold], call_nights: called });
            [['model', 'score'], ['baseline', 'baseline']].forEach(([set, field]) => {
                expect(averages[set][`acc_up_${hold}`]).toBe(holds[hold][field] ? holds[hold][field].acc_up : null);
            });
        });
        expect([averages.model.acc_up, averages.baseline.acc_up]).toEqual([averages.model.acc_up_5d, averages.baseline.acc_up_5d]);
    });

    it.each(CASES)('have a trend that averages the track record\'s rows up to each night, the newest 60 of them: $name with $nights nights scored', ({ name, nights }) => {
        const { trend } = vixSummaryReport({ name: name, nights: nights });
        const lines = linesOf(vixTrackCsv({ name: name, nights: nights }));
        const counted = lines.filter((line) => line.close_5d !== line.close);

        expect(trend.map((night) => night.day)).toEqual(counted.slice(-60).map((line) => line.day));
        trend.forEach((night) => {
            const upTo = counted.filter((line) => line.day <= night.day);
            const own = counted.find((line) => line.day === night.day);

            [['score', 'acc_up'], ['baseline', 'baseline_acc_up']].forEach(([set, column]) => {
                const sharesOf = (hold) => shareOf(upTo.map((line) => line[`${column}_${hold}`]).filter((cell) => cell !== ''));

                expect(night[set]).toEqual({ acc_up: sharesOf('5d'), acc_up_5d: sharesOf('5d'), acc_up_20d: own.close_20d === '' ? null : sharesOf('20d') });
            });
        });
    });

    it('have a trend that ends on the listing\'s own shares', () => {
        VIX_MODELS.forEach((name) => {
            const { trend } = vixSummaryReport({ name: name });
            const { score, baseline } = vixEntry({ name: name });

            expect(trend).toHaveLength(60);
            expect([trend[0].day, trend[59].day]).toEqual(['2027-02-03', '2027-04-30']);
            expect([trend[59].score.acc_up, trend[59].baseline.acc_up]).toEqual([score.acc_up, baseline.acc_up]);
        });
    });

    it('have a test on past years whose years add up to its totals, ahead of the baseline and behind it in as many', () => {
        VIX_MODELS.forEach((name) => EACH_HOLD.forEach((hold) => {
            const past = vixSummaryReport({ name: name }).check.holds[hold];
            const sum = (field) => past.years.reduce((total, year) => total + (year[field] === null ? 0 : Math.round(year[field] * year.nights)), 0);

            expect(past.years.map((year) => year.year)).toEqual([...Array(31).keys()].map((at) => 1996 + at));
            expect(past.years.reduce((total, year) => total + year.nights, 0)).toBe(past.nights);
            expect(sum('acc_up') / past.nights).toBeCloseTo(past.acc_up, 6);
            expect(sum('baseline_acc_up') / past.nights).toBeCloseTo(past.baseline_acc_up, 6);
            expect(past.years.filter((year) => year.acc_up > year.baseline_acc_up)).toHaveLength(past.years_ahead);
            expect(past.years.filter((year) => year.acc_up < year.baseline_acc_up)).toHaveLength(past.years_behind);
        }));
    });

    it('have the issue\'s numbers of that test, over every night', () => {
        const past = (name, hold) => vixSummaryReport({ name: name }).check.holds[hold];
        const totals = (name, hold) => ['nights', 'acc_up', 'baseline_acc_up', 'years_ahead', 'years_behind'].map((field) => past(name, hold)[field]);

        expect(totals(TREES_VIX, '5d')).toEqual([7776, 0.604038, 0.582047, 25, 6]);
        expect(totals(MLP_VIX, '5d').slice(0, 3)).toEqual([7776, 0.597994, 0.582047]);
        expect(totals(FORMULA_VIX, '5d')).toEqual([899, 0.686318, 0.63515, 11, 6]);
        expect(totals(TREES_VIX, '20d')[0]).toBe(totals(MLP_VIX, '20d')[0]);
        expect(past(TREES_VIX, '5d').years[30]).toEqual({ year: 2026, nights: 244, acc_up: 0.598361, baseline_acc_up: 0.610656 });
    });

    it('have the same nights and the same baseline in all three on the nights the formula made a call, as the issue\'s table has them', () => {
        const sharedOf = (name, hold) => vixSummaryReport({ name: name }).check.holds[hold].shared;
        const percent = (value) => (value * 100).toFixed(1);

        expect(EACH_HOLD.map((hold) => VIX_MODELS.map((name) => percent(sharedOf(name, hold).acc_up)))).toEqual([['67.4', '68.2', '68.6'], ['67.0', '68.0', '73.8']]);
        VIX_MODELS.forEach((name) => {
            expect(EACH_HOLD.map((hold) => [sharedOf(name, hold).nights, percent(sharedOf(name, hold).baseline_acc_up)])).toEqual([[899, '63.5'], [898, '63.0']]);
        });
        EACH_HOLD.forEach((hold) => {
            const { nights, acc_up: right, baseline_acc_up: baseline } = vixSummaryReport({ name: FORMULA_VIX }).check.holds[hold];

            expect(sharedOf(FORMULA_VIX, hold)).toEqual({ nights: nights, acc_up: right, baseline_acc_up: baseline });
        });
    });

    it('have the formula\'s years without a call as 0 nights and no shares, 28 of 31 with one, 1 call in 2022 and 70 in 2021', () => {
        const { years } = vixSummaryReport({ name: FORMULA_VIX }).check.holds['5d'];
        const none = years.filter((year) => year.nights === 0);

        expect(none).toHaveLength(3);
        none.forEach((year) => expect([year.acc_up, year.baseline_acc_up]).toEqual([null, null]));
        expect([2022, 2021].map((year) => years.find((each) => each.year === year).nights)).toEqual([1, 70]);
    });

    it('have the same test at every moment, and every key in alphabetical order', () => {
        CASES.forEach(({ name, nights }) => {
            const report = vixSummaryReport({ name: name, nights: nights });

            expect(report.check).toEqual(vixSummaryReport({ name: name }).check);
            expect(inKeyOrder(report)).toBe(true);
        });
    });
});

describe('their histories (#398)', () => {
    it.each(CASES)('have a row for each version, the last of them live: $name with $nights nights scored', ({ name, nights }) => {
        const lines = linesOf(vixHistoryCsv({ name: name, nights: nights }));
        const { live, attempts } = vixEntry({ name: name, nights: nights });
        const last = lines[lines.length - 1];

        expect(lines).toHaveLength(attempts.total);
        expect([last.day, last.attempt, last.kind]).toEqual([live.since, live.version, live.kind]);
        lines.forEach((line, at) => expect([line.went_live, line.kind, line.reason]).toEqual(['true', at ? 'monthly' : 'first', name === FORMULA_VIX ? 'fixed_rule' : 'monthly_refit']));
    });

    it('have the versions the track records\' nights were called by, one a month for the two trained ones', () => {
        VIX_MODELS.forEach((name) => {
            const versions = linesOf(vixHistoryCsv({ name: name })).map((line) => line.attempt);
            const called = linesOf(vixTrackCsv({ name: name })).map((line) => line.version);

            expect([...new Set(called)]).toEqual(name === FORMULA_VIX ? versions : versions.slice(0, -1));
        });
    });
});

describe('their calls, for signed-in readers (#398)', () => {
    it('have the line the issue gives, as it writes it', () => {
        const [header, newest] = vixPicksCsv().split('\n');

        expect([header, newest]).toEqual([ISSUE_PICKS_HEADER, ISSUE_PICK]);
    });

    it.each(CASES)('are the newest 60 nights, the newest first, and agree with the track record: $name with $nights nights scored', ({ name, nights, newest }) => {
        const lines = linesOf(vixPicksCsv({ name: name, nights: nights }));
        const record = byDay(linesOf(vixTrackCsv({ name: name, nights: nights })));

        expect(lines[0].day).toBe(newest);
        expect(lines.map((line) => line.day)).toEqual(lines.map((line) => line.day).sort().reverse());
        lines.forEach((line) => {
            const row = record[line.day];

            EACH_HOLD.forEach((hold) => {
                const [then, right] = [line[`close_${hold}`], line[`right_${hold}`]];

                if (row && row[`close_${hold}`] !== '') {
                    expect([line.close, line[`call_${hold}`], then]).toEqual([row.close, row[`call_${hold}`], row[`close_${hold}`]]);
                    expect(right).toBe({ 1: 'true', 0: 'false', '': '' }[row[`acc_up_${hold}`]]);
                } else {
                    expect([then, right]).toEqual(['', '']);
                }
            });
        });
    });

    it('give a chance of the VIX closing higher every night for the two trained ones, and never for the formula', () => {
        TRAINED.forEach((name) => linesOf(vixPicksCsv({ name: name })).forEach((line) => EACH_HOLD.forEach((hold) => {
            const chance = Number(line[`chance_${hold}`]);

            expect(['up', 'down']).toContain(line[`call_${hold}`]);
            expect(chance > 0 && chance < 1).toBe(true);
        })));
        linesOf(vixPicksCsv({ name: FORMULA_VIX })).forEach((line) => expect([line.chance_5d, line.chance_20d]).toEqual(['', '']));
    });

    it('have no call from the formula on the newest night, or one on both holds where a test asks for it, and leave the trained ones\' alone', () => {
        const [none] = vixPicksOf({ name: FORMULA_VIX });
        const [called, ...before] = vixPicksOf({ name: FORMULA_VIX, tonight: 'up' });

        expect([none.day, none.call_5d, none.call_20d]).toEqual(['2027-05-07', null, null]);
        expect(called).toEqual({ ...none, call_5d: 'up', call_20d: 'up' });
        expect(before).toEqual(vixPicksOf({ name: FORMULA_VIX }).slice(1));
        TRAINED.forEach((name) => expect(vixPicksCsv({ name: name, tonight: 'up' })).toBe(vixPicksCsv({ name: name })));
    });

    it('have a call from the formula on the newest night with 12 nights scored, its first', () => {
        const [first, ...before] = vixPicksOf({ name: FORMULA_VIX, nights: 12 });

        expect(first).toMatchObject({ day: '2027-01-27', close: 18.12, ends_on_5d: '2027-02-03', ends_on_20d: '2027-02-25', call_5d: 'up', call_20d: 'up' });
        expect(vixPicksOf({ name: FORMULA_VIX, nights: 12, tonight: null })[0]).toEqual({ ...first, call_5d: null, call_20d: null });
        before.forEach((night) => expect(night.call_5d).toBeNull());
    });
});

describe('what the pages get is the real worker\'s reading of them (#398)', () => {
    it.each(CASES)('for $name with $nights nights scored', ({ name, nights }) => {
        const chosen = { name: name, nights: nights };

        expect(vixSummaryOf(chosen)).toEqual(run({ kind: 'summary', name: name, report: vixSummaryReport(chosen) }).summary);
        expect(vixTrackOf(chosen)).toEqual(run({ kind: 'track-record', name: name, average_days: 20, report: vixTrackCsv(chosen) }).rows);
        expect(vixPicksOf(chosen)).toEqual(run({ kind: 'vix-picks', name: name, report: vixPicksCsv(chosen) }).rows);
        expect(run({ kind: 'history', name: name, report: vixHistoryCsv(chosen) }).rows).toHaveLength(vixEntry(chosen).attempts.total);
    });
});
