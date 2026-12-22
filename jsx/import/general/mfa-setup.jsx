/**
 * mfa-setup.jsx: setting up MFA (#380): put a key in an authenticator app, then type the
 *                code the app shows for it.
 *
 *     <MfaSetup onDone={done} onSkip={skip} skip='Skip for now' />
 *
 * MFA is on only after a right code, and `onDone` says so. `onSkip` is the way out, a link
 * under the button that reads `skip`, and leaves MFA as it was. Sign up draws this once the
 * account is made, and Account Settings in its MFA section, each under a heading of its own.
 *
 * Note: a phone can't scan a code on its own screen, so the key is there as text too: in
 *       fours, for whoever types it, with room between them rather than spaces, so what is
 *       copied is the key alone.
 *
 * Note: the QR code is black on white in either theme. Some apps can't read one drawn the
 *       other way round. Its name is a label, not a title: a browser shows a title beside
 *       the pointer, on top of the code.
 */

import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import QRCode from 'react-qr-code';
import { MFA_PROBLEMS, codeOf, endMfaSetup, mfaProblem, startMfa, turnOnMfa } from './mfa.js';

function MfaSetup({ onDone, onSkip, skip }) {
    // the key and the address the QR code holds, null until they arrive
    const [setup, setSetup] = useState(null);
    // the code as the reader types it
    const [code, setCode] = useState('');
    // whether what the button asked for is on its way
    const [busy, setBusy] = useState(false);
    // what went wrong last, as a key of MFA_PROBLEMS, or null
    const [problem, setProblem] = useState(null);
    // whether the step is on the page, null before it first is: an answer that comes once
    // it is gone changes nothing
    const drawn = useRef(null);

    function refused(error) {
        if (drawn.current) {
            setBusy(false);
            setProblem(mfaProblem(error));
        }
    }

    function start() {
        startMfa()
            .then((made) => {
                if (drawn.current) {
                    setBusy(false);
                    setSetup(made);
                } else {
                    endMfaSetup();
                }
            })
            .catch(refused);
    }

    //
    // a key is asked for as the step is first drawn, and again by 'Try again'
    //
    // Note: just once as it's drawn, though StrictMode runs this twice in development.
    //       Each key replaces the one before it, so of two asked for together, the one on
    //       the page may not be the one its codes are checked against.
    //
    useEffect(() => {
        const first = drawn.current === null;

        drawn.current = true;

        if (first) {
            start();
        }

        return () => {
            drawn.current = false;
            endMfaSetup();
        };
    }, []);

    //
    // the button: 'Try again' while there is no key, and 'Turn on MFA' once there is
    //
    function submit(event) {
        event.preventDefault();

        if (busy) {
            return;
        }

        if (setup && !/^\d{6}$/.test(codeOf(code))) {
            setProblem('wrong');
            return;
        }

        setBusy(true);
        setProblem(null);

        if (setup) {
            turnOnMfa(code)
                .then(() => drawn.current && onDone())
                .catch(refused);
        } else {
            start();
        }
    }

    //
    // Note: 'Try again' stays where it is while another key is on its way. Taken away, the
    //       way out would move into its place, under the second press of a double click.
    //
    // Note: the way out waits while MFA is being turned on, since it can't stop that
    //
    return (
        <form className='mfa-setup' onSubmit={submit}>
            {setup ? (
                <>
                    <p>Scan this with an authenticator app on your phone.</p>
                    <div className='mfa-setup-qr'>
                        <QRCode value={setup.address} size={176} role='img' aria-label='QR code for an authenticator app' />
                    </div>
                    <p>Can’t scan it? Type this key into the app instead.</p>
                    <code className='mfa-setup-key'>
                        {setup.key.match(/.{1,4}/g).map((four, at) => <span key={at}>{four}</span>)}
                    </code>
                    <p className='note'>
                        Keep the key somewhere safe. If you lose your phone, you’ll need it to log in.
                    </p>
                    <label htmlFor='mfa-setup-code'>The 6-digit code the app shows</label>
                    <input
                        id='mfa-setup-code'
                        className='input-block'
                        type='text'
                        inputMode='numeric'
                        autoComplete='one-time-code'
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                    />
                </>
            ) : null}
            {!setup && !problem ? <p>Getting a key&hellip;</p> : null}
            {problem ? <p className='invalid-pop' role='alert'>{MFA_PROBLEMS[problem]}</p> : null}
            <div className='mfa-setup-actions'>
                {setup || problem || busy ? (
                    <button type='submit' className='btn btn-primary' disabled={busy}>
                        {setup ? 'Turn on MFA' : 'Try again'}
                    </button>
                ) : null}
                <button
                    type='button'
                    className='btn btn-link mfa-setup-skip'
                    disabled={busy && Boolean(setup)}
                    onClick={onSkip}
                >
                    {skip}
                </button>
            </div>
        </form>
    );
}

MfaSetup.propTypes = {
    onDone: PropTypes.func.isRequired,
    onSkip: PropTypes.func.isRequired,
    skip: PropTypes.string.isRequired,
};

export default MfaSetup;
