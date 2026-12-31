/**
 * compare-chart.jsx: two or three models of one task, compared over /model's
 * lists (#243): their track records' averages on one chart, over as many scored
 * days as the listing's `average_days` (#293), each beside its own know-nothing
 * baseline, dashed in its color (#263).
 *
 * Models of different tasks are compared on a score of what each one's picks
 * would have made, which both tasks name (#279): the top 10's gain, or how many
 * of them won. The chart then has a picker of its own, of those scores alone,
 * where with one task it follows that task's, and the line under its title says
 * where the trades are not alike: how long each list's last on the hold it is on
 * (#363), and that options swing far more than stocks. An options model is drawn
 * on its 1-day hold's, as the listing scores it.
 *
 * From #300 each model is drawn on the hold its list is on, where its track
 * record has the hold, and on its plain scores where it has none -- as the
 * track chart draws a second model -- each day once the hold's result is in. The
 * model of 5-minute moves is drawn on its 5, 15 or 30-minute hold (#361).
 *
 * Models of Refiner moves are compared as any two day models of one task
 * (#376), and the line under the title says whose score is over which picks,
 * as each one's pools the calls on its own -- see picksNote. On Loss and
 * Up/down AUC, it calls each one's baseline the same model trained without the
 * floods, not a know-nothing one.
 *
 * From format 20 models of Chip equipment moves are compared so too, each on the
 * hold its list is on, 3 days or 5 (#393), or 20 from format 21 on (#395). Their
 * buy calls can be few and far between, so a line averages every scored night so
 * far rather than the newest 20, as the line under the title, the chart's
 * description and its table say, and each one's baseline is buying every night.
 * Every night is scored, with a buy call or without one, so a night without one
 * keeps its place on the line, the average so far carried over it -- see
 * scores.js's rowScored.
 *
 * From format 22 models of VIX moves are compared on the same nights alone (#398),
 * those when every one ticked made a call, as one of them makes a call only on some
 * -- see VixCompare. On the same nights they have the same baseline, so it is one
 * line, and under the chart is how each did in a test on past years.
 *
 * Each model is drawn in the color it was given when it was ticked, which it
 * keeps for as long as it stays ticked -- see ModelLayout.pick -- so unticking
 * one does not repaint the others. The legend names each in the page's own text
 * beside a swatch of its line.
 *
 * Note: a baseline for each model, from its own record's averages. Each
 *       record carries the baseline's scores on its own model's days, and they
 *       differ -- on 2026-10-15 the baseline's loss was 1.733 in tables-gnn's and
 *       1.702 in pt-gnn's -- and the trainer judges each model against its own.
 *       One line for them all could draw a model ahead of the baseline on the day
 *       it was taken down for being behind its own.
 *
 * Note: the days are every day any of them was scored on. A day one of them was
 *       not running is a gap in its line, and the tooltip says why: it had not
 *       started, it had retired, or it has no score for the day -- or, for its
 *       newest days alone, that its result on its hold is not in yet (#363), as
 *       an option's is a trading day after a stock's.
 */

import React, { useContext } from 'react';
import PropTypes from 'prop-types';
import {
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ThemeModeContext } from '../../general/theme-mode.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { Legend, Mark, NoBox, Numbers, Readout, ScorePicker, axisNote, axisStyle, tickGap, usePanelDay } from './parts.jsx';
import {
    BASELINE_DASH,
    COMPARE_COLORS,
    DEFAULT_HOLD,
    EVERY_NIGHT,
    NAMED_HOLDS,
    VIX_HOLDS,
    VIX_SCORE,
    WITHOUT_FLOODS,
    alignDays,
    averageDays,
    chartColors,
    columnOf,
    daysWaiting,
    formatScore,
    formatTick,
    holdKey,
    holdLabel,
    holdsFor,
    holdsOf,
    inChips,
    inRefiners,
    inVix,
    isFormula,
    isMinuteHold,
    longDay,
    namedHold,
    nightsWords,
    refinerBaseline,
    resultDays,
    resultName,
    rowScored,
    scoreIn,
    scoreOf,
    sharedCalls,
    sharedScores,
    shortDay,
    tradesOptions,
} from './scores.js';

