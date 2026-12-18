/**
 * states-table.jsx: a weather model's newest prediction for each of the 48
 * contiguous states, on its own page, for signed-in readers (#370).
 *
 * Each Monday night a weather model learns from the alerts through the Sunday
 * before, and predicts how many alerts each state will have in the
 * Monday-to-Sunday week that starts the following Monday. The model api serves
 * its predictions, a row for each state and week -- format 14's file the
 * newest week alone, format 15's the newest 53 -- to a signed-in reader alone
 * -- see source.js's loadStatePicks. Two cards, one over the other, each across
 * the page, of the newest week -- see newestOf:
 *
 *     When          the night it was made, the week it is for, and the Monday
 *                   night it is scored on. From the history's newest night, so
 *                   a reader signed out sees it too, and once a signed-in
 *                   reader's predictions are in, from the week they are for,
 *                   the week the table under it is of
 *     Each state    each state's predicted count, beside the usual for that
 *                   week of the year and last week's count, and NOAA's risk,
 *                   in NOAA's words, once the page shows NOAA's outlook and it
 *                   gives any, in the order and of the states the reader
 *                   picks. A state predicted above its usual is tinted the
 *                   weather badge's color
 *
 * Under the two, each state's weeks, from every week of a signed-in reader's
 * predictions -- see state-weeks.jsx.
 *
 * Where there are none to show, the second card says why, as the ZIP page does:
 * signed out, the way to sign in, and nothing is asked for; none yet; and
 * predictions that could not be read. While they are on their way, gray bars
 * stand where they will be. The When card has bars too while the history is on
 * its way, and a dash for each day where it could not be had or has no night,
 * so it never stands waiting for a night that won't come.
 *
 * Note: a link to '#model-states' -- the row's on /model -- lands on the two
 *       cards once they have drawn, as Account Settings' '#email' does. The
 *       browser looks for it only as a page loads, before they are there, and
 *       not at all when the site moves to the page itself.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { signedIn } from '../../general/account-api.js';
import { PendingLines, STAGGER } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { PICKS_FAILED, PICKS_SIGNED_OUT, loadStatePicks } from './source.js';
import { RISKS, madeDay, predictedWeek, riskWords, weekScored, weekSpan, weeksAfter } from './scores.js';
import { stateName } from './zips-page.jsx';
import StateWeeks from './state-weeks.jsx';

//
// the id the two cards are found by (#370): the row's link on /model leads to
// them, '/model/<name>#model-states', and they scroll themselves into sight for
// it
//
const STATES_ID = 'model-states';

//
// what the card's line under its title ends with where no state is predicted
// above its usual, and what the table says in its place where only those are
// shown (#370)
//
const NONE_ABOVE = 'No state is predicted above its usual.';

/**
 * the orders the state table can be sorted in (#370), its Sort picker's
 * choices, the first the one it opens on -- see sortStates:
 *
 *     over        the most over its usual first: the predicted count less the
 *                 usual count for that week of the year
 *     predicted   the most alerts predicted first
 *     state       by the state's name, Alabama to Wyoming
 */
export const STATE_SORTS = [
    { key: 'over', label: 'Most over usual' },
    { key: 'predicted', label: 'Most predicted' },
    { key: 'state', label: 'State' },
];

//
// which states the table shows (#370), its Show picker's choices: every state
// the file has, `count` of them, or only those predicted above their usual
//
function showsOf(count) {
    return [
        { key: 'all', label: `All ${count}` },
        { key: 'above', label: 'Above usual' },
    ];
}

//
// a count in tenths, as the table prints it to one place (#370): 16 for 1.6,
// and 73 for 7.26, so two counts that print alike are alike. Null where there
// is none
//
function tenthsOf(value) {
    return Number.isFinite(value) ? Math.round(value * 10) : null;
}

