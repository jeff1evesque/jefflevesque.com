/**
 * page-layout.test.jsx: the outermost page chrome.
 *
 * PageLayout decides three things and nothing else: which menu to show (signed in
 * or not), which viewport class the shell carries, and whether the spinner is on.
 * Everything else it merely nests.
 *
 * Note: named 'page-layout' rather than 'page' because __tests__/layout/page.test.jsx
 *       already exists and does NOT test this file -- it drives MainRoute through the
 *       real reducers. layout/page.jsx sat at 0% behind that name.
 *
 * Note: MainRoute and both menu containers are mocked as probes. MainRoute pulls in
 *       the entire route table, and therefore most of the app, so rendering it here
 *       would test everything and pin nothing.
 *
 * Note: 'rearm/lib/Breakpoint' is mocked so the viewport branch can be chosen
 *       directly. It measures a real window, which under jsdom is always the same
 *       size, so the medium and small branches are otherwise unreachable.
 *
 * Note: drawn inside a router, as content.jsx mounts it: the footer's Contact is
 *       a router's link (#378).
 */

import React from 'react';
import { act, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';

jest.mock('../../import/route/main-route.jsx', () => ({
    __esModule: true,
    default: () => <div data-testid='main-route' />,
}));

jest.mock('../../import/redux/container/user-menu.jsx', () => ({
    __esModule: true,
    default: () => <div data-testid='user-menu' />,
}));

jest.mock('../../import/redux/container/header-menu.jsx', () => ({
    __esModule: true,
    default: () => <div data-testid='header-menu' />,
}));

jest.mock('../../import/general/spinner.jsx', () => ({
    __esModule: true,
    default: () => <div data-testid='spinner' />,
}));

jest.mock('rearm/lib/Breakpoint', () => ({
    BreakpointRender: ({ children }) => children(global.__bp),
}));

jest.mock('react-device-detect', () => ({
    get isMobile() {
        return global.__isMobile;
    },
}));

import PageLayout, { copyrightYears } from '../../import/layout/page.jsx';
import { DOCUMENTATION, TERMS } from '../../import/general/api-url.js';
import { noteResponse, resetRateLimit } from '../../import/general/rate-limit.js';
import { blockedAnswer } from '../../test-support/blocked-answer.js';

//
// the three sizes the render tree distinguishes, smallest first, so isGt and isLte
// can be answered by comparing positions.
//
const ORDER = ['small', 'medium', 'large'];

function breakpoint(size) {
    const at = ORDER.indexOf(size);

    return {
        isGt: (other) => at > ORDER.indexOf(other),
        isLte: (other) => at <= ORDER.indexOf(other),
    };
}

//
// where the router is, so a test can tell a link the router followed from one it
// never saw
//
function Where() {
    const { pathname, hash } = useLocation();

    return <output data-testid='where'>{`${pathname}${hash}`}</output>;
}

function setup(props = {}, { size = 'large', mobile = false, path = '/' } = {}) {
    global.__bp = breakpoint(size);
    global.__isMobile = mobile;

    return render(
        <MemoryRouter initialEntries={[path]}>
            <PageLayout {...props} />
            <Where />
        </MemoryRouter>
    );
}

const shell = () => document.querySelector('[class*="-viewport"]');

beforeEach(() => {
    global.__bp = breakpoint('large');
    global.__isMobile = false;
});

describe('the shell', () => {
    it('always renders the route table', () => {
        const { getByTestId } = setup();

        expect(getByTestId('main-route')).toBeTruthy();
    });

    it('puts the routes inside the content column', () => {
        setup();

        expect(document.querySelector('.content [data-testid="main-route"]')).toBeTruthy();
    });

    it('renders the menu in its own container', () => {
        setup();

        expect(document.querySelector('.menu-container')).toBeTruthy();
    });

    it('carries the fluid container class', () => {
        setup();

        expect(shell().className).toContain('container-fluid');
    });
});

describe('the notice while the api has said to wait (#210)', () => {
    afterEach(() => {
        resetRateLimit();
    });

    it('is not there while there is no wait', () => {
        setup();

        expect(document.querySelector('.rate-limit-notice')).toBeNull();
    });

    it('sits under the header and over the page, on every page', async () => {
        setup();

        await act(async () => {
            await noteResponse(blockedAnswer());
        });

        const notice = document.querySelector('.rate-limit-row');

        expect(notice).not.toBeNull();
        expect(notice.previousElementSibling).toHaveClass('menu-container');
        expect(notice.nextElementSibling).toHaveClass('content');
    });

    it('is there for a signed-in reader too', async () => {
        setup({ user: { name: 'jeff' } });

        await act(async () => {
            await noteResponse(blockedAnswer());
        });

        expect(document.querySelector('.authenticated .rate-limit-notice')).not.toBeNull();
    });
});

describe('the viewport class', () => {
    it.each([
        ['large', 'large-viewport'],
        ['medium', 'medium-viewport'],
        ['small', 'small-viewport'],
    ])('%s renders %s', (size, expected) => {
        //
        // the nested ternary in render() maps three breakpoint answers onto three
        // class names. Getting one wrong styles the whole page for the wrong device,
        // and nothing else in the tree would notice.
        //
        setup({}, { size });

        expect(shell().className).toContain(expected);
    });
});

describe('the device class', () => {
    it('marks a desktop as not-mobile', () => {
        setup({}, { mobile: false });

        expect(shell().className).toContain('not-mobile');
    });

    it('marks a phone as mobile', () => {
        setup({}, { mobile: true });

        expect(shell().className).toContain('mobile');
        expect(shell().className).not.toContain('not-mobile');
    });
});

describe('which menu is shown', () => {
    it('shows the user menu to a signed-in visitor', () => {
        const { getByTestId } = setup({ user: { name: 'jeff' } });

        expect(getByTestId('user-menu')).toBeTruthy();
        expect(document.querySelector('[data-testid="header-menu"]')).toBeNull();
    });

    it('marks the tree authenticated for a signed-in visitor', () => {
        setup({ user: { name: 'jeff' } });

        expect(document.querySelector('.authenticated')).toBeTruthy();
        expect(document.querySelector('.anonymous')).toBeNull();
    });

    it('shows the header menu to a signed-out visitor', () => {
        const { getByTestId } = setup({ user: { name: 'anonymous' } });

        expect(getByTestId('header-menu')).toBeTruthy();
        expect(document.querySelector('[data-testid="user-menu"]')).toBeNull();
    });

    it('treats the literal name "anonymous" as signed out', () => {
        //
        // the signed-in test is a name that is present AND not the string
        // 'anonymous' -- the reducer's default. So a real user actually named
        // anonymous would be shown the signed-out chrome.
        //
        setup({ user: { name: 'anonymous' } });

        expect(document.querySelector('.anonymous')).toBeTruthy();
    });

    it('treats a missing user prop as signed out', () => {
        setup();

        expect(document.querySelector('.anonymous')).toBeTruthy();
    });

    it('treats an empty name as signed out', () => {
        setup({ user: { name: '' } });

        expect(document.querySelector('.anonymous')).toBeTruthy();
    });

    it('wraps the signed-out menu in a bootstrap container on desktop', () => {
        setup({ user: { name: 'anonymous' } }, { mobile: false });

        expect(document.querySelector('.menu-container .container [data-testid="header-menu"]'))
            .toBeTruthy();
    });

    it('drops that container on a phone, where it would add dead margin', () => {
        setup({ user: { name: 'anonymous' } }, { mobile: true });

        expect(document.querySelector('.menu-container .container')).toBeNull();
        expect(document.querySelector('[data-testid="header-menu"]')).toBeTruthy();
    });

    it('does not wrap the signed-in menu at all', () => {
        //
        // asymmetry worth recording: only the anonymous branch gets the wrapping
        // div, so the two menus sit at different depths.
        //
        setup({ user: { name: 'jeff' } });

        expect(document.querySelector('.menu-container > [data-testid="user-menu"]')).toBeTruthy();
    });
});

describe('the spinner', () => {
    it('appears while an effect is pending', () => {
        const { getByTestId } = setup({ effects: { spinner: true } });

        expect(getByTestId('spinner')).toBeTruthy();
    });

    it('stays away when no effect is pending', () => {
        setup({ effects: { spinner: false } });

        expect(document.querySelector('[data-testid="spinner"]')).toBeNull();
    });

    it('stays away when there are no effects at all', () => {
        setup();

        expect(document.querySelector('[data-testid="spinner"]')).toBeNull();
    });

    it('sits alongside the content rather than replacing it', () => {
        //
        // it overlays; the page underneath must still be mounted, or a pending
        // request would blank the view.
        //
        const { getByTestId } = setup({ effects: { spinner: true } });

        expect(getByTestId('main-route')).toBeTruthy();
    });
});

describe('the footer', () => {
    const footer = () => document.querySelector('footer.site-footer');

    afterEach(() => {
        jest.useRealTimers();
    });

    it.each([
        ['a signed-out', { name: 'anonymous' }, '.anonymous'],
        ['a signed-in', { name: 'jeff' }, '.authenticated'],
    ])('closes the page for %s visitor, after the content', (_, user, tree) => {
        setup({ user });

        expect(document.querySelector(`${tree} > .content + footer.site-footer`)).toBeTruthy();
    });

    it('runs from the first year to this one, read from the clock', () => {
        //
        // a year no build was ever made in, so a hand-written one cannot pass
        //
        jest.useFakeTimers().setSystemTime(new Date(2031, 4, 1));

        setup();

        expect(footer().querySelector('span').textContent).toBe('\u00A9 2026\u20132031 Jeff Levesque');
    });

    it.each([
        [2026, '2026'],
        [2027, '2026\u20132027'],
        [2040, '2026\u20132040'],
    ])('reads %i as %s', (year, years) => {
        expect(copyrightYears(year)).toBe(years);
    });

    it('stays one year for a clock set before the site was', () => {
        expect(copyrightYears(2025)).toBe('2026');
    });

    it('reads one year in the year the site was first published', () => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 9, 3));

        setup();

        expect(footer().querySelector('span').textContent).toBe('\u00A9 2026 Jeff Levesque');
    });

    //
    // Contact, for whoever is reading: the Services page at its Contact card, in
    // the tab they are in, where Docs and Terms each open one of their own (#378)
    //
    it.each([
        ['a visitor', { name: 'anonymous' }],
        ['a signed-in reader', { name: 'jeff' }],
    ])('links Contact, before Docs and Terms, for %s', (_, user) => {
        setup({ user });

        const links = within(footer()).getAllByRole('link');

        expect(links.map((link) => link.textContent)).toEqual(['Contact', 'Docs', 'Terms']);
        expect(links[0]).toHaveAttribute('href', '/services#contact');
        expect(links[0]).not.toHaveAttribute('target');
    });

    it.each([
        ['a visitor', { name: 'anonymous' }, '/stream'],
        ['a signed-in reader', { name: 'jeff' }, '/model/tables'],
        ['a reader already on the Services page', { name: 'anonymous' }, '/services'],
    ])('takes %s to the Contact card without a page load', async (_, user, path) => {
        //
        // followed by the router: its address moves, which a plain href would
        // leave where it was. A page load is an error here, since jsdom has none
        //
        const { getByTestId } = setup({ user }, { path });

        await userEvent.click(within(footer()).getByRole('link', { name: 'Contact' }));

        expect(getByTestId('where').textContent).toBe('/services#contact');
    });

    it.each([
        ['Docs', `${DOCUMENTATION}/`],
        ['Terms', TERMS],
    ])('links %s, in a tab of its own', (name, href) => {
        setup();

        const link = [...footer().querySelectorAll('a')].find((a) => a.textContent === name);

        expect(link.getAttribute('href')).toBe(href);
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('links the terms page of the documentation', () => {
        expect(TERMS).toBe(`${DOCUMENTATION}/terms/`);
    });
});

