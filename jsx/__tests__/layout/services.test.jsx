/**
 * services.test.jsx: /services (#378): what each of its six cards says and where
 * its link leads, the two ways to start an email, and where a link to '#contact'
 * lands, however the reader gets there.
 *
 * jsdom lays nothing out and scrolls nothing, so a scroll here is a stand-in
 * that says what it was called on, and what the stylesheet promises -- how many
 * cards go across, and that the Contact card stops below a phone's pinned header
 * -- is read out of '_services.scss', as the other stylesheet suites read their
 * partials.
 *
 * Note: which page an address opens is route/main-route.test.jsx's.
 */

import fs from 'fs';
import path from 'path';
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';

import ServicesLayout from '../../import/layout/services.jsx';
import { DOCUMENTATION } from '../../import/general/api-url.js';

const ROOT = path.resolve(__dirname, '../../..');

//
// each card: its title, its text, its link's words and address, and the page of
// the documentation that address is built from, for the two that lead there
//
const CARDS = [
    [
        'Data collection',
        'Stock prices, SEC filings, economic reports, interest rates, home values and weather alerts, gathered automatically.',
        'See what’s collected ›',
        '/stream',
    ],
    [
        'Charts',
        'How much data arrived each day and month.',
        'See the data ›',
        '/data',
    ],
    [
        'Knowledge graph',
        'Companies, filings and prices linked together, so you can see what connects to what.',
        'See the graph ›',
        '/graph',
    ],
    [
        'Models',
        'Predictions, scored against what really happened.',
        'See the models ›',
        '/model',
    ],
    [
        'Email alarms',
        'An email when data stops arriving, or a model gets a better version.',
        'How alarms work ›',
        `${DOCUMENTATION}/guide/alarms/`,
        'guide/alarms.md',
    ],
    [
        'API',
        'SEC filings, economic reports, interest rates, weather alerts and predictions, ready for your own programs.',
        'Read the API docs ›',
        `${DOCUMENTATION}/api/`,
        'api/index.md',
    ],
];

const EMAIL = 'mailto:jeff1evesque@yahoo.com';

//
// the site at `address`: this page, one other to arrive from, and under either
// the footer's link to Contact, which every page has
//
function open(address) {
    return render(
        <MemoryRouter initialEntries={[address]}>
            <Routes>
                <Route path='/services' element={<ServicesLayout />} />
                <Route path='/stream' element={<p>Another page</p>} />
            </Routes>
            <footer>
                <Link to='/services#contact'>Contact</Link>
            </footer>
        </MemoryRouter>
    );
}

const card = (title) => screen.getByRole('region', { name: title });

describe('the Services page (#378)', () => {
    beforeEach(() => {
        open('/services');
    });

    it('has a title, and a heading under it for each card and for Contact, in order', () => {
        expect(screen.getAllByRole('heading').map((heading) => [heading.tagName, heading.textContent])).toEqual([
            ['H1', 'Services'],
            ...CARDS.map(([title]) => ['H2', title]),
            ['H2', 'Contact'],
        ]);
    });

    it('draws a card\'s heading the size of /model\'s, an h5, whatever its level', () => {
        screen.getAllByRole('heading', { level: 2 }).forEach((heading) => expect(heading).toHaveClass('h5'));
    });

    it('says who can build one, and what this one does, under the title', () => {
        expect(screen.getByText('Jeff Levesque, LLC can build you a stock market website like this one. Here’s what this site does:')).toBeInTheDocument();
    });

    it('closes with what it doesn\'t offer', () => {
        expect(document.querySelector('.services').lastElementChild.textContent)
            .toBe('We don’t give trading advice. For stock prices, you’d need your own license.');
    });

    describe('its cards', () => {
        it.each(CARDS)('%s says what it is, and links to where it is', (title, text, words, address) => {
            const [says, sees] = card(title).querySelectorAll('p');
            const links = within(card(title)).getAllByRole('link');

            expect(says.textContent).toBe(text);
            expect(sees.textContent).toBe(words);
            expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([[words, address]]);
        });

        it('open the documentation\'s two in a tab of their own, and the site\'s four in this one', () => {
            const tabs = CARDS.map(([title]) => {
                const link = within(card(title)).getByRole('link');

                return [title, link.getAttribute('target'), link.getAttribute('rel')];
            });

            expect(tabs).toEqual([
                ['Data collection', null, null],
                ['Charts', null, null],
                ['Knowledge graph', null, null],
                ['Models', null, null],
                ['Email alarms', '_blank', 'noopener noreferrer'],
                ['API', '_blank', 'noopener noreferrer'],
            ]);
        });

        it('move to a page of the site without loading it again', async () => {
            await userEvent.click(screen.getByRole('link', { name: 'See what’s collected ›' }));

            expect(screen.getByText('Another page')).toBeInTheDocument();
        });

        it('link to pages the documentation has', () => {
            //
            // the documentation's site builds guide/alarms/ from guide/alarms.md
            //
            CARDS.filter(([, , , , source]) => source).forEach(([, , , , source]) => {
                expect({ source, exists: fs.existsSync(path.join(ROOT, 'documentation', source)) })
                    .toEqual({ source, exists: true });
            });
        });
    });

    describe('Contact', () => {
        it('asks what the reader would like built', () => {
            expect(card('Contact').querySelector('p').textContent)
                .toBe('Tell us what you’d like built: jeff1evesque@yahoo.com');
        });

        it('starts an email to the address from the address and from the green button', () => {
            const links = within(card('Contact')).getAllByRole('link');

            expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
                ['jeff1evesque@yahoo.com', EMAIL],
                ['Email us', EMAIL],
            ]);
            expect(links[1]).toHaveClass('btn', 'btn-primary');
        });
    });
});

