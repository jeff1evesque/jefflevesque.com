/**
 * calls-table.jsx: a Refiner moves model's newest calls, on its page, for
 * signed-in readers (#376).
 *
 * Each night a Refiner moves model calls each of its picks -- Valero, and five
 * refiners averaged -- up or down over a 20-day hold: bought at the 9:40 AM ask
 * on the next trading day, and sold at the 3:40 PM bid 20 trading days later.
 * The model api serves its newest 60 nights' calls, a row for each night and
 * pick, to a signed-in reader alone -- see source.js's loadCallPicks. Two cards
 * side by side, a third and two thirds, and one over the other on a phone:
 *
 *     When        the night the calls are made from, the days each pick is
 *                 bought and sold, and the night it is scored. From the newest
 *                 night of a signed-in reader's calls once they are in, and
 *                 until then, and for a reader signed out, from the calendar:
 *                 the newest trading day before today
 *     Its calls   the newest night's calls, a row for each pick: up or down,
 *                 the chance it goes up, the same without the floods, and
 *                 which way the floods pushed it
 *
 * Where there are none to show, the second card says why under its title, as
 * the weather model's state card does: signed out, the way to sign in, and
 * nothing is asked for; none yet; and calls that could not be read. While they
 * are on their way, gray bars stand where they will be.
 *
 * Note: a link to '#calls' -- a refiner model's "See its calls ›" on /model --
 *       lands on the calls' card once it has drawn, as a link to a weather
 *       model's state card does. The browser looks for it only as a page
 *       loads, before the card is there, and not at all when the site moves to
 *       the page itself.
 */

import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { signedIn } from '../../general/account-api.js';
import { PendingLines, STAGGER } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { PICKS_FAILED, PICKS_SIGNED_OUT, loadCallPicks } from './source.js';
import { buyDay, newestNight, sellDay, weekDay } from './scores.js';
import { chanceWords } from './pairs-page.jsx';

//
// the id the calls' card is found by (#376): a refiner model's row on /model
// links to it, '/model/<name>#calls', and it scrolls itself into sight for it
//
const CALLS_ID = 'calls';

//
// the key under the calls' table (#376): what the chance without the floods
// is, and which way they pushed a call
//
const CALLS_KEY = 'Without the floods: the same model, trained with every flood number set to 0. Where the floods raise the chance it goes up, they pushed the call toward up.';

//
// a call as the table says it (#376), by the file's `call`: its word, in the
// theme's green for up and, for down, the dark red of a worse score's arrow --
// see '.model-calls-down'
//
const CALLS = {
    up: { words: 'Up', className: 'model-calls-up' },
    down: { words: 'Down', className: 'model-calls-down' },
};

//
// which way the floods pushed a call (#376), by the file's `lean`: up where they
// raise the chance it goes up over the model's without them
//
const LEANS = {
    up: 'toward up',
    down: 'toward down',
};

/**
 * the rows of the newest night among a Refiner moves model's calls (#376), as
 * the worker reads them -- see worker/model/report.js's call-picks -- the
 * newest 60 nights, newest first, a row for each pick: the night is found by
 * its day, whatever order the rows come in, and its rows keep theirs, the
 * file's.
 */
export function newestCalls(rows) {
    const newest = rows.map((row) => row.day).sort().pop();

    return rows.filter((row) => row.day === newest);
}

/**
 * a pick as the calls name it (#376): the name the summary gives its id in
 * `picks`, as the page's pick picker names it, so a pick has one name on the
 * page, else the file's, else its id. `picks` is null or undefined while the
 * summary is on its way.
 */
export function pickName(row, picks) {
    const listed = (picks || []).find((pick) => pick.id === row.pick);

    return (listed && listed.name) || row.name || row.pick;
}

//
// the When card's night and the days its calls are bought and sold (#376): the
// newest night of the calls, `rows`, and the days their file gives, else those
// it falls on -- see scores.js's buyDay and sellDay -- or, with no calls, the
// newest trading day before `today` and its days. A model `retired`, the day
// it retired, 'YYYY-MM-DD', made no call after it: its newest night is then
// the last trading day before that day, where that is the earlier -- see
// scores.js's newestNight
//
function whenOf(rows, today, retired) {
    if (!rows.length) {
        const newest = newestNight(today);
        const last = retired ? newestNight(retired) : '';
        const night = last && last < newest ? last : newest;

        return { night: night, buy: buyDay(night), sell: sellDay(night) };
    }

    const [first] = rows;

    return {
        night: first.day,
        buy: first.buy_on || buyDay(first.day),
        sell: first.sell_on || sellDay(first.day),
    };
}

/**
 * the When card (#376): the night a Refiner moves model's calls are made from,
 * `night`, from the flood alerts up to it; the day each pick is bought, `buy`,
 * at the 9:40 AM ask on the trading day after; the day it is sold, `sell`, at
 * the 3:40 PM bid 20 trading days after that; and the night it is scored, the
 * sell day's, once that day's prices are in -- the same for every pick, so the
 * card says them for all. Each day is named with its weekday, 'Wed, Jun 23', as
 * trading days are.
 */
