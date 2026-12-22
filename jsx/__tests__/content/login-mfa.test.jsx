/**
 * login-mfa.test.jsx: the sign-in form's second step, the code, and its error paths.
 *
 * login.test.jsx covers the happy path -- fields, typing, a successful sign-in. This
 * covers what the component does when the sign-in says no, and the whole of the code
 * step, which an account with MFA on is asked for after its password (#380).
 *
 * The sign-in answers that account's password with a user who still owes a code, and
 * says which kind as 'challengeName'. The step is drawn on that alone, so it is reached
 * the way a reader reaches it -- by signing in against a mocked Auth that answers with
 * one -- rather than by setting state.
 *
 * Note: '@aws-amplify/auth' is mocked; it is the network boundary.
 */

import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        signIn: jest.fn(),
        confirmSignIn: jest.fn(),
        confirmSignUp: jest.fn(),
        resendSignUp: jest.fn(),
    },
}));

import Auth from '@aws-amplify/auth';
import LoginForm from '../../import/content/login.jsx';

const USERNAME = 'jeff';
const PASSWORD = 'Abcdefghi1';
const CODE = '123456';

const WRONG = 'That code isn’t right. Try the one the app shows now.';
const LATE = 'That took too long. Log in again.';

// the two kinds of code the sign-in can ask for: the app's, and a text message's
const CHALLENGES = [['SOFTWARE_TOKEN_MFA'], ['SMS_MFA']];

//
// who the sign-in answers with while a code is owed. There is no session yet, so what it
// adds once there is one, 'preferredMFA' and the attributes, is not on it.
//
function owing(challenge) {
    return { username: USERNAME, challengeName: challenge, challengeParam: {} };
}

function setup(held) {
    const dispatchLayout = jest.fn();
    const dispatchLogin = jest.fn();
    const dispatchSpinner = jest.fn();

    const utils = render(
        <MemoryRouter initialEntries={['/login']}>
            <Routes>
                <Route
                    path='/login'
                    element={
                        <LoginForm
                            ref={held}
                            dispatchLayout={dispatchLayout}
                            dispatchLogin={dispatchLogin}
                            dispatchSpinner={dispatchSpinner}
                        />
                    }
                />
                <Route path='/jeff' element={<div>SIGNED IN</div>} />
            </Routes>
        </MemoryRouter>
    );

    return { ...utils, dispatchLayout, dispatchLogin, dispatchSpinner };
}

const field = (name) => document.querySelector(`[name="${name}"]`);
const submit = () => document.querySelector('[type="submit"]');
const notes = () => [...document.querySelectorAll('.invalid-pop')].map(n => n.textContent);

async function givePassword(password = PASSWORD) {
    await userEvent.type(field('user[password]'), password);
    await userEvent.click(submit());
}

async function giveCode(code = CODE) {
    await userEvent.clear(field('user[mfa]'));
    if (code) {
        await userEvent.type(field('user[mfa]'), code);
    }
    await userEvent.click(submit());
}

//
// sign in far enough to be asked for a code.
//
async function reachMfaForm(challenge = 'SOFTWARE_TOKEN_MFA') {
    const user = owing(challenge);
    Auth.signIn.mockResolvedValue(user);
    const utils = setup();

    await userEvent.type(field('user[login]'), USERNAME);
    await givePassword();

    await waitFor(() => expect(field('user[mfa]')).toBeTruthy());

    return { ...utils, user };
}

//
// signed in, by all three of the things that say so, or by none of them
//
function expectSignedIn({ dispatchLogin }) {
    expect(document.body).toHaveTextContent('SIGNED IN');
    expect(sessionStorage.getItem('username')).toBe(USERNAME);
    expect(dispatchLogin.mock.calls).toEqual([[{ type: 'LOGGED-IN', user: { name: USERNAME } }]]);
}

function expectNotSignedIn({ dispatchLogin }) {
    expect(document.body).not.toHaveTextContent('SIGNED IN');
    expect(sessionStorage.getItem('username')).toBeNull();
    expect(dispatchLogin).not.toHaveBeenCalled();
}

function cognitoError(code, message = 'refused') {
    return Object.assign(new Error(message), { code, message });
}

beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
});

