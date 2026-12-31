/**
 * model-row.jsx: one model in /model's list (#243), laid out as #300 lays a
 * row out: its name and status, with its description under them -- and not its
 * page's address, which only puzzled a reader (#300) -- then its latest score --
 * over the listing's `average_days` (#293), against the
 * know-nothing baseline -- or, in a list that shows them, loss's parts in place
 * of it (#283, #322), then a trend line of its score, and last when its live
 * version went live and how many of its nightly attempts did. The box that ticks
 * it for the comparison comes first, and its bell, which leads to its alarm page
 * (#255), after its status; #300 draws neither. A retired model has no
 * bell. A model whose live version the trainer took down says when, and why --
 * which check did it, or from format 4 that it went live without beating the
 * baseline, or its track record showed nothing better (#295) -- in place of when
 * it went live (#263). An options model still trained, and not taken down, has a
 * link to its picks page under its description, for every reader: signed out, the
 * page asks them to sign in, so a visitor learns the picks are there without
 * seeing any (#290). One taken down has none: its last picks are still on file,
 * and they are not this night's (#295).
 *
 * A row's parts sit side by side across a wide screen, wrapping as room runs out,
 * and stack in a card on a phone -- see '_model.scss'. The days under the score's
 * figure carry a note on what the score measures (#265).
 *
 * From format 5 each list has a hold picker (#300), and a row's score, how it
 * stands, its days, its trend line and loss's parts are on the hold picked: the
 * listing's scores on it, and the track record's columns of it. 5-minute moves'
 * list has holds of minutes, and its model's loss has two parts (#361).
 *
 * A model that predicts only some of loss's parts shows those alone, after a
 * sentence in place of the rest, which are the baseline's, and one that predicts
 * a single hold names none in its take-down reason (#361) -- see scores.js's
 * PREDICTS_ONLY.
 *
 * From format 12 a home-values model's row counts months, not days (#350): under
 * its description, its newest month scored on the hold picked and how many ZIP
 * codes it was scored on, and where its numbers come from; its loss to four
 * places, over its latest 12 scored months, set beside the two simple guesses
 * in place of the baseline; and a trend line of its 12-month average, a dot a
 * month, on an axis of months the list hands it. It has no loss parts, and no
 * other model predicts home values, so its box is never ticked.
 *
 * From format 13 an option-pairs model's row (#365) is on its 20 or 30-day hold,
 * and laid out as on any score other than Loss, even on Loss, as its loss has no
 * parts. One still trained, and not taken down, has a link to its pairs page
 * under its description, as an options model's has to its picks. Before a hold's
 * first result, the days under its figure say when that comes, 'First result on
 * Thu, Jan 14' -- see scores.js's firstResultDay. A formula, which is checked
 * rather than trained, says at its foot how many of its go-live checks it passed,
 * '1 of 1 go-live checks passed', and has no bell, as it never gets a new version
 * -- see parts.jsx's AlarmBell.
 *
 * From format 14 a model's category has a badge after its type's (#370), and a
 * weather model's row counts weeks, as a home-values model's counts months, from
 * its summary as well as the listing: its loss to three places over its latest
 * 13 scored weeks, set beside the baseline as any row's is, and before that
 * beside NOAA's outlook, once its summary has NOAA's loss, from format 15, in
 * fewer or more misses, from the numbers; under its description, a link to the
 * table of each state's predictions on its page, and its newest scored week;
 * and a trend line of its 13-week average beside the baseline's, a dot a week,
 * on an axis of weeks the list hands it. The 13 is its summary's, and so is how
 * far its status counts it through them. It has no hold picker, no loss parts,
 * and no other model predicts weather alerts, so its box is never ticked.
 *
 * From format 16 a Refiner moves model's row (#376) is laid out as a stock
 * model's, on its one hold, 20 days: its up/down accuracy over its latest 20
 * scored nights, which pools its picks, set beside always calling up rather
 * than the baseline -- '▲ 2.5 pts better than always up, 65.0%' -- with a note
 * that says so; under its description, a link to its calls on its page; and the
 * trend line of its summary, as a weather model's row has, on the axis of days
 * every other row shares. Before its first result, the days under its figure say
 * when that comes, 'First result on Fri, Jan 22', the first night's sell day, and
 * its note says why. It has a bell, as every trained model's row has: each
 * version goes live on a schedule, and its alarm rings for one that also beats
 * both the version it replaced and the same model without the floods -- see
 * parts.jsx's AlarmBell.
 *
 * Its row follows the score its list is on, Loss, Up/down AUC or Up/down
 * accuracy (#376): Loss and Up/down AUC are set beside the same model trained
 * without the floods, '▲ 0.004 better than without the floods, 0.692', with a
 * note of their own, and print a dash until the api gives them, from format 17.
 * Its figures are its one hold's, or the model's own for a score the hold gives
 * none of -- see refinerOn -- and its trend line is its summary's on the score.
 *
 * From format 20 a Chip equipment moves model's row (#393) is on its 3 or 5-day
 * hold, or from format 21 on its 20-day one (#395), as an option-pairs model's is
 * on its 20 or 30: the four's average gain after its buy calls, or the share of
 * them that made money, set beside the same over every night, '▲ 0.48 pts better
 * than every night, +0.50%'; in the days' place, how many of its scored nights
 * had a buy call, '18 buy calls in 87 nights', from its summary as well as the
 * listing; under its description, a link to tonight's call on its page; and the
 * trend line of its summary on the hold, each night's average since it started.
 * Before a hold's first result, the days' place says when that comes, 'First
 * result on Mon, Jan 4', and until a buy call has one, 'No buy call scored yet,
 * in 12 nights' -- see scores.js's chipStage. It's a formula with no go-live
 * checks to count, so its foot says that it never trains, and it has no bell.
 * Its 20-day results are scored with call options too, which only its page shows
 * (#395).
 *
 * From format 22 a VIX moves model's row (#398) is on its 5 or 20-day hold, laid out
 * as the Chip equipment moves model's: the share of its calls that were right, set
 * beside the baseline's on the same nights; in the days' place, how many nights that
 * is of, or for the one that makes a call only on some, '9 calls in 81 nights'; under
 * its description, a link to tonight's call on its page; and the trend line of its
 * summary on the hold, each night's average since it started. Before a hold's first
 * result it says when that comes in, and until a call has one, 'No call scored yet' --
 * see scores.js's vixStage. Its foot says how its live version came to be, 'a monthly
 * retrain', or that it never trains, and it has no bell -- see parts.jsx's AlarmBell.
 *
 * Note: the trend line is drawn on the axis the list hands every row: the last
 *       60 days any model was scored on. A model that started a fortnight ago
 *       draws a fortnight at the right of it, and one retired before them draws
 *       nothing, so every row's line lines up with the row above it. A
 *       home-values model's is drawn on the last 24 months instead (#350): its
 *       track record has a row a month, keyed by the month's first day. A
 *       weather model's on the last 52 weeks (#370), its summary's trend a
 *       point a week, keyed by the week's Monday.
 */

import React, { useContext, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { LineChart, Line, Tooltip as ChartTip, XAxis, YAxis } from 'recharts';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Tooltip from '@mui/material/Tooltip';
import { isMobile } from 'react-device-detect';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import InfoNote from '../../general/info-note.jsx';
import { AlarmBell, CategoryPill, Mark, StatusPill, TypePill, gapWords, partGap } from './parts.jsx';
import { usePhone } from '../../general/phone.js';
import { PendingBar } from '../graph/pending.jsx';
import {
    BASELINE_DASH,
    COMPARE_COLORS,
    DEFAULT_SCORE,
    EVERY_NIGHT,
    HOUSING_CREDIT,
    MONTHS,
    NAMED_HOLDS,
    NEVER_TRAINS,
    NO_CALL_SCORED,
    TREND_DAYS,
    TREND_MONTHS,
    TREND_WEEKS,
    VIX_SCORE,
    WINDOW,
    averageDays,
    betterBy,
    buyCallsLine,
    callsLine,
    chartColors,
    checkWords,
    chipStage,
    columnOf,
    firstCallResult,
    firstNight,
    firstResultDay,
    firstResultLine,
    formatScore,
    holdKey,
    holdsOf,
    inChips,
    inMonths,
    inPairs,
    inRefiners,
    inVix,
    inWeeks,
    isFormula,
    isOwnPart,
    levelWith,
    liveKind,
    lossParts,
    monthName,
    namedHold,
    newYorkToday,
    nightName,
    nightsWords,
    noCallLine,
    noaaWords,
    noteOf,
    onlyWords,
    partsOf,
    refinerBaseline,
    refinerFigure,
    refinerTrend,
    scoreIn,
    scoreOf,
    scoresAt,
    scoresOn,
    shortDay,
    shortMonth,
    showsParts,
    standing,
    statusOf,
    takenDown,
    tradesOptions,
    vixStage,
    weekDay,
    weekSpan,
    weeksSpan,
    wentLiveOn,
    withSummary,
} from './scores.js';

//
// a hold a list can be on: 1, 5 or 20 days, or Combined (#300), or from format
// 12 a home-values model's months, '1m', '3m' or '12m' (#350), or the minutes of
// 5-minute moves, '5m', '15m' or '30m' (#361), or from format 14 a weather
// model's one, next week, '2w' (#370), or from format 20 a Chip equipment moves
// model's 3 or 5 days (#393), and from format 21 its 20 (#395)
//
const HOLD = PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]);

