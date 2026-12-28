/**
 * weather-fixtures.test.js: what the weather model's fixtures promise (#370),
 * which the pages' tests stand on.
 *
 * Format 14's listing gives every model a category -- format 13's 12 models
 * finance, and linear-flood-alerts weather -- and names the two, and
 * format13Of takes away all format 14 added. The weather model's listing
 * entry, summary, history, track record and predictions are the real worker's
 * reading of the api's, each with or without NOAA's parts, which come in
 * format 15: 6 Monday nights, 2 of which went live; 4 scored weeks, whose
 * averages are the summary's and the listing's scores -- 0.912 against usual's
 * 1.016 and last week's 1.145 -- and, in the summary alone, NOAA's 1.036 over
 * the 3 weeks it issued an outlook for, against the model's 0.9247 over the
 * same 3; and the 48 contiguous states, 12 of them predicted above their
 * usual, in format 14's file for the newest week alone, and in format 15's for
 * each of the newest weeks, with the alerts each had once it was over.
 */

import modelReport from '../../../import/worker/model/report.js';
import {
    MODEL_CATEGORIES,
    MODEL_TYPES,
    WEATHER_TASK,
    format13ListingOf,
    format13Of,
    format14ListingOf,
    statePicksCsv,
    statePicksOf,
    weatherHistoryCsv,
    weatherHistoryOf,
    weatherModelOf,
    weatherSummaryOf,
    weatherSummaryReport,
    weatherTrackCsv,
    weatherTrackOf,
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
// a csv cell's number, or null for an empty one, or one its line does not
// have, as a format 14 file's line has no alerts
//
function numberIn(cell) {
    return cell === '' || cell === undefined ? null : Number(cell);
}

//
// the Monday `count` weeks after the Monday `week`, or before it for a `count`
// below 0
//
function weeksAfter(week, count) {
    const at = new Date(`${week}T12:00:00Z`);

    at.setUTCDate(at.getUTCDate() + count * 7);

    return at.toISOString().slice(0, 10);
}

//
// `row` without `keys`
//
function without(row, keys) {
    return Object.fromEntries(Object.entries(row).filter(([key]) => !keys.includes(key)));
}

//
// the stock scores and loss's three parts, which the weather model has none of
//
const NO_STOCK = { auc_up: null, auc_beats: null, acc_up: null, up_log_loss: null, beats_log_loss: null, move_pinball: null };

//
// the 48 contiguous states, by their two letters, in their order
//
const CONTIGUOUS = [
    'AL', 'AR', 'AZ', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'IA', 'ID', 'IL', 'IN', 'KS', 'KY', 'LA',
    'MA', 'MD', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NC', 'ND', 'NE', 'NH', 'NJ', 'NM', 'NV', 'NY',
    'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VA', 'VT', 'WA', 'WI', 'WV', 'WY',
];

//
// the weather model's picks' columns: format 14's, and format 15's, which adds
// each state's alerts that week, NOAA's count and NOAA's risk
//
const PICKS_HEADER = 'week,state,usual,predicted,last_week';
const FORMAT_15_HEADER = `${PICKS_HEADER},alerts,noaa,noaa_risk`;

//
// the weeks format 15's picks hold, newest first, with 6 of them: the Mondays
// from Dec 21 back to Nov 16, 2026
//
const PICKED_WEEKS = ['2026-12-21', '2026-12-14', '2026-12-07', '2026-11-30', '2026-11-23', '2026-11-16'];

//
// the weather model's track record's columns, and its history's
//
const TRACK_HEADER = 'week,version,alerts,loss,baseline_loss,baseline_usual_loss,baseline_last_week_loss';
const HISTORY_HEADER = 'day,week,kind,went_live,reason,attempt,held_out_weeks,training_weeks,started,'
    + 'training_seconds,total_seconds,attempt_loss,baseline_loss,baseline_usual_loss,baseline_last_week_loss';

describe('weatherModelOf (#370)', () => {
    it('is the real worker\'s reading of the api\'s listing: a linear regression in the weather category, of 4 scored weeks on its one hold of 2 weeks, with no average_days and nothing of NOAA\'s', () => {
        const model = weatherModelOf();

        expect(model).toEqual({
            name: 'linear-flood-alerts',
            task: 'weather-alerts',
            type: 'linear',
            category: 'weather',
            description: 'Linear regression on each state’s last 4 weeks of flood alerts and the time of year',
            started: '2026-11-09',
            retired: null,
            scored_days: 4,
            live: { since: '2026-11-30', went_live_on: null, kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null },
            attempts: { total: 6, went_live: 2 },
            score: { loss: 0.912, ...NO_STOCK },
            baseline: { loss: 1.016, ...NO_STOCK },
            holds: { '2w': { days: 4, score: { loss: 0.912, ...NO_STOCK }, baseline: { loss: 1.016, ...NO_STOCK } } },
            down: null,
            behind: [],
        });
        ['average_days', 'average_weeks', 'noaa'].forEach((key) => expect(model).not.toHaveProperty(key));

        //
        // its live version's weeks are every Monday from its first to its last,
        // both in: 563, 550 to train on and 13 to decide when to stop
        //
        const { training, stopping, first, last } = model.live.days;

        expect((Date.parse(`${last}T12:00:00Z`) - Date.parse(`${first}T12:00:00Z`)) / (7 * 24 * 60 * 60 * 1000) + 1).toBe(training + stopping);
        expect(MODEL_TYPES.map((type) => type.id)).toContain(model.type);
        expect(MODEL_CATEGORIES.map((category) => category.id)).toContain(model.category);
    });

    it('scores what its summary averages, on its one hold as on its plain scores', () => {
        const model = weatherModelOf();
        const { averages } = weatherSummaryOf();

        expect(model.scored_days).toBe(averages.days);
        expect(model.score.loss).toBe(averages.model.loss);
        expect(model.baseline.loss).toBe(averages.baseline.loss);
        expect(model.holds['2w']).toEqual({ days: averages.days, score: model.score, baseline: model.baseline });
    });

    it('is 0.104 better than its baseline, usual\'s, and 0.233 better than last week\'s', () => {
        const { score, baseline } = weatherModelOf();
        const { averages } = weatherSummaryOf();

        expect(baseline.loss - score.loss).toBeCloseTo(0.104, 10);
        expect(averages.usual.loss).toBe(baseline.loss);
        expect(averages.last_week.loss - score.loss).toBeCloseTo(0.233, 10);
    });

    it('agrees with its history: 2 of its 6 attempts went live, the live one Nov 30\'s, which trained on 550 weeks, and it started on its first night', () => {
        const model = weatherModelOf();
        const nights = weatherHistoryOf();
        const went = nights.filter((night) => night.went_live);

        expect(model.attempts).toEqual({ total: nights.length, went_live: went.length });
        expect(model.live.since).toBe(went[went.length - 1].day);
        expect(model.live.days.training).toBe(went[went.length - 1].training_weeks);
        expect(model.started).toBe(nights[0].day);
    });

    it('takes overrides in place of any field, and leaves the rest', () => {
        const model = weatherModelOf({ scored_days: 13, average_days: 13 });

        expect(model).toEqual({ ...weatherModelOf(), scored_days: 13, average_days: 13 });
    });
});

describe('weatherSummaryOf and weatherSummaryReport (#370)', () => {
    it('is the real worker\'s reading of the api\'s summary: new, 4 scored weeks of 13, the model\'s 0.912 against the baseline\'s 1.016, and no NOAA\'s by default', () => {
        expect(weatherSummaryOf()).toEqual({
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
        });
        expect(weatherSummaryOf()).toEqual(run({ kind: 'summary', report: weatherSummaryReport() }).summary);
    });

    it('has NOAA\'s outlook\'s average with noaa, as format 15 gives it: 1.036 over the 3 weeks NOAA issued one for, against the model\'s 0.9247 over the same 3, and is otherwise the same', () => {
        const summary = weatherSummaryOf({ noaa: true });

        expect(summary.averages.noaa).toEqual({ loss: 1.036, weeks: 3, model_loss: 0.9247 });
        expect({ ...summary, averages: { ...summary.averages, noaa: null } }).toEqual(weatherSummaryOf());
        expect(summary).toEqual(run({ kind: 'summary', report: weatherSummaryReport({ noaa: true }) }).summary);
    });

    it('is written as the api writes one: each average\'s loss again as its one hold\'s, its weeks again as its hold\'s, and NOAA\'s only with noaa', () => {
        const report = weatherSummaryReport();

        expect(Object.keys(report)).toEqual(['status', 'average_days', 'averages', 'trend']);
        expect(Object.keys(report.averages)).toEqual(['days', '2w_days', 'model', 'baseline', 'usual', 'last_week']);
        expect(report.averages['2w_days']).toBe(report.averages.days);
        ['model', 'baseline', 'usual', 'last_week'].forEach((set) => expect(report.averages[set].loss_2w).toBe(report.averages[set].loss));
        expect(report.averages.model.alerts).toBe(280.25);
        expect(report.trend[0]).toEqual({ day: '2026-11-16', score: { loss: 0.981 }, baseline: { loss: 1.052 } });
        expect(Object.keys(weatherSummaryReport({ noaa: true }).averages)).toEqual(['days', '2w_days', 'model', 'baseline', 'usual', 'last_week', 'noaa']);
        expect(weatherSummaryReport({ noaa: true }).averages.noaa).toEqual({ loss: 1.036, loss_2w: 1.036, weeks: 3, model_loss: 0.9247 });
    });

    it('agrees with the track record: its averages and its trend are the track record\'s averages as of each week, and NOAA\'s weeks are those with an outlook', () => {
        [4, 9].forEach((count) => {
            const rows = weatherTrackOf(count, { noaa: true });
            const last = rows[rows.length - 1];
            const outlooked = rows.filter((row) => row.noaa.loss !== null);
            const { averages, trend } = weatherSummaryOf({ noaa: true, count: count });

            expect(averages.days).toBe(count);
            expect(trend.map((entry) => entry.day)).toEqual(rows.map((row) => row.week));
            trend.forEach((entry, at) => {
                expect(entry.loss).toBeCloseTo(rows[at].average.loss, 3);
                expect(entry.baseline).toBeCloseTo(rows[at].baseline_average.loss, 3);
            });
            expect(averages.model.loss).toBeCloseTo(last.average.loss, 3);
            expect(averages.baseline.loss).toBeCloseTo(last.baseline_average.loss, 3);
            expect(averages.usual.loss).toBeCloseTo(last.usual_average.loss, 3);
            expect(averages.last_week.loss).toBeCloseTo(last.last_week_average.loss, 3);
            expect(averages.noaa.loss).toBeCloseTo(last.noaa_average.loss, 3);
            expect(averages.noaa.weeks).toBe(outlooked.length);
            expect(averages.noaa.model_loss).toBeCloseTo(outlooked.reduce((sum, row) => sum + row.score.loss, 0) / outlooked.length, 3);
            expect(averages.model.alerts).toBeCloseTo(rows.reduce((sum, row) => sum + row.alerts, 0) / count, 3);
        });
    });

    it('averages its newest 13 weeks once it has more, is live from its 13th, and its trend goes back 52 weeks', () => {
        const summary = weatherSummaryOf({ count: 60 });
        const rows = run({ kind: 'track-record', report: weatherTrackCsv(60), average_days: 13 }).rows;

        expect([summary.status, summary.average_days, summary.averages.days, summary.trend.length]).toEqual(['live', 13, 13, 52]);
        expect([summary.trend[0].day, summary.trend[51].day]).toEqual([rows[8].week, rows[59].week]);
        expect(summary.trend[0].loss).toBeCloseTo(rows[8].average.loss, 3);
        expect(summary.averages.model.loss).toBeCloseTo(rows[59].average.loss, 3);
        expect(weatherSummaryOf({ count: 12 }).status).toBe('new');
        expect(weatherSummaryOf({ count: 13 }).status).toBe('live');
    });

    it('has nothing scored with no weeks: new, no averages and an empty trend, with noaa or without, NOAA\'s loss none with no week of its scored', () => {
        const none = {
            status: 'new',
            average_days: 13,
            averages: { days: 0, model: null, baseline: null, usual: null, last_week: null, noaa: null },
            trend: [],
        };

        expect(weatherSummaryOf({ count: 0 })).toEqual(none);
        expect(weatherSummaryOf({ count: 0, noaa: true })).toEqual(none);
        expect(weatherSummaryReport({ count: 0, noaa: true }).averages.noaa).toEqual({ loss: null, loss_2w: null, weeks: 0, model_loss: null });
    });
});

describe('weatherTrackOf (#370)', () => {
    it('holds 4 scored weeks by default, Nov 16 to Dec 7, each its Monday, with that week\'s alerts and the version that predicted it', () => {
        const rows = weatherTrackOf();

        expect(rows.map((row) => [row.day, row.week, row.version, row.alerts])).toEqual([
            ['2026-11-16', '2026-11-16', '20261109_linear-flood-alerts', 312],
            ['2026-11-23', '2026-11-23', '20261109_linear-flood-alerts', 268],
            ['2026-11-30', '2026-11-30', '20261109_linear-flood-alerts', 290],
            ['2026-12-07', '2026-12-07', '20261130_linear-flood-alerts', 251],
        ]);
        rows.forEach((row) => expect(new Date(`${row.week}T12:00:00Z`).getUTCDay()).toBe(1));
    });

    it('scores each week as the issue does, the baseline usual\'s, the lower guess, and has no NOAA\'s without noaa', () => {
        const rows = weatherTrackOf();
        const losses = (set) => rows.map((row) => row[set].loss);

        expect(losses('score')).toEqual([0.981, 0.874, 0.937, 0.856]);
        expect(losses('usual')).toEqual([1.052, 0.988, 1.031, 0.993]);
        expect(losses('last_week')).toEqual([1.204, 1.087, 1.162, 1.127]);
        expect(losses('baseline')).toEqual(losses('usual'));
        rows.forEach((row) => {
            expect(row.noaa).toBeNull();
            expect(row).not.toHaveProperty('noaa_average');
            expect(row.score).toEqual({ loss: row.score.loss, ...NO_STOCK });
        });
    });

    it('has NOAA\'s outlook\'s loss with noaa, none the week of Nov 23, and is otherwise the same', () => {
        const rows = weatherTrackOf(4, { noaa: true });

        expect(rows.map((row) => row.noaa)).toEqual([{ loss: 1.041 }, { loss: null }, { loss: 1.024 }, { loss: 1.043 }]);
        expect(rows.map((row) => without(row, ['noaa', 'noaa_average']))).toEqual(weatherTrackOf().map((row) => without(row, ['noaa'])));
    });

    it('averages 0.912, 1.016 and 1.145 at its newest week, and with noaa NOAA\'s 1.036 over the 3 weeks with an outlook', () => {
        const last = weatherTrackOf(4, { noaa: true }).pop();

        expect(last.average.loss).toBeCloseTo(0.912, 10);
        expect(last.baseline_average.loss).toBeCloseTo(1.016, 10);
        expect(last.usual_average.loss).toBeCloseTo(1.016, 10);
        expect(last.last_week_average.loss).toBeCloseTo(1.145, 10);
        expect(last.noaa_average.loss).toBeCloseTo(1.036, 10);
    });

    it('is the real worker\'s reading of its csv, asked for with no number of weeks, as the page asks, and agrees with it week by week', () => {
        [[4, false], [9, true]].forEach(([count, noaa]) => {
            const csv = weatherTrackCsv(count, { noaa: noaa });
            const rows = weatherTrackOf(count, { noaa: noaa });
            const lines = linesOf(csv);

            expect(rows).toEqual(run({ kind: 'track-record', report: csv }).rows);
            expect(lines).toHaveLength(count);
            lines.forEach((line, at) => {
                expect([rows[at].week, rows[at].version, rows[at].alerts]).toEqual([line.week, line.version, Number(line.alerts)]);
                expect([rows[at].score.loss, rows[at].baseline.loss, rows[at].usual.loss, rows[at].last_week.loss])
                    .toEqual([line.loss, line.baseline_loss, line.baseline_usual_loss, line.baseline_last_week_loss].map(numberIn));
                expect(rows[at].noaa).toEqual(noaa ? { loss: numberIn(line.noaa_loss) } : null);
            });
        });
        expect(weatherTrackCsv().split('\n')[0]).toBe(TRACK_HEADER);
        expect(weatherTrackCsv(4, { noaa: true }).split('\n').slice(0, 3)).toEqual([
            `${TRACK_HEADER},noaa_loss`,
            '2026-11-16,20261109_linear-flood-alerts,312,0.981,1.052,1.052,1.204,1.041',
            '2026-11-23,20261109_linear-flood-alerts,268,0.874,0.988,0.988,1.087,',
        ]);
    });

    it('goes on past 4 weeks with made-up ones a week apart, predicted by Nov 30\'s version, every fourth from Nov 23 with no outlook', () => {
        const rows = weatherTrackOf(9, { noaa: true });

        expect(rows.slice(0, 4)).toEqual(weatherTrackOf(4, { noaa: true }));
        expect(rows.map((row) => row.week)).toEqual([
            '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11',
        ]);
        expect(rows.slice(3).map((row) => row.version)).toEqual(Array(6).fill('20261130_linear-flood-alerts'));
        expect(rows.map((row) => row.alerts)).toEqual([312, 268, 290, 251, 312, 268, 290, 251, 312]);
        expect(rows.map((row) => row.noaa.loss === null)).toEqual([false, true, false, false, false, true, false, false, false]);
        expect(rows[4].score.loss).toBe(0.977);
        rows.forEach((row) => expect(row.baseline.loss).toBe(Math.min(row.usual.loss, row.last_week.loss)));
    });

    it('averages over up to 20 weeks, as the worker does for a page that asks with no number', () => {
        expect(weatherTrackOf(25).map((row) => row.average_counts.loss)).toEqual([...Array(20).keys()].map((at) => at + 1).concat(Array(5).fill(20)));
    });

    it('has no rows with no weeks, its csv a header alone', () => {
        expect(weatherTrackOf(0)).toEqual([]);
        expect(weatherTrackOf(0, { noaa: true })).toEqual([]);
        expect(weatherTrackCsv(0)).toBe(TRACK_HEADER);
    });
});

describe('weatherHistoryOf (#370)', () => {
    it('holds 6 Monday nights, Nov 9 to Dec 14, each a weekly retrain whose week is the newest finished week it learned from, the Monday 7 days before it', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => [night.day, night.week, night.kind])).toEqual([
            ['2026-11-09', '2026-11-02', 'weekly'],
            ['2026-11-16', '2026-11-09', 'weekly'],
            ['2026-11-23', '2026-11-16', 'weekly'],
            ['2026-11-30', '2026-11-23', 'weekly'],
            ['2026-12-07', '2026-11-30', 'weekly'],
            ['2026-12-14', '2026-12-07', 'weekly'],
        ]);
        nights.forEach((night) => expect(new Date(`${night.day}T12:00:00Z`).getUTCDay()).toBe(1));
    });

    it('lets Nov 9\'s and Nov 30\'s go live, ahead of the baseline, and keeps the rest back behind it', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => [night.went_live, night.reason])).toEqual([
            [true, 'ahead_of_baseline'],
            [false, 'behind_baseline'],
            [false, 'behind_baseline'],
            [true, 'ahead_of_baseline'],
            [false, 'behind_baseline'],
            [false, 'behind_baseline'],
        ]);
        nights.forEach((night) => {
            expect(night.baseline.loss).toBe(Math.min(night.usual.loss, night.last_week.loss));
            expect(night.attempt.loss < night.baseline.loss).toBe(night.went_live);
        });
    });

    it('tests each night on the 3 newest finished weeks, the last of them its week, and trains each on 550', () => {
        const nights = weatherHistoryOf();

        nights.forEach((night) => {
            expect(night.held_out).toEqual([weeksAfter(night.week, -2), weeksAfter(night.week, -1), night.week]);
            expect(night.training_weeks).toBe(550);
            expect(night.held_out_days).toEqual([]);
        });
        expect(nights[3].held_out).toEqual(['2026-11-09', '2026-11-16', '2026-11-23']);
    });

    it('names each night\'s version, tested the same night, the version in charge the newest that went live before it, and none of that version\'s scores', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => night.version)).toEqual(nights.map((night) => `${night.day.replace(/-/g, '')}_linear-flood-alerts`));
        expect(nights.map((night) => night.tested)).toEqual(nights.map((night) => night.day));
        expect(nights.map((night) => night.charge)).toEqual([null, '2026-11-09', '2026-11-09', '2026-11-09', '2026-11-30', '2026-11-30']);
        nights.forEach((night) => expect(night.live).toEqual({ loss: null, ...NO_STOCK }));
    });

    it('predicts, 14 days after each night\'s week, the track record\'s weeks, and after its newest the 2 not in yet, Dec 14 and Dec 21', () => {
        const predicted = weatherHistoryOf().map((night) => weeksAfter(night.week, 2));
        const scored = weatherTrackOf().map((row) => row.week);

        expect(predicted).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']);
        expect(predicted.slice(0, 4)).toEqual(scored);
        expect(predicted.filter((week) => week > scored[scored.length - 1])).toEqual(['2026-12-14', '2026-12-21']);
    });

    it('agrees with the track record\'s versions, each the newest that went live on or before the night that predicted its week', () => {
        const nights = weatherHistoryOf();

        weatherTrackOf(9).forEach((row) => {
            const made = weeksAfter(row.week, -1);

            expect(row.version).toBe(nights.filter((night) => night.went_live && night.day <= made).pop().version);
        });
    });

    it('makes the newest predictions on its newest night, for the week the picks name, once its week\'s alerts were in, the track record\'s newest week', () => {
        const newest = weatherHistoryOf().pop();

        expect(weeksAfter(newest.week, 2)).toBe(statePicksOf()[0].week);
        expect(newest.week).toBe(weatherTrackOf().pop().week);
    });

    it('is the real worker\'s reading of its csv, and agrees with it night by night', () => {
        const nights = weatherHistoryOf();
        const lines = linesOf(weatherHistoryCsv());

        expect(nights).toEqual(run({ kind: 'history', report: weatherHistoryCsv() }).rows);
        expect(weatherHistoryCsv().split('\n')[0]).toBe(HISTORY_HEADER);
        expect(lines).toHaveLength(nights.length);
        lines.forEach((line, at) => {
            expect([nights[at].day, nights[at].week, nights[at].kind, String(nights[at].went_live), nights[at].reason, nights[at].version, nights[at].started])
                .toEqual([line.day, line.week, line.kind, line.went_live, line.reason, line.attempt, line.started]);
            expect([nights[at].held_out.join(' '), String(nights[at].training_weeks)]).toEqual([line.held_out_weeks, line.training_weeks]);
            expect([nights[at].attempt.loss, nights[at].baseline.loss, nights[at].usual.loss, nights[at].last_week.loss])
                .toEqual([line.attempt_loss, line.baseline_loss, line.baseline_usual_loss, line.baseline_last_week_loss].map(numberIn));
            expect([nights[at].training_seconds, nights[at].total_seconds]).toEqual([Number(line.training_seconds), Number(line.total_seconds)]);
        });
    });
});

