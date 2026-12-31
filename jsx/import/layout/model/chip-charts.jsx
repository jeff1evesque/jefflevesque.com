/**
 * chip-charts.jsx: the charts on the Chip equipment moves model's own page
 * (#393). Each night the model says whether to buy four makers of chip
 * equipment, Applied Materials, KLA, Lam Research and Teradyne, on the next
 * trading day, and each call is scored on every hold the listing gives the
 * model, sold 3 trading days later and 5, and from format 21 on 20 (#395) -- see
 * model-page.jsx's chipPage. Four cards, each of the hold picked, and each folds
 * as the page's others do:
 *
 *     Track record              what the four made after each night, with a buy
 *                               call or without one -- see ChipTrack
 *     Each stock                each stock's average gain on the buy calls and
 *                               on every night -- see EachStock
 *     Call options              the same of one call option on each stock, on
 *                               the 20-day hold alone (#395) -- see CallOptions
 *     Before it started         a test on past years, by year -- see PastYears
 */

import React, { useContext, useState } from 'react';
import PropTypes from 'prop-types';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceArea, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import InfoNote from '../../general/info-note.jsx';
import { themeColors } from '../../general/colors.js';
import { usePhone } from '../../general/phone.js';
import { FoldTitle, Legend, Numbers, axisStyle, useFolds, valueAxis } from './parts.jsx';
import {
    AxisCaption,
    HEIGHT,
    NIGHT_AXIS_HEIGHT,
    NIGHT_TICK_MARGIN,
    NightPicker,
    PeriodAxis,
    RIGHT_MARGIN,
    ShadedBand,
    TrackNone,
    monthOf,
    monthStarts,
} from './track-chart.jsx';
import {
    OPTIONS_HOLD,
    chartColors,
    chipStage,
    columnOf,
    firstCallResult,
    formatGain,
    formatShare,
    hasOptionsHold,
    holdKey,
    holdLabel,
    namedHold,
    newYorkToday,
    nightsWaiting,
    nightsWords,
    onThe,
    scoreIn,
    sellDay,
    weekDay,
} from './scores.js';

//
// the four cards' titles, which are their placeholders' as well while their
// reports are on the way (#393) -- see pending.jsx's PendingChart
//
export const TRACK_TITLE = 'Track record';
export const EACH_TITLE = 'Each stock';
export const OPTIONS_TITLE = 'Call options';
export const PAST_TITLE = 'Before it started';

//
// what a call option is, on the info icon after the line under Call options'
// title (#395)
//
export const OPTIONS_NOTE = 'A call option costs less than its stock and moves much more, up and down. It can lose all it cost.';

//
// how many of the newest scored nights in the model's record the Track record
// draws, a bar each (#393): as many as still stand side by side on a phone, with
// the few nights not in yet after them. On 20 days those are 21, so there it draws
// no more than 96 nights with them (#395), which leaves room for 75 scored. Its
// numbers list every night
//
const TRACK_NIGHTS = 90;
const TRACK_NIGHTS_IN_ALL = 96;

//
// the record's column of what one call option on each of the four made after a
// night, averaged, with a buy call or without one (#395): a share of what they
// cost, null until the night's 20-day result is in. A record without the column
// has nothing under this name
//
const OPTIONS_COLUMN = columnOf('baseline_option_gain', OPTIONS_HOLD);

//
// the values' axis of its bars (#393) -- see gainAxis: about how many steps it
// has; the least stretch of gains it covers, 1%, so the first nights' small ones
// don't stand as tall as big ones would; and the room it keeps past its longest
// bars, as a share of the stretch
//
const GAIN_STEPS = 5;
const GAIN_LEAST = 0.01;
const GAIN_ROOM = 0.08;

//
// its bars, in px (#393): the widest, as wide as the page's other bars, so the
// first few nights' don't fill the chart; the shortest, so a gain of almost
// nothing still shows past the zero line; and how far in from a phone's left edge
// the first night stands, so the values named inside the chart there, as wide as
// '+0.5%' and '+10%' -- see parts.jsx's valueAxis -- stand clear of the bars
//
const NIGHT_WIDEST = 24;
const NIGHT_SHORTEST = 2;
const NIGHT_VALUES_ROOM = 42;

//
// the values' axis of its bars, and of the Before it started card's (#393) -- see
// parts.jsx's valueAxis -- whose values on a phone start at the plot's very edge.
// Set in from it, as the other charts' are, the end of the zero line showed before
// '0%', which read as '−0%'
//
function gainsAxis(phone, colors) {
    return phone ? { ...valueAxis(phone, colors), tickSize: 0, tickMargin: 1 } : valueAxis(phone, colors);
}

//
// how strong the tint of the night picked is (#393): as light as the other
// charts' while its nights are wide, and stronger from 30 nights on, where a
// night is a thin strip that a light tint wouldn't show in
//
const NIGHT_PICKED = { few: 0.1, many: 0.2, from: 30 };

//
// how many months' names fit side by side under it (#393) -- see namedNights --
// on the narrowest phone and on the narrowest wide screen
//
const MONTH_NAMES = { phone: 7, wide: 16 };

//
// how wide its band of the nights not in yet has to be, in px, to have its name
// written on it (#393): a few nights beside ninety leave no room for one, and on 20
// days the 21 beside 75 have it on a wide screen and not on a phone (#395). Its
// legend names the band either way. A VIX moves model's has the same band (#398)
//
export const NOT_IN = 'Not in yet';
export const NOT_IN_ROOM = 76;

