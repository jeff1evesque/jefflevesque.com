/**
 * model-alarm.test.jsx: a model's alarm page, '/model/:model/alarm' (#255).
 *
 * The page is the stream alarm page's subscribing, for a model: the terms, then the
 * model's alarms, each with a switch held off until the terms are accepted, and what
 * sets the alarm off. Who the model is comes from the model api's listing, as on its
 * own page: a name the listing does not hold says so, and a retired model has no
 * switch, only a way out for a reader who still holds its alarm.
 *
 * For a home-values model, the page says what sets it off in months and against
 * both simple guesses, and for every other model, as it did (#350).
 *
 * A formula, tables-pairs, says it is one, with nothing to subscribe to, as a
 * retired model's page says it is retired, and every other model's page reads with
 * a format 13 listing as with a format 12 one (#365).
 *
 * A weather model's page says what sets it off in weeks, against the baseline,
 * as its pages name it, and every other model's page reads with a format 14
 * listing as with a format 13 one (#370).
 *
 * A Refiner moves model's page offers its alarm as any trained model's does, and
 * says what sets it off on the new version's validation days, against the same
 * model without the floods, as its pages name it, and every other model's page
 * reads with a format 16 listing as with a format 14 one (#376).
 *
 * A VIX moves model's page says why it has no alarm: for the two that are trained,
 * that whether a new version beat the one before it isn't measured, and for the
 * formula, that it is one. Every other model's page reads with a format 22 listing as
 * with a format 21 one (#398).
 *
 * Note: 'general/account-api.js' is mocked, as alarm.test.jsx mocks it, and each call
 *       is pending by default -- so a case that does not care sees the page as it
 *       first draws, and a case that does answers the calls it is about. The model
 *       api is replaced at source.js, as the other model pages' suites replace it.
 */

jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
    listSubscriptions: jest.fn(),
    subscribeModel: jest.fn(),
    unsubscribeModel: jest.fn(),
    modelAlarms: jest.fn(),
}));

jest.mock('../../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
    loadReport: jest.fn(),
}));

import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import {
    signedIn,
    listSubscriptions,
    subscribeModel,
    unsubscribeModel,
    modelAlarms,
} from '../../../import/general/account-api.js';
import { loadListing } from '../../../import/layout/model/source.js';
import { TERMS, TERMS_VERSION } from '../../../import/general/notice-terms.jsx';
import ModelAlarmRoute, { ModelAlarm } from '../../../import/layout/model/model-alarm.jsx';
import { inPairs, inRefiners, inVix, inWeeks } from '../../../import/layout/model/scores.js';
import { HOUSING_TASK, format12ListingOf, listingOf, modelOf, pricesListingOf } from '../../../test-support/model-fixtures.js';
import { format12Of, format13ListingOf } from '../../../test-support/model-fixtures.js';
import { format13Of, format14ListingOf } from '../../../test-support/model-fixtures.js';
import { REFINER_MODELS, format16ListingOf, refinerModelOf } from '../../../test-support/model-fixtures.js';
import { FORMULA_VIX, MLP_VIX, TREES_VIX, VIX_MODELS, format21ListingOf, format22ListingOf } from '../../../test-support/model-fixtures.js';

//
// a call that never answers: the default, so the page stays as it first draws
//
const pending = () => new Promise(() => {});

function deferred() {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });

    return { promise, resolve };
}

const ALARMS = [{ id: 'live', name: 'pt-gnn goes live ahead of its previous version' }];
const HELD = { model: 'pt-gnn', alarm: 'live', since: '2026-10-18T12:00:00Z', terms: TERMS_VERSION };

beforeEach(() => {
    jest.clearAllMocks();
    signedIn.mockImplementation(pending);
    listSubscriptions.mockImplementation(pending);
    subscribeModel.mockImplementation(pending);
    unsubscribeModel.mockImplementation(pending);
    modelAlarms.mockImplementation(pending);
    loadListing.mockResolvedValue(listingOf());
});

afterEach(() => {
    sessionStorage.removeItem('username');
});

//
// the page at the model's address, as main-route.jsx serves it
//
async function openAlarm(name = 'pt-gnn') {
    let view;

    await act(async () => {
        view = render(
            <MemoryRouter initialEntries={[`/model/${encodeURIComponent(name)}/alarm`]}>
                <Routes>
                    <Route path='/model/:model/alarm' element={<ModelAlarmRoute />} />
                </Routes>
            </MemoryRouter>
        );
    });

    return view;
}

//
// the page for a signed-in reader, once their subscriptions and the model's alarms
// have both arrived
//
async function openSignedIn({ name = 'pt-gnn', held = [], alarms = ALARMS } = {}) {
    signedIn.mockResolvedValue(true);
    listSubscriptions.mockResolvedValue(held);
    modelAlarms.mockResolvedValue(alarms);

    const view = await openAlarm(name);

    await waitFor(() => expect(listSubscriptions).toHaveBeenCalled());

    return view;
}

