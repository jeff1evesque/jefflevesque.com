/**
 * states-table.test.jsx: a weather model's newest prediction for each of the 48
 * contiguous states, on its page (#370): the When card, the state table for a
 * signed-in reader -- its title, its line, Sort and Show, its rows and its key,
 * with NOAA's risk where the page shows NOAA's outlook and it gives any, and
 * without it -- the newest week's alone of format 15's many, what stands in its
 * place where there is none to show, each state's weeks handed every week, and
 * a link to '#model-states' landing on the two cards.
 *
 * The model api is replaced at source.js, so each case says what the
 * predictions answer, and the session at account-api.js. The predictions are
 * linear-flood-alerts' as the worker reads them -- see
 * test-support/model-fixtures.js's statePicksOf -- format 14's, the week of Mon
 * Dec 21, 2026 alone, unless a case asks for format 15's: the newest weeks, Dec
 * 21's first, and with NOAA's, NOAA's risk in NOAA's words. The page shows
 * NOAA's risk only where a case hands the cards `noaa`, as it does once the
 * summary's NOAA loss is a number. The page hands the cards its history, and
 * its newest night, Mon Dec 14, which learned from the alerts through Dec 13
 * and predicts the week of Dec 21, unless a case says otherwise: none while the
 * history is on its way, null where it has no night, or another night, which a
 * signed-in reader's prediction takes the place of once it is in.
 *
 * Note: each state's weeks is a probe that records what reached it: how many
 *       rows, of how many weeks, and whether the page shows NOAA's outlook. It
 *       has its own suite; what matters here is that it is handed every week of
 *       a signed-in reader's predictions, under the two cards, and is drawn
 *       only where they have rows.
 */

jest.mock('../../../import/layout/model/state-weeks.jsx', () => ({
    __esModule: true,
    default: ({ rows, noaa }) => (
        <div
            data-testid='state-weeks'
            data-rows={rows.length}
            data-weeks={new Set(rows.map((row) => row.week)).size}
            data-noaa={String(noaa)}
        />
    ),
}));
jest.mock('../../../import/layout/model/source.js', () => ({
    loadStatePicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
}));

import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import StatePicks, {
    STATE_SORTS,
    StatesCard,
    StatesWhen,
    aboveUsual,
    newestOf,
    overWords,
    sortStates,
} from '../../../import/layout/model/states-table.jsx';
import { NO_PICKS, PICKS_FAILED, PICKS_SIGNED_OUT, loadStatePicks } from '../../../import/layout/model/source.js';
import { signedIn } from '../../../import/general/account-api.js';
import { statePicksOf, weatherHistoryOf } from '../../../test-support/model-fixtures.js';

const NAME = 'linear-flood-alerts';

//
// the history as the page hands it, and its newest night, Mon Dec 14, 2026,
// whose `week`, Dec 7, is the newest week whose alerts it learned from: it
// predicts the week two weeks later, Dec 21, the week the newest prediction is
// for
//
const HISTORY = weatherHistoryOf();
const NIGHT = HISTORY[HISTORY.length - 1];

//
// what the page hands the cards: its history and its newest night, and the
// same where it shows NOAA's outlook, as it does once the summary's NOAA loss
// is a number
//
const PAGE = { night: NIGHT, history: HISTORY };
const PAGE_NOAA = { ...PAGE, noaa: true };

//
// format 15's predictions of 6 weeks, Dec 21 back to Nov 16, the newest first:
// 288 rows, of which the cards are of Dec 21's 48. Without NOAA's, and with
// them
//
const WEEKS = statePicksOf({ weeks: 6 });
const WEEKS_NOAA = statePicksOf({ noaa: true, weeks: 6 });

//
// the When card's rows for that night, and for the week it predicts
//
const WHEN = [
    ['Made', 'Monday, Dec 14', 'at night, once Dec 7 – Dec 13’s alerts were in'],
    ['For', 'Dec 21 – Dec 27', 'Monday to Sunday, the week that starts the following Monday'],
    ['Scored', 'Monday, Dec 28', 'at night, once that week is over'],
];

//
// a history a week on, whose newest night, Mon Dec 21, learned from the alerts
// through Dec 20 and predicts the week of Dec 28: the When card says it until a
// signed-in reader's prediction, still for the week of Dec 21, is in
//
const LATER_NIGHT = { ...NIGHT, day: '2026-12-21', week: '2026-12-14', attempt: '20261221_linear-flood-alerts' };
const LATER = HISTORY.concat([LATER_NIGHT]);
const LATER_WHEN = [
    ['Made', 'Monday, Dec 21', 'at night, once Dec 14 – Dec 20’s alerts were in'],
    ['For', 'Dec 28 – Jan 3', 'Monday to Sunday, the week that starts the following Monday'],
    ['Scored', 'Monday, Jan 4', 'at night, once that week is over'],
];

//
// the model's first run, on Saturday, Dec 19, 2026: a history of one night,
// which learned from the alerts through Sunday, Dec 13, the week of Dec 7, and
// predicts the week of Dec 21, as Monday, Dec 14's would have
//
const SATURDAY = { ...NIGHT, day: '2026-12-19', week: '2026-12-07', attempt: '20261219_linear-flood-alerts' };
const SATURDAY_WHEN = [['Made', 'Saturday, Dec 19', 'at night, once Dec 7 – Dec 13’s alerts were in'], WHEN[1], WHEN[2]];