describe('statePicksOf (#370)', () => {
    it('is format 14\'s file by default: the 48 contiguous states -- no AK, HI or DC -- in the order of their two letters, for the week of Mon Dec 21 alone, in 5 columns', () => {
        const rows = statePicksOf();
        const lines = statePicksCsv().split('\n');

        expect(rows.map((row) => row.state)).toEqual(CONTIGUOUS);
        rows.forEach((row) => {
            expect(row.week).toBe('2026-12-21');
            expect(Object.keys(row)).toEqual(['week', 'state', 'usual', 'predicted', 'last_week', 'alerts', 'noaa', 'noaa_risk']);
            expect([row.alerts, row.noaa, row.noaa_risk]).toEqual([null, null, null]);
        });
        expect(lines[0]).toBe(PICKS_HEADER);
        expect(lines).toHaveLength(1 + 48);
        lines.forEach((line) => expect(line.split(',')).toHaveLength(5));
    });

    it('gives AL as the api\'s own example: usual 6.51, predicted 7.26, and 17 last week, written 17.0, and with noaa NOAA\'s count of 8 and heavy precipitation', () => {
        expect(statePicksOf()[0]).toEqual({ week: '2026-12-21', state: 'AL', usual: 6.51, predicted: 7.26, last_week: 17, alerts: null, noaa: null, noaa_risk: null });
        expect(statePicksOf({ noaa: true })[0]).toEqual({
            week: '2026-12-21', state: 'AL', usual: 6.51, predicted: 7.26, last_week: 17, alerts: null, noaa: 8, noaa_risk: 'heavy precipitation',
        });
        expect(statePicksCsv().split('\n')[1]).toBe('2026-12-21,AL,6.51,7.26,17.0');
        expect(statePicksCsv({ noaa: true }).split('\n')[1]).toBe('2026-12-21,AL,6.51,7.26,17.0,,8.0,heavy precipitation');
    });

    it('predicts exactly 12 states above their usual, WA most and NV least, 4 at it, and the other 32 below it, no two by as much and no two predicted alike', () => {
        const rows = statePicksOf();
        const over = (row) => Number((row.predicted - row.usual).toFixed(2));
        const above = rows.filter((row) => row.predicted > row.usual).sort((a, b) => over(b) - over(a));
        const below = rows.filter((row) => row.predicted < row.usual).sort((a, b) => over(b) - over(a));

        expect(above.map((row) => row.state)).toEqual(['WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'WV', 'NC', 'ID', 'NV']);
        expect(above.map(over)).toEqual([5.54, 4.83, 4.12, 2.31, 1.46, 0.75, 0.68, 0.57, 0.43, 0.36, 0.24, 0.13]);
        expect(rows.filter((row) => row.predicted === row.usual).map((row) => row.state)).toEqual(['CO', 'DE', 'SD', 'WY']);
        expect(below).toHaveLength(32);
        expect([below[0].state, over(below[0]), below[31].state, over(below[31])]).toEqual(['AZ', -0.07, 'TX', -0.73]);
        expect(new Set(rows.map(over)).size).toBe(12 + 1 + 32);
        expect(new Set(rows.map((row) => row.predicted)).size).toBe(48);
    });

    it('writes usual and predicted to 2 decimals, as the real file does, and last week\'s count as a whole number with a point and a zero, 251 across the 48, Dec 7\'s alerts', () => {
        const rows = statePicksOf();

        linesOf(statePicksCsv()).forEach((line) => {
            expect(line.usual).toMatch(/^\d+\.\d[1-9]$/);
            expect(line.predicted).toMatch(/^\d+\.\d[1-9]$/);
            expect(line.last_week).toMatch(/^\d+\.0$/);
        });
        rows.forEach((row) => expect(Number.isInteger(row.last_week)).toBe(true));
        expect(rows.reduce((sum, row) => sum + row.last_week, 0)).toBe(251);
        expect(weatherTrackOf().pop()).toMatchObject({ week: '2026-12-07', alerts: 251 });
    });

    it('has NOAA\'s risk with noaa, in NOAA\'s words -- flooding likely in OR, flooding possible in CA and WA, heavy precipitation in 7, none in 36, and none given for MT and ND -- and nothing of NOAA\'s without, and is otherwise the same', () => {
        const rows = statePicksOf({ noaa: true });
        const at = (risk) => rows.filter((row) => row.noaa_risk === risk).map((row) => row.state);

        expect(at('none')).toHaveLength(36);
        expect(at('heavy precipitation')).toEqual(['AL', 'GA', 'ID', 'KY', 'MS', 'TN', 'WV']);
        expect(at('flooding possible')).toEqual(['CA', 'WA']);
        expect(at('flooding likely')).toEqual(['OR']);
        expect(at('flooding occurring or imminent')).toEqual([]);
        expect(at(null)).toEqual(['MT', 'ND']);
        rows.filter((row) => row.noaa_risk !== null).forEach((row) => expect(row.noaa).toEqual(expect.any(Number)));
        expect(rows.map((row) => ({ ...row, noaa: null, noaa_risk: null }))).toEqual(statePicksOf());
    });

    it('is format 15\'s file with noaa or more than one week: 8 columns, alerts, noaa and noaa_risk after format 14\'s, and 48 rows for each week', () => {
        [[{ noaa: true, weeks: 6 }, 288], [{ weeks: 6 }, 288], [{ weeks: 2 }, 96], [{ noaa: true }, 48]].forEach(([options, count]) => {
            const lines = statePicksCsv(options).split('\n');

            expect(lines[0]).toBe('week,state,usual,predicted,last_week,alerts,noaa,noaa_risk');
            expect(lines[0]).toBe(FORMAT_15_HEADER);
            expect(lines).toHaveLength(1 + count);
            lines.forEach((line) => expect(line.split(',')).toHaveLength(8));
            expect(statePicksOf(options)).toHaveLength(count);
        });
    });

    it('holds the newest weeks, the newest first, then in the order of the states\' two letters: with 6, each Monday from Dec 21 back to Nov 16', () => {
        const rows = statePicksOf({ noaa: true, weeks: 6 });

        expect([...new Set(rows.map((row) => row.week))]).toEqual(PICKED_WEEKS);
        PICKED_WEEKS.forEach((week, back) => {
            expect(rows.slice(back * 48, back * 48 + 48).map((row) => [row.week, row.state])).toEqual(CONTIGUOUS.map((state) => [week, state]));
            expect(new Date(`${week}T12:00:00Z`).getUTCDay()).toBe(1);
        });
        expect(statePicksOf({ weeks: 2 }).map((row) => row.week)).toEqual([...Array(48).fill('2026-12-21'), ...Array(48).fill('2026-12-14')]);
    });

    it('keeps the newest week as the file of that week alone has it, whatever the number of weeks', () => {
        const newest = (rows) => rows.filter((row) => row.week === '2026-12-21');

        expect(newest(statePicksOf({ weeks: 6 }))).toEqual(statePicksOf());
        expect(newest(statePicksOf({ noaa: true, weeks: 6 }))).toEqual(statePicksOf({ noaa: true }));
    });

    it('has no alerts for the two newest weeks, which aren\'t over, and gives Dec 7 the alerts the newest week carries forward as last week, 251 across the 48', () => {
        const rows = statePicksOf({ noaa: true, weeks: 6 });
        const week = (monday) => rows.filter((row) => row.week === monday);

        week('2026-12-21').concat(week('2026-12-14')).forEach((row) => expect(row.alerts).toBeNull());
        expect(week('2026-12-07').map((row) => [row.state, row.alerts])).toEqual(week('2026-12-21').map((row) => [row.state, row.last_week]));
        expect(week('2026-12-07').reduce((sum, row) => sum + row.alerts, 0)).toBe(251);
        expect(weatherTrackOf().pop()).toMatchObject({ week: '2026-12-07', alerts: 251 });
        rows.filter((row) => row.week <= '2026-12-07').forEach((row) => {
            expect(Number.isInteger(row.alerts)).toBe(true);
            expect(row.alerts).toBeGreaterThanOrEqual(0);
        });
    });

    it('has no NOAA\'s count or risk on Nov 30, which NOAA issued no outlook for, and on every other week with noaa its count and the newest week\'s risks', () => {
        const rows = statePicksOf({ noaa: true, weeks: 6 });
        const risks = statePicksOf({ noaa: true }).map((row) => row.noaa_risk);

        PICKED_WEEKS.forEach((week) => {
            const picks = rows.filter((row) => row.week === week);

            if (week === '2026-11-30') {
                picks.forEach((row) => expect([row.noaa, row.noaa_risk]).toEqual([null, null]));
            } else {
                expect(picks.map((row) => row.noaa_risk)).toEqual(risks);
                picks.filter((row) => row.noaa_risk !== null).forEach((row) => expect(row.noaa).toEqual(expect.any(Number)));
            }
        });
    });

    it('gives MT and ND, the states NOAA gave no risk, no NOAA\'s count in any week either, as an empty risk means no NOAA data', () => {
        const rows = statePicksOf({ noaa: true, weeks: 6 });

        expect(rows.filter((row) => row.noaa_risk === null && row.week !== '2026-11-30').map((row) => row.state)).toEqual(Array(5).fill(['MT', 'ND']).flat());
        rows.filter((row) => row.noaa_risk === null).forEach((row) => expect(row.noaa).toBeNull());
    });

    it('gives each week the alerts two weeks before it as its last week, as the real file does, wherever that week is in the file', () => {
        const rows = statePicksOf({ weeks: 6 });
        const alerts = new Map(rows.map((row) => [`${row.week} ${row.state}`, row.alerts]));
        const twoBack = rows.filter((row) => alerts.has(`${weeksAfter(row.week, -2)} ${row.state}`));

        expect(twoBack).toHaveLength(4 * 48);
        twoBack.forEach((row) => expect(row.last_week).toBe(alerts.get(`${weeksAfter(row.week, -2)} ${row.state}`)));
        rows.forEach((row) => expect(row.last_week).toEqual(expect.any(Number)));
    });

    it('gives AL\'s 6 weeks with noaa: predicted 7.26 the newest week, NOAA 8, and on Dec 7, the newest that is over, 6.82 against NOAA\'s 6.1 and 17 alerts', () => {
        expect(statePicksOf({ noaa: true, weeks: 6 }).filter((row) => row.state === 'AL').map((row) => [row.week, row.predicted, row.noaa, row.alerts])).toEqual([
            ['2026-12-21', 7.26, 8, null],
            ['2026-12-14', 7.04, 7, null],
            ['2026-12-07', 6.82, 6.1, 17],
            ['2026-11-30', 6.61, null, 8],
            ['2026-11-23', 6.39, 6.4, 9],
            ['2026-11-16', 6.17, 5.6, 5],
        ]);
    });

    it('has nothing of NOAA\'s on any week without noaa, and is otherwise the same as with it', () => {
        const without = statePicksOf({ weeks: 6 });

        without.forEach((row) => expect([row.noaa, row.noaa_risk]).toEqual([null, null]));
        expect(statePicksOf({ noaa: true, weeks: 6 }).map((row) => ({ ...row, noaa: null, noaa_risk: null }))).toEqual(without);
        linesOf(statePicksCsv({ weeks: 6 })).forEach((line) => expect([line.noaa, line.noaa_risk]).toEqual(['', '']));
    });

    it('predicts each state a little lower each week back, and writes alerts as a whole number with a point and a zero, and NOAA\'s count to a tenth, as the trainer writes a float, each empty where there is none', () => {
        const rows = statePicksOf({ weeks: 6 });

        linesOf(statePicksCsv({ noaa: true, weeks: 6 })).forEach((line) => {
            expect(line.alerts).toMatch(/^(\d+\.0)?$/);
            expect(line.noaa).toMatch(/^(\d+\.\d)?$/);
        });
        CONTIGUOUS.forEach((state) => {
            const predicted = rows.filter((row) => row.state === state).map((row) => row.predicted);

            expect(predicted).toEqual(predicted.slice().sort((a, b) => b - a));
            expect(predicted[5]).toBeLessThan(predicted[0]);
        });
    });

    it('is the real worker\'s reading of its csv, written newest week first, then in the order of the states\' two letters, and agrees with it line by line', () => {
        [{}, { noaa: true }, { weeks: 6 }, { noaa: true, weeks: 6 }].forEach((options) => {
            const csv = statePicksCsv(options);
            const rows = statePicksOf(options);
            const lines = linesOf(csv);

            expect(rows).toEqual(run({ kind: 'state-picks', report: csv }).rows);
            expect(lines).toHaveLength(rows.length);
            lines.forEach((line, at) => {
                expect(rows[at]).toEqual({
                    week: line.week,
                    state: line.state,
                    usual: Number(line.usual),
                    predicted: Number(line.predicted),
                    last_week: numberIn(line.last_week),
                    alerts: numberIn(line.alerts),
                    noaa: numberIn(line.noaa),
                    noaa_risk: line.noaa_risk || null,
                });
            });
        });
    });
});

describe('format14ListingOf and format13Of (#370)', () => {
    it('is format 13\'s listing with every model in the finance category, and the task of weather alerts and its model added', () => {
        const listing = format14ListingOf();
        const thirteen = format13ListingOf();

        expect(listing.format_version).toBe(14);
        expect(listing.average_days).toBe(20);
        expect(listing).not.toHaveProperty('average_weeks');
        expect(listing.types).toEqual(MODEL_TYPES);
        expect(listing.categories).toEqual(MODEL_CATEGORIES);
        expect(listing.tasks.map((task) => task.id)).toEqual(['home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'weather-alerts']);
        expect(listing.tasks[5]).toEqual(WEATHER_TASK);
        expect(listing.models).toEqual(thirteen.models.map((model) => ({ ...model, category: 'finance' })).concat([weatherModelOf()]));
    });

    it('puts 12 models in the finance category and 1, the weather model alone, in the weather category, it alone with no average_days, and every model\'s task among the tasks', () => {
        const { models, tasks } = format14ListingOf();

        expect(MODEL_CATEGORIES.map((category) => [category.name, models.filter((model) => model.category === category.id).length])).toEqual([
            ['Finance', 12],
            ['Weather', 1],
        ]);
        expect(models.filter((model) => model.category === 'weather').map((model) => model.name)).toEqual(['linear-flood-alerts']);
        expect(models.filter((model) => !('average_days' in model)).map((model) => model.name)).toEqual(['linear-flood-alerts']);
        expect(models.some((model) => 'noaa' in model)).toBe(false);
        expect(models.every((model) => tasks.some((task) => task.id === model.task))).toBe(true);
    });

    it.each(['none', 'twenty', 'both'])('carries format 13\'s pairs models with results of %p', (results) => {
        const pairs = (listing) => listing.models.filter((model) => model.task === 'option-pairs').map(({ category, ...model }) => model);

        expect(pairs(format14ListingOf(results))).toEqual(pairs(format13ListingOf(results)));
    });

    it('is taken by format13Of back to format 13\'s, but for no categories, as the worker hands a listing before format 14', () => {
        ['none', 'both'].forEach((results) => {
            expect(format13Of(format14ListingOf(results))).toEqual({ ...format13ListingOf(results), categories: [] });
        });
    });

    it('is left with no category, no weather task or model, and format 13 by format13Of, which changes nothing of what it is handed', () => {
        const listing = format14ListingOf();
        const before = JSON.stringify(listing);
        const thirteen = format13Of(listing);

        expect(thirteen.format_version).toBe(13);
        expect(thirteen.tasks.map((task) => task.id)).not.toContain('weather-alerts');
        expect(thirteen.models).toHaveLength(12);
        thirteen.models.forEach((model) => {
            expect(model).not.toHaveProperty('category');
            expect(model.task).not.toBe('weather-alerts');
        });
        expect(JSON.stringify(listing)).toBe(before);
    });
});
