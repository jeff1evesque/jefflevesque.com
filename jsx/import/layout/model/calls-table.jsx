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
 *
 * From format 20 a Chip equipment moves model's newest call is drawn here too
 * (#393). Its page asks for its calls once -- see source.js's loadChipPicks --
 * and hands them to two cards of its own, which stand apart on the page and load
 * nothing themselves:
 *
 *     Tonight's call   whether to buy its four stocks on the next trading day,
 *                      and the day to sell them on each of its holds, for
 *                      signed-in readers -- see ChipCall. What stands in its
 *                      place is what the calls' card says, in the same words,
 *                      and a link to '#calls' lands on it as on that card
 *     When             the night of the call, the day a buy call buys, and the
 *                      day each hold is sold and scored, for everyone, from the
 *                      calendar as the other When card is -- see ChipWhen
 *
 * Its holds are those the listing gives it, which the page hands both cards: 3 and
 * 5 trading days, and from format 21 on 20 as well (#395). Each call is scored with
 * call options too on 20 days, so where the model has that hold, a buy call also
 * says which call option to buy on each stock in place of its shares -- see
 * ChipOptions.
 *
 * Note: a call here is the model's, for a night, so an option is always a call
 *       option, in full (#395).
 *
 * From format 22 so is a VIX moves model's (#398), as its page hands it over -- see
 * source.js's loadVixPicks:
 *
 *     Tonight's call   which way it calls the VIX on each of its holds, 5 and 20
 *                      trading days, and the day each one ends, for signed-in
 *                      readers, in the same card -- see VixCall
 *     When             the night of the call, and the day each hold ends and is
 *                      scored, for everyone -- see VixWhen
 *
 * Note: now and then a model says nothing for a night, which then has no row, so its
 *       newest call may be of an older night than the newest trading day. Both cards
 *       then show that call, with its own days.
 */

import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { signedIn } from '../../general/account-api.js';
import { PendingLines, STAGGER } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { PICKS_FAILED, PICKS_SIGNED_OUT, loadCallPicks } from './source.js';
import {
    OPTIONS_HOLD,
    VIX_SCORE,
    buyDay,
    columnOf,
    formatClose,
    formatScore,
    hasOptionsHold,
    holdEnd,
    holdName,
    newestNight,
    sellDay,
    weekDay,
    yearDay,
} from './scores.js';
import { chanceWords, dollarsOf, eachOf, strikeOf } from './pairs-page.jsx';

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

//
// the newest of a Chip equipment moves model's calls (#393), or a VIX moves model's
// (#398): the row of its newest night, as it has one a night -- see newestCalls --
// or undefined where there is none: calls on their way, none yet, or what source.js
// answers in their place
//
function newestCall(calls) {
    return Array.isArray(calls) ? newestCalls(calls)[0] : undefined;
}

//
// the days of a Chip equipment moves call (#393): the day its four stocks are
// bought, `buy`, and for each of the model's `holds`, in their order, the day they
// are sold, `sells`. Each is the day the file gives, or where it gives none, the
// trading day it falls on after the call's night -- see scores.js's buyDay and
// sellDay
//
function chipDays(row, holds) {
    return {
        buy: row.buy_on || buyDay(row.day),
        sells: holds.map((hold) => ({
            hold: hold,
            day: row[columnOf('sell_on', hold.days)] || sellDay(row.day, hold.days),
        })),
    };
}

//
// words that stay on one line (#393), a day, a time, a hold or a price, so a
// narrow card breaks its lines between them and never inside one
//
function Kept({ children }) {
    return <span className='model-chip-kept'>{children}</span>;
}

Kept.propTypes = {
    children: PropTypes.node.isRequired,
};

//
// a hold's sell day as a buy call says it (#393), one of chipDays' `sells`: 'Thu,
// May 13 (3 days)'
//
function sellWords(sell) {
    return `${weekDay(sell.day)} (${sell.hold.label})`;
}

//
// the call option on one stock (#395), after the stock's name: its strike and the
// day it expires, and with `prices`, what it costs a share and for one, each a dash
// where the calls don't have its price
//
function OptionWords({ option, prices }) {
    return (
        <>
            {strikeOf(option.strike)} call option, expiring <Kept>{yearDay(option.expiry) || '–'}</Kept>.
            {prices ? (
                <>
                    {' '}
                    <Kept>{dollarsOf(option.last_ask)} a share</Kept>, <Kept>{eachOf(option.last_ask)} for one</Kept>.
                </>
            ) : null}
        </>
    );
}

//
// a stock's call option on a night, as the worker reads it (#395) -- see
// worker/model/report.js's chip-picks: its strike in dollars, the day it expires,
// 'YYYY-MM-DD', and that night's last asking price in dollars a share, or null
// where the file has none
//
const CHIP_OPTION = PropTypes.shape({
    strike: PropTypes.number,
    expiry: PropTypes.string,
    last_ask: PropTypes.number,
});

OptionWords.propTypes = {
    option: CHIP_OPTION.isRequired,
    prices: PropTypes.bool.isRequired,
};

//
// how wide each stock's name is, in the order of the calls' file (#395): Applied
// Materials, KLA, Lam Research and Teradyne. The bar that stands in for each is as
// wide, so its line breaks where it will with the name
//
const NAME_WIDTHS = ['8.4rem', '1.95rem', '6.8rem', '4.5rem'];

//
// the stocks a buy call lists the call options of (#395), each its `id`, its
// `name` and its `option` that night, null where it has none: every one of the
// summary's `picks`, in their order. While the summary is on its way, `picks` is
// undefined, and they are the stocks of the calls' own `options`, in the file's
// order, with a null `name`. Where it could not be had, or names none, they are
// those by their ids
//
function optionStocks(options, picks) {
    const listed = picks && picks.length ? picks : Object.keys(options).map((id) => ({ id: id }));

    return listed.map((stock) => ({
        id: stock.id,
        name: picks === undefined ? null : stock.name || stock.id,
        option: options[stock.id] || null,
    }));
}

//
// the call options to buy in place of the four's shares (#395), under a buy call's
// two sentences: the day to sell them, `sellOn`, and a line for every stock, with
// its call option or that it has none that night -- see optionStocks. A bar stands
// for each name while the summary, which gives them, is on its way. Nothing where
// none of the stocks has a call option that night
//
// Where the calls have a price for none of them, no price is shown, nor the line
// that says what one is for: the api may leave the prices out of what it sends a
// reader, as it does an option pairs model's -- see pairs-page.jsx's hasPrices
//
function ChipOptions({ options, picks, sellOn }) {
    const stocks = optionStocks(options, picks);

    if (!stocks.some((stock) => stock.option)) {
        return null;
    }

    const prices = stocks.some((stock) => stock.option && Number.isFinite(stock.option.last_ask));

    return (
        <div className='model-chip-options'>
            <p className='model-chip-options-lead'>
                Or buy a call option on each, and sell them on <Kept>{sellOn}</Kept>:
            </p>
            <ul className='model-chip-options-list'>
                {stocks.map((stock, at) => (
                    <li key={stock.id}>
                        <span className='model-chip-options-name'>
                            {stock.name || <PendingBar width={NAME_WIDTHS[at]} delay={at * STAGGER} />}:
                        </span>
                        {' '}
                        {stock.option ? <OptionWords option={stock.option} prices={prices} /> : 'no call option that night.'}
                    </li>
                ))}
            </ul>
            {prices ? (
                <p className='model-chip-options-note'>
                    One call option is for 100 shares. The prices are from the night of the call.
                </p>
            ) : null}
        </div>
    );
}

//
// the four stocks as the summary gives them, its `picks` (#395), each by its id
// where it has no name
//
const CHIP_STOCKS = PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
}));

