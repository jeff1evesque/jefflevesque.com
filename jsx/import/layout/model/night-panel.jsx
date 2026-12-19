/**
 * night-panel.jsx: the night picked on a model's attempts' charts, in a panel
 * under them (#318) -- see attempts-chart.jsx, which picks it: the newest night
 * first, then the one pointed at, tapped or tabbed to. A panel rather than a
 * longer popup, since its strip of days and its lists don't fit in one, and a
 * panel is there for the keyboard and on a phone. Of the night, it says:
 *
 *     its name and kind     the morning its test ran and the kind of attempt it
 *                           was, 'Tue Oct 27 · nightly update', or from format 12
 *                           a home-values model's 'monthly retrain' (#350), and
 *                           the market day it was tested after
 *     three boxes           the new version's score, the version in charge's and
 *                           the simple guess's, on the score picked, and under
 *                           the version in charge's, the morning it took over
 *                           (#334): the one at the top of the page may be a later
 *                           version
 *     what came of it       took over or kept back, and how far the new version
 *                           beat or missed the simple guess and the version in
 *                           charge on loss, which decides. Worked out from the
 *                           night rather than said by the rule of its day, as
 *                           older nights were decided by older rules
 *     where it started      the version that took over before it, for a nightly
 *                           update, or from scratch, as a weekly or a monthly
 *                           retrain starts (#350), with a note on what that
 *                           means (#336)
 *     how long it took      the whole time and its parts, from format 6 its
 *                           fine-tuning among them (#324)
 *     which days it used    its days as a strip, a row for each month, a box for
 *                           each day in the look of its kind -- trained on,
 *                           validation, test, skipped, results not in yet, or not
 *                           picked this night, by the names training, validation
 *                           and test go by (#334) -- each day fine-tuning trained
 *                           on marked by a corner of its box (#334), and a key of
 *                           the kinds drawn, validation and fine-tuning each with
 *                           a note on what it is (#324, #334). The same in words
 *                           is for a screen reader alone (#334): on the screen it
 *                           said the strip over again. More than a year of days,
 *                           each kind one unbroken run, has a row for each year
 *                           and a box for each month (#361) -- see daysByMonth.
 *                           Its title folds it away, as a card's does (#363)
 *
 * For a model that makes one attempt a week, `weekly` (#361), what came of it is
 * said on the score picked, and one line, 'Built from scratch in 2.1 s.', stands
 * in place of where it started and how long it took.
 *
 * A home-values model's page has neither the charts nor the panel (#350): its
 * attempts are monthly retrains, one on the first nightly run after each housing
 * market month counts, and AttemptsByMonth draws them in their place -- a table
 * of them, newest first, and under it the months the one picked used.
 *
 * Nor has a Refiner moves model's (#376): each of its attempts is built from
 * scratch on the first night of a month and goes live at once, and
 * RefinerAttempts draws them in their place -- a button for each month, and
 * under them the one picked: when it ran, how long it took, its loss on its
 * validation days beside its no-floods copy's, and the days it used, as a strip
 * by the month for the live version, whose days the listing gives.
 *
 * Note: which earlier days a night trained on, and which it stopped on, skipped,
 *       had no results for yet or didn't pick, are the trainer's to list. Until
 *       a history lists the days a night trained on, the strip is its test days
 *       alone, and the earlier days a count.
 */

import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import InfoNote from '../../general/info-note.jsx';
import { marketHoliday } from '../../general/market-calendar.js';
import { FoldTitle, useFolds } from './parts.jsx';
import {
    FINE_TUNE_OLDER,
    FINE_TUNE_SLACK,
    HELD_OUT,
    HOME_VALUES,
    formatDuration,
    formatGap,
    formatScore,
    formatStarted,
    liveNight,
    monthsAfter,
    nightName,
    scoreIn,
    shortDay,
    shortMonth,
    standing,
    yearDay,
} from './scores.js';

/**
 * what kind of attempt a night was, as its panel and its popups name it: a
 * model's first version, which had no version in charge to beat, a weekly full
 * retrain, a home-values model's monthly retrain (#350), or a nightly update.
 */
export function kindWords(point) {
    if (point.first) {
        return 'first version';
    }

    if (point.kind === 'weekly') {
        return 'weekly full retrain';
    }

    return point.kind === 'monthly' ? 'monthly retrain' : 'nightly update';
}

//
// how the new version stood against one it was tested beside, on `score`: the
// verb, and what it beat, lost to or tied, by how much
//
function against(gap, name, score) {
    const stands = standing(gap, score);

    if (stands === 'level') {
        return { verb: 'tied', said: name };
    }

    return { verb: stands === 'better' ? 'beat' : 'lost to', said: `${name} by ${formatGap(gap, score)}` };
}

//
// the scores a model with one attempt a week has (#361), as its result names
// them: 'On the size of the move it beat the simple guess by 0.003', and an
// option pairs model's that learns (#365): 'On top 10 right it beat the simple
// guess by 2.3'
//
const SCORE_SAID = {
    loss: 'loss',
    move_pinball: 'the size of the move',
    top10_right: 'top 10 right',
    top10_gain: 'top 10 gain',
    top10_wins: 'top 10 wins',
};

/**
 * how far a night's new version beat or missed the simple guess and the version
 * in charge, on loss, whichever score is picked, as loss decides: 'On loss it
 * beat the simple guess by 0.046 and the version in charge by 0.001.', or 'On
 * loss it lost to the simple guess by 0.013 and beat the version in charge by
 * 0.014.' A first version has no version in charge to stand against. Nothing
 * where the night has neither gap.
 *
 * On the score picked, `picked`, for a model with one attempt a week (#361): 'On
 * the size of the move it beat the simple guess by 0.003 and tied the version in
 * charge.' The size of the move is all it predicts, and a new version beats the
 * simple guess by as much on it as on loss, so either score says what decided.
 */
export function resultWords(point, picked = null) {
    const score = picked || 'loss';
    const { guess, charge } = picked ? { guess: point.baselineGap, charge: point.gap } : point.lossGaps;
    const parts = [
        guess === null ? null : against(guess, 'the simple guess', score),
        point.first || charge === null ? null : against(charge, 'the version in charge', score),
    ].filter(Boolean);

    if (!parts.length) {
        return '';
    }

    const said = parts.map((part, at) => (at && part.verb === parts[at - 1].verb ? part.said : `${part.verb} ${part.said}`));

    return `On ${SCORE_SAID[score]} it ${said.join(' and ')}.`;
}

//
// how a night's new version started: 'scratch' for a weekly full retrain, a
// monthly retrain (#350) and a first version, 'update' for a nightly update
// from the version before it, and null for a nightly update with no version
// before it
//
function startOf(point) {
    if (point.first || point.kind === 'weekly' || point.kind === 'monthly') {
        return 'scratch';
    }

    return point.from ? 'update' : null;
}

/**
 * where a night's new version started: from the version that took over before
 * it, for a nightly update -- 'Started from the version that took over Sat Oct
 * 24.' -- or from scratch, for a weekly full retrain, a monthly retrain (#350)
 * and a first version. Nothing for a nightly update with no version before it.
 */
export function startedFrom(point) {
    const start = startOf(point);

    if (start === 'scratch') {
        return 'Built from scratch.';
    }

    return start ? `Started from the version that took over ${nightName(point.from)}.` : '';
}