//
// tenths as the table prints them (#370): '1.6' for 16, '1,204.5' for 12045, and
// a dash for none
//
function tenthsWords(tenths) {
    return tenths === null
        ? '–'
        : (tenths / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

//
// last week's count as the table prints it (#370): whole where it is a whole
// number, '17' for the trainer's 17.0 and '1,204' for 1204, and to one place
// where it isn't, '2.5', as the other counts are. A dash for none
//
function lastWeekWords(value) {
    return Number.isInteger(value) ? value.toLocaleString('en-US') : tenthsWords(tenthsOf(value));
}

//
// how far over its usual a state's predicted count is (#370), in tenths, as the
// two print: 4 for 1.6 against 1.2, -3 for 0.3 under it, and null where either
// is missing
//
function overTenths(row) {
    const predicted = tenthsOf(row.predicted);
    const usual = tenthsOf(row.usual);

    return predicted === null || usual === null ? null : predicted - usual;
}

/**
 * whether a state is predicted above its usual count for that week of the year
 * (#370), as the two print: its row is tinted the weather badge's color, and
 * Show's "Above usual" keeps it. A state missing either count is not, null
 * being no more than 0.
 */
export function aboveUsual(row) {
    return overTenths(row) > 0;
}

/**
 * how far over or under its usual a state is predicted (#370), as its row says
 * it, the predicted count less the usual one, to one place as the two print:
 * '▲ 0.4 over usual', '0.3 under', 'same' where the two print alike, and a dash
 * where either is missing.
 */
export function overWords(row) {
    const over = overTenths(row);

    if (over === null) {
        return '–';
    }

    if (over > 0) {
        return `▲ ${tenthsWords(over)} over usual`;
    }

    return over < 0 ? `${tenthsWords(-over)} under` : 'same';
}

/**
 * the rows of the newest week among a weather model's predictions (#370), as
 * the worker reads them -- see worker/model/report.js's state-picks -- which
 * the state card and the When card are of: format 14's file has one week, and
 * format 15's the newest 53, newest first. The newest is found by its Monday,
 * whatever order the rows come in, and its rows keep theirs; a row that names
 * no week is passed over, and where none names one, every row is kept.
 */
export function newestOf(rows) {
    const weeks = rows.map((row) => row.week).filter(Boolean).sort();
    const newest = weeks[weeks.length - 1];

    return newest ? rows.filter((row) => row.week === newest) : rows;
}

//
// whether NOAA's outlook gives a state a risk (#370), one of RISKS -- 'none'
// being one -- rather than nothing: where it gives no state one, as format
// 14's file doesn't, nor format 15's for a week NOAA issued no outlook for, the
// table has no column for it, and its line and key don't name it
//
function hasRisk(row) {
    return RISKS.includes(row.noaa_risk);
}

//
// what each of STATE_SORTS sorts by, highest first (#370): how far over its
// usual a state is, or its predicted count, each in tenths as they print, and
// for the state's name, nothing, so its name alone orders it
//
const SORTED_BY = {
    over: overTenths,
    predicted: (row) => tenthsOf(row.predicted),
    state: () => 0,
};

//
// the higher of two values first, either of them possibly null, which goes
// after any number (#370)
//
function higherFirst(a, b) {
    const rank = (value) => (value === null ? -Infinity : value);

    if (rank(a) === rank(b)) {
        return 0;
    }

    return rank(a) > rank(b) ? -1 : 1;
}

/**
 * the states in the order `sort` names, one of STATE_SORTS' keys (#370): the
 * most over their usual first, the most predicted first, or by the state's
 * name, the order of an unknown sort too. States alike keep their names' order,
 * and one with no count to sort by goes after the rest. `rows` are left as they
 * are.
 */
export function sortStates(rows, sort) {
    const by = SORTED_BY[sort] || SORTED_BY.state;
    const named = (row) => stateName(row.state);

    return rows.slice().sort((a, b) => higherFirst(by(a), by(b)) || named(a).localeCompare(named(b)));
}

//
// how many of `count` states are predicted above their usual, `above`, as the
// card's line under its title ends (#370): '12 of 48 states are predicted above
// their usual.', '1 of 48 states is predicted above its usual.', or none
//
function aboveLine(above, count) {
    if (!above) {
        return NONE_ABOVE;
    }

    return above === 1
        ? `1 of ${count} states is predicted above its usual.`
        : `${above} of ${count} states are predicted above their usual.`;
}

//
// a day as the When card names it (#370): 'Monday, Dec 14', its weekday spelled
// out, as the weather page names the Monday a week is scored on, and 'Saturday,
// Dec 19' for a night that was no Monday, as the model's first was. Nothing
// where there is none
//
function dayWords(day) {
    if (!day) {
        return '';
    }

    return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

//
// the When card's three rows (#370), each its name, its day or week, and what
// happens then, for the week the prediction is for, `week`, its Monday, made the
// night `made`. It learns from the alerts through the Sunday before it runs, so
// the newest week in when it was made is the one two weeks before `week`, Dec 7
// to Dec 13 for the week of Dec 21. A day undefined is on its way, `made` while
// the history is; without a week, each row's name stands alone over a bar while
// the week is on its way, and over a dash where there is none to come
//
function whenLines(week, made) {
    if (!week) {
        const day = week === undefined ? undefined : '–';

        return [
            { key: 'made', name: 'Made', day: day },
            { key: 'for', name: 'For', day: day },
            { key: 'scored', name: 'Scored', day: day },
        ];
    }

    return [
        {
            key: 'made',
            name: 'Made',
            day: made === undefined ? undefined : dayWords(made),
            time: `at night, once ${weekSpan(weeksAfter(week, -2))}’s alerts were in`,
        },
        {
            key: 'for',
            name: 'For',
            day: weekSpan(week),
            time: 'Monday to Sunday, the week that starts the following Monday',
        },
        {
            key: 'scored',
            name: 'Scored',
            day: dayWords(weekScored(week)),
            time: 'at night, once that week is over',
        },
    ];
}

/**
 * the When card (#370), as the ZIP page's is (#350): the night the newest
 * prediction was made, `made`, once the week before last was in; the week it is
 * for, `week`, Monday to Sunday, the week that starts the Monday after it was
 * made; and the Monday night it is scored on, once that week is over -- the
 * same for every state, so the card says them for all. By what it is handed:
 *
 *     week undefined   the week is on its way: each row's name over a bar
 *     week null        there is none to come -- the history could not be had,
 *                      or has no night: each row's name over a dash, and no
 *                      line after it, so it doesn't stand waiting
 *     made undefined   the night it was made is on its way, as the history is:
 *                      a bar in its place, beside the week's two rows
 *
 * While any of its bars stands, the card is hidden from a screen reader, as the
 * page's other bars are.
 */
export function StatesWhen({ week, made }) {
    const lines = whenLines(week, made);

    //
    // whether any of its days is on its way (#370)
    //
    const pending = lines.some((line) => line.day === undefined);

    return (
        <div className='model-stat model-picks-when' aria-hidden={pending ? 'true' : null}>
            <div className='model-stat-head'>
                <span className='model-stat-label'>When</span>
                <div className='model-picks-when-rows'>
                    {lines.map((line, at) => (
                        <div key={line.key} className='model-picks-when-row'>
                            <span className='model-picks-when-name'>{line.name}</span>
                            <span className='model-picks-when-day'>
                                {line.day === undefined ? <PendingBar width='7.5rem' delay={(at + 1) * STAGGER} /> : line.day || '–'}
                            </span>
                            {line.time ? <span className='model-picks-when-time'>{line.time}</span> : null}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

StatesWhen.propTypes = {
    //
    // the Monday of the week the newest prediction is for, 'YYYY-MM-DD':
    // undefined while it is on its way, and null where there is none to come
    // (#370)
    //
    week: PropTypes.string,
    //
    // the night it was made, 'YYYY-MM-DD': undefined while it is on its way
    //
    made: PropTypes.string,
};

//
// a choice of a few (#370), drawn as parts.jsx's pickers are: its name over
// buttons where there is room for them, the one chosen pressed, and a menu in
// their place on a phone, the name said to a screen reader by both
//
function Picker({ name, choices, chosen, onChoose }) {
    return (
        <div className='model-scores'>
            <span className='model-control-label' aria-hidden='true'>{name}</span>
            <div className='model-score-buttons' role='group' aria-label={name}>
                {choices.map((each) => (
                    <button
                        key={each.key}
                        type='button'
                        className='model-score'
                        aria-pressed={each.key === chosen}
                        onClick={() => onChoose(each.key)}
                    >
                        {each.label}
                    </button>
                ))}
            </div>
            <label className='model-score-menu'>
                <span className='visually-hidden'>{name}</span>
                <select value={chosen} onChange={(event) => onChoose(event.target.value)}>
                    {choices.map((each) => (
                        <option key={each.key} value={each.key}>{each.label}</option>
                    ))}
                </select>
            </label>
        </div>
    );
}

Picker.propTypes = {
    name: PropTypes.string.isRequired,
    choices: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
    })).isRequired,
    chosen: PropTypes.string.isRequired,
    onChoose: PropTypes.func.isRequired,
};

//
// what the second card says where there are no predictions to show, under a
// title (#370), as the ZIP page's card does (#350)
//
function Message({ id, title, children }) {
    return (
        <section className='model-card model-picks-message' aria-labelledby={id}>
            <h5 id={id}>{title}</h5>
            <p>{children}</p>
        </section>
    );
}

Message.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
};

/**
 * the state table's card (#370), for a signed-in reader, from the newest
 * prediction's rows, `rows`, a state each: titled with the week it is for, a
 * line saying what is in it and how many states are predicted above their
 * usual, the Sort and Show pickers, and the table, as tall as the card lets it
 * be and scrolled within, a row for each state shown:
 *
 *     State          its two letters, and its name
 *     Usual          the average count for that week of the year
 *     Predicted      the model's count
 *     Last week      the newest week's count when it was made
 *     (over)         how far over or under its usual it is predicted
 *     NOAA's risk    the strongest area NOAA's outlook marks on any part of the
 *                    state, in NOAA's words -- see scores.js's riskWords --
 *                    only where the page shows NOAA's outlook, `noaa`, and it
 *                    gives any state a risk -- see hasRisk
 *
 * and the key under it. With no rows, it says `name` hasn't published any.
 */
export function StatesCard({ name, rows, noaa = false }) {
    const [sort, setSort] = useState(STATE_SORTS[0].key);
    const [show, setShow] = useState('all');
    const sorted = useMemo(() => sortStates(rows, sort), [rows, sort]);

    if (!rows.length) {
        return (
            <Message id='model-states-none' title='No predictions yet'>
                {`${name} hasn’t published any predictions yet.`}
            </Message>
        );
    }

    //
    // the week they are for, the same in every row, and whether NOAA's outlook
    // gives any state a risk, which its column and the words naming it are
    // drawn for -- only where the page shows NOAA's outlook at all, `noaa`
    //
    const { week } = rows[0];
    const risks = noaa && rows.some(hasRisk);
    const title = `Each state, ${weekSpan(week)}`;
    const shown = show === 'above' ? sorted.filter(aboveUsual) : sorted;
    const beside = risks
        ? 'beside the usual for that week of the year, last week’s count and NOAA’s risk'
        : 'beside the usual for that week of the year and last week’s count';

    return (
        <section className='model-card model-alerts-card' aria-labelledby='model-states-title'>
            <div className='model-card-head'>
                <h5 id='model-states-title'>{title}</h5>
                <p className='model-card-sub'>
                    {`The alerts it expects in each of the 48 contiguous states, ${beside}. ${aboveLine(rows.filter(aboveUsual).length, rows.length)}`}
                </p>
            </div>
            <div className='model-controls'>
                <Picker name='Sort' choices={STATE_SORTS} chosen={sort} onChoose={setSort} />
                <Picker name='Show' choices={showsOf(rows.length)} chosen={show} onChoose={setShow} />
            </div>
            {shown.length
                ? (
                    <div className='model-alerts-scroll'>
                        <table className='model-zips-table' aria-label={title}>
                            <thead>
                                <tr>
                                    <th scope='col' className='model-alerts-state'>State</th>
                                    <th scope='col' className='model-alerts-name'>
                                        <span className='visually-hidden'>Name</span>
                                    </th>
                                    <th scope='col' className='model-alerts-num'>Usual</th>
                                    <th scope='col' className='model-alerts-num'>Predicted</th>
                                    <th scope='col' className='model-alerts-num'>Last week</th>
                                    <th scope='col' className='model-alerts-vs'>
                                        <span className='visually-hidden'>Over or under usual</span>
                                    </th>
                                    {risks ? <th scope='col' className='model-alerts-risk'>NOAA’s risk</th> : null}
                                </tr>
                            </thead>
                            <tbody>
                                {shown.map((row) => (
                                    <tr key={row.state} className={aboveUsual(row) ? 'model-alerts-above' : null}>
                                        <td className='model-alerts-state'>{row.state}</td>
                                        <td className='model-alerts-name'>{stateName(row.state)}</td>
                                        <td className='model-alerts-num'>{tenthsWords(tenthsOf(row.usual))}</td>
                                        <td className='model-alerts-num model-alerts-predicted'>{tenthsWords(tenthsOf(row.predicted))}</td>
                                        <td className='model-alerts-num'>{lastWeekWords(row.last_week)}</td>
                                        <td className='model-alerts-vs'>{overWords(row)}</td>
                                        {risks ? <td className='model-alerts-risk'>{riskWords(row.noaa_risk)}</td> : null}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : <p className='model-status model-status-empty' role='status'>{NONE_ABOVE}</p>}
            <div className='model-zips-key'>
                <span className='model-zips-key-item'>
                    <span className='model-zips-swatch model-zips-swatch-above' aria-hidden='true' />
                    Predicted above usual
                </span>
                <span className='model-alerts-key-note'>
                    {`Usual: the average for this week of the year. Last week: ${weekSpan(weeksAfter(week, -2))}’s count, the newest in when it was made.${risks ? ' NOAA’s risk: the strongest area its outlook marks on any part of the state.' : ''}`}
                </span>
            </div>
        </section>
    );
}

StatesCard.propTypes = {
    //
    // the weather model's name, which the card names where it has no rows
    //
    name: PropTypes.string.isRequired,
    //
    // whether the page shows NOAA's outlook (#370): only once the summary's
    // NOAA loss is a number -- see scores.js's noaaOf. Without it, the table has
    // no NOAA's risk, whatever the rows give
    //
    noaa: PropTypes.bool,
    //
    // the newest week's predictions, a row for each state as the worker reads
    // them -- see worker/model/report.js's state-picks, and newestOf -- each
    // for the same week, `week`, its Monday, and `noaa_risk` one of RISKS, or
    // null where NOAA's outlook gives the state none, as in every row of
    // format 14's file
    //
    rows: PropTypes.arrayOf(PropTypes.shape({
        week: PropTypes.string,
        state: PropTypes.string.isRequired,
        usual: PropTypes.number,
        predicted: PropTypes.number,
        last_week: PropTypes.number,
        noaa_risk: PropTypes.string,
    })).isRequired,
};

//
// the state card before the predictions are in (#370), as the ZIP page's lists
// stand while theirs are (#350): its title without its week, bars for the line
// under it, and ten rows of bars where its table will be. Hidden from a screen
// reader, which is told they are on their way
//
function PendingStates() {
    return (
        <>
            <p className='visually-hidden' role='status'>Loading the predictions&hellip;</p>
            <section className='model-card model-alerts-card' aria-hidden='true'>
                <div className='model-card-head'>
                    <h5>Each state</h5>
                    <p className='model-card-sub'>
                        <PendingLines widths={['36rem', '20rem']} delay={STAGGER} />
                    </p>
                </div>
                <div className='model-picks-pending-rows'>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
                        <span key={row} className='model-pending-line'>
                            <PendingBar width='100%' delay={(row + 3) * STAGGER} />
                        </span>
                    ))}
                </div>
            </section>
        </>
    );
}

/**
 * a weather model's newest prediction for each state, on its page (#370): the
 * When card -- see StatesWhen -- over the state table, for a signed-in reader
 * -- see StatesCard -- both of the newest week the predictions have -- see
 * newestOf -- and NOAA's risk in the table only where the page shows NOAA's
 * outlook, `noaa`. Under the two, each state's weeks, handed every week of a
 * signed-in reader's predictions -- see state-weeks.jsx. A reader signed out
 * is shown the ways to sign in and up,
 * and nothing is asked for; a signed-in reader's prediction is asked for once,
 * and what stands in its place says why there is none: none yet, or that it
 * could not be read. Bars stand in the table's place while the session is
 * looked at and the prediction is on its way.
 *
 * The When card says the week `night`, the history's newest, predicts until a
 * signed-in reader's prediction is in, and from then on the week the
 * prediction is for, as the table under it is (#370). The night it was made
 * is the history's for that week, out of `history` -- see scores.js's madeDay
 * -- so it waits for the history, as `night` does, or, where the history has
 * no night for the week, the Monday night before it, or `since`, the listing's
 * night its live version went live, where that falls in between, as the first
 * run's, a Friday, does.
 *
 * Once the second card is what it will stay, a link to '#model-states' lands
 * on the two -- see the file's notes.
 */
export default function StatePicks({ name, night, history = null, since = null, noaa = false }) {
    //
    // whether a reader is signed in: null until the session has been looked at,
    // and false too once the api has refused their session
    //
    const [reader, setReader] = useState(null);

    //
    // the predictions: undefined while on their way, their rows -- every week
    // the file has -- or what source.js says in their place -- see
    // loadStatePicks
    //
    const [picks, setPicks] = useState(undefined);

    //
    // whether the cards are still up, so an answer that lands after they have
    // gone is let go
    //
    const alive = useRef(true);

    //
    // the two cards' box, which a link to '#model-states' lands on
    //
    const box = useRef(null);

    useEffect(() => {
        alive.current = true;

        signedIn().then((answer) => {
            if (alive.current) {
                setReader(answer);
            }
        });

        return () => {
            alive.current = false;
        };
    }, []);

    //
    // once a reader is signed in: the predictions, asked for once -- a reader
    // signed out is asked for nothing
    //
    useEffect(() => {
        if (reader !== true) {
            return;
        }

        loadStatePicks(name).then((answer) => {
            if (!alive.current) {
                return;
            }

            if (answer === PICKS_SIGNED_OUT) {
                setReader(false);
            }

            setPicks(answer);
        });
    }, [reader]);

    //
    // the second card is what it will stay once a reader is signed out, or a
    // signed-in reader's prediction, or what stands in its place, is in
    //
    const drawn = reader === false || (reader === true && picks !== undefined);

    //
    // a link to '#model-states' lands on the cards once they have drawn -- see
    // the file's notes
    //
    // Note: scrollIntoView is guarded, since jsdom has none
    //
    useEffect(() => {
        const node = box.current;

        if (drawn && window.location.hash === `#${STATES_ID}` && typeof node.scrollIntoView === 'function') {
            node.scrollIntoView({ block: 'start' });
        }
    }, [drawn]);

    //
    // the predictions' rows, none until a signed-in reader's are in -- only
    // theirs is ever rows: format 14's of one week, format 15's of the newest
    // 53 -- and the newest week's alone, which the state card and the When
    // card are of -- see newestOf
    //
    const rows = Array.isArray(picks) ? picks : [];
    const current = newestOf(rows);

    let card;

    if (!drawn) {
        card = <PendingStates />;
    } else if (!reader) {
        card = (
            <Message id='model-states-out' title='Sign in to see the predictions'>
                Predictions by state are for signed-in readers.
                {' '}
                <Link to='/login'>Sign in</Link>
                {' or '}
                <Link to='/register'>Sign up</Link>
                .
            </Message>
        );
    } else if (picks === PICKS_FAILED) {
        card = <p className='model-status model-status-empty'>The predictions could not be read. Try again in a few minutes.</p>;
    } else {
        //
        // the rows, or none: NO_PICKS, or a file with no rows
        //
        card = <StatesCard name={name} rows={current} noaa={noaa} />;
    }

    //
    // the week the When card says (#370): once a signed-in reader's prediction
    // is in, the week it is for -- the newest week's rows, all of one week --
    // since the table under it is of that week, which the history's newest
    // night's need not be; until then, and where it has no rows, the week the
    // newest night predicts, two weeks after its own `week`, the newest whose
    // alerts it learned from -- see scores.js's predictedWeek. Undefined while
    // the history is on its way, and null where it has no night, or a night
    // with no week
    //
    const [first] = current;
    let week = night ? predictedWeek(night) : night;

    if (first) {
        week = first.week;
    }

    //
    // the night it was made: the history's, once it is in -- see the function's
    // notes
    //
    const made = week && night !== undefined ? madeDay(week, history, since) : undefined;

    //
    // each state's weeks under the two cards, for the signed-in reader whose
    // predictions are in -- see state-weeks.jsx, which draws nothing until a
    // week of them is scored
    //
    return (
        <>
            <div id={STATES_ID} ref={box} className='model-picks-summary'>
                <StatesWhen week={week} made={made} />
                {card}
            </div>
            {rows.length ? <StateWeeks rows={rows} noaa={noaa} /> : null}
        </>
    );
}

StatePicks.propTypes = {
    //
    // the weather model's name, as the listing gives it
    //
    name: PropTypes.string.isRequired,
    //
    // the history's newest night, its row: `day`, the night it ran, and
    // `week`, the newest week whose alerts it learned from, two weeks before
    // the week it predicts, which the When card says until a signed-in
    // reader's prediction is in. Undefined while the history is on its way,
    // and null where it could not be had or has no night (#370) -- see
    // StatesWhen
    //
    night: PropTypes.shape({
        day: PropTypes.string,
        week: PropTypes.string,
    }),
    //
    // the history's rows, oldest first, in which the night a week's prediction
    // was made is found -- see scores.js's madeDay -- or null where there are
    // none to look in (#370)
    //
    history: PropTypes.arrayOf(PropTypes.shape({
        day: PropTypes.string,
        week: PropTypes.string,
    })),
    //
    // the listing's night its live version went live, 'YYYY-MM-DD', its
    // `live.since`: where the history has no night for the week, the When
    // card's where it falls in the week before it, as the first run's, a
    // Friday, does (#370) -- see scores.js's madeDay
    //
    since: PropTypes.string,
    //
    // whether the page shows NOAA's outlook (#370): only once the summary's
    // NOAA loss is a number -- see scores.js's noaaOf
    //
    noaa: PropTypes.bool,
};