/**
 * each night the Track record draws (#393), oldest first: the newest 90 of the
 * model's record, `rows`, scored on `hold`, each by its day, `night`, with whether
 * its call was to buy, `call`, and what the four made on average, `gain`, with a
 * buy call or without one. A night is scored on the hold once the record says how
 * many of the four have a gain on it, `stocks_3d`, `stocks_5d` or `stocks_20d`:
 * one none of them has a gain on is scored too, with no `gain`.
 *
 * Then each night after them not in yet, `waiting`, through the newest before
 * `today` -- see scores.js's nightsWaiting. A night gets its row once its 3 days
 * are over, so on the 5-day hold the newest two have one, and on the 20-day hold
 * the newest 17 (#395), and say what they called. The rest have none, and a null
 * `call`. No nights not in yet for a `retired` model, which has stopped making
 * calls.
 *
 * On the 20-day hold they are 96 nights at most, so with 21 of them not in yet the
 * scored are the newest 75 (#395).
 *
 * Now and then the model says nothing for a night, which then never gets a row.
 * It is none of these nights: neither among the scored, nor among those not in
 * yet once a later night has its row.
 */
export function chipPoints(rows, hold, today, retired = false) {
    const record = rows.slice().sort((a, b) => a.day.localeCompare(b.day));
    const scored = record.filter((row) => Number.isFinite(row[columnOf('stocks', hold)]));
    const rowOn = (night) => record.find((row) => row.day === night);
    const waiting = scored.length && !retired
        ? nightsWaiting(scored[scored.length - 1].day, today).filter((night) => night > record[record.length - 1].day || rowOn(night))
        : [];
    const pointOf = (night, row, notIn) => ({
        night: night,
        call: row ? row.call === 'buy' : null,
        gain: row ? scoreIn(row.baseline, columnOf('call_gain', hold)) : null,
        waiting: notIn,
    });

    //
    // how many of the scored to draw: on 20 days as many as there is room for beside
    // those not in yet (#395), and always the newest, which the chart opens on
    //
    const room = hold === OPTIONS_HOLD
        ? Math.max(1, Math.min(TRACK_NIGHTS, TRACK_NIGHTS_IN_ALL - waiting.length))
        : TRACK_NIGHTS;

    return scored.slice(-room).map((row) => pointOf(row.day, row, false)).concat(waiting.map((night) => pointOf(night, rowOn(night), true)));
}

//
// what a night called, as the line under the Track record says it (#393), or for
// a night with no row yet, that its result is not in
//
function calledWords(call) {
    if (call === null) {
        return 'not in yet';
    }

    return call ? 'a buy call' : 'no buy call';
}

//
// what the four made over a hold, as the line under the Track record says it
// (#393), to one place: 'made +1.8%', and a loss without its minus sign, 'lost
// 1.2%' -- by what it prints as, so a loss that prints as nothing 'made 0.0%'
//
function madeWords(gain) {
    const printed = formatGain(gain, 1);

    return printed.startsWith('−') ? `lost ${printed.slice(1)}` : `made ${printed}`;
}

/**
 * what the line under the Track record says of the night picked, `point` (#393)
 * -- see chipPoints: whether it was a buy call, and what the four made on `hold`,
 * 'Night of Mon, Apr 19: a buy call. The four made +1.8% over 3 days.', or lost. A
 * night not in yet says when its days end, the night it's scored, after what it
 * called where it has a row. Once that day has gone by before `today` it says only
 * that they ended: its result is out by the next morning, or the model said
 * nothing that night, and it never comes in. One with none of the four's gains
 * ends after its call.
 */
export function chipLine(point, hold, today = null) {
    const night = `Night of ${weekDay(point.night)}: ${calledWords(point.call)}.`;

    if (point.waiting) {
        const ends = sellDay(point.night, hold);

        return today && ends < today
            ? `${night} Its ${hold} days ended on ${weekDay(ends)}.`
            : `${night} Its ${hold} days end on ${weekDay(ends)}, and it’s scored that night.`;
    }

    return point.gain === null ? night : `${night} The four ${madeWords(point.gain)} over ${hold} days.`;
}

/**
 * what the Track record says in place of its chart before the first result on
 * `hold` (#393): the day it comes in, the sell day of the model's first night --
 * see scores.js's firstCallResult -- 'Its first result comes in on Mon, Jan 4,
 * once the first night’s 3 trading days are over.' Without a first night to count
 * from, or once that day has gone by before `today` with nothing in, only that no
 * night is scored yet.
 */
export function firstChipLine(model, hold, today) {
    const day = firstCallResult(model, hold);

    return day && day >= today
        ? `Its first result comes in on ${weekDay(day)}, once the first night’s ${hold} trading days are over.`
        : 'No nights scored yet.';
}

/**
 * the values' axis of the Track record's bars (#393), which stand on zero and go
 * either way: `domain`, from a little under the biggest loss of `gains`, or zero
 * where there is none, to a little over the biggest gain; `ticks`, the values it
 * names, zero and every round step either way of it, 1, 2 or 5 of a power of ten
 * of a percent; and `places`, how many each is named to.
 */
export function gainAxis(gains) {
    const low = Math.min(0, ...gains);
    const span = Math.max(Math.max(0, ...gains) - low, GAIN_LEAST);
    const room = span * GAIN_ROOM;
    const domain = [low < 0 ? low - room : 0, low + span + room];
    const least = span / GAIN_STEPS;
    const power = 10 ** Math.floor(Math.log10(least) + 1e-9);
    const step = [1, 2, 5, 10].map((times) => times * power).find((each) => each >= least * (1 - 1e-9));
    const first = Math.ceil(domain[0] / step);
    const last = Math.floor(domain[1] / step);

    return {
        domain: domain,
        ticks: Array.from({ length: last - first + 1 }, (_, at) => Number(((first + at) * step).toFixed(6))),
        places: step < 0.01 ? 1 : 0,
    };
}

