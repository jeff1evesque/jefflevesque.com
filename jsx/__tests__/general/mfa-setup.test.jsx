/**
 * mfa-setup.test.jsx: setting up MFA (#380): a key for an authenticator app, and the code
 *                     the app shows for it. Sign up and Account Settings both draw it.
 *
 * Note: '@aws-amplify/auth' is mocked -- it is the network boundary. mfa.js is real.
 *
 * Note: 'react-qr-code' is stood in for, to read the address it is handed: the real one
 *       draws it as squares. account.test.jsx draws the step with the real one.
 */

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        currentAuthenticatedUser: jest.fn(),
        setPreferredMFA: jest.fn(),
        setupTOTP: jest.fn(),
        verifyTotpToken: jest.fn(),
    },
}));

jest.mock('react-qr-code', () => {
    const React = require('react');

    return {
        __esModule: true,
        default: ({ value, size, ...named }) => React.createElement('svg', { ...named, width: size, 'data-address': value }),
    };
});

import React, { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import Auth from '@aws-amplify/auth';
import MfaSetup from '../../import/general/mfa-setup.jsx';

const READER = { username: 'reader' };
const KEY = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXPJBSW';

const WRONG = 'That code isn’t right. Try the one the app shows now.';
const FAILED = 'That didn’t work right now. Try again.';

const refusal = (code) => Object.assign(new Error('refused'), { code: code });

//
// an answer that arrives when the test says so
//
function held() {
    const answer = {};

    answer.promise = new Promise((resolve, reject) => {
        answer.resolve = resolve;
        answer.reject = reject;
    });

    return answer;
}

const onDone = jest.fn();
const onSkip = jest.fn();

const step = () => <MfaSetup onDone={onDone} onSkip={onSkip} skip='Skip for now' />;
const box = () => screen.getByLabelText('The 6-digit code the app shows');
const button = (name) => screen.getByRole('button', { name: name });
const press = (name) => fireEvent.click(button(name));
const checked = () => Auth.verifyTotpToken.mock.calls.map(([, code]) => code);

//
// the step, once its key has arrived
//
async function drawStep() {
    const drawn = render(step());

    await screen.findByLabelText('The 6-digit code the app shows');

    return drawn;
}

function submit(code) {
    fireEvent.change(box(), { target: { value: code } });
    press('Turn on MFA');
}

beforeEach(() => {
    jest.resetAllMocks();

    Auth.currentAuthenticatedUser.mockResolvedValue(READER);
    Auth.setupTOTP.mockResolvedValue(KEY);
    Auth.verifyTotpToken.mockResolvedValue({ Status: 'SUCCESS' });
    Auth.setPreferredMFA.mockResolvedValue('SUCCESS');
});

//
// a phone goes to the app and back, and may load the page afresh on the way -- see mfa.js
//
describe('what is kept for a page loaded afresh', () => {
    const kept = () => JSON.parse(sessionStorage.getItem('mfa-setup'));

    it('is the key, while the step is on the page', async () => {
        const { unmount } = await drawStep();

        expect(kept()).toEqual({ username: READER.username, key: KEY });

        unmount();

        expect(kept()).toBeNull();
    });

    it('is nothing where the step was left before its key came', async () => {
        const key = held();

        Auth.setupTOTP.mockReturnValue(key.promise);
        const { unmount } = render(step());

        await waitFor(() => expect(Auth.setupTOTP).toHaveBeenCalledTimes(1));
        unmount();
        await act(async () => key.resolve(KEY));

        expect(kept()).toBeNull();
    });
});

describe('the key', () => {
    it('is on its way at first, with a way out', async () => {
        const key = held();

        Auth.setupTOTP.mockReturnValue(key.promise);
        const { container } = render(step());

        expect(container).toHaveTextContent('Getting a key\u2026');
        expect(screen.getAllByRole('button').map((each) => each.textContent)).toEqual(['Skip for now']);

        await act(async () => key.resolve(KEY));

        expect(container).not.toHaveTextContent('Getting a key');
        expect(box()).toHaveValue('');
    });

    it('is shown in fours, with nothing between them to copy', async () => {
        const { container } = await drawStep();
        const shown = container.querySelector('.mfa-setup-key');

        expect(shown.textContent).toBe(KEY);
        expect([...shown.children].map((four) => four.textContent)).toEqual(KEY.match(/.{4}/g));
    });

    it('is shown to its end when it does not divide by four', async () => {
        Auth.setupTOTP.mockResolvedValue('ABCDEFGHIJ');
        const { container } = await drawStep();

        expect([...container.querySelectorAll('.mfa-setup-key span')].map((four) => four.textContent))
            .toEqual(['ABCD', 'EFGH', 'IJ']);
    });

    it('is in the QR code too, which a screen reader can name and a pointer shows no title over', async () => {
        const { container } = await drawStep();
        const code = screen.getByRole('img', { name: 'QR code for an authenticator app' });

        expect(code).toHaveAttribute('data-address', `otpauth://totp/jefflevesque.com%3Areader?secret=${KEY}&issuer=jefflevesque.com`);
        expect(container.querySelector('title, [title]')).toBeNull();
    });

    it('is asked for once, though StrictMode draws the step twice', async () => {
        render(<StrictMode>{step()}</StrictMode>);
        await screen.findByLabelText('The 6-digit code the app shows');

        expect(Auth.setupTOTP).toHaveBeenCalledTimes(1);

        submit('123456');

        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    });
});

it('says what to do, in order', async () => {
    const { container } = await drawStep();

    expect([...container.querySelectorAll('p, label, button')].map((each) => each.textContent.trim())).toEqual([
        'Scan this with an authenticator app on your phone.',
        'Can’t scan it? Type this key into the app instead.',
        'Keep the key somewhere safe. If you lose your phone, you’ll need it to log in.',
        'The 6-digit code the app shows',
        'Turn on MFA',
        'Skip for now',
    ]);
});

describe('no key', () => {
    it('says so, and gets one on another try', async () => {
        Auth.setupTOTP.mockRejectedValueOnce(refusal('NetworkError'));
        const { container } = render(step());

        expect(await screen.findByRole('alert')).toHaveTextContent(FAILED);
        expect(container).not.toHaveTextContent('Getting a key');
        expect(screen.getAllByRole('button').map((each) => each.textContent)).toEqual(['Try again', 'Skip for now']);

        press('Try again');

        await screen.findByLabelText('The 6-digit code the app shows');
        expect(screen.queryByRole('alert')).toBeNull();
        expect(button('Turn on MFA')).toBeEnabled();
        expect(Auth.setupTOTP).toHaveBeenCalledTimes(2);
    });

    it('keeps the button in its place on another try, so a double click does not reach the way out', async () => {
        const key = held();

        Auth.setupTOTP.mockRejectedValueOnce(refusal('NetworkError')).mockReturnValueOnce(key.promise);
        const { container } = render(step());

        await screen.findByRole('alert');
        press('Try again');
        await waitFor(() => expect(Auth.setupTOTP).toHaveBeenCalledTimes(2));

        expect(container).toHaveTextContent('Getting a key\u2026');
        expect(screen.getAllByRole('button').map((each) => each.textContent)).toEqual(['Try again', 'Skip for now']);
        expect(button('Try again')).toBeDisabled();
        expect(button('Skip for now')).toBeEnabled();

        fireEvent.submit(container.querySelector('form'));
        await act(async () => key.reject(refusal('TooManyRequestsException')));

        expect(Auth.setupTOTP).toHaveBeenCalledTimes(2);
        expect(screen.getByRole('alert')).toHaveTextContent('Too many tries. Wait a while, then try again.');
        expect(button('Try again')).toBeEnabled();
    });
});

describe('the code', () => {
    it('turns MFA on when it is right, and says so once', async () => {
        await drawStep();

        submit('123456');

        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(checked()).toEqual(['123456']);
        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'TOTP']]);
        expect(onSkip).not.toHaveBeenCalled();
    });

    it('is taken with the space the app shows in it', async () => {
        await drawStep();

        submit('123 456');

        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(checked()).toEqual(['123456']);
    });

    it('says when it is wrong, and takes a right one after it', async () => {
        Auth.verifyTotpToken.mockRejectedValueOnce(refusal('EnableSoftwareTokenMFAException'));
        await drawStep();

        submit('000000');

        expect(await screen.findByRole('alert')).toHaveTextContent(WRONG);
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
        expect(onDone).not.toHaveBeenCalled();
        expect(button('Turn on MFA')).toBeEnabled();
        expect(button('Skip for now')).toBeEnabled();

        submit('123456');

        expect(screen.queryByRole('alert')).toBeNull();
        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(checked()).toEqual(['000000', '123456']);
    });

    it.each(['', '   ', '12345', '1234567', '12345a', '１２３４５６'])('is not sent when it is %j, not 6 digits', async (typed) => {
        await drawStep();

        submit(typed);

        expect(screen.getByRole('alert')).toHaveTextContent(WRONG);
        expect(button('Turn on MFA')).toBeEnabled();
        expect(Auth.verifyTotpToken).not.toHaveBeenCalled();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    it('is sent once, however often the button is pressed, and the way out waits for it', async () => {
        const answer = held();

        Auth.verifyTotpToken.mockReturnValue(answer.promise);
        const { container } = await drawStep();

        submit('123456');
        await waitFor(() => expect(Auth.verifyTotpToken).toHaveBeenCalledTimes(1));

        //
        // and Enter in the box, which presses no button
        //
        press('Turn on MFA');
        fireEvent.submit(container.querySelector('form'));
        press('Skip for now');

        expect(button('Turn on MFA')).toBeDisabled();
        expect(button('Skip for now')).toBeDisabled();

        await act(async () => answer.resolve({ Status: 'SUCCESS' }));

        expect(checked()).toEqual(['123456']);
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(onSkip).not.toHaveBeenCalled();
    });

    it('is not checked again when it was right, and it was turning MFA on that failed', async () => {
        Auth.setPreferredMFA.mockRejectedValueOnce(refusal('NetworkError'));
        await drawStep();

        submit('123456');

        expect(await screen.findByRole('alert')).toHaveTextContent(FAILED);
        expect(onDone).not.toHaveBeenCalled();

        press('Turn on MFA');

        await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
        expect(checked()).toEqual(['123456']);
        expect(Auth.setPreferredMFA).toHaveBeenCalledTimes(2);
    });
});

