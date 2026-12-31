/**
 * track-chart.jsx: a model's track record, on its own page (#243): each day it
 * predicted, scored once that day's prices were in.
 *
 * Each day's score is a faint dot, and the average of them a line, beside the
 * know-nothing baseline's, over as many scored days as the listing's
 * `average_days` (#293). A menu adds another model of the same task, as its own
 * average's line, so the two can be read against each other on the days
 * both were scored -- or of another task, on a score of what each one's picks
 * would have made (#279). A short tick at the foot of the chart marks each night a
 * new version went live, read from the model's history, so a step in the line
 * can be laid beside the version that made it; and a red one each day whose
 * score set off a check that took the live version down (#263), read from the
 * track record.
 *
 * An options model's track record has its scores for each hold its picks are
 * held (#279), and the chart draws the hold picked over the page: each day once
 * that hold's sell day is in, so the newest days of a longer hold have no dot
 * or line yet. Another model drawn beside it is drawn on the same hold where it
 * has holds, and on its own scores where it has none, as a stock model.
 *
 * From format 5 a stock model's has too, and Combined, their average (#300). A
 * light band lies over the newest days whose result on the hold is not in yet,
 * and the legend says how many there are. The title names the hold and the
 * score, the line under it says when each day is scored, and the legend says
 * which way the axis runs. The holds of 5-minute moves are 5, 15 and 30 minutes
 * (#361), the first of them its record's own columns.
 *
 * A day's popup says how many days each number in it averages (#363), which is
 * fewer than the listing's where the hold's results, or the score, started late.
 * Only a day under the band is not in yet: any other without a result will never
 * have one, and has no score.
 *
 * A home-values model's record goes by month (#350) -- see MonthTrackChart: a
 * line with a dot for each month's loss on the hold picked, beside a line for
 * each of the two simple guesses it is set against, a tick under the axis at
 * each month whose attempt went live, and a light band over the months not
 * scored on the hold yet. A month is picked under the chart, and the line under
 * it gives its numbers.
 *
 * A weather model's record goes by week (#370) -- see WeekTrackChart: the month
 * chart made to take a period, so one chart draws both -- see PeriodChart. Each
 * week's loss is set beside the baseline's, as every other model's is, and
 * beside NOAA's outlook's where the record has it, a line that breaks at a week
 * NOAA issued no outlook for -- but only once the page shows NOAA's outlook, from
 * format 15, when its summary has NOAA's loss; a light band lies over the weeks
 * predicted but not over yet, and the chart runs the whole width of its card.
 *
 * A Refiner moves model's record goes by night (#376) -- see RefinerTrackChart:
 * on the score picked over the page, the share of its calls that were right,
 * averaged over the last 20 nights, beside always calling up's -- or its loss
 * averaged over them, or its Up/down AUC over them, each beside the same model
 * trained without the floods -- a tick where each monthly version went live, and
 * a light band over the nights whose 20 trading days are not over yet. A night
 * is picked under the chart, and the line under it says the call that night for
 * the pick picked over the page, and whether it was right.
 *
 * From format 20 a Chip equipment moves model's record goes by night too (#393),
 * as a bar for each on a chart of its own -- see chip-charts.jsx's ChipTrack. It
 * draws the night picker, the axis of nights and the band over the nights not in
 * yet from here -- see NightPicker, monthStarts and ShadedBand.
 *
 * A rates model's page sets its record beside the model it adds the rates to
 * (#350) -- see AgainstCard: each one's average over the days both were scored,
 * and under them a bar for each day, the days predicted before the rates shaded
 * and left out of the count. The page of tables-gnn-prices sets its record beside
 * the model it starts from in the same card (#361), which counts every day.
 *
 * Note: the baseline is the model's own, its record's average (#263).
 *       Each model's track record carries the baseline's scores on its own
 *       days, and they differ from one record to the next -- on 2026-10-15 the
 *       baseline's loss was 1.733 in tables-gnn's and 1.702 in pt-gnn's -- and
 *       the trainer judges each model against its own.
 */

import React, { useContext, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ComposedChart,
    Customized,
    Line,
    ReferenceArea,
    ReferenceLine,
    ResponsiveContainer,
    Scatter,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import {
    FAINT_OPACITY,
    FoldTitle,
    Legend,
    Mark,
    Numbers,
    axisNote,
    axisStyle,
    gapWords,
    popupOf,
    tickGap,
    useFolds,
    usePopup,
    valueAxis,
} from './parts.jsx';
import { usePhone } from '../../general/phone.js';
import {
    COMPARE_COLORS,
    HOME_VALUES,
    MONTH_HOLDS,
    NAMED_HOLDS,
    NOAA_NAME,
    NOAA_NOTE,
    PAGE_DASH,
    REFINER_SCORES,
    RESULT_NIGHTS,
    WEATHER_ALERTS,
    WEEK_BASELINE,
    WEEK_NOTE,
    WINDOW,
    alignDays,
    baselineGuess,
    betterBy,
    chartColors,
    checkWords,
    columnOf,
    daysWaiting,
    firstCallResult,
    firstMonthLine,
    formatGap,
    formatScore,
    formatSignedTick,
    formatTick,
    guessWords,
    holdsOf,
    isMonthHold,
    liveNight,
    longDay,
    madeDay,
    monthResultDay,
    monthsAfter,
    monthsIn,
    namedHold,
    newYorkToday,
    nightName,
    nightWords,
    nightsWaiting,
    onThe,
    predictedWeek,
    refinerBaseline,
    refinerFigure,
    resultName,
    roundAxis,
    scoreIn,
    scoreOf,
    sellDay,
    shortDay,
    shortMonth,
    standing,
    trackLine,
    weekDay,
    weekScored,
    weekSpan,
    weeksAfter,
    weeksSpan,
    withRatesDays,
} from './scores.js';

//
// the chart's height, in px, and the card's title, which are its placeholder's
// as well while the track record is on its way (#274) -- see pending.jsx
//
export const HEIGHT = 300;
export const TITLE = 'Track record';

/**
 * the card's title once the track record is in, naming the hold it is drawn on
 * and the score (#300): 'Track record, 5-day hold: Loss', or for a model with no
 * holds, or one whose page names none (#361), 'Track record: Loss'.
 */
export function trackTitle(score, hold = null) {
    return `${TITLE}${namedHold(hold)}: ${scoreOf(score).label}`;
}

//
// the color the model added from the menu is drawn in: the first of the
// compared models' colors, as it would be on /model
//
const OTHER_COLOR = COMPARE_COLORS[0];

//
// an average's name, as the legend and the popup say it (#300): 'Last 20 days’
// average', or of one day, 'Last day’s average'
//
function averageName(count) {
    return count === 1 ? 'Last day’s average' : `Last ${count} days’ average`;
}

//
// another average's name (#363), the baseline's or the other model's: 'Baseline,
// last 20 days', or of one day, 'Baseline, last day'
//
function averagedName(name, count) {
    return `${name}, last ${count === 1 ? 'day' : `${count} days`}`;
}

/**
 * a single day's score, as a faint dot. Nothing on a day with none.
 */
export function DayDot({ cx, cy, payload, color }) {
    if (!payload || payload.single === null || !Number.isFinite(cx) || !Number.isFinite(cy)) {
        return null;
    }

    return <circle className='model-day-dot' cx={cx} cy={cy} r={3} fill={color} fillOpacity={FAINT_OPACITY} />;
}

DayDot.propTypes = {
    cx: PropTypes.number,
    cy: PropTypes.number,
    payload: PropTypes.object,
    color: PropTypes.string.isRequired,
};

/**
 * a short upright line standing on the foot of the plot, rather than the whole
 * height a reference line runs: a night a new version went live, or a day whose
 * score took the live version down (#263), each by its own class.
 */
export function FootTick({ x1, y1, y2, color, className }) {
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(y2)) {
        return null;
    }

    const foot = Math.max(y1, y2);

    return (
        <line
            className={className}
            x1={x1}
            x2={x1}
            y1={foot - 9}
            y2={foot - 2}
            stroke={color}
            strokeWidth={2}
            strokeLinecap='round'
        />
    );
}

FootTick.propTypes = {
    x1: PropTypes.number,
    y1: PropTypes.number,
    y2: PropTypes.number,
    color: PropTypes.string.isRequired,
    className: PropTypes.string.isRequired,
};

/**
 * the tick for a night a new version went live.
 */
export function WentLiveTick(props) {
    return <FootTick {...props} className='model-went-live' />;
}

WentLiveTick.propTypes = {
    x1: PropTypes.number,
    y1: PropTypes.number,
    y2: PropTypes.number,
    color: PropTypes.string.isRequired,
};

/**
 * the tick for a day whose score set off a check that took the live version
 * down (#263).
 */
export function TakenDownTick(props) {
    return <FootTick {...props} className='model-taken-down' />;
}

TakenDownTick.propTypes = WentLiveTick.propTypes;

//
// about how wide a character of the band's label is, in px, at its 12px: a
// label wider than its band is set against the plot's right edge instead, so
// the plot's clip does not cut it in half
//
const LABEL_CHAR = 6.5;

/**
 * the light band over the newest days whose result on the hold is not in yet
 * (#300), from halfway past the last day that has one to the plot's right
 * edge, and at its top how many days it lies over, 'Not in yet: newest 5 days'.
 * Recharts hands it the area from that day to the newest, `steps` days on, and
 * the plot's clip trims what it draws past the newest.
 */
export function NotInBand({ x, y, width, height, steps, count, color, ink }) {
    if (![x, y, width, height].every(Number.isFinite) || !steps) {
        return null;
    }

    const step = width / steps;
    const left = x + step / 2;
    const label = `Not in yet: newest ${count} ${count === 1 ? 'day' : 'days'}`;
    const fits = label.length * LABEL_CHAR + 8 <= x + width - left;

    return (
        <g className='model-not-in'>
            <rect x={left} y={y} width={width} height={height} fill={color} fillOpacity={0.12} />
            <line x1={left} x2={left} y1={y} y2={y + height} stroke={color} strokeOpacity={0.4} />
            <text
                x={fits ? (left + x + width) / 2 : x + width - 4}
                y={y + 14}
                textAnchor={fits ? 'middle' : 'end'}
                fill={ink}
                fontSize={12}
            >
                {label}
            </text>
        </g>
    );
}

NotInBand.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    width: PropTypes.number,
    height: PropTypes.number,
    steps: PropTypes.number.isRequired,
    count: PropTypes.number.isRequired,
    color: PropTypes.string.isRequired,
    ink: PropTypes.string.isRequired,
};

//
// a model's numbers on one day, from its record's `row`, in a score's `column`:
// the day's own, `single`, and the averages ending at it, the model's and its
// baseline's, each with how many days it takes in (#363). On a `hold`, a day
// whose result is not in has no averages: they would be of the days before it
// alone. None on a day the model was not scored on
//
function numbersOn(row, column, hold) {
    const single = row ? scoreIn(row.score, column) : null;
    const held = Boolean(row) && (!hold || single !== null);

    return {
        single: single,
        average: held ? scoreIn(row.average, column) : null,
        days: held ? scoreIn(row.average_counts, column) : null,
        baseline: held ? scoreIn(row.baseline_average, column) : null,
        baselineDays: held ? scoreIn(row.baseline_average_counts, column) : null,
    };
}

/**
 * each day as the chart draws it: the model's score that day and its average,
 * the average of its own baseline, the other model's average where one is
 * added, and the check a day's score set off where it took the live version
 * down (#263), with the hold it was of (#300). A day only the other model was
 * scored on has no dot and no line of this model's.
 *
 * With a `hold` (#279), each is the hold's column of the score, and a day whose
 * hold's result is not in yet has none of them. The other model's is the hold's
 * too, where its record has the hold, and its score's own where it does not, and
 * its line ends at its own last result, as this model's does (#363).
 *
 * Beside each average is how many days it takes in, `days`, `baselineDays` and
 * `otherDays`, and `waiting` says the day's result is still on its way (#363) --
 * see scores.js's daysWaiting.
 */
export function trackPoints(name, rows, other, otherRows, score, hold = null) {
    const records = { [name]: rows };
    const theirHold = holdsOf(otherRows).some((each) => each.days === hold) ? hold : null;
    const waiting = daysWaiting(rows, score, hold);

    if (other) {
        records[other] = otherRows || [];
    }

    return alignDays(records).map((entry) => {
        const own = entry[name];
        const their = numbersOn(other ? entry[other] : null, columnOf(score, theirHold), theirHold);

        return {
            day: entry.day,
            ...numbersOn(own, columnOf(score, hold), hold),
            other: their.average,
            otherDays: their.days,
            waiting: waiting.includes(entry.day),
            down: own && Number.isFinite(own.down_days)
                ? { days: own.down_days, in_a_row: own.down_in_a_row, hold: own.down_hold || null }
                : null,
        };
    });
}

/**
 * the newest days a hold's result is not in for yet (#300): `steps`, the days
 * on the chart after the last one that has it, and `count`, how many of them
 * are waiting for theirs -- a day only the other model has is no result of this
 * model's own to wait for. Nothing where every day's is in, or none has one.
 */
export function notIn(points) {
    const last = points.map((point) => point.single !== null).lastIndexOf(true);
    const count = points.filter((point) => point.waiting).length;

    return last >= 0 && count
        ? { from: points[last].day, to: points[points.length - 1].day, steps: points.length - 1 - last, count: count }
        : null;
}

//
// what a day's popup says of the new version made that night, `night`: that it
// went live, and where its run was days late, on which date (#384), as the Live
// version card names it -- see scores.js's wentLiveNights. Nothing for a day
// with none
//
function wentWords(night) {
    if (!night) {
        return null;
    }

    return night.late ? `A new version went live on ${nightName(night.late)}` : 'A new version went live this night';
}

