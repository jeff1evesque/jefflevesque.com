/**
 * mfa.test.js: a second thing asked for at log in, a code from an app on the reader's
 *              phone (#380): turning it on and off, and what a refusal means.
 *
 * Note: '@aws-amplify/auth' is mocked -- it is the network boundary.
 */

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        currentAuthenticatedUser: jest.fn(),
        getPreferredMFA: jest.fn(),
        setPreferredMFA: jest.fn(),
        setupTOTP: jest.fn(),
        verifyTotpToken: jest.fn(),
    },
}));

import Auth from '@aws-amplify/auth';
import {
    MFA_PROBLEMS,
    codeOf,
    endMfaSetup,
    mfaOn,
    mfaProblem,
    settingUpMfa,
    startMfa,
    turnOffMfa,
    turnOnMfa,
} from '../../import/general/mfa.js';

const READER = { username: 'reader' };
const KEY = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXPJBSW';

const refusal = (code) => Object.assign(new Error('refused'), { code: code });

beforeEach(() => {
    sessionStorage.clear();
    jest.resetAllMocks();

    Auth.currentAuthenticatedUser.mockResolvedValue(READER);
    Auth.setupTOTP.mockResolvedValue(KEY);
    Auth.verifyTotpToken.mockResolvedValue({ Status: 'SUCCESS' });
    Auth.setPreferredMFA.mockResolvedValue('SUCCESS');
    Auth.getPreferredMFA.mockResolvedValue('NOMFA');
});

describe('mfaOn', () => {
    it.each([
        ['SOFTWARE_TOKEN_MFA', true],
        ['SMS_MFA', true],
        ['NOMFA', false],
    ])('reads %s as on: %s', async (held, on) => {
        Auth.getPreferredMFA.mockResolvedValue(held);

        expect(await mfaOn()).toBe(on);
    });

    it('asks the sign-in itself, not what it has cached', async () => {
        Auth.getPreferredMFA.mockResolvedValue('NOMFA');

        await mfaOn();

        expect(Auth.getPreferredMFA.mock.calls).toEqual([[READER, { bypassCache: true }]]);
    });

    it('rejects when it can not be asked, rather than saying it is off', async () => {
        Auth.getPreferredMFA.mockRejectedValue(refusal('NetworkError'));

        await expect(mfaOn()).rejects.toMatchObject({ code: 'NetworkError' });
    });
});

