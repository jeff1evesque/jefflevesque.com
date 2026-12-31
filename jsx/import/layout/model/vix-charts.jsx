/**
 * vix-charts.jsx: the charts on a VIX moves model's own page (#398). Each night the
 * model says whether the VIX will close higher 5 and 20 trading days later than it
 * closed that day -- see model-page.jsx's vixPage. Two cards, each of the hold
 * picked over the page, and each folds as the page's others do:
 *
 *     Track record         the share of its calls that were right so far, night by
 *                          night since it started -- see VixTrack
 *     Before it started    a test on past years, a point a year -- see VixPast
 *
 * One of the models, a formula, makes a call only on some nights. So a night here is
 * a call, right or wrong, or no call, and in the test its nights are its calls.
 */

import React, { useContext, useState } from 'react';
import PropTypes from 'prop-types';
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import { usePhone } from '../../general/phone.js';
import { FoldTitle, Legend, Numbers, axisNote, axisStyle, useFolds, valueAxis } from './parts.jsx';
import { NOT_IN, NOT_IN_ROOM, PAST_TITLE, namedNights, pastSpan } from './chip-charts.jsx';
import {
    AxisCaption,
    BANDS,
    HEIGHT,
    NIGHT_AXIS_HEIGHT,
    NIGHT_TICK_MARGIN,
    NightPicker,
    PICKED_DOT,
    PICKED_OPACITY,
    PeriodAxis,
    RIGHT_MARGIN,
    SHARES,
    ShadedBand,
    TITLE as TRACK_TITLE,
    TrackNone,
    monthOf,
} from './track-chart.jsx';
import {
    NO_CALL_SCORED,
    PAGE_DASH,
    VIX_HOLDS,
    VIX_SCORE,
    chartColors,
    columnOf,
    firstCallResult,
    formatClose,
    formatScore,
    formatTick,
    holdEnd,
    holdKey,
    isFormula,
    namedHold,
    newYorkToday,
    nightsWaiting,
    scoreIn,
    vixResult,
    vixStage,
    weekDay,
} from './scores.js';

//
// how far in from its left edge a phone's chart starts, in px, so the values named
// inside it there -- see parts.jsx's valueAxis -- stand clear of what it draws (#398).
// The past years' buttons start as far in -- see '.model-past .model-nights' in
// '_model.scss'
//
const VALUES_ROOM = 42;

//
// a share of calls that were right, as both cards print it (#398): '60.5%'
//
function shareOf(value) {
    return formatScore(value, VIX_SCORE);
}

/**
 * each night the Track record draws (#398), oldest first: every night of the
 * model's record, `rows`, whose result on `hold` is in, by its day, `night`, with:
 *
 *     result      what became of it -- see scores.js's vixResult
 *     call        which way it was called, 'up' or 'down', or null with no call
 *     close       where the VIX closed that night
 *     then        and where it closed at the hold's end
 *     model       the share of the model's calls that were right from its first
 *                 scored night to this one, null until one of them counts
 *     baseline    and the baseline's on the same nights
 *
 * A night without a call, or whose close was exactly where it was, leaves both
 * shares as they were the night before.
 *
 * Then each night after them not in yet, `result` 'waiting', through the newest
 * before `today` -- see scores.js's nightsWaiting. A night gets its row once its 5
 * days are over, so on the 20-day hold the newest 15 have one. None for a `retired`
 * model, which has stopped making calls. Now and then a model says nothing for a
 * night, which then never gets a row: it is none of these nights once a later one
 * has its row.
 */
export function vixPoints(rows, hold, today, retired = false) {
    const record = rows.slice().sort((a, b) => a.day.localeCompare(b.day));
    const scored = record.filter((row) => vixResult(row, hold) !== 'waiting');
    const waiting = scored.length && !retired
        ? nightsWaiting(scored[scored.length - 1].day, today)
            .filter((night) => night > record[record.length - 1].day || record.some((row) => row.day === night))
        : [];
    const right = columnOf(VIX_SCORE, hold);

    return scored
        .map((row) => ({
            night: row.day,
            result: vixResult(row, hold),
            call: row[columnOf('call', hold)],
            close: row.close,
            then: row[columnOf('close', hold)],
            model: scoreIn(row.average, right),
            baseline: scoreIn(row.baseline_average, right),
        }))
        .concat(waiting.map((night) => ({
            night: night,
            result: 'waiting',
            call: null,
            close: null,
            then: null,
            model: null,
            baseline: null,
        })));
}

