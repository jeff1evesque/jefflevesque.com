/**
 * weather-fixtures.test.js: what the weather model's fixtures promise (#370),
 * which the pages' tests stand on.
 *
 * Format 14's listing gives every model a category -- format 13's 12 models
 * finance, and linear-flood-alerts weather -- and names the two, and
 * format13Of takes away all format 14 added. The weather model's history, its
 * track record and its newest predictions are the real worker's reading of
 * their csv: 7 Monday nights, 2 of which went live; 4 scored weeks, whose
 * averages are the listing's -- 0.912 against usual's 1.016 and last week's
 * 1.145, and NOAA's 1.036 over the 3 weeks it issued an outlook for; and the
 * 48 contiguous states, 12 of them predicted above their usual.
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
// a csv cell's number, or null for an empty one
//
function numberIn(cell) {
    return cell === '' ? null : Number(cell);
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

describe('weatherModelOf (#370)', () => {
    it('is the real worker\'s reading of the api\'s listing: a linear regression in the weather category, of 4 scored weeks of 13, with no holds', () => {
        const model = weatherModelOf();

        expect(model).toEqual({
            name: 'linear-flood-alerts',
            task: 'weather-alerts',
            type: 'linear',
            category: 'weather',
            description: 'Linear regression on each state’s last 4 weeks of flood alerts and the time of year',
            started: '2026-11-02',
            retired: null,
            scored_days: 4,
            average_days: 13,
            live: { since: '2026-11-30', kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null },
            attempts: { total: 7, went_live: 2 },
            score: { loss: 0.912, ...NO_STOCK },
            baseline: { loss: 1.016, ...NO_STOCK },
            noaa: { weeks: 3, loss: 1.036, model_loss: 0.9247 },
            down: null,
            behind: [],
        });
        expect(model).not.toHaveProperty('holds');

        //
        // its live version's weeks are every Monday from its first to its last,
        // both in: 563, 550 to train on and 13 to decide when to stop
        //
        const { training, stopping, first, last } = model.live.days;

        expect((Date.parse(`${last}T12:00:00Z`) - Date.parse(`${first}T12:00:00Z`)) / (7 * 24 * 60 * 60 * 1000) + 1).toBe(training + stopping);
        expect(MODEL_TYPES.map((type) => type.id)).toContain(model.type);
        expect(MODEL_CATEGORIES.map((category) => category.id)).toContain(model.category);
    });

    it('scores what its track record\'s newest week averages, and NOAA\'s numbers on the 3 weeks NOAA issued an outlook for', () => {
        const model = weatherModelOf();
        const rows = weatherTrackOf();
        const last = rows[rows.length - 1];
        const outlooks = rows.filter((row) => row.noaa.loss !== null);
        const modelOnThem = outlooks.reduce((sum, row) => sum + row.score.loss, 0) / outlooks.length;

        expect(model.scored_days).toBe(rows.length);
        expect(last.average_counts.loss).toBe(4);
        expect(model.score.loss).toBeCloseTo(last.average.loss, 10);
        expect(model.baseline.loss).toBeCloseTo(last.baseline_average.loss, 10);
        expect(model.noaa.weeks).toBe(outlooks.length);
        expect(model.noaa.loss).toBeCloseTo(last.noaa_average.loss, 10);
        expect(model.noaa.model_loss).toBeCloseTo(modelOnThem, 4);
    });

    it('has 11% fewer misses than NOAA\'s outlook, and is 0.104 better than usual and 0.233 better than last week', () => {
        const { score, noaa } = weatherModelOf();
        const last = weatherTrackOf().pop();

        expect(Math.round((100 * (noaa.loss - noaa.model_loss)) / noaa.loss)).toBe(11);
        expect(last.usual_average.loss - score.loss).toBeCloseTo(0.104, 10);
        expect(last.last_week_average.loss - score.loss).toBeCloseTo(0.233, 10);
    });

    it('agrees with its history: 2 of its 7 attempts went live, the live one Nov 30\'s, and it started on its first night', () => {
        const model = weatherModelOf();
        const nights = weatherHistoryOf();
        const went = nights.filter((night) => night.went_live);

        expect(model.attempts).toEqual({ total: nights.length, went_live: went.length });
        expect(model.live.since).toBe(went[went.length - 1].day);
        expect(model.started).toBe(nights[0].day);
    });

    it('takes overrides in place of any field, and leaves the rest', () => {
        const model = weatherModelOf({ scored_days: 13, noaa: null });

        expect(model).toEqual({ ...weatherModelOf(), scored_days: 13, noaa: null });
    });
});

describe('weatherTrackOf (#370)', () => {
    it('holds 4 scored weeks by default, Nov 16 to Dec 7, each its Monday, scored on 48 states and predicted by Nov 2\'s version', () => {
        const rows = weatherTrackOf();

        expect(rows.map((row) => [row.day, row.week, row.version, row.states])).toEqual([
            ['2026-11-16', '2026-11-16', '20261102_linear-flood-alerts', 48],
            ['2026-11-23', '2026-11-23', '20261102_linear-flood-alerts', 48],
            ['2026-11-30', '2026-11-30', '20261102_linear-flood-alerts', 48],
            ['2026-12-07', '2026-12-07', '20261102_linear-flood-alerts', 48],
        ]);
        rows.forEach((row) => expect(new Date(`${row.week}T12:00:00Z`).getUTCDay()).toBe(1));
    });

    it('scores each week as the issue does, the baseline usual\'s, the lower guess, and NOAA\'s none the week of Nov 23', () => {
        const rows = weatherTrackOf();
        const losses = (set) => rows.map((row) => row[set].loss);

        expect(losses('score')).toEqual([0.981, 0.874, 0.937, 0.856]);
        expect(losses('usual')).toEqual([1.052, 0.988, 1.031, 0.993]);
        expect(losses('last_week')).toEqual([1.204, 1.087, 1.162, 1.127]);
        expect(losses('baseline')).toEqual(losses('usual'));
        expect(losses('noaa')).toEqual([1.041, null, 1.024, 1.043]);
        rows.forEach((row) => expect(row.score).toEqual({ loss: row.score.loss, ...NO_STOCK }));
    });

    it('averages 0.912, 1.016 and 1.145 at its newest week, and NOAA\'s 1.036 over the 3 weeks with an outlook', () => {
        const last = weatherTrackOf().pop();

        expect(last.average.loss).toBeCloseTo(0.912, 10);
        expect(last.baseline_average.loss).toBeCloseTo(1.016, 10);
        expect(last.usual_average.loss).toBeCloseTo(1.016, 10);
        expect(last.last_week_average.loss).toBeCloseTo(1.145, 10);
        expect(last.noaa_average.loss).toBeCloseTo(1.036, 10);
    });

    it('is the real worker\'s reading of its csv over 13 weeks, and agrees with it week by week', () => {
        [4, 9].forEach((count) => {
            const rows = weatherTrackOf(count);
            const lines = linesOf(weatherTrackCsv(count));

            expect(rows).toEqual(run({ kind: 'track-record', report: weatherTrackCsv(count), average_days: 13 }).rows);
            expect(lines).toHaveLength(count);
            lines.forEach((line, at) => {
                expect([rows[at].week, rows[at].version, rows[at].states]).toEqual([line.week, line.version, Number(line.states)]);
                expect([rows[at].score.loss, rows[at].baseline.loss, rows[at].usual.loss, rows[at].last_week.loss, rows[at].noaa.loss])
                    .toEqual([line.loss, line.baseline_loss, line.usual_loss, line.last_week_loss, line.noaa_loss].map(numberIn));
            });
        });
        expect(weatherTrackCsv().split('\n')[0]).toBe('week,version,states,loss,baseline_loss,usual_loss,last_week_loss,noaa_loss');
    });

    it('goes on past 4 weeks with made-up ones a week apart, from Dec 14 predicted by Nov 30\'s version, every fourth from Nov 23 with no outlook', () => {
        const rows = weatherTrackOf(9);

        expect(rows.slice(0, 4)).toEqual(weatherTrackOf());
        expect(rows.map((row) => row.week)).toEqual([
            '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11',
        ]);
        expect(rows.slice(4).map((row) => row.version)).toEqual(Array(5).fill('20261130_linear-flood-alerts'));
        expect(rows.map((row) => row.noaa.loss === null)).toEqual([false, true, false, false, false, true, false, false, false]);
        expect(rows[4].score.loss).toBe(0.977);
        rows.forEach((row) => expect(row.baseline.loss).toBe(Math.min(row.usual.loss, row.last_week.loss)));
    });

    it('averages over the newest 13 weeks once it has more', () => {
        const rows = weatherTrackOf(18);

        expect(rows.map((row) => row.average_counts.loss)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 13, 13, 13, 13, 13]);
    });

    it('has no rows with no weeks, its csv a header alone', () => {
        expect(weatherTrackOf(0)).toEqual([]);
        expect(weatherTrackCsv(0)).toBe('week,version,states,loss,baseline_loss,usual_loss,last_week_loss,noaa_loss');
    });
});

describe('weatherHistoryOf (#370)', () => {
    it('holds 7 Monday nights, Nov 2 to Dec 14, each a weekly retrain of the week 14 days later', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => [night.day, night.week, night.kind])).toEqual([
            ['2026-11-02', '2026-11-16', 'weekly'],
            ['2026-11-09', '2026-11-23', 'weekly'],
            ['2026-11-16', '2026-11-30', 'weekly'],
            ['2026-11-23', '2026-12-07', 'weekly'],
            ['2026-11-30', '2026-12-14', 'weekly'],
            ['2026-12-07', '2026-12-21', 'weekly'],
            ['2026-12-14', '2026-12-28', 'weekly'],
        ]);
    });

    it('lets Nov 2\'s and Nov 30\'s go live, ahead of the baseline, and keeps the rest back behind it', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => [night.went_live, night.reason])).toEqual([
            [true, 'ahead_of_baseline'],
            [false, 'behind_baseline'],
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

    it('names each night\'s version, tested the same night, and gives the first no version in charge', () => {
        const nights = weatherHistoryOf();

        expect(nights.map((night) => night.version)).toEqual(nights.map((night) => `${night.day.replace(/-/g, '')}_linear-flood-alerts`));
        expect(nights.map((night) => night.tested)).toEqual(nights.map((night) => night.day));
        expect(nights.map((night) => night.charge)).toEqual([null, '2026-11-02', '2026-11-02', '2026-11-02', '2026-11-02', '2026-11-30', '2026-11-30']);
        expect(nights[0].live.loss).toBeNull();
        expect(nights.slice(1).every((night) => night.live.loss !== null)).toBe(true);
    });

    it('predicts, after the track record\'s newest week, the 3 weeks not in yet, Dec 14 to Dec 28', () => {
        const newest = weatherTrackOf().pop().week;

        expect(weatherHistoryOf().map((night) => night.week).filter((week) => week > newest)).toEqual(['2026-12-14', '2026-12-21', '2026-12-28']);
    });

    it('is the real worker\'s reading of its csv, and agrees with it night by night', () => {
        const nights = weatherHistoryOf();
        const lines = linesOf(weatherHistoryCsv());

        expect(nights).toEqual(run({ kind: 'history', report: weatherHistoryCsv() }).rows);
        expect(lines).toHaveLength(nights.length);
        lines.forEach((line, at) => {
            expect([nights[at].day, nights[at].week, nights[at].kind, String(nights[at].went_live), nights[at].reason, nights[at].version, nights[at].started])
                .toEqual([line.day, line.week, line.kind, line.went_live, line.reason, line.attempt, line.started]);
            expect([nights[at].attempt.loss, nights[at].live.loss, nights[at].baseline.loss, nights[at].usual.loss, nights[at].last_week.loss])
                .toEqual([line.attempt_loss, line.live_loss, line.baseline_loss, line.usual_loss, line.last_week_loss].map(numberIn));
            expect([nights[at].training_seconds, nights[at].total_seconds]).toEqual([Number(line.training_seconds), Number(line.total_seconds)]);
        });
    });
});

describe('statePicksOf (#370)', () => {
    it('holds the 48 contiguous states -- no AK, HI or DC -- in the order of their two letters, made Mon Dec 14 for the week of Dec 28', () => {
        const rows = statePicksOf();

        expect(rows.map((row) => row.state)).toEqual(CONTIGUOUS);
        rows.forEach((row) => expect([row.day, row.week]).toEqual(['2026-12-14', '2026-12-28']));
    });

    it('predicts exactly 12 states above their usual, WA most and NV least, none tied, and 4 at it', () => {
        const rows = statePicksOf();
        const above = rows.filter((row) => row.predicted > row.usual).sort((a, b) => (b.predicted - b.usual) - (a.predicted - a.usual));
        const over = above.map((row) => Number((row.predicted - row.usual).toFixed(1)));

        expect(above.map((row) => row.state)).toEqual(['WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'WV', 'NC', 'ID', 'NV']);
        expect(over).toEqual([2.9, 2.6, 2.3, 1.2, 1.1, 0.9, 0.8, 0.7, 0.6, 0.4, 0.3, 0.2]);
        expect(rows.filter((row) => row.predicted === row.usual).map((row) => row.state)).toEqual(['CO', 'DE', 'SD', 'WY']);
        expect(rows.find((row) => row.state === 'WA')).toEqual({
            day: '2026-12-14', week: '2026-12-28', state: 'WA', usual: 7.2, predicted: 10.1, last_week: 12, noaa_risk: 'moderate',
        });
    });

    it('gives usual and predicted to 1 decimal, and last week\'s count as a whole number', () => {
        statePicksOf().forEach((row) => {
            expect(Number(row.usual.toFixed(1))).toBe(row.usual);
            expect(Number(row.predicted.toFixed(1))).toBe(row.predicted);
            expect(Number.isInteger(row.last_week)).toBe(true);
        });
    });

    it('mixes NOAA\'s risks: none in 36 states, slight in 7, moderate in CA and WA, high in OR, and none given for MT and ND', () => {
        const rows = statePicksOf();
        const at = (risk) => rows.filter((row) => row.noaa_risk === risk).map((row) => row.state);

        expect(at('none')).toHaveLength(36);
        expect(at('slight')).toEqual(['AL', 'GA', 'ID', 'KY', 'MS', 'TN', 'WV']);
        expect(at('moderate')).toEqual(['CA', 'WA']);
        expect(at('high')).toEqual(['OR']);
        expect(at(null)).toEqual(['MT', 'ND']);
    });

    it('is the real worker\'s reading of its csv, written in the order of the states\' names, and agrees with it state by state', () => {
        const rows = statePicksOf();
        const lines = linesOf(statePicksCsv());

        expect(rows).toEqual(run({ kind: 'state-picks', report: statePicksCsv() }).rows);
        expect(lines.map((line) => line.state).slice(0, 4)).toEqual(['AL', 'AZ', 'AR', 'CA']);
        expect(lines.map((line) => line.state).sort()).toEqual(CONTIGUOUS);
        expect(statePicksCsv()).toContain('\n2026-12-14,2026-12-28,WA,7.2,10.1,12,moderate\n');
        lines.forEach((line) => {
            const row = rows.find((each) => each.state === line.state);

            expect(row).toEqual({
                day: line.day,
                week: line.week,
                state: line.state,
                usual: Number(line.usual),
                predicted: Number(line.predicted),
                last_week: Number(line.last_week),
                noaa_risk: line.noaa_risk || null,
            });
            expect(line.usual).toMatch(/^\d+\.\d$/);
            expect(line.predicted).toMatch(/^\d+\.\d$/);
        });
    });
});

describe('format14ListingOf and format13Of (#370)', () => {
    it('is format 13\'s listing with every model in the finance category, and the task of weather alerts and its model added', () => {
        const listing = format14ListingOf();
        const thirteen = format13ListingOf();

        expect(listing.format_version).toBe(14);
        expect(listing.average_days).toBe(20);
        expect(listing.average_weeks).toBe(13);
        expect(listing.types).toEqual(MODEL_TYPES);
        expect(listing.categories).toEqual(MODEL_CATEGORIES);
        expect(listing.tasks.map((task) => task.id)).toEqual(['home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'weather-alerts']);
        expect(listing.tasks[5]).toEqual(WEATHER_TASK);
        expect(listing.models).toEqual(thirteen.models.map((model) => ({ ...model, category: 'finance' })).concat([weatherModelOf()]));
    });

    it('puts 12 models in the finance category and 1, the weather model alone, in the weather category, every model\'s task among the tasks', () => {
        const { models, tasks } = format14ListingOf();

        expect(MODEL_CATEGORIES.map((category) => [category.name, models.filter((model) => model.category === category.id).length])).toEqual([
            ['Finance', 12],
            ['Weather', 1],
        ]);
        expect(models.filter((model) => model.category === 'weather').map((model) => model.name)).toEqual(['linear-flood-alerts']);
        expect(models.filter((model) => 'noaa' in model).map((model) => model.name)).toEqual(['linear-flood-alerts']);
        expect(models.every((model) => tasks.some((task) => task.id === model.task))).toBe(true);
    });

    it.each(['none', 'twenty', 'both'])('carries format 13\'s pairs models with results of %p', (results) => {
        const pairs = (listing) => listing.models.filter((model) => model.task === 'option-pairs').map(({ category, ...model }) => model);

        expect(pairs(format14ListingOf(results))).toEqual(pairs(format13ListingOf(results)));
    });

    it('is taken by format13Of back to format 13\'s, but for no categories and no average_weeks, as the worker hands a listing before format 14', () => {
        ['none', 'both'].forEach((results) => {
            expect(format13Of(format14ListingOf(results))).toEqual({ ...format13ListingOf(results), categories: [], average_weeks: null });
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
