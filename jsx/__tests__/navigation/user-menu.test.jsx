/**
 * user-menu.test.jsx: the header shown once somebody is signed in.
 *
 * Three areas are worth the coverage here.
 *
 * The first is sign-out, which is the only place in the navigation tree with
 * side effects: it dispatches LOGGED-OUT, clears sessionStorage, calls Cognito
 * and then navigates. The ORDER matters and is not obvious from reading it --
 * the local teardown happens BEFORE the remote sign-out is awaited, so a failing
 * Auth.signOut leaves the app locally signed out and remotely still signed in.
 * That is pinned rather than asserted as correct.
 *
 * The second is the anonymous fallback. getCurrentUser() answers 'anonymous'
 * when there is no user, and that string is then interpolated straight into the
 * profile urls -- so a menu rendered without a user offers links to '/anonymous'.
 *
 * The third is the site's pages (#380), which this header had no link to: a row on
 * a wide screen, and a list in the menu a phone or a tablet folds them into. What
 * they are, and which is on screen, is site-pages.jsx's, which the signed-out
 * header draws from too -- see header-menu.test.jsx.
 *
 * Note: '@aws-amplify/auth' is mocked. Unmocked Amplify throws without
 *       configuration, and these tests need to control whether sign-out resolves.
 *
 * Note: window.location is replaced for the sign-out tests. jsdom does not
 *       implement navigation and reports the attempt as a console error, which
 *       setup.js turns into a test failure.
 */

import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: { signOut: jest.fn() },
}));

//
// the model api's listing, which names the options models whose picks the menu
// links to (#290), and the option-pairs models whose pairs it links to (#365):
// never in by default, so a case that does not ask about the picks draws the menu
// as it always has
//
jest.mock('../../import/layout/model/source.js', () => ({
    loadListing: jest.fn(),
}));

import Auth from '@aws-amplify/auth';
import UserMenu, { pairModels, pickModels } from '../../import/navigation/user-menu.jsx';
import { colors, toRGB } from '../../import/general/colors.js';
import { loadListing } from '../../import/layout/model/source.js';
import { listingOf, optionsListingOf, optionsModelOf } from '../../test-support/model-fixtures.js';
import { PAIRS_TASK, format12Of, format13ListingOf, pairsModelOf } from '../../test-support/model-fixtures.js';

const DESKTOP = 1024;
const TABLET = 768;
const MOBILE = 375;

//
// where the router is, so a test can tell a link the router followed from one it
// never saw
//
function Where() {
    return <output data-testid='where'>{useLocation().pathname}</output>;
}

function renderMenu({ user, width = DESKTOP, dispatchLogout = jest.fn(), path = '/' } = {}) {
    window.innerWidth = width;

    render(
        <MemoryRouter initialEntries={[path]}>
            <UserMenu user={user} dispatchLogout={dispatchLogout} />
            <Where />
        </MemoryRouter>
    );

    return { dispatchLogout };
}

//
// react-bootstrap does not mount a dropdown's menu until it is opened, so every
// assertion about the items has to open it first
//
async function openUserDropdown() {
    await userEvent.click(document.querySelector('#basic-nav-dropdown'));
}

//
// the button a phone or a tablet has on its bar, which opens the folded menu, and
// whether that menu is open
//
const menuButton = () => document.querySelector('.navbar-toggler');
const menuOpen = () => !menuButton().classList.contains('collapsed');

async function openMenu() {
    await userEvent.click(menuButton());
}

const comesBefore = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

beforeEach(() => {
    Auth.signOut.mockReset();
    Auth.signOut.mockResolvedValue(undefined);
    loadListing.mockReset();
    loadListing.mockReturnValue(new Promise(() => {}));
});

afterEach(() => {
    window.innerWidth = DESKTOP;
    sessionStorage.clear();
});

