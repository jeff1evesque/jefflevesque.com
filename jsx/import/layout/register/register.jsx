/**
 * register.jsx: general register layout.
 *
 * With the MFA box ticked, a finished sign-up leads to one more step before the reader's own
 * page: setting MFA up, drawn here in place of the form and what an account gets (#380).
 *
 * Note: this script implements jsx (reactjs) syntax.
 */

import React, { Component } from 'react';
import { Navigate } from 'react-router-dom';
import RegisterState from '../../redux/container/register.jsx';
import AccountType from './content/account-type.jsx';
import MfaSetup from '../../general/mfa-setup.jsx';
import { settingUpMfa } from '../../general/mfa.js';
import { BreakpointRender } from 'rearm/lib/Breakpoint';
import { breakpoints } from '../../general/breakpoints.js';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../../formatter/boundary-error.jsx';

class RegisterLayout extends Component {
    constructor() {
        super();
        this.state = {
            // the new reader's username, once they have MFA to set up, or null. The page may
            // be loaded afresh while they do -- see mfa.js
            username: settingUpMfa(),
            // whether they are through with that, or skipped it
            finished: false
        };
        this.startMfa = this.startMfa.bind(this);
        this.finishMfa = this.finishMfa.bind(this);
    }

    startMfa(username) {
        this.setState({ username: username });
    }

    finishMfa() {
        this.setState({ finished: true });
    }

    render() {
        const { username, finished } = this.state;

        if (finished) {
            return <Navigate to={`/${username}`} />;
        }

        return(
            <BreakpointRender breakpoints={breakpoints} type='viewport'>{
                bp => (
                    <div className='container'>
                        <div className={bp.isGt('small') ? 'register-form' : 'register-form register-form-mobile'}>
                            <h1>{username ? 'Set up MFA' : 'Create a free account'}</h1>
                            <ErrorBoundary FallbackComponent={ErrorFallback}>
                                {username
                                    ? <MfaSetup onDone={this.finishMfa} onSkip={this.finishMfa} skip='Skip for now' />
                                    : <RegisterState onMfa={this.startMfa} />}
                            </ErrorBoundary>
                        </div>
                        {username ? null : <AccountType />}
                    </div>
                )
            }</BreakpointRender>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default RegisterLayout;