export function RefinerWhen({ night, buy, sell }) {
    const lines = [
        { key: 'made', name: 'Made from', day: night, time: 'the flood alerts up to that night' },
        { key: 'buy', name: 'Buy', day: buy, time: 'at the 9:40 AM ask' },
        { key: 'sell', name: 'Sell', day: sell, time: 'at the 3:40 PM bid, 20 trading days later' },
        { key: 'scored', name: 'Scored', day: sell, time: 'that night, once the sell day’s prices are in' },
    ];

    return (
        <div className='model-stat model-picks-when'>
            <div className='model-stat-head'>
                <span className='model-stat-label'>When</span>
                <div className='model-picks-when-rows'>
                    {lines.map((line) => (
                        <div key={line.key} className='model-picks-when-row'>
                            <span className='model-picks-when-name'>{line.name}</span>
                            <span className='model-picks-when-day'>{weekDay(line.day)}</span>
                            <span className='model-picks-when-time'>{line.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

RefinerWhen.propTypes = {
    //
    // the night the calls are made from, the day each pick is bought, and the
    // day it is sold, each 'YYYY-MM-DD' (#376)
    //
    night: PropTypes.string.isRequired,
    buy: PropTypes.string.isRequired,
    sell: PropTypes.string.isRequired,
};

//
// what the calls' card says under its title where there are no calls to show
// (#376): why, in the figures' ink, over a line in the page's gray, as the
// mock draws the way to sign in
//
function Message({ title, children }) {
    return (
        <div className='model-calls-message'>
            <p className='model-calls-message-title'>{title}</p>
            <p>{children}</p>
        </div>
    );
}

Message.propTypes = {
    title: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
};

//
// the calls' table (#376), a row for each of the newest night's picks, `rows`,
// in the file's order, named as the page names them -- see pickName -- under
// `title`, which says it to a screen reader too
//
function CallsTable({ title, rows, picks }) {
    return (
        <div className='model-calls-scroll'>
            <table className='model-calls-table' aria-label={title}>
                <thead>
                    <tr>
                        <th scope='col' className='model-calls-pick'>Pick</th>
                        <th scope='col' className='model-calls-call'>Call</th>
                        <th scope='col' className='model-calls-num'>Chance it goes up</th>
                        <th scope='col' className='model-calls-num'>Without the floods</th>
                        <th scope='col' className='model-calls-lean'>The floods pushed it</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const call = CALLS[row.call];

                        return (
                            <tr key={row.pick}>
                                <th scope='row' className='model-calls-pick'>{pickName(row, picks)}</th>
                                <td className='model-calls-call'>
                                    {call ? <span className={call.className}>{call.words}</span> : '–'}
                                </td>
                                <td className='model-calls-num'>{chanceWords(row.chance)}</td>
                                <td className='model-calls-num'>{chanceWords(row.chance_none)}</td>
                                <td className='model-calls-lean'>{LEANS[row.lean] || '–'}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

CallsTable.propTypes = {
    title: PropTypes.string.isRequired,
    rows: PropTypes.arrayOf(PropTypes.shape({
        pick: PropTypes.string.isRequired,
        name: PropTypes.string,
        call: PropTypes.string,
        chance: PropTypes.number,
        chance_none: PropTypes.number,
        lean: PropTypes.string,
    })).isRequired,
    picks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
    })),
};

//
// the calls' card's parts under its title before the calls are in (#376):
// bars for the line under it and for the table's rows, hidden from a screen
// reader, which is told they are on their way
//
function PendingCalls() {
    return (
        <>
            <p className='visually-hidden' role='status'>Loading the calls&hellip;</p>
            <p className='model-card-sub' aria-hidden='true'>
                <PendingLines widths={['32rem']} delay={STAGGER} />
            </p>
            <div className='model-picks-pending-rows' aria-hidden='true'>
                {[0, 1, 2].map((row) => (
                    <span key={row} className='model-pending-line'>
                        <PendingBar width='100%' delay={(row + 2) * STAGGER} />
                    </span>
                ))}
            </div>
        </>
    );
}

/**
 * a Refiner moves model's newest calls, on its page (#376): the When card --
 * see RefinerWhen -- beside the calls' card, which a signed-in reader is shown
 * the newest night's calls in, a row for each pick, under its title, 'Its calls
 * for Wed, Jun 23', and a line saying when they are bought and sold -- of each
 * pick where the model has more than one, as its summary's `picks` or the
 * night's rows say, and of its one otherwise, 'Whether Valero goes up ...' --
 * and over the key. Each pick is named as the summary's `picks` name it -- see
 * pickName.
 *
 * A reader signed out is shown the ways to sign in and up, and nothing is asked
 * for; a signed-in reader's calls are asked for once, and what stands in their
 * place says why there are none: none yet, or that they could not be read.
 * Bars stand in their place while the session is looked at and the calls are on
 * their way.
 *
 * The When card says the newest night of a signed-in reader's calls once they
 * are in, as the table beside it does; until then, and where there are none,
 * the newest trading day before `today`, the night the newest calls are made
 * from by the morning after it -- see scores.js's newestNight -- or, for a
 * model `retired` before then, the last trading day before the day it retired.
 *
 * Once the card is what it will stay, a link to '#calls' lands on it -- see the
 * file's notes.
 */
export default function RefinerCalls({ name, picks, today, retired = null }) {
    //
    // whether a reader is signed in: null until the session has been looked at,
    // and false too once the api has refused their session
    //
    const [reader, setReader] = useState(null);

    //
    // the calls: undefined while on their way, their rows -- the newest 60
    // nights -- or what source.js says in their place -- see loadCallPicks
    //
    const [calls, setCalls] = useState(undefined);

    //
    // whether the cards are still up, so an answer that lands after they have
    // gone is let go
    //
    const alive = useRef(true);

    //
    // the calls' card, which a link to '#calls' lands on
    //
    const card = useRef(null);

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
    // once a reader is signed in: the calls, asked for once -- a reader signed
    // out is asked for nothing
    //
    useEffect(() => {
        if (reader !== true) {
            return;
        }

        loadCallPicks(name).then((answer) => {
            if (!alive.current) {
                return;
            }

            if (answer === PICKS_SIGNED_OUT) {
                setReader(false);
            }

            setCalls(answer);
        });
    }, [reader]);

    //
    // the card is what it will stay once a reader is signed out, or a signed-in
    // reader's calls, or what stands in their place, are in
    //
    const drawn = reader === false || (reader === true && calls !== undefined);

    //
    // a link to '#calls' lands on the card once it has drawn -- see the file's
    // notes
    //
    // Note: scrollIntoView is guarded, since jsdom has none
    //
    useEffect(() => {
        const node = card.current;

        if (drawn && window.location.hash === `#${CALLS_ID}` && typeof node.scrollIntoView === 'function') {
            node.scrollIntoView({ block: 'start' });
        }
    }, [drawn]);

    //
    // the newest night's calls, none until a signed-in reader's are in, which
    // the table and the When card are of
    //
    const rows = Array.isArray(calls) ? newestCalls(calls) : [];
    const when = whenOf(rows, today, retired);
    let title = 'Its calls';
    let body;

    if (!drawn) {
        body = <PendingCalls />;
    } else if (!reader) {
        body = (
            <Message title='Sign in to see its calls'>
                Its calls are for signed-in readers.
                {' '}
                <Link to='/login'>Sign in</Link>
                {' or '}
                <Link to='/register'>Sign up</Link>
                .
            </Message>
        );
    } else if (calls === PICKS_FAILED) {
        body = <p className='model-status model-status-empty'>The calls could not be read. Try again in a few minutes.</p>;
    } else if (!rows.length) {
        //
        // none yet: NO_PICKS, or a file with no rows
        //
        body = (
            <Message title='No calls yet'>
                {`${name} hasn’t published any calls yet.`}
            </Message>
        );
    } else {
        //
        // the model's picks, not the night's rows, say whether the line is of
        // each pick: a night of the MLP's with the five refiners' row alone is
        // still one of its two picks
        //
        const who = rows.length > 1 || (picks || []).length > 1 ? 'each pick' : pickName(rows[0], picks);

        title = `Its calls for ${weekDay(when.night)}`;
        body = (
            <>
                <p className='model-card-sub'>
                    {`Whether ${who} goes up from the 9:40 AM ask on ${weekDay(when.buy)} to the 3:40 PM bid on ${weekDay(when.sell)}.`}
                </p>
                <CallsTable title={title} rows={rows} picks={picks} />
                <p className='model-calls-key'>{CALLS_KEY}</p>
            </>
        );
    }

    return (
        <div className='model-calls'>
            <RefinerWhen night={when.night} buy={when.buy} sell={when.sell} />
            <section id={CALLS_ID} ref={card} className='model-card model-calls-card' aria-labelledby='model-calls-title'>
                <div className='model-card-head'>
                    <h5 id='model-calls-title'>{title}</h5>
                </div>
                {body}
            </section>
        </div>
    );
}

RefinerCalls.propTypes = {
    //
    // the model's name, as the listing gives it
    //
    name: PropTypes.string.isRequired,
    //
    // the model's picks, as its summary gives them, `{ id, name }` each, which
    // the calls name each pick by -- see pickName -- or none while the summary
    // is on its way
    //
    picks: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
    })),
    //
    // today in New York, 'YYYY-MM-DD' -- see scores.js's newYorkToday -- whose
    // newest trading day before it the When card says until a signed-in
    // reader's calls are in
    //
    today: PropTypes.string.isRequired,
    //
    // the day the model retired, as the listing gives it, 'YYYY-MM-DD', or null
    // for a model still running: the When card's night is none after it
    //
    retired: PropTypes.string,
};
