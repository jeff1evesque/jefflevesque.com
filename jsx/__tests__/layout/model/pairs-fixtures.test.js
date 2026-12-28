/**
 * pairs-fixtures.test.js: what the option-pairs models' fixtures promise (#365),
 * which the pages' tests stand on.
 *
 * Format 13's listing gives every model a type -- 8 graph neural networks, 1
 * recurrent neural network, 2 linear regressions and 1 formula -- and format12Of
 * takes away all format 13 added. A pairs model comes before any result, with
 * 20-day results only and with both, its scores those the real worker reads off
 * the api's listing and those its track record averages. Its history, its track
 * record and its newest pairs are the real worker's reading of their csv: the
 * newest check that went live was tested on the nights, and scored the figures,
 * that its page shows before its first results; the newest 10 nights have no
 * 30-day results yet; and the pairs come in rank order, a stock outside the 100
 * with no rank and no chance. Their file is an admin's, which has the prices
 * (#378).
 */

import modelReport from '../../../import/worker/model/report.js';
import { marketHoliday } from '../../../import/general/market-calendar.js';
import {
    MODEL_TYPES,
    PAIRS_TASK,
    format12ListingOf,
    format12Of,
    format13ListingOf,
    minutesListingOf,
    pairPicksCsv,
    pairPicksOf,
    pairsHistoryCsv,
    pairsHistoryOf,
    pairsModelOf,
    pairsTrackCsv,
    pairsTrackOf,
    pricesModelOf,
} from '../../../test-support/model-fixtures.js';

//
// the three pairs models, the formula first, as the listing gives them
//
const PAIRS_MODELS = ['tables-pairs', 'tables-pairs-trained', 'tables-pairs-lstm'];
const TRAINED = ['tables-pairs-trained', 'tables-pairs-lstm'];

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
// whether the market opens on a 'YYYY-MM-DD' day: a weekday that isn't a market
// holiday
//
function opens(day) {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();

    return weekday !== 0 && weekday !== 6 && marketHoliday(day) === null;
}

//
// a pairs model as the api's listing gives it, from pairsModelOf's: each set of
// scores the task's four alone, which the worker reads the rest beside as none,
// and no `average_days`, which the worker takes from the listing
//
function entryOf(model) {
    const four = (scores) => (scores ? Object.fromEntries(PAIRS_TASK.scores.map((score) => [score, scores[score]])) : null);
    const { average_days, ...entry } = model;
    const holds = {};

    Object.keys(model.holds).forEach((key) => {
        holds[key] = { days: model.holds[key].days, score: four(model.holds[key].score), baseline: four(model.holds[key].baseline) };
    });

    return { ...entry, score: four(model.score), baseline: four(model.baseline), holds: holds };
}

//
// the newest night of a model's history that went live
//
function wentLive(name) {
    return pairsHistoryOf(name).filter((night) => night.went_live).pop();
}