//
// how long a list's trades last on the hold it is on (#363), or on its task's
// first for a list with none: '15 minutes', '5 trading days', or on the 1-day
// hold, from when to when -- a stock is bought and sold the same day, and an
// option is sold the trading day after
//
function tradeLength(task, hold) {
    const on = hold || holdsFor(task)[0].days;

    if (isMinuteHold(on)) {
        return holdLabel(on);
    }

    if (on > 1) {
        return `${on} trading days`;
    }

    return `9:40 to 3:40 the ${tradesOptions(task) ? 'next trading' : 'same'} day`;
}

/**
 * how the trades of the lists compared differ (#279), for the line under the
 * chart's title, or nothing where they are traded alike: where any lasts longer
 * than another, how long each one's last (#363), in the order of `lists`, each {
 * task, hold }; and where options meet stocks, that they swing more.
 */
export function tradesLine(lists) {
    const tasks = lists.map((list) => list.task);
    const lengths = lists.map((list) => tradeLength(list.task, list.hold));
    const differ = lengths.some((length) => length !== lengths[0]);
    const swing = tasks.some(tradesOptions) && !tasks.every(tradesOptions);
    const each = lengths.map((length, at) => `${length} for ${tasks[at].name}`);

    return [
        differ ? `These trades last different lengths: ${each.slice(0, -1).join(', ')}, and ${each[each.length - 1]}.` : '',
        swing ? `Options ${differ ? 'also ' : ''}swing far more than stocks.` : '',
    ].filter(Boolean).join(' ');
}

//
// the chart's height, in px, at every width: a phone's chart is as tall as a
// wide screen's, and narrower
//
const HEIGHT = 300;

//
// what the pages say of a day a model has no score for, and never will
//
const NO_SCORE = 'no score this day';

//
// what each line is for models of Chip equipment moves (#393), as the line under
// the title, the chart's description and its table's name say it, where any
// other model's is an average of its newest days alone
//
const EVERY_SCORED = 'averages of every scored night so far';

//
// why a model has no point on a day: before it started, after it retired, or a
// day it was running and has no score for
//
function absence(model, day) {
    if (model.started && day < model.started) {
        return 'not started yet';
    }

    if (model.retired && day > model.retired) {
        return 'retired';
    }

    return NO_SCORE;
}

//
// a list of names as a sentence says it: 'a and b', 'a, b and c'
//
function together(names) {
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join('');
}

/**
 * whose score is over what, over a comparison of Refiner moves models (#376),
 * for the line under the chart's title: each one's score pools the calls on
 * its own picks, so mlp-refinery-floods' is over Valero and the five refiners,
 * and gnn-refinery-floods' over Valero alone -- 'Each score is over the
 * model’s own picks: Valero and Five refiners for mlp-refinery-floods, and
 * Valero alone for gnn-refinery-floods.' Each model's picks are its summary's,
 * in `summaries` by its name, by the names the worker gives them, in their
 * order, and the models in the order of `models`, those compared.
 *
 * Nothing while any of their summaries is on its way, where one could not be
 * had or names no pick, and for models of any other task.
 */
export function picksNote(models, summaries) {
    const named = models.map((model) => {
        const summary = inRefiners(model) ? summaries[model.name] : null;

        return summary && Array.isArray(summary.picks) ? summary.picks.map((pick) => pick.name) : [];
    });

    if (!models.length || named.some((names) => !names.length)) {
        return '';
    }

    const each = named.map((names, at) => `${names.length > 1 ? together(names) : `${names[0]} alone`} for ${models[at].name}`);
    const all = each.length > 1 ? `${each.slice(0, -1).join(', ')}, and ${each[each.length - 1]}` : each[0];

    return `Each score is over the model’s own picks: ${all}.`;
}

//
// what a model's baseline is called in the legend, the panel and the table
//
function baselineOf(name) {
    return `${name}’s baseline`;
}

//
// the card's title, naming the models compared, and the way to clear them
//
function CompareTitle({ names, onClear }) {
    return (
        <div className='model-card-title'>
            <h5>{`Comparing ${together(names)}`}</h5>
            <button type='button' className='model-clear' onClick={onClear}>Clear</button>
        </div>
    );
}

CompareTitle.propTypes = {
    names: PropTypes.arrayOf(PropTypes.string).isRequired,
    onClear: PropTypes.func.isRequired,
};

