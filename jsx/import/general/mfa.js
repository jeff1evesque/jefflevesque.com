/**
 * mfa.js: a second thing asked for at log in, after the password: a 6-digit code from an
 *         authenticator app on the reader's phone (#380).
 *
 *     mfaOn()              whether the account asks for one
 *     startMfa()           { key, address }: a new key for the app, as text and as the
 *                          address a QR code holds
 *     turnOnMfa(code)      check a code from the app, and only then turn MFA on
 *     turnOffMfa()         turn it off
 *     codeOf(typed)        a code as typed, without the space most apps show in it
 *     mfaProblem(error)    which of MFA_PROBLEMS a refusal is
 *     settingUpMfa()       who was in the middle of setting MFA up as the page was loaded
 *                          afresh, or null
 *     endMfaSetup()        that is over, finished or not
 *
 * Each of the first four is about the reader who is signed in. A key that no code was
 * ever checked against does nothing: MFA stays as it was.
 *
 * Note: every refusal rejects, carrying the sign-in's own `code`, as email-address.js's
 *       do. A wrong code has two names there: 'EnableSoftwareTokenMFAException' while MFA
 *       is being set up, and 'CodeMismatchException' at log in. One already used is
 *       'ExpiredCodeException': the app shows another within 30 seconds. After five wrong
 *       ones the sign-in turns the next away for a while, and only the message says so:
 *       'NotAuthorizedException' is also its answer to a log in it stopped waiting for.
 */

import Auth from '@aws-amplify/auth';

//
// whose code it is, as the app names it in its list
//
const ISSUER = 'jefflevesque.com';

//
// what went wrong with a code, and what the reader is told
//
export const MFA_PROBLEMS = {
    wrong: 'That code isn’t right. Try the one the app shows now.',
    limit: 'Too many tries. Wait a while, then try again.',
    failed: 'That didn’t work right now. Try again.',
};

export function mfaProblem(error) {
    const code = error && (error.code || error.name);

    if (
        code === 'EnableSoftwareTokenMFAException'
        || code === 'CodeMismatchException'
        || code === 'ExpiredCodeException'
    ) {
        return 'wrong';
    }

    if (
        code === 'LimitExceededException'
        || code === 'TooManyRequestsException'
        || (code === 'NotAuthorizedException' && /attempts exceeded/i.test(error.message))
    ) {
        return 'limit';
    }

    return 'failed';
}

export function codeOf(typed) {
    return String(typed).replace(/\s/g, '');
}

//
// Note: asked of the sign-in itself, past what it has cached, since a reader who has
//       just changed it has to see that
//
export async function mfaOn() {
    const user = await Auth.currentAuthenticatedUser();

    return await Auth.getPreferredMFA(user, { bypassCache: true }) !== 'NOMFA';
}

//
// have MFA on, or off
//
// Note: the library rejects too when the change was made, and it was the answer or its own
//       read after it that failed. So the sign-in is asked which it is now before that
//       counts as a refusal. When it can't be asked either, it does.
//
async function setMfa(user, on) {
    try {
        await Auth.setPreferredMFA(user, on ? 'TOTP' : 'NOMFA');
    } catch (error) {
        const now = await mfaOn().catch(() => null);

        if (now !== on) {
            throw error;
        }
    }
}

//
// the key a reader is putting in their app, kept in the tab until the step is over. A phone
// goes to the app and back, and may load this page afresh on the way. With a new key, the one
// just put in the app would no longer be the one its codes are checked against.
//
const KEPT = 'mfa-setup';

const kept = () => JSON.parse(sessionStorage.getItem(KEPT));

export function settingUpMfa() {
    return kept() ? sessionStorage.getItem('username') : null;
}

export function endMfaSetup() {
    sessionStorage.removeItem(KEPT);
}

//
// the last key made, and whether a code has been right for it -- see turnOnMfa
//
let made = { checked: false };

//
// Note: the name is the account's own, for a reader who logged in with their email
//       address too. The sign-in answers with it, and the library keeps that one.
//
export async function startMfa() {
    const user = await Auth.currentAuthenticatedUser();
    const last = kept();
    const key = last && last.username === user.username ? last.key : await Auth.setupTOTP(user);
    const account = `${ISSUER}:${user.username}`;

    made = { checked: false };
    sessionStorage.setItem(KEPT, JSON.stringify({ username: user.username, key: key }));

    return {
        key: key,
        address: `otpauth://totp/${encodeURIComponent(account)}?secret=${key}&issuer=${encodeURIComponent(ISSUER)}`,
    };
}

//
// Note: a code that was right isn't checked again when it was turning MFA on that
//       failed, and the reader tries once more. A code works once, so the same one
//       would come back as wrong.
//
// Note: the library resolves whatever the sign-in made of a code, so an answer of
//       'ERROR' is made the refusal it is here
//
export async function turnOnMfa(code) {
    const key = made;
    const user = await Auth.currentAuthenticatedUser();

    if (!key.checked) {
        const answer = await Auth.verifyTotpToken(user, codeOf(code));

        if (answer && answer.Status === 'ERROR') {
            throw Object.assign(new Error('the code was not right'), { code: 'EnableSoftwareTokenMFAException' });
        }

        key.checked = true;
    }

    await setMfa(user, true);
}

export async function turnOffMfa() {
    const user = await Auth.currentAuthenticatedUser();

    await setMfa(user, false);
}
