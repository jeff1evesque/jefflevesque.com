/**
 * stream-sections.test.jsx: /stream's rows under a heading per section, which
 * folds (#346).
 *
 * The ten streams sit under four headings, in this order: Stock market (4),
 * SEC (2), Economy (3) and Weather (1). Each heading is a button that folds its
 * section away and opens it again, and says how many streams the section
 * holds. A folded section keeps its rows, hidden. Which sections are folded is
 * kept in the address, '?fold=sec,weather', replaced rather than pushed, as
 * '?open=' is (#344), and folding one never closes a row opened into its
 * feeds. A sort, a drag and the arrow keys each stay inside a section, and the
 * order the page keeps is still one list of every stream, each section's
 * streams in the places they held in it.
 *
 * Note: framer-motion's Reorder.Group is wrapped rather than stood in for: the
 *       real one draws each section's rows, and the wrapper keeps what it was
 *       given, so a case can hand a section's group a new order as a drag
 *       would. jsdom lays nothing out and drags nothing -- see
 *       stream-rows-drag.test.jsx.
 *
 * Note: get-data.js is mocked and never answers, so every figure on the page
 *       reads 'n/a', and the page's rows sort by name alone here. A sort by a
 *       figure is drawn by the rows on their own, handed figures.
 */

jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(),
}));

jest.mock('../../../import/general/get-data.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

//
// whether the page is on a phone, as react-device-detect reads it from the user
// agent: a computer's unless a case says otherwise
//
let mockPhone = false;

jest.mock('react-device-detect', () => ({
    ...jest.requireActual('react-device-detect'),
    get isMobile() {
        return mockPhone;
    },
}));

//
// every Reorder.Group drawn, by what it was given and the box it drew: the
// real one, kept a record of.
//
// Note: the ref handed on is the same function from one draw to the next.
//       framer-motion keeps the ref a group was first drawn with and calls no
//       other, so a new one each draw would hear of the box only once, and the
//       record of every later draw would hold none.
//
jest.mock('framer-motion', () => {
    const actual = jest.requireActual('framer-motion');
    const React = jest.requireActual('react');
    const groups = [];

    const Group = React.forwardRef((props, ref) => {
        const box = React.useRef(null);
        const given = React.useRef(ref);

        given.current = ref;

        const attach = React.useCallback((node) => {
            box.current = node;

            if (typeof given.current === 'function') {
                given.current(node);
            } else if (given.current) {
                given.current.current = node;
            }
        }, []);

        groups.push({
            ...props,
            get node() {
                return box.current;
            },
        });

        return React.createElement(actual.Reorder.Group, { ...props, ref: attach });
    });

    return { ...actual, Reorder: { ...actual.Reorder, Group }, groups };
});

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { groups } from 'framer-motion';

import { listSubscriptions } from '../../../import/general/account-api.js';
import getData from '../../../import/general/get-data.js';
import { KEY, VERSION } from '../../../import/general/listing-preference.js';
import { STREAMS } from '../../../import/general/stream-id.js';
import streamName from '../../../import/general/stream-name.js';
import StreamLayout from '../../../import/layout/stream/stream.jsx';
import StreamRows from '../../../import/layout/stream/stream-rows.jsx';

//
// the sections as the issue lists them: each one's id, its heading, the count
// the heading states, and its streams in the page's own order
//
const SECTIONS = [
    { id: 'stocks', label: 'Stock market', count: '4 streams', streams: ['stock-market', 'stock-tickers', 'daily-close', 'stock-split'] },
    { id: 'sec', label: 'SEC', count: '2 streams', streams: ['sec', 'sec-companyfacts'] },
    { id: 'economy', label: 'Economy', count: '3 streams', streams: ['bls', 'housing', 'rates'] },
    { id: 'weather', label: 'Weather', count: '1 stream', streams: ['us-national-weather'] },
];

const IDS = SECTIONS.map((each) => each.id);

//
// the page's own order of every stream: section by section
//
const PAGE = SECTIONS.flatMap((each) => each.streams);

//
// an order a reader kept before the sections, as one list of every stream
// (#218), the sections' streams mixed through it
//
const KEPT = [
    'rates', 'stock-split', 'us-national-weather', 'bls', 'stock-market', 'sec-companyfacts', 'housing', 'stock-tickers', 'sec',
    'daily-close',
];

//
// a window that has ended, as an address names one (#159)
//
const END = '2026-09-17T23:00:00-04:00';

function setup() {
    return render(
        <MemoryRouter>
            <StreamLayout />
        </MemoryRouter>
    );
}

//
// a row as the page hands one to the rows, with only what a case needs said
//
function row(stream, overrides = {}) {
    return {
        stream: stream,
        name: streamName(stream),
        schedule: 'once a day',
        status: 'done',
        retry: () => {},
        bars: [],
        figures: { health: 'n/a', coverage: 'n/a', total: 'n/a' },
        controls: null,
        ...overrides,
    };
}

//
// a section as it is drawn, by its id
//
function section(id) {
    const drawn = document.querySelector(`.stream-rows-body .stream-section[data-section="${id}"]`);

    if (!drawn) {
        throw new Error(`no section '${id}' is drawn`);
    }

    return drawn;
}

const headingOf = (id) => section(id).querySelector('.stream-section-heading');
const bodyOf = (id) => section(id).querySelector('.stream-section-body');

//
// a heading as a screen reader finds it: a button named for its section
//
const heading = (label) => screen.getByRole('button', { name: new RegExp(`^${label}`) });

//
// the sections top to bottom, by id, what their headings say, and which are
// open
//
const sectionIds = () => [...document.querySelectorAll('.stream-rows-body .stream-section')]
    .map((drawn) => drawn.dataset.section);
const labels = () => [...document.querySelectorAll('.stream-section-heading .stream-section-label')]
    .map((label) => label.textContent);
const counts = () => [...document.querySelectorAll('.stream-section-heading .stream-section-count')]
    .map((count) => count.textContent);
const expanded = () => sectionIds().map((id) => headingOf(id).getAttribute('aria-expanded'));

//
// a section's rows top to bottom: by stream, and by name as they read
//
const streamsIn = (id) => [...bodyOf(id).querySelectorAll('.stream-row')].map((drawn) => drawn.dataset.stream);
const namesIn = (id) => [...bodyOf(id).querySelectorAll('.stream-row .stream-row-title')]
    .map((title) => title.firstChild.textContent);

const rowOf = (stream) => document.querySelector(`.stream-row[data-stream="${stream}"]`);

const address = () => new URLSearchParams(window.location.search);

//
// the order kept for the reader's next visit, and one kept before this visit
//
const keep = (stored) => window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, stream: stored }));
const kept = () => (JSON.parse(window.localStorage.getItem(KEY) || '{}').stream || {}).order;