function TrackChart({ name, rows, score, others, other, otherRows, onOther, wentLive = [], hold = null, days = WINDOW, about = '' }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const lower = scoreOf(score).lower;
    const label = scoreOf(score).label;
    const shown = other && otherRows ? other : null;
    const points = trackPoints(name, rows, shown, otherRows, score, hold);

    //
    // the hold the chart draws, as its description and its table's name say it
    // (#279): nothing for a model with no holds
    //
    const onHold = onThe(hold);

    //
    // the newest days whose result on the hold is not in yet, under a light
    // band (#300)
    //
    const waiting = notIn(points);

    //
    // the nights a new version went live that are days on the chart: a night
    // the record has no day for has nowhere to stand
    //
    const ticks = wentLive.filter((night) => points.some((point) => point.day === night.day));
    const tickOn = (day) => ticks.find((night) => night.day === day);

    //
    // the days whose score set off a check that took the live version down,
    // from the model's own record (#263)
    //
    const downs = points.filter((point) => point.down).map((point) => point.day);

    //
    // a popup of a day's numbers, as the attempts' charts have (#300): the day
    // pointed at on a computer, and on a phone the day tapped -- see usePopup.
    // A panel under the chart had held them, and a reader on a phone did not
    // know it was there
    //
    const popup = usePopup();

    //
    // folded down to its title by the reader, as the attempts' charts fold --
    // see useFolds
    //
    const [folds, toggle] = useFolds('model-page');

    //
    // what the popup says of a day (#300): the day, and each line or dot drawn on
    // it, named as the legend names it, since a phone has no legend, but by the
    // days its own number averages (#363)
    //
    const tipOf = (day) => {
        const point = points.find((each) => each.day === day);

        if (!point) {
            return null;
        }

        const tipRows = [];

        if (point.single !== null) {
            tipRows.push(
                { key: 'single', mark: <Mark kind='faint' color={colors.better} />, name: 'This day', value: formatScore(point.single, score) },
                {
                    key: 'average',
                    mark: <Mark kind='line' color={colors.better} />,
                    name: averageName(point.days),
                    value: formatScore(point.average, score),
                },
            );
        }

        if (shown && point.other !== null) {
            tipRows.push({ key: 'other', mark: <Mark kind='line' color={OTHER_COLOR} />, name: averagedName(shown, point.otherDays), value: formatScore(point.other, score) });
        }

        if (point.baseline !== null) {
            tipRows.push({ key: 'baseline', mark: <Mark kind='dashed' color={colors.baseline} />, name: averagedName('Baseline', point.baselineDays), value: formatScore(point.baseline, score) });
        }

        //
        // why this model has nothing on the day: its result on the hold is not in
        // yet (#279), where it is still on its way (#363), or it has no score
        //
        const none = point.waiting
            ? `${name}’s ${resultName(hold)} for this day is not in yet`
            : `${name} has no score this day`;

        return {
            title: longDay(point.day),
            rows: tipRows,
            foot: [
                point.single === null ? none : null,
                wentWords(tickOn(point.day)),
                point.down ? `Live version taken down: ${checkWords(point.down, { name: name })}` : null,
            ].filter(Boolean).join(' · ') || null,
        };
    };

    const cell = (value) => (value === null ? '' : formatScore(value, score));

    return (
        <section className='model-card model-track' aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle
                        as='h5'
                        id='model-track-title'
                        title={trackTitle(score, hold)}
                        folded={Boolean(folds.track)}
                        onFold={() => toggle('track')}
                    />
                    {others.length && !folds.track
                        ? (
                            <label className='model-other'>
                                <span className='model-control-label'>Compare with</span>
                                <select value={other || ''} onChange={(event) => onOther(event.target.value || null)}>
                                    <option value=''>No other model</option>
                                    {others.map((each) => <option key={each} value={each}>{each}</option>)}
                                </select>
                            </label>
                        ) : null}
                </div>
                {folds.track ? null : (
                    <>
                        {about ? <p className='model-card-sub'>{about}</p> : null}
                        <Legend
                            items={[
                                { key: 'single', kind: 'faint', color: colors.better, label: 'Each day' },
                                { key: 'average', kind: 'line', color: colors.better, label: averageName(days) },
                                ...(shown ? [{ key: 'other', kind: 'line', color: OTHER_COLOR, label: <span className='model-legend-name'>{shown}</span> }] : []),
                                { key: 'baseline', kind: 'dashed', color: colors.baseline, label: averagedName('Baseline', days) },
                                ...(ticks.length ? [{ key: 'went', kind: 'tick', color: colors.live, label: 'New version went live' }] : []),
                                ...(downs.length ? [{ key: 'down', kind: 'tick', color: colors.worse, label: 'Live version taken down' }] : []),
                                ...(waiting
                                    ? [{
                                        key: 'not-in',
                                        kind: 'band',
                                        color: colors.muted,
                                        label: 'Not in yet',
                                    }] : []),
                            ]}
                            note={axisNote(score)}
                        />
                    </>
                )}
            </div>
            {folds.track ? null : (
                <>
                    {other && otherRows === undefined ? <p className='model-note'>{`Loading ${other}’s track record…`}</p> : null}
                    {other && otherRows === null ? <p className='model-note'>{`The track record of ${other} could not be loaded.`}</p> : null}
                    <ClickAwayListener onClickAway={popup.away('track')}>
                        <div
                            className='model-chart'
                            role='img'
                            aria-label={`${label}${onHold} of ${name}${shown ? ` and ${shown}` : ''} and the know-nothing baseline, as averages of the last ${days} days, with single days as dots. The numbers are in the table below.`}
                        >
                            <ResponsiveContainer width='100%' height={HEIGHT}>
                                <ComposedChart data={points} margin={{ top: 12, right: 12, bottom: 4, left: 0 }} {...popup.events('track')}>
                                    <CartesianGrid stroke={colors.grid} vertical={false} />
                                    <XAxis dataKey='day' tickFormatter={shortDay} minTickGap={tickGap(popup.phone)} {...axisStyle(colors)} />
                                    <YAxis
                                        {...valueAxis(popup.phone, colors)}
                                        {...roundAxis(points, ['single', 'average', 'other', 'baseline'], score)}
                                        reversed={lower}
                                        tickFormatter={(value) => formatTick(value, score)}
                                    />
                                    {waiting
                                        ? (
                                            <ReferenceArea
                                                x1={waiting.from}
                                                x2={waiting.to}
                                                ifOverflow='hidden'
                                                shape={(props) => <NotInBand {...props} steps={waiting.steps} count={waiting.count} color={colors.muted} ink={colors.muted} />}
                                            />
                                        ) : null}
                                    {/* a popup on a day with nothing drawn too, to say why (#363): recharts hides one whose lines all have no value */}
                                    <Tooltip
                                        content={popupOf(popup, 'track', tipOf)}
                                        cursor={{ stroke: colors.muted, strokeWidth: 1 }}
                                        filterNull={false}
                                        isAnimationActive={false}
                                        wrapperStyle={{ zIndex: 10, pointerEvents: 'none' }}
                                        {...popup.tooltip('track')}
                                    />
                                    <Scatter
                                        dataKey='single'
                                        isAnimationActive={false}
                                        shape={(props) => <DayDot {...props} color={colors.better} />}
                                    />
                                    {/* each line joined across the days a model was not scored between its first and its last (#315) */}
                                    <Line dataKey='baseline' stroke={colors.baseline} strokeWidth={2} strokeDasharray={PAGE_DASH} dot={false} isAnimationActive={false} connectNulls />
                                    {shown
                                        ? <Line dataKey='other' stroke={OTHER_COLOR} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
                                        : null}
                                    <Line dataKey='average' stroke={colors.better} strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls />
                                    {ticks.map((night) => (
                                        <ReferenceLine
                                            key={night.day}
                                            x={night.day}
                                            shape={(props) => <WentLiveTick {...props} color={colors.live} />}
                                        />
                                    ))}
                                    {downs.map((day) => (
                                        <ReferenceLine
                                            key={`down-${day}`}
                                            x={day}
                                            shape={(props) => <TakenDownTick {...props} color={colors.worse} />}
                                        />
                                    ))}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </ClickAwayListener>
                    <Numbers
                        label={`${label}${onHold}, track record`}
                        columns={[
                            { key: 'day', label: 'Day', text: true },
                            { key: 'single', label: 'This day' },
                            { key: 'average', label: `${days} days` },
                            ...(shown ? [{ key: 'other', label: `${shown}, ${days} days` }] : []),
                            { key: 'baseline', label: `Baseline, ${days} days` },
                            ...(ticks.length ? [{ key: 'went', label: 'New version', text: true }] : []),
                            ...(downs.length ? [{ key: 'down', label: 'Taken down', text: true }] : []),
                        ]}
                        rows={points.slice().reverse().map((point) => {
                            const night = tickOn(point.day);

                            return {
                                key: point.day,
                                day: shortDay(point.day),
                                single: cell(point.single),
                                average: cell(point.average),
                                other: cell(point.other),
                                baseline: cell(point.baseline),
                                went: night ? `went live${night.late ? ` ${shortDay(night.late)}` : ''}` : '',
                                down: point.down ? checkWords(point.down, { name: name }) : '',
                            };
                        })}
                    />
                </>
            )}
        </section>
    );
}

/**
 * the track record's card on a hold that has no result in yet (#300): its title,
 * `title`, which folds it as the chart's does, and in place of the chart, on a
 * light tint, `message`, when each of the hold's results comes in. The card had
 * given way to the line alone, and the page lost its Track record heading on
 * that hold.
 */
export function TrackNone({ title = TITLE, message }) {
    const [folds, toggle] = useFolds('model-page');

    return (
        <section className='model-card model-track' aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={title} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
            </div>
            {folds.track ? null : <p className='model-track-none'>{message}</p>}
        </section>
    );
}

TrackNone.propTypes = {
    title: PropTypes.string,
    message: PropTypes.string.isRequired,
};

TrackChart.propTypes = {
    name: PropTypes.string.isRequired,
    //
    // the model's track record, oldest first -- see worker/model/report.js
    //
    rows: PropTypes.array.isRequired,
    score: PropTypes.string.isRequired,
    //
    // the names of the other models the menu offers: its task's, and other
    // tasks' too on a score of what each one's picks would have made (#279)
    //
    others: PropTypes.arrayOf(PropTypes.string).isRequired,
    //
    // the one picked, or null, and its track record: undefined while it is on
    // its way, null where it could not be had
    //
    other: PropTypes.string,
    otherRows: PropTypes.array,
    onOther: PropTypes.func.isRequired,
    //
    // the nights a new version went live, from the model's history, and the date
    // it did where its run was days late (#384) -- see scores.js's wentLiveNights
    //
    wentLive: PropTypes.arrayOf(PropTypes.shape({
        day: PropTypes.string.isRequired,
        late: PropTypes.string,
    })),
    //
    // the hold an options model's record is drawn on, in trading days, or none
    // for a model with no holds (#279), and from format 5 a stock model's, or
    // Combined (#300), or one of 5-minute moves' (#361)
    //
    hold: PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]),
    //
    // how many scored days each day's average takes in: the listing's
    // `average_days` (#293)
    //
    days: PropTypes.number,
    //
    // when each day is scored, under the title (#300) -- see scores.js's
    // trackLine
    //
    about: PropTypes.string,
};

//
// bars of nothing, under a chart's lines (#350), so its days or months are laid
// out as bands, as a chart of bars lays them out -- see attempts-chart.jsx's
// NO_BARS: the month picked is tinted across its band, and each day of the
// Against card's lines stands over its bar in the chart under them. A VIX moves
// model's two charts have them too (#398) -- see vix-charts.jsx
//
export const BANDS = <Bar dataKey='none' isAnimationActive={false} legendType='none' />;

/**
 * a light band over days or months a chart sets apart (#350), as NotInBand lies
 * over the days not in yet: a line down its side toward the chart's other days,
 * `edge`, and its name, `label`, centered at its top -- or, `foot`, at its foot
 * -- or, where the band is too narrow for it, set in from its far side.
 * Recharts hands it the whole area of the days it lies over.
 */
export function ShadedBand({ x, y, width, height, label = '', color, ink, edge = 'left', foot = false, className = '' }) {
    if (![x, y, width, height].every(Number.isFinite)) {
        return null;
    }

    const side = edge === 'left' ? x : x + width;
    const fits = label.length * LABEL_CHAR + 8 <= width;
    const far = edge === 'left' ? { x: x + width - 4, anchor: 'end' } : { x: x + 4, anchor: 'start' };

    return (
        <g className={className}>
            <rect x={x} y={y} width={width} height={height} fill={color} fillOpacity={0.12} />
            <line x1={side} x2={side} y1={y} y2={y + height} stroke={color} strokeOpacity={0.4} />
            {label
                ? (
                    <text
                        x={fits ? x + width / 2 : far.x}
                        y={foot ? y + height - 10 : y + 14}
                        textAnchor={fits ? 'middle' : far.anchor}
                        fill={ink}
                        fontSize={12}
                    >
                        {label}
                    </text>
                ) : null}
        </g>
    );
}

ShadedBand.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    width: PropTypes.number,
    height: PropTypes.number,
    label: PropTypes.string,
    color: PropTypes.string.isRequired,
    ink: PropTypes.string.isRequired,
    edge: PropTypes.oneOf(['left', 'right']),
    foot: PropTypes.bool,
    className: PropTypes.string,
};

//
// a home-values model's record by month (#350), and a weather model's by week
// (#370): how tall the names of its months or weeks are under its chart, over
// two lines as the attempts' nights' names are, with their buttons over them --
// see PeriodAxis
//
const PERIOD_AXIS_HEIGHT = 40;

//
// the ticks of the months whose attempt went live, under the month chart's
// axis (#350): each 9px long and 4px under the axis, in a band 30px tall over
// the months' names -- see MonthWentLiveTick. The band is taken from the plot,
// so the chart is no taller and its names no lower on the page: they stand 30px
// further from the axis than the 2px recharts sets an axis's names off it. The
// week chart draws no such ticks, so it takes no band for them (#370)
//
const MONTH_TICK_GAP = 4;
const MONTH_TICK_LENGTH = 9;
const MONTH_TICK_ROOM = 30;

//
// the two simple guesses' lines, beside the model's (#350): no change dashed as
// the baseline's line is, and last month's change carried forward dotted with
// round ends -- and on their legend's shorter marks, shorter dashes. A week's
// baseline is dashed as no change is (#370): the better of its two guesses
//
const DOTTED_DASH = '2 4';
const DASHED_MARK = '6 4';
const DOTTED_MARK = '2 3';

//
// how much of the better color tints the month or week picked, in the chart
// (#350): lighter than the attempts' night picked, as it lies under three lines
// rather than a column of marks -- see '.model-month-picked'
//
export const PICKED_OPACITY = 0.08;

//
// the name at the end of each line (#350): how far it stands from the line's
// last dot, and from the next name over or under it, and the room the month
// chart keeps at its right for them on a wide screen, past the longest name, in
// px. The week chart keeps none (#370): its names stand only where they fit in
// its plot -- see MonthEnds
//
const END_GAP = 10;
const END_SPACING = 15;
const END_ROOM = 12;

