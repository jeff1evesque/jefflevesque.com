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
    PAGE_DASH,
    WINDOW,
    alignDays,
    betterBy,
    chartColors,
    checkWords,
    columnOf,
    daysWaiting,
    firstMonthLine,
    formatGap,
    formatScore,
    formatSignedTick,
    formatTick,
    holdsOf,
    isMonthHold,
    longDay,
    monthResultDay,
    monthsAfter,
    monthsIn,
    namedHold,
    nightName,
    onThe,
    resultName,
    roundAxis,
    scoreIn,
    scoreOf,
    shortDay,
    shortMonth,
    standing,
    trackLine,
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
    const ticks = wentLive.filter((day) => points.some((point) => point.day === day));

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
                ticks.includes(point.day) ? 'A new version went live this night' : null,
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
                                    {ticks.map((day) => (
                                        <ReferenceLine
                                            key={day}
                                            x={day}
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
                        rows={points.slice().reverse().map((point) => ({
                            key: point.day,
                            day: shortDay(point.day),
                            single: cell(point.single),
                            average: cell(point.average),
                            other: cell(point.other),
                            baseline: cell(point.baseline),
                            went: ticks.includes(point.day) ? 'went live' : '',
                            down: point.down ? checkWords(point.down, { name: name }) : '',
                        }))}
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
    // the nights a new version went live, from the model's history
    //
    wentLive: PropTypes.arrayOf(PropTypes.string),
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
// Against card's lines stands over its bar in the chart under them
//
const BANDS = <Bar dataKey='none' isAnimationActive={false} legendType='none' />;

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
// a home-values model's record by month (#350): how tall its months' names are
// under its chart, over two lines as the attempts' nights' names are, with the
// months' buttons over them -- see MonthAxis
//
const MONTH_AXIS_HEIGHT = 40;

//
// the ticks of the months whose attempt went live, under the month chart's
// axis (#350): each 9px long and 4px under the axis, in a band 30px tall over
// the months' names -- see MonthWentLiveTick. The band is taken from the plot,
// so the chart is no taller and its names no lower on the page: they stand 30px
// further from the axis than the 2px recharts sets an axis's names off it
//
const MONTH_TICK_GAP = 4;
const MONTH_TICK_LENGTH = 9;
const MONTH_TICK_ROOM = 30;

//
// the two simple guesses' lines, beside the model's (#350): no change dashed as
// the baseline's line is, and last month's change carried forward dotted with
// round ends -- and on their legend's shorter marks, shorter dashes
//
const CARRIED_DASH = '2 4';
const NO_CHANGE_MARK = '6 4';
const CARRIED_MARK = '2 3';

//
// how much of the better color tints the month picked, in the chart (#350):
// lighter than the attempts' night picked, as it lies under three lines rather
// than a column of marks -- see '.model-month-picked'
//
const MONTH_PICKED_OPACITY = 0.08;

//
// the name at the end of each line (#350): how far it stands from the line's
// last dot, and from the next name over or under it, and the room the chart
// keeps at its right for them on a wide screen, past the longest name, in px
//
const END_GAP = 10;
const END_SPACING = 15;
const END_ROOM = 12;

//
// the chart's right margin where no name stands past its lines: the track
// record's own
//
const RIGHT_MARGIN = 12;

//
// the least step of the month chart's values' axis (#350): a home-values loss
// prints to four places, so a smaller step would name two values alike
//
const LOSS_STEP = 0.0001;

//
// a history's month, 'YYYY-MM-DD' (#350): a row whose month is not one is left
// off the chart, rather than stretching its months without end
//
const MONTH = /^\d{4}-\d{2}-\d{2}$/;

//
// a number rid of the trace floating point leaves on it: 0.0042, not
// 0.004200000000000001
//
function rounded(value) {
    return Number(value.toFixed(8));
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
    const nights = Array.isArray(history) ? history.filter((row) => MONTH.test(row.month)) : [];
    const months = rows.map((row) => row.day).sort();

    if (!months.length) {
        return [];
    }

    const newest = months.concat(nights.map((row) => row.month)).sort().pop();
    const axis = [months[0]];

    while (axis[axis.length - 1] < newest) {
        axis.push(monthsAfter(axis[axis.length - 1], 1));
    }

    return axis.map((month) => {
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
 * the months at the end of a home-values model's chart not scored on its hold
 * yet (#350): every month after the last one scored, up to the newest attempt's,
 * or none where the newest is scored.
 */
export function monthsNotIn(points) {
    const last = points.map((point) => point.model !== null).lastIndexOf(true);

    return points.slice(last + 1).map((point) => point.month);
}

/**
 * the month chart's values' axis (#350): from a round number under its lowest
 * loss to one over its highest, a step further where a line would run along the
 * chart's edge, in steps of 1, 2 or 5 of a power of ten -- never under the
 * 0.0001 a loss prints to -- so each value it names is one it stands at.
 * `ticks` are the values it names, `domain` its two ends.
 */
export function monthScale(values) {
    const drawn = values.filter(Number.isFinite);

    if (!drawn.length) {
        return { domain: [0, LOSS_STEP], ticks: [0, LOSS_STEP] };
    }

    const low = Math.min(...drawn);
    const high = Math.max(...drawn);
    const rough = Math.max(high - low, high / 10, LOSS_STEP) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(LOSS_STEP, rounded([1, 2, 5, 10].map((each) => each * power).find((each) => each >= rough)));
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

/**
 * the months as buttons, over their names under the month chart (#350), as the
 * attempts' nights are -- see attempts-chart.jsx's NightAxis: each picks its
 * month under the pointer, at a tap or a click, and from the keyboard, which
 * reaches the month picked by Tab and moves along them by the arrow keys, Home
 * and End. Each is as wide as its month's band in the chart over it, to the
 * chart's right margin, `right`, and the one picked is tinted.
 */
export function MonthAxis({ months, picked, onPick, right }) {
    const buttons = useRef([]);
    const at = months.indexOf(picked);

    const move = (event) => {
        const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: months.length - 1 }[event.key];

        if (to === undefined) {
            return;
        }

        event.preventDefault();

        const next = Math.min(Math.max(to, 0), months.length - 1);

        onPick(months[next]);
        buttons.current[next].focus();
    };

    return (
        <div className='model-nights model-months' role='group' aria-label='Months the predictions were made with' style={{ right: right }}>
            {months.map((month, index) => (
                <button
                    key={month}
                    ref={(button) => {
                        buttons.current[index] = button;
                    }}
                    type='button'
                    className='model-night model-month'
                    tabIndex={index === at ? 0 : -1}
                    aria-pressed={index === at}
                    aria-label={`Prediction made with ${shortMonth(month)}’s values`}
                    onClick={() => onPick(month)}
                    onFocus={() => onPick(month)}
                    onMouseEnter={() => onPick(month)}
                    onKeyDown={move}
                />
            ))}
        </div>
    );
}

MonthAxis.propTypes = {
    months: PropTypes.arrayOf(PropTypes.string).isRequired,
    picked: PropTypes.string.isRequired,
    onPick: PropTypes.func.isRequired,
    right: PropTypes.number.isRequired,
};

//
// a line of the month chart as its legend draws it (#350): the model's, with
// its dot, and each simple guess's, its dashes shorter on the shorter mark
//
function GuessMark({ kind, colors }) {
    const shapes = {
        model: (
            <>
                <line x1='1' y1='6' x2='17' y2='6' stroke={colors.better} strokeWidth='2.5' />
                <circle cx='9' cy='6' r='3' fill={colors.better} />
            </>
        ),
        noChange: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.baseline} strokeWidth='2' strokeDasharray={NO_CHANGE_MARK} />,
        carried: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.carried} strokeWidth='2' strokeDasharray={CARRIED_MARK} strokeLinecap='round' />,
    };

    return (
        <svg className='model-mark' width='18' height='12' viewBox='0 0 18 12' aria-hidden='true'>
            {shapes[kind]}
        </svg>
    );
}

GuessMark.propTypes = {
    kind: PropTypes.oneOf(['model', 'noChange', 'carried']).isRequired,
    colors: PropTypes.object.isRequired,
};

/**
 * each line's name at its end, beside the last month scored, `at` (#350), as
 * the chart's own key: the model's, 'No change' and 'Carried forward', each a
 * little past its line's last dot, and no nearer the next one over or under it
 * than a line of text. Recharts hands it where it drew each line, in
 * `formattedGraphicalItems`; a line with no value that month has no name.
 */
export function MonthEnds({ formattedGraphicalItems = [], ends, at, color }) {
    const spots = ends
        .map((end) => {
            const drawn = formattedGraphicalItems.find((item) => item.item.props.dataKey === end.key);
            const spot = drawn ? drawn.props.points[at] : null;

            return spot && Number.isFinite(spot.y) ? { key: end.key, label: end.label, x: spot.x, y: spot.y } : null;
        })
        .filter(Boolean)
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
 */
export function MonthTrackChart({ name, rows, hold, history = null, task = null }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the hold it is drawn on: one of its months, and the first where it is
    // handed another, as the page's own is; and its losses printed to four
    // places, as a home-values task's are, whatever task it is handed
    //
    const held = isMonthHold(hold) ? hold : MONTH_HOLDS[0].days;
    const home = task || { id: HOME_VALUES };

    //
    // the month the reader picked, and the hold they picked it on: a hold
    // picked over the page starts again from its own newest month, so the
    // reader's month is let go as the page moves to another
    //
    const [chosen, setChosen] = useState({ hold: held, month: null });

    if (chosen.hold !== held) {
        setChosen({ hold: held, month: null });
    }
    const points = monthPoints(rows, held, history);
    const scored = points.filter((point) => point.model !== null);
    const title = trackTitle('loss', held);

    if (!scored.length) {
        return <TrackNone title={title} message={firstMonthLine(held, points.length ? points[0].month : null)} />;
    }

    const months = points.map((point) => point.month);
    const newest = scored[scored.length - 1];

    //
    // the month picked: the reader's, while it is on the chart, and the newest
    // scored on the hold otherwise
    //
    const picked = months.includes(chosen.month) ? chosen.month : newest.month;
    const pick = (month) => {
        if (month && month !== picked) {
            setChosen({ hold: held, month: month });
        }
    };

    //
    // the month under the pointer picked on a wide screen, and the month tapped
    // on a phone, as the attempts' nights are: the line under the chart, rather
    // than a popup, says its numbers
    //
    const events = phone
        ? { onClick: (state) => pick(state.activeLabel) }
        : { onMouseMove: (state) => pick(state.activeLabel) };

    const waiting = monthsNotIn(points);
    const went = points.filter((point) => point.went).map((point) => point.month);
    const scale = monthScale(points.flatMap((point) => [point.model, point.noChange, point.carried]));
    const loss = (value) => (value === null ? '' : formatScore(value, 'loss', home));

    //
    // each line's name at its end, on a wide screen, in room kept for the
    // longest at the chart's right -- see MonthEnds. A phone's chart, narrow,
    // names them in the line under it
    //
    const ends = [
        { key: 'model', label: name },
        { key: 'noChange', label: 'No change' },
        { key: 'carried', label: 'Carried forward' },
    ];
    const right = phone ? RIGHT_MARGIN : END_ROOM + Math.ceil(Math.max(...ends.map((end) => end.label.length)) * LABEL_CHAR);

    const span = scored.length === 1
        ? `the prediction made with ${shortMonth(newest.month)}’s values`
        : `the predictions made with ${shortMonth(scored[0].month)}’s to ${shortMonth(newest.month)}’s values`;

    return (
        <section className='model-card model-track model-month-track' aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={title} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
                {folds.track ? null : (
                    <>
                        <p className='model-card-sub'>{`${trackLine(home, held)} Pick a month to see its numbers.`}</p>
                        <ul className='model-legend' aria-label='Legend'>
                            <li>
                                <GuessMark kind='model' colors={colors} />
                                <span>{`${name}, each month`}</span>
                            </li>
                            <li>
                                <GuessMark kind='noChange' colors={colors} />
                                <span>No change</span>
                            </li>
                            <li>
                                <GuessMark kind='carried' colors={colors} />
                                <span>Last month’s change carried forward</span>
                            </li>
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
                        <div
                            className='model-chart'
                            role='img'
                            aria-label={`Loss of ${name} and the two simple guesses${onThe(held)}, for ${span}. Lower is better. The numbers are in the table below.`}
                        >
                            <ResponsiveContainer width='100%' height={HEIGHT + MONTH_AXIS_HEIGHT}>
                                <ComposedChart data={points} margin={{ top: 12, right: right, bottom: 4, left: 0 }} {...events}>
                                    <CartesianGrid stroke={colors.grid} vertical={false} />
                                    <XAxis
                                        dataKey='month'
                                        {...axisStyle(colors)}
                                        height={MONTH_TICK_ROOM + MONTH_AXIS_HEIGHT}
                                        tickMargin={2 + MONTH_TICK_ROOM}
                                        minTickGap={tickGap(phone)}
                                        tick={(props) => <MonthTick {...props} picked={picked} colors={colors} />}
                                        tickFormatter={(month) => shortMonth(month).split(' ')[0]}
                                    />
                                    <YAxis
                                        {...valueAxis(phone, colors)}
                                        domain={scale.domain}
                                        ticks={scale.ticks}
                                        interval={0}
                                        reversed
                                        tickFormatter={(value) => formatScore(value, 'loss', home)}
                                    />
                                    {BANDS}
                                    <ReferenceArea
                                        className='model-month-picked'
                                        x1={picked}
                                        x2={picked}
                                        fill={colors.better}
                                        fillOpacity={MONTH_PICKED_OPACITY}
                                        stroke='none'
                                    />
                                    {waiting.length
                                        ? (
                                            <ReferenceArea
                                                x1={waiting[0]}
                                                x2={waiting[waiting.length - 1]}
                                                shape={(props) => <ShadedBand {...props} className='model-not-in' label='Not in yet' color={colors.muted} ink={colors.ink} foot />}
                                            />
                                        ) : null}
                                    <Line
                                        dataKey='noChange'
                                        stroke={colors.baseline}
                                        strokeWidth={2}
                                        strokeDasharray={PAGE_DASH}
                                        dot={false}
                                        isAnimationActive={false}
                                        connectNulls
                                    />
                                    <Line
                                        dataKey='carried'
                                        stroke={colors.carried}
                                        strokeWidth={2}
                                        strokeDasharray={CARRIED_DASH}
                                        strokeLinecap='round'
                                        dot={false}
                                        isAnimationActive={false}
                                        connectNulls
                                    />
                                    <Line
                                        dataKey='model'
                                        stroke={colors.better}
                                        strokeWidth={2.5}
                                        strokeLinejoin='round'
                                        dot={{ r: 3.5, fill: colors.better, stroke: colors.page, strokeWidth: 1.5 }}
                                        isAnimationActive={false}
                                        connectNulls
                                    />
                                    {went.map((month) => (
                                        <ReferenceLine
                                            key={month}
                                            x={month}
                                            shape={(props) => <MonthWentLiveTick {...props} color={colors.live} />}
                                        />
                                    ))}
                                    {phone ? null : <Customized component={<MonthEnds ends={ends} at={points.indexOf(newest)} color={colors.ink} />} />}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <MonthAxis months={months} picked={picked} onPick={pick} right={right} />
                    </div>
                    <p className='model-month-readout' aria-live='polite'>
                        {monthLine(points.find((point) => point.month === picked), name, held, home, waiting.includes(picked))}
                    </p>
                    <Numbers
                        label={`Loss${namedHold(held)}, track record`}
                        columns={[
                            { key: 'made', label: 'Made with', text: true },
                            { key: 'against', label: 'Scored against', text: true },
                            { key: 'model', label: name },
                            { key: 'noChange', label: 'No change' },
                            { key: 'carried', label: 'Carried forward' },
                            { key: 'zips', label: 'ZIP codes' },
                            ...(went.length ? [{ key: 'went', label: 'New version', text: true }] : []),
                        ]}
                        rows={points.slice().reverse().map((point) => ({
                            key: point.month,
                            made: shortMonth(point.month),
                            against: shortMonth(monthsAfter(point.month, monthsIn(held))),
                            model: point.model === null && waiting.includes(point.month) ? 'not in yet' : loss(point.model),
                            noChange: loss(point.noChange),
                            carried: loss(point.carried),
                            zips: point.zips === null ? '' : point.zips.toLocaleString('en-US'),
                            went: point.went ? 'went live' : '',
                        }))}
                    />
                </>
            )}
        </section>
    );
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
    // over the lines
    //
    const shaded = (named) => before.map((run) => (
        <ReferenceArea
            key={`before-${run.from}`}
            x1={run.from}
            x2={run.to}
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

export default TrackChart;