//
// the 12 states predicted above their usual, the most over it first, as the
// counts print: WA by 5.5 to NV by 0.1, NC and WV both by 0.4, by name
//
const ABOVE = ['WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'NC', 'WV', 'ID', 'NV'];

//
// every state, the most over its usual first: the 12 above it, the 4 at it,
// then 3 under it by 0.1, 11 by 0.2, 6 by 0.3, 6 by 0.4, 2 by 0.5, 1 by 0.6 and
// 3 by 0.7, states alike by name
//
const MOST_OVER = ABOVE.concat(
    ['CO', 'DE', 'SD', 'WY'],
    ['AZ', 'MN', 'ND'],
    ['KS', 'MD', 'MA', 'MI', 'MT', 'NE', 'NH', 'NJ', 'NM', 'SC', 'VT'],
    ['CT', 'ME', 'RI', 'UT', 'VA', 'WI'],
    ['IL', 'IN', 'IA', 'MO', 'NY', 'OH'],
    ['AR', 'OK'],
    ['LA'],
    ['FL', 'PA', 'TX'],
);

//
// every state, the most alerts predicted first, WA's 19.9 to ND's 0.1, states
// predicted alike as they print by name: Pennsylvania before West Virginia at
// 4.8, Maryland, Nevada, Oklahoma and Vermont at 1.5, and so on
//
const MOST_PREDICTED = [
    'WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'TX', 'PA', 'WV', 'OH', 'NC', 'NY', 'LA', 'IL',
    'AR', 'MO', 'IN', 'ID', 'VA', 'ME', 'SC', 'NJ', 'MA', 'MI', 'FL', 'CT', 'MD', 'NV', 'OK', 'VT',
    'NH', 'IA', 'MT', 'AZ', 'WI', 'DE', 'UT', 'KS', 'NM', 'CO', 'RI', 'WY', 'MN', 'NE', 'SD', 'ND',
];

//
// every state by its name, Alabama to Wyoming: Arizona before Arkansas, and
// Iowa after Indiana, where their letters would have them the other way
//
const BY_NAME = [
    'AL', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA',
    'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND',
    'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
];

//
// the 12 above their usual by name, as Show's "Above usual" and Sort's State
// leave them
//
const ABOVE_BY_NAME = ['AL', 'CA', 'GA', 'ID', 'KY', 'MS', 'NV', 'NC', 'OR', 'TN', 'WA', 'WV'];

//
// the state card's line under its title and its key, without NOAA's risk and
// with it
//
const SUB = 'The alerts it expects in each of the 48 contiguous states, beside the usual for that week of the year and last week’s count.';
const SUB_RISKS = 'The alerts it expects in each of the 48 contiguous states, beside the usual for that week of the year, last week’s count and NOAA’s risk.';
const KEY = 'Usual: the average for this week of the year. Last week: Dec 7 – Dec 13’s count, the newest in when it was made.';
const KEY_RISKS = `${KEY} NOAA’s risk: the strongest area its outlook marks on any part of the state.`;

//
// NOAA's risks as the table words them, weakest first: NOAA's own words, the
// first a capital
//
const RISK_WORDS = ['None', 'Heavy precipitation', 'Flooding possible', 'Flooding likely', 'Flooding occurring or imminent'];

//
// the table's heads, as each says itself to a screen reader, and as each is
// marked, without NOAA's risk
//
const HEADS = ['State', 'Name', 'Usual', 'Predicted', 'Last week', 'Over or under usual'];
const HEAD_CLASSES = [
    'model-alerts-state',
    'model-alerts-name',
    'model-alerts-num',
    'model-alerts-num',
    'model-alerts-num',
    'model-alerts-vs',
];

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

//
// what the session and the api answer: whether a reader is signed in, and the
// newest prediction
//
function answer({ reader = true, picks = statePicksOf() } = {}) {
    signedIn.mockResolvedValue(reader);
    loadStatePicks.mockResolvedValue(picks);
}

//
// the two cards as the page draws them, handed its history and its newest
// night, or what a case hands them, undefined and null included
//
function cards(props) {
    return (
        <MemoryRouter>
            <StatePicks name={NAME} {...props} />
        </MemoryRouter>
    );
}

async function open(props = PAGE) {
    let view;

    await act(async () => {
        view = render(cards(props));
    });

    return view;
}

//
// the When card's rows, each as its name, its day or week, and the line after
// it
//
function whenRows() {
    return [...document.querySelectorAll('.model-picks-when-row')]
        .map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// the table's heads and rows, each as its cells' text, and the states they
// are of
//
function headsShown() {
    return [...document.querySelectorAll('.model-alerts-scroll thead th')];
}

function rowsShown() {
    return [...document.querySelectorAll('.model-alerts-scroll tbody tr')]
        .map((row) => [...row.children].map((cell) => cell.textContent));
}

function statesShown() {
    return rowsShown().map((row) => row[0]);
}

function rowOf(state) {
    return rowsShown().find((row) => row[0] === state);
}

//
// how many of the rows shown give each of NOAA's risks, weakest first, and a
// dash, NOAA's risk being each row's seventh cell
//
function risksCounted() {
    const risks = rowsShown().map((row) => row[6]);

    return RISK_WORDS.concat(['–']).map((risk) => risks.filter((each) => each === risk).length);
}

//
// what each state's weeks was handed, as its probe records it: how many rows,
// of how many weeks, and whether the page shows NOAA's outlook
//
function weeksHanded() {
    const probe = screen.getByTestId('state-weeks');

    return ['rows', 'weeks', 'noaa'].map((key) => probe.getAttribute(`data-${key}`));
}

function buttonsOf(picker) {
    return within(screen.getByRole('group', { name: picker })).getAllByRole('button');
}

async function choose(picker, label) {
    await userEvent.click(within(screen.getByRole('group', { name: picker })).getByRole('button', { name: label }));
}

//
// the newest prediction with every state but those named predicted no more
// than its usual
//
function onlyAbove(states, picks = statePicksOf()) {
    return picks.map((row) => (states.includes(row.state) ? row : { ...row, predicted: Math.min(row.predicted, row.usual) }));
}

beforeEach(() => {
    signedIn.mockReset();
    loadStatePicks.mockReset();
});

describe('the When card', () => {
    it('says the night it was made, the week it is for and the Monday night it is scored on', () => {
        render(<StatesWhen week='2026-12-21' made='2026-12-14' />);

        expect(document.querySelector('.model-stat.model-picks-when .model-stat-label')).toHaveTextContent('When');
        expect(whenRows()).toEqual(WHEN);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
    });

    it('names a night that was no Monday by its own weekday, as the first run\'s, a Saturday, and the week it learned through as any night\'s', () => {
        render(<StatesWhen week='2026-12-21' made='2026-12-19' />);

        expect(whenRows()).toEqual(SATURDAY_WHEN);
    });

    it('names a week that runs into the new year, and the Monday night after it', () => {
        render(<StatesWhen week='2026-12-28' made='2026-12-21' />);

        expect(whenRows()).toEqual(LATER_WHEN);
    });

    it('stands a bar in each day\'s place while the week is on its way, hidden from a screen reader', () => {
        render(<StatesWhen week={undefined} />);

        expect(whenRows()).toEqual([['Made', ''], ['For', ''], ['Scored', '']]);
        expect(document.querySelectorAll('.model-picks-when-day .graph-pending-bar')).toHaveLength(3);
        expect(document.querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
    });

    it('stands bars in while it is handed nothing at all', () => {
        render(<StatesWhen />);

        expect(document.querySelectorAll('.model-picks-when-day .graph-pending-bar')).toHaveLength(3);
    });

    it('stands a bar in place of the night it was made while that is on its way, beside the week\'s two days, hidden from a screen reader till it is in', () => {
        render(<StatesWhen week='2026-12-21' />);

        expect(whenRows()).toEqual([['Made', '', WHEN[0][2]], WHEN[1], WHEN[2]]);
        expect(document.querySelectorAll('.model-picks-when .graph-pending-bar')).toHaveLength(1);
        expect(document.querySelector('.model-picks-when-row .model-picks-when-day .graph-pending-bar')).not.toBeNull();
        expect(document.querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
    });

    it.each([
        ['null', null],
        ['empty', ''],
    ])('gives each row a dash and no line after it where there is no week to come (%s), and is read as any other card', (what, week) => {
        render(<StatesWhen week={week} made='2026-12-14' />);

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.querySelector('.model-picks-when-time')).toBeNull();
        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
        expect(document.querySelector('.model-picks-when .model-stat-label')).toHaveTextContent('When');
    });

    it('gives a dash in place of a night it is handed none of, and the week\'s days beside it', () => {
        render(<StatesWhen week='2026-12-21' made={null} />);

        expect(whenRows()).toEqual([['Made', '–', WHEN[0][2]], WHEN[1], WHEN[2]]);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });
});

describe('the week the When card says (#370)', () => {
    it('is the week the history\'s newest night predicts, two weeks after the week it learned through, for a reader signed out', async () => {
        answer({ reader: false });
        await open();

        expect([NIGHT.day, NIGHT.week]).toEqual(['2026-12-14', '2026-12-07']);
        expect(whenRows()).toEqual(WHEN);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });

    it('is the first run\'s, made on a Saturday, for the week from the Monday after, for a reader signed out', async () => {
        answer({ reader: false });
        await open({ night: SATURDAY, history: [SATURDAY] });

        expect(whenRows()).toEqual(SATURDAY_WHEN);
    });

    it('is the first run\'s for a signed-in reader too, whose prediction is for the same week, made the night the history says', async () => {
        answer();
        await open({ night: SATURDAY, history: [SATURDAY] });

        expect(whenRows()).toEqual(SATURDAY_WHEN);
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
    });

    it('is a signed-in reader\'s prediction\'s own once it is in, the week the table beside it is of, over the one the newest night predicts', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open({ night: LATER_NIGHT, history: LATER });

        expect(whenRows()).toEqual(LATER_WHEN);

        await act(async () => later.resolve(statePicksOf()));

        expect(whenRows()).toEqual(WHEN);
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
    });

    it('is the prediction\'s while the history is on its way, a bar standing for the night it was made until the history is in', async () => {
        answer();

        const view = await open({ night: undefined, history: undefined });

        expect(whenRows()).toEqual([['Made', '', WHEN[0][2]], WHEN[1], WHEN[2]]);
        expect(document.querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();

        await act(async () => {
            view.rerender(cards({ night: NIGHT, history: HISTORY }));
        });

        expect(whenRows()).toEqual(WHEN);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });

    it('is the prediction\'s, made the Monday night before it, where the history could not be had', async () => {
        answer();
        await open({ night: null, history: null });

        expect(whenRows()).toEqual(WHEN);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });

    it('is made the night its live version went live where the history could not be had: the first run\'s Friday, not the Monday before', async () => {
        answer();
        await open({ night: null, history: null, since: '2026-12-18' });

        expect(whenRows()).toEqual([['Made', 'Friday, Dec 18', 'at night, once Dec 7 – Dec 13’s alerts were in'], WHEN[1], WHEN[2]]);
    });

    it('is made the Monday night before it where its live version went live before that Monday, or once the week had started', async () => {
        answer();
        const view = await open({ night: null, history: null, since: '2026-11-30' });

        expect(whenRows()).toEqual(WHEN);

        await act(async () => {
            view.rerender(cards({ night: null, history: null, since: '2026-12-28' }));
        });

        expect(whenRows()).toEqual(WHEN);
    });

    it.each([
        ['signed out', { reader: false }],
        ['the api no longer takes the session', { picks: PICKS_SIGNED_OUT }],
        ['none published yet', { picks: NO_PICKS }],
        ['a file with no rows', { picks: [] }],
        ['the prediction could not be read', { picks: PICKS_FAILED }],
    ])('is the one the newest night predicts where there is no prediction to show (%s)', async (what, said) => {
        answer(said);
        await open({ night: LATER_NIGHT, history: LATER });

        expect(whenRows()).toEqual(LATER_WHEN);
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('gives a dash in each day\'s place, beside the ways to sign in, where the page has no night to hand it', async () => {
        answer({ reader: false });
        await open({ night: null, history: [] });

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
        expect(screen.getByRole('region', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
    });

    it('gives a dash in each day\'s place beside a prediction that could not be read either', async () => {
        answer({ picks: PICKS_FAILED });
        await open({ night: null, history: null });

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.getElementById('model-states').lastChild)
            .toHaveTextContent('The predictions could not be read. Try again in a few minutes.');
    });

    it('gives a dash in each day\'s place for a night that names no week', async () => {
        answer({ reader: false });
        await open({ night: { ...NIGHT, week: null }, history: HISTORY });

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });
});

describe('signed in, format 14’s predictions, which give no state NOAA’s risk', () => {
    it('asks for the newest prediction once, by the model\'s name alone, whatever is picked after', async () => {
        answer();
        await open();

        await choose('Sort', 'State');
        await choose('Show', 'Above usual');

        expect(loadStatePicks).toHaveBeenCalledTimes(1);
        expect(loadStatePicks.mock.calls[0]).toEqual([NAME]);
    });

    it('sets the When card beside the table\'s card, in the box a link lands on, which stands the two side by side from 1000px', async () => {
        answer();
        await open();

        const box = document.getElementById('model-states');

        expect(box.className).toBe('model-picks-summary');
        expect([...box.children].map((card) => card.className)).toEqual(['model-stat model-picks-when', 'model-card model-alerts-card']);
        expect(whenRows()).toEqual(WHEN);
    });

    it('titles the card with the week it is for, and says what is beside each state and how many of the 48 are predicted above their usual, naming no NOAA', async () => {
        answer();
        await open();

        const card = screen.getByRole('region', { name: 'Each state, Dec 21 – Dec 27' });

        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent('Each state, Dec 21 – Dec 27');
        expect(card.querySelector('.model-card-sub').textContent).toBe(`${SUB} 12 of 48 states are predicted above their usual.`);
        expect(card.textContent).not.toMatch(/NOAA/);
    });

    it('offers three sorts and two shows, opening on the most over usual, of all 48', async () => {
        answer();
        await open();

        expect(buttonsOf('Sort').map((button) => button.textContent)).toEqual(['Most over usual', 'Most predicted', 'State']);
        expect(buttonsOf('Sort').map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
        expect(buttonsOf('Show').map((button) => button.textContent)).toEqual(['All 48', 'Above usual']);
        expect(buttonsOf('Show').map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
        expect(buttonsOf('Sort')[0]).toHaveClass('model-score');
        expect(screen.getByRole('group', { name: 'Sort' }).closest('.model-scores')).not.toBeNull();
    });

    it('heads six columns, State, the name, Usual, Predicted, Last week and how far over, and none for NOAA’s risk', async () => {
        answer();
        await open();

        const heads = headsShown();

        expect(heads.map((head) => head.textContent)).toEqual(HEADS);
        expect(heads.map((head) => head.className)).toEqual(HEAD_CLASSES);
        expect(heads[1].firstChild).toHaveClass('visually-hidden');
        expect(heads[5].firstChild).toHaveClass('visually-hidden');
        expect(screen.getAllByRole('columnheader')).toHaveLength(6);
        expect(screen.queryByRole('columnheader', { name: 'NOAA’s risk' })).toBeNull();
        expect(document.querySelector('.model-alerts-risk')).toBeNull();
    });

    it('draws a row for each of the 48 states, the most over its usual first, states alike by name, each count to one place and last week\'s whole', async () => {
        answer();
        await open();

        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toHaveClass('model-zips-table');
        expect(rowsShown()).toHaveLength(48);
        expect(statesShown()).toEqual(MOST_OVER);
        expect(rowsShown().slice(0, 3)).toEqual([
            ['WA', 'Washington', '14.4', '19.9', '29', '▲ 5.5 over usual'],
            ['CA', 'California', '12.6', '17.5', '24', '▲ 4.9 over usual'],
            ['OR', 'Oregon', '10.3', '14.4', '21', '▲ 4.1 over usual'],
        ]);
    });

    it('marks each cell for its column, the state and predicted count to be bold', async () => {
        answer();
        await open();

        const cells = [...document.querySelector('.model-alerts-scroll tbody tr').children];

        expect(cells.map((cell) => cell.className)).toEqual([
            'model-alerts-state',
            'model-alerts-name',
            'model-alerts-num',
            'model-alerts-num model-alerts-predicted',
            'model-alerts-num',
            'model-alerts-vs',
        ]);
    });

    it('tints the 12 rows predicted above their usual, and no other', async () => {
        answer();
        await open();

        const tinted = [...document.querySelectorAll('tr.model-alerts-above')].map((row) => row.firstChild.textContent);

        expect(tinted).toEqual(ABOVE);
        expect(document.querySelectorAll('tbody tr:not(.model-alerts-above)')).toHaveLength(36);
        expect(document.querySelector('tbody tr:not(.model-alerts-above)')).not.toHaveAttribute('class');
    });

    it('prints the real file\'s AL as 6.5, 7.3 and 17, and says how far over or under its usual each state is as the two print', async () => {
        answer();
        await open();

        expect(rowOf('AL')).toEqual(['AL', 'Alabama', '6.5', '7.3', '17', '▲ 0.8 over usual']);
        expect(rowOf('NV')).toEqual(['NV', 'Nevada', '1.4', '1.5', '2', '▲ 0.1 over usual']);
        expect(rowOf('CO')).toEqual(['CO', 'Colorado', '0.4', '0.4', '0', 'same']);
        expect(rowOf('AZ')).toEqual(['AZ', 'Arizona', '0.9', '0.8', '0', '0.1 under']);
        expect(rowOf('ME')).toEqual(['ME', 'Maine', '2.8', '2.5', '3', '0.3 under']);
        expect(rowOf('TX')).toEqual(['TX', 'Texas', '6.1', '5.4', '12', '0.7 under']);
        expect(rowOf('ND')).toEqual(['ND', 'North Dakota', '0.2', '0.1', '0', '0.1 under']);
    });

    it('sorts by the most predicted, then by the state\'s name, and back', async () => {
        answer();
        await open();

        await choose('Sort', 'Most predicted');

        expect(statesShown()).toEqual(MOST_PREDICTED);
        expect(buttonsOf('Sort').map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);

        await choose('Sort', 'State');

        expect(statesShown()).toEqual(BY_NAME);
        expect(rowsShown()[0]).toEqual(['AL', 'Alabama', '6.5', '7.3', '17', '▲ 0.8 over usual']);

        await choose('Sort', 'Most over usual');

        expect(statesShown()).toEqual(MOST_OVER);
    });

    it('shows only the 12 states above their usual, still in the order picked, and all 48 again', async () => {
        answer();
        await open();

        await choose('Show', 'Above usual');

        expect(statesShown()).toEqual(ABOVE);
        expect(document.querySelectorAll('tbody tr.model-alerts-above')).toHaveLength(12);
        expect(buttonsOf('Show').map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);

        await choose('Sort', 'State');

        expect(statesShown()).toEqual(ABOVE_BY_NAME);

        await choose('Show', 'All 48');

        expect(statesShown()).toEqual(BY_NAME);
    });

    it('on a phone, sorts and shows from two menus the same way', async () => {
        answer();
        await open();

        const sort = screen.getByRole('combobox', { name: 'Sort' });
        const show = screen.getByRole('combobox', { name: 'Show' });

        expect(within(sort).getAllByRole('option').map((option) => option.textContent)).toEqual(['Most over usual', 'Most predicted', 'State']);
        expect(within(show).getAllByRole('option').map((option) => option.textContent)).toEqual(['All 48', 'Above usual']);
        expect(sort).toHaveValue('over');

        await userEvent.selectOptions(sort, 'predicted');

        expect(statesShown()).toEqual(MOST_PREDICTED);

        await userEvent.selectOptions(show, 'above');

        expect(show).toHaveValue('above');
        expect(statesShown()).toHaveLength(12);

        await userEvent.selectOptions(sort, 'state');

        expect(statesShown()).toEqual(ABOVE_BY_NAME);
    });

    it('keys the tint under the table, and says what usual and last week are, and nothing of NOAA’s risk', async () => {
        answer();
        await open();

        const key = document.querySelector('.model-alerts-card .model-zips-key');

        expect(key.querySelector('.model-zips-key-item')).toHaveTextContent('Predicted above usual');
        expect(key.querySelector('.model-zips-swatch.model-zips-swatch-above')).toHaveAttribute('aria-hidden', 'true');
        expect(key.querySelector('.model-alerts-key-note').textContent).toBe(KEY);
        expect(document.querySelector('.model-alerts-scroll').compareDocumentPosition(key) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('signed in, where the page shows NOAA’s outlook and it gives risks', () => {
    beforeEach(() => {
        answer({ picks: statePicksOf({ noaa: true }) });
    });

    it('leaves the box as it is without NOAA’s risk, the When card over the state card at every width', async () => {
        await open(PAGE_NOAA);

        expect(document.getElementById('model-states').className).toBe('model-picks-summary');
        expect(whenRows()).toEqual(WHEN);
    });

    it('says NOAA’s risk is beside each state, in the line under the title', async () => {
        await open(PAGE_NOAA);

        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent)
            .toBe(`${SUB_RISKS} 12 of 48 states are predicted above their usual.`);
    });

    it('heads a seventh column, NOAA’s risk, and marks each row\'s cell for it', async () => {
        await open(PAGE_NOAA);

        const heads = headsShown();

        expect(heads.map((head) => head.textContent)).toEqual(HEADS.concat(['NOAA’s risk']));
        expect(heads.map((head) => head.className)).toEqual(HEAD_CLASSES.concat(['model-alerts-risk']));
        expect(screen.getByRole('columnheader', { name: 'NOAA’s risk' })).toBeInTheDocument();
        expect([...document.querySelector('.model-alerts-scroll tbody tr').children].map((cell) => cell.className).pop()).toBe('model-alerts-risk');
        expect(rowsShown().slice(0, 3)).toEqual([
            ['WA', 'Washington', '14.4', '19.9', '29', '▲ 5.5 over usual', 'Flooding possible'],
            ['CA', 'California', '12.6', '17.5', '24', '▲ 4.9 over usual', 'Flooding possible'],
            ['OR', 'Oregon', '10.3', '14.4', '21', '▲ 4.1 over usual', 'Flooding likely'],
        ]);
    });

    it('gives NOAA’s risk in NOAA’s words, and a dash where NOAA gave none', async () => {
        await open(PAGE_NOAA);

        expect(rowOf('OR')[6]).toBe('Flooding likely');
        expect(rowOf('WA')[6]).toBe('Flooding possible');
        expect(rowOf('AL')[6]).toBe('Heavy precipitation');
        expect(rowOf('FL')[6]).toBe('None');
        expect(rowOf('MT')[6]).toBe('–');
        expect(rowOf('ND')).toEqual(['ND', 'North Dakota', '0.2', '0.1', '0', '0.1 under', '–']);
        expect(risksCounted()).toEqual([36, 7, 2, 1, 0, 2]);
    });

    it('says what NOAA’s risk is in the key, after usual and last week', async () => {
        await open(PAGE_NOAA);

        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY_RISKS);
    });

    it('keeps its column and its words whichever states Show leaves', async () => {
        answer({ picks: onlyAbove(['WA'], statePicksOf({ noaa: true })) });
        await open(PAGE_NOAA);

        await choose('Show', 'Above usual');

        expect(rowsShown()).toEqual([['WA', 'Washington', '14.4', '19.9', '29', '▲ 5.5 over usual', 'Flooding possible']]);
        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent)
            .toBe(`${SUB_RISKS} 1 of 48 states is predicted above its usual.`);
    });

    it('keeps its words in the key where Above usual leaves no state to show', async () => {
        answer({ picks: onlyAbove([], statePicksOf({ noaa: true })) });
        await open(PAGE_NOAA);

        await choose('Show', 'Above usual');

        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('No state is predicted above its usual.');
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY_RISKS);
    });
});

describe('signed in, where the predictions give NOAA’s risk but the page doesn’t show NOAA’s outlook, as until the summary’s NOAA loss is a number', () => {
    it.each([
        ['format 15’s one week', statePicksOf({ noaa: true })],
        ['format 15’s 6 weeks', WEEKS_NOAA],
    ])('has no column for NOAA’s risk, and names no NOAA in its line or its key (%s)', async (what, picks) => {
        answer({ picks: picks });
        await open();

        const card = screen.getByRole('region', { name: 'Each state, Dec 21 – Dec 27' });

        expect(newestOf(picks).filter((row) => row.noaa_risk !== null)).toHaveLength(46);
        expect(headsShown().map((head) => head.textContent)).toEqual(HEADS);
        expect(document.querySelector('.model-alerts-risk')).toBeNull();
        expect(rowOf('OR')).toEqual(['OR', 'Oregon', '10.3', '14.4', '21', '▲ 4.1 over usual']);
        expect(card.querySelector('.model-card-sub').textContent).toBe(`${SUB} 12 of 48 states are predicted above their usual.`);
        expect(card.querySelector('.model-alerts-key-note').textContent).toBe(KEY);
        expect(card.textContent).not.toMatch(/NOAA/);
    });

    it('draws NOAA’s risk once the page shows NOAA’s outlook', async () => {
        answer({ picks: statePicksOf({ noaa: true }) });

        const view = await open();

        expect(document.querySelector('.model-alerts-risk')).toBeNull();

        await act(async () => {
            view.rerender(cards(PAGE_NOAA));
        });

        expect(headsShown().map((head) => head.textContent)).toEqual(HEADS.concat(['NOAA’s risk']));
        expect(rowOf('OR')[6]).toBe('Flooding likely');
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY_RISKS);
        expect(loadStatePicks).toHaveBeenCalledTimes(1);
    });
});

describe('signed in, format 15’s predictions, the newest weeks of them', () => {
    it('draws the newest week’s 48 states alone, for the week of Dec 21 – Dec 27, just as format 14’s file of that week draws them', async () => {
        answer();

        const one = await open();
        const drawn = rowsShown();

        one.unmount();
        answer({ picks: WEEKS });
        await open();

        expect(WEEKS).toHaveLength(288);
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
        expect(rowsShown()).toHaveLength(48);
        expect(rowsShown()).toEqual(drawn);
        expect(statesShown()).toEqual(MOST_OVER);
        expect(rowOf('AL')).toEqual(['AL', 'Alabama', '6.5', '7.3', '17', '▲ 0.8 over usual']);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(12);
    });

    it('counts and keys the newest week’s 48 states, not every week’s', async () => {
        answer({ picks: WEEKS });
        await open();

        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent).toBe(`${SUB} 12 of 48 states are predicted above their usual.`);
        expect(buttonsOf('Show').map((button) => button.textContent)).toEqual(['All 48', 'Above usual']);
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY);
    });

    it('says the newest week in the When card once the predictions are in, over the one the newest night predicts', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open({ night: LATER_NIGHT, history: LATER });

        expect(whenRows()).toEqual(LATER_WHEN);

        await act(async () => later.resolve(WEEKS));

        expect(whenRows()).toEqual(WHEN);
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
    });

    it('says the newest week in the When card, made the night the history says', async () => {
        answer({ picks: WEEKS });
        await open();

        expect(whenRows()).toEqual(WHEN);
    });

    it('sorts and shows the newest week’s states as it does format 14’s', async () => {
        answer({ picks: WEEKS });
        await open();

        await choose('Sort', 'Most predicted');

        expect(statesShown()).toEqual(MOST_PREDICTED);

        await choose('Show', 'Above usual');

        expect(statesShown()).toEqual(MOST_PREDICTED.filter((state) => ABOVE.includes(state)));

        await choose('Sort', 'State');

        expect(statesShown()).toEqual(ABOVE_BY_NAME);

        await choose('Show', 'All 48');

        expect(statesShown()).toEqual(BY_NAME);

        await choose('Sort', 'Most over usual');

        expect(statesShown()).toEqual(MOST_OVER);
    });

    it('gives the newest week’s NOAA’s risk where the page shows NOAA’s outlook', async () => {
        answer({ picks: WEEKS_NOAA });
        await open(PAGE_NOAA);

        expect(rowsShown()).toHaveLength(48);
        expect(rowOf('AL')).toEqual(['AL', 'Alabama', '6.5', '7.3', '17', '▲ 0.8 over usual', 'Heavy precipitation']);
        expect(rowOf('OR')[6]).toBe('Flooding likely');
        expect(risksCounted()).toEqual([36, 7, 2, 1, 0, 2]);
        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent)
            .toBe(`${SUB_RISKS} 12 of 48 states are predicted above their usual.`);
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY_RISKS);
        expect(whenRows()).toEqual(WHEN);
    });
});

describe('each state’s weeks, under the two cards', () => {
    it('is handed every week of a signed-in reader’s predictions, the 288 rows of format 15’s 6, after the box a link lands on', async () => {
        answer({ picks: WEEKS });
        await open();

        expect(weeksHanded()).toEqual(['288', '6', 'false']);
        expect(document.getElementById('model-states').nextSibling).toBe(screen.getByTestId('state-weeks'));
        expect(rowsShown()).toHaveLength(48);
    });

    it('is told the page shows NOAA’s outlook where it does', async () => {
        answer({ picks: WEEKS_NOAA });
        await open(PAGE_NOAA);

        expect(weeksHanded()).toEqual(['288', '6', 'true']);
    });

    it('is handed format 14’s one week as it is', async () => {
        answer();
        await open();

        expect(weeksHanded()).toEqual(['48', '1', 'false']);
    });

    it('waits for a signed-in reader’s predictions to be in', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open();

        expect(screen.queryByTestId('state-weeks')).toBeNull();

        await act(async () => later.resolve(WEEKS));

        expect(weeksHanded()).toEqual(['288', '6', 'false']);
    });

    it.each([
        ['signed out', { reader: false }],
        ['the api no longer takes the session', { picks: PICKS_SIGNED_OUT }],
        ['none published yet', { picks: NO_PICKS }],
        ['a file with no rows', { picks: [] }],
        ['the predictions could not be read', { picks: PICKS_FAILED }],
    ])('is not drawn where there are no predictions to show (%s)', async (what, said) => {
        answer(said);
        await open();

        expect(screen.queryByTestId('state-weeks')).toBeNull();
        expect(document.getElementById('model-states').nextSibling).toBeNull();
    });
});

describe('how many states are above their usual', () => {
    it('says one state is, in the singular', async () => {
        answer({ picks: onlyAbove(['WA']) });
        await open();

        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent)
            .toBe(`${SUB} 1 of 48 states is predicted above its usual.`);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(1);
    });

    it('says no state is, and says so in the table\'s place where only those are shown', async () => {
        answer({ picks: onlyAbove([]) });
        await open();

        expect(document.querySelector('.model-alerts-card .model-card-sub').textContent)
            .toBe(`${SUB} No state is predicted above its usual.`);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(0);

        await choose('Show', 'Above usual');

        expect(screen.getByRole('status')).toHaveTextContent('No state is predicted above its usual.');
        expect(screen.queryByRole('table')).toBeNull();
        expect(document.querySelector('.model-alerts-card .model-zips-key')).not.toBeNull();

        await choose('Show', 'All 48');

        expect(rowsShown()).toHaveLength(48);
    });

    it('counts the states the file has: AL and CA above their usual of the first 5 by their letters', () => {
        const rows = statePicksOf().slice(0, 5);

        render(<StatesCard name={NAME} rows={rows} />);

        expect(rows.map((row) => row.state)).toEqual(['AL', 'AR', 'AZ', 'CA', 'CO']);
        expect(document.querySelector('.model-card-sub')).toHaveTextContent('2 of 5 states are predicted above their usual.');
        expect(buttonsOf('Show')[0]).toHaveTextContent(/^All 5$/);
    });
});

describe('a row the file gives less of, or more', () => {
    //
    // the first state's row, AL's, for the cases to change
    //
    const [first] = statePicksOf();

    it('prints last week\'s count whole where it is a whole number, as the trainer\'s 17.0 is read, and to one place where it isn\'t', () => {
        render(
            <StatesCard
                name={NAME}
                rows={[
                    { ...first, state: 'AL', last_week: 17 },
                    { ...first, state: 'CA', last_week: 1204 },
                    { ...first, state: 'CO', last_week: 0 },
                    { ...first, state: 'OR', last_week: 17.5 },
                    { ...first, state: 'TX', last_week: 2.46 },
                    { ...first, state: 'WA', last_week: null },
                ]}
            />,
        );

        expect(['AL', 'CA', 'CO', 'OR', 'TX', 'WA'].map((state) => rowOf(state)[4])).toEqual(['17', '1,204', '0', '17.5', '2.5', '–']);
    });

    it('gives a dash for a count it doesn\'t give, or a risk that isn\'t one of NOAA’s, as the old levels aren\'t, and keeps the row untinted', () => {
        render(
            <StatesCard
                name={NAME}
                noaa
                rows={[
                    { ...first, state: 'AL', usual: null, last_week: null, noaa_risk: 'moderate' },
                    { ...first, state: 'TX', usual: 1204.5, predicted: 1210.2, last_week: 1187, noaa_risk: 'flooding likely' },
                ]}
            />,
        );

        expect(rowsShown()).toEqual([
            ['TX', 'Texas', '1,204.5', '1,210.2', '1,187', '▲ 5.7 over usual', 'Flooding likely'],
            ['AL', 'Alabama', '–', '7.3', '–', '–', '–'],
        ]);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(1);
    });

    it('gives each of NOAA’s five risks in NOAA’s words, the first a capital', () => {
        const risks = ['none', 'heavy precipitation', 'flooding possible', 'flooding likely', 'flooding occurring or imminent'];

        render(<StatesCard name={NAME} noaa rows={['AL', 'AZ', 'CA', 'CO', 'CT'].map((state, at) => ({ ...first, state: state, noaa_risk: risks[at] }))} />);

        expect(rowsShown().map((row) => [row[0], row[6]])).toEqual([
            ['AL', 'None'],
            ['AZ', 'Heavy precipitation'],
            ['CA', 'Flooding possible'],
            ['CO', 'Flooding likely'],
            ['CT', 'Flooding occurring or imminent'],
        ]);
        expect(rowsShown().map((row) => row[6])).toEqual(RISK_WORDS);
    });

    it('has no column for NOAA’s risk, nor its words, where no state\'s risk is one of NOAA’s, though the page shows NOAA’s outlook', () => {
        render(
            <StatesCard
                name={NAME}
                noaa
                rows={[
                    { ...first, state: 'AL', noaa_risk: 'slight' },
                    { ...first, state: 'TX', noaa_risk: null },
                ]}
            />,
        );

        expect(headsShown().map((head) => head.textContent)).toEqual(HEADS);
        expect(rowsShown()[0]).toHaveLength(6);
        expect(document.querySelector('.model-card-sub').textContent).toBe(
            'The alerts it expects in each of the 48 contiguous states, beside the usual for that week of the year and last week’s count. 2 of 2 states are predicted above their usual.',
        );
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY);
    });

    it('has no column for NOAA’s risk in a week NOAA issued no outlook for, as format 15 gives Nov 30’s', () => {
        const rows = statePicksOf({ noaa: true, weeks: 4 }).filter((row) => row.week === '2026-11-30');

        render(<StatesCard name={NAME} noaa rows={rows} />);

        expect(rows).toHaveLength(48);
        expect(rows.every((row) => row.noaa === null && row.noaa_risk === null)).toBe(true);
        expect(screen.getByRole('table', { name: 'Each state, Nov 30 – Dec 6' })).toBeInTheDocument();
        expect(headsShown().map((head) => head.textContent)).toEqual(HEADS);
        expect(document.querySelector('.model-alerts-card').textContent).not.toMatch(/NOAA/);
    });

    it('has no column for NOAA’s risk where the page doesn\'t show NOAA’s outlook, though every state but two has one', () => {
        const rows = statePicksOf({ noaa: true });

        render(<StatesCard name={NAME} rows={rows} />);

        expect(rows.filter((row) => row.noaa_risk !== null)).toHaveLength(46);
        expect(headsShown().map((head) => head.textContent)).toEqual(HEADS);
        expect(rowsShown().every((row) => row.length === 6)).toBe(true);
        expect(document.querySelector('.model-card-sub').textContent).toBe(`${SUB} 12 of 48 states are predicted above their usual.`);
        expect(document.querySelector('.model-alerts-key-note').textContent).toBe(KEY);
    });
});

