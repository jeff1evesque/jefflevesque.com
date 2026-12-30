/**
 * chip-fixtures.test.js: what the chip equipment model's fixtures promise (#393),
 * which the pages' tests stand on.
 *
 * From format 20 (#393) the listing has the task of chip equipment moves and its
 * one model, formula-chip-equipment, which says each night whether to buy four
 * stocks on the next trading day. Each call has two results, what the four made
 * sold 3 trading days after the buy day, and 5. From format 21 it has a third,
 * sold after 20, and beside it what one call option on each of the four made over
 * the same days (#395). Its listing entry, summary, history, track record and
 * calls come as the api answers them and as the real worker reads them, in either
 * format, at one of six moments of one made-up story, by how many nights have a
 * 3-day result:
 *
 *     nights    today                5-day    20-day    buy calls with a result
 *     0         Tue Dec 29, 2026     0        0         none
 *     2         Wed Jan 6, 2027      0        0         none
 *     12        Thu Jan 21, 2027     10       0         none
 *     18        Fri Jan 29, 2027     16       1         none
 *     27        Thu Feb 11, 2027     25       10        4, on 3 and 5 days alone
 *     87        Sat May 8, 2027      85       70        18, 14 of them on 20 days too
 *
 * At 87 every number the issues give comes out as they give it, but for three of
 * the call options' -- see ISSUE_OPTIONS -- and every average, at every moment, is
 * what the track record's own rows average to.
 */

