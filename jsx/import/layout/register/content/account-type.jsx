/**
 * account-type.jsx: what a free account gets a reader, under the sign-up form.
 *
 * @AccountType, must be capitalized in order for reactjs to render it as a
 *     component. Otherwise, the variable is rendered as a dom node.
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 * Note: three plans were listed here before, and none of them existed. There's
 *       one kind of account, and it's free (#378).
 */

import React, { Component } from 'react';
import { BreakpointRender } from 'rearm/lib/Breakpoint';
import { breakpoints } from '../../../general/breakpoints.js';

//
// what an account gets, a box for each: a title, and one sentence that reads the
// same at every width (#378)
//
const GETS = [
    {
        title: 'See the predictions',
        text: 'Home values for each ZIP code, and flood alerts for each state.',
    },
    {
        title: 'Get email alarms',
        text: 'An email when data stops arriving, or a model gets a better version.',
    },
    {
        title: 'Use the API',
        text: 'Read the predictions from your own scripts.',
    },
];

class AccountType extends Component {
    // prob validation: static method, similar to class A {}; A.b = {};
    static propTypes = {
    }

    constructor() {
        super();
        this.state = {
        };

        this.getContent = this.getContent.bind(this);
    }

    //
    // three across on a wide screen, and one over the other below it
    //
    // Note: a box's title is an h3, the level under its heading's h2, and
    //       Bootstrap's '.h4' draws it at an h4's size (#378)
    //
    getContent(large=true) {
        const container_class = large ? 'container account-type' : 'account-type';
        const column_class = large ? 'col-4' : 'col-12';
        const agreement_class = large ? 'agreement' : 'agreement agreement-mobile';
        const header_class = large ? 'h4 center-text h4-finesse' : 'h4 center-text';

        return(
            <>
                <h2 className='account-type-title center-text'>What a free account gets you</h2>
                <div className={container_class}>
                    <div className='row'>
                        {GETS.map(({ title, text }) => (
                            <div className={column_class} key={title}>
                                <div className={agreement_class}>
                                    <h3 className={header_class}>{title}</h3>
                                    <div className='center-text'>{text}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </>
        );
    }

    render() {
        return (
            <BreakpointRender breakpoints={breakpoints} type='viewport'>{
                bp => bp.isGt('medium') ? this.getContent() : this.getContent(false)
            }</BreakpointRender>
        );
    }
}

// indicate which class can be exported, and instantiated via 'require'
export default AccountType;