describe('format13ListingOf (#365)', () => {
    it('gives every model a type: 8 graph neural networks, 1 recurrent neural network, 2 linear regressions and 1 formula', () => {
        const { models } = format13ListingOf();

        expect(MODEL_TYPES.map((type) => [type.name, models.filter((model) => model.type === type.id).length])).toEqual([
            ['Graph neural network', 8],
            ['Recurrent neural network', 1],
            ['Linear regression', 2],
            ['Formula', 1],
        ]);
        expect(models).toHaveLength(12);
    });

    it('makes tables-gnn-prices the one linear regression of today\'s nine models, and the rest graph neural networks', () => {
        const today = format13ListingOf().models.filter((model) => model.task !== PAIRS_TASK.id);

        expect(today.map((model) => model.name).sort()).toEqual([
            'pt-gnn', 'pt-options', 'tables-gnn', 'tables-gnn-prices', 'tables-gnn-rates',
            'tables-housing', 'tables-minutes', 'tables-options', 'tables-options-rates',
        ]);
        expect(today.filter((model) => model.type !== 'gnn').map((model) => [model.name, model.type])).toEqual([['tables-gnn-prices', 'linear']]);
    });

    it('makes tables-pairs a formula, tables-pairs-trained a linear regression and tables-pairs-lstm a recurrent neural network', () => {
        const pairs = format13ListingOf().models.filter((model) => model.task === PAIRS_TASK.id);

        expect(pairs.map((model) => [model.name, model.type])).toEqual([
            ['tables-pairs', 'formula'],
            ['tables-pairs-trained', 'linear'],
            ['tables-pairs-lstm', 'rnn'],
        ]);
    });

    it('leaves tables-gnn-prices and the three pairs models once graph neural networks are hidden', () => {
        const shown = format13ListingOf().models.filter((model) => model.type !== 'gnn');

        expect(shown.map((model) => model.name).sort()).toEqual(['tables-gnn-prices', 'tables-pairs', 'tables-pairs-lstm', 'tables-pairs-trained']);
    });

    it('is format 13, naming the types in their order and its tasks by id, option pairs among them', () => {
        const listing = format13ListingOf();

        expect(listing.format_version).toBe(13);
        expect(listing.average_days).toBe(20);
        expect(listing.types).toEqual(MODEL_TYPES);
        expect(listing.tasks.map((task) => task.id)).toEqual(['home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks']);
        expect(listing.tasks.find((task) => task.id === PAIRS_TASK.id)).toEqual(PAIRS_TASK);
        expect(PAIRS_TASK.scores).toEqual(['loss', 'top10_right', 'top10_gain', 'top10_wins']);
        expect(listing.models.every((model) => listing.tasks.some((task) => task.id === model.task))).toBe(true);
    });

    it('carries today\'s models as format12ListingOf and the #361 builders give them, each beside its type', () => {
        const { models } = format13ListingOf();
        const untyped = (name) => {
            const { type, ...model } = models.find((each) => each.name === name);

            return model;
        };

        format12ListingOf().models.forEach((model) => expect(untyped(model.name)).toEqual(model));
        expect(untyped('tables-gnn-prices')).toEqual(pricesModelOf());
        expect(untyped('tables-minutes')).toEqual(minutesListingOf().models[0]);
    });

    it('gives its pairs models the results asked for, both by default', () => {
        ['none', 'twenty', 'both'].forEach((results) => {
            const pairs = format13ListingOf(results).models.filter((model) => model.task === PAIRS_TASK.id);

            expect(pairs).toEqual(PAIRS_MODELS.map((name) => pairsModelOf(name, results)));
        });
        expect(format13ListingOf()).toEqual(format13ListingOf('both'));
    });
});

describe('format12Of (#365)', () => {
    it('takes out the types, each model\'s type, and the task of option pairs with its models, at format 12', () => {
        const twelve = format12Of(format13ListingOf());

        expect(twelve.format_version).toBe(12);
        expect(twelve.types).toEqual([]);
        expect(twelve.models.filter((model) => 'type' in model)).toEqual([]);
        expect(twelve.models.filter((model) => model.task === PAIRS_TASK.id)).toEqual([]);
        expect(twelve.models).toHaveLength(9);
        expect(twelve.tasks.map((task) => task.id)).toEqual(['home-values', 'next-5-minutes', 'next-day-move', 'option-picks']);
    });

    it('leaves the rest of each model, and the listing it was handed, as they were', () => {
        const thirteen = format13ListingOf();
        const twelve = format12Of(thirteen);

        expect(twelve.average_days).toBe(20);
        expect(twelve.tasks).toEqual(thirteen.tasks.filter((task) => task.id !== PAIRS_TASK.id));
        expect(twelve.models).toEqual(thirteen.models.filter((model) => model.task !== PAIRS_TASK.id).map(({ type, ...model }) => model));
        expect(thirteen.format_version).toBe(13);
        expect(thirteen.types).toEqual(MODEL_TYPES);
        expect(thirteen.models.every((model) => typeof model.type === 'string')).toBe(true);
        expect(thirteen.models).toHaveLength(12);
    });
});