/**
 * what the line under the Track record says of the night picked, `point` (#398) --
 * see vixPoints: which way it was called and whether that was right, and where the
 * VIX closed that day and at the end of `hold`:
 *
 *     'Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and
 *     at 16.20 on Fri, May 7.'
 *
 * A night without a call says so in its place, 'no call', and one whose close was
 * exactly where it was that the night doesn't count. A night not in yet says when
 * its days end, the night it's scored. Once that day has gone by before `today` it
 * says only that they ended: its result is out by the next morning.
 */
export function vixNightLine(point, hold, today = null) {
    const night = `Night of ${weekDay(point.night)}: `;
    const ends = holdEnd(point.night, hold);

    if (point.result === 'waiting') {
        return today && ends < today
            ? `${night}not in yet. Its ${hold} days ended on ${weekDay(ends)}.`
            : `${night}not in yet. Its ${hold} days end on ${weekDay(ends)}, and it’s scored that night.`;
    }

    if (point.result === 'same') {
        return `${night}${point.call}. The VIX closed exactly where it was, at ${formatClose(point.close)}, so this night doesn’t count.`;
    }

    const said = point.result === 'no-call' ? 'no call' : `${point.call}, and ${point.result}`;

    return `${night}${said}. The VIX closed at ${formatClose(point.close)} that day and at ${formatClose(point.then)} on ${weekDay(ends)}.`;
}

/**
 * what a VIX moves model's page says before the first result on `hold` (#398), in its
 * score card and in place of its track record's chart: the day it comes in, the one its
 * first night's hold ends on -- see scores.js's firstCallResult -- 'Its first result
 * comes in on Mon, Jan 11.' Without a first night to count from, or once that day has
 * gone by before `today` with nothing in, only that no night is scored yet.
 */
export function firstVixLine(model, hold, today) {
    const day = firstCallResult(model, hold);

    return day && day >= today ? `Its first result comes in on ${weekDay(day)}.` : 'No nights scored yet.';
}

//
// the cells of a night's row of the numbers on one hold (#398), `row` of the
// record: which way it was called, or that it wasn't, where the VIX closed at the
// hold's end, and whether the call was right. A dash for each while the hold hasn't
// ended, and for whether it was right where the night doesn't count
//
function vixCells(row, hold) {
    const result = vixResult(row, hold);
    const call = { up: 'Up', down: 'Down' }[row[columnOf('call', hold)]] || 'None';
    const key = holdKey(hold);

    return {
        [`call_${key}`]: result === 'waiting' ? '–' : call,
        [`close_${key}`]: formatClose(row[columnOf('close', hold)]),
        [`right_${key}`]: { right: 'Yes', wrong: 'No' }[result] || '–',
    };
}

//
// the numbers' columns (#398): the night and where the VIX closed on it, then for
// each hold which way it was called, where the VIX closed at its end, and whether
// the call was right
//
const TRACK_COLUMNS = [
    { key: 'night', label: 'Night', text: true },
    { key: 'close', label: 'VIX that day' },
    ...VIX_HOLDS.flatMap((hold) => [
        { key: `call_${holdKey(hold.days)}`, label: `Call, ${hold.label}`, text: true },
        { key: `close_${holdKey(hold.days)}`, label: `VIX then, ${hold.label}` },
        { key: `right_${holdKey(hold.days)}`, label: `Right, ${hold.label}`, text: true },
    ]),
];

//
// how big the hollow dots are (#398), in px, to the middle of their line: far enough
// past the filled ones' edge that both show where the two shares are the same. The
// baseline's one point on a first night, and a year's in the test on past years,
// where a phone's 31 years have about 8px each, so there both are smaller
//
const RING = { radius: 5, stroke: 2 };
const YEAR_DOTS = {
    wide: { dot: 3.5, ring: 5.5, stroke: 2 },
    phone: { dot: 2.5, ring: 3.75, stroke: 1.5 },
};