/**
 * the nights the Track record names under its axis, by their month (#393): the
 * first of each month on it -- see track-chart.jsx's monthStarts -- but the oldest
 * month's where so few of its nights are left on the chart that its name would
 * stand in the next month's room, which is then the first named.
 */
export function namedNights(nights, phone) {
    const starts = monthStarts(nights);
    const fit = phone ? MONTH_NAMES.phone : MONTH_NAMES.wide;

    return starts.length > 1 && nights.indexOf(starts[1]) * fit < nights.length ? starts.slice(1) : starts;
}

/**
 * the model's track record on the hold picked, `hold` (#393): under its title,
 * which folds it, a bar for each of the newest nights scored on it, 90 of them at
 * most, up from zero for a gain and down for a loss, as tall as what the four made
 * on average, in the better color on the nights with a buy call and in gray on the
 * rest. The nights after them not in yet, through the newest before `today`, lie
 * under a light band, 'Not in yet' -- see chipPoints.
 *
 * The night picked is tinted, and the line under the chart says what it called
 * and what the four made: the newest with a result, until the reader steps or
 * slides to another -- see track-chart.jsx's NightPicker -- points at it on a
 * wide screen or taps it on a phone. It stays picked when the hold changes.
 *
 * Under it are the numbers, the same whichever hold is picked: every night of the
 * record, the newest first, with what the four made on each of the model's
 * `holds`. Last is what one call option on each of the four made over 20 days
 * (#395), where the model has that hold and the record has the column.
 *
 * Until a buy call has a result on the hold its legend names no buy calls, and
 * before the hold's first result the card says when that comes in, in place of
 * its chart -- see firstChipLine.
 */
export function ChipTrack({ rows, model, hold, holds, today = newYorkToday() }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const plain = themeColors(theme)['gray-5'];
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the night the reader picked, or none for the newest with a result: kept on
    // every hold
    //
    const [chosen, setChosen] = useState(null);

    const points = chipPoints(rows, hold, today, Boolean(model.retired));
    const results = points.filter((point) => point.gain !== null);
    const stage = chipStage(model, hold);

    if (stage === 'waiting' || !results.length) {
        return <TrackNone title={TRACK_TITLE} message={firstChipLine(model, hold, today)} />;
    }

    const nights = points.map((point) => point.night);
    const picked = nights.includes(chosen) ? chosen : results[results.length - 1].night;
    const pickNight = (night) => {
        if (night) {
            setChosen(night);
        }
    };

    //
    // the night under the pointer picked on a wide screen, and the night tapped
    // on a phone, anywhere over or under its bar, as a Refiner moves chart's are
    //
    const events = phone
        ? { onClick: (state) => pickNight(state.activeLabel) }
        : { onMouseMove: (state) => pickNight(state.activeLabel) };

    const waiting = points.filter((point) => point.waiting).map((point) => point.night);
    const axis = gainAxis(results.map((point) => point.gain));
    const calls = results.filter((point) => point.call).length;

    //
    // the numbers' columns (#395): the night and its call, what the four made on
    // each of the model's holds, and last what the call options made, where the
    // record has it
    //
    const columns = [
        { key: 'night', label: 'Night', text: true },
        { key: 'call', label: 'Buy call', text: true },
        ...holds.map((each) => ({ key: holdKey(each.days), label: `The four, ${each.label}` })),
        ...(hasOptionsHold(holds) && rows.some((row) => row[OPTIONS_COLUMN] !== undefined)
            ? [{ key: 'options', label: `${OPTIONS_TITLE}, ${holdLabel(OPTIONS_HOLD)}` }]
            : []),
    ];

    return (
        <section
            className={`model-card model-track model-chip-track${holds.length > 2 ? ' model-chip-track-more' : ''}`}
            aria-labelledby='model-track-title'
        >
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-track-title' title={TRACK_TITLE} folded={Boolean(folds.track)} onFold={() => toggle('track')} />
                </div>
                {folds.track ? null : (
                    <>
                        <p className='model-card-sub'>
                            {`What the four made over ${hold} days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.`}
                        </p>
                        <Legend
                            label='Legend, track record'
                            items={[
                                ...(stage === 'scored' ? [{ key: 'buy', kind: 'bar', color: colors.better, label: 'Buy call' }] : []),
                                { key: 'none', kind: 'bar', color: plain, label: 'No buy call' },
                                ...(waiting.length ? [{ key: 'not-in', kind: 'band', color: colors.muted, label: NOT_IN }] : []),
                            ]}
                        />
                    </>
                )}
            </div>
            {folds.track ? null : (
                <>
                    <div
                        className='model-chart'
                        role='img'
                        aria-label={`What the four made over ${hold} days, bought the morning after each night, as a bar up or down from zero: ${nightsWords(calls)} with a buy call and ${results.length - calls} without one. The numbers are in the table below.`}
                    >
                        <ResponsiveContainer width='100%' height={HEIGHT}>
                            <BarChart data={points} margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }} {...events}>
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
                                    padding={{ left: phone ? NIGHT_VALUES_ROOM : 0, right: 0 }}
                                    label={<AxisCaption text='Night the call was made' color={colors.muted} />}
                                />
                                {/* kept, not dropped, where a night's right edge lands a hair past the plot's -- see track-chart.jsx's PeriodChart */}
                                {waiting.length
                                    ? (
                                        <ReferenceArea
                                            x1={waiting[0]}
                                            x2={waiting[waiting.length - 1]}
                                            ifOverflow='hidden'
                                            shape={(props) => <ShadedBand {...props} className='model-not-in model-chip-not-in' label={props.width < NOT_IN_ROOM ? '' : NOT_IN} color={colors.muted} ink={colors.ink} />}
                                        />
                                    ) : null}
                                <ReferenceArea
                                    className='model-track-picked'
                                    x1={picked}
                                    x2={picked}
                                    ifOverflow='hidden'
                                    fill={colors.better}
                                    fillOpacity={nights.length < NIGHT_PICKED.from ? NIGHT_PICKED.few : NIGHT_PICKED.many}
                                    stroke='none'
                                />
                                <Bar
                                    dataKey='gain'
                                    maxBarSize={NIGHT_WIDEST}
                                    minPointSize={(gain) => (gain === null ? 0 : NIGHT_SHORTEST)}
                                    radius={[2, 2, 0, 0]}
                                    isAnimationActive={false}
                                >
                                    {points.map((point) => <Cell key={point.night} fill={point.call ? colors.better : plain} />)}
                                </Bar>
                                <ReferenceLine y={0} stroke={colors.muted} />
                                {/* after the zero line, so a phone's '0%', inside the chart, stands over it -- see parts.jsx's valueAxis */}
                                <YAxis
                                    {...gainsAxis(phone, colors)}
                                    domain={axis.domain}
                                    ticks={axis.ticks}
                                    interval={0}
                                    tickFormatter={(value) => formatGain(value, axis.places)}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <NightPicker nights={nights} picked={picked} onPick={pickNight} />
                    <p className='model-month-readout' aria-live='polite'>
                        {chipLine(points[nights.indexOf(picked)], hold, today)}
                    </p>
                    <Numbers
                        label={TRACK_TITLE}
                        columns={columns}
                        rows={rows.slice().reverse().map((row) => {
                            const cells = {
                                key: row.day,
                                night: weekDay(row.day),
                                call: row.call === 'buy' ? 'Yes' : 'No',
                                options: formatGain(row[OPTIONS_COLUMN], 1),
                            };

                            holds.forEach((each) => {
                                cells[holdKey(each.days)] = formatGain(scoreIn(row.baseline, columnOf('call_gain', each.days)), 1);
                            });

                            return cells;
                        })}
                    />
                </>
            )}
        </section>
    );
}

