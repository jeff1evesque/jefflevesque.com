/**
 * pairs-page.jsx: /model/:model/pairs, an option pairs model's pairs for the
 * night, for signed-in readers (#365).
 *
 * Each night an option pairs model ranks the 100 pairs with the smallest gap
 * between the buy and sell prices -- a call and a put on the same stock, with the
 * same strike and the same expiration, bought together -- by how far the stock's
 * usual daily move is above the one its options are priced for, and picks the 10
 * best. The model api serves the night's file, a row for every S&P 500 stock with
 * a pair, about 495, to a signed-in reader alone -- see source.js's loadPairPicks
 * -- and the worker reads it once, as it reads a home-values model's (#350). Under
 * the model's name, which leads back to its page, and the heading:
 *
 *     When                four boxes: the day the pairs were made from, the day
 *                         both are bought at 9:40 AM, and each hold's sell day
 *                         at 3:40 PM. The pairs are the same for both holds, so
 *                         there is no hold picker
 *     The 10 best pairs   as a table, and on a phone a card each -- see
 *                         '_model.scss' -- each pair's two moves as two bars on
 *                         one scale
 *     Find a stock        a box that finds a stock as its ticker is typed, read
 *                         as the picks page reads one, so BRK/B finds BRK.B: its
 *                         place among the 100, and what the table says of it
 *     its record          how its 10 best have done on each hold, from the
 *                         listing, so it asks for nothing more
 *
 * and under them that none of it is advice. Where there are none to show, it
 * says why, in the words the picks and ZIP pages use: signed out, the way to sign
 * in, and nothing is asked for; a model taken down, why, and its record; a
 * retired model, that it is; none yet; and pairs that could not be read. While
 * they are on their way, gray bars stand where they will be. Pairs whose buy day
 * has passed in New York carry a line saying so, as the picks page's do.
 *
 * A stock's price and what its pair costs are shown only where the night's file
 * has them (#378), as the model api sends them only to an admin -- see hasPrices.
 *
 * Note: who the model is comes from the model api's listing, as on its own page.
 *       A name the listing does not hold says so, as does a model that picks no
 *       pairs.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useParams } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../../formatter/boundary-error.jsx';
import { signedIn } from '../../general/account-api.js';
import { CategoryPill, StatusPill, TypePill } from './parts.jsx';
import { PendingPairs } from './pending.jsx';
import { PendingBar } from '../graph/pending.jsx';
import { gainWords, pastBuyDay, tickerOf } from './picks-page.jsx';
import { PICKS_FAILED, PICKS_SIGNED_OUT, loadListing, loadPairPicks } from './source.js';
import {
    PAIR_HOLDS,
    averageDays,
    categoryOf,
    checkWords,
    firstResultDay,
    firstResultLine,
    holdKey,
    holdName,
    inPairs,
    isFormula,
    listedHolds,
    modelTypeName,
    newYorkToday,
    noResultsYet,
    scoresOn,
    shortDay,
    statusOf,
    weekDay,
    yearDay,
} from './scores.js';

//
// the page's heading, whatever model's pairs it shows
//
export const TITLE = 'Option Pairs';

//
// how many of the night's pairs are its best, and how many it ranks: those with
// the smallest gap between the buy and sell prices
//
export const TOP = 10;
export const RANKED = 100;

//
// the line at the page's foot, the picks page's; what a stock outside the 100
// says in place of its pair; and what the box says of a stock the file has no
// pair for
//
const FOOT = 'The model’s guesses, not trading advice.';

export const DEAR = 'It costs too much to trade: its gap between the buy and sell prices isn’t among the night’s 100 smallest.';

export const MISSING = 'No pair for this stock tonight.';

//
// what the 10 best's card says of a night whose file ranks none of its pairs
// (#365): its days and its stocks are still there to look up
//
export const UNRANKED = 'None of tonight’s pairs is ranked.';

//
// the table's last two headings, which a phone's card names a pair's moves and
// its chance by, and a stock found its chance
//
const MOVES = 'Its move, priced and usual';
const CHANCE = 'Chance it does better than the middle pair';

//
// the box's example ticker, before anything is typed in it
//
const EXAMPLE = 'AAPL';

/**
 * dollars as the page prints them: to the cent, '$189.50', with a comma in the
 * thousands, '$3,512.40', or a dash where there are none.
 */
