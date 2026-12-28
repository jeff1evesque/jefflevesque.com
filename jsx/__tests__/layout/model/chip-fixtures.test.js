/**
 * chip-fixtures.test.js: what the chip equipment model's fixtures promise (#393),
 * which the pages' tests stand on.
 *
 * From format 20 (#393) the listing has the task of chip equipment moves and its
 * one model, formula-chip-equipment, which says each night whether to buy four
 * stocks on the next trading day. Each call has two results, what the four made
 * sold 3 trading days after the buy day, and 5. Its listing entry, summary,
 * history, track record and calls come as the api answers them and as the real
 * worker reads them, at one of four moments of one made-up story, by how many
 * nights have a 3-day result: none, on Tue Dec 29, 2026; 2, on Wed Jan 6, 2027,
 * and none a 5-day one; 12, on Thu Jan 21, and 10 a 5-day one, with no buy call
 * among them; and 87, on Sat May 8, and 85 a 5-day one, with 18 buy calls.
 *
 * At 87 every number the issue gives comes out as the issue gives it, and every
 * average, at every moment, is what the track record's own rows average to.
 */

import modelReport from '../../../import/worker/model/report.js';
import { marketHoliday } from '../../../import/general/market-calendar.js';
import { buyDay, chipStage, newestNight, sellDay, tradingDaysAfter } from '../../../import/layout/model/scores.js';
import {
    CHIP_MODEL,
    CHIP_TASK,
    MLP_TYPE,
    MODEL_CATEGORIES,
    MODEL_TYPES,
    chipEntry,
    chipHistoryCsv,
    chipHistoryOf,
    chipModelOf,
    chipPicksCsv,
    chipPicksOf,
    chipSummaryOf,
    chipSummaryReport,
    chipToday,
    chipTrackCsv,
    chipTrackOf,
    format16ListingOf,
    format16ListingReport,
    format20ListingOf,
    format20ListingReport,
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

//
// whether every object in `value`, a report as json, has its keys in
// alphabetical order, as the api's files have them (#393)
//
function inKeyOrder(value) {
    if (value === null || typeof value !== 'object') {
        return true;
    }

    const keys = Object.keys(value);

    return (Array.isArray(value) || keys.join() === keys.slice().sort().join()) && Object.values(value).every(inKeyOrder);
}

const VERSION = '20261228_formula-chip-equipment';
const STOCKS = ['AMAT', 'KLAC', 'LRCX', 'TER'];
const NAMES = { AMAT: 'Applied Materials', KLAC: 'KLA', LRCX: 'Lam Research', TER: 'Teradyne' };

//
// the two holds by the names the reports give them (#393), and how many trading
// days each one is
//
const HOLDS = { '3d': 3, '5d': 5 };

//
// the four moments (#393), as the contract the pages are built to gives them: how
// many nights have a 3-day result, and today in New York; the newest night made,
// and how many are made by then; the first and the last night with a result on
// each hold, and how many have one; and which stage each hold is in
//
const MOMENTS = [
    {
        nights: 0,
        today: '2026-12-29',
        newest: '2026-12-28',
        made: 1,
        results: { '3d': [], '5d': [] },
        days: { '3d': 0, '5d': 0 },
        stages: { '3d': 'waiting', '5d': 'waiting' },
    },
    {
        nights: 2,
        today: '2027-01-06',
        newest: '2027-01-05',
        made: 6,
        results: { '3d': ['2026-12-28', '2026-12-29'], '5d': [] },
        days: { '3d': 2, '5d': 0 },
        stages: { '3d': 'no-call', '5d': 'waiting' },
    },
    {
        nights: 12,
        today: '2027-01-21',
        newest: '2027-01-20',
        made: 16,
        results: { '3d': ['2026-12-28', '2027-01-13'], '5d': ['2026-12-28', '2027-01-11'] },
        days: { '3d': 12, '5d': 10 },
        stages: { '3d': 'no-call', '5d': 'no-call' },
    },
    {
        nights: 87,
        today: '2027-05-08',
        newest: '2027-05-07',
        made: 91,
        results: { '3d': ['2026-12-28', '2027-05-03'], '5d': ['2026-12-28', '2027-04-29'] },
        days: { '3d': 87, '5d': 85 },
        stages: { '3d': 'scored', '5d': 'scored' },
    },
];

//
// formula-chip-equipment's entry in the listing as the issue gives it, in part
//
const ISSUE_ENTRY = JSON.parse(`{"name": "formula-chip-equipment", "task": "chip-moves", "type": "formula", "category": "finance", "scored_days": 87,
 "live": {"since": "2026-12-28", "went_live_on": "2026-12-29", "kind": "first"}, "attempts": {"total": 1, "went_live": 1},
 "score": {"call_gain": 0.0098, "call_wins": 0.6667}, "baseline": {"call_gain": 0.0050, "call_wins": 0.6207},
 "holds": {"3d": {"days": 87, "score": {"call_gain": 0.0098, "call_wins": 0.6667}, "baseline": {"call_gain": 0.0050, "call_wins": 0.6207}},
           "5d": {"days": 85, "score": {"call_gain": 0.0135, "call_wins": 0.6111}, "baseline": {"call_gain": 0.0073, "call_wins": 0.5647}}}}`);

//
// what its summary adds, as the issue gives it, cut to one stock, year and night
//
const ISSUE_SUMMARY = JSON.parse(`{"status": "live", "average_days": null, "picks": [{"id": "KLAC", "name": "KLA"}],
 "averages": {"days": 87, "3d_days": 87, "5d_days": 85,
  "model": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098, "call_wins_3d": 0.6667, "call_gain_5d": 0.0135, "call_wins_5d": 0.6111},
  "baseline": {"call_gain": 0.0050, "call_wins": 0.6207, "call_gain_3d": 0.0050, "call_wins_3d": 0.6207, "call_gain_5d": 0.0073, "call_wins_5d": 0.5647},
  "holds": {
   "3d": {"days": 87, "call_nights": 18, "trades": 5, "picks": {"KLAC": {"name": "KLA", "call_gain": 0.0139, "gain": 0.0036}}},
   "5d": {"days": 85, "call_nights": 18, "trades": 5, "picks": {"KLAC": {"name": "KLA", "call_gain": 0.0223, "gain": 0.0047}}}}},
 "check": {"first": "2016-01-04", "last": "2026-12-24", "copies": 1000, "holds": {
   "3d": {"trades": 294, "gain": 0.008834, "wins": 0.598639, "baseline_trades": 2758, "baseline_gain": 0.003363, "baseline_wins": 0.548949,
    "copies_as_good": 0.011, "years": [{"year": 2026, "trades": 22, "gain": 0.024995, "wins": 0.772727, "baseline_gain": 0.000746}]},
   "5d": {"trades": 203, "gain": 0.011253, "wins": 0.600985, "baseline_trades": 2756, "baseline_gain": 0.006202, "baseline_wins": 0.578737,
    "copies_as_good": 0.062, "years": [{"year": 2026, "trades": 15, "gain": 0.011465, "wins": 0.6, "baseline_gain": 0.00276}]}}},
 "trend": [{"day": "2027-04-29",
  "score": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098, "call_wins_3d": 0.6667, "call_gain_5d": 0.0135, "call_wins_5d": 0.6111},
  "baseline": {"call_gain": 0.0055, "call_wins": 0.6353, "call_gain_3d": 0.0055, "call_wins_3d": 0.6353, "call_gain_5d": 0.0073, "call_wins_5d": 0.5647}}]}`);

//
// the header and the lines of its track record and its calls, as the issue gives
// them, and its history's, one row under the columns every history has
//
const ISSUE_TRACK = `day,version,call,stocks,call_gain,call_wins,baseline_call_gain,baseline_call_wins,stocks_3d,call_gain_3d,call_wins_3d,baseline_call_gain_3d,baseline_call_wins_3d,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,stocks_5d,call_gain_5d,call_wins_5d,baseline_call_gain_5d,baseline_call_wins_5d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d
2027-04-19,20261228_formula-chip-equipment,buy,4,0.018,1,0.018,1,4,0.018,1,0.018,1,0.0082,0.0261,0.0174,0.0203,4,0.04635,1,0.04635,1,0.0362,0.0646,0.0279,0.0567
2027-04-29,20261228_formula-chip-equipment,,4,,,-0.012175,0,4,,,-0.012175,0,-0.0096,-0.0044,-0.0305,-0.0042,4,,,-0.001525,0,0.0069,0.0063,-0.0341,0.0148
2027-05-03,20261228_formula-chip-equipment,,4,,,-0.0033,0,4,,,-0.0033,0,0.0011,0.0037,-0.0188,0.0008,,,,,,,,,`.split('\n');
const ISSUE_PICKS = `day,buy_on,sell_on_3d,sell_on_5d,call,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d
2027-05-07,2027-05-10,2027-05-13,2027-05-17,buy,,,,,,,,,,,,
2027-05-03,2027-05-04,2027-05-07,2027-05-11,,0.0011,0.0037,-0.0188,0.0008,-0.0033,false,,,,,,
2027-04-29,2027-04-30,2027-05-05,2027-05-07,,-0.0096,-0.0044,-0.0305,-0.0042,-0.012175,false,0.0069,0.0063,-0.0341,0.0148,-0.001525,false`.split('\n');
const HISTORY = 'day,kind,went_live,reason,attempt\n2026-12-28,first,true,fixed_rule,20261228_formula-chip-equipment';

//
// what the four made after a night on `hold`, averaged, from the `line` a csv has
// for it, by its four stocks' own cells: a share to 6 places, or null where
// they're empty
//
function madeOn(line, hold) {
    const gains = STOCKS.map((id) => numberIn(line[`${id}_gain_${hold}`]));

    return gains.includes(null) ? null : Number((gains.reduce((sum, gain) => sum + gain, 0) / gains.length).toFixed(6));
}

//
// the average of `values`, or null for none
//
function meanOf(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

//
// the two scores over some of a track record's `lines` on `hold` (#393): what the
// four made, averaged, and the share of the lines they made money on
//
function scoresOver(lines, hold) {
    const made = lines.map((line) => madeOn(line, hold));

    return { call_gain: meanOf(made), call_wins: meanOf(made.map((gain) => (gain > 0 ? 1 : 0))) };
}

//
// those of a track record's `lines` with a result on `hold`, and those of them
// with a buy call
//
function scoredIn(lines, hold) {
    const scored = lines.filter((line) => madeOn(line, hold) !== null);

    return [scored, scored.filter((line) => line.call === 'buy')];
}

//
// how many separate trades some buy calls' `lines`, oldest first, make on `hold`:
// the next one counts once it's bought after the last one counted was sold
//
function separateTrades(lines, hold) {
    const counted = [];

    lines.forEach((line) => {
        const last = counted[counted.length - 1];

        if (!last || buyDay(line.day) > sellDay(last.day, HOLDS[hold])) {
            counted.push(line);
        }
    });

    return counted.length;
}

//
// that `value` is `expected` to 4 places, as the api writes an average, or null
// where there's none: a number of 4 places, at most half a step from it, and
// from an average halfway between two of them exactly that, 0.0226 for 0.02265
//
function expectClose(value, expected) {
    if (expected === null) {
        expect(value).toBeNull();
    } else {
        expect(value).toBe(Number(value.toFixed(4)));
        expect(Math.abs(value - expected)).toBeLessThan(0.0000500001);
    }
}

//
// that `set`, scores as the listing or the summary writes them, are `expected`'s
// two under their plain names, or under those ending `end`
//
function expectScores(set, expected, end = '') {
    Object.keys(expected).forEach((score) => expectClose(set[score + end], expected[score]));
}

//
// a set of scores as the worker reads this model's from the listing: its two, and
// the ones every model's set has, null
//
function read(gain, wins) {
    return {
        loss: null,
        auc_up: null,
        auc_beats: null,
        acc_up: null,
        up_log_loss: null,
        beats_log_loss: null,
        move_pinball: null,
        call_gain: gain,
        call_wins: wins,
    };
}

describe('CHIP_TASK and CHIP_MODEL (#393)', () => {
    it('name the task and its one model as the issue does, scored on its two scores, with a description that says what is bought, when, and when it is sold', () => {
        expect(CHIP_TASK).toEqual({
            id: 'chip-moves',
            name: 'Chip equipment moves',
            description: 'When to buy four makers of chip equipment, Applied Materials, KLA, Lam Research and Teradyne: at the 9:40 AM ask on the next trading day, to sell at the 3:40 PM bid 3 or 5 trading days later. Called every night, and scored on each hold once its sell day’s prices are in.',
            scores: ['call_gain', 'call_wins'],
        });
        expect(CHIP_MODEL).toBe('formula-chip-equipment');
    });
});

describe('the four moments (#393)', () => {
    it('are each the morning after the newest night made, 87 unless given', () => {
        MOMENTS.forEach(({ nights, today, newest }) => {
            expect(chipToday(nights)).toBe(today);
            expect(newestNight(today)).toBe(newest);
            expect(chipPicksOf({ nights: nights })[0].day).toBe(newest);
        });
        expect(chipToday()).toBe('2027-05-08');
    });

    it('have the results in by then on each hold: none with 0, 3-day ones alone with 2, 12 and 10 with 12, and 87 and 85 with 87', () => {
        MOMENTS.forEach(({ nights, results, days }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights }));
            const { holds, scored_days: scoredDays } = chipEntry({ nights: nights });
            const { averages } = chipSummaryReport({ nights: nights });

            expect(lines).toHaveLength(nights);
            expect(scoredDays).toBe(nights);
            Object.keys(HOLDS).forEach((hold) => {
                const [scored] = scoredIn(lines, hold);

                expect(scored).toHaveLength(days[hold]);
                expect(scored.length ? [scored[0].day, scored[scored.length - 1].day] : []).toEqual(results[hold]);
                expect([holds[hold].days, averages.holds[hold].days, averages[`${hold}_days`]]).toEqual([days[hold], days[hold], days[hold]]);
            });
            expect(averages.days).toBe(nights);
        });
    });

    it('put each hold in its own stage: both waiting with 0, 5 days alone waiting with 2, both with no buy call with 12, and both scored with 87', () => {
        MOMENTS.forEach(({ nights, stages }) => {
            const model = chipModelOf({ nights: nights });

            expect({ '3d': chipStage(model, 3), '5d': chipStage(model, 5) }).toEqual(stages);
        });
    });

    it('are one story: a night\'s call is the same at every moment, and so is each result once it is in', () => {
        const last = Object.fromEntries(linesOf(chipTrackCsv()).map((line) => [line.day, line]));
        const picked = Object.fromEntries(linesOf(chipPicksCsv()).map((line) => [line.day, line]));

        MOMENTS.forEach(({ nights }) => {
            linesOf(chipTrackCsv({ nights: nights })).forEach((line) => {
                Object.keys(line).filter((column) => line[column] !== '').forEach((column) => expect(line[column]).toBe(last[line.day][column]));
            });
            linesOf(chipPicksCsv({ nights: nights })).forEach((line) => {
                const call = last[line.day] || picked[line.day];

                expect(line.call).toBe(call.call);
                ['3d', '5d'].filter((hold) => madeOn(line, hold) !== null).forEach((hold) => expect(madeOn(line, hold)).toBe(madeOn(call, hold)));
            });
        });
    });

    it('default to the last of them, 87 nights, for the model, its summary, its track record and its calls', () => {
        [chipEntry, chipModelOf, chipSummaryReport, chipSummaryOf, chipTrackCsv, chipTrackOf, chipPicksCsv, chipPicksOf]
            .forEach((build) => expect(build()).toEqual(build({ nights: 87 })));
    });
});

