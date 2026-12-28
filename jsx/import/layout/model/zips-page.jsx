/**
 * zips-page.jsx: /model/:model/zips, a home-values model's newest predictions for
 * every ZIP code, for signed-in readers (#350).
 *
 * Once a month tables-housing predicts how each US ZIP code's home value, the
 * housing market's, changes over the next 1, 3 and 12 months, and the model api
 * serves the month's file, a row for every ZIP code, to a signed-in reader alone
 * -- see source.js's loadZipPicks. The worker reads it once, about 30,000 rows,
 * and everything here is worked out from them. Under the model's name, which
 * leads back to its page, and a heading saying how many ZIP codes it predicts
 * and from which month:
 *
 *     the hold picker     1, 3 or 12 months, which everything under it follows.
 *                         The store's, so the model's page opens on the hold
 *                         picked here -- see redux/container/model.jsx
 *     When                the housing market month the predictions start from,
 *                         the morning they were made, and the month the hold
 *                         ends in
 *     a ZIP code          a box that finds a ZIP code as its fifth digit is
 *                         typed: where it is, its home value, and its predicted
 *                         change beside the two simple guesses it is scored
 *                         against
 *     the top 10s         the 10 ZIP codes it expects to rise most, and the 10
 *                         it expects to fall most
 *     By state            the middle prediction of each of the 10 states with
 *                         the most ZIP codes, highest first, as a bar either side
 *                         of zero
 *
 * and under them what a prediction is, whose numbers they are, and that none of
 * it is advice. Where there are none to show, it says why: signed out, the way to
 * sign in, and nothing is asked for; none yet; and predictions that could not be
 * read. While they are on their way, gray bars stand where they will be.
 *
 * Note: the morning the predictions were made is their run's, from the model's
 *       history, asked for beside them (#384). It is the day after their night
 *       for most, and later where the run was days late.
 *
 * Note: who the model is comes from the model api's listing, as on its own page.
 *       A name the listing does not hold says so, as does a model that predicts
 *       no home values.
 *
 * Note: a hold the file has no prediction on is not offered, as the picks page
 *       offers only the holds its picks have. A version in charge predicts every
 *       hold, so all three are offered once it does.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useParams } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../../formatter/boundary-error.jsx';
import { signedIn } from '../../general/account-api.js';
import { CategoryPill, HoldPicker, StatusPill, TypePill } from './parts.jsx';
import { PendingLines, PendingZips } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { PICKS_FAILED, PICKS_SIGNED_OUT, loadListing, loadReport, loadZipPicks } from './source.js';
import {
    HOUSING_CREDIT,
    MONTH_HOLDS,
    categoryOf,
    holdLabel,
    inMonths,
    modelTypeName,
    monthName,
    monthsAfter,
    monthsIn,
    nightName,
    runDate,
    shortMonth,
} from './scores.js';

//
// the page's heading, whatever model's predictions it shows
//
export const TITLE = 'Home Value Predictions';

//
// how many ZIP codes each of the two lists holds, and how many states By state
// shows, those with the most ZIP codes
//
export const TOP = 10;

//
// the box's example ZIP code, before anything is typed in it
//
const EXAMPLE = '78704';

/**
 * the 50 states and DC by the two letters the housing market names each by, as
 * the ZIP code's card and By state spell them out: 'TX' is 'Texas'.
 */