//
// a row moved by a key on its grip, and where the rows said it went
//
const move = (name, key) => fireEvent.keyDown(screen.getByRole('button', { name: `Move ${name}` }), { key: key });
const said = () => [...document.querySelectorAll('.stream-rows .visually-hidden[aria-live="polite"]')]
    .map((region) => region.textContent)
    .join('');

//
// the group a stream's section was last drawn in, as framer-motion was handed
// it: what a drag hands a new order to
//
const groupOf = (stream) => groups
    .filter((given) => Array.isArray(given.values) && given.values.includes(stream))
    .slice(-1)[0];

const sectionOf = (stream) => (SECTIONS.find((each) => each.streams.includes(stream)) || { id: 'other' }).id;

beforeEach(() => {
    window.history.replaceState({}, '', '/stream');
    window.localStorage.clear();
    getData.mockReset();
    listSubscriptions.mockReset();
    listSubscriptions.mockResolvedValue([]);
    groups.length = 0;
});

afterAll(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
});

describe('the headings over the rows', () => {
    it('groups the rows under four headings, in order, each saying how many streams it holds', () => {
        setup();

        expect(sectionIds()).toEqual(IDS);
        expect(labels()).toEqual(['Stock market', 'SEC', 'Economy', 'Weather']);
        expect(counts()).toEqual(['4 streams', '2 streams', '3 streams', '1 stream']);

        SECTIONS.forEach(({ id, streams }) => {
            expect(streamsIn(id)).toEqual(streams);
        });
    });

    it('lists the streams section by section, the order stream-id.js gives them', () => {
        setup();

        expect(STREAMS).toEqual(PAGE);
        expect([...document.querySelectorAll('.stream-row')].map((drawn) => drawn.dataset.stream)).toEqual(PAGE);
    });

    it('still reads Streams 10 over them, with sections folded as well', () => {
        setup();

        const count = () => document.querySelector('.stream-rows-heading .stream-rows-count').textContent;

        expect(document.querySelector('.stream-rows-heading h4')).toHaveTextContent('Streams');
        expect(count()).toBe('10');

        fireEvent.click(heading('SEC'));
        fireEvent.click(heading('Weather'));

        expect(expanded()).toEqual(['true', 'false', 'true', 'false']);
        expect(count()).toBe('10');
    });

    it('makes each heading a button that says whether its section is open, and names the box it opens', () => {
        setup();

        SECTIONS.forEach(({ id, label, streams }) => {
            const button = heading(label);
            const box = document.getElementById(button.getAttribute('aria-controls'));

            expect(button).toBe(headingOf(id));
            expect(button.tagName).toBe('BUTTON');
            expect(button).toHaveAttribute('type', 'button');
            expect(button).toHaveAttribute('aria-expanded', 'true');
            expect(box).not.toBeNull();
            expect(box).toBe(bodyOf(id));
            expect([...box.querySelectorAll('.stream-row')].map((drawn) => drawn.dataset.stream)).toEqual(streams);
        });

        expect(headingOf('stocks')).toHaveAttribute('aria-controls', 'stream-section-stocks');
    });

    it('marks each heading with an arrow and a dot that a screen reader skips', () => {
        setup();

        IDS.forEach((id) => {
            expect(headingOf(id).querySelector('svg.stream-section-mark')).toHaveAttribute('aria-hidden', 'true');
            expect(headingOf(id).querySelector('.stream-section-dot')).toHaveAttribute('aria-hidden', 'true');
            expect(headingOf(id).querySelector('.stream-section-dot')).toHaveTextContent('·');
        });
    });

    it('folds a section on a click, hiding its rows without taking them away, and opens it on a second', () => {
        setup();

        fireEvent.click(heading('Economy'));

        expect(heading('Economy')).toHaveAttribute('aria-expanded', 'false');
        expect(bodyOf('economy')).toHaveAttribute('hidden');
        expect(streamsIn('economy')).toEqual(['bls', 'housing', 'rates']);
        ['bls', 'housing', 'rates'].forEach((stream) => {
            expect(rowOf(stream)).not.toBeVisible();
        });
        ['stock-market', 'sec', 'us-national-weather'].forEach((stream) => {
            expect(rowOf(stream)).toBeVisible();
        });
        expect(expanded()).toEqual(['true', 'true', 'false', 'true']);
        expect(document.querySelectorAll('.stream-row')).toHaveLength(10);

        fireEvent.click(heading('Economy'));

        expect(heading('Economy')).toHaveAttribute('aria-expanded', 'true');
        expect(bodyOf('economy')).not.toHaveAttribute('hidden');
        ['bls', 'housing', 'rates'].forEach((stream) => {
            expect(rowOf(stream)).toBeVisible();
        });
    });
});