/**
 * a VIX moves model's track record on the hold picked, `hold` (#398): under its
 * title, which folds it, the share of its calls that were right from its first scored
 * night to each night since, a line in the better color, beside the baseline's on the
 * same nights, dashed, on an axis from 0% to 100%. A model that makes a call only on
 * some nights has no line until one of them counts. The nights after them not in yet
 * lie under a light band, 'Not in yet' -- see vixPoints.
 *
 * The night picked is tinted, with a dot on the model's line, and the line under the
 * chart says what it called and how that turned out -- see vixNightLine: the newest
 * with a result, until the reader steps or slides to another -- see track-chart.jsx's
 * NightPicker -- points at it on a wide screen or taps it on a phone. It stays picked
 * when the hold changes. Under it are the numbers, the same whichever hold is picked:
 * every night of the record, the newest first, on both holds.
 *
 * Before the hold's first result the card says when that comes in, in place of its
 * chart -- see firstVixLine -- and until a call counts, that none has yet.
 */
export function VixTrack({ rows, model, hold, today = newYorkToday() }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the night the reader picked, or none for the newest with a result: kept on
    // both holds
    //
    const [chosen, setChosen] = useState(null);

    const stage = vixStage(model, hold);
    const points = vixPoints(rows, hold, today, Boolean(model.retired));
    const results = points.filter((point) => point.result !== 'waiting');
    const counted = results.filter((point) => point.model !== null);

    if (stage === 'waiting' || !results.length) {
        return <TrackNone message={firstVixLine(model, hold, today)} />;
    }

    if (stage === 'no-call' || !counted.length) {
        return <TrackNone message={`${NO_CALL_SCORED}.`} />;
    }

    const nights = points.map((point) => point.night);
    const picked = nights.includes(chosen) ? chosen : results[results.length - 1].night;
    const pickNight = (night) => {
        if (night) {
            setChosen(night);
        }
    };

    //
    // the night under the pointer picked on a wide screen, and the night tapped on
    // a phone, as a Refiner moves chart's are
    //
    const events = phone
        ? { onClick: (state) => pickNight(state.activeLabel) }
        : { onMouseMove: (state) => pickNight(state.activeLabel) };

    const waiting = points.filter((point) => point.result === 'waiting').map((point) => point.night);

    //
    // a line needs two points, so where only one night has them both are dots
    //
    const alone = counted.length === 1;

    return (
        <section className='model-card model-track model-vix-track' aria-labelledby='model-track-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={TRACK_TITLE} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
                {folds.track ? null : (
                    <>
                        <p className='model-card-sub'>
                            {`The share of its ${hold}-day calls that were right so far, night by night since it started. Pick a night to see its numbers.`}
                        </p>
                        <Legend
                            label='Legend, track record'
                            items={[
                                { key: 'model', kind: 'line', color: colors.better, label: model.name },
                                { key: 'baseline', kind: 'dashed', color: colors.baseline, label: 'Baseline' },
                                ...(waiting.length ? [{ key: 'not-in', kind: 'band', color: colors.muted, label: NOT_IN }] : []),
                            ]}
                            note={axisNote(VIX_SCORE)}
                        />
                    </>
                )}
            </div>
            {folds.track ? null : (
                <>
                    <div
                        className='model-chart'
                        role='img'
                        aria-label={`The share of ${model.name}’s ${hold}-day calls that were right so far, night by night, beside baseline. The numbers are in the table below.`}
                    >
                        <ResponsiveContainer width='100%' height={HEIGHT}>
                            <ComposedChart data={points} margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }} {...events}>
                                <CartesianGrid stroke={colors.grid} vertical={false} />
                                <XAxis
                                    dataKey='night'
                                    {...axisStyle(colors)}
                                    ticks={namedNights(nights, phone)}
                                    interval='preserveStartEnd'
                                    minTickGap={2}
                                    tickFormatter={monthOf}
                                    height={NIGHT_AXIS_HEIGHT}
                                    tickMargin={NIGHT_TICK_MARGIN}
                                    label={<AxisCaption text='Night the call was made' color={colors.muted} />}
                                    padding={{ left: phone ? VALUES_ROOM : 0, right: 0 }}
                                />
                                <YAxis
                                    {...valueAxis(phone, colors)}
                                    domain={[0, 1]}
                                    ticks={SHARES}
                                    interval={0}
                                    tickFormatter={(value) => formatTick(value, VIX_SCORE)}
                                />
                                {BANDS}
                                {/* kept, not dropped, where a night's right edge lands a hair past the plot's -- see track-chart.jsx's PeriodChart */}
                                {waiting.length
                                    ? (
                                        <ReferenceArea
                                            x1={waiting[0]}
                                            x2={waiting[waiting.length - 1]}
                                            ifOverflow='hidden'
                                            shape={(props) => <ShadedBand {...props} className='model-not-in' label={props.width < NOT_IN_ROOM ? '' : NOT_IN} color={colors.muted} ink={colors.ink} />}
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
                                <Line
                                    dataKey='baseline'
                                    stroke={colors.baseline}
                                    strokeWidth={2}
                                    strokeDasharray={PAGE_DASH}
                                    dot={(dot) => (alone && dot.payload.baseline !== null
                                        ? <circle key={dot.key} className='model-track-ring' cx={dot.cx} cy={dot.cy} r={RING.radius} fill='none' stroke={colors.baseline} strokeWidth={RING.stroke} />
                                        : null)}
                                    isAnimationActive={false}
                                />
                                <Line
                                    dataKey='model'
                                    stroke={colors.better}
                                    strokeWidth={2.5}
                                    strokeLinejoin='round'
                                    dot={(dot) => ((alone || dot.payload.night === picked) && dot.payload.model !== null
                                        ? <circle key={dot.key} className='model-track-dot' cx={dot.cx} cy={dot.cy} r={PICKED_DOT} fill={colors.better} />
                                        : null)}
                                    isAnimationActive={false}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                    <NightPicker nights={nights} picked={picked} onPick={pickNight} />
                    <p className='model-month-readout' aria-live='polite'>
                        {vixNightLine(points[nights.indexOf(picked)], hold, today)}
                    </p>
                    <Numbers
                        label={TRACK_TITLE}
                        columns={TRACK_COLUMNS}
                        rows={rows.slice().reverse().map((row) => ({
                            key: row.day,
                            night: weekDay(row.day),
                            close: formatClose(row.close),
                            ...VIX_HOLDS.reduce((cells, each) => ({ ...cells, ...vixCells(row, each.days) }), {}),
                        }))}
                    />
                </>
            )}
        </section>
    );
}

