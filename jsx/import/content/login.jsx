/**
 * login.jsx: login form.
 *
 * @LoginForm, must be capitalized in order for reactjs to render it as a
 *     component. Otherwise, the variable is rendered as a dom node.
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 * Note: importing 'named export' (multiple export statements in a module),
 *       requires the object being imported, to be surrounded by { brackets }.
 *
 */

import React, { Component } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Auth from '@aws-amplify/auth';
import { setLayout, setSpinner } from '../redux/action/page.jsx';
import { setLoginState }  from '../redux/action/login.jsx';
import { MFA_PROBLEMS, codeOf, mfaProblem } from '../general/mfa.js';
import PropTypes from 'prop-types';

//
// what the sign-in answers a right password with when the account has MFA on: a code is
// still owed, from an authenticator app or from a text message (#380)
//
const CODE_CHALLENGES = ['SOFTWARE_TOKEN_MFA', 'SMS_MFA'];

class LoginForm extends Component {
    // prob validation: static method, similar to class A {}; A.b = {};
    static propTypes = {
        dispatchLayout: PropTypes.func,
        dispatchLogin: PropTypes.func,
        dispatchSpinner: PropTypes.func,
        user: PropTypes.shape({ name: PropTypes.string.isRequired, }),
    }

    constructor() {
        super();
        this.state = {
            redirect_path: '',
            display_spinner: false,
            validated_login_server: true,
            validated_password_server: true,
            validated_user_server: true,
            validated_user_verification_server: true,
            validated_user_verification_server_error: '',
            // whether a code is being checked
            mfa_busy: false,
            //
            // what went wrong with the last code: a key of MFA_PROBLEMS, or 'late' for one
            // the sign-in had stopped waiting for. null while nothing has.
            //
            mfa_problem: null,
            // who gave a right password and still owes a code, empty while nobody does
            value_auth_user: '',
            value_username: '',
            value_password: '',
            value_verification: '',
            value_mfa_code: ''
        }
        this.getSpinner = this.getSpinner.bind(this);
        this.handleSignInSubmit = this.handleSignInSubmit.bind(this);
        this.handleMfa = this.handleMfa.bind(this);
        this.handleMfaSubmit = this.handleMfaSubmit.bind(this);
        this.handleUsername = this.handleUsername.bind(this);
        this.handlePassword = this.handlePassword.bind(this);
        this.handleVerification = this.handleVerification.bind(this);
        this.handleResend = this.handleResend.bind(this);
        this.markSignedIn = this.markSignedIn.bind(this);
        this.signIn = this.signIn.bind(this);
        this.mfa = this.mfa.bind(this);
    }

    componentDidMount() {
        // update redux store
        const action = setLayout({ layout: 'login' });
        this.props.dispatchLayout(action);

        if ('username' in sessionStorage) {
            this.setState({ redirect_path: `/${sessionStorage.getItem('username')}` });
        }
    }

    handleUsername(event) {
        this.setState({ value_username: event.target.value });
    }

    handlePassword(event) {
        this.setState({ value_password: event.target.value });
    }

    handleVerification(event) {
        this.setState({ value_verification: event.target.value });
    }

    handleMfa(event) {
        this.setState({ value_mfa_code: event.target.value });
    }

    //
    // signed in: the header says so, and the reader goes on to their own page. With MFA
    // on, that is after the code, as there is no session before it (#380).
    //
    markSignedIn() {
        this.setState({ redirect_path: `/${this.state.value_username}` });
        this.props.dispatchLogin(setLoginState(this.state.value_username));
        sessionStorage.setItem('username', this.state.value_username);
    }