//
// the chart's right margin where no name stands past its lines: the track
// record's own, and every other chart's on the page, so the week chart runs as
// wide as they do (#370)
//
export const RIGHT_MARGIN = 12;

//
// the least step of a chart's values' axis (#350): a home-values loss prints
// to four places, so a smaller step would name two values alike -- and a
// weather loss to three (#370)
//
const MONTH_LOSS_STEP = 0.0001;
const WEEK_LOSS_STEP = 0.001;

//
// a history's month, 'YYYY-MM-DD' (#350): a row whose month is not one is left
// off the chart, rather than stretching its months without end -- and so is a
// weather model's row whose week is not one (#370)
//
const DAY = /^\d{4}-\d{2}-\d{2}$/;

//
// the weather task, for its losses' three places (#370) -- see scores.js's
// formatScore
//
const WEATHER = { id: WEATHER_ALERTS };

//
// the week chart's words (#370): the caption of its axis, under its weeks'
// names, and NOAA's outlook's name and the baseline's at the end of each one's
// line and over its column of numbers
//
const WEEK_CAPTION = 'Week scored, Monday to Sunday';
const NOAA_END = 'NOAA';
const BASELINE_END = 'Baseline';

//
// how big the dot is that NOAA's outlook's line draws at a week standing alone
// (#370), in px: one with an outlook between two weeks with none, which the
// line, broken on each side of it, has nothing to join it to
//
const LONE_DOT = 3;

//
// a number rid of the trace floating point leaves on it: 0.0042, not
// 0.004200000000000001
//
function rounded(value) {
    return Number(value.toFixed(8));
}

//
// the rows of a model's history whose `key`, a month (#350) or a week (#370), is
// a day -- none without a history: undefined while it is on its way, and null
// where it could not be had
//
function nightsWith(history, key) {
    return Array.isArray(history) ? history.filter((row) => DAY.test(row[key])) : [];
}

//
// the months or weeks a chart lays out (#350, #370), oldest first: from the
// first its track record, `rows`, has to the newest of its own and its
// history's, `newer`, each `next` after the one before -- none for a record with
// none
//
function periodSpan(rows, newer, next) {
    const days = rows.map((row) => row.day).sort();

    if (!days.length) {
        return [];
    }

    const newest = days.concat(newer).sort().pop();
    const axis = [days[0]];

    while (axis[axis.length - 1] < newest) {
        axis.push(next(axis[axis.length - 1]));
    }

    return axis;
}

/**
 * each month of a home-values model's track record as its chart draws it
 * (#350), oldest first: every month from the first scored to the newest its
 * history has an attempt for, each with its loss on `hold`, `model`, and the two
 * simple guesses', `noChange` and `carried`, how many ZIP codes it was scored
 * over, `zips`, and whether that month's attempt went live, `went` -- true or
 * false, or null for a month without one. A month not scored on the hold has no
 * loss. None for a record with no months.
 */
export function monthPoints(rows, hold, history = null) {
    const column = columnOf('loss', hold);
    const zips = columnOf('zips', hold);
    const nights = nightsWith(history, 'month');

    return periodSpan(rows, nights.map((row) => row.month), (month) => monthsAfter(month, 1)).map((month) => {
        const row = rows.find((each) => each.day === month);
        const attempts = nights.filter((each) => each.month === month);

        return {
            month: month,
            model: row ? scoreIn(row.score, column) : null,
            noChange: row ? scoreIn(row.no_change, column) : null,
            carried: row ? scoreIn(row.carried, column) : null,
            zips: row && Number.isFinite(row[zips]) ? row[zips] : null,
            went: attempts.length ? attempts.some((each) => each.went_live === true) : null,
        };
    });
}

/**
 * each week of a weather model's track record as its chart draws it (#370),
 * oldest first: every week from the first scored to the newest its history has
 * a prediction for -- each night's predicted week, two weeks after the newest
 * week it learned from, its `week` -- see scores.js's predictedWeek -- each by
 * its Monday, `week`, with its loss, `model`, NOAA's outlook's, `noaa`, the
 * baseline's, `baseline`, and the two simple guesses' the baseline is the
 * better of, `usual` and `lastWeek` -- not drawn, but named in the line under
 * the chart -- how many alerts the 48 states had that week, `alerts`, and the
 * version that made its prediction, `version`. A week not scored has none of
 * them, and a week NOAA issued no outlook for, or any week of a record with no
 * NOAA, no `noaa`. None for a record with no weeks.
 */
export function weekPoints(rows, history = null) {
    const nights = nightsWith(history, 'week');

    return periodSpan(rows, nights.map((night) => predictedWeek(night)), (week) => weeksAfter(week, 1)).map((week) => {
        const row = rows.find((each) => each.day === week);

        return {
            week: week,
            model: row ? scoreIn(row.score, 'loss') : null,
            noaa: row ? scoreIn(row.noaa, 'loss') : null,
            baseline: row ? scoreIn(row.baseline, 'loss') : null,
            usual: row ? scoreIn(row.usual, 'loss') : null,
            lastWeek: row ? scoreIn(row.last_week, 'loss') : null,
            alerts: row && Number.isFinite(row.alerts) ? row.alerts : null,
            version: row && row.version ? row.version : null,
        };
    });
}

//
// the points at the end of a chart by month or week not scored yet (#350,
// #370), each by its `key`: every one after the last one scored, or none where
// the newest is scored
//
function notInYet(points, key) {
    const last = points.map((point) => point.model !== null).lastIndexOf(true);

    return points.slice(last + 1).map((point) => point[key]);
}

/**
 * the months at the end of a home-values model's chart not scored on its hold
 * yet (#350): every month after the last one scored, up to the newest attempt's,
 * or none where the newest is scored.
 */
export function monthsNotIn(points) {
    return notInYet(points, 'month');
}

/**
 * the weeks at the end of a weather model's chart not scored yet (#370): every
 * week after the last one scored, up to the newest its history has a
 * prediction for, or none where the newest is scored.
 */
export function weeksNotIn(points) {
    return notInYet(points, 'week');
}

//
// the values' axis of a chart by month or week (#350, #370): from a round number
// under its lowest loss to one over its highest, a step further where a line
// would run along the chart's edge, in steps of 1, 2 or 5 of a power of ten --
// never under the step its losses print to, `least` -- so each value it names
// is one it stands at. `ticks` are the values it names, `domain` its two ends
//
function lossScale(values, least) {
    const drawn = values.filter(Number.isFinite);

    if (!drawn.length) {
        return { domain: [0, least], ticks: [0, least] };
    }

    const low = Math.min(...drawn);
    const high = Math.max(...drawn);
    const rough = Math.max(high - low, high / 10, least) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(least, rounded([1, 2, 5, 10].map((each) => each * power).find((each) => each >= rough)));
    let from = Math.floor(low / step + 1e-9) * step;
    let to = Math.ceil(high / step - 1e-9) * step;

    if (low - from < step / 5) {
        from = Math.max(from - step, 0);
    }

    if (to - high < step / 5) {
        to += step;
    }

    const ticks = [];

    for (let at = rounded(from); at <= to + step / 2; at = rounded(at + step)) {
        ticks.push(at);
    }

    return { domain: [rounded(from), rounded(to)], ticks: ticks };
}

/**
 * the month chart's values' axis (#350): from a round number under its lowest
 * loss to one over its highest, a step further where a line would run along the
 * chart's edge, in steps of 1, 2 or 5 of a power of ten -- never under the
 * 0.0001 a loss prints to -- so each value it names is one it stands at.
 * `ticks` are the values it names, `domain` its two ends.
 */
export function monthScale(values) {
    return lossScale(values, MONTH_LOSS_STEP);
}

/**
 * what the line under the month chart says of the month picked, `point`
 * (#350): what its prediction was made with and scored against, its loss and
 * the two simple guesses', over how many ZIP codes, and whether a new version
 * went live that month; or, where its result on `hold` is not in yet,
 * `waiting`, the morning it is scored. Each loss to four places, as a
 * home-values `task`'s prints.
 */
export function monthLine(point, name, hold, task = null, waiting = false) {
    const made = `Made with ${shortMonth(point.month)}’s values`;
    const ends = shortMonth(monthsAfter(point.month, monthsIn(hold)));

    if (point.model === null) {
        if (!waiting) {
            return `${made}: not scored.`;
        }

        const day = monthResultDay(point.month, hold);

        return `${made}: not in yet. It’s scored on ${nightName(day)}, ${day.slice(0, 4)}, once ${ends}’s values count.`;
    }

    const loss = (value) => formatScore(value, 'loss', task);
    const scores = [
        `${name} ${loss(point.model)}`,
        point.noChange === null ? null : `no change ${loss(point.noChange)}`,
        point.carried === null ? null : `last month’s change carried forward ${loss(point.carried)}`,
    ].filter(Boolean).join(', ');
    const zips = point.zips === null ? '' : `, over ${point.zips.toLocaleString('en-US')} ZIP codes`;
    let went = '';

    if (point.went !== null) {
        went = point.went ? ' A new version went live that month.' : ' The version in charge made it: that month’s attempt was kept back.';
    }

    return `${made}, scored against ${ends}’s: ${scores}${zips}.${went}`;
}

//
// which version made a week's prediction, `point`, as the line under the week
// chart says it (#370): its first version -- the first night in its history,
// `nights`, oldest first, that went live -- and otherwise as the line under the
// month chart says it, whether the night the prediction was made went live or
// was kept back: the newest night that predicted its week, the one the line
// dates it by -- see scores.js's madeDay and predictedWeek. Nothing where the
// history has no such night
//
function versionWords(point, nights) {
    const first = nights.find((night) => night.went_live === true);
    const night = nights.filter((each) => predictedWeek(each) === point.week).pop();

    if (first && (point.version ? point.version === first.version : night === first)) {
        return ' Its first version made it.';
    }

    if (!night) {
        return '';
    }

    return night.went_live ? ' A new version went live that night.' : ' The version in charge made it: that night’s attempt was kept back.';
}

//
// how many alerts the 48 states had in a week, `alerts`, as the line under the
// week chart says it (#370): ' The 48 states had 251 alerts that week.' --
// nothing for a week whose count the record doesn't give
//
function alertsWords(alerts) {
    if (alerts === null) {
        return '';
    }

    return ` The 48 states had ${alerts.toLocaleString('en-US')} ${alerts === 1 ? 'alert' : 'alerts'} that week.`;
}

/**
 * what the line under the week chart says of the week picked, `point` (#370):
 * the night its prediction was made, from the model's `history` -- 'Monday
 * night, Nov 30', or the first run's 'Saturday night, Dec 19' -- see
 * scores.js's madeDay and nightWords -- and the week it was for; its loss,
 * NOAA's outlook's on a chart with NOAA, `noaa`, and the baseline's, each to
 * three places, with which simple guess the baseline was that week, '(the usual
 * count)'; on a chart with NOAA, that NOAA issued no outlook for a week it has
 * none for; how many alerts the 48 states had that week; and which version made
 * it -- 'Its first version made it.' Where its result is not in yet, `waiting`,
 * the night it is scored, and of a week left out, that it wasn't.
 */
export function weekLine(point, name, waiting = false, history = null, noaa = false, since = null) {
    const made = `Made ${nightWords(madeDay(point.week, history, since))}, for ${weekSpan(point.week)}`;

    if (point.model === null) {
        return waiting
            ? `${made}: not in yet. It’s scored on ${nightWords(weekScored(point.week))}, once that week is over.`
            : `${made}: not scored.`;
    }

    const loss = (value) => formatScore(value, 'loss', WEATHER);
    const guess = guessWords(baselineGuess(point.usual, point.lastWeek));
    const scores = [
        `${name} ${loss(point.model)}`,
        noaa && point.noaa !== null ? `${NOAA_NAME} ${loss(point.noaa)}` : null,
        point.baseline === null ? null : `baseline ${loss(point.baseline)}${guess ? ` (${guess})` : ''}`,
    ].filter(Boolean).join(', ');
    const outlook = noaa && point.noaa === null ? ' NOAA issued no outlook for that week.' : '';

    return `${made}: ${scores}.${outlook}${alertsWords(point.alerts)}${versionWords(point, nightsWith(history, 'week'))}`;
}

//
// what the week chart says in place of its chart before any week is scored
// (#370), from the first night in its history, `nights`, oldest first, as the
// page's Loss card says when its first week is scored: the night it ran, the
// week it predicts -- see scores.js's predictedWeek -- and the night that week
// is scored; or, without a night, that no week is scored yet
//
function firstWeekLine(nights) {
    if (!nights.length) {
        return 'No weeks scored yet.';
    }

    const [first] = nights;
    const week = predictedWeek(first);

    return `No weeks scored yet. Its first prediction, made ${nightWords(first.day)}, is for ${weekSpan(week)}, and is scored on ${nightWords(weekScored(week))}.`;
}

/**
 * a month's name under the month chart (#350), in the middle of its band: its
 * short name, in bold where it is the month `picked`, and its year under the
 * first and under each January.
 */
export function MonthTick({ x, y, index, payload, picked, colors }) {
    if (!payload || !Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
    }

    const [short, year] = shortMonth(payload.value).split(' ');

    return (
        <g className='model-month-tick'>
            <text x={x} y={y} dy={11} textAnchor='middle' fill={colors.ink} fontSize={12} fontWeight={payload.value === picked ? 600 : 400}>
                {short}
            </text>
            {index === 0 || payload.value.slice(5, 7) === '01'
                ? <text x={x} y={y} dy={26} textAnchor='middle' fill={colors.muted} fontSize={11}>{year}</text>
                : null}
        </g>
    );
}

MonthTick.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    index: PropTypes.number,
    payload: PropTypes.object,
    picked: PropTypes.string.isRequired,
    colors: PropTypes.object.isRequired,
};

/**
 * a week's name under the week chart (#370), in the middle of its band: the
 * Monday it starts, 'Nov 16', in gray, and in the page's ink and bold where it
 * is the week `picked`.
 */
export function WeekTick({ x, y, payload, picked, colors }) {
    if (!payload || !Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
    }

    const on = payload.value === picked;

    return (
        <g className='model-week-tick'>
            <text x={x} y={y} dy={11} textAnchor='middle' fill={on ? colors.ink : colors.muted} fontSize={12} fontWeight={on ? 600 : 400}>
                {shortDay(payload.value)}
            </text>
        </g>
    );
}

WeekTick.propTypes = MonthTick.propTypes;

