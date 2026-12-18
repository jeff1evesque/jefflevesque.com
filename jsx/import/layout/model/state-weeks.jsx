/**
 * state-weeks.jsx: each state's weeks, on a weather model's page, for a
 * signed-in reader (#370): what the model predicted for one state each week,
 * beside how many alerts the state had once the week was over, and NOAA's
 * outlook's count where the page shows NOAA's. It stands under the When card
 * and the state card -- see states-table.jsx's StatePicks.
 *
 * From format 15 the model api's predictions hold the newest 53 predicted
 * weeks, a row per week and state, each with the state's alerts that week once
 * the week is scored -- see worker/model/report.js's state-picks. Until a week
 * of them is scored, the card draws nothing: format 14's predictions have one
 * week and no alerts, and format 15's two newest weeks are never over.
 *
 * One card, drawn as the track record is -- see track-chart.jsx's
 * WeekTrackChart: its title, which folds it, and the line under it; a menu of
 * the states, by name; the legend; and a chart of the state picked, its oldest
 * week at the left: a gray bar for each scored week's alerts, the count it
 * predicted as a line with a dot each week, NOAA's as a line with smaller dots,
 * which breaks at a week NOAA has no count for, and the usual for that week of
 * the year, dashed. The weeks not over yet lie under the gray band 'Not in
 * yet'. The week picked -- the state's newest scored, until the reader points
 * at, taps, clicks or tabs to another -- is tinted, and the line under the
 * chart says its numbers, which are a table too, under the track record's
 * toggle.
 *
 * Note: counts only. One state's weeks are too few and too spiky to score on
 *       their own, and most states have no alert in most weeks, so nothing here
 *       is a score, a loss or a share: the model's score is the one for all 48
 *       states together, on the track record.
 */

import React, { useContext, useState } from 'react';
import PropTypes from 'prop-types';
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import { mix } from '../../general/colors.js';
import { usePhone } from '../../general/phone.js';
import { FoldTitle, Mark, Numbers, axisStyle, useFolds, valueAxis } from './parts.jsx';
import { AxisCaption, HEIGHT, PeriodAxis, ShadedBand, WeekTick } from './track-chart.jsx';
import { NOAA_NAME, PAGE_DASH, chartColors, weekSpan, weeksAfter, weeksSpan } from './scores.js';
import { stateName } from './zips-page.jsx';

//
// the card's title, and the name its fold is kept by among the page's (#370)
// -- see parts.jsx's useFolds
//
const TITLE = 'Each state, week by week';
const FOLD = 'state_weeks';

//
// the chart's axis of weeks (#370), as the track record's: the weeks' names
// and, under them, what the axis is, 40px tall, the height '.model-nights'
// gives the buttons over them -- see track-chart.jsx's PeriodAxis -- and the
// 12px margin at its right that every chart on the page keeps
//
const AXIS_HEIGHT = 40;
const RIGHT_MARGIN = 12;
const CAPTION = 'Week, Monday to Sunday';

//
// how much of the better color tints the week picked, as on the track record
// (#370)
//
const PICKED_OPACITY = 0.08;

//
// what recharts does with an area of weeks whose edge lies past the plot's
// (#370): clips it, as the track record's band of days not in yet is clipped.
// The newest week's right edge is reckoned from its left and its width, which
// at some widths of the chart lands a hair past the plot's -- 588.0000000000001
// of 588 -- and recharts' own way, 'discard', would leave out the band, or the
// newest week's tint, at those widths
//
const OVERFLOW = 'hidden';

//
// the room a week's name takes under the chart, in px (#370): where the weeks
// are narrower than that, every k-th week is named, counted from the week
// picked, so no two names run into each other
//
const NAME_ROOM = 64;

//
// the band's name (#370), on one line where the band has room for it, and on
// two where it hasn't: about how wide a character of it is at 12px, as the
// track record reckons it, and how far under the first line the second stands
//
const ONE_LINE = ['Not in yet'];
const TWO_LINES = ['Not in', 'yet'];
const LABEL_CHAR = 6.5;
const LABEL_LINE = 14;