describe('pairsModelOf (#365)', () => {
    it('before any result: no scored night and no scores, so New, live since the night of Mon Dec 14', () => {
        const model = pairsModelOf('tables-pairs', 'none');

        expect(model).toMatchObject({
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
        });
        expect(model.holds).toEqual({
            '20d': { days: 0, score: null, baseline: null },
            '30d': { days: 0, score: null, baseline: null },
        });
        expect(model.behind.map((check) => [check.hold, check.days, check.in_a_row, check.limit])).toEqual([
            [20, 1, null, 5], [20, 5, null, 10], [20, 20, null, 5],
            [30, 1, null, 5], [30, 5, null, 10], [30, 20, null, 5],
        ]);
    });

    it('is tables-pairs before any result unless asked otherwise', () => {
        expect(pairsModelOf()).toEqual(pairsModelOf('tables-pairs', 'none'));
    });

    it('with 20-day results only: 10 nights, 7.1 of 10 right against a coin flip\'s 5, so still New, and none on the 30-day hold', () => {
        const model = pairsModelOf('tables-pairs', 'twenty');
        const twenty = model.holds['20d'];

        expect(model.scored_days).toBe(10);
        expect(model.scored_days).toBeLessThan(model.average_days);
        expect(twenty.days).toBe(10);
        expect(twenty.score.top10_right).toBeCloseTo(7.1, 10);
        expect(twenty.score.top10_gain).toBeCloseTo(0.142, 10);
        expect(twenty.baseline.top10_right).toBe(5);
        expect(twenty.baseline.top10_gain).toBeCloseTo(-0.029, 10);
        expect(model.holds['30d']).toEqual({ days: 0, score: null, baseline: null });
        expect(model.score).toEqual(twenty.score);
        expect(model.baseline).toEqual(twenty.baseline);
        expect(model.behind.map((check) => check.in_a_row)).toEqual([0, 0, null, null, null, null]);
    });

    it('with both: Live, its own scores the 20-day hold\'s of its newest 20 nights of 24, and 14 nights on the 30-day hold', () => {
        const model = pairsModelOf('tables-pairs', 'both');
        const thirty = model.holds['30d'];

        expect(model.scored_days).toBe(24);
        expect(model.scored_days).toBeGreaterThanOrEqual(model.average_days);
        expect([model.holds['20d'].days, thirty.days]).toEqual([24, 14]);
        expect(model.score).toEqual(model.holds['20d'].score);
        expect(model.score.top10_right).toBeCloseTo(7.1, 10);
        expect(thirty.score.top10_right).toBeCloseTo(7.5, 10);
        expect(thirty.score.top10_gain).toBeCloseTo(0.3366, 4);
        expect(thirty.baseline.top10_gain).toBeCloseTo(0.0188, 4);
        expect(model.behind.map((check) => check.in_a_row)).toEqual([0, 0, 0, 0, 0, null]);
    });

    it('gives each set of scores the task\'s four, and the stock scores and loss\'s parts as none, as the worker reads a listing', () => {
        const { score, holds } = pairsModelOf('tables-pairs', 'both');
        const none = ['auc_up', 'auc_beats', 'acc_up', 'up_log_loss', 'beats_log_loss', 'move_pinball'];

        [score, holds['20d'].baseline, holds['30d'].score].forEach((scores) => {
            expect(Object.keys(scores).sort()).toEqual(none.concat(PAIRS_TASK.scores).sort());
            none.forEach((key) => expect(scores[key]).toBeNull());
        });
    });

    it('gives the trained two their types, descriptions and weekly versions of 500 days, 1 of 3 attempts live', () => {
        const weekly = { since: '2026-12-14', went_live_on: null, kind: 'weekly', days: { training: 500, stopping: 0, first: '2024-10-04', last: '2026-10-02' }, fine_tune: null };

        expect(pairsModelOf('tables-pairs-trained')).toMatchObject({
            type: 'linear',
            description: 'tables-pairs, with each stock’s usual move adjusted by a linear regression on 19 numbers about its past moves, learned from about two years of daily prices',
            live: weekly,
            attempts: { total: 3, went_live: 1 },
        });
        expect(pairsModelOf('tables-pairs-lstm')).toMatchObject({
            type: 'rnn',
            description: 'tables-pairs, with each stock’s usual move adjusted by a recurrent neural network that reads its last 250 days of moves, learned from about two years of daily prices',
            live: weekly,
            attempts: { total: 3, went_live: 1 },
        });
    });

    it('scores the trained two above the formula on the 20-day hold, what the training adds', () => {
        const right = (name) => pairsModelOf(name, 'both').score.top10_right;

        expect(right('tables-pairs')).toBeCloseTo(7.1, 10);
        expect(right('tables-pairs-trained')).toBeCloseTo(7.4, 10);
        expect(right('tables-pairs-lstm')).toBeCloseTo(7.3, 10);
    });

    it('takes overrides in place of any field', () => {
        expect(pairsModelOf('tables-pairs', 'none', { retired: '2027-01-04', description: '' })).toMatchObject({ retired: '2027-01-04', description: '' });
    });

    it('averages its holds as its track record\'s newest night does, over as many nights', () => {
        const four = (scores) => (scores ? Object.fromEntries(PAIRS_TASK.scores.map((score) => [score, scores[score]])) : null);

        PAIRS_MODELS.forEach((name) => {
            [['twenty', 10], ['both', 24]].forEach(([results, nights]) => {
                const model = pairsModelOf(name, results);
                const rows = pairsTrackOf(name, nights);
                const newest = rows[rows.length - 1];

                ['20d', '30d'].forEach((key) => {
                    const hold = model.holds[key];
                    const averaged = (field) => (hold.days ? Object.fromEntries(PAIRS_TASK.scores.map((score) => [score, newest[field][`${score}_${key}`]])) : null);

                    expect(hold.days).toBe(rows.filter((row) => row.score[`loss_${key}`] !== null).length);
                    expect(newest.average_counts[`loss_${key}`]).toBe(Math.min(hold.days, 20));
                    expect(four(hold.score)).toEqual(averaged('average'));
                    expect(four(hold.baseline)).toEqual(averaged('baseline_average'));
                });
            });
        });
    });

    it('is what the real worker reads of the api\'s listing of the three', () => {
        ['none', 'twenty', 'both'].forEach((results) => {
            const models = PAIRS_MODELS.map((name) => pairsModelOf(name, results));
            const read = run({ kind: 'list', report: { format_version: 13, average_days: 20, types: MODEL_TYPES, tasks: [PAIRS_TASK], models: models.map(entryOf) } });

            expect(read.models).toEqual(models);
            expect(read.types).toEqual(MODEL_TYPES);
            expect(read.tasks).toEqual([PAIRS_TASK]);
            expect(read.format_version).toBe(13);
        });
    });
});

