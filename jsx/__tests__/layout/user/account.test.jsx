/**
 * account.test.jsx: the two user-area pages.
 *
 * layout/user/ holds account.jsx (served at '/:user') and settings.jsx (served at
 * '/:user/settings').
 *
 * The profile page is still a placeholder: a heading and the literal word 'Content'.
 * It is worth pinning anyway, because '/:user' is the catch-all single-segment route --
 * as route/main-route.jsx's own test records, ANY unrecognised one-segment url lands on
 * AccountLayout rather than on the 404 page. Whatever it renders is what a visitor sees
 * after a mistyped link.
 *
 * Account Settings lists the alarms the reader is subscribed to, each with a way to
 * unsubscribe, from the account api. Who the reader is comes from their session's token
 * -- never from the '/:user' in the url, so neither page reads its props.
 *
 * Note: 'general/account-api.js' is mocked, pending by default, as alarm.test.jsx mocks
 *       it -- and the api's session reader imports Amplify, which jest cannot load
 *       unmocked. The module has its own suite.
 */

jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
    readerToken: jest.fn(),
    listSubscriptions: jest.fn(),
    unsubscribe: jest.fn(),
    unsubscribeModel: jest.fn(),
}));

//
// the sign-in library, which keeps the email address and verifies it, and turns MFA on
// and off (#380) -- see general/email-address.js and general/mfa.js, which are real here
//
jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        currentAuthenticatedUser: jest.fn(),
        currentSession: jest.fn(),
        verifyCurrentUserAttribute: jest.fn(),
        verifyCurrentUserAttributeSubmit: jest.fn(),
        getPreferredMFA: jest.fn(),
        setPreferredMFA: jest.fn(),
        setupTOTP: jest.fn(),
        verifyTotpToken: jest.fn(),
    },
}));

import fs from 'fs';
import path from 'path';
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Auth from '@aws-amplify/auth';
import {
    signedIn,
    readerToken,
    listSubscriptions,
    unsubscribe,
    unsubscribeModel,
} from '../../../import/general/account-api.js';
import AccountLayout from '../../../import/layout/user/account.jsx';
import SettingsLayout, { expiryOf, keyOf, kindOf } from '../../../import/layout/user/settings.jsx';

const pending = () => new Promise(() => {});

const HELD = { stream: 'bls', alarm: 'ingest', since: '2026-09-26T12:00:00Z', terms: '2026-09' };

//
// a model's subscription, as the api answers one (#255)
//
const MODEL_HELD = { model: 'pt-gnn', alarm: 'live', since: '2026-10-18T12:00:00Z', terms: '2026-10' };

beforeEach(() => {
    jest.clearAllMocks();
    signedIn.mockImplementation(pending);
    readerToken.mockImplementation(pending);
    listSubscriptions.mockImplementation(pending);
    unsubscribe.mockImplementation(pending);
    unsubscribeModel.mockImplementation(pending);
    Auth.currentAuthenticatedUser.mockImplementation(pending);
    Auth.currentSession.mockImplementation(pending);
    Auth.verifyCurrentUserAttribute.mockImplementation(pending);
    Auth.verifyCurrentUserAttributeSubmit.mockImplementation(pending);
    Auth.getPreferredMFA.mockImplementation(pending);
    Auth.setPreferredMFA.mockImplementation(pending);
    Auth.setupTOTP.mockImplementation(pending);
    Auth.verifyTotpToken.mockImplementation(pending);
});

//
// the settings page links to the streams and to sign-in, so it renders in a router
//
function renderSettings(props = {}) {
    return render(
        <MemoryRouter>
            <SettingsLayout {...props} />
        </MemoryRouter>
    );
}

const section = () => screen.getByRole('heading', { level: 4, name: 'Alarm subscriptions' }).parentElement;

