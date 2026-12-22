/**
 * webform.test.jsx: the registration form.
 *
 * Replaces __tests__/content/register.test.jsx, which could not be repaired:
 * it imported '../../../../src/jsx/import/content/register.jsx', and there is no
 * 'content/register.jsx' in this codebase at all any more -- registration moved
 * to layout/register/, so the old file named a component that no longer exists
 * rather than merely a stale path.
 *
 * What is covered is the part with consequences: the form validates before it
 * signs anybody up. The three validators it calls (valid-string, valid-email,
 * valid-password) are unit tested separately; what matters here is that the form
 * actually consults them and refuses to call Auth when they say no.
 *
 * Note: that gate is new. These tests previously recorded its ABSENCE -- see the
 *       comment above 'submission is gated on client-side validation' for what
 *       changed and why the check reads the values rather than the flags.
 *
 * And where a finished sign-up leads: to the reader's own page, or first to the step
 * that sets up MFA, for one who ticked its box (#380). The step takes the form's place
 * on the page, so those cases draw all of the page, register.jsx.
 *
 * Note: '@aws-amplify/auth' is mocked -- it is the network boundary. The setup step is
 *       the real one, and what it does with a wrong code is held in its own suite.
 *
 * Note: the component renders react-router's Navigate, so it needs a router.
 */

import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { combineReducers, createStore } from 'redux';

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        signUp: jest.fn(),
        signIn: jest.fn(),
        currentAuthenticatedUser: jest.fn(),
        setupTOTP: jest.fn(),
        verifyTotpToken: jest.fn(),
        setPreferredMFA: jest.fn(),
    },
}));

import Auth from '@aws-amplify/auth';
import RegisterForm from '../../../import/layout/register/content/webform.jsx';
import RegisterLayout from '../../../import/layout/register/register.jsx';
import layout from '../../../import/redux/reducer/layout.jsx';
import user from '../../../import/redux/reducer/login.jsx';
import page from '../../../import/redux/reducer/page.jsx';

const NAME = 'jeff';
const EMAIL = 'jeff@example.com';
const PASSWORD = 'Abcdefghi1';

function setup() {
    const dispatchLayout = jest.fn();
    const dispatchSpinner = jest.fn();

    const utils = render(
        <MemoryRouter>
            <RegisterForm
                dispatchLayout={dispatchLayout}
                dispatchSpinner={dispatchSpinner}
            />
        </MemoryRouter>
    );

    return { ...utils, dispatchLayout, dispatchSpinner };
}

function fields() {
    return {
        name: document.querySelector('[name="user[name]"]'),
        email: document.querySelector('[name="user[email]"]'),
        password: document.querySelector('[name="user[password]"]'),
        submit: document.querySelector('[type="submit"]'),
    };
}

async function fill({ name = NAME, email = EMAIL, password = PASSWORD } = {}) {
    const f = fields();
    if (name) await userEvent.type(f.name, name);
    if (email) await userEvent.type(f.email, email);
    if (password) await userEvent.type(f.password, password);
}

//
// where the reader is
//
function Where() {
    return <output data-testid='where'>{useLocation().pathname}</output>;
}

const where = () => screen.getByTestId('where').textContent;

beforeEach(() => {
    jest.clearAllMocks();
});

describe('rendering', () => {
    it('renders the name field', () => {
        setup();

        expect(fields().name).toBeInTheDocument();
    });

    it('renders the email field', () => {
        setup();

        expect(fields().email).toBeInTheDocument();
    });

    it('says the email is optional, and what leaving it out means', () => {
        //
        // the alarms go to it, and it can't be added later, so the form says so while
        // the box is there to type it in (#378)
        //
        setup();

        const group = fields().email.closest('.form-group');

        expect(group.querySelector('.form-label').textContent).toBe('Email address (optional)');
        expect(group.querySelector('.note').textContent)
            .toBe('Want email alarms? Add it now. You can’t add it later.');
    });

    it('renders the password field, masked', () => {
        setup();

        expect(fields().password).toBeInTheDocument();
        expect(fields().password).toHaveAttribute('type', 'password');
    });

    it('renders a submit control', () => {
        setup();

        expect(fields().submit).toBeInTheDocument();
        expect(fields().submit).toHaveValue('Create an account');
    });

    it('says what MFA means at log in, under its box', () => {
        //
        // in the look of the form's other notes (#380)
        //
        setup();

        const box = screen.getByLabelText('Enable MFA');
        const note = box.closest('.form-group-mui').nextElementSibling;

        expect(box).not.toBeChecked();
        expect(note).toHaveClass('note');
        expect(note.textContent).toBe('Log in will also ask for a code from an app on your phone.');
    });
});