export function dollarsOf(value) {
    return Number.isFinite(value)
        ? `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : '–';
}

/**
 * a strike as the page prints it: in whole dollars where it is whole, '$760',
 * and to the cent where it isn't, '$57.50', or a dash where there is none.
 */
export function strikeOf(value) {
    if (!Number.isFinite(value)) {
        return '–';
    }

    return Number.isInteger(value) ? `$${value.toLocaleString('en-US')}` : dollarsOf(value);
}

/**
 * what one call and one put cost, from the last ask of the two added together,
 * in dollars a share: an option is for 100 shares, so 100 times it, to the
 * dollar, '$18,950' -- or a dash where there is no ask.
 */
export function eachOf(ask) {
    return Number.isFinite(ask) ? `$${Math.round(ask * 100).toLocaleString('en-US')}` : '–';
}

/**
 * the size of an average day's move, up or down, a share, as the page prints
 * it: '3.43% a day' for 0.0343, or a dash where there is none.
 */
export function moveWords(share) {
    return Number.isFinite(share) ? `${(share * 100).toFixed(2)}% a day` : '–';
}

/**
 * the model's chance a pair does better than the middle one of the night's 100,
 * as a whole percent: '65%', or a dash for a stock outside the 100, which has
 * none.
 */
export function chanceWords(chance) {
    return Number.isFinite(chance) ? `${Math.round(chance * 100)}%` : '–';
}

/**
 * how many of the 10 a record's pairs got right, to a tenth: '7.1', or a dash.
 */
export function rightWords(value) {
    return Number.isFinite(value) ? value.toFixed(1) : '–';
}

/**
 * a stock's place among the night's pairs, by its rank: 'number 3 of the 10
 * best', 'number 37 of the 100', or 'outside the 100' for none.
 */
export function placeWords(rank) {
    if (!Number.isInteger(rank)) {
        return `outside the ${RANKED}`;
    }

    return rank <= TOP ? `number ${rank} of the ${TOP} best` : `number ${rank} of the ${RANKED}`;
}

/**
 * the night's 10 best of `rows`: those ranked 1 to 10, best first.
 */
export function bestOf(rows) {
    return rows
        .filter((row) => Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= TOP)
        .sort((a, b) => a.rank - b.rank);
}

/**
 * whether the night's file has prices (#378): any of `rows` has its stock's
 * price or its pair's last ask. The model api leaves their columns out of the
 * file of anyone but an admin, which the worker reads as none on every row.
 * Asked of the whole file, so one price missing from a file that has them is
 * still a dash.
 */
export function hasPrices(rows) {
    return rows.some((row) => Number.isFinite(row.stock_price) || Number.isFinite(row.last_ask));
}

/**
 * the move every bar of `rows` is drawn on the scale of, the largest shown,
 * priced or usual, which fills a bar's track -- or 1 where none has a move.
 */
export function widestOf(rows) {
    return Math.max(0, ...rows.flatMap((row) => [row.priced_move, row.usual_move]).filter(Number.isFinite)) || 1;
}

/**
 * a pair's two moves as two bars on one scale (#365): a gray one for the move
 * its options are priced for, over a blue one for the move the stock usually
 * makes, each beside its size, the largest move shown, `widest`, filling the
 * track. Named as one picture of both, and a bar with no move is left out.
 */
export function MoveBars({ row, widest }) {
    const priced = moveWords(row.priced_move);
    const usual = moveWords(row.usual_move);
    const bars = [
        { key: 'priced', share: row.priced_move, words: priced },
        { key: 'usual', share: row.usual_move, words: usual },
    ];

    return (
        <span className='model-pairs-bars' role='img' aria-label={`Priced for ${priced}, usually moves ${usual}`}>
            {bars.map((bar) => (
                <React.Fragment key={bar.key}>
                    <span className='model-pairs-track'>
                        {Number.isFinite(bar.share)
                            ? (
                                <span
                                    className={`model-pairs-bar model-pairs-${bar.key}`}
                                    style={{ width: `${(Math.min(bar.share, widest) / widest) * 100}%` }}
                                />
                            ) : null}
                    </span>
                    <span className='model-pairs-move'>{bar.words}</span>
                </React.Fragment>
            ))}
        </span>
    );
}

MoveBars.propTypes = {
    row: PropTypes.shape({
        priced_move: PropTypes.number,
        usual_move: PropTypes.number,
    }).isRequired,
    widest: PropTypes.number.isRequired,
};

//
// what the two bars are, a swatch before each one's name
//
function MovesKey() {
    return (
        <ul className='model-pairs-key' aria-label='The bars'>
            <li>
                <span className='model-pairs-swatch model-pairs-priced' aria-hidden='true' />
                priced for
            </li>
            <li>
                <span className='model-pairs-swatch model-pairs-usual' aria-hidden='true' />
                usually moves
            </li>
        </ul>
    );
}

//
// what to buy, the call and the put at their one strike, and when both expire
//
function BuyWords({ row }) {
    const strike = strikeOf(row.strike);

    return (
        <>
            <span className='model-pairs-what'>{`the ${strike} call and the ${strike} put`}</span>
            <span className='model-pairs-sub'>{`expiring ${yearDay(row.expiry) || '–'}`}</span>
        </>
    );
}

BuyWords.propTypes = {
    row: PropTypes.object.isRequired,
};

//
// what the pair costs: the last ask of the two, a share, and of one of each
//
function CostWords({ row }) {
    return (
        <>
            <span className='model-pairs-cost'>{`${dollarsOf(row.last_ask)} a share`}</span>
            <span className='model-pairs-sub'>{`${eachOf(row.last_ask)} for one of each`}</span>
        </>
    );
}

CostWords.propTypes = {
    row: PropTypes.object.isRequired,
};

/**
 * the 10 best pairs (#365), best first, as a table, and on a phone a card each:
 *
 *     #                            the rank
 *     Stock                        its ticker, and its price
 *     Buy                          the call and the put, and when they expire
 *     Cost                         the last ask, a share, and for one of each
 *     Its move, priced and usual   the two bars, on the rows' one scale
 *     Chance it does better ...    the model's chance, a whole percent
 *
 * The price under a ticker and the Cost column are there only with `prices`,
 * whether the night's file has them (#378), worked out from `rows` alone where
 * it isn't given -- see hasPrices.
 *
 * A phone's card names the moves and the chance by their headings -- see
 * '_model.scss'.
 */
export function PairsTable({ rows, prices = hasPrices(rows) }) {
    const widest = widestOf(rows);

    return (
        <div className='model-picks-scroll'>
            <table className={prices ? 'model-pairs-table' : 'model-pairs-table model-pairs-no-prices'} aria-label='The 10 best pairs'>
                <thead>
                    <tr>
                        <th scope='col' className='model-pair-rank'>#</th>
                        <th scope='col' className='model-pair-stock'>Stock</th>
                        <th scope='col' className='model-pair-buy'>Buy</th>
                        {prices ? <th scope='col' className='model-pair-cost'>Cost</th> : null}
                        <th scope='col' className='model-pair-moves'>{MOVES}</th>
                        <th scope='col' className='model-pair-chance'>{CHANCE}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.ticker}>
                            <td className='model-pair-rank'>{row.rank}</td>
                            <th scope='row' className='model-pair-stock'>
                                <span className='model-pairs-ticker'>{row.ticker}</span>
                                {prices ? <span className='model-pairs-sub'>{`at ${dollarsOf(row.stock_price)}`}</span> : null}
                            </th>
                            <td className='model-pair-buy'><BuyWords row={row} /></td>
                            {prices ? <td className='model-pair-cost'><CostWords row={row} /></td> : null}
                            <td className='model-pair-moves' data-label={MOVES}><MoveBars row={row} widest={widest} /></td>
                            <td className='model-pair-chance' data-label={CHANCE}>
                                <span className='model-pairs-chance'>{chanceWords(row.chance)}</span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

PairsTable.propTypes = {
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
    prices: PropTypes.bool,
};

/**
 * a stock found (#365), in a box of its own: its ticker, its price and its place
 * among the night's pairs, then in a line what the table says of its pair --
 * what to buy, what it costs and the model's chance -- and in another its two
 * moves. A stock outside the 100 says it costs too much to trade in place of its
 * pair, and still shows its two moves. Its price and what its pair costs are
 * there only with `prices`, as in the table (#378).
 */
export function PairFound({ row, prices = hasPrices([row]) }) {
    const strike = strikeOf(row.strike);
    const place = placeWords(row.rank);
    const cost = prices ? `: ${dollarsOf(row.last_ask)} a share, ${eachOf(row.last_ask)} for one of each` : '';
    const pair = `Buy the ${strike} call and the ${strike} put, expiring ${yearDay(row.expiry) || '–'}${cost}. ${CHANCE}: ${chanceWords(row.chance)}.`;

    return (
        <div className='model-pairs-found'>
            <p className='model-pairs-found-head'>
                <span className='model-pairs-ticker'>{row.ticker}</span>
                {' '}
                <span className='model-pairs-place'>{prices ? `at ${dollarsOf(row.stock_price)}, ${place}` : place}</span>
            </p>
            <p className='model-pairs-line'>{Number.isInteger(row.rank) ? pair : DEAR}</p>
            <p className='model-pairs-line'>
                {`Its options are priced for ${moveWords(row.priced_move)}. It usually moves ${moveWords(row.usual_move)}.`}
            </p>
        </div>
    );
}

PairFound.propTypes = {
    row: PropTypes.shape({
        ticker: PropTypes.string.isRequired,
        rank: PropTypes.number,
    }).isRequired,
    prices: PropTypes.bool,
};

/**
 * the When boxes (#365): the day the pairs were made from, the day both are
 * bought at 9:40 AM, at the ask, and each hold's sell day at 3:40 PM, at the bid,
 * a box each. Every pair shares them, so the first says them for all.
 */
export function PairsWhen({ first }) {
    const boxes = [
        { key: 'made', name: 'Made from', day: first.day, time: null },
        { key: 'buy', name: 'Buy both', day: first.buy_on, time: 'at 9:40 AM, at the ask' },
    ].concat(PAIR_HOLDS.map((hold) => ({
        key: holdKey(hold.days),
        name: `Sell both, ${holdName(hold.days)}`,
        day: first[`sell_on_${holdKey(hold.days)}`],
        time: 'at 3:40 PM, at the bid',
    })));

    return (
        <section className='model-pairs-when' aria-label='When to buy and sell'>
            {boxes.map((box) => (
                <div key={box.key} className='model-pairs-box'>
                    <span className='model-pairs-box-name'>{box.name}</span>
                    <span className='model-pairs-box-value'>{weekDay(box.day) || '–'}</span>
                    {box.time ? <span className='model-pairs-box-sub'>{box.time}</span> : null}
                </div>
            ))}
        </section>
    );
}

PairsWhen.propTypes = {
    first: PropTypes.object.isRequired,
};

//
// how a hold's 10 best have done, from the listing's `holds`: over its latest
// scored nights, as many as the listing's `average_days`, how many of the 10
// did better than the middle pair beside a coin flip's 5, and what they gained
// beside what all 100 did -- or, before its first result, the day that comes in,
// counted from the night the model went live. Where that day is not known, or
// has passed with no result in yet, it says when each one comes in, as a hold
// with none does on a model's page
//
function RecordBox({ model, hold, today }) {
    const on = scoresOn(model, hold);
    const name = holdName(hold);

    if (on.hold !== hold || !on.days || !on.score) {
        const first = firstResultDay(model, hold, today);

        return (
            <div className='model-pairs-box'>
                <span className='model-pairs-box-name'>{name}</span>
                {first
                    ? <span className='model-pairs-box-value'>{firstResultLine(first)}</span>
                    : <span className='model-pairs-box-line'>{noResultsYet(model, hold)}</span>}
            </div>
        );
    }

    const count = averageDays(model);
    const nights = on.days >= count ? `last ${count} nights` : `${on.days} ${on.days === 1 ? 'night' : 'nights'} so far`;
    const baseline = on.baseline || {};

    return (
        <div className='model-pairs-box'>
            <span className='model-pairs-box-name'>{`${name}, ${nights}`}</span>
            <span className='model-pairs-box-value'>{`${rightWords(on.score.top10_right)} of 10 right`}</span>
            <span className='model-pairs-box-sub'>a coin flip gets 5</span>
            <span className='model-pairs-gain'>
                {`Gained ${gainWords(on.score.top10_gain)} on average, against ${gainWords(baseline.top10_gain)} for all 100`}
            </span>
        </div>
    );
}

RecordBox.propTypes = {
    model: PropTypes.object.isRequired,
    hold: PropTypes.number.isRequired,
    today: PropTypes.string.isRequired,
};

/**
 * how its 10 best have done (#365): a box for each hold the listing gives the
 * model, 20 and 30 days, from the listing alone, so the page asks for nothing
 * more -- see RecordBox.
 */
export function PairsRecord({ model }) {
    const listed = listedHolds(model);
    const today = newYorkToday();

    return (
        <section className='model-card model-pairs-card model-pairs-record' aria-labelledby='model-pairs-record'>
            <div className='model-card-head'>
                <h5 id='model-pairs-record'>How its 10 best have done</h5>
            </div>
            <div className='model-pairs-boxes'>
                {(listed.length ? listed : PAIR_HOLDS).map((hold) => (
                    <RecordBox key={hold.days} model={model} hold={hold.days} today={today} />
                ))}
            </div>
        </section>
    );
}

PairsRecord.propTypes = {
    model: PropTypes.object.isRequired,
};

//
// the night's pairs, `rows`, their 10 best `best`: the line saying they are old
// once their buy day has passed, the When boxes, the 10 best, the box a stock is
// found by, its record and the page's foot. A stock is found by its ticker as
// the picks page reads one, in a map made once, not again for each letter typed
//
function PairsView({ model, rows, best }) {
    const [text, setText] = useState('');
    const byTicker = useMemo(() => new Map(rows.map((row) => [tickerOf(row.ticker), row])), [rows]);

    //
    // the night's days, off its best pair, or off any of its rows where the file
    // ranks none of them in the 10 best: the days are the same on every row
    //
    const [first] = best.length ? best : rows;

    //
    // whether the night's file has prices, asked once of every row, for the 10
    // best and a stock found alike (#378)
    //
    const prices = useMemo(() => hasPrices(rows), [rows]);

    //
    // the stock typed, and its row, or none where the file has no pair for it
    //
    const ticker = tickerOf(text);
    const found = ticker ? byTicker.get(ticker) || null : null;
    const missing = Boolean(ticker) && !found;

    return (
        <>
            {pastBuyDay(first.buy_on)
                ? (
                    <p className='model-status model-picks-older' role='status'>
                        {`These pairs were made from the data of ${weekDay(first.day)}, to buy on ${weekDay(first.buy_on)}. That day has passed, and ${model.name} hasn’t published newer ones yet.`}
                    </p>
                ) : null}
            <PairsWhen first={first} />
            <section className='model-card model-pairs-card model-pairs-best' aria-labelledby='model-pairs-best'>
                <div className='model-card-head'>
                    <h5 id='model-pairs-best'>The 10 best pairs</h5>
                </div>
                {best.length
                    ? (
                        <>
                            <MovesKey />
                            <PairsTable rows={best} prices={prices} />
                        </>
                    ) : <p className='model-status model-status-empty'>{UNRANKED}</p>}
            </section>
            <section className='model-card model-pairs-card model-pairs-find' aria-labelledby='model-pairs-find'>
                <div className='model-card-head'>
                    <h5 id='model-pairs-find'>Find a stock</h5>
                </div>
                <div className='model-pairs-lookup'>
                    <label className='model-pairs-label' htmlFor='model-pairs-ticker'>Ticker</label>
                    <input
                        id='model-pairs-ticker'
                        type='text'
                        value={text}
                        placeholder={EXAMPLE}
                        autoCapitalize='characters'
                        autoComplete='off'
                        spellCheck={false}
                        onChange={(event) => setText(event.target.value)}
                    />
                </div>
                {missing ? <p className='model-pairs-missing' role='status'>{MISSING}</p> : null}
                {found ? <PairFound row={found} prices={prices} /> : null}
            </section>
            <PairsRecord model={model} />
            <p className='model-pairs-foot'>{FOOT}</p>
        </>
    );
}

PairsView.propTypes = {
    model: PropTypes.object.isRequired,
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
    best: PropTypes.arrayOf(PropTypes.object).isRequired,
};

//
// what the page says in a card where there are no pairs to show, under a title,
// as the picks page's card does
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

function PairsPage({ name }) {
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
    // the night's pairs: undefined while on their way, their rows, or what
    // source.js says in their place -- see loadPairPicks
    //
    const [picks, setPicks] = useState(undefined);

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
    const pairs = inPairs(model);
    const status = model ? statusOf(model) : null;

    //
    // once the listing names an option pairs model that is neither retired nor
    // taken down, and a reader is signed in: the night's file, asked for once --
    // a reader signed out is asked for nothing, nor is a model with no pairs
    //
    const ready = pairs && reader === true && status !== 'retired' && status !== 'down';

    useEffect(() => {
        if (!ready) {
            return;
        }

        loadPairPicks(name).then((answer) => {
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
    // the rows, and their 10 best. A file with rows and none of them ranked in
    // the 10 has none to show, as one with no rows has none
    //
    const rows = Array.isArray(picks) ? picks : [];
    const best = bestOf(rows);

    //
    // back to the model's own page, or to every model where there is no model by
    // this name. While the listing is on its way, the name is taken to be a
    // model's, as a link only leads to one
    //
    const back = model || listing === undefined
        ? { to: `/model/${encodeURIComponent(name)}`, label: name }
        : { to: '/model', label: 'All models' };

    const header = (
        <div className='model-intro'>
            <div className='model-heading'>
                <h4>{TITLE}</h4>
                {model ? <StatusPill model={model} /> : <PendingBar width='5.5rem' />}
                <TypePill name={modelTypeName(model, listing)} />
                <CategoryPill category={categoryOf(model, listing)} />
            </div>
        </div>
    );

    const page = (body) => (
        <ErrorBoundary FallbackComponent={ErrorFallback}>
            <div className='container model-layout model-picks-page model-pairs-page'>
                <Link className='model-back' to={back.to}>&lsaquo; {back.label}</Link>
                {body}
            </div>
        </ErrorBoundary>
    );

    const pending = (
        <>
            <p className='visually-hidden' role='status'>Loading the pairs&hellip;</p>
            <PendingPairs />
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

    if (!pairs) {
        return page(
            <div className='model-missing' role='status'>
                <h4>No pairs</h4>
                <p className='model-status'>{`${model.name} doesn’t pick option pairs. Only an option pairs model has pairs.`}</p>
            </div>
        );
    }

    if (!reader) {
        return page(
            <>
                {header}
                <Message id='model-pairs-out' title='Sign in to see the pairs'>
                    Option pairs are for signed-in readers.
                    {' '}
                    <Link to='/login'>Sign in</Link>
                    {' or '}
                    <Link to='/register'>Sign up</Link>
                    .
                </Message>
            </>
        );
    }

    if (status === 'retired') {
        return page(
            <>
                {header}
                <Message id='model-pairs-retired' title='No pairs'>
                    {`${model.name} retired ${shortDay(model.retired)}. It no longer runs, so it makes no pairs.`}
                </Message>
            </>
        );
    }

    //
    // a model taken down makes no pairs until it is live again: a new version
    // that beats the baseline, or for a formula, which never gets one, its next
    // go-live check passed. Its record is the listing's, so it is shown under why
    //
    if (status === 'down') {
        const until = isFormula(model)
            ? 'it passes a go-live check again'
            : 'a new version beats the baseline on the days it was tested on';

        return page(
            <>
                {header}
                <Message id='model-pairs-down' title={`No pairs while ${model.name} is down`}>
                    {`${model.name} was taken down on ${shortDay(model.down.since)}: ${checkWords(model.down, model)}. It makes no pairs until ${until}.`}
                </Message>
                <PairsRecord model={model} />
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
                <p className='model-status model-status-empty'>The pairs could not be read. Try again in a few minutes.</p>
            </>
        );
    }

    //
    // none yet, NO_PICKS, or a file with no rows. One whose rows rank none of
    // them in the 10 best still has its days and its stocks -- see PairsView
    //
    if (!rows.length) {
        return page(
            <>
                {header}
                <Message id='model-pairs-none' title='No pairs yet'>
                    {`${model.name} hasn’t published any pairs yet.`}
                </Message>
            </>
        );
    }

    return page(
        <>
            {header}
            <PairsView model={model} rows={rows} best={best} />
        </>
    );
}

PairsPage.propTypes = {
    //
    // the model's name, as the address holds it
    //
    name: PropTypes.string.isRequired,
};

//
// the name is read from the address here, as model-page.jsx reads it. Keyed by
// the name, so moving from one model's pairs to another's starts the page over
//
export default function PairsPageRoute(props) {
    const { model } = useParams();

    return <PairsPage key={model} {...props} name={model} />;
}

export { PairsPage };