describe('the profile page', () => {
    it('is headed "My Profile"', () => {
        render(<AccountLayout />);

        expect(screen.getByRole('heading', { level: 1, name: 'My Profile' }))
            .toBeInTheDocument();
    });

    it('shows the unimplemented placeholder body', () => {
        render(<AccountLayout />);

        expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('renders inside the shared .account wrapper', () => {
        const { container } = render(<AccountLayout />);

        expect(container.querySelector('.account')).toBeInTheDocument();
    });
});

describe('the settings page', () => {
    it('is headed "My Settings"', () => {
        renderSettings();

        expect(screen.getByRole('heading', { level: 1, name: 'My Settings' }))
            .toBeInTheDocument();
    });

    it('is its own component now, rather than a copy of the profile page', () => {
        //
        // it declared `class AccountLayout` too, so React DevTools, error boundaries
        // and stack traces could not tell the two pages apart
        //
        expect(SettingsLayout.name).toBe('SettingsLayout');
        expect(AccountLayout.name).toBe('AccountLayout');
    });

    it('says it is checking while the subscriptions are on their way', () => {
        renderSettings();

        expect(within(section()).getByText(/Checking your subscriptions/)).toBeInTheDocument();
    });
});

describe('the alarm subscriptions', () => {
    it('lists each one: its stream, its alarm, and when it started', async () => {
        listSubscriptions.mockResolvedValue([HELD]);

        renderSettings();

        const stream = await screen.findByRole('link', { name: 'Bureau of Labor Statistics' });

        expect(stream).toHaveAttribute('href', '/stream/bls/alarm');
        expect(section()).toHaveTextContent('Bureau of Labor Statistics ingest alarm');
        expect(section()).toHaveTextContent('since 2026-09-26');
    });

    it('unsubscribes, and takes the row away once the api has answered', async () => {
        listSubscriptions.mockResolvedValue([HELD, { ...HELD, stream: 'sec' }]);
        unsubscribe.mockResolvedValue(true);

        renderSettings();

        const [first] = await screen.findAllByRole('button', { name: 'Unsubscribe' });

        fireEvent.click(first);

        await waitFor(() => expect(screen.getAllByRole('button', { name: 'Unsubscribe' })).toHaveLength(1));
        expect(unsubscribe).toHaveBeenCalledWith('bls', 'ingest');
        expect(screen.queryByRole('link', { name: 'Bureau of Labor Statistics' })).toBeNull();
        expect(screen.getByRole('link', { name: 'SEC Filings' })).toBeInTheDocument();
    });

    it('holds a row still while its unsubscribe is on its way', async () => {
        listSubscriptions.mockResolvedValue([HELD]);

        renderSettings();

        fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));

        await waitFor(() => expect(screen.getByRole('button', { name: 'Unsubscribe' })).toBeDisabled());
    });

    it('leaves the row, and says why, when the api refuses', async () => {
        listSubscriptions.mockResolvedValue([HELD]);
        unsubscribe.mockRejectedValue(new Error('busy, try again'));

        renderSettings();

        fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('busy, try again');
        expect(screen.getByRole('button', { name: 'Unsubscribe' })).toBeEnabled();
    });

    it('points to both kinds of bell when there are none: the streams\' and the models\'', async () => {
        listSubscriptions.mockResolvedValue([]);

        renderSettings();

        expect(await screen.findByRole('link', { name: 'Stream' })).toHaveAttribute('href', '/stream');
        expect(screen.getByRole('link', { name: 'Model' })).toHaveAttribute('href', '/model');
        expect(section()).toHaveTextContent('You are not subscribed to any alarms.');
        expect(section()).toHaveTextContent('and so does each model on the Model page.');
    });

    describe('a model\'s (#255)', () => {
        it('is listed by the model\'s name, linking to its alarm page, then its alarm and when it started', async () => {
            listSubscriptions.mockResolvedValue([MODEL_HELD]);

            renderSettings();

            const model = await screen.findByRole('link', { name: 'pt-gnn' });

            expect(model).toHaveAttribute('href', '/model/pt-gnn/alarm');
            expect(section()).toHaveTextContent('pt-gnn live alarm');
            expect(section()).toHaveTextContent('since 2026-10-18');
            expect(section()).not.toHaveTextContent('undefined');
        });

        it('is listed with the streams\', in the order the api answers them', async () => {
            listSubscriptions.mockResolvedValue([HELD, MODEL_HELD]);

            renderSettings();

            await screen.findByRole('link', { name: 'pt-gnn' });

            expect(within(section()).getAllByRole('link').map((link) => link.getAttribute('href')))
                .toEqual(['/stream/bls/alarm', '/model/pt-gnn/alarm']);
        });

        it('is removed through the model\'s own call, and its row taken away', async () => {
            listSubscriptions.mockResolvedValue([HELD, MODEL_HELD]);
            unsubscribeModel.mockResolvedValue(true);

            renderSettings();

            await screen.findByRole('link', { name: 'pt-gnn' });

            const [, second] = screen.getAllByRole('button', { name: 'Unsubscribe' });

            fireEvent.click(second);

            await waitFor(() => expect(screen.queryByRole('link', { name: 'pt-gnn' })).toBeNull());
            expect(unsubscribeModel).toHaveBeenCalledWith('pt-gnn', 'live');
            expect(unsubscribe).not.toHaveBeenCalled();
            expect(screen.getByRole('link', { name: 'Bureau of Labor Statistics' })).toBeInTheDocument();
        });

        it('escapes a name the address would read otherwise', async () => {
            listSubscriptions.mockResolvedValue([{ ...MODEL_HELD, model: 'a b/c' }]);

            renderSettings();

            expect(await screen.findByRole('link', { name: 'a b/c' })).toHaveAttribute('href', '/model/a%20b%2Fc/alarm');
        });
    });

    it('keeps a stream and a model of the same name as two rows, each removed by its own call', async () => {
        //
        // a stream's key and a model's carry their kind, so the two never share
        // one -- a shared key drew one row, and took both away with one Unsubscribe
        //
        const stream = { ...HELD, stream: 'bls', alarm: 'live' };
        const model = { ...MODEL_HELD, model: 'bls' };

        listSubscriptions.mockResolvedValue([stream, model]);
        unsubscribe.mockResolvedValue(true);

        renderSettings();

        await screen.findAllByRole('button', { name: 'Unsubscribe' });

        expect(screen.getAllByRole('button', { name: 'Unsubscribe' })).toHaveLength(2);

        fireEvent.click(screen.getAllByRole('button', { name: 'Unsubscribe' })[0]);

        await waitFor(() => expect(screen.getAllByRole('button', { name: 'Unsubscribe' })).toHaveLength(1));
        expect(unsubscribe).toHaveBeenCalledWith('bls', 'live');
        expect(screen.getByRole('link', { name: 'bls' })).toHaveAttribute('href', '/model/bls/alarm');
    });

    it('leaves out a subscription that names neither a stream nor a model', async () => {
        listSubscriptions.mockResolvedValue([{ alarm: 'live', since: '2026-10-18T12:00:00Z', terms: '2026-10' }]);

        renderSettings();

        expect(await screen.findByText(/You are not subscribed to any alarms/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Unsubscribe' })).toBeNull();
    });

    it('asks the reader to sign in when there is no one signed in', async () => {
        listSubscriptions.mockResolvedValue(null);

        renderSettings();

        expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    });

    it('asks them to sign in again once the session has ended', async () => {
        //
        // null from the api is a 401: not an error, a reader who has to sign in again
        //
        listSubscriptions.mockResolvedValue([HELD]);
        unsubscribe.mockResolvedValue(null);

        renderSettings();

        fireEvent.click(await screen.findByRole('button', { name: 'Unsubscribe' }));

        expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('says so when they could not be listed', async () => {
        listSubscriptions.mockRejectedValue(new Error('busy, try again'));

        renderSettings();

        expect(await screen.findByRole('alert')).toHaveTextContent('busy, try again');
    });
});

describe('the email address', () => {
    //
    // alarms go by email, so the account api subscribes only a reader whose address
    // is verified -- and reads that from the ID token. This section shows the address
    // and whether it is verified, verifies it with a code where it is not, and
    // refreshes the session afterwards, so the token says so too.
    //
    const heading = () => screen.queryByRole('heading', { level: 4, name: 'Email address' });
    const section = () => heading().parentElement;

    //
    // the sign-in as it answers for a reader with these attributes, holding a session
    // that refreshes -- or, with `refreshes` false, one that cannot
    //
    function readerWith(attributes, { refreshes = true } = {}) {
        const user = {
            attributes: attributes,
            refreshSession: jest.fn((token, done) => (refreshes ? done(null, {}) : done(new Error('refresh failed')))),
        };

        Auth.currentAuthenticatedUser.mockResolvedValue(user);
        Auth.currentSession.mockResolvedValue({ getRefreshToken: () => 'the-refresh-token' });

        return user;
    }

    async function renderReader(attributes, options) {
        const user = readerWith(attributes, options);

        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);

        renderSettings();

        await screen.findByRole('heading', { level: 4, name: 'Email address' });
        await waitFor(() => expect(section()).not.toHaveTextContent('Checking your email address'));

        return user;
    }

    const UNVERIFIED = { sub: 'a-reader', email: 'reader@example.com', email_verified: false };
    const VERIFIED = { ...UNVERIFIED, email_verified: true };

    async function sendCode() {
        fireEvent.click(within(section()).getByRole('button', { name: 'Send a code' }));
        await within(section()).findByLabelText('Code');
    }

    async function submit(code) {
        fireEvent.change(within(section()).getByLabelText('Code'), { target: { value: code } });
        fireEvent.click(within(section()).getByRole('button', { name: 'Verify' }));
    }

    it('is not shown to a reader who is signed out', async () => {
        signedIn.mockResolvedValue(false);
        listSubscriptions.mockResolvedValue(null);

        renderSettings();

        await screen.findByRole('link', { name: 'Sign in' });
        expect(heading()).toBeNull();
        expect(Auth.currentAuthenticatedUser).not.toHaveBeenCalled();
    });

    it('comes first, ahead of the subscriptions it is needed for', async () => {
        await renderReader(VERIFIED);

        expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent))
            .toEqual(['Email address', 'Alarm subscriptions', 'MFA', 'API access']);
    });

    it('is the section the alarm page links to', async () => {
        await renderReader(VERIFIED);

        expect(section()).toHaveAttribute('id', 'email');
    });

    describe('reached by a link to it', () => {
        //
        // the section draws once the session has been read: after the browser has
        // looked for '#email' as the page loaded, and the browser does not look at all
        // when the site moves to the page itself. So the page scrolls to it. jsdom
        // scrolls nothing, and has no scrollIntoView to call, so one is put in.
        //
        const scrolled = jest.fn();
        const unscrolled = Element.prototype.scrollIntoView;

        beforeEach(() => {
            Element.prototype.scrollIntoView = function () {
                scrolled(this);
            };
        });

        afterEach(() => {
            Element.prototype.scrollIntoView = unscrolled;
            window.history.pushState({}, '', '/');
        });

        it('lands on it once it has drawn, and leaves the page be after', async () => {
            Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);
            window.history.pushState({}, '', '/reader/settings#email');

            await renderReader(UNVERIFIED);

            expect(scrolled).toHaveBeenCalledTimes(1);
            expect(scrolled).toHaveBeenCalledWith(section());

            //
            // each keystroke in the code is an update too, and none may pull the page
            // back to the section
            //
            await sendCode();
            fireEvent.change(within(section()).getByLabelText('Code'), { target: { value: '12' } });

            expect(scrolled).toHaveBeenCalledTimes(1);
        });

        it('stays at the top for a link to the page alone', async () => {
            window.history.pushState({}, '', '/reader/settings');

            await renderReader(UNVERIFIED);

            expect(scrolled).not.toHaveBeenCalled();
        });

        it('has nothing to land on for a reader who is signed out', async () => {
            window.history.pushState({}, '', '/reader/settings#email');
            signedIn.mockResolvedValue(false);
            listSubscriptions.mockResolvedValue(null);

            renderSettings();

            await screen.findByRole('link', { name: 'Sign in' });
            expect(scrolled).not.toHaveBeenCalled();
        });
    });

    it('reads the address from the sign-in, rather than from a token that may be older', async () => {
        await renderReader(VERIFIED);

        expect(Auth.currentAuthenticatedUser).toHaveBeenCalledWith({ bypassCache: true });
    });

    it('shows a verified address as verified, with nothing to do', async () => {
        await renderReader(VERIFIED);

        expect(section()).toHaveTextContent('reader@example.com');
        expect(within(section()).getByText('Verified')).toBeInTheDocument();
        expect(within(section()).queryByRole('button')).toBeNull();
        expect(within(section()).queryByLabelText('Code')).toBeNull();
    });

    it('sends a code to an address that is not verified', async () => {
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);

        await renderReader(UNVERIFIED);

        expect(within(section()).getByText('Not verified')).toBeInTheDocument();

        await sendCode();

        expect(Auth.verifyCurrentUserAttribute).toHaveBeenCalledWith('email');
        expect(section()).toHaveTextContent('A code is on its way to reader@example.com.');
    });

    it('verifies it with the code, and turns verified', async () => {
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);
        Auth.verifyCurrentUserAttributeSubmit.mockResolvedValue('SUCCESS');

        await renderReader(UNVERIFIED);
        await sendCode();
        await submit(' 123456 ');

        expect(await within(section()).findByText('Verified')).toBeInTheDocument();
        expect(Auth.verifyCurrentUserAttributeSubmit).toHaveBeenCalledWith('email', '123456');
        expect(within(section()).queryByText('Not verified')).toBeNull();
        expect(within(section()).queryByRole('button')).toBeNull();
    });

    it('refreshes the session after a verify, so the reader can subscribe at once', async () => {
        //
        // the account api reads 'email_verified' from the ID token, and the token in
        // hand says unverified until the session is refreshed
        //
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);
        Auth.verifyCurrentUserAttributeSubmit.mockResolvedValue('SUCCESS');

        const user = await renderReader(UNVERIFIED);

        await sendCode();
        await submit('123456');

        await within(section()).findByText('Verified');
        expect(user.refreshSession).toHaveBeenCalledWith('the-refresh-token', expect.any(Function));
        expect(section()).not.toHaveTextContent('Sign out and in again');
    });

    it('says to sign out and in again when the session could not be refreshed', async () => {
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);
        Auth.verifyCurrentUserAttributeSubmit.mockResolvedValue('SUCCESS');

        await renderReader(UNVERIFIED, { refreshes: false });
        await sendCode();
        await submit('123456');

        expect(await within(section()).findByText(/Sign out and in again before you subscribe/)).toBeInTheDocument();
        expect(within(section()).getByText('Verified')).toBeInTheDocument();
    });

    it.each(['CodeMismatchException', 'ExpiredCodeException'])(
        'says a code refused as %s is wrong or has expired, and offers another',
        async (code) => {
            Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);
            Auth.verifyCurrentUserAttributeSubmit.mockRejectedValue(Object.assign(new Error('no'), { code: code }));

            await renderReader(UNVERIFIED);
            await sendCode();
            await submit('000000');

            expect(await within(section()).findByRole('alert'))
                .toHaveTextContent('That code isn\'t right, or it has expired.');
            expect(within(section()).getByText('Not verified')).toBeInTheDocument();

            fireEvent.click(within(section()).getByRole('button', { name: 'Send another code' }));

            await waitFor(() => expect(Auth.verifyCurrentUserAttribute).toHaveBeenCalledTimes(2));
        }
    );

    it('says so when too many codes have been asked for', async () => {
        Auth.verifyCurrentUserAttribute.mockRejectedValue(Object.assign(new Error('no'), { code: 'LimitExceededException' }));

        await renderReader(UNVERIFIED);

        fireEvent.click(within(section()).getByRole('button', { name: 'Send a code' }));

        expect(await within(section()).findByRole('alert')).toHaveTextContent('Too many codes have been asked for.');
    });

    it('says so when a code could not be sent', async () => {
        Auth.verifyCurrentUserAttribute.mockRejectedValue(new Error('network'));

        await renderReader(UNVERIFIED);

        fireEvent.click(within(section()).getByRole('button', { name: 'Send a code' }));

        expect(await within(section()).findByRole('alert')).toHaveTextContent('A code could not be sent right now.');
    });

    it('explains an account with no address, and offers nothing', async () => {
        await renderReader({ sub: 'a-reader' });

        expect(section()).toHaveTextContent('Your account has no email address.');
        expect(section()).toHaveTextContent('can\'t be added or changed afterwards');
        expect(within(section()).queryByRole('button')).toBeNull();
    });

    it('does not take a verified flag without an address for a verified address', async () => {
        await renderReader({ sub: 'a-reader', email_verified: true });

        expect(section()).toHaveTextContent('Your account has no email address.');
    });

    it('says so when the address could not be read', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);
        Auth.currentAuthenticatedUser.mockRejectedValue(new Error('network'));

        renderSettings();

        expect(await screen.findByText('Your email address could not be read right now.')).toBeInTheDocument();
    });

    it('does not take a sign-in that read no attributes for an account with no address', async () => {
        await renderReader(undefined);

        expect(section()).toHaveTextContent('Your email address could not be read right now.');
        expect(section()).not.toHaveTextContent('Your account has no email address.');
    });

    it('sends no code that is empty, as when the field is left blank and Enter pressed', async () => {
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);

        await renderReader(UNVERIFIED);
        await sendCode();

        fireEvent.change(within(section()).getByLabelText('Code'), { target: { value: '   ' } });
        fireEvent.submit(within(section()).getByLabelText('Code').closest('form'));

        expect(within(section()).getByRole('button', { name: 'Verify' })).toBeDisabled();
        expect(Auth.verifyCurrentUserAttributeSubmit).not.toHaveBeenCalled();
    });

    it('sends no second code while the first is being checked', async () => {
        Auth.verifyCurrentUserAttribute.mockResolvedValue(undefined);

        await renderReader(UNVERIFIED);
        await sendCode();
        await submit('123456');

        fireEvent.submit(within(section()).getByLabelText('Code').closest('form'));

        expect(Auth.verifyCurrentUserAttributeSubmit).toHaveBeenCalledTimes(1);
        expect(within(section()).getByRole('button', { name: 'Verify' })).toBeDisabled();
    });
});