describe('the nights of the chip equipment model (#393)', () => {
    const track = linesOf(chipTrackCsv());
    const picks = linesOf(chipPicksCsv());

    it('are every trading day from Mon Dec 28, 2026 to Fri May 7, 2027, one after another on the market\'s calendar, none missed, the holidays among them passed over', () => {
        const scored = track.map((line) => line.day);
        const days = scored.concat(picks.map((line) => line.day).filter((day) => !scored.includes(day)).sort());

        expect(days).toHaveLength(91);
        expect([days[0], days[90]]).toEqual(['2026-12-28', '2027-05-07']);
        days.forEach((day) => expect(opens(day)).toBe(true));
        days.slice(1).forEach((day, at) => expect(day).toBe(tradingDaysAfter(days[at], 1)));
        ['2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26'].forEach((day) => {
            expect(marketHoliday(day)).toBeTruthy();
            expect(days).not.toContain(day);
        });
    });

    it('are each bought on the next trading day and sold 3 and 5 trading days after that, Dec 28\'s past New Year\'s Day, on Mon Jan 4 and Wed Jan 6', () => {
        MOMENTS.forEach(({ nights }) => {
            linesOf(chipPicksCsv({ nights: nights })).forEach((line) => {
                expect([line.buy_on, line.sell_on_3d, line.sell_on_5d]).toEqual([buyDay(line.day), sellDay(line.day, 3), sellDay(line.day, 5)]);
                expect([line.sell_on_3d, line.sell_on_5d]).toEqual([tradingDaysAfter(line.buy_on, 3), tradingDaysAfter(line.buy_on, 5)]);
                [line.buy_on, line.sell_on_3d, line.sell_on_5d].forEach((day) => expect(opens(day)).toBe(true));
            });
        });
        expect(linesOf(chipPicksCsv({ nights: 0 }))[0]).toMatchObject({ day: '2026-12-28', buy_on: '2026-12-29', sell_on_3d: '2027-01-04', sell_on_5d: '2027-01-06' });
    });

    it('have a result on a hold once its sell day is over, by the newest night, and not a day before', () => {
        MOMENTS.forEach(({ nights, newest }) => {
            linesOf(chipPicksCsv({ nights: nights })).forEach((line) => {
                expect(madeOn(line, '3d') !== null).toBe(line.sell_on_3d <= newest);
                expect(madeOn(line, '5d') !== null).toBe(line.sell_on_5d <= newest);
            });
        });
    });

    it('have 18 buy calls with a result by the last moment, and May 7\'s, the newest, with none yet; and no buy call at all at the three before it', () => {
        const callsIn = (lines) => lines.filter((line) => line.call !== '').map((line) => line.call);

        expect(callsIn(track)).toEqual(Array(18).fill('buy'));
        expect(picks.filter((line) => line.gain_3d === '').map((line) => [line.day, line.call]))
            .toEqual([['2027-05-07', 'buy'], ['2027-05-06', ''], ['2027-05-05', ''], ['2027-05-04', '']]);
        [0, 2, 12].forEach((nights) => {
            expect(callsIn(linesOf(chipTrackCsv({ nights: nights })).concat(linesOf(chipPicksCsv({ nights: nights }))))).toEqual([]);
        });
    });

    it('make money on 54 of 87 nights over 3 days and 12 of the 18 buy calls, on 48 of 85 over 5 and 11 of the same 18, and 5 separate trades on both', () => {
        const gainsIn = (lines, hold) => lines.filter((line) => madeOn(line, hold) > 0).length;
        const counts = Object.keys(HOLDS).map((hold) => {
            const [scored, calls] = scoredIn(track, hold);

            return [gainsIn(scored, hold), scored.length, gainsIn(calls, hold), calls.length, separateTrades(calls, hold)];
        });

        expect(counts).toEqual([[54, 87, 12, 18, 5], [48, 85, 11, 18, 5]]);
        expect(gainsIn(track.slice(0, 85), '3d')).toBe(54);
    });

    it('have the results the pages\' tests rely on: a gain on both holds on Dec 29, the issue\'s on Apr 19 and Apr 29, and a loss over 3 days alone on Apr 30 and May 3', () => {
        const on = (day) => {
            const line = track.find((each) => each.day === day);

            return [line.call, madeOn(line, '3d'), madeOn(line, '5d')];
        };
        const [call, three, five] = on('2026-12-29');
        const [noCall, loss, notIn] = on('2027-04-30');

        expect(call).toBe('');
        expect(three).toBeGreaterThan(0);
        expect(five).toBeGreaterThan(0);
        expect(on('2027-04-19')).toEqual(['buy', 0.018, 0.04635]);
        expect(on('2027-04-29')).toEqual(['', -0.012175, -0.001525]);
        expect([noCall, notIn]).toEqual(['', null]);
        expect(loss).toBeLessThan(0);
        expect(on('2027-05-03')).toEqual(['', -0.0033, null]);
    });

    it('have no gain of exactly nothing, and none that prints on the edge between two tenths of a percent, so every way of rounding one prints it alike', () => {
        track.forEach((line) => {
            Object.keys(HOLDS).map((hold) => madeOn(line, hold)).filter((gain) => gain !== null).forEach((gain) => {
                expect(Math.abs(gain)).toBeGreaterThanOrEqual(0.001);
                expect(Math.round(Math.abs(gain) * 1000000) % 1000).not.toBe(500);
            });
        });
    });
});

