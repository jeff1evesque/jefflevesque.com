/**
 * zips-page.test.jsx: /model/:model/zips, a home-values model's newest
 * predictions for every ZIP code, for signed-in readers (#350): the hold picker,
 * the When card, a ZIP code looked up beside its two simple guesses, the two
 * lists, By state and the page's foot, and what the page says where there are
 * none to show. From #370, the model's category's badge in the heading. From
 * #384, the date its predictions were made is their run's, from its history.
 *
 * The model api is replaced at source.js, so each case says what the listing and
 * the predictions answer, and the session at account-api.js. The predictions are
 * rows as the worker reads them, in ZIP code order -- see worker/model/report.js's
 * zip-picks -- from the housing market's October 2026 values, made the night of
 * 2026-11-20, unless a case says otherwise.
 */

jest.mock('../../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadReport: jest.fn(),
    loadZipPicks: jest.fn(),
    PICKS_SIGNED_OUT: 'signed-out',
    NO_PICKS: 'none',
    PICKS_FAILED: 'failed',
}));
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
}));

import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ZipsPageRoute, {
    STATES,
    StatesCard,
    TITLE,
    ZipsPage,
    ZipsWhen,
    carriedForward,
    changeWords,
    dollarsOf,
    holdsIn,
    medianOf,
    placeOf,
    predictedOn,
    stateName,
    statesOf,
    topsOf,
    zipCount,
    zipOf,
} from '../../../import/layout/model/zips-page.jsx';
import {
    NO_PICKS,
    PICKS_FAILED,
    PICKS_SIGNED_OUT,
    loadListing,
    loadReport,
    loadZipPicks,
} from '../../../import/layout/model/source.js';
import { signedIn } from '../../../import/general/account-api.js';
import { MODEL_TYPES, TASKS, modelOf } from '../../../test-support/model-fixtures.js';
import { format13Of, format14ListingOf } from '../../../test-support/model-fixtures.js';

const HOUSING_TASK = {
    id: 'home-values',
    name: 'Home values',
    description: 'How each ZIP code’s home value changes.',
    scores: ['loss'],
};

//
// tables-housing in the listing, five months scored of the 12 it needs before
// it is no longer New
//
function tablesHousing(overrides = {}) {
    return modelOf({
        name: 'tables-housing',
        task: 'home-values',
        description: 'A model of the housing market',
        started: '2026-11-20',
        scored_days: 5,
        average_days: 12,
        live: { since: '2026-11-20', kind: 'first' },
        attempts: { total: 1, went_live: 1 },
        ...overrides,
    });
}

//
// the listing: a stock model, tables-gnn, and tables-housing
//
function listingWith(models = null) {
    return {
        tasks: TASKS.concat([HOUSING_TASK]),
        models: models || [modelOf({ name: 'tables-gnn' }), tablesHousing()],
    };
}

const MONTH = '2026-10-01';
const NIGHT = '2026-11-20';

//
// a ZIP code's row as the worker reads it: what the file gives of it, and
// nothing for what it leaves empty
//
function zipRow(zip, fields = {}) {
    return {
        day: NIGHT,
        month: MONTH,
        zip: zip,
        city: '',
        county: '',
        metro: '',
        state: '',
        value: 300000,
        last_change: 0.002,
        predicted_1m: 0.001,
        predicted_3m: 0.003,
        predicted_12m: 0.012,
        ...fields,
    };
}

//
// a month's predictions: Cambridge as the issue gives its row, a dozen more,
// Ketchum with none on the 12-month hold, and one in Alaska the file names no
// place, no value and no last change for
//
function rowsOf() {
    return [
        zipRow('02139', { city: 'Cambridge', county: 'Middlesex County', metro: 'Boston-Cambridge-Newton, MA-NH', state: 'MA', value: 905120, last_change: 0.0031, predicted_1m: 0.0042, predicted_3m: 0.011, predicted_12m: 0.035 }),
        zipRow('06606', { city: 'Bridgeport', county: 'Fairfield County', metro: 'Bridgeport-Stamford-Danbury, CT', state: 'CT', value: 410000, predicted_1m: 0.014, predicted_3m: 0.03, predicted_12m: 0.09 }),
        zipRow('07103', { city: 'Newark', county: 'Essex County', metro: 'New York-Newark-Jersey City, NY-NJ', state: 'NJ', value: 350000, predicted_1m: 0.015, predicted_3m: 0.035, predicted_12m: 0.1 }),
        zipRow('14608', { city: 'Rochester', county: 'Monroe County', metro: 'Rochester, NY', state: 'NY', value: 118600, last_change: 0.014, predicted_1m: 0.019, predicted_3m: 0.054, predicted_12m: 0.158 }),
        zipRow('19132', { city: 'Philadelphia', county: 'Philadelphia County', metro: 'Philadelphia-Camden-Wilmington, PA-NJ-DE-MD', state: 'PA', value: 120000, predicted_1m: 0.016, predicted_3m: 0.04, predicted_12m: 0.12 }),
        zipRow('21217', { city: 'Baltimore', county: 'Baltimore City', metro: 'Baltimore-Columbia-Towson, MD', state: 'MD', value: 150000, predicted_1m: 0.02, predicted_3m: 0.05, predicted_12m: 0.13 }),
        zipRow('32541', { city: 'Destin', county: 'Okaloosa County', metro: 'Crestview-Fort Walton Beach-Destin, FL', state: 'FL', value: 700000, predicted_1m: -0.015, predicted_3m: -0.03, predicted_12m: -0.08 }),
        zipRow('33914', { city: 'Cape Coral', county: 'Lee County', metro: 'Cape Coral-Fort Myers, FL', state: 'FL', value: 380000, predicted_1m: -0.02, predicted_3m: -0.05, predicted_12m: -0.12 }),
        zipRow('44105', { city: 'Cleveland', county: 'Cuyahoga County', metro: 'Cleveland, OH', state: 'OH', value: 90000, predicted_1m: 0.023, predicted_3m: 0.06, predicted_12m: 0.17 }),
        zipRow('48205', { city: 'Detroit', county: 'Wayne County', metro: 'Detroit-Warren-Dearborn, MI', state: 'MI', value: 70000, predicted_1m: 0.021, predicted_3m: 0.045, predicted_12m: 0.14 }),
        zipRow('78704', { city: 'Austin', county: 'Travis County', metro: 'Austin-Round Rock-San Marcos, TX', state: 'TX', value: 598200, last_change: -0.003, predicted_1m: -0.004, predicted_3m: -0.014, predicted_12m: -0.039 }),
        zipRow('83340', { city: 'Ketchum', county: 'Blaine County', metro: 'Hailey, ID', state: 'ID', value: 950000, predicted_1m: -0.012, predicted_3m: -0.025, predicted_12m: null }),
        zipRow('99950', { state: 'AK', value: null, last_change: null, predicted_1m: 0.001, predicted_3m: 0.002, predicted_12m: 0.005 }),
    ];
}

