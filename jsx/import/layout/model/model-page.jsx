/**
 * model-page.jsx: /model/:model, one model on its own (#243).
 *
 * Under the model's name, its status and what it predicts: the score picker
 * /model shares -- see redux/container/model.jsx -- and three figures: when its
 * live version went live, how many of its nightly attempts did, and its score,
 * over the listing's `average_days` (#293), beside the baseline's and where it
 * stands among the models of its task.
 * The score's name carries a note on what it measures, and while Loss is picked,
 * the three scores it adds up are under it (#265). On a wide screen, each figure
 * has rows of what it is made of: how the live version came to be live and how
 * close it is to being taken down, how the attempts went, and where the score
 * stands (#267). Then its two charts, each with a table of its numbers:
 *
 *     attempts-chart.jsx   each night's new version against the version in
 *                          charge and the simple guess, how far it beat or
 *                          missed the simple guess, how long it took, and a
 *                          panel of the night picked (#318)
 *     track-chart.jsx      every day it predicted, with another model of its
 *                          task picked from a menu, a tick on each night a new
 *                          version went live, and one on each day whose score
 *                          took the live version down
 *
 * The trainer takes a live version down when it keeps doing worse than the
 * know-nothing baseline (#263), and from format 4 when it went live without
 * beating the baseline, or its track record showed nothing better (#295). The
 * first figure then says when, and why, and that nothing predicts until a new
 * version beats the baseline; and under the score, how many days in a row each
 * check has been worse, for any model that has not retired. A listing before
 * format 2 says neither, and the figures are as they were. From format 4 the
 * first figure's rows say what the live version trained on too.
 *
 * The score picker offers the scores the model's task has (#279). An options
 * model's page has a hold picker beside it, which the track record follows --
 * the attempts are scored on the plain scores, which decide what goes live --
 * and its checks say which hold each is of. Its picks are on a page of their
 * own, for signed-in readers, and nothing here shows or asks for them: see
 * picks-page.jsx (#290). On a score of what each model's picks would have made,
 * the track record's menu offers the models of other tasks too.
 *
 * From format 5 a stock model's page has one too (#300): its 1, 5 and 20-day
 * holds, and Combined, their average, with a line under the pickers saying what
 * the hold is and when its results come in. Wherever the listing gives a model's
 * scores on each hold, the score card follows the hold as the track record does
 * -- its figure, its line, its parts -- and only the attempts stay on the 1-day
 * hold, as the trainer judges them. Combined has no top 10: its picker's two are
 * disabled, and a top 10 picked before shows as loss there. A stock model's
 * scores on every hold are in a table under the cards, the hold picked shaded,
 * or on a phone the score picked on every hold.
 *
 * Every take-down check is a table, a row for each hold, and every "better" and
 * "worse" than the baseline carries the list's arrow (#300).
 *
 * While a version predicts, Live or New, its card says under its day that it is
 * the version in charge, which is what the charts below call it, and a phone's
 * box says 'in charge' under its day (#334). A model taken down or retired has
 * none in charge, and says nothing of it.
 *
 * The page is laid out as #300 lays it out: its parts 22px apart, a stock model
 * with holds closing on when each hold's results come in, and its Live version
 * card saying which holds it predicts. Every titled section folds, and stays
 * folded on the next visit -- see parts.jsx's useFolds.
 *
 * The listing says who the model is; its history and its track record are asked
 * for once the listing names it. A name the listing does not hold is a model
 * that does not exist, and the page says so rather than drawing nothing.
 *
 * Beside the name, its bell leads to its alarm page, and rings for a reader who
 * holds the alarm (#255); a retired model has none. See parts.jsx's AlarmBell.
 * From format 13, its type's badge is between its status and its bell, in the
 * words of /model's filters (#368) -- see parts.jsx's TypePill -- and from
 * format 14 its category's, Finance or Weather, right after it, on every page's
 * layout (#370) -- see parts.jsx's CategoryPill.
 *
 * A rates model, tables-gnn or tables-options with three interest rates added,
 * has three cards more once its history says which nights' versions read them
 * (#350): each night's test with and without the rates, which the attempts'
 * chart draws -- see attempts-chart.jsx's RatesTestCard -- then under the track
 * record, how it did against the model without the rates, its twin, asked for
 * as the track record's menu asks for another model -- see track-chart.jsx's
 * AgainstCard -- and the rates its newest predictions read. A twin the listing
 * doesn't hold has no card.
 *
 * tables-housing, the Home values task's model, counts months where the others
 * count days (#350). Its page is laid out as theirs: a tag naming its task
 * beside its status, the housing market credited under its description beside a
 * link to each ZIP code's predictions, its holds of 1, 3 and 12 months its only
 * picker, each of them picked with or without a result, and its three cards in
 * months, its loss to 4 places beside both simple guesses'. Its attempts and its
 * track record are by month -- see night-panel.jsx's AttemptsByMonth and
 * track-chart.jsx's MonthTrackChart -- and how it works closes the page. What
 * doesn't apply to it isn't drawn: loss's parts, the fine-tune and take-down
 * checks, Scores by hold, and when results come in.
 *
 * A page shows only what its model predicts (#361). tables-gnn-prices predicts
 * the size of the next trading day's move and nothing else -- see scores.js's
 * PREDICTS_ONLY -- so its page offers that score and Loss, and no hold, and has
 * no Scores by hold and nothing on when results come in. Its attempts are by the
 * week. Its score card takes its averages, its place among its task's models and
 * tables-gnn's average beside its own from the models' track records, all over
 * the same days, as the listing has no average of the size of the move; and under
 * its track record is how it did against tables-gnn, the model it starts from.
 * tables-minutes' page counts minutes: its holds are 5, 15 and 30 of them, and
 * its attempts are judged on the first.
 *
 * The three option-pairs models' pages are laid out as a daily model's are
 * (#365) -- see pairsPage: under the description, a link to the night's 10 best
 * pairs for signed-in readers, a score picker of the task's four scores, and the
 * 20 and 30-day holds, neither grayed out, then the cards of a page with holds.
 * Until both holds have a result, a card says how its picks did on the nights it
 * was checked on before it went live, from its history -- see BeforeLive -- and
 * where a hold has none yet, the score card and the track record say the day its
 * first comes in. tables-pairs is a formula: it learns from nothing and never
 * gets a new version, so its attempts are the go-live checks it passed, and it
 * has no attempts chart and no bell. The two trained models make one attempt a
 * week, as tables-gnn-prices does, and under their track record is how each did
 * against tables-pairs, the formula they adjust. How it works closes the page,
 * as tables-housing's does. A pairs model is set beside pairs models alone, and
 * no other model beside one.
 *
 * A weather model, the Weather alerts task's, counts weeks where the others
 * count days (#370) -- see scores.js's inWeeks. Its page is laid out as
 * tables-housing's, in weeks, but with no tag naming its task after its badges
 * (#376): its category's, Weather, says enough, and its bell follows it. Under
 * its description the line of its one hold, the Monday-to-Sunday week that
 * starts the Monday after each Monday night it runs, which no picker offers, and
 * its three cards, its loss's first. Its loss, to 3 places, is set beside the
 * baseline, as every model's is -- each week the better of two simple guesses --
 * and beside NOAA's week-2 hazards outlook, scored the same way, only once its
 * summary has NOAA's loss, from format 15: fewer or more misses than NOAA's,
 * from its loss over the weeks NOAA has. Until then nothing on the page names
 * NOAA. NOAA's loss, and how many weeks its scores average, which its status
 * counts up to, are in its summary, which the page asks for beside its history
 * and its track record, and for no other model.
 * Its track record is by week -- see track-chart.jsx's WeekTrackChart --
 * and under it, when its newest predictions were made and when they are scored,
 * beside each state's predictions for a signed-in reader and a way to sign in
 * for anyone else -- see states-table.jsx's StatePicks. How it works and a foot,
 * as the ZIP page's, close the page. What doesn't apply to it isn't drawn:
 * pickers, an attempts chart, loss's parts, the fine-tune and take-down checks,
 * and Scores by hold.
 *
 * The two Refiner moves models call Valero, and five refiners averaged, up or
 * down over 20 trading days, from new flood alerts where refineries are (#376)
 * -- see scores.js's inRefiners, and refinerPage. Their page is laid out as a
 * weather model's: its bell right after its category's badge, Finance, with no
 * tag naming its task. Its score picker offers Loss, Up/down AUC and Up/down
 * accuracy -- see scores.js's REFINER_SCORES -- and its pick picker the picks its
 * summary lists, Valero and Five refiners, or while that isn't in, those its
 * track record has calls for -- a model with one pick has none -- with the
 * picked pick's hold under them. Its score card is the listing's, on the score
 * picked, over the last 20 scored nights, beside always calling up for Up/down
 * accuracy and the same model trained without the floods for the other two, a
 * dash until the listing gives it, and under it the picked pick's figures over
 * every scored night, from the summary, which the page asks for as a weather
 * model's does. Then its monthly attempts, each built from
 * scratch, every one gone live -- see night-panel.jsx's RefinerAttempts -- its
 * track record -- see track-chart.jsx's RefinerTrackChart -- and when its newest
 * calls were made beside the calls themselves, for a signed-in reader -- see
 * calls-table.jsx -- where a link to '#calls' lands. How it works and a foot
 * close the page.
 *
 * From format 20, the one Chip equipment moves model says each night whether to
 * buy four makers of chip equipment on the next trading day (#393) -- see
 * scores.js's inChips, and chipPage. Each call has a result on each hold the
 * listing gives the model: what the four made sold 3 trading days after the buy
 * day, sold 5 after it, and from format 21 sold 20 after it (#395). So its page
 * is laid out as a Refiner moves model's with an option pairs model's hold
 * picker: those holds beside its two scores, none grayed out. Under them is
 * tonight's call, for a signed-in reader, the same whichever hold is picked,
 * where a link to '#calls' lands -- see calls-table.jsx. Then, on the hold
 * picked, its three cards, its track record, what each stock made, and a test
 * on past years -- see chip-charts.jsx -- and the days of its newest call, how
 * it's graded in place of how it works, and a foot. Each hold is in a stage of
 * its own: before its first result, before its first with a buy call, or after
 * that -- see scores.js's chipStage. Its scores are the listing's, over every
 * buy call scored since it started, beside the same over every night. How many
 * buy calls it made, what each stock made and the test on past years are its
 * summary's, asked for beside its track record. It is a formula, which never
 * trains, so its page has no attempts and no bell, and its history isn't asked
 * for.
 *
 * On 20 days each call is scored a second way, with a call option on each of
 * the four in place of its shares (#395). The pickers, the three cards and the
 * bars stay about the shares. The call options are in tonight's call, whichever
 * hold is picked, in the track record's table, in a card of their own after
 * what each stock made, on 20 days alone, and in a paragraph of how it's
 * graded. A listing without that hold has none of them -- see scores.js's
 * hasOptionsHold -- and where the api's answers have no call options, the part
 * they'd be in is left out.
 *
 * From format 22, the three VIX moves models say each night whether the VIX will
 * close higher 5 and 20 trading days later than it closed that day (#398) -- see
 * scores.js's inVix, and vixPage. Their page is laid out as the Chip equipment moves
 * model's: a hold picker, neither hold grayed out, and no score picker, as they have
 * one score; tonight's call, for a signed-in reader, where a link to '#calls' lands
 * -- see calls-table.jsx; three cards, the last how many nights it has been scored
 * on; its track record and a test on past years -- see vix-charts.jsx; and the days
 * of its newest call, how it's graded, and a foot. Each hold is in a stage of its own
 * -- see scores.js's vixStage. One of them is a formula, which makes a call only on
 * some nights and never trains, and its page's words say so. The other two are
 * retrained each month, as a Refiner moves model is. None has a bell, as whether a new
 * version beat the one before it isn't measured, and their history isn't asked for.
 *
 * Note: the model api is built after this page (#243). Until it answers, the
 *       page says it has no models to show, as /model does.
 */

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { Link, useParams } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../../formatter/boundary-error.jsx';
import FigureBoxes from '../../general/figure-boxes.jsx';
import InfoNote from '../../general/info-note.jsx';
import AttemptsChart, { HEIGHT as ATTEMPTS_HEIGHT, TITLE as ATTEMPTS_TITLE, TookValue, WEEKLY_TITLE } from './attempts-chart.jsx';
import TrackChart, { AgainstCard, HEIGHT as TRACK_HEIGHT, MonthTrackChart, RefinerTrackChart, TITLE as TRACK_TITLE, TrackNone, WeekTrackChart, trackTitle } from './track-chart.jsx';
import { AttemptsByMonth, MONTH_TITLE, RefinerAttempts } from './night-panel.jsx';
import { AlarmBell, CategoryPill, FoldTitle, HoldPicker, PickPicker, ScorePicker, StatusPill, TypePill, gapWords, modelsHeld, partGap, useFolds } from './parts.jsx';
import StatePicks from './states-table.jsx';
import RefinerCalls, { ChipCall, ChipWhen, VixCall, VixWhen, formatPoints } from './calls-table.jsx';
import { CallOptions, ChipTrack, EACH_TITLE, EachStock, OPTIONS_TITLE, PAST_TITLE, PastYears } from './chip-charts.jsx';
import { VixPast, VixTrack, firstVixLine } from './vix-charts.jsx';
import { PICKS_SIGNED_OUT, loadChipPicks, loadListing, loadReport, loadSummary, loadVixPicks } from './source.js';
import { gainWords } from './picks-page.jsx';
import { PendingChart, PendingLines, PendingPicker, PendingSummary, STAGGER } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { listSubscriptions, signedIn } from '../../general/account-api.js';
import {
    CHIP_SCORES,
    COMBINED,
    DEFAULT_HOLD,
    DEFAULT_SCORE,
    EVERY_NIGHT,
    HELD_OUT,
    HOUSING_CREDIT,
    MINUTE_HOLDS,
    MONTH_HOLDS,
    NAMED_HOLDS,
    NEVER_TRAINS,
    NO_CALL_SCORED,
    OPTIONS_HOLD,
    PAIR_HOLDS,
    PAIR_SCORES,
    RATES_CREDIT,
    RESULT_NIGHTS,
    VIX_SCORE,
    WEEK_LINE,
    attemptSeconds,
    averageDays,
    averageOver,
    besideModel,
    betterBy,
    categoryOf,
    checkWords,
    checksNote,
    checksTable,
    chipStage,
    chosenScore,
    columnOf,
    comesInLine,
    daysAveraged,
    emptyHolds,
    fineTuneWords,
    firstCallResult,
    firstMonthLine,
    firstResultComes,
    firstResultDay,
    formatScore,
    formatStarted,
    formulaOf,
    hasOptionsHold,
    hasScore,
    heldOut,
    holdKey,
    holdLabel,
    holdLine,
    holdName,
    holdNote,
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
    isMonthHold,
    isWeekly,
    levelWith,
    listedHolds,
    liveKind,
    liveNight,
    lossParts,
    modelTypeName,
    namedHold,
    newYorkToday,
    nextBusinessDay,
    nightName,
    nightsWords,
    noResultsYet,
    noaaOf,
    noaaWords,
    noteOf,
    oneHold,
    onlyWords,
    pickLine,
    pickRows,
    predictedWeek,
    predictsLine,
    predictsOnly,
    readsRates,
    refinerBaseline,
    refinerCardNote,
    refinerFigure,
    resultLag,
    scoreIn,
    scoreKeeper,
    scoreOf,
    scoreOnHold,
    scoredSpan,
    scoresBy,
    scoresFor,
    scoresOn,
    shortDay,
    shortMonth,
    sortModels,
    standing,
    statusOf,
    takenDown,
    trackLine,
    tradesOptions,
    trainedDays,
    trainedOn,
    twoPasses,
    vixStage,
    weekDay,
    weekScored,
    wentLiveNights,
    wentLiveOn,
    whenRows,
    withSummary,
    withoutRates,
} from './scores.js';

//
// what a model whose live version was taken down does until it goes live again
// (#263): a version goes live again only if it beats the baseline on the days it
// was tested on -- or for a formula, tables-pairs (#365), which never gets a new
// version, once it passes a go-live check again, as its pairs page says
//
const DOWN_LINE = 'Nothing predicts until a new version beats the baseline on the days it was tested on.';
export const FORMULA_DOWN_LINE = 'Nothing predicts until it passes a go-live check again.';

//
// the name of the Live version card's row, and of a phone's line under the
// boxes, saying whether the live version's fine-tune passed the trainer's check
// (#315)
//
const FINE_TUNE = 'Fine-tune check';

//
// the line under the Live version card's day while a version predicts, Live or
// New (#334), and under a phone's box's: the attempts' chart and the panel of
// the night picked call it the version in charge, and nothing on the card said
// the two were one. A phone's box is a third of its line, and says it shorter,
// in the box itself rather than in a note behind an icon nobody would tap
//
export const IN_CHARGE = 'the version in charge';
export const IN_CHARGE_SHORT = 'in charge';

//
// each chart's card, as its placeholder draws it while its report is on its way
// (#274): the card's title and the chart's height -- see pending.jsx
//
const ATTEMPTS_CARD = { title: ATTEMPTS_TITLE, height: ATTEMPTS_HEIGHT };
const TRACK_CARD = { title: TRACK_TITLE, height: TRACK_HEIGHT };

//
// the attempts' card of a model that makes one attempt a week, the same way
// (#361)
//
const WEEKLY_ATTEMPTS_CARD = { title: WEEKLY_TITLE, height: ATTEMPTS_HEIGHT };

//
// a home-values model's attempts' card, as its placeholder draws it while its
// history is on its way (#350) -- see night-panel.jsx's AttemptsByMonth
//
const MONTH_ATTEMPTS_CARD = { title: MONTH_TITLE, height: ATTEMPTS_HEIGHT };

//
// the cards a Chip equipment moves model's page draws from its summary, as
// their placeholders draw them while it is on its way (#393) -- see
// chip-charts.jsx: what each stock made, as tall as its five rows on a wide
// screen, and its test on past years, as tall as its chart. Between the two, on
// 20 days alone, what a call option on each stock made (#395), as tall as the
// first, whose rows it has. A VIX moves model's test is as tall as its (#398) -- see
// vix-charts.jsx
//
const EACH_CARD = { title: EACH_TITLE, height: 208 };
const OPTIONS_CARD = { title: OPTIONS_TITLE, height: 208 };
const PAST_CARD = { title: PAST_TITLE, height: 250 };

//
// 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st
//
export function ordinal(place) {
    const teen = place % 100 >= 11 && place % 100 <= 13;
    const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[place % 10];

    return `${place}${!teen && suffix ? suffix : 'th'}`;
}

/**
 * where `model` stands among the models of its task on `score`, best first, in
 * two parts: { rank: '2nd of 3', among: 'Next-day direction models' }, or null
 * where it is the only one, or has no score to stand by. On a `hold` (#300), on
 * each model's scores on it -- see scores.js's scoresOn -- and never among a
 * model that doesn't have the score on it (#361), as tables-gnn-prices doesn't
 * have Up/down AUC, the listing's being the baseline's.
 */
export function rankAmong(model, models, task, score, hold = null) {
    const scored = models.filter((each) => (
        each.task === model.task && hasScore(each, score, hold) && scoreIn(scoresOn(each, hold).score, score) !== null
    ));

    if (scored.length < 2 || !scored.includes(model)) {
        return null;
    }

    const place = sortModels(scored, 'score', score, hold).indexOf(model) + 1;

    return { rank: `${ordinal(place)} of ${scored.length}`, among: `${task ? task.name : model.task} models` };
}

/**
 * the same from the models' track records (#361), `records` by name, for a model
 * whose score the listing has no average of: where `model` stands on the days its
 * own average takes in, among those of its task scored on every one of them. Null
 * while one of their records is on its way, undefined, and where one could not be
 * had, null, as the count would be short of it.
 */
export function rankOverDays(model, models, task, score, records) {
    const peers = models.filter((each) => each.task === model.task);

    if (!peers.every((each) => Array.isArray(records[each.name]))) {
        return null;
    }

    const days = daysAveraged(records[model.name], score, averageDays(model));
    const averages = peers
        .map((each) => ({ name: each.name, average: averageOver(records[each.name], score, days) }))
        .filter((each) => each.average !== null);
    const mine = averages.find((each) => each.name === model.name);

    if (averages.length < 2 || !mine) {
        return null;
    }

    const place = averages.filter((each) => betterBy(each.average, mine.average, score) > 0).length + 1;

    return { rank: `${ordinal(place)} of ${averages.length}`, among: `${task ? task.name : model.task} models` };
}