describe('where a page opens (#380)', () => {
    const real = window.scrollTo;

    beforeEach(() => {
        window.scrollTo = jest.fn();
    });

    afterEach(() => {
        window.scrollTo = real;
    });

    function follow(to) {
        const { getByText } = render(
            <MemoryRouter initialEntries={['/services']}>
                <PageLayout />
                <Link to={to}>go</Link>
            </MemoryRouter>
        );

        return userEvent.click(getByText('go'));
    }

    it('is its top, for a link to another page', async () => {
        await follow('/model');

        expect(window.scrollTo.mock.calls).toEqual([[{ top: 0, left: 0, behavior: 'instant' }]]);
    });

    it('is left to the page, for a link to a part of one', async () => {
        await follow('/data#listing');

        expect(window.scrollTo).not.toHaveBeenCalled();
    });
});

describe('the error boundary', () => {
    it('shows the fallback instead of a blank page when the tree throws', () => {
        //
        // the whole layout is wrapped, so this is the app's last line of defense: a
        // render error anywhere below becomes the fallback rather than an empty
        // document. React reports the caught error through console.error, which
        // setup.js would otherwise treat as a failure, so it is silenced here.
        //
        const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
        global.__bp = {
            isGt: () => {
                throw new Error('breakpoint exploded');
            },
            isLte: () => false,
        };
        global.__isMobile = false;

        const { container } = render(<MemoryRouter><PageLayout /></MemoryRouter>);

        expect(container.textContent).not.toBe('');
        expect(document.querySelector('[data-testid="main-route"]')).toBeNull();

        quiet.mockRestore();
    });
});