describe('the sign-in error paths', () => {
    it.each([
        ['NotAuthorizedException'],
        ['InvalidParameterException'],
        ['UserNotFoundException'],
        ['UserNotConfirmedException'],
    ])('marks the form invalid for %s', async (code) => {
        //
        // four separate flags, one per code, each driving a different note
        //
        Auth.signIn.mockRejectedValue(cognitoError(code));
        setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);
        await userEvent.click(submit());

        await waitFor(() => expect(notes().length).toBeGreaterThan(0));
    });

    it('records nothing in session storage when sign-in fails', async () => {
        //
        // the username is only stored on success, so a rejected attempt must not leave
        // the app believing someone is signed in.
        //
        Auth.signIn.mockRejectedValue(cognitoError('NotAuthorizedException'));
        setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);
        await userEvent.click(submit());

        await waitFor(() => expect(notes().length).toBeGreaterThan(0));
        expect(sessionStorage.getItem('username')).toBeNull();
    });

    it('lowers the spinner even when sign-in fails', async () => {
        const { dispatchSpinner } = setup();
        Auth.signIn.mockRejectedValue(cognitoError('NotAuthorizedException'));

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);
        await userEvent.click(submit());

        await waitFor(() => expect(dispatchSpinner).toHaveBeenCalledTimes(2));
        expect(dispatchSpinner.mock.calls[1][0]).toMatchObject({ spinner: false });
    });
});

describe('confirming an unactivated account during sign-in', () => {
    it('confirms the signup when a verification code was typed', async () => {
        //
        // the verification field only appears after a UserNotConfirmedException, and the
        // next submit both confirms the account and retries the sign-in -- the
        // confirmSignUp block is not an early return.
        //
        Auth.signIn.mockRejectedValue(cognitoError('UserNotConfirmedException'));
        setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);
        await userEvent.click(submit());

        await waitFor(() => expect(field('user[verification]')).toBeTruthy());
        Auth.confirmSignUp.mockResolvedValue({});

        await userEvent.type(field('user[verification]'), CODE);
        await userEvent.click(submit());

        await waitFor(() => expect(Auth.confirmSignUp).toHaveBeenCalledWith(USERNAME, CODE));
    });

    it('reports a mismatched verification code', async () => {
        Auth.signIn.mockRejectedValue(cognitoError('UserNotConfirmedException'));
        setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);
        await userEvent.click(submit());
        await waitFor(() => expect(field('user[verification]')).toBeTruthy());

        Auth.confirmSignUp.mockRejectedValue(cognitoError('CodeMismatchException'));

        await userEvent.type(field('user[verification]'), CODE);
        await userEvent.click(submit());

        await waitFor(() => expect(notes()).toEqual([`That code isn’t right. ${NEW_CODE}`]));
    });

    //
    // a log in to an account that isn't active yet, as far as being asked for its code. Every
    // note after that offers a new code (#380)
    //
    const NEW_CODE = 'Send a new code';

    async function reachActivation() {
        Auth.signIn.mockRejectedValue(cognitoError('UserNotConfirmedException'));
        const utils = setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();
        await waitFor(() => expect(field('user[verification]')).toBeTruthy());

        return utils;
    }

    it('asks for the code, and offers a new one, from the first log in (#380)', async () => {
        //
        // it used to say 'User or verification code not valid.' of a code nobody had been
        // asked for, with no way to get another
        //
        await reachActivation();

        expect(notes()).toEqual([`This account isn’t active yet. Enter the code from your email. ${NEW_CODE}`]);
        expect(screen.getByRole('button', { name: NEW_CODE })).toHaveAttribute('type', 'button');
        expect(Auth.confirmSignUp).not.toHaveBeenCalled();
    });

    it.each([
        ['is on its way', () => Auth.resendSignUp.mockResolvedValue({}), 'We sent a new code to your email.'],
        ['could not be sent', () => Auth.resendSignUp.mockRejectedValue(new Error('no')), 'That didn’t work right now. Try again.'],
        ['was asked for too often', () => Auth.resendSignUp.mockRejectedValue(cognitoError('LimitExceededException')), 'Too many tries. Wait a while, then try again.'],
    ])('says so when a new code %s (#380)', async (what, answer, said) => {
        const { dispatchSpinner } = await reachActivation();
        answer();
        dispatchSpinner.mockClear();

        await userEvent.click(screen.getByRole('button', { name: NEW_CODE }));

        await waitFor(() => expect(notes()).toEqual([`${said} ${NEW_CODE}`]));
        expect(Auth.resendSignUp.mock.calls).toEqual([[USERNAME]]);
        expect(dispatchSpinner.mock.calls.map(([action]) => action.spinner)).toEqual([true, false]);
    });

    it.each([
        ['no code', '', 'Enter the code from your email.'],
        ['one that has run out', CODE, 'That code is too old.'],
    ])('says what is wrong with %s, and offers a new one (#380)', async (what, typed, said) => {
        await reachActivation();
        Auth.confirmSignUp.mockRejectedValue(cognitoError('ExpiredCodeException'));

        if (typed) {
            await userEvent.type(field('user[verification]'), typed);
        }
        await userEvent.click(submit());

        await waitFor(() => expect(notes()).toEqual([`${said} ${NEW_CODE}`]));
    });

    it('lets the reader in with no code, where the account needs none by now (#380)', async () => {
        const utils = await reachActivation();
        Auth.signIn.mockResolvedValueOnce({ username: USERNAME });

        await userEvent.click(submit());

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignUp).not.toHaveBeenCalled();
    });

    it('signs the reader in with a right code, and has no more to say of it (#380)', async () => {
        const utils = await reachActivation();
        Auth.confirmSignUp.mockResolvedValue('SUCCESS');

        // a wrong password with it, so the page stays: the code was still right
        Auth.signIn.mockRejectedValueOnce(cognitoError('NotAuthorizedException'));
        await userEvent.type(field('user[verification]'), CODE);
        await userEvent.click(submit());

        await waitFor(() => expect(notes()).toEqual(['Invalid email, or password.']));
        expect(field('user[verification]')).toBeNull();

        Auth.signIn.mockResolvedValueOnce({ username: USERNAME });
        await userEvent.click(submit());

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignUp).toHaveBeenCalledTimes(1);
    });
});