const alarmSwitch = () => screen.getByLabelText('pt-gnn goes live ahead of its previous version');
const acceptBox = () => screen.getByRole('checkbox', { name: 'I accept the terms and conditions' });

describe('the page', () => {
    it('is headed Model Alarms, under the model\'s name leading back to its page', async () => {
        await openAlarm();

        expect(screen.getByRole('heading', { level: 4, name: 'Model Alarms' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ pt-gnn' })).toHaveAttribute('href', '/model/pt-gnn');
    });

    it('reads its model from the address', async () => {
        await openSignedIn({ name: 'tables', alarms: [{ id: 'live', name: 'tables goes live ahead of its previous version' }] });

        expect(screen.getByRole('link', { name: '‹ tables' })).toHaveAttribute('href', '/model/tables');
        expect(modelAlarms).toHaveBeenCalledWith('tables');
        expect(await screen.findByLabelText('tables goes live ahead of its previous version')).toBeInTheDocument();
    });

    it('escapes a name the address would read otherwise', async () => {
        loadListing.mockResolvedValue(listingOf([modelOf({ name: 'a b/c' })]));

        await openAlarm('a b/c');

        expect(screen.getByRole('link', { name: '‹ a b/c' })).toHaveAttribute('href', '/model/a%20b%2Fc');
    });

    it('says it is loading the model until the listing arrives', async () => {
        loadListing.mockImplementation(pending);

        await openAlarm();

        expect(screen.getByText('Loading the model…')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ pt-gnn' })).toBeInTheDocument();
    });

    it('says there are no models to show when the listing could not be had', async () => {
        loadListing.mockResolvedValue(null);
        signedIn.mockResolvedValue(true);

        await openAlarm();

        expect(screen.getByText('No models to show yet.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it('shows the terms both alarm pages show', async () => {
        await openAlarm();

        expect(document.querySelector('.agreement .border-bottom').textContent).toBe(TERMS);
    });

    it('says what sets the alarm off: a version ahead of both its predecessor and the baseline', async () => {
        await openAlarm();

        const about = screen.getByRole('region', { name: 'What sets it off' });

        expect(about).toHaveTextContent('It emails you when a new version of pt-gnn goes live ahead of its previous version');
        expect(about).toHaveTextContent('lower than both the version it replaced and the know-nothing baseline’s');
        expect(about).toHaveTextContent('Not every new version that goes live beats both, so it goes off less often than a model goes live.');
        expect(about).toHaveTextContent('first version never sets it off');
    });

    it('says nothing of how a version goes live, which the trainer changes (#315)', async () => {
        await openAlarm();

        const about = screen.getByRole('region', { name: 'What sets it off' });

        expect(about).not.toHaveTextContent('no higher than the live version');
        expect(about).not.toHaveTextContent('most nights');
    });

    it('says the same for tables-gnn-prices, which makes one attempt a week, and nothing of nights (#361)', async () => {
        loadListing.mockResolvedValue(pricesListingOf());

        await openAlarm('tables-gnn-prices');

        const about = screen.getByRole('region', { name: 'What sets it off' });

        expect(about).toHaveTextContent('It emails you when a new version of tables-gnn-prices goes live ahead of its previous version: on the days it was tested on');
        expect(about).toHaveTextContent('Not every new version that goes live beats both, so it goes off less often than a model goes live.');
        expect(document.body).not.toHaveTextContent(/night/i);
    });

    it('can be drawn by the name alone', async () => {
        await act(async () => {
            render(
                <MemoryRouter>
                    <ModelAlarm name='fresh' />
                </MemoryRouter>
            );
        });

        expect(screen.getByRole('link', { name: '‹ fresh' })).toHaveAttribute('href', '/model/fresh');
        expect(screen.getByRole('region', { name: 'What sets it off' })).toHaveTextContent('a new version of fresh');
    });
});

describe('a home-values model, which counts months (#350)', () => {
    //
    // format 12's listing: tables-housing, of Home values, beside six models of
    // days -- see test-support/model-fixtures.js
    //
    const DAY_MODELS = format12ListingOf().models
        .filter((model) => model.task !== HOUSING_TASK.id)
        .map((model) => model.name);

    const about = () => screen.getByRole('region', { name: 'What sets it off' });
    const firstParagraph = () => about().querySelector('p').textContent;
    const inDays = (name) => `It emails you when a new version of ${name} goes live ahead of its previous version: on the days it was tested on, which it was not trained on, its loss is lower than both the version it replaced and the know-nothing baseline’s. Lower is better.`;

    beforeEach(() => {
        loadListing.mockResolvedValue(format12ListingOf());
    });

    it('says what sets the alarm off on the months it was tested on, against both simple guesses', async () => {
        await openAlarm('tables-housing');

        expect(firstParagraph()).toBe('It emails you when a new version of tables-housing goes live ahead of its previous version: on the months it was tested on, which it was not trained on, its loss is lower than both the version it replaced and both simple guesses’. Lower is better.');
    });

    it('says nothing of days or the baseline, and the rest as every model does', async () => {
        await openAlarm('tables-housing');

        expect(about()).not.toHaveTextContent(/\bdays?\b/);
        expect(about()).not.toHaveTextContent('baseline');
        expect(about()).toHaveTextContent('Not every new version that goes live beats both, so it goes off less often than a model goes live. A model’s first version never sets it off: it has no live version to beat.');
    });

    it.each(DAY_MODELS)('leaves a model of days beside it as it was: %s', async (name) => {
        await openAlarm(name);

        expect(firstParagraph()).toBe(inDays(name));
    });

    it('leaves a model of days as it was before format 12 too', async () => {
        loadListing.mockResolvedValue(listingOf());

        await openAlarm('pt-gnn');

        expect(firstParagraph()).toBe(inDays('pt-gnn'));
    });
});

describe('signed out', () => {
    it('is asked to sign in or sign up, with no switch', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm();

        expect(screen.getByText(/You need to log in to subscribe to model alarms/)).toBeInTheDocument();
        expect(within(document.querySelector('.agreement-button')).getAllByRole('link').map((link) => link.textContent))
            .toEqual(expect.arrayContaining(['Sign up']));
        expect(screen.queryByLabelText('pt-gnn goes live ahead of its previous version')).toBeNull();
        expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('sends nothing to the account api, not even for the model\'s alarms', async () => {
        const fetcher = jest.spyOn(global, 'fetch');

        signedIn.mockResolvedValue(false);

        await openAlarm();

        expect(signedIn).toHaveBeenCalled();
        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
        expect(subscribeModel).not.toHaveBeenCalled();
        expect(unsubscribeModel).not.toHaveBeenCalled();
        expect(fetcher).not.toHaveBeenCalled();

        fetcher.mockRestore();
    });
});

describe('signed in', () => {
    it('is offered the terms to accept, in place of the way to sign in', async () => {
        await openSignedIn();

        expect(acceptBox()).not.toBeChecked();
        expect(screen.getByRole('heading', { name: 'Subscribe to model alarms' })).toBeInTheDocument();
        expect(screen.queryByText(/You need to log in/)).toBeNull();
    });

    it('lists the model\'s alarms, from the model\'s own list, each with a switch', async () => {
        await openSignedIn();

        expect(modelAlarms).toHaveBeenCalledWith('pt-gnn');
        expect(await screen.findByLabelText('pt-gnn goes live ahead of its previous version')).not.toBeChecked();
    });

    it('shows an alarm the reader holds switched on', async () => {
        await openSignedIn({ held: [HELD] });

        await waitFor(() => expect(alarmSwitch()).toBeChecked());
    });

    it('does not take another model\'s subscription, or a stream\'s of its name, for this one\'s', async () => {
        await openSignedIn({
            held: [
                { ...HELD, model: 'tables' },
                { stream: 'pt-gnn', alarm: 'live', since: '2026-09-26T12:00:00Z', terms: '2026-09' },
            ],
        });

        await waitFor(() => expect(alarmSwitch()).toBeDisabled());
        expect(alarmSwitch()).not.toBeChecked();
    });

    it('lets no switch be turned on before the terms are accepted', async () => {
        await openSignedIn();

        await screen.findByLabelText('pt-gnn goes live ahead of its previous version');

        expect(alarmSwitch()).toBeDisabled();
        expect(screen.getByText(/Accept the terms and conditions above/)).toBeInTheDocument();

        fireEvent.click(alarmSwitch());

        expect(subscribeModel).not.toHaveBeenCalled();
    });

    it('subscribes once the terms are accepted, sending their version', async () => {
        subscribeModel.mockResolvedValue(HELD);

        await openSignedIn();
        await screen.findByLabelText('pt-gnn goes live ahead of its previous version');

        fireEvent.click(acceptBox());
        await waitFor(() => expect(alarmSwitch()).toBeEnabled());

        fireEvent.click(alarmSwitch());

        await waitFor(() => expect(alarmSwitch()).toBeChecked());
        expect(subscribeModel).toHaveBeenCalledWith('pt-gnn', 'live', TERMS_VERSION);
        expect(screen.queryByText(/Accept the terms and conditions above/)).toBeNull();
    });

    it('unsubscribes when a held one is turned off, before the terms are accepted too', async () => {
        unsubscribeModel.mockResolvedValue(true);

        await openSignedIn({ held: [HELD] });
        await waitFor(() => expect(alarmSwitch()).toBeEnabled());

        fireEvent.click(alarmSwitch());

        await waitFor(() => expect(alarmSwitch()).not.toBeChecked());
        expect(unsubscribeModel).toHaveBeenCalledWith('pt-gnn', 'live');
    });

    it('moves a switch only once the api has answered', async () => {
        await openSignedIn();
        await screen.findByLabelText('pt-gnn goes live ahead of its previous version');

        fireEvent.click(acceptBox());
        await waitFor(() => expect(alarmSwitch()).toBeEnabled());

        fireEvent.click(alarmSwitch());

        await waitFor(() => expect(alarmSwitch()).toBeDisabled());
        expect(alarmSwitch()).not.toBeChecked();
    });

    describe('refused', () => {
        const refusal = (status, message = 'verify your email address to subscribe') => Object.assign(new Error(message), { status: status });
        const settingsLink = () => screen.queryByRole('link', { name: 'Verify it in Account Settings' });

        async function turnOn() {
            await screen.findByLabelText('pt-gnn goes live ahead of its previous version');

            fireEvent.click(acceptBox());
            await waitFor(() => expect(alarmSwitch()).toBeEnabled());

            fireEvent.click(alarmSwitch());
        }

        it('for an address not verified, links to the email section of Account Settings', async () => {
            sessionStorage.setItem('username', 'reader');
            subscribeModel.mockRejectedValue(refusal(403));

            await openSignedIn();
            await turnOn();

            expect(await screen.findByRole('alert')).toHaveTextContent('Your email address isn\'t verified yet');
            expect(settingsLink()).toHaveAttribute('href', '/reader/settings#email');
            expect(alarmSwitch()).not.toBeChecked();
        });

        it('says what the api said for any other refusal, with no link, and leaves the switch where it was', async () => {
            subscribeModel.mockRejectedValue(refusal(503, 'the models could not be checked, try again'));

            await openSignedIn();
            await turnOn();

            expect(await screen.findByRole('alert')).toHaveTextContent('the models could not be checked, try again');
            expect(settingsLink()).toBeNull();
            expect(alarmSwitch()).not.toBeChecked();
            expect(alarmSwitch()).toBeEnabled();
        });

        it('does not take a refused unsubscribe for an address to verify', async () => {
            unsubscribeModel.mockRejectedValue(refusal(403, 'refused'));

            await openSignedIn({ held: [HELD] });
            await waitFor(() => expect(alarmSwitch()).toBeEnabled());

            fireEvent.click(alarmSwitch());

            expect(await screen.findByRole('alert')).toHaveTextContent('refused');
            expect(settingsLink()).toBeNull();
            expect(alarmSwitch()).toBeChecked();
        });
    });

    it('is shown the signed-out view once the session has ended', async () => {
        subscribeModel.mockResolvedValue(null);

        await openSignedIn();
        await screen.findByLabelText('pt-gnn goes live ahead of its previous version');

        fireEvent.click(acceptBox());
        await waitFor(() => expect(alarmSwitch()).toBeEnabled());

        fireEvent.click(alarmSwitch());

        expect(await screen.findByText(/You need to log in to subscribe to model alarms/)).toBeInTheDocument();
        expect(screen.queryByLabelText('pt-gnn goes live ahead of its previous version')).toBeNull();
    });

    it('is shown the signed-out view when the subscriptions come back signed out', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue(null);
        modelAlarms.mockResolvedValue(ALARMS);

        await openAlarm();

        expect(await screen.findByText(/You need to log in to subscribe to model alarms/)).toBeInTheDocument();
    });

    it('holds the switch still, and says why, when the subscriptions could not be had', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockRejectedValue(new Error('busy, try again'));
        modelAlarms.mockResolvedValue(ALARMS);

        await openAlarm();

        expect(await screen.findByRole('alert')).toHaveTextContent('busy, try again');
        expect(alarmSwitch()).toBeDisabled();
    });

    it('says why before the alarms have arrived, too', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockRejectedValue(new Error('busy, try again'));

        await openAlarm();

        expect(await screen.findByRole('alert')).toHaveTextContent('busy, try again');
    });

    it('says the alarms could not be listed when the list fails', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);
        modelAlarms.mockRejectedValue(new Error('the models could not be read, try again'));

        await openAlarm();

        expect(await screen.findByText('The alarms could not be listed right now.')).toBeInTheDocument();
    });
});

describe('a name that is no model\'s', () => {
    it('says so, as the model\'s own page does, and leads back to every model', async () => {
        signedIn.mockResolvedValue(true);

        await openAlarm('nope');

        expect(screen.getByRole('heading', { name: 'Model not found' })).toBeInTheDocument();
        expect(screen.getByText('There is no model named “nope”.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ All models' })).toHaveAttribute('href', '/model');
    });

    it('asks the account api nothing, and offers no terms', async () => {
        signedIn.mockResolvedValue(true);

        await openAlarm('nope');

        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
        expect(document.querySelector('.agreement')).toBeNull();
    });
});

describe('a retired model', () => {
    //
    // 'beater' retired 2026-10-02 -- see test-support/model-fixtures.js
    //
    it('says it is retired, with no terms and no switch', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm('beater');

        expect(screen.getByText(/beater retired Oct 2\. It is no longer trained, so it can’t go live again/)).toBeInTheDocument();
        expect(document.querySelector('.agreement')).toBeNull();
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(screen.queryByRole('region', { name: 'What sets it off' })).toBeNull();
    });

    it('asks for no alarms, since it has none to switch', async () => {
        await openSignedIn({ name: 'beater' });

        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it('offers an Unsubscribe to a reader who still holds its alarm, in place of the switch', async () => {
        unsubscribeModel.mockResolvedValue(true);

        await openSignedIn({ name: 'beater', held: [{ ...HELD, model: 'beater' }] });

        expect(await screen.findByText('You still hold its live alarm.')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull());
        expect(unsubscribeModel).toHaveBeenCalledWith('beater', 'live');
    });

    it('holds the Unsubscribe still while it is on its way', async () => {
        await openSignedIn({ name: 'beater', held: [{ ...HELD, model: 'beater' }] });

        fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));

        await waitFor(() => expect(screen.getByRole('button', { name: 'Unsubscribe' })).toBeDisabled());
    });

    it('says what the api said when the unsubscribe is refused, and keeps the way out', async () => {
        unsubscribeModel.mockRejectedValue(new Error('busy, try again'));

        await openSignedIn({ name: 'beater', held: [{ ...HELD, model: 'beater' }] });

        fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('busy, try again');
        expect(screen.getByRole('button', { name: 'Unsubscribe' })).toBeEnabled();
    });

    it('offers nothing to a reader who holds none of its alarms', async () => {
        await openSignedIn({ name: 'beater', held: [HELD] });

        expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull();
    });
});