ChipOptions.propTypes = {
    options: PropTypes.objectOf(CHIP_OPTION).isRequired,
    picks: CHIP_STOCKS,
    sellOn: PropTypes.string.isRequired,
};

//
// a Chip equipment moves call in words (#393), as its card's figure: when to buy
// the four and when to sell them, on each of the model's `holds`, 'A or B' or 'A, B
// or C', in two sentences that each start a line of their own where the card is too
// narrow for both, or that there is nothing to buy on the day a buy call would have
// bought. Under a buy call come the call options to buy in place of the shares
// (#395), where the model has the hold that is scored with them and its calls have
// them -- see ChipOptions
//
function CallWords({ row, holds, picks }) {
    const { buy, sells } = chipDays(row, holds);

    if (row.call !== 'buy') {
        return <p className='model-chip-call'>No buy call for <Kept>{weekDay(buy)}</Kept>.</p>;
    }

    const before = (at) => (at === sells.length - 1 ? ' or ' : ', ');

    return (
        <>
            <p className='model-chip-call'>
                <span className='model-chip-sentence'>
                    Buy the four on <Kept>{weekDay(buy)}</Kept> at <Kept>9:40 AM</Kept>.
                </span>
                {' '}
                <span className='model-chip-sentence'>
                    Sell them at <Kept>3:40 PM</Kept> on
                    {' '}
                    {sells.map((sell, at) => (
                        <React.Fragment key={sell.hold.days}>
                            {at ? before(at) : null}
                            <Kept>{sellWords(sell)}</Kept>
                        </React.Fragment>
                    ))}
                    .
                </span>
            </p>
            {row.options && hasOptionsHold(holds) ? (
                <ChipOptions
                    options={row.options}
                    picks={picks}
                    sellOn={sellWords(sells.find((sell) => sell.hold.days === OPTIONS_HOLD))}
                />
            ) : null}
        </>
    );
}