//
// the models compared of any task but VIX moves
//
function DaysCompare({ picks, records, score, task, tasks = [task], summaries = {}, onScore = null, onClear }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const names = picks.map((pick) => pick.model.name);
    const lower = scoreOf(score).lower;
    const waiting = picks.filter((pick) => records[pick.model.name] === undefined);
    const missing = picks.filter((pick) => records[pick.model.name] === null);

    //
    // whether the models compared are of Chip equipment moves (#393), which are
    // compared with no other task's
    //
    const chips = inChips(task);

    //
    // how many scored days each line averages (#293): the listing's, which every
    // model in it carries, so the first one compared says it for them all. A line
    // of a Chip equipment moves model averages every scored night, however many
    // days the listing says (#393). `lines` is how the line under the title says
    // it, and `averages` how the chart's description and its table's name do
    //
    const days = averageDays(picks[0].model);
    const lines = chips ? EVERY_SCORED : `averages of the last ${days} days`;
    const averages = chips ? EVERY_SCORED : `${days}-day averages`;

    //
    // models of more than one task (#279): what each predicts, the scores the
    // chart can be picked on, and how their trades differ, on the hold each
    // one's list is on (#363)
    //
    const across = tasks.length > 1;
    const listOf = (each) => ({ ...picks.find((pick) => pick.model.task === each.id), task: each });
    const trades = across ? tradesLine(tasks.map(listOf)) : '';

    //
    // whose score is over which picks, for models of Refiner moves (#376), from
    // each one's summary -- see picksNote. It is said where the trades are
    //
    const note = picksNote(picks.map((pick) => pick.model), summaries);

    //
    // what each model's own baseline is, as the line under the title and the
    // chart's description say it: the know-nothing baseline, but for models of
    // Refiner moves on Loss and Up/down AUC (#376), whose baseline is the same
    // model trained without the floods -- see scores.js's refinerBaseline -- and
    // for those of Chip equipment moves, whose is buying every night (#393)
    //
    const floods = inRefiners(task) && refinerBaseline(score) === WITHOUT_FLOODS;
    let ownBaseline = 'know-nothing baseline';

    if (chips) {
        ownBaseline = `baseline, buying ${EVERY_NIGHT}`;
    } else if (floods) {
        ownBaseline = 'baseline, the same model trained without the floods';
    }

    const held = {};

    names.forEach((name) => {
        held[name] = records[name] || [];
    });

    //
    // the column each model is drawn on (#300): the hold its list is on, where
    // its record has the hold, and the score's own otherwise
    //
    const columns = {};

    picks.forEach((pick) => {
        const hold = pick.hold && holdsOf(records[pick.model.name]).some((each) => each.days === pick.hold) ? pick.hold : null;

        columns[pick.model.name] = { column: columnOf(score, hold), hold: hold };
    });

    //
    // a model's average and its baseline's on a day, on its column: none on a
    // day whose result on its hold is not in yet, whose average would be of the
    // days before it alone. A night of Chip equipment moves with no buy call has
    // its result as any other has (#393) -- see rowScored -- so its average is
    // that of the nights so far
    //
    const averageOf = (row, name, field) => {
        const { column, hold } = columns[name];

        return row && (!hold || rowScored(row, score, hold)) ? scoreIn(row[field], column) : null;
    };

    const aligned = alignDays(held);

    //
    // the days a model has no row for while its result is still on its way
    // (#363): an option's comes in a trading day after a stock's, and a 5-minute
    // model's the same day -- see resultDays. They are the days after its newest
    // row too late for its result to be in by `now`, the newest trading day any
    // model compared has results in for, counted in the chart's days. A day it
    // has no row for before them never will have one
    //
    const lagOf = (model) => {
        const its = tasks.find((each) => each.id === model.task) || task;

        return resultDays(its, holdsFor(its)[0].days);
    };
    const newest = {};
    let now = -1;

    picks.forEach(({ model }) => {
        newest[model.name] = aligned.map((entry) => Boolean(entry[model.name])).lastIndexOf(true);

        if (newest[model.name] >= 0) {
            now = Math.max(now, newest[model.name] + lagOf(model));
        }
    });

    const coming = (model, at) => newest[model.name] >= 0 && at > newest[model.name] && at + lagOf(model) > now;
    const data = aligned.map((entry) => {
        const point = { day: entry.day };

        picks.forEach((pick) => {
            const row = entry[pick.model.name];

            point[`slot${pick.slot}`] = averageOf(row, pick.model.name, 'average');
            point[`base${pick.slot}`] = averageOf(row, pick.model.name, 'baseline_average');
        });

        return point;
    });

    //
    // the day its panel shows, as the model page's panels do: the day pointed
    // at, the latest until then, or on a phone the day tapped -- see
    // usePanelDay
    //
    const panel = usePanelDay(aligned.length ? aligned[aligned.length - 1].day : null);

    const tipOf = (label) => {
        const entry = aligned.find((each) => each.day === label);

        if (!entry) {
            return null;
        }

        //
        // a model on a hold with no result for the day is left out of the rows,
        // and why is said under them (#300), as for one not running that day: its
        // result is not in yet, where it is still on its way (#363), or it has no
        // score
        //
        const unscored = (pick) => {
            const { hold } = columns[pick.model.name];

            return Boolean(hold) && !rowScored(entry[pick.model.name], score, hold);
        };

        const why = ({ model }) => {
            const { hold } = columns[model.name];
            const notIn = `its ${resultName(hold || DEFAULT_HOLD)} is not in yet`;

            if (entry[model.name]) {
                return daysWaiting(held[model.name], score, hold).includes(entry.day) ? notIn : NO_SCORE;
            }

            const gone = absence(model, entry.day);

            return gone === NO_SCORE && coming(model, aligned.indexOf(entry)) ? notIn : gone;
        };

        //
        // a model whose record has no column for the score, as a stock model's
        // written before the top 10's had, comes after the rest (#279), as does
        // a Chip equipment moves model before its first buy call (#393)
        //
        const scored = picks
            .filter((pick) => entry[pick.model.name] && !unscored(pick))
            .sort((a, b) => {
                const x = averageOf(entry[a.model.name], a.model.name, 'average');
                const y = averageOf(entry[b.model.name], b.model.name, 'average');

                if (x === null || y === null) {
                    return (x === null) - (y === null);
                }

                return lower ? x - y : y - x;
            });

        //
        // the models best first, then each one's own baseline, in the same order
        //
        const rows = scored.map((pick) => {
            const row = entry[pick.model.name];

            //
            // how many days its average takes in (#363), which its name says while
            // they are fewer than the listing's: none where it has no average --
            // and never for Chip equipment moves, whose average is of every
            // night it has (#393)
            //
            const count = scoreIn(row.average_counts, columns[pick.model.name].column);
            const fewer = !chips && count && count < averageDays(pick.model);

            return {
                key: pick.model.name,
                mark: <Mark kind='line' color={COMPARE_COLORS[pick.slot]} />,
                name: fewer ? `${pick.model.name} (${count} ${count === 1 ? 'day' : 'days'})` : pick.model.name,
                value: formatScore(averageOf(row, pick.model.name, 'average'), score),
            };
        }).concat(scored
            .filter((pick) => averageOf(entry[pick.model.name], pick.model.name, 'baseline_average') !== null)
            .map((pick) => ({
                key: `base-${pick.model.name}`,
                mark: <Mark kind='dashed' color={COMPARE_COLORS[pick.slot]} />,
                name: baselineOf(pick.model.name),
                value: formatScore(averageOf(entry[pick.model.name], pick.model.name, 'baseline_average'), score),
            })));

        const absent = picks
            .filter((pick) => !entry[pick.model.name] || unscored(pick))
            .map((pick) => `${pick.model.name}: ${why(pick)}`);

        return { title: longDay(entry.day), rows: rows, foot: absent.length ? absent.join(' · ') : null };
    };

    //
    // a value as a cell of the table holds it: blank on a day it has none
    //
    const cell = (value) => (value === null ? '' : formatScore(value, score));

    return (
        <section className='model-card model-compare' aria-label='Comparison'>
            <div className='model-card-head'>
                <CompareTitle names={names} onClear={onClear} />
                {across && onScore
                    ? (
                        <div className='model-controls model-compare-controls'>
                            <ScorePicker score={score} onScore={onScore} offered={sharedScores(tasks)} />
                        </div>
                    ) : null}
                <p className='model-card-sub'>
                    {`${together(tasks.map((each) => each.name))}, scored on the same days. `}
                    {trades ? `${trades} ` : ''}
                    {note ? `${note} ` : ''}
                    {`Lines are ${lines}, and each model’s own ${ownBaseline}${chips || floods ? ',' : ''} is dashed in its color. ${axisNote(score)}`}
                </p>
                <Legend
                    items={[
                        ...picks.map((pick) => ({
                            key: pick.model.name,
                            kind: 'line',
                            color: COMPARE_COLORS[pick.slot],
                            label: (
                                <>
                                    <span className='model-legend-name'>{pick.model.name}</span>
                                    {namedHold(columns[pick.model.name].hold, true)}
                                </>
                            ),
                        })),
                        ...picks.map((pick) => ({
                            key: `base-${pick.model.name}`,
                            kind: 'dashed',
                            color: COMPARE_COLORS[pick.slot],
                            label: baselineOf(pick.model.name),
                        })),
                    ]}
                />
            </div>
            {missing.length
                ? (
                    <p className='model-note'>
                        {`The track record of ${together(missing.map((pick) => pick.model.name))} could not be loaded.`}
                    </p>
                ) : null}
            {waiting.length
                ? <p className='model-status'>Loading the track records&hellip;</p>
                : (
                    <div className='model-chart' role='img' aria-label={`${scoreOf(score).label}, ${averages} ${chips ? 'for' : 'of'} ${together(names)}, each beside its own ${ownBaseline}. The numbers are in the table below.`}>
                        <ResponsiveContainer width='100%' height={HEIGHT}>
                            <ComposedChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: 0 }} {...panel.events()}>
                                <CartesianGrid stroke={colors.grid} vertical={false} />
                                <XAxis
                                    dataKey='day'
                                    tickFormatter={shortDay}
                                    minTickGap={tickGap(panel.phone)}
                                    {...axisStyle(colors)}
                                />
                                <YAxis
                                    width={56}
                                    domain={['auto', 'auto']}
                                    reversed={lower}
                                    tickFormatter={(value) => formatTick(value, score)}
                                    {...axisStyle(colors)}
                                />
                                <Tooltip content={NoBox} cursor={{ stroke: colors.muted, strokeWidth: 1 }} />
                                {/* each line joined across the days its model was not scored between its first and its last (#315) */}
                                {picks.map((pick) => (
                                    <Line
                                        key={`base-${pick.model.name}`}
                                        dataKey={`base${pick.slot}`}
                                        name={baselineOf(pick.model.name)}
                                        stroke={COMPARE_COLORS[pick.slot]}
                                        strokeWidth={1.5}
                                        strokeDasharray={BASELINE_DASH}
                                        dot={false}
                                        isAnimationActive={false}
                                        connectNulls
                                    />
                                ))}
                                {picks.map((pick) => (
                                    <Line
                                        key={pick.model.name}
                                        dataKey={`slot${pick.slot}`}
                                        name={pick.model.name}
                                        stroke={COMPARE_COLORS[pick.slot]}
                                        strokeWidth={2}
                                        dot={false}
                                        isAnimationActive={false}
                                        connectNulls
                                    />
                                ))}
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                )}
            {waiting.length ? null : <Readout tip={tipOf(panel.dayFor())} line={!panel.phone} />}
            <Numbers
                label={`${scoreOf(score).label}, ${averages}`}
                columns={[
                    { key: 'day', label: 'Day', text: true },
                    ...picks.map((pick) => ({ key: `slot${pick.slot}`, label: pick.model.name })),
                    ...picks.map((pick) => ({ key: `base${pick.slot}`, label: baselineOf(pick.model.name) })),
                ]}
                rows={data.slice().reverse().map((point) => {
                    const row = { key: point.day, day: shortDay(point.day) };

                    picks.forEach((pick) => {
                        row[`slot${pick.slot}`] = cell(point[`slot${pick.slot}`]);
                        row[`base${pick.slot}`] = cell(point[`base${pick.slot}`]);
                    });

                    return row;
                })}
            />
        </section>
    );
}