//
// the note on a weekly full retrain, a monthly retrain (#350) and a first
// version (#336), which started with new weights
//
export const SCRATCH_NOTE = 'Instead of building on an earlier version, it started with new weights.';

/**
 * what where a night's new version started means (#336), as the note after the
 * line that says it. A weekly full retrain, a monthly retrain (#350) and a first
 * version started with new weights. A nightly update began with the weights of
 * the version that took over on `from`, named by its morning again: the note
 * opens over the line that names it on a phone, and its 'that version' named
 * nothing there. Where that version went live fine-tuned, the update began with
 * its weights from before the fine-tune -- the trainer starts each update from
 * the version as it was tested, since a fine-tune learns days the next night is
 * tested on -- and the note says so only then: an 'if' left the reader to work
 * out whether it had. No count of days: the strip under the line shows them, and
 * a count goes stale when the trainer changes it. Nothing where there is no line.
 */
export function startedNote(point) {
    const start = startOf(point);

    if (start === 'scratch') {
        return SCRATCH_NOTE;
    }

    if (!start) {
        return '';
    }

    const tuned = point.fromTuned ? ', from before its fine-tune' : '';

    return `It began with the weights of the version that took over ${nightName(point.from)}${tuned}, and kept training them.`;
}

/**
 * which version was in charge on a night, by the morning it took over, as the
 * version in charge's box says it under its score (#334): 'took over Fri Oct 30'.
 * The page's Live version card names the version in charge now, and on an older
 * night, or the night a new version took over, the one in charge was an earlier
 * one, so the box said a score with no version to it. A bare date read as the
 * market day the line over the boxes names, 'Tested after the market closed on Fri
 * Oct 30.' Nothing on a model's first night, which had none, nor where the night
 * doesn't say.
 */
export function chargeWords(point) {
    return !point.first && point.charge ? `took over ${nightName(point.charge)}` : '';
}

/**
 * how long a night's attempt took, in all and in its parts, and when it started:
 * '54 min 10 s in all: 41 min 36 s training, 1 min 37 s scoring the test days,
 * then 10 min 58 s fine-tuning. Started Wed Oct 28, 4:43 AM ET.' -- the
 * fine-tuning by the name the Live version card gives its check (#324), and the
 * start with its day (#327), where the panel's title and the line under it name
 * two. A night from before the trainer kept times says so.
 */
export function tookWords(point) {
    if (point.took === null) {
        return 'No times: they are kept from Oct 15, 2026 on.';
    }

    const started = formatStarted(point.started);
    const parts = point.again === null
        ? `${formatDuration(point.took)} in all: ${formatDuration(point.training)} training, then ${formatDuration(point.scoring)} scoring the test days.`
        : `${formatDuration(point.took)} in all: ${formatDuration(point.training)} training, ${formatDuration(point.scoring)} scoring the test days, then ${formatDuration(point.again)} fine-tuning.`;

    return started ? `${parts} Started ${started}.` : parts;
}

/**
 * how a new version of a model with one attempt a week was made (#361): 'Built
 * from scratch in 2.1 s.', as each of them is, or 'Built from scratch.' where the
 * night has no times. One line, with no note, in place of the two another model's
 * night has: where it started, and how long it took.
 */
export function builtWords(point) {
    const took = formatDuration(point.took);

    return took ? `Built from scratch in ${took}.` : 'Built from scratch.';
}

//
// a day's month, as its short day names it: 'Oct'
//
function monthOf(day) {
    return shortDay(day).split(' ')[0];
}

//
// a day's date, without its month: '20'
//
function dateOf(day) {
    return Number(day.slice(8));
}

/**
 * days in words, oldest first, the month said once for each month they fall in:
 * 'Oct 20, 21 and 22', and across months 'Oct 7 and 22, and Nov 4'.
 */
export function dayList(days) {
    const months = [];

    days.forEach((day) => {
        const last = months[months.length - 1];

        if (last && last.month === monthOf(day)) {
            last.dates.push(dateOf(day));
        } else {
            months.push({ month: monthOf(day), dates: [dateOf(day)] });
        }
    });

    const said = (dates) => (dates.length === 1 ? String(dates[0]) : `${dates.slice(0, -1).join(', ')} and ${dates[dates.length - 1]}`);

    return months.map((each) => `${each.month} ${said(each.dates)}`).join(', and ');
}

//
// how many days there are, in words: '400 days', '4,612 days', or '1 day'
//
function dayCount(count) {
    return `${count.toLocaleString('en-US')} ${count === 1 ? 'day' : 'days'}`;
}

/**
 * a kind's days over more than a year in words (#361), for a screen reader: the
 * first and the last, with their years, and how many, 'Dec 5, 2024 to Jul 14,
 * 2026, 400 days', or 'Dec 11, 2026, 1 day'. dayList would read out 400 dates.
 * How many is `count` where it is given (#376): a monthly version's days trained
 * on are drawn from the market's calendar, but counted by the listing.
 */
export function dayRange(days, count = days.length) {
    const first = yearDay(days[0]);

    return `${days.length === 1 ? first : `${first} to ${yearDay(days[days.length - 1])}`}, ${dayCount(count)}`;
}

/**
 * the days left out between one kind and the next, and why (#361), as the line
 * under the key says it: 'Left out: Aug 17 and Jan 11, since each one’s result
 * comes from the first day of the next group.'
 */
export function leftOutWords(days) {
    const names = days.map(shortDay);

    return names.length === 1
        ? `Left out: ${names[0]}, since its result comes from the first day of the next group.`
        : `Left out: ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}, since each one’s result comes from the first day of the next group.`;
}

//
// each kind of day the full strip marks (#318), in the order its key and its
// lists give them: where a night's history lists them, `listed`, its class, its
// name in the key, in the lists and in a day's title. The first three go by the
// names training, validation and test go by, as the Live version card's
// 'Trained on' does (#334): 'Studied' and 'Used to decide when to stop' were
// words of the strip's own. The validation days carry a note on how they decide
// when training stops (#324), after their name in the key (#334), where the lists
// are now for a screen reader alone
//
const KINDS = [
    { key: 'studied', listed: 'studied', look: 'model-day-studied', name: 'Trained on', list: 'Trained on', title: 'trained on' },
    {
        key: 'stopping',
        listed: 'stopping',
        look: 'model-day-stopping',
        name: 'Validation, never trained on',
        list: 'Validation',
        title: 'validation, never trained on',
        note: 'The model never trains on these days. After each epoch it’s scored on them, and training stops once that score stops getting better. It keeps the epoch that scored best.',
    },
    { key: 'test', listed: null, look: 'model-day-test', name: 'Test, never trained on', list: 'Test', title: 'test, never trained on' },
    { key: 'skipped', listed: 'skipped', look: 'model-day-skipped', name: 'Skipped, incomplete data', list: 'Skipped', title: 'skipped, incomplete data' },
    { key: 'pending', listed: 'pending', look: 'model-day-pending', name: 'Results not in yet', list: 'Results not in yet', title: 'results not in yet' },
    {
        key: 'unpicked',
        listed: 'unpicked',
        look: 'model-day-unpicked',
        name: 'Not picked this night',
        list: 'Not picked this night',
        title: 'not picked this night',
    },
];

//
// the two kinds a Refiner moves model's live version's strip draws (#376): the
// days it trained on, and its validation days, with their note
//
const [STUDIED, STOPPING] = KINDS;