//
// each week's bar half as wide as its week, and no wider than 44px; a week with
// no alerts a 2px sliver on the axis, so it reads as none rather than as a week
// not scored (#370). By day the bars are the reviewed mock's blue gray; at
// night the chart's muted gray taken a fifth of the way toward the page's
// color, as the muted gray itself, across a year of bars, stood out over the
// lines that cross them
//
const BAR_GAP = '25%';
const BAR_WIDEST = 44;
const SLIVER = 2;
const BAR_BY_DAY = '#8a9199';
const BAR_TOWARD_PAGE = 0.2;

//
// a row's number by its `key`, or null where it has none (#370): a format 14
// row has no alerts or NOAA's count, and a week not scored has no alerts
//
function numberIn(row, key) {
    return row && Number.isFinite(row[key]) ? row[key] : null;
}

/**
 * one state's weeks as the chart draws them (#370), oldest first: every week
 * from its first to its newest, each by its Monday, `week`, with the count
 * predicted for it, the usual for that week of the year, NOAA's count and its
 * alerts, each null where its row has none -- and all of them in a week the
 * predictions have no row for, as where a Monday's run was missed. None for a
 * state the rows don't name.
 */
function weeksOf(rows, state) {
    const mine = rows.filter((row) => row.state === state && Boolean(row.week));
    const named = mine.map((row) => row.week).sort();
    const weeks = [];

    for (let week = named[0]; week <= named[named.length - 1]; week = weeksAfter(week, 1)) {
        weeks.push(week);
    }

    return weeks.map((week) => {
        const row = mine.find((each) => each.week === week);

        return {
            week: week,
            predicted: numberIn(row, 'predicted'),
            usual: numberIn(row, 'usual'),
            noaa: numberIn(row, 'noaa'),
            alerts: numberIn(row, 'alerts'),
        };
    });
}

/**
 * the weeks at the end of a state's chart not in yet (#370), each its Monday:
 * every week after the newest it has alerts for -- or every week, where it has
 * none for any.
 */
function weeksWaiting(points) {
    const last = points.map((point) => point.alerts !== null).lastIndexOf(true);

    return points.slice(last + 1).map((point) => point.week);
}

/**
 * the counts' axis (#370): from 0 to the first round number at or over the
 * highest count the chart draws, `values`, in about four steps, each 1, 2 or 5
 * of a power of ten and never under 1, so each count it names is a whole one.
 * `ticks` are the counts it names, `domain` its two ends.
 */
export function countScale(values) {
    const high = Math.max(0, ...values.filter(Number.isFinite));
    const rough = Math.max(high, 1) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(1, [1, 2, 5, 10].map((each) => each * power).find((each) => each >= rough));
    const top = Math.max(Math.ceil(high / step), 1) * step;
    const ticks = [];

    for (let at = 0; at <= top; at += step) {
        ticks.push(at);
    }

    return { domain: [0, top], ticks: ticks };
}