describe('a formula, tables-pairs (#365)', () => {
    const FORMULA = 'tables-pairs is a formula, so it never gets a new version, and its alarm can’t be subscribed to.';
    const HELD_PAIRS = { ...HELD, model: 'tables-pairs' };

    //
    // format 13's listing with tables-pairs changed
    //
    function withFormula(overrides) {
        const listing = format13ListingOf();

        return { ...listing, models: listing.models.map((model) => (model.name === 'tables-pairs' ? { ...model, ...overrides } : model)) };
    }

    beforeEach(() => {
        loadListing.mockResolvedValue(format13ListingOf());
    });

    it('says it is a formula, under the heading and its name, with no terms, no switch, and nothing on what sets it off', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm('tables-pairs');

        expect(screen.getByRole('heading', { level: 4, name: 'Model Alarms' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '‹ tables-pairs' })).toHaveAttribute('href', '/model/tables-pairs');
        expect(document.querySelector('.model-alarm .model-status')).toHaveTextContent(new RegExp(`^${FORMULA}$`));
        expect(document.querySelector('.agreement')).toBeNull();
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(screen.queryByRole('region', { name: 'What sets it off' })).toBeNull();
    });

    it('says it is a formula once retired too, as "no longer trained" is no formula\'s', async () => {
        loadListing.mockResolvedValue(withFormula({ retired: '2027-02-01' }));

        await openAlarm('tables-pairs');

        expect(screen.getByText(FORMULA)).toBeInTheDocument();
        expect(document.body).not.toHaveTextContent('no longer trained');
    });

    it('asks for no alarms signed in, since it has none to switch, and offers nothing to a reader who holds none of its', async () => {
        await openSignedIn({ name: 'tables-pairs', held: [HELD] });

        expect(listSubscriptions).toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull();
    });

    it('asks the account api nothing signed out', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm('tables-pairs');

        expect(signedIn).toHaveBeenCalled();
        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it('offers an Unsubscribe to a reader who holds its alarm, as a retired model\'s page does', async () => {
        unsubscribeModel.mockResolvedValue(true);

        await openSignedIn({ name: 'tables-pairs', held: [HELD_PAIRS] });

        expect(await screen.findByText('You still hold its live alarm.')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull());
        expect(unsubscribeModel).toHaveBeenCalledWith('tables-pairs', 'live');
        expect(subscribeModel).not.toHaveBeenCalled();
    });

    it.each(['tables-pairs-trained', 'tables-pairs-lstm'])('leaves %s, which gets new versions, its terms, its switch and what sets it off', async (name) => {
        const alarm = { id: 'live', name: `${name} goes live ahead of its previous version` };

        await openSignedIn({ name: name, alarms: [alarm] });

        expect(modelAlarms).toHaveBeenCalledWith(name);
        expect(await screen.findByLabelText(alarm.name)).not.toBeChecked();
        expect(acceptBox()).not.toBeChecked();
        expect(screen.getByRole('region', { name: 'What sets it off' }).querySelector('p').textContent)
            .toBe(`It emails you when a new version of ${name} goes live ahead of its previous version: on the days it was tested on, which it was not trained on, its loss is lower than both the version it replaced and the know-nothing baseline’s. Lower is better.`);
        expect(document.body).not.toHaveTextContent('is a formula');
    });
});