//
// what a chart's axis of weeks is, under their names (#370): from the plot's
// left, on the second line of the axis, where a month chart names a year.
// Recharts hands it the axis's box, `viewBox`, as it does an axis's label
//
export function AxisCaption({ viewBox, text, color }) {
    return (
        <text className='model-axis-caption' x={viewBox.x} y={viewBox.y + viewBox.height - 6} fill={color} fontSize={12}>
            {text}
        </text>
    );
}

AxisCaption.propTypes = {
    viewBox: PropTypes.object,
    text: PropTypes.string.isRequired,
    color: PropTypes.string.isRequired,
};

/**
 * the tick for a month whose attempt went live (#350): a short upright line
 * hanging under the foot of the plot, between its axis and the month's name,
 * where a night's stands on the foot inside the plot -- see FootTick.
 */
export function MonthWentLiveTick({ x1, y1, y2, color }) {
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(y2)) {
        return null;
    }

    const top = Math.max(y1, y2) + MONTH_TICK_GAP;

    return (
        <line
            className='model-went-live'
            x1={x1}
            x2={x1}
            y1={top}
            y2={top + MONTH_TICK_LENGTH}
            stroke={color}
            strokeWidth={2}
            strokeLinecap='round'
        />
    );
}

MonthWentLiveTick.propTypes = WentLiveTick.propTypes;

//
// the months or weeks as buttons, over their names under the chart (#350,
// #370), as the attempts' nights are -- see attempts-chart.jsx's NightAxis: each
// of `keys` picks its own under the pointer, at a tap or a click, and from the
// keyboard, which reaches the one picked by Tab and moves along them by the
// arrow keys, Home and End. Each is as wide as its band in the chart over it, to
// the chart's right margin, `right`, and the one picked is tinted. Their group
// is named `label`, and each button `name(key)`
//
export function PeriodAxis({ keys, picked, onPick, right, label, name }) {
    const buttons = useRef([]);
    const at = keys.indexOf(picked);

    const move = (event) => {
        const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: keys.length - 1 }[event.key];

        if (to === undefined) {
            return;
        }

        event.preventDefault();

        const next = Math.min(Math.max(to, 0), keys.length - 1);

        onPick(keys[next]);
        buttons.current[next].focus();
    };

    return (
        <div className='model-nights model-months' role='group' aria-label={label} style={{ right: right }}>
            {keys.map((key, index) => (
                <button
                    key={key}
                    ref={(button) => {
                        buttons.current[index] = button;
                    }}
                    type='button'
                    className='model-night model-month'
                    tabIndex={index === at ? 0 : -1}
                    aria-pressed={index === at}
                    aria-label={name(key)}
                    onClick={() => onPick(key)}
                    onFocus={() => onPick(key)}
                    onMouseEnter={() => onPick(key)}
                    onKeyDown={move}
                />
            ))}
        </div>
    );
}

PeriodAxis.propTypes = {
    keys: PropTypes.arrayOf(PropTypes.string).isRequired,
    picked: PropTypes.string.isRequired,
    onPick: PropTypes.func.isRequired,
    right: PropTypes.number.isRequired,
    label: PropTypes.string.isRequired,
    name: PropTypes.func.isRequired,
};

//
// the month chart's buttons' names (#350): their group's, and each month's
//
const MONTH_BUTTONS = 'Months the predictions were made with';

function monthButton(month) {
    return `Prediction made with ${shortMonth(month)}’s values`;
}

/**
 * the months as buttons, over their names under the month chart (#350), as the
 * attempts' nights are -- see attempts-chart.jsx's NightAxis: each picks its
 * month under the pointer, at a tap or a click, and from the keyboard, which
 * reaches the month picked by Tab and moves along them by the arrow keys, Home
 * and End. Each is as wide as its month's band in the chart over it, to the
 * chart's right margin, `right`, and the one picked is tinted. The week chart's
 * are the same buttons, named by their weeks (#370) -- see PeriodAxis.
 */
export function MonthAxis({ months, picked, onPick, right }) {
    return <PeriodAxis keys={months} picked={picked} onPick={onPick} right={right} label={MONTH_BUTTONS} name={monthButton} />;
}

MonthAxis.propTypes = {
    months: PropTypes.arrayOf(PropTypes.string).isRequired,
    picked: PropTypes.string.isRequired,
    onPick: PropTypes.func.isRequired,
    right: PropTypes.number.isRequired,
};

//
// a line of a chart by month or week as its legend draws it (#350, #370): the
// model's, with its dot; a simple guess's, dashed or dotted, or a week's
// baseline, dashed, its dashes shorter on the shorter mark; and NOAA's
// outlook's, solid in a color of its own
//
function GuessMark({ kind, colors }) {
    const shapes = {
        model: (
            <>
                <line x1='1' y1='6' x2='17' y2='6' stroke={colors.better} strokeWidth='2.5' />
                <circle cx='9' cy='6' r='3' fill={colors.better} />
            </>
        ),
        dashed: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.baseline} strokeWidth='2' strokeDasharray={DASHED_MARK} />,
        dotted: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.carried} strokeWidth='2' strokeDasharray={DOTTED_MARK} strokeLinecap='round' />,
        outlook: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.noaa} strokeWidth='2' />,
    };

    return (
        <svg className='model-mark' width='18' height='12' viewBox='0 0 18 12' aria-hidden='true'>
            {shapes[kind]}
        </svg>
    );
}

GuessMark.propTypes = {
    kind: PropTypes.oneOf(['model', 'dashed', 'dotted', 'outlook']).isRequired,
    colors: PropTypes.object.isRequired,
};

//
// the order a chart by month or week draws its lines in, by how each is drawn,
// the lowest first (#370): the simple guesses, or a week's baseline, at the
// back, NOAA's outlook over them, beside the model's, and the model's over
// every other
//
const DRAWN = ['dashed', 'dotted', 'outlook', 'model'];

//
// whether a line's value at the point `at` stands alone (#370): one it has, at
// a point between two it has none at, where a line that breaks has nothing to
// join it to
//
function standsAlone(points, key, at) {
    const has = (index) => Boolean(points[index]) && points[index][key] !== null;

    return has(at) && !has(at - 1) && !has(at + 1);
}

//
// one of a chart's lines, `line`, as it is drawn (#350, #370): the model's with
// a dot each month or week; a simple guess's, dashed or dotted, or a week's
// baseline, dashed; each joined across a point it has no value at -- but NOAA's
// outlook's, which breaks at a week NOAA issued no outlook for, with a dot at a
// week standing alone
//
function drawnLine(line, colors, points) {
    const styles = {
        model: {
            stroke: colors.better,
            strokeWidth: 2.5,
            strokeLinejoin: 'round',
            dot: { r: 3.5, fill: colors.better, stroke: colors.page, strokeWidth: 1.5 },
            connectNulls: true,
        },
        dashed: { stroke: colors.baseline, strokeWidth: 2, strokeDasharray: PAGE_DASH, dot: false, connectNulls: true },
        dotted: { stroke: colors.carried, strokeWidth: 2, strokeDasharray: DOTTED_DASH, strokeLinecap: 'round', dot: false, connectNulls: true },
        outlook: {
            stroke: colors.noaa,
            strokeWidth: 2,
            dot: (dot) => (standsAlone(points, line.key, dot.index)
                ? <circle key={dot.key} className='model-lone-dot' cx={dot.cx} cy={dot.cy} r={LONE_DOT} fill={colors.noaa} />
                : null),
            connectNulls: false,
        },
    };

    return <Line key={line.key} dataKey={line.key} isAnimationActive={false} {...styles[line.style]} />;
}

/**
 * each line's name at its end, beside the last month scored, `at` (#350), as
 * the chart's own key: the model's, 'No change' and 'Carried forward', each a
 * little past its line's last dot, and no nearer the next one over or under it
 * than a line of text. Recharts hands it where it drew each line, in
 * `formattedGraphicalItems`; a line with no value that month has no name. The
 * week chart's are the model's, 'NOAA' where it has NOAA, and 'Baseline'
 * (#370), and with `fit` each stands only where it ends before the plot's right
 * edge, from the plot's box recharts hands it, `offset`: the week chart keeps
 * no room past its plot for them, so it runs as wide as the page's other charts.
 */
export function MonthEnds({ formattedGraphicalItems = [], ends, at, color, fit = false, offset = null }) {
    const edge = fit && offset ? offset.left + offset.width : null;
    const spots = ends
        .map((end) => {
            const drawn = formattedGraphicalItems.find((item) => item.item.props.dataKey === end.key);
            const spot = drawn ? drawn.props.points[at] : null;

            return spot && Number.isFinite(spot.y) ? { key: end.key, label: end.label, x: spot.x, y: spot.y } : null;
        })
        .filter((spot) => spot && (edge === null || spot.x + END_GAP + spot.label.length * LABEL_CHAR <= edge))
        .sort((a, b) => a.y - b.y);
    const placed = spots.reduce((done, spot) => {
        const over = done[done.length - 1];

        return done.concat([{ ...spot, y: over && spot.y - over.y < END_SPACING ? over.y + END_SPACING : spot.y }]);
    }, []);

    return (
        <g className='model-month-ends'>
            {placed.map((spot) => (
                <text key={spot.key} x={spot.x + END_GAP} y={spot.y + 4} fill={color} fontSize={12}>
                    {spot.label}
                </text>
            ))}
        </g>
    );
}

MonthEnds.propTypes = {
    formattedGraphicalItems: PropTypes.array,
    ends: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
    })).isRequired,
    at: PropTypes.number.isRequired,
    color: PropTypes.string.isRequired,
    fit: PropTypes.bool,
    offset: PropTypes.shape({
        left: PropTypes.number,
        width: PropTypes.number,
    }),
};

//
// a period, as the one chart of a track record by month or week takes it
// (#370) -- see PeriodChart -- made for a home-values model's months by
// monthPeriod and for a weather model's weeks by weekPeriod:
//
//     id          what the reader's pick is kept for: a new one, as a month
//                 hold picked over the page, starts again from the newest point
//                 scored
//     key         the field of each of its points that names it, and its axis
//     className   the card's own class, beside the track record's
//     title       the card's title; and none(points), what it says in place
//                 of its chart before any point is scored
//     about       the line under the title
//     lines       its lines, in the legend's order: each the field of a point
//                 it draws, `key`; how it is drawn, `style` -- see GuessMark
//                 and drawnLine; its name in the legend, `label`, and at its end
//                 and over its column of numbers, `end`; and what that column
//                 says of a scored point it has no value at, `missing`
//     step        the least step of its values' axis, and format(value), how
//                 a loss prints
//     tickRoom    the height its went-live ticks take from its plot
//     Tick        a point's name under the axis, its text tickName(key); and
//                 caption, what the axis is, under them, or none
//     describe    the chart in words, from its points scored
//     buttons     its buttons' group's name, and button(key), each one's
//     line        what the line under the chart says of the point picked,
//                 line(point, waiting); and note, a line under it, or none
//     numbers     its table's name; made and against, its first two columns,
//                 each a label and a cell(key); and count, its last, by its
//                 field: how many places each was scored over, or a week's
//                 alerts
//     fitEnds     whether its lines' names stand only where they fit in its
//                 plot, which keeps the right margin of every other chart on
//                 the page, rather than in room kept for them at its right: the
//                 week chart's (#370) -- see MonthEnds
//

//
// a home-values model's months (#350), on `hold` -- one of its months, and the
// first where it is handed another, as the page's own is -- and its losses
// printed to four places, as a home-values task's are, whatever `task` it is
// handed
//
function monthPeriod(name, hold, task) {
    const held = isMonthHold(hold) ? hold : MONTH_HOLDS[0].days;
    const home = task || { id: HOME_VALUES };
    const scoredWith = (point) => shortMonth(monthsAfter(point, monthsIn(held)));

    return {
        id: held,
        key: 'month',
        className: 'model-month-track',
        title: trackTitle('loss', held),
        none: (points) => firstMonthLine(held, points.length ? points[0].month : null),
        about: `${trackLine(home, held)} Pick a month to see its numbers.`,
        lines: [
            { key: 'model', style: 'model', label: `${name}, each month`, end: name },
            { key: 'noChange', style: 'dashed', label: 'No change', end: 'No change' },
            { key: 'carried', style: 'dotted', label: 'Last month’s change carried forward', end: 'Carried forward' },
        ],
        step: MONTH_LOSS_STEP,
        format: (value) => formatScore(value, 'loss', home),
        tickRoom: MONTH_TICK_ROOM,
        Tick: MonthTick,
        tickName: (month) => shortMonth(month).split(' ')[0],
        caption: null,
        describe: (scored) => {
            const newest = scored[scored.length - 1];
            const span = scored.length === 1
                ? `the prediction made with ${shortMonth(newest.month)}’s values`
                : `the predictions made with ${shortMonth(scored[0].month)}’s to ${shortMonth(newest.month)}’s values`;

            return `Loss of ${name} and the two simple guesses${onThe(held)}, for ${span}. Lower is better. The numbers are in the table below.`;
        },
        buttons: MONTH_BUTTONS,
        button: monthButton,
        line: (point, waiting) => monthLine(point, name, held, home, waiting),
        note: null,
        numbers: `Loss${namedHold(held)}, track record`,
        made: { label: 'Made with', cell: shortMonth },
        against: { label: 'Scored against', cell: scoredWith },
        count: { key: 'zips', label: 'ZIP codes' },
    };
}