describe('pairsHistoryOf (#365)', () => {
    it('gives tables-pairs one go-live check, on the night of Mon Dec 14, which went live', () => {
        const nights = pairsHistoryOf('tables-pairs');

        expect(nights.map((night) => [night.day, night.kind, night.went_live, night.reason, night.version])).toEqual([
            ['2026-12-14', 'check', true, 'ahead_of_baseline', '20261214_tables-pairs'],
        ]);
        expect([nights[0].tested, nights[0].from, nights[0].charge]).toEqual(['2026-12-14', null, null]);
        expect(pairsHistoryOf()).toEqual(nights);
    });

    it('gives the trained two a weekly attempt each Monday night, the first live and the next two kept back behind it', () => {
        TRAINED.forEach((name) => {
            const nights = pairsHistoryOf(name);

            expect(nights.map((night) => [night.day, night.kind, night.went_live, night.reason])).toEqual([
                ['2026-12-14', 'weekly', true, 'ahead_of_baseline'],
                ['2026-12-21', 'weekly', false, 'behind_live'],
                ['2026-12-28', 'weekly', false, 'behind_live'],
            ]);
            expect(nights.map((night) => night.tested)).toEqual(['2026-12-14', '2026-12-21', '2026-12-28']);
            expect(nights.map((night) => night.charge)).toEqual([null, '2026-12-14', '2026-12-14']);
            expect(nights.map((night) => night.training_days)).toEqual([500, 500, 500]);
            expect(nights[nights.length - 1].went_live).toBe(false);
        });
    });

    it('tests the newest night that went live on the 20 nights from Oct 14 to Nov 11, and on the 30-day hold the 17 from Oct 5 to Oct 28', () => {
        const span = (days) => [days.length, days[0], days[days.length - 1]];

        PAIRS_MODELS.forEach((name) => {
            const night = wentLive(name);

            expect(night.day).toBe('2026-12-14');
            expect(span(night.held_out_days)).toEqual([20, '2026-10-14', '2026-11-11']);
            expect(span(night.held_out_days_30d)).toEqual([17, '2026-10-05', '2026-10-28']);
            expect(night.held_out_days.concat(night.held_out_days_30d).every(opens)).toBe(true);
            expect(night.held_out_days.concat(night.held_out_days_30d)).not.toContain('2026-10-20');
        });
    });

    it('scored it 7.3 of 10 right and +12.7% against −5.4% for all 100, and on the 30-day hold 7.5, +38.6% and +3.0%', () => {
        PAIRS_MODELS.forEach((name) => {
            const { attempt, baseline } = wentLive(name);

            expect([attempt.top10_right, attempt.top10_gain, baseline.top10_gain]).toEqual([7.3, 0.127, -0.054]);
            expect([attempt.top10_right_30d, attempt.top10_gain_30d, baseline.top10_gain_30d]).toEqual([7.5, 0.386, 0.03]);
            expect([baseline.top10_right, baseline.top10_right_30d, baseline.loss, baseline.loss_30d]).toEqual([5, 5, 0.6931, 0.6931]);
        });
    });

    it('has no version in charge to score on the night the first went live, and that one in charge after it', () => {
        const [first, next] = pairsHistoryOf('tables-pairs-trained');

        PAIRS_TASK.scores.forEach((score) => {
            expect(first.live[score]).toBeNull();
            expect(first.live[`${score}_30d`]).toBeNull();
        });
        expect([next.live.top10_right, next.live.top10_right_30d]).toEqual([7.2, 7.4]);
        expect(next.attempt.top10_right).toBeLessThan(next.live.top10_right);
    });

    it('leaves tables-pairs\' training empty, as the formula learns from nothing', () => {
        const [night] = pairsHistoryOf('tables-pairs');

        expect([night.training_days, night.studied_days, night.training_seconds, night.total_seconds]).toEqual([null, [], null, 41.6]);
    });

    it('writes its csv with each hold\'s test nights, and each score again ending _30d', () => {
        const header = pairsHistoryCsv('tables-pairs').split('\n')[0].split(',');

        expect(header).toEqual(expect.arrayContaining([
            'held_out_days', 'held_out_days_30d', 'training_days', 'studied_days',
            'attempt_top10_right', 'attempt_top10_right_30d', 'live_loss_30d', 'baseline_top10_gain_30d',
        ]));
        expect(header.filter((column) => /^(attempt|live|baseline)_/.test(column))).toHaveLength(24);
    });
});