describe('the labels (#380)', () => {
    it.each([
        ['Username', 'name'],
        ['Email address (optional)', 'email'],
        ['Password', 'password'],
    ])('%s names its box, and pressing it puts the cursor there', async (label, field) => {
        setup();

        expect(screen.getByLabelText(label)).toBe(fields()[field]);

        await userEvent.click(screen.getByText(label));

        expect(fields()[field]).toHaveFocus();
    });
});

describe('typing', () => {
    it('every field is controlled and reflects what was typed', async () => {
        setup();

        await fill();

        expect(fields().name).toHaveValue(NAME);
        expect(fields().email).toHaveValue(EMAIL);
        expect(fields().password).toHaveValue(PASSWORD);
    });
});

describe('validation', () => {
    it('a complete, valid form reaches Auth.signUp', async () => {
        Auth.signUp.mockResolvedValue({ user: { username: NAME } });
        setup();

        await fill();
        await userEvent.click(fields().submit);

        await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
    });

    it('passes the typed values through to signUp', async () => {
        Auth.signUp.mockResolvedValue({ user: { username: NAME } });
        setup();

        await fill();
        await userEvent.click(fields().submit);

        await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
        const payload = JSON.stringify(Auth.signUp.mock.calls[0][0]);
        expect(payload).toContain(NAME);
        expect(payload).toContain(EMAIL);
    });

    //
    // Note: the 'invalid' class lands on the field's LABEL rather than on the
    //       input, so these query '.form-label.invalid' rather than the control.
    //
    it('marks a malformed email invalid as it is typed', async () => {
        //
        // the validators DO run, on change, and drive the field styling. This is
        // the part that works, and it is what the tests below contrast against.
        //
        setup();

        expect(document.querySelectorAll('.form-label.invalid')).toHaveLength(0);

        await userEvent.type(fields().email, 'not-an-email');

        expect(document.querySelectorAll('.form-label.invalid').length).toBeGreaterThan(0);
    });

    it('unmarks the email once it is cleared, and marks a malformed one again', async () => {
        //
        // an empty email is fine to submit, so its label has nothing to say. It used to
        // be marked all the same, once an address had been typed and taken out (#378)
        //
        setup();

        const label = fields().email.closest('.form-group').querySelector('.form-label');

        await userEvent.type(fields().email, EMAIL);
        await userEvent.clear(fields().email);

        expect(fields().email).toHaveValue('');
        expect(label).not.toHaveClass('invalid');

        await userEvent.type(fields().email, 'not-an-email');

        expect(label).toHaveClass('invalid');

        await userEvent.clear(fields().email);

        expect(label).not.toHaveClass('invalid');
    });

    it('marks a password below the policy invalid as it is typed', async () => {
        setup();

        await userEvent.type(fields().password, 'short1A');

        expect(document.querySelectorAll('.form-label.invalid').length).toBeGreaterThan(0);
    });

    it('a compliant password and valid email leave nothing marked invalid', async () => {
        setup();

        await fill();

        expect(document.querySelectorAll('.form-label.invalid')).toHaveLength(0);
    });

    //
    // These four cases used to document a defect: the three validators were
    // consulted only by the onInput handlers, purely to drive the 'invalid' css
    // class and the inline notes. handleSubmit read none of them and went
    // straight to Auth.signUp, so the field turned red and the form submitted
    // anyway -- the password policy was enforced by Cognito alone, and every
    // rejected attempt cost a network round trip.
    //
    // handleSubmit now calls validate() first and returns early when it fails,
    // so they assert the opposite. validate() re-checks the VALUES rather than
    // the 'validated_*' flags, because those flags start true and are only
    // written on input -- an untouched form would otherwise sail through.
    //
    describe('submission is gated on client-side validation', () => {
        it('an empty form never reaches Auth', async () => {
            setup();

            await userEvent.click(fields().submit);

            expect(Auth.signUp).not.toHaveBeenCalled();
        });

        it('an empty form is marked invalid rather than silently ignored', async () => {
            //
            // rejecting the submission is only half of it -- the visitor has to
            // be told which fields are the problem. An untouched form starts
            // with nothing marked, so this also proves validate() writes the
            // flags rather than only returning false.
            //
            setup();

            expect(document.querySelectorAll('.form-label.invalid')).toHaveLength(0);

            await userEvent.click(fields().submit);

            expect(document.querySelectorAll('.form-label.invalid').length).toBeGreaterThan(0);
        });

        it('a malformed email never reaches Auth', async () => {
            setup();

            await fill({ email: 'not-an-email' });
            await userEvent.click(fields().submit);

            expect(Auth.signUp).not.toHaveBeenCalled();
        });

        it('a password below the policy never reaches Auth', async () => {
            setup();

            await fill({ password: 'short1A' });
            await userEvent.click(fields().submit);

            expect(Auth.signUp).not.toHaveBeenCalled();
        });

        it('a missing name never reaches Auth', async () => {
            setup();

            await fill({ name: '' });
            await userEvent.click(fields().submit);

            expect(Auth.signUp).not.toHaveBeenCalled();
        });

        it('never raises the spinner for a submission it refuses', async () => {
            //
            // the gate sits ABOVE the dispatchSpinner call, so a rejected form
            // does not flash a loading state for a request that was never made.
            //
            const { dispatchSpinner } = setup();

            await userEvent.click(fields().submit);

            expect(dispatchSpinner).not.toHaveBeenCalled();
        });

        it('accepts a signup with no email at all, which stays optional', async () => {
            //
            // handleSubmit spreads the email attribute in only when it is
            // truthy, so a blank email is a supported signup rather than an
            // invalid one -- validate() has to agree, or the gate would forbid
            // what the request already handles.
            //
            Auth.signUp.mockResolvedValue({ user: { username: NAME } });
            setup();

            await fill({ email: '' });
            await userEvent.click(fields().submit);

            await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
            expect(Auth.signUp.mock.calls[0][0].attributes).toEqual({});
        });

        it('accepts one whose email was typed and then cleared, and sends none', async () => {
            Auth.signUp.mockResolvedValue({ user: { username: NAME } });
            setup();

            await fill();
            await userEvent.clear(fields().email);
            await userEvent.click(fields().submit);

            await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
            expect(Auth.signUp.mock.calls[0][0].attributes).toEqual({});
        });

        it('takes a space after the name or the email, as a phone\'s keyboard adds, for no part of it', async () => {
            Auth.signUp.mockResolvedValue({ user: { username: NAME } });
            setup();

            await fill({ name: `${NAME} `, email: `${EMAIL} ` });
            await userEvent.click(fields().submit);

            await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
            expect(Auth.signUp.mock.calls[0][0].username).toBe(NAME);
            expect(Auth.signUp.mock.calls[0][0].attributes).toEqual({ email: EMAIL });
        });

        it('takes an email of nothing but a space for none', async () => {
            Auth.signUp.mockResolvedValue({ user: { username: NAME } });
            setup();

            await fill({ email: ' ' });
            await userEvent.click(fields().submit);

            await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
            expect(Auth.signUp.mock.calls[0][0].attributes).toEqual({});
        });

        it('lets the form be corrected and submitted after a refusal', async () => {
            //
            // the gate must not latch: a rejected attempt leaves the form usable,
            // and fixing the offending field allows the next submission through.
            //
            Auth.signUp.mockResolvedValue({ user: { username: NAME } });
            setup();

            await fill({ password: 'short1A' });
            await userEvent.click(fields().submit);
            expect(Auth.signUp).not.toHaveBeenCalled();

            await userEvent.clear(fields().password);
            await userEvent.type(fields().password, PASSWORD);
            await userEvent.click(fields().submit);

            await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
            expect(Auth.signUp.mock.calls[0][0].password).toBe(PASSWORD);
        });
    });
});