//
// a weather model's weeks (#370), from its `history`, each a week's loss, then
// NOAA's outlook's where the chart has NOAA, `noaa`, then the baseline's -- the
// better of the two simple guesses each week, dashed as every model's baseline
// is -- each printed to three places. Its note under the chart is NOAA_NOTE
// alone where it has NOAA, as that says which days the model looks at too, and
// WEEK_NOTE alone where it hasn't. Without NOAA nothing on the card names it:
// no line, name, column or note. `since` is the listing's night its live
// version went live, the first run's while its first version is live, the
// night of the first week's prediction where the history has none -- see
// scores.js's madeDay
//
function weekPeriod(name, history, noaa, since) {
    const nights = nightsWith(history, 'week');
    const outlook = noaa ? [{ key: 'noaa', style: 'outlook', label: NOAA_NAME, end: NOAA_END, missing: 'no outlook' }] : [];

    return {
        id: WEATHER_ALERTS,
        key: 'week',
        className: 'model-week-track',
        title: TITLE,
        none: () => firstWeekLine(nights),
        about: `Each Monday’s prediction, scored once its week is over, beside ${noaa ? `${NOAA_NAME} and ` : ''}the baseline. Pick a week to see its numbers.`,
        lines: [
            { key: 'model', style: 'model', label: `${name}, each week`, end: name },
            ...outlook,
            { key: 'baseline', style: 'dashed', label: WEEK_BASELINE, end: BASELINE_END },
        ],
        step: WEEK_LOSS_STEP,
        format: (value) => formatScore(value, 'loss', WEATHER),
        tickRoom: 0,
        Tick: WeekTick,
        tickName: shortDay,
        caption: WEEK_CAPTION,
        describe: (scored) => `Weekly loss of ${noaa ? `${name}, ${NOAA_NAME}` : name} and the baseline, for ${weeksSpan(scored[0].week, scored[scored.length - 1].week)}. Lower is better. The numbers are in the table below.`,
        buttons: 'Weeks the predictions were for',
        button: (week) => `Prediction for ${weekSpan(week)}`,
        line: (point, waiting) => weekLine(point, name, waiting, history, noaa, since),
        note: noaa ? NOAA_NOTE : WEEK_NOTE,
        numbers: 'Loss, track record',
        made: { label: 'Made', cell: (week) => shortDay(madeDay(week, history, since)) },
        against: { label: 'Week scored', cell: weekSpan },
        count: { key: 'alerts', label: 'Alerts' },
        fitEnds: true,
    };
}

/**
 * a model's track record by month or by week on its own page (#350, #370): the
 * month chart made to take a period, `period` -- see monthPeriod and weekPeriod
 * -- so one chart draws both, on an axis of its `points`, from its first scored
 * to its newest attempt's -- see monthPoints and weekPoints. Each point's loss
 * is a line with a dot, beside a line for each it is set against, the model's
 * name and theirs at their ends on a wide screen. A tick hangs under the axis at
 * each month whose attempt went live, over its name, and the points not scored
 * yet lie under a light band, 'Not in yet'. The point picked -- the newest
 * scored, until the reader points at, taps or tabs to another -- is tinted, and
 * the line under the chart gives its numbers.
 *
 * Where no point is scored, the card says when the first comes in in place of
 * its chart.
 */
function PeriodChart({ period, points }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');
    const { key } = period;

    //
    // the point the reader picked, and the period's id they picked it on: a
    // hold picked over a month chart starts again from its own newest month, so
    // the reader's month is let go as the page moves to another
    //
    const [chosen, setChosen] = useState({ id: period.id, at: null });

    if (chosen.id !== period.id) {
        setChosen({ id: period.id, at: null });
    }
    const scored = points.filter((point) => point.model !== null);

    if (!scored.length) {
        return <TrackNone title={period.title} message={period.none(points)} />;
    }

    const keys = points.map((point) => point[key]);
    const newest = scored[scored.length - 1];

    //
    // the point picked: the reader's, while it is on the chart, and the newest
    // scored otherwise
    //
    const picked = keys.includes(chosen.at) ? chosen.at : newest[key];
    const pick = (at) => {
        if (at && at !== picked) {
            setChosen({ id: period.id, at: at });
        }
    };

    //
    // the point under the pointer picked on a wide screen, and the point tapped
    // on a phone, as the attempts' nights are: the line under the chart, rather
    // than a popup, says its numbers
    //
    const events = phone
        ? { onClick: (state) => pick(state.activeLabel) }
        : { onMouseMove: (state) => pick(state.activeLabel) };

    const waiting = notInYet(points, key);
    const went = points.filter((point) => point.went).map((point) => point[key]);
    const scale = lossScale(points.flatMap((point) => period.lines.map((line) => point[line.key])), period.step);

    //
    // what a line's column of numbers says of a point (#370): its value; and
    // where it has none, the model's that the point is not in yet, or for a
    // point scored, what the line says of one it has no value at -- NOAA's,
    // that NOAA issued no outlook
    //
    const cellOf = (line, point) => {
        if (point[line.key] !== null) {
            return period.format(point[line.key]);
        }

        if (line.style === 'model') {
            return waiting.includes(point[key]) ? 'not in yet' : '';
        }

        return point.model === null ? '' : line.missing || '';
    };

    //
    // each line's name at its end, on a wide screen, in room kept for the
    // longest at the chart's right -- see MonthEnds -- or, on the week chart,
    // which keeps none so it runs the width of its card as the page's other
    // charts do (#370), where each fits in its plot. A phone's chart, narrow,
    // names them in the line under it
    //
    const ends = period.lines.map((line) => ({ key: line.key, label: line.end }));
    const right = phone || period.fitEnds ? RIGHT_MARGIN : END_ROOM + Math.ceil(Math.max(...ends.map((end) => end.label.length)) * LABEL_CHAR);

    return (
        <section className={`model-card model-track ${period.className}`} aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={period.title} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
                {folds.track ? null : (
                    <>
                        <p className='model-card-sub'>{period.about}</p>
                        <ul className='model-legend' aria-label='Legend'>
                            {period.lines.map((line) => (
                                <li key={line.key}>
                                    <GuessMark kind={line.style} colors={colors} />
                                    <span>{line.label}</span>
                                </li>
                            ))}
                            {went.length
                                ? (
                                    <li>
                                        <Mark kind='tick' color={colors.live} />
                                        <span>New version went live</span>
                                    </li>
                                ) : null}
                            {waiting.length
                                ? (
                                    <li>
                                        <Mark kind='band' color={colors.muted} />
                                        <span>Not in yet</span>
                                    </li>
                                ) : null}
                            <li className='model-legend-note'>{axisNote('loss')}</li>
                        </ul>
                    </>
                )}
            </div>
            {folds.track ? null : (
                <>
                    <div className='model-chart-frame'>
                        <div className='model-chart' role='img' aria-label={period.describe(scored)}>
                            <ResponsiveContainer width='100%' height={HEIGHT + PERIOD_AXIS_HEIGHT}>
                                <ComposedChart data={points} margin={{ top: 12, right: right, bottom: 4, left: 0 }} {...events}>
                                    <CartesianGrid stroke={colors.grid} vertical={false} />
                                    <XAxis
                                        dataKey={key}
                                        {...axisStyle(colors)}
                                        height={period.tickRoom + PERIOD_AXIS_HEIGHT}
                                        tickMargin={2 + period.tickRoom}
                                        minTickGap={tickGap(phone)}
                                        tick={(props) => <period.Tick {...props} picked={picked} colors={colors} />}
                                        tickFormatter={period.tickName}
                                        label={period.caption ? <AxisCaption text={period.caption} color={colors.muted} /> : undefined}
                                    />
                                    <YAxis
                                        {...valueAxis(phone, colors)}
                                        domain={scale.domain}
                                        ticks={scale.ticks}
                                        interval={0}
                                        reversed
                                        tickFormatter={period.format}
                                    />
                                    {BANDS}
                                    {/*
                                      * the picked period's tint and the Not in yet band are
                                      * kept, not dropped, where the newest period's right
                                      * edge -- its left edge plus a period's width -- lands
                                      * a hair past the plot's, as it does on some widths:
                                      * 588.0000000000001 of 588 (#370)
                                      */}
                                    <ReferenceArea
                                        className='model-month-picked'
                                        x1={picked}
                                        x2={picked}
                                        ifOverflow='hidden'
                                        fill={colors.better}
                                        fillOpacity={PICKED_OPACITY}
                                        stroke='none'
                                    />
                                    {waiting.length
                                        ? (
                                            <ReferenceArea
                                                x1={waiting[0]}
                                                x2={waiting[waiting.length - 1]}
                                                ifOverflow='hidden'
                                                shape={(props) => <ShadedBand {...props} className='model-not-in' label='Not in yet' color={colors.muted} ink={colors.ink} foot />}
                                            />
                                        ) : null}
                                    {period.lines
                                        .slice()
                                        .sort((a, b) => DRAWN.indexOf(a.style) - DRAWN.indexOf(b.style))
                                        .map((line) => drawnLine(line, colors, points))}
                                    {went.map((at) => (
                                        <ReferenceLine
                                            key={at}
                                            x={at}
                                            shape={(props) => <MonthWentLiveTick {...props} color={colors.live} />}
                                        />
                                    ))}
                                    {phone ? null : <Customized component={<MonthEnds ends={ends} at={points.indexOf(newest)} color={colors.ink} fit={Boolean(period.fitEnds)} />} />}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <PeriodAxis keys={keys} picked={picked} onPick={pick} right={right} label={period.buttons} name={period.button} />
                    </div>
                    <p className='model-month-readout' aria-live='polite'>
                        {period.line(points.find((point) => point[key] === picked), waiting.includes(picked))}
                    </p>
                    {period.note ? <p className='model-chart-note'>{period.note}</p> : null}
                    <Numbers
                        label={period.numbers}
                        columns={[
                            { key: 'made', label: period.made.label, text: true },
                            { key: 'against', label: period.against.label, text: true },
                            ...period.lines.map((line) => ({ key: line.key, label: line.end })),
                            { key: 'count', label: period.count.label },
                            ...(went.length ? [{ key: 'went', label: 'New version', text: true }] : []),
                        ]}
                        rows={points.slice().reverse().map((point) => {
                            const count = point[period.count.key];
                            const row = {
                                key: point[key],
                                made: period.made.cell(point[key]),
                                against: period.against.cell(point[key]),
                                count: count === null ? '' : count.toLocaleString('en-US'),
                                went: point.went ? 'went live' : '',
                            };

                            period.lines.forEach((line) => {
                                row[line.key] = cellOf(line, point);
                            });

                            return row;
                        })}
                    />
                </>
            )}
        </section>
    );
}

PeriodChart.propTypes = {
    //
    // see monthPeriod and weekPeriod
    //
    period: PropTypes.object.isRequired,
    points: PropTypes.array.isRequired,
};

/**
 * a home-values model's track record, by month, on its own page (#350), in
 * place of the track record of days: under a title naming the hold, as 'Track
 * record, 3-month hold: Loss', each month's loss on the hold as a line with a
 * dot, beside a line for each simple guess, on an axis of months from its first
 * scored to its newest attempt's. A tick hangs under the axis at each month
 * whose attempt went live, over its name, and the months not scored on the
 * hold yet lie under a light band, 'Not in yet'. The month picked -- the
 * newest scored on the hold, until the reader points at, taps or tabs to
 * another -- is tinted, and the line under the chart gives its numbers, each
 * loss to four places.
 *
 * Where no month is scored on the hold, the card says when the first comes in
 * in place of its chart, as the page does before it hands the card a record.
 *
 * It is the one chart by period, on a period of months (#370) -- see
 * PeriodChart and monthPeriod.
 */
export function MonthTrackChart({ name, rows, hold, history = null, task = null }) {
    const period = monthPeriod(name, hold, task);

    return <PeriodChart period={period} points={monthPoints(rows, period.id, history)} />;
}

MonthTrackChart.propTypes = {
    name: PropTypes.string.isRequired,
    //
    // the model's track record, a row per month, oldest first -- see
    // worker/model/report.js
    //
    rows: PropTypes.array.isRequired,
    //
    // the month hold picked over the page: '1m', '3m' or '12m'
    //
    hold: PropTypes.string,
    //
    // its history, for the months whose attempt went live: undefined while it
    // is on its way, and null where it could not be had
    //
    history: PropTypes.array,
    //
    // its task, Home values, whose losses print to four places
    //
    task: PropTypes.object,
};

/**
 * a weather model's track record, by week, on its own page (#370): the month
 * chart on a period of weeks -- see PeriodChart and weekPeriod -- titled
 * 'Track record'. Each week's loss is a line with a dot, beside the baseline's,
 * dashed, the better of the two simple guesses each week, as every other model's
 * is, and where the page shows NOAA's outlook, `noaa`, and any week of its
 * record has it, NOAA's line, solid in a color of its own, which breaks at a
 * week NOAA issued no outlook for -- on an axis of the weeks scored, each by its
 * Monday, from the first scored to the newest its history has a prediction for.
 * The weeks predicted but not over yet lie under a light band, 'Not in yet'. The
 * week picked -- the newest scored, until the reader points at, taps or tabs to
 * another -- is tinted, and the line under the chart gives its numbers, each
 * loss to three places, with a note under it of the weeks the model learns from
 * and predicts -- or, where it draws NOAA's line, of those and the days NOAA's
 * outlook is for, in its place -- see scores.js's WEEK_NOTE and NOAA_NOTE. The
 * chart runs the whole width of its card, as the page's other charts do.
 *
 * Where no week is scored, the card says when the first is, from its history.
 */
export function WeekTrackChart({ name, rows, history = null, since = null, noaa = false }) {
    const points = weekPoints(rows, history);
    const outlook = noaa && points.some((point) => Number.isFinite(point.noaa));

    return <PeriodChart period={weekPeriod(name, history, outlook, since)} points={points} />;
}

WeekTrackChart.propTypes = {
    name: PropTypes.string.isRequired,
    //
    // the model's track record, a row per scored week, oldest first -- see
    // worker/model/report.js
    //
    rows: PropTypes.array.isRequired,
    //
    // its history, a row per night it ran -- each Monday night, and its first
    // run on a Saturday -- oldest first, each night's `week` the newest week it
    // learned from: for the weeks predicted but not scored yet, the night each
    // week's prediction was made and the version that made it -- see
    // scores.js's predictedWeek and madeDay. Undefined while it is on its way,
    // and null where it could not be had
    //
    history: PropTypes.array,
    //
    // the listing's night its live version went live, 'YYYY-MM-DD', its
    // `live.since`: while the history is on its way, or where it could not be
    // had, the night a week was made on where it falls in the week before it,
    // as the first run's, a Friday, does -- see scores.js's madeDay
    //
    since: PropTypes.string,
    //
    // whether the page shows NOAA's outlook (#370): only once the summary's
    // NOAA loss is a number -- see scores.js's noaaOf. Without it, the chart
    // draws no NOAA's line, whatever NOAA's losses the track record has
    //
    noaa: PropTypes.bool,
};

//
// the Against card's two charts' heights, in px (#350): its lines' with the
// days' names under them, and its bars' with none
//
const AGAINST_HEIGHT = 250;
const AGAINST_GAP_HEIGHT = 110;

//
// the Against card's two charts are one axis of days: pointing at a day on one
// points at it on the other
//
const AGAINST_SYNC = 'model-against';