describe('chipEntry and chipModelOf (#393)', () => {
    it('is the issue\'s entry before the worker reads it, field by field: a formula in finance, started Dec 28, 2026 and live since the next morning, 1 of 1 attempts, never down', () => {
        const entry = chipEntry();

        expect(entry).toMatchObject(ISSUE_ENTRY);
        expect(without(entry, Object.keys(ISSUE_ENTRY))).toEqual({
            description: 'Formula that says each night whether to buy four makers of chip equipment on the next trading day, scored over 3 and 5 trading days',
            started: '2026-12-28',
            retired: null,
            down: null,
            behind: [],
        });
        expect(entry.live).toEqual({ ...ISSUE_ENTRY.live, version: VERSION, fine_tune: null, days: null, held_out: null });
        expect(entry.holds).toEqual(ISSUE_ENTRY.holds);
    });

    it('gives its score and its baseline the four scores every model has too, always null, and its holds\' its own two alone', () => {
        const others = { loss: null, auc_up: null, auc_beats: null, acc_up: null };

        MOMENTS.slice(1).forEach(({ nights }) => {
            const entry = chipEntry({ nights: nights });

            expect([entry.score, entry.baseline]).toEqual([{ ...others, ...entry.holds['3d'].score }, { ...others, ...entry.holds['3d'].baseline }]);
            expect(Object.keys(entry.holds['3d'].score)).toEqual(CHIP_TASK.scores);
        });
    });

    it('has null in place of a score and a baseline before a hold\'s first result, and its two null beside the baseline\'s numbers before a buy call has one', () => {
        const none = { call_gain: null, call_wins: null };
        const waiting = { days: 0, score: null, baseline: null };

        expect(chipEntry({ nights: 0 })).toMatchObject({ scored_days: 0, score: null, baseline: null, holds: { '3d': waiting, '5d': waiting } });
        expect(chipEntry({ nights: 2 })).toMatchObject({
            score: none,
            baseline: { call_gain: 0.003, call_wins: 0.5 },
            holds: { '3d': { days: 2, score: none, baseline: { call_gain: 0.003, call_wins: 0.5 } }, '5d': waiting },
        });
        expect(chipEntry({ nights: 12 }).holds).toEqual({
            '3d': { days: 12, score: none, baseline: { call_gain: 0.0044, call_wins: 0.5833 } },
            '5d': { days: 10, score: none, baseline: { call_gain: 0.0121, call_wins: 0.6 } },
        });
    });

    it('is the same at every moment but for its scores and its count of nights', () => {
        const same = (nights) => without(chipEntry({ nights: nights }), ['scored_days', 'score', 'baseline', 'holds']);

        MOMENTS.forEach(({ nights }) => expect(same(nights)).toEqual(same(87)));
    });

    it('is read by the real worker on its 3-day and 5-day holds, with the listing\'s 20 days before it is no longer New', () => {
        const model = chipModelOf();

        expect(model).toEqual({
            name: 'formula-chip-equipment',
            task: 'chip-moves',
            type: 'formula',
            category: 'finance',
            description: chipEntry().description,
            started: '2026-12-28',
            retired: null,
            scored_days: 87,
            average_days: 20,
            live: { since: '2026-12-28', went_live_on: '2026-12-29', kind: 'first', days: null, fine_tune: null },
            attempts: { total: 1, went_live: 1 },
            score: read(0.0098, 0.6667),
            baseline: read(0.005, 0.6207),
            down: null,
            behind: [],
            holds: {
                '3d': { days: 87, score: read(0.0098, 0.6667), baseline: read(0.005, 0.6207) },
                '5d': { days: 85, score: read(0.0135, 0.6111), baseline: read(0.0073, 0.5647) },
            },
        });
        MOMENTS.forEach(({ nights }) => {
            const models = run({ kind: 'list', report: format20ListingReport({ nights: nights }) }).models;

            expect(chipModelOf({ nights: nights })).toEqual(models.find((each) => each.name === CHIP_MODEL));
        });
    });

    it('keeps the nulls of the first moments through the worker', () => {
        const [none, two, twelve] = [0, 2, 12].map((nights) => chipModelOf({ nights: nights }));
        const waiting = { days: 0, score: null, baseline: null };

        expect([none.score, none.baseline, none.holds]).toEqual([null, null, { '3d': waiting, '5d': waiting }]);
        expect([two.score, two.baseline, two.holds['5d']]).toEqual([read(null, null), read(0.003, 0.5), waiting]);
        expect(twelve.holds).toEqual({
            '3d': { days: 12, score: read(null, null), baseline: read(0.0044, 0.5833) },
            '5d': { days: 10, score: read(null, null), baseline: read(0.0121, 0.6) },
        });
    });

    it('takes overrides in place of any field, and leaves the rest', () => {
        expect(chipModelOf({ retired: '2027-04-30' })).toEqual({ ...chipModelOf(), retired: '2027-04-30' });
        expect(chipModelOf({ nights: 12, name: 'another', attempts: null })).toEqual({ ...chipModelOf({ nights: 12 }), name: 'another', attempts: null });
    });
});