//
// a weather model's summary (#370), as source.js's loadSummary reads it: how
// many scored weeks its scores average, `average_days`, its averages over them
// -- NOAA's outlook's among them, from format 15 -- and the trend of its
// 13-week average beside the baseline's, a point a week, oldest first.
//
// From format 16 a Refiner moves model's too (#376): its `picks`, and the trend
// of its 20-night up/down accuracy beside always calling up's, a point a scored
// night, oldest first -- and from format 17 its loss and Up/down AUC beside the
// same model's without the floods -- see scores.js's refinerTrend
//
// From format 20 a Chip equipment moves model's too (#393): how many of its scored
// nights had a buy call on each of its holds, in `averages.holds`, and the trend
// of its two scores on each, averaged since it started, beside the same over
// every night, a point a scored night, oldest first. Its 20-day hold is in both
// only from format 21 on (#395)
//
// From format 22 a VIX moves model's too (#398): how many of its scored nights had a
// call on each of its holds, and the trend of the share of its calls that were right
// on each, averaged since it started, beside the baseline's on the same nights
//
const SUMMARY = PropTypes.shape({
    average_days: PropTypes.number,
    averages: PropTypes.object,
    picks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
    })),
    trend: PropTypes.arrayOf(PropTypes.shape({
        day: PropTypes.string.isRequired,
        loss: PropTypes.number,
        baseline: PropTypes.number,
        auc_up: PropTypes.number,
        acc_up: PropTypes.number,
        baseline_loss: PropTypes.number,
        baseline_auc_up: PropTypes.number,
        baseline_acc_up: PropTypes.number,
        call_gain_3d: PropTypes.number,
        call_wins_3d: PropTypes.number,
        call_gain_5d: PropTypes.number,
        call_wins_5d: PropTypes.number,
        call_gain_20d: PropTypes.number,
        call_wins_20d: PropTypes.number,
        baseline_call_gain_3d: PropTypes.number,
        baseline_call_wins_3d: PropTypes.number,
        baseline_call_gain_5d: PropTypes.number,
        baseline_call_wins_5d: PropTypes.number,
        baseline_call_gain_20d: PropTypes.number,
        baseline_call_wins_20d: PropTypes.number,
        acc_up_5d: PropTypes.number,
        acc_up_20d: PropTypes.number,
        baseline_acc_up_5d: PropTypes.number,
        baseline_acc_up_20d: PropTypes.number,
    })),
});

//
// the trend line's size, in px: as wide as the room its row gives it, and 44px
// tall, as #300 lays it out, or 56px across a phone's card, where it is the
// card's whole width (#300). TREND_WIDTH where the room cannot be measured, as
// under jsdom
//
const TREND_WIDTH = 132;
const TREND_HEIGHT = 44;
const TREND_HEIGHT_PHONE = 56;

//
// how far above the line's top the box of the day under the pointer stands, in
// px: its own height and a few more, so it clears the row's figures beside it
//
const TIP_ABOVE = -62;

//
// the room a trend line keeps inside its box, in px: 4px all round, and a little
// more on a home-values row's (#350), whose months each have a dot 6px across,
// MONTH_DOT its radius, kept clear of the box's edges -- as a weather row's weeks
// each have (#370)
//
const DAY_MARGIN = { top: 4, right: 4, bottom: 4, left: 4 };
const MONTH_MARGIN = { top: 5, right: 8, bottom: 5, left: 8 };
const MONTH_DOT = 3;

//
// how much room a home-values row's trend line keeps over and under its months
// (#350), and a weather row's over and under its weeks (#370): 12% of how far
// apart its highest and lowest are, so neither touches the box's edge, or where
// every point is the same, this much either side of it
//
const MONTH_PAD = 0.12;
const FLAT_PAD = 0.0005;

//
// how wide the trend line is drawn, in px: the width of the box it is drawn in,
// followed as the row is resized (#300), or TREND_WIDTH wherever the box cannot
// be measured, as under jsdom.
//
// The box is kept by a ref callback rather than a ref object: it is drawn only
// once the track record is in, after the line's placeholder, and an effect
// keyed on a ref object would have measured nothing and never looked again
//
function useTrendWidth() {
    const [box, setBox] = useState(null);
    const [width, setWidth] = useState(TREND_WIDTH);

    useEffect(() => {
        if (!box || typeof window.ResizeObserver !== 'function') {
            setWidth(TREND_WIDTH);

            return undefined;
        }

        const observer = new window.ResizeObserver(([entry]) => {
            setWidth(Math.max(TREND_WIDTH, Math.floor(entry.contentRect.width)));
        });

        observer.observe(box);

        return () => observer.disconnect();
    }, [box]);

    return [setBox, width];
}

/**
 * what a row's trend line spans, over it (#300): the average each of its points
 * is, of the listing's `average_days`, and the first and last days of the axis
 * every row shares -- '20-day average, Oct 12 – Oct 23' -- so the line's length
 * reads as days. Nothing while no record has a day on the axis.
 */
export function trendSpan(axis, days = WINDOW) {
    if (!axis.length) {
        return '';
    }

    const first = shortDay(axis[0]);
    const last = shortDay(axis[axis.length - 1]);

    return `${days}-day average, ${first === last ? first : `${first} – ${last}`}`;
}