/**
 * the same as one line, as a phone's note says it: '2nd of 3 Next-day direction
 * models', or ''.
 */
export function placeAmong(model, models, task, score, hold = null) {
    const place = rankAmong(model, models, task, score, hold);

    return place ? `${place.rank} ${place.among}` : '';
}

/**
 * the live version, as the first figure says it: when it went live, and that it
 * is the model's first -- or, for one the trainer took down, when, and the check
 * that did it (#263). A version an update or a retrain made says no more than
 * when: 'nightly update' and 'weekly retrain' are the trainer's words, and meant
 * nothing to a reader (#315). A home-values model's is named, 'a monthly
 * retrain', as /model's row names it (#350): each is built from scratch, once a
 * month.
 *
 * When is the date the version went live, 'Wed Oct 28', as /model's row has it:
 * the listing's own, from format 19 on (#384), or else the morning it ran, as the
 * Attempts card's Last attempt and the attempts' chart name it from the model's
 * `history` (#320) -- see scores.js's wentLiveOn. By the trainer's own day, the
 * same version read 'Oct 27' beside them.
 *
 * A formula's first version, tables-pairs' (#365), says no more than when: it
 * never gets another, so it is never beaten.
 */
export function liveFigure(model, history = null) {
    const status = statusOf(model);
    const since = nightName(wentLiveOn(model, history));

    if (status === 'retired') {
        return {
            value: `Retired ${shortDay(model.retired)}`,
            detail: since ? `its last version went live ${since}` : 'no longer trained',
        };
    }

    if (status === 'down') {
        return {
            value: takenDown(model.down.since),
            detail: checkWords(model.down, model),
        };
    }

    if (model.live.kind === 'first' || !model.live.kind) {
        return {
            value: since || '–',
            detail: isFormula(model) ? '' : 'its first version, not yet beaten',
        };
    }

    return {
        value: since || '–',
        detail: model.live.kind === 'monthly' ? `a ${liveKind(model.live.kind)}` : '',
    };
}

//
// a figure's line as a sentence of its note, where a phone has no room for the
// line under the figure: 'its first version, not yet beaten' as 'Its first
// version, not yet beaten.', and nothing for no line
//
export function sentence(line) {
    return line ? `${line.charAt(0).toUpperCase()}${line.slice(1)}.` : '';
}

/**
 * the line under the Live version card's figure on a wide screen (#267): as
 * liveFigure says it, for a first version or a retired model -- or, for one taken
 * down, why: 'Its 5-day hold did worse than the baseline 5 scored days in a
 * row.' The card says what happens next on a line of its own, in gray. None for
 * a version an update or a retrain made (#315).
 */
export function liveLine(model, history = null) {
    if (statusOf(model) === 'down') {
        return sentence(checkWords(model.down, model));
    }

    return liveFigure(model, history).detail;
}

/**
 * the Live version card's rows on a wide screen (#267), each { key, name, value }:
 *
 *     Predicts                            the holds a stock model predicts, from
 *                                         format 5 (#300), `predicts` -- see
 *                                         scores.js's predictsLine
 *     Trained on                          what the live version learned from, from
 *                                         format 4 (#295), as its first and last
 *                                         days: 'Oct 5 – Oct 19' -- see
 *                                         scores.js's trainedOn
 *     Fine-tune check                     whether its fine-tune on its held-out
 *                                         days passed the trainer's check, and by
 *                                         how much, from format 6 (#315): 'Passed,
 *                                         0.002 better' -- see scores.js's
 *                                         fineTuneWords
 *
 * No Predicts for a model without holds. No Trained on where the listing says
 * nothing of it, as before format 4, and no Fine-tune check where it gives no
 * check, as before format 6. The checks come after the rows, as a table (#300)
 * -- see ChecksTable.
 *
 * A model that makes one attempt a week trains on every day of a long run of them
 * (#361), so its Trained on is how many, '400 days' -- see scores.js's
 * trainedDays -- and a last row, New version, says how often it gets one, 'once a
 * week', until it is retired.
 *
 * Note: #315 took out two rows. 'Beat the version it replaced by', a gap in
 *       loss over 3 held-out days too small to mean anything; and 'First
 *       predicted', the model's first day, which beside the live version's read
 *       as if that version had predicted before it went live.
 */
export function liveRows(model, predicts = '') {
    const rows = [];
    const weekly = isWeekly(model);
    const trained = weekly ? trainedDays(model.live) : trainedOn(model.live);
    const checked = fineTuneWords(model.live && model.live.fine_tune);

    if (predicts) {
        rows.push({ key: 'predicts', name: 'Predicts', value: predicts });
    }

    if (trained) {
        rows.push({ key: 'trained', name: 'Trained on', value: trained });
    }

    if (checked) {
        rows.push({ key: 'fine-tune', name: FINE_TUNE, value: checked });
    }

    if (weekly && statusOf(model) !== 'retired') {
        rows.push({ key: 'often', name: 'New version', value: 'once a week' });
    }

    return rows;
}

/**
 * a home-values model's Live version card's rows on a wide screen (#350), as
 * liveRows gives a daily model's:
 *
 *     Made on                  the date the live version went live, as the
 *                              card's day has it, with its year: 'Tue Dec 22,
 *                              2026' -- see scores.js's wentLiveOn
 *     Housing market month     the month of home values it predicts from, its
 *                              night's in `history`: 'Oct 2026'
 *     Trained on               the months it learned from, with their years, the
 *                              3 it used to decide when to stop among them:
 *                              'Apr 2016 – Jun 2026' -- see scores.js's trainedOn
 *
 * A row with nothing to say is left out: Made on with no live version, the month
 * while the history is on its way or names no month, and Trained on where the
 * listing says nothing of it.
 */
export function monthLiveRows(model, history = null) {
    const made = wentLiveOn(model, history);
    const night = Array.isArray(history) ? history.find((row) => row.day === model.live.since) : null;

    return [
        { key: 'made', name: 'Made on', value: made ? `${nightName(made)}, ${made.slice(0, 4)}` : '' },
        { key: 'month', name: 'Housing market month', value: night ? shortMonth(night.month) : '' },
        { key: 'trained', name: 'Trained on', value: trainedOn(model.live, true) },
    ].filter((row) => row.value);
}

/**
 * the take-down checks of a model still trained, as a table (#300) -- see
 * scores.js's checksTable -- or null for a retired one, or a listing that gives
 * none, as before format 2. One that predicts a single hold has one row, naming
 * none (#361).
 */
export function checksOf(model) {
    return statusOf(model) === 'retired' ? null : checksTable(model.behind, model);
}

//
// the line under the Attempts card's figure on a wide screen (#267): what its
// count is of (#300)
//
export const ATTEMPTS_LINE = 'of every nightly update and weekly retrain';

//
// the same for a home-values model (#350), which makes one attempt a month, a
// new version built from scratch each time, and a phone's note on its box
//
export const MONTH_ATTEMPTS_LINE = 'one a month, each built from scratch';
export const MONTH_WENT_NOTE = 'Of every monthly retrain, how many went live and replaced the version in charge.';

//
// and for a model that makes one attempt a week (#361): the line, the note at the
// card's foot, and a phone's note on its box, which has both
//
export const WEEKLY_ATTEMPTS_LINE = 'one attempt a week';
export const WEEKLY_ATTEMPTS_NOTE = `Each one is trained from scratch, then tested on the ${HELD_OUT} newest days whose results are in.`;
export const WEEKLY_WENT_NOTE = `Of every weekly attempt, how many went live and replaced the version in charge. ${WEEKLY_ATTEMPTS_NOTE}`;

//
// the same of an option pairs model that learns (#365), which also makes one a
// week, tested on its newest nights with results on both its holds
//
export const PAIRS_ATTEMPTS_NOTE = 'Each one is tested on the newest nights whose results are in, on both holds.';
export const PAIRS_WENT_NOTE = `Of every weekly attempt, how many went live and replaced the version in charge. ${PAIRS_ATTEMPTS_NOTE}`;

//
// and for a formula, tables-pairs (#365), which never changes, so makes no
// attempts and is only checked before it goes live: the card's name, its line
// and the note at its foot, and a phone's box's name, its shorter one, and its
// note, which has both
//
export const CHECKS_TITLE = 'Go-live checks passed';
export const CHECKS_SHORT = 'Checks passed';
export const CHECKS_LINE = 'of every go-live check';
export const FORMULA_NOTE = 'A formula doesn’t change, so it’s checked again only after a take-down.';
export const CHECKS_NOTE = `Of every go-live check, how many it passed. ${FORMULA_NOTE}`;

//
// the line under the score card's figure, and under a phone's score line
// (#318): its score is how the model's published predictions did, scored once
// their results came in -- not a new version's test before it took over, which
// the attempts' card shows, and whose loss read as the same thing
//
export const SCORED_LINE = 'How its published predictions did, scored after the fact.';

//
// the note at the Attempts card's foot for a stock model with holds (#300): why
// its attempts are judged on the 1-day hold, and how its longer holds are judged
//
export const ATTEMPTS_NOTE = `Each night’s attempt is tested on the newest ${HELD_OUT} days, which don’t have 5 or 20-day results yet. The longer holds are judged on their real scored days, by the take-down checks.`;

//
// the same for a home-values model (#350): its attempts are judged on the
// 1-month hold, whichever hold is picked
//
export const MONTH_ATTEMPTS_NOTE = 'Attempts are judged on the 1-month hold, so the hold picker doesn’t change this card.';

//
// and for 5-minute moves (#361), judged on the 5-minute hold
//
export const MINUTE_ATTEMPTS_NOTE = 'Attempts are judged on the 5-minute hold, so the hold picker doesn’t change this card.';

/**
 * the Attempts card's rows on a wide screen (#267), as liveRows gives them: how
 * many nightly updates and weekly retrains went live, of how many, '3 of 7 went
 * live' -- or a home-values model's monthly retrains (#350) -- a kind with no
 * attempts has no row -- then the newest night, named for
 * the morning its test ran (#318), 'Wed Oct 28, took over', and when it started,
 * its day before its time (#327), 'Wed Oct 28, 4:43 AM ET', and how long it
 * took, where the history has its times. Last, for a model with holds, `held`,
 * that attempts are judged on the 1-day hold -- or on the hold `held` names, a
 * home-values model's 1-month hold (#350) or 5-minute moves' 5-minute hold
 * (#361). None where there is no history. `weekly`, for a model whose every
 * attempt is a weekly retrain, has no row counting them, which the card's figure
 * does (#361), and nor has a `formula`, whose attempts are its go-live checks
 * (#365): its newest is its Last check, 'Mon Dec 14, passed' or 'not passed'.
 *
 * Its time is the whole attempt (#318): from format 6 the new version's
 * fine-tuning counts too, and the info icon after it says what the time is made
 * of -- see scores.js's attemptSeconds and twoPasses. A night with no
 * fine-tuning reads as it always did.
 *
 * Note: #320 took out the night's test loss beside the version in charge's. A
 *       test score sat beside the score card's real one, and read as a second
 *       answer to the same question. The attempts' card has the test's scores,
 *       under a title and a line that say what the test is.
 */
export function attemptRows(history, held = false, weekly = false, formula = false) {
    if (!Array.isArray(history) || !history.length) {
        return [];
    }

    const rows = [];
    const kinds = weekly || formula ? [] : [['nightly', 'Nightly updates'], ['weekly', 'Weekly retrains'], ['monthly', 'Monthly retrains']];

    kinds.forEach(([kind, name]) => {
        const nights = history.filter((row) => row.kind === kind);

        if (nights.length) {
            rows.push({ key: kind, name: name, value: `${nights.filter((row) => row.went_live).length} of ${nights.length} went live` });
        }
    });

    const last = history[history.length - 1];
    const seconds = attemptSeconds(last);
    const more = [
        { key: 'started', name: 'Started', value: formatStarted(last.started) },
        { key: 'took', name: 'Took', value: seconds === null ? '' : <TookValue seconds={seconds} note={twoPasses(last)} /> },
    ];
    const named = formula
        ? { name: 'Last check', came: last.went_live ? 'passed' : 'not passed' }
        : { name: 'Last attempt', came: last.went_live ? 'took over' : 'kept back' };

    return rows.concat(
        [{ key: 'last', name: named.name, value: `${nightName(last.tested)}, ${named.came}` }],
        more.filter((row) => row.value),
        held ? [{ key: 'judged', name: 'Judged on', value: `the ${holdName(held === true ? DEFAULT_HOLD : held)}` }] : [],
    );
}

/**
 * a card's rows on a wide screen, under a thin rule (#267), drawn as loss's parts
 * are: a name at the left and its value at the right -- words, or from #318 the
 * Attempts card's time with its note. `children` come after the rows, at the
 * card's foot (#300): the Live version card's checks, the score card's parts,
 * and the Attempts card's note. Nothing, not even the rule, where there are
 * neither.
 */
export function CardRows({ rows, children = null }) {
    if (!rows.length && !children) {
        return null;
    }

    return (
        <div className='model-stat-body'>
            {rows.length
                ? (
                    <ul className='model-stat-rows'>
                        {rows.map((row) => (
                            <li key={row.key} className='model-stat-row'>
                                <span className='model-stat-row-name'>{row.name}</span>
                                <span className='model-stat-row-value'>{row.value}</span>
                            </li>
                        ))}
                    </ul>
                ) : null}
            {children}
        </div>
    );
}

CardRows.propTypes = {
    rows: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        value: PropTypes.node.isRequired,
    })).isRequired,
    children: PropTypes.node,
};

//
// a row of a card as a phone has it, a line under the boxes: its name at the left
// and its value at the right
//
function PhoneLine({ name, value, className = '' }) {
    return (
        <p className={`model-trained-line${className ? ` ${className}` : ''}`}>
            <span className='model-trained-name'>{name}</span>
            <span className='model-trained-value'>{value}</span>
        </p>
    );
}

PhoneLine.propTypes = {
    name: PropTypes.string.isRequired,
    value: PropTypes.node.isRequired,
    className: PropTypes.string,
};

//
// how a part of loss stands against the baseline's, '▼ 0.010 worse', or for one
// the model doesn't predict (#361), that it is the baseline's. Nothing where the
// baseline has none
//
function partStands(part) {
    if (part.own === false) {
        return <span className='model-part-gap model-part-theirs'>the baseline’s</span>;
    }

    return part.stands ? <span className={`model-part-gap model-gap-${part.stands}`}>{partGap(part)}</span> : null;
}

/**
 * the scores loss adds up, a stock model's three (#265) or an options model's
 * two (#322), under the score's figure while Loss is picked: each part's
 * average, and how far it stands from the baseline's, after the list's arrow
 * (#300) -- 'Up or down 0.723 ▼ 0.010 worse'.
 *
 * `parts` are lossParts' of the track record's newest day, over the same days as
 * the figure, so they add up to it. One that isn't the model's `own` (#361) says
 * 'the baseline’s' in place of how it stands.
 */
export function LossParts({ parts }) {
    return (
        <ul className='model-parts' aria-label='Loss, part by part'>
            {parts.map((part) => (
                <li key={part.key} className='model-part'>
                    <span className='model-part-name'>{part.label}</span>
                    <span className='model-part-figures'>
                        <span className='model-part-value'>{formatScore(part.value, 'loss')}</span>
                        {partStands(part)}
                    </span>
                </li>
            ))}
        </ul>
    );
}

LossParts.propTypes = {
    parts: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        value: PropTypes.number.isRequired,
        baseline: PropTypes.number,
        stands: PropTypes.oneOf(['better', 'worse', 'level']),
        own: PropTypes.bool,
    })).isRequired,
};

/**
 * how close each of the trainer's checks is to taking the live version down, as
 * a small table (#300): a column for each check, each day and each average, and
 * a row for each hold, each cell how many scored days in a row the hold has been
 * worse than the baseline on the check, '4 of 5', or 'not yet' where the check
 * does not have its days. A model with no holds has one row, under the checks'
 * names alone. In the Live version card on a wide screen, and under the boxes on
 * a phone, which it fits.
 *
 * `table` is checksOf's. `alone`, for a model that predicts one hold (#361), has
 * the one row's counts and the checks' names over them at the left of their
 * columns, as there is no hold's name before them.
 */