describe('MFA (#380)', () => {
    //
    // whether log in asks for a code from an app on the reader's phone too, with a way
    // to turn that on and off. The setup step is the real one, which sign up shares.
    //
    const heading = () => screen.queryByRole('heading', { level: 4, name: 'MFA' });
    const section = () => heading().parentElement;

    const READER = { username: 'reader', attributes: { sub: 'a-reader' } };
    const OFF = 'Log in asks for your password alone. With MFA, it also asks for a code from an app on your phone.';
    const ON = 'Log in also asks for a code from an app on your phone.';

    //
    // the page for a signed-in reader whose sign-in holds this as their MFA, with the
    // section drawn
    //
    async function renderReader(mfa) {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([HELD]);
        Auth.currentAuthenticatedUser.mockResolvedValue(READER);
        Auth.getPreferredMFA.mockResolvedValue(mfa);
        Auth.setupTOTP.mockResolvedValue('ABCDEFGH');
        Auth.verifyTotpToken.mockResolvedValue({});
        Auth.setPreferredMFA.mockResolvedValue('SUCCESS');

        renderSettings();

        await screen.findByRole('heading', { level: 4, name: 'MFA' });
        await waitFor(() => expect(section()).not.toHaveTextContent('Checking whether MFA is on'));
    }

    const press = (name) => fireEvent.click(within(section()).getByRole('button', { name: name }));

    async function setUp() {
        press('Set up MFA');
        await within(section()).findByLabelText('The 6-digit code the app shows');
    }

    function submit(code) {
        fireEvent.change(within(section()).getByLabelText('The 6-digit code the app shows'), { target: { value: code } });
        press('Turn on MFA');
    }

    function expectOff() {
        expect(within(section()).getByText('Off')).not.toHaveClass('account-email-verified');
        expect(section()).toHaveTextContent(OFF);
        expect(within(section()).getAllByRole('button').map((button) => button.textContent)).toEqual(['Set up MFA']);
    }

    function expectOn() {
        //
        // green, as an email address that is verified is
        //
        expect(within(section()).getByText('On')).toHaveClass('account-email-state', 'account-email-verified');
        expect(section()).toHaveTextContent(ON);
        expect(within(section()).getAllByRole('button').map((button) => button.textContent)).toEqual(['Turn off MFA']);
    }

    it('is not shown to a reader who is signed out, and nothing is asked', async () => {
        signedIn.mockResolvedValue(false);
        listSubscriptions.mockResolvedValue(null);

        renderSettings();

        await screen.findByRole('link', { name: 'Sign in' });
        expect(heading()).toBeNull();
        expect(Auth.currentAuthenticatedUser).not.toHaveBeenCalled();
        expect(Auth.getPreferredMFA).not.toHaveBeenCalled();
    });

    it('says it is checking, and offers nothing, until it is known', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);

        renderSettings();

        await screen.findByRole('heading', { level: 4, name: 'MFA' });
        expect(section()).toHaveTextContent('Checking whether MFA is on\u2026');
        expect(within(section()).queryByRole('button')).toBeNull();
    });

    it('says so when it could not be read, and offers nothing', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);
        Auth.currentAuthenticatedUser.mockResolvedValue(READER);
        Auth.getPreferredMFA.mockRejectedValue(new Error('network'));

        renderSettings();

        expect(await screen.findByText('Whether MFA is on could not be read right now.')).toHaveAttribute('role', 'alert');
        expect(within(section()).queryByRole('button')).toBeNull();
        expect(within(section()).queryByText('Off')).toBeNull();
        expect(within(section()).queryByText('On')).toBeNull();
    });

    it('says it is off, and offers to set it up', async () => {
        await renderReader('NOMFA');

        expectOff();
        expect(Auth.setupTOTP).not.toHaveBeenCalled();
    });

    it('says it is on, and offers to turn it off', async () => {
        await renderReader('SOFTWARE_TOKEN_MFA');

        expectOn();
    });

    it('is set up with the step sign up has, then says it is on', async () => {
        await renderReader('NOMFA');
        await setUp();

        expect(within(section()).queryByText('Off')).toBeNull();
        expect(within(section()).getAllByRole('button').map((button) => button.textContent))
            .toEqual(['Turn on MFA', 'Cancel']);

        submit('123 456');

        await within(section()).findByText('On');
        expectOn();
        expect(Auth.verifyTotpToken).toHaveBeenCalledWith(READER, '123456');
        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'TOTP']]);
    });

    it('stays in the setup step after a wrong code, with MFA still off', async () => {
        await renderReader('NOMFA');
        Auth.verifyTotpToken.mockRejectedValue(Object.assign(new Error('no'), { code: 'EnableSoftwareTokenMFAException' }));
        await setUp();

        submit('000000');

        expect(await within(section()).findByRole('alert'))
            .toHaveTextContent('That code isn’t right. Try the one the app shows now.');
        expect(within(section()).queryByText('On')).toBeNull();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    it('goes back to off on Cancel, having turned nothing on', async () => {
        await renderReader('NOMFA');
        await setUp();

        press('Cancel');

        await within(section()).findByText('Off');
        expectOff();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    //
    // the sign-in turned it on, its answer was lost, and nor could it be asked right then:
    // all the setup step can say is that it didn't work. See mfa.js.
    //
    async function lose() {
        await renderReader('NOMFA');
        await setUp();
        Auth.setPreferredMFA.mockRejectedValue(new Error('network'));
        Auth.getPreferredMFA.mockRejectedValue(new Error('network'));

        submit('123456');

        expect(await within(section()).findByRole('alert')).toHaveTextContent('That didn’t work right now. Try again.');
    }

    it('says it is on after Cancel, when it was turned on after all', async () => {
        await lose();
        Auth.getPreferredMFA.mockResolvedValue('SOFTWARE_TOKEN_MFA');

        press('Cancel');

        await within(section()).findByText('On');
        expectOn();
    });

    it('does not say it is off after Cancel, when that is not known', async () => {
        await lose();

        press('Cancel');

        expect(section()).toHaveTextContent('Checking whether MFA is on\u2026');
        expect(await within(section()).findByRole('alert')).toHaveTextContent('Whether MFA is on could not be read right now.');
        expect(within(section()).queryByText('Off')).toBeNull();
    });

    it('is turned off, then says it is off', async () => {
        await renderReader('SOFTWARE_TOKEN_MFA');

        press('Turn off MFA');

        await within(section()).findByText('Off');
        expectOff();
        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'NOMFA']]);
    });

    it.each([
        ['off', 'NOMFA', ['on', 'off', 'on']],
        ['on', 'SOFTWARE_TOKEN_MFA', ['off', 'on', 'off']],
    ])('goes each way from %s, and back, asking whether it is on just once', async (name, mfa, turns) => {
        await renderReader(mfa);

        for (const turn of turns) {
            if (turn === 'on') {
                await setUp();
                submit('123456');
                await within(section()).findByText('On');
                expectOn();
            } else {
                press('Turn off MFA');
                await within(section()).findByText('Off');
                expectOff();
            }
        }

        expect(Auth.setPreferredMFA.mock.calls.map(([, held]) => (held === 'TOTP' ? 'on' : 'off'))).toEqual(turns);
        expect(Auth.getPreferredMFA).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['when the sign-in does not answer', undefined, 'That didn’t work right now. Try again.'],
        ['after too many tries', 'LimitExceededException', 'Too many tries. Wait a while, then try again.'],
    ])('is still on, and says why, %s', async (name, code, message) => {
        await renderReader('SOFTWARE_TOKEN_MFA');
        Auth.setPreferredMFA.mockRejectedValueOnce(Object.assign(new Error('no'), { code: code }));

        press('Turn off MFA');

        expect(await within(section()).findByRole('alert')).toHaveTextContent(message);
        expectOn();

        //
        // and what went wrong is gone as soon as they try again
        //
        press('Turn off MFA');

        expect(within(section()).queryByRole('alert')).toBeNull();
        await within(section()).findByText('Off');
        expectOff();
    });

    it('is turned off by one press, however many are made while that is on its way', async () => {
        await renderReader('SOFTWARE_TOKEN_MFA');
        Auth.setPreferredMFA.mockImplementation(pending);

        press('Turn off MFA');
        press('Turn off MFA');

        await waitFor(() => expect(Auth.setPreferredMFA).toHaveBeenCalled());
        expect(within(section()).getByRole('button', { name: 'Turn off MFA' })).toBeDisabled();
        expect(Auth.setPreferredMFA).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['on', 'SOFTWARE_TOKEN_MFA', async () => {}],
        ['off', 'NOMFA', async () => {}],
        ['being set up', 'NOMFA', setUp],
    ])('is taken away once the session has ended, while it is %s', async (name, mfa, arrange) => {
        await renderReader(mfa);
        await arrange();
        unsubscribe.mockResolvedValue(null);

        fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));

        await screen.findByRole('link', { name: 'Sign in' });
        expect(heading()).toBeNull();
    });
});