//
// a row of a Chip equipment moves model's calls, as the worker reads it (#393) --
// see worker/model/report.js's chip-picks -- each day 'YYYY-MM-DD' or null, and
// `call` 'buy' or null. From format 21 it has the 20-day hold's sell day too, and
// each stock's call option that night, by the stock's id, null for one that has
// none (#395)
//
const CHIP_ROW = PropTypes.shape({
    day: PropTypes.string.isRequired,
    buy_on: PropTypes.string,
    sell_on_3d: PropTypes.string,
    sell_on_5d: PropTypes.string,
    sell_on_20d: PropTypes.string,
    call: PropTypes.string,
    options: PropTypes.objectOf(CHIP_OPTION),
});

//
// the model's holds as the listing gives them (#395), in the picker's order, which
// the page hands both cards -- see scores.js's listedHolds
//
const LISTED_HOLDS = PropTypes.arrayOf(PropTypes.shape({
    days: PropTypes.number.isRequired,
    label: PropTypes.string.isRequired,
}));

CallWords.propTypes = {
    row: CHIP_ROW.isRequired,
    holds: LISTED_HOLDS.isRequired,
    picks: CHIP_STOCKS,
};

//
// the call before it is in (#393): a bar as wide as the words of a night with no
// buy call, which most nights have, at their size, so the card stays as tall as
// it is when they land. Hidden from a screen reader, which is told the calls are
// on their way
//
function PendingCall() {
    return (
        <p className='model-chip-call' aria-hidden='true'>
            <PendingLines widths={['20rem']} />
        </p>
    );
}

/**
 * the card of a model's newest call, 'Tonight's call', on its page (#393): a Chip
 * equipment moves model's -- see ChipCall -- and a VIX moves model's (#398) -- see
 * VixCall. The model's calls are drawn by `children`, a function handed the row of
 * the newest night, and until they are in, `pending` stands in their place.
 *
 * It loads nothing: the page hands it whether a reader is signed in, `reader`, and the
 * calls. A reader signed out, or one whose session the api no longer takes, is shown
 * the ways to sign in and up, and where a signed-in reader has none, the card says why
 * as RefinerCalls does: none yet, or that they could not be read. `pending` stands
 * there while the session is looked at and the calls are on their way.
 *
 * Once the card is what it will stay, a link to '#calls' lands on it -- see the
 * file's notes.
 */