describe('the desktop dropdown', () => {
    it('greets the signed-in user by name', async () => {
        renderMenu({ user: { name: 'jeff' } });
        await openUserDropdown();

        expect(screen.getByText('Welcome jeff!')).toBeInTheDocument();
    });

    it('builds the profile links from the username', async () => {
        renderMenu({ user: { name: 'jeff' } });
        await openUserDropdown();

        expect(screen.getByRole('link', { name: 'My Profile' }))
            .toHaveAttribute('href', '/jeff');
        expect(screen.getByRole('link', { name: 'Account Settings' }))
            .toHaveAttribute('href', '/jeff/settings');
    });

    it('carries a sign-out item pointing at /logout', async () => {
        renderMenu({ user: { name: 'jeff' } });
        await openUserDropdown();

        expect(screen.getByRole('link', { name: 'Sign out' }))
            .toHaveAttribute('href', '/logout');
    });
});

//
// the second menu, 'Session', whose four links each opened a 404 (#380)
//
describe('the menu that led nowhere', () => {
    it.each([
        ['a wide screen', DESKTOP],
        ['a tablet', TABLET],
        ['a phone', MOBILE],
    ])('is gone on %s, and the reader\'s own is the last thing in the header', async (label, width) => {
        renderMenu({ user: { name: 'jeff' }, width });
        await openUserDropdown();

        expect(screen.queryByText('Session')).toBeNull();
        expect(document.querySelector('svg.books')).toBeNull();
        ['Add new data', 'Append data', 'Generate model', 'Make prediction'].forEach((name) => {
            expect(screen.queryByText(name)).toBeNull();
        });
        expect(document.querySelector('a[href^="/session"]')).toBeNull();
        expect(document.querySelectorAll('#basic-nav-dropdown')).toHaveLength(1);
        expect(document.querySelector('.navbar-collapse').lastElementChild)
            .toContainElement(document.querySelector('#basic-nav-dropdown'));
    });
});