describe('the sections folded, in the address', () => {
    it('writes each fold into the address, in the sections\' order, replacing it rather than pushing', () => {
        window.history.replaceState({}, '', '/stream?rate=day');
        setup();

        const length = window.history.length;

        fireEvent.click(heading('Weather'));
        expect(window.location.search).toBe('?rate=day&fold=weather');

        fireEvent.click(heading('SEC'));
        expect(window.location.search).toBe('?rate=day&fold=sec,weather');

        expect(window.history.length).toBe(length);
    });

    it('folds the sections an address names, in any case and from each fold=, and ignores a name that is no section', () => {
        window.history.replaceState({}, '', '/stream?fold=Weather&fold=sec,nope');
        setup();

        expect(expanded()).toEqual(['true', 'false', 'true', 'false']);
        expect(bodyOf('sec')).toHaveAttribute('hidden');
        expect(bodyOf('weather')).toHaveAttribute('hidden');
        expect(bodyOf('stocks')).not.toHaveAttribute('hidden');
        expect(bodyOf('economy')).not.toHaveAttribute('hidden');
    });

    it('writes the ids back lower case, in one fold=', () => {
        window.history.replaceState({}, '', '/stream?fold=Weather&fold=sec,nope');
        setup();

        fireEvent.click(heading('Stock market'));
        expect(address().getAll('fold')).toEqual(['stocks,sec,weather']);

        fireEvent.click(heading('Stock market'));
        expect(address().getAll('fold')).toEqual(['sec,weather']);
    });

    it('lets fold= go once nothing is folded, and keeps everything else the address holds', () => {
        window.history.replaceState({}, '', `/stream?rate=hour&end=${END}&open=rates&fold=sec,weather`);
        setup();

        fireEvent.click(heading('SEC'));
        expect(address().get('fold')).toBe('weather');

        fireEvent.click(heading('Weather'));

        expect(address().has('fold')).toBe(false);
        expect(address().get('rate')).toBe('hour');
        expect(address().get('end')).toBe(END);
        expect(address().get('open')).toBe('rates');
        expect(expanded()).toEqual(['true', 'true', 'true', 'true']);
    });

    it('round-trips: the address it writes folds the same sections', () => {
        const first = setup();

        fireEvent.click(heading('SEC'));
        fireEvent.click(heading('Weather'));
        first.unmount();

        setup();

        expect(expanded()).toEqual(['true', 'false', 'true', 'false']);
        expect(rowOf('sec')).not.toBeVisible();
        expect(rowOf('us-national-weather')).not.toBeVisible();
    });

    //
    // nothing else a reader does opens a folded section again, or takes it
    // out of the address (#346): a stream opened on its own and every stream
    // again, another rate, a row opened into its feeds, a row moved, a sort
    //
    it('keeps SEC folded, and fold=sec in the address, through a stream on its own, a rate, feeds, a move and a sort', () => {
        window.history.replaceState({}, '', '/stream?fold=sec');
        setup();

        const stillFolded = () => {
            expect(headingOf('sec')).toHaveAttribute('aria-expanded', 'false');
            expect(bodyOf('sec')).toHaveAttribute('hidden');
            expect(address().get('fold')).toBe('sec');
        };

        stillFolded();

        //
        // a stream on its own draws no headings, so there only the address
        // can say SEC is folded
        //
        fireEvent.click(screen.getByRole('link', { name: 'S&P 500 Options' }));

        expect(document.querySelector('.stream-section')).toBeNull();
        expect(address().get('item')).toBe('stock-market');
        expect(address().get('fold')).toBe('sec');

        fireEvent.click(screen.getByRole('button', { name: 'All streams' }));

        expect(address().has('item')).toBe(false);
        stillFolded();

        fireEvent.click(screen.getByRole('button', { name: 'Hour' }));

        expect(address().get('rate')).toBe('hour');
        stillFolded();

        fireEvent.click(screen.getByRole('button', { name: '7 feeds' }));

        expect(address().get('open')).toBe('rates');
        stillFolded();

        move('Housing Market', 'ArrowUp');

        expect(namesIn('economy')).toEqual(['Housing Market', 'Bureau of Labor Statistics', 'Consumer Rates']);
        stillFolded();

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Health' }));

        expect(screen.getByRole('button', { name: 'Sort by Health' })).toHaveAttribute('aria-pressed', 'true');
        stillFolded();
    });
});