//
// the page of `name` as `listing` draws it, for a reader signed out (#365, #370)
//
async function pageOf(listing, name) {
    loadListing.mockResolvedValue(listing);
    signedIn.mockResolvedValue(false);

    const { unmount } = await openAlarm(name);
    const page = document.querySelector('.model-alarm').innerHTML;

    unmount();

    return page;
}

describe('every other model with a format 13 listing (#365)', () => {
    //
    // format 13's models that are no option-pairs model's, each of whose alarm
    // pages reads as with format 12's listing
    //
    const OTHERS = format13ListingOf().models.filter((model) => !inPairs(model)).map((model) => model.name);

    it('are nine, as today', () => {
        expect(OTHERS).toHaveLength(9);
    });

    it.each(OTHERS)('reads as it does with a format 12 listing: %s', async (name) => {
        const before = await pageOf(format12Of(format13ListingOf()), name);
        const after = await pageOf(format13ListingOf(), name);

        expect(after).toBe(before);
        expect(after).not.toContain('is a formula');
    });

    it.each(OTHERS)('asks for its alarms signed in, as before: %s', async (name) => {
        loadListing.mockResolvedValue(format13ListingOf());

        await openSignedIn({ name: name });

        expect(modelAlarms).toHaveBeenCalledWith(name);
    });
});