/**
 * the days fine-tuning trained on (#334), as the key, the lists and a day's title
 * name them, and the note after their name in the key. A new version that passes
 * its test is trained a little more on its test days and on a few older days it
 * already trained on, so a mark of their own would hide which of the two each day
 * was: they keep their kind's look, and a corner of the box marks them -- see
 * '.model-day-tuned' in '_model.scss'. The note says what fine-tuning is and
 * when the version from before it goes live instead, in the words the panel's
 * boxes use -- the simple guess -- by the trainer's numbers in scores.js.
 */
export const TUNED = {
    key: 'tuned',
    name: 'Fine-tuned on after the test',
    list: 'Fine-tuned on after the test',
    title: 'fine-tuned on after the test',
    note: `Once a new version beats the simple guess on its ${HELD_OUT} test days, it’s trained a little more on those days, plus ${FINE_TUNE_OLDER} `
        + 'older days it already trained on, picked at random. Then it’s scored on the validation days again. If it does more than '
        + `${formatGap(FINE_TUNE_SLACK, 'loss')} worse there than before, the version from before the fine-tune goes live instead.`,
};

//
// the strip of a night's test days alone, until its history lists the rest:
// each day a box with its date in it, after the name of its month where the
// month begins. The lists under it say the same in words, to a screen reader
//
function DayStrip({ days }) {
    return (
        <div className='model-day-strip' aria-hidden='true'>
            {days.map((day, at) => (
                <React.Fragment key={day}>
                    {!at || monthOf(day) !== monthOf(days[at - 1]) ? <span className='model-day-month'>{monthOf(day)}</span> : null}
                    <span className='model-day model-day-test' title={`${shortDay(day)}: test, never trained on`}>
                        {dateOf(day)}
                    </span>
                </React.Fragment>
            ))}
        </div>
    );
}

DayStrip.propTypes = {
    days: PropTypes.arrayOf(PropTypes.string).isRequired,
};

//
// the kind each of a night's days is drawn as, by day: a day listed twice is
// drawn once, as the first kind it is
//
function kindsByDay(drawn) {
    const kindOf = {};

    drawn.forEach((kind) => {
        kind.days.forEach((day) => {
            kindOf[day] = kindOf[day] || kind;
        });
    });

    return kindOf;
}

//
// a list in runs, in its own order: each run the key `keyOf` gives its neighbors
// alike, `key`, and those neighbors, `all`
//
function inRuns(list, keyOf) {
    const runs = [];

    list.forEach((each) => {
        const key = keyOf(each);
        const last = runs[runs.length - 1];

        if (last && last.key === key) {
            last.all.push(each);
        } else {
            runs.push({ key: key, all: [each] });
        }
    });

    return runs;
}

//
// the full strip of a night's days (#318): a row for each month, its name before
// its days, oldest first, each day a box in the look of its kind. `drawn` are the
// kinds the night has, each with its days. Each day of `tuned`, the days
// fine-tuning trained on, keeps its kind's look and is marked by a corner of its
// box, and its title says so too (#334)
//
function FullStrip({ drawn, tuned }) {
    const kindOf = kindsByDay(drawn);
    const fineTuned = new Set(tuned);

    return (
        <div className='model-day-strip model-day-rows' aria-hidden='true'>
            {inRuns(Object.keys(kindOf).sort(), monthOf).map((month) => (
                <div key={month.all[0]} className='model-day-row'>
                    <span className='model-day-month'>{month.key}</span>
                    {month.all.map((day) => (
                        <span
                            key={day}
                            className={`model-day ${kindOf[day].look}${fineTuned.has(day) ? ' model-day-tuned' : ''}`}
                            title={`${shortDay(day)}: ${kindOf[day].title}${fineTuned.has(day) ? `; ${TUNED.title}` : ''}`}
                        >
                            {dateOf(day)}
                        </span>
                    ))}
                </div>
            ))}
        </div>
    );
}

FullStrip.propTypes = {
    drawn: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        look: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        days: PropTypes.arrayOf(PropTypes.string).isRequired,
    })).isRequired,
    tuned: PropTypes.arrayOf(PropTypes.string).isRequired,
};

//
// whether the market opened on a day, 'YYYY-MM-DD' (#376): a weekday that is no
// market holiday -- see general/market-calendar.js. Its holidays run from 2026,
// so an earlier year's read as days it opened, as the stock tickers stream's
// schedule reads them. A strip by the month draws a month's box from the first
// and last of its days, so a holiday before 2026 read as one moves no box
//
function marketOpens(day) {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();

    return weekday !== 0 && weekday !== 6 && !marketHoliday(day);
}

//
// the day after a day, each 'YYYY-MM-DD'
//
function nextDay(day) {
    const date = new Date(`${day}T12:00:00Z`);

    date.setUTCDate(date.getUTCDate() + 1);

    return date.toISOString().slice(0, 10);
}

//
// the days the market opened from `from` up to the day before `until`, oldest
// first (#376) -- see marketOpens
//
function marketDays(from, until) {
    const days = [];

    for (let day = from; day < until; day = nextDay(day)) {
        if (marketOpens(day)) {
            days.push(day);
        }
    }

    return days;
}

//
// a night's days by the month (#361), where a box for each would be too many --
// tables-gnn-prices' 500 ran to 25 rows, their months named again and again with
// no year -- or null where the strip keeps a box for each day. `years` are its
// rows, each a year and its boxes, one for each kind a month has; `kinds` the
// kinds drawn, each with its days; and `leftOut` the days left out between two
// kinds, which get no box.
//
// Only where the days cover more than a year and each kind is one unbroken run of
// them, so a box has one look for all its days. Most nights train on days picked
// at random, which mixes the kinds within a month. Nor where days were skipped or
// fine-tuned on, which a month's box could not say. A day left out between two
// kinds breaks neither's run.
//
// A box says the month alone, 'Feb', where its kind has every day listed of that
// month, and otherwise its days, 'Aug 3–14', or 'Jan 15' for one. The first and
// last months always say theirs, as the days listed can start or stop partway
// through them
//
function daysByMonth(drawn, tuned) {
    const kindOf = kindsByDay(drawn);
    const days = Object.keys(kindOf).sort();
    const first = days[0];
    const last = days[days.length - 1];
    const kinds = inRuns(days, (day) => kindOf[day])
        .map((run) => ({ ...run.key, days: run.all }))
        .filter((kind) => kind.key !== 'unpicked');
    const overYear = last > `${Number(first.slice(0, 4)) + 1}${first.slice(4)}`;
    const unbroken = new Set(kinds.map((kind) => kind.key)).size === kinds.length;

    if (!overYear || !unbroken || tuned.length || kinds.some((kind) => kind.key === 'skipped')) {
        return null;
    }

    const monthIn = (day) => day.slice(0, 7);
    const boxOf = (kind, month) => {
        const from = month.all[0];
        const to = month.all[month.all.length - 1];
        const listed = days.filter((day) => monthIn(day) === month.key).length;
        const whole = month.all.length === listed && month.key !== monthIn(first) && month.key !== monthIn(last);
        const said = from === to ? shortDay(from) : `${shortDay(from)}–${dateOf(to)}`;

        return { from: from, look: kind.look, title: kind.title, name: whole ? monthOf(from) : said };
    };
    const boxes = kinds.flatMap((kind) => inRuns(kind.days, monthIn).map((month) => boxOf(kind, month)));

    return {
        years: inRuns(boxes, (box) => box.from.slice(0, 4)).map((year) => ({ year: year.key, boxes: year.all })),
        kinds: kinds,
        leftOut: days.filter((day) => kindOf[day].key === 'unpicked'),
    };
}