//
// each day's bar about two-thirds as wide as its day, and no wider than 20px
// (#350), its corners rounded 2px as every bar on the model pages is -- see
// attempts-chart.jsx
//
const BAR_GAP = '36%';
const BAR_WIDEST = 20;

//
// how much of the better color tints the last days the card's count is over,
// behind its bars (#350) -- see '.model-against-window'
//
const WINDOW_OPACITY = 0.08;

//
// what a day predicted before the rates says in its popups (#350)
//
const BEFORE_NOTE = 'Predicted before the rates: left out of the count';

/**
 * the days a rates model, `rows`, and its twin, `twinRows`, were both scored on
 * `score` on `hold` (#350), oldest first: each with both models' scores, `mine`
 * and `theirs`, and their averages over the last `days` such days, over `count`
 * of them, `mineAverage` and `theirsAverage`; how much better this one did,
 * `gap`, and how it stands, `stands` -- better, worse or level, as the pages
 * print it -- with its bar, `bar`, none where the two were level; and whether
 * the version that predicted it read the rates, `rates`, from its night in the
 * model's history, `history`.
 *
 * The days that read them are those the card counts. For a model set beside the
 * one it starts from (#361) that is `every` day, whatever its history says.
 */
export function againstPoints(rows, twinRows, history, score, hold = null, days = WINDOW, task = null, every = false) {
    const column = columnOf(score, hold);
    const reading = withRatesDays(rows, history);
    const theirs = {};

    twinRows.forEach((row) => {
        theirs[row.day] = scoreIn(row.score, column);
    });

    const both = rows
        .filter((row) => scoreIn(row.score, column) !== null && Number.isFinite(theirs[row.day]))
        .sort((a, b) => a.day.localeCompare(b.day));
    const mine = both.map((row) => scoreIn(row.score, column));
    const their = both.map((row) => theirs[row.day]);
    const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

    return both.map((row, at) => {
        const from = Math.max(0, at + 1 - days);
        const gap = betterBy(mine[at], their[at], score);
        const stands = standing(gap, score, task);

        return {
            day: row.day,
            mine: mine[at],
            theirs: their[at],
            count: at + 1 - from,
            mineAverage: average(mine.slice(from, at + 1)),
            theirsAverage: average(their.slice(from, at + 1)),
            gap: gap,
            stands: stands,
            bar: stands === 'level' ? null : gap,
            rates: every || reading.includes(row.day),
        };
    });
}

/**
 * what the Against card says over its charts (#350): on how many of the last
 * `days` scored days predicted with the rates this model beat its twin, `twin`,
 * and by how much on average -- 'Beat tables-gnn on 13 of the last 20 scored
 * days, by 0.002 on average.' once there are `days` of them, and on how many of
 * all of them while there are fewer. Null where no day was predicted with the
 * rates.
 *
 * A model set beside the one it starts from (#361) is named, `name`:
 * 'tables-gnn-prices beat tables-gnn on 16 of the last 20 scored days, and by
 * 0.001 on average.', or 'on 2 of 3 scored days so far'.
 */
export function againstVerdict(points, twin, score, days = WINDOW, task = null, name = null) {
    const read = points.filter((point) => point.rates);
    const counted = read.slice(-days);

    if (!counted.length) {
        return null;
    }

    const wins = counted.filter((point) => point.stands === 'better').length;
    const average = counted.reduce((sum, point) => sum + point.gap, 0) / counted.length;
    const size = formatGap(average, score, task);
    const of = read.length >= days
        ? `the last ${days} scored days`
        : `${name ? '' : 'its '}${counted.length} scored ${counted.length === 1 ? 'day' : 'days'} so far`;
    const tail = {
        better: `, ${name ? 'and ' : ''}by ${size} on average.`,
        worse: `, but did ${size} worse on average.`,
        level: ', and the two were level on average.',
    }[standing(average, score, task)];

    return `${name ? `${name} beat` : 'Beat'} ${twin} on ${wins} of ${of}${tail}`;
}

//
// the least difference a score prints as more than level (#350): 0.001 of a
// loss, a tenth of a point of a share, a tenth of a count -- so the bars' axis
// never names one value as another
//
function printedStep(score, task) {
    return [0.0001, 0.001, 0.01, 0.1, 1].find((step) => standing(step, score, task) !== 'level');
}

/**
 * the axis of the Against card's bars (#350): as far above zero as below, a
 * little past its tallest bar, `reach`, and naming zero and a round number each
 * way, `ticks` -- 1, 2 or 5 of a power of ten, and never less than the score
 * prints to.
 */
export function gapScale(points, score, task = null) {
    const unit = printedStep(score, task);
    const rough = Math.max(unit, ...points.map((point) => Math.abs(point.bar)));
    const power = 10 ** Math.floor(Math.log10(rough) + 1e-9);
    const tick = Math.max(unit, rounded([5, 2, 1].map((each) => each * power).find((each) => each <= rough)));

    return { reach: rounded(rough * 1.15), ticks: [-tick, 0, tick] };
}

//
// the same axis in words (#361), as the attempts' bars have theirs: 'better' at
// its top and 'worse' at its foot, and nothing at zero
//
function gapWord(value) {
    if (value > 0) {
        return 'better';
    }

    return value < 0 ? 'worse' : '';
}

//
// the runs of days in a row predicted before the rates (#350), each from its
// first day, `from`, to its last, `to`, for a band over each
//
function beforeRuns(points) {
    return points.reduce((runs, point, at) => {
        if (point.rates) {
            return runs;
        }

        const last = runs[runs.length - 1];

        if (last && last.end === at - 1) {
            return runs.slice(0, -1).concat([{ ...last, end: at, to: point.day }]);
        }

        return runs.concat([{ from: point.day, to: point.day, end: at }]);
    }, []);
}

//
// the light block behind the Against card's bars over the last days its count
// is over (#350), tinted as '.model-against-window' says, and in a faint better
// color before the stylesheet is in
//
function WindowBand({ x, y, width, height, color }) {
    return <rect className='model-against-window' x={x} y={y} width={width} height={height} fill={color} fillOpacity={WINDOW_OPACITY} />;
}

WindowBand.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    width: PropTypes.number,
    height: PropTypes.number,
    color: PropTypes.string.isRequired,
};

//
// the same block in the legend under the bars (#350)
//
function WindowMark({ color }) {
    return (
        <svg className='model-mark' width='16' height='12' viewBox='0 0 16 12' aria-hidden='true'>
            <rect className='model-against-window' x='1' y='1' width='14' height='10' fill={color} fillOpacity={WINDOW_OPACITY} />
        </svg>
    );
}

WindowMark.propTypes = {
    color: PropTypes.string.isRequired,
};

/**
 * a rates model's record against its twin's, under its track record (#350):
 * 'Against tables-gnn', the model named as it is without `-rates`. Over the
 * charts, on how many of the last days predicted with the rates it beat its
 * twin, and by how much on average; then a line of each model's average over
 * the last `days` days both were scored, and under them a bar for each day, up
 * in blue where this model did better and down in red where it did worse. Days
 * predicted before the rates are shaded 'Before the rates', and left out of the
 * count. It follows both pickers, `score` and `hold`, as the track record does.
 *
 * The twin's track record, `twinRows`, is undefined while it is on its way and
 * null where it could not be had, and the card says so in place of its charts,
 * in the track record's words. Where no day was predicted with the rates, the
 * card says so in place of its charts.
 *
 * A model set beside the one it starts from has the same card (#361), `rates`
 * false: every day both were scored counts, so none is shaded, its verdict names
 * it, and its bars' axis says 'better' and 'worse'. It has no card before its
 * first scored day, nor where the two were never scored on the same day. `about`
 * is the text under the title, in place of a rates model's.
 */