describe('a finished sign-up (#378)', () => {
    //
    // the form at its own address, as main-route.jsx mounts it. A router with no
    // routes would take an address missing its slash for a whole one, and hide
    // that the reader is sent to a page under /register, where there is none
    //
    function mount() {
        const dispatchLogin = jest.fn();
        const dispatchSpinner = jest.fn();

        render(
            <MemoryRouter initialEntries={['/register']}>
                <Routes>
                    <Route
                        path='/register'
                        element={(
                            <RegisterForm
                                dispatchLayout={jest.fn()}
                                dispatchLogin={dispatchLogin}
                                dispatchSpinner={dispatchSpinner}
                            />
                        )}
                    />
                    <Route path='*' element={null} />
                </Routes>
                <Where />
            </MemoryRouter>
        );

        return { dispatchLogin, dispatchSpinner };
    }

    beforeEach(() => {
        sessionStorage.clear();
        Auth.signUp.mockResolvedValue({ user: { username: NAME } });
        Auth.signIn.mockResolvedValue({ username: NAME });
    });

    afterEach(() => {
        sessionStorage.clear();
        Auth.signIn.mockReset();
    });

    it.each([
        ['an email', EMAIL],
        ['no email', ''],
    ])('with %s, takes the reader to their own page, signed in as log in leaves them', async (_, email) => {
        const { dispatchLogin } = mount();

        await fill({ email });
        await userEvent.click(fields().submit);

        await waitFor(() => expect(where()).toBe(`/${NAME}`));
        expect(dispatchLogin).toHaveBeenCalledWith({ type: 'LOGGED-IN', user: { name: NAME } });
        expect(sessionStorage.getItem('username')).toBe(NAME);
    });

    it('leaves the reader on the form, signed out, where the name is taken', async () => {
        Auth.signUp.mockRejectedValue(Object.assign(new Error('taken'), { code: 'UsernameExistsException' }));

        const { dispatchLogin, dispatchSpinner } = mount();

        await fill();
        await userEvent.click(fields().submit);

        await waitFor(() => expect(dispatchSpinner).toHaveBeenLastCalledWith({ type: 'SET-SPINNER', spinner: false }));
        expect(where()).toBe('/register');
        expect(fields().submit).toBeInTheDocument();
        expect(dispatchLogin).not.toHaveBeenCalled();
        expect(sessionStorage.getItem('username')).toBeNull();
    });

    it('says the account is ready, and where to log in, where it was made but can\'t be signed in (#380)', async () => {
        //
        // the form said nothing, and pressed again, that the name is taken: by the account
        // the reader had just made
        //
        Auth.signIn.mockRejectedValue(new Error('no answer'));

        const { dispatchLogin, dispatchSpinner } = mount();

        await fill();
        await userEvent.click(fields().submit);

        expect(await screen.findByRole('alert'))
            .toHaveTextContent('Your account is ready, but we couldn’t log you in. Log in to use it.');
        expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
        expect(fields().submit).not.toBeInTheDocument();
        await waitFor(() => expect(dispatchSpinner).toHaveBeenLastCalledWith({ type: 'SET-SPINNER', spinner: false }));
        expect(dispatchLogin).not.toHaveBeenCalled();
        expect(sessionStorage.getItem('username')).toBeNull();
    });
});

