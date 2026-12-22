/**
 * services.jsx: /services, what this site does, and how to have one like it
 * built (#378).
 *
 * Under the title, and the line saying that we build sites like this one:
 *
 *     six cards   what the site does, a card each: its data, its charts, the
 *                 knowledge graph, the models, the email alarms and the API.
 *                 Each ends in a link to where that is. The alarms' and the
 *                 API's are pages of the documentation, so each opens in a tab
 *                 of its own, as the footer's Docs does
 *     Contact     the email address, and a button. Each starts an email to it
 *
 * and a small gray line at the foot.
 *
 * Note: a link to '#contact' -- the footer's Contact, on every page -- lands on
 *       the Contact card. The browser looks for it only as a page loads, before
 *       the card is there, and not at all when the site moves to this page
 *       itself.
 *
 * Note: the title's row, the line under it and the cards are /model's, drawn by
 *       '_model.scss'. What only this page has is in '_services.scss'.
 */

import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import ErrorFallback from '../formatter/boundary-error.jsx';
import { DOCUMENTATION } from '../general/api-url.js';

//
// who an email about a site goes to: the address and the button both start one
//
const EMAIL = 'jeff1evesque@yahoo.com';

//
// the id the Contact card is found by: the footer's Contact is a link to it,
// '/services#contact'
//
const CONTACT_ID = 'contact';

//
// what the site does, a card each: its pages, in the header's order, then the
// two the documentation tells of. `to` is an address on the site, and `href` one
// of the documentation's
//
const CARDS = [
    {
        id: 'services-collection',
        title: 'Data collection',
        text: 'Stock prices, SEC filings, economic reports, interest rates, home values and weather alerts, gathered automatically.',
        link: 'See what’s collected',
        to: '/stream',
    },
    {
        id: 'services-charts',
        title: 'Charts',
        text: 'How much data arrived each day and month.',
        link: 'See the data',
        to: '/data',
    },
    {
        id: 'services-graph',
        title: 'Knowledge graph',
        text: 'Companies, filings and prices linked together, so you can see what connects to what.',
        link: 'See the graph',
        to: '/graph',
    },
    {
        id: 'services-models',
        title: 'Models',
        text: 'Predictions, scored against what really happened.',
        link: 'See the models',
        to: '/model',
    },
    {
        id: 'services-alarms',
        title: 'Email alarms',
        text: 'An email when data stops arriving, or a model gets a better version.',
        link: 'How alarms work',
        href: `${DOCUMENTATION}/guide/alarms/`,
    },
    {
        id: 'services-api',
        title: 'API',
        text: 'SEC filings, economic reports, interest rates, weather alerts and predictions, ready for your own programs.',
        link: 'Read the API docs',
        href: `${DOCUMENTATION}/api/`,
    },
];

//
// one thing the site does: its name, what it is, and a link to where it is
//
function ServiceCard({ id, title, text, link, to, href }) {
    return (
        <section className='model-card services-card' aria-labelledby={id}>
            <h2 id={id} className='h5'>{title}</h2>
            <p>{text}</p>
            <p className='services-see'>
                {to
                    ? <Link to={to}>{link} &rsaquo;</Link>
                    : <a href={href} target='_blank' rel='noopener noreferrer'>{link} &rsaquo;</a>}
            </p>
        </section>
    );
}

ServiceCard.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    link: PropTypes.string.isRequired,
    to: PropTypes.string,
    href: PropTypes.string,
};

//
// how to get in touch: the address, and a button that starts an email to it as
// the address does
//
function ContactCard() {
    const { hash, key } = useLocation();
    const card = useRef(null);

    //
    // a link to '#contact' lands on the card -- see the file's notes -- each time
    // it is pressed. Pressed on this page a second time, it leads to the address
    // the reader is already at, and the location's key is all that is new
    //
    // Note: scrollIntoView is guarded, since jsdom has none
    //
    useEffect(() => {
        const node = card.current;

        if (hash === `#${CONTACT_ID}` && typeof node.scrollIntoView === 'function') {
            node.scrollIntoView({ block: 'start' });
        }
    }, [hash, key]);

    return (
        <section
            id={CONTACT_ID}
            ref={card}
            className='model-card services-contact'
            aria-labelledby='services-contact'
        >
            <div>
                <h2 id='services-contact' className='h5'>Contact</h2>
                <p>Tell us what you’d like built: <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            </div>
            <a className='btn btn-primary' href={`mailto:${EMAIL}`}>Email us</a>
        </section>
    );
}

function ServicesLayout() {
    return (
        <ErrorBoundary FallbackComponent={ErrorFallback}>
            <div className='container model-layout services'>
                <div className='model-heading'>
                    <h1>Services</h1>
                </div>
                <p className='model-intro services-lead'>
                    We can build you a stock market website like this one. Here’s what this site
                    does:
                </p>
                <div className='services-grid'>
                    {CARDS.map((card) => <ServiceCard key={card.id} {...card} />)}
                </div>
                <ContactCard />
                <p className='services-note'>
                    We don’t give trading advice. For stock prices, you’d need your own license.
                </p>
            </div>
        </ErrorBoundary>
    );
}

// indicate which class can be exported, and instantiated via 'require'
export default ServicesLayout;