function NewestCall({ name, reader, calls, pending, children }) {
    //
    // the card, which a link to '#calls' lands on
    //
    const card = useRef(null);

    //
    // the card is what it will stay once a reader is signed out, or a signed-in
    // reader's calls, or what stands in their place, are in
    //
    const out = reader === false || calls === PICKS_SIGNED_OUT;
    const drawn = out || (reader === true && calls !== undefined);

    //
    // Note: scrollIntoView is guarded, since jsdom has none
    //
    useEffect(() => {
        const node = card.current;

        if (drawn && window.location.hash === `#${CALLS_ID}` && typeof node.scrollIntoView === 'function') {
            node.scrollIntoView({ block: 'start' });
        }
    }, [drawn]);

    const newest = newestCall(calls);
    let body;

    if (!drawn) {
        body = (
            <>
                <p className='visually-hidden' role='status'>Loading the calls&hellip;</p>
                {pending}
            </>
        );
    } else if (out) {
        body = (
            <Message title='Sign in to see tonight’s call'>
                Its newest call is for signed-in readers.
                {' '}
                <Link to='/login'>Sign in</Link>
                {' or '}
                <Link to='/register'>Sign up</Link>
                .
            </Message>
        );
    } else if (calls === PICKS_FAILED) {
        body = <p className='model-status model-status-empty'>The calls could not be read. Try again in a few minutes.</p>;
    } else if (!newest) {
        //
        // none yet: NO_PICKS, or a file with no rows
        //
        body = (
            <Message title='No calls yet'>
                {`${name} hasn’t published any calls yet.`}
            </Message>
        );
    } else {
        body = children(newest);
    }

    return (
        <section id={CALLS_ID} ref={card} className='model-card model-calls-card' aria-labelledby='model-calls-title'>
            <div className='model-card-head'>
                <h5 id='model-calls-title'>Tonight’s call</h5>
            </div>
            {body}
        </section>
    );
}

NewestCall.propTypes = {
    //
    // the model's name, as the listing gives it
    //
    name: PropTypes.string.isRequired,
    //
    // whether a reader is signed in: null while the session is looked at
    //
    reader: PropTypes.bool,
    //
    // the calls: undefined while they are on their way, their rows, or what
    // source.js says in their place
    //
    calls: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.object)]),
    //
    // what stands in for the call until it is in, and what draws the newest one
    //
    pending: PropTypes.node.isRequired,
    children: PropTypes.func.isRequired,
};

/**
 * a Chip equipment moves model's newest call, on its page (#393), under 'Tonight's
 * call': 'Buy the four on Mon, May 10 at 9:40 AM. Sell them at 3:40 PM on Thu, May
 * 13 (3 days) or Mon, May 17 (5 days).', with a day for each of the model's
 * `holds`, or 'No buy call for Tue, Dec 29.', by the `call` of its newest night. It
 * is one call, so it reads the same whichever hold the page is on.
 *
 * Where the model has the 20-day hold, which is scored with call options too, a buy
 * call then lists the call option to buy on each stock of the summary's `picks`
 * (#395) -- see ChipOptions.
 *
 * What stands in its place, for a reader signed out and for one signed in with no
 * calls, is NewestCall's.
 */
export function ChipCall({ name, reader = null, calls, holds, picks }) {
    return (
        <NewestCall name={name} reader={reader} calls={calls} pending={<PendingCall />}>
            {(newest) => <CallWords row={newest} holds={holds} picks={picks} />}
        </NewestCall>
    );
}

//
// what either card is handed for the calls (#393): undefined while they are on
// their way, their rows -- the newest 60 nights -- or what source.js says in
// their place -- see loadChipPicks
//
const CHIP_CALLS = PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(CHIP_ROW)]);

//
// a day of the When card (#393), 'Thu, May 13', its date kept whole: on a phone,
// where the four days of two holds stand side by side, it takes the line under its
// weekday
//
function WhenDay({ day }) {
    const [weekday, date] = weekDay(day).split(', ');

    return date ? <>{`${weekday}, `}<Kept>{date}</Kept></> : weekday;
}

WhenDay.propTypes = {
    day: PropTypes.string.isRequired,
};