//
// the values' axis of a comparison of shares (#398): from one round tenth to another
// past every one of `values`, never under 0% or over 100%, with a line every 10%, or
// every 20% where they are further apart than half. At least one step long, where
// every value is the same
//
export function shareAxis(values) {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const steps = high - low > 0.5 ? 5 : 10;
    let from = Math.floor(low * steps + 1e-6);
    let to = Math.ceil(high * steps - 1e-6);

    if (from >= to) {
        from = Math.max(0, from - 1);
        to = Math.min(steps, to + 1);
    }

    const ticks = Array.from({ length: to - from + 1 }, (each, at) => (from + at) / steps);

    return { domain: [ticks[0], ticks[ticks.length - 1]], ticks: ticks };
}

//
// how the models of VIX moves compared did in a test on past years (#398), each by its
// name, on each hold: from its summary's `check`, over the nights the formula made a
// call, `shared`, where it is one of them, `few`, and over every night where it isn't.
// So on a hold the nights and the baseline are the same for every one of them
//
function pastOf(summary, hold, few) {
    const held = summary && summary.check ? summary.check.holds[holdKey(hold)] : null;

    return (held && (few ? held.shared : held)) || null;
}

/**
 * 'On past years' (#398), a table under a comparison of VIX moves models, `picks`: how
 * often each was right in a test on past years, a row each and one for the baseline, on
 * each hold, over the nights its column names -- see pastOf. New nights are few for a
 * long time, and this is there from the first day. Under it, that it is a test, and of
 * which years.
 *
 * Bars stand in for a model whose summary is on its way, and dashes for one whose
 * summary could not be had, or has no test. Nothing where none of them has one.
 */