describe('pairsTrackOf (#365)', () => {
    it('has a row for each trading night from Mon Dec 14, 24 by default, the market\'s holidays left out', () => {
        const days = pairsTrackOf('tables-pairs').map((row) => row.day);

        expect(days).toHaveLength(24);
        expect([days[0], days[days.length - 1]]).toEqual(['2026-12-14', '2027-01-19']);
        expect(days.every(opens)).toBe(true);
        expect(days).toEqual(days.slice().sort());
        ['2026-12-25', '2027-01-01', '2027-01-18'].forEach((holiday) => expect(days).not.toContain(holiday));
        expect(pairsTrackOf()).toEqual(pairsTrackOf('tables-pairs', 24));
    });

    it('has no 30-day result on its newest 10 nights, and both holds on the rest', () => {
        const rows = pairsTrackOf('tables-pairs');
        const thirty = (row) => PAIRS_TASK.scores
            .flatMap((score) => [row.score[`${score}_30d`], row.baseline[`${score}_30d`]])
            .concat([row.pairs_30d, row.all_gain_30d]);

        rows.slice(-10).forEach((row) => expect(thirty(row).every((value) => value === null)).toBe(true));
        rows.slice(0, -10).forEach((row) => expect(thirty(row).every((value) => typeof value === 'number')).toBe(true));
        rows.forEach((row) => expect(PAIRS_TASK.scores.every((score) => typeof row.score[`${score}_20d`] === 'number')).toBe(true));
        expect(rows[13].day).toBe('2027-01-04');
    });

    it('has no 30-day result at all over its first 10 nights', () => {
        const rows = pairsTrackOf('tables-pairs', 10);

        expect([rows.length, rows[rows.length - 1].day]).toEqual([10, '2026-12-28']);
        expect(rows.every((row) => row.score.top10_right_30d === null && row.pairs_30d === null)).toBe(true);
        expect(rows[rows.length - 1].average_counts.top10_right_30d).toBe(0);
    });

    it('gives its plain scores, pairs and gain of all of them as the 20-day hold\'s', () => {
        pairsTrackOf('tables-pairs-trained').forEach((row) => {
            PAIRS_TASK.scores.forEach((score) => {
                expect(row.score[score]).toBe(row.score[`${score}_20d`]);
                expect(row.baseline[score]).toBe(row.baseline[`${score}_20d`]);
            });
            expect([row.pairs, row.all_gain]).toEqual([row.pairs_20d, row.all_gain_20d]);
        });
    });

    it('counts the pairs graded each night, up to 100, and what all of them made, the baseline\'s gain', () => {
        pairsTrackOf('tables-pairs').forEach((row) => {
            expect(Number.isInteger(row.pairs) && row.pairs >= 98 && row.pairs <= 100).toBe(true);
            expect(row.all_gain).toBe(row.baseline.top10_gain);
            expect(row.all_gain_30d).toBe(row.baseline.top10_gain_30d);
        });
    });

    it('averages 7.1 of 10 right on the 20-day hold over its newest 20 nights, against a coin flip\'s 5, and the 30-day hold over its 14', () => {
        const rows = pairsTrackOf('tables-pairs');
        const newest = rows[rows.length - 1];

        expect(newest.average.top10_right).toBeCloseTo(7.1, 10);
        expect(newest.average.top10_gain).toBeCloseTo(0.142, 10);
        expect(newest.baseline_average.top10_right).toBe(5);
        expect(newest.baseline_average.top10_gain).toBeCloseTo(-0.029, 10);
        expect(newest.average.top10_right_30d).toBeCloseTo(7.5, 10);
        expect([newest.average_counts.top10_right, newest.average_counts.top10_right_30d]).toEqual([20, 14]);
    });

    it('names on every night the version that went live on Mon Dec 14, and no take-down', () => {
        pairsTrackOf('tables-pairs-lstm').forEach((row) => {
            expect(row.version).toBe('20261214_tables-pairs-lstm');
            expect([row.down_days, row.down_in_a_row, row.down_hold]).toEqual([null, null, null]);
        });
    });

    it('with no nights, writes its header alone, which reads as no rows', () => {
        expect(pairsTrackCsv('tables-pairs', 0).split('\n')).toHaveLength(1);
        expect(pairsTrackOf('tables-pairs', 0)).toEqual([]);
    });

    it('writes each score again ending _20d and _30d, beside pairs and all_gain', () => {
        const header = pairsTrackCsv().split('\n')[0].split(',');

        expect(header).toEqual(expect.arrayContaining([
            'pairs', 'pairs_20d', 'pairs_30d', 'all_gain', 'all_gain_20d', 'all_gain_30d',
            'top10_right', 'top10_right_20d', 'top10_right_30d', 'baseline_top10_gain_30d',
        ]));
    });
});