//
// a month's short name alone, 'Oct', for the first of two months of one year
//
function monthOf(month) {
    return new Date(`${month}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

/**
 * what a home-values row's trend line spans, over it (#350), as trendSpan says a
 * row's of days: the average each of its points is, of its latest `months`
 * scored months, and the first and last months of the axis the list's
 * home-values rows share -- '12-month average, Oct 2026 – Feb 2027', its year
 * said once where both months are in it, '12-month average, Oct – Dec 2026'.
 * Nothing while no record has a month on the axis.
 */
export function monthSpan(axis, months = MONTHS) {
    if (!axis.length) {
        return '';
    }

    const first = axis[0];
    const last = axis[axis.length - 1];
    let span = shortMonth(last);

    if (first !== last) {
        span = `${first.slice(0, 4) === last.slice(0, 4) ? monthOf(first) : shortMonth(first)} – ${span}`;
    }

    return `${months}-month average, ${span}`;
}

/**
 * what a weather row's trend line spans, over it (#370), as trendSpan says a
 * row's of days: the average each of its points is, of its latest `weeks`
 * scored weeks -- its summary's `average_days`, 13 -- and the first and newest
 * weeks of its summary's trend, `days`, each a Monday, from the first's Monday
 * to the newest's Sunday: '13-week average, Nov 16 – Dec 13'. Nothing for a
 * trend of no weeks, nor where the summary gives no number of them.
 */
export function weeklySpan(days, weeks) {
    return days.length && weeks ? `${weeks}-week average, ${weeksSpan(days[0], days[days.length - 1])}` : '';
}

//
// what a Chip equipment moves model's trend line spans (#393), and a VIX moves
// model's (#398), whatever the days on the axis: each of its points averages every
// night scored up to it, not the last 20
//
const SINCE_STARTED = 'Average since it started';

//
// what a row's trend line spans, as its title says it over the line: a day's
// average and the days of the axis, or a home-values model's months (#350), or
// a weather model's weeks of its own trend, `rows`, rather than of the axis
// (#370), or SINCE_STARTED for a Chip equipment moves model (#393) and a VIX moves
// one (#398). `source` is the model's task, or the model itself, and `days` how many
// days, or weeks, each point's average takes in
//
function spanOf(axis, source, days, rows) {
    if (inWeeks(source)) {
        return weeklySpan(Array.isArray(rows) ? rows.map((row) => row.day) : [], days);
    }

    if (inChips(source) || inVix(source)) {
        return SINCE_STARTED;
    }

    return inMonths(source) ? monthSpan(axis) : trendSpan(axis, days);
}

//
// the trend of a weather model's summary (#370): a point a scored week, oldest
// first -- none while the summary is on its way, where it could not be had, or
// where it has none, as before the first week is scored
//
function trendOf(summary) {
    return summary && Array.isArray(summary.trend) ? summary.trend : [];
}

//
// a weather model's summary's trend (#370) as the rows of a track record a
// trend line draws: each week's 13-week average loss and the baseline's over
// the same weeks, keyed by the week's Monday. Undefined while the summary is on
// its way, and null where it could not be had, as a track record is
//
function weekRows(summary) {
    if (!summary) {
        return summary === undefined ? undefined : null;
    }

    return trendOf(summary).map((point) => ({
        day: point.day,
        average: { [DEFAULT_SCORE]: point.loss },
        baseline_average: { [DEFAULT_SCORE]: point.baseline },
    }));
}

//
// the values a home-values row's trend line is drawn between (#350), and a
// weather row's (#370): its lowest and highest point, of either line, with
// MONTH_PAD to spare over and under them
//
function monthDomain(data) {
    const values = [];

    data.forEach((point) => {
        [point.value, point.baseline].forEach((value) => {
            if (value !== null) {
                values.push(value);
            }
        });
    });

    const low = Math.min(...values);
    const high = Math.max(...values);
    const pad = high > low ? (high - low) * MONTH_PAD : FLAT_PAD;

    return [low - pad, high + pad];
}

//
// why a row's trend line is a dash, in its title: its track record could not
// be had, or it has no day on the axis every row shares -- or a home-values
// model's (#350), no month scored on the hold yet, `scored` none, or none on the
// axis of months -- or a weather model's (#370), its summary could not be had,
// no week scored yet, or none on the axis of weeks. A refiner model's (#376),
// its summary could not be had, no night scored yet, nights scored but no
// figures on the score -- as on Loss before format 17 gives it -- or none on
// the axis of days. A Chip equipment moves model's (#393), no night scored on the
// hold yet, or nights scored but none with a buy call, by the `stage` the listing
// has it in there, with its summary or without it -- see scores.js's chipStage --
// its summary could not be had, or none on the axis of days. So is a VIX moves
// model's (#398), by its own stage -- see vixStage. `task` is the model's task, or the
// model itself
//
function noTrendWhy(rows, task, scored, stage) {
    if (stage === 'waiting') {
        return 'No night scored yet';
    }

    if (stage === 'no-call') {
        return inVix(task) ? NO_CALL_SCORED : 'No buy call scored yet';
    }

    if (!rows) {
        return 'Could not be loaded';
    }

    if (inRefiners(task) && !scored) {
        return rows.length ? 'No figures for this score yet' : 'No night scored yet';
    }

    if (inWeeks(task)) {
        return scored ? `Not scored in the last ${TREND_WEEKS} weeks` : 'No week scored yet';
    }

    if (!inMonths(task)) {
        return `Not scored in the last ${TREND_DAYS} days`;
    }

    return scored ? `Not scored in the last ${TREND_MONTHS} months` : 'No month scored yet';
}

/**
 * a model's average score over the days on `axis`, beside the baseline's: each
 * day's average of its last `days` scored days, the listing's `average_days`
 * (#293). On a `hold` (#300), the hold's own averages, each day once its result
 * on the hold is in: the newest days of a longer hold have none yet. A day the
 * model was not scored between its first and its last, as while its live
 * version was taken down, is joined across, so the line has no break (#315).
 *
 * On a computer, the day under the pointer has a dot on each line and, over the
 * line, a small box of its numbers: the day, the score, and the baseline's
 * (#296), the score named with its hold (#300). A day the model has no score has
 * none. A phone has no pointer, so the box is for the day tapped (#300): a tap
 * on another day moves it, and one on the same day, or anywhere else, closes it.
 * There the line runs the card's width, so the box keeps inside it, to the left
 * of a tap near its right end, where it had opened past the screen's edge.
 *
 * A home-values model's line (#350), `task` its task or itself, is of months: its
 * 12-month average, with a dot on each month, beside the better simple guess's,
 * dashed, on an axis of months. Its box names the month, and its loss to four
 * places. On a hold's first scored month the guess's line is a single month,
 * which a dash cannot draw, so it has a dot of its own.
 *
 * A weather model's line (#370), `task` its task or itself, is of weeks, drawn
 * as a home-values model's months are: its 13-week average, with a dot on each
 * week, beside the baseline's, dashed, on an axis of weeks. Its box names the
 * week, Monday to Sunday.
 *
 * A refiner model's line (#376) is of nights, drawn as any row's of days: its
 * 20-night average on its score beside its baseline's, dashed, which its box
 * names as the row's gap line does -- see scores.js's refinerBaseline: 'Always
 * up' on Up/down accuracy, and 'Without the floods' on Loss and Up/down AUC.
 *
 * A Chip equipment moves model's line (#393) is of nights too, on the hold its
 * list is on: each night's average since it started, beside the same over every
 * night, dashed, which its box names 'Every night'. It starts at the first night
 * with a buy call scored, where the dashed line starts at the first scored, so
 * the nights between have a dash for the score in their box; and it ends at the
 * newest night with a result on the hold, before those still waiting for one:
 * the newest 2 on 5 days, and the newest 17 on 20 (#395).
 *
 * So is a VIX moves model's (#398): the share of its calls that were right from its
 * first scored night to each night since, on the hold its list is on, beside the
 * baseline's on the same nights, dashed. A model that makes a call only on some nights
 * has neither line until one of them counts, and each has a dot while it is one point.
 *
 * `rows` is the model's track record: undefined while it is on its way, null
 * where it could not be had -- or a weather model's summary's trend, as
 * weekRows makes it rows, as a track record's (#370), or a refiner model's, as
 * scores.js's refinerTrend makes it rows (#376), or a Chip equipment moves
 * model's, made rows the same way, of its score's column on the hold (#393), as a
 * VIX moves model's is (#398).
 */
export function TrendLine({ name, rows, axis, score, days = WINDOW, hold = null, task = undefined, stage = null }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const [box, width] = useTrendWidth();
    const [tapped, setTapped] = useState(null);
    const phone = usePhone();
    const months = inMonths(task);
    const weeks = inWeeks(task);
    const chips = inChips(task);
    const vix = inVix(task);

    //
    // whether the rows are of a summary's trend that gives each night's averages
    // and no scores of its own: a refiner model's (#376), a Chip equipment moves
    // model's (#393), or a VIX moves model's (#398)
    //
    const averaged = inRefiners(task) || chips || vix;

    //
    // a line of months, or of weeks (#370), has a dot on each point, and keeps
    // them clear of its box's edges
    //
    const dotted = months || weeks;

    if (rows === undefined) {
        return <span className='model-trend-pending' aria-label='Loading the trend' />;
    }

    //
    // the hold the line is on: the list's, where the record has its columns,
    // and the score's own otherwise, as one before format 5 has (#300) -- and
    // always the list's for a Chip equipment moves model, whose rows are made
    // for it (#393), and a VIX moves one (#398)
    //
    const on = hold && (chips || vix || holdsOf(rows).some((each) => each.days === hold)) ? hold : null;
    const column = columnOf(score, on);
    const byDay = {};

    (rows || []).forEach((row) => {
        byDay[row.day] = row;
    });

    const data = axis.map((day) => {
        const row = byDay[day];
        const held = Boolean(row) && (!on || averaged || scoreIn(row.score, column) !== null);

        return {
            day: day,
            value: held ? scoreIn(row.average, column) : null,
            baseline: held ? scoreIn(row.baseline_average, column) : null,
        };
    });

    if (!data.some((point) => point.value !== null)) {
        //
        // whether any row was scored on the line's score and hold: a refiner
        // model's on its score alone, whose rows carry their averages and nothing
        // else, and before format 17 Up/down accuracy alone of them (#376) -- and
        // a Chip equipment moves model's, whose rows do too, none until a buy
        // call has a result on the hold (#393), and a VIX moves model's, none until
        // a call does (#398)
        //
        const scoredOn = (row) => (averaged ? scoreIn(row.average, column) !== null : !on || scoreIn(row.score, column) !== null);
        const scored = Array.isArray(rows) && rows.some(scoredOn);

        return (
            <span className='model-trend-none' title={noTrendWhy(rows, task, scored, stage)}>
                {'–'}
            </span>
        );
    }

    const label = `${scoreOf(score).label}${namedHold(on, true)}`;

    //
    // a home-values model's guess with a single month on the line (#350), or a
    // weather model's baseline with a single week (#370), or a VIX moves model's with
    // a single night (#398): a dot in its color, where its dashed line would draw
    // nothing, and recharts, on an axis of one point, a dot of its own filled in white
    //
    const lone = (dotted || vix) && data.filter((point) => point.baseline !== null).length === 1;

    //
    // a Chip equipment moves model's line on its first night with a buy call
    // scored (#393): one point, at the end of every night's dashed line, so it
    // has a dot, where a line of one point draws nothing. So does a VIX moves
    // model's on its first night with a call scored (#398)
    //
    const begun = (chips || vix) && data.filter((point) => point.value !== null).length === 1;

    //
    // what the box over the line names a point by, and the dashed line: a day
    // and the baseline, a month and the better simple guess (#350), a week,
    // Monday to Sunday, and the baseline (#370), or a night and the refiner
    // baseline of its score, always calling up or the same model without the
    // floods (#376), or a night and buying the four every night (#393). A VIX moves
    // model's are a night and the baseline (#398)
    //
    let pointName = shortDay;
    let besideName = 'Baseline';

    if (months) {
        pointName = shortMonth;
        besideName = 'Better simple guess';
    } else if (weeks) {
        pointName = weekSpan;
    } else if (averaged && !vix) {
        const baseline = chips ? EVERY_NIGHT : refinerBaseline(score);

        besideName = `${baseline.charAt(0).toUpperCase()}${baseline.slice(1)}`;
    }

    //
    // whether a day has a box: one with a score -- or a Chip equipment moves
    // model's before its first buy call with a result (#393), which has every
    // night's average on the dashed line, and a dash for the score
    //
    const told = (point) => Boolean(point) && (point.value !== null || (chips && point.baseline !== null));

    //
    // the box of the day under the pointer, or tapped, as the model page's
    // panels say a day, each number after its line's mark (#296)
    //
    const tip = ({ active, label: pointed }) => {
        const point = active ? data.find((each) => each.day === (isMobile ? tapped : pointed)) : null;

        if (!told(point)) {
            return null;
        }

        return (
            <div className='model-tip model-trend-tip'>
                <div className='model-tip-title'>{pointName(point.day)}</div>
                <div className='model-tip-row'>
                    <Mark kind='line' color={colors.better} />
                    <span className='model-tip-name'>{label}</span>
                    <span className='model-tip-value'>{formatScore(point.value, score, task)}</span>
                </div>
                {point.baseline === null ? null : (
                    <div className='model-tip-row'>
                        <Mark kind='dashed' color={colors.baseline} />
                        <span className='model-tip-name'>{besideName}</span>
                        <span className='model-tip-value'>{formatScore(point.baseline, score, task)}</span>
                    </div>
                )}
            </div>
        );
    };

    //
    // what the line is, to a screen reader: its score and the span its title
    // says -- a weather model's of its own trend's weeks, and its score alone
    // where its summary gives no number of weeks to say (#370) -- after a comma,
    // so with no capital, as a Chip equipment moves model's title has (#393)
    //
    const span = spanOf(axis, task, days, rows);
    const said = span ? `${label}, ${span.charAt(0).toLowerCase()}${span.slice(1)}` : label;

    //
    // a tap on a phone: the day tapped, where it has a box, and none for a
    // second tap on the same day. Recharts keeps its own day under the last
    // tap, so the dots and the box are shown only while one is tapped here
    //
    const tap = (state) => {
        const day = state && state.activeLabel;
        const point = data.find((each) => each.day === day);

        setTapped(told(point) && day !== tapped ? day : null);
    };

    const showing = !isMobile || Boolean(tapped);

    //
    // on a computer the box stands beside the pointer, past the line's right end
    // (#318). It stays over the line on a phone, and on a Chip equipment moves
    // model's row (#393), where the numbers after its longest name, 'Buy calls
    // that made money, 20-day hold' (#395), would stand past the card's edge
    //
    const beside = !isMobile && !chips;

    const chart = (
        <span
            ref={box}
            className='model-trend'
            role='img'
            aria-label={`${name}'s ${said}`}
        >
            <LineChart
                width={width}
                height={phone ? TREND_HEIGHT_PHONE : TREND_HEIGHT}
                data={data}
                margin={dotted ? MONTH_MARGIN : DAY_MARGIN}
                onClick={isMobile ? tap : undefined}
            >
                <XAxis dataKey='day' hide />
                <YAxis hide domain={dotted ? monthDomain(data) : ['dataMin', 'dataMax']} reversed={scoreOf(score).lower} />
                <ChartTip
                    content={tip}
                    cursor={false}
                    isAnimationActive={false}
                    allowEscapeViewBox={{ x: beside, y: true }}
                    position={{ y: TIP_ABOVE }}
                    wrapperStyle={{ zIndex: 10, pointerEvents: 'none' }}
                    {...(isMobile ? { trigger: 'click', active: showing } : {})}
                />
                <Line
                    dataKey='baseline'
                    stroke={colors.baseline}
                    strokeWidth={1.5}
                    strokeDasharray={BASELINE_DASH}
                    dot={lone ? { r: MONTH_DOT, fill: colors.baseline, stroke: 'none' } : false}
                    activeDot={showing ? { r: 2.5, fill: colors.baseline, stroke: 'none' } : false}
                    isAnimationActive={false}
                    connectNulls
                />
                <Line
                    dataKey='value'
                    stroke={colors.better}
                    strokeWidth={2}
                    connectNulls
                    dot={dotted || begun ? { r: MONTH_DOT, fill: colors.better, stroke: 'none' } : false}
                    activeDot={showing ? { r: 3, fill: colors.better, stroke: 'none' } : false}
                    isAnimationActive={false}
                />
            </LineChart>
        </span>
    );

    //
    // on a phone, a tap anywhere off the line closes its box. Always about the
    // line there, so a tap does not draw the chart over again, and lose the day
    // recharts keeps for it
    //
    return isMobile
        ? <ClickAwayListener onClickAway={() => tapped && setTapped(null)}>{chart}</ClickAwayListener>
        : chart;
}