ChipTrack.propTypes = {
    //
    // the model's track record, a row per scored night, oldest first, each with
    // what it called and what the four made on each hold, and from format 21 on
    // what the call options made (#395) -- see worker/model/report.js. None
    // before its first result
    //
    rows: PropTypes.array.isRequired,
    //
    // the listing's model: its scores on each hold, which say how far it has
    // come; its task and when it started, for the day of its first result -- see
    // scores.js's firstCallResult; and whether it is retired
    //
    model: PropTypes.shape({
        task: PropTypes.string,
        started: PropTypes.string,
        retired: PropTypes.string,
        live: PropTypes.object,
        holds: PropTypes.object,
    }).isRequired,
    //
    // the hold picked over the page, in trading days, 3, 5 or 20
    //
    hold: PropTypes.number.isRequired,
    //
    // every hold the listing gives the model, in the picker's order (#395) -- see
    // scores.js's listedHolds -- each a column of the numbers
    //
    holds: PropTypes.arrayOf(PropTypes.shape({
        days: PropTypes.number.isRequired,
        label: PropTypes.string.isRequired,
    })).isRequired,
    //
    // today in New York, 'YYYY-MM-DD': the nights before it not in yet
    //
    today: PropTypes.string,
};

//
// the two bars a row of Each stock has (#393), and of Call options (#395), the one
// on the nights with a buy call over the one on every night: what its gain is kept
// under in the row -- see stockRows -- chartColors' name for its color, and its
// name in the legend
//
const STOCK_BARS = [
    { key: 'calls', color: 'better', label: 'On the buy calls' },
    { key: 'every', color: 'baseline', label: 'On every night' },
];

//
// the rows of Each stock (#393), each with its average gain on the buy calls,
// `calls`, and on every night, `every`: the four averaged first, from the score
// and the baseline of the hold in the summary, `held`, and then the stocks in
// the order of `picks`, as the hold keys its own entries by stock, in no order
// of theirs. A stock that nothing names goes by its id. A gain the summary
// doesn't have is null, as both are for a stock the hold has no entry for. The
// rows of Call options are made the same way (#395), `held` being what the
// summary has of the hold's call options
//
function stockRows(held, picks) {
    const four = {
        key: 'four',
        name: 'The four, averaged',
        calls: scoreIn(held.score, 'call_gain'),
        every: scoreIn(held.baseline, 'call_gain'),
    };

    return [four].concat((picks || []).map((pick) => {
        const stock = held.picks ? held.picks[pick.id] : null;

        return {
            key: pick.id,
            name: pick.name || (stock && stock.name) || pick.id,
            calls: scoreIn(stock, 'call_gain'),
            every: scoreIn(stock, 'gain'),
        };
    }));
}

//
// a gain in percent, to the two places it prints to (#393) -- see scores.js's
// formatGain -- as its bar is drawn: one that prints as 0.00% is neither a gain
// nor a loss, and has no bar, as one the summary doesn't have has none
//
function drawnGain(gain) {
    return Number.isFinite(gain) ? Number((gain * 100).toFixed(2)) : 0;
}