describe('pairPicksOf (#365)', () => {
    it('writes the pairs file under the header the api documents, with the prices only an admin gets (#378)', () => {
        expect(pairPicksCsv().split('\n')[0]).toBe('day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,stock_price,last_bid,last_ask,priced_move,usual_move,chance');
    });

    //
    // what the pages' tests take the file of anyone but an admin to read as: the
    // api leaves the three columns out of it, headings included (#378)
    //
    it('reads as the same pairs with no prices, each null, once their three columns are left out (#378)', () => {
        const prices = ['stock_price', 'last_bid', 'last_ask'];
        const lines = pairPicksCsv().split('\n').map((line) => line.split(','));
        const report = lines.map((cells) => cells.filter((cell, at) => !prices.includes(lines[0][at])).join(',')).join('\n');

        expect(report.split('\n')[0]).toBe('day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,priced_move,usual_move,chance');
        expect(run({ kind: 'pair-picks', report: report }).rows).toEqual(pairPicksOf().map((row) => ({ ...row, stock_price: null, last_bid: null, last_ask: null })));
    });

    it('writes MU\'s line as the api documents it, and reads it as number 1', () => {
        expect(pairPicksCsv().split('\n')).toContain('2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,182.7,189.5,0.0343,0.0424,0.6502');
        expect(pairPicksOf()[0]).toEqual({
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
        });
    });

    it('gives the 10 best by rank, then AAPL at 37 and BRK.B at 61, then XOM, outside the 100', () => {
        expect(pairPicksOf().map((row) => [row.ticker, row.rank])).toEqual([
            ['MU', 1], ['DELL', 2], ['AMD', 3], ['RCL', 4], ['INTC', 5], ['CMG', 6], ['NVDA', 7], ['SHW', 8], ['CBOE', 9], ['MO', 10],
            ['AAPL', 37], ['BRK.B', 61], ['XOM', null],
        ]);
    });

    it('writes its rows in ticker order, so the order is the worker\'s', () => {
        const tickers = pairPicksCsv().split('\n').slice(1).map((line) => line.split(',')[2]);

        expect(tickers).toEqual(tickers.slice().sort());
        expect(tickers[0]).toBe('AAPL');
    });

    it('gives XOM no rank and no chance, and still its two moves', () => {
        const xom = pairPicksOf().find((row) => row.ticker === 'XOM');

        expect([xom.rank, xom.chance, xom.priced_move, xom.usual_move]).toEqual([null, null, 0.0161, 0.0149]);
    });

    it('ranks the 10 best by how far each one\'s usual move is above its priced one, each chance below the one before', () => {
        const best = pairPicksOf().slice(0, 10);
        const above = best.map((row) => row.usual_move - row.priced_move);

        expect(above.every((gap, at) => gap > 0 && (at === 0 || gap < above[at - 1]))).toBe(true);
        expect(best.every((row, at) => at === 0 || row.chance < best[at - 1].chance)).toBe(true);
    });

    it('names each contract with its inner spaces, BRK.B\'s without the dot', () => {
        const contracts = (ticker) => {
            const row = pairPicksOf().find((each) => each.ticker === ticker);

            return [row.call, row.put, row.strike];
        };

        expect(contracts('BRK.B')).toEqual(['BRKB  270219C00490000', 'BRKB  270219P00490000', 490]);
        expect(contracts('MO')).toEqual(['MO    270219C00057500', 'MO    270219P00057500', 57.5]);
    });

    it('buys every pair on Mon Dec 14 and sells it 20 and 30 trading days later, Martin Luther King Jr. Day left out', () => {
        pairPicksOf().forEach((row) => {
            expect([row.day, row.buy_on, row.sell_on_20d, row.sell_on_30d, row.expiry]).toEqual(['2026-12-11', '2026-12-14', '2027-01-13', '2027-01-28', '2027-02-19']);
            expect(row.last_bid).toBeLessThan(row.last_ask);
        });
    });
});