TrendLine.propTypes = {
    name: PropTypes.string.isRequired,
    rows: PropTypes.array,
    axis: PropTypes.arrayOf(PropTypes.string).isRequired,
    score: PropTypes.string.isRequired,
    //
    // how many scored days each day's average takes in: the listing's
    // `average_days` (#293) -- or a weather model's weeks, its summary's, or
    // null until it is in (#370)
    //
    days: PropTypes.number,
    //
    // the hold the list is on, where its task has holds (#300)
    //
    hold: HOLD,
    //
    // the task the model predicts, or the model itself, which draws a
    // home-values model's line by month (#350) -- see scores.js's inMonths --
    // and a weather model's by week (#370) -- see inWeeks -- and names a
    // refiner model's dashed line always up (#376) -- see inRefiners -- and a
    // Chip equipment moves model's every night (#393) -- see inChips -- and draws a
    // VIX moves model's averages (#398) -- see inVix
    //
    task: PropTypes.shape({
        id: PropTypes.string,
        task: PropTypes.string,
    }),
    //
    // how far a Chip equipment moves model has come on the hold (#393), or a VIX
    // moves one (#398), for the title of the dash it has until there is a line to draw
    // -- see scores.js's chipStage and vixStage. None for any other model
    //
    stage: PropTypes.oneOf(['waiting', 'no-call', 'scored']),
};

//
// the day a refiner model's first call is scored (#376), before it has a
// scored night: the sell day of its first night -- see scores.js's
// firstCallResult -- until today in New York is past it, as an option-pairs
// model's first result is said (#365). Null once the day has gone by, and for
// a model with no first night. A Chip equipment moves model's on `hold`, as each
// of its holds has a sell day of its own (#393), and a VIX moves one's on `hold`, the
// day the hold ends (#398)
//
function firstCall(model, hold = null) {
    const day = firstCallResult(model, hold);

    return day && day >= newYorkToday() ? day : null;
}

//
// what a refiner model's score is, `score`, in the note its days carry (#376):
// its picks' calls pooled, beside always calling up on Up/down accuracy, and its
// loss or Up/down AUC over its picks beside the same model's without the floods
// -- see scores.js's noteOf -- and before its first result, while it has no
// scored night, `days`, when that comes in and why then: 'Each night’s call is
// scored once its 20 trading days are over: the first, made Mon, Dec 21, on
// Fri, Jan 22.'
//
function refinerNote(model, days, score) {
    const note = noteOf(score, model);
    const first = days ? null : firstCall(model);

    return first
        ? `${note} Each night’s call is scored once its 20 trading days are over: the first, made ${weekDay(firstNight(model))}, on ${weekDay(first)}.`
        : note;
}

/**
 * a Refiner moves model's figures on its one hold, 20 days, as its row prints
 * them and /model's list is sorted by them (#376): the listing's on the hold --
 * see scores.js's scoresAt -- and for a score the hold gives none of, the
 * model's own, as where the api gives the hold Up/down accuracy alone and the
 * model its loss and Up/down AUC too, from format 17.
 */