describe('a log in after one that went wrong (#380)', () => {
    const SAID = [
        ['UserNotFoundException', 'User account does not exist.'],
        ['NotAuthorizedException', 'Invalid email, or password.'],
        ['InvalidParameterException', 'Password cannot be empty.'],
        ['NetworkError', 'That didn’t work right now. Try again.'],
    ];

    async function fail(code) {
        Auth.signIn.mockRejectedValueOnce(cognitoError(code));
        await userEvent.click(submit());
    }

    async function begin() {
        const utils = setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await userEvent.type(field('user[password]'), PASSWORD);

        return utils;
    }

    it.each(SAID)('gets the reader in, whatever was said before: %s', async (code, said) => {
        //
        // after an unknown username, the right one signed the reader in and left them on the
        // form, still told the account does not exist
        //
        const utils = await begin();
        await fail(code);
        await waitFor(() => expect(notes()).toEqual([said]));

        Auth.signIn.mockResolvedValueOnce({ username: USERNAME });
        await userEvent.click(submit());

        await waitFor(() => expectSignedIn(utils));
    });

    it('says only what is wrong this time', async () => {
        await begin();

        for (const [code, said] of [...SAID, ...SAID.slice(0, 1)]) {
            await fail(code);
            await waitFor(() => expect(notes()).toEqual([said]));
        }
    });
});

describe('a log in that gave no reason (#380)', () => {
    const LIMIT = 'Too many tries. Wait a while, then try again.';

    it.each([
        ['the network is down', cognitoError('NetworkError'), 'That didn’t work right now. Try again.'],
        ['it was asked too often', cognitoError('TooManyRequestsException'), LIMIT],
        // said of a right password too, for a while
        ['there were five wrong passwords', cognitoError('NotAuthorizedException', 'Password attempts exceeded'), LIMIT],
        ['the password was reset by hand', cognitoError('PasswordResetRequiredException'), 'Your password has to be reset. Use “Forgot password?” to choose a new one.'],
    ])('says so when %s', async (what, error, said) => {
        const utils = setup();
        Auth.signIn.mockRejectedValue(error);

        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();

        await waitFor(() => expect(notes()).toEqual([said]));
        expectNotSignedIn(utils);
    });

    it('asks for the username when there is none', async () => {
        //
        // the library's own refusal, which has no code
        //
        setup();
        Auth.signIn.mockRejectedValue(new Error('Username cannot be empty'));

        await userEvent.click(submit());

        await waitFor(() => expect(notes()).toEqual(['Enter your username or email address.']));
    });

    it.each([
        ['a temporary password', 'NEW_PASSWORD_REQUIRED', 'That password is temporary. Ask whoever gave it to you for a permanent one.'],
        ['anything else it is owed first', 'MFA_SETUP', 'That didn’t work right now. Try again.'],
    ])('does not take %s for being signed in', async (what, challenge, said) => {
        //
        // the sign-in resolves, with no session yet: the page used to say the reader was in
        //
        const utils = setup();
        Auth.signIn.mockResolvedValue(owing(challenge));

        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();

        await waitFor(() => expect(notes()).toEqual([said]));
        expect(field('user[mfa]')).toBeNull();
        expectNotSignedIn(utils);
    });

    it('leaves out the space a phone\'s keyboard adds after a username', async () => {
        const utils = setup();
        Auth.signIn.mockResolvedValue({ username: USERNAME });

        await userEvent.type(field('user[login]'), `${USERNAME} `);
        await givePassword();

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.signIn).toHaveBeenCalledWith(USERNAME, PASSWORD);
    });
});