describe('the site\'s pages on a wide screen (#380)', () => {
    const row = () => document.querySelector('.site-links > div');

    it('links to the five after the house, in the signed-out header\'s order, on one row', () => {
        renderMenu({ user: { name: 'jeff' } });

        expect([...row().children].map((item) => item.textContent))
            .toEqual(['Stream', '|', 'Data', '|', 'Graph', '|', 'Model', '|', 'Services']);
        expect(comesBefore(document.querySelector('.navbar-brand'), row())).toBe(true);
        expect(comesBefore(row(), screen.getByRole('button', { name: 'Dark theme' }))).toBe(true);
    });

    it.each([
        ['/stream', 'Stream'],
        ['/stream/sec/alarm', 'Stream'],
        ['/data', 'Data'],
        ['/graph', 'Graph'],
        ['/graph/retrieval', 'Graph'],
        ['/model', 'Model'],
        ['/model/pt-options/picks', 'Model'],
        ['/services', 'Services'],
        ['/services#contact', 'Services'],
    ])('on %s, marks %s as where the reader is, and nothing else', (path, label) => {
        renderMenu({ user: { name: 'jeff' }, path });

        expect([...row().querySelectorAll('.active')].map((link) => link.textContent)).toEqual([label]);
    });

    it.each([
        ['the home page', '/'],
        ['the reader\'s own page', '/jeff'],
        ['their settings', '/jeff/settings'],
    ])('marks none of them on %s', (label, path) => {
        renderMenu({ user: { name: 'jeff' }, path });

        expect(row().querySelector('.active, [aria-current]')).toBeNull();
    });

    it('goes to a page through the router, and moves the mark to it', async () => {
        renderMenu({ user: { name: 'jeff' }, path: '/model' });

        expect(screen.getByRole('link', { name: 'Model' })).toHaveAttribute('aria-current', 'page');

        await userEvent.click(screen.getByRole('link', { name: 'Services' }));

        expect(screen.getByTestId('where')).toHaveTextContent('/services');
        expect(screen.getByRole('link', { name: 'Services' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Model' })).not.toHaveAttribute('aria-current');
    });

    it('opens Graph onto its two pages, the one on screen marked, each through the router', async () => {
        renderMenu({ user: { name: 'jeff' }, path: '/graph' });

        await userEvent.click(screen.getByRole('button', { name: 'Graph' }));

        const entries = [...document.querySelectorAll('.site-links .dropdown-menu.show a')];

        expect(entries.map((entry) => [entry.textContent, entry.getAttribute('href')]))
            .toEqual([['Training Graph', '/graph'], ['Retrieval Graph', '/graph/retrieval']]);
        expect(entries.map((entry) => entry.classList.contains('active'))).toEqual([true, false]);

        await userEvent.click(entries[1]);

        expect(screen.getByTestId('where')).toHaveTextContent('/graph/retrieval');
        expect(document.querySelector('.dropdown-menu.show')).toBeNull();
    });
});

describe('the site\'s pages in the folded menu (#380)', () => {
    const list = () => screen.getByRole('navigation', { name: 'Site' });
    const pick = (name) => userEvent.click(within(list()).getByRole('link', { name }));

    it.each([
        ['a phone', MOBILE],
        ['a tablet', TABLET],
    ])('are the signed-out phone\'s six rows on %s, over the reader\'s own menu', async (label, width) => {
        renderMenu({ user: { name: 'jeff' }, width });
        await openMenu();

        expect([...list().children].map((entry) => [entry.textContent, entry.getAttribute('href')])).toEqual([
            ['Stream', '/stream'],
            ['Data', '/data'],
            ['Training Graph', '/graph'],
            ['Retrieval Graph', '/graph/retrieval'],
            ['Model', '/model'],
            ['Services', '/services'],
        ]);
        expect(comesBefore(list(), document.querySelector('#basic-nav-dropdown'))).toBe(true);
    });

    it.each([
        ['/stream/sec/alarm', 'Stream'],
        ['/data', 'Data'],
        ['/graph/all-sources.2026-09.20260924T050042Z.1024d', 'Training Graph'],
        ['/graph/retrieval/2026-09-23', 'Retrieval Graph'],
        ['/model/pt-gnn', 'Model'],
        ['/services', 'Services'],
    ])('mark %s as on %s, and nothing else', (path, label) => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE, path });

        const marked = [...list().querySelectorAll('.active, [aria-current="page"]')];

        expect(marked.map((entry) => entry.textContent)).toEqual([label]);
        expect(marked[0]).toHaveClass('active');
        expect(marked[0]).toHaveAttribute('aria-current', 'page');
    });

    it('mark nothing on the reader\'s own page', () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE, path: '/jeff' });

        expect(list().querySelector('.active, [aria-current]')).toBeNull();
    });

    it('open and close from the bar\'s button', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });

        expect(menuOpen()).toBe(false);

        await openMenu();
        expect(menuOpen()).toBe(true);

        await userEvent.click(menuButton());
        expect(menuOpen()).toBe(false);
    });

    it('go to the one picked through the router, and close the menu', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE, path: '/stream' });
        await openMenu();
        await pick('Retrieval Graph');

        expect(screen.getByTestId('where')).toHaveTextContent('/graph/retrieval');
        expect(menuOpen()).toBe(false);
    });

    it('close the menu when the page already on screen is picked', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE, path: '/stream' });
        await openMenu();
        await pick('Stream');

        expect(screen.getByTestId('where')).toHaveTextContent('/stream');
        expect(menuOpen()).toBe(false);
    });
});

describe('the width the header folds at (#380)', () => {
    //
    // the bar and what is on it fold together, at the width the page's own
    // 'large-viewport' starts at. Bootstrap's 'lg' starts a pixel sooner, and at
    // 992px the bar was open with the folded menu on it, its icons off the screen
    //
    const parts = () => ({
        open: document.querySelector('.navbar').className.includes('navbar-expand'),
        row: document.querySelector('.site-links') !== null,
        button: menuButton() !== null,
        list: document.querySelector('.site-list') !== null,
    });
    const WIDE = { open: true, row: true, button: false, list: false };
    const FOLDED = { open: false, row: false, button: true, list: true };

    it.each([
        [320, FOLDED],
        [577, FOLDED],
        [991, FOLDED],
        [992, FOLDED],
        [993, WIDE],
        [1920, WIDE],
    ])('is all one or all the other at %ipx', (width, expected) => {
        renderMenu({ user: { name: 'jeff' }, width });

        expect(parts()).toEqual(expected);
    });

    it('follows the window as it is resized', () => {
        const resize = (width) => act(() => {
            window.innerWidth = width;
            window.dispatchEvent(new Event('resize'));
        });

        renderMenu({ user: { name: 'jeff' }, width: 993 });
        expect(parts()).toEqual(WIDE);

        resize(992);
        expect(parts()).toEqual(FOLDED);

        resize(993);
        expect(parts()).toEqual(WIDE);
    });
});

