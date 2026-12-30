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
import { Legend, Mark, NoBox, Numbers, Readout, ScorePicker, axisNote, axisStyle, tickGap, usePanelDay } from './parts.jsx';
import {
    BASELINE_DASH,
    COMPARE_COLORS,
    DEFAULT_HOLD,
    EVERY_NIGHT,
    NAMED_HOLDS,
    WITHOUT_FLOODS,
    alignDays,
    averageDays,
    chartColors,
    columnOf,
    daysWaiting,
    formatScore,
    formatTick,
    holdLabel,
    holdsFor,
    holdsOf,
    inChips,
    inRefiners,
    isMinuteHold,
    longDay,
    namedHold,
    refinerBaseline,
    resultDays,
    resultName,
    rowScored,
    scoreIn,
    scoreOf,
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

function CompareChart({ picks, records, score, task, tasks = [task], summaries = {}, onScore = null, onClear }) {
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
                <div className='model-card-title'>
                    <h5>{`Comparing ${together(names)}`}</h5>
                    <button type='button' className='model-clear' onClick={onClear}>Clear</button>
                </div>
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
    // Refiner moves models names each one's picks from its own -- see picksNote
    //
    summaries: PropTypes.object,
    onScore: PropTypes.func,
    onClear: PropTypes.func.isRequired,
};

export default CompareChart;