describe('a row opened into its feeds, in a folded section', () => {
    const feeds = (options = {}) => screen.getByRole('button', { name: '7 feeds', ...options });

    it('stays open while Economy is folded, and is open still once Economy opens', () => {
        window.history.replaceState({}, '', '/stream?fold=economy&open=rates');
        setup();

        expect(heading('Economy')).toHaveAttribute('aria-expanded', 'false');
        expect(feeds({ hidden: true })).toHaveAttribute('aria-expanded', 'true');
        expect(feeds({ hidden: true })).not.toBeVisible();

        fireEvent.click(heading('Economy'));

        expect(feeds()).toHaveAttribute('aria-expanded', 'true');
        expect(rowOf('rates').querySelectorAll('.stream-subrow')).toHaveLength(7);
        expect(rowOf('rates').querySelector('.stream-subrow')).toBeVisible();
        expect(window.location.search).toBe('?open=rates');
    });

    it('keeps open= in the address while a section folds and opens', () => {
        window.history.replaceState({}, '', '/stream?open=rates');
        setup();

        fireEvent.click(heading('Economy'));

        expect(address().get('open')).toBe('rates');
        expect(address().get('fold')).toBe('economy');

        fireEvent.click(heading('Economy'));

        expect(window.location.search).toBe('?open=rates');
        expect(feeds()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: '12 feeds' })).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('a sort, inside each section', () => {
    it('sorts by name A to Z inside each section, and keeps the sections in their order', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Sort by Stream' }));

        expect(sectionIds()).toEqual(IDS);
        expect(namesIn('stocks')).toEqual(['EWY Daily Close', 'S&P 500 Options', 'S&P 500 Tickers', 'Stock Splits']);
        expect(namesIn('sec')).toEqual(['SEC Company Facts', 'SEC Filings']);
        expect(namesIn('economy')).toEqual(['Bureau of Labor Statistics', 'Consumer Rates', 'Housing Market']);
        expect(namesIn('weather')).toEqual(['US Weather Alerts']);
        expect(counts()).toEqual(['4 streams', '2 streams', '3 streams', '1 stream']);
    });

    it('sorts by a figure inside each section too, largest first, and never takes a row out of one', () => {
        //
        // sorted as one list, the totals would interleave the sections
        //
        const TOTALS = {
            'stock-market': '10',
            'stock-tickers': '90',
            'daily-close': '5',
            'stock-split': '50',
            sec: '20',
            'sec-companyfacts': '80',
            bls: '30',
            housing: '70',
            rates: '60',
            'us-national-weather': '40',
        };
        const rows = PAGE.map((stream) => row(stream, { figures: { health: 'n/a', coverage: 'n/a', total: TOTALS[stream] } }));

        render(<StreamRows rows={rows} rate='day' sort={{ key: 'total', dir: 'desc' }} folds={[]} onToggleSection={jest.fn()} />);

        expect(sectionIds()).toEqual(IDS);
        expect(streamsIn('stocks')).toEqual(['stock-tickers', 'stock-split', 'stock-market', 'daily-close']);
        expect(streamsIn('sec')).toEqual(['sec-companyfacts', 'sec']);
        expect(streamsIn('economy')).toEqual(['housing', 'rates', 'bls']);
        expect(streamsIn('weather')).toEqual(['us-national-weather']);
    });
});

describe('a row moved, inside its section', () => {
    it('draws each section\'s rows as a group of their own, which no row can leave', () => {
        setup();

        SECTIONS.filter(({ streams }) => streams.length > 1).forEach(({ id, streams }) => {
            const group = groupOf(streams[0]);

            expect(group).toBeDefined();
            expect(group.values).toEqual(streams);
            expect(group.axis).toBe('y');
            expect(bodyOf(id)).toContainElement(group.node);
        });

        //
        // and no group, in any draw, holds the streams of two sections
        //
        expect(groups.length).toBeGreaterThan(0);
        groups.forEach((given) => {
            expect(new Set(given.values.map(sectionOf)).size).toBe(1);
        });
    });

    it('keeps a section dragged into a new order as the order of every stream, every other one where it was', () => {
        setup();

        act(() => {
            groupOf('bls').onReorder(['rates', 'housing', 'bls']);
        });

        expect(kept()).toEqual([
            'stock-market', 'stock-tickers', 'daily-close', 'stock-split', 'sec', 'sec-companyfacts',
            'rates', 'housing', 'bls',
            'us-national-weather',
        ]);
        expect(namesIn('economy')).toEqual(['Consumer Rates', 'Housing Market', 'Bureau of Labor Statistics']);
        expect(namesIn('stocks')).toEqual(['S&P 500 Options', 'S&P 500 Tickers', 'EWY Daily Close', 'Stock Splits']);
        expect(namesIn('sec')).toEqual(['SEC Filings', 'SEC Company Facts']);
        expect(sectionIds()).toEqual(IDS);
    });

    it('moves a row with the arrow keys within its section, and counts its place within it', () => {
        setup();

        move('Housing Market', 'ArrowUp');

        expect(namesIn('economy')).toEqual(['Housing Market', 'Bureau of Labor Statistics', 'Consumer Rates']);
        expect(said()).toBe('Housing Market, 1 of 3');
        expect(kept()).toEqual([
            'stock-market', 'stock-tickers', 'daily-close', 'stock-split', 'sec', 'sec-companyfacts',
            'housing', 'bls', 'rates',
            'us-national-weather',
        ]);

        move('Housing Market', 'ArrowDown');

        expect(namesIn('economy')).toEqual(['Bureau of Labor Statistics', 'Housing Market', 'Consumer Rates']);
        expect(said()).toBe('Housing Market, 2 of 3');
        expect(kept()).toEqual(PAGE);

        move('SEC Filings', 'ArrowDown');

        expect(namesIn('sec')).toEqual(['SEC Company Facts', 'SEC Filings']);
        expect(said()).toBe('SEC Filings, 2 of 2');
        expect(kept()).toEqual([
            'stock-market', 'stock-tickers', 'daily-close', 'stock-split',
            'sec-companyfacts', 'sec',
            'bls', 'housing', 'rates', 'us-national-weather',
        ]);
    });

    it('moves no row out of its section with a key', () => {
        setup();

        move('Stock Splits', 'ArrowDown');
        move('SEC Filings', 'ArrowUp');
        move('SEC Company Facts', 'ArrowDown');
        move('Bureau of Labor Statistics', 'ArrowUp');
        move('Consumer Rates', 'ArrowDown');

        SECTIONS.forEach(({ id, streams }) => {
            expect(streamsIn(id)).toEqual(streams);
        });

        //
        // and a key at a section's edge keeps nothing and says nothing, as on
        // the rows alone -- see stream-rows.test.jsx (#346)
        //
        expect(kept()).toBeUndefined();
        expect(said()).toBe('');
    });

    it('gives every row a grip but Weather\'s, the only row in its section', () => {
        setup();

        expect(screen.queryByRole('button', { name: 'Move US Weather Alerts' })).toBeNull();
        expect(rowOf('us-national-weather').querySelector('.stream-row-grip-button')).toBeNull();
        expect(screen.getAllByRole('button', { name: /^Move / }).map((grip) => grip.getAttribute('aria-label')))
            .toEqual(PAGE.filter((stream) => stream !== 'us-national-weather').map((stream) => `Move ${streamName(stream)}`));
    });
});

describe('an order kept before the sections', () => {
    beforeEach(() => {
        keep({ order: KEPT });
    });

    it('still reads, each section\'s rows in the order the kept one gives them', () => {
        setup();

        expect(sectionIds()).toEqual(IDS);
        expect(streamsIn('stocks')).toEqual(['stock-split', 'stock-market', 'stock-tickers', 'daily-close']);
        expect(streamsIn('sec')).toEqual(['sec-companyfacts', 'sec']);
        expect(streamsIn('economy')).toEqual(['rates', 'bls', 'housing']);
        expect(streamsIn('weather')).toEqual(['us-national-weather']);
    });

    it('writes a row moved with a key back into the places its section held, every other stream where it was', () => {
        setup();

        move('Consumer Rates', 'ArrowDown');

        expect(streamsIn('economy')).toEqual(['bls', 'rates', 'housing']);
        expect(said()).toBe('Consumer Rates, 2 of 3');

        //
        // the economy's streams were at 0, 3 and 6, and are still
        //
        expect(kept()).toEqual([
            'bls', 'stock-split', 'us-national-weather', 'rates', 'stock-market', 'sec-companyfacts', 'housing', 'stock-tickers', 'sec',
            'daily-close',
        ]);
    });

    it('writes a drag back the same way', () => {
        setup();

        expect(groupOf('stock-market').values).toEqual(['stock-split', 'stock-market', 'stock-tickers', 'daily-close']);

        act(() => {
            groupOf('stock-market').onReorder(['stock-market', 'stock-tickers', 'daily-close', 'stock-split']);
        });

        expect(streamsIn('stocks')).toEqual(['stock-market', 'stock-tickers', 'daily-close', 'stock-split']);

        //
        // the stock market's streams were at 1, 4, 7 and 9, and are still
        //
        expect(kept()).toEqual([
            'rates', 'stock-market', 'us-national-weather', 'bls', 'stock-tickers', 'sec-companyfacts', 'housing', 'daily-close', 'sec',
            'stock-split',
        ]);
    });
});

describe('on a phone', () => {
    const real = window.matchMedia;

    beforeEach(() => {
        mockPhone = true;
        window.matchMedia = jest.fn((query) => ({
            matches: /max-width/.test(query),
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }));
    });

    afterEach(() => {
        mockPhone = false;
        window.matchMedia = real;
    });

    it('draws the same headings, and folds a section the same way', () => {
        setup();

        expect(labels()).toEqual(['Stock market', 'SEC', 'Economy', 'Weather']);
        expect(counts()).toEqual(['4 streams', '2 streams', '3 streams', '1 stream']);

        fireEvent.click(heading('SEC'));

        expect(heading('SEC')).toHaveAttribute('aria-expanded', 'false');
        expect(rowOf('sec')).not.toBeVisible();
        expect(rowOf('sec-companyfacts')).not.toBeVisible();
        expect(rowOf('bls')).toBeVisible();
        expect(address().get('fold')).toBe('sec');

        fireEvent.click(heading('SEC'));

        expect(heading('SEC')).toHaveAttribute('aria-expanded', 'true');
        expect(rowOf('sec')).toBeVisible();
        expect(address().has('fold')).toBe(false);
    });

    it('sorts inside each section from the sort button, as a wide screen does', () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: /^Sort: / }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Stream, Z to A' }));

        expect(sectionIds()).toEqual(IDS);
        expect(namesIn('stocks')).toEqual(['Stock Splits', 'S&P 500 Tickers', 'S&P 500 Options', 'EWY Daily Close']);
        expect(namesIn('sec')).toEqual(['SEC Filings', 'SEC Company Facts']);
        expect(namesIn('economy')).toEqual(['Housing Market', 'Consumer Rates', 'Bureau of Labor Statistics']);
        expect(namesIn('weather')).toEqual(['US Weather Alerts']);
    });
});