export function PastNights({ picks, summaries }) {
    const few = picks.some((pick) => isFormula(pick.model));
    const names = picks.map((pick) => pick.model.name);
    const checks = names.map((name) => (summaries[name] ? summaries[name].check : null)).filter(Boolean);
    const loading = names.some((name) => summaries[name] === undefined);

    if (!checks.length && !loading) {
        return null;
    }

    //
    // on each hold, the numbers of the first model that has them, whose nights and
    // baseline are every one's
    //
    const columns = VIX_HOLDS.map((hold) => ({
        ...hold,
        any: names.map((name) => pastOf(summaries[name], hold.days, few)).find(Boolean) || null,
    }));
    const bar = <PendingBar width='3rem' />;
    const share = (value) => formatScore(value, VIX_SCORE);
    const [{ first, last }] = checks.length ? checks : [{}];
    const years = first && last ? `, ${first.slice(0, 4)} to ${last.slice(0, 4)}` : '';

    return (
        <div className='model-compare-past'>
            <h6 id='model-compare-past'>On past years</h6>
            <table aria-labelledby='model-compare-past'>
                <thead>
                    <tr>
                        <td />
                        {columns.map((column) => (
                            <th key={column.days} scope='col'>
                                {`${column.label}${column.any ? ', ' : ''}`}
                                {column.any ? <span>{nightsWords(column.any.nights)}</span> : null}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {names.map((name) => (
                        <tr key={name}>
                            <th scope='row'>{name}</th>
                            {columns.map((column) => {
                                const past = pastOf(summaries[name], column.days, few);

                                return <td key={column.days}>{summaries[name] === undefined ? bar : share(past && past.acc_up)}</td>;
                            })}
                        </tr>
                    ))}
                    <tr>
                        <th scope='row'>Baseline</th>
                        {columns.map((column) => (
                            <td key={column.days}>{!column.any && loading ? bar : share(column.any && column.any.baseline_acc_up)}</td>
                        ))}
                    </tr>
                </tbody>
            </table>
            <p className='model-chart-note'>{`A test on past years${years}, not their own calls.`}</p>
        </div>
    );
}

PastNights.propTypes = {
    //
    // the models compared, and every model's summary by name: undefined while one is on
    // its way, null where it could not be had
    //
    picks: PropTypes.arrayOf(PropTypes.shape({
        model: PropTypes.shape({
            name: PropTypes.string.isRequired,
            type: PropTypes.string,
        }).isRequired,
    })).isRequired,
    summaries: PropTypes.object.isRequired,
};

/**
 * two or three models of VIX moves compared (#398), on the hold their list is on, over
 * the nights when every one of them made a call that has a result -- see scores.js's
 * sharedCalls. One of them, a formula, makes a call only on some nights, and an average
 * over each one's own nights would set its few beside all of theirs. Without it, they
 * are every scored night. A line for each model in its color, the share of those nights
 * it called right so far, and one dashed for the baseline, the same for all of them on
 * the same nights. The panel under the chart and the table say the same numbers, and
 * then comes how each did on past years -- see PastNights.
 *
 * Until there is such a night, it says so in place of the chart, and the past years
 * stay.
 */
function VixCompare({ picks, records, task, summaries = {}, onClear }) {
    const { theme } = useContext(ThemeModeContext);
    const colors = chartColors(theme);
    const names = picks.map((pick) => pick.model.name);
    const hold = picks[0].hold || VIX_HOLDS[0].days;
    const waiting = names.some((name) => records[name] === undefined);
    const missing = names.filter((name) => records[name] === null);
    const held = {};

    if (!waiting && !missing.length) {
        names.forEach((name) => {
            held[name] = records[name];
        });
    }

    const nights = sharedCalls(held, hold);
    const data = nights.map((night) => {
        const point = { day: night.day, baseline: night.baseline };

        picks.forEach((pick) => {
            point[`slot${pick.slot}`] = night.right[pick.model.name];
        });

        return point;
    });
    const newest = nights.length ? nights[nights.length - 1] : null;
    const panel = usePanelDay(newest ? newest.day : null);
    const every = picks.length > 2 ? 'all three' : 'both';
    const share = (value) => formatScore(value, VIX_SCORE);

    //
    // nothing to draw once every record is in: no night yet when all of them made a call
    //
    const none = !waiting && !missing.length && !newest;

    //
    // a line needs two points, so on the first night each is a dot
    //
    const alone = (color) => (data.length === 1 ? { r: 3.5, fill: color, stroke: 'none' } : false);

    //
    // the panel's night: the models best first, then the baseline, and how many nights
    // their shares are of
    //
    const tipOf = (day) => {
        const night = nights.find((each) => each.day === day);

        if (!night) {
            return null;
        }

        return {
            title: longDay(night.day),
            rows: picks
                .slice()
                .sort((a, b) => night.right[b.model.name] - night.right[a.model.name])
                .map((pick) => ({
                    key: pick.model.name,
                    mark: <Mark kind='line' color={COMPARE_COLORS[pick.slot]} />,
                    name: pick.model.name,
                    value: share(night.right[pick.model.name]),
                }))
                .concat([{
                    key: 'baseline',
                    mark: <Mark kind='dashed' color={colors.baseline} />,
                    name: 'Baseline',
                    value: share(night.baseline),
                }]),
            foot: `${nightsWords(night.count)} so far`,
        };
    };

    return (
        <section className='model-card model-compare' aria-label='Comparison'>
            <div className='model-card-head'>
                <CompareTitle names={names} onClear={onClear} />
                {none ? null : (
                    <>
                        <p className='model-card-sub'>
                            {`${task.name}, on the ${newest ? nightsWords(newest.count) : 'nights'} when ${every} made a call. Lines are averages of every such night so far.`}
                        </p>
                        <Legend
                            items={[
                                ...picks.map((pick) => ({
                                    key: pick.model.name,
                                    kind: 'line',
                                    color: COMPARE_COLORS[pick.slot],
                                    label: (
                                        <>
                                            <span className='model-legend-name'>{pick.model.name}</span>
                                            {namedHold(hold)}
                                        </>
                                    ),
                                })),
                                { key: 'baseline', kind: 'dashed', color: colors.baseline, label: 'Baseline' },
                            ]}
                            note={axisNote(VIX_SCORE)}
                        />
                    </>
                )}
            </div>
            {missing.length ? <p className='model-note'>{`The track record of ${together(missing)} could not be loaded.`}</p> : null}
            {waiting ? <p className='model-status'>Loading the track records&hellip;</p> : null}
            {none ? <p className='model-status'>{`No scored night yet when ${every} made a call.`}</p> : null}
            {newest
                ? (
                    <>
                        <div
                            className='model-chart'
                            role='img'
                            aria-label={`${scoreOf(VIX_SCORE).label} of ${together(names)}, averages of every night so far when ${every} made a call, beside baseline. The numbers are in the table below.`}
                        >
                            <ResponsiveContainer width='100%' height={HEIGHT}>
                                <ComposedChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: 0 }} {...panel.events()}>
                                    <CartesianGrid stroke={colors.grid} vertical={false} />
                                    <XAxis
                                        dataKey='day'
                                        tickFormatter={shortDay}
                                        minTickGap={tickGap(panel.phone)}
                                        {...axisStyle(colors)}
                                    />
                                    <YAxis
                                        width={56}
                                        {...shareAxis(nights.flatMap((night) => [night.baseline, ...names.map((name) => night.right[name])]))}
                                        interval={0}
                                        tickFormatter={(value) => formatTick(value, VIX_SCORE)}
                                        {...axisStyle(colors)}
                                    />
                                    <Tooltip content={NoBox} cursor={{ stroke: colors.muted, strokeWidth: 1 }} />
                                    <Line
                                        dataKey='baseline'
                                        name='Baseline'
                                        stroke={colors.baseline}
                                        strokeWidth={1.5}
                                        strokeDasharray={BASELINE_DASH}
                                        dot={alone(colors.baseline)}
                                        isAnimationActive={false}
                                    />
                                    {picks.map((pick) => (
                                        <Line
                                            key={pick.model.name}
                                            dataKey={`slot${pick.slot}`}
                                            name={pick.model.name}
                                            stroke={COMPARE_COLORS[pick.slot]}
                                            strokeWidth={2}
                                            dot={alone(COMPARE_COLORS[pick.slot])}
                                            isAnimationActive={false}
                                        />
                                    ))}
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                        <Readout tip={tipOf(panel.dayFor())} line={!panel.phone} />
                        <Numbers
                            label={`${scoreOf(VIX_SCORE).label}, averages of every night so far when ${every} made a call`}
                            columns={[
                                { key: 'day', label: 'Day', text: true },
                                ...picks.map((pick) => ({ key: `slot${pick.slot}`, label: pick.model.name })),
                                { key: 'baseline', label: 'Baseline' },
                            ]}
                            rows={data.slice().reverse().map((point) => {
                                const row = { key: point.day, day: shortDay(point.day), baseline: share(point.baseline) };

                                picks.forEach((pick) => {
                                    row[`slot${pick.slot}`] = share(point[`slot${pick.slot}`]);
                                });

                                return row;
                            })}
                        />
                    </>
                ) : null}
            <PastNights picks={picks} summaries={summaries} />
        </section>
    );
}

//
// the comparison over /model's lists: of VIX moves models on the nights they share
// (#398), and of any others on every day any of them was scored on
//
function CompareChart(props) {
    return inVix(props.task) ? <VixCompare {...props} /> : <DaysCompare {...props} />;
}

CompareChart.propTypes = {
    //
    // the models compared, each with the color slot it keeps while it is ticked
    //
    picks: PropTypes.arrayOf(PropTypes.shape({
        model: PropTypes.shape({
            name: PropTypes.string.isRequired,
            task: PropTypes.string,
            started: PropTypes.string,
            retired: PropTypes.string,
            average_days: PropTypes.number,
            type: PropTypes.string,
        }).isRequired,
        slot: PropTypes.number.isRequired,
        //
        // the hold its list is on, where its task has holds (#300): days,
        // Combined, or the minutes of 5-minute moves, '15m' (#361)
        //
        hold: PropTypes.oneOfType([PropTypes.number, PropTypes.oneOf(NAMED_HOLDS)]),
    })).isRequired,
    //
    // every model's track record, by name: undefined while one is on its way,
    // null where it could not be had
    //
    records: PropTypes.object.isRequired,
    score: PropTypes.string.isRequired,
    task: PropTypes.shape({
        name: PropTypes.string.isRequired,
    }).isRequired,
    //
    // every task the models compared predict, the first ticked's first (#279):
    // its `task` alone unless they are of more than one, and then the way the
    // chart's own picker picks the score they are compared on
    //
    tasks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string.isRequired,
        scores: PropTypes.arrayOf(PropTypes.string),
    })),
    //
    // every model's summary, by name, as the lists have them (#376): undefined
    // while one is on its way, null where it could not be had. A comparison of
    // Refiner moves models names each one's picks from its own -- see picksNote -- and
    // one of VIX moves models has each one's test on past years (#398)
    //
    summaries: PropTypes.object,
    onScore: PropTypes.func,
    onClear: PropTypes.func.isRequired,
};

DaysCompare.propTypes = CompareChart.propTypes;
VixCompare.propTypes = CompareChart.propTypes;

export default CompareChart;