describe('a sign-up with the MFA box ticked (#380)', () => {
    const READER = { username: NAME };
    const KEY = 'ABCDEFGH';

    //
    // the page at its own address, over the store the header reads who is signed in from
    //
    function mount() {
        const store = createStore(combineReducers({ user, page, layout }), { user: { name: 'anonymous' } });

        render(
            <Provider store={store}>
                <MemoryRouter initialEntries={['/register']}>
                    <Routes>
                        <Route path='/register' element={<RegisterLayout />} />
                        <Route path='*' element={null} />
                    </Routes>
                    <Where />
                </MemoryRouter>
            </Provider>
        );

        return store;
    }

    const box = () => screen.getByLabelText('Enable MFA');
    const headings = () => screen.queryAllByRole('heading').map((heading) => heading.textContent);
    const press = (name) => userEvent.click(screen.getByRole('button', { name }));

    //
    // sign up, pressing the box as often as asked
    //
    async function signUp({ presses = 1 } = {}) {
        await fill();

        for (let at = 0; at < presses; at += 1) {
            await userEvent.click(box());
        }

        await press('Create an account');
    }

    //
    // everything the site asks the sign-in about MFA
    //
    function expectNothingAsked() {
        expect(Auth.currentAuthenticatedUser).not.toHaveBeenCalled();
        expect(Auth.setupTOTP).not.toHaveBeenCalled();
        expect(Auth.verifyTotpToken).not.toHaveBeenCalled();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    }

    beforeEach(() => {
        sessionStorage.clear();
        Auth.signUp.mockResolvedValue({ user: READER });
        Auth.signIn.mockResolvedValue(READER);
        Auth.currentAuthenticatedUser.mockResolvedValue(READER);
        Auth.setupTOTP.mockResolvedValue(KEY);
        Auth.verifyTotpToken.mockResolvedValue({});
        Auth.setPreferredMFA.mockResolvedValue('SUCCESS');
    });

    afterEach(() => {
        sessionStorage.clear();
        Object.values(Auth).forEach((ask) => ask.mockReset());
    });

    it('leads to the setup step, in place of the form and what an account gets', async () => {
        mount();

        expect(headings()).toContain('What a free account gets you');

        await signUp();

        expect(await screen.findByLabelText('The 6-digit code the app shows')).toBeInTheDocument();
        expect(document.querySelector('.mfa-setup-key').textContent).toBe(KEY);
        expect(headings()).toEqual(['Set up MFA']);
        expect(fields().name).not.toBeInTheDocument();
        expect(document.querySelector('.account-type')).not.toBeInTheDocument();
        expect(where()).toBe('/register');
    });

    it('has the reader signed in by then, as their account is made', async () => {
        const store = mount();

        await signUp();
        await screen.findByRole('button', { name: 'Turn on MFA' });

        expect(store.getState().user).toEqual({ name: NAME });
        expect(sessionStorage.getItem('username')).toBe(NAME);
        expect(store.getState().page.effects.spinner).toBe(false);
    });

    it('goes on to the reader\'s own page once a code turns MFA on', async () => {
        mount();

        await signUp();
        await userEvent.type(await screen.findByLabelText('The 6-digit code the app shows'), '123456');

        expect(where()).toBe('/register');

        await press('Turn on MFA');

        await waitFor(() => expect(where()).toBe(`/${NAME}`));
        expect(Auth.verifyTotpToken).toHaveBeenCalledWith(READER, '123456');
        expect(Auth.setPreferredMFA).toHaveBeenCalledWith(READER, 'TOTP');
    });

    it('goes on to it too for one who skips the step, with MFA off', async () => {
        const store = mount();

        await signUp();
        await screen.findByRole('button', { name: 'Turn on MFA' });
        await press('Skip for now');

        await waitFor(() => expect(where()).toBe(`/${NAME}`));
        expect(store.getState().user).toEqual({ name: NAME });
        expect(Auth.verifyTotpToken).not.toHaveBeenCalled();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    it.each([
        ['left empty', 0],
        ['ticked, and then emptied', 2],
    ])('goes straight there with the box %s, and asks nothing about MFA', async (_, presses) => {
        const store = mount();

        await signUp({ presses });

        await waitFor(() => expect(where()).toBe(`/${NAME}`));
        expect(store.getState().user).toEqual({ name: NAME });
        expect(sessionStorage.getItem('username')).toBe(NAME);
        expectNothingAsked();
    });

    it('takes up the step again, with the same key, on a page loaded afresh', async () => {
        //
        // as a phone may on the way back from the app, which has that key by then. A page
        // that is loaded afresh takes nothing down first, so what it kept is put back here
        //
        mount();
        await signUp();
        await screen.findByLabelText('The 6-digit code the app shows');
        const held = sessionStorage.getItem('mfa-setup');
        cleanup();
        sessionStorage.setItem('mfa-setup', held);
        Auth.setupTOTP.mockResolvedValue('HGFEDCBA');

        mount();

        expect(headings()).toEqual(['Set up MFA']);
        await userEvent.type(await screen.findByLabelText('The 6-digit code the app shows'), '123456');
        expect(document.querySelector('.mfa-setup-key').textContent).toBe(KEY);
        expect(Auth.setupTOTP).toHaveBeenCalledTimes(1);

        await press('Turn on MFA');

        await waitFor(() => expect(where()).toBe(`/${NAME}`));
        expect(Auth.setPreferredMFA).toHaveBeenCalledWith(READER, 'TOTP');
    });

    it('never gets to the step where the new account can\'t be signed in', async () => {
        Auth.signIn.mockRejectedValue(new Error('no answer'));

        const store = mount();

        await signUp();

        expect(await screen.findByRole('alert')).toHaveTextContent('Your account is ready');
        expect(headings()).not.toContain('Set up MFA');
        expect(store.getState().user).toEqual({ name: 'anonymous' });
        expect(sessionStorage.getItem('username')).toBeNull();
        expectNothingAsked();
    });

    it('never gets to the step where the name is taken, with the form as it was', async () => {
        Auth.signUp.mockRejectedValue(Object.assign(new Error('taken'), { code: 'UsernameExistsException' }));

        const store = mount();

        await signUp();

        await waitFor(() => expect(store.getState().page.effects.spinner).toBe(false));
        expect(headings()).toContain('Create a free account');
        expect(headings()).not.toContain('Set up MFA');
        expect(fields().name).toHaveValue(NAME);
        expect(box()).toBeChecked();
        expect(where()).toBe('/register');
        expect(store.getState().user).toEqual({ name: 'anonymous' });
        expect(sessionStorage.getItem('username')).toBeNull();
        expectNothingAsked();
    });
});

describe('failure handling', () => {
    it('a rejected signUp does not take down the form', async () => {
        //
        // an existing username is an ordinary outcome, not a crash: the form has
        // to stay mounted and usable so the visitor can pick another.
        //
        Auth.signUp.mockRejectedValue(new Error('UsernameExistsException'));
        setup();

        await fill();
        await userEvent.click(fields().submit);

        await waitFor(() => expect(Auth.signUp).toHaveBeenCalled());
        expect(fields().name).toBeInTheDocument();
        expect(fields().submit).toBeInTheDocument();
    });

    const refusal = (code, message = 'refused') => Object.assign(new Error(message), { code: code });
    const notes = () => [...document.querySelectorAll('.invalid-pop')].map((note) => note.textContent);

    const REFUSALS = [
        ['the name is taken', refusal('UsernameExistsException'), 'Username already registered.'],
        ['the email is no address', refusal('InvalidParameterException', 'Invalid email address format.'), 'Invalid email format.'],
        ['the password breaks a rule', refusal('InvalidPasswordException'), 'Password requirement not met.'],
        ['the password is too short to be one', refusal('InvalidParameterException', 'Value at \'password\' failed'), 'Password requirement not met.'],
        // these three used to say nothing
        ['the network is down', refusal('NetworkError'), 'That didn’t work right now. Try again.'],
        ['it was asked too often', refusal('TooManyRequestsException'), 'Too many tries. Wait a while, then try again.'],
        ['it gives no reason', refusal('InvalidParameterException'), 'That didn’t work right now. Try again.'],
    ];

    it.each(REFUSALS)('says so when %s (#380)', async (_, error, said) => {
        Auth.signUp.mockRejectedValue(error);
        setup();

        await fill();
        await userEvent.click(fields().submit);

        await waitFor(() => expect(notes()).toEqual([said]));
        expect(fields().name).toHaveValue(NAME);
    });

    it('says only what is wrong with the last try (#380)', async () => {
        setup();
        await fill();

        for (const [, error, said] of [...REFUSALS, REFUSALS[0]]) {
            Auth.signUp.mockRejectedValueOnce(error);
            await userEvent.click(fields().submit);
            await waitFor(() => expect(notes()).toEqual([said]));
        }
    });
});