describe('the mfa form', () => {
    it.each(CHALLENGES)('replaces the sign-in form once a code is owed, for %s (#380)', async (challenge) => {
        await reachMfaForm(challenge);

        expect(field('user[mfa]')).toBeTruthy();
        expect(field('user[login]')).toBeNull();
        expect(field('user[password]')).toBeNull();
        expect(notes()).toEqual([]);
    });

    it.each(CHALLENGES)('says nobody is signed in before the code, for %s (#380)', async (challenge) => {
        //
        // the password alone gives no session. The form used to mark the reader signed in
        // on it, while Account Settings still said 'Sign in'.
        //
        const utils = await reachMfaForm(challenge);

        expectNotSignedIn(utils);
        expect(Auth.confirmSignIn).not.toHaveBeenCalled();
    });

    it('is titled "Log in", and so is the button, as on the first step (#378)', async () => {
        await reachMfaForm();

        expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Log in' })).toBe(submit());
    });

    it('says nothing of what it used to (#378)', async () => {
        await reachMfaForm();

        expect(document.body).not.toHaveTextContent('Sign in Web-Interface');
        expect(document.body).not.toHaveTextContent('Heard of jefflevesque');
        expect(screen.queryByRole('button', { name: 'Login' })).toBeNull();
    });

    it('asks for the code the app shows, in a box a phone opens its number keys for (#380)', async () => {
        await reachMfaForm();

        const box = screen.getByLabelText('The 6-digit code from your authenticator app');

        expect(box).toBe(field('user[mfa]'));
        expect(box).toHaveAttribute('inputmode', 'numeric');
        expect(box).toHaveAttribute('autocomplete', 'one-time-code');
        expect(box).toHaveFocus();
    });

    it('is not asked of an account with no MFA, which its password signs in', async () => {
        //
        // who the sign-in answers with here is signed in already, and says 'NOMFA' rather
        // than nothing.
        //
        Auth.signIn.mockResolvedValue({ username: USERNAME, preferredMFA: 'NOMFA' });
        const utils = setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignIn).not.toHaveBeenCalled();
    });

    it('is not asked of a reader the sign-in let in without one, MFA on or not (#380)', async () => {
        //
        // no challenge is a session, whatever the account prefers. Only a user who is
        // signed in has a 'preferredMFA', so choosing the step by it asked the wrong reader.
        //
        Auth.signIn.mockResolvedValue({ username: USERNAME, preferredMFA: 'SOFTWARE_TOKEN_MFA' });
        const utils = setup();

        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();

        await waitFor(() => expectSignedIn(utils));
    });

    it('the code field is controlled', async () => {
        await reachMfaForm();

        await userEvent.type(field('user[mfa]'), CODE);

        expect(field('user[mfa]')).toHaveValue(CODE);
    });

    it.each(CHALLENGES)('a right code signs the reader in, for %s (#380)', async (challenge) => {
        const utils = await reachMfaForm(challenge);
        Auth.confirmSignIn.mockResolvedValue(utils.user);

        await giveCode();

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignIn.mock.calls).toEqual([[utils.user, CODE, challenge]]);
        expect(Auth.confirmSignIn.mock.calls[0][0]).toBe(utils.user);
    });

    it('signs nobody in while the code is being checked (#380)', async () => {
        const utils = await reachMfaForm();
        let answer;
        Auth.confirmSignIn.mockReturnValue(new Promise((resolve) => { answer = resolve; }));

        await giveCode();
        expectNotSignedIn(utils);

        await act(async () => answer(utils.user));
        expectSignedIn(utils);
    });

    it('takes a code typed with the space the app shows in it (#380)', async () => {
        const utils = await reachMfaForm();
        Auth.confirmSignIn.mockResolvedValue(utils.user);

        await giveCode('123 456');

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignIn.mock.calls[0][1]).toBe('123456');
    });

    it.each([
        ['CodeMismatchException'],
        ['ExpiredCodeException'],
    ])('says a code is wrong, and a second try can work, for %s (#380)', async (refusal) => {
        const utils = await reachMfaForm();
        Auth.confirmSignIn.mockRejectedValueOnce(cognitoError(refusal));

        await giveCode('000000');

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(WRONG));
        expect(notes()).toEqual([WRONG]);
        expect(field('user[mfa]')).toBeTruthy();
        expectNotSignedIn(utils);

        Auth.confirmSignIn.mockResolvedValueOnce(utils.user);
        await giveCode();

        // the same user both times, as the password isn't asked for again
        await waitFor(() => expectSignedIn(utils));
        expect(Auth.signIn).toHaveBeenCalledTimes(1);
        expect(Auth.confirmSignIn.mock.calls.map(([user, code]) => [user === utils.user, code])).toEqual([
            [true, '000000'],
            [true, CODE],
        ]);
    });

    it('takes down what it said of the last code while it checks the next (#380)', async () => {
        const utils = await reachMfaForm();
        Auth.confirmSignIn.mockRejectedValueOnce(cognitoError('CodeMismatchException'));
        await giveCode('000000');
        await waitFor(() => expect(notes()).toEqual([WRONG]));

        let refuse;
        Auth.confirmSignIn.mockReturnValueOnce(new Promise((resolve, reject) => { refuse = reject; }));
        await giveCode('111111');
        expect(notes()).toEqual([]);

        await act(async () => refuse(cognitoError('CodeMismatchException')));
        expect(notes()).toEqual([WRONG]);
        expectNotSignedIn(utils);
    });

    it.each([
        ['nothing', ''],
        ['5 digits', '12345'],
        ['7 digits', '1234567'],
        ['a letter', '12345a'],
    ])('says a code of %s is wrong, without sending it (#380)', async (what, typed) => {
        const utils = await reachMfaForm();
        utils.dispatchSpinner.mockClear();

        await giveCode(typed);

        expect(notes()).toEqual([WRONG]);
        expect(Auth.confirmSignIn).not.toHaveBeenCalled();
        expect(utils.dispatchSpinner).not.toHaveBeenCalled();
        expectNotSignedIn(utils);
    });

    it.each([
        ['TooManyRequestsException', cognitoError('TooManyRequestsException'), 'Too many tries. Wait a while, then try again.'],
        ['NetworkError', cognitoError('NetworkError'), 'That didn’t work right now. Try again.'],
        ['an error with no code', new Error('no code property'), 'That didn’t work right now. Try again.'],
    ])('reports %s, and stays for another try (#380)', async (what, error, expected) => {
        const utils = await reachMfaForm();
        Auth.confirmSignIn.mockRejectedValue(error);

        await giveCode();

        await waitFor(() => expect(notes()).toEqual([expected]));
        expect(field('user[mfa]')).toBeTruthy();
        expectNotSignedIn(utils);
    });

    it('says so after too many wrong codes, not that it took too long, and takes a right one later (#380)', async () => {
        const utils = await reachMfaForm();
        Auth.confirmSignIn.mockRejectedValueOnce(cognitoError('NotAuthorizedException', 'Password attempts exceeded'));

        await giveCode('000000');

        await waitFor(() => expect(notes()).toEqual(['Too many tries. Wait a while, then try again.']));
        expect(field('user[mfa]')).toBeTruthy();
        expectNotSignedIn(utils);

        Auth.confirmSignIn.mockResolvedValueOnce(utils.user);
        await giveCode();

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.signIn).toHaveBeenCalledTimes(1);
    });

    it('sends a code once, however many times the button is pressed (#380)', async () => {
        //
        // a code works once: sent twice, the second is refused, and would say so to a
        // reader the first had just let in.
        //
        const utils = await reachMfaForm();
        let answer;
        Auth.confirmSignIn.mockReturnValue(new Promise((resolve) => { answer = resolve; }));

        await giveCode();
        await userEvent.click(submit());
        await act(async () => answer(utils.user));

        expect(Auth.confirmSignIn).toHaveBeenCalledTimes(1);
        expectSignedIn(utils);
    });

    it.each([
        ['a right code', () => Auth.confirmSignIn.mockResolvedValue({})],
        ['a refused one', () => Auth.confirmSignIn.mockRejectedValue(cognitoError('CodeMismatchException'))],
        ['one too late', () => Auth.confirmSignIn.mockRejectedValue(cognitoError('NotAuthorizedException'))],
    ])('raises the spinner and lowers it again after %s', async (what, answer) => {
        const utils = await reachMfaForm();
        answer();
        utils.dispatchSpinner.mockClear();

        await giveCode();

        await waitFor(() => expect(utils.dispatchSpinner).toHaveBeenCalledTimes(2));
        expect(utils.dispatchSpinner.mock.calls[0][0]).toMatchObject({ spinner: true });
        expect(utils.dispatchSpinner.mock.calls[1][0]).toMatchObject({ spinner: false });
    });

    it('renders a placeholder rather than an unreachable spinner', () => {
        //
        // getSpinner() branched on 'display_spinner', a state key nothing ever sets, so
        // the real Spinner could never appear. The dead branch and its import are gone --
        // the same removal made in forgot-password.jsx, which this form was copied from.
        //
        setup();

        expect(document.querySelector('.spinner')).toBeNull();
    });
});