export function AgainstCard({ name, twin, rows, twinRows, history, score, hold = null, days = WINDOW, task = null, about = '', rates = true }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const { label, lower } = scoreOf(score);

    //
    // which chart shows its popup of a day's numbers, and for which day -- see
    // usePopup -- and whether the reader has folded the card down to its title
    // (#300)
    //
    const popup = usePopup();
    const [folds, toggle] = useFolds('model-page');

    const text = about || (rates ? `${name} is ${twin} with the rates added. Both are scored on the same days.` : '');

    const card = (body) => (
        <section className='model-card model-against' aria-labelledby='model-against-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle
                        as='h5'
                        id='model-against-title'
                        title={`Against ${twin}`}
                        folded={Boolean(folds.against)}
                        onFold={() => toggle('against')}
                    />
                </div>
                {folds.against || !text ? null : <p className='model-card-sub'>{text}</p>}
            </div>
            {folds.against ? null : body}
        </section>
    );

    //
    // a model with no rates has no card before its first scored day (#361), not
    // even to say the other's record is on its way
    //
    if (!rates && !rows.some((row) => scoreIn(row.score, columnOf(score, hold)) !== null)) {
        return null;
    }

    if (twinRows === undefined) {
        return card(<p className='model-note'>{`Loading ${twin}’s track record…`}</p>);
    }

    if (twinRows === null) {
        return card(<p className='model-note'>{`The track record of ${twin} could not be loaded.`}</p>);
    }

    const points = againstPoints(rows, twinRows, history, score, hold, days, task, !rates);
    const verdict = againstVerdict(points, twin, score, days, task, rates ? null : name);

    if (!verdict) {
        return rates ? card(<p className='model-track-none'>No scored day was predicted with the rates yet.</p>) : null;
    }

    //
    // the last `days` days counted tinted behind the bars only once some counted
    // day falls outside them: until then they are every day not shaded as before
    // the rates
    //
    const read = points.filter((point) => point.rates);
    const windowed = read.length > days;
    const before = beforeRuns(points);
    const scale = gapScale(points, score, task);
    const better = points.filter((point) => point.stands === 'better').length;
    const lastDays = (count) => (count === 1 ? 'last day' : `last ${count} days`);

    //
    // what a chart's popup says of a day: over the lines, each model's average
    // that day, and over the bars, how far this one beat or missed its twin,
    // and both models' scores that day; under either, a day predicted before
    // the rates is said to be left out of the count
    //
    const tipOf = (chart, day) => {
        const point = points.find((each) => each.day === day);

        if (!point) {
            return null;
        }

        const foot = point.rates ? null : BEFORE_NOTE;

        if (chart === 'against') {
            return {
                title: longDay(point.day),
                rows: [
                    {
                        key: 'mine',
                        mark: <Mark kind='line' color={colors.better} />,
                        name: `${name}, ${lastDays(point.count)}`,
                        value: formatScore(point.mineAverage, score, task),
                    },
                    {
                        key: 'theirs',
                        mark: <Mark kind='line' color={colors.muted} />,
                        name: `${twin}, ${lastDays(point.count)}`,
                        value: formatScore(point.theirsAverage, score, task),
                    },
                ],
                foot: foot,
            };
        }

        return {
            title: longDay(point.day),
            rows: [
                {
                    key: 'gap',
                    mark: point.bar === null ? null : <Mark kind='bar' color={point.stands === 'better' ? colors.better : colors.worse} />,
                    name: point.bar === null ? `Level with ${twin}` : `${formatGap(point.gap, score, task)} ${point.stands} than ${twin}`,
                    value: null,
                },
                { key: 'mine', mark: null, name: name, value: formatScore(point.mine, score, task) },
                { key: 'theirs', mark: null, name: twin, value: formatScore(point.theirs, score, task) },
            ],
            foot: foot,
        };
    };

    const tooltipOf = (chart, cursor) => (
        <Tooltip
            content={popupOf(popup, chart, (day) => tipOf(chart, day))}
            cursor={cursor}
            isAnimationActive={false}
            wrapperStyle={{ zIndex: 10, pointerEvents: 'none' }}
            {...popup.tooltip(chart)}
        />
    );

    //
    // the days predicted before the rates, shaded in both charts, and named
    // over the lines: kept, not dropped, where a run's edge lands a hair past
    // the plot's, as the first or the newest day's does on some widths (#370)
    //
    const shaded = (named) => before.map((run) => (
        <ReferenceArea
            key={`before-${run.from}`}
            x1={run.from}
            x2={run.to}
            ifOverflow='hidden'
            shape={(props) => (
                <ShadedBand
                    {...props}
                    className='model-before-rates'
                    label={named ? 'Before the rates' : ''}
                    color={colors.muted}
                    ink={colors.ink}
                    edge='right'
                />
            )}
        />
    ));

    return card(
        <>
            <p className='model-verdict'>{verdict}</p>
            <Legend
                label={`Legend, against ${twin}`}
                items={[
                    { key: 'mine', kind: 'line', color: colors.better, label: <span className='model-legend-name'>{name}</span> },
                    { key: 'theirs', kind: 'line', color: colors.muted, label: <span className='model-legend-name'>{twin}</span> },
                    ...(before.length ? [{ key: 'before', kind: 'band', color: colors.muted, label: 'Before the rates' }] : []),
                ]}
                note={`Each line is the ${rates ? `average of the last ${days} days both were scored` : `last ${days} days’ average`}. ${axisNote(score)}`}
            />
            <ClickAwayListener onClickAway={popup.away('against')}>
                <div
                    className='model-chart'
                    role='img'
                    aria-label={`${label}${onThe(hold)} of ${name} and ${twin} on the same ${points.length} scored ${points.length === 1 ? 'day' : 'days'}, as averages of the last ${days} days. ${verdict} The numbers are in the table below.`}
                >
                    <ResponsiveContainer width='100%' height={AGAINST_HEIGHT}>
                        <ComposedChart data={points} syncId={AGAINST_SYNC} margin={{ top: 12, right: 12, bottom: 4, left: 0 }} {...popup.events('against')}>
                            <CartesianGrid stroke={colors.grid} vertical={false} />
                            <XAxis dataKey='day' tickFormatter={shortDay} minTickGap={tickGap(popup.phone)} {...axisStyle(colors)} />
                            <YAxis
                                {...valueAxis(popup.phone, colors)}
                                {...roundAxis(points, ['mineAverage', 'theirsAverage'], score)}
                                reversed={lower}
                                tickFormatter={(value) => formatTick(value, score, task)}
                            />
                            {BANDS}
                            {shaded(true)}
                            {tooltipOf('against', { stroke: colors.muted, strokeWidth: 1 })}
                            <Line dataKey='theirsAverage' stroke={colors.muted} strokeWidth={2} dot={false} isAnimationActive={false} />
                            <Line dataKey='mineAverage' stroke={colors.better} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </ClickAwayListener>
            <h6 className='model-card-minor'>{`How far ${name} beat or missed ${twin} each day`}</h6>
            <ul className='model-legend model-against-days' aria-label='Legend, each day'>
                <li>
                    <Mark kind='bar' color={colors.better} />
                    <span>{`Better than ${twin}`}</span>
                </li>
                <li>
                    <Mark kind='bar' color={colors.worse} />
                    <span>{`Worse than ${twin}`}</span>
                </li>
                {windowed
                    ? (
                        <li>
                            <WindowMark color={colors.better} />
                            <span>{`The last ${days} scored days`}</span>
                        </li>
                    ) : null}
            </ul>
            <ClickAwayListener onClickAway={popup.away('against-gap')}>
                <div
                    className='model-chart model-chart-gap'
                    role='img'
                    aria-label={`How much better or worse ${name} scored than ${twin} each day. ${better} of ${points.length} ${points.length === 1 ? 'day was' : 'days were'} better.`}
                >
                    <ResponsiveContainer width='100%' height={AGAINST_GAP_HEIGHT}>
                        <BarChart
                            data={points}
                            syncId={AGAINST_SYNC}
                            barCategoryGap={BAR_GAP}
                            margin={{ top: 8, right: 12, bottom: 4, left: 0 }}
                            {...popup.events('against-gap')}
                        >
                            <CartesianGrid stroke={colors.grid} vertical={false} />
                            <XAxis dataKey='day' hide />
                            <YAxis
                                {...valueAxis(popup.phone, colors)}
                                domain={[-scale.reach, scale.reach]}
                                ticks={rates ? scale.ticks : [-scale.reach, 0, scale.reach]}
                                interval={0}
                                tickFormatter={rates ? (value) => formatSignedTick(value, score, task) : gapWord}
                            />
                            {windowed
                                ? (
                                    <ReferenceArea
                                        x1={read[read.length - days].day}
                                        x2={points[points.length - 1].day}
                                        ifOverflow='hidden'
                                        shape={(props) => <WindowBand {...props} color={colors.better} />}
                                    />
                                ) : null}
                            {shaded(false)}
                            {tooltipOf('against-gap', { fill: colors.muted, fillOpacity: 0.1 })}
                            <ReferenceLine y={0} stroke={colors.muted} />
                            <Bar dataKey='bar' maxBarSize={BAR_WIDEST} radius={2} isAnimationActive={false}>
                                {points.map((point) => (
                                    <Cell
                                        key={point.day}
                                        className={`model-gap-bar model-gap-bar-${point.stands}`}
                                        fill={point.stands === 'worse' ? colors.worse : colors.better}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </ClickAwayListener>
            <Numbers
                label={`${label}${onThe(hold)}, against ${twin}`}
                columns={[
                    { key: 'day', label: 'Day', text: true },
                    { key: 'mine', label: `${name}, ${days} days` },
                    { key: 'theirs', label: `${twin}, ${days} days` },
                    { key: 'gap', label: `Against ${twin}`, text: true },
                    ...(before.length ? [{ key: 'rates', label: 'Predicted', text: true }] : []),
                ]}
                rows={points.slice().reverse().map((point) => ({
                    key: point.day,
                    day: shortDay(point.day),
                    mine: formatScore(point.mineAverage, score, task),
                    theirs: formatScore(point.theirsAverage, score, task),
                    gap: <span className={`model-gap-${point.stands}`}>{gapWords(point.gap, score, '', 'level', task)}</span>,
                    rates: point.rates ? 'with the rates' : 'before the rates',
                }))}
            />
        </>
    );
}

AgainstCard.propTypes = {
    name: PropTypes.string.isRequired,
    //
    // the model it is set beside, named as it is without `-rates` -- see
    // scores.js's withoutRates -- or the one it starts from (#361), see
    // besideModel
    //
    twin: PropTypes.string.isRequired,
    //
    // the two models' track records, oldest first: the twin's undefined while
    // it is on its way, and null where it could not be had
    //
    rows: PropTypes.array.isRequired,
    twinRows: PropTypes.array,
    //
    // a rates model's history, whose nights say which versions read the rates
    //
    history: PropTypes.array,
    score: PropTypes.string.isRequired,
    //
    // the hold the page is on, as the track record's, or none
    //
    hold: PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]),
    //
    // how many scored days each average takes in, and the count is over: the
    // listing's `average_days` (#293)
    //
    days: PropTypes.number,
    task: PropTypes.object,
    //
    // the text under the title, and whether it is a rates model's card, which
    // counts only the days predicted with the rates (#361)
    //
    about: PropTypes.string,
    rates: PropTypes.bool,
};

//
// a Refiner moves model's track record (#376) -- see RefinerTrackChart: the
// score it is drawn on where the page names none, the share of its calls that
// were right, and how many trading days each pick is held, from its buy day,
// the trading day after its night, to its sell day, RESULT_NIGHTS after the
// night
//
const REFINER_SCORE = 'acc_up';
const HELD_DAYS = RESULT_NIGHTS - 1;

//
// its score the trainer pools over each night and the scored nights before it
// (#376), Up/down AUC: each row's own, never averaged again -- see
// refinerPoints
//
const POOLED_SCORE = 'auc_up';

//
// the baseline of its Loss and Up/down AUC (#376), as a sentence names it --
// see scores.js's WITHOUT_FLOODS
//
const NO_FLOODS_MODEL = 'the same model trained without the floods';

//
// its values' axis on Up/down accuracy, from no call right to every one, and
// the shares it names; and on Up/down AUC, from 0 to 1 by quarters, a coin
// flip's 0.5 at its middle (#376) -- see refinerAxis
//
export const SHARES = [0, 0.2, 0.4, 0.6, 0.8, 1];
const AUC_TICKS = [0, 0.25, 0.5, 0.75, 1];

//
// its axis of nights (#376): each month's name 13px under the axis, 7px past
// the 6px recharts sets a name off its axis, and under them what the axis is,
// its foot 6px over the axis's -- see AxisCaption
//
export const NIGHT_AXIS_HEIGHT = 50;
export const NIGHT_TICK_MARGIN = 7;

//
// how far each tick of a monthly version that went live reaches over the foot
// of the plot, and under it (#376), in px: across the axis, where a night's on
// the chart of days stands on the foot -- see FootTick
//
const CROSS_TICK = 6;

//
// the dot on the model's line at the night picked (#376), as big as the month
// chart's dots are -- see drawnLine -- but with no ring of the page's color
// round it: the only dot on its line
//
export const PICKED_DOT = 3.5;

//
// the five refiners averaged, as a line of words names them (#376) -- see
// pickPhrase
//
const GROUP_PHRASES = { refiners5: 'the five refiners' };

/**
 * the tick for a night a Refiner moves model's new version went live (#376): a
 * short upright line across the foot of the plot, as far under it as over it,
 * where a night's on the chart of days stands on the foot -- see FootTick.
 */
export function NightWentLiveTick({ x1, y1, y2, color }) {
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(y2)) {
        return null;
    }

    const foot = Math.max(y1, y2);

    return (
        <line
            className='model-went-live'
            x1={x1}
            x2={x1}
            y1={foot - CROSS_TICK}
            y2={foot + CROSS_TICK}
            stroke={color}
            strokeWidth={2}
            strokeLinecap='round'
        />
    );
}

NightWentLiveTick.propTypes = WentLiveTick.propTypes;

//
// a night's call for one pick, as a Refiner moves record's row gives it in its
// `by_pick` (#376): whether the model called it up -- a chance of going up over
// a half -- whether it went up, `wentUp`, and whether the floods pushed the
// call toward up, `pushedUp`, each true or false, or null where the row doesn't
// say. No call where the row gives the pick no chance
//
function callOf(entry) {
    if (!entry || !Number.isFinite(entry.chance)) {
        return null;
    }

    const flag = (value) => (value === true || value === false ? value : null);

    return { up: entry.chance > 0.5, wentUp: flag(entry.went_up), pushedUp: flag(entry.leaned_up) };
}

/**
 * each night of a Refiner moves model's track record as its chart draws it
 * (#376), oldest first: each scored night of its record, `rows`, by its day,
 * `night`, with the model's score `score` ending at it, `model`, and its
 * baseline's, `baseline` -- each a number, or null where the night has none --
 * how many nights the model's takes in, `count`, the version that made its
 * calls, `version`, and its call for the pick `pick` -- see callOf.
 *
 * Up/down accuracy's, the share of its picks called right beside always calling
 * up's, and Loss's, beside the same model's without the floods, are averages
 * over the last 20 nights, and `count` the nights each takes in; Up/down AUC's
 * are each row's own, which the trainer pools over the night and the scored
 * nights before it, and `count` the scored nights up to the night, which the
 * line under the chart takes no more than 20 of -- see scoreWords.
 *
 * Then each night whose 20 trading days are not over yet, `waiting`, with none
 * of them: every one after the newest scored through the newest night before
 * `today` -- see scores.js's nightsWaiting -- and none for a `retired` model,
 * which has stopped making calls.
 */
export function refinerPoints(rows, pick, today, retired = false, score = REFINER_SCORE) {
    const scored = rows
        .slice()
        .sort((a, b) => a.day.localeCompare(b.day))
        .map((row, at) => ({
            night: row.day,
            model: scoreIn(row.average, score),
            baseline: scoreIn(row.baseline_average, score),
            count: score === POOLED_SCORE ? at + 1 : scoreIn(row.average_counts, score),
            version: row.version || null,
            call: callOf(row.by_pick ? row.by_pick[pick] : null),
            waiting: false,
        }));
    const waiting = scored.length && !retired ? nightsWaiting(scored[scored.length - 1].night, today) : [];

    return scored.concat(waiting.map((night) => ({
        night: night,
        model: null,
        baseline: null,
        count: null,
        version: null,
        call: null,
        waiting: true,
    })));
}

//
// which way a call or a move went (#376), as a line of words says it
//
function way(up) {
    return up ? 'up' : 'down';
}

//
// a pick as the line under a Refiner moves chart names it (#376): the five
// refiners averaged as a group, and any other by its name in the model's
// picks, `picks` -- 'Valero' -- or by its id where they don't name it
//
function pickPhrase(pick, picks) {
    const named = picks.find((each) => each.id === pick);

    return GROUP_PHRASES[pick] || (named && named.name) || pick;
}

//
// what the line under a Refiner moves chart says of a night's call (#376) for
// the pick it names, `phrase`: which way it called, which way the pick went,
// and so whether the call was right -- or, where the row has no result for the
// pick, or no call, so
//
function callWords(call, phrase) {
    if (!call) {
        return `there’s no call for ${phrase}.`;
    }

    if (call.wentUp === null) {
        return `it called ${way(call.up)}, and there’s no result for ${phrase}.`;
    }

    return `it called ${way(call.up)}, and ${phrase} went ${way(call.wentUp)}, so the call was ${call.up === call.wentUp ? 'right' : 'wrong'}.`;
}

//
// the version that made a night's calls (#376), as the line under a Refiner
// moves chart names it: by the morning it ran, as the attempts name it -- see
// scores.js's liveNight -- found in the model's `history` by its name. Nothing
// while the history is on its way, where it could not be had, or where it has
// no version by that name
//
function madeWords(version, history) {
    const made = version && Array.isArray(history) ? history.find((night) => night.version === version) : null;

    return made ? `Made by the version of ${nightName(liveNight(made.day, history))}.` : null;
}

//
// how many nights a score takes in, as the line under a Refiner moves chart
// says them (#376): the last `days`, or while it has fewer, as many as it has
// -- and the last `days` where its count is none, as on a night with no score
//
function nightsIn(count, days) {
    return Number.isFinite(count) && count >= 1 && count < days ? count : days;
}

//
// the nights an average takes in, as the line under a Refiner moves chart says
// them (#376): the last `days`, or while it has fewer, as many as it has, and
// that night alone while it has one
//
function averagedWords(count, days) {
    if (count === 1) {
        return 'That night';
    }

    return `Last ${nightsIn(count, days)} nights`;
}

//
// what the line under a Refiner moves chart says of a night's score, `score`
// (#376), over both picks where the model has two, `two`: on Up/down accuracy,
// the share of calls that were right beside always calling up's, 'Last 20
// nights, over both picks: 67.5% right, against 65.0% for always up.'; on Loss
// and Up/down AUC, the score beside the same model's without the floods, 'Loss
// over the last 20 nights: 0.684, without the floods 0.690.', 'Up/down AUC over
// the last 20 scored nights: 0.570, without the floods 0.510.' -- each over the
// nights it takes in, that night alone while it has one, and a dash for a
// number the night has none of
//
function scoreWords(point, two, days, score) {
    const over = two ? ', over both picks' : '';
    const model = refinerFigure(point.model, score);
    const baseline = refinerFigure(point.baseline, score);

    if (score === REFINER_SCORE) {
        return `${averagedWords(point.count, days)}${over}: ${model} right, against ${baseline} for ${refinerBaseline(score)}.`;
    }

    const span = point.count === 1
        ? 'that night'
        : `over the last ${nightsIn(point.count, days)} ${score === POOLED_SCORE ? 'scored nights' : 'nights'}`;

    return `${scoreOf(score).label} ${span}${over}: ${model}, ${refinerBaseline(score)} ${baseline}.`;
}

/**
 * what the line under a Refiner moves model's chart says of the night picked,
 * `point` (#376) -- see refinerPoints -- for the pick it names, `phrase`,
 * 'Valero' or 'the five refiners': which way the model called it that night,
 * which way it went, and so whether the call was right, and which way the
 * floods pushed the call; the version that made it, by the morning it ran,
 * from the model's `history`; and its score `score` over the last `days`
 * nights, over both picks where the model has two, `two`, beside its
 * baseline's: on Up/down accuracy, the share of calls that were right, beside
 * always calling up's, and on Loss and Up/down AUC, beside the same model's
 * without the floods -- see scoreWords. A night whose 20 trading days are not
 * over yet says when they end, the night it's scored.
 */
export function refinerLine(point, phrase, two = false, history = null, days = WINDOW, score = REFINER_SCORE) {
    const night = `Night of ${weekDay(point.night)}:`;

    if (point.waiting) {
        return `${night} not in yet. Its ${HELD_DAYS} days end on ${weekDay(sellDay(point.night))}, and it’s scored that night.`;
    }

    const pushed = point.call && point.call.pushedUp !== null ? `The floods pushed the call toward ${way(point.call.pushedUp)}.` : null;

    return [
        `${night} ${callWords(point.call, phrase)}`,
        pushed,
        madeWords(point.version, history),
        scoreWords(point, two, days, score),
    ].filter(Boolean).join(' ');
}