VixTrack.propTypes = {
    //
    // the model's track record, oldest first, a row for each night with a 5-day
    // result -- see worker/model/report.js
    //
    rows: PropTypes.array.isRequired,
    //
    // the model, as the listing gives it
    //
    model: PropTypes.object.isRequired,
    //
    // the hold picked over the page, in trading days, 5 or 20
    //
    hold: PropTypes.number.isRequired,
    //
    // today in New York, 'YYYY-MM-DD' -- see scores.js's newYorkToday
    //
    today: PropTypes.string,
};

//
// the chart of the past years (#398): how tall it is, in px, with the axis its years
// are named on under it, which their buttons stand over -- see '.model-past
// .model-nights' in '_model.scss', as tall
//
export const PAST_HEIGHT = 220;
const PAST_AXIS_HEIGHT = 30;

//
// how much of the better color tints the year picked, as its button under the chart
// is tinted (#398) -- see '.model-night' in '_model.scss'
//
const PAST_PICKED_OPACITY = 0.1;

//
// how many years apart the ones named under the chart are (#398): 2000, 2005 and so
// on, as there is no room for all 31
//
const YEARS_NAMED = 5;

//
// the last lines of the card (#398): that it is a test, and for a model that is
// retrained, how that was done in the test
//
const PAST_NOTE = 'A test on past years, not its own calls.';
const PAST_LEARNED = 'Each month was called by a version that had learned only from the months before it.';