//
// an ID token as the sign-in issues one: three base64url parts, the middle one its
// claims. The page reads 'exp' from it, and nothing else.
//
function tokenExpiring(exp) {
    const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

    return `${part({ alg: 'RS256', kid: 'key' })}.${part({ sub: 'a-reader', exp: exp })}.signature`;
}

// 2026-09-27T01:00:00Z
const EXPIRES = 1790470800;
const TOKEN = tokenExpiring(EXPIRES);

describe('API access', () => {
    //
    // the reader's ID token, for calling the account api from a script. Hidden until
    // asked for, read fresh when it is, held only while it shows, and offered only to
    // a reader who is signed in.
    //
    const heading = () => screen.queryByRole('heading', { level: 4, name: 'API access' });
    const shown = () => document.querySelector('.account-token');

    //
    // the page for a signed-in reader, with the section drawn
    //
    async function renderSignedIn() {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue([]);
        readerToken.mockResolvedValue(TOKEN);

        renderSettings();

        await screen.findByRole('heading', { level: 4, name: 'API access' });
        await screen.findByRole('link', { name: 'Stream' });
    }

    async function showToken() {
        fireEvent.click(screen.getByRole('button', { name: 'Show token' }));
        await waitFor(() => expect(shown()).not.toBeNull());
    }

    afterEach(() => {
        delete navigator.clipboard;
    });

    it('gives all of itself to one press, in Safari too (#380)', () => {
        //
        // Safari knows the property by its own name alone, and has the last of the two it knows
        //
        const styles = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_account.scss'), 'utf8');
        const [rule] = /\.account-token \{[^}]*\}/.exec(styles);

        expect(rule).toMatch(/-webkit-user-select: all;\s+user-select: all;/);
    });

    it('is not offered to a reader who is signed out', async () => {
        signedIn.mockResolvedValue(false);
        listSubscriptions.mockResolvedValue(null);

        renderSettings();

        await screen.findByRole('link', { name: 'Sign in' });
        expect(heading()).toBeNull();
        expect(screen.queryByRole('button', { name: 'Show token' })).toBeNull();
    });

    it('keeps the token hidden until it is asked for', async () => {
        await renderSignedIn();

        expect(shown()).toBeNull();
        expect(document.body.textContent).not.toContain(TOKEN);
        expect(readerToken).not.toHaveBeenCalled();
    });

    it('reads a current token when asked, and shows it', async () => {
        await renderSignedIn();
        await showToken();

        expect(shown()).toHaveTextContent(TOKEN);
        expect(readerToken).toHaveBeenCalledTimes(1);
    });

    it('warns that the token is as good as a password', async () => {
        await renderSignedIn();

        expect(within(heading().parentElement).getByText(/Treat it like a password/))
            .toHaveTextContent('anyone holding it can act as you on the account API until it expires');
    });

    it('links the account api\'s page, which says how to use it', async () => {
        await renderSignedIn();

        expect(within(heading().parentElement).getByRole('link', { name: 'account API' }))
            .toHaveAttribute('href', 'https://jeff1evesque.github.io/jefflevesque.com/api/account/');
    });

    it('copies the token to the clipboard', async () => {
        const writeText = jest.fn(() => Promise.resolve());

        navigator.clipboard = { writeText: writeText };

        await renderSignedIn();
        await showToken();

        fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

        expect(await screen.findByRole('status')).toHaveTextContent('Copied.');
        expect(writeText).toHaveBeenCalledWith(TOKEN);
    });

    it.each([
        ['a clipboard that refuses', () => { navigator.clipboard = { writeText: () => Promise.reject(new Error('denied')) }; }],
        ['no clipboard at all', () => {}],
    ])('says to copy it by hand, with %s', async (name, arrange) => {
        arrange();

        await renderSignedIn();
        await showToken();

        fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Select it, and copy it yourself.');
    });

    it('says when it expires, in local time, read from the token itself', async () => {
        await renderSignedIn();
        await showToken();

        const local = new Date(EXPIRES * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

        expect(document.querySelector('.account-token-expiry')).toHaveTextContent(`Expires ${local}`);
    });

    it('says so when it cannot read the expiry from the token', async () => {
        await renderSignedIn();
        readerToken.mockResolvedValue('not-a-token');
        await showToken();

        expect(document.querySelector('.account-token-expiry'))
            .toHaveTextContent('When it expires could not be read from it.');
    });

    it('hides it again, and reads a fresh one the next time it is asked for', async () => {
        await renderSignedIn();
        await showToken();

        fireEvent.click(screen.getByRole('button', { name: 'Hide' }));

        expect(shown()).toBeNull();
        expect(document.body.textContent).not.toContain(TOKEN);

        await showToken();

        expect(readerToken).toHaveBeenCalledTimes(2);
    });

    it('keeps it in no storage', async () => {
        await renderSignedIn();
        await showToken();

        const stored = [localStorage, sessionStorage].flatMap((storage) => Object.keys(storage)
            .map((key) => `${key}=${storage.getItem(key)}`));

        stored.forEach((entry) => expect(entry).not.toContain(TOKEN));
    });

    it('is taken away when the session has ended by the time the token is asked for', async () => {
        await renderSignedIn();
        readerToken.mockResolvedValue(null);

        fireEvent.click(screen.getByRole('button', { name: 'Show token' }));

        await waitFor(() => expect(heading()).toBeNull());
    });

    it('is taken away when the subscriptions come back signed out', async () => {
        signedIn.mockResolvedValue(true);
        listSubscriptions.mockResolvedValue(null);

        renderSettings();

        await screen.findByRole('link', { name: 'Sign in' });
        await waitFor(() => expect(heading()).toBeNull());
    });
});