describe('a weather model, which counts weeks (#370)', () => {
    //
    // format 14's listing: linear-flood-alerts, of Weather alerts, beside format
    // 13's twelve models -- see test-support/model-fixtures.js. Its baseline is,
    // each week, the usual count or last week's, whichever was closer, and a
    // version of it goes live only ahead of the baseline, on its held-out weeks,
    // each named by its Monday
    //
    const WEATHER = 'linear-flood-alerts';

    const about = () => screen.getByRole('region', { name: 'What sets it off' });
    const firstParagraph = () => about().querySelector('p').textContent;

    beforeEach(() => {
        loadListing.mockResolvedValue(format14ListingOf());
    });

    it('says what sets the alarm off on the weeks it was tested on, against the baseline, as its pages name it', async () => {
        await openAlarm(WEATHER);

        expect(firstParagraph()).toBe('It emails you when a new version of linear-flood-alerts goes live ahead of its previous version: on the weeks it was tested on, which it was not trained on, its loss is lower than both the version it replaced and the baseline’s. Lower is better.');
    });

    it('says nothing of days, months, simple guesses, a know-nothing baseline or NOAA\'s outlook, and the rest as every model does', async () => {
        await openAlarm(WEATHER);

        expect(about()).not.toHaveTextContent(/\b(days?|months?)\b/);
        expect(about()).not.toHaveTextContent(/guess/);
        expect(about()).not.toHaveTextContent('know-nothing');
        expect(about()).not.toHaveTextContent('NOAA');
        expect(about()).not.toHaveTextContent('week after next');
        expect(about()).toHaveTextContent('Not every new version that goes live beats both, so it goes off less often than a model goes live. A model’s first version never sets it off: it has no live version to beat.');
    });

    it('offers its terms and its switch to a reader signed in, as any model that can still go live', async () => {
        const alarm = { id: 'live', name: `${WEATHER} goes live ahead of its previous version` };

        await openSignedIn({ name: WEATHER, alarms: [alarm] });

        expect(modelAlarms).toHaveBeenCalledWith(WEATHER);
        expect(await screen.findByLabelText(alarm.name)).not.toBeChecked();
        expect(acceptBox()).not.toBeChecked();
    });
});