export const STATES = {
    AL: 'Alabama',
    AK: 'Alaska',
    AZ: 'Arizona',
    AR: 'Arkansas',
    CA: 'California',
    CO: 'Colorado',
    CT: 'Connecticut',
    DE: 'Delaware',
    DC: 'District of Columbia',
    FL: 'Florida',
    GA: 'Georgia',
    HI: 'Hawaii',
    ID: 'Idaho',
    IL: 'Illinois',
    IN: 'Indiana',
    IA: 'Iowa',
    KS: 'Kansas',
    KY: 'Kentucky',
    LA: 'Louisiana',
    ME: 'Maine',
    MD: 'Maryland',
    MA: 'Massachusetts',
    MI: 'Michigan',
    MN: 'Minnesota',
    MS: 'Mississippi',
    MO: 'Missouri',
    MT: 'Montana',
    NE: 'Nebraska',
    NV: 'Nevada',
    NH: 'New Hampshire',
    NJ: 'New Jersey',
    NM: 'New Mexico',
    NY: 'New York',
    NC: 'North Carolina',
    ND: 'North Dakota',
    OH: 'Ohio',
    OK: 'Oklahoma',
    OR: 'Oregon',
    PA: 'Pennsylvania',
    RI: 'Rhode Island',
    SC: 'South Carolina',
    SD: 'South Dakota',
    TN: 'Tennessee',
    TX: 'Texas',
    UT: 'Utah',
    VT: 'Vermont',
    VA: 'Virginia',
    WA: 'Washington',
    WV: 'West Virginia',
    WI: 'Wisconsin',
    WY: 'Wyoming',
};

/**
 * a state as the page names it: spelled out, 'Texas' for 'TX', or the letters
 * the file gave where they are no state's, as for a territory.
 */
export function stateName(code) {
    const letters = String(code || '').trim().toUpperCase();

    return Object.prototype.hasOwnProperty.call(STATES, letters) ? STATES[letters] : letters;
}

/**
 * the ZIP code a reader typed: the five digits it starts with, '02139' of
 * '02139-4307' too, or nothing until five digits are typed.
 */
export function zipOf(text) {
    const typed = /^\d{5}/.exec(String(text || '').trim());

    return typed ? typed[0] : '';
}

/**
 * a change, a share, as the page prints it: a percent to a tenth, signed,
 * '+1.2%' and '−0.4%', unsigned where it prints as nothing, '0.0%', and a dash
 * where there is none.
 */
export function changeWords(share) {
    if (!Number.isFinite(share)) {
        return '–';
    }

    const printed = (Math.abs(share) * 100).toFixed(1);

    if (Number(printed) === 0) {
        return '0.0%';
    }

    return `${share > 0 ? '+' : '−'}${printed}%`;
}

/**
 * a home value in dollars, to the nearest $100, '$905,100', as the housing
 * market's values are estimates, or a dash where there is none.
 */
export function dollarsOf(value) {
    return Number.isFinite(value) ? `$${(Math.round(value / 100) * 100).toLocaleString('en-US')}` : '–';
}

/**
 * how many ZIP codes, as a line counts them: '29,820 ZIP codes', '1 ZIP code'.
 */
export function zipCount(count) {
    return `${count.toLocaleString('en-US')} ZIP ${count === 1 ? 'code' : 'codes'}`;
}

/**
 * what "Last month's change, carried forward" guesses over `months` months: the
 * ZIP code's change over its newest month, `lastChange`, kept up each month,
 * (1 + lastChange)^months - 1. Null where there is no change to carry.
 */
export function carriedForward(lastChange, months) {
    return Number.isFinite(lastChange) ? Math.pow(1 + lastChange, months) - 1 : null;
}

/**
 * the change a row predicts on a month hold, '3m': a share, or null where the
 * version in charge does not predict that hold.
 */
export function predictedOn(row, hold) {
    const value = row[`predicted_${hold}`];

    return Number.isFinite(value) ? value : null;
}

/**
 * the month holds `rows` have a prediction on, in their picker's order.
 */
export function holdsIn(rows) {
    return MONTH_HOLDS.filter((hold) => (Array.isArray(rows) ? rows : []).some((row) => predictedOn(row, hold.days) !== null));
}

/**
 * a ZIP code's place as a list's row names it: 'Cambridge, MA', what of it the
 * file gives, or a dash for none.
 */
export function placeOf(row) {
    return [row.city, row.state].filter(Boolean).join(', ') || '–';
}

/**
 * the two lists on a hold: of the rows with a prediction on it, how many there
 * are, `count`, the `top` predicted to rise most, highest first, and the `top`
 * predicted to fall most, lowest first. Rows predicted alike keep their ZIP
 * code order.
 */
