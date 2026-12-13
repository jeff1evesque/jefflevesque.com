/**
 * pending.jsx: what /model and a model's own page hold while the listing is
 * still on its way (#274), an options model's picks page while its picks are
 * (#290), a home-values model's ZIP page while its predictions are (#350), and
 * an option pairs model's pairs page while its pairs are (#365).
 *
 * Both pages used to wait as a title over one line, 'Loading the models…' or
 * 'Loading the model…', and the whole page arrived with the listing. On a cold
 * start that is most of a phone's first screen left white. So, as /graph does
 * (see graph/pending.jsx), each page draws its own shape while it waits: the
 * pieces here wear the real elements' classes, so what arrives fills them
 * rather than pushing the page around underneath the reader.
 *
 * Note: nothing here invents a value. What is the same whatever the listing
 *       says is drawn as it will be -- a part's name, a figure's name, a
 *       chart's title, and on a model's page its name, which the address
 *       holds -- and every value is a gray bar, breathing as /graph's do.
 *
 * Note: two rows stand in for a list, as many as /model shows today. A list of
 *       more grows when it lands, under the first screen.
 *
 * Note: a score picker is a task's (#279), and which scores it offers is the
 *       listing's to say, so before it lands the picker is its name over bars
 *       -- see PendingPicker -- and the score named is loss, which every task
 *       opens on, drawn as its three parts, as a list of stock models shows it
 *       (#283).
 */

import React from 'react';
import PropTypes from 'prop-types';
import { PendingBar } from '../graph/pending.jsx';
import { DEFAULT_SCORE, LOSS_PARTS, PAIR_HOLDS, holdName, scoreOf } from './scores.js';

//
// how far apart, in milliseconds, two neighboring bars breathe -- /graph's own
// beat, so a page of them reads as one thing waiting
//
export const STAGGER = 90;

/**
 * lines of text that have not arrived, a bar each, one under another, each at
 * most as wide as its line.
 *
 * Note: 'min()' rather than the bar's own 'max-width: 100%'. Each line lands in
 *       a grid item -- a card's head, the lede -- whose track is sized to what
 *       it holds, and a fixed width there widens the track past a phone's edge.
 *       A width with a percentage in it gives nothing to that sizing, and is
 *       resolved against the line once the track has its width.
 */
export function PendingLines({ widths, delay = 0 }) {
    return widths.map((width, at) => (
        <span key={at} className='model-pending-line'>
            <PendingBar width={`min(${width}, 100%)`} delay={delay + at * STAGGER} />
        </span>
    ));
}

PendingLines.propTypes = {
    widths: PropTypes.arrayOf(PropTypes.string).isRequired,
    delay: PropTypes.number,
};

/**
 * a score picker before the listing says whose task it is, and so which scores
 * it offers (#279): its name, and a bar for each of four buttons, laid out as a
 * picker is, and on a phone a bar where its menu will be. Hidden from a screen
 * reader, as it is not a control yet.
 */
export function PendingPicker() {
    return (
        <div className='model-scores model-picker-pending' aria-hidden='true'>
            <span className='model-control-label'>Score</span>
            <div className='model-score-buttons'>
                {['3.5rem', '6.5rem', '9rem', '8rem'].map((width, at) => (
                    <span key={width} className='model-score model-score-pending'>
                        <PendingBar width={width} delay={at * STAGGER} />
                    </span>
                ))}
            </div>
            <span className='model-score-menu'>
                <span className='model-score model-score-pending'>
                    <PendingBar width='6rem' />
                </span>
            </span>
        </div>
    );
}

/**
 * one of /model's rows, or a phone's card, before the listing says whose, laid
 * out as #300 lays a row out: a bar for its name and its status over
 * lines for its description, then bars for its score, the trend line's span
 * and its place, and when it went live. The box that ticks it is drawn disabled, and there is
 * no bell, since a retired model has none. With `parts`, loss's three parts
 * stand in the score's place, each named over a bar, as a row of a list that
 * shows them has them (#283).
 */