describe('the anonymous fallback', () => {
    it.each([
        ['no user prop', undefined],
        ['an empty username', { name: '' }],
        ['an explicit anonymous user', { name: 'anonymous' }],
    ])('falls back to anonymous given %s', async (label, user) => {
        renderMenu({ user });
        await openUserDropdown();

        expect(screen.getByText('Welcome anonymous!')).toBeInTheDocument();
    });

    it('points the profile links at a literal /anonymous', async () => {
        //
        // WORTH KNOWING: the fallback username is interpolated into the urls
        // without a further check, so an anonymous render offers 'My Profile'
        // linking to '/anonymous'. That url matches the '/:user' route, so it
        // renders an empty profile page rather than a 404.
        //
        renderMenu({ user: undefined });
        await openUserDropdown();

        expect(screen.getByRole('link', { name: 'My Profile' }))
            .toHaveAttribute('href', '/anonymous');
        expect(screen.getByRole('link', { name: 'Account Settings' }))
            .toHaveAttribute('href', '/anonymous/settings');
    });
});

describe('the mobile dropdown', () => {
    it('labels the toggle with the username instead of hiding it behind an icon', () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });

        expect(screen.getByText('jeff')).toBeInTheDocument();
    });

    it('drops the greeting row that the desktop menu carries', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });
        await openUserDropdown();

        expect(screen.queryByText('Welcome jeff!')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'My Profile' })).toBeInTheDocument();
    });

    it('keeps sign-out available', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });
        await openUserDropdown();

        expect(screen.getByRole('link', { name: 'Sign out' })).toBeInTheDocument();
    });
});

describe('signing out', () => {
    let realLocation;

    beforeEach(() => {
        realLocation = Object.getOwnPropertyDescriptor(window, 'location');
        Object.defineProperty(window, 'location', {
            configurable: true,
            writable: true,
            value: { href: 'http://localhost/', pathname: '/' },
        });
    });

    afterEach(() => {
        Object.defineProperty(window, 'location', realLocation);
    });

    async function signOut(dispatchLogout = jest.fn()) {
        renderMenu({ user: { name: 'jeff' }, dispatchLogout });
        await openUserDropdown();
        await userEvent.click(screen.getByRole('link', { name: 'Sign out' }));
        return dispatchLogout;
    }

    it('dispatches the logout action', async () => {
        const dispatchLogout = await signOut();

        expect(dispatchLogout).toHaveBeenCalledWith({
            type: 'LOGGED-OUT',
            user: { name: 'anonymous' },
        });
    });

    it('clears the cached username', async () => {
        sessionStorage.setItem('username', 'jeff');

        await signOut();

        expect(sessionStorage.getItem('username')).toBeNull();
    });

    it('signs out of cognito', async () => {
        await signOut();

        expect(Auth.signOut).toHaveBeenCalledTimes(1);
    });

    it('lands the visitor on /login rather than /logout', async () => {
        //
        // the item's href is '/logout', but handleClick preventDefaults it and
        // redirects to '/login' -- '/logout' exists in the route table only so
        // the link has somewhere to point.
        //
        await signOut();

        await waitFor(() => expect(window.location.href).toBe('/login'));
    });

    it('tears down local state before cognito has confirmed anything', async () => {
        //
        // WORTH KNOWING: handleClick dispatches LOGGED-OUT and clears
        // sessionStorage BEFORE awaiting Auth.signOut. When the remote call
        // fails the redirect is skipped, so the visitor stays on the page --
        // but the app already believes they are anonymous while Cognito still
        // holds a valid session. Signing back in is the only way out.
        //
        Auth.signOut.mockRejectedValue(new Error('network down'));
        sessionStorage.setItem('username', 'jeff');

        const dispatchLogout = await signOut();

        expect(dispatchLogout).toHaveBeenCalledTimes(1);
        expect(sessionStorage.getItem('username')).toBeNull();
        expect(window.location.href).toBe('http://localhost/');
    });

    it('closes a phone\'s menu, as any entry of the reader\'s own does', async () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });
        await openMenu();
        await openUserDropdown();

        expect(menuOpen()).toBe(true);

        await userEvent.click(screen.getByRole('link', { name: 'Sign out' }));

        expect(menuOpen()).toBe(false);
    });

    it('does not navigate when cognito rejects', async () => {
        Auth.signOut.mockRejectedValue(new Error('network down'));

        await signOut();

        await waitFor(() => expect(Auth.signOut).toHaveBeenCalled());
        expect(window.location.href).toBe('http://localhost/');
    });
});