describe('format20ListingReport and format20ListingOf (#393)', () => {
    it('is written as the api writes it: format 16\'s listing with the task first, its tasks in the order of their ids, and the model\'s entry last', () => {
        const sixteen = format16ListingReport();

        [{}, { nights: 0 }].forEach((moment) => {
            const report = format20ListingReport(moment);

            expect(report).toEqual({
                ...sixteen,
                format_version: 20,
                tasks: [CHIP_TASK].concat(sixteen.tasks),
                models: sixteen.models.concat([chipEntry(moment)]),
            });
            expect(report.tasks.map((task) => task.id)).toEqual(report.tasks.map((task) => task.id).sort());
        });
    });

    it('is read by the real worker with every other model exactly as format 16 has it, and this one as chipModelOf does', () => {
        const sixteen = format16ListingOf();

        [{}, { nights: 0 }].forEach((moment) => {
            const listing = format20ListingOf(moment);

            expect([listing.format_version, listing.average_days]).toEqual([20, 20]);
            expect([listing.types, listing.categories]).toEqual([MODEL_TYPES.concat([MLP_TYPE]), MODEL_CATEGORIES]);
            expect(listing.tasks).toEqual([CHIP_TASK].concat(sixteen.tasks));
            expect(listing.models).toEqual(sixteen.models.concat([chipModelOf(moment)]));
        });
    });
});