    // send form data to serverside on form submission
    async handleSignInSubmit(event) {
        // prevent page reload
        event.preventDefault();

        // display spinner
        this.props.dispatchSpinner(setSpinner({ spinner: true }));

        // a new try, so what was said of the last one's code goes
        this.setState({ mfa_problem: null });

        //
        // confirm account: use requested verification code from earlier
        //     callback, or registration (found in received email)
        //
        if (this.state.value_username && this.state.value_verification) {
            try {
                // Return value intentionally discarded -- awaited for the side
                // effect, and for the throw that the catch below handles.
                await Auth.confirmSignUp(
                    this.state.value_username,
                    this.state.value_verification
                )
            } catch (error) {
                const code = error.code;
                const message = error.message;

                if (code == 'CodeMismatchException') {
                    this.setState({ validated_user_verification_server_error: message });
                }
            }
        } else {
            this.setState({
                validated_user_verification_server_error: 'User or verification code not valid.'
            });
        }

        try {
            const user = await Auth.signIn(
                this.state.value_username,
                this.state.value_password
            );

            if (!!user && CODE_CHALLENGES.includes(user.challengeName)) {
                this.setState({ value_auth_user: user });
            } else if (!!user) {
                this.markSignedIn();
            }

        } catch (error) {
            const code = error.code;

            if (code == 'NotAuthorizedException') {
                this.setState({ validated_login_server: false });
            }

            if (code == 'InvalidParameterException') {
                this.setState({ validated_password_server: false});
            }

            if (code == 'UserNotFoundException') {
                this.setState({ validated_user_server: false});
            }

            if (code == 'UserNotConfirmedException') {
                this.setState({ validated_user_verification_server: false });
            }
        }
        this.props.dispatchSpinner(setSpinner({ spinner: false }));
    }

    //
    // check the code. After a wrong one the reader stays on this step, and tries again as
    // the same user (#380).
    //
    async handleMfaSubmit(event) {
        // prevent page reload
        event.preventDefault();

        // a code works once, so a second press would have a right one refused
        if (this.state.mfa_busy) {
            return;
        }

        const user = this.state.value_auth_user;
        const code = codeOf(this.state.value_mfa_code);

        // anything but 6 digits is a wrong code, and is not worth sending
        if (!/^\d{6}$/.test(code)) {
            this.setState({ mfa_problem: 'wrong' });
            return;
        }

        this.setState({ mfa_busy: true, mfa_problem: null });

        // display spinner
        this.props.dispatchSpinner(setSpinner({ spinner: true }));

        //
        // Note: three console.log lines were removed from here -- two '====' rules and
        //       the CognitoUser itself. Debug residue rather than diagnostics: it wrote
        //       the signed-in user object, session tokens included, to the browser
        //       console of anyone completing an MFA challenge.
        //
        try {
            // Return value intentionally discarded -- awaited for the side
            // effect of completing the MFA challenge.
            await Auth.confirmSignIn(user, code, user.challengeName);
            this.markSignedIn();
        } catch (error) {
            const problem = mfaProblem(error);

            //
            // the sign-in waits about 3 minutes for a code, and this is its answer to any
            // code after that. Only the password starts it again, so back to the first
            // step, where what was said of an earlier password no longer holds.
            //
            // Note: it is the answer after too many wrong codes too, which another try
            //       here can still follow -- see mfa.js
            //
            if (error.code == 'NotAuthorizedException' && problem !== 'limit') {
                this.setState({
                    mfa_problem: 'late',
                    validated_login_server: true,
                    validated_password_server: true,
                    validated_user_server: true,
                    value_auth_user: '',
                    value_password: '',
                    value_mfa_code: ''
                });
            } else {
                this.setState({ mfa_problem: problem });
            }
        }

        this.setState({ mfa_busy: false });
        this.props.dispatchSpinner(setSpinner({ spinner: false }));
    }

    //
    // verification code: send account verification code via email
    //
    async handleResend(event) {
        // prevent page reload
        event.preventDefault();

        this.props.dispatchSpinner(setSpinner({ spinner: true }));
        try {
            await Auth.resendSignUp(this.state.value_username);
        } catch (error) {
            console.log('error resending code: ', error);
        }
        this.props.dispatchSpinner(setSpinner({ spinner: false }));
    }

    //
    // the placeholder rendered where a local spinner used to be.
    //
    // this branched on 'this.state.display_spinner', which is absent from the
    // constructor's state and never written by any handler -- so the branch returning
    // the real Spinner was unreachable and it always returned 'span'. Identical to the
    // one removed from forgot-password.jsx; both forms were copied from one another.
    //
    // dispatchSpinner still drives the layout's own spinner around every request, which
    // is the one a visitor actually sees.
    //
    getSpinner() {
        return 'span';
    }