//
// the light and dark switch in the signed-in header -- see theme-toggle.jsx. On
// the black bar in either theme, beside what ends it.
//
describe('the house on the bar', () => {
    //
    // the signed-in bar's house behaves as the anonymous one does -- see
    // HomeBrand in menu-items/home.jsx
    //
    const roof = () => toRGB(document.querySelector('.navbar-brand svg.home path').style.fill);

    it('has a green roof on the home page', () => {
        renderMenu({ user: { name: 'jeff' }, path: '/' });

        expect(roof()).toBe(toRGB(colors['green-3']));
    });

    it('has a gray roof on any other page', () => {
        renderMenu({ user: { name: 'jeff' }, path: '/stream' });

        expect(roof()).toBe(toRGB(colors['gray-5']));
    });
});

describe('the theme switch', () => {
    const toggle = () => screen.getByRole('button', { name: 'Dark theme' });

    it('sits just left of the user\'s menu on a wide screen', () => {
        renderMenu({ user: { name: 'jeff' } });

        expect(toggle()).toHaveClass('theme-toggle-bar');
        expect(comesBefore(toggle(), document.querySelector('.svg-dropdown-user'))).toBe(true);
    });

    it('sits on a phone\'s bar beside the menu button, not inside the menu', () => {
        renderMenu({ user: { name: 'jeff' }, width: MOBILE });

        expect(toggle().closest('.navbar-collapse')).toBeNull();
        expect(comesBefore(toggle(), document.querySelector('.navbar-toggler'))).toBe(true);
    });

    it.each([
        ['a wide screen', DESKTOP],
        ['a phone', MOBILE],
    ])('is drawn once on %s', (label, width) => {
        renderMenu({ user: { name: 'jeff' }, width });

        expect(screen.getAllByRole('button', { name: 'Dark theme' })).toHaveLength(1);
    });
});