describe('the way out', () => {
    it('reads what it is told to, and leaves MFA as it was', async () => {
        render(<MfaSetup onDone={onDone} onSkip={onSkip} skip='Cancel' />);
        await screen.findByLabelText('The 6-digit code the app shows');

        press('Cancel');

        expect(onSkip).toHaveBeenCalledTimes(1);
        expect(onDone).not.toHaveBeenCalled();
        expect(Auth.verifyTotpToken).not.toHaveBeenCalled();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    it('is there before the key is', async () => {
        const key = held();

        Auth.setupTOTP.mockReturnValue(key.promise);
        render(step());

        press('Skip for now');

        expect(onSkip).toHaveBeenCalledTimes(1);
    });
});

//
// the reader left by the site's header, say, with an answer still on its way
//
describe('an answer that arrives once the step is gone', () => {
    it.each([
        ['a key', (answer) => answer.resolve(KEY)],
        ['a refusal', (answer) => answer.reject(refusal('NetworkError'))],
    ])('changes nothing, when it is %s', async (name, arrive) => {
        const answer = held();

        Auth.setupTOTP.mockReturnValue(answer.promise);
        const { container, unmount } = render(step());

        await waitFor(() => expect(Auth.setupTOTP).toHaveBeenCalledTimes(1));
        unmount();
        await act(async () => arrive(answer));

        expect(container).toBeEmptyDOMElement();
        expect(onDone).not.toHaveBeenCalled();
        expect(onSkip).not.toHaveBeenCalled();
    });

    it.each([
        ['MFA turned on', (answer) => answer.resolve('SUCCESS')],
        ['a refusal to', (answer) => answer.reject(refusal('NetworkError'))],
    ])('changes nothing, when it is %s', async (name, arrive) => {
        const answer = held();

        Auth.setPreferredMFA.mockReturnValue(answer.promise);
        const { container, unmount } = await drawStep();

        submit('123456');
        await waitFor(() => expect(Auth.setPreferredMFA).toHaveBeenCalledTimes(1));
        unmount();
        await act(async () => arrive(answer));

        expect(container).toBeEmptyDOMElement();
        expect(onDone).not.toHaveBeenCalled();
        expect(onSkip).not.toHaveBeenCalled();
    });
});