describe('signed out', () => {
    it('shows the When card beside the ways to sign in and up, and asks for nothing', async () => {
        answer({ reader: false });
        await open();

        const message = screen.getByRole('region', { name: 'Sign in to see the predictions' });

        expect(message).toHaveClass('model-card', 'model-picks-message');
        expect(message).toHaveTextContent('Predictions by state are for signed-in readers. Sign in or Sign up.');
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(loadStatePicks).not.toHaveBeenCalled();
        expect(screen.queryByRole('table')).toBeNull();
        expect(whenRows()).toEqual(WHEN);
        expect(document.getElementById('model-states').lastChild).toBe(message);
        expect(document.getElementById('model-states').className).toBe('model-picks-summary');
    });

    it('is the view of a session the api no longer takes', async () => {
        answer({ picks: PICKS_SIGNED_OUT });
        await open();

        expect(screen.getByRole('region', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('where there are no predictions to show', () => {
    it('says linear-flood-alerts hasn’t published any yet, while the api answers none', async () => {
        answer({ picks: NO_PICKS });
        await open();

        expect(screen.getByRole('region', { name: 'No predictions yet' }))
            .toHaveTextContent('linear-flood-alerts hasn’t published any predictions yet.');
        expect(screen.queryByRole('group', { name: 'Sort' })).toBeNull();
        expect(whenRows()).toEqual(WHEN);
    });

    it('says the same of a file with no rows', async () => {
        answer({ picks: [] });
        await open();

        expect(screen.getByRole('region', { name: 'No predictions yet' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
        expect(document.getElementById('model-states').className).toBe('model-picks-summary');
    });

    it('says a prediction that could not be read could not be', async () => {
        answer({ picks: PICKS_FAILED });
        await open();

        const line = screen.getByText('The predictions could not be read. Try again in a few minutes.');

        expect(line).toHaveClass('model-status', 'model-status-empty');
        expect(document.getElementById('model-states').lastChild).toBe(line);
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('while the predictions are on their way', () => {
    it('stands bars in for the card while the session is looked at, and says it is loading', async () => {
        signedIn.mockReturnValue(deferred().promise);
        await open();

        expect(screen.getByRole('status')).toHaveTextContent('Loading the predictions…');
        expect(document.querySelector('.model-alerts-card')).toHaveAttribute('aria-hidden', 'true');
        expect(document.querySelector('.model-alerts-card h5')).toHaveTextContent(/^Each state$/);
        expect(document.querySelectorAll('.model-alerts-card .model-picks-pending-rows .graph-pending-bar')).toHaveLength(10);
        expect(screen.queryByRole('table')).toBeNull();
        expect(whenRows()).toEqual(WHEN);
        expect(loadStatePicks).not.toHaveBeenCalled();
    });

    it('stands bars in for a signed-in reader\'s prediction, and draws the table once it is in', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open();

        expect(screen.getByRole('status')).toHaveTextContent('Loading the predictions…');
        expect(screen.queryByRole('table')).toBeNull();

        await act(async () => later.resolve(statePicksOf()));

        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
    });

    it('stands bars in for both cards while the history is on its way too', async () => {
        signedIn.mockReturnValue(deferred().promise);
        await open({ night: undefined, history: undefined });

        expect(document.querySelectorAll('.model-picks-when .graph-pending-bar')).toHaveLength(3);
        expect(document.querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
        expect(document.querySelector('.model-alerts-card')).toHaveAttribute('aria-hidden', 'true');
    });

    it('lets go of a session that lands after the cards have gone', async () => {
        const reader = deferred();

        signedIn.mockReturnValue(reader.promise);

        const view = await open();

        view.unmount();

        await act(async () => reader.resolve(true));

        expect(loadStatePicks).not.toHaveBeenCalled();
    });

    it('lets go of a prediction that lands after the cards have gone', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);

        const view = await open();

        view.unmount();

        await act(async () => later.resolve(statePicksOf()));

        expect(loadStatePicks).toHaveBeenCalledTimes(1);
    });
});

describe('a link to #model-states', () => {
    //
    // each element scrolled into sight, by its id, and how
    //
    let scrolled;

    beforeEach(() => {
        scrolled = [];
        Element.prototype.scrollIntoView = function scrollIntoView(options) {
            scrolled.push([this.id, options]);
        };
        window.history.replaceState(null, '', '/model/linear-flood-alerts#model-states');
    });

    afterEach(() => {
        delete Element.prototype.scrollIntoView;
        window.history.replaceState(null, '', '/');
    });

    it('lands on the two cards once the table has drawn, and not before', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open();

        expect(scrolled).toEqual([]);

        await act(async () => later.resolve(statePicksOf()));

        expect(scrolled).toEqual([['model-states', { block: 'start' }]]);
    });

    it('lands once, whatever is picked after', async () => {
        answer();
        await open();

        await choose('Sort', 'State');
        await choose('Show', 'Above usual');

        expect(scrolled).toEqual([['model-states', { block: 'start' }]]);
    });

    it('lands on them for a reader signed out, beside the ways to sign in', async () => {
        answer({ reader: false });
        await open();

        expect(scrolled).toEqual([['model-states', { block: 'start' }]]);
    });

    it('lands on them where the prediction could not be read', async () => {
        answer({ picks: PICKS_FAILED });
        await open();

        expect(scrolled).toEqual([['model-states', { block: 'start' }]]);
    });

    it('leaves the page where it is for a link to anywhere else on it', async () => {
        window.history.replaceState(null, '', '/model/linear-flood-alerts#model-summary');
        answer();
        await open();

        expect(scrolled).toEqual([]);
    });

    it('leaves the page where it is without one', async () => {
        window.history.replaceState(null, '', '/model/linear-flood-alerts');
        answer();
        await open();

        expect(scrolled).toEqual([]);
    });

    it('draws the cards where there is no way to scroll, as under jsdom', async () => {
        delete Element.prototype.scrollIntoView;
        answer();
        await open();

        expect(screen.getByRole('table', { name: 'Each state, Dec 21 – Dec 27' })).toBeInTheDocument();
        expect(scrolled).toEqual([]);
    });
});

describe('the table\'s helpers', () => {
    it('sort three ways, the most over usual first', () => {
        expect(STATE_SORTS.map((sort) => sort.label)).toEqual(['Most over usual', 'Most predicted', 'State']);
        expect(STATE_SORTS[0].key).toBe('over');
    });

    it('take a state as above its usual only where its predicted count prints higher', () => {
        expect(aboveUsual({ usual: 1.2, predicted: 1.6 })).toBe(true);
        expect(aboveUsual({ usual: 6.51, predicted: 7.26 })).toBe(true);
        expect(aboveUsual({ usual: 1.2, predicted: 1.2 })).toBe(false);
        expect(aboveUsual({ usual: 1.6, predicted: 1.2 })).toBe(false);
        expect(aboveUsual({ usual: 2.06, predicted: 2.08 })).toBe(false);
        expect(aboveUsual({ usual: null, predicted: 1.6 })).toBe(false);
        expect(aboveUsual({ usual: 1.2, predicted: null })).toBe(false);
        expect(aboveUsual({ usual: 1.2 })).toBe(false);
    });

    it('say how far over or under its usual a state is, the predicted count less the usual to one place, as the two print', () => {
        expect(overWords({ usual: 1.2, predicted: 1.6 })).toBe('▲ 0.4 over usual');
        expect(overWords({ usual: 6.51, predicted: 7.26 })).toBe('▲ 0.8 over usual');
        expect(overWords({ usual: 14.38, predicted: 19.92 })).toBe('▲ 5.5 over usual');
        expect(overWords({ usual: 2.83, predicted: 2.46 })).toBe('0.3 under');
        expect(overWords({ usual: 0.1, predicted: 0 })).toBe('0.1 under');
        expect(overWords({ usual: 1.2, predicted: 1.2 })).toBe('same');
        expect(overWords({ usual: 2.06, predicted: 2.08 })).toBe('same');
        expect(overWords({ usual: 0, predicted: 1234.5 })).toBe('▲ 1,234.5 over usual');
        expect(overWords({ usual: null, predicted: 1.2 })).toBe('–');
        expect(overWords({ usual: 1.2, predicted: NaN })).toBe('–');
    });

    it('sort the most over usual first, states alike by name, and one with no count to sort by last', () => {
        const rows = [
            { state: 'TX', usual: 1, predicted: 1.5 },
            { state: 'WY', usual: null, predicted: 3 },
            { state: 'AZ', usual: 1, predicted: 1.5 },
            { state: 'AK', usual: 2, predicted: null },
            { state: 'GA', usual: 1, predicted: 2 },
            { state: 'CA', usual: 2, predicted: 1 },
        ];

        expect(sortStates(rows, 'over').map((row) => row.state)).toEqual(['GA', 'AZ', 'TX', 'CA', 'AK', 'WY']);
        expect(sortStates(rows, 'predicted').map((row) => row.state)).toEqual(['WY', 'GA', 'AZ', 'TX', 'CA', 'AK']);
        expect(sortStates(rows, 'state').map((row) => row.state)).toEqual(['AK', 'AZ', 'CA', 'GA', 'TX', 'WY']);
    });

    it('take the newest week’s rows of format 15’s many, Dec 21’s 48, as format 14’s file of that week alone gives them', () => {
        const newest = newestOf(WEEKS);

        expect(newest).toHaveLength(48);
        expect(newest.every((row) => row.week === '2026-12-21')).toBe(true);
        expect(newest).toEqual(statePicksOf());
        expect(newestOf(WEEKS_NOAA)).toEqual(statePicksOf({ noaa: true }));
    });

    it('find the newest week by its Monday, whatever order the rows come in, and keep theirs', () => {
        const oldestFirst = WEEKS.slice().reverse();

        expect(oldestFirst[0].week).toBe('2026-11-16');
        expect(newestOf(oldestFirst)).toEqual(statePicksOf().reverse());
    });

    it('take every row of one week as it is', () => {
        const rows = statePicksOf();

        expect(newestOf(rows)).toEqual(rows);
        expect(newestOf(statePicksOf({ noaa: true }))).toEqual(statePicksOf({ noaa: true }));
    });

    it('pass over a row that names no week, as the worker puts last, and keep every row where none names one', () => {
        const unnamed = statePicksOf().map((row) => ({ ...row, week: null }));

        expect(newestOf(WEEKS.slice(0, 96).concat(unnamed.slice(0, 1)))).toEqual(statePicksOf());
        expect(newestOf(unnamed)).toEqual(unnamed);
        expect(newestOf([])).toEqual([]);
    });

    it('sort by name for a sort they don\'t know, and leave the rows they are handed as they were', () => {
        const rows = statePicksOf();
        const states = rows.map((row) => row.state);

        expect(sortStates(rows, 'nope').map((row) => row.state)).toEqual(BY_NAME);
        expect(sortStates(rows, 'over').map((row) => row.state)).toEqual(MOST_OVER);
        expect(rows.map((row) => row.state)).toEqual(states);
    });
});