describe('a link to #contact (#378)', () => {
    //
    // each element scrolled into sight, by its id, and how
    //
    let scrolled;

    const LANDED = ['contact', { block: 'start' }];
    const press = () => userEvent.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Contact' }));

    beforeEach(() => {
        scrolled = [];
        Element.prototype.scrollIntoView = function scrollIntoView(options) {
            scrolled.push([this.id, options]);
        };
    });

    afterEach(() => {
        delete Element.prototype.scrollIntoView;
    });

    it('lands on the Contact card as the page loads', () => {
        open('/services#contact');

        expect(card('Contact')).toHaveAttribute('id', 'contact');
        expect(scrolled).toEqual([LANDED]);
    });

    it('lands on it from another page', async () => {
        open('/stream');

        expect(scrolled).toEqual([]);

        await press();

        expect(card('Contact')).toBeInTheDocument();
        expect(scrolled).toEqual([LANDED]);
    });

    it('lands on it from the page itself, and again each time it is pressed there', async () => {
        open('/services');

        expect(scrolled).toEqual([]);

        await press();

        expect(scrolled).toEqual([LANDED]);

        //
        // from here the address is the one the reader is already at
        //
        await press();
        await press();

        expect(scrolled).toEqual([LANDED, LANDED, LANDED]);
    });

    it.each(['/services', '/services#models'])('leaves the page where it is without one, at %s', (address) => {
        open(address);

        expect(scrolled).toEqual([]);
    });

    it('draws the card where there is no way to scroll, as under jsdom', () => {
        delete Element.prototype.scrollIntoView;
        open('/services#contact');

        expect(card('Contact')).toBeInTheDocument();
    });
});

describe('its stylesheet (#378)', () => {
    //
    // a partial's text, its comments taken out
    //
    const read = (file) => fs.readFileSync(path.join(ROOT, 'scss', file), 'utf8').replace(/\/\/.*$/gm, '');
    const source = read('_services.scss');
    const margin = (text) => (text.match(/scroll-margin-top:\s*([^;]+);/) || [])[1];

    it('lays the cards three across, two from 768px to 991px, and one under that', () => {
        //
        // the grid's columns on any screen, then in each media query after it
        //
        const across = source.split('@media ').map((part, at) => [
            at ? part.slice(0, part.indexOf(' {')) : 'any',
            (part.match(/\.services-grid \{[^}]*?grid-template-columns:\s*([^;]+);/) || [])[1],
        ]);

        expect(across).toEqual([
            ['any', 'repeat(3, minmax(0, 1fr))'],
            ['(max-width: 991.98px)', 'repeat(2, minmax(0, 1fr))'],
            ['(max-width: 767.98px)', 'minmax(0, 1fr)'],
        ]);
    });

    it('stops the Contact card below a phone\'s pinned header, as far as the other views that scroll', () => {
        expect(source).toMatch(/\.small-viewport \.anonymous \.services-contact \{\s*scroll-margin-top:/);
        expect(margin(source)).toBe('calc(57px + 1.5rem)');
        expect(margin(source)).toBe(margin(read('_navigation_anonymous.scss')));
    });
});