//
// one bar of a row (#393) with its gain past its end, on a scale `span` percent
// of gain wide with zero at `zero`% of it: to the right of zero for a gain, and
// to the left for a loss. A loss is placed by its right edge, so a bar too short
// to see, which the stylesheet draws a little longer, grows away from zero
// either way. With no bar, the gain, or a dash for none, stands right of zero
//
function GainBar({ gain, color, zero, span }) {
    const drawn = drawnGain(gain);
    const side = drawn < 0 ? 'right' : 'left';
    const from = drawn < 0 ? 100 - zero : zero;
    const length = (Math.abs(drawn) / span) * 100;

    return (
        <span className={`model-each-line${drawn < 0 ? ' model-each-down' : ''}`}>
            {drawn
                ? <span className='model-each-bar' style={{ [side]: `${from.toFixed(2)}%`, width: `${length.toFixed(2)}%`, backgroundColor: color }} />
                : null}
            <span className='model-each-gain' style={{ [side]: `${(from + length).toFixed(2)}%` }}>{formatGain(gain)}</span>
        </span>
    );
}

GainBar.propTypes = {
    //
    // the average gain, a share, or null for none
    //
    gain: PropTypes.number,
    color: PropTypes.string.isRequired,
    //
    // the row's scale: where zero stands on it, in percent of its width, and the
    // percent of gain from its one end to the other
    //
    zero: PropTypes.number.isRequired,
    span: PropTypes.number.isRequired,
};

//
// what the summary's `averages` have of the hold picked, `hold` (#395), or null
// where they have nothing of it
//
function averagesOn(averages, hold) {
    return (averages && averages.holds && averages.holds[holdKey(hold)]) || null;
}

