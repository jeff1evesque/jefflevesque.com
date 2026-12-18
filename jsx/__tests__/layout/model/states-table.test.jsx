/**
 * states-table.test.jsx: a weather model's newest prediction for each of the 48
 * contiguous states, on its page (#370): the When card, the state table for a
 * signed-in reader -- its title, its line, Sort and Show, its rows and its key
 * -- what stands in its place where there is none to show, and a link to
 * '#model-states' landing on the two cards.
 *
 * The model api is replaced at source.js, so each case says what the
 * predictions answer, and the session at account-api.js. The predictions are
 * linear-flood-alerts' newest as the worker reads them, made the night of Mon
 * Dec 14, 2026, for the week of Mon Dec 28 -- see test-support/model-fixtures.js's
 * statePicksOf -- and the page hands the When card the same night, the history's
 * newest, unless a case says otherwise: none while the history is on its way,
 * null where it has no night, or another night, which a signed-in reader's
 * prediction takes the place of once it is in.
 */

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
    overWords,
    sortStates,
} from '../../../import/layout/model/states-table.jsx';
import { NO_PICKS, PICKS_FAILED, PICKS_SIGNED_OUT, loadStatePicks } from '../../../import/layout/model/source.js';
import { signedIn } from '../../../import/general/account-api.js';
import { statePicksOf, weatherHistoryOf } from '../../../test-support/model-fixtures.js';

const NAME = 'linear-flood-alerts';

//
// the night the newest prediction was made, as the page hands it: Mon Dec 14,
// 2026, for the week of Mon Dec 28
//
const NIGHT = { day: '2026-12-14', week: '2026-12-28' };

//
// a history's newest night a week after the prediction's, Mon Dec 21, for the
// week of Mon Jan 4, 2027: one the When card says until a signed-in reader's
// prediction, of Dec 14, is in
//
const LATER = { day: '2026-12-21', week: '2027-01-04' };

//
// the When card's days for NIGHT, and for LATER
//
const NIGHT_DAYS = ['Monday, Dec 14', 'Dec 28 – Jan 3', 'Monday, Jan 4'];
const LATER_DAYS = ['Monday, Dec 21', 'Jan 4 – Jan 10', 'Monday, Jan 11'];