describe('a code given too late (#380)', () => {
    //
    // the sign-in waits about 3 minutes for a code. After that its answer to any code, a
    // right one included, is 'NotAuthorizedException', and only the password starts it
    // again.
    //
    async function runOutOfTime() {
        Auth.confirmSignIn.mockRejectedValueOnce(cognitoError(
            'NotAuthorizedException',
            'Invalid session for the user, session is expired.'
        ));

        await giveCode();
        await waitFor(() => expect(field('user[password]')).toBeTruthy());
    }

    it('goes back to the first step, the username kept and the password emptied', async () => {
        const utils = await reachMfaForm();

        await runOutOfTime();

        expect(screen.getByRole('alert')).toHaveTextContent(LATE);
        expect(notes()).toEqual([LATE]);
        expect(field('user[mfa]')).toBeNull();
        expect(field('user[login]')).toHaveValue(USERNAME);
        expect(field('user[password]')).toHaveValue('');
        expectNotSignedIn(utils);
    });

    it('asks for a new code after the password, and that one signs the reader in', async () => {
        const utils = await reachMfaForm();
        await runOutOfTime();

        const again = owing('SOFTWARE_TOKEN_MFA');
        Auth.signIn.mockResolvedValue(again);
        await givePassword();

        await waitFor(() => expect(field('user[mfa]')).toBeTruthy());
        expect(Auth.signIn).toHaveBeenLastCalledWith(USERNAME, PASSWORD);
        expect(field('user[mfa]')).toHaveValue('');
        expect(notes()).toEqual([]);
        expectNotSignedIn(utils);

        Auth.confirmSignIn.mockResolvedValueOnce(again);
        await giveCode('654321');

        await waitFor(() => expectSignedIn(utils));
        expect(Auth.confirmSignIn.mock.lastCall[0]).toBe(again);
    });

    it('says what is wrong with the next password, and no longer that it took too long', async () => {
        const utils = await reachMfaForm();
        await runOutOfTime();

        Auth.signIn.mockRejectedValue(cognitoError('NotAuthorizedException'));
        await givePassword('Wrong-one-1');

        await waitFor(() => expect(notes()).toEqual(['Invalid email, or password.']));
        expectNotSignedIn(utils);
    });

    it.each([
        ['NotAuthorizedException', 'Invalid email, or password.'],
        ['InvalidParameterException', 'Password cannot be empty.'],
        ['UserNotFoundException', 'User account does not exist.'],
    ])('leaves out what was said before the right password, for %s', async (refusal, said) => {
        //
        // the first step's notes stay up until the page is left, which a log in with no
        // code does and this one doesn't.
        //
        Auth.signIn.mockRejectedValueOnce(cognitoError(refusal));
        setup();
        await userEvent.type(field('user[login]'), USERNAME);
        await givePassword();
        await waitFor(() => expect(notes()).toEqual([said]));

        Auth.signIn.mockResolvedValueOnce(owing('SOFTWARE_TOKEN_MFA'));
        await userEvent.click(submit());
        await waitFor(() => expect(field('user[mfa]')).toBeTruthy());
        await runOutOfTime();
        expect(notes()).toEqual([LATE]);

        // nor does it come back while the next password is being checked
        Auth.signIn.mockReturnValueOnce(new Promise(() => {}));
        await givePassword();
        expect(notes()).toEqual([]);
    });
});