describe('the links to each options model\'s picks (#290)', () => {
    //
    // a format 3 listing with a second options model beside pt-options, and the
    // menu drawn once it is in
    //
    function twoOptions(overrides = {}) {
        const listing = optionsListingOf();

        return { ...listing, models: listing.models.concat([optionsModelOf({ name: 'tables-options', ...overrides })]) };
    }

    async function withListing(listing, options = {}) {
        loadListing.mockResolvedValue(listing);

        await act(async () => {
            renderMenu({ user: { name: 'jeff' }, ...options });
        });
        await openUserDropdown();
    }

    //
    // the open menu's links, in the order they are drawn
    //
    const linksShown = () => [...document.querySelectorAll('.dropdown-menu.show a.dropdown-item')].map((link) => link.textContent);

    it('lists each options model under an "Option picks" heading, each leading to its picks page', async () => {
        await withListing(twoOptions());

        const menu = document.querySelector('.dropdown-menu.show');

        expect(within(menu).getByText('Option picks')).toHaveClass('dropdown-header');
        expect(within(menu).getByRole('link', { name: 'pt-options' })).toHaveAttribute('href', '/model/pt-options/picks');
        expect(within(menu).getByRole('link', { name: 'tables-options' })).toHaveAttribute('href', '/model/tables-options/picks');
        expect(loadListing).toHaveBeenCalledTimes(1);
    });

    it('puts them after Account Settings and before signing out, by name', async () => {
        await withListing(twoOptions());

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', 'pt-options', 'tables-options', 'Sign out']);
    });

    it('lists them on a phone\'s menu too, ruled off from signing out', async () => {
        await withListing(twoOptions(), { width: MOBILE });

        const heading = screen.getByText('Option picks');

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', 'pt-options', 'tables-options', 'Sign out']);
        expect(screen.getByRole('link', { name: 'tables-options' }).nextElementSibling).toHaveClass('dropdown-divider');
        expect(heading.previousElementSibling).toHaveClass('dropdown-divider');
    });

    it('leaves out a retired options model', async () => {
        await withListing(twoOptions({ retired: '2026-10-19' }));

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', 'pt-options', 'Sign out']);
    });

    it.each([
        ['a listing with no options model', () => listingOf()],
        ['a listing that could not be had', () => null],
    ])('draws no heading and no link for %s', async (label, listing) => {
        await withListing(listing());

        expect(screen.queryByText('Option picks')).toBeNull();
        expect(linksShown()).toEqual(['My Profile', 'Account Settings', 'Sign out']);
    });

    it('lets go of a listing that lands after the menu has gone', async () => {
        let land;

        loadListing.mockReturnValue(new Promise((done) => { land = done; }));

        const view = render(
            <MemoryRouter>
                <UserMenu user={{ name: 'jeff' }} dispatchLogout={jest.fn()} />
            </MemoryRouter>
        );

        view.unmount();
        await act(async () => land(twoOptions()));

        expect(screen.queryByText('Option picks')).toBeNull();
    });
});

describe('the links to each option-pairs model\'s pairs (#365)', () => {
    //
    // format 13's options models, by name, whose picks the menu links to, and
    // its three option-pairs models
    //
    const OPTIONS = ['pt-options', 'tables-options', 'tables-options-rates'];
    const PAIRS = ['tables-pairs', 'tables-pairs-lstm', 'tables-pairs-trained'];

    async function withListing(listing, options = {}) {
        loadListing.mockResolvedValue(listing);

        await act(async () => {
            renderMenu({ user: { name: 'jeff' }, ...options });
        });
        await openUserDropdown();
    }

    //
    // format 13's listing with one of its option-pairs models changed
    //
    function withPairs(name, overrides) {
        const listing = format13ListingOf();

        return { ...listing, models: listing.models.map((model) => (model.name === name ? { ...model, ...overrides } : model)) };
    }

    const linksShown = () => [...document.querySelectorAll('.dropdown-menu.show a.dropdown-item')].map((link) => link.textContent);

    it('follows the options models\' picks under the same heading, by name, each leading to its pairs page', async () => {
        await withListing(format13ListingOf());

        const menu = document.querySelector('.dropdown-menu.show');

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', ...OPTIONS, ...PAIRS, 'Sign out']);
        expect(within(menu).getAllByText('Option picks')).toHaveLength(1);
        PAIRS.forEach((name) => {
            expect(within(menu).getByRole('link', { name: name })).toHaveAttribute('href', `/model/${name}/pairs`);
        });
        expect(loadListing).toHaveBeenCalledTimes(1);
    });

    it('leaves the options models\' links as a format 12 listing draws them', async () => {
        await withListing(format12Of(format13ListingOf()));

        const before = [...document.querySelectorAll('.dropdown-menu.show a.dropdown-item')].map((link) => link.outerHTML);

        document.body.innerHTML = '';
        await withListing(format13ListingOf());

        const after = [...document.querySelectorAll('.dropdown-menu.show a.dropdown-item')].map((link) => link.outerHTML);

        expect(after.filter((link) => !link.includes('/pairs'))).toEqual(before);
        expect(linksShown()).toEqual(['My Profile', 'Account Settings', ...OPTIONS, ...PAIRS, 'Sign out']);
        OPTIONS.forEach((name) => {
            expect(screen.getByRole('link', { name: name })).toHaveAttribute('href', `/model/${name}/picks`);
        });
    });

    it('lists them on a phone\'s menu too, the last ruled off from signing out', async () => {
        await withListing(format13ListingOf(), { width: MOBILE });

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', ...OPTIONS, ...PAIRS, 'Sign out']);
        expect(screen.getByRole('link', { name: 'tables-pairs-trained' }).nextElementSibling).toHaveClass('dropdown-divider');
        expect(screen.getByRole('link', { name: 'tables-options-rates' }).nextElementSibling).toHaveTextContent(/^tables-pairs$/);
    });

    it.each([
        ['retired', { retired: '2027-02-01' }],
        ['taken down', { down: { since: '2027-02-01', reason: 'worse', days: 1, in_a_row: 5, hold: 20 } }],
    ])('leaves out one %s, whose pairs are not this night\'s', async (_, overrides) => {
        await withListing(withPairs('tables-pairs-lstm', overrides));

        expect(linksShown()).toEqual(['My Profile', 'Account Settings', ...OPTIONS, 'tables-pairs', 'tables-pairs-trained', 'Sign out']);
    });

    it('draws the heading for option-pairs models where the listing has no options model', async () => {
        await withListing({ tasks: [PAIRS_TASK], models: [pairsModelOf('tables-pairs', 'none')] });

        expect(screen.getByText('Option picks')).toHaveClass('dropdown-header');
        expect(linksShown()).toEqual(['My Profile', 'Account Settings', 'tables-pairs', 'Sign out']);
        expect(screen.getByRole('link', { name: 'tables-pairs' })).toHaveAttribute('href', '/model/tables-pairs/pairs');
    });
});