describe('startMfa', () => {
    it('gives a new key for the signed-in reader, as text and in the QR address', async () => {
        expect(await startMfa()).toEqual({
            key: KEY,
            address: `otpauth://totp/jefflevesque.com%3Areader?secret=${KEY}&issuer=jefflevesque.com`,
        });
        expect(Auth.setupTOTP.mock.calls).toEqual([[READER]]);
    });

    it.each(['a&b?c=d#e', 'one+two 3', 'ren\u00e9/\u65e5\u672c', '100%'])('encodes a name such as %s', async (username) => {
        Auth.currentAuthenticatedUser.mockResolvedValue({ username: username });

        const { address } = await startMfa();
        const [label, query] = address.replace('otpauth://totp/', '').split('?');
        const held = new URLSearchParams(query);

        expect(label).toMatch(/^[\w.~!*'()%-]+$/);
        expect(decodeURIComponent(label)).toBe(`jefflevesque.com:${username}`);
        expect([...held.keys()]).toEqual(['secret', 'issuer']);
        expect(held.get('secret')).toBe(KEY);
        expect(held.get('issuer')).toBe('jefflevesque.com');
    });

    it('turns nothing on', async () => {
        await startMfa();

        expect(Auth.verifyTotpToken).not.toHaveBeenCalled();
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();
    });

    it('rejects when no key can be made', async () => {
        Auth.setupTOTP.mockRejectedValue(refusal('TooManyRequestsException'));

        await expect(startMfa()).rejects.toMatchObject({ code: 'TooManyRequestsException' });
    });
});

describe('turnOnMfa', () => {
    beforeEach(startMfa);

    it('checks the code, and only then turns MFA on', async () => {
        const order = [];

        Auth.verifyTotpToken.mockImplementation(async () => order.push('checked'));
        Auth.setPreferredMFA.mockImplementation(async () => order.push('on'));

        await turnOnMfa('123456');

        expect(order).toEqual(['checked', 'on']);
        expect(Auth.verifyTotpToken.mock.calls).toEqual([[READER, '123456']]);
        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'TOTP']]);
    });

    it('checks a code without the space the app shows in it', async () => {
        await turnOnMfa(' 123 456 ');

        expect(Auth.verifyTotpToken).toHaveBeenCalledWith(READER, '123456');
    });

    it('turns nothing on for a wrong code, and checks the next one', async () => {
        Auth.verifyTotpToken.mockRejectedValueOnce(refusal('EnableSoftwareTokenMFAException'));

        await expect(turnOnMfa('000000')).rejects.toMatchObject({ code: 'EnableSoftwareTokenMFAException' });
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();

        await turnOnMfa('123456');

        expect(Auth.verifyTotpToken.mock.calls.map(([, code]) => code)).toEqual(['000000', '123456']);
        expect(Auth.setPreferredMFA).toHaveBeenCalledTimes(1);
    });

    it('takes an answer of ERROR for a wrong code, which the library resolves', async () => {
        Auth.verifyTotpToken.mockResolvedValueOnce({ Status: 'ERROR' });

        const refused = await turnOnMfa('000000').catch((error) => error);

        expect(mfaProblem(refused)).toBe('wrong');
        expect(Auth.setPreferredMFA).not.toHaveBeenCalled();

        await turnOnMfa('123456');

        expect(Auth.verifyTotpToken).toHaveBeenCalledTimes(2);
        expect(Auth.setPreferredMFA).toHaveBeenCalledTimes(1);
    });

    it('does not check a right code twice, when it was turning MFA on that failed', async () => {
        Auth.setPreferredMFA.mockRejectedValueOnce(refusal('NetworkError'));

        await expect(turnOnMfa('123456')).rejects.toMatchObject({ code: 'NetworkError' });
        await turnOnMfa('123456');

        expect(Auth.verifyTotpToken).toHaveBeenCalledTimes(1);
        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'TOTP'], [READER, 'TOTP']]);
    });

    it('checks a code for a new key, though one was right for the key before it', async () => {
        Auth.setPreferredMFA.mockRejectedValueOnce(refusal('NetworkError'));
        await expect(turnOnMfa('123456')).rejects.toMatchObject({ code: 'NetworkError' });

        endMfaSetup();
        await startMfa();
        await turnOnMfa('654321');

        expect(Auth.verifyTotpToken.mock.calls.map(([, code]) => code)).toEqual(['123456', '654321']);
    });

    it('does not take a code for the key before as one for a key made meanwhile', async () => {
        let answer;

        Auth.verifyTotpToken.mockImplementationOnce(() => new Promise((resolve) => {
            answer = resolve;
        }));

        const before = turnOnMfa('123456');

        await startMfa();
        answer({ Status: 'SUCCESS' });
        await before;
        await turnOnMfa('654321');

        expect(Auth.verifyTotpToken.mock.calls.map(([, code]) => code)).toEqual(['123456', '654321']);
    });
});

//
// a phone goes to the app and back, and may load the page afresh on the way
//
describe('a page loaded afresh while MFA is being set up', () => {
    it('gets the same key, as the app has that one by now', async () => {
        const first = await startMfa();
        Auth.setupTOTP.mockResolvedValue('ABCDEFGH');

        expect(await startMfa()).toEqual(first);
        expect(Auth.setupTOTP).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['once that is over', () => endMfaSetup()],
        ['for another reader', () => Auth.currentAuthenticatedUser.mockResolvedValue({ username: 'another' })],
    ])('gets a new one %s', async (_, change) => {
        await startMfa();
        change();
        Auth.setupTOTP.mockResolvedValue('ABCDEFGH');

        expect((await startMfa()).key).toBe('ABCDEFGH');
    });

    it('knows who was setting it up, while they are signed in', async () => {
        sessionStorage.setItem('username', 'reader');
        expect(settingUpMfa()).toBeNull();

        await startMfa();
        expect(settingUpMfa()).toBe('reader');

        sessionStorage.removeItem('username');
        expect(settingUpMfa()).toBeNull();

        sessionStorage.setItem('username', 'reader');
        endMfaSetup();
        expect(settingUpMfa()).toBeNull();
    });
});