export function refinerOn(model, hold, rows) {
    const on = scoresAt(model, hold, rows);

    //
    // a set of the model's own scores, `own`, with each the hold gives in its
    // place, `held`
    //
    const filled = (held, own) => {
        const scores = { ...own };

        Object.keys(held || {}).forEach((key) => {
            if (scoreIn(held, key) !== null) {
                scores[key] = held[key];
            }
        });

        return scores;
    };

    return { ...on, score: filled(on.score, model.score), baseline: filled(on.baseline, model.baseline) };
}

//
// how many days the score's figure takes in, as #300 says it under
// the figure: 'last 20 days', '9 days so far', 'no scored days yet' on a hold
// that has none, and 'last 20 days before retiring' for a retired model -- the
// listing's `average_days` (#293), or on a hold, the hold's own days.
//
// An option-pairs model's hold with none says when its first result comes in
// (#365), 'First result on Thu, Jan 14', until today in New York is past that
// day, when it says it has none as any other row does -- see scores.js's
// firstResultDay. So does a refiner model with no scored night (#376), 'First
// result on Fri, Jan 22' -- see firstCall
//
function daysLabel(model, hold, rows) {
    const on = scoresAt(model, hold, rows);
    const days = averageDays(model);

    if (inRefiners(model) && !on.days) {
        const first = firstCall(model);

        return first ? firstResultLine(first) : 'no scored days yet';
    }

    if (on.hold && !on.days) {
        const first = firstResultDay(model, on.hold, newYorkToday());

        return first ? firstResultLine(first) : 'no scored days yet';
    }

    if (statusOf(model) === 'retired') {
        return `last ${days} days before retiring`;
    }

    return on.days < days ? `${on.days} ${on.days === 1 ? 'day' : 'days'} so far` : `last ${days} days`;
}

//
// when the live version went live and how, and how many attempts did, as the
// foot of a row says it (#300): 'Live since Wed Oct 28, nightly update', '4 of 30
// attempts went live'. A retired model's says when it retired, and one taken
// down when it was, and why (#263) -- naming no hold for a model that predicts
// one (#361).
//
// When is the date the version went live, as its page has it (#320), but for a
// weather model's page, which names its Monday (#370): the listing's own, from
// format 19 on (#384) -- see scores.js's wentLiveOn. Where the listing has none,
// it is still worked out. The list has no history, so it is the day after the
// one the version was built from, which differs from the page's only for a night
// the trainer ran more than a day late.
//
// A formula makes no attempts (#365): it is checked, not trained, so its line
// counts the go-live checks it passed, '1 of 1 go-live checks passed'. A Chip
// equipment moves formula has no such checks (#393): its line says that it never
// trains, and it has one version, so when it went live names no kind of it. So does
// the VIX moves' formula's (#398). The other VIX moves models' new versions always go
// live, so in place of how many did, theirs says how the live one came to be, as
// their pages do -- 'a monthly retrain', or 'its first version'
//
function sinceOf(model, status) {
    const vix = inVix(model);
    const alone = (inChips(model) || vix) && isFormula(model);
    let went = `${model.attempts.went_live} of ${model.attempts.total} attempts went live`;

    if (alone) {
        went = NEVER_TRAINS;
    } else if (isFormula(model)) {
        went = `${model.attempts.went_live} of ${model.attempts.total} go-live checks passed`;
    } else if (vix && status !== 'retired') {
        const named = liveKind(model.live.kind);

        went = named && model.live.kind !== 'first' ? `a ${named}` : 'its first version';
    }

    if (status === 'retired') {
        return { since: `Retired ${shortDay(model.retired)}`, went: went };
    }

    if (status === 'down') {
        const why = checkWords(model.down, model);

        return { since: takenDown(model.down.since), went: went, why: `${why.charAt(0).toUpperCase()}${why.slice(1)}.` };
    }

    const kind = alone || vix ? '' : liveKind(model.live.kind);
    const on = wentLiveOn(model);

    return {
        since: on ? `Live since ${nightName(on)}${kind ? `, ${kind}` : ''}` : 'No live version yet',
        went: went,
    };
}

/**
 * loss's parts in place of its sum (#283), as #300 lays them out: a line
 * over them, 'Loss 1.602, part by part, last 20 days', and a column
 * each across a wide screen -- its name, its average, and how it stands against
 * the baseline's -- or on a phone's card a line each. From the newest day of the
 * model's track record, as its own page has them (#265), on the hold the list is
 * on (#300). Bars while the record is on its way, and dashes where it could not
 * be had or has no parts.
 *
 * A stock model's three fill the room, as the two of 5-minute moves do (#361).
 * An options model's two (#322) stand centered in it, under a line only as wide
 * as they are -- see '_model.scss'. Its loss and days on a hold the listing
 * gives no scores on, as before format 5, are its track record's, as a row's one
 * score is, with a bar in their place while the record is on its way -- see
 * scoresAt.
 *
 * A model that predicts only some of them shows those alone, where the other
 * rows have them, after a sentence in place of the rest (#361) -- whether or not
 * its track record is in, or has a scored day yet.
 */
