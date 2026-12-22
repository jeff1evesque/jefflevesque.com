/**
 * page.test.jsx: url to layout routing.
 *
 * Rewritten from an enzyme suite that could not run. Beyond the dead 'src/'
 * import path, it pointed at 'layout/register.jsx', which does not exist --
 * registration moved to layout/register/register.jsx.
 *
 * Its assertions were also empty. Every case read:
 *
 *     expect(wrapper.find(SomeComponent)).toBeTruthy()
 *
 * and an enzyme wrapper is an object, so that is true whether the component
 * rendered or not. All five tests would have passed against a blank page.
 *
 * These assert on what a visitor actually sees at each url instead, which cannot
 * pass vacuously.
 *
 * Note: MainRoute imports every top level layout at module load, so this file
 *       pulls in a large share of the app. That is the point -- it is the closest
 *       thing here to a smoke test that the route table wires up at all.
 *
 * Note: '@aws-amplify/auth' is mocked. Several containers reach for the current
 *       user on mount, and unmocked Amplify throws without configuration.
 *
 * Note: 'general/account-api.js' is mocked, every call pending. The alarm page, the
 *       stream listing and Account Settings ask it on mount, and what they do with
 *       an answer is held in their own suites -- here, an answer landing after the
 *       assertions would be an update outside act().
 *
 * Note: one case draws the header too, and not the routes alone: a sign-up that goes on
 *       to set up MFA, which has to outlast the header changing over it (#380).
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { createStore, combineReducers } from 'redux';

jest.mock('@aws-amplify/auth', () => ({
    __esModule: true,
    default: {
        currentAuthenticatedUser: jest.fn().mockRejectedValue(new Error('not signed in')),
        signIn: jest.fn(),
        signUp: jest.fn(),
        setupTOTP: jest.fn(),
        signOut: jest.fn(),
        currentSession: jest.fn().mockRejectedValue(new Error('no session')),
    },
}));

jest.mock('../../import/general/account-api.js', () => {
    const pending = () => new Promise(() => {});

    return {
        __esModule: true,
        signedIn: jest.fn(pending),
        listSubscriptions: jest.fn(pending),
        subscribe: jest.fn(pending),
        unsubscribe: jest.fn(pending),
        streamAlarms: jest.fn(pending),
    };
});

//
// the real loader, less the failure hook /stream hands it. These cases are about
// where an address ends up, and setup.js's fetch answers every request not-ok --
// told of it, /stream's rows would say they could not load after a case had
// ended. What a failed request does to /stream is stream.test.jsx's.
//
jest.mock('../../import/general/get-data.js', () => {
    const actual = jest.requireActual('../../import/general/get-data.js');

    return {
        __esModule: true,
        default: (...args) => actual.default(...args.slice(0, 6)),
    };
});

import Auth from '@aws-amplify/auth';
import user from '../../import/redux/reducer/login.jsx';
import layout from '../../import/redux/reducer/layout.jsx';
import page from '../../import/redux/reducer/page.jsx';
import article from '../../import/redux/reducer/article.jsx';
import hide from '../../import/redux/reducer/hide.jsx';
import MainRoute from '../../import/route/main-route.jsx';
import PageLayoutState from '../../import/redux/container/page.jsx';

//
// the same shape store.jsx builds, minus the sessionStorage lookup for the
// username -- an anonymous visitor is the interesting case for routing.
//
function buildStore() {
    return createStore(
        combineReducers({ user, page, layout, article, hide }),
        {
            user: { name: 'anonymous' },
            page: { status: 'default' },
        }
    );
}

function renderAt(path) {
    return render(
        <Provider store={buildStore()}>
            <MemoryRouter initialEntries={[path]}>
                <MainRoute />
            </MemoryRouter>
        </Provider>
    );
}

describe('registration route', () => {
    it('/register renders the registration layout', () => {
        renderAt('/register');

        expect(screen.getByText('Create a free account')).toBeInTheDocument();
    });

    it('/register renders the registration form itself', () => {
        renderAt('/register');

        expect(document.querySelector('[name="user[name]"]')).toBeInTheDocument();
        expect(document.querySelector('[name="user[email]"]')).toBeInTheDocument();
    });

    describe.each([['wide', 1280], ['narrow', 390]])('/register on a %s screen', (size, width) => {
        //
        // what an account gets is laid out by the window's width, which jsdom has as
        // 1024 (#378)
        //
        const usual = window.innerWidth;

        beforeEach(() => {
            window.innerWidth = width;
        });

        afterEach(() => {
            window.innerWidth = usual;
        });

        it('heads the page, then what an account gets, then each thing it gets', () => {
            //
            // a level at a time, since a screen reader lists a page by its headings
            //
            renderAt('/register');

            const headings = screen.getAllByRole('heading')
                .map((heading) => `${heading.tagName} ${heading.textContent}`);

            expect(headings).toEqual([
                'H1 Create a free account',
                'H2 What a free account gets you',
                'H3 See the predictions',
                'H3 Get email alarms',
                'H3 Use the API',
            ]);
        });

        it('names none of the three plans it used to offer', () => {
            renderAt('/register');

            expect(screen.getByText('What a free account gets you')).toBeInTheDocument();
            expect(document.body.textContent).not.toMatch(/Humble Bee|Data Lizard|Sourcer Supreme/i);
        });
    });
});

describe('a sign-up with the MFA box ticked, under the site\'s header (#380)', () => {
    //
    // the reader is signed in as the setup step is drawn, and the header turns into theirs
    // over it. The page has to stay as it is: made again from its start, it would be the
    // empty form
    //
    beforeEach(() => {
        Auth.signUp.mockResolvedValue({ user: { username: 'jeff' } });
        Auth.signIn.mockResolvedValue({ username: 'jeff' });
        Auth.currentAuthenticatedUser.mockResolvedValue({ username: 'jeff' });
        Auth.setupTOTP.mockResolvedValue('ABCD2345EFGH');
        // the reader's header asks for the models: pending, as the calls above are
        jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => {}));
    });

    afterEach(() => {
        Auth.currentAuthenticatedUser.mockRejectedValue(new Error('not signed in'));
        global.fetch.mockRestore();
        sessionStorage.clear();
    });

    it('keeps the step, and the one key it asked for, as the header turns into the reader\'s', async () => {
        render(
            <Provider store={buildStore()}>
                <MemoryRouter initialEntries={['/register']}>
                    <PageLayoutState />
                </MemoryRouter>
            </Provider>
        );

        expect(document.querySelector('.anonymous')).toBeInTheDocument();

        await userEvent.type(screen.getByLabelText('Username'), 'jeff');
        await userEvent.type(screen.getByLabelText('Password'), 'Abcdefghi1');
        await userEvent.click(screen.getByLabelText('Enable MFA'));
        await userEvent.click(screen.getByRole('button', { name: 'Create an account' }));

        expect(await screen.findByRole('button', { name: 'Turn on MFA' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Set up MFA' })).toBeInTheDocument();
        expect(document.querySelector('.authenticated')).toBeInTheDocument();
        expect(document.querySelector('.anonymous')).not.toBeInTheDocument();
        expect(Auth.setupTOTP).toHaveBeenCalledTimes(1);
    });
});

describe('login routes', () => {
    it('/login renders the sign-in form', () => {
        renderAt('/login');

        expect(document.querySelector('[name="user[login]"]')).toBeInTheDocument();
        expect(document.querySelector('[name="user[password]"]')).toBeInTheDocument();
    });

    it('/logout renders the same layout as /login', () => {
        //
        // both urls map to LoginLayout on purpose: signing out lands the visitor
        // back on the sign-in form rather than on a dedicated page.
        //
        renderAt('/logout');

        expect(document.querySelector('[name="user[login]"]')).toBeInTheDocument();
    });
});

describe('unmatched routes', () => {
    it('a single unknown segment is treated as a username, not a 404', () => {
        //
        // WORTH KNOWING, and easy to be surprised by: the route table carries
        //
        //     <Route path='/:user' element={<AccountLayout />} />
        //
        // so ANY single-segment url matches it. '/no-such-page' renders the
        // profile layout rather than the 404 page, and there is effectively no
        // 404 for one-segment paths at all -- a typo'd link lands on an empty
        // profile instead of an error.
        //
        // This is the github style of top-level usernames, so it may well be
        // intended; it is pinned here so a change to the route order is a
        // deliberate one.
        //
        renderAt('/no-such-page');

        expect(screen.getByText('My Profile')).toBeInTheDocument();
        expect(screen.queryByText('404 - Not found')).not.toBeInTheDocument();
    });

    it('a deep unknown url does render the 404 page', () => {
        renderAt('/no/such/page/at/all');

        expect(screen.getByText('404 - Not found')).toBeInTheDocument();
    });

    it('a known two-segment route is not shadowed by the username route', () => {
        renderAt('/login/reset');

        expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
        expect(screen.queryByText('404 - Not found')).not.toBeInTheDocument();
    });

    it('the 404 page is not shown on a route that does match', () => {
        renderAt('/register');

        expect(screen.queryByText('404 - Not found')).not.toBeInTheDocument();
    });
});

describe('a url naming a stream by a name it used to go by', () => {
    //
    // the site linked these, and they are in bookmarks. Each still loads through
    // the route table, and ends on the url naming the stream by its id -- see
    // route/canonical-stream.jsx, which main-route.jsx wraps every route naming
    // a stream in. The query string a url carried rides along.
    //
    function locationAfter(path) {
        let location;

        const Where = () => {
            location = useLocation();
            return null;
        };

        render(
            <Provider store={buildStore()}>
                <MemoryRouter initialEntries={[path]}>
                    <MainRoute />
                    <Where />
                </MemoryRouter>
            </Provider>
        );

        return `${location.pathname}${location.search}`;
    }

    it.each([
        ['/stream/StockMarket/alarm', '/stream/stock-market/alarm'],
        ['/stream/StockMarketStockSplit/trigger', '/stream/stock-split/trigger'],
        ['/stream?item=USNationalWeather&rate=Day', '/stream?item=us-national-weather&rate=Day'],
        ['/data?item=StockMarket', '/data?item=stock-market'],
    ])('%s ends on %s', (from, to) => {
        expect(locationAfter(from)).toBe(to);
    });

    it('leaves a url that already names its stream by id', () => {
        expect(locationAfter('/stream/stock-split/trigger')).toBe('/stream/stock-split/trigger');
    });
});