export function PendingRow({ at, parts = false }) {
    const delay = (step) => (at * 8 + step) * STAGGER;

    return (
        <div className='model-row model-row-pending'>
            <div className='model-cell model-cell-compare'>
                <span className='model-compare-box'>
                    <input type='checkbox' disabled />
                </span>
            </div>
            <div className='model-cell model-cell-model'>
                <div className='model-name-line'>
                    <PendingBar width='5.5rem' delay={delay(0)} />
                    <PendingBar width='5rem' delay={delay(1)} />
                </div>
                <p className='model-description'>
                    <PendingLines widths={['17rem', '9rem']} delay={delay(3)} />
                </p>
            </div>
            {parts
                ? (
                    <div className='model-cell model-cell-parts'>
                        <span className='model-parts-note'>
                            <PendingBar width='12rem' delay={delay(4)} />
                        </span>
                        <ul className='model-part-cells'>
                            {LOSS_PARTS.map((part, step) => (
                                <li key={part.key} className='model-part-cell'>
                                    <span className='model-part-cell-name'>{part.label}</span>
                                    <span className='model-part-cell-value'>
                                        <PendingBar width='2.5rem' delay={delay(5 + step)} />
                                    </span>
                                    <span className='model-gap'>
                                        <PendingBar width='4.5rem' delay={delay(6 + step)} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <div className='model-cell model-cell-score'>
                        <span className='model-score-value'>
                            <PendingBar width='3.5rem' delay={delay(4)} />
                        </span>
                        <span className='model-score-days'>
                            <PendingBar width='5rem' delay={delay(5)} />
                        </span>
                        <span className='model-gap'>
                            <PendingBar width='8.5rem' delay={delay(6)} />
                        </span>
                    </div>
                )}
            <div className='model-cell model-cell-trend'>
                <span className='model-trend-span'>
                    <PendingBar width='9rem' delay={delay(7)} />
                </span>
                <span className='model-trend-pending' style={{ animationDelay: `${delay(7)}ms` }} />
            </div>
            <div className='model-cell model-cell-since'>
                <span className='model-since'>
                    <PendingBar width='6.5rem' delay={delay(8)} />
                </span>
                <span className='model-since-went'>
                    <PendingBar width='9rem' delay={delay(9)} />
                </span>
            </div>
        </div>
    );
}

PendingRow.propTypes = {
    at: PropTypes.number.isRequired,
    parts: PropTypes.bool,
};

/**
 * /model's list before the listing names its task and its models, as #300
 * lays a list out: the task's heading and its count over what it
 * predicts, its score picker (#279), and two rows in their box. On loss, as its three parts
 * (#283): a list opens on loss, and the first list is of stock models, whose
 * list shows them.
 */
export function PendingGroup({ score = DEFAULT_SCORE }) {
    const parts = score === DEFAULT_SCORE;

    return (
        <section className='model-group' aria-hidden='true'>
            <div className='model-group-head'>
                <h5><PendingBar width='7.5rem' /></h5>
                <span className='model-group-count'>
                    <PendingBar width='4rem' delay={STAGGER} />
                </span>
                <p className='model-group-detail'>
                    <PendingLines widths={['26rem', '12rem']} delay={STAGGER} />
                </p>
            </div>
            <div className='model-controls model-group-controls'>
                <PendingPicker />
            </div>
            <div className={parts ? 'model-list model-list-parts' : 'model-list'}>
                <div>
                    {[0, 1].map((at) => <PendingRow key={at} at={at} parts={parts} />)}
                </div>
            </div>
        </section>
    );
}

PendingGroup.propTypes = {
    score: PropTypes.string,
};

/**
 * a model page's three figures before the listing has them: a card each on a
 * wide screen, its name over a bar for its figure and one for its line, and two
 * rows under its rule, and on a phone the row of boxes, a name over a bar. The
 * Live version's box has a second bar under its first, for the 'in charge'
 * under its day (#334), so the row of boxes doesn't grow when the listing lands.
 */
export function PendingSummary({ score }) {
    const label = scoreOf(score).label;
    const cards = [
        { key: 'live', name: 'Live version', short: 'Live version' },
        { key: 'went', name: 'Attempts that went live', short: 'Went live' },
        { key: 'score', name: label, short: label },
    ];

    return (
        <section className='model-summary' aria-hidden='true'>
            <div className='model-summary-cards'>
                {cards.map((card, at) => (
                    <div key={card.key} className='model-stat'>
                        <div className='model-stat-head'>
                            <span className='model-stat-label'>{card.name}</span>
                            <span className='model-stat-value'>
                                <PendingBar width='5rem' delay={at * STAGGER} />
                            </span>
                            <span className='model-stat-detail'>
                                <PendingBar width='10rem' delay={(at + 1) * STAGGER} />
                            </span>
                        </div>
                        <div className='model-stat-body'>
                            <ul className='model-stat-rows'>
                                {[0, 1].map((row) => (
                                    <li key={row} className='model-stat-row'>
                                        <span className='model-stat-row-name'>
                                            <PendingBar width={row ? '6rem' : '8rem'} delay={(at + row + 2) * STAGGER} />
                                        </span>
                                        <span className='model-stat-row-value'>
                                            <PendingBar width='2.5rem' delay={(at + row + 3) * STAGGER} />
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>
            <div className='model-summary-boxes'>
                <div className='stream-focus-figures'>
                    {cards.map((card, at) => (
                        <div key={card.key} className='stream-focus-figure'>
                            <span className='stream-focus-figure-label'>{card.short}</span>
                            <span className='stream-focus-figure-value'>
                                <PendingBar width='3.5rem' delay={at * STAGGER} />
                            </span>
                            {card.key === 'live'
                                ? (
                                    <span className='stream-focus-figure-sub'>
                                        <PendingBar width='3rem' delay={(at + 1) * STAGGER} />
                                    </span>
                                ) : null}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

PendingSummary.propTypes = {
    score: PropTypes.string.isRequired,
};

/**
 * a chart's card before its report is in: its title, which never changes, two
 * bars for the line under it, and the chart's frame, its grid's lines without
 * a mark on them, `height` tall, as the chart it stands in for is.
 */
export function PendingChart({ title, height }) {
    return (
        <section className='model-card' aria-hidden='true'>
            <div className='model-card-head'>
                <h5 className='model-fold-title'>
                    <span className='model-fold'>{title}</span>
                </h5>
                <p className='model-card-sub'>
                    <PendingLines widths={['40rem', '24rem']} />
                </p>
            </div>
            <div className='model-chart-pending' style={{ height: height }}>
                {[0, 1, 2, 3, 4].map((line) => (
                    <span key={line} className='model-chart-pending-line' style={{ animationDelay: `${line * STAGGER}ms` }} />
                ))}
            </div>
        </section>
    );
}

PendingChart.propTypes = {
    title: PropTypes.string.isRequired,
    height: PropTypes.number.isRequired,
};

/**
 * the record card's figures before the track record is in (#290): their lines'
 * words, which never change, over a bar for each figure.
 */
export function PendingRecord() {
    return (
        <div className='model-picks-figures' aria-hidden='true'>
            {['average gain', 'made money'].map((line, at) => (
                <div key={line} className='model-picks-figure'>
                    <span className='model-stat-value'>
                        <PendingBar width='5rem' delay={at * STAGGER} />
                    </span>
                    <span className='model-stat-detail'>{line}</span>
                </div>
            ))}
        </div>
    );
}

/**
 * an options model's picks page before its picks are in (#290): the hold picker's
 * name over a bar for each hold, the When card's names over bars for its days, the
 * record card over bars for its figures and its days, and the table's card, its
 * title and the line under it, with ten rows of bars where its picks will be.
 * Hidden from a screen reader, as none of it is the page yet.
 */
export function PendingPicks() {
    return (
        <div className='model-picks-pending' aria-hidden='true'>
            <div className='model-controls'>
                <div className='model-scores model-picker-pending'>
                    <span className='model-control-label'>Hold</span>
                    <div className='model-score-buttons'>
                        {['2.75rem', '3rem', '3.25rem'].map((width, at) => (
                            <span key={width} className='model-score model-score-pending'>
                                <PendingBar width={width} delay={at * STAGGER} />
                            </span>
                        ))}
                    </div>
                    <span className='model-score-menu'>
                        <span className='model-score model-score-pending'>
                            <PendingBar width='4rem' />
                        </span>
                    </span>
                </div>
            </div>
            <div className='model-picks-summary'>
                <div className='model-stat model-picks-when'>
                    <div className='model-stat-head'>
                        <span className='model-stat-label'>When</span>
                        <div className='model-picks-when-rows'>
                            {['From', 'Buy', 'Sell'].map((name, at) => (
                                <div key={name} className='model-picks-when-row'>
                                    <span className='model-picks-when-name'>{name}</span>
                                    <span className='model-picks-when-day'>
                                        <PendingBar width='6.5rem' delay={(at + 1) * STAGGER} />
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className='model-stat model-picks-record'>
                    <div className='model-stat-head'>
                        <span className='model-stat-label'>How its top 10 has done</span>
                        <PendingRecord />
                    </div>
                    <div className='model-stat-body'>
                        <span className='model-picks-strip-pending' style={{ animationDelay: `${4 * STAGGER}ms` }} />
                    </div>
                </div>
            </div>
            <section className='model-card model-picks'>
                <div className='model-card-head'>
                    <div className='model-card-title'>
                        <h5>Top 10</h5>
                    </div>
                    <p className='model-card-sub'>
                        <PendingLines widths={['30rem']} />
                    </p>
                </div>
                <div className='model-picks-pending-rows'>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
                        <span key={row} className='model-pending-line'>
                            <PendingBar width='100%' delay={(row + 5) * STAGGER} />
                        </span>
                    ))}
                </div>
            </section>
        </div>
    );
}

//
// ten rows of bars, a list's or a table's that has not arrived, each a beat
// after the one over it, from `delay`
//
function PendingRows({ delay }) {
    return (
        <div className='model-picks-pending-rows'>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
                <span key={row} className='model-pending-line'>
                    <PendingBar width='100%' delay={delay + row * STAGGER} />
                </span>
            ))}
        </div>
    );
}

PendingRows.propTypes = {
    delay: PropTypes.number.isRequired,
};

/**
 * a home-values model's ZIP page before its predictions are in (#350): the hold
 * picker's name over a bar for each of its three holds, and on a phone a bar
 * where its menu will be; the When card's three names over bars for their
 * months and their day; the ZIP code card's title over a bar where its box will
 * be; and the two top-10 lists and By state, each its title over a bar for its
 * line and ten rows of bars. Hidden from a screen reader, and holding no
 * control, as none of it is the page yet.
 *
 * Note: the lists' titles without their hold, as the picks page's card is
 *       titled 'Top 10' while it waits. Each names its hold once it is in.
 */
export function PendingZips() {
    return (
        <div className='model-zips-pending' aria-hidden='true'>
            <div className='model-controls'>
                <div className='model-scores model-holds model-picker-pending'>
                    <span className='model-control-label'>Hold</span>
                    <div className='model-score-buttons'>
                        {['3.75rem', '4.5rem', '5rem'].map((width, at) => (
                            <span key={width} className='model-score model-score-pending'>
                                <PendingBar width={width} delay={at * STAGGER} />
                            </span>
                        ))}
                    </div>
                    <span className='model-score-menu'>
                        <span className='model-score model-score-pending'>
                            <PendingBar width='4.5rem' />
                        </span>
                    </span>
                </div>
            </div>
            <div className='model-picks-summary model-zips-summary'>
                <div className='model-stat model-picks-when'>
                    <div className='model-stat-head'>
                        <span className='model-stat-label'>When</span>
                        <div className='model-picks-when-rows'>
                            {['From', 'Made', 'To'].map((name, at) => (
                                <div key={name} className='model-picks-when-row'>
                                    <span className='model-picks-when-name'>{name}</span>
                                    <span className='model-picks-when-day'>
                                        <PendingBar width='7.5rem' delay={(at + 1) * STAGGER} />
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <section className='model-card model-zips-card'>
                    <div className='model-card-head'>
                        <div className='model-card-title'>
                            <h5>Look up a ZIP code</h5>
                            <span className='model-zips-box'>
                                <PendingBar width='10rem' delay={4 * STAGGER} />
                            </span>
                        </div>
                    </div>
                </section>
            </div>
            <div className='model-zips-tops'>
                {['Rising most', 'Falling most'].map((title, at) => (
                    <section key={title} className='model-card model-zips-top'>
                        <div className='model-card-head'>
                            <h5>{title}</h5>
                            <p className='model-card-sub'>
                                <PendingLines widths={['24rem']} delay={(at + 5) * STAGGER} />
                            </p>
                        </div>
                        <PendingRows delay={(at + 6) * STAGGER} />
                    </section>
                ))}
            </div>
            <section className='model-card model-zips-states'>
                <div className='model-card-head'>
                    <h5>By state</h5>
                    <p className='model-card-sub'>
                        <PendingLines widths={['36rem']} delay={8 * STAGGER} />
                    </p>
                </div>
                <PendingRows delay={9 * STAGGER} />
            </section>
        </div>
    );
}

/**
 * an option pairs model's pairs page before its pairs are in (#365): the four
 * When boxes, each its name over a bar for its day; the 10 best pairs' title
 * and the key to their two bars, over ten rows of bars; the box a stock is
 * found by, its name beside a bar where the box will be, as tall; and its
 * record, a box for each hold, its name over bars for its figures. Hidden from
 * a screen reader, and holding no control, as none of it is the page yet.
 *
 * Note: the record's boxes are named by their hold alone, as how many nights
 *       each has been scored on is the listing's to say.
 */
export function PendingPairs() {
    const when = ['Made from', 'Buy both'].concat(PAIR_HOLDS.map((hold) => `Sell both, ${holdName(hold.days)}`));

    return (
        <div className='model-pairs-pending' aria-hidden='true'>
            <div className='model-pairs-when'>
                {when.map((name, at) => (
                    <div key={name} className='model-pairs-box'>
                        <span className='model-pairs-box-name'>{name}</span>
                        <span className='model-pairs-box-value'>
                            <PendingBar width='6.5rem' delay={at * STAGGER} />
                        </span>
                    </div>
                ))}
            </div>
            <section className='model-card model-pairs-card model-pairs-best'>
                <div className='model-card-head'>
                    <h5>The 10 best pairs</h5>
                </div>
                <ul className='model-pairs-key'>
                    <li>
                        <span className='model-pairs-swatch model-pairs-priced' />
                        priced for
                    </li>
                    <li>
                        <span className='model-pairs-swatch model-pairs-usual' />
                        usually moves
                    </li>
                </ul>
                <PendingRows delay={4 * STAGGER} />
            </section>
            <section className='model-card model-pairs-card model-pairs-find'>
                <div className='model-card-head'>
                    <h5>Find a stock</h5>
                </div>
                <div className='model-pairs-lookup'>
                    <span className='model-pairs-label'>Ticker</span>
                    <PendingBar width='160px' delay={5 * STAGGER} />
                </div>
            </section>
            <section className='model-card model-pairs-card model-pairs-record'>
                <div className='model-card-head'>
                    <h5>How its 10 best have done</h5>
                </div>
                <div className='model-pairs-boxes'>
                    {PAIR_HOLDS.map((hold, at) => (
                        <div key={hold.days} className='model-pairs-box'>
                            <span className='model-pairs-box-name'>{holdName(hold.days)}</span>
                            <span className='model-pairs-box-value'>
                                <PendingBar width='8rem' delay={(at + 6) * STAGGER} />
                            </span>
                            <span className='model-pairs-box-sub'>
                                <PendingBar width='12rem' delay={(at + 7) * STAGGER} />
                            </span>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