//
// the 12 states predicted above their usual, the most over it first, WA by 2.9
// to NV by 0.2
//
const ABOVE = ['WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'WV', 'NC', 'ID', 'NV'];

//
// every state, the most over its usual first: the 12 above it, the 4 at it,
// then 18 under it by 0.1, 10 by 0.2 and 4 by 0.3, states alike by name
//
const MOST_OVER = ABOVE.concat(
    ['CO', 'DE', 'SD', 'WY'],
    ['AZ', 'KS', 'MD', 'MA', 'MI', 'MN', 'MT', 'NE', 'NH', 'NJ', 'NM', 'ND', 'RI', 'SC', 'UT', 'VT', 'VA', 'WI'],
    ['AR', 'CT', 'IL', 'IN', 'IA', 'ME', 'MO', 'NY', 'OH', 'OK'],
    ['FL', 'LA', 'PA', 'TX'],
);

//
// every state, the most alerts predicted first, WA's 10.1 to ND's 0.0, states
// predicted alike by name: Idaho before Missouri at 1.5, and so on
//
const MOST_PREDICTED = [
    'WA', 'CA', 'OR', 'KY', 'TN', 'AL', 'GA', 'MS', 'WV', 'TX', 'NC', 'PA', 'OH', 'NY', 'LA', 'IL',
    'AR', 'ID', 'MO', 'IN', 'VA', 'ME', 'SC', 'NJ', 'MA', 'FL', 'MI', 'NV', 'CT', 'MD', 'OK', 'VT',
    'NH', 'IA', 'MT', 'WI', 'AZ', 'DE', 'UT', 'CO', 'KS', 'NM', 'RI', 'WY', 'MN', 'NE', 'SD', 'ND',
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

const SUB = 'The alerts it expects in each of the 48 contiguous states, beside the usual for that week of the year, last week’s count and NOAA’s risk.';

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
// the two cards as the page draws them, handed NIGHT, or the `night` a case
// hands them, undefined and null included
//
async function open(props = { night: NIGHT }) {
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <StatePicks name={NAME} {...props} />
            </MemoryRouter>
        );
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
// the table's rows, each as its cells' text, and the states they are of
//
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

function buttonsOf(picker) {
    return within(screen.getByRole('group', { name: picker })).getAllByRole('button');
}

async function choose(picker, label) {
    await userEvent.click(within(screen.getByRole('group', { name: picker })).getByRole('button', { name: label }));
}

beforeEach(() => {
    signedIn.mockReset();
    loadStatePicks.mockReset();
});

describe('the When card', () => {
    it('says the Monday night it was made, the week it is for and the Monday it is scored on', () => {
        render(<StatesWhen night={NIGHT} />);

        expect(document.querySelector('.model-stat.model-picks-when .model-stat-label')).toHaveTextContent('When');
        expect(whenRows()).toEqual([
            ['Made', 'Monday, Dec 14', 'at night, once Dec 7 – Dec 13’s alerts were in'],
            ['For', 'Dec 28 – Jan 3', 'Monday to Sunday, the week after next'],
            ['Scored', 'Monday, Jan 4', 'once that week is over'],
        ]);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
    });

    it('is drawn from the history\'s newest night, as the page hands it', () => {
        const newest = weatherHistoryOf().slice(-1)[0];

        render(<StatesWhen night={{ day: newest.day, week: newest.week }} />);

        expect(whenRows().map((row) => row[1])).toEqual(['Monday, Dec 14', 'Dec 28 – Jan 3', 'Monday, Jan 4']);
    });

    it('stands a bar in each day\'s place while the history is on its way, hidden from a screen reader', () => {
        render(<StatesWhen night={undefined} />);

        expect(whenRows()).toEqual([['Made', ''], ['For', ''], ['Scored', '']]);
        expect(document.querySelectorAll('.model-picks-when-day .graph-pending-bar')).toHaveLength(3);
        expect(document.querySelector('.model-picks-when')).toHaveAttribute('aria-hidden', 'true');
    });

    it('stands bars in while it is handed no night at all', () => {
        render(<StatesWhen />);

        expect(document.querySelectorAll('.model-picks-when-day .graph-pending-bar')).toHaveLength(3);
    });

    it('gives each row a dash and no line after it where there is no night to come, and is read as any other card (#370)', () => {
        render(<StatesWhen night={null} />);

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.querySelector('.model-picks-when-time')).toBeNull();
        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
        expect(document.querySelector('.model-picks-when .model-stat-label')).toHaveTextContent('When');
    });

    it('gives a dash for a night or a week the history doesn\'t give', () => {
        render(<StatesWhen night={{ day: '', week: '' }} />);

        expect([...document.querySelectorAll('.model-picks-when-day')].map((day) => day.textContent)).toEqual(['–', '–', '–']);
    });
});

describe('signed in', () => {
    it('asks for the newest prediction once, by the model\'s name alone, whatever is picked after', async () => {
        answer();
        await open();

        await choose('Sort', 'State');
        await choose('Show', 'Above usual');

        expect(loadStatePicks).toHaveBeenCalledTimes(1);
        expect(loadStatePicks.mock.calls[0]).toEqual([NAME]);
    });

    it('sets the When card beside the table\'s card, in the box a link lands on', async () => {
        answer();
        await open();

        const box = document.getElementById('model-states');

        expect(box).toHaveClass('model-picks-summary');
        expect([...box.children].map((card) => card.className)).toEqual(['model-stat model-picks-when', 'model-card model-alerts-card']);
        expect(whenRows()[0]).toEqual(['Made', 'Monday, Dec 14', 'at night, once Dec 7 – Dec 13’s alerts were in']);
    });

    it('titles the card with the week it is for, and says how many of the 48 states are predicted above their usual', async () => {
        answer();
        await open();

        const card = screen.getByRole('region', { name: 'Each state, Dec 28 – Jan 3' });

        expect(within(card).getByRole('heading', { level: 5 })).toHaveTextContent('Each state, Dec 28 – Jan 3');
        expect(card.querySelector('.model-card-sub')).toHaveTextContent(`${SUB} 12 of 48 states are predicted above their usual.`);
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

    it('draws a row for each of the 48 states, the most over its usual first, states alike by name', async () => {
        answer();
        await open();

        expect(screen.getByRole('table', { name: 'Each state, Dec 28 – Jan 3' })).toHaveClass('model-zips-table');
        expect(rowsShown()).toHaveLength(48);
        expect(statesShown()).toEqual(MOST_OVER);
        expect(rowsShown().slice(0, 3)).toEqual([
            ['WA', 'Washington', '7.2', '10.1', '12', '▲ 2.9 over usual', 'Moderate'],
            ['CA', 'California', '6.3', '8.9', '11', '▲ 2.6 over usual', 'Moderate'],
            ['OR', 'Oregon', '5.1', '7.4', '9', '▲ 2.3 over usual', 'High'],
        ]);
    });

    it('heads its columns State, the name, Usual, Predicted, Last week, how far over, and NOAA’s risk', async () => {
        answer();
        await open();

        const heads = [...document.querySelectorAll('.model-alerts-scroll thead th')];

        expect(heads.map((head) => head.textContent)).toEqual(['State', 'Name', 'Usual', 'Predicted', 'Last week', 'Over or under usual', 'NOAA’s risk']);
        expect(heads.map((head) => head.className)).toEqual([
            'model-alerts-state',
            'model-alerts-name',
            'model-alerts-num',
            'model-alerts-num',
            'model-alerts-num',
            'model-alerts-vs',
            'model-alerts-risk',
        ]);
        expect(heads[1].firstChild).toHaveClass('visually-hidden');
        expect(heads[5].firstChild).toHaveClass('visually-hidden');
        expect(screen.getAllByRole('columnheader').map((head) => head.textContent)).toHaveLength(7);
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
            'model-alerts-risk',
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

    it('says how far over or under its usual each state is predicted, and the same where the two are alike', async () => {
        answer();
        await open();

        expect(rowOf('NV')).toEqual(['NV', 'Nevada', '0.6', '0.8', '1', '▲ 0.2 over usual', 'None']);
        expect(rowOf('CO')).toEqual(['CO', 'Colorado', '0.2', '0.2', '0', 'same', 'None']);
        expect(rowOf('AZ')).toEqual(['AZ', 'Arizona', '0.4', '0.3', '0', '0.1 under', 'None']);
        expect(rowOf('TX')).toEqual(['TX', 'Texas', '2.8', '2.5', '3', '0.3 under', 'None']);
        expect(rowOf('MA')).toEqual(['MA', 'Massachusetts', '1.0', '0.9', '1', '0.1 under', 'None']);
    });

    it('gives NOAA’s risk in words, and a dash where NOAA gave none', async () => {
        answer();
        await open();

        expect(rowOf('OR')[6]).toBe('High');
        expect(rowOf('WA')[6]).toBe('Moderate');
        expect(rowOf('AL')[6]).toBe('Slight');
        expect(rowOf('FL')[6]).toBe('None');
        expect(rowOf('MT')[6]).toBe('–');
        expect(rowOf('ND')).toEqual(['ND', 'North Dakota', '0.1', '0.0', '0', '0.1 under', '–']);

        const risks = rowsShown().map((row) => row[6]);

        expect(['High', 'Moderate', 'Slight', 'None', '–'].map((risk) => risks.filter((each) => each === risk).length)).toEqual([1, 2, 7, 36, 2]);
    });

    it('sorts by the most predicted, then by the state\'s name, and back', async () => {
        answer();
        await open();

        await choose('Sort', 'Most predicted');

        expect(statesShown()).toEqual(MOST_PREDICTED);
        expect(buttonsOf('Sort').map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);

        await choose('Sort', 'State');

        expect(statesShown()).toEqual(BY_NAME);
        expect(rowsShown()[0]).toEqual(['AL', 'Alabama', '3.2', '4.1', '5', '▲ 0.9 over usual', 'Slight']);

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

        expect(statesShown()).toEqual(['AL', 'CA', 'GA', 'ID', 'KY', 'MS', 'NV', 'NC', 'OR', 'TN', 'WA', 'WV']);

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

        expect(statesShown()).toEqual(['AL', 'CA', 'GA', 'ID', 'KY', 'MS', 'NV', 'NC', 'OR', 'TN', 'WA', 'WV']);
    });

    it('keys the tint under the table, and says what usual, last week and NOAA’s risk are', async () => {
        answer();
        await open();

        const key = document.querySelector('.model-alerts-card .model-zips-key');

        expect(key.querySelector('.model-zips-key-item')).toHaveTextContent('Predicted above usual');
        expect(key.querySelector('.model-zips-swatch.model-zips-swatch-above')).toHaveAttribute('aria-hidden', 'true');
        expect(key.querySelector('.model-alerts-key-note')).toHaveTextContent(
            'Usual: the average for this week of the year. Last week: Dec 7 – Dec 13’s count, the newest in when it was made. NOAA’s risk: its newest week-2 outlook for those days.',
        );
        expect(document.querySelector('.model-alerts-scroll').compareDocumentPosition(key) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('how many states are above their usual', () => {
    //
    // the newest prediction with every state but those named predicted no more
    // than its usual
    //
    function onlyAbove(states) {
        return statePicksOf().map((row) => (states.includes(row.state) ? row : { ...row, predicted: Math.min(row.predicted, row.usual) }));
    }

    it('says one state is, in the singular', async () => {
        answer({ picks: onlyAbove(['WA']) });
        await open();

        expect(document.querySelector('.model-alerts-card .model-card-sub'))
            .toHaveTextContent(`${SUB} 1 of 48 states is predicted above its usual.`);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(1);
    });

    it('says no state is, and says so in the table\'s place where only those are shown', async () => {
        answer({ picks: onlyAbove([]) });
        await open();

        expect(document.querySelector('.model-alerts-card .model-card-sub'))
            .toHaveTextContent(`${SUB} No state is predicted above its usual.`);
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

describe('a row the file gives less of', () => {
    it('gives a dash for a count it doesn\'t give, or a risk that isn\'t one of NOAA’s, and keeps the row untinted', () => {
        const [first] = statePicksOf();

        render(
            <StatesCard
                name={NAME}
                rows={[
                    { ...first, state: 'AL', usual: null, last_week: null, noaa_risk: 'extreme' },
                    { ...first, state: 'TX', usual: 1204.5, predicted: 1210.2, last_week: 1187 },
                ]}
            />,
        );

        expect(rowsShown()).toEqual([
            ['TX', 'Texas', '1,204.5', '1,210.2', '1,187', '▲ 5.7 over usual', 'Slight'],
            ['AL', 'Alabama', '–', '4.1', '–', '–', '–'],
        ]);
        expect(document.querySelectorAll('tr.model-alerts-above')).toHaveLength(1);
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
        expect(whenRows().map((row) => row[1])).toEqual(['Monday, Dec 14', 'Dec 28 – Jan 3', 'Monday, Jan 4']);
        expect(document.getElementById('model-states').lastChild).toBe(message);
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
        expect(whenRows()).toHaveLength(3);
    });

    it('says the same of a file with no rows', async () => {
        answer({ picks: [] });
        await open();

        expect(screen.getByRole('region', { name: 'No predictions yet' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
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
        expect(whenRows()).toHaveLength(3);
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
        expect(screen.getByRole('table', { name: 'Each state, Dec 28 – Jan 3' })).toBeInTheDocument();
    });

    it('stands bars in for both cards while the history is on its way too', async () => {
        signedIn.mockReturnValue(deferred().promise);
        await open({ night: undefined });

        expect(document.querySelectorAll('.model-picks-when .graph-pending-bar')).toHaveLength(3);
        expect(document.querySelector('.model-alerts-card')).toHaveAttribute('aria-hidden', 'true');
    });

    it('draws the When card from a signed-in reader\'s prediction once it is in, while the history is still on its way', async () => {
        answer();

        await act(async () => {
            render(
                <MemoryRouter>
                    <StatePicks name={NAME} />
                </MemoryRouter>
            );
        });

        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
        expect(whenRows().map((row) => row[1])).toEqual(NIGHT_DAYS);
        expect(screen.getByRole('table', { name: 'Each state, Dec 28 – Jan 3' })).toBeInTheDocument();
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

describe('the night the When card says (#370)', () => {
    it('is a signed-in reader\'s prediction\'s own once it is in, the night the table beside it is of, over the one the page hands it', async () => {
        const later = deferred();

        answer();
        loadStatePicks.mockReturnValue(later.promise);
        await open({ night: LATER });

        expect(whenRows().map((row) => row[1])).toEqual(LATER_DAYS);

        await act(async () => later.resolve(statePicksOf()));

        expect(whenRows()).toEqual([
            ['Made', 'Monday, Dec 14', 'at night, once Dec 7 – Dec 13’s alerts were in'],
            ['For', 'Dec 28 – Jan 3', 'Monday to Sunday, the week after next'],
            ['Scored', 'Monday, Jan 4', 'once that week is over'],
        ]);
        expect(screen.getByRole('table', { name: 'Each state, Dec 28 – Jan 3' })).toBeInTheDocument();
    });

    it.each([
        ['signed out', { reader: false }],
        ['the api no longer takes the session', { picks: PICKS_SIGNED_OUT }],
        ['none published yet', { picks: NO_PICKS }],
        ['a file with no rows', { picks: [] }],
        ['the prediction could not be read', { picks: PICKS_FAILED }],
    ])('is the one the page hands it where there is no prediction to show (%s)', async (what, said) => {
        answer(said);
        await open({ night: LATER });

        expect(whenRows().map((row) => row[1])).toEqual(LATER_DAYS);
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('gives a dash in each day\'s place, beside the ways to sign in, where the page has no night to hand it', async () => {
        answer({ reader: false });
        await open({ night: null });

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.querySelector('.model-picks-when')).not.toHaveAttribute('aria-hidden');
        expect(document.querySelector('.model-picks-when .graph-pending-bar')).toBeNull();
        expect(screen.getByRole('region', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
    });

    it('gives a dash in each day\'s place beside a prediction that could not be read either', async () => {
        answer({ picks: PICKS_FAILED });
        await open({ night: null });

        expect(whenRows()).toEqual([['Made', '–'], ['For', '–'], ['Scored', '–']]);
        expect(document.getElementById('model-states').lastChild)
            .toHaveTextContent('The predictions could not be read. Try again in a few minutes.');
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

        expect(screen.getByRole('table', { name: 'Each state, Dec 28 – Jan 3' })).toBeInTheDocument();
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
        expect(aboveUsual({ usual: 1.2, predicted: 1.3 })).toBe(true);
        expect(aboveUsual({ usual: 1.2, predicted: 1.2 })).toBe(false);
        expect(aboveUsual({ usual: 1.6, predicted: 1.2 })).toBe(false);
        expect(aboveUsual({ usual: 1.24, predicted: 1.16 })).toBe(false);
        expect(aboveUsual({ usual: null, predicted: 1.6 })).toBe(false);
        expect(aboveUsual({ usual: 1.2, predicted: null })).toBe(false);
        expect(aboveUsual({ usual: 1.2 })).toBe(false);
    });

    it('say how far over or under its usual a state is, as the two print', () => {
        expect(overWords({ usual: 1.2, predicted: 1.6 })).toBe('▲ 0.4 over usual');
        expect(overWords({ usual: 7.2, predicted: 10.1 })).toBe('▲ 2.9 over usual');
        expect(overWords({ usual: 1.5, predicted: 1.2 })).toBe('0.3 under');
        expect(overWords({ usual: 0.1, predicted: 0 })).toBe('0.1 under');
        expect(overWords({ usual: 1.2, predicted: 1.2 })).toBe('same');
        expect(overWords({ usual: 1.24, predicted: 1.16 })).toBe('same');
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

    it('sort by name for a sort they don\'t know, and leave the rows they are handed as they were', () => {
        const rows = statePicksOf();
        const states = rows.map((row) => row.state);

        expect(sortStates(rows, 'nope').map((row) => row.state)).toEqual(BY_NAME);
        expect(sortStates(rows, 'over').map((row) => row.state)).toEqual(MOST_OVER);
        expect(rows.map((row) => row.state)).toEqual(states);
    });
});