//
// the strip of a night's days by the month (#361) -- see daysByMonth: a row for
// each year, the year before its months, each month a box in the look of its
// kind, as wide as its words
//
function MonthStrip({ years }) {
    return (
        <div className='model-day-strip model-day-rows model-day-years' aria-hidden='true'>
            {years.map(({ year, boxes }) => (
                <div key={year} className='model-day-row'>
                    <span className='model-day-month model-day-year'>{year}</span>
                    {boxes.map((box) => (
                        <span key={box.from} className={`model-day model-day-span ${box.look}`} title={`${box.name}: ${box.title}`}>
                            {box.name}
                        </span>
                    ))}
                </div>
            ))}
        </div>
    );
}

MonthStrip.propTypes = {
    years: PropTypes.arrayOf(PropTypes.shape({
        year: PropTypes.string.isRequired,
        boxes: PropTypes.arrayOf(PropTypes.shape({
            from: PropTypes.string.isRequired,
            look: PropTypes.string.isRequired,
            title: PropTypes.string.isRequired,
            name: PropTypes.string.isRequired,
        })).isRequired,
    })).isRequired,
};

/**
 * the kinds of day a night's history lists (#318), each with its days, oldest
 * first, in KINDS' order -- its test days among them -- and only those it has
 * days of. None until the history lists the days the night trained on, as a
 * history from before format 8 doesn't.
 */
export function daysDrawn(test, days) {
    if (!days || !days.studied || !days.studied.length) {
        return null;
    }

    return KINDS
        .map((kind) => ({ ...kind, days: (kind.listed ? days[kind.listed] || [] : test).slice().sort() }))
        .filter((kind) => kind.days.length);
}

/**
 * the days fine-tuning trained on (#334), oldest first, as a night's history
 * lists them: its test days and a few older days it trained on. None for a
 * night that wasn't fine-tuned, or whose history doesn't say.
 */
export function tunedDays(days) {
    return days && Array.isArray(days.tuned) ? days.tuned.slice().sort() : [];
}

//
// a kind's name in the key, after a swatch of its look, and after the name, the
// kind's note where it has one (#334). The swatch alone is hidden from a screen
// reader: the key holds the notes' icons now, which a reader must be able to
// reach, where it had been hidden whole while the lists held the one note
//
function KeyItem({ look, name, note = '' }) {
    return (
        <li>
            <span className={`model-day-swatch ${look}`} aria-hidden='true' />
            {note ? <InfoNote note={note} className='model-noted'>{name}</InfoNote> : name}
        </li>
    );
}

KeyItem.propTypes = {
    look: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    note: PropTypes.string,
};

//
// a kind's name in the key of a strip by the month (#361), with how many days it
// has, which its boxes don't show: 'Trained on, 400 days' -- or its `count`
// where it has one (#376), 'Trained on, 4,612 days', as dayRange's. The days
// whose results aren't in yet have no count, as their box says which they are
//
function countedName({ key, name, days, count = days.length }) {
    return key === 'pending' ? name : `${name}, ${dayCount(count)}`;
}

/**
 * which days a night used (#318). Where its history lists them, every day it
 * trained on, validated on, was tested on, skipped, had no result for yet or
 * didn't pick, as a strip, and a key of the kinds drawn, the days fine-tuning
 * trained on marked in the strip and keyed last (#334). A line of each in words
 * is for a screen reader alone (#334), as the strip and its key had said it all
 * over again on the screen.
 *
 * Where the strip goes by the month (#361) -- see daysByMonth -- its key says how
 * many days each kind has, a line under the key which days were left out between
 * the kinds and why, and the words for a screen reader each kind's first and last
 * day.
 *
 * Until the history lists them, its test days, as a strip, and how many earlier
 * days it trained on or validated on, 'Training and validation: 10 earlier days',
 * a count no strip shows. The test days' line in words is for a screen reader
 * alone, as the full strip's lines are. Nothing for a night that says none of it.
 *
 * Its title folds it away (#363), open until the reader does, and kept between
 * visits as the cards' folds are -- see useFolds. A strip by the month is kept
 * apart from one by the day, so folding it leaves the other models' open.
 */