describe('a stream in no section', () => {
    //
    // a stream no section names, handed to the rows first of all
    //
    const ROWS = [row('tide-gauges', { name: 'Tide Gauges' }), ...PAGE.map((stream) => row(stream))];

    it('falls under a heading of its own, Other, after every other section', () => {
        render(<StreamRows rows={ROWS} rate='day' folds={[]} onToggleSection={jest.fn()} />);

        expect(sectionIds()).toEqual([...IDS, 'other']);
        expect(labels()).toEqual(['Stock market', 'SEC', 'Economy', 'Weather', 'Other']);
        expect(counts()).toEqual(['4 streams', '2 streams', '3 streams', '1 stream', '1 stream']);
        expect(streamsIn('other')).toEqual(['tide-gauges']);
        expect(heading('Other')).toHaveAttribute('aria-expanded', 'true');
        expect(document.getElementById(heading('Other').getAttribute('aria-controls'))).toBe(bodyOf('other'));
    });

    it('folds as any section does: as the page hands the rows their folds, and asking the page from its heading', () => {
        const onToggleSection = jest.fn();

        render(<StreamRows rows={ROWS} rate='day' folds={['sec', 'other']} onToggleSection={onToggleSection} />);

        expect(expanded()).toEqual(['true', 'false', 'true', 'true', 'false']);
        expect(bodyOf('other')).toHaveAttribute('hidden');
        expect(rowOf('tide-gauges')).not.toBeVisible();
        expect(rowOf('sec')).not.toBeVisible();
        expect(rowOf('bls')).toBeVisible();

        fireEvent.click(heading('Other'));
        expect(onToggleSection).toHaveBeenLastCalledWith('other');

        fireEvent.click(heading('Economy'));
        expect(onToggleSection).toHaveBeenLastCalledWith('economy');
        expect(onToggleSection).toHaveBeenCalledTimes(2);
    });
});