describe('every other model with a format 14 listing (#370)', () => {
    //
    // format 14's models that are no weather model's, each of whose alarm pages
    // reads as with format 13's listing
    //
    const OTHERS = format14ListingOf().models.filter((model) => !inWeeks(model)).map((model) => model.name);

    it('are format 13\'s twelve', () => {
        expect(OTHERS).toEqual(format13ListingOf().models.map((model) => model.name));
    });

    it.each(OTHERS)('reads as it does with a format 13 listing: %s', async (name) => {
        const before = await pageOf(format13Of(format14ListingOf()), name);
        const after = await pageOf(format14ListingOf(), name);

        expect(after).toBe(before);
    });
});

describe('a Refiner moves model, from format 16 (#376)', () => {
    //
    // format 16's listing: both refiner models beside format 14's thirteen --
    // see test-support/model-fixtures.js. Each of their versions goes live on a
    // schedule, the first night of each month, whatever its scores, and the
    // alarm goes off for one whose loss on its validation days is also lower
    // than both the version it replaced and the same model without the floods,
    // the listing's `live.held_out.baseline_loss`. Their pages' baseline is
    // always calling up, so the copy without the floods is named, not "the
    // baseline"
    //
    const [MLP] = REFINER_MODELS;
    const about = () => screen.getByRole('region', { name: 'What sets it off' });
    const firstParagraph = () => about().querySelector('p').textContent;
    const alarmOf = (name) => ({ id: 'live', name: `${name} goes live ahead of its previous version` });

    beforeEach(() => {
        loadListing.mockResolvedValue(format16ListingOf());
    });

    it.each(REFINER_MODELS)('says what sets %s\'s alarm off: on its validation days, its loss is lower than both the version it replaced and the same model without the floods', async (name) => {
        await openAlarm(name);

        expect(firstParagraph()).toBe(`It emails you when a new version of ${name} goes live ahead of its previous version: on its validation days, which it was not trained on, its loss is lower than both the version it replaced and the same model without the floods. Lower is better.`);
    });

    it('says nothing of days it was tested on, a baseline, always up, simple guesses, nights, weeks or months, and the rest as every model does', async () => {
        await openAlarm(MLP);

        expect(about()).not.toHaveTextContent('tested on');
        expect(about()).not.toHaveTextContent('baseline');
        expect(about()).not.toHaveTextContent(/always/i);
        expect(about()).not.toHaveTextContent(/guess/);
        expect(about()).not.toHaveTextContent(/\b(nights?|weeks?|months?)\b/);
        expect(about()).toHaveTextContent('Not every new version that goes live beats both, so it goes off less often than a model goes live. A model’s first version never sets it off: it has no live version to beat.');
    });

    it('says the same before its first result, once it has no scored night', async () => {
        loadListing.mockResolvedValue(format16ListingOf({ results: false }));

        await openAlarm(MLP);

        expect(firstParagraph()).toBe(`It emails you when a new version of ${MLP} goes live ahead of its previous version: on its validation days, which it was not trained on, its loss is lower than both the version it replaced and the same model without the floods. Lower is better.`);
    });

    it('offers its terms signed out, with the way to sign in, as any model that can still go live, asking the account api nothing', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm(MLP);

        expect(document.querySelector('.agreement .border-bottom').textContent).toBe(TERMS);
        expect(document.querySelector('.model-alarm')).not.toHaveTextContent('can’t be subscribed to');
        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it.each(REFINER_MODELS)('offers %s\'s switch to a reader signed in, off until they subscribe, held still until the terms are accepted', async (name) => {
        await openSignedIn({ name: name, alarms: [alarmOf(name)] });

        expect(modelAlarms).toHaveBeenCalledWith(name);

        const toggle = await screen.findByLabelText(alarmOf(name).name);

        await waitFor(() => expect(toggle).toBeDisabled());
        expect(toggle).not.toBeChecked();
        expect(acceptBox()).not.toBeChecked();
        expect(screen.getByText(/Accept the terms and conditions above/)).toBeInTheDocument();
    });

    it('shows its alarm switched on for a reader who holds it', async () => {
        await openSignedIn({ name: MLP, held: [{ ...HELD, model: MLP }], alarms: [alarmOf(MLP)] });

        await waitFor(() => expect(screen.getByLabelText(alarmOf(MLP).name)).toBeChecked());
        expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull();
    });

    it('subscribes once the terms are accepted, sending their version', async () => {
        subscribeModel.mockResolvedValue({ ...HELD, model: MLP });

        await openSignedIn({ name: MLP, alarms: [alarmOf(MLP)] });

        const toggle = await screen.findByLabelText(alarmOf(MLP).name);

        fireEvent.click(acceptBox());
        await waitFor(() => expect(toggle).toBeEnabled());

        fireEvent.click(toggle);

        await waitFor(() => expect(toggle).toBeChecked());
        expect(subscribeModel).toHaveBeenCalledWith(MLP, 'live', TERMS_VERSION);
    });

    it('says a retired one is retired, with no terms and no switch, as any retired model\'s page does', async () => {
        const listing = format16ListingOf();

        loadListing.mockResolvedValue({
            ...listing,
            models: listing.models.map((model) => (model.name === MLP ? refinerModelOf(MLP, { retired: '2027-08-02' }) : model)),
        });
        signedIn.mockResolvedValue(false);

        await openAlarm(MLP);

        expect(screen.getByText(`${MLP} retired Aug 2. It is no longer trained, so it can’t go live again, and its alarm can’t be subscribed to.`)).toBeInTheDocument();
        expect(document.querySelector('.agreement')).toBeNull();
        expect(screen.queryByRole('region', { name: 'What sets it off' })).toBeNull();
    });
});

describe('every other model with a format 16 listing (#376)', () => {
    //
    // format 16's models that are no refiner model's, each of whose alarm pages
    // reads as with format 14's listing, whose models they are
    //
    const OTHERS = format16ListingOf().models.filter((model) => !inRefiners(model)).map((model) => model.name);

    it('are format 14\'s thirteen', () => {
        expect(OTHERS).toEqual(format14ListingOf().models.map((model) => model.name));
    });

    it.each(OTHERS)('reads as it does with a format 14 listing: %s', async (name) => {
        const before = await pageOf(format14ListingOf(), name);
        const after = await pageOf(format16ListingOf(), name);

        expect(after).toBe(before);
    });
});

describe('the VIX moves models, from format 22, which have no alarm (#398)', () => {
    const TRAINED = [TREES_VIX, MLP_VIX];
    const FORMULA = 'formula-vix is a formula, so it never gets a new version, and its alarm can’t be subscribed to.';
    const unmeasured = (name) => `${name} has no alarm. An alarm says that a new version beat the one before it, and that isn’t measured for this model.`;
    const WHY = TRAINED.map((name) => [name, unmeasured(name)]).concat([[FORMULA_VIX, FORMULA]]);

    const said = () => document.querySelector('.model-alarm .model-status').textContent;

    //
    // format 22's listing with the three retired
    //
    function retiredOn(day) {
        const listing = format22ListingOf();

        return { ...listing, models: listing.models.map((model) => (inVix(model) ? { ...model, retired: day } : model)) };
    }

    beforeEach(() => {
        loadListing.mockResolvedValue(format22ListingOf());
    });

    it.each(WHY)('say why, under the heading and the name of %s, with no terms, no switch, and nothing on what sets it off', async (name, why) => {
        signedIn.mockResolvedValue(false);

        await openAlarm(name);

        expect(screen.getByRole('heading', { level: 4, name: 'Model Alarms' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: `‹ ${name}` })).toHaveAttribute('href', `/model/${name}`);
        expect(said()).toBe(why);
        expect(document.querySelector('.agreement')).toBeNull();
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(screen.queryByRole('region', { name: 'What sets it off' })).toBeNull();
    });

    it.each(WHY)('say the same before the first result and while a model is New: %s', async (name, why) => {
        for (const nights of [0, 2, 12]) {
            loadListing.mockResolvedValue(format22ListingOf({ nights: nights }));

            const { unmount } = await openAlarm(name);

            expect(said()).toBe(why);
            unmount();
        }
    });

    it.each(TRAINED)('say %s is retired once it is, and that it is no longer trained', async (name) => {
        loadListing.mockResolvedValue(retiredOn('2027-07-01'));

        await openAlarm(name);

        expect(said()).toBe(`${name} retired Jul 1. It is no longer trained, so it can’t go live again, and its alarm can’t be subscribed to.`);
    });

    it('say the formula is one once retired too, as "no longer trained" is no formula\'s', async () => {
        loadListing.mockResolvedValue(retiredOn('2027-07-01'));

        await openAlarm(FORMULA_VIX);

        expect(said()).toBe(FORMULA);
    });

    it.each(VIX_MODELS)('ask for no alarms of %s signed in, since it has none to switch, and offer nothing to a reader who holds none of its', async (name) => {
        await openSignedIn({ name: name, held: [HELD] });

        expect(listSubscriptions).toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull();
    });

    it('ask the account api nothing signed out', async () => {
        signedIn.mockResolvedValue(false);

        await openAlarm(TREES_VIX);

        expect(signedIn).toHaveBeenCalled();
        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it.each(VIX_MODELS)('offer an Unsubscribe to a reader who holds one of %s, as a retired model\'s page does', async (name) => {
        unsubscribeModel.mockResolvedValue(true);

        await openSignedIn({ name: name, held: [{ ...HELD, model: name }] });

        expect(await screen.findByText('You still hold its live alarm.')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull());
        expect(unsubscribeModel).toHaveBeenCalledWith(name, 'live');
        expect(subscribeModel).not.toHaveBeenCalled();
    });
});

describe('every other model with a format 22 listing (#398)', () => {
    //
    // format 22's models that are no VIX moves model's, each of whose alarm pages reads
    // as with format 21's listing, whose models they are
    //
    const OTHERS = format22ListingOf().models.filter((model) => !inVix(model)).map((model) => model.name);

    it('are format 21\'s', () => {
        expect(OTHERS).toEqual(format21ListingOf().models.map((model) => model.name));
    });

    it.each(OTHERS)('reads as it does with a format 21 listing: %s', async (name) => {
        const before = await pageOf(format21ListingOf(), name);
        const after = await pageOf(format22ListingOf(), name);

        expect(after).toBe(before);
        expect(after).not.toContain('has no alarm');
    });
});

describe('answers that land after the page has gone', () => {
    it('are let go', async () => {
        const listing = deferred();
        const session = deferred();

        loadListing.mockReturnValue(listing.promise);
        signedIn.mockReturnValue(session.promise);

        const { unmount } = await openAlarm();

        unmount();

        await act(async () => {
            listing.resolve(listingOf());
            session.resolve(true);
        });

        expect(listSubscriptions).not.toHaveBeenCalled();
        expect(modelAlarms).not.toHaveBeenCalled();
    });

    it('are let go for the subscriptions and the alarms too', async () => {
        const held = deferred();
        const alarms = deferred();

        signedIn.mockResolvedValue(true);
        listSubscriptions.mockReturnValue(held.promise);
        modelAlarms.mockReturnValue(alarms.promise);

        const { unmount } = await openAlarm();

        await waitFor(() => expect(modelAlarms).toHaveBeenCalled());

        unmount();

        await act(async () => {
            held.resolve([HELD]);
            alarms.resolve(ALARMS);
        });

        expect(screen.queryByLabelText('pt-gnn goes live ahead of its previous version')).toBeNull();
    });

    it('are let go when they fail', async () => {
        let failHeld;
        let failAlarms;

        signedIn.mockResolvedValue(true);
        listSubscriptions.mockReturnValue(new Promise((_, reject) => { failHeld = reject; }));
        modelAlarms.mockReturnValue(new Promise((_, reject) => { failAlarms = reject; }));

        const { unmount } = await openAlarm();

        await waitFor(() => expect(modelAlarms).toHaveBeenCalled());

        unmount();

        await act(async () => {
            failHeld(new Error('busy'));
            failAlarms(new Error('busy'));
        });

        expect(screen.queryByRole('alert')).toBeNull();
    });
});