//
// how many nights, or for a model that makes a call only on some of them, `few`,
// how many calls (#398): '7,776 nights', '70 calls', '1 call'
//
function nightsIn(count, few) {
    const noun = few ? 'call' : 'night';

    return count === null ? '–' : `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * how a VIX moves model's test on past years, `check`, went on one hold, `held`
 * (#398), over all its years, and against the baseline year by year:
 *
 *     '1996 to 2026: right on 60.4% of 7,776 nights. Baseline: 58.2%. Ahead of it
 *     in 25 of 31 years, behind in 6.'
 *
 * Or for a model that makes a call only on some nights, `few`, over its calls, the
 * baseline on the same nights, and the years it had one in:
 *
 *     '1996 to 2026: right on 68.6% of its 899 calls. Baseline on the same nights:
 *     63.5%. Ahead of it in 11 of the 28 years with a call, behind in 6.'
 *
 * A number it doesn't have is a dash, and without its count of years there is no
 * last sentence.
 */
export function vixPastTotals(check, held, few) {
    const years = held.years.filter((each) => each.nights).length;
    const noun = years === 1 ? 'year' : 'years';
    const counted = years > 0 && held.years_ahead !== null && held.years_behind !== null;
    const ahead = few ? `of the ${years} ${noun} with a call` : `of ${years} ${noun}`;

    return [
        `${pastSpan(check)}right on ${shareOf(held.acc_up)} of ${few ? 'its ' : ''}${nightsIn(held.nights, few)}.`,
        `Baseline${few ? ' on the same nights' : ''}: ${shareOf(held.baseline_acc_up)}.`,
        counted ? `Ahead of it in ${held.years_ahead} ${ahead}, behind in ${held.years_behind}.` : '',
    ].filter(Boolean).join(' ');
}

/**
 * what the line under the chart says of the year picked, `year` (#398), one of the
 * test's: '2026: right on 59.8% of 244 nights. Baseline: 61.1%.', or for a model
 * that makes a call only on some nights, `few`, '2021: right on 70.0% of 70 calls.
 * Baseline: 65.7%.' A year with none says so: '2017: no calls.'
 */
export function vixYearLine(year, few) {
    return year.nights === 0
        ? `${year.year}: no ${few ? 'calls' : 'nights'}.`
        : `${year.year}: right on ${shareOf(year.acc_up)} of ${nightsIn(year.nights, few)}. Baseline: ${shareOf(year.baseline_acc_up)}.`;
}

/**
 * how a VIX moves model's test on past years went, before its first night, on the
 * hold picked, `hold` (#398): under its title, which folds it, how it went over all
 * its years -- see vixPastTotals -- and then a chart with two points a year, on an
 * axis from 0% to 100%: the share of that year's calls that were right, a dot in the
 * better color, and the baseline's on the same nights, a ring round it where the two
 * are the same. A year without a call has neither.
 *
 * The year picked is tinted, and the line under the chart gives its numbers -- see
 * vixYearLine: the newest, until the reader points at another on a wide screen, taps
 * one on a phone, or reaches one from the keyboard -- see track-chart.jsx's
 * PeriodAxis. It stays picked when the hold changes. Under it, that these are a
 * test's and not the model's own calls, and every year's numbers, the newest first.
 *
 * With no years in the test there is no chart, line or table of them, and the words
 * stay. Nothing where the test has no numbers for the hold.
 */
export function VixPast({ check = null, model, hold }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the year the reader picked, or none for the newest: kept on both holds
    //
    const [chosen, setChosen] = useState(null);

    const held = check ? check.holds[holdKey(hold)] : null;

    if (!held) {
        return null;
    }

    const few = isFormula(model);
    const points = held.years.map((each) => ({
        name: String(each.year),
        model: each.nights ? each.acc_up : null,
        baseline: each.nights ? each.baseline_acc_up : null,
        year: each,
    }));
    const years = points.map((point) => point.name);
    const picked = years.includes(chosen) ? chosen : years[years.length - 1];
    const pickYear = (year) => {
        if (year) {
            setChosen(year);
        }
    };

    //
    // the year under the pointer picked on a wide screen, and the year tapped on a
    // phone, anywhere over or under its points, as the Track record's nights are
    //
    const events = phone
        ? { onClick: (state) => pickYear(state.activeLabel) }
        : { onMouseMove: (state) => pickYear(state.activeLabel) };

    const size = phone ? YEAR_DOTS.phone : YEAR_DOTS.wide;

    return (
        <section className='model-card model-past model-vix-past' aria-labelledby='model-past-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-past-title' title={PAST_TITLE} folded={Boolean(folds.past)} onFold={() => toggle('past')} />
                </div>
                {folds.past ? null : (
                    <>
                        <p className='model-card-sub'>{vixPastTotals(check, held, few)}</p>
                        {years.length
                            ? (
                                <Legend
                                    label='Legend, past years'
                                    items={[
                                        { key: 'model', kind: 'dot', color: colors.better, label: model.name },
                                        { key: 'baseline', kind: 'ring', color: colors.baseline, label: 'Baseline' },
                                    ]}
                                    note='The share that were right each year.'
                                />
                            ) : null}
                    </>
                )}
            </div>
            {folds.past ? null : (
                <>
                    {years.length
                        ? (
                            <>
                                <div className='model-chart-frame'>
                                    <div
                                        className='model-chart'
                                        role='img'
                                        aria-label={`The share of ${model.name}’s ${hold}-day calls that were right in a test on past years, by year, beside baseline’s. The numbers are in the table below.`}
                                    >
                                        <ResponsiveContainer width='100%' height={PAST_HEIGHT + PAST_AXIS_HEIGHT}>
                                            <ComposedChart data={points} margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }} {...events}>
                                                <CartesianGrid stroke={colors.grid} vertical={false} />
                                                <XAxis
                                                    dataKey='name'
                                                    {...axisStyle(colors)}
                                                    height={PAST_AXIS_HEIGHT}
                                                    ticks={years.filter((year) => Number(year) % YEARS_NAMED === 0)}
                                                    interval={0}
                                                    padding={{ left: phone ? VALUES_ROOM : 0, right: 0 }}
                                                />
                                                <YAxis
                                                    {...valueAxis(phone, colors)}
                                                    domain={[0, 1]}
                                                    ticks={SHARES}
                                                    interval={0}
                                                    tickFormatter={(value) => formatTick(value, VIX_SCORE)}
                                                />
                                                {BANDS}
                                                {/* kept, not dropped, where the newest year's right edge lands a hair past the plot's -- see track-chart.jsx's PeriodChart */}
                                                <ReferenceArea
                                                    className='model-past-picked'
                                                    x1={picked}
                                                    x2={picked}
                                                    ifOverflow='hidden'
                                                    fill={colors.better}
                                                    fillOpacity={PAST_PICKED_OPACITY}
                                                    stroke='none'
                                                />
                                                <Line
                                                    dataKey='baseline'
                                                    stroke='none'
                                                    dot={(dot) => (dot.payload.baseline === null
                                                        ? null
                                                        : <circle key={dot.key} className='model-past-baseline' cx={dot.cx} cy={dot.cy} r={size.ring} fill='none' stroke={colors.baseline} strokeWidth={size.stroke} />)}
                                                    isAnimationActive={false}
                                                />
                                                <Line
                                                    dataKey='model'
                                                    stroke='none'
                                                    dot={(dot) => (dot.payload.model === null
                                                        ? null
                                                        : <circle key={dot.key} className='model-past-model' cx={dot.cx} cy={dot.cy} r={size.dot} fill={colors.better} />)}
                                                    isAnimationActive={false}
                                                />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <PeriodAxis keys={years} picked={picked} onPick={pickYear} right={RIGHT_MARGIN} label='Past years' name={(year) => year} />
                                </div>
                                <p className='model-month-readout' aria-live='polite'>
                                    {vixYearLine(points[years.indexOf(picked)].year, few)}
                                </p>
                            </>
                        ) : null}
                    <p className='model-chart-note'>{few ? PAST_NOTE : `${PAST_NOTE} ${PAST_LEARNED}`}</p>
                    {years.length
                        ? (
                            <Numbers
                                label={`${PAST_TITLE}${namedHold(hold)}`}
                                columns={[
                                    { key: 'year', label: 'Year', text: true },
                                    { key: 'nights', label: 'Nights' },
                                    { key: 'model', label: 'Right' },
                                    { key: 'baseline', label: 'Baseline' },
                                ]}
                                rows={points.slice().reverse().map((point) => ({
                                    key: point.name,
                                    year: point.name,
                                    nights: point.year.nights === null ? '–' : point.year.nights.toLocaleString('en-US'),
                                    model: shareOf(point.model),
                                    baseline: shareOf(point.baseline),
                                }))}
                            />
                        ) : null}
                </>
            )}
        </section>
    );
}

VixPast.propTypes = {
    //
    // the test on past years, from the model's summary -- see
    // worker/model/report.js: its first and last days, and in `holds`, each hold's
    // numbers by its key, '5d' and '20d', or null where the test has none for it.
    // Null for a summary with no test
    //
    check: PropTypes.shape({
        first: PropTypes.string,
        last: PropTypes.string,
        holds: PropTypes.objectOf(PropTypes.shape({
            nights: PropTypes.number,
            acc_up: PropTypes.number,
            baseline_acc_up: PropTypes.number,
            years_ahead: PropTypes.number,
            years_behind: PropTypes.number,
            years: PropTypes.arrayOf(PropTypes.shape({
                year: PropTypes.number,
                nights: PropTypes.number,
                acc_up: PropTypes.number,
                baseline_acc_up: PropTypes.number,
            })),
        })),
    }),
    //
    // the model, as the listing gives it: its name, and its type, as a formula makes
    // a call only on some nights and is never retrained
    //
    model: PropTypes.object.isRequired,
    //
    // the hold picked over the page, in trading days, 5 or 20
    //
    hold: PropTypes.number.isRequired,
};