//
// the card that Each stock (#393) and Call options (#395) both are, each handed
// what differs: a row for the four averaged and then one for each stock, in the
// order of the summary's `picks`, each with two sideways bars, its average gain on
// the nights with a buy call and on every night, from `held` -- see stockRows.
// Every bar is on one scale from a zero line, to its right for a gain and to its
// left for a loss, with its gain at its end. Each card has a scale of its own, as
// call options move much more than their stocks. A row is named to a screen reader
// as one picture of its gains, as a pair's two bars are -- see pairs-page.jsx's
// MoveBars.
//
// Until a night with a buy call has a result, each row has one bar, on every night,
// and the line under the title and the legend say only that. There is no card
// before the first result, nor for no `held`. It has its days and its score as a
// hold of the listing's model does, so they say which of these it is -- see
// scores.js's chipStage
//
function StockGains({ id, title, fold, className = '', legend, lead, note = null, held = null, picks = null, hold }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const [folds, toggle] = useFolds('model-page');
    const stage = chipStage({ holds: { [holdKey(hold)]: held } }, hold);

    if (stage === 'waiting') {
        return null;
    }

    const folded = Boolean(folds[fold]);
    const called = stage === 'scored';
    const line = `${lead}, ${called ? 'on the buy calls and on every night' : 'on every night'}.`;
    const bars = STOCK_BARS.filter((bar) => called || bar.key === 'every');
    const rows = stockRows(held, picks);

    //
    // the one scale, from the greatest loss drawn to the greatest gain, with zero
    // on it either way
    //
    const drawn = rows.flatMap((row) => bars.map((bar) => drawnGain(row[bar.key])));
    const low = Math.min(0, ...drawn);
    const span = Math.max(0, ...drawn) - low || 1;
    const zero = (-low / span) * 100;

    //
    // a row's gains in words, 'no result' for one it has none of: read aloud, a
    // dash says nothing
    //
    const said = (row) => bars
        .map((bar) => `${row[bar.key] === null ? 'no result' : formatGain(row[bar.key])} ${bar.label.toLowerCase()}`)
        .join(', ');

    return (
        <section className={`model-card model-each-stock${className ? ` ${className}` : ''}`} aria-labelledby={id}>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id={id} title={title} folded={folded} onFold={() => toggle(fold)} />
                </div>
                {folded ? null : (
                    <>
                        <p className='model-card-sub'>
                            {note ? <InfoNote note={note} className='model-noted'>{line}</InfoNote> : line}
                        </p>
                        <Legend
                            label={legend}
                            items={bars.map((bar) => ({ key: bar.key, kind: 'bar', color: colors[bar.color], label: bar.label }))}
                        />
                    </>
                )}
            </div>
            {folded ? null : (
                <ul className={`model-each-rows${low < 0 ? ' model-each-losses' : ''}`}>
                    {rows.map((row) => (
                        <li key={row.key}>
                            <div className='model-each-row' role='img' aria-label={`${row.name}: ${said(row)}`}>
                                <span className='model-each-name'>{row.name}</span>
                                <span className='model-each-plot'>
                                    <span className='model-each-zero' style={{ left: `${zero.toFixed(2)}%` }} />
                                    {bars.map((bar) => (
                                        <GainBar key={bar.key} gain={row[bar.key]} color={colors[bar.color]} zero={zero} span={span} />
                                    ))}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

//
// the summary's averages, null where it has none, and in them each hold's: its
// days, the four's score and baseline, each stock's gains by its id, and on the
// 20-day hold the same of their call options (#395) -- see worker/model/report.js
//
const AVERAGES = PropTypes.shape({
    holds: PropTypes.object,
});

//
// the four stocks, from the summary, in the order they are drawn, each by its id
// where it has no name
//
const PICKS = PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
}));

StockGains.propTypes = {
    //
    // the card's title, its id on the page, the name it is folded under -- see
    // parts.jsx's useFolds -- and a class of its own beside the one both cards have
    //
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    fold: PropTypes.string.isRequired,
    className: PropTypes.string,
    //
    // what a screen reader calls its legend
    //
    legend: PropTypes.string.isRequired,
    //
    // how the line under the title starts, what was averaged, ahead of which
    // nights it was averaged over, and the note on an info icon after the line,
    // or null for none
    //
    lead: PropTypes.string.isRequired,
    note: PropTypes.string,
    //
    // the averages drawn, or null for none: how many nights they take in, the
    // four's score and baseline, and each stock's gains by its id
    //
    held: PropTypes.shape({
        days: PropTypes.number,
        score: PropTypes.object,
        baseline: PropTypes.object,
        picks: PropTypes.object,
    }),
    picks: PICKS,
    //
    // the hold picked over the page, in trading days, which `held` is on
    //
    hold: PropTypes.number.isRequired,
};

/**
 * what each of the four made on average on the hold picked, `hold` (#393), titled
 * 'Each stock', from the summary's `averages` -- see StockGains. Nothing before the
 * hold's first result, nor where the summary has no averages for the hold.
 */
export function EachStock({ averages = null, picks = null, hold }) {
    return (
        <StockGains
            id='model-each-title'
            title={EACH_TITLE}
            fold='stocks'
            legend='Legend, each stock'
            lead={`Average gain over ${hold} days`}
            held={averagesOn(averages, hold)}
            picks={picks}
            hold={hold}
        />
    );
}

EachStock.propTypes = {
    averages: AVERAGES,
    picks: PICKS,
    //
    // the hold picked over the page, in trading days, 3, 5 or 20
    //
    hold: PropTypes.number.isRequired,
};

/**
 * what one call option on each of the four made on average on the hold picked,
 * `hold` (#395), titled 'Call options': a second result of the same calls, beside
 * the shares', from the summary's `averages` and drawn as Each stock is -- see
 * StockGains -- with what a call option is on an info icon. Each gain is a share of
 * what the call option cost. Nothing where the summary has no call options for the
 * hold, as it has them for the 20-day hold alone, nor before their first result.
 */
export function CallOptions({ averages = null, picks = null, hold }) {
    const held = averagesOn(averages, hold);

    return (
        <StockGains
            id='model-options-title'
            title={OPTIONS_TITLE}
            fold='options'
            className='model-each-options'
            legend='Legend, call options'
            lead={`Average gain over ${hold} days of one call option on each stock, as a share of what it cost`}
            note={OPTIONS_NOTE}
            held={held && held.options}
            picks={picks}
            hold={hold}
        />
    );
}

CallOptions.propTypes = {
    averages: AVERAGES,
    picks: PICKS,
    //
    // the hold picked over the page, in trading days: the 20-day hold, the one
    // with call options
    //
    hold: PropTypes.number.isRequired,
};

//
// the chart of the past years (#393): how tall it is, in px, and under it the
// axis its years are named on, which their buttons stand over -- see
// '.model-past .model-nights' in '_model.scss', as tall
//
const PAST_HEIGHT = 220;
const PAST_AXIS_HEIGHT = 30;

//
// the room each year keeps beside its two bars, on either side of them (#393):
// little on a phone, where eleven years have about 25px each and their bars 8px,
// and more on a wide screen, so a year's two bars stand together however wide the
// chart is. The two are 2px apart, and no wider than the page's other bars
//
const PAST_YEAR_GAP = { phone: '13%', wide: '28%' };
const PAST_BAR_GAP = 2;
const PAST_BAR_WIDEST = 24;

//
// how far in from the chart's left edge a phone's first year starts, in px, so
// the values named inside the chart there -- see parts.jsx's valueAxis -- stand
// clear of its bars, the widest too, '−0.5%' (#393). The years' buttons start as
// far in -- see '.model-past .model-nights' in '_model.scss'
//
const PAST_VALUES_ROOM = 42;

//
// how much of the better color tints the year picked, as its button under the
// chart is tinted (#393) -- see '.model-night' in '_model.scss'
//
const PAST_PICKED_OPACITY = 0.1;

//
// the most copies that may do as well as the test did, as a share of them all,
// and what a copy is, on the info icon after how many did (#393)
//
const PAST_COPIES_LIMIT = 0.05;
const PAST_COPIES_NOTE = 'A copy is the same test with its dates mixed up, so whatever it makes is luck. The fewer that do as well, the better.';

//
// what the card says right after what the test is, on the hold whose results are
// scored with call options too (#395) -- see scores.js's OPTIONS_HOLD -- as the
// test's are not
//
const PAST_SHARES_ONLY = 'It’s with the shares: there are no option prices from those years.';

//
// the test's numbers on the hold picked (#393), or null where it has none
//
function pastOn(check, hold) {
    return (check && check.holds[holdKey(hold)]) || null;
}

//
// the years of the model's test as their chart draws them (#393), from its
// numbers on one hold, `held`, oldest first: each year's name, `year`, how many
// separate trades it had, `trades`, what each made on average, `gain`, the share
// of them that made money, `wins`, and what buying every morning made, `morning`.
// A number the test doesn't have is null, as the gain and the share of a year
// with no trades are
//
function pastYears(held) {
    return held.years.map((each) => ({
        year: String(each.year),
        trades: each.trades,
        gain: each.gain,
        wins: each.wins,
        morning: each.baseline_gain,
    }));
}

//
// how many trades there were (#393), '294', or a dash where the test doesn't say
//
function tradesCount(trades) {
    return trades === null ? '–' : trades.toLocaleString('en-US');
}

//
// the test's trades in words, or a year's of them (#393): how many there were,
// what each made on average, with `after` after it, and the share that made
// money, '22 separate trades, +2.50% each, 77% made money'. Where there were none
// it says only that
//
function tradesWords({ trades, gain, wins }, after = '') {
    if (trades === 0) {
        return 'no separate trades';
    }

    const one = trades === 1;

    return `${tradesCount(trades)} separate ${one ? 'trade' : 'trades'}, ${formatGain(gain)}${one ? '' : ' each'}${after}, ${formatShare(wins)} made money`;
}

//
// the years the test ran over (#393), ahead of its totals: '2016 to 2026: ', or
// '2026: ' for one. Nothing where the test doesn't say. A VIX moves model's test is
// said the same way (#398)
//
export function pastSpan({ first, last }) {
    if (!first || !last) {
        return '';
    }

    const from = first.slice(0, 4);
    const to = last.slice(0, 4);

    return from === to ? `${from}: ` : `${from} to ${to}: `;
}

/**
 * how the model's test, `check`, went over all its years on one hold, `held`
 * (#393): '2016 to 2026: 294 separate trades, +0.88% each after costs, 60% made
 * money. Buying every morning: +0.34%, 55%.' A number it doesn't have is a dash.
 */
export function pastTotals(check, held) {
    return `${pastSpan(check)}${tradesWords(held, ' after costs')}. Buying every morning: ${formatGain(held.baseline_gain)}, ${formatShare(held.baseline_wins)}.`;
}

/**
 * what the line under the chart says of the year picked, `point` (#393) -- see
 * pastYears: '2026: 22 separate trades, +2.50% each, 77% made money. Every
 * morning: +0.07%.', or of a year with none, '2019: no separate trades. Every
 * morning: +0.40%.' A number the year doesn't have is a dash.
 */
export function pastYearLine(point) {
    return `${point.year}: ${tradesWords(point)}. Every morning: ${formatGain(point.morning)}.`;
}

/**
 * how many copies of the model's test, `check`, with the wrong dates, did as well
 * as it did on one hold, `held`, and the most that may (#393): '11 of 1,000
 * copies with the wrong dates did as well. The limit is 50.' Said the same way
 * over the limit as under it. Null where the test doesn't have the numbers.
 */
export function pastCopies({ copies }, held) {
    if (!copies || held.copies_as_good === null) {
        return null;
    }

    const count = (share) => Math.round(share * copies).toLocaleString('en-US');

    return `${count(held.copies_as_good)} of ${count(1)} copies with the wrong dates did as well. The limit is ${count(PAST_COPIES_LIMIT)}.`;
}

/**
 * a year's name under its two bars (#393), in the middle of them: '2016', or
 * `short`, '’16', on a phone, where eleven years leave no room for four digits
 * each. In gray, and in the page's ink and bold where it is the year `picked`.
 */
export function PastYearTick({ x, y, payload, picked, short, colors }) {
    if (!payload || !Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
    }

    const on = payload.value === picked;

    return (
        <text
            className='model-past-year'
            x={x}
            y={y}
            dy={11}
            textAnchor='middle'
            fill={on ? colors.ink : colors.muted}
            fontSize={12}
            fontWeight={on ? 600 : 400}
        >
            {short ? `’${payload.value.slice(-2)}` : payload.value}
        </text>
    );
}

PastYearTick.propTypes = {
    x: PropTypes.number,
    y: PropTypes.number,
    payload: PropTypes.object,
    picked: PropTypes.string.isRequired,
    short: PropTypes.bool.isRequired,
    colors: PropTypes.object.isRequired,
};

/**
 * how the model's test on past years went, before its first night, on the hold
 * picked, `hold` (#393): under its title, which folds it, how it went over all
 * its years, and then a chart of two bars a year, its trades' average gain in the
 * better color and buying every morning's in the baseline's, up from zero for a
 * gain and down for a loss, with its values' axis made as the Track record's is
 * -- see gainAxis.
 *
 * The year picked is tinted, and the line under the chart gives its numbers: the
 * newest, until the reader points at another on a wide screen, taps one on a
 * phone, or reaches one from the keyboard -- see track-chart.jsx's PeriodAxis. It
 * stays picked when the hold changes. Under it, how many of the test's copies did
 * as well, with what a copy is on an info icon, and every year's numbers, the
 * newest first. On the 20-day hold it says before the copies that the test is with
 * the shares, as the page has a result with call options there too (#395).
 *
 * With no years in the test there is no chart, line or table of them, and the
 * words stay. Nothing where the test has no numbers for the hold.
 */
export function PastYears({ check = null, hold }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const phone = usePhone();
    const [folds, toggle] = useFolds('model-page');

    //
    // the year the reader picked, or none for the newest: kept on every hold
    //
    const [chosen, setChosen] = useState(null);

    const held = pastOn(check, hold);

    if (!held) {
        return null;
    }

    const points = pastYears(held);
    const years = points.map((point) => point.year);
    const picked = years.includes(chosen) ? chosen : years[years.length - 1];
    const pickYear = (year) => {
        if (year) {
            setChosen(year);
        }
    };

    //
    // the year under the pointer picked on a wide screen, and the year tapped on
    // a phone, anywhere over or under its bars, as the Track record's nights are
    //
    const events = phone
        ? { onClick: (state) => pickYear(state.activeLabel) }
        : { onMouseMove: (state) => pickYear(state.activeLabel) };

    const axis = gainAxis(points.flatMap((point) => [point.gain, point.morning]).filter((gain) => gain !== null));
    const copies = pastCopies(check, held);

    return (
        <section className='model-card model-past' aria-labelledby='model-past-title'>
            <div className='model-card-head'>
                <div className='model-card-title'>
                    <FoldTitle as='h5' id='model-past-title' title={PAST_TITLE} folded={Boolean(folds.past)} onFold={() => toggle('past')} />
                </div>
                {folds.past ? null : (
                    <>
                        <p className='model-card-sub'>{pastTotals(check, held)}</p>
                        {years.length
                            ? (
                                <Legend
                                    label='Legend, past years'
                                    items={[
                                        { key: 'trades', kind: 'bar', color: colors.better, label: 'Its trades' },
                                        { key: 'mornings', kind: 'bar', color: colors.baseline, label: 'Every morning' },
                                    ]}
                                    note='Average gain a trade, after costs.'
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
                                        aria-label={`Average gain a trade${onThe(hold)}, after costs, by year: its trades beside buying every morning. The numbers are in the table below.`}
                                    >
                                        <ResponsiveContainer width='100%' height={PAST_HEIGHT + PAST_AXIS_HEIGHT}>
                                            <BarChart
                                                data={points}
                                                barGap={PAST_BAR_GAP}
                                                barCategoryGap={phone ? PAST_YEAR_GAP.phone : PAST_YEAR_GAP.wide}
                                                margin={{ top: 12, right: RIGHT_MARGIN, bottom: 4, left: 0 }}
                                                {...events}
                                            >
                                                <CartesianGrid stroke={colors.grid} vertical={false} />
                                                <XAxis
                                                    dataKey='year'
                                                    {...axisStyle(colors)}
                                                    height={PAST_AXIS_HEIGHT}
                                                    interval={0}
                                                    padding={{ left: phone ? PAST_VALUES_ROOM : 0, right: 0 }}
                                                    tick={(props) => <PastYearTick {...props} picked={picked} short={phone} colors={colors} />}
                                                />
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
                                                <ReferenceLine y={0} stroke={colors.muted} />
                                                {/* over the zero line, which would otherwise be drawn through a phone's '0%', named inside the plot */}
                                                <YAxis
                                                    {...gainsAxis(phone, colors)}
                                                    domain={axis.domain}
                                                    ticks={axis.ticks}
                                                    interval={0}
                                                    tickFormatter={(value) => formatGain(value, axis.places)}
                                                />
                                                <Bar dataKey='gain' className='model-past-trades' fill={colors.better} maxBarSize={PAST_BAR_WIDEST} radius={[2, 2, 0, 0]} isAnimationActive={false} />
                                                <Bar dataKey='morning' className='model-past-mornings' fill={colors.baseline} maxBarSize={PAST_BAR_WIDEST} radius={[2, 2, 0, 0]} isAnimationActive={false} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <PeriodAxis keys={years} picked={picked} onPick={pickYear} right={RIGHT_MARGIN} label='Past years' name={(year) => year} />
                                </div>
                                <p className='model-month-readout' aria-live='polite'>
                                    {pastYearLine(points[years.indexOf(picked)])}
                                </p>
                            </>
                        ) : null}
                    <p className='model-chart-note model-past-copies'>
                        A test on past years, not its own calls.
                        {hold === OPTIONS_HOLD ? ` ${PAST_SHARES_ONLY}` : null}
                        {copies ? <>{' '}<InfoNote note={PAST_COPIES_NOTE} className='model-noted'>{copies}</InfoNote></> : null}
                    </p>
                    {years.length
                        ? (
                            <Numbers
                                label={`${PAST_TITLE}${namedHold(hold)}`}
                                columns={[
                                    { key: 'year', label: 'Year', text: true },
                                    { key: 'trades', label: 'Separate trades' },
                                    { key: 'gain', label: 'Each made' },
                                    { key: 'wins', label: 'Made money' },
                                    { key: 'morning', label: 'Every morning' },
                                ]}
                                rows={points.slice().reverse().map((point) => ({
                                    key: point.year,
                                    year: point.year,
                                    trades: tradesCount(point.trades),
                                    gain: formatGain(point.gain),
                                    wins: formatShare(point.wins),
                                    morning: formatGain(point.morning),
                                }))}
                            />
                        ) : null}
                </>
            )}
        </section>
    );
}

PastYears.propTypes = {
    //
    // the test on past years, from the model's summary -- see
    // worker/model/report.js: its first and last days, how many copies it was
    // set beside, and in `holds`, each hold's numbers by its key, '3d', '5d' and
    // from format 21 on '20d' (#395), or null where the test has none for it.
    // Null for a summary with no test
    //
    check: PropTypes.shape({
        first: PropTypes.string,
        last: PropTypes.string,
        copies: PropTypes.number,
        holds: PropTypes.objectOf(PropTypes.shape({
            trades: PropTypes.number,
            gain: PropTypes.number,
            wins: PropTypes.number,
            baseline_gain: PropTypes.number,
            baseline_wins: PropTypes.number,
            copies_as_good: PropTypes.number,
            years: PropTypes.arrayOf(PropTypes.shape({
                year: PropTypes.number,
                trades: PropTypes.number,
                gain: PropTypes.number,
                wins: PropTypes.number,
                baseline_gain: PropTypes.number,
            })),
        })),
    }),
    //
    // the hold picked over the page, in trading days, 3, 5 or 20
    //
    hold: PropTypes.number.isRequired,
};