describe('pairModels (#365)', () => {
    it('names every option-pairs model still trained, by name, the formula among them, and no options model', () => {
        expect(pairModels(format13ListingOf())).toEqual(['tables-pairs', 'tables-pairs-lstm', 'tables-pairs-trained']);
        expect(pickModels(format13ListingOf())).toEqual(['pt-options', 'tables-options', 'tables-options-rates']);
    });

    it('names none retired or taken down', () => {
        expect(pairModels({
            tasks: [PAIRS_TASK],
            models: [
                pairsModelOf('tables-pairs', 'both'),
                pairsModelOf('tables-pairs-trained', 'both', { retired: '2027-02-01' }),
                pairsModelOf('tables-pairs-lstm', 'both', { down: { since: '2027-02-01', reason: 'worse', days: 1, in_a_row: 5, hold: 30 } }),
            ],
        })).toEqual(['tables-pairs']);
    });

    it('names none for a listing that could not be had, or one with no option-pairs model', () => {
        expect(pairModels(null)).toEqual([]);
        expect(pairModels(optionsListingOf())).toEqual([]);
        expect(pairModels(format12Of(format13ListingOf()))).toEqual([]);
    });
});

describe('pickModels (#290)', () => {
    it('names every options model still trained, by name', () => {
        expect(pickModels({
            tasks: optionsListingOf().tasks,
            models: [
                optionsModelOf({ name: 'zeta-options' }),
                optionsModelOf({ name: 'alpha-options' }),
                optionsModelOf({ name: 'gone-options', retired: '2026-10-01' }),
            ].concat(listingOf().models),
        })).toEqual(['alpha-options', 'zeta-options']);
    });

    it('names none taken down, whose last picks are not this night\'s (#295)', () => {
        expect(pickModels({
            tasks: optionsListingOf().tasks,
            models: [
                optionsModelOf({ name: 'alpha-options' }),
                optionsModelOf({ name: 'down-options', down: { since: '2026-10-23', reason: 'not_ahead', days: null, in_a_row: null } }),
            ],
        })).toEqual(['alpha-options']);
    });

    it('names none for a listing that could not be had, or a model of a task it does not describe', () => {
        expect(pickModels(null)).toEqual([]);
        expect(pickModels({ tasks: [], models: [optionsModelOf()] })).toEqual([]);
    });
});