describe('chipSummaryReport and chipSummaryOf (#393)', () => {
    it('has the entry\'s fields, and the issue\'s: every number of its example, at its stock, its year and its night', () => {
        const report = chipSummaryReport();
        const added = ['picks', 'status', 'average_days', 'averages', 'check', 'trend'];
        const cut = (hold) => ({ ...report.check.holds[hold], years: report.check.holds[hold].years.filter((year) => year.year === 2026) });

        expect(without(report, added)).toEqual(chipEntry());
        expect([report.status, report.average_days]).toEqual([ISSUE_SUMMARY.status, ISSUE_SUMMARY.average_days]);
        expect(report.picks.filter((pick) => pick.id === 'KLAC')).toEqual(ISSUE_SUMMARY.picks);
        expect(report.averages).toMatchObject(ISSUE_SUMMARY.averages);
        expect(without(report.averages, ['holds'])).toEqual(without(ISSUE_SUMMARY.averages, ['holds']));
        expect(without(report.check, ['passes', 'recent', 'holds'])).toEqual(without(ISSUE_SUMMARY.check, ['holds']));
        expect({ '3d': cut('3d'), '5d': cut('5d') }).toEqual(ISSUE_SUMMARY.check.holds);
        expect(report.trend.filter((entry) => entry.day === '2027-04-29')).toEqual(ISSUE_SUMMARY.trend);
    });

    it('has the keys of every object in alphabetical order, as the api\'s file does, at every moment', () => {
        MOMENTS.forEach(({ nights }) => expect(inKeyOrder(chipSummaryReport({ nights: nights }))).toBe(true));
    });

    it('names all four stocks, in the order of their tickers, each with its average gain on the buy calls and on every night of both holds', () => {
        const { picks, averages } = chipSummaryReport();
        const figures = (hold) => Object.entries(averages.holds[hold].picks).map(([id, pick]) => [id, pick.name, pick.call_gain, pick.gain]);

        expect(picks).toEqual(STOCKS.map((id) => ({ id: id, name: NAMES[id] })));
        expect(figures('3d')).toEqual([['AMAT', 'Applied Materials', 0.0081, 0.0052], ['KLAC', 'KLA', 0.0139, 0.0036], ['LRCX', 'Lam Research', 0.0094, 0.0061], ['TER', 'Teradyne', 0.0078, 0.0051]]);
        expect(figures('5d')).toEqual([['AMAT', 'Applied Materials', 0.0112, 0.0081], ['KLAC', 'KLA', 0.0223, 0.0047], ['LRCX', 'Lam Research', 0.0096, 0.0088], ['TER', 'Teradyne', 0.0109, 0.0076]]);
    });

    it('averages what the track record\'s own rows average to, at every moment: the listing\'s scores, the summary\'s, its counts and each stock\'s', () => {
        MOMENTS.forEach(({ nights }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights }));
            const entry = chipEntry({ nights: nights });
            const { averages } = chipSummaryReport({ nights: nights });

            Object.keys(HOLDS).forEach((hold) => {
                const [scored, calls] = scoredIn(lines, hold);
                const { picks, call_nights: callNights, trades } = averages.holds[hold];

                [['score', 'model', calls], ['baseline', 'baseline', scored]].forEach(([set, name, over]) => {
                    const expected = scoresOver(over, hold);

                    if (scored.length) {
                        expectScores(entry.holds[hold][set], expected);
                    } else {
                        expect(entry.holds[hold][set]).toBeNull();
                    }

                    expectScores(averages[name], expected, `_${hold}`);

                    if (hold === '3d') {
                        expectScores(averages[name], expected);
                    }
                });
                expect([callNights, trades]).toEqual([calls.length, separateTrades(calls, hold)]);
                STOCKS.forEach((id) => {
                    const over = (some) => meanOf(some.map((line) => numberIn(line[`${id}_gain_${hold}`])));

                    expectClose(picks[id].call_gain, over(calls));
                    expectClose(picks[id].gain, over(scored));
                });
            });
        });
    });

    it('has a trend of the newest 60 nights with a 3-day result, each averaged over every row of the track record up to it, and null over 5 days on the newest two, whose 5-day result is not in', () => {
        MOMENTS.forEach(({ nights }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights }));
            const { trend } = chipSummaryReport({ nights: nights });
            const before = lines.length - trend.length;

            expect(trend.map((entry) => entry.day)).toEqual(lines.slice(-60).map((line) => line.day));
            trend.forEach((entry, at) => {
                const upTo = lines.slice(0, before + at + 1);
                const isIn = madeOn(upTo[upTo.length - 1], '5d') !== null;

                Object.keys(HOLDS).forEach((hold) => {
                    const [scored, calls] = scoredIn(hold === '3d' || isIn ? upTo : [], hold);

                    expectScores(entry.score, scoresOver(calls, hold), `_${hold}`);
                    expectScores(entry.baseline, scoresOver(scored, hold), `_${hold}`);
                });
                CHIP_TASK.scores.forEach((score) => {
                    expect([entry.score[score], entry.baseline[score]]).toEqual([entry.score[`${score}_3d`], entry.baseline[`${score}_3d`]]);
                });
                expect(entry.baseline.call_gain_5d === null).toBe(at >= trend.length - 2);
            });
        });

        const { trend } = chipSummaryReport();

        expect([trend.length, trend[0].day, trend[59].day]).toEqual([60, '2027-02-05', '2027-05-03']);
        trend.forEach((entry) => expect(entry.score.call_gain).not.toBeNull());
    });

    it('is New until 20 nights have a 3-day result, and says no number of days its averages take in', () => {
        expect([0, 2, 12, 19, 20, 87].map((nights) => chipSummaryReport({ nights: nights }).status)).toEqual(['new', 'new', 'new', 'new', 'live', 'live']);
        MOMENTS.forEach(({ nights }) => expect(chipSummaryReport({ nights: nights }).average_days).toBeNull());
    });

    it('has a test on past years, the same at every moment, whose eleven years add up to its totals on each hold, 2022 the one with a loss', () => {
        const { check } = chipSummaryReport();
        const totals = { '3d': [294, 176, 0.008834], '5d': [203, 122, 0.011253] };

        MOMENTS.forEach(({ nights }) => expect(chipSummaryReport({ nights: nights }).check).toEqual(check));
        [check.passes, check.recent].forEach((value) => expect(typeof value).toBe('number'));
        Object.keys(HOLDS).forEach((hold) => {
            const { years, trades, gain, wins } = check.holds[hold];
            const sum = (of) => years.reduce((total, year) => total + of(year), 0);

            expect(years.map((year) => year.year)).toEqual([2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
            expect([sum((year) => year.trades), sum((year) => Math.round(year.wins * year.trades)), Number((sum((year) => year.gain * year.trades) / trades).toFixed(6))]).toEqual(totals[hold]);
            expect([trades, Math.round(wins * trades), gain]).toEqual(totals[hold]);
            years.forEach((year) => expect(year.wins).toBeCloseTo(Math.round(year.wins * year.trades) / year.trades, 6));
            expect(years.filter((year) => year.gain < 0).map((year) => year.year)).toEqual([2022]);
        });
    });

    it('is read by the real worker as the pages draw it, both holds\' averages together, without the entry\'s fields or the test\'s passes and recent', () => {
        const report = chipSummaryReport();
        const summary = chipSummaryOf();
        const picksOf = (hold) => report.averages.holds[hold].picks;

        expect(without(summary, ['trend'])).toEqual({
            status: 'live',
            average_days: null,
            picks: STOCKS.map((id) => ({ id: id, name: NAMES[id] })),
            averages: {
                days: 87,
                holds: {
                    '3d': { days: 87, call_nights: 18, trades: 5, score: { call_gain: 0.0098, call_wins: 0.6667 }, baseline: { call_gain: 0.005, call_wins: 0.6207 }, picks: picksOf('3d') },
                    '5d': { days: 85, call_nights: 18, trades: 5, score: { call_gain: 0.0135, call_wins: 0.6111 }, baseline: { call_gain: 0.0073, call_wins: 0.5647 }, picks: picksOf('5d') },
                },
            },
            check: without(report.check, ['passes', 'recent']),
        });
        expect(summary.trend).toHaveLength(60);
        expect(summary.trend[57]).toEqual({
            day: '2027-04-29',
            call_gain: 0.0098,
            call_wins: 0.6667,
            baseline_call_gain: 0.0055,
            baseline_call_wins: 0.6353,
            call_gain_3d: 0.0098,
            call_wins_3d: 0.6667,
            baseline_call_gain_3d: 0.0055,
            baseline_call_wins_3d: 0.6353,
            call_gain_5d: 0.0135,
            call_wins_5d: 0.6111,
            baseline_call_gain_5d: 0.0073,
            baseline_call_wins_5d: 0.5647,
        });
        MOMENTS.forEach(({ nights }) => {
            expect(chipSummaryOf({ nights: nights })).toEqual(run({ kind: 'summary', report: chipSummaryReport({ nights: nights }), name: CHIP_MODEL }).summary);
        });
    });

    it('has no scores on a hold before its first result, the baseline\'s alone before a buy call has one, and no trend before a night has one', () => {
        const [none, two, twelve] = [0, 2, 12].map((nights) => chipSummaryOf({ nights: nights }));
        const scoresOn = (summary, hold) => [summary.averages.holds[hold].days, summary.averages.holds[hold].score, summary.averages.holds[hold].baseline];

        [none, two, twelve].forEach((summary) => {
            Object.keys(HOLDS).forEach((hold) => {
                const { call_nights: callNights, trades, picks } = summary.averages.holds[hold];

                expect([callNights, trades]).toEqual([0, 0]);
                STOCKS.forEach((id) => expect([picks[id].name, picks[id].call_gain]).toEqual([NAMES[id], null]));
            });
            expect(summary.check).toEqual(chipSummaryOf().check);
        });
        expect([scoresOn(none, '3d'), scoresOn(none, '5d'), none.trend]).toEqual([[0, null, null], [0, null, null], []]);
        expect([scoresOn(two, '3d'), scoresOn(two, '5d'), two.trend.length]).toEqual([[2, null, { call_gain: 0.003, call_wins: 0.5 }], [0, null, null], 2]);
        expect([scoresOn(twelve, '3d'), scoresOn(twelve, '5d'), twelve.trend.length])
            .toEqual([[12, null, { call_gain: 0.0044, call_wins: 0.5833 }], [10, null, { call_gain: 0.0121, call_wins: 0.6 }], 12]);
        STOCKS.forEach((id) => expect([none.averages.holds['3d'].picks[id].gain, two.averages.holds['5d'].picks[id].gain]).toEqual([null, null]));
    });
});