/**
 * what a Refiner moves model's track record says in place of its chart before
 * its first night is scored (#376): the day its first result comes in, the
 * sell day of its first night's call -- see scores.js's firstCallResult --
 * 'Its first result comes in on Fri, Jan 22, once the first night’s 20 trading
 * days are over.' Without a first night to count from, or once that day has
 * gone by before `today` with nothing in, only that no night is scored yet.
 */
export function firstRefinerLine(model, today) {
    const day = firstCallResult(model);

    return day && day >= today
        ? `Its first result comes in on ${weekDay(day)}, once the first night’s ${HELD_DAYS} trading days are over.`
        : 'No nights scored yet.';
}

/**
 * the nights a Refiner moves chart names under its axis (#376): the first of
 * each month on it, by the month's short name, 'Dec' -- see monthOf -- the first
 * night's whatever day of the month it is, set in from the plot's left edge by
 * recharts, as the newest month's is from its right. A Chip equipment moves
 * model's chart names its nights so too (#393), and a VIX moves model's (#398).
 */
export function monthStarts(nights) {
    return nights.filter((night, at) => !at || night.slice(0, 7) !== nights[at - 1].slice(0, 7));
}

/**
 * the month a night is in, by its short name, as an axis of nights names it
 * (#376): 'Dec'.
 */
export function monthOf(night) {
    return shortMonth(night).split(' ')[0];
}

//
// a Refiner moves chart's values' axis on its score, `score` (#376): Up/down
// accuracy's from no call right to every one, and Up/down AUC's from 0 to 1, a
// coin flip's 0.5 at its middle -- each named as a stock model's are, '20%',
// '0.25'. Loss's is drawn as a stock model's track record draws it -- see
// TrackChart -- recharts' own, flipped so the smallest numbers, the best, are
// at the top
//
function refinerAxis(points, score) {
    if (scoreOf(score).lower) {
        return { ...roundAxis(points, ['model', 'baseline'], score), reversed: true };
    }

    return { domain: [0, 1], ticks: score === POOLED_SCORE ? AUC_TICKS : SHARES, interval: 0 };
}

//
// a night's call in its row of the numbers (#376): one of two words for true
// and false, or nothing where the row doesn't say
//
function callCell(call, key, yes, no) {
    const value = call ? call[key] : null;

    if (value === true) {
        return yes;
    }

    return value === false ? no : '';
}

/**
 * the night picker under a track record by night (#376): '‹ Night before', a
 * slider over every night on the chart, `nights`, and 'Night after ›', each
 * handing up the night it goes to, by `onPick`. The night picked, `picked`, is
 * the slider's, which a screen reader hears by its name, 'Fri, May 21', and each
 * button is off at its own end of the nights. A Refiner moves model's chart has
 * it, a Chip equipment moves model's (#393) and a VIX moves model's (#398).
 */
export function NightPicker({ nights, picked, onPick }) {
    const at = nights.indexOf(picked);

    return (
        <div className='model-track-picker'>
            <button type='button' className='model-track-step' disabled={at === 0} onClick={() => onPick(nights[at - 1])}>
                ‹ Night before
            </button>
            <input
                type='range'
                className='model-track-slider'
                min={0}
                max={nights.length - 1}
                value={at}
                aria-label='Pick a night'
                aria-valuetext={weekDay(picked)}
                onChange={(event) => onPick(nights[Number(event.target.value)])}
            />
            <button type='button' className='model-track-step' disabled={at === nights.length - 1} onClick={() => onPick(nights[at + 1])}>
                Night after ›
            </button>
        </div>
    );
}

NightPicker.propTypes = {
    //
    // the nights on the chart over it, each 'YYYY-MM-DD', oldest first, and the
    // one picked, which is one of them
    //
    nights: PropTypes.arrayOf(PropTypes.string).isRequired,
    picked: PropTypes.string.isRequired,
    //
    // takes the night to pick, one of `nights`
    //
    onPick: PropTypes.func.isRequired,
};

/**
 * a Refiner moves model's track record on its own page (#376), titled 'Track
 * record': each night's calls, scored once their 20 trading days are over, as
 * the share of them that were right -- over both picks where the model has
 * two, `picks` -- averaged over the last 20 nights, the listing's
 * `average_days`, a line in the better color, beside the same for always
 * calling up, dashed in the baseline's, on an axis from 0% to 100% of the
 * nights the calls were made, each month named under it. A tick across the
 * axis marks each night a monthly version went live, from the model's
 * `history` -- but not its first version's, which took over from none -- and
 * the nights not in yet lie under a light band, 'Not in yet', from the newest
 * scored to the newest night before `today`.
 *
 * The night picked is tinted, with a dot on the model's line: the newest
 * scored, until the reader steps to another by '‹ Night before' or 'Night after
 * ›', slides to it, points at it on a wide screen or taps it on a phone. The
 * line under the chart says the call that night for the pick picked over the
 * page, `pick`, whether it was right, which way the floods pushed it, and the
 * version that made it -- or, for a night not in yet, when it's scored -- and
 * the numbers list every scored night, the newest first.
 *
 * Where no night is scored yet, the card says when the first result comes in,
 * in place of its chart -- see firstRefinerLine.
 *
 * On the score picked over the page, `score` (#376): Up/down accuracy, as
 * above, where it names none; Loss, averaged over the last 20 nights as the
 * share right is, on the axis a stock model's loss has, flipped so better is
 * up; and Up/down AUC, the trainer's own over the last 20 scored nights, on an
 * axis from 0 to 1. Each of the two beside the same model trained without the
 * floods, and a night with none of the score has no point and a dash.
 */
export function RefinerTrackChart({ name, rows, pick, picks, history = null, model, score = REFINER_SCORE, today = newYorkToday() }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the night the reader picked, or none for the newest scored
    //
    const [chosen, setChosen] = useState(null);

    if (!rows.length) {
        return <TrackNone message={firstRefinerLine(model, today)} />;
    }

    const days = Number.isFinite(model.average_days) ? model.average_days : WINDOW;
    const two = picks.length > 1;
    const over = two ? ' over both picks' : '';
    const label = scoreOf(score).label;

    //
    // what its lines are on the score (#376): Up/down accuracy's and Loss's
    // averages over the last `days` nights, and Up/down AUC's the trainer's own
    // over the last `days` scored nights -- and their baseline, always calling
    // up on Up/down accuracy, and the same model trained without the floods on
    // the others, named in the legend and the numbers 'Always up' and 'Without
    // the floods'
    //
    const pooled = score === POOLED_SCORE;
    const accuracy = score === REFINER_SCORE;
    const averaged = pooled ? `last ${days} nights` : `${days}-night average`;
    const lines = pooled ? `The lines take in the last ${days} scored nights${over}` : `The lines are the last ${days} nights’ averages${over}`;
    const baseline = refinerBaseline(score);
    const named = `${baseline.charAt(0).toUpperCase()}${baseline.slice(1)}`;

    const points = refinerPoints(rows, pick, today, Boolean(model.retired), score);
    const nights = points.map((point) => point.night);
    const scored = points.filter((point) => !point.waiting);
    const waiting = points.filter((point) => point.waiting).map((point) => point.night);

    //
    // the night picked: the reader's, while it is on the chart, and the newest
    // scored otherwise
    //
    const picked = nights.includes(chosen) ? chosen : scored[scored.length - 1].night;
    const at = nights.indexOf(picked);
    const pickNight = (night) => {
        if (night && night !== picked) {
            setChosen(night);
        }
    };

    //
    // the night under the pointer picked on a wide screen, and the night tapped
    // on a phone, as the month chart's are
    //
    const events = phone
        ? { onClick: (state) => pickNight(state.activeLabel) }
        : { onMouseMove: (state) => pickNight(state.activeLabel) };

    //
    // the nights a monthly version went live that are nights on the chart, but
    // the first version's: it took over from no version before it
    //
    const went = Array.isArray(history)
        ? history.filter((night) => night.went_live === true).map((night) => night.day).sort().slice(1)
        : [];
    const ticks = went.filter((night) => nights.includes(night));

    return (
        <section className='model-card model-track model-refiner-track' aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={TITLE} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
                {folds.track ? null : (
                    <>
                        <p className='model-card-sub'>
                            {`Each night’s calls, scored once their ${HELD_DAYS} trading days are over. ${lines}, beside ${accuracy ? 'always calling up' : NO_FLOODS_MODEL}. Pick a night to see its numbers.`}
                        </p>
                        <Legend
                            label='Legend, track record'
                            items={[
                                { key: 'model', kind: 'line', color: colors.better, label: `${name}, ${averaged}` },
                                { key: 'baseline', kind: 'dashed', color: colors.baseline, label: `${named}, ${averaged}` },
                                ...(ticks.length ? [{ key: 'went', kind: 'tick', color: colors.live, label: 'New version went live' }] : []),
                                ...(waiting.length ? [{ key: 'not-in', kind: 'band', color: colors.muted, label: 'Not in yet' }] : []),
                            ]}
                            note={axisNote(score)}
                        />
                    </>
                )}
            </div>
            {folds.track ? null : (
                <>
                    <div
                        className='model-chart'
                        role='img'
                        aria-label={`${label} of ${name}, ${averaged}${over}, beside ${accuracy ? baseline : NO_FLOODS_MODEL}. The numbers are in the table below.`}
                    >
                        <ResponsiveContainer width='100%' height={HEIGHT}>
                            <ComposedChart data={points} margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }} {...events}>
                                <CartesianGrid stroke={colors.grid} vertical={false} />
                                <XAxis
                                    dataKey='night'
                                    {...axisStyle(colors)}
                                    ticks={monthStarts(nights)}
                                    interval='preserveStartEnd'
                                    minTickGap={tickGap(phone)}
                                    tickFormatter={monthOf}
                                    height={NIGHT_AXIS_HEIGHT}
                                    tickMargin={NIGHT_TICK_MARGIN}
                                    label={<AxisCaption text='Night the call was made' color={colors.muted} />}
                                />
                                <YAxis
                                    {...valueAxis(phone, colors)}
                                    {...refinerAxis(points, score)}
                                    tickFormatter={(value) => formatTick(value, score)}
                                />
                                {BANDS}
                                {/* kept, not dropped, where a night's right edge lands a hair past the plot's -- see PeriodChart */}
                                {waiting.length
                                    ? (
                                        <ReferenceArea
                                            x1={waiting[0]}
                                            x2={waiting[waiting.length - 1]}
                                            ifOverflow='hidden'
                                            shape={(props) => <ShadedBand {...props} className='model-not-in' label='Not in yet' color={colors.muted} ink={colors.ink} />}
                                        />
                                    ) : null}
                                <ReferenceArea
                                    className='model-track-picked'
                                    x1={picked}
                                    x2={picked}
                                    ifOverflow='hidden'
                                    fill={colors.better}
                                    fillOpacity={PICKED_OPACITY}
                                    stroke='none'
                                />
                                <Line dataKey='baseline' stroke={colors.baseline} strokeWidth={2} strokeDasharray={PAGE_DASH} dot={false} isAnimationActive={false} connectNulls />
                                <Line
                                    dataKey='model'
                                    stroke={colors.better}
                                    strokeWidth={2.5}
                                    strokeLinejoin='round'
                                    dot={(dot) => (dot.payload.night === picked && dot.payload.model !== null
                                        ? <circle key={dot.key} className='model-track-dot' cx={dot.cx} cy={dot.cy} r={PICKED_DOT} fill={colors.better} />
                                        : null)}
                                    isAnimationActive={false}
                                    connectNulls
                                />
                                {ticks.map((night) => (
                                    <ReferenceLine
                                        key={night}
                                        x={night}
                                        shape={(props) => <NightWentLiveTick {...props} color={colors.live} />}
                                    />
                                ))}
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                    <NightPicker nights={nights} picked={picked} onPick={pickNight} />
                    <p className='model-month-readout' aria-live='polite'>
                        {refinerLine(points[at], pickPhrase(pick, picks), two, history, days, score)}
                    </p>
                    <Numbers
                        label={`${label}, track record`}
                        columns={[
                            { key: 'night', label: 'Night', text: true },
                            { key: 'call', label: 'Call', text: true },
                            { key: 'rose', label: 'Went up', text: true },
                            { key: 'pushed', label: 'Floods pushed it toward up', text: true },
                            { key: 'model', label: `${accuracy ? 'Right' : label}, ${averaged}` },
                            { key: 'baseline', label: `${named}, ${averaged}` },
                        ]}
                        rows={scored.slice().reverse().map((point) => ({
                            key: point.night,
                            night: weekDay(point.night),
                            call: callCell(point.call, 'up', 'Up', 'Down'),
                            rose: callCell(point.call, 'wentUp', 'Yes', 'No'),
                            pushed: callCell(point.call, 'pushedUp', 'Toward up', 'Toward down'),
                            model: refinerFigure(point.model, score),
                            baseline: refinerFigure(point.baseline, score),
                        }))}
                    />
                </>
            )}
        </section>
    );
}

RefinerTrackChart.propTypes = {
    name: PropTypes.string.isRequired,
    //
    // the model's track record, a row per scored night, oldest first, each
    // with its picks' calls, `by_pick` -- see worker/model/report.js
    //
    rows: PropTypes.array.isRequired,
    //
    // the pick picked over the page, 'VLO' or 'refiners5', and the model's
    // picks, from its summary, or while it is on its way, from the picks its
    // track record has calls for -- see model-page.jsx's refinerPicks
    //
    pick: PropTypes.string.isRequired,
    picks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string,
    })).isRequired,
    //
    // its history, a row per monthly attempt, oldest first, for the nights a
    // version went live and the morning each version ran: undefined while it
    // is on its way, and null where it could not be had
    //
    history: PropTypes.array,
    //
    // the listing's model: when it started, for its first result, how many
    // nights its averages take in, `average_days`, and whether it is retired
    //
    model: PropTypes.shape({
        started: PropTypes.string,
        retired: PropTypes.string,
        average_days: PropTypes.number,
        live: PropTypes.object,
    }).isRequired,
    //
    // the score picked over the page (#376): Loss, Up/down AUC or Up/down
    // accuracy, the last where the page names none
    //
    score: PropTypes.oneOf(REFINER_SCORES),
    //
    // today in New York, 'YYYY-MM-DD': the nights before it not in yet
    //
    today: PropTypes.string,
};

export default TrackChart;