export function PartCells({ model, rows, task = undefined, hold = undefined }) {
    const on = scoresAt(model, hold, rows);
    const parts = Array.isArray(rows) && rows.length ? lossParts(rows[rows.length - 1], on.hold, task) : [];
    const own = partsOf(task).filter((each) => isOwnPart(model, each.key));
    const only = onlyWords(model);
    const centered = tradesOptions(task);

    return (
        <div className={`model-cell model-cell-parts${centered ? ' model-cell-parts-centered' : ''}`}>
            <InfoNote note={noteOf(DEFAULT_SCORE, task, on.hold)} className='model-parts-note model-noted'>
                {on.pending
                    ? <PendingBar width='14rem' />
                    : `Loss ${formatScore(scoreIn(on.score, DEFAULT_SCORE), DEFAULT_SCORE)}, part by part, ${daysLabel(model, hold, rows)}`}
            </InfoNote>
            <ul className={`model-part-cells${centered ? ' model-part-cells-centered' : ''}`} aria-label='Loss, part by part'>
                {only ? <li className='model-part-cell model-part-cell-only'>{only.row}</li> : null}
                {own.map((each) => {
                    const part = parts.find((one) => one.key === each.key);

                    return (
                        <li key={each.key} className='model-part-cell'>
                            <span className='model-part-cell-name'>{each.label}</span>
                            <span className='model-part-cell-value'>
                                {rows === undefined ? <PendingBar width='2.5rem' /> : formatScore(part ? part.value : null, DEFAULT_SCORE)}
                            </span>
                            <span className={`model-gap model-gap-${part && part.stands ? part.stands : 'level'}`}>
                                {part && part.stands ? partGap(part) : ''}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

PartCells.propTypes = {
    model: PropTypes.shape({
        retired: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
    }).isRequired,
    //
    // the model's track record: undefined while it is on its way, null where it
    // could not be had
    //
    rows: PropTypes.array,
    task: PropTypes.shape({
        id: PropTypes.string.isRequired,
        scores: PropTypes.arrayOf(PropTypes.string),
    }),
    //
    // the hold the list is on, where its task has holds (#300)
    //
    hold: HOLD,
};

//
// how many months a home-values model's loss takes in (#350), as daysLabel says
// a row's days: '5 months so far' until it has MONTHS, 'last 12 months' from
// then, 'no scored months yet' on a hold with none, and for a retired model, the
// months before it retired. `days` is how many the hold has scored, the
// listing's -- see scores.js's scoresAt
//
function monthsLabel(model, days) {
    if (!days) {
        return 'no scored months yet';
    }

    const over = days < MONTHS ? `${days} ${days === 1 ? 'month' : 'months'}` : `last ${MONTHS} months`;

    if (statusOf(model) === 'retired') {
        return `${over} before retiring`;
    }

    return days < MONTHS ? `${over} so far` : over;
}

//
// the newest month of a home-values model's track record, `rows`, scored on
// `hold` (#350): the month its row names as its newest, and whose averages the
// simple guesses' lines are from. None while the record is on its way, where it
// could not be had, or where it has no month scored on the hold
//
function newestMonth(rows, hold) {
    const column = columnOf(DEFAULT_SCORE, hold);
    const scored = Array.isArray(rows) ? rows.filter((row) => scoreIn(row.score, column) !== null) : [];

    return scored.length ? scored[scored.length - 1] : null;
}

/**
 * what a home-values model's row says under its description (#350): its newest
 * month scored on the hold the list is on, and how many ZIP codes it was scored
 * on that hold -- 'Newest scored month: February 2027, 26,418 ZIP codes' -- from
 * its track record, then where its numbers come from, 'Home values: housing
 * market'. A bar in the month's place while the record is on its way, and no
 * month before its first is scored on the hold.
 */
function MonthLines({ model, rows, hold }) {
    const { days } = scoresAt(model, hold, rows);
    const newest = newestMonth(rows, hold);
    let line = null;

    if (days && rows === undefined) {
        line = <p className='model-newest'><PendingBar width='16rem' /></p>;
    } else if (newest) {
        const zips = newest[columnOf('zips', hold)];
        const count = Number.isInteger(zips) ? `, ${zips.toLocaleString('en-US')} ${zips === 1 ? 'ZIP code' : 'ZIP codes'}` : '';

        line = <p className='model-newest'>{`Newest scored month: ${monthName(newest.day)}${count}`}</p>;
    }

    return (
        <>
            {line}
            <p className='model-credit'>{HOUSING_CREDIT}</p>
        </>
    );
}

MonthLines.propTypes = {
    model: PropTypes.shape({
        scored_days: PropTypes.number.isRequired,
    }).isRequired,
    rows: PropTypes.array,
    hold: HOLD,
};

//
// the two simple guesses a home-values model is set beside in place of the
// baseline (#350), each by the name its line gives it and the field of a track
// record's row its averages are in: no change, and last month's change carried
// forward
//
const GUESSES = [
    { key: 'no_change_average', name: 'no change' },
    { key: 'carried_average', name: 'carried forward' },
];

/**
 * a home-values model's loss, in a score's place (#350): the listing's, over its
 * latest 12 scored months on the hold the list is on, to four places; then how it
 * stands against each simple guess over the same months, the newest month's
 * averages on the hold in its track record -- '▲ 0.0009 better than no change,
 * 0.0051' -- in place of the line against the baseline; and last how many
 * months it takes in, which carries the note on what its loss is. A bar for each
 * guess's line while the record is on its way, and no line for a guess it has no
 * averages of, nor before the first month is scored.
 */
function MonthScore({ model, score, rows, hold }) {
    const on = scoresAt(model, hold, rows);
    const value = scoreIn(on.score, score);
    const newest = newestMonth(rows, hold);
    let lines = [];

    if (on.days && rows === undefined) {
        lines = GUESSES.map((guess) => <span key={guess.key} className='model-gap'><PendingBar width='12rem' /></span>);
    } else if (newest) {
        lines = GUESSES.map((guess) => {
            const than = scoreIn(newest[guess.key], columnOf(score, hold));
            const gap = betterBy(value, than, score);

            return gap === null ? null : (
                <span key={guess.key} className={`model-gap model-gap-${standing(gap, score, model)}`}>
                    {gapWords(gap, score, ` than ${guess.name}`, `level with ${guess.name}`, model)}
                    {`, ${formatScore(than, score, model)}`}
                </span>
            );
        }).filter(Boolean);
    }

    return (
        <div className='model-cell model-cell-score'>
            <span className='visually-hidden'>{`${scoreOf(score).label}${namedHold(on.hold, true)}: `}</span>
            <span className='model-score-value'>{on.pending ? <PendingBar width='3.5rem' /> : formatScore(value, score, model)}</span>
            <InfoNote note={noteOf(score, model, on.hold)} className='model-score-days model-noted'>
                {on.pending ? <PendingBar width='5rem' /> : monthsLabel(model, on.days)}
            </InfoNote>
            {lines.length ? <span className='model-guesses'>{lines}</span> : null}
        </div>
    );
}

MonthScore.propTypes = {
    model: PropTypes.shape({
        retired: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
    }).isRequired,
    score: PropTypes.string.isRequired,
    rows: PropTypes.array,
    hold: HOLD,
};

//
// how a row's score stands against the baseline's, under its figure, as #300
// has it: '▲ 0.104 better than baseline, 1.016', `gap` as betterBy gives it and
// `baseline` the baseline's own score -- an empty line where either is
// missing. A weather model's row has the same line (#370), and a refiner
// model's names its baseline by what it is on its score, `name`, always calling
// up or the same model without the floods (#376): '▲ 2.5 pts better than always
// up, 65.0%', '▲ 0.004 better than without the floods, 0.692'. A Chip equipment
// moves model's is buying the four every night (#393): '▲ 0.48 pts better than
// every night, +0.50%'
//
function gapLine(gap, baseline, score, name = 'baseline') {
    return (
        <span className={`model-gap model-gap-${standing(gap, score)}`}>
            {gapWords(gap, score, ` than ${name}`, levelWith(name))}
            {gap === null ? '' : `, ${formatScore(baseline, score)}`}
        </span>
    );
}

//
// how many weeks a weather model's loss takes in (#370), as monthsLabel says a
// home-values model's months: '4 weeks so far' until it has the weeks its
// scores average, its summary's `average_days`, 13 -- see scores.js's
// withSummary and averageDays -- 'last 13 weeks' from then, 'no scored weeks
// yet' before its first, and for a retired model, the weeks before it retired.
// Where it has no number of them, as where its summary could not be had, the
// weeks so far, as its status reads New. `weeks` is how many it has scored, the
// listing's
//
function weeksLabel(model, weeks) {
    const most = averageDays(model);

    if (!weeks) {
        return 'no scored weeks yet';
    }

    const all = Number.isInteger(most) && weeks >= most;
    const over = all ? `last ${most} weeks` : `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;

    if (statusOf(model) === 'retired') {
        return `${over} before retiring`;
    }

    return all ? over : `${over} so far`;
}

/**
 * what a weather model's row says under its description (#370), as a
 * home-values model's says its newest month: its newest scored week, Monday to
 * Sunday -- 'Newest scored week: Dec 7 – Dec 13' -- the newest week of its
 * summary's trend. A bar in its place while the summary is on its way, and none
 * where it could not be had, nor before its first week is scored.
 */
function WeekLines({ model, summary, hold }) {
    const { days } = scoresAt(model, hold);
    const trend = trendOf(summary);

    if (days && summary === undefined) {
        return <p className='model-newest'><PendingBar width='12rem' /></p>;
    }

    return trend.length
        ? <p className='model-newest'>{`Newest scored week: ${weekSpan(trend[trend.length - 1].day)}`}</p>
        : null;
}

WeekLines.propTypes = {
    model: PropTypes.shape({
        scored_days: PropTypes.number.isRequired,
    }).isRequired,
    //
    // undefined while it is on its way, and null where it could not be had
    //
    summary: SUMMARY,
    hold: HOLD,
};

/**
 * a weather model's loss, in a score's place (#370), as any model's score is:
 * the listing's, on its one hold, to three places, how it stands against the
 * baseline's -- the better of the two simple guesses each week -- on the line
 * every row has, '▲ 0.104 better than baseline, 1.016', and how many weeks it
 * takes in, which carries the note on what its loss is.
 *
 * Over the baseline's line, where its summary has NOAA's loss, from format 15,
 * how it stands against NOAA's, from its loss over the weeks NOAA has, either
 * way round -- '▲ 12% fewer misses than NOAA’s outlook over 13 weeks', or '▼ 12%
 * more misses than NOAA’s outlook over 13 weeks' -- see scores.js's noaaWords.
 * The two lines stand together in the place the baseline's has alone, as a
 * home-values model's guesses' lines do, so a phone's card keeps them under the
 * loss.
 *
 * How many weeks it has scored is the listing's, but how many its loss takes
 * in, 13, is its summary's, so a bar holds their place while the summary is on
 * its way -- or none, before its first week is scored.
 */
function WeekScore({ model, score, summary, hold }) {
    const on = scoresAt(model, hold);
    const value = scoreIn(on.score, score);
    const baseline = scoreIn(on.baseline, score);
    const against = gapLine(betterBy(value, baseline, score), baseline, score);
    const noaa = noaaWords(summary);

    //
    // NOAA's line, its arrow in a span of its own as gapWords draws one, and
    // no arrow where the two had as many misses
    //
    const lines = noaa
        ? (
            <span className='model-guesses'>
                <span className={`model-gap model-gap-${noaa.stands}`}>
                    {noaa.arrow ? <span className='model-gap-arrow'>{noaa.arrow}</span> : null}
                    {noaa.arrow ? ` ${noaa.text}` : noaa.text}
                </span>
                {against}
            </span>
        ) : against;

    return (
        <div className='model-cell model-cell-score'>
            <span className='visually-hidden'>{`${scoreOf(score).label}${namedHold(on.hold, true)}: `}</span>
            <span className='model-score-value'>{formatScore(value, score, model)}</span>
            <InfoNote note={noteOf(score, model, on.hold)} className='model-score-days model-noted'>
                {on.days && summary === undefined ? <PendingBar width='5rem' /> : weeksLabel(model, on.days)}
            </InfoNote>
            {lines}
        </div>
    );
}

WeekScore.propTypes = {
    //
    // with its summary's number of weeks to average -- see scores.js's
    // withSummary
    //
    model: PropTypes.shape({
        retired: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
        average_days: PropTypes.number,
    }).isRequired,
    score: PropTypes.string.isRequired,
    //
    // undefined while it is on its way, and null where it could not be had
    //
    summary: SUMMARY,
    hold: HOLD,
};

//
// how many of a Chip equipment moves model's nights scored on `hold` had a buy
// call (#393), or of a VIX moves one's a call (#398), from its summary, or null where
// it could not be had, or gives nothing on the hold, as one before format 21 on 20
// days (#395)
//
function callNights(summary, hold) {
    const holds = summary && summary.averages ? summary.averages.holds : null;
    const on = holds ? holds[holdKey(hold)] : null;

    return on ? on.call_nights : null;
}

//
// what a Chip equipment moves model's row says in the days' place (#393), by how
// far the model has come on `hold` -- see scores.js's chipStage. Before its first
// result, when that comes in, 'First result on Mon, Jan 4', until today in New
// York is past the day, and then that it has no scored nights. Until a buy call
// has a result, how many nights had none, 'No buy call scored yet, in 12 nights'.
// And from then on, how many of its scored nights had one, '18 buy calls in 87
// nights': the nights are the listing's and the 18 its summary's, so a bar holds
// their place while that is on its way, and where it could not be had the line
// is of the nights alone, '87 nights so far'
//
function nightsLabel(model, hold, summary) {
    const { days } = scoresOn(model, hold);
    const stage = chipStage(model, hold);

    if (stage === 'waiting') {
        const first = firstCall(model, hold);

        return first ? firstResultLine(first) : 'no scored nights yet';
    }

    if (stage === 'no-call') {
        return noCallLine(days);
    }

    return summary === undefined ? <PendingBar width='10rem' /> : buyCallsLine(callNights(summary, hold), days);
}

/**
 * a Chip equipment moves model's score, in a score's place (#393): the
 * listing's, on the hold the list is on, how it stands against buying the four
 * every night, on the line every row has, '▲ 0.48 pts better than every night,
 * +0.50%', and how many buy calls it averages -- see nightsLabel -- which
 * carries the note on what the score is.
 *
 * Until a buy call has a result on the hold it has no score, so a dash, and no
 * line against every night, whose own average has numbers from the first scored
 * night on.
 */
function ChipScore({ model, score, summary, hold }) {
    const on = scoresOn(model, hold);
    const value = scoreIn(on.score, score);
    const baseline = scoreIn(on.baseline, score);

    return (
        <div className='model-cell model-cell-score'>
            <span className='visually-hidden'>{`${scoreOf(score).label}${namedHold(on.hold, true)}: `}</span>
            <span className='model-score-value'>{formatScore(value, score)}</span>
            <InfoNote note={noteOf(score, model, on.hold)} className='model-score-days model-noted'>
                {nightsLabel(model, hold, summary)}
            </InfoNote>
            {gapLine(betterBy(value, baseline, score), baseline, score, EVERY_NIGHT)}
        </div>
    );
}

ChipScore.propTypes = {
    model: PropTypes.shape({
        started: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
        holds: PropTypes.object,
    }).isRequired,
    score: PropTypes.string.isRequired,
    //
    // undefined while it is on its way, and null where it could not be had
    //
    summary: SUMMARY,
    hold: HOLD,
};

/**
 * a VIX moves model's score, in a score's place (#398): the share of its calls that
 * were right on the hold the list is on, how many nights that is of, and how it stands
 * against the baseline on the same nights, on the line every row has, '▲ 2.5 pts
 * better than baseline, 58.0%'. The one that makes a call only on some nights says how
 * many it made, '9 calls in 81 nights': the nights are the listing's and the 9 its
 * summary's, so a bar holds their place while that is on its way.
 *
 * Before the hold's first result it has a dash and says when that comes in, 'Its first
 * result comes in on Mon, Jan 11.', until today in New York is past the day. Until a
 * call has a result it has a dash too, and says so over how many nights have gone by,
 * '0 of 12 nights'. Neither has a line against the baseline -- see scores.js's
 * vixStage. The line under the figure carries the note on what the score is.
 */
function VixScore({ model, task = undefined, summary, hold }) {
    const on = scoresOn(model, hold);
    const stage = vixStage(model, hold);
    const value = scoreIn(on.score, VIX_SCORE);
    const baseline = scoreIn(on.baseline, VIX_SCORE);
    let words;

    if (stage === 'waiting') {
        const first = firstCall(model, hold);

        words = first ? `Its first result comes in on ${weekDay(first)}.` : 'no scored nights yet';
    } else if (stage === 'no-call') {
        words = `0 of ${nightsWords(on.days)}`;
    } else if (!isFormula(model)) {
        words = callsLine(null, on.days);
    } else {
        words = summary === undefined ? <PendingBar width='10rem' /> : callsLine(callNights(summary, hold), on.days);
    }

    return (
        <div className='model-cell model-cell-score'>
            <span className='visually-hidden'>{`${scoreOf(VIX_SCORE).label}${namedHold(on.hold, true)}: `}</span>
            <span className='model-score-value'>{formatScore(value, VIX_SCORE)}</span>
            <InfoNote note={noteOf(VIX_SCORE, task || model, on.hold)} className='model-score-days model-noted'>
                {words}
            </InfoNote>
            {stage === 'no-call'
                ? <span className='model-gap model-gap-level'>{NO_CALL_SCORED}</span>
                : gapLine(betterBy(value, baseline, VIX_SCORE), baseline, VIX_SCORE)}
        </div>
    );
}

VixScore.propTypes = {
    model: PropTypes.shape({
        started: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
        holds: PropTypes.object,
        type: PropTypes.string,
    }).isRequired,
    task: PropTypes.shape({
        id: PropTypes.string,
    }),
    //
    // undefined while it is on its way, and null where it could not be had
    //
    summary: SUMMARY,
    hold: HOLD,
};

function ModelRow({ model, score, rows, axis, picked, blocked, onPick, held = false, task = undefined, parts = false, hold = null, type = null, category = null, summary = undefined }) {
    const weeks = inWeeks(model);

    //
    // a weather model with the number of weeks its scores average, which its
    // summary gives (#370) -- see scores.js's withSummary -- as its status, the
    // weeks its loss takes in and its trend line's title count them. Any other
    // model as the listing gives it
    //
    const listed = weeks ? withSummary(model, summary) : model;
    const status = statusOf(listed);
    const since = sinceOf(model, status);
    const refiner = inRefiners(model);
    const chips = inChips(model);
    const vix = inVix(model);

    //
    // its scores on the hold the list is on -- a refiner model's its hold's, or
    // its own for a score the hold gives none of (#376), see refinerOn
    //
    const on = refiner ? refinerOn(model, hold, rows) : scoresAt(model, hold, rows);
    const value = scoreIn(on.score, score);
    const baseline = scoreIn(on.baseline, score);
    const gap = betterBy(value, baseline, score);
    const ticked = picked !== null;
    const address = `/model/${encodeURIComponent(model.name)}`;
    const months = inMonths(model);

    //
    // what its trend line draws: its track record -- or a weather model's
    // summary's trend, as it has none (#370), or a refiner model's on its
    // score, whose record the comparison draws (#376), or a Chip equipment
    // moves model's on its score and the hold the list is on (#393) -- and what
    // it spans, over it: the days or months of the axis its list's rows share,
    // while it has any, or a weather model's weeks of its own trend, or every
    // night since a Chip equipment moves model started. A VIX moves model's is its
    // summary's and spans the same (#398)
    //
    let line = rows;
    let stage = null;

    if (weeks) {
        line = weekRows(summary);
    } else if (refiner) {
        line = refinerTrend(summary, score);
    } else if (chips || vix) {
        line = refinerTrend(summary, columnOf(score, hold));
        stage = chips ? chipStage(model, hold) : vixStage(model, hold);
    }

    const span = weeks || chips || vix || axis.length ? spanOf(axis, model, averageDays(listed), line) : '';

    //
    // loss's parts, where the list shows them -- but never on an option-pairs
    // model's row, whose loss has none (#365): it is laid out as on any other
    // score, its loss in the score's place. Nor on a refiner model's, whose
    // loss has none either (#376)
    //
    const split = parts && !refiner && showsParts(score, task || model);

    //
    // an options model's parts stand centered in their room (#322), and when its
    // live version went live lines up with the first of them wherever it stands
    // under them -- see '_model.scss'
    //
    const centered = split && tradesOptions(task);

    //
    // the box, in a span so its tooltip still shows while it is disabled -- a
    // disabled input hears no pointer, and says why it cannot be ticked only
    // through what is around it
    //
    const box = (
        <span className='model-compare-box'>
            <input
                type='checkbox'
                checked={ticked}
                disabled={Boolean(blocked)}
                aria-label={`Compare ${model.name}`}
                onChange={() => onPick(model)}
            />
        </span>
    );

    //
    // the row's figures: the score beside the baseline's, or loss's parts in a
    // list that shows them (#283), or a home-values model's loss beside the two
    // simple guesses (#350), or a weather model's beside the baseline's, as any
    // score's, and NOAA's outlook's where its summary has it (#370). A refiner
    // model's is any score's, beside its baseline on the score -- always calling
    // up, or the same model without the floods -- which its line names and its
    // note explains, with when its first result comes in before then (#376). A
    // Chip equipment moves model's is of its buy calls, beside buying the four
    // every night, and says how many there have been (#393), and a VIX moves model's of
    // its calls, beside the baseline's (#398)
    //
    let figures;

    if (weeks) {
        figures = <WeekScore model={listed} score={score} summary={summary} hold={hold} />;
    } else if (months) {
        figures = <MonthScore model={model} score={score} rows={rows} hold={hold} />;
    } else if (chips) {
        figures = <ChipScore model={model} score={score} summary={summary} hold={hold} />;
    } else if (vix) {
        figures = <VixScore model={model} task={task} summary={summary} hold={hold} />;
    } else if (split) {
        figures = <PartCells model={model} rows={rows} task={task} hold={hold} />;
    } else {
        const figure = refiner ? refinerFigure(value, score) : formatScore(value, score);

        figures = (
            <div className='model-cell model-cell-score'>
                <span className='visually-hidden'>{`${scoreOf(score).label}${namedHold(on.hold, true)}: `}</span>
                <span className='model-score-value'>{on.pending ? <PendingBar width='3.5rem' /> : figure}</span>
                <InfoNote note={refiner ? refinerNote(model, on.days, score) : noteOf(score, task, on.hold)} className='model-score-days model-noted'>
                    {on.pending ? <PendingBar width='5rem' /> : daysLabel(model, hold, rows)}
                </InfoNote>
                {refiner ? gapLine(gap, baseline, score, refinerBaseline(score)) : gapLine(gap, baseline, score)}
            </div>
        );
    }

    //
    // #300's row: the name and its status over the description,
    // the score -- or loss's parts -- the trend line, and when the live version
    // went live. The box that ticks it for the comparison comes first, and its
    // bell after its status, as #300 draws neither -- and from format 13 its
    // type's badge between the two (#368), and from format 14 its category's
    // after its type's (#370).
    //
    // A weather model still trained, and not taken down, has a link to the table
    // of each state's predictions on its page (#370), as an options model's has
    // to its picks, and for the same reasons -- and a refiner model to its calls
    // there (#376), which a signed-out reader is asked to sign in to see, and a
    // Chip equipment moves model to tonight's (#393), and a VIX moves one (#398), as is
    // asked there too
    //
    return (
        <div className={`model-row${status === 'retired' ? ' model-row-retired' : ''}${centered ? ' model-row-centered' : ''}`} role='listitem'>
            <div className='model-cell model-cell-compare'>
                {blocked ? <Tooltip title={blocked}>{box}</Tooltip> : box}
                {ticked
                    ? <span className='model-swatch' style={{ backgroundColor: COMPARE_COLORS[picked] }} aria-hidden='true' />
                    : null}
            </div>
            <div className='model-cell model-cell-model'>
                <div className='model-name-line'>
                    <Link className='model-name' to={address}>{model.name}</Link>
                    <StatusPill model={listed} />
                    <TypePill name={type} />
                    <CategoryPill category={category} />
                    <AlarmBell model={model} held={held} />
                </div>
                {model.description ? <p className='model-description'>{model.description}</p> : null}
                {tradesOptions(task) && status !== 'retired' && status !== 'down'
                    ? <Link className='model-picks-link' to={`${address}/picks`}>See its picks &rsaquo;</Link>
                    : null}
                {inPairs(model) && status !== 'retired' && status !== 'down'
                    ? <Link className='model-picks-link' to={`${address}/pairs`}>See its pairs &rsaquo;</Link>
                    : null}
                {weeks && status !== 'retired' && status !== 'down'
                    ? <Link className='model-picks-link' to={`${address}#model-states`}>See each state’s predictions &rsaquo;</Link>
                    : null}
                {refiner && status !== 'retired' && status !== 'down'
                    ? <Link className='model-picks-link' to={`${address}#calls`}>See its calls &rsaquo;</Link>
                    : null}
                {(chips || vix) && status !== 'retired' && status !== 'down'
                    ? <Link className='model-picks-link' to={`${address}#calls`}>See tonight’s call &rsaquo;</Link>
                    : null}
                {months ? <MonthLines model={model} rows={rows} hold={hold} /> : null}
                {weeks ? <WeekLines model={model} summary={summary} hold={hold} /> : null}
            </div>
            {figures}
            <div className='model-cell model-cell-trend'>
                {span ? <span className='model-trend-span'>{span}</span> : null}
                <TrendLine
                    name={model.name}
                    rows={line}
                    axis={axis}
                    score={score}
                    days={averageDays(listed)}
                    hold={hold}
                    task={task || model}
                    stage={stage}
                />
            </div>
            <div className='model-cell model-cell-since'>
                <span className='model-since'>{since.since}</span>
                <span className='model-since-went'>{since.went}</span>
                {since.why ? <span className='model-since-why'>{since.why}</span> : null}
            </div>
        </div>
    );
}

ModelRow.propTypes = {
    model: PropTypes.shape({
        name: PropTypes.string.isRequired,
        task: PropTypes.string.isRequired,
        description: PropTypes.string,
        retired: PropTypes.string,
        scored_days: PropTypes.number.isRequired,
        //
        // how many scored days its scores average, the listing's (#293)
        //
        average_days: PropTypes.number,
        live: PropTypes.shape({
            since: PropTypes.string,
            went_live_on: PropTypes.string,
            kind: PropTypes.string,
        }).isRequired,
        attempts: PropTypes.shape({
            total: PropTypes.number.isRequired,
            went_live: PropTypes.number.isRequired,
        }).isRequired,
        score: PropTypes.object,
        baseline: PropTypes.object,
        //
        // the night the trainer took its live version down, why, and the check
        // that did it, none for a take-down no check did (#295), or null while
        // it is live -- see worker/model/report.js
        //
        down: PropTypes.shape({
            since: PropTypes.string.isRequired,
            reason: PropTypes.string,
            days: PropTypes.number,
            in_a_row: PropTypes.number,
        }),
        //
        // what type of model it is, from format 13 (#365): a formula, as
        // tables-pairs is, counts go-live checks at its foot, and has no bell --
        // and one of the Chip equipment moves says there that it never trains
        // (#393), as the VIX moves' does (#398)
        //
        type: PropTypes.string,
    }).isRequired,
    score: PropTypes.string.isRequired,
    //
    // the model's track record: undefined while it is on its way, null where it
    // could not be had
    //
    rows: PropTypes.array,
    axis: PropTypes.arrayOf(PropTypes.string).isRequired,
    //
    // the color slot it holds in the comparison, or null where it is not ticked
    //
    picked: PropTypes.number,
    //
    // why it cannot be ticked, or null where it can
    //
    blocked: PropTypes.string,
    onPick: PropTypes.func.isRequired,
    //
    // whether the reader holds the model's alarm, which rings its bell
    //
    held: PropTypes.bool,
    //
    // the task it predicts, as the listing describes it, whose note on the
    // score is the one the score's name carries (#279) -- see scores.js's
    // noteOf
    //
    task: PropTypes.shape({
        id: PropTypes.string.isRequired,
        scores: PropTypes.arrayOf(PropTypes.string),
    }),
    //
    // whether the list shows loss's three parts in place of its sum (#283) --
    // see scores.js's showsParts. A home-values model's row never does (#350),
    // nor an option-pairs model's, whatever the list says (#365), nor a
    // weather model's (#370)
    //
    parts: PropTypes.bool,
    //
    // the hold the list is on, where its task has holds (#300): its score, how
    // it stands, its days, its trend line and loss's parts follow it, and a
    // home-values model's newest month and its simple guesses' lines (#350)
    //
    hold: HOLD,
    //
    // what type of model it is, in the filters' words, for its badge (#368) --
    // see scores.js's modelTypeName -- or null for none
    //
    type: PropTypes.string,
    //
    // what the model is about, { id, name }, as the listing's categories give
    // it, for its badge after its type's (#370) -- see scores.js's categoryOf --
    // or null for none, as before format 14
    //
    category: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
    }),
    //
    // a weather model's summary (#370), for the weeks its scores average,
    // NOAA's outlook beside them and its trend line, or a refiner model's, for
    // its trend line (#376), or a Chip equipment moves model's, for its trend
    // line and how many of its nights had a buy call (#393), or a VIX moves model's,
    // for its trend line and how many had a call (#398): undefined while it is on its
    // way, and null where it could not be had. None for any other model
    //
    summary: SUMMARY,
};

export default ModelRow;