describe('chipTrackCsv and chipTrackOf (#393)', () => {
    it('writes the issue\'s lines exactly, under the issue\'s columns, and with no nights its header alone', () => {
        const lines = chipTrackCsv().split('\n');

        expect(lines[0]).toBe(ISSUE_TRACK[0]);
        expect(ISSUE_TRACK.slice(1).map((line) => lines.find((each) => each.startsWith(line.slice(0, 10))))).toEqual(ISSUE_TRACK.slice(1));
        expect(chipTrackCsv({ nights: 0 })).toBe(ISSUE_TRACK[0]);
        expect(chipTrackOf({ nights: 0 })).toEqual([]);
    });

    it('gives each hold the average of its four stocks\' gains, and whether it is one, in the baseline\'s cells on every night and in the call\'s on a night with a buy call alone, the plain columns the 3-day hold\'s again', () => {
        linesOf(chipTrackCsv()).forEach((line) => {
            expect(line.version).toBe(VERSION);
            expect(['buy', '']).toContain(line.call);
            Object.keys(HOLDS).forEach((hold) => {
                const made = madeOn(line, hold);
                const cells = made === null ? ['', ''] : [String(made), made > 0 ? '1' : '0'];

                expect(line[`stocks_${hold}`]).toBe(made === null ? '' : '4');
                expect([line[`baseline_call_gain_${hold}`], line[`baseline_call_wins_${hold}`]]).toEqual(cells);
                expect([line[`call_gain_${hold}`], line[`call_wins_${hold}`]]).toEqual(line.call === 'buy' ? cells : ['', '']);
            });
            ['stocks', 'call_gain', 'call_wins', 'baseline_call_gain', 'baseline_call_wins'].forEach((column) => expect(line[column]).toBe(line[`${column}_3d`]));
        });
    });

    it('is the real worker\'s reading of its csv, line by line: the call, how many of the four have a gain, and what they made', () => {
        MOMENTS.forEach(({ nights }) => {
            const csv = chipTrackCsv({ nights: nights });
            const rows = chipTrackOf({ nights: nights });

            expect(rows).toEqual(run({ kind: 'track-record', report: csv, name: CHIP_MODEL, average_days: 20 }).rows);
            expect(rows).toHaveLength(nights);
            linesOf(csv).forEach((line, at) => {
                const row = rows[at];

                expect([row.day, row.version, row.call]).toEqual([line.day, VERSION, line.call || null]);
                expect([row.stocks, row.stocks_3d, row.stocks_5d]).toEqual([line.stocks, line.stocks_3d, line.stocks_5d].map(numberIn));
                ['', '_3d', '_5d'].forEach((end) => {
                    CHIP_TASK.scores.forEach((score) => {
                        expect(row.score[score + end]).toBe(numberIn(line[score + end]));
                        expect(row.baseline[score + end]).toBe(numberIn(line[`baseline_${score}${end}`]));
                    });
                });
            });
        });
    });

    it('is averaged by the worker over every row up to each night with a result on the hold, not the last 20, so its newest row has the listing\'s scores', () => {
        MOMENTS.filter(({ nights }) => nights).forEach(({ nights }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights }));
            const rows = chipTrackOf({ nights: nights });
            const { holds } = chipEntry({ nights: nights });
            const newest = rows[rows.length - 1];

            rows.forEach((row, at) => {
                Object.keys(HOLDS).forEach((hold) => {
                    const [scored, calls] = scoredIn(lines.slice(0, at + 1), hold);

                    [['average', calls], ['baseline_average', scored]].forEach(([set, over]) => {
                        const expected = scoresOver(over, hold);

                        CHIP_TASK.scores.forEach((score) => {
                            const value = row[set][`${score}_${hold}`];

                            expect(value === null ? null : Number(value.toFixed(9))).toBe(expected[score] === null ? null : Number(expected[score].toFixed(9)));
                            expect(row[`${set}_counts`][`${score}_${hold}`]).toBe(over.length);
                        });
                    });
                });
            });
            Object.keys(HOLDS).filter((hold) => holds[hold].score).forEach((hold) => {
                expectScores(holds[hold].score, scoresOver(scoredIn(lines, hold)[1], hold));
                CHIP_TASK.scores.forEach((score) => {
                    expectClose(holds[hold].score[score], newest.average[`${score}_${hold}`]);
                    expectClose(holds[hold].baseline[score], newest.baseline_average[`${score}_${hold}`]);
                });
            });
        });
    });
});