//
// By state's rows: each state's ZIP codes, `count` of them, the middle one
// predicted to change by `change` over 1 month, the rest a tenth of a percent
// apart either side of it, and each the other way over 3 months. Washington's
// one ZIP code is the 11th state's, and so not shown
//
const SPREAD = [
    ['PA', 11, 0.004],
    ['CA', 10, 0.001],
    ['TX', 9, -0.003],
    ['NY', 8, 0.003],
    ['FL', 7, -0.005],
    ['OH', 6, 0.006],
    ['GA', 5, 0],
    ['NC', 4, 0.002],
    ['MI', 3, -0.001],
    ['IL', 2, 0.005],
    ['WA', 1, 0.009],
];

function spreadRows() {
    let zip = 10000;

    return SPREAD.flatMap(([state, count, change]) => Array.from({ length: count }, (_, at) => {
        const each = change + (at - (count - 1) / 2) * 0.001;

        zip += 1;

        return zipRow(String(zip), { city: 'Town', state: state, predicted_1m: each, predicted_3m: -each });
    }));
}

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

//
// what the api and the session answer: the listing, whether a reader is signed
// in, the month's predictions, and the model's history, none by default
//
function answer({ listing = listingWith(), reader = true, picks = rowsOf(), history = null } = {}) {
    loadListing.mockResolvedValue(listing);
    signedIn.mockResolvedValue(reader);
    loadZipPicks.mockResolvedValue(picks);
    loadReport.mockResolvedValue(history);
}

async function open(name = 'tables-housing', props = {}) {
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter>
                <ZipsPage name={name} {...props} />
            </MemoryRouter>
        );
    });

    return view;
}

//
// the page with a hold of its own, as the store keeps one, handing each hold
// picked to `onHold` too
//
function Held({ start, onHold }) {
    const [hold, setHold] = useState(start);

    return (
        <ZipsPage
            name='tables-housing'
            hold={hold}
            onHold={(next) => {
                onHold(next);
                setHold(next);
            }}
        />
    );
}

Held.propTypes = {
    start: PropTypes.string.isRequired,
    onHold: PropTypes.func.isRequired,
};

async function openHeld(start = '1m', onHold = () => {}) {
    await act(async () => {
        render(
            <MemoryRouter>
                <Held start={start} onHold={onHold} />
            </MemoryRouter>
        );
    });
}

async function pick(label) {
    await userEvent.click(within(screen.getByRole('group', { name: 'Hold' })).getByRole('button', { name: label }));
}

//
// the When card's rows, each as its name, its month or day, and the line under it
//
function whenRows() {
    return [...document.querySelectorAll('.model-zips-summary .model-picks-when-row')]
        .map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// a list's rows, as its cells' text
//
function rowsIn(name) {
    const table = screen.getByRole('table', { name: name });

    return [...table.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent));
}

//
// the ZIP code card's facts, and its three changes, each as its name, its change
// and what it says under it
//
function factsShown() {
    return [...document.querySelectorAll('.model-zips-facts > div')]
        .map((fact) => [fact.querySelector('dt').textContent, fact.querySelector('dd').textContent]);
}

function guessesShown() {
    return [...document.querySelectorAll('.model-zips-guess')].map((guess) => [...guess.children].map((part) => part.textContent));
}

//
// By state's rows, each as its name and count, and its change
//
function statesShown() {
    return [...document.querySelectorAll('.model-zips-state')].map((state) => [
        state.querySelector('.model-zips-state-name').textContent,
        state.querySelector('.model-zips-state-value').textContent,
    ]);
}