//
// a count to one place, as the state table prints it (#370) -- see
// states-table.jsx's tenthsWords: '6.4' for 6.39, and '1,204.5'
//
function tenthsWords(value) {
    return (Math.round(value * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

//
// a week's alerts, a whole count (#370): '9' for the trainer's 9.0, and
// '1,204'
//
function alertsWords(value) {
    return Math.round(value).toLocaleString('en-US');
}

//
// how many alerts a state had in a week, `alerts`, as the line under the chart
// says it (#370): 'there were none', 'there was 1', 'there were 9'; and for a
// week with none in, 'not in yet' where it is one of the newest weeks not over,
// `waiting`, and 'not scored' for one before them
//
function hadWords(alerts, waiting) {
    if (alerts === null) {
        return waiting ? 'not in yet' : 'not scored';
    }

    if (alerts === 0) {
        return 'there were none';
    }

    return alerts === 1 ? 'there was 1' : `there were ${alertsWords(alerts)}`;
}

/**
 * what the line under the chart says of the week picked, `point`, of the state
 * named `name` (#370): the week, Monday to Sunday; the count predicted, and
 * NOAA's where the card shows NOAA's, `outlook`, and the week has one, each to
 * one place; how many alerts there were, or that the week is not in yet,
 * `waiting`; and the usual for that week of the year, where it has one:
 *
 *     Alabama, Jan 4 – Jan 10: predicted 6.4, NOAA 7.8, there were 9. The usual
 *     for that week of the year is 5.9.
 *
 * A week the predictions have no row for has no prediction.
 */
function weekWords(point, name, outlook, waiting) {
    const week = `${name}, ${weekSpan(point.week)}`;

    if (point.predicted === null) {
        return `${week}: no prediction.`;
    }

    const counts = [
        `predicted ${tenthsWords(point.predicted)}`,
        outlook && point.noaa !== null ? `NOAA ${tenthsWords(point.noaa)}` : null,
        hadWords(point.alerts, waiting),
    ].filter(Boolean).join(', ');
    const usual = point.usual === null ? '' : ` The usual for that week of the year is ${tenthsWords(point.usual)}.`;

    return `${week}: ${counts}.${usual}`;
}

//
// the states the rows name (#370), each once, in the order of their names,
// Alabama to Wyoming -- see zips-page.jsx's stateName
//
function statesOf(rows) {
    return Array.from(new Set(rows.map((row) => row.state)))
        .sort((a, b) => stateName(a).localeCompare(stateName(b)));
}

/**
 * a week's name under the chart (#370), as the track record names its weeks --
 * see track-chart.jsx's WeekTick -- for every k-th of its `weeks`, counted from
 * the week `picked`, where they are too narrow for each to have room for its
 * own: recharts hands each the axis's `width`, and its place on it, `index`.
 * Nothing for the others.
 */
function WeekName({ width, index, weeks, picked, colors, ...props }) {
    const every = Math.max(1, Math.ceil(NAME_ROOM / (width / weeks.length)));

    return Math.abs(index - weeks.indexOf(picked)) % every === 0
        ? <WeekTick {...props} picked={picked} colors={colors} />
        : null;
}

WeekName.propTypes = {
    width: PropTypes.number,
    index: PropTypes.number,
    weeks: PropTypes.arrayOf(PropTypes.string).isRequired,
    picked: PropTypes.string.isRequired,
    colors: PropTypes.object.isRequired,
};

/**
 * the name of the band over a state's weeks not in yet (#370), at its foot, as
 * the track record names its own -- see track-chart.jsx's ShadedBand: 'Not in
 * yet' on one line where the band has room for it, and on two, 'Not in' and
 * 'yet', where it hasn't, in the middle of the band, or set in from its right
 * where it is too narrow even for those. The weeks under the band are
 * predicted, so this card's lines run on into it: the name is drawn over them,
 * on a halo of the page's color, so a line under it leaves it legible.
 * Recharts hands it the whole area of the weeks the band lies over.
 */
export function LaterName({ x, y, width, height, colors }) {
    if (![x, y, width, height].every(Number.isFinite)) {
        return null;
    }

    const fits = (line) => line.length * LABEL_CHAR + 8 <= width;
    const lines = fits(ONE_LINE[0]) ? ONE_LINE : TWO_LINES;
    const inside = fits(lines[0]);
    const at = inside ? x + width / 2 : x + width - 4;

    return (
        <text
            className='model-not-in-name'
            y={y + height - 10 - (lines.length - 1) * LABEL_LINE}
            textAnchor={inside ? 'middle' : 'end'}
            fill={colors.ink}
            stroke={colors.page}
            strokeWidth={3}
            paintOrder='stroke'
            fontSize={12}
        >
            {lines.map((line, index) => <tspan key={line} x={at} dy={index ? LABEL_LINE : 0}>{line}</tspan>)}
        </text>
    );
}

LaterName.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    width: PropTypes.number,
    height: PropTypes.number,
    colors: PropTypes.object.isRequired,
};

//
// a line of the chart as the legend draws it (#370), as the track record's
// legend draws its own -- see track-chart.jsx's GuessMark: the count predicted,
// with its dot; NOAA's, with its smaller one; and the usual, dashed, its dashes
// shorter on the shorter mark
//
function LineMark({ kind, colors }) {
    const shapes = {
        predicted: (
            <>
                <line x1='1' y1='6' x2='17' y2='6' stroke={colors.better} strokeWidth='2.5' />
                <circle cx='9' cy='6' r='3' fill={colors.better} />
            </>
        ),
        noaa: (
            <>
                <line x1='1' y1='6' x2='17' y2='6' stroke={colors.noaa} strokeWidth='2' />
                <circle cx='9' cy='6' r='2.5' fill={colors.noaa} />
            </>
        ),
        usual: <line x1='1' y1='6' x2='17' y2='6' stroke={colors.baseline} strokeWidth='2' strokeDasharray='6 4' />,
    };

    return (
        <svg className='model-mark' width='18' height='12' viewBox='0 0 18 12' aria-hidden='true'>
            {shapes[kind]}
        </svg>
    );
}

LineMark.propTypes = {
    kind: PropTypes.oneOf(['predicted', 'noaa', 'usual']).isRequired,
    colors: PropTypes.object.isRequired,
};

//
// the height of a week's bar at the least, in px (#370): a sliver for a week of
// no alerts, and nothing for a week with none in
//
function sliverOf(alerts) {
    return Number.isFinite(alerts) ? SLIVER : 0;
}

//
// the card (#370), from the rows of every state with a week -- see the file's
// notes. Whether it shows NOAA's count is the page's, `noaa`, and the state
// picked's: only where the state has a count of NOAA's in some week
//
function WeeksCard({ rows, noaa }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const bar = theme === 'dark' ? mix(colors.muted, colors.page, BAR_TOWARD_PAGE) : BAR_BY_DAY;
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');
    const folded = Boolean(folds[FOLD]);

    //
    // the state the reader picked, and the week: until they pick one, the first
    // state by name, and its newest scored week
    //
    const [chosen, setChosen] = useState(null);
    const [picked, setPicked] = useState(null);

    const states = statesOf(rows);
    const state = states.includes(chosen) ? chosen : states[0];
    const name = stateName(state);
    const points = weeksOf(rows, state);
    const weeks = points.map((point) => point.week);
    const waiting = weeksWaiting(points);
    const scored = points.filter((point) => point.alerts !== null);
    const newest = scored.length ? scored[scored.length - 1] : points[points.length - 1];
    const week = weeks.includes(picked) ? picked : newest.week;
    const outlook = noaa && points.some((point) => point.noaa !== null);
    const scale = countScale(points.flatMap((point) => [point.alerts, point.predicted, point.usual, outlook ? point.noaa : null]));

    const pick = (at) => {
        if (at && at !== week) {
            setPicked(at);
        }
    };

    //
    // a week picked from the chart: the week clicked, or tapped on a phone, and
    // on a wide screen the week pointed at too, as on the track record
    //
    const pickAt = (chart) => pick(chart.activeLabel);
    const events = phone ? { onClick: pickAt } : { onClick: pickAt, onMouseMove: pickAt };

    //
    // another state keeps the week picked where it has it, and otherwise picks
    // its own newest scored
    //
    const pickState = (event) => {
        setChosen(event.target.value);
        setPicked(week);
    };

    //
    // what the table says of a count a week has none of, and of the alerts of
    // a week with none in, in the muted gray
    //
    const none = (words) => <span className='model-state-weeks-none'>{words}</span>;
    const count = (value) => (value === null ? none('–') : tenthsWords(value));
    const alerts = (point) => {
        if (point.alerts !== null) {
            return alertsWords(point.alerts);
        }

        return none(waiting.includes(point.week) ? 'not in yet' : 'not scored');
    };

    return (
        <section className='model-card model-state-weeks' aria-labelledby='model-state-weeks-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-state-weeks-title' title={TITLE} folded={folded} onFold={() => toggle(FOLD)} />
                </div>
                {folded ? null : (
                    <p className='model-card-sub'>
                        {`What it predicted for one state each week, beside ${outlook ? 'NOAA’s outlook and ' : ''}how many alerts there were. Pick a week to see its numbers.`}
                    </p>
                )}
            </div>
            {folded ? null : (
                <>
                    <div className='model-scores model-state-weeks-pick'>
                        <span className='model-control-label' aria-hidden='true'>State</span>
                        <label className='model-score-menu'>
                            <span className='visually-hidden'>State</span>
                            <select value={state} onChange={pickState}>
                                {states.map((each) => <option key={each} value={each}>{stateName(each)}</option>)}
                            </select>
                        </label>
                    </div>
                    <ul className='model-legend' aria-label='Legend'>
                        <li>
                            <LineMark kind='predicted' colors={colors} />
                            <span>Predicted</span>
                        </li>
                        {outlook
                            ? (
                                <li>
                                    <LineMark kind='noaa' colors={colors} />
                                    <span>{NOAA_NAME}</span>
                                </li>
                            ) : null}
                        <li>
                            <Mark kind='bar' color={bar} />
                            <span>Alerts that week</span>
                        </li>
                        <li>
                            <LineMark kind='usual' colors={colors} />
                            <span>Usual: the average for that week of the year</span>
                        </li>
                        {waiting.length
                            ? (
                                <li>
                                    <Mark kind='band' color={colors.muted} />
                                    <span>Not in yet</span>
                                </li>
                            ) : null}
                    </ul>
                    <div className='model-chart-frame'>
                        <div
                            className='model-chart'
                            role='img'
                            aria-label={`${name}, ${weeksSpan(weeks[0], weeks[weeks.length - 1])}: what it predicted each week,${outlook ? ' NOAA’s outlook,' : ''} how many alerts there were, and the usual for that week of the year. The numbers are in the table below.`}
                        >
                            <ResponsiveContainer width='100%' height={HEIGHT + AXIS_HEIGHT}>
                                <ComposedChart data={points} margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }} barCategoryGap={BAR_GAP} {...events}>
                                    <CartesianGrid stroke={colors.grid} vertical={false} />
                                    <XAxis
                                        dataKey='week'
                                        {...axisStyle(colors)}
                                        height={AXIS_HEIGHT}
                                        tickMargin={2}
                                        interval={0}
                                        tick={(props) => <WeekName {...props} weeks={weeks} picked={week} colors={colors} />}
                                        label={<AxisCaption text={CAPTION} color={colors.muted} />}
                                    />
                                    <YAxis
                                        {...valueAxis(phone, colors)}
                                        domain={scale.domain}
                                        ticks={scale.ticks}
                                        interval={0}
                                        tickFormatter={(value) => value.toLocaleString('en-US')}
                                    />
                                    <ReferenceArea
                                        className='model-month-picked'
                                        x1={week}
                                        x2={week}
                                        ifOverflow={OVERFLOW}
                                        fill={colors.better}
                                        fillOpacity={PICKED_OPACITY}
                                        stroke='none'
                                    />
                                    {waiting.length
                                        ? (
                                            <ReferenceArea
                                                x1={waiting[0]}
                                                x2={waiting[waiting.length - 1]}
                                                ifOverflow={OVERFLOW}
                                                shape={(props) => <ShadedBand {...props} className='model-not-in' color={colors.muted} ink={colors.ink} />}
                                            />
                                        ) : null}
                                    <Bar
                                        dataKey='alerts'
                                        fill={bar}
                                        radius={2}
                                        maxBarSize={BAR_WIDEST}
                                        minPointSize={sliverOf}
                                        isAnimationActive={false}
                                    />
                                    {/* the usual and the count predicted joined across a week with no prediction, as the track record's lines are (#370) */}
                                    <Line dataKey='usual' stroke={colors.baseline} strokeWidth={2} strokeDasharray={PAGE_DASH} dot={false} connectNulls isAnimationActive={false} />
                                    {outlook
                                        ? (
                                            <Line
                                                dataKey='noaa'
                                                stroke={colors.noaa}
                                                strokeWidth={2}
                                                strokeLinejoin='round'
                                                dot={{ r: 2.5, fill: colors.noaa, stroke: 'none' }}
                                                isAnimationActive={false}
                                            />
                                        ) : null}
                                    <Line
                                        dataKey='predicted'
                                        stroke={colors.better}
                                        strokeWidth={2.5}
                                        strokeLinejoin='round'
                                        dot={{ r: 3.5, fill: colors.better, stroke: colors.page, strokeWidth: 1.5 }}
                                        connectNulls
                                        isAnimationActive={false}
                                    />
                                    {waiting.length
                                        ? (
                                            <ReferenceArea
                                                x1={waiting[0]}
                                                x2={waiting[waiting.length - 1]}
                                                ifOverflow={OVERFLOW}
                                                shape={(props) => <LaterName {...props} colors={colors} />}
                                            />
                                        ) : null}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <PeriodAxis
                            keys={weeks}
                            picked={week}
                            onPick={pick}
                            right={RIGHT_MARGIN}
                            label={`Weeks of ${name}’s predictions`}
                            name={weekSpan}
                        />
                    </div>
                    <p className='model-month-readout' aria-live='polite'>
                        {weekWords(points[weeks.indexOf(week)], name, outlook, waiting.includes(week))}
                    </p>
                    <Numbers
                        label={`${name}, each week`}
                        columns={[
                            { key: 'week', label: 'Week', text: true },
                            { key: 'usual', label: 'Usual' },
                            { key: 'predicted', label: 'Predicted' },
                            ...(outlook ? [{ key: 'noaa', label: 'NOAA' }] : []),
                            { key: 'alerts', label: 'Alerts' },
                        ]}
                        rows={points.filter((point) => point.predicted !== null).reverse().map((point) => ({
                            key: point.week,
                            week: weekSpan(point.week),
                            usual: count(point.usual),
                            predicted: <span className='model-state-weeks-predicted'>{tenthsWords(point.predicted)}</span>,
                            noaa: count(point.noaa),
                            alerts: alerts(point),
                        }))}
                    />
                </>
            )}
        </section>
    );
}

