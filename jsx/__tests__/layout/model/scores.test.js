/**
 * scores.test.js: what the model pages know about a score, a model's status and
 * its days (#243), which lists show loss's parts (#283), an options model's two
 * (#322), and a model's holds (#279), from format 5 a stock model's and
 * Combined (#300), with what a model's page says of them: when each comes in and
 * was first scored, which a model predicts, and the note under its checks (#300).
 * From #350, a home-values model, which counts months: its holds, when its
 * results come in, its pill, its loss to 4 places, and that it is compared with
 * no other model; and a rates model's twin, found by name, and the days it read
 * the rates on.
 *
 * From #361, tables-gnn-prices, which predicts less than the rest of its task: the
 * hold, the scores and the part of loss it has, its words and its checks, which
 * name no hold, the days its rank is taken over, and that every other model still
 * has all its task has. And the holds of 5-minute moves, which are minutes.
 *
 * From #365, the option pairs: their task, told by its id, its scores and their
 * notes, the score its pages open on, its 20 and 30-day holds and their lines,
 * that their loss has no parts and their models are compared with no other
 * task's, the formula and the two models beside it, and the NYSE's trading days
 * their first results come in on -- and that every other task's holds, scores
 * and sentences are as they were.
 *
 * From #370, a weather model, which counts weeks: the period each task counts in,
 * its one hold, next week, '2w', read off the listing's `holds`, and the lines
 * and results of it, its pill, the number of weeks it averages, which its
 * summary gives it and nothing else does, the order of the lists, its loss to 3
 * places beside a note of its own, its baseline, the better of two simple
 * guesses each week, that it is compared with no other model, the days of its
 * weeks and the night each prediction was made on, NOAA's outlook beside it
 * once its summary has NOAA's loss, from format 15 -- in words, either way, from
 * the model's loss over NOAA's weeks, and in a color of its own -- and NOAA's
 * risks, in NOAA's words -- and the categories of model a format 14 listing
 * names, of which a format 13 listing names none.
 *
 * From #376, the Refiner moves: their task, told by its id, which /model lists
 * after every other task of days, its lines, each pick's own and the notes, a
 * pick's figures on a model's score card, the trend from the summary, the years
 * a live version trained on, and the NYSE's trading days each call is bought,
 * sold and scored on -- the first result among them -- and the nights whose
 * results aren't in yet. And their three scores, Loss, Up/down AUC and Up/down
 * accuracy, whatever the listing names: the one the list and pages open on, a
 * format 16 listing's Up/down accuracy and a format 17 one's Loss, each one's
 * baseline, figure and notes, and its trend.
 *
 * From #393, the Chip equipment moves: their task, told by its id, which /model
 * lists after the Refiner moves, its two scores, how each prints and its note,
 * its holds of 3 days, no other task's, and 5, and their lines, the stage its
 * model is in on each -- before its first result, before its first with a buy
 * call, and after it -- the days its calls are sold and scored on, that a night
 * with no buy call has a result all the same, its trend from the summary, and
 * that its model is compared with no other until its task has another.
 *
 * From #395, their third hold, 20 days, which a listing has from format 21 on:
 * offered where the listing and the record have it and nowhere else, its line,
 * its stages, its days and the nights not in yet on it, that it is the one hold
 * scored with call options too, and that every other task's holds are as they
 * were.
 *
 * From #398, the VIX moves: their task, told by its id, which /model lists after the
 * Chip equipment moves, its one score, whatever the listing names, and its note, its
 * holds of 5 days and 20, and their lines, the stage each of its models is in on each,
 * what became of a night on a hold -- not in yet, no call, the VIX exactly where it
 * was, right or wrong -- the days its holds end, counted from the night itself and past
 * a market holiday, the nights not in yet, its trend from the summary, that its models
 * are compared with each other alone, and the nights every one of them made a call.
 *
 * The rule every chart and figure leans on is betterBy's: a difference is
 * positive where it is better, whichever way the score runs. Loss is lower-is-
 * better and the other three higher-is-better, so a sign written the wrong way
 * round for one of them reads as the opposite of what happened.
 */

import {
    ALWAYS_UP,
    BASELINE_DASH,
    CATEGORIES_FORMAT,
    CHIP_HOLDS,
    CHIP_MOVES,
    CHIP_SCORES,
    COMBINED,
    COMBINED_HOLD,
    COMPARE_COLORS,
    COMPARE_MAX,
    DEFAULT_HOLD,
    DEFAULT_SCORE,
    EVERY_NIGHT,
    HELD_OUT,
    HOLDS,
    HOLD_SCHEDULE,
    HOME_LOSS_NOTE,
    HOME_VALUES,
    HOUSING_CREDIT,
    KNOWN_SCORES,
    LOSS_PARTS,
    MINUTE_HOLDS,
    MINUTE_LOSS_PARTS,
    MINUTE_MOVES,
    MONTHS,
    MONTH_HOLDS,
    NAMED_HOLDS,
    NEVER_TRAINS,
    NO_CALL_SCORED,
    NOAA_NAME,
    NOAA_NOTE,
    OPTIONS_HOLD,
    OPTION_LOSS_PARTS,
    OWN_SCORES,
    PAGE_DASH,
    PAIRS,
    PAIR_HOLDS,
    PAIR_SCORES,
    PICK_NOTE,
    PREDICTS_ONLY,
    RATES_CREDIT,
    REFINERS,
    REFINER_AUC_NOTE,
    REFINER_LINE,
    REFINER_LOSS_NOTE,
    REFINER_NOTE,
    REFINER_SCORES,
    RESULT_NIGHTS,
    RISKS,
    SCORES,
    SCORING_OPACITY,
    STATUSES,
    TRADE_SCORES,
    TREND_MONTHS,
    TREND_WEEKS,
    VIX_HOLDS,
    VIX_MOVES,
    VIX_NOTE,
    VIX_SCORE,
    WEATHER_ALERTS,
    WEATHER_LOSS_NOTE,
    WEEK_BASELINE,
    WEEK_HOLDS,
    WEEK_LINE,
    WEEK_NOTE,
    WINDOW,
    WITHOUT_FLOODS,
    alignDays,
    attemptSeconds,
    averageDays,
    averageOver,
    baselineGuess,
    besideModel,
    betterBy,
    buyCallsLine,
    buyDay,
    callsLine,
    categoriesOf,
    categoryOf,
    chartColors,
    checkWords,
    checksNote,
    checksTable,
    chipStage,
    chosenScore,
    columnOf,
    comesIn,
    comesInLine,
    compareBlocked,
    countsFrom,
    daysAveraged,
    daysWaiting,
    fineTuneWords,
    firstCallResult,
    firstMonthLine,
    firstNight,
    firstResult,
    firstResultComes,
    firstResultDay,
    firstResultLine,
    firstTradingDay,
    formatClose,
    formatDuration,
    formatGain,
    formatGap,
    formatScore,
    formatShare,
    formatSignedTick,
    formatStarted,
    formatTick,
    formulaOf,
    guessWords,
    hasOptionsHold,
    hasScore,
    heldOut,
    holdEnd,
    holdKey,
    holdLabel,
    holdLine,
    holdName,
    holdNote,
    holdsAmong,
    holdsFor,
    holdsOf,
    holdsPredicted,
    inChips,
    inMinutes,
    inMonths,
    inPairs,
    inRefiners,
    inVix,
    inWeeks,
    isFormula,
    modelTypeName,
    isHold,
    isMinuteHold,
    isMonthHold,
    isOwnPart,
    isScore,
    isWeekHold,
    isWeekly,
    levelWith,
    listLine,
    listedHolds,
    liveKind,
    liveNight,
    longDay,
    lossParts,
    madeDay,
    minutesIn,
    monthName,
    monthResultDay,
    monthsAfter,
    monthsIn,
    namedHold,
    newestNight,
    newestTest,
    nextBusinessDay,
    nightName,
    nightWords,
    nightsWaiting,
    nightsWords,
    noCallLine,
    noResultsYet,
    noaaOf,
    noaaWords,
    noteOf,
    onThe,
    oneHold,
    onlyWords,
    orderTasks,
    partsOf,
    percentOf,
    periodOf,
    pickLine,
    pickRows,
    predictedWeek,
    predictsLine,
    predictsOnly,
    readsRates,
    recentDays,
    refinerBaseline,
    refinerCardNote,
    refinerFigure,
    refinerTrend,
    resultDays,
    resultLag,
    resultName,
    riskWords,
    roundAxis,
    rowScored,
    runDate,
    scoreIn,
    scoreKeeper,
    scoreOf,
    scoreOnHold,
    scoredSpan,
    scoresBy,
    scoresFor,
    emptyHolds,
    scoresAt,
    scoresOn,
    sellDay,
    sharedCalls,
    sharedScores,
    shortDay,
    shortMonth,
    showsParts,
    sortModels,
    standing,
    statusLabel,
    statusOf,
    takenDown,
    trackLine,
    tradesOptions,
    tradingDaysAfter,
    trainedDays,
    trainedOn,
    typeName,
    typesOf,
    twoPasses,
    newYorkToday,
    vixResult,
    vixStage,
    weekDay,
    weekEnd,
    weekMade,
    weekScored,
    weekSpan,
    weeksAfter,
    weeksSpan,
    wentLiveNights,
    wentLiveOn,
    whenRows,
    withRatesDays,
    withSummary,
    withoutRates,
    yearDay,
} from '../../../import/layout/model/scores.js';
import { colors_categorical, themeColors } from '../../../import/general/colors.js';
import {
    CHIP_TASK,
    FORMULA_VIX,
    MLP_VIX,
    MODEL_CATEGORIES,
    OPTIONS_TASK,
    OPTION_GAIN_PINBALL,
    PAIRS_TASK,
    STOCK_SCORES,
    TASKS,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    WEATHER_TASK,
    behindOf,
    chipModelOf,
    chipSummaryOf,
    chipToday,
    chipTrackOf,
    downModelOf,
    format12Of,
    format13ListingOf,
    format13Of,
    format14ListingOf,
    format20ListingOf,
    format21ListingOf,
    format22ListingOf,
    heldListingOf,
    heldModelOf,
    heldTrackOf,
    holdsBehindOf,
    listingOf,
    minutesListingOf,
    minutesTrackOf,
    modelOf,
    olderTrackOf,
    optionsListingOf,
    optionsTrackOf,
    pairsModelOf,
    pairsTrackOf,
    pricesListingOf,
    pricesModelOf,
    pricesRecordsOf,
    ptGnnHistory,
    ptOptionsHistory,
    trackOf,
    vixModelOf,
    vixPicksOf,
    vixSummaryOf,
    vixToday,
    vixTrackOf,
    weatherHistoryOf,
    weatherModelOf,
    weatherSummaryOf,
    weatherTrackOf,
} from '../../../test-support/model-fixtures.js';

describe('the scores', () => {
    it('are the four the api keeps, loss alone lower-is-better', () => {
        expect(SCORES.map((score) => score.key)).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
        expect(SCORES.filter((score) => score.lower).map((score) => score.key)).toEqual(['loss']);
    });

    it('each carry a note saying what they measure, and which way is better (#265)', () => {
        SCORES.forEach((score) => {
            expect(score.note).toMatch(/\.$/);
            expect(score.note).toMatch(score.lower ? /Lower is better/ : /higher is better/);
        });
    });

    it('say in loss\'s note that it is three scores added, and what knowing nothing scores (#265)', () => {
        const { note } = SCORES.find((score) => score.key === 'loss');

        expect(note).toBe(
            'Loss adds three scores: up or down, beating the average stock, and the size of the move. Lower is better. '
            + 'A coin flip scores 0.693 on each of the first two. The baseline is what knowing nothing scored on the same days.',
        );
    });

    it('open on loss, which decides what goes live', () => {
        expect(DEFAULT_SCORE).toBe('loss');
    });

    it('fall back to loss for a key that is none', () => {
        expect(scoreOf('auc_up').label).toBe('Up/down AUC');
        expect(scoreOf('f1').key).toBe('loss');
        expect(scoreOf(undefined).key).toBe('loss');
    });
});

describe('loss\'s three parts (#265)', () => {
    //
    // a track record's day whose 20-day averages are `average` and the
    // baseline's `baseline`
    //
    const dayOf = (average, baseline) => ({ day: '2026-10-16', average: average, baseline_average: baseline });
    const BASE = { up_log_loss: 0.71347, beats_log_loss: 0.69315, move_pinball: 0.26065 };

    it('are the three columns a history and a track record add up to loss, by the names the pages give them', () => {
        expect(LOSS_PARTS).toEqual([
            { key: 'up_log_loss', label: 'Up or down' },
            { key: 'beats_log_loss', label: 'Beats the average stock' },
            { key: 'move_pinball', label: 'Size of the move' },
        ]);
    });

    it('are named in loss\'s note, each as the pages name it', () => {
        const { note } = SCORES.find((score) => score.key === 'loss');

        LOSS_PARTS.forEach((part) => expect(note.toLowerCase()).toContain(part.label.toLowerCase().replace('beats', 'beating')));
    });

    it('are no score the picker offers', () => {
        LOSS_PARTS.forEach((part) => expect(SCORES.map((score) => score.key)).not.toContain(part.key));
    });

    it('read a day\'s 20-day averages of each, beside the baseline\'s, each lower-is-better as loss is', () => {
        //
        // tables-gnn's first five days, to 2026-10-16
        //
        const parts = lossParts(dayOf({ up_log_loss: 0.72254, beats_log_loss: 0.72046, move_pinball: 0.26018 }, BASE));

        expect(parts.map((part) => [part.label, part.value, part.baseline, part.stands])).toEqual([
            ['Up or down', 0.72254, 0.71347, 'worse'],
            ['Beats the average stock', 0.72046, 0.69315, 'worse'],
            ['Size of the move', 0.26018, 0.26065, 'better'],
        ]);
    });

    it('stand as the two are printed: 0.260 against 0.261 is better, and two printed alike are level', () => {
        //
        // 0.00047 apart, which standing alone would call level
        //
        expect(standing(betterBy(0.26018, 0.26065, 'loss'), 'loss')).toBe('level');
        expect(lossParts(dayOf({ up_log_loss: 0.7, beats_log_loss: 0.7, move_pinball: 0.26018 }, BASE))[2].stands).toBe('better');
        expect(lossParts(dayOf({ up_log_loss: 0.7134, beats_log_loss: 0.69, move_pinball: 0.26 }, BASE))[0].stands).toBe('level');
    });

    it('stand against nothing where the baseline has none of a part', () => {
        const parts = lossParts(dayOf({ up_log_loss: 0.72, beats_log_loss: 0.7, move_pinball: 0.26 }, { ...BASE, move_pinball: null }));

        expect(parts[2]).toMatchObject({ value: 0.26, baseline: null, stands: null });
        expect(parts[0].stands).toBe('worse');
    });

    it('are none for a day without all three, as a track record written before them has', () => {
        expect(lossParts(olderTrackOf(3)[2])).toEqual([]);
        expect(lossParts(dayOf({ up_log_loss: 0.72, beats_log_loss: null, move_pinball: 0.26 }, BASE))).toEqual([]);
        expect(lossParts(dayOf(null, BASE))).toEqual([]);
        expect(lossParts(undefined)).toEqual([]);
    });

    it('add up to the day\'s 20-day loss, as the track record\'s fixtures do', () => {
        const last = trackOf(25).slice(-1)[0];
        const parts = lossParts(last);

        expect(parts.reduce((sum, part) => sum + part.value, 0)).toBeCloseTo(last.average.loss, 10);
        expect(parts.reduce((sum, part) => sum + part.baseline, 0)).toBeCloseTo(last.baseline_average.loss, 10);
    });
});

describe('an options model\'s two parts (#322)', () => {
    const last = (hold) => {
        const rows = optionsTrackOf(30);
        const newest = rows[rows.length - 1];

        return { newest: newest, parts: lossParts(newest, hold, OPTIONS_TASK) };
    };

    it('are the two columns its track record adds up to loss on each hold, by the names the pages give them', () => {
        expect(OPTION_LOSS_PARTS).toEqual([
            { key: 'profit_log_loss', label: 'Makes money' },
            { key: 'gain_pinball', label: 'Size of the gain' },
        ]);
        OPTION_LOSS_PARTS.forEach((part) => expect(KNOWN_SCORES.map((score) => score.key)).not.toContain(part.key));
    });

    it('are the parts of a task that trades options, and a stock task\'s are its three, as before format 3 too', () => {
        expect(partsOf(OPTIONS_TASK)).toBe(OPTION_LOSS_PARTS);
        expect(partsOf(TASKS[0])).toBe(LOSS_PARTS);
        expect(partsOf({ id: 'next-day-move', scores: STOCK_SCORES })).toBe(LOSS_PARTS);
        expect(partsOf(undefined)).toBe(LOSS_PARTS);
    });

    it('read a hold\'s averages of each, beside the baseline\'s, adding up to its loss', () => {
        const { newest, parts } = last(5);

        expect(parts.map((part) => [part.label, part.stands])).toEqual([['Makes money', 'better'], ['Size of the gain', 'level']]);
        expect(parts[0].value).toBe(newest.average.profit_log_loss_5d);
        expect(parts[0].baseline).toBe(newest.baseline_average.profit_log_loss_5d);
        expect(parts[1].value).toBeCloseTo(OPTION_GAIN_PINBALL, 10);
        expect(parts[1].baseline).toBeCloseTo(OPTION_GAIN_PINBALL, 10);
        expect(parts.reduce((sum, part) => sum + part.value, 0)).toBeCloseTo(newest.average.loss_5d, 10);
        expect(parts.reduce((sum, part) => sum + part.baseline, 0)).toBeCloseTo(newest.baseline_average.loss_5d, 10);
    });

    it('are the 1-day hold\'s on no hold, the hold its plain columns repeat, which have no parts', () => {
        const { newest, parts } = last(null);

        expect(newest.average.profit_log_loss).toBeUndefined();
        expect(parts[0].value).toBe(newest.average.profit_log_loss_1d);
        expect(parts[1].value).toBe(newest.average.gain_pinball_1d);
        expect(lossParts(newest, undefined, OPTIONS_TASK)).toEqual(parts);
    });

    it('are none on a hold with no result yet, nor for a track record without their columns, nor read as a stock model\'s', () => {
        const { newest } = last(20);
        const without = { ...newest, average: { ...newest.average, gain_pinball_1d: null } };

        expect(lossParts(optionsTrackOf(10).slice(-1)[0], 20, OPTIONS_TASK)).toEqual([]);
        expect(lossParts(without, 1, OPTIONS_TASK)).toEqual([]);
        expect(lossParts(newest, 1)).toEqual([]);
    });
});

describe('showsParts: the lists that show loss\'s parts in place of its sum (#283)', () => {
    it('is true on Loss, for a task of stocks, before format 3 and from it on', () => {
        expect(showsParts('loss', TASKS[0])).toBe(true);
        expect(showsParts('loss', { id: 'next-day-move', scores: STOCK_SCORES })).toBe(true);
        expect(showsParts('loss', undefined)).toBe(true);
    });

    it('is false on any other score', () => {
        SCORES.concat(TRADE_SCORES).filter((score) => score.key !== 'loss').forEach((score) => {
            expect({ key: score.key, shows: showsParts(score.key, TASKS[0]) }).toEqual({ key: score.key, shows: false });
        });
    });

    it('is true on Loss for a task that trades options too, whose two parts its list shows (#322)', () => {
        expect(showsParts('loss', OPTIONS_TASK)).toBe(true);
        expect(showsParts('profit_auc', OPTIONS_TASK)).toBe(false);
    });
});

describe('formatting', () => {
    it('prints a score to three places, a share as a percentage to one, and a dash for none', () => {
        expect(formatScore(1.23456, 'loss')).toBe('1.235');
        expect(formatScore(0.5432, 'acc_up')).toBe('54.3%');
        expect(formatScore(null, 'loss')).toBe('–');
        expect(formatScore(NaN, 'loss')).toBe('–');
    });

    it('prints a gap unsigned, a share\'s in points', () => {
        expect(formatGap(-0.0345, 'loss')).toBe('0.035');
        expect(formatGap(-0.012, 'acc_up')).toBe('1.2 pts');
        expect(formatGap(undefined, 'loss')).toBe('–');
    });

    it('prints an axis\'s tick in as few places as it needs', () => {
        expect(formatTick(1.6, 'loss')).toBe('1.6');
        expect(formatTick(1.6254, 'loss')).toBe('1.625');
        expect(formatTick(0.5, 'acc_up')).toBe('50%');
        expect(formatTick(0.5134, 'acc_up')).toBe('51.3%');
        expect(formatTick(null, 'loss')).toBe('');
    });

    it('signs a difference\'s tick, and calls nothing 0', () => {
        expect(formatSignedTick(0.01, 'loss')).toBe('+0.01');
        expect(formatSignedTick(-0.01, 'auc_up')).toBe('−0.01');
        expect(formatSignedTick(0.012, 'acc_up')).toBe('+1.2 pts');
        expect(formatSignedTick(0.00001, 'loss')).toBe('0');
        expect(formatSignedTick(0, 'acc_up')).toBe('0');
        expect(formatSignedTick(null, 'loss')).toBe('');
    });
});

describe('how long an attempt took, and when it started (#247)', () => {
    it('prints a duration to the whole second, in hours and minutes as it needs them', () => {
        expect([52, 532, 600.4, 3605].map(formatDuration)).toEqual(['52 s', '8 min 52 s', '10 min 0 s', '1 h 0 min 5 s']);
    });

    it('prints a duration under ten seconds to a tenth, as the history keeps it (#251)', () => {
        expect([0.2, 1.3, 9.9, 9.94, 9.95, 10].map(formatDuration)).toEqual(['0.2 s', '1.3 s', '9.9 s', '9.9 s', '10 s', '10 s']);
    });

    it('carries a second rounded up into the minute or hour, rather than printing 60 of it', () => {
        expect(formatDuration(59.6)).toBe('1 min 0 s');
        expect(formatDuration(3599.5)).toBe('1 h 0 min 0 s');
        expect(formatDuration(20 * 3600 + 61)).toBe('20 h 1 min 1 s');
    });

    it('prints nothing for a duration that is none', () => {
        [null, undefined, NaN, -1, '532'].forEach((value) => expect(formatDuration(value)).toBe(''));
    });

    it('prints when an attempt started, its day before its time, in Eastern time, in summer and in winter (#327)', () => {
        expect(formatStarted('2026-10-16T07:58:10+00:00')).toBe('Fri Oct 16, 3:58 AM ET');
        expect(formatStarted('2026-12-16T08:58:10+00:00')).toBe('Wed Dec 16, 3:58 AM ET');
        expect(formatStarted('2026-07-01T16:05:00Z')).toBe('Wed Jul 1, 12:05 PM ET');
        expect(formatStarted('2026-10-16T03:58:10-04:00')).toBe('Fri Oct 16, 3:58 AM ET');
    });

    it('dates a start past midnight UTC by its day in New York, as its night is named (#327)', () => {
        expect(formatStarted('2026-10-30T02:10:00Z')).toBe('Thu Oct 29, 10:10 PM ET');
        expect(formatStarted('2026-12-01T04:30:00+00:00')).toBe('Mon Nov 30, 11:30 PM ET');
        expect(formatStarted('2026-10-30T00:05:00-04:00')).toBe('Fri Oct 30, 12:05 AM ET');
    });

    it('prints nothing for anything but an instant with its offset, which would be read in the reader\'s zone', () => {
        [null, '', 'soon', '2026-10-16', '2026-10-16T07:58:10', '2026-13-45T07:58:10Z', 1792137490].forEach((value) => {
            expect(formatStarted(value)).toBe('');
        });
    });

    it('names an options model\'s days with their weekdays, the same day in every zone (#290)', () => {
        expect(weekDay('2026-10-20')).toBe('Tue, Oct 20');
        expect(weekDay('2026-11-19')).toBe('Thu, Nov 19');
        expect(weekDay(null)).toBe('');
    });

    it('takes today as New York has it, in summer and in winter, wherever the reader is (#290)', () => {
        expect(newYorkToday(new Date('2026-10-23T03:30:00Z'))).toBe('2026-10-22');
        expect(newYorkToday(new Date('2026-10-23T04:30:00Z'))).toBe('2026-10-23');
        expect(newYorkToday(new Date('2026-12-01T04:30:00Z'))).toBe('2026-11-30');
        expect(newYorkToday(new Date('2026-12-01T05:30:00Z'))).toBe('2026-12-01');
        expect(newYorkToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
});

describe('a night\'s time in all, its fine-tuning counted in, and its name (#318, #324)', () => {
    //
    // a night's times as the history gives them, in seconds
    //
    const night = (total, again = null, overrides = {}) => ({ total_seconds: total, trained_again_seconds: again, trained_again: again === null ? null : true, ...overrides });

    it('adds a second pass to the first pass\'s whole time', () => {
        expect(attemptSeconds(night(2592.5, 657.7))).toBeCloseTo(3250.2);
        expect(formatDuration(attemptSeconds(night(2592.5, 657.7)))).toBe('54 min 10 s');
        expect(attemptSeconds(night(13.7, 4.1))).toBeCloseTo(17.8);
        expect(attemptSeconds(night(100, 0))).toBe(100);
    });

    it('is the first pass\'s time alone where there was no second pass, or it reads as none', () => {
        [null, undefined, -3, NaN, '657.7'].forEach((again) => {
            expect(attemptSeconds(night(2592.5, again))).toBe(2592.5);
        });
    });

    it('is none where the first pass has no time, as before the trainer kept them, whatever the second pass says', () => {
        [null, undefined, -1, NaN].forEach((total) => {
            expect(attemptSeconds(night(total, 657.7))).toBeNull();
        });
        expect(attemptSeconds(null)).toBeNull();
    });

    it('notes a fine-tuned night what its time is made of: the training and test, then the fine-tuning, by that name (#324)', () => {
        expect(twoPasses(night(2592.5, 657.7))).toBe(
            '43 min 13 s for the new version’s training and test, then 10 min 58 s fine-tuning it.'
        );
        expect(twoPasses(night(2592.5, 657.7))).not.toMatch(/pass|again/i);
    });

    it('says the tested version went live instead where the fine-tuned one did not, its time counted all the same (#324)', () => {
        expect(twoPasses(night(2592.5, 657.7, { trained_again: false }))).toBe(
            '43 min 13 s for the new version’s training and test, then 10 min 58 s fine-tuning it. The tested version went live instead.'
        );
    });

    it('notes nothing for a night with one pass, or no first pass\'s time', () => {
        expect(twoPasses(night(2592.5))).toBe('');
        expect(twoPasses(night(2592.5, -3))).toBe('');
        expect(twoPasses(night(null, 657.7))).toBe('');
        expect(twoPasses(null)).toBe('');
    });

    it('reads pt-gnn\'s and pt-options\' real nights: one second pass, on pt-gnn\'s Oct 27 night alone', () => {
        const noted = (rows) => rows.map(twoPasses).filter(Boolean);

        expect(noted(ptGnnHistory())).toHaveLength(1);
        expect(noted(ptOptionsHistory())).toEqual([]);
        expect(ptOptionsHistory().map((row) => formatDuration(attemptSeconds(row)))).toEqual(
            ['1 h 21 min 6 s', '30 min 1 s', '1 h 31 min 42 s', '41 min 0 s', '57 min 0 s']
        );
    });

    it('names a night by its weekday and day, with no comma, the same day in every zone', () => {
        expect(nightName('2026-10-27')).toBe('Tue Oct 27');
        expect(nightName('2026-10-24')).toBe('Sat Oct 24');
        expect(nightName('2026-11-01')).toBe('Sun Nov 1');
        expect(nightName('')).toBe('');
        expect(nightName(null)).toBe('');
    });

    it('says when the newest night\'s test ran, the morning and its time in Eastern time, as every start is printed (#327)', () => {
        expect(newestTest(ptOptionsHistory())).toBe('Wed Oct 28, 5:39 AM ET');
        expect(newestTest(ptGnnHistory())).toBe('Wed Oct 28, 4:43 AM ET');
    });

    it('says nothing of a newest night with no start, nor of a history with no nights', () => {
        const rows = ptOptionsHistory();

        rows[rows.length - 1] = { ...rows[rows.length - 1], started: null };

        expect(newestTest(rows)).toBe('');
        expect(newestTest([])).toBe('');
        expect(newestTest(null)).toBe('');
    });
});

describe('betterBy and standing', () => {
    it('is positive for a lower loss, and for a higher score of the rest', () => {
        expect(betterBy(1.5, 1.6, 'loss')).toBeCloseTo(0.1);
        expect(betterBy(1.7, 1.6, 'loss')).toBeCloseTo(-0.1);
        expect(betterBy(0.6, 0.5, 'auc_up')).toBeCloseTo(0.1);
        expect(betterBy(0.4, 0.5, 'acc_up')).toBeCloseTo(-0.1);
    });

    it('is nothing where either side is missing', () => {
        expect(betterBy(null, 1.6, 'loss')).toBeNull();
        expect(betterBy(1.6, undefined, 'loss')).toBeNull();
    });

    it('stands better, worse, or level where the two print alike', () => {
        expect(standing(0.01, 'loss')).toBe('better');
        expect(standing(-0.01, 'loss')).toBe('worse');
        expect(standing(0.0001, 'loss')).toBe('level');
        expect(standing(0.0004, 'acc_up')).toBe('level');
        expect(standing(null, 'loss')).toBe('level');
    });
});

describe('a model\'s status', () => {
    it('is Retired once retired, New under 20 scored days, and Live otherwise', () => {
        expect(statusOf(modelOf({ retired: '2026-10-01', scored_days: 3 }))).toBe('retired');
        expect(statusOf(modelOf({ scored_days: 19 }))).toBe('new');
        expect(statusOf(modelOf({ scored_days: 20 }))).toBe('live');
    });

    it('says how far a new model is through the days it needs, and only New before its first (#293)', () => {
        expect(statusLabel(modelOf({ scored_days: 6 }))).toBe('New · day 6 of 20');
        expect(statusLabel(modelOf({ scored_days: 1 }))).toBe('New · day 1 of 20');
        expect(statusLabel(modelOf({ scored_days: 19 }))).toBe('New · day 19 of 20');
        expect(statusLabel(modelOf({ scored_days: 0 }))).toBe('New');
        expect(statusLabel(modelOf())).toBe('Live');
        expect(statusLabel(modelOf({ retired: '2026-10-01' }))).toBe('Retired');
    });

    it('says how a live version came to be live, and nothing for a kind it does not know', () => {
        expect(liveKind('first')).toBe('first version');
        expect(liveKind('nightly')).toBe('nightly update');
        expect(liveKind('weekly')).toBe('weekly retrain');
        expect(liveKind(null)).toBe('');
    });
});

describe('the days a model\'s scores average (#293)', () => {
    it('are the listing\'s average_days, which the worker gives the listing and every model', () => {
        expect(averageDays(modelOf({ average_days: 30 }))).toBe(30);
        expect(averageDays({ ...listingOf(), average_days: 1 })).toBe(1);
    });

    it('are 20 for a model or a listing without them, as before format 4, and for one that is not a whole number of 1 or more', () => {
        expect(WINDOW).toBe(20);
        expect(averageDays(modelOf())).toBe(20);
        expect(averageDays(listingOf())).toBe(20);
        expect(averageDays(null)).toBe(20);
        expect(averageDays(undefined)).toBe(20);
        [0, -5, 2.5, '30', null, NaN, Infinity].forEach((days) => {
            expect(averageDays(modelOf({ average_days: days }))).toBe(20);
        });
    });

    it('decide when a model stops being New', () => {
        expect(statusOf(modelOf({ average_days: 30, scored_days: 25 }))).toBe('new');
        expect(statusOf(modelOf({ average_days: 30, scored_days: 29 }))).toBe('new');
        expect(statusOf(modelOf({ average_days: 30, scored_days: 30 }))).toBe('live');
        expect(statusOf(modelOf({ average_days: 5, scored_days: 6 }))).toBe('live');
    });

    it('are what a New model\'s pill counts to', () => {
        expect(statusLabel(modelOf({ average_days: 30, scored_days: 25 }))).toBe('New · day 25 of 30');
        expect(statusLabel(modelOf({ average_days: 30, scored_days: 0 }))).toBe('New');
        expect(statusLabel(modelOf({ average_days: 30, scored_days: 30 }))).toBe('Live');
    });

    it('do not say whether a model is down or retired: those come first, whatever its days', () => {
        expect(statusLabel(downModelOf({ average_days: 30, scored_days: 4 }))).toBe('Behind baseline');
        expect(statusLabel(modelOf({ average_days: 30, scored_days: 4, retired: '2026-10-01' }))).toBe('Retired');
    });
});

describe('a live version taken down for doing worse than the baseline (#263)', () => {
    it('is Behind baseline, whatever its days, and Retired wins over it', () => {
        expect(statusOf(downModelOf())).toBe('down');
        expect(statusOf(downModelOf({ scored_days: 7 }))).toBe('down');
        expect(statusOf(downModelOf({ retired: '2026-10-20' }))).toBe('retired');
        expect(statusLabel(downModelOf())).toBe('Behind baseline');
    });

    it('is a status of its own, offered between New and Retired', () => {
        expect(STATUSES.map((status) => status.key)).toEqual(['live', 'new', 'down', 'retired']);
    });

    it('says when, with the day held on one line where a narrow cell wraps it', () => {
        expect(takenDown('2026-10-19')).toBe('Taken down Oct 19');
    });

    it('words the check of each day on its own, and of an average', () => {
        expect(checkWords({ days: 1, in_a_row: 5 })).toBe('worse than the baseline 5 scored days in a row');
        expect(checkWords({ days: 5, in_a_row: 10 })).toBe('its 5-day average was worse than the baseline’s 10 days in a row');
        expect(checkWords({ days: 20, in_a_row: 5 })).toBe('its 20-day average was worse than the baseline’s 5 days in a row');
    });

    it('says a single day as a day, and leaves out a count it does not have', () => {
        expect(checkWords({ days: 1, in_a_row: 1 })).toBe('worse than the baseline 1 scored day in a row');
        expect(checkWords({ days: 5, in_a_row: 1 })).toBe('its 5-day average was worse than the baseline’s 1 day in a row');
        expect(checkWords({ days: 1, in_a_row: null })).toBe('worse than the baseline');
        expect(checkWords({ days: 5, in_a_row: null })).toBe('its 5-day average was worse than the baseline’s');
    });

    it('says why a take-down no check did was made, from format 4 (#295)', () => {
        expect(checkWords({ reason: 'not_ahead', days: null, in_a_row: null })).toBe('it went live without beating the baseline');
        expect(checkWords({ reason: 'track_record', days: null, in_a_row: null })).toBe('its track record showed nothing better than the baseline');
        expect(checkWords({ reason: 'track_record', days: null, in_a_row: null, hold: null })).toBe('its track record showed nothing better than the baseline');
    });

    it('words a take-down for doing worse as every one before format 4, and one whose check it cannot read without it (#295)', () => {
        expect(checkWords({ reason: 'worse', days: 1, in_a_row: 5 })).toBe('worse than the baseline 5 scored days in a row');
        expect(checkWords({ reason: 'worse', days: null, in_a_row: 5 })).toBe('worse than the baseline 5 days in a row');
        expect(checkWords({ reason: 'worse', days: null, in_a_row: null })).toBe('worse than the baseline');
        expect(checkWords({ reason: 'worse', days: null, in_a_row: null, hold: 5 })).toBe('its 5-day hold did worse than the baseline');
    });

    it('never says null, whatever a take-down leaves out (#295)', () => {
        ['worse', 'not_ahead', 'track_record'].forEach((reason) => {
            [{}, { days: null }, { in_a_row: null }, { days: null, in_a_row: null, hold: null }].forEach((counts) => {
                expect(checkWords({ reason: reason, ...counts })).not.toMatch(/null|undefined|NaN/);
            });
        });
    });

    it('gives how many days in a row each check has been worse as a table, of how many take a version down (#300)', () => {
        expect(checksTable(behindOf())).toEqual({
            checks: [{ days: 1, name: 'Each day' }, { days: 5, name: '5-day average' }, { days: 20, name: '20-day average' }],
            rows: [{ key: 'checks', hold: null, name: '', counts: ['4 of 5', '0 of 10', 'not yet'] }],
        });
        expect(checksTable(behindOf(0, 2, 1)).rows[0].counts).toEqual(['0 of 5', '2 of 10', '1 of 5']);
    });

    it('gives no table for a listing that gives no checks, as one before format 2', () => {
        expect(checksTable([])).toBeNull();
        expect(checksTable(undefined)).toBeNull();
        expect(checksTable(modelOf().behind)).toBeNull();
    });
});

describe('trainedOn, what a live version learned from (#295)', () => {
    const DAYS = { training: 7, stopping: 3, first: '2026-10-05', last: '2026-10-19' };

    it('says the first and last of every day it read, and no count of them, which did not add up (#315)', () => {
        expect(trainedOn({ since: '2026-10-23', kind: 'first', days: DAYS })).toBe('Oct 5 – Oct 19');
        expect(trainedOn({ days: { ...DAYS, training: 1 } })).toBe('Oct 5 – Oct 19');
    });

    it('says a first day that is its last once', () => {
        expect(trainedOn({ days: { ...DAYS, training: 1, stopping: 0, first: '2026-10-19' } })).toBe('Oct 19');
    });

    it('says every day of a version that trained again with its held-out days, from format 6 (#315)', () => {
        expect(trainedOn({ days: { training: 13, stopping: 0, first: '2026-10-05', last: '2026-10-22' } })).toBe('Oct 5 – Oct 22');
    });

    it('says nothing where the listing gives none, as before format 4', () => {
        expect(trainedOn({ since: '2026-10-23', kind: 'first', days: null })).toBe('');
        expect(trainedOn({ since: '2026-10-23', kind: 'first' })).toBe('');
        expect(trainedOn(null)).toBe('');
        expect(trainedOn(undefined)).toBe('');
    });
});

describe('fineTuneWords, the check of a live version\'s fine-tune, from format 6 (#315)', () => {
    it('says it passed, and by how much it did better', () => {
        expect(fineTuneWords({ passed: true, by: 0.0021, slack: 0.005 })).toBe('Passed, 0.002 better');
    });

    it('says a gap that prints as 0.000 is level, either way', () => {
        expect(fineTuneWords({ passed: true, by: 0.0004, slack: 0.005 })).toBe('Passed, level');
        expect(fineTuneWords({ passed: true, by: -0.0004, slack: 0.005 })).toBe('Passed, level');
    });

    it('says by how much it did worse, within or past the gap allowed', () => {
        expect(fineTuneWords({ passed: true, by: -0.0031, slack: 0.005 })).toBe('Passed, 0.003 worse, within the 0.005 allowed');
        expect(fineTuneWords({ passed: false, by: -0.0079, slack: 0.005 })).toBe('Failed, 0.008 worse, past the 0.005 allowed');
    });

    it('says nothing where the listing gives no check', () => {
        expect(fineTuneWords(null)).toBe('');
        expect(fineTuneWords(undefined)).toBe('');
    });
});

describe('chartColors', () => {
    it('draws in the theme\'s grays, and the site\'s blue and red for better and worse', () => {
        const light = chartColors('light');
        const dark = chartColors('dark');

        expect(light.ink).toBe(themeColors('light')['gray-8']);
        expect(dark.page).toBe(themeColors('dark')['white-1']);
        expect(light.better).toBe('#1c5cab');
        expect(dark.better).toBe('#86b6ef');
        expect(light.worse).toBe('#d03b3b');
        expect(dark.worse).toBe('#e66767');
    });

    it('draws the live version green, the baseline amber and how long an attempt took teal, in either theme (#251)', () => {
        expect(chartColors('light')).toMatchObject({ live: '#237616', baseline: '#c98500', took: '#1baf7a' });
        expect(chartColors('dark')).toMatchObject({ live: '#4a993e', baseline: '#eda100', took: '#199e70' });
    });

    it('draws a second pass in a teal of its own, dark by day and light by night (#318)', () => {
        expect(chartColors('light').tookAgain).toBe('#0b5f58');
        expect(chartColors('dark').tookAgain).toBe('#7fdcc8');
    });

    it('draws the carried-forward guess a home-values model is set beside in a purple of its own, dark by day and light by night (#350)', () => {
        expect(chartColors('light').carried).toBe('#4a3aa7');
        expect(chartColors('dark').carried).toBe('#a99cf0');

        const others = (theme) => Object.entries(chartColors(theme)).filter(([key]) => key !== 'carried').map(([, color]) => color);

        expect(others('light')).not.toContain('#4a3aa7');
        expect(others('dark')).not.toContain('#a99cf0');
    });

    it('dashes the baseline, a longer dash on a model\'s page (#300), and lightens an attempt\'s scoring to half in both themes', () => {
        expect(BASELINE_DASH).toBe('5 4');
        expect(PAGE_DASH).toBe('7 5');
        expect(SCORING_OPACITY).toBe(0.5);
    });

    it('compares in three fixed colors, the same in either theme', () => {
        expect(COMPARE_MAX).toBe(3);
        expect(COMPARE_COLORS).toEqual(colors_categorical.slice(0, 3));
    });
});

describe('days', () => {
    it('names a day the same in every zone', () => {
        expect(shortDay('2026-10-14')).toBe('Oct 14');
        expect(longDay('2026-10-14')).toBe('Wed, Oct 14, 2026');
        expect(shortDay(null)).toBe('');
        expect(longDay('')).toBe('');
    });

    it('lines several records up on every day any of them holds, a gap where one has none', () => {
        const a = trackOf(2, '2026-09-01');
        const b = trackOf(2, '2026-09-02');
        const aligned = alignDays({ a: a, b: b, gone: null });

        expect(aligned.map((entry) => entry.day)).toEqual(['2026-09-01', '2026-09-02', '2026-09-03']);
        expect(aligned[0].a).toBe(a[0]);
        expect(aligned[0].b).toBeUndefined();
        expect(aligned[2].b).toBe(b[1]);
    });

    it('takes the last days of them all as the trend lines\' axis', () => {
        expect(recentDays({ a: trackOf(70) })).toHaveLength(60);
        expect(recentDays({ a: trackOf(3) }, 2)).toEqual(['2026-09-02', '2026-09-03']);
    });
});

describe('sortModels', () => {
    const { models } = listingOf();
    const names = (sorted) => sorted.map((model) => model.name);

    it('puts the lowest loss first, and the highest of any other score', () => {
        expect(names(sortModels(models, 'score', 'loss'))).toEqual(['pt-gnn', 'tables', 'fresh', 'beater']);
        expect(names(sortModels(models, 'score', 'auc_beats'))).toEqual(['beater', 'pt-gnn', 'tables', 'fresh']);
    });

    it('puts a model with no score last', () => {
        const unscored = modelOf({ name: 'aaa', score: null });
        const blank = modelOf({ name: 'bbb', score: { loss: null } });

        expect(names(sortModels([unscored, blank, ...models], 'score', 'loss')).slice(-2)).toEqual(['aaa', 'bbb']);
    });

    it('sorts by name, by attempts gone live, and by the newest live version, a retired model after the rest', () => {
        expect(names(sortModels(models, 'name', 'loss'))).toEqual(['beater', 'fresh', 'pt-gnn', 'tables']);
        expect(names(sortModels(models, 'went', 'loss'))).toEqual(['tables', 'pt-gnn', 'beater', 'fresh']);
        expect(names(sortModels(models, 'since', 'loss'))).toEqual(['tables', 'pt-gnn', 'fresh', 'beater']);
    });

    it('puts a live version with no day after the rest, and breaks every tie by name', () => {
        const undated = modelOf({ name: 'a', live: { since: null, kind: null } });

        expect(names(sortModels([undated, ...models], 'since', 'loss')).slice(-2)).toEqual(['a', 'beater']);
        expect(names(sortModels([modelOf({ name: 'b' }), modelOf({ name: 'a' })], 'went', 'loss'))).toEqual(['a', 'b']);
    });

    describe('newest live version first, by the date each went live (#384)', () => {
        const liveOf = (name, live, overrides = {}) => modelOf({ name: name, live: { kind: 'weekly', ...live }, ...overrides });

        //
        // a run a week late, and one the morning after its day: built Dec 11 and
        // live Dec 18, and built Dec 14 and live Dec 15
        //
        const late = liveOf('late', { since: '2026-12-11', went_live_on: '2026-12-18' });
        const onTime = liveOf('on-time', { since: '2026-12-14', went_live_on: '2026-12-15' });

        it('puts the one that went live last first, though it was built from the earlier day', () => {
            expect(names(sortModels([onTime, late], 'since', 'loss'))).toEqual(['late', 'on-time']);
            expect(names(sortModels([late, onTime], 'since', 'loss'))).toEqual(['late', 'on-time']);
        });

        it('takes one with no date in the listing by the day after it was built, among those with one', () => {
            const missing = liveOf('missing', { since: '2026-12-16' });
            const unknown = liveOf('unknown', { since: '2026-12-15', went_live_on: null });

            expect(names(sortModels([unknown, onTime, missing, late], 'since', 'loss'))).toEqual(['late', 'missing', 'unknown', 'on-time']);
        });

        it('breaks a tie on the date by name, whatever day each was built from', () => {
            const built = liveOf('a-late', { since: '2026-12-10', went_live_on: '2026-12-15' });

            expect(names(sortModels([onTime, built], 'since', 'loss'))).toEqual(['a-late', 'on-time']);
        });

        it('keeps a retired model after the rest, though its last version went live after theirs', () => {
            const retired = liveOf('a-retired', { since: '2026-12-24', went_live_on: '2026-12-27' }, { retired: '2026-12-28' });

            expect(names(sortModels([retired, onTime, late], 'since', 'loss'))).toEqual(['late', 'on-time', 'a-retired']);
        });
    });

    it('sorts by name for a sort it does not know, and leaves the list it was handed alone', () => {
        const handed = models.slice();

        expect(names(sortModels(handed, 'mystery', 'loss'))).toEqual(['beater', 'fresh', 'pt-gnn', 'tables']);
        expect(handed).toEqual(models);
    });
});

describe('compareBlocked', () => {
    const { models } = listingOf();
    const [ptGnn, tables, fresh, beater] = models;

    it('lets the first model be ticked, and one of its task beside it', () => {
        expect(compareBlocked(ptGnn, [])).toBeNull();
        expect(compareBlocked(tables, [ptGnn])).toBeNull();
    });

    it('turns down a model of another task', () => {
        expect(compareBlocked(beater, [ptGnn])).toMatch(/Predicts something else/);
    });

    it('turns down a fourth', () => {
        const fourth = modelOf({ name: 'fourth' });

        expect(compareBlocked(fourth, [ptGnn, tables, fresh])).toMatch(/Up to three/);
    });

    it('always lets a ticked model be unticked', () => {
        expect(compareBlocked(fresh, [ptGnn, tables, fresh])).toBeNull();
    });

    describe('across tasks, on what each one\'s picks would have made (#279)', () => {
        const listing = optionsListingOf();
        const named = (name) => listing.models.find((model) => model.name === name);

        it('lets a stock model be ticked next to pt-options on Top 10 gain or Top 10 wins, either first', () => {
            ['top10_gain', 'top10_wins'].forEach((score) => {
                expect(compareBlocked(named('pt-options'), [named('pt-gnn')], score, listing.tasks)).toBeNull();
                expect(compareBlocked(named('tables'), [named('pt-options')], score, listing.tasks)).toBeNull();
                expect(compareBlocked(named('tables'), [named('pt-gnn'), named('pt-options')], score, listing.tasks)).toBeNull();
            });
        });

        it('turns it down on loss, and on a score the other task does not name, as before', () => {
            ['loss', 'auc_up', 'profit_auc'].forEach((score) => {
                expect(compareBlocked(named('pt-options'), [named('pt-gnn')], score, listing.tasks)).toMatch(/Predicts something else/);
            });
        });

        it('turns it down on a top 10\'s score where either task names none, as a listing before format 3', () => {
            const [stocks] = listing.tasks;

            expect(compareBlocked(named('pt-options'), [named('pt-gnn')], 'top10_gain', [{ ...stocks, scores: undefined }, OPTIONS_TASK]))
                .toMatch(/Predicts something else/);
            expect(compareBlocked(named('pt-options'), [named('pt-gnn')], 'top10_gain')).toMatch(/Predicts something else/);
        });

        it('still turns down a fourth', () => {
            expect(compareBlocked(named('fresh'), [named('pt-gnn'), named('tables'), named('pt-options')], 'top10_gain', listing.tasks))
                .toMatch(/Up to three/);
        });
    });

    describe('with tables-gnn-prices ticked, and left out while its list is on a score or a hold it doesn\'t have (#361)', () => {
        const listing = pricesListingOf();
        const tasks = listing.tasks.concat([OPTIONS_TASK]);
        const [gnn, nightly, rates, prices] = listing.models;
        const options = modelOf({ name: 'pt-options', task: OPTIONS_TASK.id });

        it('asks only of the models compared what another task\'s can be compared on', () => {
            expect(compareBlocked(options, [prices, gnn], 'top10_gain', tasks, [gnn])).toBeNull();
            expect(compareBlocked(options, [prices, gnn], 'auc_up', tasks, [gnn])).toMatch(/Predicts something else/);
            expect(compareBlocked(gnn, [prices, options], 'loss', tasks, [options])).toMatch(/Predicts something else/);
        });

        it('counts it toward the three while it is left out, and always lets it be unticked', () => {
            expect(compareBlocked(rates, [prices, gnn], 'auc_up', tasks, [gnn])).toBeNull();
            expect(compareBlocked(rates, [prices, gnn, nightly], 'auc_up', tasks, [gnn, nightly])).toMatch(/Up to three/);
            expect(compareBlocked(prices, [prices, gnn, nightly], 'auc_up', tasks, [gnn, nightly])).toBeNull();
        });

        it('lets any model be ticked beside it while it is the only one ticked, as none is compared yet', () => {
            expect(compareBlocked(gnn, [prices], null, tasks, [])).toBeNull();
            expect(compareBlocked(options, [prices], null, tasks, [])).toBeNull();
            expect(compareBlocked(options, [prices], 'loss', tasks, [prices])).toMatch(/Predicts something else/);
        });

        it('turns it down beside an options model on a top 10\'s score, which it has none of, where the others of its task are not', () => {
            ['top10_gain', 'top10_wins'].forEach((score) => {
                expect(compareBlocked(prices, [options], score, tasks)).toMatch(/Predicts something else/);
                expect(compareBlocked(gnn, [options], score, tasks)).toBeNull();
            });
        });

        it('lets it be ticked beside its own task\'s models, and compares every one ticked where none is said to be left out', () => {
            expect(compareBlocked(prices, [gnn], 'loss', tasks)).toBeNull();
            expect(compareBlocked(gnn, [prices], 'loss', tasks)).toBeNull();
            expect(compareBlocked(options, [prices], 'loss', tasks)).toMatch(/Predicts something else/);
        });
    });
});

describe('each task\'s scores, from format 3 on (#279)', () => {
    const [stocks, , options] = optionsListingOf().tasks;

    it('are the stock models\' four, and the top 10\'s two after them, and an options model\'s loss and its three', () => {
        expect(scoresFor(stocks)).toEqual(STOCK_SCORES);
        expect(scoresFor(options)).toEqual(['loss', 'profit_auc', 'top10_gain', 'top10_wins']);
    });

    it('are the four stock scores for a task that names none, as before format 3', () => {
        expect(scoresFor(TASKS[0])).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
        expect(scoresFor(undefined)).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
    });

    it('leave out a score the pages do not know, and keep loss for a task that names none they know', () => {
        expect(scoresFor({ id: 'x', scores: ['sharpe', 'top10_wins', 'loss'] })).toEqual(['top10_wins', 'loss']);
        expect(scoresFor({ id: 'x', scores: ['sharpe'] })).toEqual(['loss']);
    });

    it('know every score by its key, and fall back to loss for one they do not', () => {
        expect(KNOWN_SCORES.map((score) => score.key))
            .toEqual([...SCORES.map((score) => score.key), 'profit_auc', 'top10_gain', 'top10_wins', 'top10_right', 'call_gain', 'call_wins', 'move_pinball']);
        expect(TRADE_SCORES.map((score) => score.label))
            .toEqual(['Profit AUC', 'Top 10 gain', 'Top 10 wins', 'Top 10 right', 'Gain per buy call', 'Buy calls that made money']);
        expect(isScore('top10_gain')).toBe(true);
        expect(isScore('loss_5d')).toBe(false);
        expect(scoreOf('top10_wins').label).toBe('Top 10 wins');
    });

    it('run higher-is-better, and say so in their notes', () => {
        TRADE_SCORES.forEach((score) => {
            expect(score.lower).toBe(false);
            [score.note, score.optionsNote].filter(Boolean).forEach((note) => expect(note).toMatch(/[Hh]igher is better/));
        });
    });

    it('tell a task that trades options by a score only an options model has', () => {
        expect(tradesOptions(options)).toBe(true);
        expect(tradesOptions(stocks)).toBe(false);
        expect(tradesOptions(TASKS[0])).toBe(false);
    });

    it('say what Profit AUC measures, and that 0.5 is a coin flip', () => {
        expect(noteOf('profit_auc', options))
            .toBe('How well the chance ranks the options that made money above the ones that didn’t: 0.5 is a coin flip, and higher is better.');
    });

    it('say for each task what its top 10 is, and that the baseline is a random pick', () => {
        expect(noteOf('top10_gain', stocks)).toBe(
            'The average gain of each night’s top 10: the 10 stocks the model is surest will go up, bought at the 9:40 AM ask and sold at the '
            + '3:40 PM bid the same day. Higher is better, and the baseline is the average of everything it could have picked: what a random pick got.',
        );
        expect(noteOf('top10_gain', options)).toMatch(/^The average gain of each night’s top 10: the model’s 10 best options for the hold, bought at the 9:40 AM ask and sold at the 3:40 PM bid on the sell day\./);
        expect(noteOf('top10_wins', stocks)).toMatch(/^How many of each night’s top 10 made money: the 10 stocks/);
        expect(noteOf('top10_wins', options)).toMatch(/^How many of each night’s top 10 made money: the model’s 10 best options/);
    });

    it('say what an options model\'s loss adds up, its two parts as the pages name them (#322), and the stock models\' loss as before', () => {
        expect(noteOf('loss', options)).toBe(
            'Loss adds two scores: whether the option makes money, and the size of its gain. Lower is better. '
            + 'The baseline is what knowing nothing scored on the same days.',
        );
        expect(noteOf('loss', options)).toMatch(/makes money, and the size of its gain/);
        expect(noteOf('loss', stocks)).toBe(scoreOf('loss').note);
        expect(noteOf('auc_up', stocks)).toBe(scoreOf('auc_up').note);
    });

    it('show the score the reader picked for a task, where it has it, and loss otherwise', () => {
        expect(chosenScore({ 'option-picks': 'profit_auc' }, options)).toBe('profit_auc');
        expect(chosenScore({ 'option-picks': 'auc_up' }, options)).toBe('loss');
        expect(chosenScore({ direction: 'top10_wins' }, TASKS[0])).toBe('loss');
        expect(chosenScore({}, options)).toBe('loss');
        expect(chosenScore(undefined, options)).toBe('loss');
        expect(chosenScore({ x: 'top10_wins' }, { id: 'x', scores: ['top10_gain', 'top10_wins'] })).toBe('top10_wins');
        expect(chosenScore({}, { id: 'x', scores: ['top10_gain', 'top10_wins'] })).toBe('top10_gain');
    });

    it('share between tasks only the top 10\'s that each names', () => {
        expect(sharedScores([stocks, options])).toEqual(['top10_gain', 'top10_wins']);
        expect(sharedScores([options, stocks])).toEqual(['top10_gain', 'top10_wins']);
        expect(sharedScores([stocks, { ...options, scores: ['loss', 'top10_wins'] }])).toEqual(['top10_wins']);
        expect(sharedScores([TASKS[0], TASKS[1]])).toEqual([]);
    });

    it('read a score off a set that carries it, and none off one that does not', () => {
        expect(scoreIn({ loss: 1.6, top10_gain: null }, 'loss')).toBe(1.6);
        expect(scoreIn({ loss: 1.6, top10_gain: null }, 'top10_gain')).toBeNull();
        expect(scoreIn({ loss: 1.6 }, 'top10_wins')).toBeNull();
        expect(scoreIn(null, 'loss')).toBeNull();
    });
});

describe('printing the top 10\'s scores (#279)', () => {
    it('prints the gain as a percentage to two places, below zero with a minus sign', () => {
        expect(formatScore(0.0123, 'top10_gain')).toBe('1.23%');
        expect(formatScore(-0.0421, 'top10_gain')).toBe('−4.21%');
        expect(formatScore(-0.00001, 'top10_gain')).toBe('0.00%');
        expect(formatGap(-0.0009, 'top10_gain')).toBe('0.09 pts');
        expect(formatTick(-0.015, 'top10_gain')).toBe('−1.5%');
        expect(formatSignedTick(0.0004, 'top10_gain')).toBe('+0.04 pts');
    });

    it('prints how many won as a count to one place', () => {
        expect(formatScore(6.25, 'top10_wins')).toBe('6.3');
        expect(formatGap(-2.1, 'top10_wins')).toBe('2.1');
        expect(formatTick(6, 'top10_wins')).toBe('6');
        expect(formatSignedTick(-0.5, 'top10_wins')).toBe('−0.5');
    });

    it('prints Profit AUC as an AUC, to three places', () => {
        expect(formatScore(0.5512, 'profit_auc')).toBe('0.551');
    });

    it('calls two gains level where they print alike', () => {
        expect(standing(betterBy(0.01204, 0.01201, 'top10_gain'), 'top10_gain')).toBe('level');
        expect(standing(betterBy(0.0012, 0.0003, 'top10_gain'), 'top10_gain')).toBe('better');
        expect(standing(betterBy(5.1, 5.6, 'top10_wins'), 'top10_wins')).toBe('worse');
    });
});

describe('an options model\'s holds (#279)', () => {
    it('are held 1, 5 and 20 trading days, and the pages open on the 1-day hold\'s', () => {
        expect(HOLDS).toEqual([{ days: 1, label: '1 day' }, { days: 5, label: '5 days' }, { days: 20, label: '20 days' }]);
        expect(DEFAULT_HOLD).toBe(1);
    });

    it('put each score of a hold in a column of its own, and a score of none in its own', () => {
        expect(columnOf('top10_gain', 5)).toBe('top10_gain_5d');
        expect(columnOf('loss', 20)).toBe('loss_20d');
        expect(columnOf('loss', null)).toBe('loss');
        expect(columnOf('loss')).toBe('loss');
    });

    it('are the holds a track record has columns for: an options model\'s three, and none for a stock model\'s', () => {
        expect(holdsOf(optionsTrackOf(3)).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsOf(trackOf(3))).toEqual([]);
        expect(holdsOf([])).toEqual([]);
        expect(holdsOf(null)).toEqual([]);
    });

    it('are named as the pages name them', () => {
        expect(holdName(5)).toBe('5-day hold');
    });

    it('say which hold took a live version down, as its own: \'its 5-day hold\' (#300)', () => {
        expect(checkWords({ days: 1, in_a_row: 5, hold: 5 })).toBe('its 5-day hold did worse than the baseline 5 scored days in a row');
        expect(checkWords({ days: 20, in_a_row: 5, hold: 1 })).toBe('its 1-day hold’s 20-day average was worse than the baseline’s 5 days in a row');
        expect(checkWords({ days: 1, in_a_row: 5, hold: null })).toBe('worse than the baseline 5 scored days in a row');
    });

    it('say how close each check is on each hold, a row of a table each (#300)', () => {
        expect(checksTable(holdsBehindOf())).toEqual({
            checks: [{ days: 1, name: 'Each day' }, { days: 5, name: '5-day average' }, { days: 20, name: '20-day average' }],
            rows: [
                { key: 'hold-1', hold: 1, name: '1 day', counts: ['2 of 5', '0 of 10', '0 of 5'] },
                { key: 'hold-5', hold: 5, name: '5 days', counts: ['0 of 5', '0 of 10', 'not yet'] },
                { key: 'hold-20', hold: 20, name: '20 days', counts: ['0 of 5', 'not yet', 'not yet'] },
            ],
        });
    });

    it('put a dash where a hold has no such check', () => {
        const behind = holdsBehindOf().filter((check) => !(check.hold === 20 && check.days === 20));

        expect(checksTable(behind).rows[2].counts).toEqual(['0 of 5', 'not yet', '–']);
    });
});

describe('a stock model\'s holds, from format 5 on (#300)', () => {
    it('add Combined, kept by its name where a hold is by its days, after the three', () => {
        expect(COMBINED).toBe('combined');
        expect(COMBINED_HOLD).toEqual({ days: 'combined', label: 'Combined' });
        expect([1, 5, 20, 'combined'].every(isHold)).toBe(true);
        expect([2, '5', 'Combined', null, undefined].some(isHold)).toBe(false);
    });

    it('key each hold as the listing\'s holds do', () => {
        expect([1, 5, 20, COMBINED].map(holdKey)).toEqual(['1d', '5d', '20d', 'combined']);
    });

    it('put Combined\'s scores in columns ending _combined', () => {
        expect(columnOf('loss', COMBINED)).toBe('loss_combined');
        expect(columnOf('up_log_loss', COMBINED)).toBe('up_log_loss_combined');
        expect(columnOf('auc_up', 5)).toBe('auc_up_5d');
    });

    it('are the holds a stock model\'s track record has columns for, and Combined', () => {
        expect(holdsOf(heldTrackOf(3)).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsOf(heldTrackOf(3)).map((hold) => hold.label)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
        expect(holdsOf(optionsTrackOf(3)).map((hold) => hold.days)).toEqual([1, 5, 20]);
    });

    it('are also the holds the listing gives a model\'s scores on, and none for one before format 5', () => {
        expect(listedHolds(heldModelOf()).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(listedHolds(modelOf())).toEqual([]);
        expect(listedHolds(null)).toEqual([]);
        expect(listedHolds(modelOf({ holds: { '1d': { days: 3 }, '5d': { days: 0 } } })).map((hold) => hold.days)).toEqual([1, 5]);
    });

    it('offer a task\'s list the holds any of its models has, in the picker\'s order', () => {
        const models = heldListingOf().models;

        expect(holdsAmong(models.filter((model) => model.task === 'direction')).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsAmong(models.filter((model) => model.task === OPTIONS_TASK.id)).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsAmong(listingOf().models)).toEqual([]);
    });

    it('are named in a line of text, a label and its picker', () => {
        expect(holdName(COMBINED)).toBe('combined');
        expect(holdLabel(5)).toBe('5 days');
        expect(holdLabel(COMBINED)).toBe('Combined');
        expect(holdLabel(3)).toBe('3 days');
        expect(namedHold(5)).toBe(', 5-day hold');
        expect(namedHold(COMBINED)).toBe(', combined');
        expect(namedHold(1)).toBe(', 1-day hold');
        expect(namedHold(1, true)).toBe('');
        expect(namedHold(null)).toBe('');
        expect(onThe(5)).toBe(' on the 5-day hold');
        expect(onThe(COMBINED)).toBe(' on the combined score');
        expect(onThe(null)).toBe('');
        expect(resultName(20)).toBe('20-day result');
        expect(resultName(COMBINED)).toBe('combined score');
    });

    it('offer every score but the top 10\'s on Combined, and every one on another hold', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(heldOut(stocks, COMBINED)).toEqual(['top10_gain', 'top10_wins']);
        expect(heldOut(stocks, 5)).toEqual([]);
        expect(heldOut(stocks, null)).toEqual([]);
        expect(heldOut(OPTIONS_TASK, 20)).toEqual([]);
    });

    it('show loss on Combined in place of a top 10\'s score, and keep the score picked on another hold', () => {
        expect(scoreOnHold('top10_gain', COMBINED)).toBe('loss');
        expect(scoreOnHold('top10_wins', COMBINED)).toBe('loss');
        expect(scoreOnHold('auc_up', COMBINED)).toBe('auc_up');
        expect(scoreOnHold('top10_gain', 5)).toBe('top10_gain');
        expect(scoreOnHold('top10_gain', null)).toBe('top10_gain');
    });

    it('count a stock model\'s 1-day result in the next trading day, its 5-day in 6, its 20-day and Combined in 21', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect([1, 5, 20, COMBINED].map((hold) => resultDays(stocks, hold))).toEqual([1, 6, 21, 21]);
        expect([1, 5, 20].map((hold) => resultDays(OPTIONS_TASK, hold))).toEqual([2, 6, 21]);
        expect(resultDays(undefined, 1)).toBe(1);
    });

    it('say when each result comes in, in a sentence and in a row', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(comesIn(stocks, 1)).toBe('the next trading day');
        expect(comesIn(stocks, 5)).toBe('6 trading days after its prediction');
        expect(comesIn(OPTIONS_TASK, 1)).toBe('2 trading days after its prediction');
        expect(resultLag(stocks, 1)).toBe('the next trading day');
        expect(resultLag(stocks, 20)).toBe('21 trading days later');
        expect(resultLag(stocks, COMBINED)).toBe('with the 20-day result');
    });

    it('say after whose prediction a result comes in, where a line names no one prediction', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(comesIn(stocks, 20, 'the')).toBe('21 trading days after the prediction');
        expect(comesIn(stocks, 1, 'the')).toBe('the next trading day');
    });

    it('say when a hold\'s results come in, as a line under its name on a model\'s page', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(comesInLine(stocks, 1)).toBe('Comes in the next trading day');
        expect(comesInLine(stocks, 5)).toBe('Comes in 6 trading days after the prediction');
        expect(comesInLine(stocks, 20)).toBe('Comes in 21 trading days after the prediction');
        expect(comesInLine(stocks, COMBINED)).toBe('Comes in with the day’s 20-day result');
        expect(comesInLine(OPTIONS_TASK, 1)).toBe('Comes in 2 trading days after the prediction');
    });

    it('say a hold has no results yet, and when each comes in', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(noResultsYet(stocks, 1)).toBe('No 1-day results yet: each one comes in the next trading day.');
        expect(noResultsYet(stocks, 20)).toBe('No 20-day results yet: each one comes in 21 trading days after its prediction.');
        expect(noResultsYet(stocks, COMBINED)).toBe('No combined scores yet: each one comes in with its day’s 20-day result, 21 trading days after its prediction.');
        expect(noResultsYet(OPTIONS_TASK, 5)).toBe('No 5-day results yet: each one comes in 6 trading days after its prediction.');
    });

    it('say what a stock model\'s hold is, and when its results come in, under the pickers', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(holdLine(stocks, 5)).toBe('5-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 5 trading days later, the days the options models’ 5-day hold uses. Each result comes in 6 trading days after its prediction.');
        expect(holdLine(stocks, 1)).toBe('1-day hold: from 9:40 AM to 3:40 PM on the next trading day, as the model predicts today. Each result comes in the next trading day.');
        expect(holdLine(stocks, 20)).toMatch(/sold at 3:40 PM 20 trading days later\. Each result comes in 21 trading days after its prediction, about a month\.$/);
        expect(holdLine(stocks, COMBINED)).toMatch(/^Combined: the average of the 1, 5 and 20-day scores/);
    });

    it('give a model\'s scores on a hold from the listing\'s holds, and its own where the listing gives none', () => {
        const model = heldModelOf();

        expect(scoresOn(model, 5)).toEqual({ score: model.holds['5d'].score, baseline: model.holds['5d'].baseline, days: 25, hold: 5 });
        expect(scoresOn(model, 20)).toEqual({ score: null, baseline: null, days: 0, hold: 20 });
        expect(scoresOn(model, null)).toEqual({ score: model.score, baseline: model.baseline, days: 30, hold: null });
        expect(scoresOn(model)).toEqual(scoresOn(model, null));
        expect(scoresOn(modelOf(), 5)).toEqual({ score: modelOf().score, baseline: modelOf().baseline, days: 30, hold: null });
        expect(scoresOn(modelOf({ holds: { '1d': model.holds['1d'] } }), 5).hold).toBeNull();
    });

    it('find the holds a model has no result on yet: a listed hold with no day scored, never the first (#300)', () => {
        const model = heldModelOf();
        const holds = HOLDS.concat([COMBINED_HOLD]);

        expect(emptyHolds(model, undefined, holds)).toEqual([20, COMBINED]);
        expect(emptyHolds({ ...model, holds: { ...model.holds, '1d': { ...model.holds['1d'], days: 0 } } }, undefined, holds)).toEqual([20, COMBINED]);
    });

    it('read the holds the listing gives none of from the track record, every one past the first while it is on its way (#300)', () => {
        const model = modelOf({ name: 'pt-options', task: 'option-picks' });

        expect(emptyHolds(model, undefined, HOLDS)).toEqual([5, 20]);
        expect(emptyHolds(model, null, HOLDS)).toEqual([5, 20]);
        expect(emptyHolds(model, optionsTrackOf(5), HOLDS)).toEqual([20]);
        expect(emptyHolds(model, optionsTrackOf(30), HOLDS)).toEqual([]);
        expect(emptyHolds(model, trackOf(10), HOLDS)).toEqual([5, 20]);
        expect(emptyHolds(model, undefined, [])).toEqual([]);
    });

    it('read an options model\'s scores on a longer hold from its track record where the listing gives none, before format 5', () => {
        const model = modelOf({ name: 'pt-options', task: 'option-picks' });
        const rows = optionsTrackOf(30);
        const scored = rows.filter((row) => row.score.loss_5d !== null);
        const newest = scored[scored.length - 1];
        const on = scoresAt(model, 5, rows);

        expect(on.hold).toBe(5);
        expect(on.days).toBe(scored.length);
        expect(on.score.loss).toBe(newest.average.loss_5d);
        expect(on.baseline.loss).toBe(newest.baseline_average.loss_5d);
        expect(on.score.profit_auc).toBe(newest.average.profit_auc_5d);
        expect(on.pending).toBeUndefined();
    });

    it('give the listing\'s scores where it has the hold, or the hold is the first, or none is picked', () => {
        const model = heldModelOf();

        expect(scoresAt(model, 5, optionsTrackOf(30))).toEqual(scoresOn(model, 5));
        expect(scoresAt(modelOf(), 1, undefined)).toEqual(scoresOn(modelOf(), 1));
        expect(scoresAt(modelOf(), null, undefined)).toEqual(scoresOn(modelOf(), null));
    });

    it('are on their way with the record, and none where it could not be had or has no columns for the hold', () => {
        expect(scoresAt(modelOf(), 5, undefined)).toEqual({ score: null, baseline: null, days: 0, hold: 5, pending: true });
        expect(scoresAt(modelOf(), 20, null)).toEqual({ score: null, baseline: null, days: 0, hold: 20 });
        expect(scoresAt(modelOf(), 5, trackOf(10))).toEqual({ score: null, baseline: null, days: 0, hold: 5 });
    });

    it('sort an options list by its rows\' track records on a longer hold, before format 5', () => {
        const worse = modelOf({ name: 'aaa', task: 'option-picks' });
        const better = modelOf({ name: 'zzz', task: 'option-picks' });
        const records = { aaa: optionsTrackOf(30, '2026-09-01', () => 0.9), zzz: optionsTrackOf(30, '2026-09-01', () => 0.8) };

        expect(sortModels([worse, better], 'score', 'loss', 5, records).map((each) => each.name)).toEqual(['zzz', 'aaa']);
        expect(sortModels([better, worse], 'score', 'loss', 5, { aaa: records.aaa }).map((each) => each.name)).toEqual(['aaa', 'zzz']);
    });

    it('sort models by their scores on the hold', () => {
        const models = heldListingOf().models.slice(0, 2).reverse();

        expect(sortModels(models, 'score', 'loss', 5).map((model) => model.name)).toEqual(['tables-gnn', 'pt-gnn']);
        expect(sortModels(models, 'score', 'loss', 20).map((model) => model.name)).toEqual(['pt-gnn', 'tables-gnn']);
    });

    it('take loss\'s parts on a hold from its own columns', () => {
        const newest = heldTrackOf(30).slice(-1)[0];

        expect(lossParts(newest, 5).map((part) => part.value)).toEqual([
            newest.average.up_log_loss_5d,
            newest.average.beats_log_loss_5d,
            newest.average.move_pinball_5d,
        ]);
        expect(lossParts(newest, 20)).toEqual([]);
        expect(lossParts(heldTrackOf(30, { twenty: 30 }).slice(-1)[0], COMBINED)).toHaveLength(3);
    });

    it('say on Combined that loss is the average of the day\'s three losses, and on a longer hold when the top 10 is sold', () => {
        const stocks = { id: 'direction', scores: STOCK_SCORES };

        expect(noteOf('loss', stocks, COMBINED)).toMatch(/^On Combined, loss is the average of the day’s 1, 5 and 20-day losses/);
        expect(noteOf('loss', stocks, 5)).toBe(noteOf('loss', stocks));
        expect(noteOf('top10_gain', stocks, 5)).toMatch(/bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid on the sell day/);
        expect(noteOf('top10_gain', stocks, 1)).toMatch(/sold at the 3:40 PM bid the same day/);
        expect(noteOf('loss', OPTIONS_TASK, COMBINED)).toBe(noteOf('loss', OPTIONS_TASK));
        expect(noteOf('auc_up', stocks, COMBINED)).toBe(noteOf('auc_up', stocks));
    });

    it('name the hold of a take-down for doing worse or for its track record, and none for not_ahead', () => {
        expect(checkWords({ reason: 'worse', days: 1, in_a_row: 5, hold: 5 })).toBe('its 5-day hold did worse than the baseline 5 scored days in a row');
        expect(checkWords({ reason: 'track_record', days: null, in_a_row: null, hold: 20 }))
            .toBe('its 20-day hold’s track record showed nothing better than the baseline, even on the days this version predicted itself');
        expect(checkWords({ reason: 'not_ahead', days: null, in_a_row: null, hold: 5 })).toBe('it went live without beating the baseline');
        expect(checkWords({ reason: 'track_record', days: null, in_a_row: null, hold: 20 })).not.toMatch(/null|undefined|NaN/);
    });
});

describe('listLine, what the hold a list of /model is on is (#300)', () => {
    const stocks = { id: 'direction', scores: STOCK_SCORES };

    it('says a list of stocks\' hold in its own words', () => {
        expect(listLine(stocks, 1)).toBe('1-day hold: from 9:40 AM to 3:40 PM on the next trading day, as the stock models predict today.');
        expect(listLine(stocks, 5)).toBe('5-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 5 trading days later. Each result comes in 6 trading days after its prediction.');
        expect(listLine(stocks, COMBINED)).toBe('Combined: the average of the 1, 5 and 20-day scores of the same prediction days, in with the 20-day result. The top 10 has none.');
    });

    it('says a list of options\' hold in its own words', () => {
        expect(listLine(OPTIONS_TASK, 1)).toBe('1-day hold: bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid the day after.');
        expect(listLine(OPTIONS_TASK, 20)).toBe('20-day hold: sold at the 3:40 PM bid 20 trading days after the buy day.');
    });
});

describe('holdNote, the note after a Hold picker\'s name (#311)', () => {
    const stocks = { id: 'direction', scores: STOCK_SCORES };

    it('says how long a task of options\' picks are held, and why a hold is grayed out only while one is', () => {
        expect(holdNote(OPTIONS_TASK, true)).toBe('How long each option is held before it’s sold. A hold is grayed out until its first results come in.');
        expect(holdNote(OPTIONS_TASK, false)).toBe('How long each option is held before it’s sold.');
        expect(holdNote(OPTIONS_TASK)).toBe(holdNote(OPTIONS_TASK, false));
    });

    it('says the same of a task of stocks, and what Combined is', () => {
        expect(holdNote(stocks, true)).toBe('How long each stock is held before it’s sold. A hold is grayed out until its first results come in. Combined is the average of the three.');
        expect(holdNote(stocks, false)).toBe('How long each stock is held before it’s sold. Combined is the average of the three.');
    });
});

describe('holdsFor, the holds a task offers where the listing names none (#311)', () => {
    it('gives a task of options its three, and a task of stocks its three and Combined', () => {
        expect(holdsFor(OPTIONS_TASK).map((each) => each.days)).toEqual([1, 5, 20]);
        expect(holdsFor({ id: 'direction', scores: STOCK_SCORES }).map((each) => each.days)).toEqual([1, 5, 20, COMBINED]);
    });

    it('gives a task the listing does not describe a stock task\'s, as every task before format 3', () => {
        expect(holdsFor(undefined).map((each) => each.days)).toEqual([1, 5, 20, COMBINED]);
    });
});

describe('trackLine, what a track record says of its days (#300)', () => {
    const stocks = { id: 'direction', scores: STOCK_SCORES };

    it('says a model with no holds is scored once each day\'s prices are in', () => {
        expect(trackLine(stocks, null)).toBe('The actual predictions the site published each day, scored once that day’s prices are in.');
        expect(trackLine(undefined)).toBe('The actual predictions the site published each day, scored once that day’s prices are in.');
    });

    it('says a stock model\'s 1-day hold is scored the next trading day', () => {
        expect(trackLine(stocks, 1)).toBe('The actual predictions the site published each day, scored the next trading day.');
    });

    it('says a longer hold is scored once its sell day is in, and that its newest days are not yet', () => {
        expect(trackLine(stocks, 5)).toBe('The actual predictions the site published each day, scored once the 5-day hold’s sell day is in, 6 trading days later. The newest days aren’t in yet.');
        expect(trackLine(stocks, 20)).toBe('The actual predictions the site published each day, scored once the 20-day hold’s sell day is in, 21 trading days later. The newest days aren’t in yet.');
    });

    it('says an options model\'s 1-day hold is scored a day after its sell day', () => {
        expect(trackLine(OPTIONS_TASK, 1)).toBe('The actual predictions the site published each day, scored once the 1-day hold’s sell day is in, 2 trading days later. The newest days aren’t in yet.');
    });

    it('says Combined is the average of each day\'s three, in with its 20-day result', () => {
        expect(trackLine(stocks, COMBINED)).toBe('The average of each day’s 1, 5 and 20-day scores, in once its 20-day result is.');
    });
});

describe('when a stock model\'s holds switch on and first come in (#300)', () => {
    it('are the api\'s docs\' days: the 5-day hold at the Oct 31 retrain, the 20-day at the Nov 21, Combined with it', () => {
        expect(HOLD_SCHEDULE).toEqual({
            5: { on: '2026-10-31', first: '2026-11-11' },
            20: { on: '2026-11-21', first: '2026-12-24' },
            combined: { on: null, first: '2026-12-24' },
        });
    });

    it('hold out the newest 3 days from each night\'s attempt', () => {
        expect(HELD_OUT).toBe(3);
    });
});

describe('predictsLine, the holds a stock model predicts (#300)', () => {
    it('lists every hold that has switched on', () => {
        expect(predictsLine(heldModelOf(), '2027-01-07')).toBe('1, 5 and 20 days');
        expect(predictsLine(heldModelOf(), '2026-11-21')).toBe('1, 5 and 20 days');
    });

    it('says when a hold yet to switch on does', () => {
        const unscored = modelOf({ holds: { '1d': { days: 30 }, '5d': { days: 0 }, '20d': { days: 0 } } });

        expect(predictsLine(heldModelOf(), '2026-11-13')).toBe('1 and 5 days; 20 days from the Nov 21 retrain');
        expect(predictsLine(unscored, '2026-10-24')).toBe('1 day; 5 days from the Oct 31 retrain; 20 days from the Nov 21 retrain');
    });

    it('reads a hold with scored days as switched on, whatever day it was due to', () => {
        const early = modelOf({ holds: { '1d': { days: 30 }, '5d': { days: 3 }, '20d': { days: 2 } } });

        expect(predictsLine(early, '2026-10-24')).toBe('1, 5 and 20 days');
        expect(predictsLine(heldModelOf(), '2026-10-24')).toBe('1 and 5 days; 20 days from the Nov 21 retrain');
    });

    it('names a single hold in the singular only for one day', () => {
        expect(predictsLine(modelOf({ holds: { '5d': { days: 3 } } }), '2027-01-07')).toBe('5 days');
        expect(predictsLine(modelOf({ holds: { '1d': { days: 3 } } }), '2027-01-07')).toBe('1 day');
    });

    it('says only when it switches on, where no hold it has is on yet', () => {
        expect(predictsLine(modelOf({ holds: { '20d': { days: 0 } } }), '2026-11-13')).toBe('20 days from the Nov 21 retrain');
    });

    it('says nothing of a model the listing gives no holds', () => {
        expect(predictsLine(modelOf(), '2027-01-07')).toBe('');
    });
});

describe('firstResult, the day a hold\'s first result came in (#300)', () => {
    const stocks = { id: 'direction', scores: STOCK_SCORES };

    it('is the row as many rows after the first day scored on the hold as its results take to come in', () => {
        const rows = heldTrackOf(30);

        expect(firstResult(rows, stocks, 1)).toEqual({ day: '2026-09-02', predicted: '2026-09-01' });
        expect(firstResult(rows, stocks, 5)).toEqual({ day: '2026-09-09', predicted: '2026-09-01' });
    });

    it('reads the 20-day hold and Combined, each in 21 trading days', () => {
        const rows = heldTrackOf(30, { twenty: 30 });

        expect(firstResult(rows, stocks, 20)).toEqual({ day: '2026-09-30', predicted: '2026-09-01' });
        expect(firstResult(rows, stocks, COMBINED)).toEqual({ day: '2026-09-30', predicted: '2026-09-01' });
    });

    it('starts from the first day that has the hold\'s result, not the record\'s first', () => {
        const rows = heldTrackOf(30).map((row, at) => (at < 3 ? { ...row, score: { ...row.score, loss_5d: null } } : row));

        expect(firstResult(rows, stocks, 5)).toEqual({ day: '2026-09-14', predicted: '2026-09-04' });
    });

    it('reads the 1-day hold from the record\'s own columns, a day after an options model\'s sell day', () => {
        expect(firstResult(optionsTrackOf(30), OPTIONS_TASK, 1)).toEqual({ day: '2026-09-03', predicted: '2026-09-01' });
        expect(firstResult(trackOf(5), stocks, 1)).toEqual({ day: '2026-09-02', predicted: '2026-09-01' });
    });

    it('is none for a hold with no day scored, a record without the row its result came in on, or one not in', () => {
        expect(firstResult(heldTrackOf(30), stocks, 20)).toBeNull();
        expect(firstResult(heldTrackOf(4, { notIn: 0 }), stocks, 5)).toBeNull();
        expect(firstResult(undefined, stocks, 1)).toBeNull();
        expect(firstResult(null, stocks, 1)).toBeNull();
        expect(firstResult([], stocks, 1)).toBeNull();
    });
});

describe('scoredSpan, the days a hold\'s scores average over (#320)', () => {
    it('is the first and last day of the record with a result on the hold', () => {
        expect(scoredSpan(trackOf(10, '2026-10-12'), 1, WINDOW)).toBe('Oct 12 to Oct 23');
    });

    it('takes in only the latest days the scores average, of those with a result on the hold', () => {
        expect(scoredSpan(trackOf(30, '2026-09-14'), 1, WINDOW)).toBe('Sep 28 to Oct 23');
        expect(scoredSpan(trackOf(10, '2026-10-12'), 1, 5)).toBe('Oct 19 to Oct 23');
        expect(scoredSpan(heldTrackOf(30, { from: '2026-09-14' }), 5, WINDOW)).toBe('Sep 21 to Oct 16');
    });

    it('names one day alone where only one counts', () => {
        expect(scoredSpan(trackOf(1, '2026-10-12'), 1, WINDOW)).toBe('Oct 12');
        expect(scoredSpan(trackOf(10, '2026-10-12'), 1, 1)).toBe('Oct 23');
    });

    it('reads the 1-day hold, or no hold, from the record\'s own columns, as firstResult does', () => {
        const rows = heldTrackOf(10, { from: '2026-10-12' }).map((row, at) => (at < 2 ? { ...row, score: { ...row.score, loss: null } } : row));

        expect(scoredSpan(rows, 1, WINDOW)).toBe('Oct 14 to Oct 23');
        expect(scoredSpan(rows, null, WINDOW)).toBe('Oct 14 to Oct 23');
        expect(scoredSpan(rows, undefined, WINDOW)).toBe('Oct 14 to Oct 23');
    });

    it('reads a longer hold, and Combined, from their own columns', () => {
        const rows = heldTrackOf(10, { from: '2026-10-12', twenty: 3 });

        expect(scoredSpan(rows, 5, WINDOW)).toBe('Oct 12 to Oct 16');
        expect(scoredSpan(rows, COMBINED, WINDOW)).toBe('Oct 12 to Oct 14');
    });

    it('is nothing while the record is on its way, where it could not be had, or where no day has a result on the hold', () => {
        expect(scoredSpan(undefined, 1, WINDOW)).toBe('');
        expect(scoredSpan(null, 1, WINDOW)).toBe('');
        expect(scoredSpan([], 1, WINDOW)).toBe('');
        expect(scoredSpan(heldTrackOf(10), 20, WINDOW)).toBe('');
        expect(scoredSpan(trackOf(10), 5, WINDOW)).toBe('');
    });
});

describe('liveNight, the morning the live version ran (#320)', () => {
    it('is the morning the night it went live on ran, as the history has it, and the attempts name it', () => {
        expect(liveNight('2026-10-27', ptGnnHistory())).toBe('2026-10-28');
        expect(nightName(liveNight('2026-10-27', ptGnnHistory()))).toBe('Wed Oct 28');
    });

    it('takes that morning from the history even where the night ran more than a day late', () => {
        const rows = ptOptionsHistory();

        rows[2] = { ...rows[2], tested: '2026-10-26' };

        expect(liveNight('2026-10-23', rows)).toBe('2026-10-26');
    });

    it('is the day after it where no night in the history is its day or names its morning, or there is no history, as on /model', () => {
        const rows = ptOptionsHistory();

        rows[3] = { ...rows[3], tested: null };

        expect(liveNight('2026-10-20', ptOptionsHistory())).toBe('2026-10-21');
        expect(liveNight('2026-10-26', rows)).toBe('2026-10-27');
        expect(liveNight('2026-10-27')).toBe('2026-10-28');
        expect(liveNight('2026-10-27', null)).toBe('2026-10-28');
        expect(liveNight('2026-10-27', [])).toBe('2026-10-28');
    });

    it('carries the day after into the next month', () => {
        expect(liveNight('2026-10-31')).toBe('2026-11-01');
    });

    it('is nothing for no day', () => {
        expect(liveNight(null)).toBe('');
        expect(liveNight(undefined)).toBe('');
        expect(liveNight('', ptGnnHistory())).toBe('');
    });
});

describe('wentLiveOn, the date the live version went live (#384)', () => {
    //
    // pt-options as it stood on Sun, Dec 27, 2026: built from Thu, Dec 24, by a
    // run Christmas held up until that Sunday. `nightRan` is its history then,
    // that night's run on the morning `tested`
    //
    const ptOptions = (live = {}) => modelOf({ name: 'pt-options', live: { since: '2026-12-24', kind: 'weekly', ...live } });
    const nightRan = (tested) => ptOptionsHistory().concat([{ ...ptOptionsHistory()[3], day: '2026-12-24', tested: tested }]);

    it('is the date the listing gives, with a history or with none', () => {
        const model = ptOptions({ went_live_on: '2026-12-27' });

        expect(wentLiveOn(model)).toBe('2026-12-27');
        expect(wentLiveOn(model, null)).toBe('2026-12-27');
        expect(wentLiveOn(model, [])).toBe('2026-12-27');
        expect(wentLiveOn(model, nightRan('2026-12-27'))).toBe('2026-12-27');
        expect(nightName(wentLiveOn(model))).toBe('Sun Dec 27');
    });

    it('is the listing\'s date even where the history has the night on another morning', () => {
        expect(wentLiveOn(ptOptions({ went_live_on: '2026-12-27' }), nightRan('2026-12-26'))).toBe('2026-12-27');
    });

    it('is worked out as before where the listing has no date, or doesn\'t know it: the history\'s morning, or else the day after', () => {
        [{}, { went_live_on: null }].forEach((live) => {
            const model = ptOptions(live);

            expect(wentLiveOn(model)).toBe('2026-12-25');
            expect(wentLiveOn(model, null)).toBe('2026-12-25');
            expect(wentLiveOn(model, ptOptionsHistory())).toBe('2026-12-25');
            expect(wentLiveOn(model, nightRan(null))).toBe('2026-12-25');
            expect(wentLiveOn(model, nightRan('2026-12-27'))).toBe('2026-12-27');

            [undefined, null, [], ptOptionsHistory(), nightRan(null), nightRan('2026-12-27')].forEach((history) => {
                expect(wentLiveOn(model, history)).toBe(liveNight('2026-12-24', history));
            });
        });
    });

    it('is nothing for a model with no live version', () => {
        [{ since: null, kind: null }, { since: null, kind: null, went_live_on: null }].forEach((live) => {
            expect(wentLiveOn(modelOf({ live: live }))).toBe('');
            expect(wentLiveOn(modelOf({ live: live }), ptGnnHistory())).toBe('');
        });
    });
});

describe('runDate, the date the run for a night ran (#384)', () => {
    //
    // pt-gnn, whose live version was built from Tue Oct 27, 2026, and went live
    // three days on; and its history, with the run for Fri Oct 23 on the Monday
    //
    const live = modelOf({ live: { since: '2026-10-27', went_live_on: '2026-10-30', kind: 'nightly' } });
    const rows = () => ptGnnHistory().map((row) => (row.day === '2026-10-23' ? { ...row, tested: '2026-10-26' } : row));

    it('is the date the live version went live for the night it was built from, as its card says it', () => {
        expect(runDate(live, '2026-10-27')).toBe('2026-10-30');
        expect(runDate(live, '2026-10-27', rows())).toBe('2026-10-30');
        expect(runDate(modelOf({ live: { since: '2026-10-27', kind: 'nightly' } }), '2026-10-27', rows())).toBe('2026-10-28');
    });

    it('is the morning the history has any other night\'s run on, or the day after the night where it has none', () => {
        expect(runDate(live, '2026-10-23', rows())).toBe('2026-10-26');
        expect(runDate(live, '2026-10-26', rows())).toBe('2026-10-27');
        expect(runDate(live, '2026-10-23')).toBe('2026-10-24');
        expect(runDate(live, '2026-10-23', null)).toBe('2026-10-24');
    });

    it('is nothing for no day, of a model with no live version too', () => {
        expect(runDate(live, '')).toBe('');
        expect(runDate(modelOf({ live: { since: null, went_live_on: null, kind: null } }), null, rows())).toBe('');
    });
});

describe('wentLiveNights, the nights a track record\'s chart marks (#384)', () => {
    const live = (date = {}) => modelOf({ live: { since: '2026-10-27', kind: 'nightly', ...date } });

    it('are those whose version went live, each with the date it did where its run was days late', () => {
        const rows = ptGnnHistory().map((row) => (row.day === '2026-10-23' ? { ...row, tested: '2026-10-26' } : row));

        expect(wentLiveNights(live(), rows)).toEqual([
            { day: '2026-10-09', late: null },
            { day: '2026-10-13', late: null },
            { day: '2026-10-16', late: null },
            { day: '2026-10-21', late: null },
            { day: '2026-10-22', late: null },
            { day: '2026-10-23', late: '2026-10-26' },
            { day: '2026-10-27', late: null },
        ]);
    });

    it('take the live version\'s date from the listing, as its card does', () => {
        const last = (date) => wentLiveNights(live(date), ptGnnHistory()).pop();

        expect(last({ went_live_on: '2026-10-30' })).toEqual({ day: '2026-10-27', late: '2026-10-30' });
        expect(last({ went_live_on: '2026-10-28' })).toEqual({ day: '2026-10-27', late: null });
    });

    it('are not late where the run was on the night itself', () => {
        const [first] = wentLiveNights(live(), ptGnnHistory().map((row) => ({ ...row, tested: row.day })));

        expect(first).toEqual({ day: '2026-10-09', late: null });
    });

    it('are none where there is no history', () => {
        [undefined, null, []].forEach((history) => expect(wentLiveNights(live(), history)).toEqual([]));
    });
});

describe('whenRows, when each of a stock model\'s holds\' results come in (#300)', () => {
    const stocks = { id: 'direction', scores: STOCK_SCORES };

    it('lists each hold the listing gives, with when its results come in', () => {
        const rows = whenRows(stocks, heldModelOf(), heldTrackOf(), '2026-11-13');

        expect(rows.map((row) => [row.key, row.name, row.when])).toEqual([
            ['1d', '1 day', 'Comes in the next trading day'],
            ['5d', '5 days', 'Comes in 6 trading days after the prediction'],
            ['20d', '20 days', 'Comes in 21 trading days after the prediction'],
            ['combined', 'Combined', 'Comes in with the day’s 20-day result'],
        ]);
    });

    it('says when a hold with results was first scored, from its track record', () => {
        const rows = whenRows(stocks, heldModelOf(), heldTrackOf(), '2026-11-13');

        expect(rows[0].first).toBe('First scored Sep 2');
        expect(rows[1].first).toBe('First scored Sep 9');
    });

    it('says when a hold scored before the day it was due to switch on was first scored, as of any hold with results', () => {
        const rows = heldTrackOf(30, { twenty: 30 });
        const when = whenRows(stocks, heldModelOf({}, rows), rows, '2026-10-24');

        expect(when[2].first).toBe('First scored Sep 30');
    });

    it('says while a hold has no results when it switches on and is first due, or only when it is due once it is on', () => {
        const rows = whenRows(stocks, heldModelOf(), heldTrackOf(), '2026-11-13');

        expect(rows[2].first).toBe('Switches on at the Nov 21 retrain; first scored Dec 24');
        expect(rows[3].first).toBe('First scored Dec 24');
        expect(whenRows(stocks, heldModelOf(), heldTrackOf(), '2026-12-01')[2].first).toBe('First scored Dec 24');
        expect(whenRows(stocks, heldModelOf(), heldTrackOf(), '2026-12-24')[2].first).toBe('First scored Dec 24');
    });

    it('names the retrain a hold switched on at, where its first day scored came in the week after it', () => {
        const rows = heldTrackOf(30, { from: '2026-11-02', twenty: 30 });
        const when = whenRows(stocks, heldModelOf({}, rows), rows, '2027-01-07');

        expect(when.map((row) => row.first)).toEqual([
            'First scored Nov 3',
            'First scored Nov 10, from the Oct 31 retrain',
            'First scored Dec 1',
            'First scored Dec 1',
        ]);
    });

    it('names the 20-day hold\'s retrain, and none for a hold first scored weeks after its own', () => {
        const rows = heldTrackOf(30, { from: '2026-11-23', twenty: 30 });
        const when = whenRows(stocks, heldModelOf({}, rows), rows, '2027-02-01');

        expect(when[1].first).toBe('First scored Dec 1');
        expect(when[2].first).toBe('First scored Dec 22, from the Nov 21 retrain');
    });

    it('says nothing of a day due that has gone by with no result, or of a record still on its way', () => {
        const passed = whenRows(stocks, heldModelOf(), heldTrackOf(), '2027-01-07');

        expect(passed[2].first).toBe('');
        expect(passed[3].first).toBe('');

        const waiting = whenRows(stocks, heldModelOf(), undefined, '2026-11-13');

        expect(waiting[0].first).toBe('');
        expect(waiting[1].first).toBe('');
        expect(waiting[2].first).toBe('Switches on at the Nov 21 retrain; first scored Dec 24');
    });

    it('says nothing of a 1-day hold with no day scored, which has no day due', () => {
        const model = modelOf({ holds: { '1d': { days: 0, score: null, baseline: null } } });

        expect(whenRows(stocks, model, [], '2026-11-13')).toEqual([
            { key: '1d', name: '1 day', when: 'Comes in the next trading day', first: '' },
        ]);
    });

    it('lists nothing for a model the listing gives no holds', () => {
        expect(whenRows(stocks, modelOf(), trackOf(5), '2026-11-13')).toEqual([]);
    });
});

describe('checksNote, the note under the take-down checks (#300)', () => {
    it('says what "not yet" means of a model with holds, and what a hold at its limit does', () => {
        expect(checksNote(heldModelOf({ behind: holdsBehindOf() }), '2027-01-07', true))
            .toBe('A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.');
    });

    it('says first when a stock model\'s hold yet to switch on does', () => {
        const unscored = modelOf({ holds: { '1d': { days: 30 }, '5d': { days: 0 }, '20d': { days: 0 } }, behind: holdsBehindOf() });

        expect(checksNote(heldModelOf({ behind: holdsBehindOf() }), '2026-11-13', true))
            .toBe('The 20-day hold switches on at the Nov 21 retrain. A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.');
        expect(checksNote(unscored, '2026-10-24', true))
            .toMatch(/^The 5-day hold switches on at the Oct 31 retrain\. The 20-day hold switches on at the Nov 21 retrain\. A check/);
    });

    it('says nothing of switching on for a hold already scored, whatever day it was due to', () => {
        const early = modelOf({ holds: { '1d': { days: 30 }, '5d': { days: 3 }, '20d': { days: 2 } }, behind: holdsBehindOf() });

        expect(checksNote(early, '2026-10-24', true)).toMatch(/^A check says/);
        expect(checksNote(heldModelOf({ behind: holdsBehindOf() }), '2026-10-24', true)).toMatch(/^The 20-day hold switches on at the Nov 21 retrain\. A check/);
    });

    it('says nothing of switching on for a model that is not a stock model', () => {
        expect(checksNote(heldModelOf({ behind: holdsBehindOf() }), '2026-11-13', false)).toMatch(/^A check says/);
        expect(checksNote(heldModelOf({ behind: holdsBehindOf() }), '2026-11-13')).toMatch(/^A check says/);
    });

    it('says it of its checks alone for a model with no holds', () => {
        const plain = 'A check says “not yet” until it has the scored days it needs. One that reaches its limit takes the version down.';

        expect(checksNote(modelOf({ behind: behindOf() }), '2026-11-13', false)).toBe(plain);
        expect(checksNote(modelOf(), '2026-11-13', false)).toBe(plain);
        expect(checksNote(modelOf({ behind: undefined }), '2026-11-13', false)).toBe(plain);
    });
});

//
// Home values, the task of a model that counts months (#350), as a format 12
// listing gives it
//
const HOUSING = { id: 'home-values', name: 'Home values', description: 'How each ZIP code’s home value changes.', scores: ['loss'] };

//
// tables-housing as the worker hands it from format 12 (#350): 5 scored months,
// October 2026 to February 2027, its first version live, trained on April 2016
// to June 2026, and its 12-month hold not scored yet
//
function housingOf(overrides = {}) {
    return modelOf({
        name: 'tables-housing',
        task: 'home-values',
        scored_days: 5,
        average_days: 12,
        live: { since: '2026-11-21', kind: 'first', days: { training: 120, stopping: 3, first: '2016-04-01', last: '2026-06-01' }, fine_tune: null },
        attempts: { total: 1, went_live: 1 },
        score: { loss: 0.0042 },
        baseline: { loss: 0.0044 },
        holds: {
            '1m': { days: 5, score: { loss: 0.0042 }, baseline: { loss: 0.0044 } },
            '3m': { days: 3, score: { loss: 0.0125 }, baseline: { loss: 0.0131 } },
            '12m': { days: 0, score: null, baseline: null },
        },
        ...overrides,
    });
}

//
// its track record by month as the worker hands it (#350): `day` and `month`
// the month, the 1-month hold in the plain columns, and the 3 and 12-month
// holds' columns where `ends` has them -- the oldest three months scored on the
// 3-month hold, and none on the 12-month
//
const MONTHS_SCORED = ['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01'];

function monthRowsOf(ends = ['_3m', '_12m']) {
    return MONTHS_SCORED.map((month, at) => {
        const score = { loss: 0.004 + at * 0.0001 };

        ends.forEach((end) => {
            score[`loss${end}`] = end === '_3m' && at < 3 ? 0.012 : null;
        });

        return { day: month, month: month, version: `2026${at}_tables-housing`, zips: 26414 + at, score: score };
    });
}

describe('a home-values model, which counts months (#350)', () => {
    it('is known by its task\'s id, a task\'s or its model\'s, and a task naming loss alone is not one', () => {
        expect(HOME_VALUES).toBe('home-values');
        expect(inMonths(HOUSING)).toBe(true);
        expect(inMonths(housingOf())).toBe(true);
        [TASKS[0], OPTIONS_TASK, modelOf(), { id: 'x', scores: ['loss'] }, null, undefined].forEach((source) => {
            expect(inMonths(source)).toBe(false);
        });
    });

    it('averages its latest 12 scored months, and draws its trend line over 24', () => {
        expect(MONTHS).toBe(12);
        expect(TREND_MONTHS).toBe(24);
        expect(averageDays(housingOf())).toBe(12);
        expect(averageDays(HOUSING)).toBe(12);
        expect(averageDays(housingOf({ average_days: 20 }))).toBe(12);
        expect(averageDays(housingOf({ average_days: undefined }))).toBe(12);
    });

    it('is New until it has 12 scored months, and says how far it is through them: "New · month 5 of 12"', () => {
        expect(statusLabel(housingOf())).toBe('New · month 5 of 12');
        expect(statusLabel(housingOf({ scored_days: 1 }))).toBe('New · month 1 of 12');
        expect(statusLabel(housingOf({ scored_days: 11 }))).toBe('New · month 11 of 12');
        expect(statusLabel(housingOf({ scored_days: 0 }))).toBe('New');
        expect(statusOf(housingOf({ scored_days: 11 }))).toBe('new');
        expect(statusOf(housingOf({ scored_days: 12 }))).toBe('live');
        expect(statusLabel(housingOf({ scored_days: 12 }))).toBe('Live');
        expect(statusLabel(housingOf({ retired: '2027-03-01' }))).toBe('Retired');
    });

    it('calls a monthly live version a monthly retrain', () => {
        expect(liveKind('monthly')).toBe('monthly retrain');
        expect(liveKind('first')).toBe('first version');
    });

    it('says what its live version trained on in months with their years, "Apr 2016 – Jun 2026", the months it stopped on among them', () => {
        expect(trainedOn(housingOf().live, true)).toBe('Apr 2016 – Jun 2026');
        expect(trainedOn({ days: { training: 1, stopping: 0, first: '2026-06-01', last: '2026-06-01' } }, true)).toBe('Jun 2026');
        expect(trainedOn(housingOf().live)).toBe('Apr 1 – Jun 1');
        expect(trainedOn(null, true)).toBe('');
        expect(trainedOn({ since: '2026-11-21', kind: 'first' }, true)).toBe('');
    });

    it('has a loss note of its own, the issue\'s words, for its task or its model, on every hold', () => {
        expect(HOME_LOSS_NOTE).toBe(
            'Loss is how far the predicted change was from the real one, averaged over the ZIP codes, as a log change: 0.0042 means off by '
            + 'about 0.42% of the home value. Lower is better. The model’s loss is set beside two simple guesses: no change, and last month’s '
            + 'change carried forward.',
        );
        expect(noteOf('loss', HOUSING)).toBe(HOME_LOSS_NOTE);
        expect(noteOf('loss', housingOf())).toBe(HOME_LOSS_NOTE);
        expect(noteOf('loss', HOUSING, '12m')).toBe(HOME_LOSS_NOTE);
        expect(noteOf('auc_up', HOUSING)).toBe(scoreOf('auc_up').note);
        expect(noteOf('loss', { id: 'x', scores: ['loss'] })).toBe(scoreOf('loss').note);
    });

    it('credits where its numbers come from, and where a rates model\'s rates come from', () => {
        expect(HOUSING_CREDIT).toBe('Home values: housing market');
        expect(RATES_CREDIT).toBe('Mortgage rates: the CFPB. Prime rate: the Federal Reserve.');
    });

    it('prints its loss to 4 places, its task or its model handed in: 0.0042, not 0.004', () => {
        expect(formatScore(0.0042, 'loss', HOUSING)).toBe('0.0042');
        expect(formatScore(0.0042, 'loss', housingOf())).toBe('0.0042');
        expect(formatScore(0.0042, 'loss')).toBe('0.004');
        expect(formatScore(0.0042, 'loss', TASKS[0])).toBe('0.004');
        expect(formatScore(null, 'loss', HOUSING)).toBe('–');
        expect(formatGap(betterBy(0.0042, 0.0051, 'loss'), 'loss', HOUSING)).toBe('0.0009');
        expect(formatGap(-0.0003, 'loss', HOUSING)).toBe('0.0003');
        expect(formatTick(0.0042, 'loss', HOUSING)).toBe('0.0042');
        expect(formatTick(0.004, 'loss', HOUSING)).toBe('0.004');
        expect(formatTick(0.0042, 'loss')).toBe('0.004');
        expect(formatSignedTick(0.0002, 'loss', HOUSING)).toBe('+0.0002');
        expect(formatSignedTick(-0.0003, 'loss', HOUSING)).toBe('−0.0003');
        expect(formatSignedTick(0.00001, 'loss', HOUSING)).toBe('0');
    });

    it('prints any score but loss as it always has, whatever task is handed in', () => {
        expect(formatScore(0.5512, 'auc_up', HOUSING)).toBe('0.551');
        expect(formatScore(0.5432, 'acc_up', HOUSING)).toBe('54.3%');
        expect(formatScore(6.25, 'top10_wins', HOUSING)).toBe('6.3');
    });

    it('stands a loss 0.0002 better than a simple guess\'s as better, at 4 places, where at 3 it would be level', () => {
        const gap = betterBy(0.0042, 0.0044, 'loss');

        expect(standing(gap, 'loss', HOUSING)).toBe('better');
        expect(standing(gap, 'loss')).toBe('level');
        expect(standing(-gap, 'loss', housingOf())).toBe('worse');
        expect(standing(0.00004, 'loss', HOUSING)).toBe('level');
        expect(standing(null, 'loss', HOUSING)).toBe('level');
    });

    it('can never be ticked, even with none ticked: no other model predicts home values', () => {
        const NONE = 'No other model predicts home values, so there’s nothing to compare it with.';
        const { tasks } = optionsListingOf();

        expect(compareBlocked(housingOf(), [], 'loss', [HOUSING])).toBe(NONE);
        expect(compareBlocked(housingOf(), [modelOf()], 'top10_gain', tasks.concat([HOUSING]))).toBe(NONE);
        expect(compareBlocked(housingOf(), [housingOf()], 'loss', [HOUSING])).toBe(NONE);
    });

    it('names its task as the listing does, first letter lowercased, and as home values where the listing does not', () => {
        expect(compareBlocked(housingOf(), [], 'loss', [{ ...HOUSING, name: 'House prices' }]))
            .toBe('No other model predicts house prices, so there’s nothing to compare it with.');
        expect(compareBlocked(housingOf(), [])).toBe('No other model predicts home values, so there’s nothing to compare it with.');
        expect(compareBlocked(housingOf(), [], 'loss', [{ id: 'home-values' }]))
            .toBe('No other model predicts home values, so there’s nothing to compare it with.');
    });
});

describe('a home-values model\'s holds, of months (#350)', () => {
    it('are 1, 3 and 12 months, named for their pickers', () => {
        expect(MONTH_HOLDS).toEqual([{ days: '1m', label: '1 month' }, { days: '3m', label: '3 months' }, { days: '12m', label: '12 months' }]);
        expect(['1m', '3m', '12m'].map(holdLabel)).toEqual(['1 month', '3 months', '12 months']);
    });

    it('are holds the pages know, and tables-minutes\' 5m, 15m and 30m, which are minutes, are never of months (#361)', () => {
        expect(['1m', '3m', '12m'].every(isHold)).toBe(true);
        expect(['1m', '3m', '12m'].every(isMonthHold)).toBe(true);
        expect(['1m', '3m', '12m'].some(isMinuteHold)).toBe(false);
        expect(['3', 12, '1M', '60m'].some(isHold)).toBe(false);
        expect([1, 5, 20, COMBINED, '5m', '15m', '30m', null, undefined].some(isMonthHold)).toBe(false);
    });

    it('look ahead 1, 3 or 12 months, and a hold of days none', () => {
        expect(['1m', '3m', '12m'].map(monthsIn)).toEqual([1, 3, 12]);
        expect([1, 5, 20, COMBINED, '5m', null].map(monthsIn)).toEqual([null, null, null, null, null, null]);
    });

    it('are keyed by themselves, the 1-month hold\'s scores in the plain columns and the others\' ending _3m and _12m', () => {
        expect(MONTH_HOLDS.map((hold) => holdKey(hold.days))).toEqual(['1m', '3m', '12m']);
        expect(columnOf('loss', '1m')).toBe('loss');
        expect(columnOf('loss', '3m')).toBe('loss_3m');
        expect(columnOf('loss', '12m')).toBe('loss_12m');
        expect(columnOf('loss', 1)).toBe('loss_1d');
    });

    it('are named in a line of text, after a score\'s name, and as a result', () => {
        expect(['1m', '3m', '12m'].map(holdName)).toEqual(['1-month hold', '3-month hold', '12-month hold']);
        expect(['1m', '3m', '12m'].map(resultName)).toEqual(['1-month result', '3-month result', '12-month result']);
        expect(namedHold('3m')).toBe(', 3-month hold');
        expect(namedHold('1m')).toBe(', 1-month hold');
        expect(namedHold('3m', true)).toBe(', 3-month hold');
        expect(onThe('12m')).toBe(' on the 12-month hold');
    });

    it('leave the 1-month hold unnamed in /model\'s list, as the 1-day hold is: its scores are the listing\'s own', () => {
        expect(namedHold('1m', true)).toBe('');
        expect(namedHold(1, true)).toBe('');
    });

    it('are the holds the listing gives tables-housing, and its list\'s', () => {
        expect(listedHolds(housingOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsAmong([housingOf()]).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsAmong([housingOf(), heldModelOf()]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED, '1m', '3m', '12m']);
        expect(listedHolds(housingOf({ holds: { '1m': { days: 0 } } })).map((hold) => hold.days)).toEqual(['1m']);
    });

    it('are what Home values\' pickers offer, and never a task of days\'', () => {
        expect(holdsFor(HOUSING)).toBe(MONTH_HOLDS);
        expect(holdsFor(housingOf())).toBe(MONTH_HOLDS);
        expect(holdsFor(OPTIONS_TASK).map((each) => each.days)).toEqual([1, 5, 20]);
        expect(holdsFor({ id: 'direction', scores: STOCK_SCORES }).map((each) => each.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor({ id: 'x', scores: ['loss'] }).map((each) => each.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(undefined).map((each) => each.days)).toEqual([1, 5, 20, COMBINED]);
    });

    it('are a monthly record\'s: the 1-month hold always, and the others where it has their columns', () => {
        expect(holdsOf(monthRowsOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsOf(monthRowsOf(['_3m'])).map((hold) => hold.days)).toEqual(['1m', '3m']);
        expect(holdsOf(monthRowsOf([])).map((hold) => hold.days)).toEqual(['1m']);
        expect(holdsOf([{ day: '2026-10-01', month: '2026-10-01' }]).map((hold) => hold.days)).toEqual(['1m']);
    });

    it('are never a daily record\'s, nor tables-minutes\', whose columns are its 15 and 30-minute holds\' (#361)', () => {
        const minutes = [{ day: '2026-11-02', score: { loss: 1.6, loss_15m: 1.6, loss_30m: 1.6 } }];

        expect(holdsOf(minutes).map((hold) => hold.days)).toEqual(['5m', '15m', '30m']);
        expect(holdsOf(heldTrackOf(3)).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
    });

    it('are never a daily record\'s that has a month column too, even one whose first day is a 1st', () => {
        const held = heldTrackOf(3).map((row) => ({ ...row, month: `${row.day.slice(0, 7)}-01` }));

        expect(held[0].month).toBe(held[0].day);
        expect(holdsOf(held).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsOf([{ day: '2026-11-02', month: '2026-11-01', score: { loss: 1.6 } }])).toEqual([]);
    });

    it('give tables-housing\'s scores on each from the listing, and gray out only the hold with no month scored', () => {
        expect(scoresOn(housingOf(), '3m')).toEqual({ score: { loss: 0.0125 }, baseline: { loss: 0.0131 }, days: 3, hold: '3m' });
        expect(scoresOn(housingOf(), '12m')).toEqual({ score: null, baseline: null, days: 0, hold: '12m' });
        expect(emptyHolds(housingOf(), undefined, MONTH_HOLDS)).toEqual(['12m']);
        expect(emptyHolds(housingOf({ holds: undefined }), monthRowsOf(), MONTH_HOLDS)).toEqual(['12m']);
    });
});

describe('a home-values model\'s results, which come in by month (#350)', () => {
    it('come in 1, 3 or 12 months after its prediction', () => {
        expect(['1m', '3m', '12m'].map((hold) => resultDays(HOUSING, hold))).toEqual([1, 3, 12]);
        expect(comesIn(HOUSING, '1m')).toBe('a month after its prediction');
        expect(comesIn(HOUSING, '3m')).toBe('3 months after its prediction');
        expect(comesIn(HOUSING, '12m', 'the')).toBe('12 months after the prediction');
        expect(comesInLine(HOUSING, '3m')).toBe('Comes in 3 months after the prediction');
        expect(['1m', '3m', '12m'].map((hold) => resultLag(HOUSING, hold))).toEqual(['1 month later', '3 months later', '12 months later']);
    });

    it('bring October 2026\'s 1-month result in on Tue Dec 22, once November 2026\'s values count, from Sunday Dec 20', () => {
        expect(countsFrom(monthsAfter('2026-10-01', 1))).toBe('2026-12-20');
        expect(monthName(monthsAfter('2026-10-01', 1))).toBe('November 2026');
        expect(monthResultDay('2026-10-01', '1m')).toBe('2026-12-22');
        expect(nightName(monthResultDay('2026-10-01', '1m'))).toBe('Tue Dec 22');
    });

    it('bring its 3-month result in once January 2027\'s values count, and its 12-month once October 2027\'s', () => {
        expect(monthResultDay('2026-10-01', '3m')).toBe('2027-02-23');
        expect(monthResultDay('2026-10-01', '12m')).toBe('2027-11-23');
    });

    it('come in the morning after the first trading day the month counts on: a Saturday for a Friday, and past a holiday', () => {
        expect(monthResultDay('2026-09-01', '1m')).toBe('2026-11-21');
        expect(monthResultDay('2030-11-01', '1m')).toBe('2031-01-22');
    });

    it('have no day for no month, or a hold that is not of months', () => {
        expect(monthResultDay(null, '1m')).toBe('');
        expect(monthResultDay('2026-10-01', 5)).toBe('');
        expect(monthResultDay('2026-10-01', '5m')).toBe('');
    });

    it('say when a hold with none yet has its first, from the month the first prediction was made with', () => {
        expect(firstMonthLine('12m', '2026-10-01')).toBe(
            'No 12-month results yet. The first, made with October 2026’s values, comes in once October 2027’s values count, from Nov 20, 2027.',
        );
        expect(firstMonthLine('3m', '2026-10-01')).toBe(
            'No 3-month results yet. The first, made with October 2026’s values, comes in once January 2027’s values count, from Feb 20, 2027.',
        );
        expect(firstMonthLine('1m', '2026-10-01')).toBe(
            'No 1-month results yet. The first, made with October 2026’s values, comes in once November 2026’s values count, from Dec 20, 2026.',
        );
    });

    it('say when each comes in without a first month, as a hold of days with none yet says it', () => {
        expect(noResultsYet(HOUSING, '1m')).toBe('No 1-month results yet: each one comes in a month after its prediction.');
        expect(noResultsYet(HOUSING, '3m')).toBe('No 3-month results yet: each one comes in 3 months after its prediction.');
        expect(noResultsYet(HOUSING, '12m')).toBe('No 12-month results yet: each one comes in 12 months after its prediction.');
        expect(firstMonthLine('1m', null)).toBe(noResultsYet(HOUSING, '1m'));
        expect(firstMonthLine('3m')).toBe(noResultsYet(HOUSING, '3m'));
        expect(firstMonthLine('12m')).toBe(noResultsYet(HOUSING, '12m'));
        expect(noResultsYet(TASKS[0], 5)).toBe('No 5-day results yet: each one comes in 6 trading days after its prediction.');
    });

    it('say nothing of a first month for a hold of days', () => {
        expect(firstMonthLine(20, '2026-10-01')).toBe('');
        expect(firstMonthLine(COMBINED)).toBe('');
    });

    it('were first in on the morning each hold\'s first month\'s result came in, by its track record', () => {
        expect(firstResult(monthRowsOf(), HOUSING, '1m')).toEqual({ day: '2026-12-22', predicted: '2026-10-01' });
        expect(firstResult(monthRowsOf(), HOUSING, '3m')).toEqual({ day: '2027-02-23', predicted: '2026-10-01' });
        expect(firstResult(monthRowsOf(), HOUSING, '12m')).toBeNull();
        expect(firstResult(null, HOUSING, '1m')).toBeNull();
        expect(whenRows(HOUSING, housingOf(), monthRowsOf(), '2027-03-01')).toEqual([
            { key: '1m', name: '1 month', when: 'Comes in a month after the prediction', first: 'First scored Dec 22' },
            { key: '3m', name: '3 months', when: 'Comes in 3 months after the prediction', first: 'First scored Feb 23' },
            { key: '12m', name: '12 months', when: 'Comes in 12 months after the prediction', first: '' },
        ]);
    });
});

describe('the lines a home-values model\'s holds are said in (#350)', () => {
    it('say on its page what each hold predicts, and when its results come in', () => {
        expect(holdLine(HOUSING, '1m')).toBe(
            '1-month hold: how much each ZIP code’s home value changes from the month the prediction is made with to the next. Each result '
            + 'comes in a month later, once the next month of home values counts, from the 20th of the month after it.',
        );
        expect(holdLine(HOUSING, '3m')).toBe('3-month hold: how much each ZIP code’s home value changes over the next 3 months. Each result comes in 3 months later.');
        expect(holdLine(HOUSING, '12m')).toBe('12-month hold: how much each ZIP code’s home value changes over the next 12 months. Each result comes in a year later.');
    });

    it('say in /model\'s list what each hold is, and when its results come in', () => {
        expect(listLine(HOUSING, '1m')).toBe(
            '1-month hold: from a month’s home values to the next month’s. Each result comes in once that month’s values are in, about the '
            + '20th of the month after it.',
        );
        expect(listLine(HOUSING, '3m')).toBe(
            '3-month hold: from a month’s home values to those 3 months later. Each result comes in once that month’s values are in, '
            + 'about the 20th of the month after it.',
        );
        expect(listLine(HOUSING, '12m')).toMatch(/^12-month hold: from a month’s home values to those 12 months later\. /);
    });

    it('say after the Hold picker\'s name how far ahead each prediction looks, with no Combined, and why a hold is grayed out only while one is', () => {
        expect(holdNote(HOUSING, true)).toBe('How far ahead each prediction looks: 1, 3 or 12 months. A hold is grayed out until its first results come in.');
        expect(holdNote(HOUSING, false)).toBe('How far ahead each prediction looks: 1, 3 or 12 months.');
        expect(holdNote(HOUSING)).toBe(holdNote(HOUSING, false));
    });

    it('say under its track record\'s title when each month is scored, beside the two simple guesses', () => {
        expect(trackLine(HOUSING, '1m')).toBe('Each month’s prediction, scored once the home values for the month after it count, beside the two simple guesses.');
        expect(trackLine(HOUSING, '3m')).toBe('Each month’s prediction, scored once the home values for 3 months later count, beside the two simple guesses.');
        expect(trackLine(HOUSING, '12m')).toBe('Each month’s prediction, scored once the home values for 12 months later count, beside the two simple guesses.');
    });
});

describe('months and business days (#350)', () => {
    it('name a month in a sentence and in a row or a range, the same in every zone', () => {
        expect(monthName('2026-10-01')).toBe('October 2026');
        expect(shortMonth('2026-10-01')).toBe('Oct 2026');
        expect(shortMonth('2016-04-01')).toBe('Apr 2016');
        expect(monthName(null)).toBe('');
        expect(shortMonth('')).toBe('');
    });

    it('count months forward, and back, from a month or a day in it, into another year', () => {
        expect(monthsAfter('2026-10-01', 3)).toBe('2027-01-01');
        expect(monthsAfter('2026-10-01', 12)).toBe('2027-10-01');
        expect(monthsAfter('2026-10-01', 0)).toBe('2026-10-01');
        expect(monthsAfter('2027-01-01', -3)).toBe('2026-10-01');
        expect(monthsAfter('2026-10-31', 1)).toBe('2026-11-01');
        expect(monthsAfter(null, 1)).toBe('');
    });

    it('count a month\'s values from the 20th of the month after it, into the next year from December', () => {
        expect(countsFrom('2026-10-01')).toBe('2026-11-20');
        expect(countsFrom('2026-12-01')).toBe('2027-01-20');
        expect(countsFrom(null)).toBe('');
    });

    it('name a day with its year, where it may be in another', () => {
        expect(yearDay('2027-11-20')).toBe('Nov 20, 2027');
        expect(yearDay(countsFrom('2027-10-01'))).toBe('Nov 20, 2027');
        expect(yearDay(null)).toBe('');
    });

    it('take the next business day after a day: past a weekend, and past a holiday', () => {
        expect(nextBusinessDay('2026-12-02')).toBe('2026-12-03');
        expect(nextBusinessDay('2026-12-04')).toBe('2026-12-07');
        expect(nextBusinessDay('2026-12-05')).toBe('2026-12-07');
        expect(nextBusinessDay('2026-11-25')).toBe('2026-11-27');
        expect(nextBusinessDay('2026-12-24')).toBe('2026-12-28');
        expect(nextBusinessDay(null)).toBe('');
    });

    it('take a trading day as its own first trading day, and otherwise the next business day', () => {
        expect(firstTradingDay('2026-12-21')).toBe('2026-12-21');
        expect(firstTradingDay('2026-12-04')).toBe('2026-12-04');
        expect(firstTradingDay('2026-12-20')).toBe('2026-12-21');
        expect(firstTradingDay('2026-12-19')).toBe('2026-12-21');
        expect(firstTradingDay('2026-11-26')).toBe('2026-11-27');
        expect(firstTradingDay('')).toBe('');
    });
});

describe('orderTasks, the order /model lists the tasks in (#350)', () => {
    const [stocks, , options] = optionsListingOf().tasks;

    it('puts Home values last, where the listing, sorting by id, puts it among the others', () => {
        const listed = [stocks, HOUSING, options];
        const ordered = orderTasks(listed);

        expect(ordered.map((task) => task.id)).toEqual([stocks.id, options.id, 'home-values']);
        expect(ordered[2]).toBe(HOUSING);
        expect(listed.map((task) => task.id)).toEqual([stocks.id, 'home-values', options.id]);
        expect(orderTasks([HOUSING, stocks]).map((task) => task.id)).toEqual([stocks.id, 'home-values']);
    });

    it('keeps the listing\'s order of every task of days, as before format 12', () => {
        expect(orderTasks(listingOf().tasks)).toEqual(listingOf().tasks);
        expect(orderTasks(optionsListingOf().tasks)).toEqual(optionsListingOf().tasks);
    });

    it('lists none for a listing with none', () => {
        expect(orderTasks(undefined)).toEqual([]);
        expect(orderTasks([])).toEqual([]);
    });
});

describe('a rates model, beside the model without the rates (#350)', () => {
    const models = [
        modelOf({ name: 'tables-gnn' }),
        modelOf({ name: 'tables-gnn-rates' }),
        modelOf({ name: 'tables-options', task: 'option-picks' }),
        modelOf({ name: 'tables-options-rates', task: 'option-picks' }),
    ];

    it('finds the listed model named as it is without -rates: tables-gnn for tables-gnn-rates', () => {
        expect(withoutRates(models[1], models)).toBe(models[0]);
        expect(withoutRates(models[3], models)).toBe(models[2]);
    });

    it('finds none where that model is not listed, or the name has no -rates at its end', () => {
        expect(withoutRates(models[1], models.slice(1))).toBeNull();
        expect(withoutRates(models[0], models)).toBeNull();
        expect(withoutRates(modelOf({ name: 'rates-gnn' }), models)).toBeNull();
        expect(withoutRates(modelOf({ name: '-rates' }), models)).toBeNull();
        expect(withoutRates({}, models)).toBeNull();
        expect(withoutRates(null, models)).toBeNull();
        expect(withoutRates(models[1], undefined)).toBeNull();
    });

    it('reads the rates in its history where the rows carry them, true, false or an empty cell', () => {
        expect(readsRates([{ day: '2026-12-01', rates: false }, { day: '2026-12-02', rates: true }])).toBe(true);
        expect(readsRates([{ day: '2026-12-01', rates: null }])).toBe(true);
        expect(readsRates([null, { day: '2026-12-01', rates: false }])).toBe(true);
    });

    it('reads none in a history without the column, or one not in', () => {
        expect(readsRates(ptGnnHistory())).toBe(false);
        expect(readsRates([null])).toBe(false);
        expect(readsRates([])).toBe(false);
        expect(readsRates(null)).toBe(false);
        expect(readsRates(undefined)).toBe(false);
    });

    it('takes the days predicted with the rates: each track record day\'s version is a night\'s whose new version read them', () => {
        //
        // a history row's `attempt` is its scores, as it always was; the
        // attempt's name is its `version`, as a track record day's is
        //
        const history = [
            { day: '2026-11-30', version: '20261130_tables-gnn-rates', attempt: { loss: 1.6 }, rates: false },
            { day: '2026-12-01', version: '20261201_tables-gnn-rates', attempt: { loss: 1.6 }, rates: true },
            { day: '2026-12-02', version: '20261202_tables-gnn-rates', attempt: { loss: 1.6 }, rates: true },
            { day: '2026-12-03', version: null, attempt: { loss: 1.6 }, rates: true },
            { day: '2026-12-04', version: '20261204_tables-gnn-rates', attempt: { loss: 1.6 }, rates: null },
        ];
        const track = [
            { day: '2026-12-01', version: '20261130_tables-gnn-rates' },
            { day: '2026-12-03', version: '20261202_tables-gnn-rates' },
            { day: '2026-12-02', version: '20261201_tables-gnn-rates' },
            { day: '2026-12-04', version: null },
            { day: '2026-12-07', version: '20261204_tables-gnn-rates' },
            { day: '2026-12-08' },
        ];

        expect(withRatesDays(track, history)).toEqual(['2026-12-02', '2026-12-03']);
    });

    it('takes none where the track record or the history is not in', () => {
        const history = [{ day: '2026-12-01', version: 'a', rates: true }];

        expect(withRatesDays(null, history)).toEqual([]);
        expect(withRatesDays([{ day: '2026-12-02', version: 'a' }], undefined)).toEqual([]);
        expect(withRatesDays([{ day: '2026-12-02', version: 'a' }], history)).toEqual(['2026-12-02']);
    });
});

//
// tables-gnn-prices (#361) by its name alone, and models that predict all their
// tasks have: the three beside it, and one of each other task
//
const PRICES = { name: 'tables-gnn-prices' };
const WHOLE = ['tables-gnn', 'pt-gnn', 'tables-gnn-rates', 'tables-minutes', 'pt-options', 'tables-housing'].map((name) => ({ name: name }));

//
// the task of those three and it, as a format 12 listing names it
//
const [MOVES] = pricesListingOf().tasks;

describe('a model that predicts less than the rest of its task (#361)', () => {
    const { models } = pricesListingOf();
    const prices = models.find((model) => model.name === PRICES.name);
    const gnn = models.find((model) => model.name === 'tables-gnn');

    it('is tables-gnn-prices alone: one hold, two scores, one part of loss, set beside tables-gnn, and new once a week', () => {
        expect(PREDICTS_ONLY).toEqual({
            'tables-gnn-prices': {
                holds: [1],
                scores: ['move_pinball', 'loss'],
                parts: ['move_pinball'],
                beside: 'tables-gnn',
                weekly: true,
            },
        });
    });

    it('is told by its name alone, and any other model, or none, has no entry and no words of its own', () => {
        expect(predictsOnly(PRICES)).toBe(PREDICTS_ONLY['tables-gnn-prices']);
        expect(predictsOnly(prices)).toBe(PREDICTS_ONLY['tables-gnn-prices']);
        WHOLE.concat([{ name: 'constructor' }, { name: null }, {}, null, undefined]).forEach((model) => {
            expect(predictsOnly(model)).toBeNull();
            expect(onlyWords(model)).toBeNull();
        });
    });

    it('predicts the 1-day hold of its task\'s four, where every other model predicts all of them', () => {
        const holds = HOLDS.concat([COMBINED_HOLD]);

        expect(holdsPredicted(PRICES, holds)).toEqual([{ days: 1, label: '1 day' }]);
        expect(oneHold(PRICES)).toBe(true);
        WHOLE.concat([null]).forEach((model) => {
            expect(holdsPredicted(model, holds)).toBe(holds);
            expect(oneHold(model)).toBe(false);
        });
    });

    it('has a score on Loss and the size of the move, on the 1-day hold or on none, and nowhere else', () => {
        const holdsWith = (score) => [undefined, null, 1, 5, 20, COMBINED].filter((hold) => hasScore(PRICES, score, hold));

        expect(holdsWith('loss')).toEqual([undefined, null, 1]);
        expect(holdsWith('move_pinball')).toEqual([undefined, null, 1]);
        ['auc_up', 'auc_beats', 'acc_up', 'top10_gain', 'top10_wins', 'profit_auc'].forEach((score) => {
            expect({ score: score, holds: holdsWith(score) }).toEqual({ score: score, holds: [] });
        });
    });

    it('leaves every other model on every score and hold, as the table says nothing of them', () => {
        WHOLE.concat([null]).forEach((model) => {
            expect(STOCK_SCORES.every((score) => [undefined, 1, 5, 20, COMBINED, '3m', '15m'].every((hold) => hasScore(model, score, hold)))).toBe(true);
        });
    });

    it('offers two scores on its page, the size of the move first, and every other model its task\'s', () => {
        expect(scoresBy(prices, MOVES)).toEqual(['move_pinball', 'loss']);
        expect(scoresBy(prices, undefined)).toEqual(['move_pinball', 'loss']);
        expect(scoresBy(gnn, MOVES)).toEqual(STOCK_SCORES);
        expect(scoresBy(null, MOVES)).toEqual(STOCK_SCORES);
        expect(scoresBy({ name: 'pt-options' }, OPTIONS_TASK)).toEqual(scoresFor(OPTIONS_TASK));
    });

    it('has one part of loss of its own, and makes a version a week, where every other model has all three and makes one a night', () => {
        const ownOf = (model) => LOSS_PARTS.filter((part) => isOwnPart(model, part.key)).map((part) => part.label);

        expect(ownOf(PRICES)).toEqual(['Size of the move']);
        expect(isWeekly(PRICES)).toBe(true);
        WHOLE.concat([null]).forEach((model) => {
            expect(ownOf(model)).toEqual(['Up or down', 'Beats the average stock', 'Size of the move']);
            expect(isWeekly(model)).toBe(false);
        });
    });

    it('is set beside tables-gnn, the model it starts from, where that is listed', () => {
        expect(besideModel(prices, models)).toBe(gnn);
        expect(besideModel(prices, models.filter((model) => model !== gnn))).toBeNull();
        expect(besideModel(prices, undefined)).toBeNull();
        expect(besideModel(gnn, models)).toBeNull();
        expect(besideModel(null, models)).toBeNull();
    });

    it('is told of in words of its own: what it predicts, its row on /model, and what its gap to tables-gnn means', () => {
        const words = onlyWords(PRICES);

        expect(words.about).toBe(
            'How big each S&P 500 stock’s move will be from 9:40 AM to 3:40 PM on the next trading day, scored once that day’s prices are in. '
            + 'It doesn’t say which way a stock goes. It guesses the size from each stock’s daily prices with a linear regression, then averages its '
            + 'guess with tables-gnn’s.',
        );
        expect(words.row).toBe('Only predicts the size of the move. The loss’s other two parts are the baseline’s.');
        expect(words.against).toEqual({
            move_pinball: 'tables-gnn-prices starts from tables-gnn’s size of the move, so the gap between the two is what the daily prices add. '
                + 'Both are scored on the same days. Lower is better.',
            loss: 'On loss, the gap also counts tables-gnn’s predictions of up or down and of beating the average stock, which tables-gnn-prices '
                + 'doesn’t make. To see only what the daily prices add, pick “Size of the move”. Both are scored on the same days. Lower is better.',
        });
    });
});

describe('the holds offered of a model that predicts one (#361)', () => {
    const daysOf = (holds) => holds.map((hold) => hold.days);

    it('are its 1-day hold alone, though the listing gives it 5 days, 20 days and Combined, with no day scored', () => {
        const prices = pricesModelOf();

        expect(Object.keys(prices.holds).map((key) => [key, prices.holds[key].days])).toEqual([['1d', 23], ['5d', 0], ['20d', 0], ['combined', 0]]);
        expect(daysOf(listedHolds(prices))).toEqual([1]);
        expect(daysOf(holdsAmong([prices]))).toEqual([1]);
        expect(emptyHolds(prices, undefined, listedHolds(prices))).toEqual([]);
    });

    it('are the same before its first scored day, and none where the listing gives it no holds', () => {
        const prices = pricesModelOf({}, 0);

        expect(daysOf(listedHolds(prices))).toEqual([1]);
        expect(emptyHolds(prices, undefined, listedHolds(prices))).toEqual([]);
        expect(listedHolds({ ...prices, holds: undefined })).toEqual([]);
        expect(listedHolds({ ...prices, holds: null })).toEqual([]);
        expect(listedHolds({ ...prices, holds: { '5d': prices.holds['5d'] } })).toEqual([]);
    });

    it('still give tables-gnn its 20-day hold with no day scored, grayed out, as its first result is on its way', () => {
        const gnn = heldModelOf();

        expect([gnn.name, gnn.holds['20d'].days]).toEqual(['tables-gnn', 0]);
        expect(daysOf(listedHolds(gnn))).toEqual([1, 5, 20, COMBINED]);
        expect(emptyHolds(gnn, undefined, listedHolds(gnn))).toEqual([20, COMBINED]);
    });

    it('take none from its task\'s list, which offers every hold its other models have', () => {
        expect(daysOf(holdsAmong(pricesListingOf().models))).toEqual([1, 5, 20, COMBINED]);
    });
});

describe('the size of the move as a score of its own (#361)', () => {
    it('is known by its key, lower is better, and prints to three places, as loss does', () => {
        expect(OWN_SCORES.map((score) => [score.key, score.label, score.lower])).toEqual([['move_pinball', 'Size of the move', true]]);
        expect(isScore('move_pinball')).toBe(true);
        expect(formatScore(0.2609, 'move_pinball')).toBe('0.261');
        expect(formatGap(-0.0032, 'move_pinball')).toBe('0.003');
        expect(standing(betterBy(0.2609, 0.2641, 'move_pinball'), 'move_pinball')).toBe('better');
        expect(standing(betterBy(0.2641, 0.2609, 'move_pinball'), 'move_pinball')).toBe('worse');
    });

    it('is drawn on an axis of round steps, from one round number to another past every value, at most six of them', () => {
        const axis = (...values) => roundAxis(values.map((value) => ({ mine: value, theirs: null })), ['mine', 'theirs'], 'move_pinball');

        expect(axis(0.25991, 0.26373)).toEqual({ domain: [0.259, 0.264], ticks: [0.259, 0.26, 0.261, 0.262, 0.263, 0.264] });
        expect(axis(0.2588, 0.2712)).toEqual({ domain: [0.255, 0.275], ticks: [0.255, 0.26, 0.265, 0.27, 0.275] });
        expect(axis(0.258, 0.266, 0.262)).toEqual({ domain: [0.258, 0.266], ticks: [0.258, 0.26, 0.262, 0.264, 0.266] });
        expect(roundAxis([{ mine: 0.2607, theirs: 0.2619 }], ['mine', 'theirs'], 'move_pinball').ticks).toEqual([0.2605, 0.261, 0.2615, 0.262]);
        expect(axis(0.261).ticks).toEqual([0.26, 0.2605, 0.261, 0.2615, 0.262]);

        //
        // every tick is printed as it is, so no two in a row read alike
        //
        [0.0004, 0.0012, 0.0031, 0.0074, 0.02, 0.0631].forEach((apart) => {
            const { ticks } = axis(0.2607, 0.2607 + apart);

            expect(ticks.length).toBeLessThanOrEqual(7);
            expect(ticks[0]).toBeLessThanOrEqual(0.2607);
            expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(0.2607 + apart);
            expect(ticks.map((tick) => formatTick(tick, 'move_pinball'))).toEqual(ticks.map(String));
        });
    });

    it('leaves every other score on its chart\'s own axis, and one with no value too', () => {
        const points = [{ mine: 1.601, theirs: 1.612 }];

        KNOWN_SCORES.filter((score) => score.key !== 'move_pinball').forEach((score) => {
            expect(roundAxis(points, ['mine', 'theirs'], score.key)).toEqual({ domain: ['auto', 'auto'] });
        });
        expect(roundAxis([{ mine: null, theirs: null }], ['mine', 'theirs'], 'move_pinball')).toEqual({ domain: ['auto', 'auto'] });
        expect(roundAxis([], ['mine'], 'move_pinball')).toEqual({ domain: ['auto', 'auto'] });
    });

    it('says in its note what it measures, the three guesses it makes, and which way is better', () => {
        const note = 'How far off its guesses of each move’s size were. It makes three for each stock: a low, a middle and a high one. '
            + 'Lower is better. The baseline is what knowing nothing scored on the same days.';

        expect(scoreOf('move_pinball').note).toBe(note);
        expect(noteOf('move_pinball', MOVES, null, PRICES)).toBe(note);
        expect(noteOf('move_pinball', MOVES, 1, PRICES)).toBe(note);
    });

    it('is no task\'s, even one that names it, so no other model is offered it', () => {
        const naming = { ...MOVES, scores: ['loss', 'move_pinball', 'auc_up'] };

        expect(scoresFor(MOVES)).not.toContain('move_pinball');
        expect(scoresFor(naming)).toEqual(['loss', 'auc_up']);
        expect(scoresBy({ name: 'tables-gnn' }, naming)).toEqual(['loss', 'auc_up']);
        expect(chosenScore({ [MOVES.id]: 'move_pinball' }, naming, { name: 'tables-gnn' })).toBe('loss');
    });

    it('is what tables-gnn-prices\' page opens on, unless the reader picked Loss, for its task or there', () => {
        const chosen = (scores) => chosenScore(scores, MOVES, PRICES);

        [{}, null, undefined, { [MOVES.id]: 'auc_up' }, { [MOVES.id]: 'top10_gain' }, { 'tables-gnn-prices': 'auc_up' }].forEach((scores) => {
            expect(chosen(scores)).toBe('move_pinball');
        });
        expect(chosenScore({}, undefined, PRICES)).toBe('move_pinball');
        expect(chosen({ [MOVES.id]: 'loss' })).toBe('loss');
        expect(chosen({ 'tables-gnn-prices': 'loss' })).toBe('loss');
        expect(chosen({ 'tables-gnn-prices': 'loss', [MOVES.id]: 'auc_up' })).toBe('loss');
        expect(chosen({ 'tables-gnn-prices': 'move_pinball', [MOVES.id]: 'loss' })).toBe('move_pinball');
    });

    it('is kept, once picked there, under the model\'s name, so the list and every other page stay on the score they were on', () => {
        const { models } = pricesListingOf();

        expect(models.map(scoreKeeper)).toEqual([MOVES.id, MOVES.id, MOVES.id, 'tables-gnn-prices']);
        ['move_pinball', 'loss'].forEach((picked) => {
            expect(chosenScore({ 'tables-gnn-prices': picked, [MOVES.id]: 'auc_up' }, MOVES)).toBe('auc_up');
            expect(chosenScore({ 'tables-gnn-prices': picked, [MOVES.id]: 'auc_up' }, MOVES, models[0])).toBe('auc_up');
            expect(chosenScore({ 'tables-gnn-prices': picked }, MOVES, models[0])).toBe('loss');
        });
    });
});

describe('loss where only one of its parts is the model\'s own (#361)', () => {
    const newestOf = (name) => pricesRecordsOf()[name].slice(-1)[0];

    it('says in its note that the other two are the baseline\'s, and every other model\'s note is as it was', () => {
        const note = 'Loss adds three scores: up or down, beating the average stock, and the size of the move. This model only predicts the size '
            + 'of the move. For the other two it uses the baseline’s. Lower is better. The baseline is what knowing nothing scored on the same days.';

        expect(noteOf('loss', MOVES, null, PRICES)).toBe(note);
        expect(noteOf('loss', MOVES, 1, PRICES)).toBe(note);
        expect(noteOf('loss', MOVES, 1, { name: 'tables-gnn' })).toBe(scoreOf('loss').note);
        expect(noteOf('loss', MOVES, 1)).toBe(scoreOf('loss').note);
        expect(noteOf('loss', MOVES, COMBINED, { name: 'tables-gnn' })).toBe(noteOf('loss', MOVES, COMBINED));
    });

    it('puts the size of the move first, then the two that are the baseline\'s, level with it, which still add up to the loss', () => {
        const newest = newestOf('tables-gnn-prices');
        const parts = lossParts(newest, 1, MOVES, PRICES);

        expect(parts.map((part) => [part.label, part.own, part.stands])).toEqual([
            ['Size of the move', true, 'better'],
            ['Up or down', false, 'level'],
            ['Beats the average stock', false, 'level'],
        ]);
        parts.slice(1).forEach((part) => expect(part.value).toBe(part.baseline));
        expect(parts.reduce((sum, part) => sum + part.value, 0)).toBeCloseTo(newest.average.loss, 10);
        expect(lossParts(newest, null, MOVES, PRICES)).toEqual(parts);
    });

    it('has no parts on a hold it never predicts, nor before its first scored day', () => {
        [5, 20, COMBINED].forEach((hold) => expect(lossParts(newestOf('tables-gnn-prices'), hold, MOVES, PRICES)).toEqual([]));
        expect(lossParts(pricesRecordsOf(0)['tables-gnn-prices'][0], 1, MOVES, PRICES)).toEqual([]);
        expect(lossParts(null, null, MOVES, PRICES)).toEqual([]);
    });

    it('keeps every other model\'s parts in their order, and says nothing of whose they are', () => {
        const parts = lossParts(newestOf('tables-gnn'), 1, MOVES, { name: 'tables-gnn' });

        expect(parts).toEqual(lossParts(newestOf('tables-gnn'), 1, MOVES));
        expect(parts.map((part) => part.key)).toEqual(LOSS_PARTS.map((part) => part.key));
        parts.forEach((part) => expect(part).not.toHaveProperty('own'));
    });
});

describe('the Live version card of a model with one hold (#361)', () => {
    it('says it predicts the next trading day, naming no hold, whatever the listing gives it', () => {
        [pricesModelOf(), pricesModelOf({}, 0), pricesModelOf({ holds: undefined })].forEach((model) => {
            expect(predictsLine(model, '2026-10-24')).toBe('the next trading day');
            expect(predictsLine(model, '2027-01-16')).toBe('the next trading day');
        });
        expect(predictsLine(pricesListingOf().models[0], '2027-01-16')).toBe('1, 5 and 20 days');
    });

    it('says how many days the version trained on, and nothing where the listing doesn\'t', () => {
        expect(trainedDays(pricesModelOf().live)).toBe('400 days');
        expect(trainedDays({ days: { training: 1 } })).toBe('1 day');
        [null, undefined, {}, { days: null }, { days: {} }, { days: { training: null } }].forEach((live) => expect(trainedDays(live)).toBe(''));
    });

    it('puts its checks in one row that names no hold, each "not yet" until it has the scored days it needs', () => {
        const rowsAt = (count) => checksTable(pricesModelOf({}, count).behind, PRICES).rows;

        expect(rowsAt(0)).toEqual([{ key: 'checks', hold: null, name: '', counts: ['not yet', 'not yet', 'not yet'] }]);
        expect(rowsAt(1)).toEqual([{ key: 'checks', hold: null, name: '', counts: ['0 of 5', 'not yet', 'not yet'] }]);
        expect(rowsAt(23)).toEqual([{ key: 'checks', hold: null, name: '', counts: ['0 of 5', '0 of 10', '0 of 5'] }]);
        expect(checksTable(pricesModelOf().behind, PRICES).checks.map((check) => check.name)).toEqual(['Each day', '5-day average', '20-day average']);
    });

    it('leaves the checks it is handed as they were, and has no table where the listing gives none', () => {
        const { behind } = pricesModelOf();

        checksTable(behind, PRICES);
        expect(behind.map((check) => check.hold)).toEqual([1, 1, 1]);
        [null, undefined, []].forEach((checks) => expect(checksTable(checks, PRICES)).toBeNull());
    });

    it('names the hold of every other model\'s checks, as before', () => {
        expect(checksTable(holdsBehindOf(), { name: 'tables-gnn' })).toEqual(checksTable(holdsBehindOf()));
        expect(checksTable(holdsBehindOf(), { name: 'tables-gnn' }).rows.map((row) => row.name)).toEqual(['1 day', '5 days', '20 days']);
        expect(checksTable(pricesModelOf().behind).rows[0].name).toBe('1 day');
    });

    it('says what "not yet" means only while a check says it, and nothing of a hold, or of one switching on', () => {
        const limit = 'One that reaches its limit takes the version down.';
        const notYet = `A check says “not yet” until it has the scored days it needs. ${limit}`;

        [0, 1, 3].forEach((count) => expect(checksNote(pricesModelOf({}, count), '2026-12-16', true)).toBe(notYet));
        expect(checksNote(pricesModelOf({}, 0), '2026-10-24', true)).toBe(notYet);
        expect(checksNote(pricesModelOf(), '2027-01-16', true)).toBe(limit);
        [null, undefined, []].forEach((behind) => expect(checksNote(pricesModelOf({ behind: behind }), '2026-12-16', true)).toBe(limit));
    });

    it('says why the version was taken down without naming its hold, whichever check did it', () => {
        const why = (down) => checkWords({ hold: 1, ...down }, PRICES);

        expect(why({ reason: 'worse', days: 1, in_a_row: 5 })).toBe('worse than the baseline 5 scored days in a row');
        expect(why({ reason: 'worse', days: 5, in_a_row: 10 })).toBe('its 5-day average was worse than the baseline’s 10 days in a row');
        expect(why({ reason: 'track_record', days: null, in_a_row: null })).toBe('its track record showed nothing better than the baseline');
        expect(why({ reason: 'not_ahead', days: null, in_a_row: null })).toBe('it went live without beating the baseline');
        expect(checkWords({ days: 1, in_a_row: 5, hold: 1 }, { name: 'tables-gnn' })).toBe('its 1-day hold did worse than the baseline 5 scored days in a row');
    });

    it('calls it New, Live, Behind baseline or Retired as it does any model', () => {
        expect(statusLabel(pricesModelOf({}, 0))).toBe('New');
        expect(statusLabel(pricesModelOf({}, 1))).toBe('New · day 1 of 20');
        expect(statusLabel(pricesModelOf())).toBe('Live');
        expect(statusLabel(pricesModelOf({ down: { since: '2027-01-15', reason: 'worse', days: 1, in_a_row: 5, hold: 1 } }))).toBe('Behind baseline');
        expect(statusLabel(pricesModelOf({ retired: '2027-03-01' }))).toBe('Retired');
    });

    it('waits for its first result in words that name no hold, where every other model\'s name the one it is on', () => {
        expect(noResultsYet(MOVES)).toBe('No results yet: each one comes in the next trading day.');
        expect(noResultsYet(MOVES, null)).toBe('No results yet: each one comes in the next trading day.');
        expect(noResultsYet(MOVES, 1)).toBe('No 1-day results yet: each one comes in the next trading day.');
    });
});

describe('daysWaiting, the days whose result is still on its way (#363)', () => {
    //
    // twenty days from Sep 1: 5-day results on the 7th to the 15th, and the top
    // 10's from the 4th
    //
    const rows = heldTrackOf(20, { five: 6, top: 3 });
    const last = (count) => rows.slice(-count).map((row) => row.day);

    it('are those after the last day that has one, and not a day before it without one', () => {
        expect(daysWaiting(rows, 'loss', 5)).toEqual(last(5));
        expect(daysWaiting(rows.filter((row, at) => at !== 17), 'loss', 5)).toHaveLength(4);
        expect(daysWaiting(rows.map((row, at) => (at === 10 ? { ...row, score: { ...row.score, loss_5d: null } } : row)), 'loss', 5)).toEqual(last(5));
    });

    it('are none where every one is in, whenever the score was added', () => {
        expect(daysWaiting(rows, 'loss', 1)).toEqual([]);
        expect(daysWaiting(rows, 'top10_gain', 1)).toEqual([]);
    });

    it('are every day, while none has one', () => {
        expect(daysWaiting(rows, 'loss', 20)).toEqual(last(20));
        expect(daysWaiting(rows, 'loss', 'combined')).toEqual(last(20));
    });

    it('are none for no hold, for a hold of minutes, and for a record not in', () => {
        const minutes = minutesTrackOf().map((row, at) => (at > 9 ? { ...row, score: { ...row.score, loss_30m: null } } : row));

        expect(daysWaiting(rows, 'loss', null)).toEqual([]);
        expect(daysWaiting(minutes, 'loss', '30m')).toEqual([]);
        [undefined, null, []].forEach((none) => expect(daysWaiting(none, 'loss', 5)).toEqual([]));
    });
});

describe('models averaged over the same days, for a rank among them (#361)', () => {
    const recordOf = (count) => pricesRecordsOf(count)['tables-gnn-prices'];

    it('takes the days the model\'s newest average does: its latest 20, or every one while it has fewer', () => {
        const days = daysAveraged(recordOf(23), 'move_pinball', WINDOW);

        expect([days.length, days[0], days[19]]).toEqual([20, '2026-12-16', '2027-01-14']);
        expect(daysAveraged(recordOf(3), 'move_pinball', WINDOW)).toEqual(['2026-12-11', '2026-12-14', '2026-12-15']);
        expect(daysAveraged(recordOf(1), 'loss', WINDOW)).toEqual(['2026-12-11']);
    });

    it('passes over a day the model has no score on, and takes none from a record not in, or without the score', () => {
        const rows = trackOf(4).map((row, at) => (at === 2 ? { ...row, score: { ...row.score, loss: null } } : row));

        expect(daysAveraged(rows, 'loss', 3)).toEqual(['2026-09-01', '2026-09-02', '2026-09-04']);
        [undefined, null, []].forEach((none) => expect(daysAveraged(none, 'loss', WINDOW)).toEqual([]));
        expect(daysAveraged(recordOf(23), 'top10_gain', WINDOW)).toEqual([]);
    });

    it('averages a model over those days and no others, in whatever order its rows are', () => {
        const rows = [['2026-12-11', 9], ['2026-12-14', 1], ['2026-12-15', 2]].map(([day, loss]) => ({ day: day, score: { loss: loss } }));

        expect(averageOver(rows, 'loss', ['2026-12-14', '2026-12-15'])).toBe(1.5);
        expect(averageOver(rows.slice().reverse(), 'loss', ['2026-12-15', '2026-12-14'])).toBe(1.5);
        expect(averageOver(rows, 'loss', ['2026-12-15'])).toBe(2);
    });

    it('gives the model its own newest average, and the three beside it theirs over its days, each worse', () => {
        [3, 23].forEach((count) => {
            const records = pricesRecordsOf(count);
            const mine = records['tables-gnn-prices'];

            ['move_pinball', 'loss'].forEach((score) => {
                const days = daysAveraged(mine, score, WINDOW);
                const own = averageOver(mine, score, days);

                expect(own).toBeCloseTo(mine[count - 1].average[score], 10);
                ['tables-gnn', 'pt-gnn', 'tables-gnn-rates'].forEach((name) => expect(averageOver(records[name], score, days)).toBeGreaterThan(own));
            });
        });
    });

    it('is none for a model that missed one of them, for no days, and for a record not in', () => {
        const rows = trackOf(4);
        const days = rows.map((row) => row.day);
        const unscored = rows.map((row, at) => (at === 2 ? { ...row, score: { ...row.score, loss: null } } : row));

        expect(averageOver(rows, 'loss', days)).not.toBeNull();
        expect(averageOver(rows.slice(1), 'loss', days)).toBeNull();
        expect(averageOver(unscored, 'loss', days)).toBeNull();
        expect(averageOver(rows, 'loss', [])).toBeNull();
        [undefined, null, []].forEach((none) => expect(averageOver(none, 'loss', days)).toBeNull());
    });
});

//
// 5-minute moves and its one model, tables-minutes, as a format 12 listing gives
// them, and its three holds (#361)
//
const { tasks: [MINUTES], models: [MINUTES_MODEL] } = minutesListingOf();
const MINUTE_KEYS = ['5m', '15m', '30m'];

describe('the holds of 5-minute moves, of minutes (#361)', () => {
    it('are told by the task\'s id, a task\'s or its model\'s', () => {
        expect(MINUTE_MOVES).toBe('next-5-minutes');
        expect(inMinutes(MINUTES)).toBe(true);
        expect(inMinutes(MINUTES_MODEL)).toBe(true);
        [MOVES, OPTIONS_TASK, HOUSING, housingOf(), pricesModelOf(), {}, null, undefined].forEach((source) => expect(inMinutes(source)).toBe(false));
        expect([MINUTES, MINUTES_MODEL].some(inMonths)).toBe(false);
    });

    it('are 5, 15 and 30 minutes, named for their pickers, with no Combined', () => {
        expect(MINUTE_HOLDS.map((hold) => [hold.days, hold.label])).toEqual([['5m', '5 minutes'], ['15m', '15 minutes'], ['30m', '30 minutes']]);
        expect(MINUTE_KEYS.map(holdLabel)).toEqual(['5 minutes', '15 minutes', '30 minutes']);
        expect(holdsFor(MINUTES)).toBe(MINUTE_HOLDS);
        expect(holdsFor(MINUTES_MODEL)).toBe(MINUTE_HOLDS);
    });

    it('are holds the pages know, which look ahead 5, 15 and 30 minutes, and no hold of days or months does', () => {
        expect(MINUTE_KEYS.every(isHold)).toBe(true);
        expect(MINUTE_KEYS.every(isMinuteHold)).toBe(true);
        expect(MINUTE_KEYS.map(minutesIn)).toEqual([5, 15, 30]);
        [1, 5, 20, 15, COMBINED, '1m', '3m', '12m', '5', '5M', '60m', null, undefined].forEach((hold) => {
            expect(isMinuteHold(hold)).toBe(false);
            expect(minutesIn(hold)).toBeNull();
        });
    });

    it('are kept by a name, as Combined and the month holds are, where the holds of days are numbers', () => {
        expect(NAMED_HOLDS).toEqual([COMBINED, '1m', '3m', '12m', '5m', '15m', '30m', '2w']);
    });

    it('are keyed by themselves, the 5-minute hold\'s scores in the plain columns and the others\' ending _15m and _30m', () => {
        expect(MINUTE_KEYS.map(holdKey)).toEqual(['5m', '15m', '30m']);
        expect(MINUTE_KEYS.map((hold) => columnOf('loss', hold))).toEqual(['loss', 'loss_15m', 'loss_30m']);
    });

    it('are named in a line of text, after a score\'s name, and as a result', () => {
        expect(MINUTE_KEYS.map(holdName)).toEqual(['5-minute hold', '15-minute hold', '30-minute hold']);
        expect(MINUTE_KEYS.map(resultName)).toEqual(['5-minute result', '15-minute result', '30-minute result']);
        expect(MINUTE_KEYS.map(onThe)).toEqual([' on the 5-minute hold', ' on the 15-minute hold', ' on the 30-minute hold']);
        expect(MINUTE_KEYS.map((hold) => namedHold(hold))).toEqual([', 5-minute hold', ', 15-minute hold', ', 30-minute hold']);
    });

    it('leave the 5-minute hold unnamed in /model\'s list, as the 1-day hold is: its scores are the listing\'s own', () => {
        expect(MINUTE_KEYS.map((hold) => namedHold(hold, true))).toEqual(['', ', 15-minute hold', ', 30-minute hold']);
    });

    it('are the holds the listing gives tables-minutes, its list\'s, and those its track record has columns for', () => {
        expect(listedHolds(MINUTES_MODEL)).toEqual(MINUTE_HOLDS);
        expect(holdsAmong([MINUTES_MODEL])).toEqual(MINUTE_HOLDS);
        expect(holdsAmong([MINUTES_MODEL, heldModelOf(), housingOf()]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED, '1m', '3m', '12m', '5m', '15m', '30m']);
        expect(holdsOf(minutesTrackOf())).toEqual(MINUTE_HOLDS);
        expect(holdsOf([{ day: '2026-11-12', score: { loss: 1.385, loss_15m: 1.387 } }]).map((hold) => hold.days)).toEqual(['5m', '15m']);
    });

    it('give its scores on each from the listing, and gray out only one with no day scored', () => {
        const waiting = { ...MINUTES_MODEL, holds: { ...MINUTES_MODEL.holds, '30m': { days: 0, score: null, baseline: null } } };
        const lossesOn = (hold) => {
            const on = scoresOn(MINUTES_MODEL, hold);

            return [on.hold, on.days, on.score.loss, on.baseline.loss];
        };

        expect(MINUTE_KEYS.map(lossesOn)).toEqual([['5m', 17, 1.3854, 1.3861], ['15m', 17, 1.3876, 1.3863], ['30m', 17, 1.3904, 1.3872]]);
        expect(emptyHolds(MINUTES_MODEL, undefined, MINUTE_HOLDS)).toEqual([]);
        expect(emptyHolds(waiting, minutesTrackOf(), MINUTE_HOLDS)).toEqual(['30m']);
    });

    it('read the longer holds from the track record where the listing gives none, and the 5-minute hold as the listing\'s own', () => {
        const bare = { ...MINUTES_MODEL, holds: undefined };
        const rows = minutesTrackOf();
        const on = scoresAt(bare, '30m', rows);

        expect(scoresAt(bare, '5m', undefined)).toEqual(scoresOn(bare));
        expect([on.hold, on.days, on.score.loss, on.baseline.loss]).toEqual(['30m', 17, rows[16].average.loss_30m, rows[16].baseline_average.loss_30m]);
        expect(scoresAt(bare, '30m', undefined)).toEqual({ score: null, baseline: null, days: 0, hold: '30m', pending: true });
        expect(emptyHolds(bare, undefined, MINUTE_HOLDS)).toEqual(['15m', '30m']);
        expect(emptyHolds(bare, rows, MINUTE_HOLDS)).toEqual([]);
    });

    it('have every score of the task\'s, the top 10\'s among them', () => {
        MINUTE_KEYS.forEach((hold) => {
            expect(heldOut(MINUTES, hold)).toEqual([]);
            expect(scoreOnHold('top10_gain', hold)).toBe('top10_gain');
        });
    });
});

describe('the results of 5-minute moves, all in once the day\'s minutes are (#361)', () => {
    it('come in together, the day they were predicted', () => {
        MINUTE_KEYS.forEach((hold) => {
            expect(resultDays(MINUTES, hold)).toBe(0);
            expect(comesIn(MINUTES, hold)).toBe('once the day’s minutes are in');
            expect(comesIn(MINUTES, hold, 'the')).toBe('once the day’s minutes are in');
            expect(comesInLine(MINUTES, hold)).toBe('Comes in once the day’s minutes are in');
            expect(resultLag(MINUTES, hold)).toBe('once the day’s minutes are in');
        });
    });

    it('are waited for on the hold picked, by its name', () => {
        expect(MINUTE_KEYS.map((hold) => noResultsYet(MINUTES, hold))).toEqual([
            'No 5-minute results yet: each one comes in once the day’s minutes are in.',
            'No 15-minute results yet: each one comes in once the day’s minutes are in.',
            'No 30-minute results yet: each one comes in once the day’s minutes are in.',
        ]);
    });

    it('were first in on the first day scored, and average over the days its track record has', () => {
        MINUTE_KEYS.forEach((hold) => {
            expect(firstResult(minutesTrackOf(), MINUTES, hold)).toEqual({ day: '2026-11-12', predicted: '2026-11-12' });
            expect(scoredSpan(minutesTrackOf(), hold, WINDOW)).toBe('Nov 12 to Dec 7');
            expect(firstResult(undefined, MINUTES, hold)).toBeNull();
        });
    });
});

describe('the lines the holds of 5-minute moves are said in (#361)', () => {
    it('say which minutes of the day each runs over, on its page and in /model\'s list alike', () => {
        const lines = [
            '5-minute hold: from each 5-minute mark to 5 minutes later, 9:35 AM to 3:55 PM.',
            '15-minute hold: from each 5-minute mark to 15 minutes later, 9:35 AM to 3:45 PM.',
            '30-minute hold: from each 5-minute mark to 30 minutes later, 9:35 AM to 3:30 PM.',
        ];

        expect(MINUTE_KEYS.map((hold) => holdLine(MINUTES, hold))).toEqual(lines);
        expect(MINUTE_KEYS.map((hold) => listLine(MINUTES, hold))).toEqual(lines);
    });

    it('say after the Hold picker\'s name how far ahead each prediction looks, with no Combined, and why a hold is grayed out only while one is', () => {
        expect(holdNote(MINUTES)).toBe('How far ahead each prediction looks.');
        expect(holdNote(MINUTES, true)).toBe('How far ahead each prediction looks. A hold is grayed out until its first results come in.');
    });

    it('say under its track record\'s title that each day is scored once its minutes are in', () => {
        MINUTE_KEYS.forEach((hold) => {
            expect(trackLine(MINUTES, hold)).toBe('The actual predictions the site published each day, scored once that day’s minutes are in.');
        });
    });

    it('say its live version predicts 5, 15 and 30 minutes, as the listing gives them', () => {
        const { holds } = MINUTES_MODEL;

        expect(predictsLine(MINUTES_MODEL, '2026-12-08')).toBe('5, 15 and 30 minutes');
        expect(predictsLine({ ...MINUTES_MODEL, holds: { '5m': holds['5m'], '15m': holds['15m'] } }, '2026-12-08')).toBe('5 and 15 minutes');
        expect(predictsLine({ ...MINUTES_MODEL, holds: { '5m': holds['5m'] } }, '2026-12-08')).toBe('5 minutes');
        expect(predictsLine({ ...MINUTES_MODEL, holds: undefined }, '2026-12-08')).toBe('');
    });

    it('count its scored days through New as every model of days does', () => {
        expect(statusLabel(MINUTES_MODEL)).toBe('New · day 17 of 20');
    });
});

describe('the scores of 5-minute moves (#361)', () => {
    it('add up two parts of loss, as its model doesn\'t predict the size of a move, on each hold', () => {
        const newest = minutesTrackOf().slice(-1)[0];

        expect(MINUTE_LOSS_PARTS).toEqual([{ key: 'up_log_loss', label: 'Up or down' }, { key: 'beats_log_loss', label: 'Beats the average stock' }]);
        expect(partsOf(MINUTES)).toBe(MINUTE_LOSS_PARTS);
        expect(partsOf(MOVES)).toBe(LOSS_PARTS);
        MINUTE_KEYS.forEach((hold) => {
            const parts = lossParts(newest, hold, MINUTES);

            expect(parts.map((part) => part.label)).toEqual(['Up or down', 'Beats the average stock']);
            expect(parts.reduce((sum, part) => sum + part.value, 0)).toBeCloseTo(newest.average[columnOf('loss', hold)], 10);
            expect(parts.reduce((sum, part) => sum + part.baseline, 0)).toBeCloseTo(newest.baseline_average[columnOf('loss', hold)], 10);
        });
        expect(lossParts(newest, null, MINUTES)).toEqual(lossParts(newest, '5m', MINUTES));
    });

    it('have a note on Loss that names the two, and notes on the top 10 that say when its picks are bought and sold, on every hold', () => {
        const picks = 'the 10 stocks the model is surest will go up at each 5-minute mark, bought at the ask then and sold at the bid when the hold ends. '
            + 'Higher is better, and the baseline is the average of everything it could have picked: what a random pick got.';

        [null, ...MINUTE_KEYS].forEach((hold) => {
            expect(noteOf('loss', MINUTES, hold)).toBe(
                'Loss adds two scores: up or down, and beating the average stock. Lower is better. A coin flip scores 0.693 on each. '
                + 'The baseline is what knowing nothing scored on the same days.',
            );
            expect(noteOf('top10_gain', MINUTES, hold)).toBe(`The average gain of its top 10: ${picks}`);
            expect(noteOf('top10_wins', MINUTES, hold)).toBe(`How many of its top 10 made money: ${picks}`);
        });
        ['auc_up', 'auc_beats', 'acc_up'].forEach((score) => expect(noteOf(score, MINUTES, '15m')).toBe(scoreOf(score).note));
    });
});

//
// the option pairs' task as a format 13 listing gives it (#365), its scores in
// the listing's order, and the stock task beside it
//
const OPTION_PAIRS = {
    id: 'option-pairs',
    name: 'Option pairs',
    description: 'Pairs of S&P 500 options, a call and a put on the same stock, picked to do better than the night’s other pairs: bought at the 9:40 AM '
        + 'ask on the next trading day and sold at the 3:40 PM bid 20 or 30 trading days later, scored once the sell day’s prices are in.',
    scores: ['loss', 'top10_right', 'top10_gain', 'top10_wins'],
};
const STOCKS = { id: 'next-day-move', scores: STOCK_SCORES };

//
// the type the listing gives each of the option pairs' three models (#365)
//
const PAIR_TYPES = { 'tables-pairs': 'formula', 'tables-pairs-trained': 'linear', 'tables-pairs-lstm': 'rnn' };

//
// one of the option pairs' models as the worker hands it from format 13 (#365):
// live since the night of Mon, Dec 14, 2026 -- the formula on its first version,
// a model that learns on its first weekly retrain -- with no result yet on either
// hold, and a check on each that can't say yet
//
function pairsOf(name = 'tables-pairs', overrides = {}) {
    const formula = PAIR_TYPES[name] === 'formula';

    return {
        name: name,
        task: 'option-pairs',
        type: PAIR_TYPES[name],
        description: formula
            ? 'Finds S&P 500 stocks whose options are priced for smaller moves than the stock usually makes, to buy a call and a put together'
            : 'tables-pairs, with each stock’s usual move adjusted, learned from about two years of daily prices',
        started: '2026-12-14',
        retired: null,
        scored_days: 0,
        average_days: 20,
        live: {
            since: '2026-12-14',
            kind: formula ? 'first' : 'weekly',
            days: formula ? null : { training: 500, first: '2024-12-02', last: '2026-12-11' },
            fine_tune: null,
        },
        attempts: { total: 1, went_live: 1 },
        score: null,
        baseline: null,
        down: null,
        behind: [20, 30].map((hold) => ({ days: 20, in_a_row: null, limit: 5, hold: hold })),
        holds: {
            '20d': { days: 0, score: null, baseline: null },
            '30d': { days: 0, score: null, baseline: null },
        },
        ...overrides,
    };
}

//
// a format 13 listing's models (#365): a stock model, an options model and the
// option pairs' three
//
function pairsListingOf() {
    return [heldModelOf(), modelOf({ name: 'pt-options', task: 'option-picks' })].concat(Object.keys(PAIR_TYPES).map((name) => pairsOf(name)));
}

//
// an option pairs model's track record (#365): a row for each of `count` trading
// nights from Mon, Dec 14, 2026, each written once its 20-day result is in -- the
// 20-day hold in the plain columns and again ending `_20d` -- and the 30-day
// hold's columns, ending `_30d`, empty on the newest `waiting` nights. `thirty`
// false gives a record with no 30-day columns at all
//
function pairsRecordOf(count = 15, { waiting = 10, thirty = true } = {}) {
    const twenty = { loss: 0.68, top10_right: 7.3, top10_gain: 0.127, top10_wins: 6.1 };

    return Array.from({ length: count }, (each, at) => {
        const score = { ...twenty };

        Object.keys(twenty).forEach((key) => {
            score[`${key}_20d`] = twenty[key];

            if (thirty) {
                score[`${key}_30d`] = at < count - waiting ? twenty[key] + 0.01 : null;
            }
        });

        return { day: tradingDaysAfter('2026-12-14', at), score: score };
    });
}

describe('the option pairs, a task of their own (#365)', () => {
    it('are told by the task\'s id, a task\'s or its model\'s, and no other task or model is', () => {
        expect(PAIRS).toBe('option-pairs');
        expect(inPairs(OPTION_PAIRS)).toBe(true);
        Object.keys(PAIR_TYPES).forEach((name) => expect(inPairs(pairsOf(name))).toBe(true));
        [STOCKS, OPTIONS_TASK, MINUTES, MINUTES_MODEL, HOUSING, housingOf(), heldModelOf(), pricesModelOf(), {}, null, undefined].forEach((source) => {
            expect(inPairs(source)).toBe(false);
        });
        expect([OPTION_PAIRS, pairsOf()].some((source) => inMonths(source) || inMinutes(source))).toBe(false);
    });

    it('trade no options, as they name no score only an options model has', () => {
        expect(tradesOptions(OPTION_PAIRS)).toBe(false);
        expect(tradesOptions(pairsOf())).toBe(false);
        expect(tradesOptions(OPTIONS_TASK)).toBe(true);
    });
});

describe('Top 10 right, the option pairs\' own score (#365)', () => {
    it('is how many of the 10 did better than the middle pair: a count, higher is better, compared across no tasks', () => {
        const right = scoreOf('top10_right');

        expect([right.key, right.label, right.lower, right.count]).toEqual(['top10_right', 'Top 10 right', false, true]);
        expect(right.across).toBeUndefined();
        expect(right.options).toBeUndefined();
        expect(isScore('top10_right')).toBe(true);
        expect(isScore('top10_right_30d')).toBe(false);
        expect(TRADE_SCORES.map((score) => score.key)).toEqual(['profit_auc', 'top10_gain', 'top10_wins', 'top10_right', 'call_gain', 'call_wins']);
    });

    it('prints as Top 10 wins does, a count to one place', () => {
        expect(formatScore(7.36, 'top10_right')).toBe('7.4');
        expect(formatScore(5, 'top10_right')).toBe('5.0');
        expect(formatGap(-2.14, 'top10_right')).toBe('2.1');
        expect(formatTick(7, 'top10_right')).toBe('7');
        expect(formatSignedTick(-0.5, 'top10_right')).toBe('−0.5');
    });

    it('is better the higher it is, beside a coin flip\'s 5, and level where the two print alike', () => {
        expect(betterBy(7.4, 5, 'top10_right')).toBeCloseTo(2.4, 10);
        expect(standing(betterBy(7.4, 5, 'top10_right'), 'top10_right')).toBe('better');
        expect(standing(betterBy(4.2, 5, 'top10_right'), 'top10_right')).toBe('worse');
        expect(standing(betterBy(5.01, 5, 'top10_right'), 'top10_right')).toBe('level');
    });
});

describe('the option pairs\' scores (#365)', () => {
    it('are offered Top 10 right first, then the top 10\'s gain and wins, and loss last, in whatever order the listing names them', () => {
        expect(PAIR_SCORES).toEqual(['top10_right', 'top10_gain', 'top10_wins', 'loss']);
        expect(scoresFor(OPTION_PAIRS)).toEqual(PAIR_SCORES);
        expect(scoresFor({ ...OPTION_PAIRS, scores: ['top10_wins', 'loss', 'top10_gain', 'top10_right'] })).toEqual(PAIR_SCORES);
        Object.keys(PAIR_TYPES).forEach((name) => expect(scoresBy(pairsOf(name), OPTION_PAIRS)).toEqual(PAIR_SCORES));
    });

    it('are only those the listing names, any other it names after them, and loss where it names none the pages know', () => {
        expect(scoresFor({ ...OPTION_PAIRS, scores: ['loss', 'top10_gain'] })).toEqual(['top10_gain', 'loss']);
        expect(scoresFor({ ...OPTION_PAIRS, scores: ['auc_up', 'loss', 'sharpe', 'top10_right'] })).toEqual(['top10_right', 'loss', 'auc_up']);
        expect(scoresFor({ ...OPTION_PAIRS, scores: ['sharpe'] })).toEqual(['loss']);
    });

    it('open the list and each pairs model\'s page on Top 10 right, until another is picked for the task', () => {
        expect(chosenScore({}, OPTION_PAIRS)).toBe('top10_right');
        expect(chosenScore(undefined, OPTION_PAIRS)).toBe('top10_right');
        expect(chosenScore({ 'next-day-move': 'loss' }, OPTION_PAIRS)).toBe('top10_right');
        expect(chosenScore({ 'option-pairs': 'auc_up' }, OPTION_PAIRS)).toBe('top10_right');
        Object.keys(PAIR_TYPES).forEach((name) => expect(chosenScore({}, OPTION_PAIRS, pairsOf(name))).toBe('top10_right'));
        expect(chosenScore({ 'option-pairs': 'loss' }, OPTION_PAIRS)).toBe('loss');
        expect(chosenScore({ 'option-pairs': 'top10_gain' }, OPTION_PAIRS, pairsOf('tables-pairs-lstm'))).toBe('top10_gain');
        expect(scoreKeeper(pairsOf())).toBe('option-pairs');
    });

    it('open on loss where the listing names no Top 10 right, as every other task does, or on the first it names', () => {
        expect(chosenScore({}, { ...OPTION_PAIRS, scores: ['top10_gain', 'loss'] })).toBe('loss');
        expect(chosenScore({}, { ...OPTION_PAIRS, scores: ['top10_wins', 'top10_gain'] })).toBe('top10_gain');
    });

    it('say what each measures of the 10 best pairs, the same on either hold, for the task or for one of its models', () => {
        const notes = {
            top10_right: 'How many of each night’s 10 best pairs did better than the middle one of its 100 pairs. Higher is better, and a coin flip gets 5.',
            top10_gain: 'The average gain of each night’s 10 best pairs, bought at the 9:40 AM ask and sold at the 3:40 PM bid on the sell day. '
                + 'Higher is better, and the baseline is what all 100 of the night’s pairs made.',
            top10_wins: 'How many of each night’s 10 best pairs made money. Higher is better, and the baseline is how many of any 10 of the night’s pairs did.',
            loss: 'How far off the chances were. Lower is better, and a coin flip scores 0.693.',
        };
        const trained = pairsOf('tables-pairs-trained');

        [null, 20, 30].forEach((hold) => {
            PAIR_SCORES.forEach((key) => {
                expect(noteOf(key, OPTION_PAIRS, hold)).toBe(notes[key]);
                expect(noteOf(key, trained, hold, trained)).toBe(notes[key]);
            });
        });
    });

    it('leave the stock and options models\' notes as they were, on every hold', () => {
        [null, 1, 5, 20].forEach((hold) => {
            ['top10_gain', 'top10_wins'].forEach((key) => {
                expect(noteOf(key, STOCKS, hold)).toBe(hold && hold !== 1 ? scoreOf(key).heldNote : scoreOf(key).note);
                expect(noteOf(key, OPTIONS_TASK, hold)).toBe(scoreOf(key).optionsNote);
            });
            expect(noteOf('loss', STOCKS, hold)).toBe(scoreOf('loss').note);
            expect(noteOf('loss', OPTIONS_TASK, hold)).toBe(scoreOf('loss').optionsNote);
        });
        expect(noteOf('loss', STOCKS, COMBINED)).toBe(scoreOf('loss').combinedNote);
        expect(noteOf('top10_gain', STOCKS, 20)).toMatch(/^The average gain of each night’s top 10: the 10 stocks the model is surest will go up, bought at the 9:40 AM ask on the next trading day/);
    });
});

describe('the option pairs\' holds, 20 and 30 days (#365)', () => {
    it('are 20 and 30 days, the 20 days a stock model\'s own, with no Combined', () => {
        expect(PAIR_HOLDS).toEqual([{ days: 20, label: '20 days' }, { days: 30, label: '30 days' }]);
        expect(PAIR_HOLDS[0]).toBe(HOLDS[2]);
        expect(holdsFor(OPTION_PAIRS)).toBe(PAIR_HOLDS);
        expect(holdsFor(pairsOf())).toBe(PAIR_HOLDS);
    });

    it('make 30 days a hold the pages know, named as the others are, its columns ending _30d', () => {
        expect(isHold(30)).toBe(true);
        expect(holdKey(30)).toBe('30d');
        expect(holdLabel(30)).toBe('30 days');
        expect(holdName(30)).toBe('30-day hold');
        expect(resultName(30)).toBe('30-day result');
        expect(onThe(30)).toBe(' on the 30-day hold');
        expect(namedHold(30, true)).toBe(', 30-day hold');
        expect(columnOf('top10_right', 30)).toBe('top10_right_30d');
        expect(columnOf('top10_right', 20)).toBe('top10_right_20d');
        expect(isMinuteHold(30)).toBe(false);
        expect(isMonthHold(30)).toBe(false);
        expect(NAMED_HOLDS).not.toContain(30);
        expect([10, 25, '30', '30d'].some(isHold)).toBe(false);
    });

    it('are a pairs model\'s from the listing, in their order, and its list\'s', () => {
        const models = Object.keys(PAIR_TYPES).map((name) => pairsOf(name));
        const listed = listedHolds(pairsOf());

        expect(listed).toEqual(PAIR_HOLDS);
        expect(listed.every((hold, at) => hold === PAIR_HOLDS[at])).toBe(true);
        expect(holdsAmong(models)).toEqual(PAIR_HOLDS);
        expect(holdsPredicted(pairsOf(), PAIR_HOLDS)).toBe(PAIR_HOLDS);
        expect(oneHold(pairsOf())).toBe(false);
    });

    it('gray out the 30-day hold until its first result, and never the 20-day hold a page opens on', () => {
        const scored = (days) => ({ days: days, score: { loss: 0.68, top10_right: 7.1 }, baseline: { loss: 0.69, top10_right: 5 } });
        const twenty = pairsOf('tables-pairs', { holds: { '20d': scored(3), '30d': { days: 0, score: null, baseline: null } } });
        const both = pairsOf('tables-pairs', { holds: { '20d': scored(13), '30d': scored(3) } });

        expect(emptyHolds(pairsOf(), undefined, PAIR_HOLDS)).toEqual([30]);
        expect(emptyHolds(twenty, undefined, PAIR_HOLDS)).toEqual([30]);
        expect(emptyHolds(both, undefined, PAIR_HOLDS)).toEqual([]);
    });

    it('are the holds a pairs model\'s track record has columns for, told by its 30-day columns, filled in or not yet', () => {
        expect(holdsOf(pairsRecordOf())).toEqual(PAIR_HOLDS);
        expect(holdsOf(pairsRecordOf(5, { waiting: 5 }))).toEqual(PAIR_HOLDS);
        expect(holdsOf(pairsRecordOf(5, { thirty: false })).map((hold) => hold.days)).toEqual([20]);
    });

    it('leave every other record\'s holds as they were', () => {
        expect(holdsOf(heldTrackOf()).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsOf(optionsTrackOf(3)).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsOf(trackOf(3))).toEqual([]);
        expect(holdsOf(minutesTrackOf()).map((hold) => hold.days)).toEqual(MINUTE_KEYS);
        expect(holdsOf(monthRowsOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
    });
});

describe('the lines the option pairs\' holds are said in (#365)', () => {
    it('say when the call and the put are bought and sold, under the pickers on the list and on a model\'s page alike', () => {
        expect(holdLine(OPTION_PAIRS, 20)).toBe('20-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.');
        expect(holdLine(OPTION_PAIRS, 30)).toBe('30-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 30 trading days later.');
        [20, 30].forEach((hold) => {
            expect(listLine(OPTION_PAIRS, hold)).toBe(holdLine(OPTION_PAIRS, hold));
            expect(holdLine(pairsOf(), hold)).toBe(holdLine(OPTION_PAIRS, hold));
        });
    });

    it('leave the stock and options models\' lines as they were', () => {
        expect(holdLine(STOCKS, 20)).toBe('20-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 20 trading days later. Each result comes in 21 trading days after its prediction, about a month.');
        expect(listLine(STOCKS, 20)).toBe('20-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 20 trading days later. Each result comes in 21 trading days after its prediction.');
        expect(listLine(OPTIONS_TASK, 20)).toBe('20-day hold: sold at the 3:40 PM bid 20 trading days after the buy day.');
    });

    it('note how long each pair is held, and why a hold is grayed out only while one is, with no Combined', () => {
        expect(holdNote(OPTION_PAIRS)).toBe('How long each pair is held before it’s sold.');
        expect(holdNote(OPTION_PAIRS, false)).toBe('How long each pair is held before it’s sold.');
        expect(holdNote(OPTION_PAIRS, true)).toBe('How long each pair is held before it’s sold. A hold is grayed out until its first results come in.');
        expect(holdNote(STOCKS)).toBe('How long each stock is held before it’s sold. Combined is the average of the three.');
        expect(holdNote(OPTIONS_TASK, true)).toBe('How long each option is held before it’s sold. A hold is grayed out until its first results come in.');
    });

    it('say each result comes in the trading day after its sell day: 21 and 31 trading days after its night', () => {
        expect(resultDays(OPTION_PAIRS, 20)).toBe(21);
        expect(resultDays(OPTION_PAIRS, 30)).toBe(31);
        expect(comesIn(OPTION_PAIRS, 30)).toBe('31 trading days after its prediction');
        expect(comesInLine(OPTION_PAIRS, 20)).toBe('Comes in 21 trading days after the prediction');
        expect(resultLag(OPTION_PAIRS, 30)).toBe('31 trading days later');
    });
});

describe('the option pairs\' loss, which has no parts (#365)', () => {
    it('adds up none, so their rows read on Loss as on any other score', () => {
        expect(partsOf(OPTION_PAIRS)).toEqual([]);
        expect(partsOf(pairsOf())).toEqual([]);
        expect(showsParts('loss', OPTION_PAIRS)).toBe(false);
        expect(showsParts('loss', pairsOf())).toBe(false);
        PAIR_SCORES.forEach((key) => expect(showsParts(key, OPTION_PAIRS)).toBe(false));
    });

    it('gives no parts off a pairs record\'s day, even one with columns named as a stock model\'s parts are', () => {
        const parts = { up_log_loss: 0.4, beats_log_loss: 0.2, move_pinball: 0.08 };
        const row = { day: '2027-01-14', average: { loss: 0.68, loss_20d: 0.68, ...parts }, baseline_average: { loss: 0.69, loss_20d: 0.69, ...parts } };

        expect(lossParts(row, 20, OPTION_PAIRS)).toEqual([]);
        expect(lossParts(row, null, OPTION_PAIRS)).toEqual([]);
        expect(lossParts(row, null, pairsOf(), pairsOf())).toEqual([]);
        expect(lossParts(row, null, STOCKS).map((part) => part.key)).toEqual(['up_log_loss', 'beats_log_loss', 'move_pinball']);
    });

    it('leaves every other task\'s parts, and its list showing them on Loss, as they were', () => {
        expect(partsOf(STOCKS)).toBe(LOSS_PARTS);
        expect(partsOf(OPTIONS_TASK)).toBe(OPTION_LOSS_PARTS);
        expect(partsOf(MINUTES)).toBe(MINUTE_LOSS_PARTS);
        [STOCKS, OPTIONS_TASK, MINUTES, HOUSING, null, undefined].forEach((task) => {
            expect(showsParts('loss', task)).toBe(true);
            expect(showsParts('top10_gain', task)).toBe(false);
        });
        expect(showsParts('loss')).toBe(true);
    });
});

describe('comparing a pairs model (#365)', () => {
    it('shares no score between the option pairs and any other task, and the top 10\'s two among pairs models', () => {
        expect(sharedScores([STOCKS, OPTION_PAIRS])).toEqual([]);
        expect(sharedScores([OPTION_PAIRS, STOCKS])).toEqual([]);
        expect(sharedScores([OPTION_PAIRS, OPTIONS_TASK])).toEqual([]);
        expect(sharedScores([STOCKS, OPTIONS_TASK, OPTION_PAIRS])).toEqual([]);
        expect(sharedScores([OPTION_PAIRS, undefined])).toEqual([]);
        expect(sharedScores([OPTION_PAIRS])).toEqual(['top10_gain', 'top10_wins']);
        expect(sharedScores([OPTION_PAIRS, OPTION_PAIRS])).toEqual(['top10_gain', 'top10_wins']);
    });

    it('leaves the stock and options tasks sharing the top 10\'s two, as they did', () => {
        expect(sharedScores([STOCKS, OPTIONS_TASK])).toEqual(['top10_gain', 'top10_wins']);
        expect(sharedScores([OPTIONS_TASK, STOCKS])).toEqual(['top10_gain', 'top10_wins']);
    });

    it('ticks a pairs model beside pairs models on any of their scores, and never beside another task\'s', () => {
        const tasks = [STOCKS, OPTIONS_TASK, OPTION_PAIRS];
        const formula = pairsOf();
        const trained = pairsOf('tables-pairs-trained');
        const stock = modelOf({ name: 'tables-gnn', task: 'next-day-move' });
        const options = modelOf({ name: 'pt-options', task: 'option-picks' });
        const other = 'Predicts something else, so it can’t be compared with the ticked models';

        PAIR_SCORES.forEach((score) => expect(compareBlocked(trained, [formula], score, tasks)).toBeNull());
        ['top10_gain', 'top10_wins'].forEach((score) => {
            expect(compareBlocked(trained, [stock], score, tasks)).toBe(other);
            expect(compareBlocked(stock, [formula], score, tasks)).toBe(other);
            expect(compareBlocked(options, [trained], score, tasks)).toBe(other);
            expect(compareBlocked(options, [stock], score, tasks)).toBeNull();
        });
    });
});

describe('the formula and the two models that learn (#365)', () => {
    it('tell the formula by the type the listing gives it', () => {
        expect(isFormula(pairsOf('tables-pairs'))).toBe(true);
        expect(isFormula(pairsOf('tables-pairs-trained'))).toBe(false);
        expect(isFormula(pairsOf('tables-pairs-lstm'))).toBe(false);
        [{ type: 'gnn' }, { type: 'Formula' }, {}, heldModelOf(), null, undefined].forEach((model) => expect(isFormula(model)).toBe(false));
    });

    it('set each model that learns beside the formula, and the formula beside none', () => {
        const models = pairsListingOf();
        const formula = models.find((model) => model.name === 'tables-pairs');

        expect(formulaOf(pairsOf('tables-pairs-trained'), models)).toBe(formula);
        expect(formulaOf(pairsOf('tables-pairs-lstm'), models)).toBe(formula);
        expect(formulaOf(formula, models)).toBeNull();
        expect(formulaOf(pairsOf('tables-pairs-trained'), models.filter((model) => model !== formula))).toBeNull();
        expect(formulaOf(pairsOf('tables-pairs-trained'), undefined)).toBeNull();
        expect(formulaOf(pairsOf('tables-pairs-trained'), [null, formula])).toBe(formula);
    });

    it('set no model of another task beside a formula, even one of its type', () => {
        const elsewhere = modelOf({ name: 'stock-formula', task: 'next-day-move', type: 'formula' });
        const models = pairsListingOf().concat([elsewhere]);

        expect(formulaOf(heldModelOf(), models)).toBeNull();
        expect(formulaOf(pricesModelOf(), models)).toBeNull();
        expect(formulaOf(null, models)).toBeNull();
        expect(formulaOf(pairsOf('tables-pairs-trained'), [elsewhere])).toBeNull();
    });

    it('make an attempt a week for each model that learns, and none a week for the formula, leaving every other model as it was', () => {
        expect(isWeekly(pairsOf('tables-pairs-trained'))).toBe(true);
        expect(isWeekly(pairsOf('tables-pairs-lstm'))).toBe(true);
        expect(isWeekly(pairsOf('tables-pairs'))).toBe(false);
        expect(isWeekly(PRICES)).toBe(true);
        WHOLE.concat([heldModelOf(), null]).forEach((model) => expect(isWeekly(model)).toBe(false));
    });
});

describe('the types of model, and what the pages call them (#368)', () => {
    const listing = format13ListingOf();
    const named = (name) => listing.models.find((model) => model.name === name);

    it('are the listing\'s types from format 13 on, in its order, and none before then, where it names none, or for no listing', () => {
        expect(typesOf(listing).map((type) => type.id)).toEqual(['gnn', 'rnn', 'linear', 'formula']);
        expect(typesOf({ ...listing, format_version: 14 })).toBe(listing.types);
        expect(typesOf({ ...listing, format_version: 12 })).toEqual([]);
        expect(typesOf({ ...listing, format_version: undefined })).toEqual([]);
        expect(typesOf({ ...listing, types: undefined })).toEqual([]);
        expect(typesOf({ ...listing, types: 'gnn' })).toEqual([]);
        expect(typesOf(null)).toEqual([]);
        expect(typesOf(undefined)).toEqual([]);
    });

    it('call a graph neural network GNN and a recurrent one RNN, and any other type by the listing\'s name', () => {
        expect(listing.types.map(typeName)).toEqual(['GNN', 'RNN', 'Linear regression', 'Formula']);
        expect(typeName({ id: 'gnn', name: 'Graph network' })).toBe('GNN');
        expect(typeName({ id: 'tree', name: 'Decision trees' })).toBe('Decision trees');
        expect(typeName({ id: 'constructor', name: 'Constructor' })).toBe('Constructor');
    });

    it('give each model the name of its type, for its badge', () => {
        expect(modelTypeName(named('tables-gnn'), listing)).toBe('GNN');
        expect(modelTypeName(named('tables-pairs-lstm'), listing)).toBe('RNN');
        expect(modelTypeName(named('tables-gnn-prices'), listing)).toBe('Linear regression');
        expect(modelTypeName(named('tables-pairs-trained'), listing)).toBe('Linear regression');
        expect(modelTypeName(named('tables-pairs'), listing)).toBe('Formula');
    });

    it('give none to a model with no type, or one the listing\'s types don\'t name, before format 13, or with no model or listing', () => {
        const gnn = named('tables-gnn');
        const { type, ...untyped } = gnn;

        expect(type).toBe('gnn');
        expect(modelTypeName(untyped, listing)).toBeNull();
        expect(modelTypeName({ ...gnn, type: 'transformer' }, listing)).toBeNull();
        expect(modelTypeName(gnn, { ...listing, format_version: 12 })).toBeNull();
        expect(modelTypeName(gnn, format12Of(listing))).toBeNull();
        expect(modelTypeName(gnn, null)).toBeNull();
        expect(modelTypeName(gnn, undefined)).toBeNull();
        expect(modelTypeName(null, listing)).toBeNull();
        expect(modelTypeName(undefined, listing)).toBeNull();
    });
});

describe('trading days, as the NYSE keeps them (#365)', () => {
    it('count past weekends and the market\'s holidays: Christmas, New Year\'s Day and Martin Luther King, Jr. Day', () => {
        expect(tradingDaysAfter('2026-12-18', 1)).toBe('2026-12-21');
        expect(tradingDaysAfter('2026-12-19', 1)).toBe('2026-12-21');
        expect(tradingDaysAfter('2026-12-24', 1)).toBe('2026-12-28');
        expect(tradingDaysAfter('2026-12-31', 1)).toBe('2027-01-04');
        expect(tradingDaysAfter('2027-01-15', 1)).toBe('2027-01-19');
    });

    it('count into 2028 on its own holidays: 21 trading days after Mon, Dec 20, 2027 is Thu, Jan 20, Martin Luther King, Jr. Day passed over (#376)', () => {
        expect(tradingDaysAfter('2027-12-20', 21)).toBe('2028-01-20');
    });

    it('give a pairs file\'s sell days: 20 and 30 trading days after a Mon, Dec 14 buy day', () => {
        expect(tradingDaysAfter('2026-12-14', 20)).toBe('2027-01-13');
        expect(tradingDaysAfter('2026-12-14', 30)).toBe('2027-01-28');
    });

    it('count the days the market opens, not the business days: Columbus Day and Veterans Day trade, and Good Friday doesn\'t', () => {
        expect(tradingDaysAfter('2026-10-09', 1)).toBe('2026-10-12');
        expect(nextBusinessDay('2026-10-09')).toBe('2026-10-13');
        expect(tradingDaysAfter('2026-11-10', 1)).toBe('2026-11-11');
        expect(nextBusinessDay('2026-11-10')).toBe('2026-11-12');
        expect(tradingDaysAfter('2027-03-25', 1)).toBe('2027-03-29');
        expect(nextBusinessDay('2027-03-25')).toBe('2027-03-26');
    });

    it('give the day itself for a count of none, or one that is no number, and nothing for no day', () => {
        expect(tradingDaysAfter('2026-12-14', 0)).toBe('2026-12-14');
        expect(tradingDaysAfter('2026-12-19', 0)).toBe('2026-12-19');
        expect(tradingDaysAfter('2026-12-14', -3)).toBe('2026-12-14');
        [undefined, null, NaN, Infinity, '21'].forEach((count) => expect(tradingDaysAfter('2026-12-14', count)).toBe('2026-12-14'));
        expect(tradingDaysAfter(null, 21)).toBe('');
        expect(tradingDaysAfter('', 21)).toBe('');
    });
});

describe('when a pairs model\'s first results come in (#365)', () => {
    it('are 21 trading days after the night it went live for the 20-day hold, and 31 for the 30-day hold, the holidays left out', () => {
        Object.keys(PAIR_TYPES).forEach((name) => {
            expect(firstResultDay(pairsOf(name), 20)).toBe('2027-01-14');
            expect(firstResultDay(pairsOf(name), 30)).toBe('2027-01-29');
        });
    });

    it('stay on the night the model went live after a weekly retrain takes over, as its first version\'s predictions are still the first scored', () => {
        const retrained = pairsOf('tables-pairs-trained', { live: { since: '2026-12-21', kind: 'weekly', days: null, fine_tune: null } });

        expect(retrained.started).toBe('2026-12-14');
        expect(firstResultDay(retrained, 20)).toBe('2027-01-14');
        expect(firstResultDay(retrained, 30)).toBe('2027-01-29');
        expect(firstResultDay({ ...retrained, started: null }, 20)).toBe('2027-01-22');
    });

    it('are the day until it comes, and no day once it has gone by', () => {
        const model = pairsOf();

        expect(firstResultDay(model, 20, '2026-12-13')).toBe('2027-01-14');
        expect(firstResultDay(model, 20, '2027-01-14')).toBe('2027-01-14');
        expect(firstResultDay(model, 20, '2027-01-15')).toBeNull();
        expect(firstResultDay(model, 30, '2027-01-15')).toBe('2027-01-29');
        expect(firstResultDay(model, 30, '2027-02-01')).toBeNull();
    });

    it('are no day on another hold, for a model with no night live, or for any other model', () => {
        [1, 5, COMBINED, '30m', '3m', null, undefined].forEach((hold) => expect(firstResultDay(pairsOf(), hold)).toBeNull());
        expect(firstResultDay(pairsOf('tables-pairs', { live: { since: null, kind: 'first', days: null, fine_tune: null } }), 20)).toBeNull();
        expect(firstResultDay(pairsOf('tables-pairs', { live: null }), 20)).toBeNull();
        [heldModelOf(), modelOf({ name: 'pt-options', task: 'option-picks' }), MINUTES_MODEL, housingOf(), pricesModelOf(), null, undefined].forEach((model) => {
            [20, 30].forEach((hold) => expect(firstResultDay(model, hold)).toBeNull());
        });
    });

    it('are said in a row\'s line, a track record\'s and a score card\'s, each with the day\'s weekday', () => {
        const model = pairsOf();
        const twenty = firstResultDay(model, 20, '2026-12-13');
        const thirty = firstResultDay(model, 30, '2026-12-13');

        expect(firstResultLine(twenty)).toBe('First result on Thu, Jan 14');
        expect(firstResultLine(thirty)).toBe('First result on Fri, Jan 29');
        expect(firstResultComes(30, thirty)).toBe('Its first 30-day result comes in on Fri, Jan 29.');
        expect(firstResultComes(20, twenty)).toBe('Its first 20-day result comes in on Thu, Jan 14.');
        expect(noResultsYet(OPTION_PAIRS, 20, twenty)).toBe('No 20-day results yet: the first comes in on Thu, Jan 14.');
        expect(noResultsYet(OPTION_PAIRS, 30, thirty)).toBe('No 30-day results yet: the first comes in on Fri, Jan 29.');
    });

    it('say no day where none is known, and a card when each result comes in, as before', () => {
        const late = firstResultDay(pairsOf(), 20, '2027-01-15');

        expect(firstResultLine(late)).toBe('');
        expect(firstResultComes(20, late)).toBe('');
        expect(firstResultLine('')).toBe('');
        expect(noResultsYet(OPTION_PAIRS, 20, late)).toBe('No 20-day results yet: each one comes in 21 trading days after its prediction.');
        expect(noResultsYet(OPTION_PAIRS, 30)).toBe('No 30-day results yet: each one comes in 31 trading days after its prediction.');
        expect(noResultsYet(null, null, '2027-01-14')).toBe('No results yet: the first comes in on Thu, Jan 14.');
        expect(noResultsYet(STOCKS, 5)).toBe('No 5-day results yet: each one comes in 6 trading days after its prediction.');
        expect(noResultsYet(STOCKS)).toBe('No results yet: each one comes in the next trading day.');
    });
});

describe('the places a model that trades no options was taken for a stock model (#365)', () => {
    it('say a pairs model predicts its two holds, with no stock model\'s retrain to wait for', () => {
        expect(predictsLine(pairsOf(), '2026-11-13')).toBe('20 and 30 days');
        expect(predictsLine(modelOf({ holds: { '20d': { days: 0 } } }), '2026-11-13')).toBe('20 days from the Nov 21 retrain');
    });

    it('say nothing under its checks of a hold switching on, whether or not it is taken for a stock model', () => {
        const note = 'A check says “not yet” until its hold has the scored days it needs. A hold that reaches its limit takes the version down.';

        expect(checksNote(pairsOf(), '2026-11-13', true)).toBe(note);
        expect(checksNote(pairsOf(), '2026-11-13', false)).toBe(note);
    });

    it('tell the day a hold\'s first result came in by the trading days, as a record has a night only once its 20-day result is in', () => {
        const rows = pairsRecordOf(4, { waiting: 4 });

        expect(rows.map((row) => row.day)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
        expect(firstResult(rows, OPTION_PAIRS, 20)).toEqual({ day: '2027-01-14', predicted: '2026-12-14' });
        expect(firstResult(rows, OPTION_PAIRS, 30)).toBeNull();
        expect(firstResult(pairsRecordOf(15, { waiting: 10 }), OPTION_PAIRS, 30)).toEqual({ day: '2027-01-29', predicted: '2026-12-14' });
        expect(firstResult(rows, STOCKS, 20)).toBeNull();
    });

    it('say in its When rows when a hold was first scored, and never a stock model\'s day due', () => {
        const rows = pairsRecordOf(4, { waiting: 4 });
        const scored = pairsOf('tables-pairs', {
            scored_days: 4,
            holds: { '20d': { days: 4, score: { loss: 0.68 }, baseline: { loss: 0.69 } }, '30d': { days: 0, score: null, baseline: null } },
        });

        expect(whenRows(OPTION_PAIRS, scored, rows, '2027-01-20')).toEqual([
            { key: '20d', name: '20 days', when: 'Comes in 21 trading days after the prediction', first: 'First scored Jan 14' },
            { key: '30d', name: '30 days', when: 'Comes in 31 trading days after the prediction', first: '' },
        ]);
        expect(whenRows(OPTION_PAIRS, pairsOf(), [], '2026-12-13').map((row) => row.first)).toEqual(['', '']);
        expect(whenRows(STOCKS, heldModelOf(), heldTrackOf(), '2026-12-13')[2].first).toBe('First scored Dec 24');
    });
});

describe('every other task, as before the option pairs (#365)', () => {
    it('is offered the holds it was, and none of 30 days', () => {
        expect(holdsFor(STOCKS).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(OPTIONS_TASK).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsFor(undefined).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(HOUSING)).toBe(MONTH_HOLDS);
        expect(holdsFor(MINUTES)).toBe(MINUTE_HOLDS);
        expect(listedHolds(heldModelOf()).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsAmong(heldListingOf().models).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(NAMED_HOLDS).toEqual([COMBINED, '1m', '3m', '12m', '5m', '15m', '30m', '2w']);
        expect([1, 5, 20, COMBINED].map(holdLabel)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
    });

    it('is offered and opens on the scores it was', () => {
        expect(scoresFor(STOCKS)).toEqual(STOCK_SCORES);
        expect(scoresFor(OPTIONS_TASK)).toEqual(['loss', 'profit_auc', 'top10_gain', 'top10_wins']);
        expect(chosenScore({}, STOCKS)).toBe('loss');
        expect(chosenScore({}, OPTIONS_TASK)).toBe('loss');
        expect(chosenScore({}, MOVES, pricesModelOf())).toBe('move_pinball');
    });
});

describe('a format 13 listing, as the worker hands it (#365)', () => {
    const listing = format13ListingOf();
    const older = format12Of(listing);
    const pairs = listing.models.filter((model) => inPairs(model));
    const others = listing.models.filter((model) => !inPairs(model));
    const taskOf = (model, tasks) => tasks.find((task) => task.id === model.task);

    it('lists the option pairs between Stock moves and Option picks, offered their own scores and holds', () => {
        const task = listing.tasks.find((each) => inPairs(each));

        expect(task).toEqual(PAIRS_TASK);
        expect(orderTasks(listing.tasks).map((each) => each.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'home-values']);
        expect(scoresFor(task)).toEqual(PAIR_SCORES);
        expect(chosenScore({}, task)).toBe('top10_right');
        expect(holdsFor(task)).toBe(PAIR_HOLDS);
        expect(pairs.map((model) => model.name).sort()).toEqual(['tables-pairs', 'tables-pairs-lstm', 'tables-pairs-trained']);
        pairs.forEach((model) => expect(listedHolds(model)).toEqual(PAIR_HOLDS));
        expect(holdsAmong(pairs)).toEqual(PAIR_HOLDS);
    });

    it('sets the two that learn beside the formula, each making an attempt a week', () => {
        const formula = pairs.find((model) => isFormula(model));

        expect(formula.name).toBe('tables-pairs');
        expect(isWeekly(formula)).toBe(false);
        pairs.filter((model) => model !== formula).forEach((model) => {
            expect(formulaOf(model, listing.models)).toBe(formula);
            expect(isWeekly(model)).toBe(true);
        });
        others.forEach((model) => expect(formulaOf(model, listing.models)).toBeNull());
    });

    it('gives a model live since Dec 14 and with no result yet the days its first results come in', () => {
        const fresh = pairsModelOf('tables-pairs', 'none');

        expect(firstResultDay(fresh, 20)).toBe('2027-01-14');
        expect(firstResultDay(fresh, 30)).toBe('2027-01-29');
        expect(emptyHolds(fresh, undefined, PAIR_HOLDS)).toEqual([30]);
        expect(emptyHolds(pairsModelOf('tables-pairs', 'both'), undefined, PAIR_HOLDS)).toEqual([]);
    });

    it('reads the holds off a pairs track record\'s columns, the 30-day hold\'s newest nights still on their way', () => {
        const rows = pairsTrackOf();

        expect(holdsOf(rows)).toEqual(PAIR_HOLDS);
        expect(daysWaiting(rows, 'top10_right', 20)).toEqual([]);
        expect(daysWaiting(rows, 'top10_right', 30).length).toBeGreaterThan(0);
    });

    it('leaves every other model as a format 12 listing gives it: its holds, scores, notes and lines', () => {
        expect(others.map((model) => model.name)).toEqual(older.models.map((model) => model.name));
        others.forEach((model, at) => {
            const was = older.models[at];
            const task = taskOf(model, listing.tasks);
            const before = taskOf(was, older.tasks);

            expect(listedHolds(model)).toEqual(listedHolds(was));
            expect(scoresBy(model, task)).toEqual(scoresBy(was, before));
            expect(chosenScore({}, task, model)).toBe(chosenScore({}, before, was));
            expect(isWeekly(model)).toBe(isWeekly(was));
            expect(partsOf(task)).toBe(partsOf(before));
            expect(holdNote(task, true)).toBe(holdNote(before, true));
            listedHolds(model).forEach((hold) => {
                expect(holdLine(task, hold.days)).toBe(holdLine(before, hold.days));
                expect(listLine(task, hold.days)).toBe(listLine(before, hold.days));
                scoresBy(model, task).forEach((key) => expect(noteOf(key, task, hold.days, model)).toBe(noteOf(key, before, hold.days, was)));
            });
        });
        expect(holdsAmong(others)).toEqual(holdsAmong(older.models));
    });

    it('compares the option pairs with no other task, and the other tasks as before', () => {
        const stocks = listing.tasks.find((task) => task.id === 'next-day-move');
        const options = listing.tasks.find((task) => task.id === 'option-picks');
        const task = listing.tasks.find((each) => inPairs(each));

        expect(sharedScores([stocks, options])).toEqual(['top10_gain', 'top10_wins']);
        expect(sharedScores([stocks, task])).toEqual([]);
        expect(sharedScores([task, options])).toEqual([]);
        expect(sharedScores([task])).toEqual(['top10_gain', 'top10_wins']);
    });
});

//
// Weather alerts, the task of a model that counts weeks (#370), as a format 14
// listing gives it, its description shortened
//
const WEATHER = { id: 'weather-alerts', name: 'Weather alerts', description: 'Each contiguous state’s alerts in the week that starts the Monday after each run.', scores: ['loss'] };

//
// linear-flood-alerts as the worker hands it from format 14 (#370): 4 scored
// weeks, its scores on its one hold, '2w', in its `holds` as the listing gives
// them, its second version live, a weekly retrain, never taken down -- and no
// `average_days`, which the listing gives no weather model, and no `noaa`, which
// the api doesn't serve yet
//
function weatherOf(overrides = {}) {
    return modelOf({
        name: 'linear-flood-alerts',
        task: 'weather-alerts',
        type: 'linear',
        category: 'weather',
        started: '2026-11-09',
        scored_days: 4,
        live: { since: '2026-11-30', kind: 'weekly', days: { training: 550, stopping: 13, first: '2016-01-04', last: '2026-10-12' }, fine_tune: null },
        attempts: { total: 6, went_live: 2 },
        score: { loss: 0.912 },
        baseline: { loss: 1.016 },
        holds: { '2w': { days: 4, score: { loss: 0.912 }, baseline: { loss: 1.016 } } },
        down: null,
        behind: [],
        ...overrides,
    });
}

//
// its summary as the worker hands it (#370), the averages of its 4 scored weeks:
// the model's loss and alerts, the baseline's -- the better of the two simple
// guesses each week -- and each guess's, with NOAA's only where `averages` gives
// it, as format 15 does
//
function weatherSummary(averages = {}, overrides = {}) {
    return {
        status: 'new',
        average_days: 13,
        averages: {
            days: 4,
            model: { loss: 0.912, alerts: 280.25 },
            baseline: { loss: 1.016 },
            usual: { loss: 1.016 },
            last_week: { loss: 1.145 },
            noaa: null,
            ...averages,
        },
        trend: [],
        ...overrides,
    };
}

//
// its track record by week as the worker hands it (#370): `day` and `week` the
// Monday each scored week starts, its loss in the plain columns, the alerts the
// 48 states had that week, and each simple guess's loss beside the baseline's,
// the better of the two
//
const WEEKS_SCORED = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'];

function weekRowsOf() {
    return WEEKS_SCORED.map((week, at) => ({
        day: week,
        week: week,
        version: at < 3 ? '20261109_linear-flood-alerts' : '20261130_linear-flood-alerts',
        alerts: [312, 268, 290, 251][at],
        score: { loss: [0.981, 0.874, 0.937, 0.856][at] },
        baseline: { loss: [1.052, 0.988, 1.031, 0.993][at] },
        usual: { loss: [1.052, 0.988, 1.031, 0.993][at] },
        last_week: { loss: [1.204, 1.087, 1.162, 1.127][at] },
        noaa: null,
    }));
}

//
// its history as the worker hands it (#370): a row for each Monday night it ran,
// `day`, with the newest finished week its attempt learned from, `week`, the one
// that ended the Sunday before -- not the week it predicts, which starts two
// weeks after that, the Monday after the night
//
function weekNightsOf(days = ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14']) {
    return days.map((day) => ({ day: day, week: weeksAfter(day, -1), kind: 'weekly' }));
}

describe('a weather model, which counts weeks (#370)', () => {
    it('is known by its task\'s id, a task\'s or its model\'s, and a task naming loss alone is not one', () => {
        expect(WEATHER_ALERTS).toBe('weather-alerts');
        expect(inWeeks(WEATHER)).toBe(true);
        expect(inWeeks(weatherOf())).toBe(true);
        expect(inMonths(WEATHER)).toBe(false);
        expect(inMonths(weatherOf())).toBe(false);
        [HOUSING, housingOf(), TASKS[0], OPTIONS_TASK, PAIRS_TASK, modelOf(), { id: 'x', scores: ['loss'] }, null, undefined].forEach((source) => {
            expect(inWeeks(source)).toBe(false);
        });
    });

    it('counts in its task\'s period, from one table: weeks, months for Home values, and days for every other task', () => {
        expect(periodOf(WEATHER)).toBe('week');
        expect(periodOf(weatherOf())).toBe('week');
        expect(periodOf(HOUSING)).toBe('month');
        expect(periodOf(housingOf())).toBe('month');
        [TASKS[0], OPTIONS_TASK, PAIRS_TASK, { id: MINUTE_MOVES }, modelOf(), { id: 'x', scores: ['loss'] }, null, undefined].forEach((source) => {
            expect(periodOf(source)).toBe('day');
        });
    });

    it('reads a task by its id and a model by its task, and no id that every object has', () => {
        expect(periodOf({ id: 'x', task: 'weather-alerts' })).toBe('week');
        expect(periodOf({ id: 'home-values', task: 'weather-alerts' })).toBe('month');
        ['constructor', 'toString', '__proto__', 'hasOwnProperty'].forEach((id) => {
            expect(periodOf({ id: id })).toBe('day');
            expect(periodOf({ task: id })).toBe('day');
        });
        expect(periodOf({ id: 7 })).toBe('day');
        expect(periodOf('weather-alerts')).toBe('day');
    });

    it('averages the weeks it has of its own, `average_days`, as its summary gives it, and draws its trend line over 52', () => {
        expect(averageDays(weatherOf({ average_days: 13 }))).toBe(13);
        expect(averageDays(weatherOf({ average_days: 26 }))).toBe(26);
        expect(averageDays(weatherOf({ average_days: 1 }))).toBe(1);
        expect(TREND_WEEKS).toBe(52);
    });

    it('averages no number of weeks without its own, never the listing\'s 20 days, and neither does its task', () => {
        expect(weatherOf().average_days).toBeUndefined();
        expect(averageDays(weatherOf())).toBeNull();
        [0, -13, 1.5, '13', NaN, Infinity, null, undefined].forEach((days) => {
            expect(averageDays(weatherOf({ average_days: days }))).toBeNull();
        });
        expect(averageDays(WEATHER)).toBeNull();
        expect(averageDays(WEATHER_TASK)).toBeNull();
        expect(averageDays(modelOf())).toBe(WINDOW);
        expect(averageDays(modelOf({ average_days: 0 }))).toBe(WINDOW);
        expect(averageDays(housingOf({ average_days: undefined }))).toBe(MONTHS);
    });

    it('is New, and no more than that, while it has no number of weeks to average, as while its summary is on its way', () => {
        [0, 1, 4, 13, 20, 52].forEach((weeks) => {
            const model = weatherOf({ scored_days: weeks });

            expect(statusOf(model)).toBe('new');
            expect(statusLabel(model)).toBe('New');
        });
        expect(statusLabel(weatherOf())).not.toMatch(/of 20/);
        expect(statusLabel(weatherOf({ average_days: 0 }))).toBe('New');
    });

    it('is New week by week once it has its number of weeks, and Live from then', () => {
        const shown = (overrides = {}) => weatherOf({ average_days: 13, ...overrides });

        expect(statusOf(shown())).toBe('new');
        expect(statusLabel(shown())).toBe('New · week 4 of 13');
        expect(statusLabel(shown({ scored_days: 0 }))).toBe('New');
        expect(statusLabel(shown({ scored_days: 1 }))).toBe('New · week 1 of 13');
        expect(statusLabel(shown({ scored_days: 12 }))).toBe('New · week 12 of 13');
        expect(statusLabel(shown({ scored_days: 13, average_days: 26 }))).toBe('New · week 13 of 26');
        expect(statusOf(shown({ scored_days: 13 }))).toBe('live');
        expect(statusLabel(shown({ scored_days: 13 }))).toBe('Live');
        expect(statusLabel(shown({ scored_days: 14 }))).toBe('Live');
    });

    it('is Retired once it stops being trained, and Behind baseline were it ever taken down, with or without its weeks', () => {
        [weatherOf(), weatherOf({ average_days: 13 })].forEach((model) => {
            expect(statusLabel({ ...model, retired: '2027-03-01' })).toBe('Retired');
            expect(statusOf({ ...model, down: { since: '2027-01-05', reason: 'worse', days: 1, in_a_row: 5 } })).toBe('down');
        });
    });

    it('has a note of its own on loss, on its task or the model, which says what its baseline is and names no NOAA', () => {
        expect(noteOf('loss', WEATHER)).toBe(WEATHER_LOSS_NOTE);
        expect(noteOf('loss', weatherOf())).toBe(WEATHER_LOSS_NOTE);
        expect(noteOf('loss', WEATHER, '2w', weatherOf())).toBe(WEATHER_LOSS_NOTE);
        expect(WEATHER_LOSS_NOTE).toBe('Loss is how far its predicted counts were from the real ones, over the 48 states. Lower is better. Its baseline is, each week, the usual count for that week of the year or last week’s count, whichever was closer.');
        expect(WEATHER_LOSS_NOTE).not.toMatch(/NOAA/);
        expect(noteOf('auc_up', WEATHER)).toBe(scoreOf('auc_up').note);
        expect(noteOf('loss', HOUSING)).toBe(HOME_LOSS_NOTE);
        expect(noteOf('loss', TASKS[0])).toBe(scoreOf('loss').note);
    });

    it('prints its loss to 3 places, and judges two losses level as they print', () => {
        expect(formatScore(0.912, 'loss', WEATHER)).toBe('0.912');
        expect(formatScore(0.9247, 'loss', weatherOf())).toBe('0.925');
        expect(formatScore(1.016, 'loss', WEATHER)).toBe('1.016');
        expect(formatGap(0.104, 'loss', WEATHER)).toBe('0.104');
        expect(formatGap(-0.233, 'loss', weatherOf())).toBe('0.233');
        expect(standing(betterBy(0.912, 1.016, 'loss'), 'loss', WEATHER)).toBe('better');
        expect(standing(betterBy(1.145, 0.912, 'loss'), 'loss', WEATHER)).toBe('worse');
        expect(standing(0.0004, 'loss', WEATHER)).toBe('level');
        expect(standing(0.0004, 'loss', HOUSING)).toBe('better');
    });

    it('is compared with no other model, its task named as the listing names it', () => {
        const model = weatherOf();
        const sentence = 'No other model predicts weather alerts, so there’s nothing to compare it with.';

        expect(compareBlocked(model, [], 'loss', [WEATHER])).toBe(sentence);
        expect(compareBlocked(model, [], 'loss', [])).toBe(sentence);
        expect(compareBlocked(model, [modelOf()], 'loss', [TASKS[0], WEATHER])).toBe(sentence);
        expect(compareBlocked(model, [model], 'loss', [WEATHER])).toBe(sentence);
        expect(compareBlocked(model, [], 'loss', [{ ...WEATHER, name: 'Storm warnings' }])).toBe('No other model predicts storm warnings, so there’s nothing to compare it with.');
        expect(compareBlocked(housingOf(), [], 'loss', [])).toBe('No other model predicts home values, so there’s nothing to compare it with.');
    });

    it('names what its live version trained on by month, as a home-values model\'s', () => {
        expect(trainedOn(weatherOf().live, true)).toBe('Jan 2016 – Oct 2026');
        expect(liveKind(weatherOf().live.kind)).toBe('weekly retrain');
    });
});

describe('orderTasks, with Weather alerts after Home values (#370)', () => {
    const [stocks, , options] = optionsListingOf().tasks;

    it('lists the tasks of days in the listing\'s order, then Home values, then Weather alerts', () => {
        const listed = [WEATHER, stocks, HOUSING, options];
        const ordered = orderTasks(listed);

        expect(ordered.map((task) => task.id)).toEqual([stocks.id, options.id, 'home-values', 'weather-alerts']);
        expect(ordered[3]).toBe(WEATHER);
        expect(listed.map((task) => task.id)).toEqual(['weather-alerts', stocks.id, 'home-values', options.id]);
        expect(orderTasks([WEATHER, HOUSING]).map((task) => task.id)).toEqual(['home-values', 'weather-alerts']);
        expect(orderTasks([WEATHER, stocks]).map((task) => task.id)).toEqual([stocks.id, 'weather-alerts']);
        expect(orderTasks([WEATHER])).toEqual([WEATHER]);
    });
});

describe('next week, the weather task\'s one hold (#370)', () => {
    it('is a hold the pages know, kept by its name, and no hold of days, months or minutes', () => {
        expect(WEEK_HOLDS).toEqual([{ days: '2w', label: 'Next week' }]);
        expect(isHold('2w')).toBe(true);
        expect(isWeekHold('2w')).toBe(true);
        expect(NAMED_HOLDS).toContain('2w');
        expect(isMonthHold('2w')).toBe(false);
        expect(isMinuteHold('2w')).toBe(false);
        expect(monthsIn('2w')).toBeNull();
        expect(minutesIn('2w')).toBeNull();
        [1, 2, 5, 7, 14, 20, 30, COMBINED, '1m', '5m', '2W', 'w', '14d', '1w', null, undefined].forEach((hold) => {
            expect(isWeekHold(hold)).toBe(false);
        });
        expect(isHold('1w')).toBe(false);
        expect(NAMED_HOLDS).not.toContain('1w');
    });

    it('is the one hold its task offers, or its model by its task, with no picker and so no note for one', () => {
        expect(holdsFor(WEATHER)).toBe(WEEK_HOLDS);
        expect(holdsFor(weatherOf())).toBe(WEEK_HOLDS);
        expect(holdNote(WEATHER)).toBeNull();
        expect(holdNote(WEATHER, true)).toBeNull();
        expect(holdsFor(HOUSING)).toBe(MONTH_HOLDS);
    });

    it('is keyed by itself, as the listing\'s `holds` key it, its scores the plain columns, and named as its label is, never as a number of days', () => {
        expect(holdKey('2w')).toBe('2w');
        expect(columnOf('loss', '2w')).toBe('loss');
        expect(columnOf('usual', '2w')).toBe('usual');
        expect(holdLabel('2w')).toBe('Next week');
        expect(holdName('2w')).toBe('next week');
        expect(namedHold('2w', true)).toBe('');
        expect(namedHold('2w')).toBe(', next week');
        expect(onThe('2w')).toBe(' on the next week');
        expect(resultName('2w')).toBe('weekly result');
        expect(heldOut(WEATHER, '2w')).toEqual([]);
        expect(scoreOnHold('loss', '2w')).toBe('loss');
    });

    it('gives a weather model its scores on it from the listing\'s `holds`, as any model\'s', () => {
        const model = weatherOf();
        const held = { score: { loss: 0.912 }, baseline: { loss: 1.016 }, days: 4, hold: '2w' };

        expect(listedHolds(model)).toEqual(WEEK_HOLDS);
        expect(holdsAmong([model])).toEqual(WEEK_HOLDS);
        expect(emptyHolds(model, undefined, WEEK_HOLDS)).toEqual([]);
        expect(scoresOn(model, '2w')).toEqual(held);
        expect(scoresAt(model, '2w', undefined)).toEqual(held);
        expect(scoresAt(model, '2w', null)).toEqual(held);
        expect(scoresAt(model, '2w', weekRowsOf())).toEqual(held);
        expect(hasScore(model, 'loss', '2w')).toBe(true);
        expect(hasScore(model, 'loss')).toBe(true);
    });

    it('reads its `holds` entry\'s scores, and not its plain ones, where the two differ', () => {
        const model = weatherOf({ holds: { '2w': { days: 3, score: { loss: 0.95 }, baseline: { loss: 1.02 } } } });

        expect(scoresOn(model, '2w')).toEqual({ score: { loss: 0.95 }, baseline: { loss: 1.02 }, days: 3, hold: '2w' });
        expect(scoresAt(model, '2w', weekRowsOf()).score).toEqual({ loss: 0.95 });
        expect(scoresOn(model).score).toEqual({ loss: 0.912 });
    });

    it('gives a weather model the listing gives no `holds` its plain scores on it, and never waits on its record', () => {
        const { holds, ...model } = weatherOf();
        const own = { score: model.score, baseline: model.baseline, days: 4, hold: null };

        expect(Object.keys(holds)).toEqual(['2w']);
        expect(listedHolds(model)).toEqual([]);
        expect(scoresOn(model, '2w')).toEqual(own);
        expect(scoresAt(model, '2w', undefined)).toEqual(own);
        expect(scoresAt(model, '2w', null)).toEqual(own);
        expect(scoresAt(model, '2w', weekRowsOf())).toEqual(own);
    });

    it('ranks weather models on it by their scores on it, as /model\'s list does', () => {
        const heldAt = (loss) => ({ '2w': { days: 4, score: { loss: loss }, baseline: { loss: 1.016 } } });
        const ahead = weatherOf({ name: 'b-alerts', holds: heldAt(0.9) });
        const behind = weatherOf({ name: 'a-alerts', holds: heldAt(1.1) });

        expect(sortModels([behind, ahead], 'score', 'loss', '2w', {}).map((model) => model.name)).toEqual(['b-alerts', 'a-alerts']);
        expect(sortModels([behind, ahead], 'score', 'loss', '2w').map((model) => model.name)).toEqual(['b-alerts', 'a-alerts']);
    });

    it('is said in one line on its page and on its list, for its task or no hold', () => {
        expect(WEEK_LINE).toBe('Made each Monday night, for the Monday-to-Sunday week that starts the following Monday, and scored once that week is over.');
        expect(holdLine(WEATHER, '2w')).toBe(WEEK_LINE);
        expect(listLine(WEATHER, '2w')).toBe(WEEK_LINE);
        expect(holdLine(WEATHER, null)).toBe(WEEK_LINE);
        expect(listLine(weatherOf(), undefined)).toBe(WEEK_LINE);
        expect(holdLine(TASKS[0], '2w')).toBe(WEEK_LINE);
        expect(listLine(TASKS[0], '2w')).toBe(WEEK_LINE);
    });

    it('has its results come in by week, 2 weeks after each prediction', () => {
        expect(resultDays(WEATHER, '2w')).toBe(2);
        expect(comesIn(WEATHER, '2w')).toBe('2 weeks after its prediction');
        expect(comesInLine(WEATHER, '2w')).toBe('Comes in 2 weeks after the prediction');
        expect(resultLag(WEATHER, '2w')).toBe('2 weeks after it’s made');
        expect(noResultsYet(WEATHER, '2w')).toBe('No weekly results yet: each one comes in 2 weeks after its prediction.');
        expect(trackLine(WEATHER, '2w')).toBe('Each Monday’s prediction, scored once its week is over, beside the baseline.');
        expect(trackLine(weatherOf(), null)).toBe(trackLine(WEATHER, '2w'));
    });

    it('reads its first result off a record by week, on the Monday night after its first week scored', () => {
        const rows = weekRowsOf();

        expect(firstResult(rows, WEATHER, '2w')).toEqual({ day: '2026-11-23', predicted: '2026-11-16' });
        expect(firstResult(rows.map((row) => ({ ...row, score: { loss: null } })), WEATHER, '2w')).toBeNull();
        expect(firstResult([], WEATHER, '2w')).toBeNull();
        expect(firstResult(undefined, WEATHER, '2w')).toBeNull();
        expect(daysWaiting(rows, 'loss', '2w')).toEqual([]);
        expect(scoredSpan(rows, '2w', 13)).toBe('Nov 16 to Dec 7');
    });

    it('offers no hold off a record by week, so a weather model\'s page draws no Hold picker', () => {
        expect(holdsOf(weekRowsOf())).toEqual([]);
    });

    it('is never said to be the week after next, which each prediction is not of', () => {
        [
            WEEK_LINE,
            WEEK_NOTE,
            NOAA_NOTE,
            WEATHER_LOSS_NOTE,
            WEEK_BASELINE,
            holdLabel('2w'),
            holdName('2w'),
            namedHold('2w'),
            onThe('2w'),
            comesIn(WEATHER, '2w'),
            comesInLine(WEATHER, '2w'),
            resultLag(WEATHER, '2w'),
            noResultsYet(WEATHER, '2w'),
            holdLine(WEATHER, '2w'),
            listLine(WEATHER, '2w'),
            trackLine(WEATHER, '2w'),
        ].forEach((text) => {
            expect(text).not.toMatch(/after next/i);
        });
    });
});

describe('weeks, Monday to Sunday (#370)', () => {
    it('steps a week\'s Monday on or back by whole weeks, across a year\'s end and a change of the clocks', () => {
        expect(weeksAfter('2026-11-16', 2)).toBe('2026-11-30');
        expect(weeksAfter('2026-11-16', -2)).toBe('2026-11-02');
        expect(weeksAfter('2026-12-28', 1)).toBe('2027-01-04');
        expect(weeksAfter('2027-01-04', -1)).toBe('2026-12-28');
        expect(weeksAfter('2026-10-26', 1)).toBe('2026-11-02');
        expect(weeksAfter('2026-11-16', 0)).toBe('2026-11-16');
        expect(weeksAfter('2026-11-16', NaN)).toBe('2026-11-16');
        expect(weeksAfter('2026-11-16', undefined)).toBe('2026-11-16');
        expect(weeksAfter('', 1)).toBe('');
        expect(weeksAfter(null, 1)).toBe('');
    });

    it('gives the Monday night a week\'s prediction was made, 7 days before it, and the Monday night it\'s scored, 7 days after', () => {
        expect(weekMade('2026-11-16')).toBe('2026-11-09');
        expect(weekMade('2026-12-21')).toBe('2026-12-14');
        expect(weekMade('2026-12-28')).toBe('2026-12-21');
        expect(weekMade('2027-01-04')).toBe('2026-12-28');
        expect(weekScored('2026-11-16')).toBe('2026-11-23');
        expect(weekScored('2026-12-21')).toBe('2026-12-28');
        expect(weekScored('2026-12-28')).toBe('2027-01-04');
        [null, undefined, ''].forEach((week) => {
            expect(weekMade(week)).toBe('');
            expect(weekScored(week)).toBe('');
            expect(weekEnd(week)).toBe('');
            expect(weekSpan(week)).toBe('');
        });
    });

    it('scores each prediction 14 days after the Monday night it was made, as many weeks as its results take', () => {
        //
        // the issue's example (#370): the run of Monday night, Dec 21, early on
        // Tuesday, Dec 22, reads the alerts through Sunday, Dec 20 and predicts Dec
        // 28 – Jan 3, which the run of Monday night, Jan 4 scores
        //
        const night = '2026-12-21';
        const week = weeksAfter(night, 1);

        expect(week).toBe('2026-12-28');
        expect(weekSpan(week)).toBe('Dec 28 – Jan 3');
        expect(weekMade(week)).toBe(night);
        expect(weekScored(week)).toBe('2027-01-04');
        expect(weeksAfter(night, resultDays(WEATHER, '2w'))).toBe(weekScored(week));
    });

    it('ends each week on its Sunday, and names it from Monday to Sunday, across a year\'s end too', () => {
        expect(weekEnd('2026-11-16')).toBe('2026-11-22');
        expect(weekEnd('2026-12-28')).toBe('2027-01-03');
        expect(weekSpan('2026-11-16')).toBe('Nov 16 – Nov 22');
        expect(weekSpan('2026-12-07')).toBe('Dec 7 – Dec 13');
        expect(weekSpan('2026-12-28')).toBe('Dec 28 – Jan 3');
    });

    it('names a run of weeks from the first one\'s Monday to the last one\'s Sunday', () => {
        expect(weeksSpan('2026-11-16', '2026-12-07')).toBe('Nov 16 – Dec 13');
        expect(weeksSpan('2026-11-16', '2026-11-16')).toBe(weekSpan('2026-11-16'));
        expect(weeksSpan('2026-12-21', '2026-12-28')).toBe('Dec 21 – Jan 3');
        expect(weeksSpan(null, '2026-12-07')).toBe('');
        expect(weeksSpan('2026-11-16', undefined)).toBe('');
        expect(weeksSpan('', '')).toBe('');
    });
});

describe('the week each night of a weather model\'s history predicts (#370)', () => {
    it('is two weeks after the newest finished week the night learned from, its `week`, as the issue\'s example has it', () => {
        //
        // the run early on Tuesday, Dec 22, named for the Monday, Dec 21: it
        // learned through the week of Dec 14 and predicts the week of Dec 28
        //
        const night = { day: '2026-12-21', week: '2026-12-14', kind: 'weekly' };

        expect(predictedWeek(night)).toBe('2026-12-28');
        expect(weekSpan(predictedWeek(night))).toBe('Dec 28 – Jan 3');
        expect(weekScored(predictedWeek(night))).toBe('2027-01-04');
    });

    it('is the week the first run predicted, on Saturday, Dec 19: the week of Dec 21, from its `week` of Dec 7', () => {
        const night = { day: '2026-12-19', week: '2026-12-07', kind: 'weekly' };

        expect(predictedWeek(night)).toBe('2026-12-21');
        expect(predictedWeek(night)).not.toBe(weeksAfter(night.day, 1));
    });

    it('is the Monday after each Monday night, 7 days on, from its `week` and never its `day`', () => {
        const history = weekNightsOf();

        expect(history.map((row) => row.week)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']);
        expect(history.map(predictedWeek)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']);
        expect(predictedWeek({ day: '2026-12-14' })).toBeNull();
    });

    it('runs across a year\'s end', () => {
        expect(predictedWeek({ day: '2026-12-28', week: '2026-12-21' })).toBe('2027-01-04');
        expect(predictedWeek({ day: '2027-01-04', week: '2026-12-28' })).toBe('2027-01-11');
    });

    it('is none for no row, or one whose `week` is no day', () => {
        [null, undefined, {}, [], 'history'].forEach((row) => {
            expect(predictedWeek(row)).toBeNull();
        });
        [null, undefined, '', 'soon', 20261214, '2026-12-14T00:00:00Z', '2026-12-1', '2026-13-45', '2026-02-30', ['2026-12-14']].forEach((week) => {
            expect(predictedWeek({ day: '2026-12-21', week: week })).toBeNull();
        });
        expect(predictedWeek({ week: '2028-02-28' })).toBe('2028-03-13');
        expect(predictedWeek({ week: '2028-02-29' })).toBe('2028-03-14');
    });
});

describe('the night each of a weather model\'s predictions was made on (#370)', () => {
    it('is the night of its history whose attempt predicted the week, as the track record and the picks name it', () => {
        const history = weekNightsOf();

        expect(madeDay('2026-11-16', history)).toBe('2026-11-09');
        expect(madeDay('2026-12-07', history)).toBe('2026-11-30');
        expect(madeDay('2026-12-21', history)).toBe('2026-12-14');
        expect(history.map((row) => madeDay(predictedWeek(row), history))).toEqual(history.map((row) => row.day));
    });

    it('is the issue\'s example: Monday night, Dec 21 for the week of Dec 28, and never the night whose `week` it is', () => {
        const history = [{ day: '2026-12-21', week: '2026-12-14', kind: 'weekly' }];

        expect(madeDay('2026-12-28', history)).toBe('2026-12-21');
        expect(nightWords(madeDay('2026-12-28', history))).toBe('Monday night, Dec 21');
        expect(madeDay('2026-12-14', history)).toBe(weekMade('2026-12-14'));
        expect(madeDay('2026-12-14', history)).toBe('2026-12-07');
    });

    it('is the first run\'s, on a Saturday, for the week it predicted, where weekMade would say the Monday before', () => {
        const history = [{ day: '2026-12-19', week: '2026-12-07', kind: 'weekly' }];

        expect(madeDay('2026-12-21', history)).toBe('2026-12-19');
        expect(nightWords(madeDay('2026-12-21', history))).toBe('Saturday night, Dec 19');
        expect(weekMade('2026-12-21')).toBe('2026-12-14');
        expect(madeDay('2026-12-21', [])).toBe('2026-12-14');
        expect(nightWords(madeDay('2026-12-21', []))).toBe('Monday night, Dec 14');
    });

    it('is the night the live version went live where the history has no night for the week and that night falls in the week before it: the first run\'s Friday, not the Monday before', () => {
        [undefined, null, []].forEach((history) => {
            expect(madeDay('2026-12-21', history, '2026-12-18')).toBe('2026-12-18');
        });
        expect(nightWords(madeDay('2026-12-21', null, '2026-12-18'))).toBe('Friday night, Dec 18');

        //
        // each week after the first was made on the Monday night before it,
        // the night a later version went live among them
        //
        expect(madeDay('2026-12-28', null, '2026-12-18')).toBe('2026-12-21');
        expect(madeDay('2027-01-04', null, '2026-12-28')).toBe('2026-12-28');

        //
        // a version that went live once the week had started says nothing of
        // when the week was made: the Monday night before it
        //
        expect(madeDay('2026-12-21', null, '2026-12-28')).toBe('2026-12-14');
        expect(madeDay('2026-12-21', null, '2026-12-21')).toBe('2026-12-14');

        //
        // the history's night wherever it has one, and the Monday before where
        // the live night is none, or no day
        //
        expect(madeDay('2026-12-21', [{ day: '2026-12-18', week: '2026-12-07' }], '2026-12-28')).toBe('2026-12-18');
        [null, '', 'Dec 18', '2026-13-40'].forEach((since) => {
            expect(madeDay('2026-12-21', null, since)).toBe('2026-12-14');
        });
        expect(madeDay('no day', null, '2026-12-18')).toBe('');
    });

    it('is the first run\'s, and then each Monday night\'s, as the history has them from Dec 19', () => {
        const history = [
            { day: '2026-12-19', week: '2026-12-07', kind: 'weekly' },
            { day: '2026-12-21', week: '2026-12-14', kind: 'weekly' },
            { day: '2026-12-28', week: '2026-12-21', kind: 'weekly' },
        ];

        expect(['2026-12-21', '2026-12-28', '2027-01-04'].map((week) => nightWords(madeDay(week, history)))).toEqual([
            'Saturday night, Dec 19',
            'Monday night, Dec 21',
            'Monday night, Dec 28',
        ]);
    });

    it('is the newest night that predicted the week, where two did, in whichever order they come', () => {
        const nights = [{ day: '2026-12-19', week: '2026-12-14' }, { day: '2026-12-21', week: '2026-12-14' }];

        expect(madeDay('2026-12-28', nights)).toBe('2026-12-21');
        expect(madeDay('2026-12-28', nights.slice().reverse())).toBe('2026-12-21');
    });

    it('is the Monday night before the week where its history doesn\'t say, or isn\'t in', () => {
        [undefined, null, [], 'history', {}, weekNightsOf(['2026-12-14'])].forEach((history) => {
            expect(madeDay('2026-11-16', history)).toBe('2026-11-09');
        });
        expect(madeDay('2026-11-16', [
            null,
            { week: '2026-11-02' },
            { day: '', week: '2026-11-02' },
            { day: '2026-11-02' },
            { day: '2026-11-16', week: '2026-11-16' },
        ])).toBe('2026-11-09');
        expect(madeDay('2026-11-16', ptGnnHistory())).toBe('2026-11-09');
        expect(madeDay('2026-11-16')).toBe('2026-11-09');
    });

    it('is the night before a year\'s end for the week after it', () => {
        const history = [{ day: '2026-12-28', week: '2026-12-21' }];

        expect(madeDay('2027-01-04', history)).toBe('2026-12-28');
        expect(madeDay('2027-01-04')).toBe('2026-12-28');
        expect(nightWords(madeDay('2027-01-04', history))).toBe('Monday night, Dec 28');
        expect(nightWords(weekScored('2027-01-04'))).toBe('Monday night, Jan 11');
    });

    it('is nothing for a week that is no day', () => {
        [null, undefined, '', 'soon', '2026-13-45', '2026-02-30', 20261116].forEach((week) => {
            expect(madeDay(week, weekNightsOf())).toBe('');
            expect(madeDay(week)).toBe('');
        });
    });

    it('is named with its weekday in full, as a sentence names it, where nightName keeps the attempts\' short one', () => {
        expect(nightWords('2026-11-30')).toBe('Monday night, Nov 30');
        expect(nightWords('2026-11-09')).toBe('Monday night, Nov 9');
        expect(nightWords('2026-12-19')).toBe('Saturday night, Dec 19');
        expect(nightWords('2027-01-04')).toBe('Monday night, Jan 4');
        [null, undefined, ''].forEach((day) => {
            expect(nightWords(day)).toBe('');
        });
        expect(nightName('2026-11-30')).toBe('Mon Nov 30');
    });

    it('reads in a weekly chart\'s readouts as the issue words them', () => {
        const history = weekNightsOf();
        const made = (week) => `Made ${nightWords(madeDay(week, history))}, for ${weekSpan(week)}`;
        const [first] = history;

        expect(made('2026-12-07')).toBe('Made Monday night, Nov 30, for Dec 7 – Dec 13');
        expect(`${made('2026-12-21')}: not in yet. It’s scored on ${nightWords(weekScored('2026-12-21'))}, once that week is over.`)
            .toBe('Made Monday night, Dec 14, for Dec 21 – Dec 27: not in yet. It’s scored on Monday night, Dec 28, once that week is over.');
        expect(`Its first prediction, made ${nightWords(first.day)}, is for ${weekSpan(predictedWeek(first))}, and is scored on ${nightWords(weekScored(predictedWeek(first)))}.`)
            .toBe('Its first prediction, made Monday night, Nov 9, is for Nov 16 – Nov 22, and is scored on Monday night, Nov 23.');
    });
});

describe('a weather model with its summary (#370)', () => {
    it('gets the number of weeks its scores average from its summary, in a copy, so its pill says how far it is', () => {
        const model = weatherOf();
        const shown = withSummary(model, weatherSummary());

        expect(shown).not.toBe(model);
        expect(shown).toEqual({ ...model, average_days: 13 });
        expect(model.average_days).toBeUndefined();
        expect(averageDays(shown)).toBe(13);
        expect(statusLabel(model)).toBe('New');
        expect(statusLabel(shown)).toBe('New · week 4 of 13');
    });

    it('is Live once it has scored the weeks its summary gives', () => {
        expect(statusLabel(withSummary(weatherOf({ scored_days: 13 }), weatherSummary()))).toBe('Live');
        expect(statusLabel(withSummary(weatherOf({ scored_days: 13 }), weatherSummary({}, { average_days: 26 })))).toBe('New · week 13 of 26');
        expect(statusLabel(withSummary(weatherOf({ scored_days: 1 }), weatherSummary({}, { average_days: 1 })))).toBe('Live');
    });

    it('takes its summary\'s number over one the model has', () => {
        expect(withSummary(weatherOf({ average_days: 20 }), weatherSummary()).average_days).toBe(13);
    });

    it('is the model as it is while its summary is on its way, where it could not be had, or gives no whole number of weeks', () => {
        const model = weatherOf();

        [
            undefined,
            null,
            {},
            weatherSummary({}, { average_days: null }),
            weatherSummary({}, { average_days: 0 }),
            weatherSummary({}, { average_days: -13 }),
            weatherSummary({}, { average_days: 1.5 }),
            weatherSummary({}, { average_days: '13' }),
            weatherSummary({}, { average_days: NaN }),
        ].forEach((summary) => {
            expect(withSummary(model, summary)).toBe(model);
            expect(statusLabel(withSummary(model, summary))).toBe('New');
        });
    });

    it('is no model for no model', () => {
        expect(withSummary(null, weatherSummary())).toBeNull();
        expect(withSummary(undefined, weatherSummary())).toBeUndefined();
    });
});

describe('a weather model\'s baseline, the better of two simple guesses each week (#370)', () => {
    it('is named in its chart\'s legend, and said in its note on loss', () => {
        expect(WEEK_BASELINE).toBe('Baseline: the usual count or last week’s, whichever was closer');
        expect(WEATHER_LOSS_NOTE).toMatch(/ Its baseline is, each week, the usual count for that week of the year or last week’s count, whichever was closer\.$/);
    });

    it('was, each week, whichever guess had the lower loss, and the usual count where the two tie', () => {
        const rows = weekRowsOf();

        expect(rows.map((row) => baselineGuess(row.usual.loss, row.last_week.loss))).toEqual(['usual', 'usual', 'usual', 'usual']);
        expect(baselineGuess(1.031, 0.962)).toBe('last_week');
        expect(baselineGuess(0.993, 1.127)).toBe('usual');
        expect(baselineGuess(1, 1)).toBe('usual');
        expect(baselineGuess(0, 0)).toBe('usual');
        expect(baselineGuess(0.5, 0)).toBe('last_week');
    });

    it('is none where either guess\'s loss is no number', () => {
        [
            [null, 1],
            [1, null],
            [undefined, 1],
            [1, undefined],
            [NaN, 1],
            [1, NaN],
            [Infinity, 1],
            [1, -Infinity],
            ['1', 2],
            [1, '0.5'],
            [null, null],
            [{ loss: 1 }, { loss: 2 }],
        ].forEach(([usual, lastWeek]) => {
            expect(baselineGuess(usual, lastWeek)).toBeNull();
        });
    });

    it('names the guess it was as a readout does after the baseline\'s loss', () => {
        expect(guessWords('usual')).toBe('the usual count');
        expect(guessWords('last_week')).toBe('last week’s count');
        expect(guessWords(baselineGuess(1.031, 0.962))).toBe('last week’s count');
        expect(`baseline ${formatScore(0.993, 'loss', WEATHER)} (${guessWords(baselineGuess(0.993, 1.127))})`).toBe('baseline 0.993 (the usual count)');
    });

    it('names no other key, none, and no key every object has', () => {
        [null, undefined, '', 'Usual', 'last week', 'lastWeek', 'baseline', 'noaa', 'constructor', 'toString', '__proto__', 7].forEach((key) => {
            expect(guessWords(key)).toBeNull();
        });
        expect(guessWords(baselineGuess(null, 1))).toBeNull();
    });
});

describe('the categories of model, from format 14 on (#370)', () => {
    const listing = { format_version: 14, categories: [{ id: 'finance', name: 'Finance' }, { id: 'weather', name: 'Weather' }], models: [] };

    it('are the listing\'s from format 14 on, in its order, and none before then, where it names none, or for no listing', () => {
        expect(CATEGORIES_FORMAT).toBe(14);
        expect(categoriesOf(listing)).toBe(listing.categories);
        expect(categoriesOf({ ...listing, format_version: 15 })).toBe(listing.categories);
        expect(categoriesOf({ ...listing, format_version: 13 })).toEqual([]);
        expect(categoriesOf({ ...listing, format_version: undefined })).toEqual([]);
        expect(categoriesOf({ ...listing, categories: undefined })).toEqual([]);
        expect(categoriesOf({ ...listing, categories: 'finance' })).toEqual([]);
        expect(categoriesOf(null)).toEqual([]);
        expect(categoriesOf(undefined)).toEqual([]);
    });

    it('give each model its category by the id the listing gives it', () => {
        expect(categoryOf(weatherOf(), listing)).toBe(listing.categories[1]);
        expect(categoryOf(modelOf({ category: 'finance' }), listing)).toEqual({ id: 'finance', name: 'Finance' });
        expect(categoryOf(weatherOf(), { ...listing, categories: [null].concat(listing.categories) })).toEqual({ id: 'weather', name: 'Weather' });
    });

    it('give none to a model with no category, one the listing doesn\'t name, before format 14, or with no model or listing', () => {
        const { category, ...none } = weatherOf();

        expect(category).toBe('weather');
        expect(categoryOf(none, listing)).toBeNull();
        expect(categoryOf(modelOf(), listing)).toBeNull();
        expect(categoryOf(weatherOf({ category: 'sports' }), listing)).toBeNull();
        expect(categoryOf(weatherOf({ category: 'constructor' }), listing)).toBeNull();
        expect(categoryOf(weatherOf({ category: '' }), listing)).toBeNull();
        expect(categoryOf(weatherOf({ category: 7 }), listing)).toBeNull();
        expect(categoryOf(weatherOf(), { ...listing, format_version: 13 })).toBeNull();
        expect(categoryOf(weatherOf(), null)).toBeNull();
        expect(categoryOf(weatherOf(), undefined)).toBeNull();
        expect(categoryOf(null, listing)).toBeNull();
        expect(categoryOf(undefined, listing)).toBeNull();
    });
});

describe('NOAA\'s outlook, beside a weather model once its summary has it (#370)', () => {
    //
    // its summary with NOAA's averages as the worker reads them from format 15:
    // NOAA's loss over the newest scored weeks it issued an outlook for, 3 of the
    // 4, how many weeks that is, and the model's loss over those same weeks,
    // 0.9247, not its own 0.912 over all 4 -- or as `noaa` changes them, beside
    // the other averages as `averages` changes them
    //
    const withNoaa = (noaa = {}, averages = {}) => weatherSummary({ noaa: { loss: 1.036, weeks: 3, model_loss: 0.9247, ...noaa }, ...averages });

    it('is named as the pages say it, and noted under the chart in place of the week\'s note, as it says the model\'s days too', () => {
        expect(NOAA_NAME).toBe('NOAA’s outlook');
        expect(NOAA_NOTE).toBe(
            'The model uses alerts up to Sunday and predicts the Monday-to-Sunday week that starts 8 days later. NOAA’s outlook here is the one it issues '
            + 'the next day, Monday, for days 8 to 14 ahead: that week’s Tuesday to the Monday after. So NOAA has seen one more day of weather than the model.',
        );
        expect(WEEK_NOTE).toBe('This model learns from alerts through the Sunday before it runs on Monday night, and predicts the Monday-to-Sunday week that starts the following Monday.');
        expect(WEEK_NOTE).not.toMatch(/NOAA/);
    });

    it('is never said to be issued on Fridays alone: NOAA issues an outlook every day', () => {
        expect(NOAA_NOTE).not.toMatch(/Friday/);
        expect(NOAA_NOTE).toMatch(/the one it issues the next day, Monday,/);
    });

    it('is read off the summary\'s NOAA averages: NOAA\'s loss beside the model\'s over those same weeks, and how many weeks that is', () => {
        expect(noaaOf(withNoaa())).toEqual({ loss: 1.036, model: 0.9247, weeks: 3 });
        expect(noaaOf(withNoaa({ weeks: 13 }))).toEqual({ loss: 1.036, model: 0.9247, weeks: 13 });
        expect(noaaOf(withNoaa({ loss: 1.041, weeks: 1, model_loss: 0.981 }))).toEqual({ loss: 1.041, model: 0.981, weeks: 1 });
    });

    it('sets NOAA\'s loss beside the model\'s over the weeks NOAA has, never the model\'s own average, either way round', () => {
        //
        // the model's own average better than NOAA's, but worse over the weeks
        // NOAA has: more misses
        //
        expect(noaaOf(withNoaa({ model_loss: 1.1 }, { model: { loss: 0.912, alerts: 280.25 } }))).toEqual({ loss: 1.036, model: 1.1, weeks: 3 });
        expect(noaaWords(withNoaa({ model_loss: 1.1 }, { model: { loss: 0.912, alerts: 280.25 } })))
            .toEqual({ stands: 'worse', arrow: '▼', text: '6% more misses than NOAA’s outlook over 3 weeks' });

        //
        // and its own average worse than NOAA's, but better over those weeks:
        // fewer misses
        //
        expect(noaaWords(withNoaa({}, { model: { loss: 1.2, alerts: 280.25 } })))
            .toEqual({ stands: 'better', arrow: '▲', text: '11% fewer misses than NOAA’s outlook over 3 weeks' });
    });

    it('counts its weeks from NOAA\'s averages, never the summary\'s, and is over no number of weeks where they give none', () => {
        expect(noaaOf(withNoaa({}, { days: 13 })).weeks).toBe(3);
        [null, undefined, 0, -1, 1.5, '4', NaN].forEach((weeks) => {
            expect(noaaOf(withNoaa({ weeks: weeks }, { days: 4 }))).toEqual({ loss: 1.036, model: 0.9247, weeks: null });
        });

        const { weeks, ...unsaid } = withNoaa().averages.noaa;

        expect(weeks).toBe(3);
        expect(noaaOf(weatherSummary({ noaa: unsaid }))).toEqual({ loss: 1.036, model: 0.9247, weeks: null });
    });

    it('is none where the summary has no NOAA\'s loss, as before format 15, or no model\'s over its weeks, or for no summary', () => {
        expect(weatherSummary().averages.noaa).toBeNull();
        expect(noaaOf(weatherSummary())).toBeNull();
        expect(noaaWords(weatherSummary())).toBeNull();
        [null, undefined, {}, { loss: null }, { loss: NaN }, { loss: Infinity }, { loss: '1.036' }, { loss_2w: 1.036 }].forEach((noaa) => {
            expect(noaaOf(weatherSummary({ noaa: noaa }))).toBeNull();
            expect(noaaWords(weatherSummary({ noaa: noaa }))).toBeNull();
        });
        [null, NaN, Infinity, '1.036'].forEach((loss) => {
            expect(noaaOf(withNoaa({ loss: loss }))).toBeNull();
            expect(noaaWords(withNoaa({ loss: loss }))).toBeNull();
        });
        [null, undefined, {}, { averages: null }, weatherSummary({}, { averages: undefined })].forEach((summary) => {
            expect(noaaOf(summary)).toBeNull();
            expect(noaaWords(summary)).toBeNull();
        });
    });

    it('is none without the model\'s loss over NOAA\'s weeks, even where the summary has the model\'s own average', () => {
        expect(withNoaa().averages.model).toEqual({ loss: 0.912, alerts: 280.25 });
        [null, undefined, NaN, Infinity, '0.9247'].forEach((loss) => {
            expect(noaaOf(withNoaa({ model_loss: loss }))).toBeNull();
            expect(noaaWords(withNoaa({ model_loss: loss }))).toBeNull();
        });

        //
        // NOAA's loss alone, with the weeks, as the api gave it before
        // format 15 had the model's
        //
        expect(noaaOf(weatherSummary({ noaa: { loss: 1.036 } }))).toBeNull();
        expect(noaaWords(weatherSummary({ noaa: { loss: 1.036, weeks: 3 } }))).toBeNull();
    });

    it('reads nothing of the listing\'s: a model\'s own `noaa` is no summary', () => {
        const noaa = { weeks: 3, loss: 1.036, model_loss: 0.9247 };

        expect(noaaOf(weatherOf({ noaa: noaa }))).toBeNull();
        expect(noaaWords(weatherOf({ noaa: noaa }))).toBeNull();
        expect(noaaWords(noaa)).toBeNull();
    });

    it('says how many fewer misses the model had, or more, as a percent of NOAA\'s loss, over the weeks both were scored on', () => {
        expect(noaaWords(withNoaa())).toEqual({ stands: 'better', arrow: '▲', text: '11% fewer misses than NOAA’s outlook over 3 weeks' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 13, model_loss: 0.88 }))).toEqual({ stands: 'better', arrow: '▲', text: '12% fewer misses than NOAA’s outlook over 13 weeks' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 13, model_loss: 1.12 }))).toEqual({ stands: 'worse', arrow: '▼', text: '12% more misses than NOAA’s outlook over 13 weeks' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 13, model_loss: 1.004 }))).toEqual({ stands: 'level', arrow: null, text: 'as many misses as NOAA’s outlook over 13 weeks' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 13, model_loss: 0.996 }))).toEqual({ stands: 'level', arrow: null, text: 'as many misses as NOAA’s outlook over 13 weeks' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 2, model_loss: 1 })).stands).toBe('level');
    });

    it('says over 1 week, over any other number of weeks, and over none where the summary doesn\'t say', () => {
        expect(noaaWords(withNoaa({ loss: 1.041, weeks: 1, model_loss: 0.981 })).text).toBe('6% fewer misses than NOAA’s outlook over 1 week');
        expect(noaaWords(withNoaa({ loss: 1, weeks: 1, model_loss: 1 })).text).toBe('as many misses as NOAA’s outlook over 1 week');
        expect(noaaWords(withNoaa({ loss: 1, weeks: 1, model_loss: 1.2 })).text).toBe('20% more misses than NOAA’s outlook over 1 week');
        expect(noaaWords(withNoaa({ loss: 1, weeks: 2, model_loss: 0.9 })).text).toBe('10% fewer misses than NOAA’s outlook over 2 weeks');
        expect(noaaWords(withNoaa({ weeks: null }))).toEqual({ stands: 'better', arrow: '▲', text: '11% fewer misses than NOAA’s outlook' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: null, model_loss: 1.2 }))).toEqual({ stands: 'worse', arrow: '▼', text: '20% more misses than NOAA’s outlook' });
        expect(noaaWords(withNoaa({ loss: 1, weeks: 0, model_loss: 1 })).text).toBe('as many misses as NOAA’s outlook');
    });

    it('rounds the percent to the nearest whole one, the same either way', () => {
        const words = (model) => noaaWords(withNoaa({ loss: 1, weeks: 3, model_loss: model })).text;

        expect(words(0.926)).toMatch(/^7% fewer /);
        expect(words(0.924)).toMatch(/^8% fewer /);
        expect(words(1.074)).toMatch(/^7% more /);
        expect(words(1.076)).toMatch(/^8% more /);
        expect(words(0.994)).toMatch(/^1% fewer /);
        expect(words(1.006)).toMatch(/^1% more /);
    });

    it('leaves the arrow out of its words, for the page to draw in its color, and is none for NOAA\'s loss of none', () => {
        [withNoaa(), withNoaa({ loss: 1, weeks: 13, model_loss: 1.08 })].forEach((each) => {
            expect(noaaWords(each).text).not.toMatch(/[▲▼]/);
        });
        expect(noaaWords(withNoaa({ loss: 0, model_loss: 0.2 }))).toBeNull();
        expect(noaaWords(withNoaa({ loss: 0, model_loss: 0 }))).toBeNull();
        expect(noaaWords(withNoaa({ loss: -1, model_loss: 0.2 }))).toBeNull();
    });

    it('never says the model beats NOAA\'s outlook: only fewer, more or as many misses, from the numbers', () => {
        [0.5, 0.9247, 1, 1.036, 1.04, 1.2, 2].forEach((model) => {
            const { text } = noaaWords(withNoaa({ model_loss: model }));

            expect(text).toMatch(/^(\d+% fewer misses than|\d+% more misses than|as many misses as) NOAA’s outlook over 3 weeks$/);
            expect(text).not.toMatch(/beat|better|worse|ahead|behind/i);
        });
    });

    it('is drawn in a color of its own, a rust by day and a lighter one by night, apart from every other line', () => {
        expect(chartColors('light').noaa).toBe('#a3501d');
        expect(chartColors('dark').noaa).toBe('#d8684a');

        const others = (theme) => Object.entries(chartColors(theme)).filter(([key]) => key !== 'noaa').map(([, color]) => color);

        expect(others('light')).not.toContain('#a3501d');
        expect(others('dark')).not.toContain('#d8684a');
    });
});

describe('NOAA\'s risks, for each state (#370)', () => {
    it('are NOAA\'s own words for the areas its outlook marks, from format 15, weakest first, as its outlook has no levels', () => {
        expect(RISKS).toEqual(['none', 'heavy precipitation', 'flooding possible', 'flooding likely', 'flooding occurring or imminent']);
    });

    it('are said in NOAA\'s words, the first with a capital', () => {
        expect(RISKS.map((risk) => riskWords(risk))).toEqual([
            'None',
            'Heavy precipitation',
            'Flooding possible',
            'Flooding likely',
            'Flooding occurring or imminent',
        ]);
    });

    it('are a dash where there\'s no NOAA data for the state that week, and for any word that isn\'t one of them as the worker reads them', () => {
        [null, undefined, '', 'slight', 'moderate', 'high', 'severe', 'flooding', 'Flooding likely', 'NONE', 'heavy  precipitation', ' none', 3].forEach((risk) => {
            expect(riskWords(risk)).toBe('–');
        });
    });
});

describe('a format 14 listing, as the worker hands it (#370)', () => {
    const listing = format14ListingOf();
    const weather = listing.models.find((model) => inWeeks(model));

    it('gives the weather model its category and its scores on its one hold, and no number of weeks or NOAA\'s outlook of its own', () => {
        expect(weather).toEqual(weatherModelOf());
        expect(weather.average_days).toBeUndefined();
        expect(weather.noaa).toBeUndefined();
        expect(listing.average_weeks).toBeUndefined();
        expect(averageDays(weather)).toBeNull();
        expect(statusLabel(weather)).toBe('New');
        expect(categoryOf(weather, listing)).toEqual({ id: 'weather', name: 'Weather' });
        expect(formatScore(weather.score.loss, 'loss', weather)).toBe('0.912');
        expect(listedHolds(weather)).toEqual(WEEK_HOLDS);
        expect(scoresAt(weather, holdsFor(WEATHER_TASK)[0].days, undefined)).toEqual({
            score: weather.holds['2w'].score,
            baseline: weather.holds['2w'].baseline,
            days: 4,
            hold: '2w',
        });
        expect(compareBlocked(weather, [], 'loss', listing.tasks)).toBe('No other model predicts weather alerts, so there’s nothing to compare it with.');
    });

    it('gives the weather model its number of weeks from its summary, and NOAA\'s outlook only where the summary has it, from format 15', () => {
        expect(statusLabel(withSummary(weather, weatherSummaryOf()))).toBe('New · week 4 of 13');
        expect(averageDays(withSummary(weather, weatherSummaryOf()))).toBe(13);
        expect(weatherSummaryOf().averages.noaa).toBeNull();
        expect(noaaOf(weatherSummaryOf())).toBeNull();
        expect(noaaWords(weatherSummaryOf())).toBeNull();

        //
        // format 15's: NOAA's 1.036 over the 3 of the 4 weeks it issued an
        // outlook for, beside the model's 0.9247 over those 3, not its 0.912
        // over all 4
        //
        expect(weatherSummaryOf({ noaa: true }).averages.model.loss).toBe(0.912);
        expect(noaaOf(weatherSummaryOf({ noaa: true }))).toEqual({ loss: 1.036, model: 0.9247, weeks: 3 });
        expect(noaaWords(weatherSummaryOf({ noaa: true }))).toEqual({ stands: 'better', arrow: '▲', text: '11% fewer misses than NOAA’s outlook over 3 weeks' });
    });

    it('lists Weather alerts last, after Home values', () => {
        expect(orderTasks(listing.tasks).map((each) => each.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'home-values', 'weather-alerts']);
        expect(holdsFor(listing.tasks.find((task) => inWeeks(task)))).toBe(WEEK_HOLDS);
    });

    it('gives every model a category, the weather model Weather and every other Finance', () => {
        expect(categoriesOf(listing)).toEqual(MODEL_CATEGORIES);
        listing.models.forEach((model) => {
            expect(categoryOf(model, listing)).toEqual(inWeeks(model) ? MODEL_CATEGORIES[1] : MODEL_CATEGORIES[0]);
        });
    });

    it('reads the weather model\'s track record by week, its baseline the usual count each week', () => {
        const rows = weatherTrackOf();

        expect(rows.map((row) => row.day)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07']);
        expect(weeksSpan(rows[0].day, rows[rows.length - 1].day)).toBe('Nov 16 – Dec 13');
        expect(firstResult(rows, WEATHER_TASK, '2w')).toEqual({ day: '2026-11-23', predicted: '2026-11-16' });
        expect(daysWaiting(rows, 'loss', '2w')).toEqual([]);
        expect(holdsOf(rows)).toEqual([]);
        expect(rows.map((row) => guessWords(baselineGuess(row.usual.loss, row.last_week.loss)))).toEqual(Array(4).fill('the usual count'));
        expect(weatherTrackOf(0)).toEqual([]);
    });

    it('names the night each week was made on from the weather model\'s history, by the week each night predicts', () => {
        const history = weatherHistoryOf();

        expect(history.map(predictedWeek)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']);
        expect(history.map((row) => madeDay(predictedWeek(row), history))).toEqual(history.map((row) => row.day));
        expect(nightWords(madeDay('2026-12-07', history))).toBe('Monday night, Nov 30');
        expect(nightWords(madeDay('2026-12-21', history))).toBe('Monday night, Dec 14');
        expect(nightWords(weekScored('2026-12-21'))).toBe('Monday night, Dec 28');
    });

    it('names no category at format 13, so no model wears a badge there', () => {
        const older = format13Of(listing);

        expect(categoriesOf(older)).toEqual([]);
        older.models.forEach((model) => expect(categoryOf(model, older)).toBeNull());
        expect(older.models.some((model) => inWeeks(model))).toBe(false);
        expect(orderTasks(older.tasks).map((each) => each.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'home-values']);
    });
});

describe('every other task, as before weather alerts (#370)', () => {
    it('keeps its holds, their keys and names, its pill, its notes and its lines', () => {
        expect(holdsFor(HOUSING)).toBe(MONTH_HOLDS);
        expect(holdsFor(TASKS[0]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(columnOf('loss', '1m')).toBe('loss');
        expect(columnOf('loss', '5m')).toBe('loss');
        expect(columnOf('loss', 5)).toBe('loss_5d');
        expect(namedHold(1, true)).toBe('');
        expect(namedHold(5, true)).toBe(', 5-day hold');
        expect(holdName('3m')).toBe('3-month hold');
        expect(resultName(5)).toBe('5-day result');
        expect(resultDays(TASKS[0], 5)).toBe(6);
        expect(statusLabel(housingOf())).toBe('New · month 5 of 12');
        expect(statusLabel(modelOf({ scored_days: 5, average_days: 20 }))).toBe('New · day 5 of 20');
        expect(averageDays(housingOf({ average_days: 13 }))).toBe(MONTHS);
        expect(holdNote(HOUSING)).toBe('How far ahead each prediction looks: 1, 3 or 12 months.');
        expect(trackLine(TASKS[0], null)).toBe('The actual predictions the site published each day, scored once that day’s prices are in.');
    });

    it('keeps the listing\'s number of days, or 20 without one, for every model that counts days, and its months for home values', () => {
        expect(averageDays(modelOf())).toBe(WINDOW);
        expect(averageDays(listingOf())).toBe(WINDOW);
        expect(statusLabel(modelOf({ scored_days: 5 }))).toBe('New · day 5 of 20');
        expect(statusOf(modelOf({ scored_days: 20 }))).toBe('live');
        expect(statusLabel(modelOf({ scored_days: 0 }))).toBe('New');
        expect(statusLabel(housingOf({ scored_days: 12 }))).toBe('Live');
        expect(averageDays(pairsModelOf())).toBe(20);
        expect(averageDays({ ...pairsModelOf(), average_days: undefined })).toBe(WINDOW);
    });

    it('keeps the attempts\' short name for a night', () => {
        expect(nightName('2026-11-30')).toBe('Mon Nov 30');
        expect(nightName(liveNight('2026-10-27', ptGnnHistory()))).toBe('Wed Oct 28');
    });
});

//
// the Refiner moves (#376), as the issue gives them: their task as the listing
// names it, a model's picks as its summary gives them, and each pick's figures
// over every scored night, its entry in the summary's `averages.picks`
//
const REFINER = {
    id: 'refiner-moves',
    name: 'Refiner moves',
    description: 'Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later.',
    scores: ['acc_up'],
};

const REFINER_PICKS = [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }];

const VALERO = {
    name: 'Valero',
    nights: 105,
    right: 0.571,
    always_up: 0.543,
    leaned_up_nights: 39,
    rose_leaned_up: 0.667,
    other_nights: 66,
    rose_other: 0.470,
    windows: 5,
};

const FIVE_REFINERS = {
    name: 'Five refiners',
    nights: 105,
    right: 0.552,
    always_up: 0.562,
    leaned_up_nights: 36,
    rose_leaned_up: 0.639,
    other_nights: 69,
    rose_other: 0.522,
    windows: 5,
};

//
// what a Refiner moves model's score card says of its score, over two picks or
// one, before it says whose the rows under it are
//
const TWO_PICKS = 'The percent of calls, up or down, that were right, over both picks, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often the picks went up.';
const ONE_PICK = 'The percent of calls, up or down, that were right, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often Valero went up.';

//
// mlp-refinery-floods as the listing holds it, from its first night, Mon, Dec 21,
// 2026, to its seventh monthly version, live since Jun 1, 2027
//
function refinerOf(overrides = {}) {
    return modelOf({
        name: 'mlp-refinery-floods',
        task: 'refiner-moves',
        type: 'mlp',
        category: 'finance',
        started: '2026-12-21',
        scored_days: 105,
        average_days: 20,
        live: {
            since: '2027-06-01',
            kind: 'monthly',
            fine_tune: null,
            days: { training: 4612, stopping: 250, first: '2008-01-02', last: '2027-04-30' },
        },
        attempts: { total: 7, went_live: 7 },
        score: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.675 },
        baseline: { loss: null, auc_up: null, auc_beats: null, acc_up: 0.65 },
        holds: { '20d': { days: 105, score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 } } },
        ...overrides,
    });
}

describe('the Refiner moves, a task of their own (#376)', () => {
    it('are told by their id, a task by its `id` and a model by its `task`', () => {
        expect(REFINERS).toBe('refiner-moves');
        expect(inRefiners(REFINER)).toBe(true);
        expect(inRefiners({ id: REFINERS })).toBe(true);
        expect(inRefiners({ task: REFINERS })).toBe(true);
        expect(inRefiners(refinerOf())).toBe(true);
        expect(inRefiners(refinerOf({ name: 'gnn-refinery-floods', type: 'gnn' }))).toBe(true);
    });

    it('are no other task, and no other task or model is of theirs, nor nothing', () => {
        [modelOf(), TASKS[0], PAIRS_TASK, pairsModelOf(), WEATHER, HOUSING, { name: REFINERS }, {}].forEach((source) => {
            expect(inRefiners(source)).toBe(false);
        });
        [null, undefined].forEach((source) => expect(inRefiners(source)).toBe(false));
        [REFINER, refinerOf()].forEach((source) => {
            expect(inPairs(source)).toBe(false);
            expect(inWeeks(source)).toBe(false);
            expect(inMonths(source)).toBe(false);
            expect(inMinutes(source)).toBe(false);
        });
    });

    it('count days, their nights being trading days, and open on Up/down accuracy where the listing names it alone, but keep a picked score', () => {
        expect(periodOf(REFINER)).toBe('day');
        expect(periodOf(refinerOf())).toBe('day');
        expect(scoresFor(REFINER)).toEqual(REFINER_SCORES);
        expect(chosenScore({}, REFINER)).toBe('acc_up');
        expect(chosenScore({ [REFINERS]: 'loss' }, REFINER)).toBe('loss');
        expect(tradesOptions(REFINER)).toBe(false);
    });

    it('read a model\'s score on its one hold, 20 days, from the listing\'s `holds`', () => {
        const model = refinerOf();

        expect(listedHolds(model)).toEqual([{ days: 20, label: '20 days' }]);
        expect(scoresOn(model, 20)).toEqual({ score: { acc_up: 0.675 }, baseline: { acc_up: 0.65 }, days: 105, hold: 20 });
        expect(scoresAt(model, 20, undefined)).toEqual(scoresOn(model, 20));
    });

    it('say "New · day 5 of 20" until 20 nights are scored, and Live from then, as any model of days', () => {
        expect(statusLabel(refinerOf({ scored_days: 0 }))).toBe('New');
        expect(statusLabel(refinerOf({ scored_days: 5 }))).toBe('New · day 5 of 20');
        expect(statusLabel(refinerOf({ scored_days: 19 }))).toBe('New · day 19 of 20');
        expect(statusLabel(refinerOf({ scored_days: 20 }))).toBe('Live');
        expect(statusLabel(refinerOf())).toBe('Live');
    });

    it('name the years a live version trained on, and its monthly retrain', () => {
        expect(trainedOn(refinerOf().live, true)).toBe('Jan 2008 – Apr 2027');
        expect(liveKind(refinerOf().live.kind)).toBe('monthly retrain');
        expect(liveKind('first')).toBe('first version');
    });
});

describe('the Refiner moves\' words (#376)', () => {
    it('name the baseline always up, after a score\'s gap', () => {
        expect(ALWAYS_UP).toBe('always up');
        expect(`${formatGap(betterBy(0.675, 0.65, 'acc_up'), 'acc_up')} better than ${ALWAYS_UP}, ${percentOf(0.65)}`)
            .toBe('2.5 pts better than always up, 65.0%');
    });

    it('say every pick\'s hold under the list\'s score picker, on its 20 days or none', () => {
        expect(REFINER_LINE).toBe('20-day hold: each pick is bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later. Its picks are Valero, and five refiners averaged: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66. Not every model has both.');
        expect(listLine(REFINER)).toBe(REFINER_LINE);
        expect(listLine(REFINER, 20)).toBe(REFINER_LINE);
        expect(listLine(refinerOf(), 20)).toBe(REFINER_LINE);
        expect(holdLine(REFINER)).toBe(REFINER_LINE);
        expect(holdLine(REFINER, 20)).toBe(REFINER_LINE);
        expect(holdLine(refinerOf(), null)).toBe(REFINER_LINE);
    });

    it('leave every other task\'s lines as they were', () => {
        expect(listLine(TASKS[0], 20)).toBe('20-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 20 trading days later. Each result comes in 21 trading days after its prediction.');
        expect(holdLine(TASKS[0], DEFAULT_HOLD)).toBe('1-day hold: from 9:40 AM to 3:40 PM on the next trading day, as the model predicts today. Each result comes in the next trading day.');
        expect(holdLine(WEATHER)).toBe(WEEK_LINE);
        expect(listLine(PAIRS_TASK, 20)).toBe('20-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.');
    });

    it('say the picked pick\'s own hold under a model\'s pickers', () => {
        expect(pickLine('VLO')).toBe('20-day hold: Valero’s shares are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.');
        expect(pickLine('refiners5')).toBe('20-day hold: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66 are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later, and their five moves averaged.');
    });

    it('say nothing under the pickers for any other pick, or none', () => {
        ['XOM', 'vlo', 'Valero', 'constructor', 'toString', '', null, undefined].forEach((id) => expect(pickLine(id)).toBe(''));
    });

    it('note what a pick is, after the Pick picker\'s name', () => {
        expect(PICK_NOTE).toBe('Which stock, or group of stocks, each figure is of.');
    });

    it('note on a model\'s row that Up/down accuracy is over its picks, for the task or a model of it, on any hold', () => {
        expect(REFINER_NOTE).toBe('The percent of calls, up or down, that were right, over its picks, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often its picks went up.');
        expect(noteOf('acc_up', REFINER)).toBe(REFINER_NOTE);
        expect(noteOf('acc_up', refinerOf())).toBe(REFINER_NOTE);
        expect(noteOf('acc_up', REFINER, 20)).toBe(REFINER_NOTE);
    });

    it('leave every other score\'s note, and every other task\'s Up/down accuracy, as they were', () => {
        expect(noteOf('auc_beats', REFINER)).toBe(scoreOf('auc_beats').note);
        expect(noteOf('acc_up', TASKS[0])).toBe(scoreOf('acc_up').note);
        expect(noteOf('acc_up', null)).toBe(scoreOf('acc_up').note);
        expect(noteOf('acc_up', PAIRS_TASK)).toBe(scoreOf('acc_up').note);
    });
});

describe('a Refiner moves model\'s score card (#376)', () => {
    it('prints a share as Up/down accuracy does, to one place, and a dash for none', () => {
        expect(percentOf(0.571)).toBe('57.1%');
        expect(percentOf(0.47)).toBe('47.0%');
        expect(percentOf(0)).toBe('0.0%');
        expect(percentOf(1)).toBe('100.0%');
        [0.571, 0.675, 0.65, 0].forEach((value) => expect(percentOf(value)).toBe(formatScore(value, 'acc_up')));
        [null, undefined, NaN, Infinity, '0.5'].forEach((value) => expect(percentOf(value)).toBe('–'));
    });

    it('notes that a model with two picks is scored over both, and whose the rows under its score are, over every night scored', () => {
        expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO)).toBe(`${TWO_PICKS} The rows under it are Valero’s, over all 105 scored nights. Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.`);
        expect(refinerCardNote(REFINER_PICKS, 'refiners5', FIVE_REFINERS)).toBe(`${TWO_PICKS} The rows under it are the five refiners’, over all 105 scored nights. Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.`);
    });

    it('names a model\'s one pick, as gnn-refinery-floods has Valero alone', () => {
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', VALERO)).toBe(`${ONE_PICK} The rows under it are Valero’s, over all 105 scored nights. Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.`);
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', null)).toBe(ONE_PICK);
        expect(refinerCardNote(undefined, 'VLO', null)).toBe(ONE_PICK);
    });

    it('says nothing of the rows under the score before a night is scored, or without the pick\'s figures', () => {
        [null, undefined, {}, { ...VALERO, nights: 0 }, { ...VALERO, nights: null }, { ...VALERO, nights: -1 }, { ...VALERO, nights: 1.5 }]
            .forEach((stats) => expect(refinerCardNote(REFINER_PICKS, 'VLO', stats)).toBe(TWO_PICKS));
    });

    it('says one night and one window as one, and counts the windows from the nights where the summary gives none', () => {
        expect(refinerCardNote(REFINER_PICKS, 'VLO', { ...VALERO, nights: 1, windows: 0 })).toBe(`${TWO_PICKS} The rows under it are Valero’s, over its 1 scored night. Nights next to each other share most of their 20 days, so 1 night makes 0 separate 20-day windows. About 12 fit in a year.`);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', { ...VALERO, nights: 20, windows: 1 })).toContain('so 20 nights make 1 separate 20-day window. About 12 fit in a year.');
        expect(refinerCardNote(REFINER_PICKS, 'VLO', { ...VALERO, nights: 45, windows: null })).toContain('over all 45 scored nights. Nights next to each other share most of their 20 days, so 45 nights make 2 separate 20-day windows.');
    });

    it('names a pick it has no words of its own for by the name its model\'s picks give it, or as the pick', () => {
        expect(refinerCardNote([{ id: 'XOM', name: 'Exxon Mobil' }], 'XOM', { nights: 40, windows: 2 }))
            .toBe('The percent of calls, up or down, that were right, averaged over the last 20 scored nights. Higher is better. The baseline is always calling up: how often Exxon Mobil went up. The rows under it are Exxon Mobil’s, over all 40 scored nights. Nights next to each other share most of their 20 days, so 40 nights make 2 separate 20-day windows. About 12 fit in a year.');
        expect(refinerCardNote([{ id: 'XOM' }], 'XOM', null)).toContain('how often the pick went up.');
        expect(refinerCardNote(null, 'XOM', { nights: 20, windows: 1 })).toContain('how often the pick went up. The rows under it are the pick’s, over all 20 scored nights.');
        expect(refinerCardNote([null, { id: 'XOM', name: 'Exxon Mobil' }], 'XOM', { nights: 20, windows: 1 }))
            .toBe(`${TWO_PICKS} The rows under it are Exxon Mobil’s, over all 20 scored nights. Nights next to each other share most of their 20 days, so 20 nights make 1 separate 20-day window. About 12 fit in a year.`);
    });

    it('lists a pick\'s figures over every scored night: called right beside always up, the nights the floods pushed toward up, the others, and the windows', () => {
        expect(pickRows(VALERO)).toEqual([
            { name: 'Valero, called right', value: '57.1%, always up 54.3%' },
            { name: 'Went up when the floods pushed toward up', value: '66.7% of 39 nights' },
            { name: 'Went up on the other nights', value: '47.0% of 66 nights' },
            { name: 'Separate 20-day windows', value: '5, about 12 a year' },
        ]);
        expect(pickRows(FIVE_REFINERS)).toEqual([
            { name: 'Five refiners, called right', value: '55.2%, always up 56.2%' },
            { name: 'Went up when the floods pushed toward up', value: '63.9% of 36 nights' },
            { name: 'Went up on the other nights', value: '52.2% of 69 nights' },
            { name: 'Separate 20-day windows', value: '5, about 12 a year' },
        ]);
    });

    it('says one night as one, and a dash for a share of no nights, as where the floods never pushed toward up', () => {
        const one = { name: 'Valero', nights: 1, right: 1, always_up: 0, leaned_up_nights: 0, rose_leaned_up: null, other_nights: 1, rose_other: 0, windows: 0 };

        expect(pickRows(one)).toEqual([
            { name: 'Valero, called right', value: '100.0%, always up 0.0%' },
            { name: 'Went up when the floods pushed toward up', value: '– of 0 nights' },
            { name: 'Went up on the other nights', value: '0.0% of 1 night' },
            { name: 'Separate 20-day windows', value: '0, about 12 a year' },
        ]);
    });

    it('says a dash for a figure the summary gives none of, counts the windows from the nights, and has no rows with no figures', () => {
        const none = { name: null, nights: null, right: null, always_up: null, leaned_up_nights: null, rose_leaned_up: 0.5, other_nights: 2.5, rose_other: 0.5, windows: null };

        expect(pickRows(none)).toEqual([
            { name: 'Called right', value: '–, always up –' },
            { name: 'Went up when the floods pushed toward up', value: '–' },
            { name: 'Went up on the other nights', value: '–' },
            { name: 'Separate 20-day windows', value: '–' },
        ]);
        expect(pickRows({ ...VALERO, leaned_up_nights: -1 })[1].value).toBe('–');
        expect(pickRows({ ...VALERO, nights: 45, windows: null })[3].value).toBe('2, about 12 a year');
        expect(pickRows(null)).toEqual([]);
        expect(pickRows(undefined)).toEqual([]);
    });
});

describe('a Refiner moves call\'s days (#376)', () => {
    it('are scored 21 trading days after the night, once the sell day\'s prices are in', () => {
        expect(RESULT_NIGHTS).toBe(21);
    });

    it('buy each pick at the 9:40 AM ask on the trading day after the night', () => {
        expect(buyDay('2026-12-21')).toBe('2026-12-22');
        expect(buyDay('2027-06-23')).toBe('2027-06-24');
        expect(buyDay('2026-12-18')).toBe('2026-12-21');
        expect(buyDay('2026-12-24')).toBe('2026-12-28');
        expect(buyDay('')).toBe('');
        expect(buyDay(null)).toBe('');
    });

    it('sell it at the 3:40 PM bid 20 trading days after that, passing over Christmas, New Year\'s Day and Martin Luther King, Jr. Day', () => {
        expect(sellDay('2026-12-21')).toBe('2027-01-22');
        expect(weekDay(sellDay('2026-12-21'))).toBe('Fri, Jan 22');
        expect(tradingDaysAfter(buyDay('2026-12-21'), 20)).toBe(sellDay('2026-12-21'));
        expect(sellDay('2026-12-22')).toBe('2027-01-25');
    });

    it('sell past every other market holiday too, as Memorial Day, Juneteenth and Independence Day', () => {
        expect(sellDay('2027-05-21')).toBe('2027-06-23');
        expect(sellDay('2027-06-23')).toBe('2027-07-23');
        expect(weekDay(sellDay('2027-06-23'))).toBe('Fri, Jul 23');
        expect(sellDay('')).toBe('');
        expect(sellDay(undefined)).toBe('');
    });
});

describe('a Refiner moves model\'s first night and first result (#376)', () => {
    it('makes its first call on the night it started, a trading day', () => {
        expect(firstNight(refinerOf())).toBe('2026-12-21');
    });

    it('makes it on the first trading day after a start on a weekend or a market holiday', () => {
        expect(firstNight(refinerOf({ started: '2026-12-19' }))).toBe('2026-12-21');
        expect(firstNight(refinerOf({ started: '2026-12-20' }))).toBe('2026-12-21');
        expect(firstNight(refinerOf({ started: '2026-12-25' }))).toBe('2026-12-28');
        expect(firstNight(refinerOf({ started: '2027-01-01' }))).toBe('2027-01-04');
    });

    it('counts by the NYSE\'s days, not business days: Good Friday is none, and Columbus Day is one', () => {
        expect(firstNight(refinerOf({ started: '2027-03-26' }))).toBe('2027-03-29');
        expect(firstTradingDay('2027-03-26')).toBe('2027-03-26');
        expect(firstNight(refinerOf({ started: '2026-10-12' }))).toBe('2026-10-12');
        expect(firstTradingDay('2026-10-12')).toBe('2026-10-13');
    });

    it('counts from its live version\'s `since` where the listing gives no start, or one that is no day', () => {
        expect(firstNight(refinerOf({ started: null }))).toBe('2027-06-01');
        expect(firstNight({ live: { since: '2027-05-01' } })).toBe('2027-05-03');
        expect(firstNight(refinerOf({ started: 'soon' }))).toBe('2027-06-01');
        expect(firstNight(refinerOf({ started: '2026-02-30' }))).toBe('2027-06-01');
    });

    it('has none without either, as for no model', () => {
        expect(firstNight(refinerOf({ started: null, live: { since: null } }))).toBeNull();
        expect(firstNight(refinerOf({ started: undefined, live: null }))).toBeNull();
        expect(firstNight({})).toBeNull();
        expect(firstNight(null)).toBeNull();
        expect(firstNight(undefined)).toBeNull();
    });

    it('has its first result in on its first night\'s sell day, Fri, Jan 22 for a start of Mon, Dec 21 or the weekend before', () => {
        expect(firstCallResult(refinerOf())).toBe('2027-01-22');
        expect(firstCallResult(refinerOf({ started: '2026-12-19' }))).toBe('2027-01-22');
        expect(weekDay(firstCallResult(refinerOf()))).toBe('Fri, Jan 22');
        expect(firstCallResult(refinerOf({ started: null }))).toBe(sellDay('2027-06-01'));
    });

    it('has no first result without a first night', () => {
        expect(firstCallResult(refinerOf({ started: null, live: { since: null } }))).toBeNull();
        expect(firstCallResult({})).toBeNull();
        expect(firstCallResult(null)).toBeNull();
    });
});

describe('a Refiner moves model\'s newest night, and the nights not in yet (#376)', () => {
    it('makes its newest calls on the trading day before today', () => {
        expect(newestNight('2027-06-24')).toBe('2027-06-23');
        expect(newestNight('2026-12-22')).toBe('2026-12-21');
    });

    it('made them on the Friday before a Monday, and before a weekend', () => {
        expect(newestNight('2026-12-21')).toBe('2026-12-18');
        expect(newestNight('2026-12-19')).toBe('2026-12-18');
        expect(newestNight('2026-12-20')).toBe('2026-12-18');
    });

    it('made them before a market holiday, on it, and after it', () => {
        expect(newestNight('2026-12-25')).toBe('2026-12-24');
        expect(newestNight('2026-12-26')).toBe('2026-12-24');
        expect(newestNight('2026-12-28')).toBe('2026-12-24');
        expect(newestNight('2027-01-19')).toBe('2027-01-15');
    });

    it('has none for no day', () => {
        [null, undefined, '', 'today', '2026-02-30', '2026-12-28T05:00:00Z'].forEach((today) => expect(newestNight(today)).toBe(''));
    });

    it('waits on every trading night after the newest scored, through the newest night', () => {
        const waiting = nightsWaiting('2027-05-21', '2027-06-24');

        expect(waiting).toHaveLength(21);
        expect(waiting[0]).toBe('2027-05-24');
        expect(waiting[waiting.length - 1]).toBe('2027-06-23');
        expect(waiting).not.toContain('2027-05-31');
        expect(waiting).not.toContain('2027-06-18');
        waiting.slice(1).forEach((night, at) => expect(night).toBe(buyDay(waiting[at])));
    });

    it('waits on just the nights whose sell day is not yet over', () => {
        const today = '2027-06-24';

        expect(sellDay('2027-05-21') < today).toBe(true);
        nightsWaiting('2027-05-21', today).forEach((night) => expect(sellDay(night) >= today).toBe(true));
    });

    it('waits across a weekend and a market holiday', () => {
        expect(nightsWaiting('2026-12-17', '2026-12-29')).toEqual(['2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28']);
        expect(nightsWaiting('2026-12-17', '2026-12-21')).toEqual(['2026-12-18']);
    });

    it('waits on none where the newest night is scored, or scored past', () => {
        expect(nightsWaiting('2027-06-23', '2027-06-24')).toEqual([]);
        expect(nightsWaiting('2026-12-18', '2026-12-21')).toEqual([]);
        expect(nightsWaiting('2027-06-24', '2027-06-24')).toEqual([]);
    });

    it('waits on none with no night scored to count from, or no today', () => {
        [null, undefined, '', 'never'].forEach((last) => expect(nightsWaiting(last, '2027-06-24')).toEqual([]));
        [null, undefined, ''].forEach((today) => expect(nightsWaiting('2027-05-21', today)).toEqual([]));
    });
});

describe('a Refiner moves model\'s trend, from its summary (#376)', () => {
    const TREND = [
        { day: '2027-06-22', acc_up: 0.66, baseline_acc_up: 0.64 },
        { day: '2027-06-23', acc_up: 0.675, baseline_acc_up: 0.65 },
    ];

    it('is each scored night\'s 20-night average beside always up\'s, as a track record\'s rows, oldest first', () => {
        const rows = refinerTrend({ status: 'live', trend: TREND });

        expect(rows).toEqual([
            { day: '2027-06-22', average: { acc_up: 0.66 }, baseline_average: { acc_up: 0.64 } },
            { day: '2027-06-23', average: { acc_up: 0.675 }, baseline_average: { acc_up: 0.65 } },
        ]);
        expect(scoreIn(rows[1].average, 'acc_up')).toBe(0.675);
        expect(scoreIn(rows[1].baseline_average, 'acc_up')).toBe(0.65);
    });

    it('keeps a night with no average as one, for its line to break at', () => {
        expect(refinerTrend({ trend: [{ day: '2027-06-23', acc_up: null, baseline_acc_up: 0.65 }] }))
            .toEqual([{ day: '2027-06-23', average: { acc_up: null }, baseline_average: { acc_up: 0.65 } }]);
    });

    it('is undefined while the summary is on its way, and null where it could not be had, as a track record is', () => {
        expect(refinerTrend(undefined)).toBeUndefined();
        expect(refinerTrend(null)).toBeNull();
    });

    it('has no rows for a summary with no trend, as before the first night is scored', () => {
        expect(refinerTrend({})).toEqual([]);
        expect(refinerTrend({ trend: null })).toEqual([]);
        expect(refinerTrend({ trend: [] })).toEqual([]);
    });
});

describe('orderTasks, with the Refiner moves after every other task of days (#376)', () => {
    const tasks = format14ListingOf().tasks;
    const byId = (a, b) => (a.id < b.id ? -1 : 1);

    it('lists them after Option picks and before Home values, as a format 16 listing sorts its tasks', () => {
        const listed = tasks.concat([REFINER]).sort(byId);

        expect(listed.map((task) => task.id)).toEqual(['home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'refiner-moves', 'weather-alerts']);
        expect(orderTasks(listed).map((task) => task.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'refiner-moves', 'home-values', 'weather-alerts']);
        expect(orderTasks(listed)[4]).toBe(REFINER);
    });

    it('lists them after every other task of days whatever the listing\'s order, one whose id sorts after theirs among them', () => {
        expect(orderTasks([REFINER].concat(tasks)).map((task) => task.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'refiner-moves', 'home-values', 'weather-alerts']);
        expect(orderTasks([REFINER, { id: 'stock-moves' }]).map((task) => task.id)).toEqual(['stock-moves', 'refiner-moves']);
        expect(orderTasks([WEATHER, REFINER, HOUSING]).map((task) => task.id)).toEqual(['refiner-moves', 'home-values', 'weather-alerts']);
        expect(orderTasks([REFINER])).toEqual([REFINER]);
    });

    it('lists every other task as it did without them', () => {
        expect(orderTasks(tasks).map((task) => task.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', 'home-values', 'weather-alerts']);
        expect(orderTasks(listingOf().tasks)).toEqual(listingOf().tasks);
        expect(orderTasks(undefined)).toEqual([]);
    });
});

//
// the Refiner moves' task as a format 17 listing names it (#376): Loss and
// Up/down AUC, which the trainer adds in its format 17, before Up/down accuracy
//
const REFINER_17 = { ...REFINER, scores: ['loss', 'auc_up', 'acc_up'] };

//
// what a Refiner moves model's score card says of Loss and Up/down AUC (#376),
// over two picks or of its one by name, and then whose the rows under it are,
// Valero's over 105 scored nights
//
const LOSS_TWO = 'How far off its chances of going up were, over both picks, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.';
const LOSS_ONE = 'How far off its chances of going up were, for Valero, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.';
const AUC_TWO = 'How well its chances rank the calls that went up above the ones that went down, over both picks on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.';
const AUC_ONE = 'How well its chances rank the calls that went up above the ones that went down, for Valero on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.';
const VALERO_ROWS = ' The rows under it are Valero’s, over all 105 scored nights. Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.';

describe('the Refiner moves\' three scores, whatever the listing names (#376)', () => {
    it('are Loss, Up/down AUC and Up/down accuracy, in that order, as their pickers name them', () => {
        expect(REFINER_SCORES).toEqual(['loss', 'auc_up', 'acc_up']);
        expect(REFINER_SCORES.map((key) => scoreOf(key).label)).toEqual(['Loss', 'Up/down AUC', 'Up/down accuracy']);
        REFINER_SCORES.forEach((key) => expect(isScore(key)).toBe(true));
    });

    it('are offered on a format 16 listing, which names Up/down accuracy alone, and on a format 17 one, which names all three', () => {
        expect(scoresFor(REFINER)).toBe(REFINER_SCORES);
        expect(scoresFor(REFINER_17)).toBe(REFINER_SCORES);
        expect(scoresBy(refinerOf(), REFINER)).toBe(REFINER_SCORES);
        expect(scoresBy(refinerOf(), REFINER_17)).toBe(REFINER_SCORES);
    });

    it('are offered whatever else the listing names, or none, for the task or a model of it', () => {
        [['acc_up', 'loss'], ['auc_beats'], ['profit_auc', 'top10_gain'], ['nonsense'], [], null, 'loss'].forEach((scores) => {
            expect(scoresFor({ ...REFINER, scores: scores })).toBe(REFINER_SCORES);
        });
        expect(scoresFor({ id: REFINERS })).toBe(REFINER_SCORES);
        expect(scoresFor({ task: REFINERS })).toBe(REFINER_SCORES);
        expect(tradesOptions(REFINER_17)).toBe(false);
        expect(tradesOptions({ ...REFINER, scores: ['profit_auc'] })).toBe(false);
    });

    it('leave every other task\'s scores as the listing names them', () => {
        expect(scoresFor({ id: 'stock-moves', scores: ['acc_up'] })).toEqual(['acc_up']);
        expect(scoresFor(TASKS[0])).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
        expect(scoresFor(null)).toEqual(['loss', 'auc_up', 'auc_beats', 'acc_up']);
        expect(scoresFor(PAIRS_TASK)).toEqual(['top10_right', 'top10_gain', 'top10_wins', 'loss']);
        expect(scoresFor(WEATHER)).toEqual(['loss']);
        expect(scoresFor(HOUSING)).toEqual(['loss']);
    });
});

describe('the score the Refiner moves\' list and pages open on (#376)', () => {
    it('is Up/down accuracy for a format 16 listing, which names it alone', () => {
        [{}, null, undefined].forEach((scores) => expect(chosenScore(scores, REFINER)).toBe('acc_up'));
        expect(chosenScore({}, REFINER, refinerOf())).toBe('acc_up');
    });

    it('is Loss for a format 17 listing, which names it first', () => {
        [{}, null, undefined].forEach((scores) => expect(chosenScore(scores, REFINER_17)).toBe('loss'));
        expect(chosenScore({}, REFINER_17, refinerOf())).toBe('loss');
    });

    it('is the first of theirs the listing names, in the listing\'s order', () => {
        expect(chosenScore({}, { ...REFINER, scores: ['auc_up', 'acc_up'] })).toBe('auc_up');
        expect(chosenScore({}, { ...REFINER, scores: ['acc_up', 'loss'] })).toBe('acc_up');
        expect(chosenScore({}, { ...REFINER, scores: ['auc_beats', 'top10_gain', 'auc_up'] })).toBe('auc_up');
    });

    it('is Up/down accuracy where the listing names none of theirs, or no scores at all', () => {
        [[], ['auc_beats'], ['nonsense'], null, 'loss'].forEach((scores) => expect(chosenScore({}, { ...REFINER, scores: scores })).toBe('acc_up'));
        expect(chosenScore({}, { id: REFINERS })).toBe('acc_up');
        expect(chosenScore({}, { id: REFINERS }, refinerOf())).toBe('acc_up');
    });

    it('is the score the reader picked, kept under the task, on either listing', () => {
        expect(scoreKeeper(refinerOf())).toBe(REFINERS);
        expect(chosenScore({ [REFINERS]: 'loss' }, REFINER)).toBe('loss');
        expect(chosenScore({ [REFINERS]: 'auc_up' }, REFINER)).toBe('auc_up');
        expect(chosenScore({ [REFINERS]: 'acc_up' }, REFINER_17)).toBe('acc_up');
        expect(chosenScore({ [REFINERS]: 'auc_up' }, REFINER_17, refinerOf())).toBe('auc_up');
        expect(chosenScore({ [REFINERS]: 'loss' }, { id: REFINERS }, refinerOf())).toBe('loss');
    });

    it('opens as the listing says where the score kept is none of theirs, or is kept under another task or the model', () => {
        expect(chosenScore({ [REFINERS]: 'top10_gain' }, REFINER)).toBe('acc_up');
        expect(chosenScore({ [REFINERS]: 'auc_beats' }, REFINER_17)).toBe('loss');
        expect(chosenScore({ [REFINERS]: 'nonsense' }, REFINER_17)).toBe('loss');
        expect(chosenScore({ direction: 'auc_up' }, REFINER)).toBe('acc_up');
        expect(chosenScore({ 'mlp-refinery-floods': 'auc_up' }, REFINER_17, refinerOf())).toBe('loss');
    });

    it('leaves every other task\'s as it was', () => {
        expect(chosenScore({}, TASKS[0])).toBe('loss');
        expect(chosenScore({ direction: 'acc_up' }, TASKS[0])).toBe('acc_up');
        expect(chosenScore({}, null)).toBe('loss');
        expect(chosenScore({}, PAIRS_TASK)).toBe('top10_right');
        expect(chosenScore({}, WEATHER)).toBe('loss');
        expect(chosenScore({}, HOUSING)).toBe('loss');
        expect(chosenScore({}, { id: 'stock-moves', scores: ['auc_up', 'acc_up'] })).toBe('auc_up');
        expect(chosenScore({ 'stock-moves': 'loss' }, { id: 'stock-moves', scores: ['acc_up'] })).toBe('acc_up');
    });
});

describe('the Refiner moves\' baselines, always up and the same model without the floods (#376)', () => {
    it('name always up on Up/down accuracy, and the same model trained without the floods on Loss and Up/down AUC', () => {
        expect(WITHOUT_FLOODS).toBe('without the floods');
        expect(refinerBaseline('acc_up')).toBe(ALWAYS_UP);
        expect(refinerBaseline('loss')).toBe(WITHOUT_FLOODS);
        expect(refinerBaseline('auc_up')).toBe(WITHOUT_FLOODS);
        expect(REFINER_SCORES.map((key) => refinerBaseline(key))).toEqual(['without the floods', 'without the floods', 'always up']);
    });

    it('name always up on any score none of theirs, or none', () => {
        ['auc_beats', 'top10_gain', 'nonsense', '', null, undefined].forEach((score) => expect(refinerBaseline(score)).toBe(ALWAYS_UP));
    });

    it('are named after the gap, as a model\'s row and score card say it', () => {
        const gapOf = (value, baseline, score) => {
            const gap = betterBy(value, baseline, score);

            return `${formatGap(gap, score)} ${standing(gap, score)} than ${refinerBaseline(score)}, ${refinerFigure(baseline, score)}`;
        };

        expect(gapOf(0.688, 0.692, 'loss')).toBe('0.004 better than without the floods, 0.692');
        expect(gapOf(0.561, 0.534, 'auc_up')).toBe('0.027 better than without the floods, 0.534');
        expect(gapOf(0.531, 0.534, 'auc_up')).toBe('0.003 worse than without the floods, 0.534');
        expect(gapOf(0.675, 0.65, 'acc_up')).toBe('2.5 pts better than always up, 65.0%');
    });

    it('say a tie as the same as without the floods, and as level with any other baseline', () => {
        expect(levelWith(WITHOUT_FLOODS)).toBe('the same as without the floods');
        expect(REFINER_SCORES.map((key) => levelWith(refinerBaseline(key)))).toEqual(['the same as without the floods', 'the same as without the floods', 'level with always up']);
        expect(levelWith('baseline')).toBe('level with baseline');
    });
});

describe('a Refiner moves model\'s figures on each of its scores (#376)', () => {
    it('print Loss and Up/down AUC to three places, and Up/down accuracy as a percent to one', () => {
        expect(refinerFigure(0.6874, 'loss')).toBe('0.687');
        expect(refinerFigure(0.6921, 'loss')).toBe('0.692');
        expect(refinerFigure(0.5612, 'auc_up')).toBe('0.561');
        expect(refinerFigure(0.5, 'auc_up')).toBe('0.500');
        expect(refinerFigure(0.571, 'acc_up')).toBe('57.1%');
        expect(refinerFigure(0, 'acc_up')).toBe('0.0%');
    });

    it('print a dash for none, as on Loss and Up/down AUC until the api gives them', () => {
        const model = refinerOf();

        REFINER_SCORES.forEach((score) => {
            [null, undefined, NaN, Infinity, '0.5'].forEach((value) => expect(refinerFigure(value, score)).toBe('–'));
        });
        expect(refinerFigure(scoreIn(model.score, 'loss'), 'loss')).toBe('–');
        expect(refinerFigure(scoreIn(model.baseline, 'auc_up'), 'auc_up')).toBe('–');
    });

    it('print a format 17 model\'s Loss and Up/down AUC, and its baseline\'s, from the listing', () => {
        const model = refinerOf({
            score: { loss: 0.6874, auc_up: 0.5612, auc_beats: null, acc_up: 0.675 },
            baseline: { loss: 0.6921, auc_up: 0.5341, auc_beats: null, acc_up: 0.65 },
        });

        expect(REFINER_SCORES.map((key) => refinerFigure(scoreIn(model.score, key), key))).toEqual(['0.687', '0.561', '67.5%']);
        expect(REFINER_SCORES.map((key) => refinerFigure(scoreIn(model.baseline, key), key))).toEqual(['0.692', '0.534', '65.0%']);
    });

    it('print a share as percentOf does, which is Up/down accuracy\'s', () => {
        [0.571, 0.47, 0, 1, null, undefined, NaN].forEach((value) => expect(percentOf(value)).toBe(refinerFigure(value, 'acc_up')));
    });

    it('print Loss and Up/down AUC as every other model\'s do, whatever the task, but for home values\' loss, to four places', () => {
        [0.6874, 0.6921, 0.5612, 0.5, 0.0004, -0.0004, 1.2345].forEach((value) => {
            ['loss', 'auc_up'].forEach((score) => {
                const printed = formatScore(value, score);

                expect(refinerFigure(value, score)).toBe(printed);
                [REFINER, REFINER_17, refinerOf(), TASKS[0], WEATHER].forEach((task) => expect(formatScore(value, score, task)).toBe(printed));
                expect(formatGap(value, score, REFINER)).toBe(formatGap(value, score));
                expect(formatTick(value, score, REFINER)).toBe(formatTick(value, score));
            });
        });
        expect(formatScore(0.6874, 'loss', REFINER)).toBe('0.687');
        expect(formatScore(0.6874, 'loss', HOUSING)).toBe('0.6874');
    });
});

describe('the notes on the Refiner moves\' Loss and Up/down AUC (#376)', () => {
    it('say what each is over a model\'s picks, and that its baseline is the same model trained without the floods', () => {
        expect(REFINER_LOSS_NOTE).toBe('How far off its chances of going up were, over its picks, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.');
        expect(REFINER_AUC_NOTE).toBe('How well its chances rank the calls that went up above the ones that went down, over its picks on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.');
    });

    it('are each score\'s note for the task or a model of it, on either listing and any hold, beside Up/down accuracy\'s', () => {
        [REFINER, REFINER_17, refinerOf(), { id: REFINERS }].forEach((task) => {
            expect(noteOf('loss', task)).toBe(REFINER_LOSS_NOTE);
            expect(noteOf('auc_up', task)).toBe(REFINER_AUC_NOTE);
            expect(noteOf('acc_up', task)).toBe(REFINER_NOTE);
            expect(noteOf('loss', task, 20)).toBe(REFINER_LOSS_NOTE);
            expect(noteOf('auc_up', task, 20, refinerOf())).toBe(REFINER_AUC_NOTE);
        });
        expect(REFINER_SCORES.map((key) => noteOf(key, REFINER))).toEqual([REFINER_LOSS_NOTE, REFINER_AUC_NOTE, REFINER_NOTE]);
    });

    it('leave a score none of theirs with its own note, and every other task\'s Loss and Up/down AUC as they were', () => {
        ['auc_beats', 'top10_gain', 'top10_wins'].forEach((key) => expect(noteOf(key, REFINER)).toBe(scoreOf(key).note));
        expect(noteOf('loss', TASKS[0])).toBe(scoreOf('loss').note);
        expect(noteOf('auc_up', TASKS[0])).toBe(scoreOf('auc_up').note);
        expect(noteOf('loss', null)).toBe(scoreOf('loss').note);
        expect(noteOf('auc_up', null)).toBe(scoreOf('auc_up').note);
        expect(noteOf('loss', WEATHER)).toBe(WEATHER_LOSS_NOTE);
        expect(noteOf('loss', HOUSING)).toBe(HOME_LOSS_NOTE);
        expect(noteOf('loss', PAIRS_TASK)).toBe(scoreOf('loss').pairsNote);
        expect(noteOf('loss', OPTIONS_TASK)).toBe(scoreOf('loss').optionsNote);
        expect(noteOf('auc_up', OPTIONS_TASK)).toBe(scoreOf('auc_up').note);
    });
});

describe('a Refiner moves model\'s score card on Loss and Up/down AUC (#376)', () => {
    it('notes over both picks what each score\'s note says, where a model has two', () => {
        expect(refinerCardNote(REFINER_PICKS, 'VLO', null, 'loss')).toBe(LOSS_TWO);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', null, 'auc_up')).toBe(AUC_TWO);
        expect(LOSS_TWO).toBe(REFINER_LOSS_NOTE.replace('over its picks', 'over both picks'));
        expect(AUC_TWO).toBe(REFINER_AUC_NOTE.replace('over its picks', 'over both picks'));
    });

    it('names a model\'s one pick in it, as gnn-refinery-floods has Valero alone', () => {
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', null, 'loss')).toBe(LOSS_ONE);
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', null, 'auc_up')).toBe(AUC_ONE);
        expect(refinerCardNote(undefined, 'VLO', null, 'loss')).toBe(LOSS_ONE);
        expect(refinerCardNote([REFINER_PICKS[1]], 'refiners5', null, 'loss')).toBe('How far off its chances of going up were, for the five refiners, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods.');
    });

    it('says whose the rows under it are, over every night scored, after it, as on Up/down accuracy', () => {
        expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO, 'loss')).toBe(`${LOSS_TWO}${VALERO_ROWS}`);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO, 'auc_up')).toBe(`${AUC_TWO}${VALERO_ROWS}`);
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', VALERO, 'loss')).toBe(`${LOSS_ONE}${VALERO_ROWS}`);
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', VALERO, 'auc_up')).toBe(`${AUC_ONE}${VALERO_ROWS}`);
        expect(refinerCardNote(REFINER_PICKS, 'refiners5', FIVE_REFINERS, 'auc_up')).toBe(`${AUC_TWO} The rows under it are the five refiners’, over all 105 scored nights. Nights next to each other share most of their 20 days, so 105 nights make 5 separate 20-day windows. About 12 fit in a year.`);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', { ...VALERO, nights: 1, windows: 0 }, 'loss')).toBe(`${LOSS_TWO} The rows under it are Valero’s, over its 1 scored night. Nights next to each other share most of their 20 days, so 1 night makes 0 separate 20-day windows. About 12 fit in a year.`);
        REFINER_SCORES.forEach((score) => expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO, score).endsWith(VALERO_ROWS)).toBe(true));
    });

    it('says nothing of the rows under it before a night is scored, or without the pick\'s figures', () => {
        [null, undefined, {}, { ...VALERO, nights: 0 }].forEach((stats) => {
            expect(refinerCardNote(REFINER_PICKS, 'VLO', stats, 'loss')).toBe(LOSS_TWO);
            expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', stats, 'auc_up')).toBe(AUC_ONE);
        });
    });

    it('names a pick it has no words of its own for by its name, or as the pick', () => {
        expect(refinerCardNote([{ id: 'XOM', name: 'Exxon Mobil' }], 'XOM', { nights: 40, windows: 2 }, 'loss'))
            .toBe('How far off its chances of going up were, for Exxon Mobil, averaged over the last 20 scored nights. Lower is better, and a 50% chance on every pick scores 0.693. The baseline is the same model trained without the floods. The rows under it are Exxon Mobil’s, over all 40 scored nights. Nights next to each other share most of their 20 days, so 40 nights make 2 separate 20-day windows. About 12 fit in a year.');
        expect(refinerCardNote(null, 'XOM', null, 'auc_up')).toBe('How well its chances rank the calls that went up above the ones that went down, for the pick on the last 20 scored nights: 0.5 is a coin flip, and higher is better. The baseline is the same model trained without the floods.');
    });

    it('is Up/down accuracy\'s, as before, on it, with no score, and on any score none of theirs', () => {
        expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO, 'acc_up')).toBe(refinerCardNote(REFINER_PICKS, 'VLO', VALERO));
        expect(refinerCardNote(REFINER_PICKS, 'VLO', VALERO, 'acc_up')).toBe(`${TWO_PICKS}${VALERO_ROWS}`);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', null, 'acc_up')).toBe(TWO_PICKS);
        expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', null, 'acc_up')).toBe(ONE_PICK);
        expect(refinerCardNote(REFINER_PICKS, 'VLO', null, undefined)).toBe(TWO_PICKS);
        ['auc_beats', 'top10_gain', 'constructor', 'toString', '', null].forEach((score) => {
            expect(refinerCardNote(REFINER_PICKS, 'VLO', null, score)).toBe(TWO_PICKS);
            expect(refinerCardNote([REFINER_PICKS[0]], 'VLO', VALERO, score)).toBe(`${ONE_PICK}${VALERO_ROWS}`);
        });
    });
});

describe('a Refiner moves model\'s trend on Loss and Up/down AUC, from its summary (#376)', () => {
    //
    // a summary's trend as the worker reads a format 17 one: each night's three
    // averages, and the same model's without the floods and always up's
    //
    const TREND_17 = [
        { day: '2027-06-22', loss: 0.689, auc_up: 0.556, acc_up: 0.66, baseline_loss: 0.693, baseline_auc_up: 0.531, baseline_acc_up: 0.64 },
        { day: '2027-06-23', loss: 0.688, auc_up: 0.561, acc_up: 0.675, baseline_loss: 0.692, baseline_auc_up: 0.534, baseline_acc_up: 0.65 },
    ];

    it('is each night\'s figure on the score beside the same model\'s without the floods, oldest first', () => {
        expect(refinerTrend({ trend: TREND_17 }, 'loss')).toEqual([
            { day: '2027-06-22', average: { loss: 0.689 }, baseline_average: { loss: 0.693 } },
            { day: '2027-06-23', average: { loss: 0.688 }, baseline_average: { loss: 0.692 } },
        ]);
        expect(refinerTrend({ trend: TREND_17 }, 'auc_up')).toEqual([
            { day: '2027-06-22', average: { auc_up: 0.556 }, baseline_average: { auc_up: 0.531 } },
            { day: '2027-06-23', average: { auc_up: 0.561 }, baseline_average: { auc_up: 0.534 } },
        ]);
    });

    it('is each night\'s Up/down accuracy beside always up\'s, as before, on it or with no score', () => {
        const rows = [
            { day: '2027-06-22', average: { acc_up: 0.66 }, baseline_average: { acc_up: 0.64 } },
            { day: '2027-06-23', average: { acc_up: 0.675 }, baseline_average: { acc_up: 0.65 } },
        ];

        expect(refinerTrend({ trend: TREND_17 }, 'acc_up')).toEqual(rows);
        expect(refinerTrend({ trend: TREND_17 })).toEqual(rows);
    });

    it('carries the score alone, which a trend line reads its rows on', () => {
        const rows = refinerTrend({ trend: TREND_17 }, 'loss');

        expect(Object.keys(rows[1].average)).toEqual(['loss']);
        expect(Object.keys(rows[1].baseline_average)).toEqual(['loss']);
        expect(scoreIn(rows[1].average, 'loss')).toBe(0.688);
        expect(scoreIn(rows[1].baseline_average, 'loss')).toBe(0.692);
        expect(scoreIn(rows[1].average, 'acc_up')).toBeNull();
    });

    it('has none on Loss and Up/down AUC on a format 16 summary\'s nights, so the line draws nothing', () => {
        const trend = [{ day: '2027-06-23', loss: null, auc_up: null, acc_up: 0.675, baseline_loss: null, baseline_auc_up: null, baseline_acc_up: 0.65 }];

        expect(refinerTrend({ trend: trend }, 'loss')).toEqual([{ day: '2027-06-23', average: { loss: null }, baseline_average: { loss: null } }]);
        expect(refinerTrend({ trend: trend }, 'auc_up')).toEqual([{ day: '2027-06-23', average: { auc_up: null }, baseline_average: { auc_up: null } }]);
        expect(refinerTrend({ trend: trend }, 'acc_up')).toEqual([{ day: '2027-06-23', average: { acc_up: 0.675 }, baseline_average: { acc_up: 0.65 } }]);
    });

    it('has none on a score a night doesn\'t give at all', () => {
        const rows = refinerTrend({ trend: [{ day: '2027-06-23', acc_up: 0.675, baseline_acc_up: 0.65 }] }, 'auc_up');

        expect(rows).toHaveLength(1);
        expect(rows[0].day).toBe('2027-06-23');
        expect(scoreIn(rows[0].average, 'auc_up')).toBeNull();
        expect(scoreIn(rows[0].baseline_average, 'auc_up')).toBeNull();
    });

    it('is undefined while the summary is on its way, null where it could not be had, and no rows without a trend, on any score', () => {
        REFINER_SCORES.forEach((score) => {
            expect(refinerTrend(undefined, score)).toBeUndefined();
            expect(refinerTrend(null, score)).toBeNull();
            expect(refinerTrend({}, score)).toEqual([]);
            expect(refinerTrend({ trend: null }, score)).toEqual([]);
        });
    });
});

//
// the Chip equipment moves (#393), whose one model the fixtures give at four
// moments, by how many nights have a 3-day result: before its first, with 2 and
// none on 5 days yet, with 12 and no buy call among them, and with 87, of which
// 18 are buy calls
//
const CHIP_MOMENTS = [0, 2, 12, 87];

//
// from format 21 on its listing, its record and its summary have a 20-day hold too
// (#395), and two moments more tell its stages apart: 18, with its first 20-day
// result, and 27, with 10 of them and none with a buy call, while 3 and 5 days
// have some
//
const LONG_MOMENTS = [0, 2, 12, 18, 27, 87];

//
// the model's holds, by the format of its listing: without the 20-day hold, and
// with it
//
const CHIP_FORMATS = [[20, [3, 5]], [21, [3, 5, 20]]];

//
// the lines its holds have, on /model and on its model's page alike, and its two
// scores' notes, as the issue gives them
//
const THREE_LINE = '3-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 3 trading days later, and their four gains averaged.';
const FIVE_LINE = '5-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 5 trading days later, and their four gains averaged.';
const TWENTY_LINE = '20-day hold: Applied Materials, KLA, Lam Research and Teradyne are each bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later, and their four gains averaged.';
const GAIN_NOTE = 'The four’s average gain on the nights with a buy call, over every scored night since it started. Higher is better. It’s set beside buying the four every night.';
const WINS_NOTE = 'The share of the nights with a buy call on which the four, averaged, made money, over every scored night since it started. Higher is better. It’s set beside buying the four every night.';

describe('the Chip equipment moves, a task of their own (#393)', () => {
    it('are told by their id, a task by its `id` and a model by its `task`', () => {
        expect(CHIP_MOVES).toBe('chip-moves');
        expect(inChips(CHIP_TASK)).toBe(true);
        expect(inChips({ id: CHIP_MOVES })).toBe(true);
        expect(inChips({ task: CHIP_MOVES })).toBe(true);
        CHIP_MOMENTS.forEach((nights) => expect(inChips(chipModelOf({ nights: nights }))).toBe(true));
    });

    it('are no other task, and no other task or model is of theirs, nor nothing', () => {
        [modelOf(), TASKS[0], OPTIONS_TASK, PAIRS_TASK, pairsModelOf(), REFINER, refinerOf(), MINUTES, WEATHER, HOUSING, { name: CHIP_MOVES }, {}].forEach((source) => {
            expect(inChips(source)).toBe(false);
        });
        [null, undefined].forEach((source) => expect(inChips(source)).toBe(false));
        [CHIP_TASK, chipModelOf()].forEach((source) => {
            [inRefiners, inPairs, inWeeks, inMonths, inMinutes, tradesOptions].forEach((told) => expect(told(source)).toBe(false));
        });
    });

    it('count days, their nights being trading days, and say so in the pill until 20 are scored on 3 days', () => {
        expect(periodOf(CHIP_TASK)).toBe('day');
        expect(periodOf(chipModelOf())).toBe('day');
        expect(CHIP_MOMENTS.map((nights) => statusLabel(chipModelOf({ nights: nights })))).toEqual(['New', 'New · day 2 of 20', 'New · day 12 of 20', 'Live']);
        expect(statusLabel(chipModelOf({ scored_days: 19 }))).toBe('New · day 19 of 20');
        expect(statusLabel(chipModelOf({ scored_days: 20 }))).toBe('Live');
    });

    it('went live the day after its first night, as a formula, which never trains', () => {
        expect(wentLiveOn(chipModelOf())).toBe('2026-12-29');
        expect(isFormula(chipModelOf())).toBe(true);
        expect(NEVER_TRAINS).toBe('a formula: it never trains');
    });
});

describe('the Chip equipment moves\' two scores (#393)', () => {
    it('are the gain per buy call and the share of buy calls that made money: higher is better, and compared across no tasks', () => {
        const [gain, wins] = CHIP_SCORES.map(scoreOf);

        expect(CHIP_SCORES).toEqual(['call_gain', 'call_wins']);
        expect([gain.key, gain.label, gain.lower, gain.share, gain.places, gain.plus]).toEqual(['call_gain', 'Gain per buy call', false, true, 2, true]);
        expect([wins.key, wins.label, wins.lower, wins.share, wins.places, wins.plus]).toEqual(['call_wins', 'Buy calls that made money', false, true, undefined, undefined]);
        [gain, wins].forEach((score) => {
            expect(score.across).toBeUndefined();
            expect(score.options).toBeUndefined();
            expect(isScore(score.key)).toBe(true);
            expect(isScore(`${score.key}_3d`)).toBe(false);
        });
        expect(sharedScores([CHIP_TASK, STOCKS])).toEqual([]);
        expect(sharedScores([STOCKS, CHIP_TASK])).toEqual([]);
        expect(sharedScores([OPTIONS_TASK, CHIP_TASK])).toEqual([]);
    });

    it('are all its list and its model\'s page offer, opening on the gain, and keeping a picked one', () => {
        expect(scoresFor(CHIP_TASK)).toEqual(CHIP_SCORES);
        expect(scoresBy(chipModelOf(), CHIP_TASK)).toEqual(CHIP_SCORES);
        expect(chosenScore({}, CHIP_TASK)).toBe('call_gain');
        expect(chosenScore({}, CHIP_TASK, chipModelOf())).toBe('call_gain');
        expect(chosenScore({ [CHIP_MOVES]: 'call_wins' }, CHIP_TASK, chipModelOf())).toBe('call_wins');
        expect(chosenScore({ [CHIP_MOVES]: 'loss', 'next-day-move': 'acc_up' }, CHIP_TASK)).toBe('call_gain');
    });

    it('print a gain to two places with its sign, and with none where it prints as zero', () => {
        expect(formatScore(0.0098, 'call_gain')).toBe('+0.98%');
        expect(formatScore(0.0098, 'call_gain', CHIP_TASK)).toBe('+0.98%');
        expect(formatScore(0.005, 'call_gain')).toBe('+0.50%');
        expect(formatScore(-0.0033, 'call_gain')).toBe('−0.33%');
        expect(formatScore(0.1234, 'call_gain')).toBe('+12.34%');
        [0, -0, 0.00004, -0.00004].forEach((value) => expect(formatScore(value, 'call_gain')).toBe('0.00%'));
        [null, undefined, NaN, '0.0098'].forEach((value) => expect(formatScore(value, 'call_gain')).toBe('–'));
    });

    it('print a share to one place, with no sign', () => {
        expect(formatScore(0.6667, 'call_wins')).toBe('66.7%');
        expect(formatScore(0.6207, 'call_wins', CHIP_TASK)).toBe('62.1%');
        expect(formatScore(1, 'call_wins')).toBe('100.0%');
        expect(formatScore(0, 'call_wins')).toBe('0.0%');
        expect(formatScore(null, 'call_wins')).toBe('–');
    });

    it('say how far they are from every night\'s in points, and which way', () => {
        const { score, baseline } = chipModelOf();
        const saysOf = (key) => {
            const gap = betterBy(score[key], baseline[key], key);

            return `${formatGap(gap, key)} ${standing(gap, key)} than ${EVERY_NIGHT}, ${formatScore(baseline[key], key)}`;
        };

        expect(EVERY_NIGHT).toBe('every night');
        expect(saysOf('call_gain')).toBe('0.48 pts better than every night, +0.50%');
        expect(saysOf('call_wins')).toBe('4.6 pts better than every night, 62.1%');
        expect(standing(betterBy(0.002, 0.005, 'call_gain'), 'call_gain')).toBe('worse');
        expect(standing(betterBy(0.00501, 0.005, 'call_gain'), 'call_gain')).toBe('level');
        expect(levelWith(EVERY_NIGHT)).toBe('level with every night');
    });

    it('have no plus sign on an axis', () => {
        expect(formatTick(0.01, 'call_gain')).toBe('1%');
        expect(formatTick(0, 'call_gain')).toBe('0%');
        expect(formatTick(-0.01, 'call_gain')).toBe('−1%');
        expect(formatTick(0.5, 'call_wins')).toBe('50%');
    });

    it('leave every other score with no plus sign, the top 10\'s gain among them', () => {
        expect(formatScore(0.0098, 'top10_gain')).toBe('0.98%');
        expect(formatScore(-0.0098, 'top10_gain')).toBe('−0.98%');
        expect(KNOWN_SCORES.filter((score) => formatScore(0.5, score.key).startsWith('+')).map((score) => score.key)).toEqual(['call_gain']);
    });

    it('have one note each, the same on every hold or none, for the task or its model', () => {
        [null, 3, 5, 20].forEach((hold) => {
            [CHIP_TASK, chipModelOf(), chipModelOf({ format: 21 })].forEach((source) => {
                expect(noteOf('call_gain', source, hold)).toBe(GAIN_NOTE);
                expect(noteOf('call_wins', source, hold)).toBe(WINS_NOTE);
            });
        });
    });
});

describe('the Chip equipment moves\' holds: 3 days, 5 (#393) and 20 (#395)', () => {
    it('are 3 days and then the stock models\' own 5 and 20, with no Combined', () => {
        expect(CHIP_HOLDS).toEqual([{ days: 3, label: '3 days' }, { days: 5, label: '5 days' }, { days: 20, label: '20 days' }]);
        expect(CHIP_HOLDS[1]).toBe(HOLDS[1]);
        expect(CHIP_HOLDS[2]).toBe(HOLDS[2]);
        expect(holdsFor(CHIP_TASK)).toBe(CHIP_HOLDS);
    });

    it('are no other task\'s: none is offered 3 days, and each is offered the holds it was', () => {
        expect(HOLDS.map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsFor(TASKS[0]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(OPTIONS_TASK)).toBe(HOLDS);
        expect(holdsFor(PAIRS_TASK)).toBe(PAIR_HOLDS);
        expect(holdsFor(REFINER).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(MINUTES)).toBe(MINUTE_HOLDS);
        expect(holdsFor(HOUSING)).toBe(MONTH_HOLDS);
        expect(holdsFor(WEATHER)).toBe(WEEK_HOLDS);
    });

    it('make 3 days a hold the pages know, keyed, labeled and named as any hold of days', () => {
        expect(isHold(3)).toBe(true);
        expect([isMonthHold(3), isMinuteHold(3), isWeekHold(3)]).toEqual([false, false, false]);
        expect(holdKey(3)).toBe('3d');
        expect(holdLabel(3)).toBe('3 days');
        expect(holdName(3)).toBe('3-day hold');
        expect(NAMED_HOLDS).not.toContain(3);
        expect(CHIP_SCORES.map((key) => columnOf(key, 3))).toEqual(['call_gain_3d', 'call_wins_3d']);
        expect(CHIP_SCORES.map((key) => columnOf(key, 5))).toEqual(['call_gain_5d', 'call_wins_5d']);
        expect(CHIP_SCORES.map((key) => columnOf(key, 20))).toEqual(['call_gain_20d', 'call_wins_20d']);
        expect(CHIP_SCORES.map((key) => columnOf(key))).toEqual(CHIP_SCORES);
    });

    it('name 3 days beside a score on a page, and not in /model\'s labels, whose scores are its own', () => {
        expect(namedHold(3)).toBe(', 3-day hold');
        expect(namedHold(3, true)).toBe('');
        expect(namedHold(5)).toBe(', 5-day hold');
        expect(namedHold(5, true)).toBe(', 5-day hold');
        expect(namedHold(20, true)).toBe(', 20-day hold');
        expect(namedHold(1, true)).toBe('');
    });

    it('are a model\'s from its listing, 3 days first at every moment, and 20 days only where the listing gives it', () => {
        CHIP_FORMATS.forEach(([format, holds]) => {
            LONG_MOMENTS.forEach((nights) => {
                const model = chipModelOf({ nights: nights, format: format });

                expect(listedHolds(model)).toEqual(CHIP_HOLDS.filter((hold) => holds.includes(hold.days)));
                expect(holdsAmong([model])).toEqual(listedHolds(model));
            });
        });
    });

    it('stand among every task\'s by their length, 3 days between 1 and 5', () => {
        CHIP_FORMATS.forEach(([format]) => {
            expect(holdsAmong([chipModelOf({ format: format }), heldModelOf()]).map((hold) => hold.days)).toEqual([1, 3, 5, 20, COMBINED]);
        });
        expect(holdsAmong([heldModelOf()]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        [format20ListingOf(), format21ListingOf()].forEach((listing) => {
            expect(holdsAmong(listing.models).map((hold) => hold.days))
                .toEqual([1, 3, 5, 20, 30, COMBINED, '1m', '3m', '12m', '5m', '15m', '30m', '2w']);
        });
    });

    it('leave every other model\'s holds as they were, in a listing with the 20-day hold and in one without it (#395)', () => {
        [format20ListingOf(), format21ListingOf()].forEach((listing) => {
            const holdsOn = (task) => listing.models.filter((model) => model.task === task).map((model) => listedHolds(model).map((hold) => hold.days));

            expect(holdsOn('next-day-move')).toContainEqual([1, 5, 20, COMBINED]);
            [
                ['option-picks', [1, 5, 20]],
                [PAIRS, [20, 30]],
                [REFINERS, [20]],
                [MINUTE_MOVES, ['5m', '15m', '30m']],
                [HOME_VALUES, ['1m', '3m', '12m']],
                [WEATHER_ALERTS, ['2w']],
            ].forEach(([task, holds]) => {
                expect(holdsOn(task).length).toBeGreaterThan(0);
                holdsOn(task).forEach((theirs) => expect(theirs).toEqual(holds));
            });
        });
    });

    it('have both scores each, and the listing\'s own are the 3-day hold\'s', () => {
        CHIP_FORMATS.forEach(([format, holds]) => {
            const model = chipModelOf({ format: format });

            holds.forEach((hold) => {
                CHIP_SCORES.forEach((key) => {
                    expect(hasScore(model, key, hold)).toBe(true);
                    expect(scoreOnHold(key, hold)).toBe(key);
                });
            });
            CHIP_SCORES.forEach((key) => {
                expect(scoreIn(scoresOn(model, 3).score, key)).toBe(model.score[key]);
                expect(scoreIn(scoresOn(model, 3).baseline, key)).toBe(model.baseline[key]);
            });
            expect([scoresOn(model, 3).days, scoresOn(model, 5).days, model.scored_days]).toEqual([87, 85, 87]);
            expect(CHIP_SCORES.map((key) => formatScore(scoreIn(scoresOn(model, 5).score, key), key))).toEqual(['+1.35%', '61.1%']);
        });
    });

    it('have scores of their own on 20 days, over fewer nights, and none on it without it in the listing (#395)', () => {
        const on = scoresOn(chipModelOf({ format: 21 }), 20);

        expect([on.hold, on.days]).toEqual([20, 70]);
        expect(CHIP_SCORES.map((key) => formatScore(scoreIn(on.score, key), key))).toEqual(['+3.31%', '78.6%']);
        expect(CHIP_SCORES.map((key) => formatScore(scoreIn(on.baseline, key), key))).toEqual(['+1.42%', '67.1%']);
        expect(scoresOn(chipModelOf(), 20).hold).toBeNull();
    });

    it('come in 4, 6 and 21 trading days after the night, on their sell days', () => {
        expect(CHIP_HOLDS.map((hold) => resultDays(CHIP_TASK, hold.days))).toEqual([4, 6, 21]);
        CHIP_HOLDS.forEach((hold) => {
            expect(tradingDaysAfter('2026-12-28', resultDays(CHIP_TASK, hold.days))).toBe(sellDay('2026-12-28', hold.days));
        });
    });

    it('are a track record\'s by its 3-day columns, before its first 5-day result too, and never a stock model\'s 1 day or Combined', () => {
        [2, 12, 87].forEach((nights) => expect(holdsOf(chipTrackOf({ nights: nights }))).toEqual(CHIP_HOLDS.slice(0, 2)));
        expect(holdsOf(chipTrackOf({ nights: 0 }))).toEqual([]);
        expect(holdsOf([{ day: '2026-12-28', score: { call_gain: null, call_gain_3d: null } }])).toEqual([CHIP_HOLDS[0]]);
    });

    it('are three in a record with 20-day columns, before its first 20-day result too, with the call options\' or without them (#395)', () => {
        [2, 12, 87].forEach((nights) => {
            [true, false].forEach((options) => {
                expect(holdsOf(chipTrackOf({ nights: nights, format: 21, options: options }))).toEqual(CHIP_HOLDS);
            });
        });
        expect(holdsOf(chipTrackOf({ nights: 0, format: 21 }))).toEqual([]);
    });

    it('leave every other record\'s holds as they were', () => {
        expect(holdsOf(heldTrackOf(20)).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsOf(optionsTrackOf()).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsOf(pairsRecordOf()).map((hold) => hold.days)).toEqual([20, 30]);
        expect(holdsOf(minutesTrackOf()).map((hold) => hold.days)).toEqual(MINUTE_KEYS);
        expect(holdsOf(monthRowsOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsOf(trackOf())).toEqual([]);
    });

    it('say when the four are bought and sold, on /model and on the model\'s page alike', () => {
        [CHIP_TASK, chipModelOf(), chipModelOf({ format: 21 })].forEach((source) => {
            [holdLine, listLine].forEach((lineOf) => {
                expect(lineOf(source, 3)).toBe(THREE_LINE);
                expect(lineOf(source, 5)).toBe(FIVE_LINE);
                expect(lineOf(source, 20)).toBe(TWENTY_LINE);
            });
        });
    });

    it('note how long the four are held, with no Combined, and what a grayed-out hold waits on', () => {
        expect(holdNote(CHIP_TASK)).toBe('How long the four are held before they’re sold.');
        expect(holdNote(CHIP_TASK, true)).toBe('How long the four are held before they’re sold. A hold is grayed out until its first results come in.');
    });

    it('leave every other task\'s line and note as they were', () => {
        expect(holdLine(PAIRS_TASK, 20)).toBe('20-day hold: the call and the put are bought at the 9:40 AM ask on the next trading day and sold at the 3:40 PM bid 20 trading days later.');
        expect(listLine(TASKS[0], 5)).toBe('5-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 5 trading days later. Each result comes in 6 trading days after its prediction.');
        expect(listLine(REFINER, 20)).toBe(REFINER_LINE);
        expect(holdNote(TASKS[0])).toBe('How long each stock is held before it’s sold. Combined is the average of the three.');
        expect(holdNote(OPTIONS_TASK)).toBe('How long each option is held before it’s sold.');
        expect(holdNote(PAIRS_TASK)).toBe('How long each pair is held before it’s sold.');
    });
});

describe('hasOptionsHold, whether the holds have the one scored with call options too (#395)', () => {
    it('is true of a model\'s holds where its listing gives it 20 days, before that hold\'s first result too', () => {
        expect(OPTIONS_HOLD).toBe(20);
        expect(hasOptionsHold(CHIP_HOLDS)).toBe(true);
        LONG_MOMENTS.forEach((nights) => expect(hasOptionsHold(listedHolds(chipModelOf({ nights: nights, format: 21 })))).toBe(true));
    });

    it('is false of a model\'s without it, at every moment, and of no holds', () => {
        LONG_MOMENTS.forEach((nights) => expect(hasOptionsHold(listedHolds(chipModelOf({ nights: nights })))).toBe(false));
        expect(hasOptionsHold(CHIP_HOLDS.slice(0, 2))).toBe(false);
        expect(hasOptionsHold([])).toBe(false);
    });
});

describe('the stage a Chip equipment moves model is in, on each hold (#393)', () => {
    const stagesOf = (nights) => [3, 5].map((hold) => chipStage(chipModelOf({ nights: nights }), hold));

    it('is waiting before a hold\'s first result, which 5 days can be while 3 days has two', () => {
        expect(stagesOf(0)).toEqual(['waiting', 'waiting']);
        expect(stagesOf(2)).toEqual(['no-call', 'waiting']);
    });

    it('is no call while nights are scored and none has a buy call, and scored from the first that has', () => {
        expect(stagesOf(12)).toEqual(['no-call', 'no-call']);
        expect(stagesOf(87)).toEqual(['scored', 'scored']);
    });

    it('is the 3-day hold\'s for no hold, whose scores are the listing\'s own', () => {
        expect(CHIP_MOMENTS.map((nights) => chipStage(chipModelOf({ nights: nights })))).toEqual(['waiting', 'no-call', 'no-call', 'scored']);
    });

    it('is scored where every buy call lost money, a gain below zero and a share of none being numbers', () => {
        const lost = { days: 9, score: { call_gain: -0.012, call_wins: 0 }, baseline: { call_gain: 0.001, call_wins: 0.5 } };

        expect(chipStage(chipModelOf({ holds: { '3d': lost, '5d': { days: 0, score: null, baseline: null } } }), 3)).toBe('scored');
    });

    it('is one of the three on 20 days too, and can be waiting or no call there while 3 and 5 days are ahead of it (#395)', () => {
        const stages = LONG_MOMENTS.map((nights) => [3, 5, 20].map((hold) => chipStage(chipModelOf({ nights: nights, format: 21 }), hold)));

        expect(stages).toEqual([
            ['waiting', 'waiting', 'waiting'],
            ['no-call', 'waiting', 'waiting'],
            ['no-call', 'no-call', 'waiting'],
            ['no-call', 'no-call', 'no-call'],
            ['scored', 'scored', 'no-call'],
            ['scored', 'scored', 'scored'],
        ]);
        LONG_MOMENTS.forEach((nights, at) => expect(stages[at].slice(0, 2)).toEqual(stagesOf(nights)));
    });

    it('is the call options\' own by their numbers, handed as the hold\'s (#395)', () => {
        const optionsStage = (nights) => {
            const { options } = chipSummaryOf({ nights: nights, format: 21 }).averages.holds['20d'];

            return chipStage({ holds: { '20d': options } }, OPTIONS_HOLD);
        };

        expect(LONG_MOMENTS.map(optionsStage)).toEqual(['waiting', 'waiting', 'waiting', 'no-call', 'no-call', 'scored']);
    });

    it('grays a hold past the first out of the list\'s picker until its first result, and never 3 days', () => {
        const emptyAt = (nights, format, rows) => {
            const model = chipModelOf({ nights: nights, format: format });

            return emptyHolds(model, rows, listedHolds(model));
        };

        expect(LONG_MOMENTS.map((nights) => emptyAt(nights, 20))).toEqual([[5], [5], [], [], [], []]);
        expect(LONG_MOMENTS.map((nights) => emptyAt(nights, 21))).toEqual([[5, 20], [5, 20], [20], [], [], []]);
        CHIP_FORMATS.forEach(([format]) => {
            LONG_MOMENTS.forEach((nights) => {
                expect(emptyAt(nights, format, chipTrackOf({ nights: nights, format: format }))).toEqual(emptyAt(nights, format));
            });
        });
    });
});

describe('a Chip equipment moves model\'s counts and gains, in words (#393)', () => {
    it('counts its nights, one as one and thousands set apart', () => {
        expect(nightsWords(87)).toBe('87 nights');
        expect(nightsWords(1)).toBe('1 night');
        expect(nightsWords(0)).toBe('0 nights');
        expect(nightsWords(1004)).toBe('1,004 nights');
        [null, undefined, 1.5, '87'].forEach((count) => expect(nightsWords(count)).toBe('–'));
    });

    it('says how many had a buy call, and the nights alone until the summary says how many', () => {
        expect(buyCallsLine(18, 87)).toBe('18 buy calls in 87 nights');
        expect(buyCallsLine(1, 13)).toBe('1 buy call in 13 nights');
        expect(buyCallsLine(0, 1)).toBe('0 buy calls in 1 night');
        expect(buyCallsLine(1020, 5040)).toBe('1,020 buy calls in 5,040 nights');
        expect(buyCallsLine(null, 87)).toBe('87 nights so far');
        expect(buyCallsLine(undefined, 1)).toBe('1 night so far');
    });

    it('says the same of the buy calls the summary counts on each hold', () => {
        const { averages } = chipSummaryOf();

        expect(buyCallsLine(averages.holds['3d'].call_nights, scoresOn(chipModelOf(), 3).days)).toBe('18 buy calls in 87 nights');
        expect(buyCallsLine(averages.holds['5d'].call_nights, scoresOn(chipModelOf(), 5).days)).toBe('18 buy calls in 85 nights');
    });

    it('says the same on 20 days, whose newest buy calls aren\'t in yet (#395)', () => {
        const { averages } = chipSummaryOf({ format: 21 });
        const model = chipModelOf({ format: 21 });

        expect([3, 5, 20].map((hold) => buyCallsLine(averages.holds[holdKey(hold)].call_nights, scoresOn(model, hold).days)))
            .toEqual(['18 buy calls in 87 nights', '18 buy calls in 85 nights', '14 buy calls in 70 nights']);
    });

    it('says no buy call is scored yet, and in how many nights', () => {
        expect(noCallLine(12)).toBe('No buy call scored yet, in 12 nights');
        expect(noCallLine(1)).toBe('No buy call scored yet, in 1 night');
    });

    it('prints a gain with its sign, to two places or as many as asked for', () => {
        expect(formatGain(0.0098)).toBe('+0.98%');
        expect(formatGain(0.024995)).toBe('+2.50%');
        expect(formatGain(0.018, 1)).toBe('+1.8%');
        expect(formatGain(-0.012175, 1)).toBe('−1.2%');
        expect(formatGain(0)).toBe('0.00%');
        expect(formatGain(-0.0004, 1)).toBe('0.0%');
        [null, undefined, NaN, '0.0098'].forEach((value) => expect(formatGain(value)).toBe('–'));
        [0.0098, -0.0033, 0, 0.1234].forEach((value) => expect(formatGain(value)).toBe(formatScore(value, 'call_gain')));
    });

    it('prints a share of its test on past years to a whole percent', () => {
        expect(formatShare(0.598639)).toBe('60%');
        expect(formatShare(0.772727)).toBe('77%');
        expect(formatShare(0)).toBe('0%');
        expect(formatShare(1)).toBe('100%');
        [null, undefined, NaN, '0.6'].forEach((value) => expect(formatShare(value)).toBe('–'));
    });
});

describe('a Chip equipment moves call\'s days (#393)', () => {
    it('sell the four 3 and 5 trading days after the buy day, passing over New Year\'s Day', () => {
        expect(buyDay('2026-12-28')).toBe('2026-12-29');
        expect(sellDay('2026-12-28', 3)).toBe('2027-01-04');
        expect(sellDay('2026-12-28', 5)).toBe('2027-01-06');
        expect([3, 5].map((hold) => weekDay(sellDay('2026-12-28', hold)))).toEqual(['Mon, Jan 4', 'Wed, Jan 6']);
    });

    it('sell past a weekend, and past Martin Luther King, Jr. Day', () => {
        expect(buyDay('2027-05-07')).toBe('2027-05-10');
        expect([3, 5].map((hold) => sellDay('2027-05-07', hold))).toEqual(['2027-05-13', '2027-05-17']);
        expect(sellDay('2027-04-30', 5)).toBe('2027-05-10');
        expect([3, 5].map((hold) => sellDay('2027-01-13', hold))).toEqual(['2027-01-20', '2027-01-22']);
        expect(sellDay('', 3)).toBe('');
        expect(sellDay(null, 5)).toBe('');
    });

    it('sell 20 trading days after the buy day on 20 days, passing over the holidays between them (#395)', () => {
        expect(sellDay('2026-12-28', 20)).toBe('2027-01-28');
        expect(sellDay('2027-05-07', 20)).toBe('2027-06-08');
        expect(['2026-12-28', '2027-05-07'].map((night) => weekDay(sellDay(night, 20)))).toEqual(['Thu, Jan 28', 'Tue, Jun 8']);
    });

    it('leave a Refiner moves call\'s sell day 21 trading days after its night, with no hold given', () => {
        ['2026-12-21', '2026-12-28', '2027-05-21'].forEach((night) => {
            expect(sellDay(night)).toBe(tradingDaysAfter(night, RESULT_NIGHTS));
            expect(sellDay(night, 20)).toBe(sellDay(night));
        });
        expect(sellDay('2026-12-21')).toBe('2027-01-22');
    });

    it('bring its first result in on Mon, Jan 4 on 3 days, or for no hold, and on Wed, Jan 6 on 5', () => {
        CHIP_MOMENTS.forEach((nights) => {
            const model = chipModelOf({ nights: nights });

            expect(firstNight(model)).toBe('2026-12-28');
            expect(firstCallResult(model)).toBe('2027-01-04');
            expect(firstCallResult(model, null)).toBe('2027-01-04');
            expect(firstCallResult(model, 3)).toBe('2027-01-04');
            expect(firstCallResult(model, 5)).toBe('2027-01-06');
        });
        expect(firstCallResult({ task: CHIP_MOVES }, 3)).toBeNull();
    });

    it('bring its first 20-day result in on Thu, Jan 28, at every moment (#395)', () => {
        LONG_MOMENTS.forEach((nights) => {
            const model = chipModelOf({ nights: nights, format: 21 });

            expect(CHIP_HOLDS.map((hold) => firstCallResult(model, hold.days))).toEqual(['2027-01-04', '2027-01-06', '2027-01-28']);
            expect(firstCallResult(model)).toBe('2027-01-04');
        });
        expect(firstCallResult({ task: CHIP_MOVES }, 20)).toBeNull();
    });

    it('leave a Refiner moves model\'s first result as it was, whatever the hold', () => {
        [undefined, null, 3, 5, 20].forEach((hold) => expect(firstCallResult(refinerOf(), hold)).toBe('2027-01-22'));
    });

    it('leave the nights after the newest with a result on the hold not in yet, two more on 5 days than on 3', () => {
        const rows = chipTrackOf();
        const waitingOn = (hold) => nightsWaiting(rows.filter((row) => rowScored(row, 'call_gain', hold)).pop().day, chipToday());

        expect(newestNight(chipToday())).toBe('2027-05-07');
        expect(waitingOn(3)).toEqual(['2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
        expect(waitingOn(5)).toEqual(['2027-04-30', '2027-05-03'].concat(waitingOn(3)));
        [3, 5].forEach((hold) => waitingOn(hold).forEach((night) => expect(sellDay(night, hold) >= chipToday()).toBe(true)));
    });

    it('leave the newest 21 nights not in yet on 20 days, Fri, Apr 9 to Fri, May 7 (#395)', () => {
        const rows = chipTrackOf({ format: 21 });
        const lastOn = (hold) => rows.filter((row) => rowScored(row, 'call_gain', hold)).pop().day;
        const waiting = nightsWaiting(lastOn(20), chipToday());

        expect(lastOn(20)).toBe('2027-04-08');
        expect(waiting).toHaveLength(21);
        expect([waiting[0], waiting[20]]).toEqual(['2027-04-09', '2027-05-07']);
        waiting.forEach((night) => expect(sellDay(night, 20) >= chipToday()).toBe(true));
        expect(sellDay(lastOn(20), 20) < chipToday()).toBe(true);
        expect([3, 5].map((hold) => nightsWaiting(lastOn(hold), chipToday()).length)).toEqual([4, 6]);
    });
});

describe('rowScored, whether a day has a result for a score (#393)', () => {
    const rows = chipTrackOf();
    const rowOf = (day) => rows.find((row) => row.day === day);

    it('is true of a Chip equipment moves night with a buy call, and of one without, on both scores', () => {
        CHIP_SCORES.forEach((key) => {
            [null, 3, 5].forEach((hold) => {
                expect(rowScored(rowOf('2027-04-19'), key, hold)).toBe(true);
                expect(rowScored(rowOf('2027-04-29'), key, hold)).toBe(true);
            });
        });
        expect(scoreIn(rowOf('2027-04-29').score, 'call_gain_3d')).toBeNull();
    });

    it('is false of one with no result on the hold yet, and true on the hold it has', () => {
        ['2027-04-30', '2027-05-03'].forEach((day) => {
            expect([null, 3, 5].map((hold) => rowScored(rowOf(day), 'call_gain', hold))).toEqual([true, true, false]);
        });
        expect(rowScored({ day: '2027-04-28', score: {}, baseline: { call_gain: null, call_gain_3d: null } }, 'call_gain', 3)).toBe(false);
    });

    it('is true on 20 days once the night\'s own are in, with a buy call or without one, and never in a record without them (#395)', () => {
        const longRows = chipTrackOf({ format: 21 });
        const scoredOn = (day, key) => [null, 3, 5, 20].map((hold) => rowScored(longRows.find((row) => row.day === day), key, hold));

        CHIP_SCORES.forEach((key) => {
            expect(scoredOn('2027-04-01', key)).toEqual([true, true, true, true]);
            expect(scoredOn('2027-04-08', key)).toEqual([true, true, true, true]);
            expect(scoredOn('2027-04-09', key)).toEqual([true, true, true, false]);
            expect(scoredOn('2027-05-03', key)).toEqual([true, true, false, false]);
            rows.forEach((row) => expect(rowScored(row, key, 20)).toBe(false));
        });
        expect(['2027-04-01', '2027-04-08'].map((day) => longRows.find((row) => row.day === day).call)).toEqual(['buy', null]);
    });

    it('goes by the day\'s own score on every other score, whatever its baseline has', () => {
        const row = { day: '2026-09-28', score: { loss: 0.98, loss_5d: null, top10_gain: null }, baseline: { loss: 1, loss_5d: 1.01, top10_gain: 0.002 } };

        expect(rowScored(row, 'loss')).toBe(true);
        expect(rowScored(row, 'loss', 5)).toBe(false);
        expect(rowScored(row, 'top10_gain')).toBe(false);
        heldTrackOf(20, { five: 6, top: 3 }).forEach((day) => {
            ['loss', 'top10_gain'].forEach((key) => {
                [1, 5, 20].forEach((hold) => expect(rowScored(day, key, hold)).toBe(scoreIn(day.score, columnOf(key, hold)) !== null));
            });
        });
    });

    it('is false of no day, and of one with neither its scores nor its baseline\'s', () => {
        [null, undefined, { day: '2027-05-03' }].forEach((row) => {
            ['call_gain', 'loss'].forEach((key) => expect(rowScored(row, key, 3)).toBe(false));
        });
    });
});

describe('daysWaiting, on a Chip equipment moves model\'s record (#393)', () => {
    it('are the newest two nights on 5 days and none on 3, a night with no buy call having its result', () => {
        CHIP_SCORES.forEach((key) => {
            expect(daysWaiting(chipTrackOf(), key, 5)).toEqual(['2027-04-30', '2027-05-03']);
            expect(daysWaiting(chipTrackOf(), key, 3)).toEqual([]);
            expect(daysWaiting(chipTrackOf({ nights: 12 }), key, 5)).toEqual(['2027-01-12', '2027-01-13']);
            expect(daysWaiting(chipTrackOf({ nights: 12 }), key, 3)).toEqual([]);
        });
    });

    it('are every night while the hold has no result, and none before the first night has one', () => {
        expect(daysWaiting(chipTrackOf({ nights: 2 }), 'call_gain', 5)).toEqual(['2026-12-28', '2026-12-29']);
        expect(daysWaiting(chipTrackOf({ nights: 2 }), 'call_gain', 3)).toEqual([]);
        expect(daysWaiting(chipTrackOf({ nights: 0 }), 'call_gain', 5)).toEqual([]);
    });

    it('leave out a night that came in with none of the four\'s gains, which has no result but isn\'t on its way', () => {
        const none = { call_gain: null, call_wins: null, call_gain_3d: null, call_wins_3d: null, call_gain_5d: null, call_wins_5d: null };
        const emptied = (rows, day, counts) => rows.map((row) => (row.day === day ? { ...row, ...counts, score: none, baseline: none } : row));
        const newest = emptied(chipTrackOf(), '2027-05-03', { stocks: 0, stocks_3d: 0 });
        const older = emptied(chipTrackOf(), '2027-04-30', { stocks: 0, stocks_3d: 0, stocks_5d: 0 });

        CHIP_SCORES.forEach((key) => {
            expect(rowScored(newest[newest.length - 1], key, 3)).toBe(false);
            expect(daysWaiting(newest, key, 3)).toEqual([]);
            expect(daysWaiting(newest, key, 5)).toEqual(['2027-04-30', '2027-05-03']);
            expect(daysWaiting(older, key, 5)).toEqual(['2027-05-03']);
        });
    });

    it('are the record\'s newest 17 nights on 20 days, every one before its first result, and fewer after a night that came in with no gain (#395)', () => {
        const rows = chipTrackOf({ format: 21 });
        const newest = rows.slice(-17).map((row) => row.day);
        const none = Object.fromEntries(CHIP_SCORES.map((key) => [columnOf(key, 20), null]));
        const emptied = rows.map((row) => (row.day === '2027-04-09' ? { ...row, stocks_20d: 0, score: { ...row.score, ...none }, baseline: { ...row.baseline, ...none } } : row));

        CHIP_SCORES.forEach((key) => {
            expect(daysWaiting(rows, key, 20)).toEqual(newest);
            expect(daysWaiting(rows, key, 5)).toEqual(['2027-04-30', '2027-05-03']);
            expect(daysWaiting(rows, key, 3)).toEqual([]);
            expect(daysWaiting(chipTrackOf({ nights: 12, format: 21 }), key, 20)).toHaveLength(12);
            expect(daysWaiting(emptied, key, 20)).toEqual(newest.slice(1));
        });
        expect([newest[0], newest[16]]).toEqual(['2027-04-09', '2027-05-03']);
    });
});

describe('a Chip equipment moves model\'s trend, from its summary (#393)', () => {
    const trendOf = (nights, key, hold, format = 20) => refinerTrend(chipSummaryOf({ nights: nights, format: format }), columnOf(key, hold));
    const newestOn = { 3: '2027-05-03', 5: '2027-04-29', 20: '2027-04-08' };

    it('is each night\'s average since it started beside every night\'s, on the score and hold picked, ending on the listing\'s own', () => {
        CHIP_FORMATS.forEach(([format, holds]) => {
            const model = chipModelOf({ format: format });

            CHIP_SCORES.forEach((key) => {
                holds.forEach((hold) => {
                    const column = columnOf(key, hold);
                    const last = trendOf(87, key, hold, format).filter((row) => scoreIn(row.baseline_average, column) !== null).pop();

                    expect(scoreIn(last.average, column)).toBe(scoresOn(model, hold).score[key]);
                    expect(scoreIn(last.baseline_average, column)).toBe(scoresOn(model, hold).baseline[key]);
                    expect(last.day).toBe(newestOn[hold]);
                });
            });
            expect(trendOf(87, 'call_gain', 3, format)).toHaveLength(60);
        });
    });

    it('has none on 20 days on the newest 17 nights, nor on any night without the hold (#395)', () => {
        const has = (rows) => rows.map((row) => scoreIn(row.baseline_average, 'call_gain_20d') !== null);

        expect(has(trendOf(87, 'call_gain', 20, 21))).toEqual(Array(43).fill(true).concat(Array(17).fill(false)));
        expect(has(trendOf(87, 'call_gain', 20))).toEqual(Array(60).fill(false));
    });

    it('has the baseline\'s alone on 20 days while none of its buy calls is scored on it, and both on 3 (#395)', () => {
        const rows = trendOf(27, 'call_gain', 20, 21).slice(0, 10);

        expect(rows.map((row) => scoreIn(row.average, 'call_gain_20d'))).toEqual(Array(10).fill(null));
        rows.forEach((row) => expect(scoreIn(row.baseline_average, 'call_gain_20d')).not.toBeNull());
        expect(scoreIn(trendOf(27, 'call_gain', 3, 21).pop().average, 'call_gain_3d')).not.toBeNull();
    });

    it('has the baseline\'s alone while no buy call is scored, and no rows before a night is', () => {
        const rows = trendOf(12, 'call_gain', 3);

        expect(rows).toHaveLength(12);
        rows.forEach((row) => {
            expect(scoreIn(row.average, 'call_gain_3d')).toBeNull();
            expect(scoreIn(row.baseline_average, 'call_gain_3d')).not.toBeNull();
        });
        expect(trendOf(0, 'call_gain', 3)).toEqual([]);
    });
});

describe('orderTasks, with the Chip equipment moves after the Refiner moves (#393)', () => {
    const { tasks } = format20ListingOf();

    it('lists them after the Refiner moves and before Home values, where the listing, sorting by id, puts them first', () => {
        expect(tasks.map((task) => task.id)).toEqual([CHIP_MOVES, 'home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', REFINERS, 'weather-alerts']);
        expect(orderTasks(tasks).map((task) => task.id)).toEqual(['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', REFINERS, CHIP_MOVES, 'home-values', 'weather-alerts']);
    });

    it('lists them there whatever the listing\'s order, and after every other task of days with no Refiner moves', () => {
        expect(orderTasks(tasks.slice().reverse()).map((task) => task.id).slice(4)).toEqual([REFINERS, CHIP_MOVES, 'home-values', 'weather-alerts']);
        expect(orderTasks([WEATHER, CHIP_TASK, HOUSING, { id: 'stock-moves' }]).map((task) => task.id)).toEqual(['stock-moves', CHIP_MOVES, 'home-values', 'weather-alerts']);
        expect(orderTasks([CHIP_TASK])).toEqual([CHIP_TASK]);
    });

    it('lists every other task as it did without them', () => {
        const others = tasks.filter((task) => task.id !== CHIP_MOVES);

        expect(orderTasks(others)).toEqual(orderTasks(tasks).filter((task) => task.id !== CHIP_MOVES));
    });
});

describe('what a Chip equipment moves model can be compared with (#393)', () => {
    const { tasks, models } = format20ListingOf();
    const chips = models.find((model) => model.task === CHIP_MOVES);
    const second = chipModelOf({ name: 'formula-chip-equipment-two' });
    const both = models.concat([second]);
    const NONE = 'No other model predicts chip equipment moves, so there’s nothing to compare it with.';

    it('is nothing while no other model listed has its task, whatever is ticked, itself among them', () => {
        CHIP_SCORES.forEach((score) => {
            expect(compareBlocked(chips, [], score, tasks, [], models)).toBe(NONE);
            expect(compareBlocked(chips, [modelOf()], score, tasks, [modelOf()], models)).toBe(NONE);
            expect(compareBlocked(chips, [chips], score, tasks, [chips], models)).toBe(NONE);
        });
    });

    it('is nothing with a third hold either, which is another result of the same calls (#395)', () => {
        const listing = format21ListingOf();
        const three = listing.models.find((model) => model.task === CHIP_MOVES);

        expect(listedHolds(three)).toHaveLength(3);
        CHIP_SCORES.forEach((score) => expect(compareBlocked(three, [], score, listing.tasks, [], listing.models)).toBe(NONE));
    });

    it('is nothing where no models are given, and says so by the name the listing gives the task, or by its own', () => {
        expect(compareBlocked(chips, [], 'call_gain', tasks)).toBe(NONE);
        expect(compareBlocked(chips, [], 'call_gain', [])).toBe(NONE);
        expect(compareBlocked(chips, [], 'call_gain', [{ id: CHIP_MOVES }], [], models)).toBe(NONE);
        expect(compareBlocked(chips, [], 'call_gain', [{ ...CHIP_TASK, name: 'Chip calls' }], [], models))
            .toBe('No other model predicts chip calls, so there’s nothing to compare it with.');
    });

    it('is the second model of its task once one is listed, on both scores, with nothing ticked or either of them', () => {
        CHIP_SCORES.forEach((score) => {
            expect(compareBlocked(chips, [], score, tasks, [], both)).toBeNull();
            expect(compareBlocked(second, [chips], score, tasks, [chips], both)).toBeNull();
            expect(compareBlocked(chips, [second], score, tasks, [second], both)).toBeNull();
            expect(compareBlocked(chips, [chips, second], score, tasks, [chips, second], both)).toBeNull();
        });
    });

    it('is never another task\'s model, either way round, with one model of its own or two', () => {
        const others = models.filter((model) => [REFINERS, 'next-day-move', 'option-picks', 'option-pairs'].includes(model.task));

        expect(others.length).toBeGreaterThan(3);
        others.forEach((other) => {
            CHIP_SCORES.concat(['loss', 'top10_gain']).forEach((score) => {
                expect(compareBlocked(second, [other], score, tasks, [other], both)).toMatch(/Predicts something else/);
                expect(compareBlocked(other, [second], score, tasks, [second], both)).toMatch(/Predicts something else/);
            });
        });
    });

    it('leaves a home-values and a weather model blocked whatever models are listed', () => {
        const twice = both.concat([housingOf({ name: 'tables-housing-two' }), weatherModelOf({ name: 'linear-flood-alerts-two' })]);

        expect(compareBlocked(housingOf(), [], 'loss', [HOUSING, WEATHER], [], twice)).toBe('No other model predicts home values, so there’s nothing to compare it with.');
        expect(compareBlocked(weatherModelOf(), [], 'loss', [HOUSING, WEATHER], [], twice)).toBe('No other model predicts weather alerts, so there’s nothing to compare it with.');
    });

    it('leaves every other model\'s boxes as they were, with the listing\'s models given or not', () => {
        models.filter((model) => model.task !== CHIP_MOVES).forEach((model) => {
            models.filter((other) => other.task !== CHIP_MOVES).forEach((other) => {
                ['loss', 'top10_gain'].forEach((score) => {
                    expect(compareBlocked(model, [other], score, tasks, [other], models)).toBe(compareBlocked(model, [other], score, tasks));
                });
            });
        });
    });
});

//
// the VIX moves (#398), whose three models the fixtures give at four moments, by how
// many nights have a 5-day result that counts: none, 2 and 12, with no 20-day result
// yet and none of formula-vix's calls among them, and 81, with 67 on 20 days, of which
// formula-vix made a call on 9 and 7
//
const VIX_MOMENTS = [0, 2, 12, 81];
const VIX_EACH = VIX_MOMENTS.flatMap((nights) => VIX_MODELS.map((name) => ({ name: name, nights: nights })));

//
// the lines its holds have, on /model and on its models' pages alike, and its score's
// note, as the issue gives them
//
const VIX_FIVE_LINE = '5-day hold: whether the VIX closes higher 5 trading days later than it closed that day. Scored that night.';
const VIX_TWENTY_LINE = '20-day hold: whether the VIX closes higher 20 trading days later than it closed that day. Scored that night.';
const VIX_SCORE_NOTE = 'The share of its calls that were right, over every scored night since it started. Higher is better. The baseline is one simple guess, the same for all three models, scored on the same nights.';

//
// the nights formula-vix made a call on that have a 5-day result, and a 20-day one
//
const FORMULA_NIGHTS = ['2027-01-27', '2027-01-29', '2027-02-02', '2027-02-12', '2027-02-18', '2027-03-03', '2027-04-01', '2027-04-27', '2027-04-30'];

//
// the track records of `names`, by name, as the comparison has them
//
const vixRecordsOf = (names, nights = 81) => Object.fromEntries(names.map((name) => [name, vixTrackOf({ name: name, nights: nights })]));

describe('the VIX moves, a task of their own (#398)', () => {
    it('are told by their id, a task by its `id` and a model by its `task`', () => {
        expect(VIX_MOVES).toBe('vix-moves');
        [VIX_TASK, { id: VIX_MOVES }, { task: VIX_MOVES }].forEach((source) => expect(inVix(source)).toBe(true));
        VIX_EACH.forEach((chosen) => expect(inVix(vixModelOf(chosen))).toBe(true));
    });

    it('are no other task, and no other task or model is of theirs, nor nothing', () => {
        [modelOf(), TASKS[0], OPTIONS_TASK, PAIRS_TASK, pairsModelOf(), REFINER, refinerOf(), CHIP_TASK, chipModelOf(), MINUTES, WEATHER, HOUSING, { name: VIX_MOVES }, {}].forEach((source) => {
            expect(inVix(source)).toBe(false);
        });
        [null, undefined].forEach((source) => expect(inVix(source)).toBe(false));
        [VIX_TASK].concat(VIX_MODELS.map((name) => vixModelOf({ name: name }))).forEach((source) => {
            [inChips, inRefiners, inPairs, inWeeks, inMonths, inMinutes, tradesOptions].forEach((told) => expect(told(source)).toBe(false));
        });
    });

    it('count days, and say so in the pill until 20 nights are scored on 5 days, with a call or without one', () => {
        expect(periodOf(VIX_TASK)).toBe('day');
        VIX_MODELS.forEach((name) => {
            expect(periodOf(vixModelOf({ name: name }))).toBe('day');
            expect(VIX_MOMENTS.map((nights) => statusLabel(vixModelOf({ name: name, nights: nights })))).toEqual(['New', 'New · day 2 of 20', 'New · day 12 of 20', 'Live']);
            expect(statusLabel(vixModelOf({ name: name, scored_days: 19 }))).toBe('New · day 19 of 20');
            expect(statusLabel(vixModelOf({ name: name, scored_days: 20 }))).toBe('Live');
        });
    });

    it('have live versions from the day after the night they were made, a new one a month for two of them, and a formula, which never trains', () => {
        const wentLive = (nights) => VIX_MODELS.map((name) => wentLiveOn(vixModelOf({ name: name, nights: nights })));

        expect(wentLive(12)).toEqual(['2027-01-05', '2027-01-05', '2027-01-05']);
        expect(wentLive(81)).toEqual(['2027-05-04', '2027-05-04', '2027-01-05']);
        expect(VIX_MODELS.map((name) => isFormula(vixModelOf({ name: name })))).toEqual([false, false, true]);
    });

    it('name their models\' types from the listing: boosted trees, MLP and formula', () => {
        const listing = format22ListingOf();

        expect(typesOf(listing).map((type) => type.id)).toEqual(['gnn', 'rnn', 'linear', 'formula', 'mlp', 'trees']);
        expect(VIX_MODELS.map((name) => modelTypeName(vixModelOf({ name: name }), listing))).toEqual(['Boosted trees', 'MLP', 'Formula']);
    });
});

describe('the VIX moves\' one score (#398)', () => {
    it('is the share of its calls that were right, whatever else the listing names, on its list and its models\' pages', () => {
        expect(VIX_SCORE).toBe('acc_up');
        [VIX_TASK, { id: VIX_MOVES }, { ...VIX_TASK, scores: ['loss', 'auc_up', 'auc_beats', 'acc_up'] }, { ...VIX_TASK, scores: [] }].forEach((task) => {
            expect(scoresFor(task)).toEqual(['acc_up']);
            VIX_MODELS.forEach((name) => expect(scoresBy(vixModelOf({ name: name }), task)).toEqual(['acc_up']));
        });
    });

    it('is the one they open on, whatever is picked, for them or for another task', () => {
        [{}, { [VIX_MOVES]: 'acc_up' }, { [VIX_MOVES]: 'loss' }, { 'next-day-move': 'loss' }].forEach((picked) => {
            expect(chosenScore(picked, VIX_TASK)).toBe('acc_up');
            expect(chosenScore(picked, VIX_TASK, vixModelOf())).toBe('acc_up');
        });
        [null, 5, 20].forEach((hold) => expect(scoreOnHold(VIX_SCORE, hold)).toBe('acc_up'));
    });

    it('prints as a percent to one place, and its distance from the baseline\'s in points, as the issue has them', () => {
        const saysOf = (name) => {
            const { score, baseline } = vixModelOf({ name: name });
            const gap = betterBy(score.acc_up, baseline.acc_up, 'acc_up');

            return `${formatScore(score.acc_up, 'acc_up', VIX_TASK)}, ${formatGap(gap, 'acc_up')} ${standing(gap, 'acc_up')} than ${formatScore(baseline.acc_up, 'acc_up', VIX_TASK)}`;
        };

        expect(VIX_MODELS.map(saysOf)).toEqual([
            '60.5%, 2.5 pts better than 58.0%',
            '59.3%, 1.2 pts better than 58.0%',
            '66.7%, 11.1 pts better than 55.6%',
        ]);
        expect(formatScore(0, 'acc_up', VIX_TASK)).toBe('0.0%');
        expect(formatScore(null, 'acc_up', VIX_TASK)).toBe('–');
    });

    it('has the issue\'s note, the same on every hold or none, for the task or any of its models', () => {
        expect(VIX_NOTE).toBe(VIX_SCORE_NOTE);
        [null, 5, 20].forEach((hold) => {
            [VIX_TASK].concat(VIX_MODELS.map((name) => vixModelOf({ name: name }))).forEach((source) => expect(noteOf('acc_up', source, hold)).toBe(VIX_SCORE_NOTE));
        });
    });

    it('leaves every other task\'s note on its Up/down accuracy as it was', () => {
        const { note } = SCORES.find((score) => score.key === 'acc_up');

        expect(noteOf('acc_up', TASKS[0])).toBe(note);
        expect(noteOf('acc_up', REFINER, 20)).toBe(REFINER_NOTE);
        [TASKS[0], STOCKS, REFINER, MINUTES, PAIRS_TASK, CHIP_TASK].forEach((task) => [null, 5, 20].forEach((hold) => expect(noteOf('acc_up', task, hold)).not.toBe(VIX_NOTE)));
    });
});

describe('the VIX moves\' holds: 5 days and 20 (#398)', () => {
    it('are the stock models\' own 5 days and 20, 5 first, with no 1 day and no Combined', () => {
        expect(VIX_HOLDS).toEqual([{ days: 5, label: '5 days' }, { days: 20, label: '20 days' }]);
        expect([VIX_HOLDS[0], VIX_HOLDS[1]].map((hold, at) => hold === HOLDS[at + 1])).toEqual([true, true]);
        expect(holdsFor(VIX_TASK)).toBe(VIX_HOLDS);
        expect(VIX_HOLDS.map((hold) => columnOf(VIX_SCORE, hold.days))).toEqual(['acc_up_5d', 'acc_up_20d']);
    });

    it('leave the holds every other task is offered as they were', () => {
        expect(HOLDS.map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsFor(TASKS[0]).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsFor(REFINER).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect([OPTIONS_TASK, PAIRS_TASK, CHIP_TASK, MINUTES, HOUSING, WEATHER].map(holdsFor)).toEqual([HOLDS, PAIR_HOLDS, CHIP_HOLDS, MINUTE_HOLDS, MONTH_HOLDS, WEEK_HOLDS]);
    });

    it('are a model\'s from its listing at every moment, and both are named beside a score, on /model too', () => {
        VIX_EACH.forEach((chosen) => {
            const model = vixModelOf(chosen);

            expect(listedHolds(model)).toEqual(VIX_HOLDS);
            expect(holdsAmong([model])).toEqual(VIX_HOLDS);
        });
        [false, true].forEach((quiet) => expect([5, 20].map((hold) => namedHold(hold, quiet))).toEqual([', 5-day hold', ', 20-day hold']));
    });

    it('add none to those a listing has, and leave every other model\'s as they were', () => {
        const before = format21ListingOf();
        const { models } = format22ListingOf();

        expect(holdsAmong(models)).toEqual(holdsAmong(before.models));
        expect(models.slice(0, before.models.length).map(listedHolds)).toEqual(before.models.map(listedHolds));
    });

    it('have scores of their own, the listing\'s the 5-day hold\'s, each over the nights it has results on', () => {
        VIX_MODELS.forEach((name) => {
            const model = vixModelOf({ name: name });

            expect([scoresOn(model, 5).score, scoresOn(model, 5).baseline]).toEqual([model.score, model.baseline]);
            expect([5, 20].map((hold) => [scoresOn(model, hold).hold, scoresOn(model, hold).days])).toEqual([[5, 81], [20, 67]]);
            [5, 20].forEach((hold) => expect(hasScore(model, VIX_SCORE, hold)).toBe(true));
        });
        expect(VIX_MODELS.map((name) => formatScore(scoresOn(vixModelOf({ name: name }), 20).score.acc_up, 'acc_up'))).toEqual(['61.2%', '59.7%', '71.4%']);
    });

    it('come in on the day they end, 5 and 20 trading days after the night, where a hold that is bought the next morning takes one more', () => {
        expect([5, 20].map((hold) => resultDays(VIX_TASK, hold))).toEqual([5, 20]);
        VIX_MODELS.forEach((name) => expect([5, 20].map((hold) => resultDays(vixModelOf({ name: name }), hold))).toEqual([5, 20]));
        expect([5, 20].map((hold) => resultDays(CHIP_TASK, hold))).toEqual([6, 21]);
        expect([5, 20].map((hold) => resultDays(TASKS[0], hold))).toEqual([6, 21]);
        expect([5, 20].map((hold) => resultLag(VIX_TASK, hold))).toEqual(['5 trading days later', '20 trading days later']);
    });

    it('are a track record\'s by its columns, before its first 20-day result and before formula-vix\'s first call too, and none without a row', () => {
        VIX_EACH.forEach((chosen) => expect(holdsOf(vixTrackOf(chosen))).toEqual(chosen.nights ? VIX_HOLDS : []));
    });

    it('leave every other record\'s holds as they were', () => {
        expect(holdsOf(heldTrackOf(20)).map((hold) => hold.days)).toEqual([1, 5, 20, COMBINED]);
        expect(holdsOf(optionsTrackOf()).map((hold) => hold.days)).toEqual([1, 5, 20]);
        expect(holdsOf(pairsRecordOf()).map((hold) => hold.days)).toEqual([20, 30]);
        expect(holdsOf(chipTrackOf({ format: 21 }))).toEqual(CHIP_HOLDS);
        expect(holdsOf(minutesTrackOf()).map((hold) => hold.days)).toEqual(MINUTE_KEYS);
        expect(holdsOf(monthRowsOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsOf(trackOf())).toEqual([]);
    });

    it('say what is called and when it is scored, on /model and on a model\'s page alike', () => {
        [VIX_TASK, vixModelOf(), vixModelOf({ name: FORMULA_VIX })].forEach((source) => {
            [holdLine, listLine].forEach((lineOf) => {
                expect(lineOf(source, 5)).toBe(VIX_FIVE_LINE);
                expect(lineOf(source, 20)).toBe(VIX_TWENTY_LINE);
            });
        });
    });

    it('note how far ahead each call looks, with no Combined, and what a grayed-out hold waits on', () => {
        expect(holdNote(VIX_TASK)).toBe('How far ahead each call looks.');
        expect(holdNote(VIX_TASK, true)).toBe('How far ahead each call looks. A hold is grayed out until its first results come in.');
    });

    it('leave every other task\'s line and note as they were', () => {
        expect([5, 20].map((hold) => holdLine(CHIP_TASK, hold))).toEqual([FIVE_LINE, TWENTY_LINE]);
        expect(listLine(TASKS[0], 5)).toBe('5-day hold: bought at 9:40 AM on the next trading day and sold at 3:40 PM 5 trading days later. Each result comes in 6 trading days after its prediction.');
        expect(listLine(REFINER, 20)).toBe(REFINER_LINE);
        expect(holdNote(TASKS[0])).toBe('How long each stock is held before it’s sold. Combined is the average of the three.');
        expect(holdNote(CHIP_TASK)).toBe('How long the four are held before they’re sold.');
    });

    it('gray 20 days out of the list\'s picker until its first result, with a call or without one, and never 5', () => {
        VIX_MODELS.forEach((name) => {
            const emptyAt = (nights, rows) => {
                const model = vixModelOf({ name: name, nights: nights });

                return emptyHolds(model, rows, listedHolds(model));
            };

            expect(VIX_MOMENTS.map((nights) => emptyAt(nights))).toEqual([[20], [20], [20], []]);
            VIX_MOMENTS.forEach((nights) => expect(emptyAt(nights, vixTrackOf({ name: name, nights: nights }))).toEqual(emptyAt(nights)));
        });
    });
});

describe('the stage a VIX moves model is in, on each hold (#398)', () => {
    const stagesOf = (name) => VIX_MOMENTS.map((nights) => [5, 20].map((hold) => vixStage(vixModelOf({ name: name, nights: nights }), hold)));

    it('is waiting before a hold\'s first result, and scored from it for a model with a call every night', () => {
        [TREES_VIX, MLP_VIX].forEach((name) => {
            expect(stagesOf(name)).toEqual([['waiting', 'waiting'], ['scored', 'waiting'], ['scored', 'waiting'], ['scored', 'scored']]);
        });
    });

    it('is no call while nights are scored and none has a call, which the formula can be in for months, and scored from the first that has', () => {
        expect(stagesOf(FORMULA_VIX)).toEqual([['waiting', 'waiting'], ['no-call', 'waiting'], ['no-call', 'waiting'], ['scored', 'scored']]);
    });

    it('is each hold\'s own: no call on 20 days while 5 days has a scored one', () => {
        const none = { days: 6, score: { acc_up: null }, baseline: { acc_up: null } };
        const model = vixModelOf({ name: FORMULA_VIX, holds: { ...vixModelOf({ name: FORMULA_VIX }).holds, '20d': none } });

        expect([5, 20].map((hold) => vixStage(model, hold))).toEqual(['scored', 'no-call']);
    });

    it('is the 5-day hold\'s for no hold, whose scores are the listing\'s own', () => {
        VIX_MODELS.forEach((name) => {
            expect(VIX_MOMENTS.map((nights) => vixStage(vixModelOf({ name: name, nights: nights })))).toEqual(stagesOf(name).map(([five]) => five));
        });
    });

    it('is scored where every call was wrong, a share of 0 being a number', () => {
        const model = vixModelOf({ name: MLP_VIX, nights: 2 });

        expect(model.score.acc_up).toBe(0);
        expect(vixStage(model, 5)).toBe('scored');
    });

    it('says in words that no call is scored yet', () => {
        expect(NO_CALL_SCORED).toBe('No call scored yet');
    });
});

describe('vixResult, what became of a night on a hold (#398)', () => {
    const rowOf = (name, day) => vixTrackOf({ name: name }).find((row) => row.day === day);

    it.each([
        [TREES_VIX, '2027-04-09', 'right', 'right'],
        [TREES_VIX, '2027-04-29', 'same', 'waiting'],
        [TREES_VIX, '2027-04-30', 'wrong', 'waiting'],
        [MLP_VIX, '2027-04-09', 'right', 'wrong'],
        [FORMULA_VIX, '2027-04-09', 'no-call', 'no-call'],
        [FORMULA_VIX, '2027-04-30', 'right', 'waiting'],
    ])('reads %s\'s night of %s as %s on 5 days, and %s on 20', (name, day, five, twenty) => {
        expect([5, 20].map((hold) => vixResult(rowOf(name, day), hold))).toEqual([five, twenty]);
    });

    it('is no call on a night without one that the VIX closed exactly where it was too', () => {
        const row = rowOf(FORMULA_VIX, '2027-04-29');

        expect([row.close, row.close_5d, row.call_5d]).toEqual([16.05, 16.05, null]);
        expect(vixResult(row, 5)).toBe('no-call');
    });

    it('is waiting for a night with no row, as one before its 5-day result is in', () => {
        [null, undefined, {}, { day: '2027-05-03', close: 16.4 }].forEach((row) => [5, 20].forEach((hold) => expect(vixResult(row, hold)).toBe('waiting')));
    });

    it('counts up to the listing\'s nights and shares on each hold: the right of the right and wrong, over every night but the same and the waiting', () => {
        VIX_MODELS.forEach((name) => {
            const model = vixModelOf({ name: name });

            [5, 20].forEach((hold) => {
                const results = vixTrackOf({ name: name }).map((row) => vixResult(row, hold));
                const count = (...kinds) => results.filter((result) => kinds.includes(result)).length;

                expect(Number((count('right') / count('right', 'wrong')).toFixed(4))).toBe(scoresOn(model, hold).score.acc_up);
                expect(count('waiting')).toBe({ 5: 0, 20: 15 }[hold]);
                expect(results).toHaveLength(82);
            });
        });

        const formula = vixTrackOf({ name: FORMULA_VIX });

        expect(formula.filter((row) => ['right', 'wrong'].includes(vixResult(row, 5))).map((row) => row.day)).toEqual(FORMULA_NIGHTS);
        expect(formula.filter((row) => ['right', 'wrong'].includes(vixResult(row, 20))).map((row) => row.day)).toEqual(FORMULA_NIGHTS.slice(0, 7));
    });
});

describe('a VIX moves model\'s counts and closes, in words (#398)', () => {
    it('says how many nights had a call, and the nights alone where there is no count', () => {
        expect(callsLine(9, 81)).toBe('9 calls in 81 nights');
        expect(callsLine(1, 5)).toBe('1 call in 5 nights');
        expect(callsLine(0, 12)).toBe('0 calls in 12 nights');
        expect(callsLine(0, 1)).toBe('0 calls in 1 night');
        expect(callsLine(1020, 5040)).toBe('1,020 calls in 5,040 nights');
        [null, undefined, 1.5, '9'].forEach((calls) => expect(callsLine(calls, 81)).toBe('81 nights so far'));
        expect(callsLine(null, 1)).toBe('1 night so far');
    });

    it('says the same of the calls the summary counts on each hold', () => {
        const model = vixModelOf({ name: FORMULA_VIX });
        const { holds } = vixSummaryOf({ name: FORMULA_VIX }).averages;

        expect([5, 20].map((hold) => callsLine(holds[holdKey(hold)].call_nights, scoresOn(model, hold).days))).toEqual(['9 calls in 81 nights', '7 calls in 67 nights']);
    });

    it('prints where the VIX closed to two places, and a dash for none', () => {
        expect([16.2, 17.42, 16, 9.999, 0, 1234.5].map(formatClose)).toEqual(['16.20', '17.42', '16.00', '10.00', '0.00', '1234.50']);
        [null, undefined, NaN, Infinity, '16.20'].forEach((value) => expect(formatClose(value)).toBe('–'));
    });
});

describe('a VIX moves call\'s days (#398)', () => {
    it('end 5 and 20 trading days after the night itself: Mon, Jan 4\'s on Mon, Jan 11, and on Tue, Feb 2 past Martin Luther King, Jr. Day', () => {
        const ends = [5, 20].map((hold) => holdEnd('2027-01-04', hold));

        expect(ends).toEqual(['2027-01-11', '2027-02-02']);
        expect(ends.map(weekDay)).toEqual(['Mon, Jan 11', 'Tue, Feb 2']);
    });

    it('end past a weekend, Presidents\' Day, Good Friday and Memorial Day', () => {
        expect(holdEnd('2027-04-30', 5)).toBe('2027-05-07');
        expect(holdEnd('2027-02-12', 5)).toBe('2027-02-22');
        expect(holdEnd('2027-03-22', 5)).toBe('2027-03-30');
        expect([5, 20].map((hold) => weekDay(holdEnd('2027-05-07', hold)))).toEqual(['Fri, May 14', 'Mon, Jun 7']);
        ['', null].forEach((night) => [5, 20].forEach((hold) => expect(holdEnd(night, hold)).toBe('')));
    });

    it('end as each night\'s calls say they do, one trading day before a chip equipment call of that night is sold', () => {
        vixPicksOf().forEach((night) => {
            [5, 20].forEach((hold) => {
                expect(holdEnd(night.day, hold)).toBe(night[`ends_on_${holdKey(hold)}`]);
                expect(tradingDaysAfter(holdEnd(night.day, hold), 1)).toBe(sellDay(night.day, hold));
            });
        });
    });

    it('bring a model\'s first result in on Mon, Jan 11 on 5 days, or for no hold, and on Tue, Feb 2 on 20, at every moment', () => {
        VIX_EACH.forEach((chosen) => {
            const model = vixModelOf(chosen);

            expect(firstNight(model)).toBe('2027-01-04');
            expect([undefined, null, 5, 20].map((hold) => firstCallResult(model, hold))).toEqual(['2027-01-11', '2027-01-11', '2027-01-11', '2027-02-02']);
        });
        [5, 20].forEach((hold) => expect(firstCallResult({ task: VIX_MOVES }, hold)).toBeNull());
    });

    it('count the first night from the live version where the listing gives no start, and from the next trading day where it started on a day off', () => {
        const model = vixModelOf({ nights: 0, started: null });

        expect([firstNight(model), firstCallResult(model, 5)]).toEqual(['2027-01-04', '2027-01-11']);
        expect(firstCallResult(vixModelOf({ nights: 0, started: '2027-01-01' }), 5)).toBe('2027-01-11');
        expect(firstCallResult(vixModelOf({ nights: 0, started: '2027-01-16' }), 5)).toBe('2027-01-26');
    });

    it('leave a chip equipment and a Refiner moves model\'s first results as they were', () => {
        expect([undefined, 3, 5, 20].map((hold) => firstCallResult(chipModelOf({ format: 21 }), hold))).toEqual(['2027-01-04', '2027-01-04', '2027-01-06', '2027-01-28']);
        [undefined, null, 5, 20].forEach((hold) => expect(firstCallResult(refinerOf(), hold)).toBe('2027-01-22'));
    });
});

describe('the nights of a VIX moves model that aren\'t in yet (#398)', () => {
    it('are the record\'s newest 15 on 20 days, Mon, Apr 12 to Fri, Apr 30, and none on 5, whichever nights had a call', () => {
        VIX_MODELS.forEach((name) => {
            const rows = vixTrackOf({ name: name });
            const waiting = daysWaiting(rows, VIX_SCORE, 20);

            expect(waiting).toEqual(rows.slice(-15).map((row) => row.day));
            expect([waiting[0], waiting[14]]).toEqual(['2027-04-12', '2027-04-30']);
            expect(daysWaiting(rows, VIX_SCORE, 5)).toEqual([]);
        });
    });

    it('leave out a night without a call and one the VIX closed exactly where it was, whose results are in, though it is the newest', () => {
        const upTo = (name, day) => vixTrackOf({ name: name }).filter((row) => row.day <= day);

        expect(upTo(TREES_VIX, '2027-04-29').map((row) => vixResult(row, 5)).pop()).toBe('same');
        expect(upTo(FORMULA_VIX, '2027-04-28').map((row) => vixResult(row, 5)).pop()).toBe('no-call');
        expect(daysWaiting(upTo(TREES_VIX, '2027-04-29'), VIX_SCORE, 5)).toEqual([]);
        expect(daysWaiting(upTo(FORMULA_VIX, '2027-04-28'), VIX_SCORE, 5)).toEqual([]);
        expect(daysWaiting(upTo(FORMULA_VIX, '2027-04-13'), VIX_SCORE, 20)).toEqual(['2027-04-12', '2027-04-13']);
    });

    it('are every night on 20 days before its first result, and none before the first night has one', () => {
        VIX_MODELS.forEach((name) => {
            const rows = vixTrackOf({ name: name, nights: 12 });

            expect(daysWaiting(rows, VIX_SCORE, 20)).toEqual(rows.map((row) => row.day));
            expect(daysWaiting(rows, VIX_SCORE, 5)).toEqual([]);
            [5, 20].forEach((hold) => expect(daysWaiting(vixTrackOf({ name: name, nights: 0 }), VIX_SCORE, hold)).toEqual([]));
        });
        expect(daysWaiting(vixTrackOf(), VIX_SCORE, null)).toEqual([]);
        expect(daysWaiting(null, VIX_SCORE, 5)).toEqual([]);
    });

    it('are, with the nights the record has no row for yet, the newest 5 on 5 days and 20 on 20, each hold ending today or later', () => {
        const newestOn = (hold) => vixTrackOf().filter((row) => vixResult(row, hold) !== 'waiting').pop().day;
        const waitingOn = (hold) => nightsWaiting(newestOn(hold), vixToday());

        expect(newestNight(vixToday())).toBe('2027-05-07');
        expect([newestOn(5), newestOn(20)]).toEqual(['2027-04-30', '2027-04-09']);
        expect(waitingOn(5)).toEqual(['2027-05-03', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
        expect([waitingOn(20).length, waitingOn(20)[0], waitingOn(20)[19]]).toEqual([20, '2027-04-12', '2027-05-07']);
        [5, 20].forEach((hold) => {
            waitingOn(hold).forEach((night) => expect(holdEnd(night, hold) >= vixToday()).toBe(true));
            expect(holdEnd(newestOn(hold), hold) < vixToday()).toBe(true);
        });
    });
});

describe('a VIX moves model\'s trend, from its summary (#398)', () => {
    const trendOf = (name, nights, hold) => refinerTrend(vixSummaryOf({ name: name, nights: nights }), columnOf(VIX_SCORE, hold));

    it('is its share right since it started beside the baseline\'s, on the hold picked, ending on the listing\'s own', () => {
        VIX_MODELS.forEach((name) => {
            [[5, 'acc_up_5d', '2027-04-30'], [20, 'acc_up_20d', '2027-04-09']].forEach(([hold, column, newest]) => {
                const rows = trendOf(name, 81, hold);
                const last = rows.filter((row) => scoreIn(row.baseline_average, column) !== null).pop();
                const { score, baseline } = scoresOn(vixModelOf({ name: name }), hold);

                expect(rows).toHaveLength(60);
                expect([last.day, scoreIn(last.average, column), scoreIn(last.baseline_average, column)]).toEqual([newest, score.acc_up, baseline.acc_up]);
            });
        });
    });

    it('has nothing on 20 days on the newest nights, whose results aren\'t in, nor the model\'s or the baseline\'s share before its first scored call', () => {
        const rows = trendOf(FORMULA_VIX, 12, 5);

        expect(trendOf(TREES_VIX, 81, 20).filter((row) => row.day > '2027-04-09').map((row) => scoreIn(row.average, 'acc_up_20d'))).toEqual(Array(14).fill(null));
        expect(rows).toHaveLength(12);
        rows.forEach((row) => expect([scoreIn(row.average, 'acc_up_5d'), scoreIn(row.baseline_average, 'acc_up_5d')]).toEqual([null, null]));
    });

    it('has no rows before a night is scored', () => {
        VIX_MODELS.forEach((name) => [5, 20].forEach((hold) => expect(trendOf(name, 0, hold)).toEqual([])));
    });
});

describe('orderTasks, with the VIX moves after the Chip equipment moves (#398)', () => {
    const { tasks } = format22ListingOf();
    const ORDER = ['next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', REFINERS, CHIP_MOVES, VIX_MOVES, 'home-values', 'weather-alerts'];

    it('lists them after the Chip equipment moves and before Home values, where the listing, sorting by id, puts them last but one', () => {
        expect(tasks.map((task) => task.id)).toEqual([CHIP_MOVES, 'home-values', 'next-5-minutes', 'next-day-move', 'option-pairs', 'option-picks', REFINERS, VIX_MOVES, 'weather-alerts']);
        expect(orderTasks(tasks).map((task) => task.id)).toEqual(ORDER);
    });

    it('lists them there whatever the listing\'s order, and after every other task of days with neither of the two before them', () => {
        expect(orderTasks(tasks.slice().reverse()).map((task) => task.id).slice(4)).toEqual(ORDER.slice(4));
        expect(orderTasks([WEATHER, VIX_TASK, HOUSING, { id: 'yield-moves' }]).map((task) => task.id)).toEqual(['yield-moves', VIX_MOVES, 'home-values', 'weather-alerts']);
        expect(orderTasks([VIX_TASK, REFINER]).map((task) => task.id)).toEqual([REFINERS, VIX_MOVES]);
        expect(orderTasks([VIX_TASK])).toEqual([VIX_TASK]);
    });

    it('lists every other task as it did without them', () => {
        expect(orderTasks(tasks).filter((task) => task.id !== VIX_MOVES)).toEqual(orderTasks(format21ListingOf().tasks));
    });
});

describe('what a VIX moves model can be compared with (#398)', () => {
    const { tasks, models } = format22ListingOf();
    const vix = models.filter((model) => inVix(model));

    it('is the other two, with none of them ticked, one, two or all three', () => {
        const picks = [[], [vix[0]], [vix[2]], [vix[0], vix[1]], [vix[1], vix[2]], vix];

        expect(vix.map((model) => model.name)).toEqual(VIX_MODELS);
        picks.forEach((picked) => vix.forEach((model) => expect(compareBlocked(model, picked, VIX_SCORE, tasks, picked, models)).toBeNull()));
    });

    it('is never another task\'s model, either way round, on any score, theirs among them, which other tasks have too', () => {
        const others = models.filter((model) => ['next-day-move', 'option-picks', 'option-pairs', 'next-5-minutes', REFINERS].includes(model.task));

        expect(others.length).toBeGreaterThan(4);
        others.forEach((other) => vix.forEach((model) => ['acc_up', 'loss', 'auc_up', 'top10_gain'].forEach((score) => {
            expect(compareBlocked(model, [other], score, tasks, [other], models)).toMatch(/Predicts something else/);
            expect(compareBlocked(other, [model], score, tasks, [model], models)).toMatch(/Predicts something else/);
        })));
    });

    it('leaves the models with nothing to be compared with as they were', () => {
        const blockedOf = (task) => compareBlocked(models.find((model) => model.task === task), [], 'loss', tasks, [], models);

        expect(blockedOf(CHIP_MOVES)).toBe('No other model predicts chip equipment moves, so there’s nothing to compare it with.');
        expect(blockedOf('home-values')).toBe('No other model predicts home values, so there’s nothing to compare it with.');
        expect(blockedOf('weather-alerts')).toBe('No other model predicts alert counts, so there’s nothing to compare it with.');
    });
});

describe('sharedCalls, the nights every VIX moves model compared made a call (#398)', () => {
    const lastOf = (names, hold, nights = 81) => sharedCalls(vixRecordsOf(names, nights), hold).pop();

    //
    // a night of a record made by hand: whether the call was right and whether the
    // baseline was, on 5 days, or none for a night without a call that counts
    //
    const nightOf = (day, right = null, baseline = null) => ({ day: day, score: { acc_up_5d: right }, baseline: { acc_up_5d: baseline } });

    it('are, with all three, the nights formula-vix made a call on that have a result on the hold, oldest first, counted up to each', () => {
        [[5, FORMULA_NIGHTS], [20, FORMULA_NIGHTS.slice(0, 7)]].forEach(([hold, nights]) => {
            const shared = sharedCalls(vixRecordsOf(VIX_MODELS), hold);

            expect(shared.map((night) => night.day)).toEqual(nights);
            expect(shared.map((night) => night.count)).toEqual(nights.map((night, at) => at + 1));
            shared.forEach((night) => expect(Object.keys(night.right)).toEqual(VIX_MODELS));
        });
    });

    it('have each model\'s share right on those nights, and one baseline, which are not the shares over each one\'s own nights', () => {
        const [five, twenty] = [5, 20].map((hold) => lastOf(VIX_MODELS, hold));

        [[five, 9, [7, 4, 6], 5], [twenty, 7, [3, 6, 5], 4]].forEach(([night, count, rights, baseline]) => {
            VIX_MODELS.forEach((name, at) => expect(night.right[name]).toBeCloseTo(rights[at] / count, 10));
            expect(night.baseline).toBeCloseTo(baseline / count, 10);
        });
        expect(five.right[TREES_VIX]).not.toBeCloseTo(vixModelOf().score.acc_up, 2);
        expect(five.right[FORMULA_VIX]).toBeCloseTo(vixModelOf({ name: FORMULA_VIX }).score.acc_up, 4);
    });

    it('are every scored night for the two with a call every night, ending on the shares the listing gives them', () => {
        const trained = [TREES_VIX, MLP_VIX];

        [[5, 81, '2027-04-30'], [20, 67, '2027-04-09']].forEach(([hold, count, newest]) => {
            const shared = sharedCalls(vixRecordsOf(trained), hold);
            const last = shared[shared.length - 1];

            expect([shared.length, last.count, shared[0].day, last.day]).toEqual([count, count, '2027-01-04', newest]);
            trained.forEach((name) => {
                const { score, baseline } = scoresOn(vixModelOf({ name: name }), hold);

                expect(last.right[name]).toBeCloseTo(score.acc_up, 4);
                expect(last.baseline).toBeCloseTo(baseline.acc_up, 4);
            });
        });
    });

    it('are formula-vix\'s call nights with either of the others, each share the same as with all three', () => {
        [TREES_VIX, MLP_VIX].forEach((name) => [5, 20].forEach((hold) => {
            const all = lastOf(VIX_MODELS, hold);

            expect(lastOf([name, FORMULA_VIX], hold)).toEqual({
                day: all.day,
                count: all.count,
                right: { [name]: all.right[name], [FORMULA_VIX]: all.right[FORMULA_VIX] },
                baseline: all.baseline,
            });
        }));
    });

    it('are none before a night every one of them made a call on has a result, though the others have had theirs', () => {
        [0, 2, 12].forEach((nights) => [5, 20].forEach((hold) => {
            expect(sharedCalls(vixRecordsOf(VIX_MODELS, nights), hold)).toEqual([]);
            expect(sharedCalls(vixRecordsOf([TREES_VIX, FORMULA_VIX], nights), hold)).toEqual([]);
        }));
        expect(sharedCalls(vixRecordsOf([TREES_VIX, MLP_VIX], 12), 5)).toHaveLength(12);
        expect(sharedCalls(vixRecordsOf([TREES_VIX, MLP_VIX], 12), 20)).toEqual([]);
    });

    it('leave out the night the VIX closed exactly where it was, which both of the others made a call on', () => {
        const records = vixRecordsOf([TREES_VIX, MLP_VIX]);
        const same = Object.values(records).map((rows) => rows.find((row) => row.day === '2027-04-29'));

        same.forEach((row) => expect([row.call_5d !== null, vixResult(row, 5)]).toEqual([true, 'same']));
        expect(sharedCalls(records, 5).map((night) => night.day)).not.toContain('2027-04-29');
    });

    it('add up night by night over the nights they share alone, passing over one a model has no row for or no call on', () => {
        const records = {
            one: [nightOf('2027-01-04', 1, 0), nightOf('2027-01-05', 0, 1), nightOf('2027-01-06', 1, 1), nightOf('2027-01-07'), nightOf('2027-01-08', 0, 0)],
            two: [nightOf('2027-01-04', 0, 0), nightOf('2027-01-06', 1, 1), nightOf('2027-01-07', 1, 1), nightOf('2027-01-08', 1, 0), nightOf('2027-01-11', 1, 1)],
        };

        expect(sharedCalls(records, 5)).toEqual([
            { day: '2027-01-04', count: 1, right: { one: 1, two: 0 }, baseline: 0 },
            { day: '2027-01-06', count: 2, right: { one: 1, two: 0.5 }, baseline: 0.5 },
            { day: '2027-01-08', count: 3, right: { one: 2 / 3, two: 2 / 3 }, baseline: 1 / 3 },
        ]);
        expect(sharedCalls(records, 20)).toEqual([]);
    });

    it('are none while a record isn\'t in, or could not be had, and for no records', () => {
        const [trees, mlp] = [TREES_VIX, MLP_VIX].map((name) => vixTrackOf({ name: name }));

        [undefined, null, []].forEach((rows) => {
            expect(sharedCalls({ [TREES_VIX]: trees, [MLP_VIX]: mlp, [FORMULA_VIX]: rows }, 5)).toEqual([]);
        });
        expect(sharedCalls({}, 5)).toEqual([]);
    });
});