describe('kindOf and keyOf (#255)', () => {
    it('tell a model\'s subscription from a stream\'s by the name each carries', () => {
        expect(kindOf(HELD)).toBe('stream');
        expect(kindOf(MODEL_HELD)).toBe('model');
        expect(kindOf({ alarm: 'live' })).toBeNull();
        expect(kindOf(null)).toBeNull();
    });

    it('key each by its kind, so a stream and a model of one name never share a key', () => {
        expect(keyOf(HELD)).toBe('stream/bls/ingest');
        expect(keyOf(MODEL_HELD)).toBe('model/pt-gnn/live');
        expect(keyOf({ ...HELD, alarm: 'live' })).not.toBe(keyOf({ ...MODEL_HELD, model: 'bls' }));
    });
});

describe('expiryOf', () => {
    it('reads the expiry from the token\'s claims', () => {
        expect(expiryOf(TOKEN)).toEqual(new Date(EXPIRES * 1000));
    });

    it('reads claims whose base64url needs padding, and holds - and _', () => {
        //
        // base64url drops the padding and swaps '+' and '/' for '-' and '_'
        //
        const claims = { exp: EXPIRES, name: '>>>???' };
        const part = Buffer.from(JSON.stringify(claims)).toString('base64url');

        expect(part).toMatch(/[-_]/);
        expect(expiryOf(`header.${part}.signature`)).toEqual(new Date(EXPIRES * 1000));
    });

    it.each([
        ['no claims at all', 'no-dots'],
        ['claims that are not json', 'a.bm90IGpzb24.c'],
        ['claims with no expiry', `a.${Buffer.from('{"sub":"x"}').toString('base64url')}.c`],
        ['nothing', undefined],
    ])('is null for %s', (name, token) => {
        expect(expiryOf(token)).toBeNull();
    });
});