describe('chipHistoryCsv and chipHistoryOf (#393)', () => {
    it('is one row, of the one version there is, which went live, under the columns every history has', () => {
        expect(chipHistoryCsv()).toBe(HISTORY);
        expect(chipHistoryOf()).toEqual(run({ kind: 'history', report: HISTORY, name: CHIP_MODEL }).rows);
        expect(chipHistoryOf()).toHaveLength(1);
        expect(chipHistoryOf()[0]).toMatchObject({ day: '2026-12-28', went_live: true, version: VERSION });
        expect(chipHistoryOf()[0].tested).toBe(chipModelOf().live.went_live_on);
    });
});

describe('chipPicksCsv and chipPicksOf (#393)', () => {
    it('writes the issue\'s lines exactly, under the issue\'s columns, the newest first', () => {
        const lines = chipPicksCsv().split('\n');

        expect(lines[0]).toBe(ISSUE_PICKS[0]);
        expect(lines[1]).toBe(ISSUE_PICKS[1]);
        expect(ISSUE_PICKS.slice(1).map((line) => lines.find((each) => each.startsWith(line.slice(0, 10))))).toEqual(ISSUE_PICKS.slice(1));
    });

    it('holds the newest 60 nights, or every one made while there are fewer, one trading day after another', () => {
        MOMENTS.forEach(({ nights, newest, made }) => {
            const days = chipPicksOf({ nights: nights }).map((row) => row.day);

            expect(days).toHaveLength(Math.min(made, 60));
            expect(days[0]).toBe(newest);
            days.slice(1).forEach((day, at) => expect(tradingDaysAfter(day, 1)).toBe(days[at]));
        });
        expect(chipPicksOf()[59].day).toBe('2027-02-11');
        expect(chipPicksOf({ nights: 12 })[15].day).toBe('2026-12-28');
    });

    it('has tonight\'s call at each moment: a buy call for Mon May 10 with 87, and before it none, for Tue Dec 29, Wed Jan 6 and Thu Jan 21', () => {
        const tonight = MOMENTS.map(({ nights }) => chipPicksOf({ nights: nights })[0]);

        expect(tonight.map((row) => [row.call, row.buy_on])).toEqual([[null, '2026-12-29'], [null, '2027-01-06'], [null, '2027-01-21'], ['buy', '2027-05-10']]);
        expect(tonight[3]).toEqual({
            day: '2027-05-07',
            buy_on: '2027-05-10',
            sell_on_3d: '2027-05-13',
            sell_on_5d: '2027-05-17',
            call: 'buy',
            gain_3d: null,
            won_3d: null,
            gain_5d: null,
            won_5d: null,
        });
    });

    it('is the real worker\'s reading of its csv, line by line, each result the average of its four stocks\' gains and whether that made money', () => {
        MOMENTS.forEach(({ nights }) => {
            const csv = chipPicksCsv({ nights: nights });
            const rows = chipPicksOf({ nights: nights });

            expect(rows).toEqual(run({ kind: 'chip-picks', report: csv, name: CHIP_MODEL }).rows);
            linesOf(csv).forEach((line, at) => {
                const [three, five] = [madeOn(line, '3d'), madeOn(line, '5d')];

                expect(rows[at]).toEqual({
                    day: line.day,
                    buy_on: line.buy_on,
                    sell_on_3d: line.sell_on_3d,
                    sell_on_5d: line.sell_on_5d,
                    call: line.call || null,
                    gain_3d: three,
                    won_3d: three === null ? null : three > 0,
                    gain_5d: five,
                    won_5d: five === null ? null : five > 0,
                });
            });
        });
    });

    it('agrees with the track record on every night both have: its call, each stock\'s gain, and what the four made', () => {
        MOMENTS.forEach(({ nights }) => {
            const track = Object.fromEntries(linesOf(chipTrackCsv({ nights: nights })).map((line) => [line.day, line]));

            linesOf(chipPicksCsv({ nights: nights })).forEach((line) => {
                const row = track[line.day];

                expect(Boolean(row)).toBe(line.gain_3d !== '');
                Object.keys(HOLDS).filter(() => row).forEach((hold) => {
                    expect([line.call, line[`gain_${hold}`]]).toEqual([row.call, row[`baseline_call_gain_${hold}`]]);
                    STOCKS.forEach((id) => expect(line[`${id}_gain_${hold}`]).toBe(row[`${id}_gain_${hold}`]));
                });
            });
        });
    });
});

describe('every chip equipment builder (#393)', () => {
    it('answers plain json, with nothing in it a file could not hold: no undefined, no NaN and no negative zero', () => {
        MOMENTS.forEach(({ nights }) => {
            [chipEntry, chipSummaryReport].forEach((build) => {
                const report = build({ nights: nights });

                expect(JSON.parse(JSON.stringify(report))).toStrictEqual(report);
            });
        });
    });

    it('hands out its own copy each time, so a test can change what it is given and leave the next one\'s as it was', () => {
        const entry = chipEntry();
        const summary = chipSummaryReport();
        const listing = format20ListingReport();
        const before = [entry, summary, listing].map((report) => JSON.stringify(report));

        entry.holds['3d'].score.call_gain = 1;
        entry.live.since = '';
        summary.averages.holds['5d'].picks.KLAC.gain = 1;
        summary.check.holds['3d'].years.pop();
        summary.picks[0].name = '';
        listing.tasks[0].scores.pop();
        listing.models.pop();

        expect([chipEntry(), chipSummaryReport(), format20ListingReport()].map((report) => JSON.stringify(report))).toEqual(before);
    });
});