ChipCall.propTypes = {
    //
    // the model's name, as the listing gives it
    //
    name: PropTypes.string.isRequired,
    //
    // whether a reader is signed in: null while the session is looked at
    //
    reader: PropTypes.bool,
    //
    // the calls, or what stands in their place
    //
    calls: CHIP_CALLS,
    //
    // the model's holds, from the listing, whose sell days a buy call names (#395)
    //
    holds: LISTED_HOLDS.isRequired,
    //
    // the four stocks, from the summary, in the order a buy call lists their call
    // options: undefined while the summary is on its way, and null where it could
    // not be had (#395)
    //
    picks: CHIP_STOCKS,
};

/**
 * the When card of a Chip equipment moves model (#393), for every reader: the
 * night its newest call was made, the day a buy call buys on, and the day each of
 * its `holds` is sold on, and scored that night -- each named with its weekday, as
 * trading days are. With more than two holds the card has a class of its own, as
 * its days are laid out differently (#395) -- see '_model.scss'.
 *
 * They are the newest night's of a signed-in reader's `calls` once those are in,
 * as the call on the page is, however long ago that night was, and until then,
 * and where there are none, those of the newest trading day before `today`, or
 * for a model `retired` before then, of the last trading day before the day it
 * retired -- see whenOf.
 */