describe('what the pages do NOT do', () => {
    it('the profile page ignores every prop it is given', () => {
        //
        // the route is '/:user', so the username is available in the url -- but the
        // page reads neither params nor props, so it renders the same whoever's
        // profile was asked for
        //
        const { container: bare } = render(<AccountLayout />);
        const { container: withProps } = render(
            <AccountLayout user={{ name: 'jeff' }} effects={{ spinner: true }} />
        );

        expect(withProps.innerHTML).toBe(bare.innerHTML);
    });

    it('the settings page ignores every prop it is given, reading the reader from the token', () => {
        const { container: bare } = renderSettings();
        const { container: withProps } = renderSettings({ user: { name: 'jeff' }, effects: { spinner: true } });

        expect(withProps.innerHTML).toBe(bare.innerHTML);
        expect(listSubscriptions).toHaveBeenCalledWith();
    });

    it('the profile page never shows the error fallback for its own content', () => {
        render(<AccountLayout />);

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(screen.queryByText('Something went wrong:')).not.toBeInTheDocument();
    });

    it.each([
        ['AccountLayout', () => render(<AccountLayout />), 'My Profile', 'Content'],
        ['SettingsLayout', () => renderSettings(), 'My Settings', 'Alarm subscriptions'],
    ])('%s keeps its heading outside the error boundary', (label, draw, heading, body) => {
        //
        // the boundary wraps the body only, so a failure there replaces the body and
        // leaves the visitor with a titled page rather than a blank one
        //
        const { container } = draw();
        const title = screen.getByRole('heading', { level: 1, name: heading });

        expect(container.querySelector('.account')).toContainElement(title);
        expect(title.nextSibling).toHaveTextContent(body);
    });
});