export function topsOf(rows, hold, top = TOP) {
    const column = `predicted_${hold}`;
    const predicted = rows.filter((row) => Number.isFinite(row[column]));

    return {
        count: predicted.length,
        rising: predicted.slice().sort((a, b) => b[column] - a[column]).slice(0, top),
        falling: predicted.slice().sort((a, b) => a[column] - b[column]).slice(0, top),
    };
}

/**
 * the middle of `values`, at least one: half are higher and half lower. Of an
 * even count, the average of the two in the middle.
 */
export function medianOf(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * By state on a hold: the `top` states with the most ZIP codes predicted on it,
 * each { state, name, zips, change } -- its letters, its name, how many of its
 * ZIP codes are predicted, and their middle (median) predicted change -- sorted
 * by that change, highest first. A row with no state is in no state's count.
 * States with as many ZIP codes are taken in the order of their letters, and
 * states with the same change keep that order.
 */
export function statesOf(rows, hold, top = TOP) {
    const column = `predicted_${hold}`;
    const changes = new Map();

    rows.forEach((row) => {
        if (!row.state || !Number.isFinite(row[column])) {
            return;
        }

        if (!changes.has(row.state)) {
            changes.set(row.state, []);
        }

        changes.get(row.state).push(row[column]);
    });

    return Array.from(changes.entries())
        .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
        .slice(0, top)
        .map(([state, values]) => ({ state: state, name: stateName(state), zips: values.length, change: medianOf(values) }))
        .sort((a, b) => b.change - a.change);
}

//
// a month's name alone, 'October' of 'October 2026'
//
function monthWord(month) {
    return monthName(month).split(' ')[0];
}

/**
 * the When card (#350): the housing market month the predictions start from,
 * the date they were `made` (#384), as the attempts name a night (#318) -- see
 * scores.js's runDate -- and the month the hold ends in, with when that month's
 * values count to score them -- from the 20th of the month after it, see
 * scores.js's countsFrom -- each the same for every ZIP code, so the first row
 * says them for all.
 */
export function ZipsWhen({ first, made = '', hold }) {
    const to = monthsAfter(first.month, monthsIn(hold));
    const lines = [
        { key: 'from', name: 'From', day: monthName(first.month), time: 'the housing market’s home values for that month' },
        { key: 'made', name: 'Made', day: nightName(made), time: 'the first nightly run after they count' },
        {
            key: 'to',
            name: 'To',
            day: monthName(to),
            time: `Scored in late ${monthName(monthsAfter(to, 1))}, once ${monthWord(to)}’s values count`,
        },
    ];

    return (
        <div className='model-stat model-picks-when'>
            <div className='model-stat-head'>
                <span className='model-stat-label'>When</span>
                <div className='model-picks-when-rows'>
                    {lines.map((line) => (
                        <div key={line.key} className='model-picks-when-row'>
                            <span className='model-picks-when-name'>{line.name}</span>
                            <span className='model-picks-when-day'>{line.day || '–'}</span>
                            <span className='model-picks-when-time'>{line.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

ZipsWhen.propTypes = {
    first: PropTypes.shape({
        month: PropTypes.string,
    }).isRequired,
    made: PropTypes.string,
    hold: PropTypes.string.isRequired,
};

//
// one of the ZIP code card's three changes: its name, the change, and what it
// means in dollars or in words, where there is something to say
//
function Guess({ className, name, value, detail }) {
    return (
        <div className={className}>
            <span className='model-zips-guess-name'>{name}</span>
            <span className='model-zips-guess-value'>{value}</span>
            {detail ? <span className='model-zips-guess-detail'>{detail}</span> : null}
        </div>
    );
}

Guess.propTypes = {
    className: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    detail: PropTypes.string,
};

/**
 * what the ZIP code card shows of a ZIP code found, `row`, on a hold: where it is
 * and its home value, then the change over the hold the model predicts, beside
 * its two simple guesses, its baselines: no change, and last month's change
 * carried forward, (1 + last_change)^N - 1 for an N-month hold.
 */
export function ZipFound({ name, row, hold }) {
    const months = monthsIn(hold);
    const to = monthName(monthsAfter(row.month, months));
    const predicted = predictedOn(row, hold);
    const valued = Number.isFinite(row.value);
    const last = row.last_change;
    const facts = [
        { name: 'City', value: row.city },
        { name: 'County', value: row.county },
        { name: 'Metro area', value: row.metro },
        { name: 'State', value: stateName(row.state) },
        { name: `Home value, ${shortMonth(row.month)}`, value: dollarsOf(row.value) },
    ];

    return (
        <>
            <dl className='model-zips-facts'>
                {facts.map((fact) => (
                    <div key={fact.name}>
                        <dt>{fact.name}</dt>
                        <dd>{fact.value || '–'}</dd>
                    </div>
                ))}
            </dl>
            <p className='model-zips-change-head'>{`Change from ${monthName(row.month)} to ${to}, held ${holdLabel(hold)}`}</p>
            <div className='model-zips-guesses'>
                <Guess
                    className='model-zips-guess model-zips-guess-model'
                    name={`${name} predicts`}
                    value={changeWords(predicted)}
                    detail={valued && predicted !== null ? `about ${dollarsOf(row.value * (1 + predicted))} in ${to}` : null}
                />
                <Guess
                    className='model-zips-guess'
                    name='No change'
                    value={changeWords(0)}
                    detail={valued ? `stays ${dollarsOf(row.value)}` : null}
                />
                <Guess
                    className='model-zips-guess'
                    name='Last month’s change, carried forward'
                    value={changeWords(carriedForward(last, months))}
                    detail={Number.isFinite(last)
                        ? `${monthWord(row.month)}’s ${changeWords(last)}${months > 1 ? ' each month' : ''}, for ${holdLabel(hold)}`
                        : null}
                />
            </div>
            <p className='model-zips-guess-note'>The last two are simple guesses, its baselines. It’s scored against both.</p>
        </>
    );
}

ZipFound.propTypes = {
    name: PropTypes.string.isRequired,
    row: PropTypes.object.isRequired,
    hold: PropTypes.string.isRequired,
};

/**
 * one of the two lists (#350): the ZIP codes it expects to rise most, or to fall
 * most, on the hold, a row each with its rank, the ZIP code, its city and state,
 * and its predicted change, under its title and a line saying of how many.
 */
export function TopList({ id, title, sub, rows, hold }) {
    return (
        <section className='model-card model-zips-top' aria-labelledby={id}>
            <div className='model-card-head'>
                <h5 id={id}>{title}</h5>
                <p className='model-card-sub'>{sub}</p>
            </div>
            <div className='model-picks-scroll'>
                <table className='model-zips-table' aria-label={title}>
                    <thead>
                        <tr>
                            <th scope='col' className='model-pick-rank'>#</th>
                            <th scope='col' className='model-zips-zip'>ZIP</th>
                            <th scope='col' className='model-zips-place'>Place</th>
                            <th scope='col' className='model-zips-change'>Predicted change</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, at) => (
                            <tr key={row.zip}>
                                <td className='model-pick-rank'>{at + 1}</td>
                                <td className='model-pick-stock model-zips-zip'>{row.zip}</td>
                                <td className='model-zips-place'>{placeOf(row)}</td>
                                <td className='model-zips-change'>{changeWords(predictedOn(row, hold))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

TopList.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    sub: PropTypes.string.isRequired,
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
    hold: PropTypes.string.isRequired,
};

/**
 * By state (#350): each of the states with the most ZIP codes, highest middle
 * prediction first, by its name and how many of its ZIP codes are predicted,
 * with a bar from zero, green up for a rise and red down for a fall, and the
 * change. Every bar is on one scale, the widest reaching near the end of its
 * side: zero sits in the middle of a box 100 wide.
 */
export function StatesCard({ states }) {
    const widest = Math.max(...states.map((state) => Math.abs(state.change))) || 1;

    return (
        <section className='model-card model-zips-states' aria-labelledby='model-zips-states'>
            <div className='model-card-head'>
                <h5 id='model-zips-states'>By state</h5>
                <p className='model-card-sub'>
                    The middle prediction of each state’s ZIP codes: half are predicted higher, half lower. The 10 states with the most ZIP codes.
                </p>
            </div>
            <ul className='model-zips-state-list'>
                {states.map((state) => {
                    const width = (Math.abs(state.change) / widest) * 48;
                    const down = state.change < 0;

                    return (
                        <li key={state.state} className='model-zips-state'>
                            <span className='model-zips-state-name'>
                                {state.name}
                                {' '}
                                <span className='model-zips-state-count'>{zipCount(state.zips)}</span>
                            </span>
                            <svg className='model-zips-state-bar' viewBox='0 0 100 14' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
                                <rect className='model-zips-state-zero' x='49.8' y='0' width='0.4' height='14' />
                                <rect
                                    className={`model-zips-state-${down ? 'down' : 'up'}`}
                                    x={(down ? 50 - width : 50).toFixed(2)}
                                    y='2'
                                    width={width.toFixed(2)}
                                    height='10'
                                />
                            </svg>
                            <span className='model-zips-state-value'>{changeWords(state.change)}</span>
                        </li>
                    );
                })}
            </ul>
            <div className='model-zips-key'>
                <span className='model-zips-key-item'>
                    <span className='model-zips-swatch model-zips-swatch-up' aria-hidden='true' />
                    predicted to rise
                </span>
                <span className='model-zips-key-item'>
                    <span className='model-zips-swatch model-zips-swatch-down' aria-hidden='true' />
                    predicted to fall
                </span>
            </div>
        </section>
    );
}

StatesCard.propTypes = {
    states: PropTypes.arrayOf(PropTypes.shape({
        state: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        zips: PropTypes.number.isRequired,
        change: PropTypes.number.isRequired,
    })).isRequired,
};

//
// the predictions themselves, `rows`, on the hold picked, `hold`, one of those
// they have, `holds`: the picker, the When card beside the ZIP code's, the two
// lists, By state -- where any row names its state -- and the page's foot. The
// lists and By state are worked out once for each hold, not again for each
// digit typed in the box
//
function ZipsView({ name, rows, made, holds, hold, onHold }) {
    const [text, setText] = useState('');
    const box = useRef(null);
    const byZip = useMemo(() => new Map(rows.map((row) => [row.zip, row])), [rows]);
    const tops = useMemo(() => topsOf(rows, hold), [rows, hold]);
    const states = useMemo(() => statesOf(rows, hold), [rows, hold]);
    const [first] = rows;
    const label = holdLabel(hold);
    const shown = Math.min(TOP, tops.count);

    //
    // the ZIP code typed, once it is five digits, and its row, or none where the
    // file has no row for it. Text that starts with no five digits is no ZIP
    // code, and is said nothing of, as fewer digits are not
    //
    const zip = zipOf(text);
    const found = zip ? byZip.get(zip) || null : null;
    const missing = Boolean(zip) && !found;

    //
    // emptied, the box keeps the reader's place, as Clear goes with what it
    // cleared
    //
    const clear = () => {
        setText('');
        box.current.focus();
    };

    return (
        <>
            <div className='model-controls'>
                <HoldPicker hold={hold} onHold={onHold} holds={holds} />
            </div>
            <div className='model-picks-summary model-zips-summary'>
                <ZipsWhen first={first} made={made} hold={hold} />
                <section className='model-card model-zips-card' aria-labelledby='model-zips-title'>
                    <div className='model-card-head'>
                        <div className='model-card-title'>
                            <h5 id='model-zips-title'>{found ? `ZIP code ${found.zip}` : 'Look up a ZIP code'}</h5>
                            <div className='model-zips-box'>
                                <label className='model-control-label' htmlFor='model-zips-zip'>ZIP code</label>
                                <input
                                    id='model-zips-zip'
                                    ref={box}
                                    type='text'
                                    value={text}
                                    placeholder={EXAMPLE}
                                    inputMode='numeric'
                                    autoComplete='off'
                                    spellCheck={false}
                                    onChange={(event) => setText(event.target.value)}
                                />
                                {text ? <button type='button' className='model-clear' onClick={clear}>Clear</button> : null}
                            </div>
                        </div>
                    </div>
                    {missing ? <p className='model-zips-missing' role='status'>No prediction for that ZIP code.</p> : null}
                    {found ? <ZipFound name={name} row={found} hold={hold} /> : null}
                </section>
            </div>
            <div className='model-zips-tops'>
                <TopList
                    id='model-zips-rising'
                    title={`Rising most, held ${label}`}
                    sub={`Of ${zipCount(tops.count)}, the ${shown} it expects to rise the most.`}
                    rows={tops.rising}
                    hold={hold}
                />
                <TopList
                    id='model-zips-falling'
                    title={`Falling most, held ${label}`}
                    sub={`Of ${zipCount(tops.count)}, the ${shown} it expects to fall the most.`}
                    rows={tops.falling}
                    hold={hold}
                />
            </div>
            {states.length ? <StatesCard states={states} /> : null}
            <div className='model-zips-foot'>
                <p>{`A prediction is the change in the housing market’s home value for a ZIP code, from ${monthName(first.month)} to 1, 3 or 12 months later.`}</p>
                <p className='model-zips-credit'>{HOUSING_CREDIT}</p>
                <p>The model’s guesses, not advice.</p>
            </div>
        </>
    );
}

ZipsView.propTypes = {
    name: PropTypes.string.isRequired,
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
    made: PropTypes.string.isRequired,
    holds: PropTypes.arrayOf(PropTypes.object).isRequired,
    hold: PropTypes.string.isRequired,
    onHold: PropTypes.func.isRequired,
};

//
// what the page says in a card where there are no predictions to show, under a
// title, as the picks page's card does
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

function ZipsPage({ name, hold = MONTH_HOLDS[0].days, onHold = () => {} }) {
    //
    // the listing, as the model pages hold it: undefined while on its way, null
    // where it could not be had, and { tasks, models } once it is in
    //
    const [listing, setListing] = useState(undefined);

    //
    // whether a reader is signed in: null until the session has been looked at,
    // and false too once the api has refused their session
    //
    const [reader, setReader] = useState(null);

    //
    // the month's predictions: undefined while on their way, their rows, or what
    // source.js says in their place -- see loadZipPicks
    //
    const [picks, setPicks] = useState(undefined);

    //
    // the model's monthly runs, its history, for the date the predictions were
    // made (#384): null while on its way, and where it could not be had, which
    // takes the day after their night
    //
    const [history, setHistory] = useState(null);

    //
    // whether the page is still up, so an answer that lands after it has gone is
    // let go
    //
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;

        loadListing().then((answer) => {
            if (alive.current) {
                setListing(answer);
            }
        });

        signedIn().then((answer) => {
            if (alive.current) {
                setReader(answer);
            }
        });

        return () => {
            alive.current = false;
        };
    }, []);

    const model = listing ? listing.models.find((each) => each.name === name) || null : null;
    const homes = inMonths(model);

    //
    // once the listing names a home-values model, and a reader is signed in: its
    // predictions, the whole month's file, and its history, each asked for once
    // -- a reader signed out is asked for nothing
    //
    const ready = homes && reader === true;

    useEffect(() => {
        if (!ready) {
            return;
        }

        loadReport(name, 'history').then((answer) => {
            if (alive.current) {
                setHistory(answer);
            }
        });

        loadZipPicks(name).then((answer) => {
            if (!alive.current) {
                return;
            }

            if (answer === PICKS_SIGNED_OUT) {
                setReader(false);
            }

            setPicks(answer);
        });
    }, [ready]);

    //
    // the rows, and the holds they predict, which the hold picker offers. A file
    // with rows and not one prediction in them has none to show, as one with no
    // rows has none
    //
    const rows = Array.isArray(picks) ? picks : null;
    const holds = holdsIn(rows);
    const shown = holds.length ? rows : null;

    //
    // back to the model's own page, or to every model where there is no model by
    // this name. While the listing is on its way, the name is taken to be a
    // model's, as a link only leads to one
    //
    const back = model || listing === undefined
        ? { to: `/model/${encodeURIComponent(name)}`, label: name }
        : { to: '/model', label: 'All models' };

    //
    // the line under the heading, once there are predictions to say it of, and
    // a bar in its place while they are on their way
    //
    const waiting = listing === undefined || reader === null || (ready && picks === undefined);
    let lede = null;

    if (shown) {
        lede = (
            <span className='model-lede'>
                {`What ${name} predicts for ${zipCount(shown.length)}, from the housing market’s home values for ${monthName(shown[0].month)}.`}
            </span>
        );
    } else if (waiting) {
        lede = (
            <span className='model-lede' aria-hidden='true'>
                <PendingLines widths={['36rem']} />
            </span>
        );
    }

    const header = (
        <div className='model-intro'>
            <div className='model-heading'>
                <h4>{TITLE}</h4>
                {model ? <StatusPill model={model} /> : <PendingBar width='5.5rem' />}
                <TypePill name={modelTypeName(model, listing)} />
                <CategoryPill category={categoryOf(model, listing)} />
            </div>
            {lede}
        </div>
    );

    const page = (body) => (
        <ErrorBoundary FallbackComponent={ErrorFallback}>
            <div className='container model-layout model-picks-page model-zips-page'>
                <Link className='model-back' to={back.to}>&lsaquo; {back.label}</Link>
                {body}
            </div>
        </ErrorBoundary>
    );

    const pending = (
        <>
            <p className='visually-hidden' role='status'>Loading the predictions&hellip;</p>
            <PendingZips />
        </>
    );

    if (listing === undefined || reader === null) {
        return page(<>{header}{pending}</>);
    }

    if (listing === null) {
        return page(<p className='model-status model-status-empty'>No models to show yet.</p>);
    }

    if (!model) {
        return page(
            <div className='model-missing' role='status'>
                <h4>Model not found</h4>
                <p className='model-status'>{`There is no model named “${name}”.`}</p>
            </div>
        );
    }

    if (!homes) {
        return page(
            <div className='model-missing' role='status'>
                <h4>No ZIP-code predictions</h4>
                <p className='model-status'>{`${model.name} doesn’t predict home values.`}</p>
            </div>
        );
    }

    if (!reader) {
        return page(
            <>
                {header}
                <Message id='model-zips-out' title='Sign in to see the predictions'>
                    Predictions by ZIP code are for signed-in readers.
                    {' '}
                    <Link to='/login'>Sign in</Link>
                    {' or '}
                    <Link to='/register'>Sign up</Link>
                    .
                </Message>
            </>
        );
    }

    if (picks === undefined) {
        return page(<>{header}{pending}</>);
    }

    if (picks === PICKS_FAILED) {
        return page(
            <>
                {header}
                <p className='model-status model-status-empty'>The predictions could not be read. Try again in a few minutes.</p>
            </>
        );
    }

    //
    // none yet, NO_PICKS, or a file with no prediction in it
    //
    if (!shown) {
        return page(
            <>
                {header}
                <Message id='model-zips-none' title='No predictions yet'>
                    {`${model.name} hasn’t published any predictions yet.`}
                </Message>
            </>
        );
    }

    //
    // the hold shown: the one picked, where the predictions have it, and the
    // first they have otherwise
    //
    const chosen = holds.some((each) => each.days === hold) ? hold : holds[0].days;

    return page(
        <>
            {header}
            <ZipsView
                name={model.name}
                rows={shown}
                made={runDate(model, shown[0].day, history)}
                holds={holds}
                hold={chosen}
                onHold={onHold}
            />
        </>
    );
}

ZipsPage.propTypes = {
    //
    // the model's name, as the address holds it
    //
    name: PropTypes.string.isRequired,
    //
    // the hold the page shows, and the way to choose another -- the store's, as
    // the model's page shares it, see redux/container/model.jsx
    //
    hold: PropTypes.string,
    onHold: PropTypes.func,
};

//
// the name is read from the address here, as model-page.jsx reads it. Keyed by the
// name, so moving from one model's predictions to another's starts the page over
//
export default function ZipsPageRoute(props) {
    const { model } = useParams();

    return <ZipsPage key={model} {...props} name={model} />;
}

export { ZipsPage };