function barOf(name) {
    const state = [...document.querySelectorAll('.model-zips-state')]
        .find((each) => each.querySelector('.model-zips-state-name').textContent.startsWith(name));
    const bar = state.querySelector('rect:not(.model-zips-state-zero)');

    return { kind: bar.getAttribute('class'), x: bar.getAttribute('x'), width: bar.getAttribute('width') };
}

async function lookUp(text) {
    const box = screen.getByRole('textbox', { name: 'ZIP code' });

    await userEvent.clear(box);
    await userEvent.type(box, text);

    return box;
}

beforeEach(() => {
    loadListing.mockReset();
    loadReport.mockReset();
    loadZipPicks.mockReset();
    signedIn.mockReset();
});

describe('signed out', () => {
    it('says the predictions are for signed-in readers, with the ways to sign in and up, and asks for no file', async () => {
        answer({ reader: false });
        await open();

        const message = screen.getByRole('region', { name: 'Sign in to see the predictions' });

        expect(message).toHaveTextContent('Predictions by ZIP code are for signed-in readers. Sign in or Sign up.');
        expect(within(message).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
        expect(within(message).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
        expect(loadZipPicks).not.toHaveBeenCalled();
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('keeps the heading, the model\'s status and the way back to its page', async () => {
        answer({ reader: false });
        await open();

        expect(screen.getByRole('heading', { level: 4, name: TITLE })).toBeInTheDocument();
        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent('New · month 5 of 12');
        expect(screen.getByRole('link', { name: '‹ tables-housing' })).toHaveAttribute('href', '/model/tables-housing');
        expect(document.querySelector('.model-lede')).toBeNull();
    });

    it('has the model\'s type in a badge after its status, from format 13 (#368)', async () => {
        answer({
            listing: {
                ...listingWith([modelOf({ name: 'tables-gnn', type: 'gnn' }), tablesHousing({ type: 'gnn' })]),
                format_version: 13,
                types: MODEL_TYPES,
            },
        });
        await open();

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual(['', 'model-pill model-pill-new', 'model-pill model-pill-type']);
        expect(parts[1]).toHaveTextContent('New · month 5 of 12');
        expect(parts[2]).toHaveTextContent(/^GNN$/);
    });

    it('has no type badge before format 13 (#368)', async () => {
        answer({ listing: { ...listingWith([tablesHousing({ type: 'gnn' })]), format_version: 12, types: MODEL_TYPES } });
        await open();

        expect(document.querySelector('.model-heading .model-pill')).toHaveTextContent('New · month 5 of 12');
        expect(document.querySelector('.model-pill-type')).toBeNull();
    });

    it('has the model\'s category in a badge right after its type\'s, from format 14 (#370)', async () => {
        answer({ listing: format14ListingOf() });
        await open();

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual([
            '',
            'model-pill model-pill-new',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
        ]);
        expect(parts[2]).toHaveTextContent(/^GNN$/);
        expect(parts[3]).toHaveTextContent(/^Finance$/);
    });

    it('has no category badge with a format 13 listing, and its type\'s as it was (#370)', async () => {
        answer({ listing: format13Of(format14ListingOf()) });
        await open();

        const parts = [...document.querySelector('.model-heading').children];

        expect(parts.map((part) => part.className)).toEqual(['', 'model-pill model-pill-new', 'model-pill model-pill-type']);
        expect(document.querySelector('.model-pill-category')).toBeNull();
    });

    it('has no category badge while the listing is on its way (#370)', async () => {
        loadListing.mockReturnValue(new Promise(() => {}));
        signedIn.mockResolvedValue(true);
        await open();

        expect(document.querySelector('.model-heading .graph-pending-bar')).not.toBeNull();
        expect(document.querySelector('.model-pill-category')).toBeNull();
    });

    it('is the view of a session the api no longer takes', async () => {
        answer({ picks: PICKS_SIGNED_OUT });
        await open();

        expect(screen.getByRole('region', { name: 'Sign in to see the predictions' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });
});

describe('where there are no predictions to show', () => {
    it('says tables-housing hasn’t published any yet, while the api answers none', async () => {
        answer({ picks: NO_PICKS });
        await open();

        expect(screen.getByRole('region', { name: 'No predictions yet' }))
            .toHaveTextContent('tables-housing hasn’t published any predictions yet.');
        expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
    });

    it('says the same of a file with no prediction in it', async () => {
        answer({ picks: rowsOf().map((row) => ({ ...row, predicted_1m: null, predicted_3m: null, predicted_12m: null })) });
        await open();

        expect(screen.getByRole('region', { name: 'No predictions yet' })).toBeInTheDocument();
    });

    it('says predictions that could not be read could not be', async () => {
        answer({ picks: PICKS_FAILED });
        await open();

        expect(screen.getByText('The predictions could not be read. Try again in a few minutes.')).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('at /model/tables-gnn/zips, says tables-gnn doesn’t predict home values, and asks for nothing', async () => {
        answer();
        await open('tables-gnn');

        expect(screen.getByRole('status')).toHaveTextContent('tables-gnn doesn’t predict home values.');
        expect(screen.getByRole('link', { name: '‹ tables-gnn' })).toHaveAttribute('href', '/model/tables-gnn');
        expect(loadZipPicks).not.toHaveBeenCalled();
    });

    it('says there is no model by a name the listing doesn\'t have, and leads back to every model', async () => {
        answer();
        await open('nope');

        expect(screen.getByRole('heading', { name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByText('There is no model named “nope”.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
        expect(loadZipPicks).not.toHaveBeenCalled();
    });

    it('says there are no models where the listing could not be had', async () => {
        answer({ listing: null });
        await open();

        expect(screen.getByText('No models to show yet.')).toBeInTheDocument();
        expect(loadZipPicks).not.toHaveBeenCalled();
    });
});

describe('while the predictions are on their way', () => {
    it('stands bars in for the page, says it is loading, and shows the page once they are in', async () => {
        const later = deferred();

        answer();
        loadZipPicks.mockReturnValue(later.promise);
        await open();

        expect(screen.getByRole('status')).toHaveTextContent('Loading the predictions…');
        expect(document.querySelector('.model-zips-pending')).toHaveAttribute('aria-hidden', 'true');
        expect(document.querySelector('.model-lede')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.queryByRole('table')).toBeNull();

        await act(async () => later.resolve(rowsOf()));

        expect(document.querySelector('.model-zips-pending')).toBeNull();
        expect(screen.getByRole('table', { name: 'Rising most, held 1 month' })).toBeInTheDocument();
    });

    it('names the model it is for while the listing is on its way, a bar in its status\'s place', async () => {
        answer();
        loadListing.mockReturnValue(deferred().promise);
        await open();

        expect(screen.getByRole('link', { name: '‹ tables-housing' })).toHaveAttribute('href', '/model/tables-housing');
        expect(document.querySelector('.model-heading .model-pill')).toBeNull();
        expect(document.querySelector('.model-heading .graph-pending-bar')).not.toBeNull();
        expect(document.querySelector('.model-zips-pending')).not.toBeNull();
    });

    it('lets go of answers that land after the page has gone', async () => {
        const listing = deferred();
        const reader = deferred();

        loadListing.mockReturnValue(listing.promise);
        signedIn.mockReturnValue(reader.promise);

        const view = await open();

        view.unmount();

        await act(async () => {
            listing.resolve(listingWith());
            reader.resolve(true);
        });

        expect(loadZipPicks).not.toHaveBeenCalled();
    });

    it('lets go of predictions that land after the page has gone', async () => {
        const later = deferred();

        answer();
        loadZipPicks.mockReturnValue(later.promise);

        const view = await open();

        view.unmount();

        await act(async () => later.resolve(rowsOf()));

        expect(loadZipPicks).toHaveBeenCalledTimes(1);
    });
});

describe('signed in', () => {
    it('asks for the month\'s file once, by the model\'s name alone, whatever is picked or typed after', async () => {
        answer();
        await openHeld();

        await pick('3 months');
        await lookUp('02139');

        expect(loadZipPicks).toHaveBeenCalledTimes(1);
        expect(loadZipPicks.mock.calls[0]).toEqual(['tables-housing']);
    });

    it('says what it predicts for how many ZIP codes, and from which month\'s values', async () => {
        answer();
        await open();

        expect(screen.getByRole('heading', { level: 4, name: TITLE })).toBeInTheDocument();
        expect(document.querySelector('.model-lede')).toHaveTextContent(
            'What tables-housing predicts for 13 ZIP codes, from the housing market’s home values for October 2026.',
        );
        expect(document.querySelector('.model-lede')).not.toHaveAttribute('aria-hidden');
    });

    it('offers 1 month, 3 months and 12 months, the hold it is handed pressed, and hands a hold picked up', async () => {
        const onHold = jest.fn();

        answer();
        await open('tables-housing', { hold: '3m', onHold: onHold });

        const picker = screen.getByRole('group', { name: 'Hold' });

        expect(within(picker).getAllByRole('button').map((button) => button.textContent)).toEqual(['1 month', '3 months', '12 months']);
        expect(within(picker).getByRole('button', { name: '3 months' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('table', { name: 'Rising most, held 3 months' })).toBeInTheDocument();

        await userEvent.click(within(picker).getByRole('button', { name: '12 months' }));

        expect(onHold).toHaveBeenCalledWith('12m');
    });

    it('on a phone, offers the same three holds in a menu, which hands a hold picked up the same way', async () => {
        const onHold = jest.fn();

        answer();
        await open('tables-housing', { onHold: onHold });

        const menu = screen.getByRole('combobox', { name: 'Hold' });

        expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['1 month', '3 months', '12 months']);
        expect(menu).toHaveValue('1m');

        await userEvent.selectOptions(menu, '3m');

        expect(onHold).toHaveBeenCalledWith('3m');
    });

    it('takes a hold picked as nothing to do where it is handed no way to pick one', async () => {
        answer();
        await open();

        await pick('3 months');

        expect(screen.getByRole('table', { name: 'Rising most, held 1 month' })).toBeInTheDocument();
    });

    it('offers only the holds the file predicts, and the first of them where the hold picked has none', async () => {
        answer({ picks: rowsOf().map((row) => ({ ...row, predicted_12m: null })) });
        await open('tables-housing', { hold: '12m' });

        expect(within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button').map((button) => button.textContent))
            .toEqual(['1 month', '3 months']);
        expect(screen.getByRole('table', { name: 'Rising most, held 1 month' })).toBeInTheDocument();
    });
});

describe('the When card', () => {
    it('says the month they start from, the morning they were made, and the month the hold ends in', async () => {
        answer();
        await open();

        expect(whenRows()).toEqual([
            ['From', 'October 2026', 'the housing market’s home values for that month'],
            ['Made', 'Sat Nov 21', 'the first nightly run after they count'],
            ['To', 'November 2026', 'Scored in late December 2026, once November’s values count'],
        ]);
    });

    it('follows the hold picker: To is January 2027 held 3 months, and October 2027 held 12', async () => {
        answer();
        await openHeld();

        await pick('3 months');

        expect(whenRows()[2]).toEqual(['To', 'January 2027', 'Scored in late February 2027, once January’s values count']);

        await pick('12 months');

        expect(whenRows()[2]).toEqual(['To', 'October 2027', 'Scored in late November 2027, once October’s values count']);
        expect(whenRows()[0][1]).toBe('October 2026');
    });

    it('names the morning after the night that made them, as liveNight does: Tue Dec 22 for 2026-12-21', async () => {
        answer({ picks: [zipRow('02139', { day: '2026-12-21', month: '2026-11-01', state: 'MA' })] });
        await open();

        expect(whenRows().map((row) => row[1])).toEqual(['November 2026', 'Tue Dec 22', 'December 2026']);
    });

    //
    // the model's history once its run for the night of the file, Fri Nov 20,
    // 2026, ran on the Monday, `went` saying whether its version went live
    //
    const ranMonday = (went) => [{ day: '2026-10-20', tested: '2026-10-21', went_live: true }, { day: NIGHT, tested: '2026-11-23', went_live: went }];
    const made = () => whenRows()[1][1];

    it('names the day the run ran where it was days late, whether its version went live or was kept back (#384)', async () => {
        answer({ history: ranMonday(true) });
        const view = await open();

        expect(made()).toBe('Mon Nov 23');

        view.unmount();
        answer({ listing: listingWith([tablesHousing({ live: { since: '2026-10-20', went_live_on: '2026-10-21', kind: 'monthly' } })]), history: ranMonday(false) });
        await open();

        expect(made()).toBe('Mon Nov 23');
    });

    it('names the date the listing says the live version went live, where that run made it, with no history too (#384)', async () => {
        answer({ listing: listingWith([tablesHousing({ live: { since: NIGHT, went_live_on: '2026-11-23', kind: 'first' } })]) });
        await open();

        expect(made()).toBe('Mon Nov 23');
    });

    it('names the day after the night until the history is in, and asks for it once, beside the file (#384)', async () => {
        const later = deferred();

        answer();
        loadReport.mockReturnValue(later.promise);
        await openHeld();

        expect(made()).toBe('Sat Nov 21');

        await act(async () => later.resolve(ranMonday(true)));

        expect(made()).toBe('Mon Nov 23');

        await pick('3 months');

        expect(loadReport.mock.calls).toEqual([['tables-housing', 'history']]);
    });

    it('lets go of a history that lands after the page has gone (#384)', async () => {
        const later = deferred();

        answer();
        loadReport.mockReturnValue(later.promise);

        const view = await open();

        view.unmount();

        await act(async () => later.resolve(ranMonday(true)));

        expect(loadReport).toHaveBeenCalledTimes(1);
    });

    it('gives a dash for a month or a night the file doesn\'t give', () => {
        render(<ZipsWhen first={{ day: '', month: '' }} hold='1m' />);

        expect([...document.querySelectorAll('.model-picks-when-name')].map((name) => name.textContent)).toEqual(['From', 'Made', 'To']);
        expect([...document.querySelectorAll('.model-picks-when-day')].map((day) => day.textContent)).toEqual(['–', '–', '–']);
    });
});

describe('a ZIP code looked up', () => {
    it('opens on an empty box, which shows an example, under the card\'s title', async () => {
        answer();
        await open();

        const box = screen.getByRole('textbox', { name: 'ZIP code' });

        expect(box).toHaveValue('');
        expect(box).toHaveAttribute('placeholder', '78704');
        expect(screen.getByRole('heading', { level: 5, name: 'Look up a ZIP code' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
        expect(document.querySelector('.model-zips-facts')).toBeNull();
    });

    it('finds 02139 with its leading zero as its fifth digit is typed: where it is, and its home value', async () => {
        answer();
        await open();

        await lookUp('0213');

        expect(screen.getByRole('heading', { level: 5, name: 'Look up a ZIP code' })).toBeInTheDocument();
        expect(document.querySelector('.model-zips-facts')).toBeNull();
        expect(screen.queryByText('No prediction for that ZIP code.')).toBeNull();

        await userEvent.type(screen.getByRole('textbox', { name: 'ZIP code' }), '9');

        expect(screen.getByRole('heading', { level: 5, name: 'ZIP code 02139' })).toBeInTheDocument();
        expect(factsShown()).toEqual([
            ['City', 'Cambridge'],
            ['County', 'Middlesex County'],
            ['Metro area', 'Boston-Cambridge-Newton, MA-NH'],
            ['State', 'Massachusetts'],
            ['Home value, Oct 2026', '$905,100'],
        ]);
    });

    it('sets its predicted change beside the two simple guesses it is scored against', async () => {
        answer();
        await open();

        await lookUp('02139');

        expect(document.querySelector('.model-zips-change-head')).toHaveTextContent('Change from October 2026 to November 2026, held 1 month');
        expect(guessesShown()).toEqual([
            ['tables-housing predicts', '+0.4%', 'about $908,900 in November 2026'],
            ['No change', '0.0%', 'stays $905,100'],
            ['Last month’s change, carried forward', '+0.3%', 'October’s +0.3%, for 1 month'],
        ]);
        expect(document.querySelector('.model-zips-guess-note'))
            .toHaveTextContent('The last two are simple guesses, its baselines. It’s scored against both.');
    });

    it('follows the hold picker, carrying last month\'s change forward each month of the hold', async () => {
        answer();
        await openHeld();

        await lookUp('02139');
        await pick('3 months');

        expect(document.querySelector('.model-zips-change-head')).toHaveTextContent('Change from October 2026 to January 2027, held 3 months');
        expect(guessesShown()).toEqual([
            ['tables-housing predicts', '+1.1%', 'about $915,100 in January 2027'],
            ['No change', '0.0%', 'stays $905,100'],
            ['Last month’s change, carried forward', '+0.9%', 'October’s +0.3% each month, for 3 months'],
        ]);

        await pick('12 months');

        expect(guessesShown()).toEqual([
            ['tables-housing predicts', '+3.5%', 'about $936,800 in October 2027'],
            ['No change', '0.0%', 'stays $905,100'],
            ['Last month’s change, carried forward', '+3.8%', 'October’s +0.3% each month, for 12 months'],
        ]);
    });

    it('prints a fall with a minus sign', async () => {
        answer();
        await open();

        await lookUp('78704');

        expect(guessesShown()).toEqual([
            ['tables-housing predicts', '−0.4%', 'about $595,800 in November 2026'],
            ['No change', '0.0%', 'stays $598,200'],
            ['Last month’s change, carried forward', '−0.3%', 'October’s −0.3%, for 1 month'],
        ]);
    });

    it('reads the first five digits typed, so 02139-4307 finds 02139', async () => {
        answer();
        await open();

        await lookUp('02139-4307');

        expect(screen.getByRole('heading', { level: 5, name: 'ZIP code 02139' })).toBeInTheDocument();
    });

    it('says so for five digits the file has no row for, and nothing of text that is no ZIP code', async () => {
        answer();
        await open();

        await lookUp('99999');

        expect(screen.getByRole('status')).toHaveTextContent('No prediction for that ZIP code.');
        expect(screen.getByRole('heading', { level: 5, name: 'Look up a ZIP code' })).toBeInTheDocument();

        await lookUp('abcde');

        expect(screen.queryByText('No prediction for that ZIP code.')).toBeNull();
        expect(document.querySelector('.model-zips-facts')).toBeNull();
    });

    it('gives a dash where the file gives no place, no value or no last change, and says nothing under them', async () => {
        answer();
        await open();

        await lookUp('99950');

        expect(factsShown()).toEqual([
            ['City', '–'],
            ['County', '–'],
            ['Metro area', '–'],
            ['State', 'Alaska'],
            ['Home value, Oct 2026', '–'],
        ]);
        expect(guessesShown()).toEqual([
            ['tables-housing predicts', '+0.1%'],
            ['No change', '0.0%'],
            ['Last month’s change, carried forward', '–'],
        ]);
    });

    it('gives a dash for a hold its row has no prediction on', async () => {
        answer();
        await openHeld('12m');

        await lookUp('83340');

        expect(guessesShown()[0]).toEqual(['tables-housing predicts', '–']);
        expect(guessesShown()[1]).toEqual(['No change', '0.0%', 'stays $950,000']);
    });

    it('empties the box with Clear, there only while the box holds text, and keeps the reader in it', async () => {
        answer();
        await open();

        const box = await lookUp('021');

        await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

        expect(box).toHaveValue('');
        expect(box).toHaveFocus();
        expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    });
});

describe('the two lists', () => {
    it('list the 10 it expects to rise most, highest first, and the 10 to fall most, lowest first', async () => {
        answer();
        await open();

        const rising = screen.getByRole('region', { name: 'Rising most, held 1 month' });

        expect(rising).toHaveTextContent('Of 13 ZIP codes, the 10 it expects to rise the most.');
        expect(within(rising).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['#', 'ZIP', 'Place', 'Predicted change']);
        expect(rowsIn('Rising most, held 1 month')).toEqual([
            ['1', '44105', 'Cleveland, OH', '+2.3%'],
            ['2', '48205', 'Detroit, MI', '+2.1%'],
            ['3', '21217', 'Baltimore, MD', '+2.0%'],
            ['4', '14608', 'Rochester, NY', '+1.9%'],
            ['5', '19132', 'Philadelphia, PA', '+1.6%'],
            ['6', '07103', 'Newark, NJ', '+1.5%'],
            ['7', '06606', 'Bridgeport, CT', '+1.4%'],
            ['8', '02139', 'Cambridge, MA', '+0.4%'],
            ['9', '99950', 'AK', '+0.1%'],
            ['10', '78704', 'Austin, TX', '−0.4%'],
        ]);
        expect(screen.getByRole('region', { name: 'Falling most, held 1 month' }))
            .toHaveTextContent('Of 13 ZIP codes, the 10 it expects to fall the most.');
        expect(rowsIn('Falling most, held 1 month').slice(0, 4)).toEqual([
            ['1', '33914', 'Cape Coral, FL', '−2.0%'],
            ['2', '32541', 'Destin, FL', '−1.5%'],
            ['3', '83340', 'Ketchum, ID', '−1.2%'],
            ['4', '78704', 'Austin, TX', '−0.4%'],
        ]);
        expect(rowsIn('Falling most, held 1 month')).toHaveLength(10);
    });

    it('follow the hold picker, their titles and how many ZIP codes it predicts on the hold too', async () => {
        answer();
        await openHeld();

        await pick('3 months');

        expect(rowsIn('Rising most, held 3 months').slice(0, 2)).toEqual([
            ['1', '44105', 'Cleveland, OH', '+6.0%'],
            ['2', '14608', 'Rochester, NY', '+5.4%'],
        ]);

        await pick('12 months');

        expect(screen.getByRole('region', { name: 'Rising most, held 12 months' }))
            .toHaveTextContent('Of 12 ZIP codes, the 10 it expects to rise the most.');
        expect(rowsIn('Falling most, held 12 months')[0]).toEqual(['1', '33914', 'Cape Coral, FL', '−12.0%']);
        expect(rowsIn('Falling most, held 12 months').map((row) => row[1])).not.toContain('83340');
    });

    it('say how many they hold where the file has fewer than 10', async () => {
        answer({ picks: rowsOf().slice(0, 3) });
        await open();

        expect(screen.getByRole('region', { name: 'Rising most, held 1 month' }))
            .toHaveTextContent('Of 3 ZIP codes, the 3 it expects to rise the most.');
        expect(rowsIn('Rising most, held 1 month')).toHaveLength(3);
    });
});

describe('By state', () => {
    it('shows the middle prediction of each of the 10 states with the most ZIP codes, highest first', async () => {
        answer({ picks: spreadRows() });
        await open();

        expect(screen.getByRole('region', { name: 'By state' })).toHaveTextContent(
            'The middle prediction of each state’s ZIP codes: half are predicted higher, half lower. The 10 states with the most ZIP codes.',
        );
        expect(statesShown()).toEqual([
            ['Ohio 6 ZIP codes', '+0.6%'],
            ['Illinois 2 ZIP codes', '+0.5%'],
            ['Pennsylvania 11 ZIP codes', '+0.4%'],
            ['New York 8 ZIP codes', '+0.3%'],
            ['North Carolina 4 ZIP codes', '+0.2%'],
            ['California 10 ZIP codes', '+0.1%'],
            ['Georgia 5 ZIP codes', '0.0%'],
            ['Michigan 3 ZIP codes', '−0.1%'],
            ['Texas 9 ZIP codes', '−0.3%'],
            ['Florida 7 ZIP codes', '−0.5%'],
        ]);
    });

    it('draws a rise green up from zero and a fall red down from it, the widest near its side\'s end', async () => {
        answer({ picks: spreadRows() });
        await open();

        expect(barOf('Ohio')).toEqual({ kind: 'model-zips-state-up', x: '50.00', width: '48.00' });
        expect(barOf('Florida')).toEqual({ kind: 'model-zips-state-down', x: '10.00', width: '40.00' });
        expect(barOf('Georgia')).toEqual({ kind: 'model-zips-state-up', x: '50.00', width: '0.00' });
        expect(document.querySelectorAll('.model-zips-state-zero')).toHaveLength(10);
        expect(document.querySelector('.model-zips-state-bar')).toHaveAttribute('aria-hidden', 'true');
        expect(document.querySelector('.model-zips-key')).toHaveTextContent('predicted to risepredicted to fall');
    });

    it('follows the hold picker', async () => {
        answer({ picks: spreadRows() });
        await openHeld();

        await pick('3 months');

        expect(statesShown().map((state) => state[1])).toEqual(['+0.5%', '+0.3%', '+0.1%', '0.0%', '−0.1%', '−0.2%', '−0.3%', '−0.4%', '−0.5%', '−0.6%']);
        expect(statesShown()[0][0]).toBe('Florida 7 ZIP codes');
    });

    it('is left out where no row names its state', async () => {
        answer({ picks: rowsOf().map((row) => ({ ...row, state: '' })) });
        await open();

        expect(screen.queryByRole('region', { name: 'By state' })).toBeNull();
        expect(screen.getByRole('table', { name: 'Rising most, held 1 month' })).toBeInTheDocument();
    });

    it('draws no bar where every state\'s change is nothing', () => {
        render(<StatesCard states={[{ state: 'GA', name: 'Georgia', zips: 1, change: 0 }]} />);

        expect(barOf('Georgia')).toEqual({ kind: 'model-zips-state-up', x: '50.00', width: '0.00' });
        expect(statesShown()).toEqual([['Georgia 1 ZIP code', '0.0%']]);
    });
});

describe('the foot', () => {
    it('says what a prediction is, from the month, whose values they are, and that they are no advice', async () => {
        answer();
        await open();

        expect([...document.querySelectorAll('.model-zips-foot p')].map((line) => line.textContent)).toEqual([
            'A prediction is the change in the housing market’s home value for a ZIP code, from October 2026 to 1, 3 or 12 months later.',
            'Home values: housing market',
            'The model’s guesses, not advice.',
        ]);
        expect(document.querySelector('.model-zips-credit')).toHaveTextContent('Home values: housing market');
    });
});

describe('ZipsPageRoute', () => {
    it('reads the model\'s name from the address', async () => {
        answer();

        await act(async () => {
            render(
                <MemoryRouter initialEntries={['/model/tables-housing/zips']}>
                    <Routes>
                        <Route path='/model/:model/zips' element={<ZipsPageRoute />} />
                    </Routes>
                </MemoryRouter>
            );
        });

        expect(loadZipPicks).toHaveBeenCalledWith('tables-housing');
        expect(screen.getByRole('table', { name: 'Rising most, held 1 month' })).toBeInTheDocument();
    });
});

describe('the page\'s helpers', () => {
    it('spell out the 50 states and DC, and leave other letters as they are', () => {
        expect(Object.keys(STATES)).toHaveLength(51);
        expect(stateName('TX')).toBe('Texas');
        expect(stateName('dc')).toBe('District of Columbia');
        expect(stateName('PR')).toBe('PR');
        expect(stateName(null)).toBe('');
    });

    it('read a ZIP code from the first five digits typed, and none from fewer', () => {
        expect(zipOf(' 02139 ')).toBe('02139');
        expect(zipOf('02139-4307')).toBe('02139');
        expect(zipOf('0213')).toBe('');
        expect(zipOf('abcde')).toBe('');
        expect(zipOf(undefined)).toBe('');
    });

    it('print a change to a tenth of a percent, signed, unsigned where it prints as nothing, and a dash for none', () => {
        expect(changeWords(0.0123)).toBe('+1.2%');
        expect(changeWords(-0.004)).toBe('−0.4%');
        expect(changeWords(0)).toBe('0.0%');
        expect(changeWords(-0.0001)).toBe('0.0%');
        expect(changeWords(null)).toBe('–');
        expect(changeWords(NaN)).toBe('–');
    });

    it('print dollars to the nearest $100, and count ZIP codes with a comma', () => {
        expect(dollarsOf(905120)).toBe('$905,100');
        expect(dollarsOf(1046250)).toBe('$1,046,300');
        expect(dollarsOf(null)).toBe('–');
        expect(zipCount(29820)).toBe('29,820 ZIP codes');
        expect(zipCount(1)).toBe('1 ZIP code');
    });

    it('carry last month\'s change forward each month of a hold, (1 + last_change)^N − 1', () => {
        expect(carriedForward(0.01, 1)).toBeCloseTo(0.01, 10);
        expect(carriedForward(0.01, 3)).toBeCloseTo(0.030301, 10);
        expect(carriedForward(-0.003, 12)).toBeCloseTo(Math.pow(0.997, 12) - 1, 10);
        expect(carriedForward(null, 3)).toBeNull();
    });

    it('read a row\'s prediction on a hold, and the holds rows predict', () => {
        const [row] = rowsOf();

        expect(predictedOn(row, '3m')).toBe(0.011);
        expect(predictedOn({ ...row, predicted_3m: null }, '3m')).toBeNull();
        expect(holdsIn(rowsOf()).map((hold) => hold.days)).toEqual(['1m', '3m', '12m']);
        expect(holdsIn([{ ...row, predicted_1m: null, predicted_12m: null }]).map((hold) => hold.days)).toEqual(['3m']);
        expect(holdsIn(null)).toEqual([]);
    });

    it('name a place by its city and state, what of them there is, or a dash', () => {
        expect(placeOf({ city: 'Cambridge', state: 'MA' })).toBe('Cambridge, MA');
        expect(placeOf({ city: '', state: 'AK' })).toBe('AK');
        expect(placeOf({ city: 'Somewhere', state: '' })).toBe('Somewhere');
        expect(placeOf({ city: '', state: '' })).toBe('–');
    });

    it('list the rows with a prediction on the hold, highest and lowest first', () => {
        const tops = topsOf(rowsOf(), '12m', 2);

        expect(tops.count).toBe(12);
        expect(tops.rising.map((row) => row.zip)).toEqual(['44105', '14608']);
        expect(tops.falling.map((row) => row.zip)).toEqual(['33914', '32541']);
    });

    it('take the middle of an odd count, and the average of the two in the middle of an even one', () => {
        expect(medianOf([3, 1, 2])).toBe(2);
        expect(medianOf([4, 1, 3, 2])).toBe(2.5);
        expect(medianOf([5])).toBe(5);
    });

    it('take the states with the most ZIP codes, those with as many by their letters, and leave out rows with no state or no prediction', () => {
        const rows = [
            zipRow('00001', { state: 'TX', predicted_1m: 0.01 }),
            zipRow('00002', { state: 'TX', predicted_1m: 0.03 }),
            zipRow('00003', { state: 'CA', predicted_1m: -0.01 }),
            zipRow('00004', { state: 'AZ', predicted_1m: 0.02 }),
            zipRow('00005', { state: '', predicted_1m: 0.5 }),
            zipRow('00006', { state: 'NV', predicted_1m: null }),
        ];

        expect(statesOf(rows, '1m', 2)).toEqual([
            { state: 'TX', name: 'Texas', zips: 2, change: 0.02 },
            { state: 'AZ', name: 'Arizona', zips: 1, change: 0.02 },
        ]);
        expect(statesOf(rows, '1m').map((state) => state.state)).toEqual(['TX', 'AZ', 'CA']);
    });
});