export function ChipWhen({ calls, today, retired = null, holds }) {
    const row = newestCall(calls) || { day: whenOf([], today, retired).night };
    const { buy, sells } = chipDays(row, holds);
    const lines = [
        { key: 'call', name: 'Call', day: row.day, time: 'made that night' },
        { key: 'buy', name: 'Buy day', day: buy, time: <>a buy call buys at the <Kept>9:40 AM ask</Kept></> },
    ].concat(sells.map((sell) => ({
        key: `sell-${sell.hold.days}`,
        name: <>Sell day, <Kept>{holdName(sell.hold.days)}</Kept></>,
        day: sell.day,
        time: <>sold at the <Kept>3:40 PM bid</Kept>, and scored that night</>,
    })));

    return (
        <div className={`model-stat model-picks-when model-chip-when${holds.length > 2 ? ' model-chip-when-more' : ''}`}>
            <div className='model-stat-head'>
                <span className='model-stat-label'>When</span>
                <div className='model-picks-when-rows'>
                    {lines.map((line) => (
                        <div key={line.key} className='model-picks-when-row'>
                            <span className='model-picks-when-name'>{line.name}</span>
                            <span className='model-picks-when-day'><WhenDay day={line.day} /></span>
                            <span className='model-picks-when-time'>{line.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

ChipWhen.propTypes = {
    //
    // the calls, or what stands in their place, whose newest night the days are
    // of once they are in
    //
    calls: CHIP_CALLS,
    //
    // today in New York, 'YYYY-MM-DD' -- see scores.js's newYorkToday
    //
    today: PropTypes.string.isRequired,
    //
    // the day the model retired, as the listing gives it, 'YYYY-MM-DD', or null
    // for a model still running
    //
    retired: PropTypes.string,
    //
    // the model's holds, from the listing, each with a sell day (#395)
    //
    holds: LISTED_HOLDS.isRequired,
};

//
// a row of a VIX moves model's calls, as the worker reads it (#398) -- see
// worker/model/report.js's vix-picks: the night, where the VIX closed on it, and for
// each hold the day it ends, 'YYYY-MM-DD', which way it was called, 'up' or 'down',
// and the chance that the VIX closes higher. Null where the file has none
//
const VIX_ROW = PropTypes.shape({
    day: PropTypes.string.isRequired,
    close: PropTypes.number,
    ends_on_5d: PropTypes.string,
    call_5d: PropTypes.string,
    chance_5d: PropTypes.number,
    ends_on_20d: PropTypes.string,
    call_20d: PropTypes.string,
    chance_20d: PropTypes.number,
    size_5d: PropTypes.number,
    size_20d: PropTypes.number,
});

const VIX_CALLS = PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(VIX_ROW)]);

//
// the day a VIX moves call ends on a hold (#398), the one the file gives, or where it
// gives none, the trading day the hold falls on -- see scores.js's holdEnd
//
function endOf(row, hold) {
    return row[columnOf('ends_on', hold)] || holdEnd(row.day, hold);
}

//
// a chance with its article (#398), to a tenth of a percent: 'A 53.4% chance', and
// 'An' before a number that starts with a vowel when it's read out, 8, 11, 18 and 80
//
function chanceOf(chance) {
    const printed = formatScore(chance, VIX_SCORE);

    return `${/^(8|11\.|18\.)/.test(printed) ? 'An' : 'A'} ${printed} chance`;
}

//
// points to a tenth, as a VIX model's expected move is given (#403): '2.6'
//
export function formatPoints(points) {
    return points.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

//
// the line under a hold's call, for a model that gives an expected move (#403):
// 'Expected move: about 2.6 points, either way.' None where the row has none, as
// before format 23 and for the formula
//
function SizeLine({ row, hold }) {
    const size = row[columnOf('size', hold.days)];

    if (!Number.isFinite(size)) {
        return null;
    }

    return <span className='model-vix-size'>{`Expected move: about ${formatPoints(size)} points, either way.`}</span>;
}

SizeLine.propTypes = {
    row: VIX_ROW.isRequired,
    hold: PropTypes.shape({
        days: PropTypes.number.isRequired,
    }).isRequired,
};

//
// a VIX moves model's call on one hold (#398), in bold which way, then the chance
// that the VIX closes higher, whichever way it's called, and the day the hold ends:
// '5 days: up. A 53.4% chance that it closes higher than that on Fri, May 14.' A model
// that gives no chance says which way alone: '5 days: up, higher than that on Fri, May
// 14.' Under it, for a model that gives one, its expected move -- see SizeLine
//
function HoldCall({ row, hold }) {
    const call = row[columnOf('call', hold.days)];
    const chance = row[columnOf('chance', hold.days)];
    const ends = <Kept>{weekDay(endOf(row, hold.days))}</Kept>;

    if (!call) {
        return <li><strong>{`${hold.label}: no call.`}</strong></li>;
    }

    if (!Number.isFinite(chance)) {
        return (
            <li>
                <strong>{`${hold.label}: ${call},`}</strong>
                {` ${call === 'up' ? 'higher' : 'lower'} than that on `}
                {ends}
                .
                <SizeLine row={row} hold={hold} />
            </li>
        );
    }

    return (
        <li>
            <strong>{`${hold.label}: ${call}.`}</strong>
            {` ${chanceOf(chance)} that it closes higher than that on `}
            {ends}
            .
            <SizeLine row={row} hold={hold} />
        </li>
    );
}

HoldCall.propTypes = {
    row: VIX_ROW.isRequired,
    hold: PropTypes.shape({
        days: PropTypes.number.isRequired,
        label: PropTypes.string.isRequired,
    }).isRequired,
};

//
// a VIX moves model's call in words (#398): where the VIX closed that night, which
// each of its lines, one a hold, is set against. Or for a night without a call, that
// there is none, and for a model that makes one only on some nights, `few`, that
//
function VixWords({ row, holds, few }) {
    if (!holds.some((hold) => row[columnOf('call', hold.days)])) {
        return (
            <div className='model-vix-none'>
                <p className='model-chip-call'>No call for <Kept>{weekDay(row.day)}</Kept>.</p>
                {few ? <p>It makes one only on some nights.</p> : null}
            </div>
        );
    }

    return (
        <div className='model-vix-call'>
            <p>The VIX closed at <Kept>{formatClose(row.close)}</Kept> on <Kept>{weekDay(row.day)}</Kept>.</p>
            <ul>
                {holds.map((hold) => <HoldCall key={hold.days} row={row} hold={hold} />)}
            </ul>
        </div>
    );
}

VixWords.propTypes = {
    row: VIX_ROW.isRequired,
    holds: LISTED_HOLDS.isRequired,
    few: PropTypes.bool.isRequired,
};

//
// the call before it is in (#398): bars as wide as its words, where the VIX closed and
// a line for each hold, or for a model that makes a call only on some nights, `few`,
// the two lines of a night without one, as most are. Hidden from a screen reader as
// PendingCall's is
//
function PendingVix({ few }) {
    if (few) {
        return (
            <div className='model-vix-none' aria-hidden='true'>
                <p className='model-chip-call'><PendingLines widths={['15rem']} /></p>
                <p><PendingLines widths={['14rem']} /></p>
            </div>
        );
    }

    return (
        <div className='model-vix-call' aria-hidden='true'>
            <p><PendingLines widths={['16rem']} /></p>
            <ul>
                <li><PendingLines widths={['31rem']} /></li>
                <li><PendingLines widths={['32rem']} /></li>
            </ul>
        </div>
    );
}

PendingVix.propTypes = {
    few: PropTypes.bool.isRequired,
};

/**
 * a VIX moves model's newest call, on its page (#398), under 'Tonight's call': where
 * the VIX closed that night, and a line for each of the model's `holds`, 5 and 20
 * trading days, with which way it's called and the day the hold ends -- see HoldCall.
 * It is the same whichever hold the page is on. A night without a call says so, and for
 * a model that makes one only on some nights, `few`, says that too.
 *
 * What stands in its place, for a reader signed out and for one signed in with no
 * calls, is NewestCall's.
 */
export function VixCall({ name, reader = null, calls, holds, few = false }) {
    return (
        <NewestCall name={name} reader={reader} calls={calls} pending={<PendingVix few={few} />}>
            {(newest) => <VixWords row={newest} holds={holds} few={few} />}
        </NewestCall>
    );
}

VixCall.propTypes = {
    //
    // the model's name, as the listing gives it
    //
    name: PropTypes.string.isRequired,
    //
    // whether a reader is signed in: null while the session is looked at
    //
    reader: PropTypes.bool,
    //
    // the calls, or what stands in their place -- see source.js's loadVixPicks
    //
    calls: VIX_CALLS,
    //
    // the model's holds, from the listing, each with a line of the call
    //
    holds: LISTED_HOLDS.isRequired,
    //
    // whether the model makes a call only on some nights
    //
    few: PropTypes.bool,
};

/**
 * the When card of a VIX moves model (#398), for every reader, laid out as ChipWhen
 * is: the night its newest call was made, and the day each of its `holds` ends on,
 * and is scored that night.
 *
 * They are the newest night's of a signed-in reader's `calls` once those are in, and
 * until then, and where there are none, those of the newest trading day before
 * `today`, or for a model `retired` before then, of the last trading day before the
 * day it retired -- see whenOf.
 */
export function VixWhen({ calls, today, retired = null, holds }) {
    const row = newestCall(calls) || { day: whenOf([], today, retired).night };
    const lines = [
        { key: 'call', name: 'Call', day: row.day, time: 'made that night' },
        ...holds.map((hold) => ({ key: `ends-${hold.days}`, name: hold.label, day: endOf(row, hold.days), time: 'scored that night' })),
    ];

    return (
        <div className='model-stat model-picks-when model-chip-when model-vix-when'>
            <div className='model-stat-head'>
                <span className='model-stat-label'>When</span>
                <div className='model-picks-when-rows'>
                    {lines.map((line) => (
                        <div key={line.key} className='model-picks-when-row'>
                            <span className='model-picks-when-name'>{line.name}</span>
                            <span className='model-picks-when-day'><WhenDay day={line.day} /></span>
                            <span className='model-picks-when-time'>{line.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

VixWhen.propTypes = {
    //
    // the calls, or what stands in their place, whose newest night the days are of
    // once they are in
    //
    calls: VIX_CALLS,
    //
    // today in New York, 'YYYY-MM-DD' -- see scores.js's newYorkToday
    //
    today: PropTypes.string.isRequired,
    //
    // the day the model retired, as the listing gives it, 'YYYY-MM-DD', or null for a
    // model still running
    //
    retired: PropTypes.string,
    //
    // the model's holds, from the listing, each with the day it ends
    //
    holds: LISTED_HOLDS.isRequired,
};
