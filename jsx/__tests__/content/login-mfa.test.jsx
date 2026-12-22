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
        // four separate flags, one per code, each driving a different note. They are
        // independent 'if's rather than an else-chain, so all four are checked.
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

        Auth.confirmSignUp.mockRejectedValue(
            cognitoError('CodeMismatchException', 'Invalid verification code provided')
        );

        await userEvent.type(field('user[verification]'), CODE);
        await userEvent.click(submit());

        await waitFor(() =>
            expect(notes().join(' ')).toContain('Invalid verification code provided')
        );
    });

    //
    // the note that offers a new code. No log in leads to it: one with no verification code
    // typed says 'User or verification code not valid.' in its place. So the state is set
    // here, to keep the link it draws working.
    //
    function reachResend() {
        const held = React.createRef();
        setup(held);

        act(() => held.current.setState({
            validated_user_verification_server: false,
            value_username: USERNAME,
        }));

        expect(notes().join(' ')).toContain('Account requires activation');
    }

    it('offers to resend the activation code', async () => {
        Auth.resendSignUp.mockResolvedValue({});
        reachResend();

        await userEvent.click(document.querySelector('.link'));

        await waitFor(() => expect(Auth.resendSignUp).toHaveBeenCalledWith(USERNAME));
    });

    it('swallows a failed resend rather than breaking the form', async () => {
        Auth.resendSignUp.mockRejectedValue(new Error('rate limited'));
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});
        reachResend();

        await userEvent.click(document.querySelector('.link'));

        await waitFor(() => expect(quiet).toHaveBeenCalled());
        expect(field('user[login]')).toBeTruthy();

        quiet.mockRestore();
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