//
// the rows as the worker reads them (#370), each a state's prediction for a
// week -- see worker/model/report.js's state-picks
//
const ROWS = PropTypes.arrayOf(PropTypes.shape({
    week: PropTypes.string,
    state: PropTypes.string.isRequired,
    usual: PropTypes.number,
    predicted: PropTypes.number,
    alerts: PropTypes.number,
    noaa: PropTypes.number,
}));

WeeksCard.propTypes = {
    rows: ROWS.isRequired,
    noaa: PropTypes.bool.isRequired,
};

/**
 * each state's weeks, under the state card, for a signed-in reader (#370) -- see
 * the file's notes: nothing until some row has the alerts of a week scored, as
 * no format 14 row does, nor a format 15 row before its week is over. A row
 * with no week has no place on the chart, and is passed over.
 */
export default function StateWeeks({ rows, noaa = false }) {
    const dated = rows.filter((row) => Boolean(row.week));

    if (!dated.some((row) => Number.isFinite(row.alerts))) {
        return null;
    }

    return <WeeksCard rows={dated} noaa={noaa} />;
}

StateWeeks.propTypes = {
    //
    // the weather model's predictions, every week of them, newest first, as
    // the worker reads them -- see worker/model/report.js's state-picks
    //
    rows: ROWS.isRequired,
    //
    // whether the page shows NOAA's outlook -- see scores.js's noaaOf. Without
    // it, nothing on the card names NOAA, whatever counts of NOAA's the rows
    // have
    //
    noaa: PropTypes.bool,
};
