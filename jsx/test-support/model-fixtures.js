/**
 * model-fixtures.js: what the model pages' tests draw (#243): a listing's tasks
 * and models, and a model's history and track record, as the worker hands them
 * to the pages -- see worker/model/report.js.
 *
 * Note: days are weekdays from 2026-09-01, as a model is scored on trading days
 *       alone. Every builder is plain data, so a test can change one field of
 *       what it is handed and leave the rest as they are.
 *
 * Note: format 12's builders (#350) give the csv a report is read from beside
 *       what the worker reads from it, both built from the same cells, so a
 *       test of the worker and a test of a page see the same numbers. The rates
 *       models' nights are trading days, Thanksgiving left out, and
 *       tables-housing's reports go by month, each written as its first day.
 *
 * Note: what the pages get of tables-minutes and tables-gnn-prices (#361) is the
 *       real worker's reading of reports with the columns the api's have, so a
 *       test of a page sees what the page will.
 *
 * Note: the option-pairs models (#365) hold each pair 20 or 30 trading days, and
 *       their nights and holds are counted on the market's calendar, every
 *       weekday that isn't a market holiday -- see market-calendar.js. Their
 *       reports, too, are the real worker's reading of the api's csv.
 *
 * Note: the weather model (#370) counts weeks, each written as its Monday: a
 *       prediction made on a Monday night is for the week that starts the
 *       Monday after, 7 days later, and is scored once that week is over, on
 *       the Monday night 14 days after it was made. Its listing entry, summary,
 *       reports and predictions for each state are the real worker's reading
 *       of the api's, as the pairs models' are, each with or without NOAA's
 *       parts, which the api does not serve yet.
 *
 * Note: from format 20, the chip equipment model (#393) says once a night whether
 *       to buy four stocks on the next trading day, and each call has two
 *       results, what they made sold 3 trading days later, and 5. Its listing
 *       entry, summary, reports and calls are the real worker's reading of the
 *       api's, as the refiner models' are, all from one made-up story, at four
 *       moments of it: before any night has a result, once 2 have a 3-day one,
 *       once 12 do with no buy call among them, and once 87 do.
 *
 * Note: from format 22, the three VIX models (#398) say after each trading day
 *       whether the VIX will close higher 5 and 20 trading days later, one of them
 *       on some nights alone. Their listing entries, summaries, track records and
 *       calls are the real worker's reading of the api's, as the chip equipment
 *       model's are, all from one made-up story, at four moments of it: before any
 *       night has a result, once 2 have a 5-day one, once 12 do with no call by
 *       formula-vix among them, and once 81 do.
 */

import { marketHoliday } from '../import/general/market-calendar.js';

export const TASKS = [
    { id: 'direction', name: 'Next-day direction', description: 'Up or down, scored the next day.' },
    { id: 'beats', name: 'Beat the average', description: 'Above or below the average stock.' },
];

const LIVE_SCORE = { loss: 1.6, auc_up: 0.56, auc_beats: 0.53, acc_up: 0.54 };
const BASELINE = { loss: 1.66, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52 };

//
// loss's three parts as the listing gives them (#265): not at all, so the worker
// reads each as null
//
const NO_PARTS = { up_log_loss: null, beats_log_loss: null, move_pinball: null };

//
// the baseline's scores on a day its loss is `loss`, its three parts adding up
// to it: on beating the average stock, a coin flip's 0.693
//
function baselineAt(loss = BASELINE.loss) {
    return { ...BASELINE, loss: loss, up_log_loss: 0.7, beats_log_loss: 0.693, move_pinball: loss - 1.393 };
}

/**
 * a model as the listing holds it. Its live version is live, and the listing
 * gives no checks, as one before format 2 does (#263).
 */
export function modelOf(overrides = {}) {
    return {
        name: 'pt-gnn',
        task: 'direction',
        description: 'A graph model of the market',
        started: '2026-09-01',
        retired: null,
        scored_days: 30,
        live: { since: '2026-10-09', kind: 'nightly' },
        attempts: { total: 30, went_live: 4 },
        score: { ...LIVE_SCORE, ...NO_PARTS },
        baseline: { ...BASELINE, ...NO_PARTS },
        down: null,
        behind: [],
        ...overrides,
    };
}

/**
 * how close each of the trainer's checks is to taking a live version down, as a
 * format 2 listing gives them (#263): each day 4 of 5 in a row worse than the
 * baseline, the 5-day average 0 of 10, and the 20-day average not yet.
 */
export function behindOf(each = 4, five = 0, twenty = null) {
    return [
        { days: 1, in_a_row: each, limit: 5 },
        { days: 5, in_a_row: five, limit: 10 },
        { days: 20, in_a_row: twenty, limit: 5 },
    ];
}

/**
 * a model whose live version the trainer took down on the night of 2026-10-19,
 * for doing worse than the baseline 5 scored days in a row (#263).
 */
export function downModelOf(overrides = {}) {
    return modelOf({
        name: 'lagging',
        score: { loss: 1.7, auc_up: 0.48, auc_beats: 0.49, acc_up: 0.5 },
        down: { since: '2026-10-19', days: 1, in_a_row: 5 },
        behind: behindOf(5, 1),
        ...overrides,
    });
}

/**
 * a listing as the worker hands one from format 4 on (#293): its `average_days`,
 * how many scored days its models' scores average, and every model carrying it.
 */
export function withAverageDays(listing, days) {
    return {
        ...listing,
        average_days: days,
        models: listing.models.map((model) => ({ ...model, average_days: days })),
    };
}

/**
 * the listing: three models of one task, and one of another. With a `format`,
 * it gives that format_version, as the trainer writes one from 2026-10-15 on
 * (#248); without, it gives none, as a listing before then did.
 */
export function listingOf(models = null, format = null) {
    return {
        ...(format === null ? {} : { format_version: format }),
        tasks: TASKS.map((task) => ({ ...task })),
        models: models || [
            modelOf(),
            modelOf({ name: 'tables', description: 'A model of the tables', score: { loss: 1.62, auc_up: 0.54, auc_beats: 0.52, acc_up: 0.55 }, attempts: { total: 30, went_live: 9 }, live: { since: '2026-10-12', kind: 'weekly' } }),
            modelOf({ name: 'fresh', description: '', started: '2026-10-05', scored_days: 6, score: { loss: 1.64, auc_up: 0.52, auc_beats: 0.51, acc_up: 0.53 }, attempts: { total: 6, went_live: 1 }, live: { since: '2026-10-05', kind: 'first' } }),
            modelOf({ name: 'beater', task: 'beats', retired: '2026-10-02', score: { loss: 1.65, auc_up: 0.51, auc_beats: 0.55, acc_up: 0.5 }, attempts: { total: 20, went_live: 2 } }),
        ],
    };
}

/**
 * `count` weekdays from `from`, oldest first.
 */
export function weekdays(count, from = '2026-09-01') {
    const days = [];
    const at = new Date(`${from}T12:00:00Z`);

    while (days.length < count) {
        if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6) {
            days.push(at.toISOString().slice(0, 10));
        }

        at.setUTCDate(at.getUTCDate() + 1);
    }

    return days;
}

//
// a model's scores on a day its loss is `loss`, and loss's three parts adding up
// to it (#265): worse than the baseline's on up or down, and better on beating
// the average stock
//
function scoresAt(loss) {
    return {
        loss: loss,
        auc_up: 2.16 - loss,
        auc_beats: 2.13 - loss,
        acc_up: 2.14 - loss,
        up_log_loss: 0.72,
        beats_log_loss: 0.62,
        move_pinball: loss - 1.34,
    };
}

//
// the first night the trainer kept its attempts' times (#247)
//
const TIMED_FROM = '2026-10-15';

//
// a night's times, as the worker hands them: none before TIMED_FROM, and from
// it on, a start just before 4 AM Eastern the next morning. The first timed
// night trains for 7 min 17 s and takes 8 min 52 s in all, and each `nth` one
// after it a minute more
//
function timesAt(day, nth) {
    if (day < TIMED_FROM) {
        return { started: null, training_seconds: null, total_seconds: null };
    }

    const next = new Date(`${day}T12:00:00Z`);

    next.setUTCDate(next.getUTCDate() + 1);

    return {
        started: `${next.toISOString().slice(0, 10)}T07:58:10+00:00`,
        training_seconds: 437.2 + nth * 60,
        total_seconds: 532.4 + nth * 60,
    };
}

//
// the day after `day`, 'YYYY-MM-DD': the morning a night's test runs (#318)
//
function dayAfter(day) {
    const next = new Date(`${day}T12:00:00Z`);

    next.setUTCDate(next.getUTCDate() + 1);

    return next.toISOString().slice(0, 10);
}

//
// a night's test days, as the worker hands them (#318): the three weekdays
// before the two whose results aren't in yet
//
function testDaysOf(day) {
    const before = [];
    const at = new Date(`${day}T12:00:00Z`);

    while (before.length < 5) {
        at.setUTCDate(at.getUTCDate() - 1);

        if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6) {
            before.unshift(at.toISOString().slice(0, 10));
        }
    }

    return before.slice(0, 3);
}

/**
 * a history: one night per weekday from `from`, as the worker hands it. `nights`
 * overrides each night by its index. A night from 2026-10-15 on has times, and
 * one before has none. Each is named for the morning after it, when its test
 * runs, and lists its three test days and how many earlier days it studied, 7
 * and one more each night (#318). A nightly update says the morning the version
 * it started from took over, the newest night before it that went live, unless
 * `nights` says otherwise.
 */
export function historyOf(count = 5, nights = {}, from = '2026-10-01') {
    const days = weekdays(count, from);
    const firstTimed = days.filter((day) => day < TIMED_FROM).length;
    const rows = days.map((day, at) => ({
        day: day,
        tested: dayAfter(day),
        kind: 'nightly',
        went_live: false,
        held_out_days: testDaysOf(day),
        training_days: 7 + at,
        trained_again_seconds: null,
        ...timesAt(day, at - firstTimed),
        attempt: scoresAt(1.61 + at * 0.001),
        live: scoresAt(1.6),
        baseline: baselineAt(),
        ...(nights[at] || {}),
    }));
    let tookOver = null;

    return rows.map((row) => {
        const started = row.kind === 'nightly' ? tookOver : null;

        if (row.went_live) {
            tookOver = row.tested;
        }

        return { from: started, ...row };
    });
}

/**
 * a history across the night the trainer began keeping times: Oct 12 to 14
 * without them, and Oct 15 and 16 with them.
 */
export function timedHistoryOf(nights = {}) {
    return historyOf(5, nights, '2026-10-12');
}

/**
 * pt-options' history as the worker read it from the live report on Oct 28, 2026
 * (#318): its loss and profit AUC, to four places. Its Oct 26 night took over,
 * tested early Tue Oct 27 on Oct 20, 21 and 22, and its Oct 27 night was kept
 * back, behind the simple guess. Its first night had no version in charge.
 */
export function ptOptionsHistory() {
    return [
    { day: '2026-10-21', tested: '2026-10-22', from: null, kind: 'weekly', went_live: true, trained_again: null, started: '2026-10-22T09:50:05+00:00', held_out_days: ['2026-10-14', '2026-10-15', '2026-10-19'], training_days: 7, training_seconds: 4816.9, total_seconds: 4865.8, trained_again_seconds: null, attempt: { loss: 0.5849, profit_auc: 0.63 }, live: { loss: null, profit_auc: null }, baseline: { loss: 0.5229, profit_auc: 0.65 } },
    { day: '2026-10-22', tested: '2026-10-23', from: '2026-10-22', kind: 'nightly', went_live: true, trained_again: null, started: '2026-10-23T10:22:26+00:00', held_out_days: ['2026-10-15', '2026-10-19', '2026-10-20'], training_days: 8, training_seconds: 1705.0, total_seconds: 1800.8, trained_again_seconds: null, attempt: { loss: 0.6344, profit_auc: 0.6848 }, live: { loss: 0.6344, profit_auc: 0.6848 }, baseline: { loss: 0.6244, profit_auc: 0.6273 } },
    { day: '2026-10-23', tested: '2026-10-24', from: null, kind: 'weekly', went_live: true, trained_again: null, started: '2026-10-24T10:23:41+00:00', held_out_days: ['2026-10-19', '2026-10-20', '2026-10-21'], training_days: 9, training_seconds: 5403.2, total_seconds: 5502.0, trained_again_seconds: null, attempt: { loss: 0.581, profit_auc: 0.7276 }, live: { loss: 0.6344, profit_auc: 0.6928 }, baseline: { loss: 0.6314, profit_auc: 0.6111 } },
    { day: '2026-10-26', tested: '2026-10-27', from: '2026-10-24', kind: 'nightly', went_live: true, trained_again: null, started: '2026-10-27T09:32:33+00:00', held_out_days: ['2026-10-20', '2026-10-21', '2026-10-22'], training_days: 10, training_seconds: 2353.0, total_seconds: 2459.7, trained_again_seconds: null, attempt: { loss: 0.5758, profit_auc: 0.7329 }, live: { loss: 0.5771, profit_auc: 0.7331 }, baseline: { loss: 0.6218, profit_auc: 0.6258 } },
    { day: '2026-10-27', tested: '2026-10-28', from: '2026-10-27', kind: 'nightly', went_live: false, trained_again: false, started: '2026-10-28T09:39:38+00:00', held_out_days: ['2026-10-21', '2026-10-22', '2026-10-23'], training_days: 11, training_seconds: 3315.6, total_seconds: 3420.3, trained_again_seconds: null, attempt: { loss: 0.6094, profit_auc: 0.6476 }, live: { loss: 0.6238, profit_auc: 0.6361 }, baseline: { loss: 0.5967, profit_auc: 0.589 } },
    ];
}

/**
 * pt-gnn's history as the worker read it from the live report on Oct 28, 2026
 * (#318): its loss and up/down AUC, to four places. Its first six nights have no
 * times, and its Oct 27 night trained again for 657.7 s after its first pass's
 * 2592.5 s, and took over.
 */
export function ptGnnHistory() {
    return [
    { day: '2026-10-09', tested: '2026-10-10', from: null, kind: 'weekly', went_live: true, trained_again: null, started: null, held_out_days: ['2026-10-06', '2026-10-07', '2026-10-08'], training_days: 1, training_seconds: null, total_seconds: null, trained_again_seconds: null, attempt: { loss: 1.6954, auc_up: 0.5528 }, live: { loss: null, auc_up: null }, baseline: { loss: 1.65, auc_up: 0.5 } },
    { day: '2026-10-12', tested: '2026-10-13', from: '2026-10-10', kind: 'nightly', went_live: false, trained_again: null, started: null, held_out_days: ['2026-10-07', '2026-10-08', '2026-10-09'], training_days: 2, training_seconds: null, total_seconds: null, trained_again_seconds: null, attempt: { loss: 1.7303, auc_up: 0.4603 }, live: { loss: 1.7161, auc_up: 0.529 }, baseline: { loss: 1.684, auc_up: 0.5 } },
    { day: '2026-10-13', tested: '2026-10-14', from: '2026-10-10', kind: 'nightly', went_live: true, trained_again: null, started: null, held_out_days: ['2026-10-08', '2026-10-09', '2026-10-12'], training_days: 3, training_seconds: null, total_seconds: null, trained_again_seconds: null, attempt: { loss: 1.6622, auc_up: 0.4995 }, live: { loss: 1.7004, auc_up: 0.5048 }, baseline: { loss: 1.6476, auc_up: 0.5 } },
    { day: '2026-10-14', tested: '2026-10-15', from: '2026-10-14', kind: 'nightly', went_live: false, trained_again: null, started: null, held_out_days: ['2026-10-09', '2026-10-12', '2026-10-13'], training_days: 4, training_seconds: null, total_seconds: null, trained_again_seconds: null, attempt: { loss: 1.6742, auc_up: 0.51 }, live: { loss: 1.6735, auc_up: 0.5116 }, baseline: { loss: 1.6546, auc_up: 0.5 } },
    { day: '2026-10-15', tested: '2026-10-16', from: '2026-10-14', kind: 'nightly', went_live: false, trained_again: null, started: '2026-10-16T07:54:22+00:00', held_out_days: ['2026-10-12', '2026-10-13', '2026-10-14'], training_days: 5, training_seconds: 1016.6, total_seconds: 1109.2, trained_again_seconds: null, attempt: { loss: 1.6603, auc_up: 0.5104 }, live: { loss: 1.6561, auc_up: 0.5068 }, baseline: { loss: 1.6463, auc_up: 0.5 } },
    { day: '2026-10-16', tested: '2026-10-17', from: null, kind: 'weekly', went_live: true, trained_again: null, started: '2026-10-17T17:46:21+00:00', held_out_days: ['2026-10-13', '2026-10-14', '2026-10-15'], training_days: 6, training_seconds: 2112.1, total_seconds: 2207.2, trained_again_seconds: null, attempt: { loss: 1.671, auc_up: 0.5142 }, live: { loss: 1.6815, auc_up: 0.5131 }, baseline: { loss: 1.6475, auc_up: 0.5 } },
    { day: '2026-10-19', tested: '2026-10-20', from: '2026-10-17', kind: 'nightly', went_live: false, trained_again: null, started: '2026-10-20T12:02:59+00:00', held_out_days: ['2026-10-13', '2026-10-14', '2026-10-15'], training_days: 6, training_seconds: 1156.9, total_seconds: 1254.0, trained_again_seconds: null, attempt: { loss: 1.6594, auc_up: 0.5148 }, live: { loss: 1.6716, auc_up: 0.5148 }, baseline: { loss: 1.6449, auc_up: 0.5 } },
    { day: '2026-10-20', tested: '2026-10-21', from: '2026-10-17', kind: 'nightly', went_live: false, trained_again: null, started: '2026-10-21T14:46:19+00:00', held_out_days: ['2026-10-14', '2026-10-15', '2026-10-19'], training_days: 7, training_seconds: 1299.4, total_seconds: 1387.5, trained_again_seconds: null, attempt: { loss: 1.6547, auc_up: 0.5237 }, live: { loss: 1.6675, auc_up: 0.5237 }, baseline: { loss: 1.6395, auc_up: 0.5 } },
    { day: '2026-10-21', tested: '2026-10-22', from: '2026-10-17', kind: 'nightly', went_live: true, trained_again: null, started: '2026-10-22T09:22:43+00:00', held_out_days: ['2026-10-15', '2026-10-19', '2026-10-20'], training_days: 8, training_seconds: 1514.7, total_seconds: 1602.4, trained_again_seconds: null, attempt: { loss: 1.6774, auc_up: 0.5352 }, live: { loss: 1.6903, auc_up: 0.5352 }, baseline: { loss: 1.6958, auc_up: 0.5 } },
    { day: '2026-10-22', tested: '2026-10-23', from: '2026-10-22', kind: 'nightly', went_live: true, trained_again: null, started: '2026-10-23T09:42:46+00:00', held_out_days: ['2026-10-19', '2026-10-20', '2026-10-21'], training_days: 9, training_seconds: 2247.8, total_seconds: 2335.2, trained_again_seconds: null, attempt: { loss: 1.6628, auc_up: 0.4962 }, live: { loss: 1.6689, auc_up: 0.4938 }, baseline: { loss: 1.6551, auc_up: 0.5 } },
    { day: '2026-10-23', tested: '2026-10-24', from: null, kind: 'weekly', went_live: true, trained_again: null, started: '2026-10-24T09:49:35+00:00', held_out_days: ['2026-10-20', '2026-10-21', '2026-10-22'], training_days: 10, training_seconds: 1912.8, total_seconds: 2000.3, trained_again_seconds: null, attempt: { loss: 1.6757, auc_up: 0.5 }, live: { loss: 1.6825, auc_up: 0.479 }, baseline: { loss: 1.6757, auc_up: 0.5 } },
    { day: '2026-10-26', tested: '2026-10-27', from: '2026-10-24', kind: 'nightly', went_live: false, trained_again: null, started: '2026-10-27T08:37:16+00:00', held_out_days: ['2026-10-21', '2026-10-22', '2026-10-23'], training_days: 11, training_seconds: 3174.2, total_seconds: 3269.5, trained_again_seconds: null, attempt: { loss: 1.6759, auc_up: 0.4952 }, live: { loss: 1.6799, auc_up: 0.5 }, baseline: { loss: 1.6738, auc_up: 0.5 } },
    { day: '2026-10-27', tested: '2026-10-28', from: '2026-10-24', kind: 'nightly', went_live: true, trained_again: true, started: '2026-10-28T08:43:08+00:00', held_out_days: ['2026-10-22', '2026-10-23', '2026-10-26'], training_days: 12, training_seconds: 2495.8, total_seconds: 2592.5, trained_again_seconds: 657.7, attempt: { loss: 1.6771, auc_up: 0.5 }, live: { loss: 1.6771, auc_up: 0.5 }, baseline: { loss: 1.6938, auc_up: 0.5 } },
    ];
}

//
// how many of `days` have each score, as the worker counts the days each of its
// averages takes in (#363)
//
function countsOf(days, field) {
    const counts = {};

    Object.keys(days[days.length - 1][field]).forEach((key) => {
        counts[key] = days.filter((row) => row[field][key] !== null).length;
    });

    return counts;
}

/**
 * a track record, its averages worked out as the worker works them: each day
 * over the rows so far, up to 20. `loss(at)` is each day's loss, and
 * `baselineLoss(at)` the baseline's, each with its three parts adding up to it
 * (#265). No day took the live version down.
 */
export function trackOf(count = 5, from = '2026-09-01', loss = (at) => 1.6 + (at % 3) * 0.01, baselineLoss = () => BASELINE.loss) {
    const rows = weekdays(count, from).map((day, at) => ({
        day: day,
        score: scoresAt(loss(at)),
        baseline: baselineAt(baselineLoss(at)),
        down_days: null,
        down_in_a_row: null,
    }));

    rows.forEach((row, at) => {
        const recent = rows.slice(Math.max(0, at - 19), at + 1);
        const mean = (field) => {
            const average = {};

            Object.keys(row[field]).forEach((key) => {
                average[key] = recent.reduce((sum, each) => sum + each[field][key], 0) / recent.length;
            });

            return average;
        };

        row.average = mean('score');
        row.average_counts = countsOf(recent, 'score');
        row.baseline_average = mean('baseline');
        row.baseline_average_counts = countsOf(recent, 'baseline');
    });

    return rows;
}

/**
 * a track record without loss's three parts (#265), as the worker reads one:
 * each part null on every day, in its scores and in its averages, over no days,
 * and the rest as trackOf has it.
 */
export function olderTrackOf(count = 5) {
    const without = (scores) => ({ ...scores, ...NO_PARTS });
    const uncounted = (counts) => ({ ...counts, ...Object.fromEntries(Object.keys(NO_PARTS).map((part) => [part, 0])) });

    return trackOf(count).map((row) => ({
        ...row,
        score: without(row.score),
        baseline: without(row.baseline),
        average: without(row.average),
        average_counts: uncounted(row.average_counts),
        baseline_average: without(row.baseline_average),
        baseline_average_counts: uncounted(row.baseline_average_counts),
    }));
}

/**
 * two models' track records over the same three days, each with its own
 * baseline, as every model's record has (#263): the baseline's loss is 1.66 in
 * pt-gnn's and 1.70 in tables'. The trainer's differed so on 2026-10-15: 1.733
 * in tables-gnn's record, and 1.702 in pt-gnn's.
 */
export function ownBaselines() {
    return {
        'pt-gnn': trackOf(3),
        tables: trackOf(3, '2026-09-01', undefined, () => 1.7),
    };
}

//
// what a format 3 listing adds (#279): each task's scores, the stock tasks' with
// the top 10's two after their four, and a task of options
//
export const STOCK_SCORES = ['loss', 'auc_up', 'auc_beats', 'acc_up', 'top10_gain', 'top10_wins'];

export const OPTIONS_TASK = {
    id: 'option-picks',
    name: 'Option picks',
    description: 'For each S&P 500 option, the chance it makes money held 1, 5 or 20 trading days.',
    scores: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'],
};

//
// the stock scores an options model has none of, as the listing gives them:
// null, as the four are required
//
const NO_STOCK = { auc_up: null, auc_beats: null, acc_up: null };

/**
 * how close each of an options model's checks is to taking its live version
 * down: the three checks for each hold, each day 2 of 5 on the 1-day hold and
 * none in a row on the rest, the 20-day hold's not yet.
 */
export function holdsBehindOf(each = 2) {
    return [1, 5, 20].reduce((checks, hold) => checks.concat([
        { days: 1, in_a_row: hold === 1 ? each : 0, limit: 5, hold: hold },
        { days: 5, in_a_row: hold === 20 ? null : 0, limit: 10, hold: hold },
        { days: 20, in_a_row: hold === 1 ? 0 : null, limit: 5, hold: hold },
    ]), []);
}

/**
 * an options model as a format 3 listing holds it (#279): loss and its own
 * three, and every check on each hold.
 */
export function optionsModelOf(overrides = {}) {
    return modelOf({
        name: 'pt-options',
        task: OPTIONS_TASK.id,
        description: 'Reads the day’s options beside the Training graph',
        started: '2026-09-01',
        scored_days: 30,
        live: { since: '2026-10-14', kind: 'nightly' },
        attempts: { total: 30, went_live: 3 },
        score: { loss: 0.84, ...NO_STOCK, ...NO_PARTS, profit_auc: 0.55, top10_gain: 0.031, top10_wins: 6.2 },
        baseline: { loss: 0.88, ...NO_STOCK, ...NO_PARTS, profit_auc: 0.5, top10_gain: -0.042, top10_wins: 4.1 },
        behind: holdsBehindOf(),
        ...overrides,
    });
}

/**
 * a format 3 listing (#279): the stock tasks naming their scores, the stock
 * models with their top 10's, and the options task with pt-options. `models`,
 * where given, takes the models' place.
 */
export function optionsListingOf(models = null) {
    const top = (model, gain, wins) => ({
        ...model,
        score: { ...model.score, top10_gain: gain, top10_wins: wins },
        baseline: { ...model.baseline, top10_gain: 0.0003, top10_wins: 5.1 },
    });
    const stocks = listingOf().models.map((model, at) => top(model, 0.0012 - at * 0.0002, 5.6 - at * 0.1));

    return {
        format_version: 3,
        tasks: TASKS.map((task) => ({ ...task, scores: STOCK_SCORES.slice() })).concat([{ ...OPTIONS_TASK, scores: OPTIONS_TASK.scores.slice() }]),
        models: models || stocks.concat([optionsModelOf()]),
    };
}

//
// the pinball loss of an options model's gain on every day and hold, the second
// of the two its loss adds up (#322)
//
export const OPTION_GAIN_PINBALL = 0.12;

//
// an options model's scores on a day whose loss is `loss`, the same on each of
// its holds, as `<score>` and each `<score>_1d`, `_5d` and `_20d` -- but a hold
// whose result is not in yet, which is null. Each hold's loss is its two parts
// added up (#322), which the plain columns have neither of, as a track record's
// have not
//
function optionsScoresAt(loss, gain, held = { 1: true, 5: true, 20: true }) {
    const plain = { loss: loss, profit_auc: 1.39 - loss, top10_gain: gain, top10_wins: 6 + gain * 10 };
    const each = { ...plain, profit_log_loss: loss - OPTION_GAIN_PINBALL, gain_pinball: OPTION_GAIN_PINBALL };
    const scores = { ...plain, ...NO_STOCK, ...NO_PARTS };

    [1, 5, 20].forEach((hold) => {
        Object.keys(each).forEach((key) => {
            scores[`${key}_${hold}d`] = held[hold] ? each[key] : null;
        });
    });

    return scores;
}

//
// each score's mean over `recent`, the days that have one, as the worker takes
// it: none where no day does
//
function meanOf(recent, field) {
    const average = {};

    Object.keys(recent[recent.length - 1][field]).forEach((key) => {
        const values = recent.map((row) => row[field][key]).filter((value) => value !== null);

        average[key] = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    });

    return average;
}

/**
 * a track record's averages, worked out as the worker works them: each day's
 * over the last 20 rows, and from #300 each hold's columns, those ending in
 * `ends`, over the hold's own latest 20 days that have its result, each with how
 * many days it takes in (#363).
 */
function withAverages(rows, ends) {
    rows.forEach((row, at) => {
        const recent = rows.slice(Math.max(0, at - 19), at + 1);

        row.average = meanOf(recent, 'score');
        row.average_counts = countsOf(recent, 'score');
        row.baseline_average = meanOf(recent, 'baseline');
        row.baseline_average_counts = countsOf(recent, 'baseline');

        ends.forEach((end) => {
            const has = (each) => Object.keys(each.score).some((name) => name.endsWith(end) && each.score[name] !== null);
            const scored = rows.slice(0, at + 1).filter(has).slice(-20);

            [['average', 'score'], ['baseline_average', 'baseline']].forEach(([field, from]) => {
                Object.keys(row[field]).filter((name) => name.endsWith(end)).forEach((name) => {
                    const values = scored.map((each) => each[from][name]).filter((value) => value !== null);

                    row[field][name] = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
                    row[`${field}_counts`][name] = values.length;
                });
            });
        });
    });

    return rows;
}

/**
 * an options model's track record (#279), its averages worked out as the worker
 * works them: every day's 1-day hold in, its last 4 days' 5-day results not yet,
 * and its last 19 days' 20-day results not yet. `loss(at)` is each day's loss on
 * every hold, `gain(at)` its top 10's gain, and the baseline's are 0.88 and -4%.
 */
export function optionsTrackOf(count = 30, from = '2026-09-01', loss = (at) => 0.84 + (at % 3) * 0.01, gain = (at) => 0.03 + (at % 2) * 0.002) {
    const rows = weekdays(count, from).map((day, at) => {
        const held = { 1: true, 5: at < count - 4, 20: at < count - 19 };

        return {
            day: day,
            score: optionsScoresAt(loss(at), gain(at), held),
            baseline: optionsScoresAt(0.88, -0.04, held),
            down_days: null,
            down_in_a_row: null,
            down_hold: null,
        };
    });

    return withAverages(rows, ['_1d', '_5d', '_20d']);
}

/**
 * a stock model's track record with the top 10's columns a format 3 one has
 * (#279): each day's gain `gain`, and 5.5 of 10 that won, against a random
 * pick's 0.03% and 5.1, in its scores and its averages alike.
 */
export function withTop10(rows, gain = 0.0012) {
    const top = (scores, value, wins) => ({ ...scores, top10_gain: value, top10_wins: wins });
    const counted = (counts) => ({ ...counts, top10_gain: counts.loss, top10_wins: counts.loss });

    return rows.map((row) => ({
        ...row,
        score: top(row.score, gain, 5.5),
        baseline: top(row.baseline, 0.0003, 5.1),
        average: top(row.average, gain, 5.5),
        average_counts: counted(row.average_counts),
        baseline_average: top(row.baseline_average, 0.0003, 5.1),
        baseline_average_counts: counted(row.baseline_average_counts),
    }));
}

//
// a format 5 stock model's holds (#300), by the key the listing gives each, and
// how much lower each one's loss is than the 1-day hold's: a longer move is
// called a little better, the baseline's as well as the model's
//
const HELD = { '1d': 0, '5d': 0.04, '20d': 0.07 };

//
// a format 5 stock model's scores on a day (#300), the model's or its
// baseline's: the plain ones, then each hold's as `<score>_1d`, `_5d` and
// `_20d` -- the 1-day hold's the plain ones again -- each null where `held`
// says the hold's result is not in yet, and Combined's, `<score>_combined`, the
// three holds' average, in once all three are. The top 10's on each hold but
// Combined, which has none
//
function heldScoresAt(loss, held, baseline = false) {
    const at = (value) => (baseline ? baselineAt(value) : scoresAt(value));
    const top = baseline ? { top10_gain: 0.0003, top10_wins: 5.1 } : { top10_gain: 0.0012, top10_wins: 5.5 };
    const scores = { ...at(loss), ...top };
    const each = {};

    Object.keys(HELD).forEach((key) => {
        each[key] = { ...at(loss - HELD[key]), ...top };

        Object.keys(each[key]).forEach((name) => {
            scores[`${name}_${key}`] = held[key] ? each[key][name] : null;
        });
    });

    Object.keys(at(loss)).forEach((name) => {
        scores[`${name}_combined`] = held['1d'] && held['5d'] && held['20d']
            ? (each['1d'][name] + each['5d'][name] + each['20d'][name]) / 3
            : null;
    });

    return scores;
}

//
// a day's scores without the top 10's, on any hold, as a day scored before they
// were added has them
//
function withoutTop(scores) {
    return Object.fromEntries(Object.entries(scores).map(([name, value]) => [name, name.startsWith('top10_') ? null : value]));
}

/**
 * a format 5 stock model's track record (#300), its averages worked out as the
 * worker works them: the plain columns over the last 20 rows, and each hold's
 * over its own latest 20 days that have its result. Every day's 1-day hold is
 * in; the 5-day hold's for all but the newest `notIn` days; and the 20-day
 * hold's, and Combined with it, for the oldest `twenty` -- none, unless a case
 * says so. `loss(at)` is each day's 1-day loss.
 *
 * A live record's 5-day results and its top 10's both start after its first day
 * (#363): `five` is the first day with a 5-day result, counted from 0, and `top`
 * the first with a top 10's.
 */
export function heldTrackOf(count = 30, { notIn = 5, twenty = 0, five = 0, top = 0, from = '2026-09-01', loss = (at) => 1.6 + (at % 3) * 0.01 } = {}) {
    const rows = weekdays(count, from).map((day, at) => {
        const held = { '1d': true, '5d': at >= five && at < count - notIn, '20d': at < twenty };
        const had = at < top ? withoutTop : (scores) => scores;

        return {
            day: day,
            score: had(heldScoresAt(loss(at), held)),
            baseline: had(heldScoresAt(BASELINE.loss, held, true)),
            down_days: null,
            down_in_a_row: null,
            down_hold: null,
        };
    });

    return withAverages(rows, Object.keys(HELD).concat(['combined']).map((key) => `_${key}`));
}

/**
 * a model's scores on each of its holds as a format 5 listing gives them
 * (#300), from its track record, `rows`, as the trainer averages them: each
 * hold's `days`, every day it has a result on, and its task's scores and the
 * baseline's on it, its newest day's averages, as the worker reads them --
 * loss's parts null, as the listing gives none -- or none for a hold with no
 * day scored yet.
 */
export function holdsFrom(rows, keys = STOCK_SCORES) {
    const newest = rows[rows.length - 1];
    const held = Object.keys(newest.score).filter((name) => name.startsWith('loss_')).map((name) => name.slice('loss_'.length));
    const holds = {};

    held.forEach((key) => {
        const days = rows.filter((row) => Object.keys(row.score).some((name) => name.endsWith(`_${key}`) && row.score[name] !== null)).length;
        const set = (field) => {
            const scores = { ...NO_PARTS };

            keys.forEach((name) => {
                if (`${name}_${key}` in newest[field]) {
                    scores[name] = newest[field][`${name}_${key}`];
                }
            });

            return scores;
        };

        holds[key] = {
            days: days,
            score: days ? set('average') : null,
            baseline: days ? set('baseline_average') : null,
        };
    });

    return holds;
}

/**
 * a format 5 stock model as the listing holds it (#300): tables-gnn, its scores
 * on each hold from its track record, `rows`, and its own scores the 1-day
 * hold's, as the listing's are.
 */
export function heldModelOf(overrides = {}, rows = heldTrackOf()) {
    const holds = holdsFrom(rows);

    return modelOf({
        name: 'tables-gnn',
        description: 'A model of the tables',
        scored_days: holds['1d'].days,
        score: holds['1d'].score,
        baseline: holds['1d'].baseline,
        holds: holds,
        ...overrides,
    });
}

/**
 * a format 5 listing (#300): the stock tasks naming their scores, two stock
 * models with holds -- tables-gnn, and pt-gnn, a little behind it -- and the
 * options task with pt-options, its scores on each of its three holds given
 * too. `models`, where given, takes the models' place.
 */
export function heldListingOf(models = null) {
    const behind = heldTrackOf(30, { loss: (at) => 1.62 + (at % 3) * 0.01 });

    return {
        format_version: 5,
        tasks: TASKS.map((task) => ({ ...task, scores: STOCK_SCORES.slice() })).concat([{ ...OPTIONS_TASK, scores: OPTIONS_TASK.scores.slice() }]),
        models: models || [
            heldModelOf(),
            heldModelOf({ name: 'pt-gnn', description: 'A graph model of the market' }, behind),
            optionsModelOf({ holds: holdsFrom(optionsTrackOf(30), OPTIONS_TASK.scores) }),
        ],
    };
}

/**
 * an options model's history: one night per weekday from `from`, each scored on
 * its own scores, as historyOf's are on the stock scores.
 */
export function optionsHistoryOf(count = 5, from = '2026-10-01') {
    const scores = (loss) => ({ loss: loss, ...NO_STOCK, ...NO_PARTS, profit_auc: 1.39 - loss, top10_gain: 0.03, top10_wins: 6.3 });

    return historyOf(count, {}, from).map((night, at) => ({
        ...night,
        attempt: scores(0.85 + at * 0.001),
        live: scores(0.84),
        baseline: scores(0.88),
    }));
}

/**
 * an options model's picks as the worker hands them (#279): `count` for each of
 * `holds`, best first, made on the night of 2026-10-21 -- or, given `ticker`,
 * that stock's alone.
 */
export function picksOf(holds = [1, 5, 20], count = 10, ticker = null) {
    const TICKERS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'BRK.B', 'JPM', 'XOM', 'UNH'];
    const sellOn = { 1: '2026-10-23', 5: '2026-10-29', 20: '2026-11-19' };

    return holds.flatMap((hold) => Array.from({ length: count }, (unused, at) => {
        const stock = ticker || TICKERS[at % TICKERS.length];
        const put = at % 3 === 2;

        return {
            day: '2026-10-21',
            hold: hold,
            rank: at + 1,
            ticker: stock,
            contract: `${stock.replace('.', '')}  261120${put ? 'P' : 'C'}00${String(200 + at * 5).padStart(3, '0')}000`,
            call_put: put ? 'p' : 'c',
            strike: 200 + at * 5,
            expiry: '2026-11-20',
            buy_on: '2026-10-22',
            sell_on: sellOn[hold],
            last_bid: 4.1 + at * 0.05,
            last_ask: 4.35 + at * 0.05,
            chance: 0.62 - at * 0.01,
            usual_chance: 0.48,
            gain_low: -0.35,
            gain_middle: 0.12 - at * 0.005,
            gain_high: 0.8,
        };
    }));
}

//
// a weekday the market was closed (#350): Thanksgiving, 2026. The rates
// models' nights are trading days, so the night before Fri Nov 27's is Wed
// Nov 25's
//
const CLOSED = ['2026-11-26'];

//
// the `count` trading days up to and including `last`, oldest first: the
// weekdays the market was open (#350)
//
function tradingDays(count, last) {
    const days = [];
    const at = new Date(`${last}T12:00:00Z`);

    while (days.length < count) {
        const day = at.toISOString().slice(0, 10);

        if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6 && !CLOSED.includes(day)) {
            days.unshift(day);
        }

        at.setUTCDate(at.getUTCDate() - 1);
    }

    return days;
}

//
// a number to 4 places (#350), so a made-up score is written to a csv as the
// trainer writes one, 0.529 rather than 0.5290000000000001
//
function fixed(value) {
    return Number(value.toFixed(4));
}

//
// an attempt's name (#350), as a history's `attempt` column and a track
// record's `version` give it: its night and the model's, such as
// '20261120_tables-gnn-rates'
//
function attemptName(day, name) {
    return `${day.replace(/-/g, '')}_${name}`;
}

//
// a csv cell's text (#350): empty for null, and a number as String writes it,
// which reads back as the same number
//
function textIn(value) {
    return value === null || value === undefined ? '' : String(value);
}

//
// a csv cell as a csv writer writes it (#350): quoted where it holds a comma
// or a quote, each quote inside it doubled
//
function csvCell(text) {
    return /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

//
// a csv under a header of `columns`, a line for each of `rows`, each row its
// cells' text by column (#350)
//
function csvOf(columns, rows) {
    return [columns.join(',')]
        .concat(rows.map((row) => columns.map((column) => csvCell(row[column])).join(',')))
        .join('\n');
}

//
// a csv cell's number as the worker reads it (#350): null for an empty cell,
// or a column the row does not have, never 0
//
function numberIn(text) {
    return text === '' || text === undefined ? null : Number(text);
}

//
// a cell that says yes or no, as the worker reads went_live and a rates
// model's `rates` (#350): true or false, or null for an empty cell
//
function flagIn(text) {
    if (text === 'true') {
        return true;
    }

    return text === 'false' ? false : null;
}

//
// the scores the worker reads off a row's cells under `prefix` (#350): the
// four and loss's three parts, each null for an empty cell or a column the
// row does not have, and each of the rest these reports give only where the
// row has its column -- an options model's own and the top 10's, and a
// home-values model's 3 and 12-month losses
//
const READ_SCORES = ['loss', 'auc_up', 'auc_beats', 'acc_up', 'up_log_loss', 'beats_log_loss', 'move_pinball'];
const MORE_SCORES = ['profit_auc', 'top10_gain', 'top10_wins', 'loss_3m', 'loss_12m'];

function scoresIn(cells, prefix) {
    const scores = {};

    READ_SCORES.forEach((name) => {
        scores[name] = numberIn(cells[prefix + name]);
    });

    MORE_SCORES.filter((name) => (prefix + name) in cells).forEach((name) => {
        scores[name] = numberIn(cells[prefix + name]);
    });

    return scores;
}

//
// a history's rows as the worker reads them from `cells`, each night's csv
// cells by column (#350): every night's kind, times, days and scores, as
// today, and beside them each column the night has -- `version`, the
// attempt's name, `reason`, a rates model's `rates` and `no_rates`, a
// home-values model's months, ZIP counts and simple guesses. `from`,
// `from_tuned` and `charge` come from the nights before it, as the worker
// works them out.
//
// Note: every night here starts after 5 AM UTC, so its day in New York, the
//       morning its test ran, is the day its start is written with
//
function historyRowsOf(cells) {
    let tookOver = null;

    return cells.map((cell) => {
        const listed = (name) => (cell[name] ? cell[name].split(' ').sort() : []);
        const night = {
            day: cell.day,
            kind: cell.kind,
            went_live: flagIn(cell.went_live) === true,
            trained_again: null,
            started: cell.started,
            tested: cell.started.slice(0, 10),
            held_out_days: listed('held_out_days'),
            training_days: numberIn(cell.training_days),
            studied_days: [],
            stopping_days: [],
            skipped_days: [],
            pending_days: [],
            unpicked_days: [],
            trained_again_days: [],
            training_seconds: numberIn(cell.training_seconds),
            total_seconds: numberIn(cell.total_seconds),
            trained_again_seconds: null,
            attempt: scoresIn(cell, 'attempt_'),
            live: scoresIn(cell, 'live_'),
            baseline: scoresIn(cell, 'baseline_'),
            version: cell.attempt || null,
            reason: cell.reason || null,
        };

        if ('rates' in cell) {
            night.rates = flagIn(cell.rates);
        }

        if ('month' in cell) {
            Object.assign(night, {
                month: cell.month,
                held_out_months: listed('held_out_months'),
                training_months: numberIn(cell.training_months),
                studied_months: listed('studied_months'),
                stopping_months: listed('stopping_months'),
                zips: numberIn(cell.zips),
                zips_3m: numberIn(cell.zips_3m),
                zips_12m: numberIn(cell.zips_12m),
            });
        }

        ['no_rates', 'no_change', 'carried'].filter((set) => `${set}_loss` in cell).forEach((set) => {
            night[set] = scoresIn(cell, `${set}_`);
        });

        night.from = night.kind === 'nightly' ? tookOver : null;
        night.from_tuned = false;
        night.charge = tookOver;

        if (night.went_live) {
            tookOver = night.tested;
        }

        return night;
    });
}

//
// a record's averages as the worker works them out (#350): each of `sets`'
// over the latest `window` rows -- the model's own as `average`, the rest as
// `<set>_average` -- and each hold's columns, those ending in one of `ends`,
// over the hold's own latest `window` rows that have its result. Beside the
// model's averages and the baseline's are how many rows each takes in (#363),
// `average_counts` and `baseline_average_counts`, and none beside the rest's
//
function averagedOver(rows, window, sets, ends) {
    const named = (set) => (set === 'score' ? 'average' : `${set}_average`);
    const counted = sets.filter((set) => ['score', 'baseline'].includes(set));

    rows.forEach((row, at) => {
        const recent = rows.slice(Math.max(0, at - window + 1), at + 1);

        sets.forEach((set) => {
            row[named(set)] = meanOf(recent, set);
        });

        counted.forEach((set) => {
            row[`${named(set)}_counts`] = countsOf(recent, set);
        });

        ends.forEach((end) => {
            const has = (each) => Object.keys(each.score).some((name) => name.endsWith(end) && each.score[name] !== null);
            const scored = rows.slice(0, at + 1).filter(has).slice(-window);

            sets.forEach((set) => {
                const average = row[named(set)];

                Object.keys(average).filter((name) => name.endsWith(end)).forEach((name) => {
                    const values = scored.map((each) => each[set][name]).filter((value) => value !== null);

                    average[name] = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

                    if (counted.includes(set)) {
                        row[`${named(set)}_counts`][name] = values.length;
                    }
                });
            });
        });
    });

    return rows;
}

/**
 * the stock task as format 12's listing names it (#350): Stock moves, under
 * the id the trainer gives it. The listing sorts its tasks by id, so Home
 * values comes before it -- see format12ListingOf.
 */
export const STOCK_TASK = {
    id: 'next-day-move',
    name: 'Stock moves',
    description: 'Each S&P 500 stock’s move from 9:40 AM on the next trading day to 3:40 PM that day, or 5 or 20 trading days later, scored once the last day’s prices are in.',
    scores: STOCK_SCORES.slice(),
};

/**
 * format 12's task of home values (#350), as the worker hands it: Home values,
 * scored on loss alone. Its model counts months where the others count days.
 */
export const HOUSING_TASK = {
    id: 'home-values',
    name: 'Home values',
    description: 'Each ZIP code’s change in home value over the next 1, 3 and 12 months, predicted once a new month of home values is posted, scored once those months are in.',
    scores: ['loss'],
};

/**
 * the rates a rates model's newest predictions read, as the worker hands a
 * format 12 listing's (#350): those made from Fri Dec 4's 3:40 PM prices. The
 * 30-year mortgage rate, 6.08%, down 0.04 over a week and 0.13 over 4, and
 * the 15-year, 5.41%, down 0.03 and 0.10, are each the week of Mon Nov 30's;
 * the prime rate, 6.50% and unchanged, is Wed Dec 2's.
 */
export const RATES = {
    day: '2026-12-04',
    rates: [
        { series: 'apor_30y', level: 6.08, change_1w: -0.04, change_4w: -0.13, date: '2026-11-30' },
        { series: 'apor_15y', level: 5.41, change_1w: -0.03, change_4w: -0.1, date: '2026-11-30' },
        { series: 'prime', level: 6.5, change_1w: 0, change_4w: 0, date: '2026-12-02' },
    ],
};

//
// a copy of RATES, so a case that changes one model's leaves the rest's
//
function ratesCopy() {
    return { day: RATES.day, rates: RATES.rates.map((rate) => ({ ...rate })) };
}

//
// each rates model's last 10 nights, made up (#350), oldest first, Fri Nov 20
// to Fri Dec 4: the new version's loss with the rates and with them hidden,
// the version in charge's and the baseline's, all on the night's 3 test days,
// how long it trained and then scored, in seconds, and the time its run
// started, in UTC, the next morning. With the rates, tables-gnn-rates' new
// versions did better on 6 nights and worse on 4; tables-options-rates' did
// better on 4, worse on 5 and the same on Fri Nov 27
//
const RATES_NIGHTS = {
    'tables-gnn-rates': [
        [1.631, 1.638, 1.64, 1.645, 15, 6, '09:40'],
        [1.652, 1.649, 1.65, 1.656, 8, 5, '09:40'],
        [1.668, 1.674, 1.666, 1.663, 7, 5, '09:40'],
        [1.659, 1.662, 1.661, 1.667, 9, 5, '09:40'],
        [1.627, 1.626, 1.633, 1.639, 16, 6, '09:40'],
        [1.644, 1.651, 1.647, 1.652, 8, 5, '09:40'],
        [1.671, 1.668, 1.672, 1.669, 6, 5, '09:40'],
        [1.638, 1.643, 1.641, 1.65, 8, 5, '09:40'],
        [1.646, 1.65, 1.644, 1.651, 7, 5, '09:40'],
        [1.649, 1.647, 1.644, 1.647, 14, 6, '09:40'],
    ],
    'tables-options-rates': [
        [1.204, 1.209, 1.198, 1.231, 498, 61, '09:58'],
        [1.196, 1.193, 1.204, 1.229, 176, 52, '09:36'],
        [1.241, 1.238, 1.199, 1.233, 211, 55, '09:41'],
        [1.188, 1.195, 1.196, 1.226, 164, 50, '09:29'],
        [1.183, 1.183, 1.19, 1.224, 541, 63, '10:06'],
        [1.191, 1.189, 1.187, 1.227, 188, 53, '09:38'],
        [1.186, 1.192, 1.191, 1.23, 159, 51, '09:33'],
        [1.235, 1.229, 1.188, 1.232, 223, 56, '09:44'],
        [1.19, 1.188, 1.193, 1.228, 171, 52, '09:35'],
        [1.179, 1.186, 1.19, 1.225, 512, 64, '10:02'],
    ],
};

//
// what each rates model scores, from a loss (#350): tables-gnn-rates the stock
// scores, each better as loss is, and its top 10's; tables-options-rates the
// options scores alike. `hidden` are the scores its history gives again with
// the rates hidden, `twin` the listed model it is without the rates, and
// `base` its twin's loss in its track record, before each day's difference
//
const RATES_MODELS = {
    'tables-gnn-rates': {
        twin: 'tables-gnn',
        hidden: ['loss', 'auc_up', 'auc_beats', 'acc_up'],
        base: 1.64,
        scores: (loss) => ({ loss: loss, auc_up: fixed(2.16 - loss), auc_beats: fixed(2.13 - loss), acc_up: fixed(2.14 - loss), top10_gain: 0.0012, top10_wins: 5.5 }),
        baseline: (loss) => ({ loss: loss, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.52, top10_gain: 0.0003, top10_wins: 5.1 }),
    },
    'tables-options-rates': {
        twin: 'tables-options',
        hidden: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'],
        base: 0.84,
        scores: (loss) => ({ loss: loss, profit_auc: fixed(1.75 - loss), top10_gain: fixed((1.24 - loss) / 2), top10_wins: fixed(5 + (1.24 - loss) * 40) }),
        baseline: (loss) => ({ loss: loss, profit_auc: 0.5, top10_gain: -0.042, top10_wins: 4.1 }),
    },
};

//
// a rates model's nights as its history's csv cells (#350) -- see
// ratesHistoryOf -- and the columns they come under: `columns` false leaves
// out `rates` and the `no_rates_` scores, as a history before format 12 does
//
function ratesNightCells({ name = 'tables-gnn-rates', before = 4, reading = 10, columns = true } = {}) {
    const model = RATES_MODELS[name];
    const scored = Object.keys(model.scores(1));
    const days = tradingDays(before + reading, '2026-12-04');
    const header = ['day', 'kind', 'went_live', 'reason', 'attempt']
        .concat(columns ? ['rates'] : [])
        .concat(['held_out_days', 'training_days', 'started', 'training_seconds', 'total_seconds'])
        .concat(['attempt_', 'live_', 'baseline_'].flatMap((set) => scored.map((score) => set + score)))
        .concat(columns ? model.hidden.map((score) => `no_rates_${score}`) : []);

    const rows = days.map((day, at) => {
        const [withRates, without, live, baseline, training, scoring, clock] = RATES_NIGHTS[name][(((at - days.length) % 10) + 10) % 10];
        const first = at === 0;
        const reads = at >= before;
        const went = first || withRates < baseline;
        const weekly = first || at === before || new Date(`${day}T12:00:00Z`).getUTCDay() === 5;
        const cells = {
            day: day,
            kind: weekly ? 'weekly' : 'nightly',
            went_live: String(went),
            reason: first ? 'first' : (went ? 'ahead_of_baseline' : 'behind_baseline'),
            attempt: attemptName(day, name),
            held_out_days: tradingDays(6, day).slice(0, 3).join(' '),
            training_days: String(7 + at),
            started: `${dayAfter(day)}T${clock}:00+00:00`,
            training_seconds: String(training),
            total_seconds: String(training + scoring),
        };
        const write = (set, scores) => scored.forEach((score) => {
            cells[set + score] = scores ? textIn(scores[score]) : '';
        });

        write('attempt_', model.scores(withRates));
        write('live_', first ? null : model.scores(live));
        write('baseline_', model.baseline(baseline));

        if (columns) {
            cells.rates = String(reads);
            model.hidden.forEach((score) => {
                cells[`no_rates_${score}`] = reads ? textIn(model.scores(without)[score]) : '';
            });
        }

        return cells;
    });

    return { header: header, rows: rows };
}

/**
 * a rates model's history (#350), as the worker hands it from a format 12
 * report: `before` nights whose new version did not read the rates, then
 * `reading` nights whose did, up to Fri Dec 4, each a trading day. The last
 * 10 nights are Fri Nov 20 to Fri Dec 4, made up. `name` is
 * 'tables-gnn-rates' or 'tables-options-rates', and `columns` false leaves out
 * `rates` and `no_rates`, as a history before format 12 does.
 *
 * Each night's `version` names its new version, '20261120_tables-gnn-rates',
 * and `rates` says whether it read the rates. A night that did not has
 * `no_rates` with every score null. The first night is the model's first
 * version, `reason` 'first', which went live with no version in charge to
 * test against. It and the first night reading the rates are weekly retrains,
 * as is every Friday's; the rest are nightly updates. Every other night went
 * live where its new version beat the baseline, 'ahead_of_baseline', and was
 * kept back otherwise, 'behind_baseline'.
 *
 * By default, Mon Nov 16 to Thu Nov 19 do not read the rates and Fri Nov 20 to
 * Fri Dec 4 do. On loss, tables-gnn-rates' rates helped on 6 of those 10
 * nights and hurt on 4 -- tested both ways, 1.631 and 1.638 on Fri Nov 20 --
 * and 10 of its 14 nights went live, the newest Thu Dec 3's; Thu Nov 19, Tue
 * Nov 24, Tue Dec 1 and Fri Dec 4 were kept back. tables-options-rates'
 * helped on 4, hurt on 5 and made no difference on Fri Nov 27, 1.183 both
 * ways, and 11 of its 14 went live, the newest Fri Dec 4's. The nights always
 * end on Fri Dec 4: `reading: 0` gives Tue Dec 1 to Fri Dec 4, none reading
 * the rates, and `reading: 25` nights from Mon Oct 26 that read them from Fri
 * Oct 30 on -- see ratesTrackOf.
 */
export function ratesHistoryOf(options = {}) {
    return historyRowsOf(ratesNightCells(options).rows);
}

/**
 * the csv a rates model's history is read from (#350): ratesHistoryOf's, from
 * the same options, as the api answers it.
 */
export function ratesHistoryCsv(options = {}) {
    const { header, rows } = ratesNightCells(options);

    return csvOf(header, rows);
}

//
// how much lower a rates model's loss was than its twin's each day, made up
// (#350) -- higher where it was worse. On the 20 days to Thu Dec 3 from Thu
// Nov 5, it was lower on 13, by 0.061 in all, and higher on 7, by 0.021: 0.002
// lower on average. On the 9 from Fri Nov 20, lower on 6, by 0.028, and higher
// on 3, by 0.008. A day not here differs by 0.001
//
const AGAINST = {
    '2026-10-26': 0.001,
    '2026-10-27': -0.002,
    '2026-10-28': 0.002,
    '2026-10-29': -0.001,
    '2026-10-30': -0.006,
    '2026-11-02': -0.005,
    '2026-11-03': 0.002,
    '2026-11-04': -0.004,
    '2026-11-05': 0.005,
    '2026-11-06': -0.003,
    '2026-11-09': 0.004,
    '2026-11-10': 0.006,
    '2026-11-11': -0.004,
    '2026-11-12': 0.005,
    '2026-11-13': 0.004,
    '2026-11-16': -0.003,
    '2026-11-17': 0.005,
    '2026-11-18': -0.003,
    '2026-11-19': 0.004,
    '2026-11-20': 0.004,
    '2026-11-23': 0.006,
    '2026-11-24': -0.003,
    '2026-11-25': 0.005,
    '2026-11-27': 0.004,
    '2026-11-30': -0.002,
    '2026-12-01': 0.005,
    '2026-12-02': -0.003,
    '2026-12-03': 0.004,
};

//
// a twin's loss on a day, made up (#350): `base`, or 0.01 or 0.02 above it,
// by turns
//
function twinLoss(day, base) {
    return fixed(base + (Math.round(Date.parse(`${day}T12:00:00Z`) / 86400000) % 3) * 0.01);
}

//
// a track record over `days`, its averages worked out as the worker works them
// (#350): a stock model's or an options model's, as `name`'s is, each day's
// loss `loss(day)` -- an options model's top 10 gain `gain(day)` -- and the
// baseline's as heldTrackOf's and optionsTrackOf's are. Every day's 1-day hold
// is in, the 5-day hold's for all but the newest 5 days, and the 20-day
// hold's for all but the newest 20
//
function heldRowsOf(name, days, loss, gain) {
    const options = name === 'tables-options-rates';
    const rows = days.map((day, at) => {
        const five = at < days.length - 5;
        const twenty = at < days.length - 20;

        return {
            day: day,
            score: options
                ? optionsScoresAt(loss(day), gain(day), { 1: true, 5: five, 20: twenty })
                : heldScoresAt(loss(day), { '1d': true, '5d': five, '20d': twenty }),
            baseline: options
                ? optionsScoresAt(0.88, -0.04, { 1: true, 5: five, 20: twenty })
                : heldScoresAt(BASELINE.loss, { '1d': true, '5d': five, '20d': twenty }, true),
            down_days: null,
            down_in_a_row: null,
            down_hold: null,
        };
    });

    return withAverages(rows, options ? ['_1d', '_5d', '_20d'] : ['_1d', '_5d', '_20d', '_combined']);
}

/**
 * a rates model's track record (#350), as the worker hands one from a format
 * 12 report, from the same options as ratesHistoryOf: a day for each of its
 * history's nights but the newest, Mon Nov 16 to Thu Dec 3 by default, each
 * naming the version that predicted it, `version` -- the newest night up to it
 * that went live. Its averages are over 20 days, and its holds' as
 * heldRowsOf has them: none of the 20-day hold's by default.
 *
 * Each day's loss is its twin's on the day -- see twinTrackOf -- less the day's
 * difference in AGAINST. By default its versions read the rates from Fri Nov
 * 20, 9 days, and on loss it beat tables-gnn on 6 of them, by 0.002 on
 * average; the 4 days before were predicted without the rates. With `reading:
 * 25` they read them from Fri Oct 30, 24 days, and on the last 20 of those it
 * beat tables-gnn on 13, by 0.002 on average.
 */
export function ratesTrackOf({ name = 'tables-gnn-rates', before = 4, reading = 10 } = {}) {
    const model = RATES_MODELS[name];
    const nights = ratesHistoryOf({ name: name, before: before, reading: reading });
    const versions = {};
    let version = null;

    nights.forEach((night) => {
        version = night.went_live ? night.version : version;
        versions[night.day] = version;
    });

    const differs = (day) => (day in AGAINST ? AGAINST[day] : 0.001);
    const rows = heldRowsOf(
        name,
        nights.slice(0, -1).map((night) => night.day),
        (day) => fixed(twinLoss(day, model.base) - differs(day)),
        (day) => fixed(0.03 + differs(day)),
    );

    return rows.map((row) => ({ ...row, version: versions[row.day] }));
}

/**
 * the track record of a rates model's twin (#350), the model it is without the
 * rates -- tables-gnn for 'tables-gnn-rates', tables-options for
 * 'tables-options-rates' -- as the worker hands it: `count` trading days up to
 * Thu Dec 3, the day a rates track record ends, so the two overlap on every day
 * of the rates model's and the twin's reach 20 or more further back. Its loss
 * is 1.64, 1.65 or 1.66 by turns -- an options model's 0.84 to 0.86 -- and each
 * day names its own night's version.
 */
export function twinTrackOf({ name = 'tables-gnn-rates', count = 50 } = {}) {
    const model = RATES_MODELS[name];

    return heldRowsOf(name, tradingDays(count, '2026-12-03'), (day) => twinLoss(day, model.base), () => 0.03)
        .map((row) => ({ ...row, version: attemptName(row.day, model.twin) }));
}

//
// a rates model's listing entry's attempts, and its live version: the newest
// night that went live (#350)
//
function ratesLive(history) {
    const went = history.filter((night) => night.went_live);
    const live = went[went.length - 1];

    return {
        live: { since: live.day, kind: live.kind, days: null, fine_tune: null },
        attempts: { total: history.length, went_live: went.length },
    };
}

//
// a listed model as the worker hands one whose entry gives no `rates` (#350):
// without the key, where a case overrides it with null
//
function ratesOrNone(model) {
    if (model.rates === null || model.rates === undefined) {
        delete model.rates;
    }

    return model;
}

//
// an options model's scores on each hold with the stock scores it has none
// of, as the worker reads the listing's
//
function optionsHolds(holds) {
    const each = (scores) => (scores ? { ...NO_STOCK, ...scores } : null);
    const out = {};

    Object.keys(holds).forEach((key) => {
        out[key] = { days: holds[key].days, score: each(holds[key].score), baseline: each(holds[key].baseline) };
    });

    return out;
}

/**
 * tables-gnn-rates as a format 12 listing holds it, after the worker (#350):
 * tables-gnn plus the rates, of the stock task, STOCK_TASK. Its scores on
 * each hold are its track record's, ratesTrackOf's: 13 scored days, so New,
 * the 5-day hold's 8 and none of the 20-day hold's. Its 10 of 14 attempts
 * that went live are its history's, ratesHistoryOf's, the live one Thu Dec
 * 3's nightly update. It carries RATES, the rates its newest predictions read;
 * `rates: null` leaves them out, as a listing does until the version in charge
 * reads them.
 */
export function ratesModelOf(overrides = {}) {
    const rows = ratesTrackOf();

    return ratesOrNone(heldModelOf({
        name: 'tables-gnn-rates',
        task: STOCK_TASK.id,
        description: 'Graph neural network trained on the daily tables, with the prime rate and mortgage rates',
        started: rows[0].day,
        average_days: 20,
        ...ratesLive(ratesHistoryOf()),
        rates: ratesCopy(),
        ...overrides,
    }, rows));
}

/**
 * tables-options-rates as a format 12 listing holds it, after the worker
 * (#350): tables-options plus the rates, of the options task. Its scores on
 * each hold are its track record's, ratesTrackOf's with the same name: 13
 * scored days, the 5-day hold's 8 and none of the 20-day hold's. Its 11 of 14
 * attempts that went live are its history's, the live one Fri Dec 4's weekly
 * retrain. It carries RATES; `rates: null` leaves them out.
 */
export function optionsRatesModelOf(overrides = {}) {
    const name = 'tables-options-rates';
    const rows = ratesTrackOf({ name: name });
    const holds = optionsHolds(holdsFrom(rows, OPTIONS_TASK.scores));

    return ratesOrNone(optionsModelOf({
        name: name,
        description: 'Graph neural network that scores every S&P 500 option from the daily tables, with the prime rate and mortgage rates',
        started: rows[0].day,
        scored_days: holds['1d'].days,
        average_days: 20,
        score: holds['1d'].score,
        baseline: holds['1d'].baseline,
        holds: holds,
        ...ratesLive(ratesHistoryOf({ name: name })),
        rates: ratesCopy(),
        ...overrides,
    }));
}

//
// tables-options as a format 12 listing holds it (#350): the twin of
// tables-options-rates, its scores on each hold its track record's
//
function tablesOptionsModelOf() {
    const rows = twinTrackOf({ name: 'tables-options-rates' });
    const holds = optionsHolds(holdsFrom(rows, OPTIONS_TASK.scores));

    return optionsModelOf({
        name: 'tables-options',
        description: 'Graph neural network that scores every S&P 500 option from the daily tables',
        started: rows[0].day,
        scored_days: holds['1d'].days,
        score: holds['1d'].score,
        baseline: holds['1d'].baseline,
        holds: holds,
    });
}

//
// tables-housing's name, the month its first version predicted from, and the
// night that version ran, early Tue Dec 8 (#350)
//
const HOUSING = 'tables-housing';
const HOUSING_FIRST_MONTH = '2026-10-01';
const HOUSING_FIRST_NIGHT = '2026-12-07';

//
// the month `count` months after `month`, each written as its first day
// (#350): '2027-01-01' 3 months after '2026-10-01'
//
function monthAfter(month, count) {
    const at = new Date(`${month.slice(0, 7)}-01T12:00:00Z`);

    at.setUTCMonth(at.getUTCMonth() + count);

    return at.toISOString().slice(0, 10);
}

//
// `count` months from `first` on, as a history's cell lists them (#350): a
// space between each
//
function monthsFrom(first, count) {
    return Array.from({ length: count }, (unused, at) => monthAfter(first, at)).join(' ');
}

//
// the night a month's retrain runs (#350): the first weekday on or after the
// 20th of the month after it, the day the month's home values count. None of
// the months here has a holiday there
//
function retrainNight(month) {
    const at = new Date(`${monthAfter(month, 1).slice(0, 7)}-20T12:00:00Z`);

    while (at.getUTCDay() === 0 || at.getUTCDay() === 6) {
        at.setUTCDate(at.getUTCDate() + 1);
    }

    return at.toISOString().slice(0, 10);
}

/**
 * tables-housing as a format 12 listing holds it, after the worker (#350): 5
 * scored months, so New, averaged over 12, not the listing's 20. Its first
 * version, made from October 2026's values on the night of Mon Dec 7, is
 * live, 1 of 1 attempts: trained on 120 months and stopped on 3, Apr 2016 to
 * Jun 2026. Its loss is 0.0042 against the baseline's 0.0044, the better
 * simple guess's: on the 1-month hold, 5 months; on the 3-month hold 0.0120
 * against 0.0117, 3 months; none yet on the 12-month hold. Never down.
 */
export function housingModelOf(overrides = {}) {
    const loss = (value) => ({ loss: value, ...NO_STOCK, ...NO_PARTS });

    return {
        name: HOUSING,
        task: HOUSING_TASK.id,
        description: 'Graph neural network that predicts each ZIP code’s change in home value over the next 1, 3 and 12 months',
        started: HOUSING_FIRST_MONTH,
        retired: null,
        scored_days: 5,
        average_days: 12,
        live: {
            since: HOUSING_FIRST_NIGHT,
            kind: 'first',
            days: { training: 120, stopping: 3, first: '2016-04-01', last: '2026-06-01' },
            fine_tune: null,
        },
        attempts: { total: 1, went_live: 1 },
        score: loss(0.0042),
        baseline: loss(0.0044),
        holds: {
            '1m': { days: 5, score: loss(0.0042), baseline: loss(0.0044) },
            '3m': { days: 3, score: loss(0.012), baseline: loss(0.0117) },
            '12m': { days: 0, score: null, baseline: null },
        },
        down: null,
        behind: [],
        ...overrides,
    };
}

/**
 * tables-housing's monthly retrains, made up (#350), by the names
 * housingHistoryOf takes: whether each went live and why, and four losses,
 * each on its 3 test months -- `loss` the 1-month hold's and `loss_3m` the
 * oldest test month's 3-month hold's -- the new version's, the version in
 * charge's (none for the first), no change's and carried forward's. The
 * baseline's is the lower of the last two.
 *
 *     first                 went live: 0.0046, against no change's 0.0056 and
 *                           carried forward's 0.0048
 *     ahead_of_baseline     went live, ahead of both simple guesses
 *     behind_carried        kept back, behind carried forward, the better guess
 *     behind_no_change      kept back, behind no change, the better guess
 *     same_for_every_zip    kept back though ahead of both: the same prediction
 *                           for every ZIP code
 */
export const HOUSING_RETRAINS = {
    first: { went_live: true, reason: 'ahead_of_baseline', loss: [0.0046, null, 0.0056, 0.0048], loss_3m: [0.0121, null, 0.0152, 0.0127] },
    ahead_of_baseline: { went_live: true, reason: 'ahead_of_baseline', loss: [0.0045, 0.0046, 0.0057, 0.0047], loss_3m: [0.0119, 0.0121, 0.0149, 0.0125] },
    behind_carried: { went_live: false, reason: 'behind_baseline', loss: [0.0048, 0.0045, 0.0059, 0.0046], loss_3m: [0.0128, 0.0119, 0.0155, 0.0124] },
    behind_no_change: { went_live: false, reason: 'behind_baseline', loss: [0.0052, 0.0049, 0.005, 0.0051], loss_3m: [0.0137, 0.0128, 0.0131, 0.0134] },
    same_for_every_zip: { went_live: false, reason: 'same_for_every_zip', loss: [0.0046, 0.0045, 0.0064, 0.0047], loss_3m: [0.0122, 0.012, 0.0163, 0.0126] },
};

//
// tables-housing's history's columns (#350): its retrain's, then each set's
// loss on the 1-month hold, and again on the 3 and 12-month holds
//
const MONTH_HISTORY_COLUMNS = [
    'day', 'month', 'kind', 'went_live', 'reason', 'attempt', 'held_out_months', 'training_months',
    'studied_months', 'stopping_months', 'started', 'training_seconds', 'total_seconds', 'zips', 'zips_3m', 'zips_12m',
].concat(['', '_3m', '_12m'].flatMap((end) => ['attempt_', 'live_', 'baseline_', 'no_change_', 'carried_'].map((set) => `${set}loss${end}`)));

//
// tables-housing's retrains as its history's csv cells (#350) -- see
// housingHistoryOf
//
function housingHistoryCells(nights) {
    return ['first'].concat(nights).map((name, at) => {
        const retrain = HOUSING_RETRAINS[name];
        const month = monthAfter(HOUSING_FIRST_MONTH, at);
        const day = at === 0 ? HOUSING_FIRST_NIGHT : retrainNight(month);
        const cells = {
            day: day,
            month: month,
            kind: 'monthly',
            went_live: String(retrain.went_live),
            reason: retrain.reason,
            attempt: attemptName(day, HOUSING),
            held_out_months: monthsFrom(monthAfter(month, -3), 3),
            training_months: '123',
            studied_months: monthsFrom(monthAfter(month, -126), 120),
            stopping_months: monthsFrom(monthAfter(month, -6), 3),
            started: `${dayAfter(day)}T10:12:31+00:00`,
            training_seconds: (2711.4 + at * 61).toFixed(1),
            total_seconds: (2808.9 + at * 61).toFixed(1),
            zips: String(26241 + at * 9),
            zips_3m: String(25502 + at * 9),
            zips_12m: '',
        };

        [['', retrain.loss], ['_3m', retrain.loss_3m], ['_12m', [null, null, null, null]]].forEach(([end, [attempt, live, none, kept]]) => {
            cells[`attempt_loss${end}`] = textIn(attempt);
            cells[`live_loss${end}`] = textIn(live);
            cells[`baseline_loss${end}`] = none === null ? '' : textIn(Math.min(none, kept));
            cells[`no_change_loss${end}`] = textIn(none);
            cells[`carried_loss${end}`] = textIn(kept);
        });

        return cells;
    });
}

/**
 * tables-housing's history (#350), as the worker hands it from a format 12
 * report: a monthly retrain for each month from October 2026. The first, the
 * only one by default, went live, `reason` 'ahead_of_baseline': made from
 * October 2026's values on the night of Mon Dec 7, its test run early Tue Dec
 * 8, named '20261207_tables-housing'. Each of `nights` is one more, a month
 * later, by its name in HOUSING_RETRAINS -- November 2026's on the night of
 * Mon Dec 21, December's on Wed Jan 20 and so on, the first weekday from the
 * 20th of the month after.
 *
 * Each held out its 3 months before its own, Jul to Sep 2026 for October's,
 * stopped on the 3 before them, and trained on the 120 before those, from Apr
 * 2016: 123 months. Its `zips` are 26,241 for the first, its `_12m` losses
 * all null, and its `_3m` losses the oldest test month's.
 */
export function housingHistoryOf(nights = []) {
    return historyRowsOf(housingHistoryCells(nights));
}

/**
 * the csv tables-housing's history is read from (#350): housingHistoryOf's,
 * from the same nights, as the api answers it.
 */
export function housingHistoryCsv(nights = []) {
    return csvOf(MONTH_HISTORY_COLUMNS, housingHistoryCells(nights));
}

//
// tables-housing's track record's columns (#350): a month's and its version's,
// then five for the 1-month hold, and the five again for the 3 and 12-month
// holds, each ending `_3m` and `_12m`
//
const MONTH_TRACK_COLUMNS = ['month', 'version']
    .concat(['', '_3m', '_12m'].flatMap((end) => ['zips', 'loss', 'baseline_loss', 'no_change_loss', 'carried_loss'].map((name) => name + end)));

//
// a month's losses on the 3 and 12-month holds, made up (#350): the model's,
// no change's and carried forward's. The 3-month hold's take turns, the
// model's behind carried forward's on average
//
const THREE_MONTHS = [[0.0123, 0.0141, 0.0117], [0.012, 0.0136, 0.0119], [0.0117, 0.0137, 0.0115]];
const TWELVE_MONTHS = [0.0412, 0.0534, 0.0467];

//
// tables-housing's months as its track record's csv cells (#350) -- see
// housingTrackOf
//
function housingTrackCells(count, from, {
    loss = (at) => fixed(0.004 + at * 0.0001),
    noChange = (at) => fixed(0.0049 + at * 0.0001),
    carried = (at) => fixed(0.0042 + at * 0.0001),
    three = Math.max(0, count - 2),
    twelve = Math.max(0, count - 11),
    history = housingHistoryOf(),
} = {}) {
    const went = history.filter((night) => night.went_live);

    return Array.from({ length: count }, (unused, at) => {
        const month = monthAfter(from, at);
        const by = went.filter((night) => night.month <= month).pop();
        const cells = { month: month, version: by ? by.version : '' };
        const hold = (end, scored, zips, [model, none, kept]) => {
            cells[`zips${end}`] = scored ? String(zips) : '';
            cells[`loss${end}`] = scored ? textIn(model) : '';
            cells[`baseline_loss${end}`] = scored ? textIn(Math.min(none, kept)) : '';
            cells[`no_change_loss${end}`] = scored ? textIn(none) : '';
            cells[`carried_loss${end}`] = scored ? textIn(kept) : '';
        };

        hold('', true, 26418 - (count - 1 - at) * 9, [loss(at), noChange(at), carried(at)]);
        hold('_3m', at < three, 25488 + at * 27, THREE_MONTHS[at % 3]);
        hold('_12m', at < twelve, 24912 + at * 23, TWELVE_MONTHS);

        return cells;
    });
}

/**
 * tables-housing's track record (#350), as the worker hands it from a format
 * 12 report: `count` months from `from`, each its `day` and `month` alike,
 * '2026-10-01', the version that predicted it -- the newest retrain in
 * `options.history`, housingHistoryOf()'s by default, from a month up to it
 * that went live -- and the ZIP codes each hold scored. Its averages are over
 * the latest 12 months, the model's, the baseline's and each simple guess's,
 * and each longer hold's over its own latest 12 scored months, as the worker
 * works them out.
 *
 * By default, October 2026 to February 2027: losses 0.0040 to 0.0044, an
 * average of 0.0042; no change's 0.0049 to 0.0053, 0.0051; carried forward's
 * 0.0042 to 0.0046, 0.0044, which is the baseline's, the lower each month. Its
 * newest month scored 26,418 ZIP codes, each before it 9 fewer. The 3-month
 * hold is in for all but the newest 2 months, October to December 2026 by
 * default: 0.0120 on average against no change's 0.0138 and carried forward's
 * 0.0117. The 12-month hold for all but the newest 11, so none by default.
 *
 * `options.loss(at)`, `noChange(at)` and `carried(at)` take the place of each
 * month's 1-month losses, and `three` and `twelve` of how many of the oldest
 * months the longer holds are in for.
 */
export function housingTrackOf(count = 5, from = HOUSING_FIRST_MONTH, options = {}) {
    const rows = housingTrackCells(count, from, options).map((cells) => ({
        day: cells.month,
        month: cells.month,
        version: cells.version || null,
        zips: numberIn(cells.zips),
        zips_3m: numberIn(cells.zips_3m),
        zips_12m: numberIn(cells.zips_12m),
        score: scoresIn(cells, ''),
        baseline: scoresIn(cells, 'baseline_'),
        no_change: scoresIn(cells, 'no_change_'),
        carried: scoresIn(cells, 'carried_'),
        down_days: null,
        down_in_a_row: null,
        down_hold: null,
    }));

    return averagedOver(rows, 12, ['score', 'baseline', 'no_change', 'carried'], ['_3m', '_12m']);
}

/**
 * the csv tables-housing's track record is read from (#350): housingTrackOf's,
 * from the same arguments, as the api answers it.
 */
export function housingTrackCsv(count = 5, from = HOUSING_FIRST_MONTH, options = {}) {
    return csvOf(MONTH_TRACK_COLUMNS, housingTrackCells(count, from, options));
}

/**
 * a format 12 listing as the worker hands it (#350): the tasks in the
 * listing's order, sorted by id -- Home values, Stock moves, Option picks --
 * and the models, each carrying how many scored days or months its scores
 * average, 20 or tables-housing's 12. Stock moves has tables-gnn, its scores
 * twinTrackOf's, pt-gnn and tables-gnn-rates; Option picks pt-options,
 * tables-options and tables-options-rates; Home values tables-housing. Only
 * the two rates models carry `rates`.
 */
export function format12ListingOf() {
    const [, ptGnn, ptOptions] = heldListingOf().models;
    const twin = twinTrackOf();
    const stock = (model) => ({ ...model, task: STOCK_TASK.id });

    return {
        tasks: [HOUSING_TASK, STOCK_TASK, OPTIONS_TASK].map((task) => ({ ...task, scores: task.scores.slice() })),
        models: [
            stock(heldModelOf({ description: 'Graph neural network trained on the daily tables', started: twin[0].day }, twin)),
            stock(ptGnn),
            ratesModelOf(),
            { ...ptOptions, holds: optionsHolds(ptOptions.holds) },
            tablesOptionsModelOf(),
            optionsRatesModelOf(),
            housingModelOf(),
        ].map((model) => ({ average_days: 20, ...model, live: { went_live_on: null, days: null, fine_tune: null, ...model.live } })),
        average_days: 20,
    };
}

//
// what the worker answers for one message (#350), run in this process as
// worker/model-report.test.js runs it: it assigns self.onmessage, and the
// handler is handed a synthetic event
//
function workerAnswer(data) {
    const run = jest.requireActual('../import/worker/model/report.js').default;
    const posted = [];
    const realPostMessage = self.postMessage;

    self.postMessage = (answer) => posted.push(answer);

    try {
        run();
        self.onmessage({ data: data });
    } finally {
        self.postMessage = realPostMessage;
        self.onmessage = null;
    }

    return posted[0];
}

//
// the task of 5-minute moves as a format 12 listing names it (#350): each
// stock's move over the next 5, 15 and 30 minutes, scored on the stock scores,
// so the pages draw its model as a stock model's
//
const MINUTES_TASK = {
    id: 'next-5-minutes',
    name: '5-minute moves',
    description: 'Each S&P 500 stock’s move over the next 5 minutes, and over 15 and 30, predicted every 5 minutes, scored once the day’s minutes are in.',
    scores: STOCK_SCORES.slice(),
};

//
// tables-minutes' stock scores on a day, made up (#350): the model's beside a
// loss of `loss`, or the baseline's. Its reports give the two scores its loss
// adds up too -- see minutesPartsAt -- and its listing doesn't
//
function minutesScoresAt(loss, baseline = false) {
    return baseline
        ? { loss: loss, auc_up: 0.5, auc_beats: 0.5, acc_up: 0.527, top10_gain: -0.0015, top10_wins: 2.5 }
        : { loss: loss, auc_up: 0.515, auc_beats: 0.501, acc_up: 0.522, top10_gain: -0.0021, top10_wins: 2.2 };
}

//
// the two scores a loss of tables-minutes' adds up (#361): whether each stock
// went up, and a coin flip's on whether it beat the average stock
//
function minutesPartsAt(loss) {
    return { up_log_loss: fixed(loss - 0.6931), beats_log_loss: 0.6931 };
}

//
// tables-minutes as the api's listing gives it, before the worker reads it
// (#350): see minutesListingOf. Its holds are `5m`, `15m` and `30m`, the
// 5-minute hold's its own scores again, as a stock model's `1d` is
//
function minutesEntry() {
    const held = (loss, baseline) => ({ days: 17, score: minutesScoresAt(loss), baseline: minutesScoresAt(baseline, true) });

    return {
        name: 'tables-minutes',
        task: MINUTES_TASK.id,
        description: 'Graph neural network that predicts, every 5 minutes, each S&P 500 stock’s move over the next 5, 15 and 30 minutes',
        started: '2026-11-12',
        retired: null,
        scored_days: 17,
        live: { since: '2026-12-07', kind: 'nightly', days: { training: 20, stopping: 3, first: '2026-10-28', last: '2026-12-02' }, fine_tune: null },
        attempts: { total: 21, went_live: 12 },
        score: minutesScoresAt(1.3854),
        baseline: minutesScoresAt(1.3861, true),
        holds: { '5m': held(1.3854, 1.3861), '15m': held(1.3876, 1.3863), '30m': held(1.3904, 1.3872) },
        down: null,
        behind: behindOf(null, null, null),
    };
}

//
// tables-minutes' track record as its csv's cells (#350): see minutesTrackOf
//
function minutesTrackCells() {
    return tradingDays(17, '2026-12-07').map((day, at) => {
        const cells = { day: day };
        const write = (set, end, scores) => Object.keys(scores).forEach((score) => {
            cells[`${set}${score}${end}`] = textIn(scores[score]);
        });

        ['', '_15m', '_30m'].forEach((end, longer) => {
            const loss = fixed(1.384 + (at % 3) * 0.001 + longer * 0.002);
            const baseline = fixed(1.386 + longer * 0.001);

            write('', end, { ...minutesScoresAt(loss), ...minutesPartsAt(loss) });
            write('baseline_', end, { ...minutesScoresAt(baseline, true), ...minutesPartsAt(baseline) });
        });

        return cells;
    });
}

/**
 * a format 12 listing of tables-minutes alone (#350), as the page gets it: the
 * real worker's reading of the api's json, with the task of 5-minute moves,
 * scored on the stock scores. Made up: 17 scored days, so New, and a loss of
 * 1.3854 against the baseline's 1.3861. The api gives its holds as `5m`,
 * `15m` and `30m`, minutes (#361): 17 days on each, at 1.3854, 1.3876 and 1.3904
 * against the baseline's 1.3861, 1.3863 and 1.3872.
 */
export function minutesListingOf() {
    const read = workerAnswer({ kind: 'list', report: { format_version: 12, average_days: 20, tasks: [MINUTES_TASK], models: [minutesEntry()] } });

    return { tasks: read.tasks, models: read.models, average_days: read.average_days };
}

/**
 * tables-minutes' track record (#350), as the page gets it: the real worker's
 * reading of the api's csv, over 20 days. A row for each of its 17 scored
 * trading days, Thu Nov 12 to Mon Dec 7, with its stock scores, the two its loss
 * adds up and the baseline's on its 5-minute hold, its own columns, and again on
 * its 15 and 30-minute holds, ending `_15m` and `_30m` (#361). Its loss is 1.384,
 * 1.385 and 1.386 by turns, and 0.002 and 0.004 more on the longer holds; the
 * baseline's 1.386, 1.387 and 1.388.
 */
export function minutesTrackOf() {
    const cells = minutesTrackCells();

    return workerAnswer({ kind: 'track-record', report: csvOf(Object.keys(cells[0]), cells), name: 'tables-minutes', average_days: 20 }).rows;
}

/**
 * tables-minutes' history (#361), as the page gets it: the real worker's reading
 * of the api's csv. `count` nights up to Mon Dec 7, each tested on its 5-minute
 * hold, the plain columns: the first went live, and every other one after it.
 */
export function minutesHistoryOf(count = 5) {
    const rows = tradingDays(count, '2026-12-07').map((day, at) => {
        const cells = {
            day: day,
            kind: at === 0 || new Date(`${day}T12:00:00Z`).getUTCDay() === 5 ? 'weekly' : 'nightly',
            went_live: String(at % 2 === 0),
            reason: at % 2 === 0 ? 'ahead_of_baseline' : 'behind_baseline',
            attempt: attemptName(day, 'tables-minutes'),
            held_out_days: tradingDays(4, day).slice(0, 3).join(' '),
            training_days: String(20 + at),
            started: `${dayAfter(day)}T09:12:44+00:00`,
            training_seconds: '307.8',
            total_seconds: '331.1',
        };

        [['attempt_', 1.3852 + (at % 2) * 0.0011], ['live_', at ? 1.3856 : null], ['baseline_', 1.3859]].forEach(([set, value]) => {
            const loss = value === null ? null : fixed(value);
            const scores = { ...minutesScoresAt(loss, set === 'baseline_'), ...minutesPartsAt(loss) };

            Object.keys(scores).forEach((score) => {
                cells[set + score] = loss === null ? '' : textIn(scores[score]);
            });
        });

        return cells;
    });

    return workerAnswer({ kind: 'history', report: csvOf(Object.keys(rows[0]), rows), name: 'tables-minutes' }).rows;
}

//
// tables-gnn-prices (#361), the one model in scores.js's PREDICTS_ONLY: how big
// each stock's move will be on the next trading day, and nothing else. Its
// reports have the columns of every Stock moves model, the holds it will never
// have among them, empty
//
const PRICES = 'tables-gnn-prices';

//
// the weekdays the market was closed from Dec 5, 2024, the first day its first
// version trained on, to Jan 15, 2027, Jan 9, 2025's day of mourning among them
//
const MARKET_CLOSED = [
    '2024-12-25', '2025-01-01', '2025-01-09', '2025-01-20', '2025-02-17', '2025-04-18', '2025-05-26',
    '2025-06-19', '2025-07-04', '2025-09-01', '2025-11-27', '2025-12-25', '2026-01-01', '2026-01-19',
    '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26',
    '2026-12-25', '2027-01-01',
];

//
// every trading day from `first` to `last`, oldest first
//
function marketDays(first, last) {
    const days = [];
    const at = new Date(`${first}T12:00:00Z`);

    while (at.toISOString().slice(0, 10) <= last) {
        const day = at.toISOString().slice(0, 10);

        if (at.getUTCDay() !== 0 && at.getUTCDay() !== 6 && !MARKET_CLOSED.includes(day)) {
            days.push(day);
        }

        at.setUTCDate(at.getUTCDate() + 1);
    }

    return days;
}

//
// its six weekly attempts: the last trading day of each week, the size of the
// move of its new version, the version in charge and the baseline on the 3 test
// days, loss's other two parts together, the same for all three, how long it
// took in seconds, and when its run started, in UTC. The first is the real one of
// Sat Dec 12, 2026, and the rest are made up
//
const PRICES_WEEKS = [
    { day: '2026-12-11', attempt: 0.2599, live: null, baseline: 0.2637, rest: 1.4021, training: 1.6, total: 2.1, clock: '23:16:47' },
    { day: '2026-12-18', attempt: 0.2643, live: 0.2643, baseline: 0.2673, rest: 1.3958, training: 1.5, total: 2, clock: '09:21:08' },
    { day: '2026-12-24', attempt: 0.2712, live: 0.2712, baseline: 0.2702, rest: 1.4066, training: 1.7, total: 2.2, clock: '09:21:08' },
    { day: '2026-12-31', attempt: 0.2652, live: 0.2662, baseline: 0.2692, rest: 1.3902, training: 1.6, total: 2.1, clock: '09:21:08' },
    { day: '2027-01-08', attempt: 0.2588, live: 0.2588, baseline: 0.2618, rest: 1.3984, training: 1.4, total: 1.9, clock: '09:21:08' },
    { day: '2027-01-15', attempt: 0.2613, live: 0.2613, baseline: 0.2643, rest: 1.3944, training: 1.6, total: 2.1, clock: '09:21:08' },
];

//
// a weekly attempt's days, counted back from the last trading day of its week,
// whose own result isn't in yet: 3 test days, a day left out, 100 validation
// days, another left out, and the 400 it trained on
//
function pricesDays(day) {
    const days = marketDays('2024-12-05', day);
    const before = (from, count) => days.slice(days.length - from - count, days.length - from);

    return {
        pending_days: before(0, 1),
        held_out_days: before(1, 3),
        stopping_days: before(5, 100),
        studied_days: before(106, 400),
        unpicked_days: before(105, 1).concat(before(4, 1)),
    };
}

/**
 * tables-gnn-prices' history (#361), as the page gets it: the real worker's
 * reading of the api's csv. `weeks` weekly attempts from Sat Dec 12, 2026, up to
 * 6, each built from scratch and tested on the 3 newest days whose results were
 * in. Every one but the third, Fri Dec 25's, beat the baseline and took over.
 *
 * The first is the real attempt: trained on 400 days, Dec 5, 2024 to Jul 14,
 * 2026, validated on 100, Jul 16 to Dec 4, and tested on Dec 8, 9 and 10, with
 * Dec 11's result not in yet, and Jul 15 and Dec 7 left out. On the size of the
 * move it scored 0.2599 against the baseline's 0.2637, and it had no version in
 * charge to beat. Each attempt's other two parts of loss are the baseline's, so
 * its loss beats the baseline's by as much as its size of the move does.
 */
export function pricesHistoryOf(weeks = 6) {
    const rows = PRICES_WEEKS.slice(0, weeks).map((week) => {
        const days = pricesDays(week.day);
        const went = week.attempt < week.baseline;
        const cells = {
            day: week.day,
            kind: 'weekly',
            went_live: String(went),
            reason: went ? 'ahead_of_baseline' : 'behind_baseline',
            attempt: attemptName(week.day, PRICES),
            held_out_days: days.held_out_days.join(' '),
            training_days: '500',
            studied_days: days.studied_days.join(' '),
            stopping_days: days.stopping_days.join(' '),
            unpicked_days: days.unpicked_days.join(' '),
            skipped_days: '',
            pending_days: days.pending_days.join(' '),
            trained_again_days: '',
            started: `${dayAfter(week.day)}T${week.clock}+00:00`,
            training_seconds: String(week.training),
            total_seconds: String(week.total),
            trained_again: 'false',
            trained_again_seconds: '',
        };

        [['attempt_', week.attempt], ['live_', week.live], ['baseline_', week.baseline]].forEach(([set, move]) => {
            const scores = {
                loss: fixed(move + week.rest),
                auc_up: 0.5,
                auc_beats: 0.5,
                acc_up: 0.518,
                top10_gain: null,
                top10_wins: null,
                up_log_loss: fixed(week.rest - 0.6931),
                beats_log_loss: 0.6931,
                move_pinball: move,
            };

            Object.keys(scores).forEach((score) => {
                cells[set + score] = move === null ? '' : textIn(scores[score]);
            });
        });

        return cells;
    });

    return workerAnswer({ kind: 'history', report: csvOf(Object.keys(rows[0]), rows), name: PRICES }).rows;
}

//
// the days the Stock moves models beside it were scored on, and those it was:
// its first version's first day was Fri Dec 11, 2026
//
const MOVES_DAYS = marketDays('2026-10-12', '2027-01-14');
const PRICES_DAYS = MOVES_DAYS.filter((day) => day >= '2026-12-11');

//
// the baseline's three parts of loss on a day, made up, each day's a little
// different, and each Stock moves model's beside them: tables-gnn-prices' size of
// the move is the lowest of the four by 0.002 on four days in five, and 0.002
// above tables-gnn's on the fifth, and its other two parts are the baseline's
//
function movesPartsAt(name, day) {
    const at = MOVES_DAYS.indexOf(day);
    const up = fixed(0.69 + (at % 4) * 0.002);
    const move = fixed(0.262 + (at % 3) * 0.002);
    const gnn = fixed(move - 0.002);

    return {
        baseline: { up_log_loss: up, beats_log_loss: 0.6931, move_pinball: move },
        'tables-gnn': { up_log_loss: fixed(up + 0.003), beats_log_loss: 0.6933, move_pinball: gnn },
        'pt-gnn': { up_log_loss: fixed(up + 0.002), beats_log_loss: 0.6934, move_pinball: fixed(move - 0.001) },
        'tables-gnn-rates': { up_log_loss: fixed(up + 0.0035), beats_log_loss: 0.6932, move_pinball: fixed(gnn + 0.0002) },
        [PRICES]: { up_log_loss: up, beats_log_loss: 0.6931, move_pinball: fixed(at % 5 === 4 ? gnn + 0.002 : gnn - 0.002) },
    }[name];
}

//
// a Stock moves model's scores on a day, or the baseline's, as its track record's
// columns: the plain ones, the same again for the 1-day hold, and for the 5 and
// 20-day holds and Combined where `held` says their results are in. Never in for
// tables-gnn-prices, whose columns of them are there and empty
//
function movesCells(name, day, set, held) {
    const parts = movesPartsAt(name, day);
    const baseline = name === 'baseline';
    const cells = {};
    const scoresFrom = (longer) => {
        const size = fixed(parts.move_pinball + longer);

        return {
            loss: fixed(parts.up_log_loss + parts.beats_log_loss + size),
            auc_up: baseline || name === PRICES ? 0.5 : 0.52,
            auc_beats: baseline || name === PRICES ? 0.5 : 0.51,
            acc_up: baseline || name === PRICES ? 0.518 : 0.525,
            up_log_loss: parts.up_log_loss,
            beats_log_loss: parts.beats_log_loss,
            move_pinball: size,
            top10_gain: name === PRICES ? null : 0.0012,
            top10_wins: name === PRICES ? null : 5.4,
        };
    };
    const write = (end, scores, isIn) => Object.keys(scores)
        .filter((score) => end !== '_combined' || !score.startsWith('top10'))
        .forEach((score) => {
            cells[`${set}${score}${end}`] = isIn ? textIn(scores[score]) : '';
        });

    write('', scoresFrom(0), true);
    write('_1d', scoresFrom(0), true);
    write('_5d', scoresFrom(0.04), held.five);
    write('_20d', scoresFrom(0.07), held.twenty);
    write('_combined', scoresFrom(0.0367), held.twenty);

    return cells;
}

//
// a Stock moves model's track record over `days`, the real worker's reading of a
// csv with the api's columns, its header there with no day scored yet. The 5-day
// hold's results are in for all but the newest 5 days, and the 20-day hold's for
// all but the newest 20
//
function movesRecord(name, days) {
    const rows = (days.length ? days : [PRICES_DAYS[0]]).map((day, at) => {
        const held = { five: name !== PRICES && at < days.length - 5, twenty: name !== PRICES && at < days.length - 20 };

        return {
            day: day,
            version: attemptName(day, name),
            down_days: '',
            down_in_a_row: '',
            down_hold: '',
            ...movesCells(name, day, '', held),
            ...movesCells('baseline', day, 'baseline_', held),
        };
    });
    const header = Object.keys(rows[0]);

    return workerAnswer({ kind: 'track-record', report: csvOf(header, days.length ? rows : []), name: name, average_days: 20 }).rows;
}

/**
 * the track records of the four Stock moves models (#361), by name, as a page
 * gets them, once tables-gnn-prices has `count` scored days, up to 23: from Fri
 * Dec 11, 2026, each day's result in on the next trading day. The other three
 * were scored from Mon Oct 12 to the same last day, so on every day it was -- or,
 * with none of its own yet, to Thu Dec 10.
 *
 * tables-gnn-prices' size of the move beats the baseline's on four days in five
 * and is level with it on the fifth, and beats tables-gnn's on the same four, by
 * 0.002, missing it by as much on the fifth. It is the best of the four on that
 * and on loss, over its own days. Its other two parts of loss are the baseline's.
 * It has no score on the 5 and 20-day holds or Combined, though its record has
 * their columns, and none of its task's top 10's.
 */
export function pricesRecordsOf(count = 23) {
    const mine = PRICES_DAYS.slice(0, count);
    const last = mine.length ? mine[mine.length - 1] : '2026-12-10';
    const theirs = MOVES_DAYS.filter((day) => day <= last);

    return {
        'tables-gnn': movesRecord('tables-gnn', theirs),
        'pt-gnn': movesRecord('pt-gnn', theirs),
        'tables-gnn-rates': movesRecord('tables-gnn-rates', theirs),
        [PRICES]: movesRecord(PRICES, mine),
    };
}

//
// how many of its weekly attempts tables-gnn-prices has made by the time `count`
// days are scored: those of the weeks ended by the trading day after the last
//
function pricesWeeks(count) {
    const next = count < PRICES_DAYS.length ? PRICES_DAYS[count] : '2027-01-15';

    return Math.max(1, PRICES_WEEKS.filter((week) => week.day <= next).length);
}

//
// a model's scores on each hold as the api's listing gives them: each hold's
// scored days, and its task's scores and the baseline's, its newest day's
// averages. A hold with no scored day has neither
//
function apiHolds(rows) {
    const holds = {};

    ['1d', '5d', '20d', 'combined'].forEach((key) => {
        const scored = rows.filter((row) => row.score[`loss_${key}`] !== null);
        const set = (field) => {
            const scores = {};

            STOCK_SCORES.forEach((name) => {
                const value = rows[rows.length - 1][field][`${name}_${key}`];

                scores[name] = value === undefined ? null : value;
            });

            return scores;
        };

        holds[key] = {
            days: scored.length,
            score: scored.length ? set('average') : null,
            baseline: scored.length ? set('baseline_average') : null,
        };
    });

    return holds;
}

/**
 * a format 12 listing of the four Stock moves models (#361), as a page gets it:
 * the real worker's reading of the api's json, their scores those of
 * pricesRecordsOf's same `count`. tables-gnn-prices has `count` scored days, 23
 * by default, so Live, on its 1-day hold; the listing gives it the 5-day and
 * 20-day holds and Combined too, as the api does, each with no scored days, which
 * it will never have. Its checks are all on the 1-day hold, each 'not yet' until
 * it has the days it needs.
 *
 * Its attempts are pricesHistoryOf's by then: 5 of 6 went live, the newest Sat
 * Jan 16, 2027's -- or with 3 days or none, 1 of 1, its first version, of Sat Dec
 * 12, 2026.
 */
export function pricesListingOf(count = 23) {
    const records = pricesRecordsOf(count);
    const weeks = pricesHistoryOf(pricesWeeks(count));
    const went = weeks.filter((week) => week.went_live);
    const live = went[went.length - 1];
    const entry = (name, description, more = {}) => {
        const holds = apiHolds(records[name]);

        return {
            name: name,
            task: STOCK_TASK.id,
            description: description,
            started: records[name].length ? records[name][0].day : '2026-12-11',
            retired: null,
            scored_days: records[name].length,
            live: { since: '2027-01-15', kind: 'weekly', days: { training: 42, stopping: 3, first: '2026-10-05', last: '2027-01-06' }, fine_tune: null },
            attempts: { total: 69, went_live: 36 },
            score: holds['1d'].score,
            baseline: holds['1d'].baseline,
            holds: holds,
            down: null,
            behind: [1, 5, 20].flatMap((hold) => [1, 5, 20].map((days) => ({ hold: hold, days: days, in_a_row: hold === 20 ? null : 0, limit: days === 5 ? 10 : 5 }))),
            ...more,
        };
    };
    const read = workerAnswer({
        kind: 'list',
        report: {
            format_version: 12,
            average_days: 20,
            tasks: [STOCK_TASK],
            models: [
                entry('tables-gnn', 'Graph neural network trained on the daily tables'),
                entry('pt-gnn', 'Graph neural network trained on each day’s whole graph'),
                entry('tables-gnn-rates', 'Graph neural network trained on the daily tables, with the prime rate and mortgage rates'),
                entry(PRICES, 'tables-gnn’s size of the move, averaged with one worked out from each stock’s daily prices', {
                    live: {
                        since: live.day,
                        kind: went.length > 1 ? 'weekly' : 'first',
                        days: { training: 400, stopping: 100, first: live.studied_days[0], last: live.stopping_days[99] },
                        fine_tune: null,
                    },
                    attempts: { total: weeks.length, went_live: went.length },
                    behind: [1, 5, 20].map((days) => ({ hold: 1, days: days, in_a_row: count >= days ? 0 : null, limit: days === 5 ? 10 : 5 })),
                }),
            ],
        },
    });

    return { tasks: read.tasks, models: read.models, average_days: read.average_days };
}

/**
 * tables-gnn-prices as pricesListingOf's listing holds it (#361), with `count`
 * scored days.
 */
export function pricesModelOf(overrides = {}, count = 23) {
    return { ...pricesListingOf(count).models.find((model) => model.name === PRICES), ...overrides };
}

//
// tables-housing's newest predictions (#350): made on the night of Mon Dec
// 21, from November 2026's values
//
const ZIP_DAY = '2026-12-21';
const ZIP_MONTH = '2026-11-01';

//
// ZIP codes tables-housing predicts, made up (#350): each one's city, county,
// metro area and state, its home value in dollars, how much it changed over
// the month before, and the change predicted over the next 1, 3 and 12
// months, each a share: 0.012 is +1.2%. Many metro areas' names hold a comma.
// The 10 that rise most and fall most on each hold are here, none tied. 79022
// has no city, county or metro area, 28904 no metro area, and 30314 no
// 12-month prediction
//
const ZIP_PLACES = [
    ['02139', 'Cambridge', 'Middlesex County', 'Boston-Cambridge-Newton, MA-NH', 'MA', 905120, 0.0031, 0.0042, 0.011, 0.035],
    ['10027', 'New York', 'New York County', 'New York-Newark-Jersey City, NY-NJ-PA', 'NY', 812500, 0.001, 0.002, 0.006, 0.024],
    ['60614', 'Chicago', 'Cook County', 'Chicago-Naperville-Elgin, IL-IN-WI', 'IL', 618900, 0.003, 0.004, 0.012, 0.042],
    ['78704', 'Austin', 'Travis County', 'Austin-Round Rock-Georgetown, TX', 'TX', 598200, -0.003, -0.004, -0.014, -0.039],
    ['33139', 'Miami Beach', 'Miami-Dade County', 'Miami-Fort Lauderdale-Pompano Beach, FL', 'FL', 562700, -0.004, -0.005, -0.016, -0.048],
    ['94110', 'San Francisco', 'San Francisco County', 'San Francisco-Oakland-Berkeley, CA', 'CA', 1283400, 0.001, 0.001, 0.002, 0.013],
    ['98103', 'Seattle', 'King County', 'Seattle-Tacoma-Bellevue, WA', 'WA', 958600, 0.002, 0.002, 0.007, 0.026],
    ['85016', 'Phoenix', 'Maricopa County', 'Phoenix-Mesa-Chandler, AZ', 'AZ', 512300, -0.002, -0.003, -0.009, -0.022],
    ['80205', 'Denver', 'Denver County', 'Denver-Aurora-Lakewood, CO', 'CO', 571800, -0.002, -0.002, -0.008, -0.02],
    ['15213', 'Pittsburgh', 'Allegheny County', 'Pittsburgh, PA', 'PA', 268400, 0.004, 0.005, 0.014, 0.049],
    ['28203', 'Charlotte', 'Mecklenburg County', 'Charlotte-Concord-Gastonia, NC-SC', 'NC', 689500, 0.002, 0.002, 0.006, 0.023],
    ['48214', 'Detroit', 'Wayne County', 'Detroit-Warren-Dearborn, MI', 'MI', 186400, 0.006, 0.007, 0.02, 0.068],
    ['14608', 'Rochester', 'Monroe County', 'Rochester, NY', 'NY', 118600, 0.014, 0.019, 0.054, 0.158],
    ['44105', 'Cleveland', 'Cuyahoga County', 'Cleveland-Elyria, OH', 'OH', 96300, 0.016, 0.023, 0.061, 0.142],
    ['13208', 'Syracuse', 'Onondaga County', 'Syracuse, NY', 'NY', 142800, 0.012, 0.017, 0.049, 0.164],
    ['48205', 'Detroit', 'Wayne County', 'Detroit-Warren-Dearborn, MI', 'MI', 88900, 0.015, 0.021, 0.058, 0.131],
    ['19132', 'Philadelphia', 'Philadelphia County', 'Philadelphia-Camden-Wilmington, PA-NJ-DE-MD', 'PA', 104500, 0.011, 0.016, 0.044, 0.127],
    ['07103', 'Newark', 'Essex County', 'New York-Newark-Jersey City, NY-NJ-PA', 'NJ', 412300, 0.01, 0.015, 0.046, 0.139],
    ['06606', 'Bridgeport', 'Fairfield County', 'Bridgeport-Stamford-Norwalk, CT', 'CT', 398700, 0.009, 0.014, 0.041, 0.122],
    ['43205', 'Columbus', 'Franklin County', 'Columbus, OH', 'OH', 241900, 0.01, 0.013, 0.038, 0.116],
    ['53206', 'Milwaukee', 'Milwaukee County', 'Milwaukee-Waukesha, WI', 'WI', 79400, 0.013, 0.018, 0.047, 0.109],
    ['01605', 'Worcester', 'Worcester County', 'Worcester, MA-CT', 'MA', 402600, 0.008, 0.012, 0.039, 0.129],
    ['46218', 'Indianapolis', 'Marion County', 'Indianapolis-Carmel-Anderson, IN', 'IN', 132500, 0.009, 0.011, 0.036, 0.134],
    ['21217', 'Baltimore', 'Baltimore City', 'Baltimore-Columbia-Towson, MD', 'MD', 151200, 0.017, 0.02, 0.05, 0.098],
    ['33914', 'Cape Coral', 'Lee County', 'Cape Coral-Fort Myers, FL', 'FL', 398400, -0.015, -0.02, -0.056, -0.122],
    ['33950', 'Punta Gorda', 'Charlotte County', 'Punta Gorda, FL', 'FL', 342800, -0.014, -0.019, -0.053, -0.134],
    ['33901', 'Fort Myers', 'Lee County', 'Cape Coral-Fort Myers, FL', 'FL', 268900, -0.013, -0.018, -0.05, -0.126],
    ['34238', 'Sarasota', 'Sarasota County', 'North Port-Sarasota-Bradenton, FL', 'FL', 452700, -0.012, -0.016, -0.047, -0.119],
    ['32541', 'Destin', 'Okaloosa County', 'Crestview-Fort Walton Beach-Destin, FL', 'FL', 721400, -0.011, -0.015, -0.044, -0.097],
    ['34102', 'Naples', 'Collier County', 'Naples-Marco Island, FL', 'FL', 1412500, -0.01, -0.014, -0.041, -0.108],
    ['78130', 'New Braunfels', 'Comal County', 'San Antonio-New Braunfels, TX', 'TX', 334100, -0.01, -0.0138, -0.038, -0.102],
    ['32034', 'Fernandina Beach', 'Nassau County', 'Jacksonville, FL', 'FL', 521300, -0.009, -0.013, -0.039, -0.086],
    ['78641', 'Leander', 'Williamson County', 'Austin-Round Rock-Georgetown, TX', 'TX', 438600, -0.009, -0.012, -0.036, -0.091],
    ['83340', 'Ketchum', 'Blaine County', 'Hailey, ID', 'ID', 1268000, -0.008, -0.0118, -0.033, -0.111],
    ['78660', 'Pflugerville', 'Travis County', 'Austin-Round Rock-Georgetown, TX', 'TX', 356200, -0.008, -0.011, -0.034, -0.088],
    ['79022', '', '', '', 'TX', 142300, -0.0006, -0.0011, -0.0042, -0.0161],
    ['28904', 'Hayesville', 'Clay County', '', 'NC', 287600, 0.0009, 0.0012, 0.0035, 0.0124],
    ['30314', 'Atlanta', 'Fulton County', 'Atlanta-Sandy Springs-Alpharetta, GA', 'GA', 264900, 0.0004, 0.0006, 0.0019, null],
];

//
// the rest of the states' ZIP codes, made up (#350), each state's numbered by
// twos from its first: their city, county and metro area, how many, the middle
// of their predicted changes held 1, 3 and 12 months, and the first one's
// home value. Each change is near the middle, so none is among the 10 that
// rise or fall most. With ZIP_PLACES, Florida has 12 ZIP codes, Texas 11, New
// York 10, Pennsylvania 9, California 8, Ohio 7, Illinois 6, Michigan 5, North
// Carolina 4, Georgia 3 and Massachusetts 2, and 9 more states 1 each
//
const ZIP_FILL = [
    ['FL', 32801, 'Orlando', 'Orange County', 'Orlando-Kissimmee-Sanford, FL', 4, -0.004, -0.012, -0.035, 331200],
    ['TX', 77002, 'Houston', 'Harris County', 'Houston-The Woodlands-Sugar Land, TX', 6, -0.0025, -0.008, -0.024, 288400],
    ['NY', 14201, 'Buffalo', 'Erie County', 'Buffalo-Cheektowaga, NY', 7, 0.003, 0.0095, 0.033, 197300],
    ['PA', 18101, 'Allentown', 'Lehigh County', 'Allentown-Bethlehem-Easton, PA-NJ', 7, 0.004, 0.012, 0.041, 236500],
    ['CA', 90001, 'Los Angeles', 'Los Angeles County', 'Los Angeles-Long Beach-Anaheim, CA', 7, 0.001, 0.0025, 0.011, 712800],
    ['OH', 45202, 'Cincinnati', 'Hamilton County', 'Cincinnati, OH-KY-IN', 5, 0.0045, 0.013, 0.046, 214700],
    ['IL', 62701, 'Springfield', 'Sangamon County', 'Springfield, IL', 5, 0.0028, 0.0105, 0.039, 152600],
    ['MI', 49503, 'Grand Rapids', 'Kent County', 'Grand Rapids-Kentwood, MI', 3, 0.0033, 0.01, 0.037, 268900],
    ['NC', 27601, 'Raleigh', 'Wake County', 'Raleigh-Cary, NC', 2, 0.0012, 0.003, 0.014, 431500],
    ['GA', 30303, 'Atlanta', 'Fulton County', 'Atlanta-Sandy Springs-Alpharetta, GA', 2, 0.0002, 0.0008, 0.006, 318200],
];

//
// tables-housing's picks as their csv's cells, in ZIP code order (#350): each
// change written to 4 places, as the trainer writes them, and none for a hold
// a ZIP code has no prediction on
//
function zipPickCells() {
    const share = (value) => (value === null ? '' : value.toFixed(4));
    const filled = ZIP_FILL.flatMap(([state, first, city, county, metro, count, one, three, twelve, value]) => Array.from({ length: count }, (unused, at) => {
        const off = at - (count - 1) / 2;

        return [
            String(first + at * 2).padStart(5, '0'), city, county, metro, state, value + at * 13700,
            fixed(one * 0.8 + at * 0.0001), fixed(one + off * 0.0006), fixed(three + off * 0.0018), fixed(twelve + off * 0.006),
        ];
    }));

    return ZIP_PLACES.concat(filled)
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([zip, city, county, metro, state, value, last, one, three, twelve]) => ({
            day: ZIP_DAY,
            month: ZIP_MONTH,
            zip: zip,
            city: city,
            county: county,
            metro: metro,
            state: state,
            value: String(value),
            last_change: share(last),
            predicted_1m: share(one),
            predicted_3m: share(three),
            predicted_12m: share(twelve),
        }));
}

/**
 * tables-housing's newest predictions (#350), as the worker hands its picks:
 * 86 ZIP codes in ZIP code order, made on the night of Mon Dec 21
 * ('2026-12-21') from November 2026's values ('2026-11-01'). 02139 is
 * Cambridge, Middlesex County, in "Boston-Cambridge-Newton, MA-NH", MA:
 * $905,120, up 0.31% the month before, and predicted up 0.42%, 1.10% and 3.50%
 * over 1, 3 and 12 months. 01605, 06606 and 07103 keep their leading zeros
 * too. 79022, TX, has no city, county or metro area; 28904 no metro area; and
 * 30314 no 12-month prediction, null.
 *
 * The 10 predicted to rise most over 1 month run from 44105, Cleveland, up
 * 2.3%, to 43205, Columbus, up 1.3%; the 10 to fall most from 33914, Cape
 * Coral, down 2.0%, to 83340, Ketchum, down 1.18%. Over 3 and 12 months both
 * lists change, 78660 joining the falls over 3 months and 83340 leaving them.
 * Florida has the most ZIP codes, 12, then Texas 11 and on down by one to
 * Massachusetts' 2, so the 10 states with the most are Florida to Georgia.
 */
export function zipPicksOf() {
    return zipPickCells().map((cells) => ({
        day: cells.day,
        month: cells.month,
        zip: cells.zip,
        city: cells.city,
        county: cells.county,
        metro: cells.metro,
        state: cells.state,
        value: numberIn(cells.value),
        last_change: numberIn(cells.last_change),
        predicted_1m: numberIn(cells.predicted_1m),
        predicted_3m: numberIn(cells.predicted_3m),
        predicted_12m: numberIn(cells.predicted_12m),
    }));
}

/**
 * the csv tables-housing's picks are read from (#350): zipPicksOf's rows as
 * the api answers them, a cell that holds a comma quoted -- the line for 02139
 * reads `2026-12-21,2026-11-01,02139,Cambridge,Middlesex
 * County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350`.
 */
export function zipPicksCsv() {
    return csvOf(['day', 'month', 'zip', 'city', 'county', 'metro', 'state', 'value', 'last_change', 'predicted_1m', 'predicted_3m', 'predicted_12m'], zipPickCells());
}

/**
 * the task of option pairs as format 13's listing names it (#365): pairs of S&P
 * 500 options, each a call and a put on the same stock, held 20 or 30 trading
 * days and scored on its four. The listing sorts its tasks by id, so it comes
 * between Stock moves and Option picks -- see format13ListingOf.
 */
export const PAIRS_TASK = {
    id: 'option-pairs',
    name: 'Option pairs',
    description: 'Pairs of S&P 500 options, a call and a put on the same stock, picked to do better than the night’s other pairs: bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 or 30 trading days later, scored once the sell day’s prices are in.',
    scores: ['loss', 'top10_right', 'top10_gain', 'top10_wins'],
};

/**
 * the types of model format 13's listing names (#365), in its order: the id a
 * model's `type` gives, and the name the list's filter shows.
 */
export const MODEL_TYPES = [
    { id: 'gnn', name: 'Graph neural network' },
    { id: 'rnn', name: 'Recurrent neural network' },
    { id: 'linear', name: 'Linear regression' },
    { id: 'formula', name: 'Formula' },
];

//
// the formula the other two pairs models build on (#365), and the night all
// three went live, Mon Dec 14, 2026
//
const FORMULA = 'tables-pairs';
const PAIRS_LIVE = '2026-12-14';

//
// what the two trained pairs models' versions learn from (#365): 500 trading
// days, Fri Oct 4, 2024 to Fri Oct 2, 2026, the trading day before the first
// night with pairs. Neither has days that decide when it stops
//
const PAIRS_LEARNED = { training: 500, stopping: 0, first: '2024-10-04', last: '2026-10-02' };

//
// the three pairs models (#365), by name: each one's type and the description
// the trainer gives it; its live version's kind and what it learned from, none
// for the formula; its history's kind of night, how many of PAIRS_CHECKS it
// made, the time in UTC each started -- the evening of its night in New York --
// and how long each took in seconds, training and in all. `lift` is how its
// nights differ from the formula's -- see pairsNight
//
const PAIRS_MODELS = {
    [FORMULA]: {
        type: 'formula',
        description: 'Finds S&P 500 stocks whose options are priced for smaller moves than the stock usually makes, to buy a call and a put together',
        kind: 'first',
        days: null,
        night: 'check',
        checks: 1,
        clock: '02:41:09',
        seconds: [null, 41.6],
        lift: { nights: [], gain: 0, loss: 0 },
    },
    'tables-pairs-trained': {
        type: 'linear',
        description: 'tables-pairs, with each stock’s usual move adjusted by a linear regression on 19 numbers about its past moves, learned from about two years of daily prices',
        kind: 'weekly',
        days: PAIRS_LEARNED,
        night: 'weekly',
        checks: 3,
        clock: '02:47:33',
        seconds: [38.4, 96.2],
        lift: { nights: [1, 5, 8], gain: 0.032, loss: -0.0012 },
    },
    'tables-pairs-lstm': {
        type: 'rnn',
        description: 'tables-pairs, with each stock’s usual move adjusted by a recurrent neural network that reads its last 250 days of moves, learned from about two years of daily prices',
        kind: 'weekly',
        days: PAIRS_LEARNED,
        night: 'weekly',
        checks: 3,
        clock: '03:28:51',
        seconds: [1843.2, 1911.7],
        lift: { nights: [2, 6], gain: 0.038, loss: -0.0008 },
    },
};

//
// whether the market opens on a 'YYYY-MM-DD' day (#365): a weekday that isn't a
// market holiday, as a pairs model's nights and holds are counted
//
function marketOpens(day) {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();

    return weekday !== 0 && weekday !== 6 && !marketHoliday(day);
}

//
// the trading day `count` trading days after `day`, or before it for a `count`
// below 0 (#365)
//
function tradingDayAfter(day, count) {
    const at = new Date(`${day}T12:00:00Z`);
    let left = Math.abs(count);

    while (left > 0) {
        at.setUTCDate(at.getUTCDate() + Math.sign(count));

        if (marketOpens(at.toISOString().slice(0, 10))) {
            left -= 1;
        }
    }

    return at.toISOString().slice(0, 10);
}

//
// every trading day from `first` to `last`, oldest first (#365)
//
function tradingDaysBetween(first, last) {
    const days = [];
    const at = new Date(`${first}T12:00:00Z`);

    while (at.toISOString().slice(0, 10) <= last) {
        const day = at.toISOString().slice(0, 10);

        if (marketOpens(day)) {
            days.push(day);
        }

        at.setUTCDate(at.getUTCDate() + 1);
    }

    return days;
}

//
// `count` trading days from `first`, itself one, oldest first (#365)
//
function nightsFrom(first, count) {
    const days = [];

    while (days.length < count) {
        days.push(days.length ? tradingDayAfter(days[days.length - 1], 1) : first);
    }

    return days;
}

//
// the first night the pairs models' pairs were made, and the one night since
// with none, both made up (#365)
//
const PAIRS_FIRST = '2026-10-05';
const PAIRS_MISSED = '2026-10-20';

//
// the nights a go-live check on the night of `day` is tested on for the hold of
// `hold` trading days (#365): the newest 20 whose result is in by the trading
// day before -- each pair bought on the trading day after its night and sold
// `hold` trading days later -- from PAIRS_FIRST on, PAIRS_MISSED left out. Mon
// Dec 14's are the 20 from Oct 14 to Nov 11 on the 20-day hold, and on the
// 30-day hold the 17 from Oct 5 to Oct 28
//
function checkedNights(day, hold) {
    return tradingDaysBetween(PAIRS_FIRST, tradingDayAfter(day, -(hold + 2)))
        .filter((night) => night !== PAIRS_MISSED)
        .slice(-20);
}

//
// the pairs models' go-live checks, made up (#365): on each hold, the 20-day
// hold's and then the 30-day hold's, the four as [right, gain, wins, loss] --
// how many of the night's 10 best pairs did better than the middle one of the
// 100, what they gained, how many made money and how far off the chances were
// -- of the new version, the version in charge and the baseline: a coin flip's
// 5 right and 0.6931, what all 100 made, and how many of any 10 did. The first,
// Mon Dec 14's, is each model's first version, which went live with none in
// charge; the trained two's next two, a week apart, were kept back behind it
//
const PAIRS_CHECKS = [
    {
        day: '2026-12-14',
        went_live: true,
        attempt: [[7.3, 0.127, 6.1, 0.6874], [7.5, 0.386, 6.8, 0.6852]],
        live: null,
        baseline: [[5, -0.054, 3.6, 0.6931], [5, 0.03, 4.6, 0.6931]],
    },
    {
        day: '2026-12-21',
        went_live: false,
        attempt: [[7.1, 0.104, 5.9, 0.6881], [7.3, 0.342, 6.6, 0.6863]],
        live: [[7.2, 0.118, 6, 0.6877], [7.4, 0.361, 6.7, 0.6858]],
        baseline: [[5, -0.047, 3.7, 0.6931], [5, 0.036, 4.7, 0.6931]],
    },
    {
        day: '2026-12-28',
        went_live: false,
        attempt: [[7.2, 0.113, 6, 0.6879], [7.3, 0.329, 6.5, 0.6866]],
        live: [[7.4, 0.131, 6.2, 0.6871], [7.5, 0.358, 6.7, 0.6857]],
        baseline: [[5, -0.041, 3.8, 0.6931], [5, 0.041, 4.8, 0.6931]],
    },
];

//
// a hold's four scores from [right, gain, wins, loss], by the names the api
// gives them (#365)
//
function pairScoresOf([right, gain, wins, loss]) {
    return { loss: loss, top10_right: right, top10_gain: gain, top10_wins: wins };
}

//
// a pairs model's history's columns (#365): every column the site reads of a
// night, the 30-day hold's test nights, and each score the 20-day hold's, then
// again ending `_30d`, the 30-day hold's
//
const PAIRS_HISTORY_COLUMNS = [
    'day', 'kind', 'went_live', 'reason', 'attempt', 'held_out_days', 'held_out_days_30d', 'training_days',
    'studied_days', 'stopping_days', 'skipped_days', 'pending_days', 'unpicked_days', 'trained_again_days',
    'started', 'training_seconds', 'total_seconds', 'trained_again', 'trained_again_seconds',
].concat(['', '_30d'].flatMap((end) => ['attempt_', 'live_', 'baseline_'].flatMap((set) => PAIRS_TASK.scores.map((score) => set + score + end))));

//
// a pairs model's go-live checks as its history's csv cells (#365) -- see
// pairsHistoryOf
//
function pairsHistoryCells(name) {
    const model = PAIRS_MODELS[name];

    return PAIRS_CHECKS.slice(0, model.checks).map((check) => {
        const cells = {
            day: check.day,
            kind: model.night,
            went_live: String(check.went_live),
            reason: check.went_live ? 'ahead_of_baseline' : 'behind_live',
            attempt: attemptName(check.day, name),
            held_out_days: checkedNights(check.day, 20).join(' '),
            held_out_days_30d: checkedNights(check.day, 30).join(' '),
            training_days: model.days ? String(model.days.training) : '',
            studied_days: '',
            stopping_days: '',
            skipped_days: '',
            pending_days: '',
            unpicked_days: '',
            trained_again_days: '',
            started: `${dayAfter(check.day)}T${model.clock}+00:00`,
            training_seconds: textIn(model.seconds[0]),
            total_seconds: textIn(model.seconds[1]),
            trained_again: model.days ? 'false' : '',
            trained_again_seconds: '',
        };

        ['attempt', 'live', 'baseline'].forEach((set) => {
            ['', '_30d'].forEach((end, longer) => {
                const scores = check[set] ? pairScoresOf(check[set][longer]) : null;

                PAIRS_TASK.scores.forEach((score) => {
                    cells[`${set}_${score}${end}`] = scores ? textIn(scores[score]) : '';
                });
            });
        });

        return cells;
    });
}

/**
 * a pairs model's history (#365), as the page gets it: the real worker's reading
 * of the api's csv. tables-pairs, the formula, has one go-live check, kind
 * 'check', on the night of Mon Dec 14, 2026, which went live: a formula doesn't
 * change, so it's checked again only after a take-down. tables-pairs-trained and
 * tables-pairs-lstm, given as `name`, make a weekly attempt each Monday night,
 * kind 'weekly', the same figures for both: Dec 14's, each one's first version,
 * went live, and Dec 21's and Dec 28's were kept back behind it, 'behind_live',
 * so their newest night isn't the newest that went live.
 *
 * Each check is tested on the newest 20 nights with each hold's result in,
 * `held_out_days` for the 20-day hold and `held_out_days_30d` for the 30-day
 * hold, and gives each score the 20-day hold's, then again ending `_30d`. Dec
 * 14's, the newest that went live for all three, was tested on the 20 nights
 * from Oct 14 to Nov 11 on the 20-day hold: 7.3 of its 10 best pairs were
 * right, and they gained +12.7%, against −5.4% for all 100. On the 30-day hold,
 * on the 17 from Oct 5, the first night with pairs, to Oct 28: 7.5, +38.6% and
 * +3.0%. Tue Oct 20 had no pairs. Nothing was in charge before it, so its
 * `live` scores are null. Each night ran on its own evening in New York, so its
 * `tested` is its `day`.
 */
export function pairsHistoryOf(name = FORMULA) {
    return workerAnswer({ kind: 'history', report: pairsHistoryCsv(name), name: name }).rows;
}

/**
 * the csv a pairs model's history is read from (#365): pairsHistoryOf's, as the
 * api answers it. tables-pairs' `training_days` and `studied_days` are empty,
 * as the formula learns from nothing.
 */
export function pairsHistoryCsv(name = FORMULA) {
    return csvOf(PAIRS_HISTORY_COLUMNS, pairsHistoryCells(name));
}

//
// each night's results on each hold, made up (#365), by turns of 10 nights from
// the first night live, Mon Dec 14, 2026: how many of tables-pairs' 10 best
// pairs did better than the middle one of the night's 100, what they gained,
// how many made money and how far off its chances were; then what all 100 made,
// how many of any 10 of them made money, and how many pairs were graded -- a
// pair with no 3:40 PM bid on its sell day isn't.
//
// Over any 10 nights in a row, or 20, on the 20-day hold: 7.1 right, gaining
// +14.2% against −2.9% for all 100, 5.9 that made money against 3.7 of any 10,
// and a loss of 0.6854. On the 30-day hold: 7.5 right, +33.6% against +2.0%, 6.9
// against 4.7, and 0.6839
//
const PAIRS_NIGHTS = {
    20: [
        [7, 0.163, 6, 0.6862, -0.041, 3.5, 100],
        [8, 0.229, 7, 0.6815, -0.012, 3.9, 100],
        [6, 0.041, 5, 0.6898, -0.067, 2.9, 99],
        [7, 0.137, 6, 0.6857, -0.028, 3.6, 100],
        [9, 0.251, 8, 0.6779, 0.019, 4.6, 100],
        [7, 0.183, 6, 0.6849, -0.035, 3.7, 100],
        [6, -0.062, 3, 0.6921, -0.088, 2.8, 98],
        [8, 0.208, 7, 0.6803, 0.006, 4.2, 100],
        [7, 0.176, 6, 0.6866, -0.015, 3.9, 100],
        [6, 0.094, 5, 0.689, -0.029, 3.9, 100],
    ],
    30: [
        [8, 0.412, 8, 0.6812, 0.012, 4.6, 100],
        [7, 0.299, 6, 0.6857, 0.031, 4.9, 99],
        [7, 0.264, 6, 0.6871, -0.024, 3.8, 100],
        [8, 0.377, 7, 0.6824, 0.044, 5.1, 100],
        [9, 0.521, 9, 0.6768, 0.067, 5.6, 100],
        [6, 0.103, 5, 0.6905, -0.051, 3.4, 100],
        [7, 0.236, 6, 0.6863, 0.008, 4.4, 98],
        [8, 0.389, 7, 0.6831, 0.039, 5, 100],
        [8, 0.447, 8, 0.6806, 0.052, 5.3, 99],
        [7, 0.313, 7, 0.6849, 0.022, 4.9, 100],
    ],
};

//
// a pairs model's results on the `at`th night from Mon Dec 14, 2026, oldest 0,
// on the hold of `hold` trading days (#365), as its track record gives them:
// its four scores and the baseline's, and how many pairs were graded and what
// they all made -- see PAIRS_NIGHTS. A trained model's are the formula's, but
// on the nights of each 10 its `lift` names one more of its 10 is right, one
// more made money and they gained more, and every night its loss is a little
// lower
//
function pairsNight(name, hold, at) {
    const [right, gain, wins, loss, allGain, anyWins, pairs] = PAIRS_NIGHTS[hold][at % 10];
    const { lift } = PAIRS_MODELS[name];
    const up = lift.nights.includes(at % 10) ? 1 : 0;

    return {
        score: { loss: fixed(loss + lift.loss), top10_right: right + up, top10_gain: fixed(gain + up * lift.gain), top10_wins: wins + up },
        baseline: { loss: 0.6931, top10_right: 5, top10_gain: allGain, top10_wins: anyWins },
        pairs: pairs,
        all_gain: allGain,
    };
}

//
// a pairs model's track record's columns (#365): its day and version, then for
// each hold how many pairs were graded and what they all made, its four scores
// and the baseline's -- the plain ones the 20-day hold's, and again ending
// `_20d` and `_30d` -- and the checks that take a live version down
//
const PAIRS_TRACK_COLUMNS = ['day', 'version']
    .concat(['', '_20d', '_30d'].flatMap((end) => ['pairs', 'all_gain'].concat(PAIRS_TASK.scores, PAIRS_TASK.scores.map((score) => `baseline_${score}`)).map((column) => column + end)))
    .concat(['down_days', 'down_in_a_row', 'down_hold']);

//
// the nights a pairs model's track record's newest rows have no 30-day result
// on (#365): a night's 30-day cells fill in 10 trading days after its row is
// written, with its 20-day result
//
const THIRTY_LATER = 10;

//
// a pairs model's nights as its track record's csv cells (#365) -- see
// pairsTrackOf
//
function pairsTrackCells(name, nights) {
    const days = nightsFrom(PAIRS_LIVE, nights);

    return days.map((day, at) => {
        const cells = { day: day, version: attemptName(PAIRS_LIVE, name), down_days: '', down_in_a_row: '', down_hold: '' };

        [['', 20], ['_20d', 20], ['_30d', 30]].forEach(([end, hold]) => {
            const night = pairsNight(name, hold, at);
            const isIn = hold === 20 || at < days.length - THIRTY_LATER;

            cells[`pairs${end}`] = isIn ? textIn(night.pairs) : '';
            cells[`all_gain${end}`] = isIn ? textIn(night.all_gain) : '';

            PAIRS_TASK.scores.forEach((score) => {
                cells[score + end] = isIn ? textIn(night.score[score]) : '';
                cells[`baseline_${score}${end}`] = isIn ? textIn(night.baseline[score]) : '';
            });
        });

        return cells;
    });
}

/**
 * a pairs model's track record (#365), as the page gets it: the real worker's
 * reading of the api's csv, over 20 nights. A row for each of `nights` trading
 * days from Mon Dec 14, 2026, the night the three went live, each written once
 * its 20-day result is in and naming the version that went live then. Its plain
 * scores are the 20-day hold's and come again ending `_20d` and `_30d`, as do
 * `pairs`, how many pairs were graded, and `all_gain`, what they all made. A
 * row's 30-day cells fill in 10 trading days after it's written, so the newest
 * 10 rows have none: by default 24 nights, Dec 14 to Tue Jan 19, 2027, the
 * 30-day hold's in for the oldest 14, to Mon Jan 4 -- see PAIRS_NIGHTS for what
 * each night scored, and pairsNight for how the three models' differ. No night
 * took the live version down.
 */
export function pairsTrackOf(name = FORMULA, nights = 24) {
    return workerAnswer({ kind: 'track-record', report: pairsTrackCsv(name, nights), name: name, average_days: 20 }).rows;
}

/**
 * the csv a pairs model's track record is read from (#365): pairsTrackOf's, from
 * the same arguments, as the api answers it -- with no nights, its header alone.
 */
export function pairsTrackCsv(name = FORMULA, nights = 24) {
    return csvOf(PAIRS_TRACK_COLUMNS, pairsTrackCells(name, nights));
}

//
// how many nights of results a pairs model has by each of pairsModelOf's
// `results` (#365): none; 10, each with its 20-day result alone; and 24, the
// oldest 14 with their 30-day results too
//
const PAIRS_RESULTS = { none: 0, twenty: 10, both: 24 };

//
// a pairs model's scores on each hold as format 13's listing gives them, after
// the worker (#365), from its first `nights` nights: each hold's scored nights,
// and its four scores and the baseline's averaged over its latest 20 of them,
// as pairsTrackOf's newest row averages them -- the stock scores and loss's
// three parts null, as the worker reads a listing's. A hold with no night
// scored has neither
//
function pairsHoldsOf(name, nights) {
    const holds = {};

    [20, 30].forEach((hold) => {
        const scored = Array.from({ length: nights }, (unused, at) => at).filter((at) => hold === 20 || at < nights - THIRTY_LATER);
        const latest = scored.slice(-20).map((at) => pairsNight(name, hold, at));
        const mean = (field) => {
            const scores = { ...NO_STOCK, ...NO_PARTS };

            PAIRS_TASK.scores.forEach((score) => {
                scores[score] = latest.reduce((sum, night) => sum + night[field][score], 0) / latest.length;
            });

            return scores;
        };

        holds[`${hold}d`] = {
            days: scored.length,
            score: scored.length ? mean('score') : null,
            baseline: scored.length ? mean('baseline') : null,
        };
    });

    return holds;
}

//
// how close each of a pairs model's checks is to taking its live version down
// (#365): each night, the 5-night average and the 20-night average, on each
// hold, none in a row behind a coin flip, each 'not yet' until the hold has the
// nights it needs
//
function pairsBehindOf(holds) {
    return [20, 30].flatMap((hold) => [[1, 5], [5, 10], [20, 5]].map(([days, limit]) => ({
        days: days,
        in_a_row: holds[`${hold}d`].days >= days ? 0 : null,
        limit: limit,
        hold: hold,
    })));
}

/**
 * a pairs model as format 13's listing holds it, after the worker (#365):
 * tables-pairs, a formula, or as `name` tables-pairs-trained, a linear
 * regression, or tables-pairs-lstm, a recurrent neural network -- each of the
 * task of option pairs, and live since the night of Mon Dec 14, 2026, its first
 * version's. Its scores on its two holds, `20d` and `30d`, are its track
 * record's, pairsTrackOf's, by `results`:
 *
 *     none      no result yet, so New: no scored night, and no scores, its own
 *               or on either hold. Its first 20-day result comes in on Thu Jan
 *               14, 2027, and its first 30-day one on Fri Jan 29
 *     twenty    the 20-day hold's alone, of 10 nights, Dec 14 to Mon Dec 28,
 *               so New, day 10 of 20; none of the 30-day hold's
 *     both      24 nights, Dec 14 to Tue Jan 19, so Live, the 30-day hold's of
 *               the oldest 14
 *
 * Its own scores are the 20-day hold's, as the listing's are, and on that hold
 * tables-pairs gets 7.1 of its 10 best right and gains +14.2%, against a coin
 * flip's 5 and −2.9% for all 100; tables-pairs-trained 7.4 and +15.2%, and
 * tables-pairs-lstm 7.3 and +15.0%. On the 30-day hold's 14 nights, with both,
 * tables-pairs gets 7.5 right and gains +33.7%, against +1.9% for all 100;
 * tables-pairs-trained 7.8 and +34.6%, and tables-pairs-lstm 7.7 and +34.5%.
 *
 * Each check on each hold is 'not yet' until the hold has the nights it needs,
 * and none has it behind. tables-pairs' live version learned from nothing, so
 * it has no days, and its one attempt, a go-live check, went live; the trained
 * two's are weekly retrains, of 500 days, and 1 of their 3 attempts went live
 * -- see pairsHistoryOf. `overrides` take the place of any field.
 */
export function pairsModelOf(name = FORMULA, results = 'none', overrides = {}) {
    const model = PAIRS_MODELS[name];
    const holds = pairsHoldsOf(name, PAIRS_RESULTS[results]);
    const checks = PAIRS_CHECKS.slice(0, model.checks);
    const copy = (scores) => (scores ? { ...scores } : null);

    return {
        name: name,
        task: PAIRS_TASK.id,
        type: model.type,
        description: model.description,
        started: PAIRS_LIVE,
        retired: null,
        scored_days: holds['20d'].days,
        average_days: 20,
        live: { since: PAIRS_LIVE, went_live_on: null, kind: model.kind, days: model.days ? { ...model.days } : null, fine_tune: null },
        attempts: { total: checks.length, went_live: checks.filter((check) => check.went_live).length },
        score: copy(holds['20d'].score),
        baseline: copy(holds['20d'].baseline),
        down: null,
        behind: pairsBehindOf(holds),
        holds: holds,
        ...overrides,
    };
}

/**
 * a format 13 listing as the worker hands it (#365): format12ListingOf's seven
 * models, tables-gnn-prices and tables-minutes as #361's builders give them, and
 * the three pairs models as pairsModelOf gives them with `results`, each model
 * carrying its `type`, beside the listing's `types`, MODEL_TYPES.
 * tables-gnn-prices and tables-pairs-trained are linear regressions,
 * tables-pairs-lstm a recurrent neural network, tables-pairs a formula, and the
 * other eight graph neural networks. The tasks are in the listing's order, by
 * id: Home values, 5-minute moves, Stock moves, Option pairs, Option picks.
 */
export function format13ListingOf(results = 'both') {
    const typed = (model, type) => ({ ...model, type: type });

    return {
        tasks: [HOUSING_TASK, MINUTES_TASK, STOCK_TASK, PAIRS_TASK, OPTIONS_TASK].map((task) => ({ ...task, scores: task.scores.slice() })),
        models: format12ListingOf().models.map((model) => typed(model, 'gnn'))
            .concat([typed(pricesModelOf(), 'linear'), typed(minutesListingOf().models[0], 'gnn')])
            .concat(Object.keys(PAIRS_MODELS).map((name) => pairsModelOf(name, results))),
        average_days: 20,
        format_version: 13,
        types: MODEL_TYPES.map((type) => ({ ...type })),
    };
}

/**
 * `listing`, a format 13 one, as the worker would hand it at format 12 (#365):
 * no `types` -- an empty list, as the worker gives a listing before format 13 --
 * no model's `type`, and neither the task of option pairs nor its models; the
 * rest as they are. A page drawn from each can then differ only by what format
 * 13 adds.
 */
export function format12Of(listing) {
    return {
        ...listing,
        tasks: listing.tasks.filter((task) => task.id !== PAIRS_TASK.id),
        models: listing.models
            .filter((model) => model.task !== PAIRS_TASK.id)
            .map(({ type, ...model }) => model),
        format_version: 12,
        types: [],
    };
}

//
// a pairs model's newest pairs (#365): made on the night of Fri Dec 11, 2026,
// every pair expiring Fri Feb 19, 2027
//
const PAIRS_DAY = '2026-12-11';
const PAIRS_EXPIRY = '2027-02-19';

//
// the stocks in it, made up (#365), MU's as #365 gives it: each one's rank
// among the night's 100 pairs with the smallest gap between the buy and sell
// prices, none outside them; its price; the strike of its call and its put;
// their last bids and asks, each the two added together, in dollars a share;
// the size of an average day's move its options are priced for and the one the
// stock usually makes, each a share, 0.0343 for 3.43%; and the chance its pair
// does better than the middle one of the 100, none outside them. The further
// the usual move is above the priced one, the better the rank. XOM's gap
// between its bid and its ask is the widest of them
//
const PAIR_STOCKS = [
    ['MU', 1, 756.29, 760, 182.7, 189.5, 0.0343, 0.0424, 0.6502],
    ['DELL', 2, 141.1, 140, 25.1, 25.9, 0.0251, 0.0322, 0.6431],
    ['AMD', 3, 187.65, 190, 35, 36.1, 0.0263, 0.0333, 0.6377],
    ['RCL', 4, 262.3, 260, 42.3, 43.7, 0.0228, 0.0292, 0.6352],
    ['INTC', 5, 41.83, 42, 7.3, 7.55, 0.0247, 0.0309, 0.6298],
    ['CMG', 6, 52.06, 52, 7.8, 8.05, 0.0211, 0.0266, 0.6264],
    ['NVDA', 7, 171.18, 170, 27, 27.75, 0.0222, 0.0275, 0.6215],
    ['SHW', 8, 344.75, 345, 43.6, 45.1, 0.0179, 0.022, 0.6187],
    ['CBOE', 9, 238.9, 240, 27.2, 28.1, 0.0161, 0.0197, 0.6143],
    ['MO', 10, 58.44, 57.5, 5.75, 5.95, 0.014, 0.0171, 0.6109],
    ['AAPL', 37, 236.12, 235, 28.9, 29.65, 0.0172, 0.0168, 0.5231],
    ['BRK.B', 61, 489.3, 490, 43.1, 44.3, 0.0124, 0.0118, 0.4886],
    ['XOM', null, 112.27, 110, 11.9, 13.2, 0.0161, 0.0149, null],
];

//
// the pairs file's columns (#365), as the api documents them
//
const PAIR_PICKS_COLUMNS = [
    'day', 'rank', 'ticker', 'call', 'put', 'strike', 'expiry', 'buy_on', 'sell_on_20d', 'sell_on_30d',
    'stock_price', 'last_bid', 'last_ask', 'priced_move', 'usual_move', 'chance',
];

//
// an option's contract as the exchanges name it (#365): its stock's ticker,
// without a share class's dot, padded to 6 places, its expiry as YYMMDD, C or
// P, and its strike in thousandths of a dollar, to 8 digits:
// 'MU    270219C00760000'
//
function contractOf(ticker, side, strike) {
    return `${ticker.replace('.', '').padEnd(6)}${PAIRS_EXPIRY.slice(2).replace(/-/g, '')}${side}${String(Math.round(strike * 1000)).padStart(8, '0')}`;
}

//
// a pairs model's newest pairs as their csv's cells, in ticker order (#365):
// each bought on the trading day after its night and sold 20 or 30 trading
// days after that, and each number written as the trainer writes it, a strike
// of 760 as '760.0'
//
function pairPickCells() {
    const buyOn = tradingDayAfter(PAIRS_DAY, 1);

    return PAIR_STOCKS.slice()
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([ticker, rank, price, strike, bid, ask, priced, usual, chance]) => ({
            day: PAIRS_DAY,
            rank: textIn(rank),
            ticker: ticker,
            call: contractOf(ticker, 'C', strike),
            put: contractOf(ticker, 'P', strike),
            strike: Number.isInteger(strike) ? strike.toFixed(1) : String(strike),
            expiry: PAIRS_EXPIRY,
            buy_on: buyOn,
            sell_on_20d: tradingDayAfter(buyOn, 20),
            sell_on_30d: tradingDayAfter(buyOn, 30),
            stock_price: textIn(price),
            last_bid: textIn(bid),
            last_ask: textIn(ask),
            priced_move: textIn(priced),
            usual_move: textIn(usual),
            chance: textIn(chance),
        }));
}

/**
 * a pairs model's newest pairs (#365), as the page gets them: the real worker's
 * reading of the api's csv, a row per stock, those ranked by rank and then the
 * rest by ticker. Made on the night of Fri Dec 11, 2026 ('2026-12-11'), each
 * bought on Mon Dec 14 and sold on Wed Jan 13, 2027 for the 20-day hold, or Thu
 * Jan 28 for the 30-day hold, every one expiring Fri Feb 19.
 *
 * The 10 best run from MU to MO. MU, number 1, at $756.29: the $760 call and the
 * $760 put, 'MU    270219C00760000' and 'MU    270219P00760000', bid $182.70
 * and asked $189.50 a share for the two, priced for a move of 3.43% a day
 * against the 4.24% it usually makes, and a chance of 0.6502 of doing better
 * than the middle pair. AAPL is number 37 of the 100, and BRK.B number 61, its
 * contracts' names without the dot. XOM costs too much to trade, its gap
 * between the bid and the ask not among the night's 100 smallest, so its rank
 * and chance are null, though it has its two moves: 1.61% priced, 1.49% usual.
 */
export function pairPicksOf() {
    return workerAnswer({ kind: 'pair-picks', report: pairPicksCsv(), name: FORMULA }).rows;
}

/**
 * the csv a pairs model's newest pairs are read from (#365): pairPicksOf's rows
 * as the api answers them, here in ticker order. The line for MU reads
 * `2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,182.7,189.5,0.0343,0.0424,0.6502`.
 */
export function pairPicksCsv() {
    return csvOf(PAIR_PICKS_COLUMNS, pairPickCells());
}

/**
 * the task of weather alerts as format 14's listing names it (#370): each
 * contiguous state's alerts in the week it predicts, scored on loss alone. Its
 * description is the trainer's words, as the listing gives them. The listing
 * sorts its tasks by id, so it comes last -- see format14ListingOf.
 */
export const WEATHER_TASK = {
    id: 'weather-alerts',
    name: 'Weather alerts',
    description: 'Each contiguous state’s number of flood alerts in the Monday-to-Sunday week that starts the Monday after it runs, one for each event in each county or forecast zone: predicted each Monday night, scored once that week is over.',
    scores: ['loss'],
};

/**
 * the categories of model format 14's listing names (#370), in its order: the
 * id a model's `category` gives, and the name its badge and the list's filter
 * show.
 */
export const MODEL_CATEGORIES = [
    { id: 'finance', name: 'Finance' },
    { id: 'weather', name: 'Weather' },
];

//
// the weather model's name, its first Monday night, the night its second
// version went live, and the first week it was scored on (#370): a prediction
// made on a Monday night is for the week that starts the Monday after, 7 days
// later, and is scored once that week is over, on the Monday night 14 days
// after it was made
//
const WEATHER = 'linear-flood-alerts';
const WEATHER_FIRST = '2026-11-09';
const WEATHER_LIVE = '2026-11-30';
const WEATHER_SCORED = '2026-11-16';

//
// how many of its latest scored weeks the weather model's averages take in,
// and how many it has to have before it is no longer New, as its summary
// says, and how many scored weeks its trend goes back (#370)
//
const WEATHER_AVERAGE = 13;
const WEATHER_TREND = 52;

//
// the Monday `count` weeks after the Monday `week`, or before it for a `count`
// below 0, 'YYYY-MM-DD' (#370)
//
function weeksAfter(week, count) {
    const at = new Date(`${week}T12:00:00Z`);

    at.setUTCDate(at.getUTCDate() + count * 7);

    return at.toISOString().slice(0, 10);
}

//
// the weather model's Monday nights, made up (#370), a week apart from Mon Nov
// 9, 2026: whether each went live, and three losses on its test weeks -- the
// new version's, the usual count's and last week's carried forward. The
// baseline's is the lower of the last two, usual's each night. Nov 9's, the
// first, and Nov 30's went live, ahead of the baseline, and the rest were kept
// back behind it
//
const WEATHER_NIGHTS = [
    [true, 0.947, 1.038, 1.192],
    [false, 1.058, 1.041, 1.168],
    [false, 1.037, 1.022, 1.159],
    [true, 0.921, 1.017, 1.149],
    [false, 1.031, 1.012, 1.141],
    [false, 1.044, 1.019, 1.137],
];

//
// how many weeks each night's new version trained on (#370), as the live
// version's listing entry says Nov 30's did, beside the 13 it used to decide
// when to stop
//
const WEATHER_TRAINING = 550;

//
// the weeks a night's new version was tested on (#370): the 3 newest whose
// alerts were in, each by its Monday, the last of them the night's `week`, the
// newest finished week, which ended the Sunday before the night. Nov 30's were
// Nov 9, 16 and 23
//
function heldOutWeeks(night) {
    return [-3, -2, -1].map((count) => weeksAfter(night, count));
}

//
// the weather model's history's columns (#370), as the api documents them
//
const WEATHER_HISTORY_COLUMNS = [
    'day', 'week', 'kind', 'went_live', 'reason', 'attempt', 'held_out_weeks', 'training_weeks', 'started',
    'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss', 'baseline_usual_loss', 'baseline_last_week_loss',
];

//
// the weather model's nights as its history's csv cells (#370) -- see
// weatherHistoryOf
//
function weatherHistoryCells() {
    return WEATHER_NIGHTS.map(([wentLive, attempt, usual, lastWeek], at) => {
        const day = weeksAfter(WEATHER_FIRST, at);

        return {
            day: day,
            week: weeksAfter(day, -1),
            kind: 'weekly',
            went_live: String(wentLive),
            reason: wentLive ? 'ahead_of_baseline' : 'behind_baseline',
            attempt: attemptName(day, WEATHER),
            held_out_weeks: heldOutWeeks(day).join(' '),
            training_weeks: String(WEATHER_TRAINING),
            started: `${dayAfter(day)}T03:12:44+00:00`,
            training_seconds: (52.6 + at * 0.8).toFixed(1),
            total_seconds: (71.3 + at * 0.8).toFixed(1),
            attempt_loss: textIn(attempt),
            baseline_loss: textIn(Math.min(usual, lastWeek)),
            baseline_usual_loss: textIn(usual),
            baseline_last_week_loss: textIn(lastWeek),
        };
    });
}

//
// the weather model's first 4 scored weeks, from Mon Nov 16, 2026 (#370): the
// alerts across the 48 states each week, and four losses -- the model's, the
// usual count's, last week's carried forward, and NOAA's outlook's, none the
// week of Nov 23, which NOAA issued no outlook for. Usual is the better guess
// each week, so the baseline's are its
//
const WEATHER_WEEKS = {
    alerts: [312, 268, 290, 251],
    loss: [0.981, 0.874, 0.937, 0.856],
    usual: [1.052, 0.988, 1.031, 0.993],
    last_week: [1.204, 1.087, 1.162, 1.127],
    noaa: [1.041, null, 1.024, 1.043],
};

//
// the weather model's first `count` scored weeks, oldest first (#370): each
// one's Monday; the version that predicted it, the newest that went live on
// or before the Monday night before it, when it was made; and its alerts and
// losses, the baseline's the lower guess's. A week after the first 4 takes the
// alerts and losses of the week 4 before it, the model's 0.004 lower
//
function weatherWeeks(count) {
    const went = weatherHistoryCells().filter((night) => night.went_live === 'true');

    return Array.from({ length: count }, (unused, at) => {
        const week = weeksAfter(WEATHER_SCORED, at);
        const made = weeksAfter(week, -1);
        const [alerts, loss, usual, lastWeek, noaa] = ['alerts', 'loss', 'usual', 'last_week', 'noaa'].map((set) => WEATHER_WEEKS[set][at % 4]);

        return {
            week: week,
            version: went.filter((night) => night.day <= made).pop().attempt,
            alerts: alerts,
            loss: fixed(loss - Math.floor(at / 4) * 0.004),
            baseline: Math.min(usual, lastWeek),
            usual: usual,
            last_week: lastWeek,
            noaa: noaa,
        };
    });
}

//
// the average of those of `values` that are numbers, to 4 places, as the
// trainer writes one, or null where none is (#370)
//
function averageIn(values) {
    const given = values.filter((value) => value !== null);

    return given.length ? fixed(given.reduce((sum, value) => sum + value, 0) / given.length) : null;
}

//
// one set's average over `weeks`, as a weather model's summary gives it
// (#370): its loss, and the same again as its one hold's, `loss_2w`
//
function weeksLoss(weeks, set) {
    const loss = averageIn(weeks.map((week) => week[set]));

    return { loss: loss, loss_2w: loss };
}

/**
 * linear-flood-alerts' summary as the api answers it, before the worker reads
 * it (#370), from its first `count` scored weeks -- see weatherTrackOf -- 4 by
 * default. Its `status` is 'new' while it has fewer than the 13 weeks its
 * averages take in, `average_days`, and 'live' from then on.
 *
 * Its `averages` are over its newest 13 weeks, or as many as it has: their
 * number, `days`, and again as its one hold's, `2w_days`; each set's loss,
 * and again as `loss_2w` -- the model's, `model`, with the alerts across the
 * 48 states in an average week, `alerts`; the baseline's, the better guess
 * each week; and each guess's, `usual` and `last_week`. With `noaa`, NOAA's
 * outlook's too, as format 15 gives it, `noaa`: its loss over the weeks among
 * them it issued an outlook for, `loss` and `loss_2w`; how many weeks that is,
 * `weeks`; and the model's loss over those same weeks, `model_loss`. Without,
 * none. Its `trend` has an entry for each of its newest 52 weeks,
 * oldest first: the week's Monday, `day`, and the model's and the baseline's
 * averages over the 13 weeks up to it, `score` and `baseline`.
 */
export function weatherSummaryReport({ noaa = false, count = 4 } = {}) {
    const weeks = weatherWeeks(count);
    const newest = weeks.slice(-WEATHER_AVERAGE);
    const averages = {
        days: newest.length,
        '2w_days': newest.length,
        model: { ...weeksLoss(newest, 'loss'), alerts: averageIn(newest.map((week) => week.alerts)) },
        baseline: weeksLoss(newest, 'baseline'),
        usual: weeksLoss(newest, 'usual'),
        last_week: weeksLoss(newest, 'last_week'),
    };

    if (noaa) {
        const outlooked = weeks.filter((week) => week.noaa !== null).slice(-WEATHER_AVERAGE);

        averages.noaa = { ...weeksLoss(outlooked, 'noaa'), weeks: outlooked.length, model_loss: weeksLoss(outlooked, 'loss').loss };
    }

    return {
        status: weeks.length < WEATHER_AVERAGE ? 'new' : 'live',
        average_days: WEATHER_AVERAGE,
        averages: averages,
        trend: weeks.map((week, at) => {
            const upTo = weeks.slice(Math.max(0, at - WEATHER_AVERAGE + 1), at + 1);

            return {
                day: week.week,
                score: { loss: averageIn(upTo.map((each) => each.loss)) },
                baseline: { loss: averageIn(upTo.map((each) => each.baseline)) },
            };
        }).slice(-WEATHER_TREND),
    };
}

/**
 * linear-flood-alerts' summary (#370), as the page gets it: the real worker's
 * reading of weatherSummaryReport's, from the same `noaa` and `count`. By
 * default 'new', of 4 scored weeks of the 13 its averages take in, its
 * `average_days`: the model's loss 0.912, with 280.25 alerts in an average
 * week, against the baseline's 1.016, usual's, the better guess each week, and
 * last week's 1.145. With `noaa`, NOAA's is { loss: 1.036, weeks: 3,
 * model_loss: 0.9247 }: over the 3 of the 4 weeks it issued an outlook for,
 * the model's 0.9247 over those same weeks. Null without. Its trend, Nov 16 to Dec 7, each
 * week's average over the weeks up to it: the model's 0.981, 0.9275, 0.9307
 * and 0.912, and the baseline's 1.052, 1.02, 1.0237 and 1.016.
 */
export function weatherSummaryOf({ noaa = false, count = 4 } = {}) {
    return workerAnswer({ kind: 'summary', report: weatherSummaryReport({ noaa: noaa, count: count }), name: WEATHER }).summary;
}

//
// linear-flood-alerts as the api's listing gives it, before the worker reads
// it (#370): see weatherModelOf. Its scores, plain and on its one hold, `2w`,
// are its summary's averages over its 4 scored weeks. Its live version's
// `held_out` says how Nov 30's did on its test weeks, which the worker reads
// of a refiner model alone (#376), and so hands none of on. It gives nothing
// of NOAA's, and no number of weeks to average, which are its summary's
//
function weatherEntry() {
    const nights = weatherHistoryCells();
    const live = nights.find((night) => night.day === WEATHER_LIVE);
    const { averages } = weatherSummaryReport();
    const score = { loss: averages.model.loss };
    const baseline = { loss: averages.baseline.loss };

    return {
        name: WEATHER,
        task: WEATHER_TASK.id,
        type: 'linear',
        category: 'weather',
        description: 'Linear regression on each state’s last 4 weeks of flood alerts and the time of year',
        started: WEATHER_FIRST,
        retired: null,
        scored_days: averages.days,
        live: {
            since: WEATHER_LIVE,
            kind: 'weekly',
            days: { training: WEATHER_TRAINING, stopping: 13, first: '2016-01-04', last: '2026-10-12' },
            fine_tune: null,
            held_out: {
                days: live.held_out_weeks.split(' '),
                loss: Number(live.attempt_loss),
                replaced_loss: 0.936,
                baseline_loss: Number(live.baseline_loss),
                reason: live.reason,
            },
        },
        attempts: { total: nights.length, went_live: nights.filter((night) => night.went_live === 'true').length },
        score: score,
        baseline: baseline,
        holds: { '2w': { days: averages.days, score: { ...score }, baseline: { ...baseline } } },
        down: null,
        behind: [],
    };
}

/**
 * linear-flood-alerts as format 14's listing holds it, after the worker (#370):
 * the real worker's reading of the api's listing. A linear regression, in the
 * weather category, of the task of weather alerts, which counts weeks: its 4
 * scored weeks, Nov 16 to Dec 13, 2026 -- see weatherTrackOf. It carries no
 * `average_days`: the 13 weeks its scores average are its summary's -- see
 * weatherSummaryOf -- which makes it New, week 4 of 13.
 *
 * Its loss is 0.912 against the baseline's 1.016, usual's, the better simple
 * guess each week, on its one hold, `2w`, of 4 scored weeks, as on its plain
 * scores; the stock scores and loss's three parts are null. It carries nothing
 * of NOAA's.
 *
 * Its first version, made on the night of Mon Nov 9, 2026, predicted the weeks
 * of Nov 16, 23 and 30; its second, Mon Nov 30's, is live, a weekly retrain,
 * trained on 550 weeks and stopped on 13, Jan 2016 to Oct 2026, and predicted
 * Dec 7's. 2 of its 6 attempts went live -- see weatherHistoryOf. Never down.
 * `overrides` take the place of any field.
 */
export function weatherModelOf(overrides = {}) {
    const read = workerAnswer({
        kind: 'list',
        report: {
            format_version: 14,
            average_days: 20,
            types: MODEL_TYPES,
            categories: MODEL_CATEGORIES,
            tasks: [WEATHER_TASK],
            models: [weatherEntry()],
        },
    });

    return { ...read.models[0], ...overrides };
}

/**
 * linear-flood-alerts' history (#370), as the page gets it: the real worker's
 * reading of the api's csv. 6 Monday nights, Nov 9 to Dec 14, 2026, each a
 * weekly retrain, kind 'weekly', its `week` the newest finished week it
 * learned from, the Monday 7 days before it: Nov 2 to Dec 7. Its `week` is not
 * the week it predicts, as a track record's and the picks' `week` is: that one
 * is 14 days after it, the Monday after the night, Nov 16 to Dec 21. Each
 * started at 10:12 PM in New York, so its `tested` is its `day`, and is named
 * for its night, '20261109_linear-flood-alerts'.
 *
 * Nov 9's, the first, went live with no version in charge, and Nov 30's went
 * live too, each 'ahead_of_baseline'; the other 4 were kept back,
 * 'behind_baseline', Dec 14's, the newest, among them. Each was tested on the
 * 3 newest weeks whose alerts were in, the last of them its `week`, `held_out`
 * -- Nov 30's on Nov 9, 16 and 23 -- and trained on 550 weeks,
 * `training_weeks`. Its losses on its test
 * weeks -- see WEATHER_NIGHTS -- are the new version's and the two simple
 * guesses', `usual` and `last_week`, the baseline's the better of them,
 * usual's: Nov 9's 0.947 against usual's 1.038 and last week's 1.192. The
 * history gives none of the version in charge's, so every night's `live`
 * scores are null.
 */
export function weatherHistoryOf() {
    return workerAnswer({ kind: 'history', report: weatherHistoryCsv(), name: WEATHER }).rows;
}

/**
 * the csv linear-flood-alerts' history is read from (#370): weatherHistoryOf's,
 * as the api answers it.
 */
export function weatherHistoryCsv() {
    return csvOf(WEATHER_HISTORY_COLUMNS, weatherHistoryCells());
}

//
// the weather model's track record's columns (#370), as the api documents
// them, and the one NOAA's outlook's loss is to come in
//
const WEATHER_TRACK_COLUMNS = ['week', 'version', 'alerts', 'loss', 'baseline_loss', 'baseline_usual_loss', 'baseline_last_week_loss'];
const NOAA_LOSS_COLUMN = 'noaa_loss';

//
// the weather model's scored weeks as its track record's csv cells (#370) --
// see weatherTrackOf
//
function weatherTrackCells(count) {
    return weatherWeeks(count).map((week) => ({
        week: week.week,
        version: week.version,
        alerts: String(week.alerts),
        loss: textIn(week.loss),
        baseline_loss: textIn(week.baseline),
        baseline_usual_loss: textIn(week.usual),
        baseline_last_week_loss: textIn(week.last_week),
        noaa_loss: textIn(week.noaa),
    }));
}

/**
 * linear-flood-alerts' track record (#370), as the page gets it: the real
 * worker's reading of the api's csv, asked for with no number of weeks to
 * average over, as the page asks, since none of its averages is drawn. A row
 * for each of `count` scored weeks from Mon Nov 16, 2026, each its `day` and
 * `week` alike, the Monday it starts. By default 4: Nov 16, Nov 23 and Nov 30,
 * each predicted by the version made on the night of Mon Nov 9,
 * '20261109_linear-flood-alerts', and Dec 7, by Nov 30's,
 * '20261130_linear-flood-alerts', each on the Monday night before its week --
 * as is every week after them.
 *
 * Its alerts across the 48 states: 312, 268, 290 and 251. Its losses: 0.981,
 * 0.874, 0.937 and 0.856, an average of 0.912; usual's 1.052, 0.988, 1.031 and
 * 0.993, the baseline's, the lower each week; and last week's 1.204, 1.087,
 * 1.162 and 1.127. With `noaa`, the record has NOAA's outlook's loss too,
 * `noaa_loss`, 1.041, none, 1.024 and 1.043 -- none the week of Nov 23 -- each
 * week's `noaa` its { loss }; without, it has no such column, and every week's
 * `noaa` is null. A week after the first 4 takes the alerts and losses of the
 * week 4 before it, the model's 0.004 lower, so every fourth from Nov 23 has no
 * outlook. With no weeks, `weatherTrackOf(0)`, it has no rows.
 */
export function weatherTrackOf(count = 4, { noaa = false } = {}) {
    return workerAnswer({ kind: 'track-record', report: weatherTrackCsv(count, { noaa: noaa }), name: WEATHER }).rows;
}

/**
 * the csv linear-flood-alerts' track record is read from (#370): weatherTrackOf's,
 * from the same `count` and `noaa`, as the api answers it -- with no weeks, its
 * header alone.
 */
export function weatherTrackCsv(count = 4, { noaa = false } = {}) {
    return csvOf(noaa ? WEATHER_TRACK_COLUMNS.concat([NOAA_LOSS_COLUMN]) : WEATHER_TRACK_COLUMNS, weatherTrackCells(count));
}

//
// the weather model's newest predictions (#370): made on the night of Mon Dec
// 14, 2026, for the week of Mon Dec 21 to Sun Dec 27
//
const STATES_WEEK = '2026-12-21';

//
// the 48 contiguous states, made up (#370), in the order of their two letters,
// as the api writes them: each one's two letters; the usual count of alerts
// for that week of the year and the count predicted, each to 2 decimals; last
// week's count, Dec 7 to Dec 13, carried forward, 251 across the 48, that
// week's alerts in the track record; and NOAA's risk, none where there is no
// outlook to read for that state. AL's are the real file's example: 6.51,
// 7.26 and 17.
//
// 12 are predicted above their usual, none tied: WA most, by 5.54, then CA,
// OR, KY, TN, AL, GA, MS, WV, NC, ID and NV, by 0.13. CO, DE, SD and WY are
// predicted at their usual, and the other 32 below it, AZ by 0.07 to TX by
// 0.73, no two by as much. No two states are predicted alike. NOAA's risk is
// flooding likely in OR, flooding possible in CA and WA, heavy precipitation in
// 7 states, none in 36, and missing in MT and ND
//
const STATE_PICKS = [
    ['AL', 6.51, 7.26, 17, 'heavy precipitation'],
    ['AR', 3.92, 3.41, 7, 'none'],
    ['AZ', 0.86, 0.79, 0, 'none'],
    ['CA', 12.64, 17.47, 24, 'flooding possible'],
    ['CO', 0.41, 0.41, 0, 'none'],
    ['CT', 1.94, 1.62, 2, 'none'],
    ['DE', 0.63, 0.63, 1, 'none'],
    ['FL', 2.38, 1.71, 6, 'none'],
    ['GA', 5.74, 6.42, 8, 'heavy precipitation'],
    ['IA', 1.29, 0.93, 1, 'none'],
    ['ID', 2.57, 2.81, 4, 'heavy precipitation'],
    ['IL', 4.21, 3.78, 8, 'none'],
    ['IN', 3.47, 3.09, 3, 'none'],
    ['KS', 0.68, 0.49, 0, 'none'],
    ['KY', 7.93, 10.24, 13, 'heavy precipitation'],
    ['LA', 4.57, 3.96, 9, 'none'],
    ['MA', 2.19, 1.97, 2, 'none'],
    ['MD', 1.74, 1.54, 2, 'none'],
    ['ME', 2.83, 2.46, 3, 'none'],
    ['MI', 1.96, 1.78, 2, 'none'],
    ['MN', 0.44, 0.29, 0, 'none'],
    ['MO', 3.68, 3.27, 5, 'none'],
    ['MS', 5.16, 5.73, 7, 'heavy precipitation'],
    ['MT', 1.07, 0.91, 1, null],
    ['NC', 4.12, 4.48, 5, 'none'],
    ['ND', 0.22, 0.09, 0, null],
    ['NE', 0.46, 0.32, 0, 'none'],
    ['NH', 1.52, 1.31, 2, 'none'],
    ['NJ', 2.41, 2.18, 2, 'none'],
    ['NM', 0.65, 0.48, 0, 'none'],
    ['NV', 1.36, 1.49, 2, 'none'],
    ['NY', 4.76, 4.37, 8, 'none'],
    ['OH', 5.03, 4.61, 8, 'none'],
    ['OK', 1.97, 1.53, 2, 'none'],
    ['OR', 10.27, 14.39, 21, 'flooding likely'],
    ['PA', 5.48, 4.83, 10, 'none'],
    ['RI', 0.67, 0.43, 0, 'none'],
    ['SC', 2.61, 2.36, 2, 'none'],
    ['SD', 0.27, 0.27, 0, 'none'],
    ['TN', 6.88, 8.34, 11, 'heavy precipitation'],
    ['TX', 6.12, 5.39, 12, 'none'],
    ['UT', 0.88, 0.62, 0, 'none'],
    ['VA', 3.06, 2.78, 3, 'none'],
    ['VT', 1.73, 1.46, 2, 'none'],
    ['WA', 14.38, 19.92, 29, 'flooding possible'],
    ['WI', 1.11, 0.82, 1, 'none'],
    ['WV', 4.39, 4.82, 6, 'heavy precipitation'],
    ['WY', 0.38, 0.38, 0, 'none'],
];

//
// the weather model's picks' columns (#370), as the api documents them: format
// 14's, and the three format 15 adds after them, each state's alerts that week,
// NOAA's count and NOAA's risk
//
const STATE_PICKS_COLUMNS = ['week', 'state', 'usual', 'predicted', 'last_week'];
const FORMAT_15_COLUMNS = ['alerts', 'noaa', 'noaa_risk'];

//
// a number as python's csv module writes a float (#370): 6.51 as '6.51', and a
// whole one with a point and a zero, 17 as '17.0', as the trainer writes a
// count
//
function floatIn(value) {
    return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

//
// one state's week `back` weeks before the newest (#370), made up from its
// newest: its usual and prediction a little lower each week back, and, for a
// week that is over -- every one but the two newest -- its alerts. The week
// two back, Dec 7, has the counts the newest's last week carries forward, as
// the newest was made once that week was in; the others a count near its
// prediction. Each week's last week is the state's alerts two weeks before
// it, as a real file's are. NOAA's count is near the prediction too, but for
// the week three back, Nov 30, which NOAA issued no outlook for, as no state
// has a count or a risk that week, and for MT and ND, which no week has NOAA
// data for, as an empty risk means
//
function statePickWeek([state, usual, predicted, lastWeek, risk], back, at) {
    const shrink = (value) => Math.round(value * (1 - back * 0.03) * 100) / 100;
    const outlook = back !== 3 && risk !== null;
    const alertsAt = (weeksBack) => {
        if (weeksBack < 2) {
            return null;
        }

        return weeksBack === 2 ? lastWeek : Math.max(0, Math.round(predicted + ((at + weeksBack) % 5) - 2));
    };

    return {
        week: weeksAfter(STATES_WEEK, -back),
        state: state,
        usual: shrink(usual),
        predicted: shrink(predicted),
        last_week: alertsAt(back + 2),
        alerts: alertsAt(back),
        noaa: outlook ? Math.round(shrink(predicted) * (1.1 - ((at + back) % 3) * 0.1) * 10) / 10 : null,
        noaa_risk: outlook ? risk : null,
    };
}

//
// the weather model's predictions as their csv's cells (#370): `weeks` weeks
// of them, the newest first, then in the order of the states' two letters,
// as format 15 writes them, the newest week's as STATE_PICKS gives them. An
// empty cell where a number or NOAA's risk is null, and with no `noaa`, none
// of NOAA's at all
//
function statePickCells(weeks, noaa) {
    return Array.from({ length: weeks }, (unused, back) => back).flatMap((back) => STATE_PICKS.map((pick, at) => {
        const row = statePickWeek(pick, back, at);

        return {
            week: row.week,
            state: row.state,
            usual: floatIn(back === 0 ? pick[1] : row.usual),
            predicted: floatIn(back === 0 ? pick[2] : row.predicted),
            last_week: row.last_week === null ? '' : floatIn(row.last_week),
            alerts: row.alerts === null ? '' : floatIn(row.alerts),
            noaa: noaa && row.noaa !== null ? floatIn(row.noaa) : '',
            noaa_risk: noaa ? textIn(row.noaa_risk) : '',
        };
    }));
}

/**
 * linear-flood-alerts' newest predictions (#370), as the page gets them: the
 * real worker's reading of the api's csv, a row for each of the 48 contiguous
 * states -- no AK, HI or DC -- in the order of their two letters. Made on the
 * night of Mon Dec 14, 2026, for the week of Mon Dec 21 to Sun Dec 27, its
 * `week` '2026-12-21', once Dec 7 to Dec 13's alerts were in.
 *
 * AL's, the real file's example: usual 6.51, predicted 7.26, and 17 last week.
 * WA is predicted the most, 19.92 against its usual 14.38, with 29 last week.
 * 12 states are predicted above their usual, WA most, by 5.54, and NV least, by
 * 0.13; CO, DE, SD and WY at it; and the other 32 below it, AZ by 0.07 to TX by
 * 0.73. Last week's counts add up to 251, Dec 7's alerts in the track record.
 *
 * By default, format 14's file: that week alone, and no `alerts`, `noaa` or
 * `noaa_risk`, each null on every row. With `noaa` or more than one of `weeks`,
 * format 15's: the newest `weeks` weeks, newest first, then by state -- see
 * statePickWeek -- each row's `alerts` null for the two newest weeks, which
 * aren't over, and its `last_week` the state's alerts two weeks before it.
 * With `noaa`, it has NOAA's count, `noaa`, and NOAA's risk, `noaa_risk`, on
 * every week but Nov 30: 'flooding likely' in OR, 'flooding possible' in CA
 * and WA, 'heavy precipitation' in AL, GA, ID, KY, MS, TN and WV, and 'none'
 * in 36 states. MT and ND have neither, as NOAA gave them no data.
 * AL's NOAA count is 8 the newest week, and 6.1 Dec 7's, when it had 17
 * alerts. Without, each is null.
 */
export function statePicksOf({ noaa = false, weeks = 1 } = {}) {
    return workerAnswer({ kind: 'state-picks', report: statePicksCsv({ noaa: noaa, weeks: weeks }), name: WEATHER }).rows;
}

/**
 * the csv linear-flood-alerts' predictions are read from (#370): statePicksOf's
 * rows as the api answers them, from the same `noaa` and `weeks`, the newest
 * week first, then in the order of the states' two letters. The line for AL
 * reads `2026-12-21,AL,6.51,7.26,17.0` in format 14's, and with `noaa`
 * `2026-12-21,AL,6.51,7.26,17.0,,8.0,heavy precipitation` in format 15's.
 */
export function statePicksCsv({ noaa = false, weeks = 1 } = {}) {
    const format15 = noaa || weeks > 1;
    const cells = statePickCells(weeks, noaa);

    return csvOf(format15 ? STATE_PICKS_COLUMNS.concat(FORMAT_15_COLUMNS) : STATE_PICKS_COLUMNS, cells);
}

/**
 * a format 14 listing as the worker hands it (#370): format13ListingOf's, by
 * `results`, every model in the finance category, `category: 'finance'`, with
 * the task of weather alerts and its model, weatherModelOf's, added; the
 * categories the listing names, MODEL_CATEGORIES; and `format_version` 14. Its
 * `average_days` is still 20, the daily models': the weather model's 13 weeks
 * are in its summary. The tasks are in the listing's order, by id: Home
 * values, 5-minute moves, Stock moves, Option pairs, Option picks, Weather
 * alerts.
 */
export function format14ListingOf(results = 'both') {
    const listing = format13ListingOf(results);

    return {
        ...listing,
        tasks: listing.tasks.concat([{ ...WEATHER_TASK, scores: WEATHER_TASK.scores.slice() }])
            .sort((a, b) => (a.id < b.id ? -1 : 1)),
        models: listing.models.map((model) => ({ ...model, category: 'finance' })).concat([weatherModelOf()]),
        format_version: 14,
        categories: MODEL_CATEGORIES.map((category) => ({ ...category })),
    };
}

/**
 * `listing`, a format 14 one, as the worker would hand it at format 13 (#370):
 * no categories -- an empty list, as the worker gives a listing before format
 * 14 -- no model's `category`, and neither the task of weather alerts nor its
 * model; the rest as they are. A page drawn from each can then differ only by
 * what format 14 adds: format13Of(format14ListingOf()) is format13ListingOf()
 * with `categories: []`.
 */
export function format13Of(listing) {
    return {
        ...listing,
        tasks: listing.tasks.filter((task) => task.id !== WEATHER_TASK.id),
        models: listing.models
            .filter((model) => model.task !== WEATHER_TASK.id)
            .map(({ category, ...model }) => model),
        format_version: 13,
        categories: [],
    };
}

/**
 * the recharts module with its ResponsiveContainer given a size, as
 * line-chart.test.jsx does it: under jsdom every element measures 0x0, and
 * recharts draws nothing into a container that size. For jest.mock('recharts').
 */
export function sizedRecharts() {
    const actual = jest.requireActual('recharts');
    const React = jest.requireActual('react');

    return {
        ...actual,
        ResponsiveContainer: (props) => React.cloneElement(props.children, { width: 600, height: props.height || 300 }),
    };
}

/**
 * point at a recharts chart at `x`, as a reader's mouse does, so it draws its
 * tooltip.
 *
 * Note: recharts places the pointer by the event's pageX and pageY, which jsdom
 *       does not take from an event's init, so they are set on the event here.
 */
export function pointAt(wrapper, x, y = 60) {
    const { createEvent, fireEvent } = jest.requireActual('@testing-library/react');
    const event = createEvent.mouseMove(wrapper, { clientX: x, clientY: y });

    Object.defineProperty(event, 'pageX', { value: x });
    Object.defineProperty(event, 'pageY', { value: y });
    fireEvent(wrapper, event);
}

/**
 * tap a recharts chart at `x`, as a finger on a phone does: recharts hands the
 * chart's onClick the day under it (#251). Placed as pointAt places the pointer.
 */
export function tapAt(wrapper, x, y = 60) {
    const { createEvent, fireEvent } = jest.requireActual('@testing-library/react');
    const event = createEvent.click(wrapper, { clientX: x, clientY: y });

    Object.defineProperty(event, 'pageX', { value: x });
    Object.defineProperty(event, 'pageY', { value: y });
    fireEvent(wrapper, event);
}

/**
 * lay the model pages out for a phone, as the stylesheet does under 768px
 * (#251). jsdom has no matchMedia, so a page under test is a wide screen until
 * this gives it one that matches. `turn(matches)` turns the window across the
 * width, as a reader would. Undone by wideScreen.
 */
export function phoneScreen(matches = true) {
    const listeners = [];

    window.matchMedia = jest.fn((query) => ({
        matches: matches,
        media: query,
        addEventListener: (type, listener) => listeners.push(listener),
        removeEventListener: (type, listener) => listeners.splice(listeners.indexOf(listener), 1),
    }));

    return {
        listeners: listeners,
        turn: (next) => listeners.slice().forEach((listener) => listener({ matches: next })),
    };
}

export function wideScreen() {
    delete window.matchMedia;
}

/**
 * the task of refiner moves as format 16's listing names it (#376): whether
 * Valero's stock, and five refiners' averaged, go up over a 20-day hold, scored
 * on up/down accuracy alone. Its description is the trainer's words, as the
 * listing gives them. The listing sorts its tasks by id, so it comes between
 * Option picks and Weather alerts -- see format16ListingReport.
 *
 * Its two models' reports are the real worker's reading of the api's, as the
 * weather model's are, at one of two moments: with `results`, the default, the
 * morning of Thu Jun 24, 2027, once 105 nights have a result, Mon Dec 21, 2026
 * to Fri May 21, 2027, and 7 monthly versions have gone live; without, the
 * morning of Tue Dec 22, 2026, after the first night's calls and before any
 * result. Nights, buy days and sell days are counted on the market's calendar.
 */
export const REFINER_TASK = {
    id: 'refiner-moves',
    name: 'Refiner moves',
    description: 'Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. Predicted every night from flood alerts where refineries are, and scored once the sell day’s prices are in.',
    scores: ['acc_up'],
};

/**
 * the type of model format 16's listing names after MODEL_TYPES' four (#376):
 * mlp-refinery-floods', which the site names "MLP".
 */
export const MLP_TYPE = { id: 'mlp', name: 'MLP' };

/**
 * the two models of refiner moves (#376), in the listing's order: the MLP, with
 * two picks, Valero and five refiners averaged, and the GNN, with Valero alone.
 */
export const REFINER_MODELS = ['mlp-refinery-floods', 'gnn-refinery-floods'];

//
// the refiner models' first night, Mon Dec 21, 2026, when both first versions
// were made (#376); how many trading days after a night its result comes in,
// its picks bought on the next trading day and sold 20 trading days after that;
// how many of the newest scored nights a score averages, and a model needs
// before it is no longer New; and how many nights have a result with
// `results`, Dec 21 to Fri May 21, 2027. The 21 after them, Mon May 24 to Wed
// Jun 23, aren't in yet, so by then each model has made calls on 126 nights
//
const REFINERS_FIRST = '2026-12-21';
const REFINER_RESULT = 21;
const REFINER_AVERAGE = 20;
const REFINER_SCORED = 105;

//
// how many of the newest scored nights a summary's trend has, and how many of
// the newest nights the signed-in calls hold (#376)
//
const REFINER_TREND = 60;
const REFINER_CALL_NIGHTS = 60;

//
// whether Valero went up over each scored night's 20-day hold, Dec 21 to May
// 21, as 1s and 0s (#376): both models', the same stock bought and sold on the
// same days
//
const VALERO_ROSE = '000001111101111111111111000000001000001111111111111111111111111111111000000000000000001110111100000000000';

//
// each refiner model's picks, made up (#376): each one's id and name, as its
// summary names them, and over the 105 scored nights, as 1s and 0s, whether
// the pick went up, `rose`; whether the floods pushed the call toward up -- the
// model's chance it goes up above its no-floods copy's -- `pushed`; and whether
// the model called up, `call`. The MLP calls Valero right on 57.1% of them,
// against 54.3% for always up, and the five refiners on 55.2%, against 56.2%;
// the GNN calls Valero right on 59.0%. `seed` makes up the rest of its chances
// -- see refinerChances
//
const REFINER_PICKS = {
    'mlp-refinery-floods': [
        {
            id: 'VLO',
            name: 'Valero',
            rose: VALERO_ROSE,
            pushed: '110001111100000101111101000000000000000111000000001111000010000000110000000000000111111111100000001111100',
            call: '111111111111110101111101111110111100111111111111111111111111111111111111111100111111111111111111111111101',
            seed: 3,
        },
        {
            id: 'refiners5',
            name: 'Five refiners',
            rose: '111111110110000100000000000000000000000011111101011110000000000000111101111111111111111111111111111111011',
            pushed: '000000100000000000000000000000000000001111110011000000011111111110000000000000000011111000111111111111000',
            call: '111111111101111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111',
            seed: 5,
        },
    ],
    'gnn-refinery-floods': [
        {
            id: 'VLO',
            name: 'Valero',
            rose: VALERO_ROSE,
            pushed: '000000000000011001100010100000001100011011011111100000000000001001110011000000111100000001101100000000000',
            call: '111111110111111111111111111111111111111011111111101111011111111111111111111111111110111001101100000000000',
            seed: 8,
        },
    ],
};

//
// the chances a few nights' calls give, by model and night (#376), each pick's
// as [the model's, its no-floods copy's]: Dec 21's, the first; May 21's, the
// newest scored, the track record's example line; and Jun 23's, the newest,
// the calls' example lines. Every other night's are made up -- see
// refinerChances. And the returns May 21's holds made, each pick's the same
// whichever model called it
//
const REFINER_CHANCES = {
    'mlp-refinery-floods': {
        '2026-12-21': { VLO: [0.5904, 0.5387], refiners5: [0.5216, 0.5298] },
        '2027-05-21': { VLO: [0.5612, 0.5655], refiners5: [0.5288, 0.5301] },
        '2027-06-23': { VLO: [0.6123, 0.5601], refiners5: [0.4712, 0.493] },
    },
    'gnn-refinery-floods': {
        '2026-12-21': { VLO: [0.5731, 0.5862] },
        '2027-06-23': { VLO: [0.5817, 0.5402] },
    },
};
const REFINER_RETURNS = { '2027-05-21': { VLO: -0.0183, refiners5: 0.0214 } };

//
// what makes up each pick's returns, the same for both models' Valero (#376)
//
const RETURN_SEEDS = { VLO: 13, refiners5: 26 };

//
// each refiner model's own figures (#376): its type and the description the
// trainer gives it; the time in UTC each monthly attempt's run started, the
// morning after its night; how long each of its 7 attempts took in all, in
// whole seconds, and how much of that wasn't training; and each one's loss on
// its validation days, beside its no-floods copy's. Every attempt went live,
// as each does, the MLP's of Mar 1 too, though it did worse than its copy.
//
// And from format 17, on the same days, each one's up/down AUC beside its
// copy's, `aucs`, and the loss of the live version it replaced, `replaced`:
// none for Dec 21's, the first, made before format 17, nor for its AUCs. The
// MLP's Feb 1, Apr 1 and May 3 versions beat both the version they replaced
// and their copy, and the GNN's of Feb 1, Apr 1, May 3 and Jun 1
//
const REFINERS = {
    'mlp-refinery-floods': {
        type: 'mlp',
        description: 'MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are',
        clock: '05:41:12',
        seconds: [232, 227, 245, 238, 251, 242, 249],
        overhead: 17.6,
        losses: [[0.6871, 0.6903], [0.6884, 0.6899], [0.6866, 0.6912], [0.6902, 0.6897], [0.6879, 0.6908], [0.6858, 0.6894], [0.6874, 0.6921]],
        aucs: [null, [0.5384, 0.5291], [0.5462, 0.5318], [0.5247, 0.5302], [0.5421, 0.5276], [0.5509, 0.5334], [0.5437, 0.5262]],
        replaced: [null, 0.6879, 0.689, 0.6871, 0.6905, 0.6883, 0.6862],
    },
    'gnn-refinery-floods': {
        type: 'gnn',
        description: 'Graph neural network that calls Valero up or down over 20 trading days, from new flood alerts in the refinery counties of all 48 contiguous states, each state joined to the states it borders',
        clock: '05:45:37',
        seconds: [680, 694, 658, 701, 686, 709, 697],
        overhead: 24.8,
        losses: [[0.6862, 0.6907], [0.689, 0.6904], [0.6871, 0.6915], [0.6895, 0.6901], [0.6868, 0.691], [0.6861, 0.6899], [0.6866, 0.6918]],
        aucs: [null, [0.5348, 0.5299], [0.5413, 0.5307], [0.5291, 0.5281], [0.5455, 0.5296], [0.5471, 0.5318], [0.5426, 0.5289]],
        replaced: [null, 0.6871, 0.6893, 0.6884, 0.6879, 0.6874, 0.6869],
    },
};

//
// the refiner models' monthly attempts, both models' alike (#376): each one's
// night -- the first night, then the first trading day of each month -- and
// how many days it trained on: every trading day from Wed Jan 2, 2008 whose
// result was in by that night, but for its 250 validation days, the newest of
// them
//
const REFINER_MONTHS = [
    ['2026-12-21', 4502],
    ['2027-01-04', 4510],
    ['2027-02-01', 4529],
    ['2027-03-01', 4548],
    ['2027-04-01', 4570],
    ['2027-05-03', 4592],
    ['2027-06-01', 4612],
];
const REFINERS_FROM = '2008-01-02';
const REFINER_STOPPING = 250;

//
// the `count` trading days up to and including `last`, oldest first (#376) --
// see marketOpens
//
function refinerDaysTo(last, count) {
    const days = [];
    const at = new Date(`${last}T12:00:00Z`);

    while (days.length < count) {
        const day = at.toISOString().slice(0, 10);

        if (marketOpens(day)) {
            days.unshift(day);
        }

        at.setUTCDate(at.getUTCDate() - 1);
    }

    return days;
}

//
// a refiner model's live version as the listing gives it (#376): the newest of
// its first `count` monthly attempts, as each went live. It learned from every
// trading day from Jan 2, 2008 whose result was in by its night, the newest 21
// trading days before it; the newest 250 of them are its validation days,
// `held_out`, on which its loss and its no-floods copy's are its history's.
// From `format` 17, its `replaced_loss` is its history's `live_loss`, and its
// up/down AUC and its copy's there, `auc_up` and `baseline_auc_up`, its
// history's too -- each null for the first version
//
function refinerLive(name, count, format = 16) {
    const at = count - 1;
    const [day, training] = REFINER_MONTHS[at];
    const last = tradingDayAfter(day, -REFINER_RESULT);
    const [loss, baselineLoss] = REFINERS[name].losses[at];
    const heldOut = {
        days: refinerDaysTo(last, REFINER_STOPPING),
        loss: loss,
        replaced_loss: null,
        baseline_loss: baselineLoss,
        reason: 'monthly_refit',
    };

    if (format >= 17) {
        const [auc, baselineAuc] = REFINERS[name].aucs[at] || [null, null];

        Object.assign(heldOut, { replaced_loss: REFINERS[name].replaced[at], auc_up: auc, baseline_auc_up: baselineAuc });
    }

    return {
        since: day,
        version: attemptName(day, name),
        kind: at ? 'monthly' : 'first',
        fine_tune: null,
        days: { training: training, stopping: REFINER_STOPPING, first: REFINERS_FROM, last: last },
        held_out: heldOut,
    };
}

//
// whether a pick's `bits` say 1 on the `at`th scored night (#376), the 105
// over again for a night after them
//
function bitOn(bits, at) {
    return bits.charAt(at % REFINER_SCORED) === '1';
}

//
// a pick's chances on the `at`th night from Dec 21, oldest 0, `day` (#376): [the
// model's chance it goes up, its no-floods copy's], each to 4 places. Those
// REFINER_CHANCES names are as it gives them, and the rest made up from the
// pick's calls: over 0.5 where the model called up, and the model's above its
// copy's where the floods pushed the call toward up. A night after the 105
// makes up its call and its push from `seed` alone
//
function refinerChances(name, pick, at, day) {
    const given = REFINER_CHANCES[name][day];

    if (given) {
        return given[pick.id];
    }

    const scored = at < REFINER_SCORED;
    const up = scored ? bitOn(pick.call, at) : (at + pick.seed) % 3 !== 0;
    const pushed = scored ? bitOn(pick.pushed, at) : (at + pick.seed) % 4 < 2;
    const lean = 0.0123 + ((at * 37 + pick.seed * 11) % 97) / 1000;
    const gap = 0.0017 + ((at * 53 + pick.seed * 7) % 59) / 1000;
    const chance = fixed(up ? 0.5 + lean : 0.5 - lean);

    return [chance, fixed(pushed ? chance - gap : chance + gap)];
}

//
// a pick's return over the `at`th night's 20-day hold (#376), to 4 places: a
// share, 0.032 for +3.2%, above 0 where it went up and below where it went
// down, the same for both models' Valero. May 21's are REFINER_RETURNS', and
// the rest made up
//
function refinerReturn(pick, at, day) {
    const given = REFINER_RETURNS[day];

    if (given) {
        return given[pick.id];
    }

    const size = fixed(0.0011 + ((at * 29 + RETURN_SEEDS[pick.id]) % 83) / 1000);

    return bitOn(pick.rose, at) ? size : -size;
}

//
// a refiner model's `at`th night from Dec 21, oldest 0, `day` (#376): the
// version that made its calls, the newest monthly attempt made on or before
// it; its buy and sell days; and each pick's call -- its chances, its return,
// whether it went up, whether the call was right, and whether the floods
// pushed it toward up -- the last four for a scored night alone
//
function refinerNight(name, at, day) {
    const made = REFINER_MONTHS.filter(([month]) => month <= day).pop()[0];

    return {
        day: day,
        version: attemptName(made, name),
        buy_on: tradingDayAfter(day, 1),
        sell_on: tradingDayAfter(day, REFINER_RESULT),
        picks: REFINER_PICKS[name].map((pick) => {
            const [chance, chanceNone] = refinerChances(name, pick, at, day);
            const wentUp = bitOn(pick.rose, at);

            return {
                pick: pick,
                chance: chance,
                chance_none: chanceNone,
                return: refinerReturn(pick, at, day),
                went_up: wentUp,
                right: (chance > 0.5) === wentUp,
                leaned_up: chance > chanceNone,
            };
        }),
    };
}

//
// a refiner model's first `count` nights from Dec 21, each as refinerNight
// gives it (#376), with the share of its picks called right and the share that
// went up each averaged over the 20 nights up to it, `average` and `baseline`,
// to 4 places, as its track record, its summary and the listing average them
//
function refinerNights(name, count) {
    const nights = nightsFrom(REFINERS_FIRST, count).map((day, at) => refinerNight(name, at, day));
    const shareOf = (night, field) => night.picks.filter((each) => each[field]).length / night.picks.length;
    const meanOf = (values) => fixed(values.reduce((sum, value) => sum + value, 0) / values.length);

    return nights.map((night, at) => {
        const recent = nights.slice(Math.max(0, at - REFINER_AVERAGE + 1), at + 1);

        return {
            ...night,
            average: meanOf(recent.map((each) => shareOf(each, 'right'))),
            baseline: meanOf(recent.map((each) => shareOf(each, 'went_up'))),
        };
    });
}

//
// how many nights a refiner model has a result for at a moment (#376)
//
function refinerScored(results) {
    return results ? REFINER_SCORED : 0;
}

//
// the scores format 17's listing names for refiner moves (#376), loss first,
// as every other task's
//
const REFINER_SCORES_17 = ['loss', 'auc_up', 'acc_up'];

//
// the log loss of a `chance` a pick goes up against whether it did, `wentUp`
// (#376), the loss the refiner models train on: a 60% chance on a pick that
// went up scores -ln 0.6 = 0.511, and 0.916 had it gone down
//
function logLoss(chance, wentUp) {
    return -Math.log(wentUp ? chance : 1 - chance);
}

//
// the up/down AUC of `calls`, each { chance, went_up } (#376): of every pair of
// one call whose pick went up and one whose pick went down, the share in which
// the one that went up had the higher chance, a tie counting half. Null where
// there's no such pair, as while every pick went up
//
function upAuc(calls) {
    const rose = calls.filter((call) => call.went_up).map((call) => call.chance);
    const fell = calls.filter((call) => !call.went_up).map((call) => call.chance);
    const ordered = rose.reduce((sum, up) => sum + fell.reduce((pairs, down) => pairs + (up > down ? 1 : 0) + (up === down ? 0.5 : 0), 0), 0);

    return rose.length && fell.length ? ordered / (rose.length * fell.length) : null;
}

//
// a refiner model's format 17 scores on each of its `nights`, as refinerNights
// gives them (#376), as its track record writes them, each to 4 places: the
// log loss of its picks' chances, averaged over the night's picks, `loss`, and
// their up/down AUC, `auc_up`, pooled over the picks of that night and the 19
// nights before it -- a night has one or two, too few for an AUC -- or null
// where those nights have no pick that went up or none that went down; and its
// no-floods copy's, from its chances, `baseline_loss` and `baseline_auc_up`
//
function refinerRows17(nights) {
    return nights.map((night, at) => {
        const pooled = nights.slice(Math.max(0, at - REFINER_AVERAGE + 1), at + 1).flatMap((each) => each.picks);
        const row = {};

        [['', 'chance'], ['baseline_', 'chance_none']].forEach(([prefix, field]) => {
            const loss = night.picks.reduce((sum, each) => sum + logLoss(each[field], each.went_up), 0) / night.picks.length;
            const auc = upAuc(pooled.map((each) => ({ chance: each[field], went_up: each.went_up })));

            row[`${prefix}loss`] = fixed(loss);
            row[`${prefix}auc_up`] = auc === null ? null : fixed(auc);
        });

        return row;
    });
}

//
// a refiner model's scores as of each of its `nights` (#376), as its listing,
// its summary and its trend give them, { score, baseline }: format 16's up/down
// accuracy alone, `acc_up`, the share of its picks called right against the
// share that went up, each averaged over the 20 nights up to it; or from
// `format` 17, after its loss averaged over those nights and its up/down AUC
// the night's own, already pooled over them -- see refinerRows17 -- its
// no-floods copy's the baseline's, each to 4 places
//
function refinerSetsOf(nights, format) {
    if (format < 17) {
        return nights.map((night) => ({ score: { acc_up: night.average }, baseline: { acc_up: night.baseline } }));
    }

    const rows = refinerRows17(nights);

    return rows.map((row, at) => {
        const recent = rows.slice(Math.max(0, at - REFINER_AVERAGE + 1), at + 1);
        const meanOf = (key) => fixed(recent.reduce((sum, each) => sum + each[key], 0) / recent.length);

        return {
            score: { loss: meanOf('loss'), auc_up: row.auc_up, acc_up: nights[at].average },
            baseline: { loss: meanOf('baseline_loss'), auc_up: row.baseline_auc_up, acc_up: nights[at].baseline },
        };
    });
}

//
// a refiner model's scores at a moment (#376), [the model's, the baseline's],
// as of its newest scored night -- see refinerSetsOf -- each score null before
// the first
//
function refinerScores(name, results, format = 16) {
    const newest = refinerSetsOf(refinerNights(name, refinerScored(results)), format).pop();
    const none = () => (format < 17 ? { acc_up: null } : { loss: null, auc_up: null, acc_up: null });

    return newest ? [newest.score, newest.baseline] : [none(), none()];
}

/**
 * a refiner model's entry in the api's listing, before the worker reads it
 * (#376), mlp-refinery-floods' by default, as the issue gives it: the task of
 * refiner moves, in the finance category, and of its type, the MLP 'mlp' and
 * the GNN 'gnn', each with the description the trainer gives it. Started on
 * the night of Mon Dec 21, 2026; never down; no take-down checks; every
 * attempt goes live. Its scores and its one hold's, `20d`, have up/down
 * accuracy alone, `acc_up`, averaged over its newest 20 scored nights: the
 * share of its picks it called right, against always up's, the share that went
 * up. With `results`:
 *
 *     scored_days    105, Dec 21 to Fri May 21, 2027
 *     live           since Tue Jun 1, its 7th version, a monthly retrain, kind
 *                    'monthly', '20270601_<name>': trained on 4,612 days from
 *                    Jan 2, 2008, and stopped on 250, May 4, 2026 to Fri Apr
 *                    30, 2027, its `held_out` days, on which its loss was
 *                    0.6874 against its no-floods copy's 0.6921 (the GNN's
 *                    0.6866 against 0.6918), with the reason 'monthly_refit'
 *     attempts       7 of 7 went live
 *     score          the MLP's 0.675 against always up's 0.65, over both
 *                    picks; the GNN's 0.75 against 0.35, over Valero
 *
 * Without, as on the morning of Tue Dec 22, 2026: none scored; live since Dec
 * 21, its first version, kind 'first', trained on 4,502 days and stopped on 250
 * to Thu Nov 19, 2026, 0.6871 against 0.6903 (the GNN's 0.6862 against
 * 0.6907), with the reason 'monthly_refit'; 1 of 1 attempts; and `acc_up` null. See
 * refinerModelOf for what the worker makes of it.
 *
 * With `format` 17, its scores and its hold's give its loss, averaged over its
 * newest 20 scored nights, and its up/down AUC, its newest night's, already
 * pooled over them, before its acc_up, each beside its no-floods copy's -- see
 * refinerSetsOf. With `results`, the MLP's loss 0.6577 against 0.6784, and its
 * AUC 0.5357 against 0.4313; the GNN's 0.6463 against 0.6799, and 0.7253
 * against 0.5055. Its `held_out` gives the loss of the version it replaced,
 * `replaced_loss`, the MLP's 0.6862 and the GNN's 0.6869, and its AUCs there,
 * `auc_up` and `baseline_auc_up`, the MLP's 0.5437 against 0.5262 -- see
 * REFINERS. Without `results`, each of them null.
 */
export function refinerEntry(name = REFINER_MODELS[0], { results = true, format = 16 } = {}) {
    const months = results ? REFINER_MONTHS.length : 1;
    const scored = refinerScored(results);
    const [score, baseline] = refinerScores(name, results, format);
    const listed = (set) => ({ loss: null, auc_up: null, auc_beats: null, ...set });

    return {
        name: name,
        task: REFINER_TASK.id,
        type: REFINERS[name].type,
        category: 'finance',
        description: REFINERS[name].description,
        started: REFINERS_FIRST,
        retired: null,
        scored_days: scored,
        down: null,
        behind: [],
        live: refinerLive(name, months, format),
        attempts: { total: months, went_live: months },
        score: listed(score),
        baseline: listed(baseline),
        holds: { '20d': { days: scored, score: { ...score }, baseline: { ...baseline } } },
    };
}

/**
 * a format 16 listing as the api answers it, before the worker reads it
 * (#376): format14ListingOf's models -- the weather model's entry as the api
 * gives it, and the others as the worker hands them, which it reads back
 * unchanged -- and both refiner models' entries, refinerEntry's with
 * `results`. Its types are MODEL_TYPES', then MLP_TYPE; its tasks are in the
 * listing's order, by id, refiner moves between Option picks and the weather
 * task, which format 16 names "Alert counts".
 */
export function format16ListingReport({ results = true } = {}) {
    const fourteen = format14ListingOf();

    return {
        format_version: 16,
        average_days: 20,
        types: MODEL_TYPES.concat([MLP_TYPE]).map((type) => ({ ...type })),
        categories: MODEL_CATEGORIES.map((category) => ({ ...category })),
        tasks: fourteen.tasks
            .map((task) => (task.id === WEATHER_TASK.id ? { ...task, name: 'Alert counts' } : task))
            .concat([{ ...REFINER_TASK, scores: REFINER_TASK.scores.slice() }])
            .sort((a, b) => (a.id < b.id ? -1 : 1)),
        models: fourteen.models
            .map(({ average_days, ...model }) => (model.task === WEATHER_TASK.id ? weatherEntry() : model))
            .concat(REFINER_MODELS.map((name) => refinerEntry(name, { results: results }))),
    };
}

/**
 * a refiner model as format 16's listing holds it, after the worker (#376): the
 * real worker's reading of refinerEntry's, mlp-refinery-floods' by default,
 * with `results` or without. It carries the listing's `average_days`, 20, and
 * its live version's validation days, `live.held_out`, but not its name,
 * which the listing gives as `live.version`. `overrides` take the place of any
 * field. With `format` 17, format 17's listing's, its task naming loss and
 * auc_up before acc_up: its scores and its hold's with its loss and its
 * up/down AUC, and its `held_out` with the loss of the version it replaced --
 * see refinerEntry. The worker passes over held_out's AUCs.
 */
export function refinerModelOf(name = REFINER_MODELS[0], { results = true, format = 16, ...overrides } = {}) {
    const read = workerAnswer({
        kind: 'list',
        report: {
            format_version: format,
            average_days: 20,
            types: MODEL_TYPES.concat([MLP_TYPE]),
            categories: MODEL_CATEGORIES,
            tasks: [format < 17 ? REFINER_TASK : { ...REFINER_TASK, scores: REFINER_SCORES_17.slice() }],
            models: [refinerEntry(name, { results: results, format: format })],
        },
    });

    return { ...read.models[0], ...overrides };
}

/**
 * a format 16 listing as the worker hands it (#376), the real worker's reading
 * of format16ListingReport's, with `results` or without: format14ListingOf's
 * models, and both refiner models as refinerModelOf gives them. Format 16 adds
 * the task of refiner moves, its two models and the type 'mlp', and renames the
 * weather task "Alert counts".
 */
export function format16ListingOf({ results = true } = {}) {
    const read = workerAnswer({ kind: 'list', report: format16ListingReport({ results: results }) });

    return {
        tasks: read.tasks,
        models: read.models,
        average_days: read.average_days,
        format_version: read.format_version,
        types: read.types,
        categories: read.categories,
    };
}

//
// one pick's figures over a model's scored `nights`, as its summary's
// `averages.picks` gives them (#376): how many nights; how often it was called
// right and went up; how many nights the floods pushed the call toward up, and
// how often it went up on them; the same for the other nights; and how many
// separate 20-day windows the nights make. Each share to 3 places, or null
// where it is of no night
//
function refinerPickFigures(nights, pick) {
    const calls = nights.map((night) => night.picks.find((each) => each.pick.id === pick.id));
    const leaned = calls.filter((each) => each.leaned_up);
    const other = calls.filter((each) => !each.leaned_up);
    const shareOf = (some, field) => (some.length ? Number((some.filter((each) => each[field]).length / some.length).toFixed(3)) : null);

    return {
        name: pick.name,
        nights: calls.length,
        right: shareOf(calls, 'right'),
        always_up: shareOf(calls, 'went_up'),
        leaned_up_nights: leaned.length,
        rose_leaned_up: shareOf(leaned, 'went_up'),
        other_nights: other.length,
        rose_other: shareOf(other, 'went_up'),
        windows: Math.floor(calls.length / REFINER_AVERAGE),
    };
}

/**
 * a refiner model's summary as the api answers it, before the worker reads it
 * (#376), mlp-refinery-floods' by default: the listing's fields, refinerEntry's
 * with `results`, and its picks, `picks` -- Valero, 'VLO', and five refiners,
 * 'refiners5', the GNN's Valero alone; its `status`, 'new' until 20 scored
 * nights and 'live' from then; `average_days`, 20; and its averages:
 *
 *     days, 20d_days     how many scored nights they take in, up to 20
 *     model, baseline    `acc_up`, the listing's score and always up's
 *     picks              each pick's figures over every scored night, by id --
 *                        see refinerPickFigures. The MLP's Valero: 105 nights,
 *                        0.571 right, against 0.543 for always up, 39 nights
 *                        the floods pushed the call toward up, 0.667 of them
 *                        up, and 66 others, 0.47 up; 5 windows. Its five
 *                        refiners: 0.552 against 0.562; 36 at 0.639, and 69 at
 *                        0.522. The GNN's Valero: 0.59 against 0.543; 32 at
 *                        0.688, and 73 at 0.479
 *
 * Its trend has an entry for each of its newest 60 scored nights, oldest
 * first, Fri Feb 26 to May 21, 2027: its `day`, and the model's and always
 * up's 20-night averages up to it, `score` and `baseline`, each { acc_up }.
 * Without `results`: 'new', no night in its averages, each share null, and no
 * trend.
 *
 * With `format` 17, its averages' `model` and `baseline`, and each trend
 * entry's `score` and `baseline`, are { loss, auc_up, acc_up }: its loss
 * averaged over the 20 nights up to it, and its up/down AUC that night's own,
 * already pooled over them, beside its no-floods copy's -- see refinerSetsOf.
 * Its averages are the listing's scores, refinerEntry's with `format` 17.
 * Without `results`, each null.
 */
export function refinerSummaryReport(name = REFINER_MODELS[0], { results = true, format = 16 } = {}) {
    const nights = refinerNights(name, refinerScored(results));
    const sets = refinerSetsOf(nights, format);
    const [score, baseline] = refinerScores(name, results, format);
    const figures = {};

    REFINER_PICKS[name].forEach((pick) => {
        figures[pick.id] = refinerPickFigures(nights, pick);
    });

    return {
        ...refinerEntry(name, { results: results, format: format }),
        picks: REFINER_PICKS[name].map((pick) => ({ id: pick.id, name: pick.name })),
        status: nights.length < REFINER_AVERAGE ? 'new' : 'live',
        average_days: REFINER_AVERAGE,
        averages: {
            days: Math.min(nights.length, REFINER_AVERAGE),
            '20d_days': Math.min(nights.length, REFINER_AVERAGE),
            model: score,
            baseline: baseline,
            picks: figures,
        },
        trend: nights.map((night, at) => ({
            day: night.day,
            score: sets[at].score,
            baseline: sets[at].baseline,
        })).slice(-REFINER_TREND),
    };
}

/**
 * a refiner model's summary (#376), as the page gets it: the real worker's
 * reading of refinerSummaryReport's, from the same `name`, `results` and
 * `format`.
 */
export function refinerSummaryOf(name = REFINER_MODELS[0], { results = true, format = 16 } = {}) {
    return workerAnswer({ kind: 'summary', report: refinerSummaryReport(name, { results: results, format: format }), name: name }).summary;
}

//
// a refiner model's history's columns (#376), as the issue gives them
//
const REFINER_HISTORY_COLUMNS = [
    'day', 'kind', 'went_live', 'reason', 'attempt', 'fitting_days', 'stopping_days', 'started',
    'training_seconds', 'total_seconds', 'attempt_loss', 'baseline_loss',
];

//
// and from format 17, the live version's loss on the attempt's validation
// days after the attempt's, and the attempt's up/down AUC and its copy's there
// after the rest
//
const REFINER_HISTORY_COLUMNS_17 = REFINER_HISTORY_COLUMNS.slice(0, -1)
    .concat(['live_loss', 'baseline_loss', 'attempt_auc_up', 'baseline_auc_up']);

//
// a refiner model's first `months` monthly attempts as its history's csv cells
// (#376) -- see refinerHistoryOf. Format 17's are empty where REFINERS gives
// none
//
function refinerHistoryCells(name, months) {
    const model = REFINERS[name];

    return REFINER_MONTHS.slice(0, months).map(([day, training], at) => ({
        day: day,
        kind: 'monthly',
        went_live: 'true',
        reason: 'monthly_refit',
        attempt: attemptName(day, name),
        fitting_days: String(training),
        stopping_days: String(REFINER_STOPPING),
        started: `${dayAfter(day)}T${model.clock}+00:00`,
        training_seconds: (model.seconds[at] - model.overhead).toFixed(1),
        total_seconds: model.seconds[at].toFixed(1),
        attempt_loss: textIn(model.losses[at][0]),
        baseline_loss: textIn(model.losses[at][1]),
        live_loss: textIn(model.replaced[at]),
        attempt_auc_up: textIn(model.aucs[at] && model.aucs[at][0]),
        baseline_auc_up: textIn(model.aucs[at] && model.aucs[at][1]),
    }));
}

/**
 * a refiner model's history (#376), as the page gets it: the real worker's
 * reading of the api's csv, mlp-refinery-floods' by default. A row for each of
 * its first `months` monthly attempts, at most 7, oldest first: Mon Dec 21,
 * 2026, its first, then the first trading day of each month, Jan 4, Feb 1, Mar
 * 1, Apr 1, May 3 and Tue Jun 1, 2027. Each is kind 'monthly' and went live,
 * the reason 'monthly_refit', the first's too, as the trainer writes them, and is
 * named for its night, '20270601_mlp-refinery-floods'. Each ran early the next
 * morning -- the MLP's at 05:41:12 UTC, the GNN's at 05:45:37 -- so each is
 * named for that morning, its `tested`: Jun 1's ran on Wed Jun 2.
 *
 * Each counts its days rather than listing them: `fitting_days`, the days it
 * trained on, 4,502 for Dec 21's up to 4,612 for Jun 1's, and `stopping_days`,
 * its 250 validation days. Each was built in its `total_seconds`, the MLP's Jun
 * 1 in 249, 4 min 09 s, and the GNN's in 697, 11 min 37 s, and scored on its
 * validation days beside its no-floods copy: `attempt_loss` and
 * `baseline_loss`, the MLP's Jun 1 0.6874 against 0.6921 -- see REFINERS.
 *
 * With `format` 17, each also gives the loss there of the live version it
 * would replace, `live_loss`, after `attempt_loss`, and at the end its up/down
 * AUC beside its copy's, `attempt_auc_up` and `baseline_auc_up`, which the
 * worker reads as `live.loss`, `attempt.auc_up` and `baseline.auc_up`: the
 * MLP's Jun 1 0.6862, and 0.5437 against 0.5262. Dec 21's, the first, are
 * empty, so null.
 */
export function refinerHistoryOf(name = REFINER_MODELS[0], months = REFINER_MONTHS.length, { format = 16 } = {}) {
    return workerAnswer({ kind: 'history', report: refinerHistoryCsv(name, months, { format: format }), name: name }).rows;
}

/**
 * the csv a refiner model's history is read from (#376): refinerHistoryOf's, as
 * the api answers it, from the same arguments. Jun 1's line reads
 * `2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6921`,
 * and with `format` 17
 * `2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6862,0.6921,0.5437,0.5262`.
 */
export function refinerHistoryCsv(name = REFINER_MODELS[0], months = REFINER_MONTHS.length, { format = 16 } = {}) {
    return csvOf(format < 17 ? REFINER_HISTORY_COLUMNS : REFINER_HISTORY_COLUMNS_17, refinerHistoryCells(name, months));
}

//
// a refiner model's track record's columns (#376), as the issue gives them:
// the night, the version that made its calls, how many picks have a result,
// the share called right and the share that went up, and each pick's own,
// Valero's and then the five refiners', which the GNN leaves empty
//
const REFINER_PICK_COLUMNS = ['chance', 'chance_none', 'return', 'went_up', 'right', 'leaned_up'];
const REFINER_TRACK_COLUMNS = ['day', 'version', 'picks', 'acc_up', 'baseline_acc_up']
    .concat(['VLO', 'refiners5'].flatMap((id) => REFINER_PICK_COLUMNS.map((column) => `${id}_${column}`)));

//
// and from format 17, with its loss and its up/down AUC before its share
// called right, and the baseline's alike, as the task names its scores
//
const REFINER_TRACK_COLUMNS_17 = ['day', 'version', 'picks']
    .concat(REFINER_SCORES_17, REFINER_SCORES_17.map((score) => `baseline_${score}`), REFINER_TRACK_COLUMNS.slice(5));

//
// a refiner model's first `count` nights as its track record's csv cells
// (#376) -- see refinerTrackOf. Format 17's scores are written as the trainer
// writes a number, 1 as '1.0' -- see refinerRows17 -- and an AUC a night
// doesn't have as an empty cell
//
function refinerTrackCells(name, count, format = 16) {
    const scores = format < 17 ? [] : refinerRows17(refinerNights(name, count));

    return nightsFrom(REFINERS_FIRST, count).map((day, at) => {
        const night = refinerNight(name, at, day);
        const shareOf = (field) => floatIn(night.picks.filter((each) => each[field]).length / night.picks.length);
        const flag = (value) => (value ? '1' : '0');
        const cells = {};

        REFINER_TRACK_COLUMNS.forEach((column) => {
            cells[column] = '';
        });

        Object.assign(cells, {
            day: day,
            version: night.version,
            picks: String(night.picks.length),
            acc_up: shareOf('right'),
            baseline_acc_up: shareOf('went_up'),
        });

        night.picks.forEach((each) => {
            const id = each.pick.id;

            cells[`${id}_chance`] = textIn(each.chance);
            cells[`${id}_chance_none`] = textIn(each.chance_none);
            cells[`${id}_return`] = textIn(each.return);
            cells[`${id}_went_up`] = flag(each.went_up);
            cells[`${id}_right`] = flag(each.right);
            cells[`${id}_leaned_up`] = flag(each.leaned_up);
        });

        if (scores.length) {
            ['loss', 'auc_up', 'baseline_loss', 'baseline_auc_up'].forEach((column) => {
                cells[column] = scores[at][column] === null ? '' : floatIn(scores[at][column]);
            });
        }

        return cells;
    });
}

/**
 * a refiner model's track record (#376), as the page gets it: the real worker's
 * reading of the api's csv, mlp-refinery-floods' by default, its averages over
 * the listing's 20 rows. A row for each of `nights` scored nights from Mon Dec
 * 21, 2026, by default the 105 to Fri May 21, 2027, each written on its sell
 * day, 21 trading days later: Dec 21's on Fri Jan 22, and May 21's on Wed Jun
 * 23. Each names the version that made its calls, the newest monthly attempt
 * made on or before it: May 21's '20270503_mlp-refinery-floods'.
 *
 * Its `acc_up` is the share of its picks called right that night, and its
 * `baseline_acc_up` the share that went up, so the MLP's are 0, 0.5 or 1 and
 * the GNN's 0 or 1. Each pick's columns -- `<pick>_chance`, `_chance_none`,
 * `_return`, `_went_up`, `_right` and `_leaned_up` -- follow REFINER_PICKS'
 * calls: a chance over 0.5 where it called up, and above its no-floods copy's
 * where the floods pushed the call toward up. The GNN's refiners5 columns are
 * empty. May 21's line is the issue's:
 * `2027-05-21,20270503_mlp-refinery-floods,2,0.5,0.5,0.5612,0.5655,-0.0183,0,0,0,0.5288,0.5301,0.0214,1,1,0`.
 * Its newest row averages the MLP's 0.675 against always up's 0.65, and the
 * GNN's 0.75 against 0.35. After 105 nights, the calls go round again.
 *
 * With `format` 17, under format 17's columns -- `loss`, `auc_up` and `acc_up`,
 * then the baseline's, then each pick's, as before -- each row gives its log
 * loss, the mean of -ln of each pick's chance of the move it made, and its
 * up/down AUC, pooled over the picks of that night and the 19 before it, or
 * empty where those nights have no pick that went up or none that went down:
 * the GNN's first 5 nights, when Valero went down each time, and the 12 from
 * Tue Mar 16 to Thu Apr 1, 2027, when it had gone up on each of the 20 nights
 * to them. Its baseline's are the same from each pick's no-floods chance.
 * Each to 4 places -- see refinerRows17. The worker averages the loss over 20
 * rows, as acc_up, and takes each row's AUC as its own average: on May 21 the
 * MLP's loss averages 0.6577 against 0.6784, and its AUC is 0.5357 against
 * 0.4313.
 */
export function refinerTrackOf(name = REFINER_MODELS[0], nights = REFINER_SCORED, { format = 16 } = {}) {
    return workerAnswer({
        kind: 'track-record',
        report: refinerTrackCsv(name, nights, { format: format }),
        name: name,
        average_days: REFINER_AVERAGE,
    }).rows;
}

/**
 * the csv a refiner model's track record is read from (#376): refinerTrackOf's,
 * from the same arguments, as the api answers it -- with no nights, its header
 * alone.
 */
export function refinerTrackCsv(name = REFINER_MODELS[0], nights = REFINER_SCORED, { format = 16 } = {}) {
    return csvOf(format < 17 ? REFINER_TRACK_COLUMNS : REFINER_TRACK_COLUMNS_17, refinerTrackCells(name, nights, format));
}

//
// a refiner model's signed-in calls' columns (#376), as the issue gives them
//
const CALL_PICKS_COLUMNS = [
    'day', 'pick', 'name', 'buy_on', 'sell_on', 'chance', 'chance_none', 'call', 'lean', 'return', 'went_up', 'right',
];

//
// a refiner model's newest calls as their csv's cells (#376) -- see
// callPicksOf. Each chance is written to 4 places and each return to 6, as the
// trainer writes them, 0.493 as '0.4930'
//
function callPickCells(name, results) {
    const scored = refinerScored(results);
    const made = results ? REFINER_SCORED + REFINER_RESULT : 1;

    return nightsFrom(REFINERS_FIRST, made)
        .map((day, at) => [refinerNight(name, at, day), at < scored])
        .slice(-REFINER_CALL_NIGHTS)
        .reverse()
        .flatMap(([night, isIn]) => {
            return night.picks.map((each) => ({
                day: night.day,
                pick: each.pick.id,
                name: each.pick.name,
                buy_on: night.buy_on,
                sell_on: night.sell_on,
                chance: each.chance.toFixed(4),
                chance_none: each.chance_none.toFixed(4),
                call: each.chance > 0.5 ? 'up' : 'down',
                lean: each.leaned_up ? 'up' : 'down',
                return: isIn ? each.return.toFixed(6) : '',
                went_up: isIn ? String(each.went_up) : '',
                right: isIn ? String(each.right) : '',
            }));
        });
}

/**
 * a refiner model's calls for signed-in readers (#376), as the page gets them:
 * the real worker's reading of the api's csv, mlp-refinery-floods' by default.
 * With `results`, its newest 60 nights, Tue Mar 30 to Wed Jun 23, 2027, the
 * newest first, each night's Valero before its five refiners -- the GNN's
 * Valero alone -- each bought on the trading day after its night and sold 20
 * trading days after that: Jun 23's on Thu Jun 24 and Fri Jul 23. Jun 23's are
 * the issue's: the MLP calls Valero up, 0.6123 against its no-floods copy's
 * 0.5601, so the floods pushed it toward up, and the five refiners down, 0.4712
 * against 0.493, toward down; the GNN calls Valero up, 0.5817 against 0.5402.
 * The oldest 39 nights, to May 21, are scored, each with its return, whether
 * it went up and whether the call was right, as its track record has them; the
 * newest 21 aren't, so those are null.
 *
 * Without `results`, as on the morning of Tue Dec 22, 2026: Mon Dec 21's calls
 * alone, bought on Tue Dec 22 and sold on Fri Jan 22, none scored: the MLP's
 * Valero up, 0.5904 against 0.5387, and its five refiners up, 0.5216 against
 * 0.5298; the GNN's Valero up, 0.5731 against 0.5862.
 */
export function callPicksOf(name = REFINER_MODELS[0], { results = true } = {}) {
    return workerAnswer({ kind: 'call-picks', report: callPicksCsv(name, { results: results }), name: name }).rows;
}

/**
 * the csv a refiner model's calls are read from (#376): callPicksOf's rows as
 * the api answers them, from the same arguments. Jun 23's lines read
 * `2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,` and
 * `2027-06-23,refiners5,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,`.
 */
export function callPicksCsv(name = REFINER_MODELS[0], { results = true } = {}) {
    return csvOf(CALL_PICKS_COLUMNS, callPickCells(name, results));
}

/**
 * the task of chip equipment moves as format 20's listing names it (#393): each
 * night, whether to buy four makers of chip equipment, on two scores of its own
 * and two holds, 3 and 5 trading days, or from format 21 three, with 20 (#395) --
 * see CHIP_TASK_21. Its description, and its model's, are written as the trainer
 * writes them. The listing sorts its tasks by id, so it comes first -- see
 * format20ListingReport.
 *
 * Its one model's reports are the real worker's reading of the api's, as the
 * refiner models' are, by two choices. The first is the moment, by `nights`, how
 * many nights have a 3-day result, 87 by default:
 *
 *     nights   today               3-day results       5-day results       20-day results
 *     0        Tue Dec 29, 2026    none                none                none
 *     2        Wed Jan 6, 2027     Dec 28 and Dec 29   none                none
 *     12       Thu Jan 21, 2027    Dec 28 to Jan 13    10, to Jan 11       none
 *     18       Fri Jan 29, 2027    Dec 28 to Jan 22    16, to Jan 20       1, Dec 28
 *     27       Thu Feb 11, 2027    Dec 28 to Feb 4     25, to Feb 2        10, to Jan 11
 *     87       Sat May 8, 2027     Dec 28 to May 3     85, to Apr 29       70, to Apr 8
 *
 * Each is the morning after a night's run, and all are one story, so a night's
 * call and its results are the same at each. Nights, buy days and sell days are
 * counted on the market's calendar. The first buy call is Jan 27's, so with 27
 * the 3-day hold has buy calls with a result and the 20-day hold has none, and
 * with 87 it has 14.
 *
 * The second is the `format` of the listing the reports come with, 20 by default,
 * which has no 20-day hold, or 21, which has it, and beside it what one call option
 * on each of the four made (#395). With 21, `options: false` leaves the call
 * options out of a report, and its 20-day hold in.
 */
export const CHIP_TASK = {
    id: 'chip-moves',
    name: 'Chip equipment moves',
    description: 'When to buy four makers of chip equipment, Applied Materials, KLA, Lam Research and Teradyne: at the 9:40 AM ask on the next trading day, to sell at the 3:40 PM bid 3 or 5 trading days later. Called every night, and scored on each hold once its sell day’s prices are in.',
    scores: ['call_gain', 'call_wins'],
};

/**
 * the task as format 21's listing names it (#395): CHIP_TASK, but for its
 * description, which names its three holds.
 */
export const CHIP_TASK_21 = {
    ...CHIP_TASK,
    description: CHIP_TASK.description.replace('3 or 5 trading days', '3, 5 or 20 trading days'),
};

/**
 * the one model of chip equipment moves (#393), a formula, which never trains.
 */
export const CHIP_MODEL = 'formula-chip-equipment';

//
// its first night, Mon Dec 28, 2026 (#393); how many scored nights a model
// needs before it is no longer New, as the listing says; how many of the newest
// scored nights its summary's trend has; and how many of the newest nights its
// signed-in calls hold
//
const CHIPS_FIRST = '2026-12-28';
const CHIP_AVERAGE = 20;
const CHIP_TREND = 60;
const CHIP_CALL_NIGHTS = 60;

//
// the four stocks it says whether to buy (#393), in the order of their tickers,
// as its reports' columns and its summary's picks have them
//
const CHIP_STOCKS = [
    { id: 'AMAT', name: 'Applied Materials' },
    { id: 'KLAC', name: 'KLA' },
    { id: 'LRCX', name: 'Lam Research' },
    { id: 'TER', name: 'Teradyne' },
];

//
// its holds (#393), by the names its reports give them, 3 trading days first, and
// how many trading days after a night each one's sell day is: the four are bought
// on the next trading day, and sold 3, 5 or 20 after that. The 20-day hold is in
// the reports of format 21 alone (#395), and is the one hold with call options'
// results beside the shares'
//
const CHIP_SOLD = { '3d': 4, '5d': 6, '20d': 21 };
const CHIP_LONG = '20d';

//
// the holds the reports of a listing's `format` have (#395), 3 days first
//
function chipHoldsIn(format) {
    return Object.keys(CHIP_SOLD).filter((hold) => hold !== CHIP_LONG || format >= 21);
}

//
// its 91 nights, Mon Dec 28, 2026 to Fri May 7, 2027 (#393), each [the night,
// its call, what each of CHIP_STOCKS made over the 3-day hold, over the 5-day
// hold, and over the 20-day hold, and what one call option on each made over the
// 20-day hold (#395)]. The call is 'buy', or null for no buy call. Each gain is a
// share, 0.0082 for +0.82%, an option's a share of what it cost. A hold's are null
// where the sell day is after May 7, as it is for the newest 4 nights on the 3-day
// hold, the newest 6 on the 5-day hold and the newest 21 on the 20-day hold, and
// an option's alone where its stock has none that night -- see CHIP_CONTRACTS.
//
// They are made up, but for the gains the issues give, and were worked out
// together, from one made-up set of daily moves, so that all of this holds at
// once:
//
//     3 days    87 nights average 0.0050, 54 of them gains, and the 18 with a
//               buy call 0.0098, 12 of them gains. The 85 to Apr 29 average
//               0.0055, 54 of them gains, so Apr 30 and May 3 are both losses.
//               KLA averages 0.0139 on the buy calls and 0.0036 on every night
//     5 days    85 nights average 0.0073, 48 of them gains, and the same 18 with
//               a buy call 0.0135, 11 of them gains. KLA averages 0.0223 on the
//               buy calls and 0.0047 on every night
//     20 days   70 nights average 0.0142, 47 of them gains, and the 14 with a buy
//               call 0.0331, 11 of them gains. KLA averages 0.0436 on the buy
//               calls and 0.0156 on every night
//     options   the same 70 nights average 0.0387, 39 of them gains, and the same
//               14 with a buy call 0.1214, 11 of them gains. KLA's average 0.1629
//               on the buy calls and 0.0418 on every night
//
// The 18 make 5 separate trades on 3 and on 5 days, and the 14 make 2 on 20. A
// 19th buy call, May 7's, isn't in yet on any hold
//
const CHIP_NIGHTS = [
    ['2026-12-28', null, [-0.0185, -0.0002, 0.0033, -0.0122], [0.0164, 0.026, 0.0541, -0.0047], [0.1086, -0.06, 0.0672, 0.0709], [0.5538, -0.3709, 0.3133, 0.3473]],
    ['2026-12-29', null, [0.0055, 0.0234, 0.042, -0.0189], [0.0129, 0.0017, 0.0542, -0.0041], [0.1281, -0.0675, 0.0939, 0.0682], [0.6514, -0.3793, 0.4771, 0.3179]],
    ['2026-12-30', null, [0.0472, 0.0518, 0.0798, 0.0443], [0.0495, 0.0321, 0.0547, 0.0492], [0.1206, -0.06, 0.0896, 0.0994], [0.6182, -0.3597, 0.4503, 0.5142]],
    ['2026-12-31', null, [0.0173, 0.0078, 0.0527, 0.0121], [0.0612, 0.0016, 0.0413, 0.0176], [0.131, -0.0473, 0.1149, 0.0704], [0.5786, -0.2613, 0.5205, 0.2836]],
    ['2027-01-04', null, [0.0357, -0.0056, 0.0082, 0.0178], [0.0586, -0.0091, 0.024, 0.0181], [0.1008, -0.091, 0.0499, 0.0533], [0.4327, -0.4476, 0.1925, 0.2354]],
    ['2027-01-05', null, [0.0342, -0.0369, -0.0168, 0.0142], [0.0841, -0.0055, 0.0263, 0.0412], [0.1296, -0.0577, 0.0928, 0.0891], [0.6017, -0.2615, 0.4095, 0.3911]],
    ['2027-01-06', null, [0.0265, -0.019, 0.0033, 0.0013], [0.0357, -0.056, -0.0134, -0.0005], [0.0948, -0.0633, 0.0946, 0.07], [0.4167, -0.3075, 0.4206, 0.3276]],
    ['2027-01-07', null, [0.0828, 0.0166, 0.0296, 0.0143], [0.0426, -0.0562, -0.0131, -0.0115], [0.1096, -0.041, 0.1118, 0.085], [0.5039, -0.2482, 0.5098, 0.3922]],
    ['2027-01-08', null, [0.0341, -0.0335, 0.0013, 0.0047], [0.0375, -0.0657, -0.0137, 0.0088], [0.0909, -0.0046, 0.1247, 0.1191], [0.4077, -0.0475, 0.5975, 0.5701]],
    ['2027-01-11', null, [0.0025, -0.0508, -0.0126, -0.0041], [0.0085, -0.077, -0.0383, -0.0046], [0.0485, -0.0228, 0.1199, 0.084], [0.1804, -0.1605, 0.5808, 0.4006]],
    ['2027-01-12', null, [0.007, -0.0726, -0.0291, -0.0043], [0.0403, -0.0717, -0.0058, 0.0332], [0.0132, -0.0319, 0.0757, 0.0746], [0.0084, -0.2081, 0.314, 0.3326]],
    ['2027-01-13', null, [-0.0278, -0.0753, -0.0494, -0.0223], [0.0151, -0.073, 0.0002, 0.0184], [-0.0206, -0.0252, 0.0553, 0.0536], [-0.1312, -0.2086, 0.2217, 0.2475]],
    ['2027-01-14', null, [0.0385, -0.0205, 0.0099, 0.0513], [0.0447, -0.017, 0.0098, 0.0654], [-0.0106, -0.0029, 0.0569, 0.0674], [-0.0989, -0.0459, 0.2291, 0.3206]],
    ['2027-01-15', null, [0.0348, -0.0193, 0.0221, 0.0321], [0.0328, 0.0064, 0.0291, 0.056], [-0.0423, -0.0453, 0.0472, 0.0454], [-0.2606, -0.2634, 0.1828, 0.1761]],
    ['2027-01-19', null, [0.0307, -0.0028, 0.0101, 0.0481], [0.0062, -0.0218, 0.0282, 0.0492], [-0.0551, -0.0316, 0.0488, 0.0525], [-0.3693, -0.207, 0.2048, 0.2336]],
    ['2027-01-20', null, [0.027, 0.0314, 0.0457, 0.0547], [0.0445, 0.0199, 0.0806, 0.0816], [-0.0568, -0.0185, 0.0833, 0.0716], [-0.3371, -0.1318, 0.3892, 0.3357]],
    ['2027-01-21', null, [-0.031, -0.0129, 0.0099, 0.0077], [0.0002, -0.0043, 0.0405, 0.0284], [-0.0812, -0.0223, 0.0515, 0.0551], [-0.4269, -0.1809, 0.2118, 0.2524]],
    ['2027-01-22', null, [0.0287, 0.0129, 0.0551, 0.0449], [0.0094, -0.0118, 0.0511, 0.0219], [-0.0615, -0.0174, 0.0416, 0.0624], [-0.3344, -0.1498, 0.1629, 0.2746]],
    ['2027-01-25', null, [0.0241, -0.0051, 0.0627, 0.0282], [0.0223, 0.0103, 0.0843, 0.0138], [-0.0488, -0.0153, 0.0312, 0.0623], [-0.303, -0.1584, 0.1054, 0.2908]],
    ['2027-01-26', null, [0.0098, -0.0197, 0.0394, 0.0151], [0.0052, -0.0162, 0.0484, 0.0032], [-0.0305, 0.0105, 0.0029, 0.0752], [-0.1908, -0.0129, -0.0437, 0.3702]],
    ['2027-01-27', 'buy', [0.0146, 0.0122, 0.048, 0.0017], [0.0398, 0.0412, 0.0883, 0.0224], [0.0211, 0.0215, 0.0444, 0.1088], [0.0482, 0.0217, 0.1836, 0.5637]],
    ['2027-01-28', 'buy', [-0.0119, -0.0082, 0.0196, -0.0266], [0.0134, 0.0324, 0.0842, 0.0052], [0.0111, 0.0391, 0.0363, 0.0907], [0.0111, 0.0721, 0.1355, 0.3788]],
    ['2027-01-29', 'buy', [0.0255, 0.0475, 0.0623, 0.0145], [0.0085, 0.0428, 0.0771, 0.0375], [0.0224, 0.0633, 0.0225, 0.1137], [0.0492, 0.2063, 0.0594, 0.4903]],
    ['2027-02-01', 'buy', [0.0161, 0.0275, 0.058, 0.0189], [0.0141, 0.0665, 0.0706, 0.0594], [0.0183, 0.0387, 0.0014, 0.0981], [0.0182, 0.0994, -0.0277, 0.4177]],
    ['2027-02-02', null, [0.0073, 0.0237, 0.0543, 0.045], [-0.0099, 0.0373, 0.0612, 0.0363], [-0.0296, 0.0229, -0.0472, 0.0398], [-0.1859, 0.0727, -0.2641, 0.1507]],
    ['2027-02-03', null, [0.0059, 0.0524, 0.0422, 0.0539], [-0.0373, 0.0311, 0.0134, 0.0259], [-0.0444, 0.0251, -0.0583, 0.0295], [-0.2433, 0.0674, -0.3151, 0.1119]],
    ['2027-02-04', null, [-0.0339, 0.0045, 0.0238, 0.0103], [-0.0637, 0.0002, -0.023, 0.0002], [-0.0467, 0.0276, -0.0692, 0.0322], [-0.2471, 0.0898, -0.3715, 0.1297]],
    ['2027-02-05', null, [-0.0443, 0.0252, -0.0086, 0.0118], [-0.0651, 0.0008, -0.0408, -0.0122], [-0.0217, 0.0711, -0.0688, 0.0578], [-0.1402, 0.3149, -0.3303, null]],
    ['2027-02-08', null, [-0.0464, 0.0037, -0.042, -0.0254], [-0.0853, -0.0709, -0.0696, -0.0457], [0.0156, 0.0878, -0.0441, 0.0533], [0.0195, 0.4046, -0.2661, 0.2463]],
    ['2027-02-09', null, [-0.0617, -0.0361, -0.057, -0.0424], [-0.0917, -0.0773, -0.0643, -0.0399], [-0.0047, 0.0623, -0.0601, 0.0297], [-0.0605, 0.2827, -0.342, 0.0987]],
    ['2027-02-10', null, [-0.0646, -0.0747, -0.0663, -0.0194], [-0.0735, -0.0717, -0.05, 0.006], [0.0017, 0.0692, -0.0649, 0.0382], [-0.0133, 0.3078, -0.3475, null]],
    ['2027-02-11', null, [-0.0469, -0.0691, -0.0363, -0.0261], [-0.0376, -0.0685, -0.0164, 0.0164], [0.035, 0.0607, -0.0353, 0.0274], [0.1153, 0.2826, -0.2413, 0.0916]],
    ['2027-02-12', null, [-0.038, -0.062, 0.0044, 0.0172], [-0.0281, -0.0545, -0.0102, 0.044], [0.0389, 0.0541, -0.0374, 0.0358], [0.1673, 0.2394, -0.237, 0.1628]],
    ['2027-02-16', 'buy', [-0.0167, -0.0282, 0.0017, 0.03], [-0.0058, -0.0205, -0.0378, 0.0372], [0.0575, 0.0699, -0.0011, 0.0437], [0.2344, 0.2905, -0.0912, 0.1502]],
    ['2027-02-17', 'buy', [-0.0071, 0.0068, -0.0102, 0.0368], [0.0252, 0.0437, -0.0356, 0.0562], [0.0193, 0.0805, 0.0071, 0.0232], [0.0339, 0.3518, -0.0284, 0.0354]],
    ['2027-02-18', 'buy', [0.0267, 0.0172, -0.0177, 0.0474], [0.0741, 0.0498, -0.0222, 0.0589], [0.0648, 0.1101, 0.0359, 0.0628], [0.2811, 0.5212, 0.1328, 0.2567]],
    ['2027-02-19', 'buy', [0.0478, 0.0529, -0.0434, 0.0409], [0.0749, 0.0706, -0.0351, 0.0413], [0.0803, 0.1202, 0.0217, 0.0642], [0.3713, 0.5968, 0.0485, 0.2672]],
    ['2027-02-22', null, [0.0657, 0.0472, -0.0226, 0.031], [0.0819, 0.0837, -0.0202, 0.0439], [0.0149, 0.0701, -0.0184, 0.0004], [0.0307, 0.3421, -0.1441, -0.0615]],
    ['2027-02-23', null, [0.0754, 0.0757, 0.0108, 0.0307], [0.0805, 0.0804, -0.0002, 0.0239], [0.0292, 0.065, 0.018, 0.0002], [0.109, 0.32, 0.0297, -0.0526]],
    ['2027-02-24', null, [0.0523, 0.0639, 0.0152, 0.0295], [0.0339, 0.0458, 0.0195, -0.0028], [-0.0335, 0.0195, -0.0057, -0.0383], [-0.2157, 0.0593, -0.0904, -0.2462]],
    ['2027-02-25', null, [0.0326, 0.0259, 0.0047, 0.0011], [0.0101, 0.0293, 0.0248, -0.0136], [-0.0441, 0.0079, -0.0218, -0.0498], [-0.2712, -0.0162, -0.1796, -0.3131]],
    ['2027-02-26', null, [0.0126, 0.027, 0.0121, -0.0079], [0.0195, 0.0654, 0.0253, 0.0103], [-0.0576, -0.0004, -0.0631, -0.0576], [-0.3318, -0.0693, -0.4045, -0.3496]],
    ['2027-03-01', null, [-0.0296, -0.007, 0.002, -0.0389], [0.0007, 0.0436, 0.013, 0.0009], [-0.091, -0.0525, -0.0783, -0.0913], [-0.4272, -0.2587, -0.3564, -0.3648]],
    ['2027-03-02', null, [-0.0117, 0.0273, 0.0255, -0.0102], [0.0336, 0.0837, 0.0735, 0.0362], [-0.0891, -0.037, -0.0502, -0.0899], [-0.4186, -0.1932, -0.2671, -0.4252]],
    ['2027-03-03', null, [0.0178, 0.0652, 0.0344, 0.034], [0.0317, 0.0969, 0.0618, 0.0387], [-0.0907, -0.0328, -0.0429, -0.0945], [-0.3707, -0.1944, -0.2207, -0.3787]],
    ['2027-03-04', null, [0.0599, 0.0961, 0.0672, 0.0723], [0.0223, 0.0818, 0.0407, 0.0288], [-0.049, -0.0059, -0.0433, -0.0657], [-0.2316, -0.0695, -0.209, -0.3032]],
    ['2027-03-05', null, [0.0322, 0.0679, 0.0427, 0.0262], [0.0228, 0.0569, 0.0386, 0.0094], [-0.0716, -0.0409, -0.0665, -0.1027], [-0.3351, -0.2172, -0.3265, -0.4735]],
    ['2027-03-08', null, [0.005, 0.029, 0.021, -0.0048], [0.0038, 0.004, -0.0065, -0.018], [-0.0933, -0.0886, -0.0946, -0.1233], [-0.4064, -0.3962, -0.4326, -0.4668]],
    ['2027-03-09', 'buy', [-0.0116, 0.0012, 0.0015, -0.0256], [-0.0428, -0.035, -0.0352, -0.0672], [-0.0705, -0.0921, -0.065, -0.1006], [-0.3338, -0.508, -0.3428, -0.47]],
    ['2027-03-10', 'buy', [-0.0176, -0.0196, -0.0427, -0.0446], [-0.0874, -0.0592, -0.0508, -0.0929], [-0.0882, -0.1006, -0.08, -0.0985], [-0.396, -0.5239, -0.4093, -0.4403]],
    ['2027-03-11', 'buy', [-0.0372, -0.0476, -0.031, -0.0395], [-0.061, -0.0484, -0.0145, -0.0309], [-0.0736, -0.0955, -0.0374, -0.0509], [-0.3941, -0.4854, -0.1974, -0.2499]],
    ['2027-03-12', null, [-0.0738, -0.0598, -0.0208, -0.0549], [-0.0378, -0.0336, 0.002, -0.0015], [-0.1039, -0.0869, -0.0611, -0.0976], [-0.4842, -0.4093, -0.3306, -0.4142]],
    ['2027-03-15', null, [-0.0469, -0.0286, -0.0047, -0.0297], [-0.0547, -0.0584, -0.0057, -0.0178], [-0.0938, -0.0729, -0.0536, -0.1154], [-0.3983, -0.37, -0.2788, -0.5124]],
    ['2027-03-16', null, [-0.0233, -0.0034, 0.0206, 0.0204], [-0.0402, -0.0542, 0.0227, 0.0145], [-0.0602, -0.0062, 0.001, -0.0926], [-0.3012, -0.0837, -0.0428, -0.4428]],
    ['2027-03-17', null, [-0.01, -0.0148, 0.0202, 0.0415], [-0.0306, -0.044, -0.0029, 0.0158], [-0.0052, 0.0238, -0.0013, -0.0414], [-0.0638, 0.0537, -0.0438, -0.2239]],
    ['2027-03-18', null, [0.0219, -0.0313, 0.0197, 0.0359], [-0.0067, -0.0346, -0.0242, 0.0074], [0.0096, 0.0093, -0.0039, -0.0604], [0.0029, 0.0031, null, -0.3337]],
    ['2027-03-19', null, [-0.0353, -0.062, -0.0157, -0.0057], [-0.0395, -0.0634, -0.0646, -0.0203], [-0.0078, -0.0168, -0.0133, -0.09], [-0.0489, -0.1511, -0.1212, -0.4252]],
    ['2027-03-22', null, [-0.0294, -0.0311, -0.0347, -0.0275], [-0.0392, -0.0559, -0.0686, -0.0448], [0.0073, 0.0195, -0.0013, -0.0839], [-0.027, 0.0355, -0.0495, -0.4054]],
    ['2027-03-23', null, [-0.0271, -0.0259, -0.0693, -0.0298], [-0.0299, -0.0268, -0.057, -0.0431], [0.014, 0.0468, 0.002, -0.0639], [0.0008, 0.1872, -0.0394, -0.3484]],
    ['2027-03-24', null, [-0.0156, -0.0134, -0.0612, -0.0302], [-0.0318, -0.0133, -0.0461, -0.0645], [0.0283, 0.0864, 0.0148, -0.0595], [0.101, 0.4276, 0.0374, -0.3235]],
    ['2027-03-25', null, [-0.0025, 0.004, -0.0314, -0.0271], [0.0155, 0.0247, -0.0187, -0.0353], [0.0907, 0.1419, 0.0706, -0.0144], [0.4231, 0.769, 0.3173, -0.1094]],
    ['2027-03-29', null, [-0.0263, -0.0164, -0.0122, -0.0514], [-0.0063, 0.0019, -0.0184, -0.0483], [0.0629, 0.1236, 0.0626, -0.0115], [0.298, 0.6598, 0.3, -0.1298]],
    ['2027-03-30', 'buy', [0.0081, 0.0194, 0.0169, -0.0292], [-0.0222, -0.0175, -0.018, -0.0572], [0.0893, 0.1144, 0.1271, 0.0134], [0.4358, 0.5745, 0.677, -0.0209]],
    ['2027-03-31', 'buy', [0.0008, 0.0091, 0.0183, -0.0242], [-0.0004, 0.0046, -0.0009, -0.0394], [0.1288, 0.1247, 0.159, 0.0411], [0.5722, 0.5546, 0.751, 0.1312]],
    ['2027-04-01', 'buy', [-0.0113, -0.0085, -0.0297, -0.0221], [-0.0213, -0.0017, -0.0346, -0.0205], [0.1226, 0.1162, 0.1117, 0.0467], [0.5399, 0.509, 0.4908, 0.1545]],
    ['2027-04-02', null, [0.0221, 0.0148, -0.0153, -0.0026], [0.0127, 0.0244, 0.0104, 0.0241], [0.1064, 0.1157, 0.056, 0.0191], [0.4784, 0.5284, 0.2167, 0.0458]],
    ['2027-04-05', null, [-0.0339, -0.0217, -0.026, -0.0149], [-0.0289, -0.0025, 0.0206, -0.0018], [0.1011, 0.1182, 0.0745, 0.039], [0.4394, 0.5493, 0.3361, 0.1552]],
    ['2027-04-06', null, [-0.0103, 0.008, 0.0013, 0.005], [-0.0106, 0.0159, 0.0306, -0.0149], [0.0756, 0.0961, 0.0314, -0.0033], [0.3315, 0.4507, 0.0744, -0.0514]],
    ['2027-04-07', null, [-0.0028, 0.0217, 0.0497, 0.0166], [0.0302, 0.0784, 0.0973, 0.0002], [0.0824, 0.0963, 0.0406, 0.0095], [0.3904, 0.4566, 0.1355, null]],
    ['2027-04-08', null, [-0.0049, 0.024, 0.0398, 0.0129], [0.0429, 0.0808, 0.0683, 0.0337], [0.0998, 0.1167, 0.0368, 0.0452], [0.456, 0.5808, 0.1126, 0.183]],
    ['2027-04-09', null, [0.027, 0.0648, 0.0794, -0.025], [0.0361, 0.0558, 0.0774, -0.0119], null, null],
    ['2027-04-12', null, [0.0299, 0.0591, 0.0389, -0.0125], [0.0322, 0.0366, 0.04, -0.0414], null, null],
    ['2027-04-13', null, [0.051, 0.0519, 0.0455, 0.0087], [0.0731, 0.0587, 0.0596, 0.0192], null, null],
    ['2027-04-14', null, [0.0336, 0.0102, -0.0028, -0.0157], [0.0428, 0.0341, 0.0175, 0.0219], null, null],
    ['2027-04-15', null, [0.0223, 0.0008, 0.0181, 0.0267], [0.0185, 0.0206, 0.026, 0.0377], null, null],
    ['2027-04-16', 'buy', [0.0296, 0.0148, 0.0256, 0.0334], [0.0769, 0.0731, 0.0655, 0.0693], null, null],
    ['2027-04-19', 'buy', [0.0082, 0.0261, 0.0174, 0.0203], [0.0362, 0.0646, 0.0279, 0.0567], null, null],
    ['2027-04-20', 'buy', [0.0577, 0.077, 0.0547, 0.0639], [0.0315, 0.0534, 0.0212, 0.0364], null, null],
    ['2027-04-21', 'buy', [0.0241, 0.0506, 0.0199, 0.0444], [0.0479, 0.041, 0.0227, 0.0238], null, null],
    ['2027-04-22', null, [0.0138, 0.024, -0.0056, -0.0049], [0.0342, 0.0163, -0.0078, -0.0081], null, null],
    ['2027-04-23', null, [0.0253, -0.0019, -0.0124, -0.0005], [0.0128, -0.0169, -0.0426, -0.0131], null, null],
    ['2027-04-26', null, [-0.0082, -0.0256, -0.0256, -0.0231], [0.0157, -0.0009, -0.0202, 0.0094], null, null],
    ['2027-04-27', null, [0.006, -0.0317, -0.0309, -0.0307], [0.0007, -0.0333, -0.0445, -0.0336], null, null],
    ['2027-04-28', null, [0.0367, 0.0141, 0.0031, 0.029], [-0.0075, -0.0293, -0.0549, -0.0178], null, null],
    ['2027-04-29', null, [-0.0096, -0.0044, -0.0305, -0.0042], [0.0069, 0.0063, -0.0341, 0.0148], null, null],
    ['2027-04-30', null, [-0.0229, -0.0216, -0.0516, -0.0207], null, null, null],
    ['2027-05-03', null, [0.0011, 0.0037, -0.0188, 0.0008], null, null, null],
    ['2027-05-04', null, null, null, null, null],
    ['2027-05-05', null, null, null, null, null],
    ['2027-05-06', null, null, null, null, null],
    ['2027-05-07', 'buy', null, null, null, null],
];

//
// the call option each of CHIP_STOCKS had on each of those nights (#395), made up,
// each [the night, the day the four options expire, and for each stock its strike
// and its last asking price that night, in dollars a share], or null for a stock
// with none. Four nights with a 20-day result have a stock with none, and so have
// Apr 13 and the newest, May 7, whose other three are the issue's
//
const CHIP_CONTRACTS = [
    ['2026-12-28', '2027-02-19', [280, 53], [140, 24.63], [175, 33.6], [105, 19.37]],
    ['2026-12-29', '2027-02-19', [270, 54.2], [135, 27.74], [170, 33.4], [105, 18.67]],
    ['2026-12-30', '2027-02-19', [270, 52.4], [135, 25.02], [170, 33.2], [100, 18.37]],
    ['2026-12-31', '2027-03-19', [270, 57.5], [135, 29.01], [170, 36.6], [102.5, 20.73]],
    ['2027-01-04', '2027-03-19', [280, 52.8], [140, 28.06], [180, 35.9], [102.5, 20.94]],
    ['2027-01-05', '2027-03-19', [280, 56.1], [140, 30.06], [180, 38.3], [102.5, 20.71]],
    ['2027-01-06', '2027-03-19', [280, 60.1], [140, 29.2], [180, 39.2], [105, 20.62]],
    ['2027-01-07', '2027-03-19', [280, 56.1], [140, 27.04], [180, 37.5], [105, 21.27]],
    ['2027-01-08', '2027-03-19', [290, 53.3], [140, 26.02], [180, 36.4], [105, 20.02]],
    ['2027-01-11', '2027-03-19', [290, 58.4], [140, 25.98], [180, 36.9], [105, 20.31]],
    ['2027-01-12', '2027-03-19', [290, 60.2], [140, 26.6], [180, 38.6], [105, 20.95]],
    ['2027-01-13', '2027-03-19', [300, 60.8], [140, 25.57], [180, 38.7], [107.5, 20.12]],
    ['2027-01-14', '2027-03-19', [290, 60.3], [130, 27.03], [180, 35.7], [105, 19.21]],
    ['2027-01-15', '2027-03-19', [300, 55.3], [130, 25.7], [180, 34.7], [105, 20.45]],
    ['2027-01-19', '2027-03-19', [300, 55.8], [130, 24.86], [180, 35], [105, 20.36]],
    ['2027-01-20', '2027-03-19', [300, 55.7], [125, 26.1], [175, 35.2], [105, 20.21]],
    ['2027-01-21', '2027-03-19', [310, 58.6], [130, 23.61], [180, 37.9], [110, 20.57]],
    ['2027-01-22', '2027-03-19', [300, 59.5], [130, 23], [180, 35.2], [110, 19.85]],
    ['2027-01-25', '2027-03-19', [300, 58.5], [130, 23.36], [180, 33.7], [110, 20.28]],
    ['2027-01-26', '2027-03-19', [300, 58.6], [130, 23.62], [180, 36.6], [110, 20.18]],
    ['2027-01-27', '2027-03-19', [310, 52.9], [130, 22.96], [185, 35.5], [112.5, 19.53]],
    ['2027-01-28', '2027-04-16', [310, 61.4], [130, 24.79], [185, 40.9], [112.5, 23.36]],
    ['2027-01-29', '2027-04-16', [310, 62], [130, 24.41], [190, 39.4], [112.5, 22.28]],
    ['2027-02-01', '2027-04-16', [310, 59.9], [130, 25.02], [190, 41.2], [112.5, 21.75]],
    ['2027-02-02', '2027-04-16', [310, 61.6], [130, 26.25], [195, 39.1], [112.5, 21.3]],
    ['2027-02-03', '2027-04-16', [310, 61.7], [130, 26.44], [195, 42.2], [112.5, 22.11]],
    ['2027-02-04', '2027-04-16', [320, 61.1], [135, 26.41], [200, 41.9], [115, 21.96]],
    ['2027-02-05', '2027-04-16', [310, 63.4], [130, 26.99], [200, 42.3], null],
    ['2027-02-08', '2027-04-16', [310, 62.1], [135, 25.65], [205, 41.4], [117.5, 22.58]],
    ['2027-02-09', '2027-04-16', [310, 61.6], [135, 27.69], [205, 41.3], [117.5, 22.77]],
    ['2027-02-10', '2027-04-16', [300, 62.6], [135, 25.99], [205, 40.4], null],
    ['2027-02-11', '2027-04-16', [300, 55.1], [135, 26.4], [200, 39.2], [115, 22.88]],
    ['2027-02-12', '2027-04-16', [290, 59.1], [135, 24.55], [195, 37.1], [112.5, 21.84]],
    ['2027-02-16', '2027-04-16', [290, 55.5], [130, 24.46], [195, 38.8], [115, 21.13]],
    ['2027-02-17', '2027-04-16', [290, 52.6], [125, 23.95], [195, 36.4], [115, 20.41]],
    ['2027-02-18', '2027-04-16', [280, 53.9], [125, 23.53], [190, 38.5], [112.5, 21.74]],
    ['2027-02-19', '2027-04-16', [280, 53.7], [125, 22.77], [195, 37.6], [115, 21.72]],
    ['2027-02-22', '2027-04-16', [280, 55.2], [125, 23.5], [190, 38.1], [117.5, 20.62]],
    ['2027-02-23', '2027-04-16', [280, 52.9], [125, 21.9], [185, 36.3], [117.5, 20.68]],
    ['2027-02-24', '2027-04-16', [290, 54.8], [125, 25.59], [185, 35.2], [117.5, 21.9]],
    ['2027-02-25', '2027-04-16', [290, 57.1], [130, 24.12], [185, 35.1], [120, 21.1]],
    ['2027-02-26', '2027-04-16', [300, 52.7], [130, 23.77], [185, 36.2], [120, 20.48]],
    ['2027-03-01', '2027-05-21', [310, 59.9], [135, 27.39], [190, 39.4], [122.5, 24.67]],
    ['2027-03-02', '2027-05-21', [310, 60.4], [135, 27.11], [185, 40.1], [122.5, 23.51]],
    ['2027-03-03', '2027-05-21', [300, 61.7], [130, 28.3], [185, 39.1], [117.5, 24.45]],
    ['2027-03-04', '2027-05-21', [300, 60.1], [135, 25.59], [185, 40.9], [117.5, 23.14]],
    ['2027-03-05', '2027-05-21', [300, 61.2], [135, 27.85], [190, 38.4], [120, 23.89]],
    ['2027-03-08', '2027-05-21', [300, 63.9], [140, 27.92], [190, 40.2], [120, 24.6]],
    ['2027-03-09', '2027-05-21', [310, 62.9], [145, 27.31], [195, 40.8], [125, 23.97]],
    ['2027-03-10', '2027-05-21', [310, 62.5], [145, 27.27], [200, 39.4], [125, 24.01]],
    ['2027-03-11', '2027-05-21', [310, 60.9], [145, 28.85], [195, 39.8], [120, 24.06]],
    ['2027-03-12', '2027-05-21', [310, 58.1], [145, 27.17], [190, 40.7], [120, 22.87]],
    ['2027-03-15', '2027-05-21', [300, 63], [140, 29.43], [190, 41.2], [120, 23.62]],
    ['2027-03-16', '2027-05-21', [300, 60.2], [140, 26.43], [190, 36.9], [117.5, 22.01]],
    ['2027-03-17', '2027-05-21', [290, 57.3], [135, 27.08], [185, 40], [112.5, 22.59]],
    ['2027-03-18', '2027-05-21', [280, 57.4], [135, 26.87], null, [115, 21.45]],
    ['2027-03-19', '2027-05-21', [290, 58.2], [140, 25.67], [190, 38.3], [115, 22.88]],
    ['2027-03-22', '2027-05-21', [290, 55.6], [135, 26.08], [190, 38.6], [117.5, 23.03]],
    ['2027-03-23', '2027-05-21', [290, 54.1], [135, 24.05], [190, 38.7], [117.5, 21.82]],
    ['2027-03-24', '2027-05-21', [280, 56], [130, 24.19], [190, 36.9], [117.5, 21.28]],
    ['2027-03-25', '2027-05-21', [280, 53.7], [130, 23.77], [185, 37.4], [115, 21.7]],
    ['2027-03-29', '2027-05-21', [280, 53.6], [130, 24.15], [185, 33.8], [115, 21.2]],
    ['2027-03-30', '2027-05-21', [280, 54.6], [130, 23.97], [180, 34.3], [115, 20.65]],
    ['2027-03-31', '2027-06-17', [280, 56.4], [130, 25.31], [175, 38.1], [112.5, 22.32]],
    ['2027-04-01', '2027-06-17', [280, 56.3], [130, 24.92], [180, 39.4], [110, 22.36]],
    ['2027-04-02', '2027-06-17', [270, 57.4], [125, 27.56], [180, 36.7], [107.5, 21.93]],
    ['2027-04-05', '2027-06-17', [280, 58.9], [130, 27.01], [180, 37.5], [110, 21.54]],
    ['2027-04-06', '2027-06-17', [280, 55.5], [130, 25.56], [180, 37.7], [110, 21.76]],
    ['2027-04-07', '2027-06-17', [280, 52], [130, 24.03], [175, 36.2], null],
    ['2027-04-08', '2027-06-17', [280, 53.7], [130, 24.47], [180, 36], [107.5, 20.67]],
    ['2027-04-09', '2027-06-17', [280, 52.4], [130, 25.35], [180, 35], [110, 21.95]],
    ['2027-04-12', '2027-06-17', [280, 56.1], [130, 26.58], [185, 36.6], [112.5, 21.36]],
    ['2027-04-13', '2027-06-17', [270, 55.1], [130, 25.47], [185, 35.9], null],
    ['2027-04-14', '2027-06-17', [280, 55.4], [135, 25.93], [190, 40.1], [110, 20.36]],
    ['2027-04-15', '2027-06-17', [290, 52.9], [140, 24.99], [190, 39], [107.5, 20.55]],
    ['2027-04-16', '2027-06-17', [280, 58.4], [135, 28.18], [190, 38.4], [107.5, 20.86]],
    ['2027-04-19', '2027-06-17', [290, 54.7], [135, 27.64], [190, 40.1], [110, 20.14]],
    ['2027-04-20', '2027-06-17', [290, 55.1], [135, 27.38], [190, 39.7], [107.5, 21.06]],
    ['2027-04-21', '2027-06-17', [290, 57.4], [140, 25.43], [195, 37.4], [110, 21.14]],
    ['2027-04-22', '2027-06-17', [290, 59.4], [140, 27.13], [195, 40.6], [112.5, 21.4]],
    ['2027-04-23', '2027-06-17', [300, 55.7], [145, 27.09], [200, 39.9], [112.5, 21.62]],
    ['2027-04-26', '2027-06-17', [310, 55.5], [145, 28.72], [200, 39.7], [115, 20.85]],
    ['2027-04-27', '2027-06-17', [300, 56.7], [145, 28.84], [200, 37], [115, 21.36]],
    ['2027-04-28', '2027-07-16', [300, 62.3], [145, 29.06], [195, 42.6], [112.5, 22.7]],
    ['2027-04-29', '2027-07-16', [300, 64.7], [145, 27.3], [195, 41.7], [112.5, 22.14]],
    ['2027-04-30', '2027-07-16', [310, 59.4], [145, 27.87], [195, 41.7], [112.5, 22.85]],
    ['2027-05-03', '2027-07-16', [310, 58.7], [145, 27.28], [190, 42], [112.5, 23.22]],
    ['2027-05-04', '2027-07-16', [310, 64.2], [145, 30.42], [195, 42.4], [115, 23.44]],
    ['2027-05-05', '2027-07-16', [300, 61], [140, 29.78], [190, 39], [112.5, 21.31]],
    ['2027-05-06', '2027-07-16', [300, 58.8], [140, 28.08], [185, 38.8], [110, 22.07]],
    ['2027-05-07', '2027-07-16', [310, 58.2], [145, 27.4], [190, 38.1], null],
];

//
// how its test on past years did in each, 2016 to 2026, by hold (#393), each
// [the year, its separate trades, their average gain after costs, how many of
// them made money, and buying every morning's average gain]. 2026's are the
// issue's, and the rest are made up to add up to the issue's totals: 294 trades
// over 3 days, 176 of them gains, averaging 0.008834, and 203 over 5 days, 122
// of them gains, averaging 0.011253. Buying every morning's come to its totals
// too, each year counted by its trading days. 2022 is the one year with a loss.
// The 20-day hold's are all the issue's own (#395), 74 trades, 49 of them gains,
// and its one year with a loss is 2018
//
const CHIP_YEARS = {
    '3d': [
        [2016, 27, 0.009902, 16, 0.004378],
        [2017, 31, 0.009064, 20, 0.00434],
        [2018, 25, 0.003029, 14, 0.000405],
        [2019, 29, 0.012194, 18, 0.00607],
        [2020, 28, 0.014456, 17, 0.006732],
        [2021, 30, 0.008721, 18, 0.004897],
        [2022, 24, -0.007314, 10, -0.003138],
        [2023, 26, 0.011448, 16, 0.006324],
        [2024, 25, 0.003813, 14, 0.001889],
        [2025, 27, 0.006878, 16, 0.004254],
        [2026, 22, 0.024995, 17, 0.000746],
    ],
    '5d': [
        [2016, 19, 0.012678, 12, 0.007783],
        [2017, 21, 0.01354, 13, 0.007345],
        [2018, 17, 0.004805, 10, 0.00111],
        [2019, 20, 0.01857, 13, 0.010775],
        [2020, 19, 0.021232, 12, 0.011737],
        [2021, 21, 0.011797, 12, 0.008602],
        [2022, 17, -0.011738, 7, -0.004933],
        [2023, 18, 0.017324, 12, 0.011229],
        [2024, 17, 0.006989, 10, 0.003594],
        [2025, 19, 0.013254, 12, 0.008059],
        [2026, 15, 0.011465, 9, 0.00276],
    ],
    '20d': [
        [2016, 4, 0.02106, 2, 0.034633],
        [2017, 8, 0.048181, 6, 0.040717],
        [2018, 9, -0.016351, 3, -0.022003],
        [2019, 3, 0.14336, 3, 0.05813],
        [2020, 9, 0.080835, 7, 0.053096],
        [2021, 6, 0.015048, 4, 0.023987],
        [2022, 8, 0.038394, 3, -0.012731],
        [2023, 5, 0.102991, 5, 0.03141],
        [2024, 6, 0.023822, 4, 0.013536],
        [2025, 11, 0.07257, 8, 0.068081],
        [2026, 5, 0.15427, 4, 0.010049],
    ],
};

//
// that test's totals by hold (#393), the issue's: its separate trades, their
// average gain after costs and the share of them that made money; the same for
// buying every morning; and the share of its copies, the same test with its
// dates mixed up, that made as much. The 20-day hold's has its verdict too, and
// how it did from 2022 on (#395), which no page draws
//
const CHIP_CHECKS = {
    '3d': {
        trades: 294,
        gain: 0.008834,
        wins: 0.598639,
        baseline_trades: 2758,
        baseline_gain: 0.003363,
        baseline_wins: 0.548949,
        copies_as_good: 0.011,
    },
    '5d': {
        trades: 203,
        gain: 0.011253,
        wins: 0.600985,
        baseline_trades: 2756,
        baseline_gain: 0.006202,
        baseline_wins: 0.578737,
        copies_as_good: 0.062,
    },
    '20d': {
        trades: 74,
        gain: 0.055474,
        wins: 0.662162,
        baseline_trades: 2741,
        baseline_gain: 0.027333,
        baseline_wins: 0.622036,
        copies_as_good: 0.002,
        passes: true,
        recent: {
            first: '2022-01-03',
            trades: 35,
            gain: 0.072419,
            wins: 0.685714,
            baseline_trades: 1230,
            baseline_gain: 0.022251,
            baseline_wins: 0.584553,
            copies_as_good: 0.002,
        },
    },
};

//
// a number to 6 places (#393), as the api writes what the four made after a
// night, averaged, and its test's shares
//
function sixPlaces(value) {
    return Number(value.toFixed(6));
}

//
// `value`, a report as json, with the keys of every object in it in
// alphabetical order, as the api's files have them (#393)
//
function inKeyOrder(value) {
    if (Array.isArray(value)) {
        return value.map((each) => inKeyOrder(each));
    }

    return value !== null && typeof value === 'object'
        ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, inKeyOrder(value[key])]))
        : value;
}

//
// every night made by the moment `nights` of them have a 3-day result (#393),
// oldest first -- those, and the 4 after them, not in yet; or, before any has
// one, the first night alone. Each has its `day`, its `call`, 'buy' or null,
// its `buy_on`, the next trading day, and on each hold, in `holds`, its
// `sell_on`; what each of CHIP_STOCKS made, `gains`; and what the four made,
// averaged, `gain` -- both null until the night of its sell day. And it has the
// call option of each stock, `options` (#395): what CHIP_CONTRACTS says of them,
// `expiry` and `contracts`, and on the 20-day hold the same as a hold has, the
// average being of the stocks with one
//
function chipNights(nights) {
    const made = CHIP_NIGHTS.slice(0, nights ? nights + CHIP_SOLD['3d'] : 1);
    const newest = made[made.length - 1][0];

    return made.map(([day, call, three, five, twenty, options], at) => {
        const [, expiry, ...contracts] = CHIP_CONTRACTS[at];
        const resultOn = (hold, gains) => {
            const sellOn = tradingDayAfter(day, CHIP_SOLD[hold]);
            const isIn = sellOn <= newest;
            const given = isIn ? gains.filter((gain) => gain !== null) : [];

            return {
                sell_on: sellOn,
                gains: isIn ? gains : null,
                gain: given.length ? sixPlaces(given.reduce((sum, gain) => sum + gain, 0) / given.length) : null,
            };
        };

        return {
            day: day,
            call: call,
            buy_on: tradingDayAfter(day, 1),
            holds: { '3d': resultOn('3d', three), '5d': resultOn('5d', five), [CHIP_LONG]: resultOn(CHIP_LONG, twenty) },
            options: { ...resultOn(CHIP_LONG, options), expiry: expiry, contracts: contracts },
        };
    });
}

//
// its two scores over `some` nights (#393), each to 4 places: what the four made
// after them, averaged, and the share of them it was above 0 for, or null over no
// nights. `resultOf` gives a night's result, a hold's or its options' (#395). Over
// the nights with a buy call they are the model's, and over every night the
// baseline's
//
function chipScoresOf(some, resultOf) {
    const gains = some.map((night) => resultOf(night).gain);

    return { call_gain: averageIn(gains), call_wins: averageIn(gains.map((gain) => Number(gain > 0))) };
}

//
// how many separate trades `calls`, nights with a buy call, oldest first, make
// on `hold` (#393): the next one counts once its buy day is after the last
// counted one's sell day
//
function separateTrades(calls, hold) {
    let sold = '';

    return calls.filter((night) => {
        const counts = night.buy_on > sold;

        sold = counts ? night.holds[hold].sell_on : sold;

        return counts;
    }).length;
}

//
// its figures over those of `made` with a result on `hold` (#393): how many
// nights, `days`, how many of them have a buy call, `call_nights`, and how many
// separate trades those make, `trades`; its scores over the buy calls, `score`,
// and over every night, `baseline` -- see chipScoresOf -- and each stock's
// average gain on the buy calls and on every night, `picks`, to 4 places, or
// null over no nights. They are the shares', or with `resultOf` the call options'
// (#395) -- see chipOptionFigures
//
function chipFigures(made, hold, resultOf = (night) => night.holds[hold]) {
    const scored = made.filter((night) => resultOf(night).gain !== null);
    const calls = scored.filter((night) => night.call === 'buy');
    const picks = {};

    CHIP_STOCKS.forEach(({ id, name }, at) => {
        const averageOver = (some) => averageIn(some.map((night) => resultOf(night).gains[at]));

        picks[id] = { name: name, call_gain: averageOver(calls), gain: averageOver(scored) };
    });

    return {
        days: scored.length,
        call_nights: calls.length,
        trades: separateTrades(calls, hold),
        score: chipScoresOf(calls, resultOf),
        baseline: chipScoresOf(scored, resultOf),
        picks: picks,
    };
}

//
// its call options' figures over `made` (#395), as its summary writes them: the
// 20-day hold's own, of one call option on each stock in place of its shares, but
// for how many separate trades they make, which are the shares'
//
function chipOptionFigures(made) {
    const { days, call_nights: callNights, score, baseline, picks } = chipFigures(made, CHIP_LONG, (night) => night.options);

    return { days: days, call_nights: callNights, score: score, baseline: baseline, picks: picks };
}

//
// its scores as its summary and its trend write a set of them (#393), `set`
// 'score' or 'baseline', from each hold's figures, `held`: the 3-day hold's
// under their plain names, and each hold's again, ending `_3d`, `_5d` and, from
// format 21, `_20d` (#395)
//
function chipSet(held, set) {
    const scores = { ...held['3d'][set] };

    Object.keys(held).forEach((hold) => {
        CHIP_TASK.scores.forEach((score) => {
            scores[`${score}_${hold}`] = held[hold][set][score];
        });
    });

    return scores;
}

//
// its figures over `made` on each of the holds a listing's `format` has, by hold
// (#393) -- see chipFigures
//
function chipHeld(made, format) {
    return Object.fromEntries(chipHoldsIn(format).map((hold) => [hold, chipFigures(made, hold)]));
}

/**
 * today in New York at the moment `nights` have a 3-day result (#393), the
 * morning after its newest night: '2026-12-29' with 0, '2027-01-06' with 2,
 * '2027-01-21' with 12, '2027-01-29' with 18, '2027-02-11' with 27, and
 * '2027-05-08' with 87.
 */
export function chipToday(nights = 87) {
    return dayAfter(chipNights(nights).pop().day);
}

/**
 * formula-chip-equipment's entry in the api's listing, before the worker reads
 * it (#393), as the issue gives it: a formula, in the finance category. Its one
 * version, kind 'first', was made on the night of Mon Dec 28, 2026, and went
 * live the next morning, `went_live_on`. A formula never trains, so it has no
 * training days and no validation days: 1 of 1 attempts, never down, and no
 * take-down checks.
 *
 * Its scores are `call_gain`, what the four made on average after a buy call,
 * and `call_wins`, the share of its buy calls that made money, each beside the
 * same over every scored night, the baseline's, on its two holds, `3d` and
 * `5d`. The 3-day hold's are its own `score` and `baseline` too, and its nights
 * its `scored_days`; those two also have `loss`, `auc_up`, `auc_beats` and
 * `acc_up`, always null. By `nights`:
 *
 *     87    over 3 days, 0.0098 and 0.6667 against 0.0050 and 0.6207, over 87
 *           nights; over 5, 0.0135 and 0.6111 against 0.0073 and 0.5647, over
 *           85
 *     12    no buy call yet, so the model's two are null on both holds; the
 *           baseline's are 0.0044 and 0.5833 over 3 days, over 12 nights, and
 *           0.0121 and 0.6 over 5, over 10
 *     2     the same over 3 days, the baseline's 0.003 and 0.5; with no 5-day
 *           result, that hold's `score` and `baseline` are null themselves
 *     0     every `score` and `baseline` is null
 *
 * With `format` 21 it has a third hold, `20d` (#395), and its description names the
 * three:
 *
 *     87    over 20 days, 0.0331 and 0.7857 against 0.0142 and 0.6714, over 70
 *           nights
 *     27    no buy call with a 20-day result yet, so the model's two are null, and
 *           the baseline's are 0.0579 and 1, over 10
 *     12    no 20-day result, so the hold's `days` is 0, and its `score` and
 *           `baseline` are null themselves, as with 0 and 2
 *
 * See chipModelOf for what the worker makes of it.
 */
export function chipEntry({ nights = 87, format = 20 } = {}) {
    const held = chipHeld(chipNights(nights), format);
    const listed = (set) => (held['3d'].days ? { loss: null, auc_up: null, auc_beats: null, acc_up: null, ...held['3d'][set] } : null);
    const holds = {};

    Object.keys(held).forEach((hold) => {
        const { days, score, baseline } = held[hold];

        holds[hold] = { days: days, score: days ? score : null, baseline: days ? baseline : null };
    });

    return {
        name: CHIP_MODEL,
        task: CHIP_TASK.id,
        type: 'formula',
        category: 'finance',
        description: format >= 21
            ? 'Formula that says when to buy four chip equipment stocks, to sell them 3, 5 or 20 trading days later'
            : 'Formula that says each night whether to buy four makers of chip equipment on the next trading day, scored over 3 and 5 trading days',
        started: CHIPS_FIRST,
        retired: null,
        scored_days: held['3d'].days,
        down: null,
        behind: [],
        live: {
            since: CHIPS_FIRST,
            went_live_on: dayAfter(CHIPS_FIRST),
            version: attemptName(CHIPS_FIRST, CHIP_MODEL),
            kind: 'first',
            fine_tune: null,
            days: null,
            held_out: null,
        },
        attempts: { total: 1, went_live: 1 },
        score: listed('score'),
        baseline: listed('baseline'),
        holds: holds,
    };
}

/**
 * a format 20 listing as the api answers it, before the worker reads it (#393):
 * format16ListingReport's tasks and models, with the task of chip equipment
 * moves, which comes first, the listing's tasks being in the order of their
 * ids, and its model's entry, chipEntry's with `nights`, which comes last.
 */
export function format20ListingReport({ nights = 87 } = {}) {
    const sixteen = format16ListingReport();

    return {
        ...sixteen,
        format_version: 20,
        tasks: sixteen.tasks.concat([{ ...CHIP_TASK, scores: CHIP_TASK.scores.slice() }]).sort((a, b) => (a.id < b.id ? -1 : 1)),
        models: sixteen.models.concat([chipEntry({ nights: nights })]),
    };
}

/**
 * a format 21 listing as the api answers it, before the worker reads it (#395):
 * format20ListingReport's, but for the task of chip equipment moves, CHIP_TASK_21,
 * and its model's entry, chipEntry's of format 21 with `nights`.
 */
export function format21ListingReport({ nights = 87 } = {}) {
    const twenty = format20ListingReport({ nights: nights });

    return {
        ...twenty,
        format_version: 21,
        tasks: twenty.tasks.map((task) => (task.id === CHIP_TASK.id ? { ...CHIP_TASK_21, scores: CHIP_TASK.scores.slice() } : task)),
        models: twenty.models.map((model) => (model.name === CHIP_MODEL ? chipEntry({ nights: nights, format: 21 }) : model)),
    };
}

/**
 * formula-chip-equipment as the listing holds it, after the worker (#393): the
 * real worker's reading of chipEntry's, with `nights` and `format`, 20 by default,
 * its holds read as `3d` and `5d`, and from format 21 `20d` (#395). It carries the
 * listing's `average_days`, 20, how many scored nights it needs before it is no
 * longer New, though its scores average every one. `overrides` take the place of
 * any field.
 */
export function chipModelOf({ nights = 87, format = 20, ...overrides } = {}) {
    const read = workerAnswer({
        kind: 'list',
        report: {
            format_version: format,
            average_days: CHIP_AVERAGE,
            types: MODEL_TYPES.concat([MLP_TYPE]),
            categories: MODEL_CATEGORIES,
            tasks: [format >= 21 ? CHIP_TASK_21 : CHIP_TASK],
            models: [chipEntry({ nights: nights, format: format })],
        },
    });

    return { ...read.models[0], ...overrides };
}

/**
 * a format 20 listing as the worker hands it (#393), the real worker's reading
 * of format20ListingReport's, with `nights`: format16ListingOf's tasks and
 * models, and with them the task of chip equipment moves, first, and its model
 * as chipModelOf gives it, last.
 */
export function format20ListingOf({ nights = 87 } = {}) {
    return chipListingOf(format20ListingReport({ nights: nights }));
}

/**
 * a format 21 listing as the worker hands it (#395), the real worker's reading of
 * format21ListingReport's, with `nights`: format20ListingOf's, but for the chip
 * equipment moves' description and its model, as chipModelOf gives it with
 * `format` 21.
 */
export function format21ListingOf({ nights = 87 } = {}) {
    return chipListingOf(format21ListingReport({ nights: nights }));
}

//
// `report`, a listing as the api answers it, as the worker hands it (#393)
//
function chipListingOf(report) {
    const read = workerAnswer({ kind: 'list', report: report });

    return {
        tasks: read.tasks,
        models: read.models,
        average_days: read.average_days,
        format_version: read.format_version,
        types: read.types,
        categories: read.categories,
    };
}

/**
 * formula-chip-equipment's summary as the api answers it, before the worker
 * reads it (#393), with `nights`: the listing's fields, chipEntry's, and
 *
 *     picks           the four stocks, each { id, name }, in the order of their
 *                     tickers: AMAT, KLAC, LRCX and TER
 *     status          'new' until 20 nights have a 3-day result, then 'live'
 *     average_days    null, as its averages take in every scored night
 *     averages        `days`, how many nights have a 3-day result, and again as
 *                     `3d_days`; `5d_days`, how many have a 5-day one; its two
 *                     scores and the baseline's, `model` and `baseline`, each
 *                     plain and again ending `_3d` and `_5d`; and by hold, in
 *                     `holds`, its `days`, how many of them have a buy call,
 *                     `call_nights`, how many separate trades those make,
 *                     `trades`, and each stock's average gain on them and on
 *                     every night, `picks`. With 87, 18 buy calls and 5 trades
 *                     on both holds. Over no nights, a count is 0, and a gain
 *                     or a share null
 *     check           its test on past years, Mon Jan 4, 2016 to Thu Dec 24,
 *                     2026, the same at every moment: how many copies it has,
 *                     and by hold, in `holds`, its totals and its years -- see
 *                     CHIP_CHECKS and CHIP_YEARS. Its `passes` and `recent`,
 *                     which no page draws, are made up
 *     trend           an entry for each of the newest 60 nights with a 3-day
 *                     result, oldest first: its `day`, and its two scores and
 *                     the baseline's over every scored night up to it, `score`
 *                     and `baseline`, each named as `model` and `baseline` name
 *                     theirs. The `_5d` ones are null on a night with no 5-day
 *                     result yet, as the newest two are. With 87, Fri Feb 5 to
 *                     Mon May 3, 2027
 *
 * With `format` 21 each of them has the 20-day hold too (#395): `20d_days`, the
 * scores ending `_20d`, null in the trend on the newest 17 nights, and `20d` in the
 * averages' `holds` and in the test's. With 87, 70 nights, 14 of them a buy call,
 * and 2 trades. Its `options` in the averages' `holds` are the same nights with one
 * call option on each stock in place of its shares: `days`, `call_nights`, `score`,
 * `baseline` and `picks`. Not there with `options: false`.
 *
 * The keys of every object are in alphabetical order, as the api's file has
 * them.
 */
export function chipSummaryReport({ nights = 87, format = 20, options = true } = {}) {
    const made = chipNights(nights);
    const held = chipHeld(made, format);
    const scored = made.slice(0, held['3d'].days);
    const holds = {};
    const checks = {};
    const counts = {};

    Object.keys(held).forEach((hold) => {
        const { days, call_nights: callNights, trades, picks } = held[hold];

        counts[`${hold}_days`] = days;
        holds[hold] = {
            days: days,
            call_nights: callNights,
            trades: trades,
            picks: picks,
            ...(hold === CHIP_LONG && options ? { options: chipOptionFigures(made) } : {}),
        };
        checks[hold] = {
            ...CHIP_CHECKS[hold],
            years: CHIP_YEARS[hold].map(([year, count, gain, won, baseline]) => {
                return { year: year, trades: count, gain: gain, wins: sixPlaces(won / count), baseline_gain: baseline };
            }),
        };
    });

    return inKeyOrder({
        ...chipEntry({ nights: nights, format: format }),
        picks: CHIP_STOCKS.map((stock) => ({ ...stock })),
        status: held['3d'].days < CHIP_AVERAGE ? 'new' : 'live',
        average_days: null,
        averages: {
            days: held['3d'].days,
            ...counts,
            model: chipSet(held, 'score'),
            baseline: chipSet(held, 'baseline'),
            holds: holds,
        },
        check: { first: '2016-01-04', last: '2026-12-24', copies: 1000, passes: 3, recent: 0.0107, holds: checks },
        trend: scored.map((night, at) => {
            const upTo = chipHeld(scored.slice(0, at + 1), format);

            Object.keys(upTo).filter((hold) => night.holds[hold].gain === null).forEach((hold) => {
                upTo[hold] = chipFigures([], hold);
            });

            return { day: night.day, score: chipSet(upTo, 'score'), baseline: chipSet(upTo, 'baseline') };
        }).slice(-CHIP_TREND),
    });
}

/**
 * formula-chip-equipment's summary (#393), as the page gets it: the real
 * worker's reading of chipSummaryReport's, with `nights`. Each hold's averages
 * carry its scores, `score` and `baseline`, each null where neither of its two
 * is a number, and each trend entry has every score by its name, the baseline's
 * starting `baseline_`. The listing's fields, and the test's `passes` and
 * `recent`, are passed over. `format` and `options` are chipSummaryReport's (#395).
 */
export function chipSummaryOf(chosen = {}) {
    return workerAnswer({ kind: 'summary', report: chipSummaryReport(chosen), name: CHIP_MODEL }).summary;
}

//
// its track record's columns (#393), as the issue gives them: the night, the
// version that made its call, and the call; how many of the four have a gain,
// and its scores and the baseline's; and then each hold's own, ending `_3d` and
// `_5d`, with each stock's gain. From format 21 the 20-day hold's come after them,
// ending `_20d` (#395), and last the same nine of its call options -- see
// optionColumn
//
const CHIP_SCORED_COLUMNS = ['stocks', 'call_gain', 'call_wins', 'baseline_call_gain', 'baseline_call_wins'];
const CHIP_GAIN_COLUMNS = CHIP_STOCKS.map(({ id }) => `${id}_gain`);
const CHIP_HOLD_COLUMNS = CHIP_SCORED_COLUMNS.concat(CHIP_GAIN_COLUMNS);

//
// what a column of the shares' is called for the call options (#395): `options`,
// `option_gain`, `baseline_option_wins`, `AMAT_option_gain`
//
function optionColumn(column) {
    return column === 'stocks' ? 'options' : column.replace('call_', 'option_').replace(/^([A-Z]+)_gain$/, '$1_option_gain');
}

function chipTrackColumns(format, options) {
    return ['day', 'version', 'call'].concat(
        CHIP_SCORED_COLUMNS,
        chipHoldsIn(format).flatMap((hold) => CHIP_HOLD_COLUMNS.map((column) => `${column}_${hold}`)),
        format >= 21 && options ? CHIP_HOLD_COLUMNS.map((column) => `${optionColumn(column)}_${CHIP_LONG}`) : [],
    );
}

//
// a night's cells for one result in its track record (#393), a hold's or its call
// options' (#395), by the shares' columns without the hold's ending: how many of
// the four have a gain; what they made, averaged, and whether that is a gain, 1 or
// 0, as its scores only with a buy call, and as the baseline's either way; and
// each stock's gain. Every one is empty until the hold's result is in
//
function chipScoredCells(night, { gain, gains }) {
    const cells = {};

    CHIP_HOLD_COLUMNS.forEach((column) => {
        cells[column] = '';
    });

    if (gain === null) {
        return cells;
    }

    CHIP_GAIN_COLUMNS.forEach((column, at) => {
        cells[column] = textIn(gains[at]);
    });

    (night.call ? ['', 'baseline_'] : ['baseline_']).forEach((prefix) => {
        cells[`${prefix}call_gain`] = textIn(gain);
        cells[`${prefix}call_wins`] = String(Number(gain > 0));
    });

    return { ...cells, stocks: String(gains.filter((each) => each !== null).length) };
}

/**
 * the csv formula-chip-equipment's track record is read from (#393), as the api
 * answers it, with `nights`: a row for each night with a 3-day result, oldest
 * first, or with none, its header alone. A row is written on the night of its
 * 3-day sell day, and its `_5d` columns are filled in 2 trading days later, so
 * the newest two rows' are empty. The columns with no ending are the 3-day
 * hold's again. The lines the issue gives are as it writes them, Apr 29's
 * `2027-04-29,20261228_formula-chip-equipment,,4,,,-0.012175,0,4,,,-0.012175,0,-0.0096,-0.0044,-0.0305,-0.0042,4,,,-0.001525,0,0.0069,0.0063,-0.0341,0.0148`.
 *
 * With `format` 21 each row has 18 columns more (#395), nine for the 20-day hold and
 * nine for its call options, filled in 21 trading days after the night, so the
 * newest 17 rows' are empty. The options' nine aren't there with `options: false`.
 */
export function chipTrackCsv({ nights = 87, format = 20, options = true } = {}) {
    const rows = chipNights(nights).filter((night) => night.holds['3d'].gain !== null).map((night) => {
        const cells = {
            day: night.day,
            version: attemptName(CHIPS_FIRST, CHIP_MODEL),
            call: textIn(night.call),
            ...chipScoredCells(night, night.holds['3d']),
        };
        const traded = chipScoredCells(night, night.options);

        Object.keys(CHIP_SOLD).forEach((hold) => {
            const scored = chipScoredCells(night, night.holds[hold]);

            Object.keys(scored).forEach((column) => {
                cells[`${column}_${hold}`] = scored[column];
            });
        });

        Object.keys(traded).forEach((column) => {
            cells[`${optionColumn(column)}_${CHIP_LONG}`] = traded[column];
        });

        return cells;
    });

    return csvOf(chipTrackColumns(format, options), rows);
}

/**
 * formula-chip-equipment's track record (#393), as the page gets it: the real
 * worker's reading of chipTrackCsv's, with `nights`. By default 87 nights, Mon
 * Dec 28, 2026 to Mon May 3, 2027, 18 of them a buy call, all by its one
 * version, '20261228_formula-chip-equipment'.
 *
 * Each row's `baseline` has what the four made after that night, on each hold,
 * and its `score` the same on a night with a buy call and null on any other.
 * Mon Apr 19's, a buy call, made 0.018 over 3 days and 0.04635 over 5; Thu Apr
 * 29's, with none, lost 0.012175 and 0.001525; and Mon May 3's, with none, lost
 * 0.0033 over 3, and has no 5-day result yet, nor has Fri Apr 30's. Each row's
 * averages take in every night up to it with a result on the hold, so May 3's
 * are the listing's: 0.0098 against 0.0050 over 3 days, and 0.0135 against
 * 0.0073 over 5. `format` and `options` are chipTrackCsv's (#395).
 */
export function chipTrackOf(chosen = {}) {
    return workerAnswer({ kind: 'track-record', report: chipTrackCsv(chosen), name: CHIP_MODEL, average_days: CHIP_AVERAGE }).rows;
}

/**
 * the csv formula-chip-equipment's history is read from (#393), as the api
 * answers it: the five columns every model's history has, with none of the ones
 * others add, and one row, its one version's, made on the night of Mon Dec 28,
 * 2026, which went live for the reason `fixed_rule`:
 * `2026-12-28,first,true,fixed_rule,20261228_formula-chip-equipment`.
 */
export function chipHistoryCsv() {
    const cells = {
        day: CHIPS_FIRST,
        kind: 'first',
        went_live: 'true',
        reason: 'fixed_rule',
        attempt: attemptName(CHIPS_FIRST, CHIP_MODEL),
    };

    return csvOf(Object.keys(cells), [cells]);
}

/**
 * formula-chip-equipment's history (#393), as a page would get it: the real
 * worker's reading of chipHistoryCsv's one row. No page asks for it.
 */
export function chipHistoryOf() {
    return workerAnswer({ kind: 'history', report: chipHistoryCsv(), name: CHIP_MODEL }).rows;
}

//
// its signed-in calls' columns (#393), as the issue gives them: the night, its
// buy day, its sell day on each hold, and the call; and then on each hold, each
// stock's gain, the four's average, and whether that made money. From format 21
// the 20-day hold is one of them, and after them come each stock's call option --
// its strike, the day it expires and, with `prices`, its last asking price that
// night -- and what each one made, their average, and whether that made money (#395)
//
function chipPicksColumns(format, options, prices) {
    const holds = chipHoldsIn(format);
    const terms = prices ? ['strike', 'expiry', 'last_ask'] : ['strike', 'expiry'];

    return ['day', 'buy_on'].concat(
        holds.map((hold) => `sell_on_${hold}`),
        ['call'],
        holds.flatMap((hold) => CHIP_GAIN_COLUMNS.concat(['gain', 'won']).map((column) => `${column}_${hold}`)),
        format >= 21 && options
            ? CHIP_STOCKS.flatMap(({ id }) => terms.map((term) => `${id}_option_${term}`))
                .concat(CHIP_GAIN_COLUMNS.map(optionColumn).concat(['option_gain', 'option_won']).map((column) => `${column}_${CHIP_LONG}`))
            : [],
    );
}

/**
 * the csv formula-chip-equipment's calls are read from (#393), as the api
 * answers a signed-in reader, with `nights`: its newest 60 nights, newest
 * first, or all it has made while there are fewer, 1 with 0, 6 with 2, and 16
 * with 12. Each has its buy day, the next trading day, and its sell days, 3 and
 * 5 trading days after that. A hold's gains, their average and `won` are empty
 * until its sell day's prices are in. The lines the issue gives are as it
 * writes them, May 7's
 * `2027-05-07,2027-05-10,2027-05-13,2027-05-17,buy,,,,,,,,,,,,`.
 *
 * With `format` 21 each has its 20-day sell day and gains too, and each stock's call
 * option that night and what it made (#395), with a buy call or without one: a
 * stock without one has empty cells. May 7's sell day on 20 days is Tue Jun 8, and
 * its options are the issue's, with none for Teradyne. `options: false` leaves
 * the options' columns out, and `prices: false` their last asking prices alone, as
 * the api does for a reader who isn't an admin.
 */
export function chipPicksCsv({ nights = 87, format = 20, options = true, prices = true } = {}) {
    const rows = chipNights(nights).slice(-CHIP_CALL_NIGHTS).reverse().map((night) => {
        const cells = { day: night.day, buy_on: night.buy_on, call: textIn(night.call) };

        Object.keys(CHIP_SOLD).forEach((hold) => {
            const { sell_on: sellOn, gain, gains } = night.holds[hold];

            cells[`sell_on_${hold}`] = sellOn;
            cells[`gain_${hold}`] = textIn(gain);
            cells[`won_${hold}`] = gain === null ? '' : String(gain > 0);
            CHIP_GAIN_COLUMNS.forEach((column, at) => {
                cells[`${column}_${hold}`] = gains ? textIn(gains[at]) : '';
            });
        });

        const { expiry, contracts, gain: made, gains: each } = night.options;

        cells[`option_gain_${CHIP_LONG}`] = textIn(made);
        cells[`option_won_${CHIP_LONG}`] = made === null ? '' : String(made > 0);
        CHIP_STOCKS.forEach(({ id }, at) => {
            const [strike, ask] = contracts[at] || [];

            cells[`${id}_option_strike`] = textIn(strike);
            cells[`${id}_option_expiry`] = contracts[at] ? expiry : '';
            cells[`${id}_option_last_ask`] = textIn(ask);
            cells[`${id}_option_gain_${CHIP_LONG}`] = each ? textIn(each[at]) : '';
        });

        return cells;
    });

    return csvOf(chipPicksColumns(format, options, prices), rows);
}

/**
 * formula-chip-equipment's calls for signed-in readers (#393), as the page gets
 * them: the real worker's reading of chipPicksCsv's, with `nights`. The newest
 * is tonight's call. With 87, the 60 nights from Thu Feb 11 to Fri May 7, 2027,
 * and May 7's a buy call: bought on Mon May 10, and sold on Thu May 13 or Mon
 * May 17. With 12 the newest is Wed Jan 20's, with 2 Tue Jan 5's, and with 0
 * Mon Dec 28's, whose buy day is Tue Dec 29, none of the three a buy call. Each
 * night with a result has the four's average and whether it made money as its
 * track record has them; until then they are null. `format`, `options` and
 * `prices` are chipPicksCsv's (#395).
 */
export function chipPicksOf(chosen = {}) {
    return workerAnswer({ kind: 'chip-picks', report: chipPicksCsv(chosen), name: CHIP_MODEL }).rows;
}

/**
 * the task of VIX moves as format 22's listing names it (#398): each night, whether
 * the VIX will close higher 5 and 20 trading days later than it closed that day, on
 * one score. Its description, and its models', are written as the trainer writes
 * them.
 *
 * Its three models' reports are the real worker's reading of the api's, as the chip
 * equipment model's are, by the moment, `nights`, how many nights have a 5-day
 * result that counts, 81 by default:
 *
 *     nights   today               5-day results        20-day results
 *     0        Tue Jan 5, 2027     none                 none
 *     2        Wed Jan 13, 2027    Jan 4 and Jan 5      none
 *     12       Thu Jan 28, 2027    Jan 4 to Jan 20      none
 *     81       Sat May 8, 2027     Jan 4 to Apr 30      67, Jan 4 to Apr 9
 *
 * Each is the morning after a night's run, and all are one story, so a night's
 * calls and their results are the same at each. Nights and the days their holds end
 * are counted on the market's calendar. On one of the 82 nights to Apr 30, Thu Apr
 * 29, the VIX closed exactly where it was 5 trading days later, so it doesn't count.
 *
 * All of it is made up, but for the numbers the issue gives, so nothing about a
 * model or the baseline can be read from it.
 */
export const VIX_TASK = {
    id: 'vix-moves',
    name: 'VIX moves',
    description: 'Whether the VIX will close higher 5 and 20 trading days later than it closed that day. Called after each trading day, and scored on the night each hold ends.',
    scores: ['acc_up'],
};

/**
 * the type of model format 22's listing names after MLP_TYPE (#398): trees-vix's.
 */
export const TREES_TYPE = { id: 'trees', name: 'Boosted trees' };

/**
 * the three models of VIX moves (#398), in the listing's order: two that make a call
 * every night and are retrained once a month, and a formula, which makes one on some
 * nights and never trains.
 */
export const TREES_VIX = 'trees-vix';
export const MLP_VIX = 'mlp-vix';
export const FORMULA_VIX = 'formula-vix';
export const VIX_MODELS = [TREES_VIX, MLP_VIX, FORMULA_VIX];

//
// the first night of all three, Mon Jan 4, 2027 (#398); how many scored nights a
// model needs before it is no longer New, as the listing says; how many of the
// newest scored nights its summary's trend has; and how many of the newest nights
// its signed-in calls hold
//
const VIX_FIRST = '2027-01-04';
const VIX_AVERAGE = 20;
const VIX_TREND = 60;
const VIX_CALL_NIGHTS = 60;

//
// their holds (#398), by the names their reports give them, 5 trading days first,
// and how many trading days after a night each one ends: nothing is bought, so they
// are counted from the night itself
//
const VIX_ENDS = { '5d': 5, '20d': 20 };

//
// each model's entry in the listing (#398): its type, and its description
//
const VIX_ABOUT = {
    [TREES_VIX]: { type: 'trees', description: 'Boosted trees that say each night whether the VIX will close higher 5 and 20 trading days later' },
    [MLP_VIX]: { type: 'mlp', description: 'Neural network that says each night whether the VIX will close higher 5 and 20 trading days later' },
    [FORMULA_VIX]: { type: 'formula', description: 'Formula that says on some nights that the VIX will close higher 5 and 20 trading days later' },
};

//
// their 87 nights, Mon Jan 4 to Fri May 7, 2027 (#398), each [the night, where the
// VIX closed, trees-vix's calls, mlp-vix's calls, formula-vix's call, and whether
// the baseline was right on each hold]. A trained model's calls are [its 5-day
// call, the chance it gave that the VIX closes higher, and the same two of its
// 20-day call], and formula-vix's is 'up' on both holds, or null on a night without
// one. The baseline's are 1 or 0, or null where the hold hasn't ended by May 7, or
// ended exactly where it began.
//
// Every number is made up, but for those the issue gives, drawn at random until all
// of this held at once:
//
//     5 days    of 81 nights, trees-vix is right on 49, mlp-vix on 48 and the
//               baseline on 47. Of formula-vix's 9 with a call, it is right on 6,
//               the baseline on 5, trees-vix on 7 and mlp-vix on 4
//     20 days   of 67 nights, trees-vix is right on 41, mlp-vix on 40 and the
//               baseline on 39. Of formula-vix's 7 with a call, it is right on 5,
//               the baseline on 4, trees-vix on 3 and mlp-vix on 6
//
// Of the first 12 nights on 5 days, trees-vix is right on 6, mlp-vix on 8 and the
// baseline on 7, and formula-vix has no call among them: its first is Wed Jan 27's
//
const VIX_NIGHTS = [
    ['2027-01-04', 17.35, ['down', 0.439, 'down', 0.484], ['up', 0.53, 'up', 0.58], null, [0, 1]],
    ['2027-01-05', 17.38, ['up', 0.551, 'up', 0.543], ['up', 0.551, 'up', 0.61], null, [0, 1]],
    ['2027-01-06', 17.06, ['up', 0.519, 'down', 0.41], ['down', 0.388, 'up', 0.529], null, [1, 1]],
    ['2027-01-07', 16.66, ['up', 0.565, 'up', 0.52], ['down', 0.447, 'up', 0.52], null, [1, 0]],
    ['2027-01-08', 16.38, ['down', 0.473, 'up', 0.576], ['down', 0.474, 'up', 0.579], null, [0, 0]],
    ['2027-01-11', 16.2, ['up', 0.535, 'up', 0.551], ['down', 0.467, 'up', 0.558], null, [0, 0]],
    ['2027-01-12', 16.25, ['up', 0.524, 'up', 0.51], ['up', 0.586, 'up', 0.569], null, [1, 1]],
    ['2027-01-13', 16.57, ['up', 0.513, 'up', 0.512], ['down', 0.413, 'up', 0.535], null, [0, 0]],
    ['2027-01-14', 16.11, ['down', 0.469, 'up', 0.502], ['up', 0.616, 'up', 0.58], null, [1, 1]],
    ['2027-01-15', 16.15, ['up', 0.548, 'up', 0.553], ['up', 0.538, 'down', 0.494], null, [1, 1]],
    ['2027-01-19', 16.12, ['up', 0.603, 'up', 0.556], ['up', 0.563, 'down', 0.431], null, [1, 1]],
    ['2027-01-20', 17.46, ['up', 0.585, 'down', 0.441], ['up', 0.553, 'down', 0.46], null, [1, 1]],
    ['2027-01-21', 15.93, ['down', 0.467, 'up', 0.569], ['up', 0.574, 'down', 0.484], null, [1, 1]],
    ['2027-01-22', 15.88, ['up', 0.53, 'down', 0.436], ['up', 0.537, 'down', 0.452], null, [1, 1]],
    ['2027-01-25', 16.11, ['down', 0.453, 'up', 0.53], ['down', 0.443, 'up', 0.507], null, [0, 1]],
    ['2027-01-26', 16.99, ['down', 0.385, 'up', 0.511], ['down', 0.447, 'up', 0.532], null, [0, 0]],
    ['2027-01-27', 18.12, ['up', 0.544, 'up', 0.558], ['up', 0.539, 'up', 0.609], 'up', [1, 0]],
    ['2027-01-28', 18.79, ['down', 0.496, 'up', 0.514], ['down', 0.495, 'down', 0.436], null, [0, 0]],
    ['2027-01-29', 18.09, ['up', 0.599, 'down', 0.425], ['down', 0.46, 'down', 0.452], 'up', [0, 1]],
    ['2027-02-01', 18.82, ['up', 0.515, 'down', 0.445], ['down', 0.415, 'up', 0.553], null, [0, 1]],
    ['2027-02-02', 19.09, ['up', 0.59, 'down', 0.475], ['up', 0.517, 'up', 0.589], 'up', [1, 1]],
    ['2027-02-03', 21.25, ['down', 0.487, 'up', 0.517], ['up', 0.513, 'up', 0.566], null, [0, 0]],
    ['2027-02-04', 23.09, ['up', 0.564, 'down', 0.482], ['up', 0.647, 'up', 0.532], null, [1, 1]],
    ['2027-02-05', 21.73, ['down', 0.448, 'down', 0.463], ['down', 0.45, 'up', 0.575], null, [1, 0]],
    ['2027-02-08', 22.98, ['up', 0.609, 'down', 0.378], ['down', 0.477, 'up', 0.612], null, [1, 1]],
    ['2027-02-09', 20.55, ['down', 0.454, 'down', 0.487], ['down', 0.49, 'up', 0.535], null, [1, 1]],
    ['2027-02-10', 20.12, ['up', 0.575, 'down', 0.475], ['down', 0.469, 'down', 0.44], null, [1, 1]],
    ['2027-02-11', 20.63, ['down', 0.463, 'down', 0.456], ['down', 0.482, 'up', 0.512], null, [1, 0]],
    ['2027-02-12', 19.8, ['down', 0.461, 'up', 0.512], ['down', 0.455, 'up', 0.598], 'up', [0, 1]],
    ['2027-02-16', 20.89, ['down', 0.467, 'up', 0.503], ['up', 0.519, 'up', 0.515], null, [1, 1]],
    ['2027-02-17', 20.79, ['up', 0.547, 'down', 0.485], ['down', 0.49, 'down', 0.487], null, [0, 0]],
    ['2027-02-18', 20.96, ['up', 0.51, 'down', 0.483], ['down', 0.447, 'up', 0.531], 'up', [1, 1]],
    ['2027-02-19', 19.54, ['up', 0.582, 'up', 0.558], ['up', 0.627, 'up', 0.606], null, [1, 0]],
    ['2027-02-22', 19.54, ['up', 0.556, 'up', 0.605], ['down', 0.445, 'down', 0.464], null, [1, 1]],
    ['2027-02-23', 20.27, ['down', 0.491, 'up', 0.523], ['up', 0.517, 'down', 0.468], null, [1, 1]],
    ['2027-02-24', 20.67, ['down', 0.432, 'up', 0.532], ['down', 0.45, 'up', 0.523], null, [1, 0]],
    ['2027-02-25', 20.98, ['up', 0.544, 'down', 0.444], ['up', 0.523, 'down', 0.497], null, [1, 1]],
    ['2027-02-26', 21.53, ['down', 0.483, 'down', 0.486], ['up', 0.515, 'down', 0.423], null, [1, 1]],
    ['2027-03-01', 21.52, ['down', 0.487, 'up', 0.51], ['up', 0.525, 'up', 0.55], null, [0, 0]],
    ['2027-03-02', 20.88, ['up', 0.514, 'up', 0.507], ['up', 0.561, 'down', 0.447], null, [1, 0]],
    ['2027-03-03', 20.45, ['up', 0.508, 'down', 0.437], ['down', 0.451, 'down', 0.482], 'up', [0, 0]],
    ['2027-03-04', 19.64, ['up', 0.564, 'down', 0.411], ['down', 0.494, 'up', 0.528], null, [0, 0]],
    ['2027-03-05', 18.79, ['up', 0.626, 'up', 0.505], ['up', 0.549, 'down', 0.431], null, [1, 0]],
    ['2027-03-08', 20.72, ['down', 0.471, 'up', 0.634], ['down', 0.422, 'down', 0.454], null, [1, 1]],
    ['2027-03-09', 21.37, ['down', 0.397, 'down', 0.494], ['down', 0.468, 'up', 0.54], null, [1, 0]],
    ['2027-03-10', 21.53, ['down', 0.419, 'down', 0.476], ['down', 0.292, 'down', 0.427], null, [1, 1]],
    ['2027-03-11', 20.2, ['up', 0.543, 'down', 0.426], ['up', 0.53, 'up', 0.543], null, [1, 0]],
    ['2027-03-12', 20.49, ['up', 0.537, 'down', 0.439], ['up', 0.549, 'down', 0.495], null, [1, 1]],
    ['2027-03-15', 20.23, ['down', 0.495, 'up', 0.522], ['up', 0.601, 'up', 0.536], null, [1, 1]],
    ['2027-03-16', 21.33, ['up', 0.571, 'down', 0.452], ['up', 0.63, 'down', 0.442], null, [0, 0]],
    ['2027-03-17', 22.72, ['down', 0.432, 'up', 0.517], ['up', 0.543, 'down', 0.411], null, [0, 1]],
    ['2027-03-18', 21.15, ['down', 0.446, 'down', 0.419], ['down', 0.495, 'down', 0.431], null, [0, 0]],
    ['2027-03-19', 21.76, ['up', 0.536, 'up', 0.511], ['up', 0.542, 'down', 0.399], null, [1, 0]],
    ['2027-03-22', 21.91, ['up', 0.535, 'down', 0.46], ['down', 0.405, 'up', 0.529], null, [1, 0]],
    ['2027-03-23', 21.43, ['down', 0.49, 'up', 0.569], ['down', 0.492, 'down', 0.462], null, [0, 1]],
    ['2027-03-24', 23, ['up', 0.528, 'up', 0.512], ['up', 0.535, 'down', 0.404], null, [1, 1]],
    ['2027-03-25', 22.84, ['down', 0.491, 'down', 0.48], ['up', 0.526, 'down', 0.395], null, [1, 1]],
    ['2027-03-29', 21.45, ['down', 0.465, 'down', 0.44], ['down', 0.417, 'down', 0.46], null, [0, 1]],
    ['2027-03-30', 19.88, ['up', 0.539, 'down', 0.471], ['down', 0.388, 'up', 0.524], null, [0, 1]],
    ['2027-03-31', 19.78, ['up', 0.542, 'up', 0.594], ['down', 0.457, 'up', 0.585], null, [1, 1]],
    ['2027-04-01', 19.38, ['down', 0.411, 'up', 0.592], ['down', 0.484, 'down', 0.485], 'up', [0, 0]],
    ['2027-04-02', 19.71, ['down', 0.489, 'down', 0.485], ['up', 0.535, 'down', 0.447], null, [1, 0]],
    ['2027-04-05', 18.04, ['down', 0.491, 'up', 0.541], ['down', 0.357, 'up', 0.558], null, [0, 1]],
    ['2027-04-06', 18.34, ['down', 0.495, 'down', 0.397], ['down', 0.48, 'down', 0.476], null, [1, 0]],
    ['2027-04-07', 17.61, ['down', 0.468, 'down', 0.435], ['down', 0.443, 'up', 0.632], null, [1, 0]],
    ['2027-04-08', 17.1, ['down', 0.458, 'down', 0.484], ['up', 0.587, 'down', 0.458], null, [1, 1]],
    ['2027-04-09', 17.42, ['down', 0.398, 'down', 0.412], ['down', 0.468, 'up', 0.533], null, [0, 1]],
    ['2027-04-12', 16.91, ['up', 0.509, 'up', 0.536], ['up', 0.558, 'up', 0.534], null, [0, null]],
    ['2027-04-13', 17.07, ['down', 0.398, 'down', 0.478], ['up', 0.555, 'up', 0.518], null, [0, null]],
    ['2027-04-14', 17.07, ['up', 0.519, 'down', 0.42], ['up', 0.509, 'down', 0.427], null, [0, null]],
    ['2027-04-15', 17.39, ['up', 0.523, 'up', 0.573], ['up', 0.529, 'down', 0.485], null, [0, null]],
    ['2027-04-16', 16.8, ['down', 0.453, 'up', 0.536], ['up', 0.503, 'down', 0.488], null, [1, null]],
    ['2027-04-19', 17.82, ['down', 0.491, 'down', 0.489], ['up', 0.552, 'down', 0.456], null, [1, null]],
    ['2027-04-20', 17.57, ['down', 0.386, 'up', 0.551], ['down', 0.391, 'down', 0.497], null, [0, null]],
    ['2027-04-21', 17.48, ['up', 0.545, 'up', 0.543], ['down', 0.445, 'up', 0.556], null, [0, null]],
    ['2027-04-22', 16.31, ['down', 0.495, 'down', 0.406], ['up', 0.528, 'up', 0.513], null, [0, null]],
    ['2027-04-23', 15.81, ['up', 0.515, 'up', 0.536], ['up', 0.585, 'up', 0.539], null, [0, null]],
    ['2027-04-26', 15.52, ['up', 0.617, 'up', 0.555], ['up', 0.584, 'up', 0.506], null, [0, null]],
    ['2027-04-27', 16.51, ['up', 0.538, 'down', 0.414], ['up', 0.568, 'down', 0.486], 'up', [1, null]],
    ['2027-04-28', 16.47, ['up', 0.528, 'up', 0.516], ['down', 0.493, 'up', 0.527], null, [1, null]],
    ['2027-04-29', 16.05, ['up', 0.518, 'up', 0.514], ['down', 0.467, 'down', 0.49], null, [null, null]],
    ['2027-04-30', 15.9, ['down', 0.472, 'up', 0.551], ['down', 0.406, 'up', 0.507], 'up', [1, null]],
    ['2027-05-03', 15.91, ['down', 0.47, 'up', 0.549], ['up', 0.532, 'up', 0.508], null, [null, null]],
    ['2027-05-04', 16.21, ['down', 0.484, 'up', 0.509], ['up', 0.621, 'up', 0.507], null, [null, null]],
    ['2027-05-05', 16.14, ['up', 0.581, 'up', 0.544], ['down', 0.485, 'down', 0.493], null, [null, null]],
    ['2027-05-06', 16.05, ['up', 0.535, 'down', 0.454], ['up', 0.512, 'down', 0.424], null, [null, null]],
    ['2027-05-07', 16.2, ['up', 0.534, 'down', 0.439], ['up', 0.572, 'down', 0.43], null, [null, null]],
];

//
// how a test of each model on past years went on each hold, Tue Jan 2, 1996 to Tue
// Dec 29, 2026 (#398): each year's [the year, how many nights had a call, how many
// of those it called right, and the baseline on the same nights]. The totals, and
// trees-vix's and formula-vix's 2026 on 5 days, are the issue's, and formula-vix's
// one call in 2022 and 70 in 2021. Every other year's are made up, at random, to add
// up to them
//
const VIX_YEARS = {
    [TREES_VIX]: {
        '5d': [
            [1996, 249, 151, 157], [1997, 253, 144, 140], [1998, 248, 148, 135], [1999, 253, 133, 132],
            [2000, 252, 169, 156], [2001, 250, 151, 142], [2002, 253, 172, 163], [2003, 249, 163, 151],
            [2004, 249, 149, 139], [2005, 249, 130, 139], [2006, 253, 163, 159], [2007, 251, 164, 159],
            [2008, 253, 142, 135], [2009, 253, 151, 138], [2010, 249, 150, 140], [2011, 250, 139, 141],
            [2012, 253, 140, 133], [2013, 250, 159, 153], [2014, 253, 152, 139], [2015, 249, 161, 157],
            [2016, 252, 155, 151], [2017, 249, 175, 161], [2018, 251, 146, 136], [2019, 253, 150, 136],
            [2020, 252, 170, 163], [2021, 253, 123, 136], [2022, 253, 128, 133], [2023, 249, 153, 148],
            [2024, 253, 162, 148], [2025, 248, 158, 157], [2026, 244, 146, 149],
        ],
        '20d': [
            [1996, 249, 163, 144], [1997, 253, 182, 158], [1998, 248, 111, 120], [1999, 253, 165, 143],
            [2000, 252, 187, 158], [2001, 250, 137, 141], [2002, 253, 143, 125], [2003, 249, 127, 120],
            [2004, 249, 159, 145], [2005, 249, 159, 138], [2006, 253, 154, 171], [2007, 251, 139, 122],
            [2008, 253, 171, 146], [2009, 253, 138, 149], [2010, 249, 147, 164], [2011, 250, 171, 160],
            [2012, 253, 174, 160], [2013, 250, 169, 165], [2014, 253, 184, 163], [2015, 249, 148, 152],
            [2016, 252, 136, 148], [2017, 249, 134, 145], [2018, 251, 165, 140], [2019, 253, 163, 154],
            [2020, 252, 157, 143], [2021, 253, 143, 132], [2022, 253, 121, 127], [2023, 249, 157, 149],
            [2024, 253, 143, 132], [2025, 248, 174, 158], [2026, 229, 129, 122],
        ],
    },
    [MLP_VIX]: {
        '5d': [
            [1996, 249, 158, 157], [1997, 253, 128, 140], [1998, 248, 151, 135], [1999, 253, 147, 132],
            [2000, 252, 156, 156], [2001, 250, 151, 142], [2002, 253, 169, 163], [2003, 249, 145, 151],
            [2004, 249, 155, 139], [2005, 249, 127, 139], [2006, 253, 147, 159], [2007, 251, 170, 159],
            [2008, 253, 151, 135], [2009, 253, 135, 138], [2010, 249, 149, 140], [2011, 250, 149, 141],
            [2012, 253, 140, 133], [2013, 250, 140, 153], [2014, 253, 140, 139], [2015, 249, 172, 157],
            [2016, 252, 159, 151], [2017, 249, 168, 161], [2018, 251, 152, 136], [2019, 253, 148, 136],
            [2020, 252, 156, 163], [2021, 253, 125, 136], [2022, 253, 141, 133], [2023, 249, 156, 148],
            [2024, 253, 135, 148], [2025, 248, 168, 157], [2026, 244, 162, 149],
        ],
        '20d': [
            [1996, 249, 127, 144], [1997, 253, 173, 158], [1998, 248, 134, 120], [1999, 253, 126, 143],
            [2000, 252, 150, 158], [2001, 250, 159, 141], [2002, 253, 113, 125], [2003, 249, 110, 120],
            [2004, 249, 164, 145], [2005, 249, 157, 138], [2006, 253, 189, 171], [2007, 251, 140, 122],
            [2008, 253, 168, 146], [2009, 253, 153, 149], [2010, 249, 183, 164], [2011, 250, 180, 160],
            [2012, 253, 165, 160], [2013, 250, 165, 165], [2014, 253, 162, 163], [2015, 249, 135, 152],
            [2016, 252, 133, 148], [2017, 249, 156, 145], [2018, 251, 139, 140], [2019, 253, 153, 154],
            [2020, 252, 158, 143], [2021, 253, 151, 132], [2022, 253, 135, 127], [2023, 249, 169, 149],
            [2024, 253, 147, 132], [2025, 248, 178, 158], [2026, 229, 123, 122],
        ],
    },
    [FORMULA_VIX]: {
        '5d': [
            [1996, 48, 30, 30], [1997, 0, 0, 0], [1998, 42, 30, 31], [1999, 14, 14, 11],
            [2000, 34, 30, 21], [2001, 14, 14, 11], [2002, 38, 17, 18], [2003, 36, 22, 23],
            [2004, 46, 22, 25], [2005, 50, 26, 26], [2006, 31, 19, 20], [2007, 55, 27, 27],
            [2008, 0, 0, 0], [2009, 25, 14, 14], [2010, 0, 0, 0], [2011, 57, 53, 43],
            [2012, 16, 9, 9], [2013, 10, 9, 6], [2014, 28, 24, 21], [2015, 29, 23, 23],
            [2016, 16, 16, 13], [2017, 45, 35, 25], [2018, 24, 15, 15], [2019, 29, 24, 19],
            [2020, 24, 19, 19], [2021, 70, 47, 47], [2022, 1, 1, 1], [2023, 62, 33, 33],
            [2024, 14, 14, 10], [2025, 13, 12, 9], [2026, 28, 18, 21],
        ],
        '20d': [
            [1996, 48, 40, 32], [1997, 0, 0, 0], [1998, 42, 42, 32], [1999, 14, 13, 9],
            [2000, 34, 26, 27], [2001, 14, 11, 11], [2002, 38, 35, 21], [2003, 36, 26, 22],
            [2004, 46, 45, 29], [2005, 50, 24, 24], [2006, 31, 19, 19], [2007, 55, 31, 31],
            [2008, 0, 0, 0], [2009, 25, 19, 19], [2010, 0, 0, 0], [2011, 57, 35, 35],
            [2012, 16, 12, 12], [2013, 10, 5, 6], [2014, 28, 22, 22], [2015, 29, 26, 20],
            [2016, 16, 14, 12], [2017, 45, 40, 20], [2018, 24, 14, 14], [2019, 28, 24, 14],
            [2020, 24, 19, 19], [2021, 70, 49, 49], [2022, 1, 1, 0], [2023, 62, 31, 31],
            [2024, 14, 13, 9], [2025, 13, 10, 10], [2026, 28, 17, 17],
        ],
    },
};

//
// the same test on the nights formula-vix made a call (#398), by model and hold:
// how many of them each model called right. How many there were, and the baseline on
// them, are formula-vix's own
//
const VIX_SHARED = {
    [TREES_VIX]: { '5d': 606, '20d': 602 },
    [MLP_VIX]: { '5d': 613, '20d': 611 },
    [FORMULA_VIX]: { '5d': 617, '20d': 663 },
};

/**
 * today in New York at the moment `nights` have a 5-day result (#398), the morning
 * after the newest night's run: '2027-01-05' with 0, '2027-01-13' with 2,
 * '2027-01-28' with 12, and '2027-05-08' with 81.
 */
export function vixToday(nights = 81) {
    return dayAfter(vixNights(TREES_VIX, nights).pop().day);
}

//
// a trained model's version on `night` (#398), the night it was made: the first
// trading day of the month, as each is retrained then. The formula has one version,
// its first
//
function vixVersionOn(name, night) {
    return name === FORMULA_VIX ? VIX_FIRST : VIX_NIGHTS.map(([day]) => day).find((day) => day.slice(0, 7) === night.slice(0, 7));
}

//
// a model's nights by the moment `nights` have a 5-day result that counts (#398),
// oldest first -- those, the one that doesn't count, and the 5 after them, not in
// yet; or, before any has one, the first night alone. Each has its `day`, where the
// VIX closed, `close`, the `version` that made its calls, and on each hold, in
// `holds`, the day it ends, `ends_on`; its `call`, 'up', 'down' or null; the
// `chance` it gave, or null; where the VIX closed on the day it ends, `end`, or null
// while that is after the newest night; and whether the call was `right`, 1 or 0,
// and the `baseline`, each null without a call, without a result, and where the VIX
// closed exactly where it was. `tonight` takes the place of the formula's call on
// the newest night, 'up' or null
//
function vixNights(name, nights, tonight = undefined) {
    const counted = (at) => VIX_NIGHTS[at + VIX_ENDS['5d']] && VIX_NIGHTS[at + VIX_ENDS['5d']][1] !== VIX_NIGHTS[at][1];
    let scored = 0;
    let made = 1;

    for (let at = 0; scored < nights; at += 1) {
        scored += counted(at) ? 1 : 0;
        made = at + 1 + VIX_ENDS['5d'];
    }

    return VIX_NIGHTS.slice(0, made).map(([day, close, trees, mlp, formula, baseline], at) => {
        const own = { [TREES_VIX]: trees, [MLP_VIX]: mlp }[name];
        const said = at === made - 1 && tonight !== undefined ? tonight : formula;
        const holds = {};

        Object.keys(VIX_ENDS).forEach((hold, which) => {
            const [call, chance] = own ? own.slice(which * 2, which * 2 + 2) : [said, null];
            const end = at + VIX_ENDS[hold] < made ? VIX_NIGHTS[at + VIX_ENDS[hold]][1] : null;
            const judged = call !== null && end !== null && end !== close;

            holds[hold] = {
                ends_on: tradingDayAfter(day, VIX_ENDS[hold]),
                call: call,
                chance: chance,
                end: end,
                right: judged ? Number((end > close) === (call === 'up')) : null,
                baseline: judged ? baseline[which] : null,
            };
        });

        return { day: day, close: close, version: attemptName(vixVersionOn(name, day), name), holds: holds };
    });
}

//
// the share of `values` that are 1 (#398), to 4 places, as the listing and the
// summary have it, or null for none of them
//
function vixShare(values) {
    return values.length ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(4)) : null;
}

//
// a model's figures over `made`, its nights, on `hold` (#398): how many have a result
// that counts, `days`, with a call or without one, and how many of those had a call,
// `call_nights`; and the share of its calls that were right, `score`, and the
// baseline's on the same nights, each null for no call
//
function vixFigures(made, hold) {
    const scored = made.filter((night) => night.holds[hold].end !== null && night.holds[hold].end !== night.close);
    const called = scored.filter((night) => night.holds[hold].call !== null);

    return {
        days: scored.length,
        call_nights: called.length,
        score: vixShare(called.map((night) => night.holds[hold].right)),
        baseline: vixShare(called.map((night) => night.holds[hold].baseline)),
    };
}

function vixHeld(made) {
    return Object.fromEntries(Object.keys(VIX_ENDS).map((hold) => [hold, vixFigures(made, hold)]));
}

//
// a set of the summary's and the trend's shares (#398), `set` 'score' or 'baseline',
// from each hold's figures, `held`: the 5-day hold's under its plain name, and each
// hold's again, ending `_5d` and `_20d`
//
function vixSet(held, set) {
    return { acc_up: held['5d'][set], acc_up_5d: held['5d'][set], acc_up_20d: held['20d'][set] };
}

/**
 * a VIX moves model's entry in the api's listing, before the worker reads it (#398),
 * as the issue gives it. Its one score is `acc_up`, the share of its calls that were
 * right, beside the baseline's on the same nights, on its two holds, `5d` and `20d`.
 * The 5-day hold's are its own `score` and `baseline` too, and its nights its
 * `scored_days`; those two also have `loss`, `auc_up` and `auc_beats`, always null.
 * By `nights`, with trees-vix's, mlp-vix's and formula-vix's shares in that order:
 *
 *     81    over 5 days, 0.6049, 0.5926 and 0.6667, against 0.5802, 0.5802 and
 *           0.5556, over 81 nights; over 20, 0.6119, 0.597 and 0.7143, against
 *           0.5821, 0.5821 and 0.5714, over 67
 *     12    over 5 days, 0.5, 0.6667 and null, against 0.5833, 0.5833 and null, over
 *           12. With no 20-day result, that hold's `score` and `baseline` are null
 *           themselves
 *     2     over 5 days, 0.5, 0 and null, against the baseline's on the two
 *     0     every `score` and `baseline` is null
 *
 * A trained model's live version is the one made on the first night of the newest
 * month, `since`, and went live the next morning. It learned from every day from
 * Dec 3, 1990 whose 5-day result was in by then. The formula's is its first.
 */
export function vixEntry({ name = TREES_VIX, nights = 81 } = {}) {
    const made = vixNights(name, nights);
    const held = vixHeld(made);
    const listed = (set) => (held['5d'].days ? { loss: null, auc_up: null, auc_beats: null, acc_up: held['5d'][set] } : null);
    const holds = {};

    Object.keys(held).forEach((hold) => {
        const { days, score, baseline } = held[hold];

        holds[hold] = { days: days, score: days ? { acc_up: score } : null, baseline: days ? { acc_up: baseline } : null };
    });

    const versions = made.map((night) => night.version).filter((version, at, all) => all.indexOf(version) === at);
    const since = vixVersionOn(name, made[made.length - 1].day);

    return {
        name: name,
        task: VIX_TASK.id,
        type: VIX_ABOUT[name].type,
        category: 'finance',
        description: VIX_ABOUT[name].description,
        started: VIX_FIRST,
        retired: null,
        scored_days: held['5d'].days,
        down: null,
        behind: [],
        live: {
            since: since,
            went_live_on: dayAfter(since),
            version: versions[versions.length - 1],
            kind: versions.length > 1 ? 'monthly' : 'first',
            fine_tune: null,
            days: name === FORMULA_VIX ? null : { training: 9000 + versions.length * 20, first: '1990-12-03', last: tradingDayAfter(since, -VIX_ENDS['5d']) },
            held_out: null,
        },
        attempts: { total: versions.length, went_live: versions.length },
        score: listed('score'),
        baseline: listed('baseline'),
        holds: holds,
    };
}

/**
 * a format 22 listing as the api answers it, before the worker reads it (#398):
 * format21ListingReport's tasks and models, with the task of VIX moves in its place
 * by id, its three models' entries last, vixEntry's with `nights`, and the type
 * trees-vix is of, last.
 */
export function format22ListingReport({ nights = 81 } = {}) {
    const before = format21ListingReport();

    return {
        ...before,
        format_version: 22,
        types: before.types.concat([{ ...TREES_TYPE }]),
        tasks: before.tasks.concat([{ ...VIX_TASK, scores: VIX_TASK.scores.slice() }]).sort((a, b) => (a.id < b.id ? -1 : 1)),
        models: before.models.concat(VIX_MODELS.map((name) => vixEntry({ name: name, nights: nights }))),
    };
}

/**
 * a format 22 listing as the worker hands it (#398), the real worker's reading of
 * format22ListingReport's, with `nights`.
 */
export function format22ListingOf({ nights = 81 } = {}) {
    return chipListingOf(format22ListingReport({ nights: nights }));
}

/**
 * a VIX moves model as the listing holds it, after the worker (#398): the real
 * worker's reading of vixEntry's, with `name` and `nights`, its holds read as `5d`
 * and `20d`. It carries the listing's `average_days`, 20, how many scored nights it
 * needs before it is no longer New, though its scores average every one. `overrides`
 * take the place of any field.
 */
export function vixModelOf({ name = TREES_VIX, nights = 81, ...overrides } = {}) {
    const read = workerAnswer({
        kind: 'list',
        report: {
            format_version: 22,
            average_days: VIX_AVERAGE,
            types: MODEL_TYPES.concat([MLP_TYPE, TREES_TYPE]),
            categories: MODEL_CATEGORIES,
            tasks: [VIX_TASK],
            models: [vixEntry({ name: name, nights: nights })],
        },
    });

    return { ...read.models[0], ...overrides };
}

//
// how a test of a model on past years went (#398), as its summary writes it: on each
// hold, how many nights it made a call, `nights`, the share of them called right,
// `acc_up`, and the baseline's on them, each share to 6 places; how many years it was
// ahead of the baseline, and behind it; each year's; and the same over the nights
// formula-vix made a call, `shared`
//
function vixCheck(name) {
    const holds = {};

    Object.keys(VIX_ENDS).forEach((hold) => {
        const sharesOf = (nights, right, baseline) => ({
            nights: nights,
            acc_up: nights ? sixPlaces(right / nights) : null,
            baseline_acc_up: nights ? sixPlaces(baseline / nights) : null,
        });
        const totalOf = (years, which) => years.reduce((sum, year) => sum + year[which], 0);
        const years = VIX_YEARS[name][hold];
        const shared = VIX_YEARS[FORMULA_VIX][hold];

        holds[hold] = {
            ...sharesOf(totalOf(years, 1), totalOf(years, 2), totalOf(years, 3)),
            years_ahead: years.filter(([, , right, baseline]) => right > baseline).length,
            years_behind: years.filter(([, , right, baseline]) => right < baseline).length,
            years: years.map(([year, ...of]) => ({ year: year, ...sharesOf(...of) })),
            shared: sharesOf(totalOf(shared, 1), VIX_SHARED[name][hold], totalOf(shared, 3)),
        };
    });

    return { first: '1996-01-02', last: '2026-12-29', holds: holds };
}

/**
 * a made-up expected move for a VIX moves model's night on `hold`, in VIX points, as
 * format 23 gives one for trees-vix and mlp-vix (#403): a number of 1 to 4.6 on 5
 * days, and of 2 to 5.6 on 20, to a hundredth, that changes from night to night.
 * None for the formula
 */
function vixSize(name, night, hold) {
    if (name === FORMULA_VIX) {
        return null;
    }

    const day = Number(night.day.replace(/-/g, ''));

    return Math.round(((day % 37) / 10 + (hold === '20d' ? 2 : 1)) * 100) / 100;
}

//
// how far the VIX moved on `hold` from where it closed that night, without its sign,
// to a hundredth, or null until the hold is over (#403)
//
function vixMoved(night, hold) {
    const { end } = night.holds[hold];

    return end === null ? null : Math.round(Math.abs(end - night.close) * 100) / 100;
}

//
// a format 23 summary's figures on `hold` (#403): over the nights it is over on, how
// far the expected move was off on average, and how far the average of those
// nights' moves was off. None for the formula, or before a night is over
//
function vixSizeMisses(name, made, hold) {
    const over = made.filter((night) => vixMoved(night, hold) !== null);

    if (name === FORMULA_VIX || !over.length) {
        return {};
    }

    const moves = over.map((night) => vixMoved(night, hold));
    const usual = moves.reduce((sum, moved) => sum + moved, 0) / moves.length;
    const mean = (values) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 100) / 100;

    return {
        size_miss: mean(over.map((night, at) => Math.abs(vixSize(name, night, hold) - moves[at]))),
        usual_size_miss: mean(moves.map((moved) => Math.abs(usual - moved))),
    };
}

/**
 * a VIX moves model's summary as the api answers it, before the worker reads it
 * (#398), with `name` and `nights`: the listing's fields, vixEntry's, and
 *
 *     status          'new' until 20 nights have a 5-day result, then 'live'
 *     average_days    null, as its averages take in every scored night
 *     averages        `days`, how many nights have a 5-day result, and again as
 *                     `5d_days`; `20d_days`, how many have a 20-day one; its share
 *                     right and the baseline's, `model` and `baseline`, each plain and
 *                     again ending `_5d` and `_20d`; and by hold, in `holds`, its
 *                     `days` and how many of them had a call, `call_nights`
 *     check           its test on past years, the same at every moment -- see VIX_YEARS
 *     trend           an entry for each of the newest 60 nights with a 5-day result,
 *                     oldest first: its `day`, and its share right and the baseline's
 *                     over every scored night up to it, `score` and `baseline`, each
 *                     named as `model` and `baseline` name theirs. The `_20d` ones are
 *                     null on a night with no 20-day result yet, as the newest are,
 *                     and all are until a call has a result. With 81, Wed Feb 3 to Fri
 *                     Apr 30, 2027
 *
 * With `sized`, format 23's (#403): each of trees-vix's and mlp-vix's holds also has
 * `size_miss` and `usual_size_miss` once a night is over on it -- see vixSizeMisses.
 *
 * The keys of every object are in alphabetical order, as the api's file has them.
 */
export function vixSummaryReport({ name = TREES_VIX, nights = 81, sized = false } = {}) {
    const made = vixNights(name, nights);
    const held = vixHeld(made);
    const scored = made.filter((night) => night.holds['5d'].end !== null && night.holds['5d'].end !== night.close);
    const counts = {};
    const holds = {};

    Object.keys(held).forEach((hold) => {
        counts[`${hold}_days`] = held[hold].days;
        holds[hold] = {
            days: held[hold].days,
            call_nights: held[hold].call_nights,
            ...(sized ? vixSizeMisses(name, made, hold) : {}),
        };
    });

    return inKeyOrder({
        ...vixEntry({ name: name, nights: nights }),
        status: held['5d'].days < VIX_AVERAGE ? 'new' : 'live',
        average_days: null,
        averages: {
            days: held['5d'].days,
            ...counts,
            model: vixSet(held, 'score'),
            baseline: vixSet(held, 'baseline'),
            holds: holds,
        },
        check: vixCheck(name),
        trend: scored.map((night, at) => {
            const upTo = vixHeld(scored.slice(0, at + 1));

            if (night.holds['20d'].end === null) {
                upTo['20d'] = vixFigures([], '20d');
            }

            return { day: night.day, score: vixSet(upTo, 'score'), baseline: vixSet(upTo, 'baseline') };
        }).slice(-VIX_TREND),
    });
}

/**
 * a VIX moves model's summary (#398), as the pages get it: the real worker's reading
 * of vixSummaryReport's, with `name` and `nights`. The listing's fields are passed
 * over.
 */
export function vixSummaryOf({ name = TREES_VIX, nights = 81, sized = false } = {}) {
    return workerAnswer({ kind: 'summary', report: vixSummaryReport({ name: name, nights: nights, sized: sized }), name: name }).summary;
}

/**
 * the csv a VIX moves model's track record is read from (#398), as the api answers
 * it, with `name` and `nights`: a row for each night whose 5 trading days are over,
 * oldest first, or with none, its header alone. Its `_20d` columns are filled in 15
 * trading days after the row is written, so the newest rows' are empty. The columns
 * with no ending repeat the 5-day hold's. On each hold, a night without a call has
 * where the VIX closed and nothing else, and one it closed exactly where it was, the
 * call too. The lines the issue gives are as it writes them, trees-vix's Apr 30's
 * `2027-04-30,20270401_trees-vix,15.90,0,1,down,16.20,0,1,,,,`.
 */
export function vixTrackCsv({ name = TREES_VIX, nights = 81 } = {}) {
    const columns = ['day', 'version', 'close', 'acc_up', 'baseline_acc_up']
        .concat(Object.keys(VIX_ENDS).flatMap((hold) => ['call', 'close', 'acc_up', 'baseline_acc_up'].map((column) => `${column}_${hold}`)));
    const rows = vixNights(name, nights).filter((night) => night.holds['5d'].end !== null).map((night) => {
        const cells = { day: night.day, version: night.version, close: night.close.toFixed(2) };

        Object.keys(VIX_ENDS).forEach((hold) => {
            const { call, end, right, baseline } = night.holds[hold];

            cells[`call_${hold}`] = end === null ? '' : textIn(call);
            cells[`close_${hold}`] = end === null ? '' : end.toFixed(2);
            cells[`acc_up_${hold}`] = textIn(right);
            cells[`baseline_acc_up_${hold}`] = textIn(baseline);
        });

        return { ...cells, acc_up: cells.acc_up_5d, baseline_acc_up: cells.baseline_acc_up_5d };
    });

    return csvOf(columns, rows);
}

/**
 * a VIX moves model's track record (#398), as the pages get it: the real worker's
 * reading of vixTrackCsv's, with `name` and `nights`. By default 82 nights, Mon Jan 4
 * to Fri Apr 30, 2027, one of which, Thu Apr 29, doesn't count. Each row's averages
 * take in every night up to it with a right or wrong call on the hold, so the newest
 * row's 5-day ones are the listing's.
 */
export function vixTrackOf({ name = TREES_VIX, nights = 81 } = {}) {
    return workerAnswer({ kind: 'track-record', report: vixTrackCsv({ name: name, nights: nights }), name: name, average_days: VIX_AVERAGE }).rows;
}

/**
 * the csv a VIX moves model's history is read from (#398), as the api answers it, with
 * `name` and `nights`: a row for each version, oldest first, each of which went live.
 * The formula has one, for the reason `fixed_rule`, with no time spent training.
 */
export function vixHistoryCsv({ name = TREES_VIX, nights = 81 } = {}) {
    const versions = vixNights(name, nights).map((night) => night.version).filter((version, at, all) => all.indexOf(version) === at);
    const formula = name === FORMULA_VIX;
    const rows = versions.map((version, at) => {
        const day = `${version.slice(0, 4)}-${version.slice(4, 6)}-${version.slice(6, 8)}`;

        return {
            day: day,
            kind: at ? 'monthly' : 'first',
            went_live: 'true',
            reason: formula ? 'fixed_rule' : 'monthly_refit',
            attempt: version,
            fitting_days: formula ? '' : String(9020 + at * 20),
            started: `${dayAfter(day)}T07:10:00+00:00`,
            training_seconds: formula ? '' : '41.5',
            total_seconds: formula ? '2.5' : '63.0',
        };
    });

    return csvOf(['day', 'kind', 'went_live', 'reason', 'attempt', 'fitting_days', 'started', 'training_seconds', 'total_seconds'], rows);
}

/**
 * the csv a VIX moves model's calls are read from (#398), as the api answers a
 * signed-in reader, with `name` and `nights`: its newest 60 nights, newest first, or
 * all it has made while there are fewer, 1 with 0. On each hold, the day it ends, the
 * call, and the chance it gave that the VIX closes higher, which the formula never
 * has; and once the hold is over, where the VIX closed and whether the call was right.
 * A night without a call has no call, chance or right. The lines the issue gives are
 * as it writes them, trees-vix's May 7's
 * `2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,`.
 *
 * With 81 nights the formula makes no call on the newest, Fri May 7: `tonight` 'up'
 * gives it one.
 *
 * With `sized`, format 23's columns too (#403): on each hold the expected move,
 * `size_5d`, and once the hold is over, how far the VIX moved, `moved_5d` -- see
 * vixSize and vixMoved. The formula's are empty.
 */
export function vixPicksCsv({ name = TREES_VIX, nights = 81, tonight = undefined, sized = false } = {}) {
    const fields = ['ends_on', 'call', 'chance', 'close', 'right'].concat(sized ? ['size', 'moved'] : []);
    const columns = ['day', 'close'].concat(Object.keys(VIX_ENDS).flatMap((hold) => fields.map((field) => `${field}_${hold}`)));
    const rows = vixNights(name, nights, tonight).slice(-VIX_CALL_NIGHTS).reverse().map((night) => {
        const cells = { day: night.day, close: night.close.toFixed(2) };

        Object.keys(VIX_ENDS).forEach((hold) => {
            const { ends_on: endsOn, call, chance, end, right } = night.holds[hold];

            cells[`ends_on_${hold}`] = endsOn;
            cells[`call_${hold}`] = textIn(call);
            cells[`chance_${hold}`] = textIn(chance);
            cells[`close_${hold}`] = end === null ? '' : end.toFixed(2);
            cells[`right_${hold}`] = right === null ? '' : String(right === 1);

            if (sized) {
                const size = vixSize(name, night, hold);
                const moved = vixMoved(night, hold);

                cells[`size_${hold}`] = size === null ? '' : size.toFixed(2);
                cells[`moved_${hold}`] = size === null || moved === null ? '' : moved.toFixed(2);
            }
        });

        return cells;
    });

    return csvOf(columns, rows);
}

/**
 * a VIX moves model's calls for signed-in readers (#398), as the page gets them: the
 * real worker's reading of vixPicksCsv's, with `name`, `nights` and `tonight`. The
 * newest is tonight's.
 */
export function vixPicksOf({ name = TREES_VIX, nights = 81, tonight = undefined, sized = false } = {}) {
    return workerAnswer({ kind: 'vix-picks', report: vixPicksCsv({ name: name, nights: nights, tonight: tonight, sized: sized }), name: name }).rows;
}