    //
    // the first step, a username and a password. mfa() below is the second, for an
    // account that asks for a code. The title and the button are 'Log in' on both, so
    // the page keeps one name throughout (#378).
    //
    signIn() {
        // local variables
        var verificationNote = null;
        var loginNote = null;
        var verificationInput = null;

        const AjaxSpinner = this.getSpinner();
        const codeLink = (
            <span className='link' onClick={this.handleResend}>new verification</span>
        );

        // backend validation
        if (!this.state.validated_user_verification_server) {
            if (this.state.validated_user_verification_server_error) {
                var verificationNote = (
                    <div className='invalid-pop'>
                        {this.state.validated_user_verification_server_error}
                    </div>
                );
            } else {
                var verificationNote = (
                    <div className='invalid-pop'>
                        Account requires activation (check email), or request {codeLink} code.
                    </div>
                );
            }

            var verificationInput = (
                <>
                    <label className='form-label invalid' htmlFor='login-verification'>
                        Verification Code
                    </label>
                    <input
                        className='input-block'
                        id='login-verification'
                        name='user[verification]'
                        onInput={this.handleVerification}
                        type='text'
                        value={this.state.value_verification}
                    />
                </>
            );
        }

        if (this.state.mfa_problem === 'late') {
            var loginNote = (
                <div className='invalid-pop' role='alert'>That took too long. Log in again.</div>
            );
        } else if (!this.state.validated_login_server) {
            var loginNote = (
                <div className='invalid-pop'>Invalid email, or password.</div>
            );
        } else if (!this.state.validated_password_server) {
            var loginNote = (
                <div className='invalid-pop'>Password cannot be empty.</div>
            );
        } else if (!this.state.validated_user_server) {
            var loginNote = (
                <div className='invalid-pop'>User account does not exist.</div>
            );
        }

        if (
            'validated_user_server' in this.state
            && this.state.validated_user_server
            && 'redirect_path' in this.state
            && !!this.state.redirect_path
        ) {
            var redirect = <Navigate to={this.state.redirect_path} />;
        } else {
            var redirect = null;
        }

        return (
            <>
                <form onSubmit={this.handleSignInSubmit}>
                    {redirect}
                    <div className='form-header'>
                        <h1>Log in</h1>
                    </div>
                    {loginNote}{verificationNote}
                    <div className='form-body form-highlight'>
                        <label htmlFor='login-username'>Username or email address</label>
                        <input
                            autoFocus
                            className='input-block'
                            id='login-username'
                            name='user[login]'
                            onInput={this.handleUsername}
                            type='text'
                            value={this.state.value_username}
                        />
                        <label className='left' htmlFor='login-password'>Password</label>
                        <Link className='right no-hover' to='/login/reset'>
                            Forgot password?
                        </Link>
                        <input
                            className='input-block'
                            id='login-password'
                            name='user[password]'
                            onInput={this.handlePassword}
                            type='password'
                            value={this.state.value_password}
                        />
                        {verificationInput}
                        <input
                            className='input-submit btn btn-primary'
                            type='submit'
                            value='Log in'
                        />
                        <AjaxSpinner />
                    </div>
                </form>

                <div className='form-body center-text vertical-margin'>
                    New here? <Link to='/register'>Create a free account</Link>.
                </div>
            </>
        );
    }

    mfa() {
        // local variables
        const AjaxSpinner = this.getSpinner();

        const redirect = this.state.redirect_path
            ? <Navigate to={this.state.redirect_path} />
            : null;

        const codeNote = this.state.mfa_problem
            ? <div className='invalid-pop' role='alert'>{MFA_PROBLEMS[this.state.mfa_problem]}</div>
            : null;

        return(
            <form onSubmit={this.handleMfaSubmit}>
                {redirect}
                <div className='form-header'>
                    <h1>Log in</h1>
                </div>
                {codeNote}
                <div className='form-body form-highlight'>
                    <label htmlFor='login-code'>The 6-digit code from your authenticator app</label>
                    <input
                        autoComplete='one-time-code'
                        autoFocus
                        className='input-block'
                        id='login-code'
                        inputMode='numeric'
                        name='user[mfa]'
                        onInput={this.handleMfa}
                        type='text'
                        value={this.state.value_mfa_code}
                    />
                    <input
                        className='input-submit btn btn-primary'
                        type='submit'
                        value='Log in'
                    />
                    <AjaxSpinner />
                </div>
            </form>
        );
    }

    render() {
        if (this.state.value_auth_user) {
            return this.mfa();
        } else {
            return this.signIn();
        }
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default LoginForm;