export function ChecksTable({ table, alone = false }) {
    const holds = table.rows.some((row) => row.hold);

    return (
        <table className={alone ? 'model-checks model-checks-alone' : 'model-checks'}>
            <caption>Days in a row worse than the baseline</caption>
            <thead>
                <tr>
                    {holds ? <th scope='col' className='model-checks-hold'>Hold</th> : null}
                    {table.checks.map((check) => <th key={check.days} scope='col'>{check.name}</th>)}
                </tr>
            </thead>
            <tbody>
                {table.rows.map((row) => (
                    <tr key={row.key}>
                        {holds ? <th scope='row'>{row.name}</th> : null}
                        {row.counts.map((count, at) => (
                            <td key={table.checks[at].days} className={/ of /.test(count) ? null : 'model-checks-none'}>{count}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

ChecksTable.propTypes = {
    table: PropTypes.shape({
        checks: PropTypes.arrayOf(PropTypes.shape({
            days: PropTypes.number.isRequired,
            name: PropTypes.string.isRequired,
        })).isRequired,
        rows: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.string.isRequired,
            hold: PropTypes.number,
            name: PropTypes.string.isRequired,
            counts: PropTypes.arrayOf(PropTypes.string).isRequired,
        })).isRequired,
    }).isRequired,
    alone: PropTypes.bool,
};

/**
 * the checks' table and the note under it (#300): what 'not yet' means, and what
 * a check that reaches its limit does -- see scores.js's checksNote.
 */
export function Checks({ table, note, alone = false }) {
    return (
        <div className='model-checks-block'>
            <ChecksTable table={table} alone={alone} />
            <p className='model-checks-note'>{note}</p>
        </div>
    );
}

Checks.propTypes = {
    table: ChecksTable.propTypes.table,
    note: PropTypes.string.isRequired,
    alone: PropTypes.bool,
};

//
// a score's figure on a hold, and how it stands against the baseline's in the
// fewest words, '▲ 0.012 better', as a cell of the Scores by hold table and a
// line of a phone's list hold them (#300). A top 10's on Combined, which has
// none, says so
//
function heldFigure(task, on, key) {
    if (heldOut(task, on.hold).includes(key)) {
        return { value: '–', gap: <span className='model-gap model-gap-level'>no combined score</span> };
    }

    const value = scoreIn(on.score, key);
    const gap = betterBy(value, scoreIn(on.baseline, key), key);

    return {
        value: formatScore(value, key),
        gap: <span className={`model-gap model-gap-${standing(gap, key)}`}>{gapWords(gap, key, '', 'level with baseline')}</span>,
    };
}

//
// how many days a hold has scored, and how many of them its figures average
// (#300), saying they are an average (#320): 'Average of the last 20 of 34
// scored days', 'Average of 14 scored days so far', or none yet
//
function scoredDays(days, window) {
    if (!days) {
        return 'no scored days yet';
    }

    return days >= window ? `Average of the last ${window} of ${days} scored days` : `Average of ${days} scored ${days === 1 ? 'day' : 'days'} so far`;
}

//
// the Scores by hold card's title, which folds it (#300): 'Scores by hold' on a
// wide screen, and on a phone the score picked, 'Loss by hold'
//
function HoldsTitle({ label, folded, onFold }) {
    return (
        <FoldTitle
            as='h5'
            id='model-holds-title'
            title={(
                <>
                    <span className='model-holds-wide'>Scores by hold</span>
                    <span className='model-holds-phone'>{`${label} by hold`}</span>
                </>
            )}
            folded={folded}
            onFold={onFold}
        />
    );
}

HoldsTitle.propTypes = {
    label: PropTypes.string.isRequired,
    folded: PropTypes.bool.isRequired,
    onFold: PropTypes.func.isRequired,
};

//
// that each number under the Scores by hold card's title is an average, of what,
// and against what its "worse" or "better" is (#320), as the card's line and a
// phone's say it
//
function averageWords(window) {
    return `Each number is an average over the hold’s latest ${window} scored days, or all of them while it has fewer. The “worse” or “better” under it compares it with the baseline’s average over the same days.`;
}

//
// what the Scores by hold table holds, under its title (#300): that each number
// is an average of the hold's own latest days, and against what it stands
// (#320), what Combined is, and why it has no top 10 where the task has one
//
function holdsAbout(task, holds, window) {
    const combined = holds.some((each) => each.days === COMBINED);

    return [
        averageWords(window),
        combined ? 'Combined is the average of the 1, 5 and 20-day scores of the same prediction days, so it comes in with the 20-day result.' : '',
        combined && heldOut(task, COMBINED).length ? 'The top 10 has no combined score: a 20-day gain and a 1-day gain aren’t the same kind of number.' : '',
    ].filter(Boolean).join(' ');
}

/**
 * a model's scores on each of its holds (#300), a stock model's or from #315 an
 * options model's, under the summary: a row for each hold, and a stock model's
 * one for Combined, saying how many days it has scored and when its results
 * come in, and a column for each of its task's scores, each
 * cell the hold's average and how it stands against the baseline's. All from the
 * listing's `holds`, as the score card's figure is. The hold picked is shaded.
 *
 * Under each hold's count, the days it averages (#320), from the model's track
 * record, `rows` -- see scores.js's scoredSpan -- so its numbers can't read as the
 * version in charge's. None while the record is on its way, or could not be had.
 *
 * On a phone, '<score> by hold' in its place: the score picked, on every hold, a
 * line each, so nothing runs past the screen's edge. Both are drawn, each under
 * a line of its own saying what it holds, and the stylesheet shows the one that
 * fits -- see '_model.scss'.
 *
 * Its title folds it away and opens it again, as every section of the page
 * does, kept between visits -- see parts.jsx's useFolds.
 */
export function HoldsTable({ model, task, score, hold, rows }) {
    const holds = listedHolds(model);
    const keys = scoresFor(task);
    const shown = scoreOnHold(score, hold);
    const window = averageDays(model);
    const [folds, toggle] = useFolds('model-page');
    const spanOf = (days) => scoredSpan(rows, days, window);

    if (folds.holds) {
        return (
            <section className='model-card model-by-hold' aria-labelledby='model-holds-title'>
                <div className='model-card-head'>
                    <HoldsTitle label={scoreOf(shown).label} folded onFold={() => toggle('holds')} />
                </div>
            </section>
        );
    }

    return (
        <section className='model-card model-by-hold' aria-labelledby='model-holds-title'>
            <div className='model-card-head'>
                <HoldsTitle label={scoreOf(shown).label} folded={false} onFold={() => toggle('holds')} />
                <p className='model-card-sub model-holds-wide'>{holdsAbout(task, holds, window)}</p>
                <p className='model-card-sub model-holds-phone'>
                    {`${averageWords(window)} Pick another score above to see it on every hold.`}
                </p>
            </div>
            <div className='model-holds-wide model-holds-box'>
                <table className='model-holds-table'>
                    <thead>
                        <tr>
                            <th scope='col'>Hold</th>
                            {keys.map((key) => <th key={key} scope='col'>{scoreOf(key).label}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {holds.map((each) => {
                            const on = scoresOn(model, each.days);
                            const span = on.days ? spanOf(each.days) : '';

                            return (
                                <tr key={each.label} className={each.days === hold ? 'model-holds-picked' : null}>
                                    <th scope='row'>
                                        <span className='model-holds-name'>{each.label}</span>
                                        <span className='model-holds-about'>{scoredDays(on.days, window)}</span>
                                        {span ? <span className='model-holds-about'>{span}</span> : null}
                                        <span className='model-holds-about'>{comesInLine(task, each.days)}</span>
                                    </th>
                                    {keys.map((key) => {
                                        const figure = heldFigure(task, on, key);

                                        return (
                                            <td key={key}>
                                                <span className='model-holds-value'>{figure.value}</span>
                                                {figure.gap}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <ul className='model-holds-phone model-holds-list' aria-label={`${scoreOf(shown).label} by hold`}>
                {holds.map((each) => {
                    const on = scoresOn(model, each.days);
                    const figure = heldFigure(task, on, shown);
                    const span = on.days ? spanOf(each.days) : '';

                    return (
                        <li key={each.label} className={each.days === hold ? 'model-holds-picked' : null}>
                            <span className='model-holds-name'>{each.label}</span>
                            <span className='model-holds-value'>{figure.value}</span>
                            <span className='model-holds-about'>{scoredDays(on.days, window)}</span>
                            {figure.gap}
                            {span ? <span className='model-holds-about'>{span}</span> : null}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

HoldsTable.propTypes = {
    model: PropTypes.shape({
        holds: PropTypes.object.isRequired,
    }).isRequired,
    task: PropTypes.shape({
        id: PropTypes.string.isRequired,
        scores: PropTypes.arrayOf(PropTypes.string),
    }),
    score: PropTypes.string.isRequired,
    hold: PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]),
    rows: PropTypes.arrayOf(PropTypes.shape({
        day: PropTypes.string.isRequired,
        score: PropTypes.object,
    })),
};

/**
 * when each of a stock model's holds' results come in (#300), the page's last
 * card: a box for each hold and for Combined, its name over when each of its
 * results comes in and when it was first scored -- see scores.js's whenRows.
 * Its title folds it, as every section of the page does.
 */
export function WhenCard({ rows }) {
    const [folds, toggle] = useFolds('model-page');

    return (
        <section className='model-card model-when' aria-labelledby='model-when-title'>
            <div className='model-card-head'>
                <FoldTitle
                    as='h5'
                    id='model-when-title'
                    title='When results come in'
                    folded={Boolean(folds.when)}
                    onFold={() => toggle('when')}
                />
            </div>
            {folds.when
                ? null
                : (
                    <ul className='model-when-list'>
                        {rows.map((row) => (
                            <li key={row.key} className='model-when-item'>
                                <span className='model-when-name'>{row.name}</span>
                                <span className='model-when-lag'>{row.when}</span>
                                {row.first ? <span className='model-when-first'>{row.first}</span> : null}
                            </li>
                        ))}
                    </ul>
                )}
        </section>
    );
}

WhenCard.propTypes = {
    rows: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        when: PropTypes.string.isRequired,
        first: PropTypes.string.isRequired,
    })).isRequired,
};

//
// the line under the Before it went live card's title (#365), and its columns
// after each hold's name: the nights it was checked on, how many of each
// night's 10 best did better than the middle pair, and what they and all 100 of
// the night's pairs gained, on average. The first in words, read from the left
//
export const BEFORE_LINE = 'How its picks would have done on the nights before it went live. A coin flip gets 5 of 10 right.';

const BEFORE_COLUMNS = [
    { key: 'nights', label: 'Nights checked', words: true },
    { key: 'right', label: 'Right, of 10' },
    { key: 'gain', label: 'Gain of its 10' },
    { key: 'all', label: 'Gain of all 100' },
];

//
// the nights a hold was checked on before the model went live (#365), as the
// Before it went live card says them: how many, and the first and last, '20,
// Oct 14 to Nov 11', or a dash where the night names none
//
function nightsChecked(days) {
    const nights = Array.isArray(days) ? days.slice().sort() : [];

    if (!nights.length) {
        return '–';
    }

    const first = shortDay(nights[0]);
    const last = shortDay(nights[nights.length - 1]);

    return `${nights.length}, ${first === last ? first : `${first} to ${last}`}`;
}

/**
 * how a pairs model's picks did on the nights it was checked on before it went
 * live (#365), from a night of its history, `row`: a row for each of its holds,
 * { key, name: '20 days', nights: '20, Oct 14 to Nov 11', right: '7.3', gain:
 * '+12.7%', all: '−5.4%' } -- see BEFORE_COLUMNS. The 20-day hold's are under
 * the history's plain names, as the listing's own scores are, and the 30-day
 * hold's end `_30d`. A dash for a figure the night doesn't have.
 */
export function beforeRows(row) {
    return PAIR_HOLDS.map((hold, at) => {
        const end = at ? `_${holdKey(hold.days)}` : '';

        return {
            key: holdKey(hold.days),
            name: hold.label,
            nights: nightsChecked(row[`held_out_days${end}`]),
            right: formatScore(scoreIn(row.attempt, `top10_right${end}`), 'top10_right'),
            gain: gainWords(scoreIn(row.attempt, `top10_gain${end}`)),
            all: gainWords(scoreIn(row.baseline, `top10_gain${end}`)),
        };
    });
}

/**
 * how a pairs model's picks would have done on the nights before it went live
 * (#365), under its three cards until both of its holds have a result, which
 * takes a month: a row for each hold -- see beforeRows -- under a line saying
 * what a coin flip gets. A card each hold on a phone, each figure named by its
 * column's heading -- see '_model.scss'. Its title folds it, as every section of
 * the page does.
 */
export function BeforeLive({ row }) {
    const [folds, toggle] = useFolds('model-page');

    return (
        <section className='model-card model-before' aria-labelledby='model-before-title'>
            <div className='model-card-head'>
                <FoldTitle
                    as='h5'
                    id='model-before-title'
                    title='Before it went live'
                    folded={Boolean(folds.before)}
                    onFold={() => toggle('before')}
                />
                {folds.before ? null : <p className='model-card-sub'>{BEFORE_LINE}</p>}
            </div>
            {folds.before
                ? null
                : (
                    <div className='model-before-scroll'>
                        <table className='model-before-table'>
                            <thead>
                                <tr>
                                    <th scope='col' className='model-before-words'>Hold</th>
                                    {BEFORE_COLUMNS.map((column) => (
                                        <th key={column.key} scope='col' className={column.words ? 'model-before-words' : null}>{column.label}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {beforeRows(row).map((each) => (
                                    <tr key={each.key}>
                                        <th scope='row' className='model-before-words'>{each.name}</th>
                                        {BEFORE_COLUMNS.map((column) => (
                                            <td key={column.key} className={column.words ? 'model-before-words' : null} data-label={column.label}>
                                                {each[column.key]}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
        </section>
    );
}

BeforeLive.propTypes = {
    //
    // the newest night of the model's history that went live -- see
    // worker/model/report.js
    //
    row: PropTypes.shape({
        held_out_days: PropTypes.arrayOf(PropTypes.string),
        held_out_days_30d: PropTypes.arrayOf(PropTypes.string),
        attempt: PropTypes.object,
        baseline: PropTypes.object,
    }).isRequired,
};

//
// the rates a rates model reads (#350), a row each, in this order whatever the
// listing's: the 30 and 15-year mortgage rates, the CFPB's weekly average rates
// lenders offer (APOR), and the prime rate, which the Federal Reserve posts each
// business day. Under each name, whose it is and how often it comes
//
const RATE_ROWS = [
    { series: 'apor_30y', name: '30-year mortgage rate (APOR)', from: 'CFPB, each week' },
    { series: 'apor_15y', name: '15-year mortgage rate (APOR)', from: 'CFPB, each week' },
    { series: 'prime', name: 'Prime rate', from: 'Federal Reserve (H.15), each business day' },
];

//
// what the rates card says under its table (#350): what its changes are in,
// what each rate counts for, and whose they are -- and in place of its table,
// where the listing gives none: the live version doesn't read them yet
//
export const RATES_NOTE = `Changes are in percentage points. A mortgage rate counts for its own week. The prime rate is posted at 4:15 PM the next business day, so a prediction made from 3:40 PM prices uses the prime rate from two business days back. ${RATES_CREDIT}`;
export const NO_RATES = 'The version in charge doesn’t read the rates yet.';

//
// a rate's level in percent, '6.08%', and a change in percentage points, signed
// with a true minus, '−0.13' or '+0.05', and '0.00' where it prints as none
// (#350). A dash for either where the listing gives none
//
function rateLevel(level) {
    return Number.isFinite(level) ? `${level.toFixed(2)}%` : '–';
}

function rateChange(change) {
    if (!Number.isFinite(change)) {
        return '–';
    }

    const size = Math.abs(change).toFixed(2);

    if (Number(size) === 0) {
        return size;
    }

    return `${change > 0 ? '+' : '−'}${size}`;
}

//
// when a rate was known, as its row says it (#350): a mortgage rate's week,
// 'Week of Nov 30', which it counts for, and the prime rate's day and when it
// was posted, at 4:15 PM the next business day: 'Wed Dec 2’s rate,' over
// 'posted Thu Dec 3 at 4:15 PM'. A dash where the listing gives no date
//
function rateKnown(series, date) {
    if (!date) {
        return { when: '–', sub: '' };
    }

    if (series === 'prime') {
        return { when: `${nightName(date)}’s rate,`, sub: `posted ${nightName(nextBusinessDay(date))} at 4:15 PM` };
    }

    return { when: `Week of ${shortDay(date)}`, sub: 'counts for its own week' };
}

/**
 * the rates a rates model's newest predictions read (#350), its page's card under
 * the Against card: the day whose 3:40 PM prices they were made from, then a row
 * for each rate, its level, its change over 1 and over 4 weeks, and when it was
 * known, then what the changes are in, what each rate counts for, and whose they
 * are. All from the listing's `rates` -- see worker/model/report.js. No picker
 * moves it.
 *
 * Where the listing gives no rates, or none of the three, as while the version
 * in charge doesn't read them, it says only so. Its title folds it, as every
 * section of the page does.
 */
export function RatesCard({ rates = null }) {
    const [folds, toggle] = useFolds('model-page');
    const given = rates ? rates.rates : [];
    const rows = RATE_ROWS
        .map((row) => ({ ...row, rate: given.find((each) => each.series === row.series) }))
        .filter((row) => row.rate);
    const read = rows.length > 0;
    const body = read
        ? (
            <>
                <div className='model-rates-scroll'>
                    <table className='model-rates-table'>
                        <thead>
                            <tr>
                                <th scope='col' className='model-rates-name'>Rate</th>
                                <th scope='col'>Level</th>
                                <th scope='col'>Change over 1 week</th>
                                <th scope='col'>Change over 4 weeks</th>
                                <th scope='col' className='model-rates-when'>When it was known</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => {
                                const known = rateKnown(row.series, row.rate.date);

                                return (
                                    <tr key={row.series}>
                                        <th scope='row' className='model-rates-name'>
                                            {row.name}
                                            <span className='model-rates-sub'>{` ${row.from}`}</span>
                                        </th>
                                        <td>{rateLevel(row.rate.level)}</td>
                                        <td>{rateChange(row.rate.change_1w)}</td>
                                        <td>{rateChange(row.rate.change_4w)}</td>
                                        <td className='model-rates-when'>
                                            {known.when}
                                            {known.sub ? <span className='model-rates-sub'>{` ${known.sub}`}</span> : null}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className='model-rates-note'>{RATES_NOTE}</p>
            </>
        ) : <p className='model-rates-none'>{NO_RATES}</p>;

    return (
        <section className='model-card model-rates' aria-labelledby='model-rates-title'>
            <div className='model-card-head'>
                <FoldTitle
                    as='h5'
                    id='model-rates-title'
                    title='The rates it reads'
                    folded={Boolean(folds.rates)}
                    onFold={() => toggle('rates')}
                />
                {read && !folds.rates
                    ? <p className='model-card-sub'>{`What its newest predictions read: those made from ${nightName(rates.day)}’s 3:40 PM prices.`}</p>
                    : null}
            </div>
            {folds.rates ? null : body}
        </section>
    );
}

RatesCard.propTypes = {
    rates: PropTypes.shape({
        day: PropTypes.string.isRequired,
        rates: PropTypes.arrayOf(PropTypes.shape({
            series: PropTypes.string.isRequired,
            level: PropTypes.number,
            change_1w: PropTypes.number,
            change_4w: PropTypes.number,
            date: PropTypes.string,
        })).isRequired,
    }),
};

//
// how a home-values model works, its page's last card (#350): when a month of
// home values counts, when a new version is built and when it goes live, and
// what its loss and the two simple guesses are
//
export const HOW_IT_WORKS = [
    'A housing market month counts from the 20th of the next month: October 2026 from Nov 20, 2026. The first nightly run after that builds a new version from scratch. It goes live if, on the newest 3 months whose 1-month change is known, its 1-month loss beats both simple guesses’ and it doesn’t give every ZIP code the same prediction. It’s never taken down.',
    'Loss is how far the predicted change was from the real one, averaged over the ZIP codes, as a log change: 0.0042 means off by about 0.42% of the home value. The simple guesses are no change (every ZIP code’s value stays the same) and last month’s change carried forward (each ZIP code keeps changing as it did last month, and over 3 months, 3 times that).',
];

//
// how an option-pairs model works, closing its page as tables-housing's does
// (#365): what a pair is, how the model picks, how its picks are graded and when
// it goes live, each paragraph after its words in bold
//
export const PAIRS_HOW = [
    {
        key: 'pair',
        lead: 'What a pair is.',
        text: 'A call and a put on the same stock, with the same strike, close to the stock’s price, and the same expiration, about 65 days away. Together they make money when the stock moves far enough, up or down.',
    },
    {
        key: 'picks',
        lead: 'How it picks.',
        text: 'Options are priced for a certain size of daily move. The model compares that with how far the stock moved on an average day over the last year. The further the usual move is above the priced one, the better the pair. It ranks the 100 pairs with the smallest gap between the buy and sell prices, and picks the 10 best.',
    },
    {
        key: 'graded',
        lead: 'How it’s graded.',
        text: 'Each pair is bought at 9:40 AM on the next trading day and sold at 3:40 PM 20 or 30 trading days later. A pick is right when it did better than the middle one of that night’s 100 pairs. Picking at random gets 5 of 10 right.',
    },
    {
        key: 'live',
        lead: 'When it goes live.',
        text: 'It has to beat a coin flip on both holds, over the newest 20 nights with results. It’s taken down when it stays behind on either hold.',
    },
];

//
// what How it picks goes on to say of a trained pairs model (#365), by its type:
// what adjusts each stock's usual move, and how often it learns
//
export const PICKS_MORE = {
    linear: 'It also adjusts each stock’s usual move by what a linear regression learned from about two years of daily prices. It learns again each week.',
    rnn: 'It also adjusts each stock’s usual move by what a recurrent neural network learned from about two years of daily prices, reading each stock’s last 250 days of moves in order. It learns again each week.',
};

/**
 * how an option-pairs model works (#365), as its page's last card says it:
 * PAIRS_HOW, its How it picks going on in the words PICKS_MORE has for the
 * model's `type`, and as it is for tables-pairs, the formula.
 */
export function pairsHow(model) {
    const more = model && Object.prototype.hasOwnProperty.call(PICKS_MORE, model.type) ? PICKS_MORE[model.type] : '';

    return PAIRS_HOW.map((each) => (each.key === 'picks' && more ? { ...each, text: `${each.text} ${more}` } : each));
}

/**
 * how a home-values model works (#350), closing its page: a paragraph each of
 * HOW_IT_WORKS -- or of `paragraphs`, an option-pairs model's, each after its
 * words in bold, `lead` (#365) -- see pairsHow. Its title folds it, as every
 * section of the page does: 'How it works', or the `title` a page gives it, as a
 * Chip equipment moves model's is 'How it’s graded' (#393) -- see chipGraded.
 * Under either title it is the one section, so a reader who folds it on one page
 * finds it folded on the others.
 */
export function HowItWorks({ paragraphs = HOW_IT_WORKS, title = 'How it works' }) {
    const [folds, toggle] = useFolds('model-page');

    return (
        <section className='model-card model-how' aria-labelledby='model-how-title'>
            <div className='model-card-head'>
                <FoldTitle
                    as='h5'
                    id='model-how-title'
                    title={title}
                    folded={Boolean(folds.how)}
                    onFold={() => toggle('how')}
                />
            </div>
            {folds.how ? null : paragraphs.map((each) => (typeof each === 'string'
                ? <p key={each} className='model-how-text'>{each}</p>
                : (
                    <p key={each.key} className='model-how-text'>
                        <strong>{each.lead}</strong>
                        {` ${each.text}`}
                    </p>
                )))}
        </section>
    );
}

HowItWorks.propTypes = {
    paragraphs: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({
            key: PropTypes.string.isRequired,
            lead: PropTypes.string.isRequired,
            text: PropTypes.string.isRequired,
        }),
    ])),
    //
    // the card's title, where a page's isn't 'How it works' (#393)
    //
    title: PropTypes.string,
};

//
// the two simple guesses a home-values model's loss is set beside (#350), by
// their scores' names in its track record's rows -- see worker/model/report.js
// -- and as a line names each: '▲ 0.0009 better than no change, 0.0051'
//
const GUESSES = [
    { key: 'no_change', than: 'no change' },
    { key: 'carried', than: 'carried forward' },
];

//
// the month a home-values model's first published predictions were made with
// (#350), which a hold with no result yet names: its track record's oldest, or
// while none is scored, the month of the first night in its history whose
// version went live. None before either is in, or before a version went live
//
function firstMonthOf(track, history) {
    if (Array.isArray(track) && track.length) {
        return track[0].month;
    }

    const first = Array.isArray(history) ? history.find((row) => row.went_live) : null;

    return first ? first.month : null;
}

//
// the line under a model's name: what its task predicts, in its task's own
// sentence or from its name (#251), then what the model is -- or in words of its
// own for one that predicts less than its task does (#361)
//
function ledeOf(task, model) {
    const words = onlyWords(model);

    if (words) {
        return words.about;
    }

    return [
        task ? task.description || `Predicts ${task.name.charAt(0).toLowerCase()}${task.name.slice(1)}.` : '',
        model.description,
    ].filter(Boolean).join(' ');
}

/**
 * what the Against card of a trained pairs model, `name`, says under its title
 * (#365), as tables-gnn-prices' says of the model it starts from -- see
 * scores.js's ONLY_WORDS: it is the formula, `twin`, with each stock's usual
 * move adjusted, so the gap between the two is what the training adds, on the
 * same days, and which way `score` is better.
 */
export function trainingAdds(name, twin, score) {
    return [
        `${name} is ${twin} with each stock’s usual move adjusted by what it learned, so the gap between the two is what the training adds.`,
        'Both are scored on the same days.',
        `${scoreOf(score).lower ? 'Lower' : 'Higher'} is better.`,
    ].join(' ');
}

//
// a weather model's Attempts card (#370): the line under its figure, as it makes
// one attempt each Monday night, each a new version built from scratch, and a
// phone's note on its box
//
export const WEEK_ATTEMPTS_LINE = 'one attempt each Monday night';
export const WEEK_WENT_NOTE = 'Of every Monday night’s attempt, how many went live and replaced the version in charge.';

//
// when each of a weather model's results comes in (#370), its Loss card's row:
// on the Monday night its week is over, as a Monday night's prediction is for
// the week that starts the Monday after, 2 weeks after the Monday night it was
// made
//
export const WEEK_LAG = '2 weeks after it’s made';

//
// how a weather model works, closing its page as tables-housing's does (#370):
// what it learns from, which week it predicts, and how it's scored, then what
// its baseline is. In words of alerts, not of any one kind, so they hold for
// every weather model
//
export const WEEK_HOW = [
    'Each Monday night it learns from the alerts through the Sunday before, and predicts how many alerts each of the 48 contiguous states will have in the Monday-to-Sunday week that starts the following Monday. It’s scored once that week is over, on loss: lower is better.',
    'Its baseline is, each week, the usual count for that week of the year or last week’s count, whichever was closer.',
];

//
// what How it works says last of a weather model whose summary has NOAA's loss
// beside its own (#370): what NOAA's outlook is, and that it's scored as the
// model is. Never before the summary has NOAA's loss, from format 15, so until
// then nothing on the page names NOAA -- see weekHow
//
export const WEEK_NOAA_HOW = 'It’s also set beside NOAA’s week-2 hazards outlook, turned into a count for each state and scored the same way.';

/**
 * how a weather model works (#370), as its page's last card says it: WEEK_HOW,
 * then WEEK_NOAA_HOW where its `summary` has NOAA's loss to set beside its own
 * -- see scores.js's noaaOf -- and not while the summary is on its way, could
 * not be had, or has none.
 */
export function weekHow(summary) {
    return noaaOf(summary) ? WEEK_HOW.concat([WEEK_NOAA_HOW]) : WEEK_HOW;
}

//
// the foot a weather model's page closes on, under a rule, as the ZIP page
// closes on its own (#370): what a prediction is, and that it's no forecast to
// act on
//
export const WEEK_FOOT = [
    'A prediction is a count of weather alerts for one state and one week.',
    'The model’s guesses, not a forecast to act on.',
];

/**
 * a weather model's live version, as its Live version card says it (#370): the
 * Monday night it went live, 'Nov 30', as each of its weeks is named by its
 * Monday, and how it came to be live, in /model's row's words: 'its first
 * version', or 'a weekly retrain', each version built from scratch, as a
 * home-values model's monthly retrain is named. Nothing for a kind the site has
 * no words for. One retired, or taken down, as liveFigure says it.
 */
export function weekLiveFigure(model, history = null) {
    if (['retired', 'down'].includes(statusOf(model))) {
        return liveFigure(model, history);
    }

    const kind = model.live.kind;
    const named = liveKind(kind);
    let detail = 'its first version';

    if (kind && kind !== 'first') {
        detail = named ? `a ${named}` : '';
    }

    return { value: shortDay(model.live.since) || '–', detail: detail };
}

/**
 * a weather model's Live version card's rows on a wide screen (#370), as
 * monthLiveRows gives a home-values model's:
 *
 *     Trained on          the weeks it learned from, by their months and
 *                         years: 'Jan 2016 – Oct 2026' -- see scores.js's
 *                         trainedOn
 *     Predicts            when it does, 'each Monday night', while a version
 *                         does: not once it is retired or taken down
 *
 * A row with nothing to say is left out, as Trained on where the listing says
 * nothing of it.
 */
export function weekLiveRows(model) {
    return [
        { key: 'trained', name: 'Trained on', value: trainedOn(model.live, true) },
        { key: 'predicts', name: 'Predicts', value: ['retired', 'down'].includes(statusOf(model)) ? '' : 'each Monday night' },
    ].filter((row) => row.value);
}

/**
 * a weather model's Attempts card's rows on a wide screen (#370): what became
 * of its newest attempt, by the Monday night it was made, in the words of a
 * home-values model's card -- 'Dec 14, kept back' or 'took over'. None where
 * there is no history.
 */
export function weekAttemptRows(history) {
    if (!Array.isArray(history) || !history.length) {
        return [];
    }

    const last = history[history.length - 1];

    return [{ key: 'last', name: 'Newest attempt', value: `${shortDay(last.day)}, ${last.went_live ? 'took over' : 'kept back'}` }];
}

/**
 * when a weather model's first week is scored (#370), its Loss card's line while
 * no week is: the Monday night after the week its history's first night
 * predicted is over -- 'Its first week is scored on Monday, Nov 23.' -- as its
 * track record's card says it too. A history row's `week` is the newest week
 * that night learned from, not the week it predicted, two weeks later -- see
 * scores.js's predictedWeek -- and the first night may be no Monday, as the
 * first run's, the night of Friday, Dec 18, wasn't, so the day is counted from
 * the week it predicted, never from the night. While the history is on its
 * way, could not be had, or has no night with a week, how long after its first
 * prediction.
 */
export function firstWeekLine(history) {
    const week = Array.isArray(history) && history.length ? predictedWeek(history[0]) : null;

    return week
        ? `Its first week is scored on Monday, ${shortDay(weekScored(week))}.`
        : 'Its first week is scored 2 weeks after its first prediction.';
}

//
// how a model's score stands against the baseline's, after the list's arrow
// (#300): '▲ 0.012 better than baseline, 1.650', the line under every page's
// score card -- and the same line on a weather model's Loss card, to its task's
// 3 places (#370), '▲ 0.104 better than baseline, 1.016', as its loss is set
// beside its baseline, each week the better of two simple guesses, as every
// model's is beside its own
//
function baselineWords(gap, baseline, score, task = null) {
    return <>{gapWords(gap, score, undefined, undefined, task)}{`, ${formatScore(baseline, score, task)}`}</>;
}

//
// a weather model's loss against NOAA's week-2 hazards outlook (#370), as its
// Loss card's first line says it, its arrow colored as gapWords colors one,
// either way round, from its loss over the weeks NOAA has: '▲ 12% fewer misses
// than NOAA’s outlook over 4 weeks', or '▼ 12% more misses than NOAA’s outlook
// over 4 weeks' -- see scores.js's noaaWords. From the averages of its
// `summary`, and none where they have no NOAA loss, as before format 15, or
// while the summary is on its way or could not be had
//
function noaaLine(summary) {
    const words = noaaWords(summary);

    if (!words) {
        return null;
    }

    return {
        key: 'noaa',
        stands: words.stands,
        words: words.arrow ? <><span className='model-gap-arrow'>{words.arrow}</span>{` ${words.text}`}</> : words.text,
    };
}

//
// a Refiner moves model's one hold (#376), 20 trading days, which the listing
// gives its scores on under '20d' -- see scores.js's holdKey
//
const REFINER_HOLD = 20;

/**
 * a Refiner moves model's figure on a score, `key` (#376): its own, or for
 * `side` 'baseline', its baseline's -- always calling up for Up/down accuracy,
 * and for Loss and Up/down AUC the same model trained without the floods. Its
 * one hold's, as the listing gives it, and where the hold gives none on the
 * score, the model's own, as format 17's listing may give Loss and Up/down AUC
 * on the model alone. Null where neither gives one, as a listing before format
 * 17 gives no Loss or Up/down AUC.
 */
export function refinerScoreOf(model, key, side = 'score') {
    const held = scoreIn(scoresOn(model, REFINER_HOLD)[side], key);

    return held === null ? scoreIn(scoresOn(model)[side], key) : held;
}

//
// a Refiner moves model's picks while neither its summary, which lists them, nor
// its track record, which has a call for each, is in, or neither names one
// (#376): Valero, which both models have, so the page opens on it, and the pick
// picker comes in with either -- see refinerPicks
//
export const VALERO_PICKS = [{ id: 'VLO', name: 'Valero' }];

//
// a Refiner moves model's picks by their ids, as its summary names them (#376),
// in the order its track record's columns come in, Valero's first: how the page
// names the picks the track record has calls for while the summary isn't in
//
const PICK_NAMES = { VLO: 'Valero', refiners5: 'Five refiners' };

//
// the id of a Refiner moves model's calls card, drawn by calls-table.jsx, which
// /model's "See its calls ›" links to, '#calls' (#376) -- see landOnCalls
//
const CALLS_ID = 'calls';

//
// the line under a Refiner moves model's Attempts card's figure (#376): one
// attempt a month, built from scratch, and each one goes live, as no test stands
// in its way -- and a phone's note on its box
//
export const REFINER_ATTEMPTS_LINE = 'one attempt on the first night of each month, and each one goes live';

//
// where the flood alerts both Refiner moves models read come from, and the
// refineries and their capacity (#376): what each says last of what it reads
//
const REFINER_SOURCES = 'The flood alerts are the National Weather Service’s. The refineries and their capacity come from the EIA’s yearly refinery capacity report.';

//
// how a Refiner moves model is graded (#376): its calls' score, over both picks
// for one with `two`, the MLP's, and the figures it keeps for each pick -- or for
// Valero, the GNN's one pick, whose score is of Valero alone
//
function refinerGraded(two) {
    return `Once a sell day’s prices are in: the percent of calls that were right${two ? ' over both picks' : ''}, averaged over the last 20 scored nights, beside always calling up. For ${two ? 'each pick' : 'Valero'}, over every night so far: how often it was called right, and how often it went up on the nights the floods pushed the call toward up, beside the other nights. Nights next to each other share most of their 20 days, so these also count the separate 20-day windows. About 12 fit in a year, so they take about a year to mean much.`;
}

//
// how a Refiner moves model works, closing its page as a weather model's does
// (#376): what it reads, what it predicts, the copy of itself without the
// floods, how it's graded and when it goes live, each paragraph after its words
// in bold. These are mlp-refinery-floods', of four states and two picks
//
export const REFINER_HOW = [
    {
        key: 'reads',
        lead: 'What it reads.',
        text: `Each day, for Texas, Louisiana, California and Illinois, the share of the state’s oil refining capacity in counties that got a new flood alert that day. It adds each state’s shares up over five stretches: that day, and 1 to 6, 7 to 13, 14 to 29 and 30 to 89 days back. It reads the time of year too. ${REFINER_SOURCES}`,
    },
    {
        key: 'predicts',
        lead: 'What it predicts.',
        text: 'Each night, whether Valero goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later, and whether five oil refiners do, averaged: Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66. It says only which way, up or down, not how far.',
    },
    {
        key: 'without',
        lead: 'Without the floods.',
        text: 'Each month it also trains a copy of itself that reads no floods: every flood number is set to 0. On a night the model gives a higher chance of going up than its copy does, the floods pushed the call toward up. The copy isn’t a model of its own on the site.',
    },
    {
        key: 'graded',
        lead: 'How it’s graded.',
        text: refinerGraded(true),
    },
    {
        key: 'live',
        lead: 'When it goes live.',
        text: 'On the first night of each month, it’s trained again from scratch, on every day from 2008 on with a result in, and the new version goes live at once. It’s scored on its validation days beside its copy without the floods, but there’s no test it has to pass first.',
    },
];

//
// the three paragraphs of REFINER_HOW that gnn-refinery-floods, the graph neural
// network, says otherwise (#376), by their keys: it reads all 48 contiguous
// states, each joined to the states it borders, and predicts Valero alone
//
export const GNN_REFINER_HOW = {
    reads: `Each day, for each of the 48 contiguous states, the share of the state’s oil refining capacity in counties that got a new flood alert that day. It adds each state’s shares up over five stretches: that day, and 1 to 6, 7 to 13, 14 to 29 and 30 to 89 days back. A state with no refineries reads 0. Each state is joined to the states it borders, and it reads the time of year too. ${REFINER_SOURCES}`,
    predicts: 'Each night, whether Valero goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. It says only which way, up or down, not how far.',
    graded: refinerGraded(false),
};

/**
 * how a Refiner moves model works (#376), as its page's last card says it:
 * REFINER_HOW, with GNN_REFINER_HOW's three in place of theirs for a graph
 * neural network, by the model's `type`, as an option-pairs model's How it
 * picks goes by its type -- see pairsHow.
 */
export function refinerHow(model) {
    const own = model && model.type === 'gnn' ? GNN_REFINER_HOW : {};

    return REFINER_HOW.map((each) => (Object.prototype.hasOwnProperty.call(own, each.key) ? { ...each, text: own[each.key] } : each));
}

//
// the foot a Refiner moves model's page closes on, under a rule, as a weather
// model's does (#376): that its calls are no advice to trade on
//
export const REFINER_FOOT = 'The model’s guesses, not trading advice.';

/**
 * a Refiner moves model's picks, [{ id, name }] (#376): its summary's, in its
 * order, once it is in -- Valero and Five refiners for mlp-refinery-floods, and
 * Valero alone for gnn-refinery-floods. While the summary is on its way, where
 * it could not be had, and where it lists none: those its track record, `track`,
 * has a call for on any night, in the order of their columns, by PICK_NAMES'
 * names. A night leaves out a pick whose chance's cell is empty, as the GNN's
 * five refiners' is on every night, so its record has Valero alone -- see
 * worker/model/report.js's byPickOf. VALERO_PICKS while the record isn't in
 * either, or has no call.
 */
export function refinerPicks(summary, track) {
    if (summary && Array.isArray(summary.picks) && summary.picks.length) {
        return summary.picks;
    }

    const rows = Array.isArray(track) ? track : [];
    const called = Object.keys(PICK_NAMES).filter((id) => rows.some((row) => Boolean(row.by_pick) && Object.prototype.hasOwnProperty.call(row.by_pick, id)));

    return called.length ? called.map((id) => ({ id: id, name: PICK_NAMES[id] })) : VALERO_PICKS;
}

/**
 * a Refiner moves pick's figures over every scored night (#376), its entry in
 * the summary's `averages.picks`, by the pick's id: undefined while the summary
 * is on its way, and null where it could not be had or has none for the pick.
 */
export function pickStats(summary, pick) {
    if (summary === undefined) {
        return undefined;
    }

    const picks = summary && summary.averages ? summary.averages.picks : null;

    return (picks && picks[pick]) || null;
}

/**
 * a Refiner moves model's live version (#376), as its Live version card says
 * it: the date it went live, 'Jun 2', as /model's row has it -- see scores.js's
 * wentLiveOn -- and how it came to be live, in that row's words: 'its first
 * version', then 'a monthly retrain', each built from scratch -- see
 * weekLiveFigure. One retired, as liveFigure says it.
 */
export function refinerLiveFigure(model, history = null) {
    const figure = weekLiveFigure(model, history);

    if (['retired', 'down'].includes(statusOf(model))) {
        return figure;
    }

    return { ...figure, value: shortDay(wentLiveOn(model, history)) || '–' };
}

/**
 * a Refiner moves model's Live version card's rows (#376), as weekLiveRows gives
 * a weather model's:
 *
 *     Trained on          the days it learned from, by their months and
 *                         years, as they run back to 2008: 'Jan 2008 – Apr
 *                         2027' -- see scores.js's trainedOn
 *     Predicts            when it does, 'every night', while a version does:
 *                         not once it is retired
 *
 * A row with nothing to say is left out, as Trained on where the listing says
 * nothing of it.
 */
export function refinerLiveRows(model) {
    return [
        { key: 'trained', name: 'Trained on', value: trainedOn(model.live, true) },
        { key: 'predicts', name: 'Predicts', value: ['retired', 'down'].includes(statusOf(model)) ? '' : 'every night' },
    ].filter((row) => row.value);
}

/**
 * a Refiner moves model's Attempts card's rows (#376): what became of its newest
 * monthly attempt, by the morning it ran, as its monthly attempts name it --
 * 'Wed Jun 2, went live' -- see scores.js's liveNight. None where there is no
 * history.
 */
export function refinerAttemptRows(history) {
    if (!Array.isArray(history) || !history.length) {
        return [];
    }

    const last = history[history.length - 1];

    return [{ key: 'last', name: 'Newest attempt', value: `${nightName(liveNight(last.day, history))}, ${last.went_live ? 'went live' : 'kept back'}` }];
}

/**
 * when a Refiner moves model's first result comes in (#376), its score card's
 * line while no night is scored: the sell day of its first night's calls -- see
 * scores.js's firstCallResult -- 'Its first result comes in on Fri, Jan 22.'
 * Nothing once that day has gone by, by New York's `today`, as a first result
 * that comes in late says no day rather than one gone by, nor for a model with no
 * first night.
 *
 * A Chip equipment moves model's is the sell day of its first night on `hold`, in
 * trading days (#393): 'Its first result comes in on Mon, Jan 4.' on 3 days, Wed,
 * Jan 6 on 5, and Thu, Jan 28 on 20 (#395).
 */
export function firstCallLine(model, today, hold) {
    const day = firstCallResult(model, hold);

    return day && day >= today ? `Its first result comes in on ${weekDay(day)}.` : '';
}

//
// what a Chip equipment moves model's score card says under its figure, a dash,
// while nights have been scored on the hold and none of them had a buy call
// (#393): its scores are of its buy calls, so there is nothing yet to set beside
// the baseline
//
export const NO_CALL_YET = 'No buy call scored yet';

/**
 * the note on how many separate trades a Chip equipment moves model's buy calls
 * make on a hold, in trading days (#393): why nights next to each other aren't
 * counted apart, and which are.
 */
export function tradesNote(hold) {
    return `Nights next to each other share most of their ${hold} days. A trade counts as separate when it’s bought after the last one counted was sold.`;
}

/**
 * a Chip equipment moves model's live version (#393), as its Live version card
 * says it: the date it went live, 'Dec 29', the morning after its first night, as
 * /model's row has it -- see refinerLiveFigure -- and that it is a formula, which
 * never trains, in that row's words. One retired, as liveFigure says it.
 *
 * A VIX moves model's says the same of their formula, and of the two that are
 * retrained, 'a monthly retrain' (#398).
 */
export function chipLiveFigure(model) {
    const figure = refinerLiveFigure(model);
    const predicts = !['retired', 'down'].includes(statusOf(model));

    return predicts && isFormula(model) ? { ...figure, detail: NEVER_TRAINS } : figure;
}

/**
 * a Chip equipment moves model's counts on a hold (#393), its entry in the
 * summary's `averages.holds`: how many nights are scored on it, `days`, how many
 * of them had a buy call, `call_nights`, and how many separate trades those make,
 * `trades`. Undefined while the summary is on its way, and null where it could
 * not be had.
 *
 * A VIX moves model's are how many nights are scored on it, and how many of them had
 * a call (#398).
 */
export function chipCounts(summary, hold) {
    if (summary === undefined) {
        return undefined;
    }

    const holds = summary && summary.averages ? summary.averages.holds : null;

    return (holds && holds[holdKey(hold)]) || null;
}

//
// a Chip equipment moves model's last card's title and the three paragraphs every
// such page has (#393), each after its words in bold, in place of the other
// pages' How it works: which nights count, why each call has more than one
// result, and why there is never a new version. They are true of any number of
// holds, as how many a model has is the listing's to say (#395)
//
export const GRADED_TITLE = 'How it’s graded';

export const CHIP_GRADED = [
    {
        key: 'counts',
        lead: 'What counts.',
        text: 'Every night is scored on each sell day, with a buy call or without one: the four’s average gain on the nights with a call, and how many of those made money, each beside every night’s. Both count every night since it started, because buy calls can be few and far between. Nights next to each other share most of their days, so it also counts the separate trades.',
    },
    {
        key: 'holds',
        lead: 'Why more than one hold.',
        text: 'A call says when to buy, not when to sell, so each one is scored on more than one sell day. The longer the hold, the fewer separate trades it has, and the longer it takes to judge. So 3 days comes first.',
    },
    {
        key: 'trains',
        lead: 'Why it never trains.',
        text: 'It’s a formula: nothing in it is learned from data. A change to it would be a new model with its own name.',
    },
];

//
// and the paragraph on the call options (#395), which the 20-day hold alone is
// scored with too -- see scores.js's OPTIONS_HOLD: what each one is, when it's
// bought and sold, and what its gain is a share of
//
export const OPTIONS_GRADED = {
    key: 'options',
    lead: 'Call options.',
    text: 'On 20 days each call is also scored with a call option on each of the four, in place of its shares. The stock is already above the option’s strike, and the option has about two months left. It’s bought and sold at the same times as the shares, and its gain is a share of what it cost.',
};

/**
 * the paragraphs of How it's graded for a Chip equipment moves model with these
 * `holds`, as the listing gives them (#395): CHIP_GRADED, and right after why
 * there is more than one hold, OPTIONS_GRADED, where the hold scored with call
 * options is one of them -- see scores.js's hasOptionsHold.
 */
export function chipGraded(holds) {
    return hasOptionsHold(holds)
        ? CHIP_GRADED.flatMap((each) => (each.key === 'holds' ? [each, OPTIONS_GRADED] : [each]))
        : CHIP_GRADED;
}

/**
 * a VIX moves model's line on how far its expected move was off on a hold (#403),
 * from its entry in the summary's `averages.holds` -- see chipCounts: 'Expected move
 * off by 1.2 pts on average. Always guessing the usual move: off by 1.5 pts.' The
 * first sentence alone where the summary has no usual move's, and null where it has
 * no `size_miss`, as before format 23 and for the formula.
 */
export function missWords(counts) {
    if (!counts || !Number.isFinite(counts.size_miss)) {
        return null;
    }

    const usual = Number.isFinite(counts.usual_size_miss)
        ? ` Always guessing the usual move: off by ${formatPoints(counts.usual_size_miss)} pts.`
        : '';

    return `Expected move off by ${formatPoints(counts.size_miss)} pts on average.${usual}`;
}

//
// what a VIX moves model's Calls card's note says (#398): why its count is less than
// it looks
//
export const CALLS_NOTE = 'Nights next to each other share most of their days, so this counts for less than it looks.';

/**
 * the paragraphs of How it's graded for a VIX moves model (#398): which nights count,
 * why each has two results, and when it's retrained. The formula among them makes a
 * call only on some nights, and why it never trains is in the words of the Chip
 * equipment moves model's -- see CHIP_GRADED.
 */
export function vixGraded(model) {
    const formula = isFormula(model);

    return [
        {
            key: 'counts',
            lead: 'What counts.',
            text: `Each call says whether the VIX will close higher on a later day than it closed that day. The score is the share of calls that were right since the model started, and the baseline is scored on the same nights. A night the VIX closes exactly where it was doesn’t count.${formula ? ' Nor does a night without a call.' : ''}`,
        },
        {
            key: 'holds',
            lead: 'Why two holds.',
            text: `${formula ? 'Each call is scored after 5 trading days and after 20.' : 'Each night has a call for 5 trading days and one for 20.'} The shorter one is judged sooner, so it comes first.`,
        },
        formula
            ? CHIP_GRADED.find((each) => each.key === 'trains')
            : {
                key: 'trains',
                lead: 'When it’s retrained.',
                text: 'On the first night of each month, from scratch. The new version always goes live.',
            },
    ];
}

class ModelPage extends Component {
    static propTypes = {
        //
        // the model's name, as the address holds it
        //
        name: PropTypes.string.isRequired,
        //
        // the score shown for each task, and the way to choose another for one,
        // as /model's lists are (#279), and the hold the page is on, and the way
        // to choose another: 1, 5 or 20 days, or from format 5 Combined (#300),
        // which a page without it reads as 1 day -- the store's, see
        // redux/container/model.jsx. Or a home-values model's 1, 3 or 12
        // months, '3m' (#350), which a daily model's page reads as its first
        // hold, as a home-values model's page reads a hold of days as 1 month,
        // and 5-minute moves' 5, 15 or 30 minutes, '15m' (#361), the same way.
        // A model that predicts less than its task does has a score of its own,
        // under its name -- see scores.js's scoreKeeper
        //
        scores: PropTypes.objectOf(PropTypes.string),
        onScore: PropTypes.func,
        hold: PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]),
        onHold: PropTypes.func,
    }

    static defaultProps = {
        scores: {},
        onScore: () => {},
        hold: DEFAULT_HOLD,
        onHold: () => {},
    }

    constructor(props) {
        super(props);

        this.state = {
            // as /model's: undefined while on its way, null where it could not
            // be had, and { tasks, models } once it is in
            listing: undefined,
            // the model's two reports: undefined while on the way, null where
            // they could not be had, and their rows once they are in
            history: undefined,
            track: undefined,
            // a weather model's summary (#370), a Refiner moves model's (#376), a
            // Chip equipment moves model's (#393), or a VIX moves model's (#398),
            // asked for beside its reports and no other model's: undefined while
            // on the way, null where it could not be had, and as source.js's
            // loadSummary gives it once it is in
            summary: undefined,
            // for a Chip equipment moves model's calls (#393), and a VIX moves
            // model's (#398), whether a reader is signed in: null until their
            // session has been looked at, and false too once the api has refused
            // it
            reader: null,
            // and the calls themselves, asked for once, for a signed-in reader
            // alone: undefined while on the way, then their rows, or what
            // source.js says in their place -- see loadChipPicks and loadVixPicks
            calls: undefined,
            // the pick a Refiner moves model's page is on, by its id, once the
            // reader picks one (#376): until then, null, and the page is on
            // its summary's first -- see pickOf
            pick: null,
            // the other model the track record is drawn beside, and its
            // record, as the others are
            other: null,
            other_rows: undefined,
            // the records of the models this one is set beside, by name, each
            // as the others are: a rates model's twin's, the model without the
            // rates, for the Against card (#350), and for a model that predicts
            // less than its task does, the task's others' (#361)
            beside: {},
            // whether the reader holds the model's alarm, which rings its bell:
            // not until their subscriptions arrive, and never signed out
            held: false,
        };

        this.pickOther = this.pickOther.bind(this);
        this.choosePick = this.choosePick.bind(this);
    }

    componentDidMount() {
        this.alive = true;

        loadListing().then((listing) => {
            if (!this.alive) {
                return;
            }

            this.setState({ listing: listing });

            if (listing && this.model(listing)) {
                const model = this.model(listing);

                //
                // a weather model's reports need no number of days (#370): its
                // track record is weekly, and how many weeks its scores average
                // is its summary's, asked for beside them, as no other model's is
                //
                const weekly = inWeeks(model);
                const chips = inChips(model);
                const vix = inVix(model);
                const days = weekly ? null : averageDays(model);

                //
                // a Chip equipment moves model's history has its one version and
                // nothing its page says, so it isn't asked for (#393). Nor is a VIX
                // moves model's, whose page says only what the listing gives of its
                // live version (#398)
                //
                (chips || vix ? ['track'] : ['history', 'track']).forEach((field) => {
                    loadReport(this.props.name, field === 'track' ? 'track-record' : field, days).then((rows) => {
                        if (this.alive) {
                            this.setState({ [field]: rows });
                        }
                    });
                });

                //
                // and a Refiner moves model's summary (#376), which lists its
                // picks and each one's figures over every scored night, and a
                // Chip equipment moves model's (#393), which has its counts and
                // each stock's gain on each hold, and its test on past years, as a
                // VIX moves model's has its counts and its test (#398)
                //
                if (weekly || inRefiners(model) || chips || vix) {
                    loadSummary(this.props.name).then((summary) => {
                        if (this.alive) {
                            this.setState({ summary: summary });
                        }
                    });
                }

                if (chips || vix) {
                    this.loadCalls(vix ? loadVixPicks : loadChipPicks);
                }

                //
                // the track records of the models it is set beside: asked for
                // beside the model's own reports, as the track record's menu
                // asks for another model's
                //
                this.setBeside(listing).forEach((each) => {
                    this.loadTrack(each.name, listing).then((rows) => {
                        if (this.alive) {
                            this.setState((state) => ({ beside: { ...state.beside, [each.name]: rows } }));
                        }
                    });
                });
            }
        });

        //
        // whether the reader holds the model's alarm, for its bell: asked once, as
        // /model asks. Signed out, or where the list could not be had, it is plain
        //
        listSubscriptions()
            .then((subscriptions) => {
                if (this.alive) {
                    this.setState({ held: modelsHeld(subscriptions).includes(this.props.name) });
                }
            })
            .catch((error) => {
                console.log(`Error (account api): the subscriptions could not be listed, ${error.message}`);
            });
    }

    componentWillUnmount() {
        this.alive = false;
    }

    model(listing = this.state.listing) {
        return listing ? listing.models.find((each) => each.name === this.props.name) || null : null;
    }

    //
    // the models whose track records this one's page needs beside its own: a rates
    // model's twin, for the Against card (#350), and for a model that predicts
    // less than its task does (#361), every other of its task, as its place among
    // them is worked out from their records -- the model it starts from, which its
    // Against card needs, is one -- and a trained pairs model's formula,
    // tables-pairs, for its Against card (#365)
    //
    setBeside(listing) {
        const model = this.model(listing);

        if (predictsOnly(model)) {
            return listing.models.filter((each) => each.task === model.task && each.name !== model.name);
        }

        return [withoutRates(model, listing.models), formulaOf(model, listing.models)].filter(Boolean);
    }

    //
    // another model's track record, over the listing's average days: one picked
    // from the track record's menu, and those of the models it is set beside,
    // which are asked for as the menu asks
    //
    loadTrack(name, listing = this.state.listing) {
        return loadReport(name, 'track-record', averageDays(listing));
    }

    //
    // a Chip equipment moves model's newest calls (#393), or a VIX moves model's
    // (#398), asked for once by `load`, for both of the page's cards that read them,
    // tonight's call and When. Whether a reader is signed in comes first, from their
    // session alone: signed out, nothing is asked for. An answer that says the
    // session has ended is a reader signed out, and one that lands after the page has
    // gone is let go
    //
    loadCalls(load) {
        signedIn().then((reader) => {
            if (!this.alive) {
                return;
            }

            this.setState({ reader: reader });

            if (!reader) {
                return;
            }

            load(this.props.name).then((calls) => {
                if (this.alive) {
                    this.setState(calls === PICKS_SIGNED_OUT ? { reader: false, calls: calls } : { calls: calls });
                }
            });
        });
    }

    //
    // another model picked from the track record's menu, or none. Its record is
    // asked for each time it is picked, and one that lands after another was
    // picked is let go
    //
    pickOther(name) {
        this.setState({ other: name, other_rows: undefined });

        if (!name) {
            return;
        }

        this.loadTrack(name).then((rows) => {
            if (this.alive && this.state.other === name) {
                this.setState({ other_rows: rows });
            }
        });
    }

    //
    // a Refiner moves model's pick, picked by its id from the pick picker (#376):
    // the page's figures, its hold's line and its track record's readout follow it
    //
    choosePick(pick) {
        this.setState({ pick: pick });
    }

    //
    // the pick a Refiner moves model's page is on (#376), by its id: the one the
    // reader picked, while its `picks` list it, and otherwise the first of them --
    // the summary's first, or while it isn't in, the track record's, Valero --
    // see refinerPicks
    //
    pickOf(picks) {
        const { pick } = this.state;

        return picks.some((each) => each.id === pick) ? pick : picks[0].id;
    }

    //
    // where a model that predicts less than its task does stands on `score`
    // (#361), as the score card's rows: its place among its task's models, and
    // the average of the one it starts from, both from the models' track records
    // over the days its own average takes in -- see rankOverDays. A bar each while
    // the records are on their way, and a row with nothing to say is left out, as
    // both are before its first scored day
    //
    standsRows(model, task, score, days) {
        const { beside, listing, track } = this.state;
        const records = { ...beside, [model.name]: track };
        const start = besideModel(model, listing.models);
        const loading = days > 0 && [model].concat(this.setBeside(listing)).some((each) => records[each.name] === undefined);
        const rank = rankOverDays(model, listing.models, task, score, records);
        const average = start ? averageOver(records[start.name], score, daysAveraged(track, score, averageDays(model))) : null;
        const bar = loading ? <PendingBar width='3rem' /> : null;

        return [
            { key: 'place', name: `Among ${task ? task.name : model.task} models`, value: rank ? rank.rank : bar },
            { key: 'start', name: `${start ? start.name : ''}, same days`, value: average === null ? bar : formatScore(average, score, task) },
        ].filter((row) => row.value && (row.key !== 'start' || start));
    }

    //
    // the three figures over the charts, on `score` and `hold`. A model that
    // predicts one hold names none (#361)
    //
    summary(model, task, score, hold) {
        const { history, listing, track } = this.state;
        const status = statusOf(model);
        const only = oneHold(model);
        const weekly = isWeekly(model);
        const formula = isFormula(model);
        const today = newYorkToday();
        const live = liveFigure(model, history);
        const line = liveLine(model, history);

        //
        // the score card's figure on the hold, where the listing gives the
        // model's scores on each, from format 5 on (#300), and otherwise the
        // listing's own -- see scores.js's scoresOn. A hold with no day scored
        // yet has none, and says when its first result comes in
        //
        // The listing has no average of the size of the move on its own (#361),
        // so it is the track record's newest day's, as loss's parts are, and a bar
        // while the record is on its way
        //
        const on = scoresOn(model, hold);
        const newest = Array.isArray(track) && track.length ? track[track.length - 1] : null;
        const recorded = Boolean(predictsOnly(model)) && scoreIn(on.score, score) === null;
        const value = scoreIn(recorded && newest ? newest.average : on.score, score);
        const baseline = scoreIn(recorded && newest ? newest.baseline_average : on.baseline, score);
        const gap = betterBy(value, baseline, score);
        const stands = standing(gap, score);
        const waiting = Boolean(on.hold) && !on.days;
        const loading = recorded && !waiting && track === undefined;
        const retrained = Array.isArray(history) ? history.filter((row) => row.kind === 'weekly') : [];
        const retrains = retrained.length ? `weekly retrains: ${retrained.filter((row) => row.went_live).length} of ${retrained.length}` : '';
        const went = `${model.attempts.went_live} of ${model.attempts.total}`;
        const rank = only ? null : rankAmong(model, listing.models, task, score, on.hold);
        const place = only ? '' : placeAmong(model, listing.models, task, score, on.hold);

        //
        // so far, for a model with fewer scored days than its scores average
        // (#293): a new one, or one taken down before it had them (#263), or a
        // hold that came on after the model did, by its own days (#300). The
        // name names the hold, but for the 1-day hold, whose scores are the
        // listing's own
        //
        const days = averageDays(model);
        const named = `${scoreOf(score).label}${only ? '' : namedHold(on.hold)}`;
        let scoreName = `${named}, last ${days} days`;

        if (waiting) {
            scoreName = named;
        } else if (status !== 'retired' && on.days < days) {
            scoreName = `${named}, ${on.days} ${on.days === 1 ? 'day' : 'days'} so far`;
        }

        //
        // what a model taken down does until it goes live again (#263), as a
        // phone's note says it, and the take-down checks of any model still
        // trained, as a table (#300)
        //
        let down = '';

        if (status === 'down') {
            down = isFormula(model) ? FORMULA_DOWN_LINE : DOWN_LINE;
        }

        const checks = checksOf(model);

        //
        // what the live version trained on, from format 4 (#295), and whether its
        // fine-tune passed the trainer's check, from format 6 (#315), as a phone's
        // lines under the boxes say them. A wide screen's card says them in its
        // rows. A trained pairs model's, one a week, is how many days, as its
        // card's row says it (#365)
        //
        const trained = weekly ? trainedDays(model.live) : trainedOn(model.live);
        const checked = fineTuneWords(model.live.fine_tune);

        //
        // how the score stands against the baseline's, after the list's arrow
        // (#300): '▲ 0.012 better than baseline, 1.650' -- or on a hold with no
        // result yet, when each comes in, or for a pairs model the day its first
        // does (#365): 'No 20-day results yet: the first comes in on Thu, Jan 14.'
        //
        let against = '';

        if (waiting) {
            against = noResultsYet(task, only ? null : on.hold, firstResultDay(model, on.hold, today));
        } else if (loading) {
            against = <PendingBar width='10rem' />;
        } else if (gap !== null) {
            against = baselineWords(gap, baseline, score);
        }

        //
        // the scores loss adds up, while Loss is picked (#265), the task's (#322),
        // from the track record's newest day, on the hold (#300): none while the
        // track record is on its way, where it could not be had, and where it has
        // no columns for them
        //
        const parts = score === 'loss' && newest ? lossParts(newest, only ? null : on.hold, task, model) : [];
        const lossBy = parts.length ? <LossParts parts={parts} /> : null;

        //
        // the score card's rows on a wide screen: its place among its task's
        // models, and on a hold, how many days the hold has scored and when each
        // of its results comes in (#300). The parts of loss go at the card's
        // foot under a heading of their own, as the other cards head theirs
        // (#272) -- the place ran straight into them. Those of a model that
        // predicts one hold are over the same days as the one it starts from
        // (#361) -- see standsRows
        //
        const scoredOn = on.days ? String(on.days) : 'none yet';
        const scoreRows = only
            ? this.standsRows(model, task, score, on.days).concat([{ key: 'days', name: 'Scored days', value: scoredOn }])
            : (rank ? [{ key: 'place', name: `Among ${rank.among}`, value: rank.rank }] : [])
                .concat(on.hold
                    ? [
                        { key: 'days', name: 'Scored days on this hold', value: scoredOn },
                        { key: 'in', name: 'Each result comes in', value: resultLag(task, on.hold) },
                    ] : []);

        //
        // whether attempts are said to be judged on the 1-day hold, and why --
        // see held -- and for a stock model the listing gives holds, which it
        // predicts, and when one yet to switch on does (#300). The Attempts
        // card's note is there once the history is, saying that, or how each
        // weekly attempt is made (#361), or for a formula, when it is checked
        // again (#365). A pairs model holds options, not stocks, so it has
        // neither the stocks' holds' Predicts row nor their checks' note
        //
        const held = this.held(model, task);
        const asked = Array.isArray(history) && history.length > 0;
        let attemptsNote = held ? ATTEMPTS_NOTE : '';

        if (formula) {
            attemptsNote = FORMULA_NOTE;
        } else if (weekly) {
            attemptsNote = inPairs(model) ? PAIRS_ATTEMPTS_NOTE : WEEKLY_ATTEMPTS_NOTE;
        } else if (inMinutes(model)) {
            attemptsNote = MINUTE_ATTEMPTS_NOTE;
        }
        const stock = !tradesOptions(task) && !inPairs(model) && listedHolds(model).length > 0;
        const note = checksNote(model, today, stock);
        const liveList = liveRows(model, stock ? predictsLine(model, today) : '');
        const attemptList = attemptRows(history, held, weekly, formula);

        //
        // a formula's attempts are the go-live checks it passed (#365), on its
        // card and in a phone's box: what each is called, and what its count is
        //
        let attemptsLine = weekly ? WEEKLY_ATTEMPTS_LINE : ATTEMPTS_LINE;
        let checksBox = {};

        if (formula) {
            attemptsLine = CHECKS_LINE;
            checksBox = { label: CHECKS_TITLE, short: CHECKS_SHORT, note: CHECKS_NOTE };
        }

        //
        // a taken-down model's live box on a phone: 'Taken down' its name and the
        // day its value, where 'Taken down Oct 19' wrapped onto three lines
        // against the box's side and made the three boxes twice as tall (#272)
        //
        const downBox = status === 'down' ? { short: 'Taken down', shortValue: shortDay(model.down.since) } : {};

        //
        // whether a version predicts, Live or New, and so is the version in
        // charge, as the card's line and a phone's box say under its day (#334).
        // A model taken down or retired has none
        //
        const inCharge = status === 'live' || status === 'new';

        //
        // a live version's box on a phone: its day without the weekday, 'Oct 28',
        // where 'Wed Oct 28' wrapped onto two lines and made the three boxes
        // taller (#320), as 'Taken down Oct 19' had (#272), and 'in charge' under
        // it (#334)
        //
        const liveBox = inCharge ? { shortValue: shortDay(wentLiveOn(model, history)) || live.value, sub: IN_CHARGE_SHORT } : {};

        //
        // the three figures: a card each on a wide screen, and on a phone one
        // row of /stream's tinted boxes, a name over a value, with the line under
        // each card's value moved into its box's note -- three cards stacked
        // took a phone's whole first screen (#253).
        //
        // On a wide screen each card is a top part, its name, its figure and one
        // line, then its rows under a thin rule, as the parts of loss are drawn,
        // which had read cleanly where the cards' sentences ran together (#267).
        // The parts go in the score's card, under its place among its task's
        // models. The Live version card's line says it is the version in charge
        // while one predicts, in the Attempts card's look, over a first
        // version's own line (#334).
        //
        // On a phone, under the boxes, in this order (#300): the score's line,
        // the parts (#265), why the live version was taken down, the checks, and
        // what it trained on. A model that predicts one hold has the cards' other
        // rows there too, a line each (#361): the score's under its line, and the
        // live version's and the attempts' at the foot
        //
        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {inCharge ? <span className='model-stat-detail'>{IN_CHARGE}</span> : null}
                            {line ? <span className='model-stat-detail'>{line}</span> : null}
                            {down ? <span className='model-stat-down'>{down}</span> : null}
                        </div>
                        <CardRows rows={liveList}>
                            {checks ? <Checks table={checks} note={note} alone={only} /> : null}
                        </CardRows>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>{formula ? CHECKS_TITLE : 'Attempts that went live'}</span>
                            <span className='model-stat-value'>{went}</span>
                            <span className='model-stat-detail'>{attemptsLine}</span>
                        </div>
                        <CardRows rows={attemptList}>
                            {attemptsNote && asked ? <p className='model-stat-note'>{attemptsNote}</p> : null}
                        </CardRows>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={noteOf(score, task, on.hold, model)} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{loading ? <PendingBar width='5rem' /> : formatScore(value, score)}</span>
                            <span className={`model-stat-detail model-gap-${stands}`}>{against}</span>
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                        <CardRows rows={scoreRows}>
                            {lossBy
                                ? (
                                    <div className='model-stat-group'>
                                        <span className='model-stat-group-head'>Loss, part by part</span>
                                        {lossBy}
                                    </div>
                                ) : null}
                        </CardRows>
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'live',
                                label: 'Live version',
                                note: sentence(live.detail),
                                value: live.value,
                                ...liveBox,
                                ...downBox,
                            },
                            {
                                key: 'went',
                                label: 'Attempts that went live',
                                short: 'Went live',
                                note: weekly
                                    ? (inPairs(model) ? PAIRS_WENT_NOTE : WEEKLY_WENT_NOTE)
                                    : [
                                        'Of every nightly attempt, how many went live and replaced the version in charge.',
                                        sentence(retrains),
                                    ].filter(Boolean).join(' '),
                                value: went,
                                tone: 'total',
                                ...checksBox,
                            },
                            {
                                key: 'score',
                                label: scoreName,
                                // a box too narrow for both breaks before the hold,
                                // never inside it: 'Loss,' over '5 minutes' (#361)
                                short: on.hold && !only
                                    ? `${scoreOf(score).label}, ${holdLabel(on.hold).toLowerCase().replace(' ', '\u00a0')}`
                                    : scoreOf(score).label,
                                note: [noteOf(score, task, on.hold, model), sentence(place)].filter(Boolean).join(' '),
                                value: loading ? <PendingBar width='3.5rem' /> : formatScore(value, score),
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        <p className={`model-score-line model-gap-${stands}`}>
                            {waiting ? against : <>{`${scoreName}: `}{against || formatScore(value, score)}</>}
                        </p>
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {only ? scoreRows.map((row) => <PhoneLine key={row.key} name={row.name} value={row.value} />) : null}
                        {lossBy}
                        {status === 'down' ? <p className='model-down-line'>{`${sentence(checkWords(model.down, model))} ${down}`}</p> : null}
                        {checks ? <Checks table={checks} note={note} alone={only} /> : null}
                        {only
                            ? liveList.concat(attemptList).map((row) => <PhoneLine key={row.key} name={row.name} value={row.value} />)
                            : (
                                <>
                                    {trained ? <PhoneLine name='Trained on' value={trained} /> : null}
                                    {checked ? <PhoneLine name={FINE_TUNE} value={checked} className='model-fine-tune-line' /> : null}
                                </>
                            )}
                    </div>
                </div>
            </section>
        );
    }

    //
    // a report's chart, or a line saying why there is none. While the report is
    // on its way, its card's placeholder, `card` (#274), and for a screen reader
    // the line that used to be drawn
    //
    report(rows, what, card, chart) {
        if (rows === undefined) {
            return (
                <>
                    <p className='visually-hidden' role='status'>{`Loading the ${what}…`}</p>
                    <PendingChart {...card} />
                </>
            );
        }

        if (rows === null) {
            return <p className='model-status model-status-empty'>{`The ${what} could not be loaded.`}</p>;
        }

        return chart();
    }

    //
    // whether a model's attempts are said to be judged on the 1-day hold: a
    // stock model with holds (#300), whose held-out days have no longer results
    // yet. An options model's are judged on its loss, which adds up every hold
    // that is on. 5-minute moves' are judged on its 5-minute hold, '5m', and a
    // model that predicts one hold names none (#361), nor does a pairs model,
    // whose are judged on both of its holds (#365)
    //
    held(model, task) {
        if (oneHold(model) || inPairs(model)) {
            return false;
        }

        if (inMinutes(model)) {
            return MINUTE_HOLDS[0].days;
        }

        return !tradesOptions(task) && Boolean(listedHolds(model).length || holdsOf(this.state.track).length);
    }

    //
    // the holds the page offers, and the one it is on now: the hold picked,
    // where it is offered, and the first otherwise -- as Combined, kept from a
    // stock model's page, is on an options model's (#300). Every model has some
    // (#311).
    //
    // Those the listing gives the model's scores on, from format 5 on (#300),
    // so the picker is there while the track record is on its way. Otherwise
    // those its track record has columns for (#279), and where it has none --
    // on its way, could not be had, or a stock model's before format 5 -- its
    // task's own (#311), so the picker is always there and does not arrive
    // after the page has.
    //
    // A hold with no result yet, `empty`, is offered grayed out until one comes
    // in, and the page stays on the first (#300) -- see scores.js's emptyHolds. A
    // hold the model doesn't predict is none of them, as no result of it ever
    // will (#361). A pairs model's page grays out neither of its holds (#365):
    // each says when its first result comes in, and how the model did on it
    // before it went live. Nor does a Chip equipment moves model's gray out any of
    // its own (#393), for the same reasons: its test on past years is there to
    // read on each. So is a VIX moves model's (#398)
    //
    holds(model, task) {
        const { track } = this.state;
        const listed = listedHolds(model);
        let holds = listed;

        if (!listed.length) {
            const columns = holdsOf(track);

            holds = holdsPredicted(model, columns.length ? columns : holdsFor(task));
        }

        const empty = inPairs(model) || inChips(model) || inVix(model) ? [] : emptyHolds(model, track, holds);
        const hold = holds.some((each) => each.days === this.props.hold) && !empty.includes(this.props.hold) ? this.props.hold : null;

        return { holds: holds, hold: hold || holds[0].days, empty: empty };
    }

    //
    // the models the track record's menu offers, by name: the others of its
    // task, and on a score of what each one's picks would have made, the models
    // of other tasks that name it, after them (#279). Never one that doesn't have
    // the score on the hold (#361). A pairs model is set beside pairs models
    // alone, and no other model beside one (#365): a pair's gain is of two
    // options held a month, which no other task's picks are
    //
    others(model, score, hold) {
        const { listing } = this.state;
        const named = (models) => models.filter((each) => hasScore(each, score, hold)).map((each) => each.name).sort();
        const across = Boolean(scoreOf(score).across) && !inPairs(model);

        return named(listing.models.filter((each) => each.task === model.task && each.name !== model.name))
            .concat(across
                ? named(listing.models.filter((each) => (
                    each.task !== model.task && !inPairs(each) && scoresFor(listing.tasks.find((task) => task.id === each.task)).includes(score)
                )))
                : []);
    }

    //
    // the hold the track record is drawn on: the page's, where the record has
    // its columns, and none otherwise (#279) -- and a rates model's Against
    // card's, which follows both pickers as the track record does (#350)
    //
    trackHold(holds) {
        return holdsOf(this.state.track).some((each) => each.days === holds.hold) ? holds.hold : null;
    }

    //
    // the track record's chart, or a line saying why there is none: no day
    // scored yet, or none on the hold picked (#279) -- an options model's
    // results are in a trading day after its sell day, and a stock model's on
    // it (#300), said in the card in place of its chart. The chart is on the
    // hold where the record has its columns, but for a model that predicts one
    // hold, whose record is drawn on its plain columns and names none (#361).
    //
    // An option pairs model's is on the page's hold (#365), and until the hold's
    // first result is in, with no day in the record or none on the hold, the
    // card says the day it comes in -- see scores.js's firstResultDay -- or once
    // that day has gone by, when each result does
    //
    trackRecord(model, task, score, holds) {
        const { history, track, other, other_rows } = this.state;
        const only = oneHold(model);
        const pairs = inPairs(model);
        let hold = only ? null : this.trackHold(holds);

        if (pairs) {
            hold = holds.hold;

            if (!track.some((row) => scoreIn(row.score, columnOf(score, hold)) !== null)) {
                const day = firstResultDay(model, hold, newYorkToday());

                return <TrackNone title={trackTitle(score, hold)} message={day ? firstResultComes(hold, day) : noResultsYet(task, hold)} />;
            }
        }

        if (!track.length) {
            return <p className='model-status model-status-empty'>No days scored yet.</p>;
        }

        if (hold && !track.some((row) => scoreIn(row.score, columnOf(score, hold)) !== null)) {
            return <TrackNone title={trackTitle(score, hold)} message={noResultsYet(task, hold)} />;
        }

        //
        // the other model picked, while the menu still offers it: on another
        // score, another task's no longer is
        //
        const others = this.others(model, score, holds.hold);
        const offered = others.includes(other) ? other : null;

        return (
            <TrackChart
                name={model.name}
                rows={track}
                score={score}
                days={averageDays(model)}
                hold={hold}
                about={trackLine(task, only ? holds.hold : hold)}
                others={others}
                other={offered}
                otherRows={offered ? other_rows : undefined}
                onOther={this.pickOther}
                wentLive={wentLiveNights(model, history)}
            />
        );
    }

    //
    // a rates model's cards under its track record (#350), once its history says
    // which nights' versions read the rates: how it did against its twin, the
    // model without the rates, where the listing holds one and the track record
    // is in, then the rates its newest predictions read. Neither for a history
    // that says nothing of the rates, as every other model's doesn't
    //
    ratesCards(model, task, score, holds) {
        const { beside, history, listing, track } = this.state;
        const twin = withoutRates(model, listing.models);

        if (!readsRates(history)) {
            return null;
        }

        return (
            <>
                {twin && Array.isArray(track)
                    ? (
                        <AgainstCard
                            name={model.name}
                            twin={twin.name}
                            rows={track}
                            twinRows={beside[twin.name]}
                            history={history}
                            score={score}
                            hold={this.trackHold(holds)}
                            days={averageDays(model)}
                            task={task}
                        />
                    ) : null}
                <RatesCard rates={model.rates} />
            </>
        );
    }

    //
    // under the track record of a model that predicts less than its task does
    // (#361), how it did against the model it starts from, on every day both were
    // scored -- see scores.js's besideModel. None for any other model, where the
    // listing doesn't hold that one, and until the track record is in
    //
    againstStart(model, task, score) {
        const { beside, listing, track } = this.state;
        const start = besideModel(model, listing.models);

        if (!start || !Array.isArray(track)) {
            return null;
        }

        return (
            <AgainstCard
                name={model.name}
                twin={start.name}
                rows={track}
                twinRows={beside[start.name]}
                score={score}
                days={averageDays(model)}
                task={task}
                about={onlyWords(model).against[score]}
                rates={false}
            />
        );
    }

    //
    // under a trained pairs model's track record (#365), how it did against
    // tables-pairs, the formula it adjusts, on every day both were scored on the
    // page's hold -- see scores.js's formulaOf. None for the formula itself,
    // where the listing doesn't hold one, and until the track record is in
    //
    againstFormula(model, task, score, holds) {
        const { beside, listing, track } = this.state;
        const formula = formulaOf(model, listing.models);

        if (!formula || !Array.isArray(track)) {
            return null;
        }

        return (
            <AgainstCard
                name={model.name}
                twin={formula.name}
                rows={track}
                twinRows={beside[formula.name]}
                score={score}
                hold={holds.hold}
                days={averageDays(model)}
                task={task}
                about={trainingAdds(model.name, formula.name, score)}
                rates={false}
            />
        );
    }

    //
    // the night of a pairs model's history the Before it went live card is of
    // (#365): the newest that went live, while either of its holds has no scored
    // day, as the listing gives them. None once both have, while the history is
    // on its way or could not be had, and where no night of it went live
    //
    beforeNight(model) {
        const { history } = this.state;
        const scored = (hold) => Boolean(model.holds && model.holds[holdKey(hold.days)] && model.holds[holdKey(hold.days)].days);
        const went = Array.isArray(history) ? history.filter((row) => row.went_live) : [];

        return went.length && !PAIR_HOLDS.every(scored) ? went[went.length - 1] : null;
    }

    //
    // the hold a home-values model's page is on (#350): the one picked, where it
    // is one of its 1, 3 or 12 months -- with or without a result, as each of
    // them can be picked -- and otherwise 1 month, as on a hold of days kept from
    // a daily model's page
    //
    monthHold() {
        return isMonthHold(this.props.hold) ? this.props.hold : MONTH_HOLDS[0].days;
    }

    //
    // a home-values model's three figures on `hold` (#350), drawn as a daily
    // model's are -- see summary -- in months: when its live version went live,
    // a monthly retrain, made from which month of home values and trained on
    // which months; its monthly retrains, judged on the 1-month hold; and its
    // loss to 4 places on the hold, over its latest 12 scored months from the
    // listing, beside each simple guess's over the same months, from the track
    // record's newest month. A hold with no month scored yet says when its first
    // result comes in. No loss parts, checks or fine-tune check, which it hasn't,
    // and no place among its task's models, as nothing is compared with it
    //
    monthSummary(model, task, hold) {
        const { history, track } = this.state;
        const status = statusOf(model);
        const live = liveFigure(model, history);
        const line = liveLine(model, history);
        const inCharge = status === 'live' || status === 'new';
        const liveBox = inCharge ? { shortValue: shortDay(wentLiveOn(model, history)) || live.value, sub: IN_CHARGE_SHORT } : {};
        const went = `${model.attempts.went_live} of ${model.attempts.total}`;
        const trained = trainedOn(model.live, true);

        //
        // the loss on the hold, and the better simple guess's, the listing's
        // baseline, over the hold's latest 12 scored months, or those so far
        //
        const on = scoresOn(model, hold);
        const value = scoreIn(on.score, DEFAULT_SCORE);
        const stands = standing(betterBy(value, scoreIn(on.baseline, DEFAULT_SCORE), DEFAULT_SCORE), DEFAULT_SCORE, task);
        const waiting = !on.days;
        const months = averageDays(model);
        const named = `${scoreOf(DEFAULT_SCORE).label}${namedHold(hold)}`;
        let scoreName = named;

        if (!waiting) {
            scoreName = status !== 'retired' && on.days < months
                ? `${named}, ${on.days} ${on.days === 1 ? 'month' : 'months'} so far`
                : `${named}, last ${months} months`;
        }

        //
        // how the loss stands against each simple guess's, after the list's
        // arrow: '▲ 0.0009 better than no change, 0.0051', each guess's from the
        // track record's newest month, where it is averaged over the same months.
        // None while the record is on its way, or where it has no guess's scores
        //
        const newest = Array.isArray(track) && track.length ? track[track.length - 1] : null;
        const guesses = waiting || !newest ? [] : GUESSES.map((guess) => {
            const theirs = scoreIn(newest[`${guess.key}_average`], columnOf(DEFAULT_SCORE, hold));
            const gap = betterBy(value, theirs, DEFAULT_SCORE);
            const words = (
                <>
                    {gapWords(gap, DEFAULT_SCORE, ` than ${guess.than}`, `level with ${guess.than}`, task)}
                    {`, ${formatScore(theirs, DEFAULT_SCORE, task)}`}
                </>
            );

            return { key: guess.key, stands: standing(gap, DEFAULT_SCORE, task), words: gap === null ? null : words };
        }).filter((guess) => guess.words);

        //
        // the lines under the figure: when the hold's first result comes in,
        // where it has none, or how it stands against each guess. A phone says
        // the score's name before them, or its figure where there is neither
        //
        const first = { key: 'first', stands: 'level', words: firstMonthLine(hold, firstMonthOf(track, history)) };
        let lines = guesses;

        if (waiting) {
            lines = [first];
        } else if (!guesses.length) {
            lines = [{ key: 'value', stands: stands, words: formatScore(value, DEFAULT_SCORE, task) }];
        }

        const scoreRows = [
            { key: 'days', name: 'Scored months on this hold', value: on.days ? String(on.days) : 'none yet' },
            { key: 'in', name: 'Each result comes in', value: resultLag(task, hold) },
        ];

        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {inCharge ? <span className='model-stat-detail'>{IN_CHARGE}</span> : null}
                            {line ? <span className='model-stat-detail'>{line}</span> : null}
                        </div>
                        <CardRows rows={monthLiveRows(model, history)} />
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Attempts that went live</span>
                            <span className='model-stat-value'>{went}</span>
                            <span className='model-stat-detail'>{MONTH_ATTEMPTS_LINE}</span>
                        </div>
                        <CardRows rows={attemptRows(history, MONTH_HOLDS[0].days)}>
                            {Array.isArray(history) && history.length ? <p className='model-stat-note'>{MONTH_ATTEMPTS_NOTE}</p> : null}
                        </CardRows>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={noteOf(DEFAULT_SCORE, task, hold)} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{formatScore(value, DEFAULT_SCORE, task)}</span>
                            {(waiting ? [first] : guesses).map((each) => (
                                <span key={each.key} className={`model-stat-detail model-gap-${each.stands}`}>{each.words}</span>
                            ))}
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                        <CardRows rows={scoreRows} />
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'live',
                                label: 'Live version',
                                note: sentence(live.detail),
                                value: live.value,
                                ...liveBox,
                            },
                            {
                                key: 'went',
                                label: 'Attempts that went live',
                                short: 'Went live',
                                note: MONTH_WENT_NOTE,
                                value: went,
                                tone: 'total',
                            },
                            {
                                key: 'score',
                                label: scoreName,
                                short: `${scoreOf(DEFAULT_SCORE).label}, ${holdLabel(hold).toLowerCase()}`,
                                note: noteOf(DEFAULT_SCORE, task, hold),
                                value: formatScore(value, DEFAULT_SCORE, task),
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        {lines.map((each, at) => (
                            <p key={each.key} className={`model-score-line model-gap-${each.stands}`}>
                                {waiting || at ? null : `${scoreName}: `}
                                {each.words}
                            </p>
                        ))}
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {trained ? <PhoneLine name='Trained on' value={trained} /> : null}
                    </div>
                </div>
            </section>
        );
    }

    //
    // a home-values model's track record, by month, on the hold picked (#350) --
    // see track-chart.jsx's MonthTrackChart -- or where no month is scored on it
    // yet, when its first result comes in, under a title naming the hold
    //
    monthRecord(model, task, hold) {
        const { history, track } = this.state;

        if (!track.some((row) => scoreIn(row.score, columnOf(DEFAULT_SCORE, hold)) !== null)) {
            return <TrackNone title={trackTitle(DEFAULT_SCORE, hold)} message={firstMonthLine(hold, firstMonthOf(track, history))} />;
        }

        return <MonthTrackChart name={model.name} rows={track} hold={hold} history={history} task={task} />;
    }

    //
    // tables-housing's page, a home-values model's (#350) -- see the top of this
    // file -- in a daily model's order, in months, under its name a tag naming
    // its task, and under its description, the housing market credited and a
    // link to each ZIP code's predictions -- a space between them, so they read
    // apart where the stylesheet's gap doesn't, as in copied text. `task` stands
    // in for a task the listing doesn't name, so its loss is still to 4 places
    // and its notes its own
    //
    monthPage(model, listed) {
        const { onHold } = this.props;
        const { history, track } = this.state;
        const task = listed || { id: model.task };
        const hold = this.monthHold();

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        {listed ? <span className='model-pill model-pill-task'>{listed.name}</span> : null}
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{ledeOf(listed, model)}</span>
                    <p className='model-intro-links'>
                        <span className='model-intro-credit'>{HOUSING_CREDIT}</span>
                        {' '}
                        <Link to={`/model/${encodeURIComponent(model.name)}/zips`}>See each ZIP code’s predictions, for signed-in readers &rsaquo;</Link>
                    </p>
                </div>
                <div className='model-controls'>
                    <HoldPicker hold={hold} onHold={onHold} holds={MONTH_HOLDS} note={holdNote(task)} />
                </div>
                <p className='model-hold-line'>{holdLine(task, hold)}</p>
                {this.monthSummary(model, task, hold)}
                {this.report(history, 'monthly retrains', MONTH_ATTEMPTS_CARD, () => <AttemptsByMonth rows={history} task={task} />)}
                {this.report(track, 'track record', TRACK_CARD, () => this.monthRecord(model, task, hold))}
                <HowItWorks />
            </>
        );
    }

    //
    // a weather model's three figures (#370), drawn as a home-values model's are
    // -- see monthSummary -- in weeks, with its loss first, as what it is there
    // to show: to 3 places, from the listing, against NOAA's week-2 hazards
    // outlook where its summary has NOAA's loss, then against the baseline, as
    // every model's score card says it. Before its first week is scored, when it
    // will be. Then its live version, by the Monday night it went live, and its
    // Monday nights' attempts. No hold, no place among its task's models, and
    // nothing of loss parts, take-down checks or a fine-tune, which it hasn't.
    // `model` is the listing's, with how many weeks its scores average from its
    // summary once that is in -- see weekPage
    //
    weekSummary(model, task) {
        const { history, summary } = this.state;
        const live = weekLiveFigure(model, history);
        const went = `${model.attempts.went_live} of ${model.attempts.total}`;
        const trained = trainedOn(model.live, true);
        const on = scoresOn(model);
        const value = scoreIn(on.score, DEFAULT_SCORE);
        const baseline = scoreIn(on.baseline, DEFAULT_SCORE);
        const gap = betterBy(value, baseline, DEFAULT_SCORE);
        const stands = standing(gap, DEFAULT_SCORE, task);
        const note = noteOf(DEFAULT_SCORE, task, null, model);
        const waiting = !on.days;
        const weeks = averageDays(model);
        const label = scoreOf(DEFAULT_SCORE).label;
        let scoreName = `${label}, no scored weeks yet`;

        //
        // the weeks its loss takes in: so far, until it has the weeks its scores
        // average, then the latest of them, as a retired model's always are. How
        // many that is, is its summary's, so until the summary is in, or where
        // it could not be had, the loss's name is Loss alone, with no number of
        // weeks it doesn't have
        //
        if (!waiting && !weeks) {
            scoreName = label;
        } else if (!waiting) {
            scoreName = statusOf(model) !== 'retired' && on.days < weeks
                ? `${label}, ${on.days} ${on.days === 1 ? 'week' : 'weeks'} so far`
                : `${label}, last ${weeks} weeks`;
        }

        //
        // the lines under the figure: before its first scored week, when that
        // is; and otherwise how it did against NOAA's outlook, from its summary,
        // only where the summary has NOAA's loss, then against the baseline, as
        // every page's score card says it: '▲ 0.104 better than baseline,
        // 1.016'. A phone says the score's name before them, or its figure where
        // there is neither
        //
        const said = waiting
            ? [{ key: 'first', stands: 'level', words: firstWeekLine(history) }]
            : [
                noaaLine(summary),
                gap === null ? null : { key: 'baseline', stands: stands, words: baselineWords(gap, baseline, DEFAULT_SCORE, task) },
            ].filter(Boolean);
        const lines = said.length ? said : [{ key: 'value', stands: stands, words: formatScore(value, DEFAULT_SCORE, task) }];
        const scoreRows = [
            { key: 'weeks', name: 'Scored weeks', value: on.days ? String(on.days) : 'none yet' },
            { key: 'in', name: 'Each result comes in', value: WEEK_LAG },
        ];

        //
        // its loss's card first on a wide screen, then its live version's and its
        // attempts', and on a phone its boxes in the same order, the lines under
        // the loss's card under them, then what the live version trained on
        //
        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={note} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{formatScore(value, DEFAULT_SCORE, task)}</span>
                            {said.map((each) => (
                                <span key={each.key} className={`model-stat-detail model-gap-${each.stands}`}>{each.words}</span>
                            ))}
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                        <CardRows rows={scoreRows} />
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {live.detail ? <span className='model-stat-detail'>{live.detail}</span> : null}
                        </div>
                        <CardRows rows={weekLiveRows(model)} />
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Attempts that went live</span>
                            <span className='model-stat-value'>{went}</span>
                            <span className='model-stat-detail'>{WEEK_ATTEMPTS_LINE}</span>
                        </div>
                        <CardRows rows={weekAttemptRows(history)} />
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'score',
                                label: scoreName,
                                short: label,
                                note: note,
                                value: formatScore(value, DEFAULT_SCORE, task),
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                            {
                                key: 'live',
                                label: 'Live version',
                                note: sentence(live.detail),
                                value: live.value,
                            },
                            {
                                key: 'went',
                                label: 'Attempts that went live',
                                short: 'Went live',
                                note: WEEK_WENT_NOTE,
                                value: went,
                                tone: 'total',
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        {lines.map((each, at) => (
                            <p key={each.key} className={`model-score-line model-gap-${each.stands}`}>
                                {waiting || at ? null : `${scoreName}: `}
                                {each.words}
                            </p>
                        ))}
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {trained ? <PhoneLine name='Trained on' value={trained} /> : null}
                    </div>
                </div>
            </section>
        );
    }

    //
    // a weather model's page (#370) -- see the top of this file -- laid out as a
    // home-values model's, in weeks, but with no tag naming its task after its
    // badges, its bell right after its category's (#376); under its description
    // the line of its one hold, the Monday-to-Sunday week
    // that starts the Monday after each Monday night it runs, which no picker
    // offers, then its cards, its track record, when its newest predictions were
    // made beside each state's, from its history's newest night and the history
    // itself, which says the night each week was predicted on -- see
    // states-table.jsx -- then how it works and its foot. `task` stands in for a
    // task the listing doesn't name, so its loss's note is still its own.
    //
    // How many weeks its scores average is its summary's, not the listing's, so
    // the page draws the listing's model with them once the summary is in --
    // see scores.js's withSummary -- and its status says how far it is through
    // them from then on: 'New', then 'New · week 4 of 13'.
    //
    // Its track record has no hold to have no result on, so the card is handed
    // the record as it is, and says itself, from the history, when its first week
    // is scored while none is -- see track-chart.jsx's WeekTrackChart
    //
    weekPage(listedModel, listed) {
        const { history, summary, track } = this.state;
        const model = withSummary(listedModel, summary);
        const task = listed || { id: model.task };

        //
        // the history's newest night, which the When card is drawn from (#370):
        // undefined while the history is on its way, and null where it could not
        // be had or has no night, so the card says there is none rather than
        // wait for one -- see states-table.jsx's StatesWhen
        //
        const newest = Array.isArray(history) && history.length ? history[history.length - 1] : null;
        const night = history === undefined ? undefined : newest;

        //
        // whether the page shows NOAA's outlook anywhere (#370): only once the
        // summary's NOAA loss is a number, from format 15 -- see scores.js's
        // noaaOf -- whatever NOAA's the track record or the predictions carry
        //
        const noaa = Boolean(noaaOf(summary));

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{ledeOf(listed, model)}</span>
                </div>
                <p className='model-hold-line'>{WEEK_LINE}</p>
                {this.weekSummary(model, task)}
                {this.report(track, 'track record', TRACK_CARD, () => <WeekTrackChart name={model.name} rows={track} history={history} since={model.live.since} noaa={noaa} />)}
                <StatePicks name={model.name} night={night} history={history} since={model.live.since} noaa={noaa} />
                <HowItWorks paragraphs={weekHow(summary)} />
                <div className='model-zips-foot'>
                    {WEEK_FOOT.map((line) => <p key={line}>{line}</p>)}
                </div>
            </>
        );
    }

    //
    // an option pairs model's page (#365) -- see the top of this file -- in a
    // daily model's order: under its description, a link to its 10 best pairs,
    // then its pickers, neither hold grayed out, its hold's line, its cards, and
    // until both holds have a result, how it did before it went live, then its
    // scores by hold, its weekly attempts but for a formula's, its track record,
    // a trained model's against the formula, and how it works. `task` stands in
    // for a task the listing doesn't name, so its scores and notes are its own
    //
    pairsPage(model, listed) {
        const { scores, onScore, onHold } = this.props;
        const { history, track } = this.state;
        const task = listed || { id: model.task, scores: PAIR_SCORES };
        const holds = this.holds(model, task);
        const score = chosenScore(scores, task, model);
        const before = this.beforeNight(model);

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{ledeOf(listed, model)}</span>
                    <p className='model-intro-links'>
                        <Link to={`/model/${encodeURIComponent(model.name)}/pairs`}>See its 10 best pairs, for signed-in readers &rsaquo;</Link>
                    </p>
                </div>
                <div className='model-controls'>
                    <ScorePicker score={score} onScore={(key) => onScore(scoreKeeper(model), key)} offered={scoresBy(model, task)} />
                    <HoldPicker hold={holds.hold} onHold={onHold} holds={holds.holds} note={holdNote(task)} />
                </div>
                <p className='model-hold-line'>{holdLine(task, holds.hold)}</p>
                {this.summary(model, task, score, holds.hold)}
                {before ? <BeforeLive row={before} /> : null}
                {listedHolds(model).length ? <HoldsTable model={model} task={task} score={score} hold={holds.hold} rows={track} /> : null}
                {isFormula(model)
                    ? null
                    : this.report(history, 'weekly attempts', WEEKLY_ATTEMPTS_CARD, () => (history.length
                        ? <AttemptsChart rows={history} score={score} held={false} weekly pairs />
                        : <p className='model-status model-status-empty'>No weekly attempts yet.</p>))}
                {this.report(track, 'track record', TRACK_CARD, () => this.trackRecord(model, task, score, holds))}
                {this.againstFormula(model, task, score, holds)}
                <HowItWorks paragraphs={pairsHow(model)} />
            </>
        );
    }

    //
    // a Refiner moves model's three figures (#376), drawn as a weather model's
    // are -- see weekSummary -- in nights, its score first: the score picked,
    // `score`, Loss, Up/down AUC or Up/down accuracy, over the last 20 scored
    // nights, the listing's -- see refinerScoreOf -- against its baseline, always
    // calling up for Up/down accuracy and the same model without the floods for
    // the other two -- see scores.js's refinerBaseline -- and under it the
    // figures of the pick picked, `pick`, over every scored night, from the
    // summary -- see scores.js's pickRows -- a bar each while it is on its way,
    // and its note says what the score is, whose the rows are and what a window
    // is -- see refinerCardNote. A score the listing gives none of, as Loss and
    // Up/down AUC before format 17, is a dash, with no line against its baseline.
    // Before its first night is scored, when its first result comes in and how
    // long each takes. Then its live version, by the date it went live, and its
    // monthly attempts, each one of which goes live. No hold, no place among its
    // task's models, and nothing of loss parts, take-down checks or a fine-tune,
    // which it hasn't. `picks` are its summary's, or its track record's while the
    // summary isn't in -- see refinerPicks -- and `today` New York's
    //
    refinerSummary(model, picks, pick, today, score) {
        const { history, summary } = this.state;
        const live = refinerLiveFigure(model, history);
        const went = `${model.attempts.went_live} of ${model.attempts.total}`;
        const trained = trainedOn(model.live, true);
        const on = scoresOn(model);
        const value = refinerScoreOf(model, score);
        const figure = refinerFigure(value, score);
        const baseline = refinerScoreOf(model, score, 'baseline');
        const gap = betterBy(value, baseline, score);
        const stands = standing(gap, score);
        const stats = pickStats(summary, pick);
        const note = refinerCardNote(picks, pick, stats, score);
        const waiting = !on.days;
        const nights = averageDays(model);
        const label = scoreOf(score).label;
        const versus = refinerBaseline(score);
        let scoreName = `${label}, no scored nights yet`;

        //
        // the nights its score takes in: so far, until it has the nights its
        // scores average, then the latest of them, as a retired model's always
        // are
        //
        if (!waiting) {
            scoreName = statusOf(model) !== 'retired' && on.days < nights
                ? `${label}, ${on.days} ${on.days === 1 ? 'night' : 'nights'} so far`
                : `${label}, last ${nights} nights`;
        }

        //
        // the line under the figure: before its first scored night, when its
        // first result comes in, and otherwise how it did against its baseline,
        // named, as every page's score card says it against its own: '▲ 2.5 pts
        // better than always up, 65.0%', or on Loss '▲ 0.017 better than without
        // the floods, 0.688'. None where either figure is missing. A phone says
        // the score's name before it, or its figure where there is no line
        //
        let said = [];

        if (waiting) {
            const first = firstCallLine(model, today);

            said = first ? [{ key: 'first', stands: 'level', words: first }] : [];
        } else if (gap !== null) {
            said = [{
                key: 'baseline',
                stands: stands,
                words: <>{gapWords(gap, score, ` than ${versus}`, levelWith(versus))}{`, ${refinerFigure(baseline, score)}`}</>,
            }];
        }

        const lines = said.length || waiting ? said : [{ key: 'value', stands: stands, words: figure }];

        //
        // the card's rows: before its first scored night, how many it has and
        // how long each result takes; and once it has one, the pick's, bars in
        // place of their figures while the summary is on its way, and none where
        // it could not be had or has none for the pick
        //
        let rows = pickRows(stats);

        if (waiting) {
            rows = [
                { key: 'nights', name: 'Scored nights', value: 'none yet' },
                { key: 'in', name: 'Each result comes in', value: `${RESULT_NIGHTS} trading days later` },
            ];
        } else if (stats === undefined) {
            const named = picks.find((each) => each.id === pick);

            rows = pickRows({ name: named.name }).map((row) => ({ ...row, value: <PendingBar width='6rem' /> }));
        }

        const keyed = rows.map((row) => ({ key: row.key || row.name, name: row.name, value: row.value }));

        //
        // its score's card first on a wide screen, then its live version's and
        // its attempts', and on a phone its boxes in the same order, the lines
        // and rows of the score's card under them, then what the live version
        // trained on
        //
        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={note} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{figure}</span>
                            {said.map((each) => (
                                <span key={each.key} className={`model-stat-detail model-gap-${each.stands}`}>{each.words}</span>
                            ))}
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                        <CardRows rows={keyed} />
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {live.detail ? <span className='model-stat-detail'>{live.detail}</span> : null}
                        </div>
                        <CardRows rows={refinerLiveRows(model)} />
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Attempts that went live</span>
                            <span className='model-stat-value'>{went}</span>
                            <span className='model-stat-detail'>{REFINER_ATTEMPTS_LINE}</span>
                        </div>
                        <CardRows rows={refinerAttemptRows(history)} />
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'score',
                                label: scoreName,
                                short: label,
                                note: note,
                                value: figure,
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                            {
                                key: 'live',
                                label: 'Live version',
                                note: sentence(live.detail),
                                value: live.value,
                            },
                            {
                                key: 'went',
                                label: 'Attempts that went live',
                                short: 'Went live',
                                note: sentence(REFINER_ATTEMPTS_LINE),
                                value: went,
                                tone: 'total',
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        {lines.map((each, at) => (
                            <p key={each.key} className={`model-score-line model-gap-${each.stands}`}>
                                {waiting || at ? null : `${scoreName}: `}
                                {each.words}
                            </p>
                        ))}
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {keyed.map((row) => <PhoneLine key={row.key} name={row.name} value={row.value} />)}
                        {trained ? <PhoneLine name='Trained on' value={trained} /> : null}
                    </div>
                </div>
            </section>
        );
    }

    //
    // a Refiner moves model's page (#376) -- see the top of this file -- laid out
    // as a weather model's, in nights: its bell right after its badges, with no
    // tag naming its task; its score picker, Loss, Up/down AUC and Up/down
    // accuracy, on the one picked for its task, which a listing before format 17
    // opens on Up/down accuracy and format 17's on Loss -- see scores.js's
    // chosenScore -- and its pick picker, where it has more than one pick -- see
    // refinerPicks; the picked pick's hold; its cards; its monthly attempts; its
    // track record, which follows the score and the pick; when its newest calls
    // were made beside the calls themselves, for a signed-in reader -- see
    // calls-table.jsx -- then how it works and its foot. Its description alone
    // under its name, as its task's is over its list on /model
    //
    // A link to '#calls' -- /model's "See its calls ›" -- lands on the calls'
    // card once it has drawn, as the card scrolls itself into sight for it. With
    // it in the address, the card is drawn once the summary, the attempts and
    // the track record are in, each of which makes what's over it taller as it
    // comes in -- the attempts' months by most of a screen -- so the card isn't
    // scrolled to where it no longer is
    //
    refinerPage(model, listed) {
        const { scores, onScore } = this.props;
        const { history, summary, track } = this.state;
        const task = listed || { id: model.task };
        const score = chosenScore(scores, task, model);
        const picks = refinerPicks(summary, track);
        const pick = this.pickOf(picks);
        const today = newYorkToday();
        const landing = window.location.hash === `#${CALLS_ID}` && [summary, history, track].includes(undefined);

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{model.description}</span>
                </div>
                <div className='model-controls'>
                    <ScorePicker score={score} onScore={(key) => onScore(scoreKeeper(model), key)} offered={scoresFor(task)} />
                    <PickPicker pick={pick} onPick={this.choosePick} picks={picks} />
                </div>
                <p className='model-hold-line'>{pickLine(pick)}</p>
                {this.refinerSummary(model, picks, pick, today, score)}
                {this.report(history, 'monthly attempts', MONTH_ATTEMPTS_CARD, () => <RefinerAttempts rows={history} model={model} />)}
                {this.report(track, 'track record', TRACK_CARD, () => (
                    <RefinerTrackChart name={model.name} rows={track} score={score} pick={pick} picks={picks} history={history} model={model} today={today} />
                ))}
                {landing ? null : <RefinerCalls name={model.name} picks={picks} today={today} retired={model.retired} />}
                <HowItWorks paragraphs={refinerHow(model)} />
                <div className='model-zips-foot'>
                    <p>{REFINER_FOOT}</p>
                </div>
            </>
        );
    }

    //
    // a Chip equipment moves model's three figures on `hold` (#393), drawn as a
    // Refiner moves model's are -- see refinerSummary. First the score picked,
    // `score`, over every buy call scored since it started, from the listing,
    // beside the same over every scored night, with a buy call or without one.
    // Then its live version, by the date it went live, which never trains; and how
    // many of its scored nights had a buy call and how many separate trades those
    // make, from the summary's counts on the hold -- see chipCounts -- a bar while
    // it is on its way, and a dash where it could not be had. All three are about
    // the shares on every hold, and the call options have a card of their own
    // (#395) -- see chipResults.
    //
    // The hold is in one of three stages -- see scores.js's chipStage. Before its
    // first result, `waiting`, the score card says no night is scored and when the
    // first comes in, and there are no buy calls to count. While none of its scored
    // nights had a buy call, `no-call`, it says so, without the baseline, and the
    // Buy calls card counts 0 of them. `today` is New York's
    //
    chipSummary(model, task, score, hold, today) {
        const stage = chipStage(model, hold);
        const waiting = stage === 'waiting';
        const live = chipLiveFigure(model);
        const on = scoresOn(model, hold);
        const value = scoreIn(on.score, score);
        const figure = formatScore(value, score);
        const baseline = scoreIn(on.baseline, score);
        const gap = betterBy(value, baseline, score);
        const stands = standing(gap, score);
        const note = noteOf(score, task, hold, model);
        const label = scoreOf(score).label;
        const scoreName = waiting ? `${label}, no scored nights yet` : `${label}${namedHold(hold)}`;

        //
        // the line under the figure: when the hold's first result comes in, that
        // no buy call has one yet, or how the score did against every night's, as
        // every page's score card says it against its own baseline: '▲ 0.48 pts
        // better than every night, +0.50%'. A phone says the score's name before
        // that last one, or its figure where there is no line
        //
        let said = [];

        if (waiting) {
            const first = firstCallLine(model, today, hold);

            said = first ? [{ key: 'first', stands: 'level', words: first }] : [];
        } else if (stage === 'no-call') {
            said = [{ key: 'none', stands: 'level', words: NO_CALL_YET }];
        } else if (gap !== null) {
            said = [{
                key: 'baseline',
                stands: stands,
                words: <>{gapWords(gap, score, ` than ${EVERY_NIGHT}`, levelWith(EVERY_NIGHT))}{`, ${formatScore(baseline, score)}`}</>,
            }];
        }

        const scored = stage === 'scored';
        const lines = said.length || !scored ? said : [{ key: 'value', stands: stands, words: figure }];

        //
        // the Buy calls card's figure and its line: '18 of 87 nights', '18 of 87'
        // in a phone's box, over '5 separate trades', whose note says what makes
        // one separate. No line while there is no trade to count
        //
        const counts = waiting ? null : chipCounts(this.state.summary, hold);
        const counted = Boolean(counts) && counts.call_nights !== null && counts.days !== null;
        const loading = counts === undefined;
        const calls = counted ? `${counts.call_nights.toLocaleString('en-US')} of ` : '';
        const trades = counted && counts.trades ? `${counts.trades.toLocaleString('en-US')} separate ${counts.trades === 1 ? 'trade' : 'trades'}` : '';

        //
        // its score's card first on a wide screen, then its live version's and its
        // buy calls', and on a phone its boxes in the same order over the cards'
        // other lines
        //
        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards model-chip-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={note} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{figure}</span>
                            {said.map((each) => (
                                <span key={each.key} className={`model-stat-detail model-gap-${each.stands}`}>{each.words}</span>
                            ))}
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {live.detail ? <span className='model-stat-detail'>{live.detail}</span> : null}
                        </div>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Buy calls</span>
                            <span className='model-stat-value'>
                                {loading ? <PendingBar width='8rem' /> : (counted ? `${calls}${nightsWords(counts.days)}` : '–')}
                            </span>
                            {trades ? <InfoNote note={tradesNote(hold)} className='model-stat-detail model-noted'>{trades}</InfoNote> : null}
                        </div>
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'score',
                                label: scoreName,
                                short: label,
                                note: note,
                                value: figure,
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                            {
                                key: 'live',
                                label: 'Live version',
                                note: '',
                                value: live.value,
                            },
                            {
                                key: 'calls',
                                label: 'Buy calls',
                                note: trades ? tradesNote(hold) : '',
                                value: loading ? <PendingBar width='3.5rem' /> : (counted ? `${calls}${nightsWords(counts.days)}` : '–'),
                                ...(counted ? { shortValue: `${calls}${counts.days.toLocaleString('en-US')}` } : {}),
                                tone: 'total',
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        {lines.map((each) => (
                            <p key={each.key} className={`model-score-line model-gap-${each.stands}`}>
                                {scored ? `${scoreName}: ` : null}
                                {each.words}
                            </p>
                        ))}
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {live.detail ? <PhoneLine name='Live version' value={live.detail} /> : null}
                        {trades ? <PhoneLine name='Buy calls' value={trades} /> : null}
                    </div>
                </div>
            </section>
        );
    }

    //
    // the cards a Chip equipment moves model's page draws from its summary, on
    // `hold` (#393) -- see chip-charts.jsx. What each stock made, and on 20 days
    // what a call option on each made (#395), neither before the hold's first
    // result, `waiting`. Then its test on past years, where the summary has one.
    // While the summary is on its way, each one's placeholder, and where it could
    // not be had, a line saying so, once for them all
    //
    chipResults(hold, waiting) {
        const { summary } = this.state;
        const withOptions = !waiting && hold === OPTIONS_HOLD;

        if (!summary) {
            return (
                <>
                    {this.report(summary, 'summary', waiting ? PAST_CARD : EACH_CARD)}
                    {summary === undefined && withOptions ? <PendingChart {...OPTIONS_CARD} /> : null}
                    {summary === undefined && !waiting ? <PendingChart {...PAST_CARD} /> : null}
                </>
            );
        }

        return (
            <>
                {waiting ? null : <EachStock averages={summary.averages} picks={summary.picks} hold={hold} />}
                {withOptions ? <CallOptions averages={summary.averages} picks={summary.picks} hold={hold} /> : null}
                {summary.check ? <PastYears check={summary.check} hold={hold} /> : null}
            </>
        );
    }

    //
    // a Chip equipment moves model's page (#393) -- see the top of this file -- laid
    // out as a Refiner moves model's, with a hold picker as an option pairs model's
    // has. First its score picker and its holds, none grayed out, the picked hold's
    // line, and tonight's call, for a signed-in reader, where /model's "See
    // tonight's call ›" lands -- see calls-table.jsx. Then its cards, its track
    // record, what each stock made, what a call option on each made where the hold
    // has them (#395), and its test on past years. Last, when its newest call was
    // made, and is bought, sold and scored, how it's graded, and its foot. All but
    // tonight's call, When and how it's graded are of the hold picked. Its
    // description alone under its name, as its task's is over its list on /model.
    // `task` stands in for a task the listing doesn't name, so its scores are still
    // its own
    //
    // Its holds are those the listing gives it, and each part that names every one
    // of them is handed them (#395). Tonight's call names the stock each call option
    // is on by the summary's `picks`: undefined while the summary is on its way, and
    // null where it could not be had
    //
    // Nothing over tonight's call waits on a report, so the card is where it will
    // stay as soon as the page is drawn, and a link to it needn't wait for them, as
    // one to a Refiner moves model's calls does -- see refinerPage
    //
    chipPage(model, listed) {
        const { scores, onScore, onHold } = this.props;
        const { calls, reader, summary, track } = this.state;
        const task = listed || { id: model.task, scores: CHIP_SCORES };
        const score = chosenScore(scores, task, model);
        const { holds, hold } = this.holds(model, task);
        const picks = summary && summary.picks;
        const today = newYorkToday();

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{model.description}</span>
                </div>
                <div className='model-controls'>
                    <ScorePicker score={score} onScore={(key) => onScore(scoreKeeper(model), key)} offered={scoresFor(task)} />
                    <HoldPicker hold={hold} onHold={onHold} holds={holds} note={holdNote(task)} />
                </div>
                <p className='model-hold-line'>{holdLine(task, hold)}</p>
                {/* a retired model makes no calls, and its row has no link to one -- see model-row.jsx */}
                {model.retired ? null : <ChipCall name={model.name} reader={reader} calls={calls} holds={holds} picks={picks} />}
                {this.chipSummary(model, task, score, hold, today)}
                {this.report(track, 'track record', TRACK_CARD, () => <ChipTrack rows={track} model={model} hold={hold} holds={holds} today={today} />)}
                {this.chipResults(hold, chipStage(model, hold) === 'waiting')}
                <ChipWhen calls={calls} today={today} retired={model.retired} holds={holds} />
                <HowItWorks paragraphs={chipGraded(holds)} title={GRADED_TITLE} />
                <div className='model-zips-foot'>
                    <p>{REFINER_FOOT}</p>
                </div>
            </>
        );
    }

    //
    // a VIX moves model's three figures on `hold` (#398), drawn as a Chip equipment
    // moves model's are -- see chipSummary. First the share of its calls that were
    // right since it started, from the listing, beside the baseline's on the same
    // nights. Then its live version, by the date it went live, and for one that is
    // retrained, the months it was trained on. Then how many nights it has been scored
    // on, and for the formula, which makes a call only on some nights, how many of
    // them had one, from the summary's counts -- see chipCounts -- a bar while it is
    // on its way, and a dash where it could not be had.
    //
    // The hold is in one of three stages -- see scores.js's vixStage. Before its first
    // result, `waiting`, the score card says when that comes in, and there are no
    // nights to count. While none of its scored nights has a call that counts,
    // `no-call`, it says so, without the baseline. `today` is New York's
    //
    vixSummary(model, task, hold, today) {
        const stage = vixStage(model, hold);
        const scored = stage === 'scored';
        const live = chipLiveFigure(model);
        const trained = trainedOn(model.live, true);
        const on = scoresOn(model, hold);
        const value = scoreIn(on.score, VIX_SCORE);
        const figure = formatScore(value, VIX_SCORE);
        const baseline = scoreIn(on.baseline, VIX_SCORE);
        const gap = betterBy(value, baseline, VIX_SCORE);
        const stands = standing(gap, VIX_SCORE);
        const note = noteOf(VIX_SCORE, task, hold, model);
        const label = scoreOf(VIX_SCORE).label;
        const scoreName = `${label}${namedHold(hold)}`;

        //
        // the line under the figure: when the hold's first result comes in, that no
        // call has one yet, or how the score did against the baseline's: '▲ 2.5 pts
        // better than baseline, 58.0%'. A phone says the score's name before that last
        // one, or its figure where there is no line
        //
        let said = [];

        if (stage === 'waiting') {
            said = [{ key: 'first', stands: 'level', words: firstVixLine(model, hold, today) }];
        } else if (!scored) {
            said = [{ key: 'none', stands: 'level', words: NO_CALL_SCORED }];
        } else if (gap !== null) {
            said = [{
                key: 'baseline',
                stands: stands,
                words: <>{gapWords(gap, VIX_SCORE)}{`, ${formatScore(baseline, VIX_SCORE)}`}</>,
            }];
        }

        const lines = said.length ? said : [{ key: 'value', stands: stands, words: figure }];

        //
        // and for a model that gives an expected move, once a night is scored, how far
        // it was off on average beside the usual move's on the same nights (#403):
        // 'Expected move off by 1.2 pts on average. Always guessing the usual move: off
        // by 1.5 pts.' None while the summary is on its way, or has none
        //
        const sizes = this.state.summary ? chipCounts(this.state.summary, hold) : null;
        const missed = scored && sizes ? missWords(sizes) : null;

        //
        // the Calls card's figure: '81 nights', '81' in a phone's box, or for the
        // formula '9 of 81 nights' and '9 of 81'
        //
        const few = isFormula(model);
        let counts = null;

        if (scored) {
            counts = few ? chipCounts(this.state.summary, hold) : { days: on.days, call_nights: on.days };
        } else if (stage === 'no-call') {
            counts = { days: on.days, call_nights: 0 };
        }

        const loading = counts === undefined;
        const counted = Boolean(counts) && counts.call_nights !== null && counts.days !== null;
        const of = counted && few ? `${counts.call_nights.toLocaleString('en-US')} of ` : '';

        return (
            <section className='model-summary' aria-label='Summary'>
                <div className='model-summary-cards model-chip-cards'>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={note} className='model-stat-label model-noted'>{scoreName}</InfoNote>
                            <span className='model-stat-value'>{figure}</span>
                            {said.map((each) => (
                                <span key={each.key} className={`model-stat-detail model-gap-${each.stands}`}>{each.words}</span>
                            ))}
                            {missed ? <span className='model-stat-detail model-vix-miss'>{missed}</span> : null}
                            <span className='model-stat-scored'>{SCORED_LINE}</span>
                        </div>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>Live version</span>
                            <span className='model-stat-value'>{live.value}</span>
                            {live.detail ? <span className='model-stat-detail'>{live.detail}</span> : null}
                            {trained ? <span className='model-stat-detail'>{`Trained on ${trained}`}</span> : null}
                        </div>
                    </div>
                    <div className='model-stat'>
                        <div className='model-stat-head'>
                            <InfoNote note={CALLS_NOTE} className='model-stat-label model-noted'>Calls</InfoNote>
                            <span className='model-stat-value'>
                                {loading ? <PendingBar width='8rem' /> : (counted ? `${of}${nightsWords(counts.days)}` : '–')}
                            </span>
                        </div>
                    </div>
                </div>
                <div className='model-summary-boxes'>
                    <FigureBoxes
                        figures={[
                            {
                                key: 'score',
                                label: scoreName,
                                short: label,
                                note: note,
                                value: figure,
                                tone: { better: 'good', worse: 'bad' }[stands],
                            },
                            {
                                key: 'live',
                                label: 'Live version',
                                note: '',
                                value: live.value,
                            },
                            {
                                key: 'calls',
                                label: 'Calls',
                                note: CALLS_NOTE,
                                value: loading ? <PendingBar width='3.5rem' /> : (counted ? `${of}${nightsWords(counts.days)}` : '–'),
                                ...(counted ? { shortValue: `${of}${counts.days.toLocaleString('en-US')}` } : {}),
                                tone: 'total',
                            },
                        ]}
                    />
                    <div className='model-summary-details'>
                        {lines.map((each) => (
                            <p key={each.key} className={`model-score-line model-gap-${each.stands}`}>
                                {scored ? `${scoreName}: ` : null}
                                {each.words}
                            </p>
                        ))}
                        {missed ? <p className='model-score-line model-vix-miss'>{missed}</p> : null}
                        <p className='model-score-scored'>{SCORED_LINE}</p>
                        {live.detail ? <PhoneLine name='Live version' value={live.detail} /> : null}
                        {trained ? <PhoneLine name='Trained on' value={trained} /> : null}
                    </div>
                </div>
            </section>
        );
    }

    //
    // a VIX moves model's page (#398) -- see the top of this file -- laid out as a Chip
    // equipment moves model's. First its description, its hold picker, neither hold
    // grayed out, and the picked hold's line, and tonight's call, for a signed-in
    // reader, where /model's "See tonight's call ›" lands -- see calls-table.jsx. Then
    // its cards, its track record, and its test on past years, all of the hold picked.
    // Last, when its newest call was made and each hold is scored, how it's graded, and
    // its foot. It has one score, so no score picker, and no bell -- see parts.jsx's
    // AlarmBell. `task` stands in for a task the listing doesn't name, so its words are
    // still its own.
    //
    // Nothing over tonight's call waits on a report, so the card is where it will stay
    // as soon as the page is drawn -- see chipPage
    //
    vixPage(model, listed) {
        const { onHold } = this.props;
        const { calls, listing, reader, summary, track } = this.state;
        const task = listed || { id: model.task };
        const { holds, hold } = this.holds(model, task);
        const today = newYorkToday();

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, listing)} />
                        <CategoryPill category={categoryOf(model, listing)} />
                    </div>
                    <span className='model-lede'>{model.description}</span>
                </div>
                <div className='model-controls'>
                    <HoldPicker hold={hold} onHold={onHold} holds={holds} note={holdNote(task)} />
                </div>
                <p className='model-hold-line'>{holdLine(task, hold)}</p>
                {/* a retired model makes no calls, and its row has no link to one -- see model-row.jsx */}
                {model.retired ? null : <VixCall name={model.name} reader={reader} calls={calls} holds={holds} few={isFormula(model)} />}
                {this.vixSummary(model, task, hold, today)}
                {this.report(track, 'track record', TRACK_CARD, () => <VixTrack rows={track} model={model} hold={hold} today={today} />)}
                {this.report(summary, 'summary', PAST_CARD, () => <VixPast check={summary.check} model={model} hold={hold} />)}
                <VixWhen calls={calls} today={today} retired={model.retired} holds={holds} />
                <HowItWorks paragraphs={vixGraded(model)} title={GRADED_TITLE} />
                <div className='model-zips-foot'>
                    <p>{REFINER_FOOT}</p>
                </div>
            </>
        );
    }

    body() {
        const { name, scores, onScore, onHold } = this.props;
        const { listing, history, track } = this.state;

        //
        // while the listing is on its way, the page's own shape (#274): the
        // model's name, which the address holds, the score picker's name over
        // bars, as which scores it offers is its task's (#279), and bars where
        // its figures and its line will be -- see pending.jsx. A model that
        // predicts less than its task does is known by its name, so its own score
        // and its weekly attempts are named from the start (#361)
        //
        if (listing === undefined) {
            return (
                <>
                    <p className='visually-hidden' role='status'>Loading the model&hellip;</p>
                    <div className='model-intro'>
                        <div className='model-heading'>
                            <h4>{name}</h4>
                            <PendingBar width='5.5rem' />
                        </div>
                        <span className='model-lede' aria-hidden='true'>
                            <PendingLines widths={['36rem', '22rem']} delay={STAGGER} />
                        </span>
                    </div>
                    <div className='model-controls'>
                        <PendingPicker />
                    </div>
                    <PendingSummary score={chosenScore(scores, null, { name: name })} />
                    <PendingChart {...(isWeekly({ name: name }) ? WEEKLY_ATTEMPTS_CARD : ATTEMPTS_CARD)} />
                    <PendingChart {...TRACK_CARD} />
                </>
            );
        }

        if (listing === null) {
            return <p className='model-status model-status-empty'>No models to show yet.</p>;
        }

        const model = this.model();

        if (!model) {
            return (
                <div className='model-missing' role='status'>
                    <h4>Model not found</h4>
                    <p className='model-status'>{`There is no model named “${name}”.`}</p>
                </div>
            );
        }

        const task = listing.tasks.find((each) => each.id === model.task);

        if (inMonths(model)) {
            return this.monthPage(model, task);
        }

        if (inWeeks(model)) {
            return this.weekPage(model, task);
        }

        if (inPairs(model)) {
            return this.pairsPage(model, task);
        }

        if (inRefiners(model)) {
            return this.refinerPage(model, task);
        }

        if (inChips(model)) {
            return this.chipPage(model, task);
        }

        if (inVix(model)) {
            return this.vixPage(model, task);
        }

        const holds = this.holds(model, task);

        //
        // the score picked for the task, shown as loss on Combined where it is
        // one of the top 10's, which Combined has none of, and kept for another
        // hold (#300). A stock model says what its hold is under the pickers,
        // and shows its scores on each under the cards. A model that predicts
        // one hold offers none and says nothing of it, and has a score of its own
        // (#361) -- see scores.js's chosenScore. A pairs model trades no options
        // and is no stock either (#365): its page is pairsPage, so it is never
        // here, and if it were it would have no card of when results come in
        //
        const score = scoreOnHold(chosenScore(scores, task || { id: model.task }, model), holds.hold);
        const only = oneHold(model);
        const stock = !tradesOptions(task) && !inPairs(model) && !only;

        //
        // a model the listing gives holds: its scores on each (#300), an options
        // model's too (#315), and last, for a stock model, when each one's
        // results come in -- but for 5-minute moves, whose three all come in
        // together (#361)
        //
        const listed = listedHolds(model).length > 0 && !only;
        const weekly = isWeekly(model);
        const attempts = weekly ? 'weekly attempts' : 'nightly attempts';

        return (
            <>
                <div className='model-intro'>
                    <div className='model-heading'>
                        <h4>{model.name}</h4>
                        <StatusPill model={model} />
                        <TypePill name={modelTypeName(model, this.state.listing)} />
                        <CategoryPill category={categoryOf(model, this.state.listing)} />
                        <AlarmBell model={model} held={this.state.held} />
                    </div>
                    <span className='model-lede'>{ledeOf(task, model)}</span>
                </div>
                <div className='model-controls'>
                    <ScorePicker
                        score={score}
                        onScore={(key) => onScore(scoreKeeper(model), key)}
                        offered={scoresBy(model, task)}
                        disabled={heldOut(task, holds.hold)}
                    />
                    {only
                        ? null
                        : <HoldPicker hold={holds.hold} onHold={onHold} holds={holds.holds} disabled={holds.empty} note={holdNote(task, holds.empty.length > 0)} />}
                </div>
                {stock ? <p className='model-hold-line'>{holdLine(task, holds.hold)}</p> : null}
                {this.summary(model, task, score, holds.hold)}
                {listed ? <HoldsTable model={model} task={task} score={score} hold={holds.hold} rows={track} /> : null}
                {this.report(history, attempts, weekly ? WEEKLY_ATTEMPTS_CARD : ATTEMPTS_CARD, () => (history.length
                    ? <AttemptsChart rows={history} score={score} held={this.held(model, task)} weekly={weekly} />
                    : <p className='model-status model-status-empty'>{`No ${attempts} yet.`}</p>))}
                {this.report(track, 'track record', TRACK_CARD, () => this.trackRecord(model, task, score, holds))}
                {this.ratesCards(model, task, score, holds)}
                {this.againstStart(model, task, score)}
                {stock && listed && !inMinutes(model) ? <WhenCard rows={whenRows(task, model, track, newYorkToday())} /> : null}
            </>
        );
    }

    render() {
        return (
            <ErrorBoundary FallbackComponent={ErrorFallback}>
                <div className='container model-layout model-page'>
                    <Link className='model-back' to='/model'>&lsaquo; All models</Link>
                    {this.body()}
                </div>
            </ErrorBoundary>
        );
    }
}

//
// the name is read from the address here, since react-router's hooks cannot
// be called from a class, as graph.jsx does it. Keyed by the name, so moving
// from one model's page to another's starts the page over rather than leaving
// the first one's charts up under the second one's name
//
export default function ModelPageRoute(props) {
    const { model } = useParams();

    return <ModelPage key={model} {...props} name={model} />;
}

export { ModelPage };