import modelReport from '../../../import/worker/model/report.js';
import { marketHoliday } from '../../../import/general/market-calendar.js';
import { buyDay, chipStage, newestNight, sellDay, tradingDaysAfter } from '../../../import/layout/model/scores.js';
import {
    CHIP_MODEL,
    CHIP_TASK,
    CHIP_TASK_21,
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
    format21ListingOf,
    format21ListingReport,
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
// `value`, a report as json, without its 20-day hold (#395): every key that names it,
// `20d`, `20d_days` or one ending `_20d`, at any depth
//
function withoutLongHold(value) {
    if (Array.isArray(value)) {
        return value.map((each) => withoutLongHold(each));
    }

    return value !== null && typeof value === 'object'
        ? Object.fromEntries(Object.keys(value).filter((key) => !key.includes('20d')).map((key) => [key, withoutLongHold(value[key])]))
        : value;
}

//
// `csv` without the columns `leftOut` says yes to, and every other cell as it is
// (#395)
//
function withoutColumns(csv, leftOut) {
    const rows = csv.split('\n').map((line) => line.split(','));
    const kept = rows[0].map((column) => !leftOut(column));

    return rows.map((cells) => cells.filter((cell, at) => kept[at]).join(',')).join('\n');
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
// the holds by the names the reports give them (#393), and how many trading days
// each one is, and which of them each format's reports have: two in 20, the format
// a builder gives unless it's told another, and the 20-day hold too in 21 (#395)
//
const HOLDS = { '3d': 3, '5d': 5, '20d': 20 };
const HOLDS_IN = { 20: ['3d', '5d'], 21: ['3d', '5d', '20d'] };

//
// the six moments (#393), two of them for the 20-day hold (#395), as the contract
// the pages are built to gives them: how many nights have a 3-day result, today in
// New York, the newest night made and how many are made by then, the first and the
// last night with a result on each hold and how many have one, and which stage each
// hold is in
//
const MOMENTS = [
    {
        nights: 0,
        today: '2026-12-29',
        newest: '2026-12-28',
        made: 1,
        results: { '3d': [], '5d': [], '20d': [] },
        days: { '3d': 0, '5d': 0, '20d': 0 },
        stages: { '3d': 'waiting', '5d': 'waiting', '20d': 'waiting' },
    },
    {
        nights: 2,
        today: '2027-01-06',
        newest: '2027-01-05',
        made: 6,
        results: { '3d': ['2026-12-28', '2026-12-29'], '5d': [], '20d': [] },
        days: { '3d': 2, '5d': 0, '20d': 0 },
        stages: { '3d': 'no-call', '5d': 'waiting', '20d': 'waiting' },
    },
    {
        nights: 12,
        today: '2027-01-21',
        newest: '2027-01-20',
        made: 16,
        results: { '3d': ['2026-12-28', '2027-01-13'], '5d': ['2026-12-28', '2027-01-11'], '20d': [] },
        days: { '3d': 12, '5d': 10, '20d': 0 },
        stages: { '3d': 'no-call', '5d': 'no-call', '20d': 'waiting' },
    },
    {
        nights: 18,
        today: '2027-01-29',
        newest: '2027-01-28',
        made: 22,
        results: { '3d': ['2026-12-28', '2027-01-22'], '5d': ['2026-12-28', '2027-01-20'], '20d': ['2026-12-28', '2026-12-28'] },
        days: { '3d': 18, '5d': 16, '20d': 1 },
        stages: { '3d': 'no-call', '5d': 'no-call', '20d': 'no-call' },
    },
    {
        nights: 27,
        today: '2027-02-11',
        newest: '2027-02-10',
        made: 31,
        results: { '3d': ['2026-12-28', '2027-02-04'], '5d': ['2026-12-28', '2027-02-02'], '20d': ['2026-12-28', '2027-01-11'] },
        days: { '3d': 27, '5d': 25, '20d': 10 },
        stages: { '3d': 'scored', '5d': 'scored', '20d': 'no-call' },
    },
    {
        nights: 87,
        today: '2027-05-08',
        newest: '2027-05-07',
        made: 91,
        results: { '3d': ['2026-12-28', '2027-05-03'], '5d': ['2026-12-28', '2027-04-29'], '20d': ['2026-12-28', '2027-04-08'] },
        days: { '3d': 87, '5d': 85, '20d': 70 },
        stages: { '3d': 'scored', '5d': 'scored', '20d': 'scored' },
    },
];

//
// each of those moments in each format (#395), with the holds its reports have
//
const CASES = [20, 21].flatMap((format) => MOMENTS.map((moment) => ({ ...moment, format: format, holds: HOLDS_IN[format] })));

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
// what format 21's summary has on the 20-day hold, as the issue gives it (#395): how
// the call options did, and the test on past years. Three of the call options' numbers
// are the story's own, 14, 0.7857 and 0.5571, in place of the example's 18, 0.6111 and
// 0.5286, as 4 of the 18 buy calls with a 3-day result are too new for a 20-day one
//
const ISSUE_OPTIONS = JSON.parse(`{"days": 70, "call_nights": 14,
 "score": {"call_gain": 0.1214, "call_wins": 0.7857}, "baseline": {"call_gain": 0.0387, "call_wins": 0.5571},
 "picks": {"AMAT": {"name": "Applied Materials", "call_gain": 0.1051, "gain": 0.0302},
           "KLAC": {"name": "KLA", "call_gain": 0.1629, "gain": 0.0418},
           "LRCX": {"name": "Lam Research", "call_gain": 0.0987, "gain": 0.0455},
           "TER": {"name": "Teradyne", "call_gain": 0.1189, "gain": 0.0373}}}`);
const ISSUE_CHECK = JSON.parse(`{"trades": 74, "gain": 0.055474, "wins": 0.662162,
 "baseline_trades": 2741, "baseline_gain": 0.027333, "baseline_wins": 0.622036,
 "copies_as_good": 0.002, "passes": true,
 "recent": {"first": "2022-01-03", "trades": 35, "gain": 0.072419, "wins": 0.685714, "baseline_trades": 1230,
            "baseline_gain": 0.022251, "baseline_wins": 0.584553, "copies_as_good": 0.002},
 "years": [
  {"year": 2016, "trades": 4, "gain": 0.02106, "wins": 0.5, "baseline_gain": 0.034633},
  {"year": 2017, "trades": 8, "gain": 0.048181, "wins": 0.75, "baseline_gain": 0.040717},
  {"year": 2018, "trades": 9, "gain": -0.016351, "wins": 0.333333, "baseline_gain": -0.022003},
  {"year": 2019, "trades": 3, "gain": 0.14336, "wins": 1.0, "baseline_gain": 0.05813},
  {"year": 2020, "trades": 9, "gain": 0.080835, "wins": 0.777778, "baseline_gain": 0.053096},
  {"year": 2021, "trades": 6, "gain": 0.015048, "wins": 0.666667, "baseline_gain": 0.023987},
  {"year": 2022, "trades": 8, "gain": 0.038394, "wins": 0.375, "baseline_gain": -0.012731},
  {"year": 2023, "trades": 5, "gain": 0.102991, "wins": 1.0, "baseline_gain": 0.03141},
  {"year": 2024, "trades": 6, "gain": 0.023822, "wins": 0.666667, "baseline_gain": 0.013536},
  {"year": 2025, "trades": 11, "gain": 0.07257, "wins": 0.727273, "baseline_gain": 0.068081},
  {"year": 2026, "trades": 5, "gain": 0.15427, "wins": 0.8, "baseline_gain": 0.010049}]}`);

//
// the 18 columns format 21 adds to the end of its track record, and the header of its
// calls, as the issue gives them (#395). Under it is tonight's call at the last moment,
// with the call options of the issue's example, and none on Teradyne
//
const ISSUE_TRACK_21 = 'stocks_20d,call_gain_20d,call_wins_20d,baseline_call_gain_20d,baseline_call_wins_20d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,options_20d,option_gain_20d,option_wins_20d,baseline_option_gain_20d,baseline_option_wins_20d,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d';
const ISSUE_PICKS_21 = `day,buy_on,sell_on_3d,sell_on_5d,sell_on_20d,call,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,gain_20d,won_20d,AMAT_option_strike,AMAT_option_expiry,AMAT_option_last_ask,KLAC_option_strike,KLAC_option_expiry,KLAC_option_last_ask,LRCX_option_strike,LRCX_option_expiry,LRCX_option_last_ask,TER_option_strike,TER_option_expiry,TER_option_last_ask,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d,option_gain_20d,option_won_20d
2027-05-07,2027-05-10,2027-05-13,2027-05-17,2027-06-08,buy,,,,,,,,,,,,,,,,,,,310,2027-07-16,58.2,145,2027-07-16,27.4,190,2027-07-16,38.1,,,,,,,,,`.split('\n');

//
// the column of a csv that has what a stock made on `hold`. The call options are
// asked for by the name 'options' (#395), and theirs are the 20-day hold's
//
function gainColumn(id, hold) {
    return hold === 'options' ? `${id}_option_gain_20d` : `${id}_gain_${hold}`;
}

//
// what the four made after a night on `hold`, averaged, from the `line` a csv has
// for it, by its four stocks' own cells: a share to 6 places, or null where
// they're empty. For 'options' it's what one call option on each of them made, over
// the stocks that had one that night, as the cell of one that had none is empty (#395)
//
function madeOn(line, hold) {
    const gains = STOCKS.map((id) => numberIn(line[gainColumn(id, hold)])).filter((gain) => gain !== null);

    return gains.length ? Number(meanOf(gains).toFixed(6)) : null;
}

//
// the average of `values`, or null for none
//
function meanOf(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

//
// what one stock made on `hold` over some of a csv's `lines`, averaged, or null over
// none: for 'options', what a call option on it made, over the nights it had one (#395)
//
function stockOver(lines, id, hold) {
    return meanOf(lines.map((line) => numberIn(line[gainColumn(id, hold)])).filter((gain) => gain !== null));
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

    it('name the same task in format 21, whose description says it sells 3, 5 or 20 trading days later (#395)', () => {
        expect(CHIP_TASK_21).toEqual({
            ...CHIP_TASK,
            description: 'When to buy four makers of chip equipment, Applied Materials, KLA, Lam Research and Teradyne: at the 9:40 AM ask on the next trading day, to sell at the 3:40 PM bid 3, 5 or 20 trading days later. Called every night, and scored on each hold once its sell day’s prices are in.',
        });
    });
});

describe('the six moments (#393)', () => {
    it('are each the morning after the newest night made, 87 unless given', () => {
        CASES.forEach(({ nights, format, today, newest }) => {
            expect(chipToday(nights)).toBe(today);
            expect(newestNight(today)).toBe(newest);
            expect(chipPicksOf({ nights: nights, format: format })[0].day).toBe(newest);
        });
        expect(chipToday()).toBe('2027-05-08');
    });

    it('have the results in by then on each of their format\'s holds, from none on any with 0 to 87, 85 and 70 with 87', () => {
        CASES.forEach(({ nights, format, holds, results, days }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights, format: format }));
            const entry = chipEntry({ nights: nights, format: format });
            const { averages } = chipSummaryReport({ nights: nights, format: format });

            expect(lines).toHaveLength(nights);
            expect(entry.scored_days).toBe(nights);
            expect(Object.keys(entry.holds)).toEqual(holds);
            expect(Object.keys(averages.holds)).toEqual(holds.slice().sort());
            holds.forEach((hold) => {
                const [scored] = scoredIn(lines, hold);

                expect(scored).toHaveLength(days[hold]);
                expect(scored.length ? [scored[0].day, scored[scored.length - 1].day] : []).toEqual(results[hold]);
                expect([entry.holds[hold].days, averages.holds[hold].days, averages[`${hold}_days`]]).toEqual([days[hold], days[hold], days[hold]]);
            });
            expect(averages.days).toBe(nights);
        });
    });

    it('put each hold in its own stage: all waiting with 0, all but 3 days with 2, 20 days alone with 12, no buy call scored on any with 18, nor on 20 days with 27, and all scored with 87', () => {
        CASES.forEach(({ nights, format, holds, stages }) => {
            const model = chipModelOf({ nights: nights, format: format });

            expect(holds.map((hold) => [hold, chipStage(model, HOLDS[hold])])).toEqual(holds.map((hold) => [hold, stages[hold]]));
        });
    });

    it('have the first 20-day result on the night of Thu Jan 28, 2027, of the four and of their call options (#395)', () => {
        const longAt = (nights) => {
            const { days, options } = chipSummaryReport({ nights: nights, format: 21 }).averages.holds['20d'];

            return [chipPicksOf({ nights: nights, format: 21 })[0].day, days, options.days];
        };

        expect([longAt(17), longAt(18)]).toEqual([['2027-01-27', 0, 0], ['2027-01-28', 1, 1]]);
    });

    it('are one story: a night\'s call is the same at every moment and in both formats, and so is each result once it is in', () => {
        const last = Object.fromEntries(linesOf(chipTrackCsv({ format: 21 })).map((line) => [line.day, line]));
        const picked = Object.fromEntries(linesOf(chipPicksCsv({ format: 21 })).map((line) => [line.day, line]));

        CASES.forEach(({ nights, format, holds }) => {
            linesOf(chipTrackCsv({ nights: nights, format: format })).forEach((line) => {
                Object.keys(line).filter((column) => line[column] !== '').forEach((column) => expect(line[column]).toBe(last[line.day][column]));
            });
            linesOf(chipPicksCsv({ nights: nights, format: format })).forEach((line) => {
                const call = last[line.day] || picked[line.day];

                expect(line.call).toBe(call.call);
                holds.filter((hold) => madeOn(line, hold) !== null).forEach((hold) => expect(madeOn(line, hold)).toBe(madeOn(call, hold)));
            });
        });
    });

    it('give a night the same call options at every moment, whose results come in later (#395)', () => {
        const later = Object.fromEntries(linesOf(chipPicksCsv({ nights: 27, format: 21 })).map((line) => [line.day, line]));

        [0, 2, 12, 18].forEach((nights) => {
            linesOf(chipPicksCsv({ nights: nights, format: 21 })).forEach((line) => {
                Object.keys(line).filter((column) => line[column] !== '').forEach((column) => expect(line[column]).toBe(later[line.day][column]));
                STOCKS.forEach((id) => expect(line[`${id}_option_strike`]).toBe(later[line.day][`${id}_option_strike`]));
            });
        });
    });

    it('default to the last of them, 87 nights, in format 20, for the model, its summary, its track record and its calls', () => {
        const builds = [chipEntry, chipModelOf, chipSummaryReport, chipSummaryOf, chipTrackCsv, chipTrackOf, chipPicksCsv, chipPicksOf];

        builds.forEach((build) => {
            expect(build()).toEqual(build({ nights: 87, format: 20 }));
            expect(build({ format: 21 })).toEqual(build({ nights: 87, format: 21 }));
        });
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

    it('are each bought on the next trading day and sold 3, 5 and, in format 21, 20 trading days after that, Dec 28\'s on Mon Jan 4 and Wed Jan 6, past New Year\'s Day, and on Thu Jan 28, past Martin Luther King, Jr. Day too', () => {
        CASES.forEach(({ nights, format, holds }) => {
            linesOf(chipPicksCsv({ nights: nights, format: format })).forEach((line) => {
                const sold = holds.map((hold) => line[`sell_on_${hold}`]);

                expect(line.buy_on).toBe(buyDay(line.day));
                expect(sold).toEqual(holds.map((hold) => sellDay(line.day, HOLDS[hold])));
                expect(sold).toEqual(holds.map((hold) => tradingDaysAfter(line.buy_on, HOLDS[hold])));
                [line.buy_on].concat(sold).forEach((day) => expect(opens(day)).toBe(true));
            });
        });
        expect(linesOf(chipPicksCsv({ nights: 0 }))[0]).toMatchObject({ day: '2026-12-28', buy_on: '2026-12-29', sell_on_3d: '2027-01-04', sell_on_5d: '2027-01-06' });
        expect(linesOf(chipPicksCsv({ nights: 0, format: 21 }))[0]).toMatchObject({ day: '2026-12-28', buy_on: '2026-12-29', sell_on_20d: '2027-01-28' });
    });

    it('have a result on a hold once its sell day is over, by the newest night, and not a day before', () => {
        CASES.forEach(({ nights, format, holds, newest }) => {
            linesOf(chipPicksCsv({ nights: nights, format: format })).forEach((line) => {
                holds.forEach((hold) => expect(madeOn(line, hold) !== null).toBe(line[`sell_on_${hold}`] <= newest));
            });
        });
    });

    it('have 18 buy calls with a result by the last moment, and May 7\'s, the newest, with none yet, and no buy call at all at the first three', () => {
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
        const counts = HOLDS_IN[20].map((hold) => {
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

    it('have no gain of exactly nothing on 3 or 5 days, and none that prints on the edge between two tenths of a percent, so every way of rounding one prints it alike', () => {
        track.forEach((line) => {
            HOLDS_IN[20].map((hold) => madeOn(line, hold)).filter((gain) => gain !== null).forEach((gain) => {
                expect(Math.abs(gain)).toBeGreaterThanOrEqual(0.001);
                expect(Math.round(Math.abs(gain) * 1000000) % 1000).not.toBe(500);
            });
        });
    });
});

describe('the 20-day hold and the call options of those nights (#395)', () => {
    const track = linesOf(chipTrackCsv({ format: 21 }));
    const picks = linesOf(chipPicksCsv({ format: 21 }));

    it('have a result on 70 of the 87 nights, Dec 28 to Apr 8, the next 15 having a 3- and a 5-day one alone, and the newest 2 a 3-day one alone', () => {
        const spans = [['3d', '5d', '20d'], ['3d', '5d'], ['3d']].map((holds) => {
            const days = track.filter((line) => HOLDS_IN[21].filter((hold) => madeOn(line, hold) !== null).join() === holds.join()).map((line) => line.day);

            return [days.length, days[0], days[days.length - 1]];
        });

        expect(spans).toEqual([[70, '2026-12-28', '2027-04-08'], [15, '2027-04-09', '2027-04-29'], [2, '2027-04-30', '2027-05-03']]);
    });

    it('are not in yet on the newest 21 nights, 17 of them with a row in the track record', () => {
        ['20d', 'options'].forEach((hold) => {
            expect(picks.map((line) => madeOn(line, hold) === null)).toEqual(picks.map((line, at) => at < 21));
            expect(track.map((line) => madeOn(line, hold) === null)).toEqual(track.map((line, at) => at >= 70));
        });
    });

    it('are a gain on 47 and 39 of those 70 nights, and each on 11 of the 14 buy calls among them, which make 2 separate trades', () => {
        const counts = ['20d', 'options'].map((hold) => {
            const [scored, calls] = scoredIn(track, hold);
            const gainsIn = (lines) => lines.filter((line) => madeOn(line, hold) > 0).length;

            return [gainsIn(scored), scored.length, gainsIn(calls), calls.length];
        });

        expect(counts).toEqual([[47, 70, 11, 14], [39, 70, 11, 14]]);
        expect(separateTrades(scoredIn(track, '20d')[1], '20d')).toBe(2);
    });

    it('are never a gain of exactly nothing, so every result is money made or money lost', () => {
        ['20d', 'options'].forEach((hold) => {
            scoredIn(track, hold)[0].forEach((line) => expect(madeOn(line, hold)).not.toBe(0));
        });
    });

    it('have no buy call with a result by 27: with 18 the first two are the newest two nights, with no result on any hold, and with 27 four have a 3- and a 5-day one alone', () => {
        const callsAt = (nights) => linesOf(chipPicksCsv({ nights: nights, format: 21 }))
            .filter((line) => line.call === 'buy')
            .map((line) => [line.day].concat(HOLDS_IN[21].filter((hold) => madeOn(line, hold) !== null)));

        expect(callsAt(18)).toEqual([['2027-01-28'], ['2027-01-27']]);
        expect(callsAt(27)).toEqual(['2027-02-01', '2027-01-29', '2027-01-28', '2027-01-27'].map((day) => [day, '3d', '5d']));
    });

    it('are without one stock\'s call option on four nights with a result, Teradyne\'s on Feb 5, Feb 10 and Apr 7 and Lam Research\'s on Mar 18, and on two newer ones, Teradyne\'s on Apr 13 and May 7', () => {
        const noneOn = (lines, column) => lines.flatMap((line) => STOCKS.filter((id) => line[`${id}_${column}`] === '').map((id) => [line.day, id]));

        expect(noneOn(scoredIn(track, '20d')[0], 'option_gain_20d')).toEqual([['2027-02-05', 'TER'], ['2027-02-10', 'TER'], ['2027-03-18', 'LRCX'], ['2027-04-07', 'TER']]);
        expect(noneOn(picks, 'option_strike')).toEqual([['2027-05-07', 'TER'], ['2027-04-13', 'TER'], ['2027-04-07', 'TER'], ['2027-03-18', 'LRCX']]);
    });

    it('have the results the pages\' tests rely on: buy calls on Apr 1, with every one in, and Apr 19, with none on 20 days yet, and no buy call on Mar 18 and Apr 7, with every one in, nor on May 3, with a 3-day one alone', () => {
        const on = (day) => {
            const line = track.find((each) => each.day === day);

            return [line.call].concat(['3d', '5d', '20d', 'options'].map((hold) => madeOn(line, hold)));
        };

        expect(on('2027-04-01')).toEqual(['buy', -0.0179, -0.019525, 0.0993, 0.42355]);
        expect(on('2027-04-19')).toEqual(['buy', 0.018, 0.04635, null, null]);
        expect(on('2027-03-18')).toEqual(['', 0.01155, -0.014525, -0.01135, -0.109233]);
        expect(on('2027-04-07')).toEqual(['', 0.0213, 0.051525, 0.0572, 0.3275]);
        expect(on('2027-05-03')).toEqual(['', -0.0033, null, null, null]);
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

    it('has the 20-day hold after the other two in format 21, and a description that names all three, with nothing of the call options and nothing else changed (#395)', () => {
        const entry = chipEntry({ format: 21 });

        expect(entry).toEqual({
            ...chipEntry(),
            description: 'Formula that says when to buy four chip equipment stocks, to sell them 3, 5 or 20 trading days later',
            holds: { ...ISSUE_ENTRY.holds, '20d': { days: 70, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } } },
        });
        expect(Object.keys(entry.holds)).toEqual(['3d', '5d', '20d']);
        expect(JSON.stringify(entry)).not.toContain('option');
    });

    it('gives its score and its baseline the four scores every model has too, always null, and its holds\' its own two alone', () => {
        const others = { loss: null, auc_up: null, auc_beats: null, acc_up: null };

        CASES.filter(({ nights }) => nights).forEach(({ nights, format, holds, days }) => {
            const entry = chipEntry({ nights: nights, format: format });

            expect([entry.score, entry.baseline]).toEqual([{ ...others, ...entry.holds['3d'].score }, { ...others, ...entry.holds['3d'].baseline }]);
            holds.filter((hold) => days[hold]).forEach((hold) => {
                expect([entry.holds[hold].score, entry.holds[hold].baseline].map((set) => Object.keys(set))).toEqual([CHIP_TASK.scores, CHIP_TASK.scores]);
            });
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

    it('has the same nulls on the 20-day hold in format 21, whose first result is in with 18, and whose first of a buy call comes after 27 (#395)', () => {
        const none = { call_gain: null, call_wins: null };
        const waiting = { days: 0, score: null, baseline: null };

        expect(MOMENTS.map(({ nights }) => chipEntry({ nights: nights, format: 21 }).holds['20d'])).toEqual([
            waiting,
            waiting,
            waiting,
            { days: 1, score: none, baseline: { call_gain: 0.0467, call_wins: 1 } },
            { days: 10, score: none, baseline: { call_gain: 0.0579, call_wins: 1 } },
            { days: 70, score: { call_gain: 0.0331, call_wins: 0.7857 }, baseline: { call_gain: 0.0142, call_wins: 0.6714 } },
        ]);
    });

    it('is the same at every moment but for its scores and its count of nights', () => {
        const same = (nights, format) => without(chipEntry({ nights: nights, format: format }), ['scored_days', 'score', 'baseline', 'holds']);

        CASES.forEach(({ nights, format }) => expect(same(nights, format)).toEqual(same(87, format)));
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

    it('is read by the real worker on its 20-day hold too in format 21, the rest as in format 20 but for its description (#395)', () => {
        const model = chipModelOf({ format: 21 });

        expect(model).toEqual({
            ...chipModelOf(),
            description: chipEntry({ format: 21 }).description,
            holds: { ...chipModelOf().holds, '20d': { days: 70, score: read(0.0331, 0.7857), baseline: read(0.0142, 0.6714) } },
        });
        expect(Object.keys(model.holds)).toEqual(['3d', '5d', '20d']);
        MOMENTS.forEach(({ nights }) => {
            const models = run({ kind: 'list', report: format21ListingReport({ nights: nights }) }).models;

            expect(chipModelOf({ nights: nights, format: 21 })).toEqual(models.find((each) => each.name === CHIP_MODEL));
        });
    });

    it('keeps the 20-day hold\'s nulls through the worker, before its first result and before a buy call has one (#395)', () => {
        const waiting = { days: 0, score: null, baseline: null };

        expect([0, 2, 12, 18, 27].map((nights) => chipModelOf({ nights: nights, format: 21 }).holds['20d'])).toEqual([
            waiting,
            waiting,
            waiting,
            { days: 1, score: read(null, null), baseline: read(0.0467, 1) },
            { days: 10, score: read(null, null), baseline: read(0.0579, 1) },
        ]);
    });

    it('takes overrides in place of any field, and leaves the rest', () => {
        expect(chipModelOf({ retired: '2027-04-30' })).toEqual({ ...chipModelOf(), retired: '2027-04-30' });
        expect(chipModelOf({ format: 21, retired: '2027-04-30' })).toEqual({ ...chipModelOf({ format: 21 }), retired: '2027-04-30' });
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

describe('format21ListingReport and format21ListingOf (#395)', () => {
    it('is written as the api writes it: format 20\'s listing, but for the task\'s description and the model\'s entry', () => {
        [{}, { nights: 0 }].forEach((moment) => {
            const twenty = format20ListingReport(moment);

            expect(format21ListingReport(moment)).toEqual({
                ...twenty,
                format_version: 21,
                tasks: [CHIP_TASK_21].concat(twenty.tasks.slice(1)),
                models: twenty.models.slice(0, -1).concat([chipEntry({ ...moment, format: 21 })]),
            });
        });
    });

    it('is read by the real worker with every other model exactly as format 20 has it, and this one as chipModelOf does', () => {
        [{}, { nights: 0 }].forEach((moment) => {
            const twenty = format20ListingOf(moment);

            expect(format21ListingOf(moment)).toEqual({
                ...twenty,
                format_version: 21,
                tasks: [CHIP_TASK_21].concat(twenty.tasks.slice(1)),
                models: twenty.models.slice(0, -1).concat([chipModelOf({ ...moment, format: 21 })]),
            });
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

    it('has the 20-day hold in format 21 under the issue\'s names, with the issue\'s call options and its test on past years, every number of it (#395)', () => {
        const { averages, check } = chipSummaryReport({ format: 21 });
        const held = averages.holds['20d'];

        expect(averages['20d_days']).toBe(70);
        expect([averages.model, averages.baseline].map((set) => [set.call_gain_20d, set.call_wins_20d])).toEqual([[0.0331, 0.7857], [0.0142, 0.6714]]);
        expect(without(held, ['picks', 'options'])).toEqual({ days: 70, call_nights: 14, trades: 2 });
        expect(held.options).toEqual(ISSUE_OPTIONS);
        expect(check.holds['20d']).toEqual(ISSUE_CHECK);
        expect([averages.holds['3d'], averages.holds['5d']].filter((hold) => 'options' in hold)).toEqual([]);
    });

    it('has the keys of every object in alphabetical order, as the api\'s file does, at every moment', () => {
        CASES.forEach(({ nights, format }) => expect(inKeyOrder(chipSummaryReport({ nights: nights, format: format }))).toBe(true));
    });

    it('names all four stocks, in the order of their tickers, each with its average gain on the buy calls and on every night of each hold', () => {
        const { picks, averages } = chipSummaryReport({ format: 21 });
        const figures = (hold) => Object.entries(averages.holds[hold].picks).map(([id, pick]) => [id, pick.name, pick.call_gain, pick.gain]);

        expect(picks).toEqual(STOCKS.map((id) => ({ id: id, name: NAMES[id] })));
        expect(figures('3d')).toEqual([['AMAT', 'Applied Materials', 0.0081, 0.0052], ['KLAC', 'KLA', 0.0139, 0.0036], ['LRCX', 'Lam Research', 0.0094, 0.0061], ['TER', 'Teradyne', 0.0078, 0.0051]]);
        expect(figures('5d')).toEqual([['AMAT', 'Applied Materials', 0.0112, 0.0081], ['KLAC', 'KLA', 0.0223, 0.0047], ['LRCX', 'Lam Research', 0.0096, 0.0088], ['TER', 'Teradyne', 0.0109, 0.0076]]);
        expect(figures('20d')).toEqual([['AMAT', 'Applied Materials', 0.0288, 0.0121], ['KLAC', 'KLA', 0.0436, 0.0156], ['LRCX', 'Lam Research', 0.0274, 0.0163], ['TER', 'Teradyne', 0.0326, 0.0128]]);
        expect(chipSummaryReport().picks).toEqual(picks);
        HOLDS_IN[20].forEach((hold) => expect(chipSummaryReport().averages.holds[hold].picks).toEqual(averages.holds[hold].picks));
    });

    it('averages what the track record\'s own rows average to, at every moment: the listing\'s scores, the summary\'s, its counts and each stock\'s', () => {
        CASES.forEach(({ nights, format, holds }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights, format: format }));
            const entry = chipEntry({ nights: nights, format: format });
            const { averages } = chipSummaryReport({ nights: nights, format: format });

            holds.forEach((hold) => {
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
                    expectClose(picks[id].call_gain, stockOver(calls, id, hold));
                    expectClose(picks[id].gain, stockOver(scored, id, hold));
                });
            });
        });
    });

    it('averages the call options as the track record\'s own columns of them do, at every moment, each stock\'s over the nights it had one, and in the 20-day hold\'s own stage (#395)', () => {
        MOMENTS.forEach(({ nights, days, stages }) => {
            const [scored, calls] = scoredIn(linesOf(chipTrackCsv({ nights: nights, format: 21 })), 'options');
            const { options } = chipSummaryReport({ nights: nights, format: 21 }).averages.holds['20d'];

            expect(Object.keys(options)).toEqual(['baseline', 'call_nights', 'days', 'picks', 'score']);
            expect([options.days, options.call_nights]).toEqual([scored.length, calls.length]);
            expect(options.days).toBe(days['20d']);
            expect(chipStage({ holds: { '20d': options } }, 20)).toBe(stages['20d']);
            expectScores(options.score, scoresOver(calls, 'options'));
            expectScores(options.baseline, scoresOver(scored, 'options'));
            expect(Object.entries(options.picks).map(([id, pick]) => [id, pick.name])).toEqual(Object.entries(NAMES));
            STOCKS.forEach((id) => {
                expectClose(options.picks[id].call_gain, stockOver(calls, id, 'options'));
                expectClose(options.picks[id].gain, stockOver(scored, id, 'options'));
            });
        });
    });

    it('has a trend of the newest 60 nights with a 3-day result, each averaged over every row of the track record up to it, and null on a hold whose result is not in: over 5 days on the newest two, and over 20 on the newest 17', () => {
        CASES.forEach(({ nights, format, holds, days }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights, format: format }));
            const { trend } = chipSummaryReport({ nights: nights, format: format });
            const before = lines.length - trend.length;

            expect(trend.map((entry) => entry.day)).toEqual(lines.slice(-60).map((line) => line.day));
            trend.forEach((entry, at) => {
                const upTo = lines.slice(0, before + at + 1);

                holds.forEach((hold) => {
                    const isIn = madeOn(upTo[upTo.length - 1], hold) !== null;
                    const [scored, calls] = scoredIn(isIn ? upTo : [], hold);

                    expectScores(entry.score, scoresOver(calls, hold), `_${hold}`);
                    expectScores(entry.baseline, scoresOver(scored, hold), `_${hold}`);
                    expect(entry.baseline[`call_gain_${hold}`] === null).toBe(at >= trend.length - (nights - days[hold]));
                });
                CHIP_TASK.scores.forEach((score) => {
                    expect([entry.score[score], entry.baseline[score]]).toEqual([entry.score[`${score}_3d`], entry.baseline[`${score}_3d`]]);
                });
            });
            expect(nights - days['5d']).toBe(Math.min(nights, 2));
            expect(nights - days['20d']).toBe(Math.min(nights, 17));
        });

        const { trend } = chipSummaryReport();

        expect([trend.length, trend[0].day, trend[59].day]).toEqual([60, '2027-02-05', '2027-05-03']);
        trend.forEach((entry) => expect(entry.score.call_gain).not.toBeNull());
    });

    it('is New until 20 nights have a 3-day result, and says no number of days its averages take in', () => {
        expect([0, 2, 12, 19, 20, 87].map((nights) => chipSummaryReport({ nights: nights }).status)).toEqual(['new', 'new', 'new', 'new', 'live', 'live']);
        CASES.forEach(({ nights, format }) => expect(chipSummaryReport({ nights: nights, format: format }).average_days).toBeNull());
    });

    it('has a test on past years, the same at every moment, whose eleven years add up to its totals on each hold, 2022 the one with a loss, and on 20 days 2018', () => {
        const { check } = chipSummaryReport({ format: 21 });
        const totals = { '3d': [294, 176, 0.008834], '5d': [203, 122, 0.011253], '20d': [74, 49, 0.055474] };
        const losses = { '3d': [2022], '5d': [2022], '20d': [2018] };

        CASES.forEach(({ nights, format }) => {
            expect(chipSummaryReport({ nights: nights, format: format }).check).toEqual(format === 21 ? check : withoutLongHold(check));
        });
        [check.passes, check.recent].forEach((value) => expect(typeof value).toBe('number'));
        Object.keys(HOLDS).forEach((hold) => {
            const { years, trades, gain, wins } = check.holds[hold];
            const sum = (of) => years.reduce((total, year) => total + of(year), 0);

            expect(years.map((year) => year.year)).toEqual([2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
            expect([sum((year) => year.trades), sum((year) => Math.round(year.wins * year.trades)), Number((sum((year) => year.gain * year.trades) / trades).toFixed(6))]).toEqual(totals[hold]);
            expect([trades, Math.round(wins * trades), gain]).toEqual(totals[hold]);
            years.forEach((year) => expect(year.wins).toBeCloseTo(Math.round(year.wins * year.trades) / year.trades, 6));
            expect(years.filter((year) => year.gain < 0).map((year) => year.year)).toEqual(losses[hold]);
        });
    });

    it('is read by the real worker as the pages draw it, both holds\' averages together, with no call options on either, and without the entry\'s fields or the test\'s passes and recent', () => {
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
                    '3d': { days: 87, call_nights: 18, trades: 5, score: { call_gain: 0.0098, call_wins: 0.6667 }, baseline: { call_gain: 0.005, call_wins: 0.6207 }, picks: picksOf('3d'), options: null },
                    '5d': { days: 85, call_nights: 18, trades: 5, score: { call_gain: 0.0135, call_wins: 0.6111 }, baseline: { call_gain: 0.0073, call_wins: 0.5647 }, picks: picksOf('5d'), options: null },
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
        CASES.forEach(({ nights, format }) => {
            const chosen = { nights: nights, format: format };

            expect(chipSummaryOf(chosen)).toEqual(run({ kind: 'summary', report: chipSummaryReport(chosen), name: CHIP_MODEL }).summary);
        });
    });

    it('is read by the real worker with the 20-day hold in format 21, its call options in the hold\'s own forms, and with 3 and 5 days as in format 20 (#395)', () => {
        const twenty = chipSummaryOf();
        const summary = chipSummaryOf({ format: 21 });
        const long = {
            days: 70,
            call_nights: 14,
            trades: 2,
            score: { call_gain: 0.0331, call_wins: 0.7857 },
            baseline: { call_gain: 0.0142, call_wins: 0.6714 },
            picks: chipSummaryReport({ format: 21 }).averages.holds['20d'].picks,
            options: ISSUE_OPTIONS,
        };

        expect(without(summary, ['trend'])).toEqual({
            ...without(twenty, ['trend']),
            averages: { days: 87, holds: { ...twenty.averages.holds, '20d': long } },
            check: { ...twenty.check, holds: { ...twenty.check.holds, '20d': without(ISSUE_CHECK, ['passes', 'recent']) } },
        });
        expect(withoutLongHold(summary.trend)).toEqual(twenty.trend);
    });

    it('is read with a trend on 20 days too in format 21, whose newest numbers, Thu Apr 8\'s, are the hold\'s own, and which is null on the 17 nights after it (#395)', () => {
        const { trend } = chipSummaryOf({ format: 21 });
        const long = trend.map((entry) => [entry.call_gain_20d, entry.call_wins_20d, entry.baseline_call_gain_20d, entry.baseline_call_wins_20d]);

        expect([trend[42].day, long[42]]).toEqual(['2027-04-08', [0.0331, 0.7857, 0.0142, 0.6714]]);
        long.slice(0, 43).forEach((numbers) => expect(numbers.every((number) => Number.isFinite(number))).toBe(true));
        expect(long.slice(43)).toEqual(Array(17).fill([null, null, null, null]));
    });

    it('has no scores on a hold before its first result, the baseline\'s alone before a buy call has one, and no trend before a night has one', () => {
        const [none, two, twelve] = [0, 2, 12].map((nights) => chipSummaryOf({ nights: nights }));
        const scoresOn = (summary, hold) => [summary.averages.holds[hold].days, summary.averages.holds[hold].score, summary.averages.holds[hold].baseline];

        [none, two, twelve].forEach((summary) => {
            HOLDS_IN[20].forEach((hold) => {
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

    it('has no scores on the 20-day hold in format 21 before its first result, and the baseline\'s alone before a buy call has one, and the call options\' in the same way (#395)', () => {
        const held = (nights) => chipSummaryOf({ nights: nights, format: 21 }).averages.holds['20d'];
        const scoresOn = ({ days, call_nights: callNights, score, baseline }) => [days, callNights, score, baseline];

        [0, 2, 12].forEach((nights) => expect([held(nights), held(nights).options].map(scoresOn)).toEqual([[0, 0, null, null], [0, 0, null, null]]));
        expect([held(18), held(18).options].map(scoresOn)).toEqual([[1, 0, null, { call_gain: 0.0467, call_wins: 1 }], [1, 0, null, { call_gain: 0.2109, call_wins: 1 }]]);
        expect([held(27), held(27).options].map(scoresOn)).toEqual([[10, 0, null, { call_gain: 0.0579, call_wins: 1 }], [10, 0, null, { call_gain: 0.2588, call_wins: 1 }]]);
        [0, 2, 12, 18, 27].forEach((nights) => {
            [held(nights).picks, held(nights).options.picks].forEach((picks) => {
                STOCKS.forEach((id) => expect([picks[id].name, picks[id].call_gain, picks[id].gain === null]).toEqual([NAMES[id], null, nights < 18]));
            });
        });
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

    it('has the issue\'s 18 columns more in format 21, at the end of each row, and empty on the issue\'s three nights, which are too new for them (#395)', () => {
        const lines = chipTrackCsv({ format: 21 }).split('\n');

        expect(lines[0]).toBe(`${ISSUE_TRACK[0]},${ISSUE_TRACK_21}`);
        expect(ISSUE_TRACK.slice(1).map((line) => lines.find((each) => each.startsWith(line.slice(0, 10))))).toEqual(ISSUE_TRACK.slice(1).map((line) => `${line}${','.repeat(18)}`));
        expect(chipTrackCsv({ nights: 0, format: 21 })).toBe(lines[0]);
        expect(chipTrackOf({ nights: 0, format: 21 })).toEqual([]);
    });

    it('gives each hold the average of its four stocks\' gains, and whether it is one, in the baseline\'s cells on every night and in the call\'s on a night with a buy call alone, the plain columns the 3-day hold\'s again', () => {
        [20, 21].forEach((format) => linesOf(chipTrackCsv({ format: format })).forEach((line) => {
            expect(line.version).toBe(VERSION);
            expect(['buy', '']).toContain(line.call);
            HOLDS_IN[format].forEach((hold) => {
                const made = madeOn(line, hold);
                const cells = made === null ? ['', ''] : [String(made), made > 0 ? '1' : '0'];

                expect(line[`stocks_${hold}`]).toBe(made === null ? '' : '4');
                expect([line[`baseline_call_gain_${hold}`], line[`baseline_call_wins_${hold}`]]).toEqual(cells);
                expect([line[`call_gain_${hold}`], line[`call_wins_${hold}`]]).toEqual(line.call === 'buy' ? cells : ['', '']);
            });
            ['stocks', 'call_gain', 'call_wins', 'baseline_call_gain', 'baseline_call_wins'].forEach((column) => expect(line[column]).toBe(line[`${column}_3d`]));
        }));
    });

    it('gives the call options in format 21 their own average in the same way, over the three or four there were that night, and how many that is (#395)', () => {
        const counts = linesOf(chipTrackCsv({ format: 21 })).map((line) => {
            const made = madeOn(line, 'options');
            const cells = made === null ? ['', ''] : [String(made), made > 0 ? '1' : '0'];
            const count = STOCKS.filter((id) => line[`${id}_option_gain_20d`] !== '').length;

            expect(line.options_20d).toBe(made === null ? '' : String(count));
            expect([line.baseline_option_gain_20d, line.baseline_option_wins_20d]).toEqual(cells);
            expect([line.option_gain_20d, line.option_wins_20d]).toEqual(line.call === 'buy' ? cells : ['', '']);

            return line.options_20d;
        });

        expect(['4', '3', ''].map((count) => counts.filter((each) => each === count).length)).toEqual([66, 4, 17]);
    });

    it('is the real worker\'s reading of its csv, line by line: the call, how many of the four have a gain, and what they made', () => {
        CASES.forEach(({ nights, format, holds }) => {
            const csv = chipTrackCsv({ nights: nights, format: format });
            const rows = chipTrackOf({ nights: nights, format: format });

            expect(rows).toEqual(run({ kind: 'track-record', report: csv, name: CHIP_MODEL, average_days: 20 }).rows);
            expect(rows).toHaveLength(nights);
            linesOf(csv).forEach((line, at) => {
                const row = rows[at];
                const counts = ['stocks'].concat(holds.map((hold) => `stocks_${hold}`));

                expect([row.day, row.version, row.call]).toEqual([line.day, VERSION, line.call || null]);
                expect(counts.map((column) => row[column])).toEqual(counts.map((column) => numberIn(line[column])));
                [''].concat(holds.map((hold) => `_${hold}`)).forEach((end) => {
                    CHIP_TASK.scores.forEach((score) => {
                        expect(row.score[score + end]).toBe(numberIn(line[score + end]));
                        expect(row.baseline[score + end]).toBe(numberIn(line[`baseline_${score}${end}`]));
                    });
                });
            });
        });
    });

    it('is read in format 21 with what the call options made after each night, with a buy call or without one, and null until that is in (#395)', () => {
        MOMENTS.forEach(({ nights }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights, format: 21 }));

            expect(chipTrackOf({ nights: nights, format: 21 }).map((row) => [row.day, row.baseline_option_gain_20d])).toEqual(lines.map((line) => [line.day, madeOn(line, 'options')]));
        });
    });

    it('is averaged by the worker over every row up to each night with a result on the hold, not the last 20, so its newest row has the listing\'s scores', () => {
        CASES.filter(({ nights }) => nights).forEach(({ nights, format, holds: given }) => {
            const lines = linesOf(chipTrackCsv({ nights: nights, format: format }));
            const rows = chipTrackOf({ nights: nights, format: format });
            const { holds } = chipEntry({ nights: nights, format: format });
            const newest = rows[rows.length - 1];

            rows.forEach((row, at) => {
                given.forEach((hold) => {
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
            given.filter((hold) => holds[hold].score).forEach((hold) => {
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

    it('has the issue\'s columns in format 21, and on its first line tonight\'s call, with the issue\'s call options and none on Teradyne (#395)', () => {
        expect(chipPicksCsv({ format: 21 }).split('\n').slice(0, 2)).toEqual(ISSUE_PICKS_21);
    });

    it('holds the newest 60 nights, or every one made while there are fewer, one trading day after another', () => {
        CASES.forEach(({ nights, format, newest, made }) => {
            const days = chipPicksOf({ nights: nights, format: format }).map((row) => row.day);

            expect(days).toHaveLength(Math.min(made, 60));
            expect(days[0]).toBe(newest);
            days.slice(1).forEach((day, at) => expect(tradingDaysAfter(day, 1)).toBe(days[at]));
        });
        expect(chipPicksOf()[59].day).toBe('2027-02-11');
        expect(chipPicksOf({ nights: 12 })[15].day).toBe('2026-12-28');
    });

    it('has tonight\'s call at each moment: a buy call for Fri Jan 29 with 18 and for Mon May 10 with 87, and none at the others, for Tue Dec 29, Wed Jan 6, Thu Jan 21 and Thu Feb 11', () => {
        const tonight = MOMENTS.map(({ nights }) => chipPicksOf({ nights: nights })[0]);

        expect(tonight.map((row) => [row.call, row.buy_on]))
            .toEqual([[null, '2026-12-29'], [null, '2027-01-06'], [null, '2027-01-21'], ['buy', '2027-01-29'], [null, '2027-02-11'], ['buy', '2027-05-10']]);
        expect(tonight[5]).toEqual({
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

    it('has the 20-day sell day and the call options of tonight\'s call in format 21: all four with 18, one of them with cents in its strike, and with 87 the issue\'s three and none on Teradyne (#395)', () => {
        const [first, last] = [18, 87].map((nights) => chipPicksOf({ nights: nights, format: 21 })[0]);
        const long = { gain_20d: null, won_20d: null };

        expect(first).toEqual({
            ...chipPicksOf({ nights: 18 })[0],
            ...long,
            sell_on_20d: '2027-03-01',
            options: {
                AMAT: { strike: 310, expiry: '2027-04-16', last_ask: 61.4 },
                KLAC: { strike: 130, expiry: '2027-04-16', last_ask: 24.79 },
                LRCX: { strike: 185, expiry: '2027-04-16', last_ask: 40.9 },
                TER: { strike: 112.5, expiry: '2027-04-16', last_ask: 23.36 },
            },
        });
        expect(last).toEqual({
            ...chipPicksOf()[0],
            ...long,
            sell_on_20d: '2027-06-08',
            options: {
                AMAT: { strike: 310, expiry: '2027-07-16', last_ask: 58.2 },
                KLAC: { strike: 145, expiry: '2027-07-16', last_ask: 27.4 },
                LRCX: { strike: 190, expiry: '2027-07-16', last_ask: 38.1 },
                TER: null,
            },
        });
    });

    it('gives each stock a strike, an expiration after the 20-day sell day and a last asking price, and a gain once that day is over, or none of the four, with a buy call or without one (#395)', () => {
        MOMENTS.forEach(({ nights }) => {
            linesOf(chipPicksCsv({ nights: nights, format: 21 })).forEach((line) => {
                STOCKS.forEach((id) => {
                    const [strike, expiry, ask, gain] = ['strike', 'expiry', 'last_ask', 'gain_20d'].map((term) => line[`${id}_option_${term}`]);

                    if (strike === '') {
                        expect([expiry, ask, gain]).toEqual(['', '', '']);
                    } else {
                        expect(Math.min(Number(strike), Number(ask))).toBeGreaterThan(0);
                        expect(opens(expiry) && expiry > line.sell_on_20d).toBe(true);
                        expect(gain === '').toBe(line.gain_20d === '');
                        expect(Number(gain)).toBeGreaterThanOrEqual(-1);
                    }
                });
            });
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

    it('is read in format 21 as in format 20, with the 20-day sell day and result, and each stock\'s call option, or null and not one of $0 for a stock with none (#395)', () => {
        MOMENTS.forEach(({ nights }) => {
            const csv = chipPicksCsv({ nights: nights, format: 21 });
            const rows = chipPicksOf({ nights: nights, format: 21 });
            const twenty = chipPicksOf({ nights: nights });

            expect(rows).toEqual(run({ kind: 'chip-picks', report: csv, name: CHIP_MODEL }).rows);
            linesOf(csv).forEach((line, at) => {
                const made = madeOn(line, '20d');
                const optionOf = (id) => (line[`${id}_option_strike`] === '' ? null : {
                    strike: Number(line[`${id}_option_strike`]),
                    expiry: line[`${id}_option_expiry`],
                    last_ask: Number(line[`${id}_option_last_ask`]),
                });

                expect(rows[at]).toEqual({
                    ...twenty[at],
                    sell_on_20d: line.sell_on_20d,
                    gain_20d: made,
                    won_20d: made === null ? null : made > 0,
                    options: Object.fromEntries(STOCKS.map((id) => [id, optionOf(id)])),
                });
            });
        });
    });

    it('agrees with the track record on every night both have: its call, each stock\'s gain, and what the four made', () => {
        CASES.forEach(({ nights, format, holds }) => {
            const track = Object.fromEntries(linesOf(chipTrackCsv({ nights: nights, format: format })).map((line) => [line.day, line]));

            linesOf(chipPicksCsv({ nights: nights, format: format })).forEach((line) => {
                const row = track[line.day];

                expect(Boolean(row)).toBe(line.gain_3d !== '');
                holds.filter(() => row).forEach((hold) => {
                    expect([line.call, line[`gain_${hold}`]]).toEqual([row.call, row[`baseline_call_gain_${hold}`]]);
                    STOCKS.forEach((id) => expect(line[`${id}_gain_${hold}`]).toBe(row[`${id}_gain_${hold}`]));
                });
            });
        });
    });

    it('agrees with the track record on the call options too in format 21: each one\'s gain, what they made, averaged, and whether that made money (#395)', () => {
        MOMENTS.forEach(({ nights }) => {
            const track = Object.fromEntries(linesOf(chipTrackCsv({ nights: nights, format: 21 })).map((line) => [line.day, line]));
            const won = { '': '', 0: 'false', 1: 'true' };

            linesOf(chipPicksCsv({ nights: nights, format: 21 })).filter((line) => track[line.day]).forEach((line) => {
                const row = track[line.day];

                expect([line.option_gain_20d, line.option_won_20d]).toEqual([row.baseline_option_gain_20d, won[row.baseline_option_wins_20d]]);
                STOCKS.forEach((id) => expect(line[`${id}_option_gain_20d`]).toBe(row[`${id}_option_gain_20d`]));
            });
        });
    });
});

describe('what a chip equipment builder leaves out when it is told to (#395)', () => {
    const ofOptions = (column) => column.includes('option');

    it('is the 20-day hold and its call options in format 20, whose reports are otherwise format 21\'s, but for the model\'s description', () => {
        MOMENTS.forEach(({ nights }) => {
            [chipEntry, chipSummaryReport].forEach((build) => {
                expect(build({ nights: nights })).toEqual({ ...withoutLongHold(build({ nights: nights, format: 21 })), description: chipEntry().description });
            });
            [chipTrackCsv, chipPicksCsv].forEach((build) => {
                expect(build({ nights: nights })).toBe(withoutColumns(build({ nights: nights, format: 21 }), (column) => column.endsWith('_20d') || ofOptions(column)));
            });
        });
        [chipModelOf, chipSummaryOf, chipTrackOf, chipPicksOf].forEach((build) => expect(JSON.stringify(build())).not.toContain('20d'));
    });

    it('is the call options with `options: false`, and no more: the 20-day hold stays', () => {
        MOMENTS.forEach(({ nights }) => {
            const chosen = { nights: nights, format: 21 };
            const report = chipSummaryReport(chosen);

            report.averages.holds['20d'] = without(report.averages.holds['20d'], ['options']);

            expect(chipSummaryReport({ ...chosen, options: false })).toStrictEqual(report);
            [chipTrackCsv, chipPicksCsv].forEach((build) => {
                expect(build({ ...chosen, options: false })).toBe(withoutColumns(build(chosen), ofOptions));
            });
        });
    });

    it('is read by the worker, with `options: false`, as null in the summary, and as nothing at all in the track record and the calls', () => {
        const summary = chipSummaryOf({ format: 21 });

        summary.averages.holds['20d'].options = null;

        expect(chipSummaryOf({ format: 21, options: false })).toStrictEqual(summary);
        expect(chipTrackOf({ format: 21, options: false })).toStrictEqual(chipTrackOf({ format: 21 }).map((row) => without(row, ['baseline_option_gain_20d'])));
        expect(chipPicksOf({ format: 21, options: false })).toStrictEqual(chipPicksOf({ format: 21 }).map((row) => without(row, ['options'])));
    });

    it('is the call options\' last asking prices with `prices: false`, and no more: each keeps its strike and its expiration, and is read with a price of null', () => {
        MOMENTS.forEach(({ nights }) => {
            const chosen = { nights: nights, format: 21 };
            const unpriced = (options) => Object.fromEntries(STOCKS.map((id) => [id, options[id] && { ...options[id], last_ask: null }]));

            expect(chipPicksCsv({ ...chosen, prices: false })).toBe(withoutColumns(chipPicksCsv(chosen), (column) => column.endsWith('_option_last_ask')));
            expect(chipPicksOf({ ...chosen, prices: false })).toStrictEqual(chipPicksOf(chosen).map((row) => ({ ...row, options: unpriced(row.options) })));
        });
    });
});

describe('every chip equipment builder (#393)', () => {
    it('answers plain json, with nothing in it a file could not hold: no undefined, no NaN and no negative zero', () => {
        CASES.forEach(({ nights, format }) => {
            [chipEntry, chipSummaryReport].forEach((build) => {
                const report = build({ nights: nights, format: format });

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

    it('hands out its own copy of the 20-day hold and the call options too (#395)', () => {
        const reports = () => [chipEntry({ format: 21 }), chipSummaryReport({ format: 21 }), format21ListingReport()];
        const [entry, summary, listing] = reports();
        const before = [entry, summary, listing].map((report) => JSON.stringify(report));

        entry.holds['20d'].score.call_gain = 1;
        summary.averages.holds['20d'].options.picks.KLAC.gain = 1;
        summary.check.holds['20d'].recent.gain = 1;
        summary.check.holds['20d'].years.pop();
        listing.tasks[0].scores.pop();
        listing.models.pop();

        expect(reports().map((report) => JSON.stringify(report))).toEqual(before);
    });
});