function DaysUsed({ test, studied, days = null }) {
    const [folds, toggle] = useFolds('model-page');
    const drawn = daysDrawn(test, days);
    const tuned = tunedDays(days);

    if (!drawn && !test.length && studied === null) {
        return null;
    }

    const months = drawn ? daysByMonth(drawn, tuned) : null;
    const fold = months ? 'days_by_month' : 'days';
    const folded = Boolean(folds[fold]);
    const title = (
        <FoldTitle
            className='model-night-days-title'
            title='Which days it used'
            folded={folded}
            onFold={() => toggle(fold)}
        />
    );

    if (folded) {
        return <div className='model-night-days'>{title}</div>;
    }

    if (drawn) {
        const kinds = months ? months.kinds : drawn;

        return (
            <div className='model-night-days'>
                {title}
                {months ? <MonthStrip years={months.years} /> : <FullStrip drawn={drawn} tuned={tuned} />}
                <ul className='model-day-legend'>
                    {kinds.map((kind) => <KeyItem key={kind.key} look={kind.look} name={months ? countedName(kind) : kind.name} note={kind.note} />)}
                    {tuned.length ? <KeyItem key={TUNED.key} look='model-day-swatch-tuned' name={TUNED.name} note={TUNED.note} /> : null}
                </ul>
                {months && months.leftOut.length ? <p className='model-day-left-out'>{leftOutWords(months.leftOut)}</p> : null}
                <dl className='model-day-lists visually-hidden'>
                    {kinds.concat(tuned.length ? [{ ...TUNED, days: tuned }] : []).map((kind) => (
                        <div key={kind.key}>
                            <dt>{kind.list}</dt>
                            <dd>{months ? dayRange(kind.days) : dayList(kind.days)}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        );
    }

    return (
        <div className='model-night-days'>
            {title}
            {test.length
                ? (
                    <>
                        <DayStrip days={test} />
                        <ul className='model-day-legend'>
                            <KeyItem look='model-day-test' name='Test, never trained on' />
                        </ul>
                    </>
                ) : null}
            <dl className={studied === null ? 'model-day-lists visually-hidden' : 'model-day-lists'}>
                {studied === null
                    ? null
                    : (
                        <div>
                            <dt>Training and validation</dt>
                            <dd>{`${studied} earlier ${studied === 1 ? 'day' : 'days'}`}</dd>
                        </div>
                    )}
                {test.length
                    ? (
                        <div className='visually-hidden'>
                            <dt>Test</dt>
                            <dd>{dayList(test)}</dd>
                        </div>
                    ) : null}
            </dl>
        </div>
    );
}

//
// a night's lists of days by kind, as attempts-chart.jsx's attemptPoints gives
// them (#318), and the days fine-tuning trained on (#334)
//
const LISTED = PropTypes.shape({
    studied: PropTypes.arrayOf(PropTypes.string),
    stopping: PropTypes.arrayOf(PropTypes.string),
    skipped: PropTypes.arrayOf(PropTypes.string),
    pending: PropTypes.arrayOf(PropTypes.string),
    unpicked: PropTypes.arrayOf(PropTypes.string),
    tuned: PropTypes.arrayOf(PropTypes.string),
});

DaysUsed.propTypes = {
    test: PropTypes.arrayOf(PropTypes.string).isRequired,
    studied: PropTypes.number,
    days: LISTED,
};

/**
 * the panel of the night picked: `point` is attempts-chart.jsx's attemptPoints'
 * of it, on `score`, and `marks` the marks its three boxes are named after, as
 * the charts draw them -- { attempt, live, baseline }. `weekly` says the model
 * makes one attempt a week (#361), so its result is on `score`, and one line says
 * how the new version was made -- see builtWords.
 */
export default function NightPanel({ point, score, marks, weekly = false }) {
    const from = startedFrom(point);
    const result = resultWords(point, weekly ? score : null);
    const boxes = [
        { key: 'attempt', name: 'New version', mark: marks.attempt, value: formatScore(point.attempt, score) },
        {
            key: 'live',
            name: 'Version in charge',
            mark: marks.live,
            value: point.first ? 'none yet' : formatScore(point.live, score),
            since: chargeWords(point),
        },
        { key: 'baseline', name: 'Simple guess', mark: marks.baseline, value: formatScore(point.baseline, score) },
    ];

    return (
        <section className='model-night-panel' aria-labelledby='model-night-title'>
            <div className='model-night-head'>
                <h6 id='model-night-title' className='model-night-title'>{`${nightName(point.tested)} · ${kindWords(point)}`}</h6>
                <p className='model-night-sub'>{`Tested after the market closed on ${nightName(point.day)}.`}</p>
            </div>
            <div className='model-night-boxes'>
                {boxes.map((box) => (
                    <div key={box.key} className={`model-night-box model-night-box-${box.key}`}>
                        <span className='model-night-box-name'>
                            {box.mark}
                            {box.name}
                        </span>
                        <span className='model-night-box-value'>{box.value}</span>
                        {box.since ? <span className='model-night-box-since'>{box.since}</span> : null}
                    </div>
                ))}
            </div>
            <p className='model-night-result'>
                <span className={`model-night-pill model-night-pill-${point.went_live ? 'took' : 'kept'}`}>
                    {point.went_live ? 'Took over' : 'Kept back'}
                </span>
                {result ? <><span className='visually-hidden'>.</span>{` ${result}`}</> : null}
            </p>
            {from && !weekly ? (
                <p className='model-night-line model-night-from'>
                    <InfoNote note={startedNote(point)} className='model-noted'>{from}</InfoNote>
                </p>
            ) : null}
            {weekly
                ? <p className='model-night-line'>{builtWords(point)}</p>
                : (
                    <p className='model-night-line'>
                        <span className='model-night-line-name'>How long it took:</span>
                        {` ${tookWords(point)}`}
                    </p>
                )}
            <DaysUsed test={point.test} studied={point.studied} days={point.days} />
        </section>
    );
}

NightPanel.propTypes = {
    point: PropTypes.shape({
        day: PropTypes.string.isRequired,
        tested: PropTypes.string,
        from: PropTypes.string,
        fromTuned: PropTypes.bool,
        charge: PropTypes.string,
        kind: PropTypes.string.isRequired,
        went_live: PropTypes.bool.isRequired,
        first: PropTypes.bool.isRequired,
        attempt: PropTypes.number,
        live: PropTypes.number,
        baseline: PropTypes.number,
        gap: PropTypes.number,
        baselineGap: PropTypes.number,
        lossGaps: PropTypes.shape({
            guess: PropTypes.number,
            charge: PropTypes.number,
        }).isRequired,
        test: PropTypes.arrayOf(PropTypes.string).isRequired,
        studied: PropTypes.number,
        days: LISTED,
        started: PropTypes.string,
        training: PropTypes.number,
        scoring: PropTypes.number,
        again: PropTypes.number,
        took: PropTypes.number,
    }).isRequired,
    score: PropTypes.string.isRequired,
    marks: PropTypes.shape({
        attempt: PropTypes.node.isRequired,
        live: PropTypes.node.isRequired,
        baseline: PropTypes.node.isRequired,
    }).isRequired,
    weekly: PropTypes.bool,
};

//
// a home-values model's attempts card (#350): its title, and the line under
// it, which says what an attempt is, what it's tested on, and how to see which
// months it used
//
export const MONTH_TITLE = 'Attempts by month';

export const MONTH_ABOUT = 'One attempt a month, built from scratch on the first nightly run after a month of home values counts. '
    + 'Each is tested on the newest 3 months whose 1-month change is known. Lower is better. Pick a month to see which months it used.';

//
// the task the card prints its losses for, where the page hands it none: its
// model's own, whose losses print to 4 places -- see scores.js's formatScore
//
const HOME_TASK = { id: HOME_VALUES };

//
// how many months an attempt's strip shows (#350): its housing market month and
// the 12 before it
//
const MONTHS_SHOWN = 13;

//
// each kind of month a monthly retrain's strip marks (#350), in the order its
// key and its lists give them: the history's list of them, `listed`, the look
// the night strip gives its days of the kind, its name in the key and the
// lists, and in a month's title. Its own month, the newest, is in no list: the
// month it predicts from, whose change isn't known yet
//
const MONTH_KINDS = [
    { key: 'studied', listed: 'studied_months', look: 'model-day-studied', name: 'Trained on', title: 'trained on' },
    {
        key: 'stopping',
        listed: 'stopping_months',
        look: 'model-day-stopping',
        name: 'Used to decide when to stop',
        title: 'used to decide when to stop',
    },
    { key: 'test', listed: 'held_out_months', look: 'model-day-test', name: 'Held out, to test it', title: 'held out, to test it' },
    {
        key: 'pending',
        listed: null,
        look: 'model-day-pending',
        name: 'Newest month, its change not known yet',
        title: 'newest month, its change not known yet',
    },
];

//
// why a monthly retrain's new version went live or was kept back, by the
// history's `reason`, but for one kept back behind a simple guess -- see
// whyWords -- and why a Refiner moves model's monthly version went live (#376):
// each does on the first night of its month, with no test to pass first
//
const WHY = {
    ahead_of_baseline: 'Beat both simple guesses.',
    same_for_every_zip: 'Same prediction for every ZIP code, so kept back though it beat both simple guesses.',
    monthly_refit: 'Went live on schedule, as each monthly version does.',
};

//
// the better of the two simple guesses on a monthly retrain's test months, by
// the name the table's columns give it: the one with the lower 1-month loss,
// no change where the two tie, and the one with a loss where the other has
// none. None where neither has one
//
function betterGuess(row) {
    const none = scoreIn(row.no_change, 'loss');
    const carried = scoreIn(row.carried, 'loss');

    if (none === null && carried === null) {
        return '';
    }

    return carried === null || (none !== null && none <= carried) ? 'no change' : 'carried forward';
}

/**
 * why a monthly retrain's new version went live or was kept back (#350), in
 * words, from the history's `reason`: 'Beat both simple guesses.'; 'Worse than
 * no change.' or 'Worse than carried forward.', naming the better guess, the
 * one it didn't beat; or 'Same prediction for every ZIP code, so kept back
 * though it beat both simple guesses.' A Refiner moves model's monthly version
 * (#376): 'Went live on schedule, as each monthly version does.' Nothing for any
 * other reason, nor for a guess it can't name.
 */
export function whyWords(row) {
    if (row.reason === 'behind_baseline') {
        const guess = betterGuess(row);

        return guess ? `Worse than ${guess}.` : '';
    }

    return WHY[row.reason] || '';
}

//
// the morning a monthly retrain ran (#350, #376), as every attempt is named for
// the morning it ran: its `tested`, or the day after its own where it has none,
// as scores.js's liveNight gives it. Nothing for a row with no day
//
function morningOf(row) {
    return row.tested || liveNight(row.day);
}

/**
 * the morning a monthly retrain ran (#350) -- see morningOf -- with its year,
 * since its months run across years: 'Tue Dec 22, 2026'. Nothing for a row with
 * no day.
 */
export function ranOn(row) {
    const morning = morningOf(row);

    return morning ? `${nightName(morning)}, ${morning.slice(0, 4)}` : '';
}

/**
 * the months a monthly retrain used (#350), as its strip draws them: the 13 up
 * to its housing market month, oldest first, each { month, kind } -- its kind
 * of MONTH_KINDS, the first whose list in the history names it, or null for a
 * month no list names. Its own month is the newest, whose change isn't known
 * yet.
 */
export function monthsUsed(row) {
    const named = (kind) => (Array.isArray(row[kind.listed]) ? row[kind.listed] : []);
    const newest = MONTH_KINDS.find((kind) => !kind.listed);

    return Array.from({ length: MONTHS_SHOWN }, (_, at) => {
        const month = monthsAfter(row.month, at - MONTHS_SHOWN + 1);
        const kind = month === row.month ? newest : MONTH_KINDS.find((each) => each.listed && named(each).includes(month));

        return { month: month, kind: kind || null };
    });
}

/**
 * months in words, oldest first, the year said once for each year they fall in
 * (#350), as dayList says days: 'Apr, May and Jun 2026', and across years 'Nov
 * and Dec 2026, and Jan 2027'.
 */
export function monthList(months) {
    const years = [];

    months.forEach((month) => {
        const [name, year] = shortMonth(month).split(' ');
        const last = years[years.length - 1];

        if (last && last.year === year) {
            last.names.push(name);
        } else {
            years.push({ year: year, names: [name] });
        }
    });

    const said = (names) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

    return years.map((each) => `${said(each.names)} ${each.year}`).join(', and ');
}

/**
 * every month a monthly retrain trained on (#350), `studied`, oldest first, as
 * the line under its strip says them, since the strip shows the newest few
 * alone: 'Apr 2016 to Mar 2026: 120 months, the newest 6 shown', where `shown`
 * is how many the strip shows. Where it shows all of them or none, the line
 * says no more than their span and count.
 */
export function trainedSpan(studied, shown) {
    const first = shortMonth(studied[0]);
    const last = shortMonth(studied[studied.length - 1]);
    const span = first === last ? first : `${first} to ${last}`;
    const count = `${studied.length} ${studied.length === 1 ? 'month' : 'months'}`;

    return shown > 0 && shown < studied.length ? `${span}: ${count}, the newest ${shown} shown` : `${span}: ${count}`;
}

//
// a home-values model's monthly retrains as the table lists them (#350), newest
// first: each its key, its row, its housing market month, the morning it ran
// and why it went live or was kept back, and its 1-month loss on its 3 test
// months beside the version in charge's -- 'none yet' while no attempt before
// it has gone live -- and the two simple guesses', printed for `task`. A row
// with no month is left out, as the table goes by month
//
function monthAttempts(rows, task) {
    let wentBefore = false;
    const loss = (scores) => formatScore(scoreIn(scores, 'loss'), 'loss', task);
    const attempts = rows.filter((row) => row.month).map((row) => {
        const attempt = {
            key: row.day,
            row: row,
            month: shortMonth(row.month),
            ran: ranOn(row),
            why: whyWords(row),
            attempt: loss(row.attempt),
            live: scoreIn(row.live, 'loss') === null && !wentBefore ? 'none yet' : loss(row.live),
            none: loss(row.no_change),
            carried: loss(row.carried),
        };

        wentBefore = wentBefore || row.went_live;

        return attempt;
    });

    return attempts.reverse();
}

//
// which months the attempt picked used (#350): its housing market month's
// values, the morning it ran and what came of it, then the 13 months up to its
// month as a strip, each a box with its month over its year in the look of its
// kind, the night strip's looks, and a key of the kinds drawn. Under them, every
// month it trained on, which the strip shows only the newest of; the other
// kinds in words are for a screen reader alone, as the strip says them on the
// screen (#334)
//
function MonthsUsed({ row, ran }) {
    const months = monthsUsed(row);
    const drawn = MONTH_KINDS.filter((kind) => months.some((each) => each.kind === kind));
    const studied = Array.isArray(row.studied_months) ? row.studied_months.slice().sort() : [];
    const shown = months.filter((each) => each.kind && each.kind.key === 'studied').length;

    return (
        <div className='model-month-used'>
            <h6 className='model-month-used-title'>Which months it used</h6>
            <p className='model-month-used-sub'>{`${shortMonth(row.month)}’s values · ran ${ran} · ${row.went_live ? 'went live' : 'kept back'}`}</p>
            <div className='model-day-strip' aria-hidden='true'>
                {months.map((each) => {
                    const [name, year] = shortMonth(each.month).split(' ');

                    return (
                        <span
                            key={each.month}
                            className={`model-day model-month-cell${each.kind ? ` ${each.kind.look}` : ''}`}
                            title={each.kind ? `${shortMonth(each.month)}: ${each.kind.title}` : shortMonth(each.month)}
                        >
                            <span>{name}</span>
                            <span className='model-month-year'>{year}</span>
                        </span>
                    );
                })}
            </div>
            <ul className='model-day-legend'>
                {drawn.map((kind) => <KeyItem key={kind.key} look={kind.look} name={kind.name} />)}
            </ul>
            <dl className={studied.length ? 'model-day-lists' : 'model-day-lists visually-hidden'}>
                {studied.length
                    ? (
                        <div>
                            <dt>Trained on</dt>
                            <dd>{trainedSpan(studied, shown)}</dd>
                        </div>
                    ) : null}
                {drawn.filter((kind) => kind.key !== 'studied').map((kind) => (
                    <div key={kind.key} className='visually-hidden'>
                        <dt>{kind.name}</dt>
                        <dd>{monthList(months.filter((each) => each.kind === kind).map((each) => each.month))}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

MonthsUsed.propTypes = {
    row: PropTypes.shape({
        month: PropTypes.string.isRequired,
        went_live: PropTypes.bool.isRequired,
        studied_months: PropTypes.arrayOf(PropTypes.string),
    }).isRequired,
    ran: PropTypes.string.isRequired,
};

/**
 * a home-values model's attempts, by month (#350), in place of the attempts'
 * charts and their night panel, from its history, `rows`, oldest first: one
 * monthly retrain each, built from scratch on the first nightly run after a
 * housing market month counts, and tested on the newest 3 months whose 1-month
 * change is known.
 *
 * A table of them, newest first: each its housing market month, the morning it
 * ran, whether it went live and why, and its 1-month loss on its test months
 * beside the version in charge's -- 'none yet' for the first -- and the two
 * simple guesses', no change and last month's change carried forward, each to
 * 4 places as every loss of `task` prints. Its month is a button that picks it,
 * the newest at first, and under the table, the months the one picked used --
 * see MonthsUsed. Its title folds it, as the attempts' card does, by the same
 * name: a page has one or the other.
 */
export function AttemptsByMonth({ rows, task = null }) {
    const [folds, toggle] = useFolds('model-page');
    const [picked, setPicked] = useState(null);
    const attempts = monthAttempts(rows, task || HOME_TASK);
    const shown = attempts.find((each) => each.key === picked) || attempts[0];
    const title = (
        <FoldTitle
            as='h5'
            id='model-month-attempts-title'
            title={MONTH_TITLE}
            folded={Boolean(folds.attempts)}
            onFold={() => toggle('attempts')}
        />
    );

    if (folds.attempts) {
        return (
            <section className='model-card model-month-attempts' aria-labelledby='model-month-attempts-title'>
                <div className='model-card-head'>{title}</div>
            </section>
        );
    }

    return (
        <section className='model-card model-month-attempts' aria-labelledby='model-month-attempts-title'>
            <div className='model-card-head'>
                <div className='model-attempts-top'>
                    {title}
                    {shown ? <p className='model-attempts-newest'>{`Newest attempt: ${attempts[0].ran}`}</p> : null}
                </div>
                <p className='model-card-sub'>{MONTH_ABOUT}</p>
            </div>
            {shown
                ? (
                    <>
                        <div className='model-month-table'>
                            <table aria-label='Each month’s attempt: its loss on the held-out months, 1-month hold'>
                                <thead>
                                    <tr>
                                        <th scope='col'>Housing market month</th>
                                        <th scope='col'>Ran on</th>
                                        <th scope='col'>Result</th>
                                        <th scope='col' className='model-month-why'>Why</th>
                                        <th scope='col' className='model-month-num'>New version</th>
                                        <th scope='col' className='model-month-num'>Version in charge</th>
                                        <th scope='col' className='model-month-num'>No change</th>
                                        <th scope='col' className='model-month-num'>Carried forward</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attempts.map((each) => (
                                        <tr key={each.key} className={each === shown ? 'model-month-picked' : null}>
                                            <th scope='row'>
                                                <button
                                                    type='button'
                                                    className='model-month-pick'
                                                    aria-pressed={each === shown}
                                                    onClick={() => setPicked(each.key)}
                                                >
                                                    {each.month}
                                                </button>
                                            </th>
                                            <td>{each.ran}</td>
                                            <td>
                                                <span className={`model-res model-res-${each.row.went_live ? 'live' : 'kept'}`}>
                                                    {each.row.went_live ? 'Went live' : 'Kept back'}
                                                </span>
                                            </td>
                                            <td className='model-month-why'>{each.why}</td>
                                            <td className='model-month-num'>{each.attempt}</td>
                                            <td className='model-month-num'>{each.live}</td>
                                            <td className='model-month-num'>{each.none}</td>
                                            <td className='model-month-num'>{each.carried}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <MonthsUsed row={shown.row} ran={shown.ran} />
                    </>
                )
                : <p className='model-status model-status-empty'>No monthly retrains yet.</p>}
        </section>
    );
}

AttemptsByMonth.propTypes = {
    //
    // the model's history, oldest first: one row per monthly retrain -- see
    // worker/model/report.js
    //
    rows: PropTypes.arrayOf(PropTypes.shape({
        day: PropTypes.string.isRequired,
        tested: PropTypes.string,
        month: PropTypes.string,
        went_live: PropTypes.bool.isRequired,
        reason: PropTypes.string,
        held_out_months: PropTypes.arrayOf(PropTypes.string),
        studied_months: PropTypes.arrayOf(PropTypes.string),
        stopping_months: PropTypes.arrayOf(PropTypes.string),
        attempt: PropTypes.object,
        live: PropTypes.object,
        no_change: PropTypes.object,
        carried: PropTypes.object,
    })).isRequired,
    //
    // the model's task, by which its losses print to 4 places, or none for its
    // own -- see HOME_TASK
    //
    task: PropTypes.shape({
        id: PropTypes.string.isRequired,
    }),
};

//
// the line under a Refiner moves model's attempts' title (#376): what an
// attempt is, that it goes live with no test to pass, and what picking one shows
//
export const REFIT_ABOUT = 'One attempt a month, built from scratch on the first night of each month. Each one goes live: there’s no test it has '
    + 'to pass first. Pick a month to see how it did on its validation days.';

//
// a count of days the history gives (#376), as the worker reads one: a whole
// number, or null
//
function countIn(value) {
    return Number.isInteger(value) ? value : null;
}

/**
 * how a Refiner moves model's monthly version was made, and how it did (#376):
 * 'Built from scratch in 4 min 09 s. On its 250 validation days its loss was
 * 0.6874, against 0.6921 for the same model without the floods.' -- its whole
 * time, as builtWords says a weekly attempt's, but with two digits for the
 * seconds after the minutes, as the issue writes them, and its loss on its
 * validation days beside its no-floods copy's, each to 4 places: the two are
 * near 0.69 and part in the third place or after, so at the 3 a daily model's
 * loss prints to they would read alike. 'Built from scratch.' where the history
 * has no time, its own loss alone where it has no copy's, neither where it has
 * none of its own, and no count of the days where it has none.
 */
export function refitWords(row) {
    const took = formatDuration(row.total_seconds).replace(/ min (\d) s$/, ' min 0$1 s');
    const built = took ? `Built from scratch in ${took}.` : 'Built from scratch.';
    const loss = scoreIn(row.attempt, 'loss');

    if (loss === null) {
        return built;
    }

    const days = countIn(row.stopping_count);
    const on = days === null ? 'On its validation days' : `On its ${days.toLocaleString('en-US')} validation ${days === 1 ? 'day' : 'days'}`;
    const copy = scoreIn(row.baseline, 'loss');
    const against = copy === null ? '' : `, against ${copy.toFixed(4)} for the same model without the floods`;

    return `${built} ${on} its loss was ${loss.toFixed(4)}${against}.`;
}

/**
 * how many days a Refiner moves model's monthly version trained on and was
 * validated on (#376), where no strip shows them: 'Trained on 4,592 days, and
 * validated on 250. The days themselves are listed for the live version only.'
 * The history counts each version's days, and the listing lists the live
 * version's alone -- so for the live version itself, `live`, where the listing
 * gives none, the counts alone. Either count alone where the history has only
 * it, and none where it has neither.
 */
export function refitCounts(row, live = false) {
    const trained = countIn(row.fitting_count);
    const validated = countIn(row.stopping_count);
    const said = [];

    if (trained !== null) {
        said.push(validated === null
            ? `Trained on ${dayCount(trained)}.`
            : `Trained on ${dayCount(trained)}, and validated on ${validated.toLocaleString('en-US')}.`);
    } else if (validated !== null) {
        said.push(`Validated on ${dayCount(validated)}.`);
    }

    if (!live) {
        said.push('The days themselves are listed for the live version only.');
    }

    return said.join(' ');
}

//
// whether the listing gives the days a live version used (#376): how many it
// trained on and the first of them, and its validation days, `held_out`
//
function listsDays(live) {
    const days = live.days || {};
    const held = live.held_out ? live.held_out.days : null;

    return Number.isInteger(days.training) && Boolean(days.first) && Array.isArray(held) && held.length > 0;
}

//
// the days a Refiner moves model's live version used, as its strip draws them
// (#376), each kind's oldest first: those it trained on, every day the market
// opened from the listing's first day up to its first validation day -- the
// listing counts them rather than listing them -- and its validation days, the
// listing's `held_out`. Each with its `count`, as the key says it: the listing's
// count of the days trained on, as the calendar's holidays only start in 2026.
// A kind with no days is left out
//
function liveKinds(live) {
    const held = live.held_out.days.slice().sort();

    return [
        { ...STUDIED, days: marketDays(live.days.first, held[0]), count: live.days.training },
        { ...STOPPING, days: held, count: held.length },
    ].filter((kind) => kind.days.length);
}

//
// which days a Refiner moves model's live version used (#376) -- see liveKinds:
// a strip by the month, as a night's of more than a year of days is -- see
// daysByMonth -- and a key of the two kinds, each with how many days the
// listing says it has, the validation days' with their note. The same in words,
// each kind's first and last day, is for a screen reader alone (#334). Less
// than a year of days keeps a box for each day, as a night's strip does, and
// its key and its words with it -- see DaysUsed
//
function LiveDays({ live }) {
    const { kinds, months } = useMemo(() => {
        const used = liveKinds(live);

        return { kinds: used, months: daysByMonth(used, []) };
    }, [live]);

    return (
        <>
            {months ? <MonthStrip years={months.years} /> : <FullStrip drawn={kinds} tuned={[]} />}
            <ul className='model-day-legend'>
                {kinds.map((kind) => <KeyItem key={kind.key} look={kind.look} name={months ? countedName(kind) : kind.name} note={kind.note} />)}
            </ul>
            <dl className='model-day-lists visually-hidden'>
                {kinds.map((kind) => (
                    <div key={kind.key}>
                        <dt>{kind.list}</dt>
                        <dd>{months ? dayRange(kind.days, kind.count) : dayList(kind.days)}</dd>
                    </div>
                ))}
            </dl>
        </>
    );
}

//
// a live version as the listing gives it (#376) -- see worker/model/report.js:
// the night it went live, and the days it learned from -- how many it trained
// on and the first of them -- and its validation days, `held_out`
//
const LIVE = PropTypes.shape({
    since: PropTypes.string,
    days: PropTypes.shape({
        training: PropTypes.number,
        first: PropTypes.string,
    }),
    held_out: PropTypes.shape({
        days: PropTypes.arrayOf(PropTypes.string),
    }),
});

LiveDays.propTypes = {
    live: LIVE.isRequired,
};

//
// the attempt picked on a Refiner moves model's card (#376), in the night
// panel's look: the morning it ran, with its year, and ', its first version'
// for the first; whether it went live, in a pill, then how it was made and how
// it did -- see refitWords -- as one sentence to a screen reader; and which days
// it used, the live version's as a strip -- see LiveDays -- and any other's as
// counts -- see refitCounts. No title for the days where there is nothing to
// say of them.
//
// Which days it used folds away under its title, as a night's does (#363), and
// by the name a night's strip by the month folds by, whichever attempt is
// picked: the panel stays as the reader picks another month, and the fold with
// it
//
function RefitPanel({ row, first, live }) {
    const [folds, toggle] = useFolds('model-page');
    const isLive = row.day === live.since;
    const strip = isLive && listsDays(live);
    const counts = strip ? '' : refitCounts(row, isLive);
    const folded = Boolean(folds.days_by_month);
    const used = strip ? <LiveDays live={live} /> : <p className='model-refit-counts'>{counts}</p>;

    return (
        <section className='model-night-panel' aria-labelledby='model-refit-title'>
            <h6 id='model-refit-title' className='model-night-title'>{`Ran ${ranOn(row)}${first ? ', its first version' : ''}`}</h6>
            <p className='model-night-result'>
                <span className={`model-night-pill model-night-pill-${row.went_live ? 'took' : 'kept'}`}>
                    {row.went_live ? 'Went live' : 'Kept back'}
                </span>
                <span className='visually-hidden'>.</span>
                {` ${refitWords(row)}`}
            </p>
            {strip || counts
                ? (
                    <div className='model-night-days'>
                        <FoldTitle
                            className='model-night-days-title'
                            title='Which days it used'
                            folded={folded}
                            onFold={() => toggle('days_by_month')}
                        />
                        {folded ? null : used}
                    </div>
                ) : null}
        </section>
    );
}

//
// a Refiner moves model's monthly attempt, as its history gives it (#376) --
// see worker/model/report.js
//
const REFIT = PropTypes.shape({
    day: PropTypes.string.isRequired,
    tested: PropTypes.string,
    went_live: PropTypes.bool.isRequired,
    total_seconds: PropTypes.number,
    fitting_count: PropTypes.number,
    stopping_count: PropTypes.number,
    attempt: PropTypes.object,
    baseline: PropTypes.object,
});

RefitPanel.propTypes = {
    row: REFIT.isRequired,
    first: PropTypes.bool.isRequired,
    live: LIVE.isRequired,
};

/**
 * a Refiner moves model's attempts, by month (#376), in place of the attempts'
 * charts and their night panel, from its history, `rows`, oldest first, and the
 * listing's `model`: one attempt a month, built from scratch on the first night
 * of the month, each live at once, with no test to pass.
 *
 * Its title, with the morning the newest attempt ran at its right, and under
 * it what an attempt is. Then a button for each attempt's month, oldest first,
 * and no table: the newest picked at first, and under the buttons, the one
 * picked -- see RefitPanel. 'No monthly attempts yet.' before the first. Its
 * title folds it down to itself, as the attempts' card does, by the same name:
 * a page has one or the other.
 */
export function RefinerAttempts({ rows, model }) {
    const [folds, toggle] = useFolds('model-page');
    const [picked, setPicked] = useState(null);
    const newest = rows[rows.length - 1];
    const shown = rows.find((row) => row.day === picked) || newest;
    const title = (
        <FoldTitle
            as='h5'
            id='model-refit-attempts-title'
            title={MONTH_TITLE}
            folded={Boolean(folds.attempts)}
            onFold={() => toggle('attempts')}
        />
    );

    if (folds.attempts) {
        return (
            <section className='model-card model-refit-attempts' aria-labelledby='model-refit-attempts-title'>
                <div className='model-card-head'>{title}</div>
            </section>
        );
    }

    const attempts = shown
        ? (
            <>
                <div className='model-refit-months' role='group' aria-label='Months'>
                    {rows.map((row) => (
                        <button
                            key={row.day}
                            type='button'
                            className='model-refit-month'
                            aria-pressed={row === shown}
                            onClick={() => setPicked(row.day)}
                        >
                            {shortMonth(row.day)}
                        </button>
                    ))}
                </div>
                <RefitPanel row={shown} first={shown === rows[0]} live={model.live} />
            </>
        )
        : <p className='model-status model-status-empty'>No monthly attempts yet.</p>;

    return (
        <section className='model-card model-refit-attempts' aria-labelledby='model-refit-attempts-title'>
            <div className='model-card-head'>
                <div className='model-attempts-top'>
                    {title}
                    {newest ? <p className='model-attempts-newest'>{`Newest attempt: ${nightName(morningOf(newest))}`}</p> : null}
                </div>
                <p className='model-card-sub'>{REFIT_ABOUT}</p>
            </div>
            {attempts}
        </section>
    );
}

RefinerAttempts.propTypes = {
    //
    // the model's history, oldest first: one row per monthly attempt -- see
    // worker/model/report.js
    //
    rows: PropTypes.arrayOf(REFIT).isRequired,
    //
    // the model as the listing gives it, for its live version -- see LIVE
    //
    model: PropTypes.shape({
        live: LIVE.isRequired,
    }).isRequired,
};