describe('turnOffMfa', () => {
    it('turns it off', async () => {
        await turnOffMfa();

        expect(Auth.setPreferredMFA.mock.calls).toEqual([[READER, 'NOMFA']]);
    });

    it('rejects when it could not', async () => {
        Auth.setPreferredMFA.mockRejectedValue(refusal('NetworkError'));
        Auth.getPreferredMFA.mockResolvedValue('SOFTWARE_TOKEN_MFA');

        await expect(turnOffMfa()).rejects.toMatchObject({ code: 'NetworkError' });
    });
});

//
// the library rejects when the change was made and only its own read after it failed, and
// when the answer never came back
//
describe('a change that was made, though the library rejected', () => {
    const TURNS = [
        ['on', () => startMfa().then(() => turnOnMfa('123456')), 'SOFTWARE_TOKEN_MFA', 'NOMFA'],
        ['off', turnOffMfa, 'NOMFA', 'SOFTWARE_TOKEN_MFA'],
    ];

    beforeEach(() => {
        Auth.setPreferredMFA.mockRejectedValue(refusal('NetworkError'));
    });

    it.each(TURNS)('counts as made, when the sign-in says MFA is %s', async (name, turn, made) => {
        Auth.getPreferredMFA.mockResolvedValue(made);

        await expect(turn()).resolves.toBeUndefined();
        expect(Auth.getPreferredMFA.mock.calls).toEqual([[READER, { bypassCache: true }]]);
    });

    it.each(TURNS)('is refused, as first said, when MFA is not %s', async (name, turn, made, before) => {
        Auth.getPreferredMFA.mockResolvedValue(before);

        await expect(turn()).rejects.toMatchObject({ code: 'NetworkError' });
    });

    it.each(TURNS)('is refused, as first said, when nothing says whether MFA is %s', async (name, turn) => {
        Auth.getPreferredMFA.mockRejectedValue(refusal('TooManyRequestsException'));

        await expect(turn()).rejects.toMatchObject({ code: 'NetworkError' });
    });
});

describe('codeOf', () => {
    it.each([
        ['123456', '123456'],
        ['123 456', '123456'],
        [' 123\u00a0456\n', '123456'],
        ['', ''],
        [123456, '123456'],
    ])('reads %j as %s', (typed, code) => {
        expect(codeOf(typed)).toBe(code);
    });
});

describe('mfaProblem', () => {
    it.each([
        ['wrong', 'EnableSoftwareTokenMFAException'],
        ['wrong', 'CodeMismatchException'],
        ['wrong', 'ExpiredCodeException'],
        ['limit', 'LimitExceededException'],
        ['limit', 'TooManyRequestsException'],
        ['failed', 'NetworkError'],
        ['failed', 'NotAuthorizedException'],
        ['failed', 'SoftwareTokenMFANotFoundException'],
    ])('is %s for %s, by its code or its name', (problem, code) => {
        expect(mfaProblem({ code: code })).toBe(problem);
        expect(mfaProblem({ name: code })).toBe(problem);
    });

    it.each([
        ['limit', 'too many wrong codes', 'Password attempts exceeded'],
        ['failed', 'a log in it stopped waiting for', 'Invalid session for the user, session is expired.'],
        ['failed', 'no message', undefined],
    ])('is %s for NotAuthorizedException over %s', (problem, name, message) => {
        expect(mfaProblem({ code: 'NotAuthorizedException', message: message })).toBe(problem);
    });

    it.each([
        ['the text the library rejects with when nobody is signed in', 'The user is not authenticated'],
        ['an error with no code', new Error('no')],
        ['nothing', undefined],
        ['null', null],
    ])('is failed for %s', (name, refused) => {
        expect(mfaProblem(refused)).toBe('failed');
    });

    it('has words for each', () => {
        expect(MFA_PROBLEMS).toEqual({
            wrong: 'That code isn’t right. Try the one the app shows now.',
            limit: 'Too many tries. Wait a while, then try again.',
            failed: 'That didn’t work right now. Try again.',
        });
    });
});
