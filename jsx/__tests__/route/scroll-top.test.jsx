/**
 * scroll-top.test.jsx: a page opened by a link starts at its top (#380), and Back and Forward
 *                      return the reader to where they were.
 *
 * Note: jsdom has no layout, and its window.scrollTo only complains. So the window here is a
 *       number: how far down it is, and how far down it can go, which is what makes a page
 *       long or short.
 *
 * Note: drawn with the browser's own history, as content.jsx draws the site, since where the
 *       reader was is kept by place in it.
 */

import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, Link } from 'react-router-dom';
import ScrollTop, { pageOf } from '../../import/route/scroll-top.jsx';

const real = {
    scrollTo: window.scrollTo,
    ResizeObserver: global.ResizeObserver,
    scrollY: Object.getOwnPropertyDescriptor(window, 'scrollY'),
};

const TOP = { top: 0, left: 0, behavior: 'instant' };

// how far down the window can go
let longest;
// what is told as the page's column grows, while anything watches it
let grown;

function scrolled(to) {
    window.scrollY = Math.min(to, longest);
    act(() => {
        window.dispatchEvent(new Event('scroll'));
    });
}

beforeEach(() => {
    longest = 10000;
    grown = null;
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
    Object.defineProperty(document.documentElement, 'scrollHeight', {
        get: () => longest + window.innerHeight,
        configurable: true,
    });
    window.scrollTo = jest.fn(({ top }) => scrolled(top));
    global.ResizeObserver = class {
        constructor(told) {
            this.told = told;
        }

        observe(node) {
            this.node = node;
            grown = this;
        }

        disconnect() {
            grown = grown === this ? null : grown;
        }
    };
});

afterEach(() => {
    window.scrollTo = real.scrollTo;
    global.ResizeObserver = real.ResizeObserver;
    Object.defineProperty(window, 'scrollY', real.scrollY);
    delete document.documentElement.scrollHeight;
    window.history.replaceState(null, '', '/');
});

function setup(from, to) {
    window.history.replaceState(null, '', from);

    return render(
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <div className='content'>
                <ScrollTop />
                <Link to={to}>go</Link>
            </div>
        </BrowserRouter>
    );
}

//
// the link, as far as the page it leads to being drawn
//
const go = () => act(async () => {
    fireEvent.click(screen.getByRole('link', { name: 'go' }));
});

//
// Back or Forward, as far as the page it leads to being drawn. The browser moves a moment
// after it is asked to
//
async function move(way, path) {
    await act(async () => {
        const moved = new Promise((done) => {
            window.addEventListener('popstate', done, { once: true });
        });

        window.history[way]();
        await moved;
    });

    expect(window.location.pathname).toBe(path);
}

describe('a link to another page', () => {
    it.each([
        ['/stream', '/data'],
        ['/services', '/model'],
        ['/model', '/model/tables'],
        ['/model/tables', '/model/pt'],
        ['/model/pt-options', '/model/pt-options/picks'],
        ['/stream?item=bls', '/stream/bls/alarm'],
        ['/model', '/graph'],
        ['/graph/finance.2026-12.4.full', '/graph/retrieval'],
        ['/graph/retrieval/2026-12-01', '/graph'],
        ['/graph', '/'],
    ])('from %s to %s goes to the top, once and at once', async (from, to) => {
        setup(from, to);
        scrolled(900);

        await go();

        expect(window.scrollTo.mock.calls).toEqual([[TOP]]);
    });
});

describe('the page stays where it is', () => {
    it('as the site is first opened', () => {
        setup('/model', '/data');

        expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it.each([
        ['a part of another page', '/stream', '/services#contact'],
        ['a part of the same page', '/services', '/services#contact'],
        ['another build of the Training Graph', '/graph', '/graph/finance.2026-12.4.full'],
        ['the newest build again', '/graph/finance.2026-12.4.full', '/graph'],
        ['another day of the Retrieval Graph', '/graph/retrieval/2026-12-01', '/graph/retrieval/2026-12-02'],
        ['another question of the same page', '/stream?item=bls', '/stream?item=sec'],
    ])('for %s', async (_, from, to) => {
        setup(from, to);

        await go();

        expect(window.scrollTo).not.toHaveBeenCalled();
    });
});

describe('Back and Forward', () => {
    it('return the reader to where they were on each page', async () => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        scrolled(120);

        await move('back', '/model');
        expect(window.scrollY).toBe(3500);

        await move('forward', '/model/tables');
        expect(window.scrollY).toBe(120);
    });

    it('return them to a place a page added itself, as /stream does for one stream', async () => {
        setup('/stream', '/data');
        scrolled(2000);
        window.history.pushState(null, '', '/stream?item=bls');
        scrolled(300);
        await go();

        await move('back', '/stream');

        expect(window.location.search).toBe('?item=bls');
        expect(window.scrollY).toBe(300);
    });

    it('return to the top of a page the reader never scrolled', async () => {
        setup('/services', '/model');
        await go();
        scrolled(900);

        await move('back', '/services');

        expect(window.scrollTo).toHaveBeenLastCalledWith(TOP);
        expect(window.scrollY).toBe(0);
    });

    it('keep to that place while the page fills in, however much of it comes at first', async () => {
        //
        // /model is short until it has its list, and grows above the reader as well: the
        // browser keeps what they see in place as it does, which moves them down
        //
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();

        longest = 412;
        await move('back', '/model');
        expect(window.scrollY).toBe(412);
        expect(grown.node).toHaveClass('content');

        longest = 7525;
        act(() => grown.told());
        expect(window.scrollY).toBe(3500);

        scrolled(3909);
        act(() => grown.told());
        expect(window.scrollY).toBe(3500);
    });

    it.each([['wheel'], ['touchstart'], ['pointerdown'], ['keydown']])('let go of it at the reader\'s first %s', async (hand) => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        await move('back', '/model');

        act(() => {
            window.dispatchEvent(new Event(hand));
        });

        expect(grown).toBeNull();
    });

    it('let go of it after five seconds', async () => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();

        // the clock still runs by itself, as the browser takes a moment of it to move
        jest.useFakeTimers({ advanceTimers: true });
        await move('back', '/model');

        jest.advanceTimersByTime(4000);
        const held = grown;
        jest.advanceTimersByTime(1000);
        const after = grown;
        jest.useRealTimers();

        expect(held).not.toBeNull();
        expect(after).toBeNull();
    });

    it('let go of it as the reader goes on to another page', async () => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        await move('back', '/model');
        expect(grown).not.toBeNull();

        await go();

        expect(grown).toBeNull();
        expect(window.scrollTo).toHaveBeenLastCalledWith(TOP);
    });

    it('let go of it at a second Back, to another place on the same page', async () => {
        //
        // the page doesn't change, so the browser finds that place again by itself. Still
        // held, the page would be pulled from it to the one before
        //
        setup('/stream', '/stream/bls/alarm');
        scrolled(600);
        window.history.pushState(null, '', '/stream?item=bls');
        scrolled(80);
        await go();

        await move('back', '/stream');
        expect(window.scrollY).toBe(80);
        expect(grown).not.toBeNull();

        await move('back', '/stream');

        expect(window.location.search).toBe('');
        expect(grown).toBeNull();
    });

    it('return to that place though the page was left again before it filled in', async () => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();

        longest = 412;
        await move('back', '/model');
        expect(window.scrollY).toBe(412);
        await move('forward', '/model/tables');

        longest = 7525;
        await move('back', '/model');

        expect(window.scrollY).toBe(3500);
    });

    it.each([
        ['with the wheel', () => window.dispatchEvent(new Event('wheel')), 5000],
        ['with nothing the page is told of, as a tap on an iPhone\'s status bar', () => {}, 0],
    ])('return to where the reader went from there, %s', async (_, how, to) => {
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        await move('back', '/model');

        act(() => {
            how();
        });
        scrolled(to);
        await move('forward', '/model/tables');
        await move('back', '/model');

        expect(window.scrollY).toBe(to);
    });

    it('have the browser\'s own way of keeping a place off while they hold it, as Safari adds the two', async () => {
        const { style } = document.documentElement;

        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        expect(style.overflowAnchor).toBeFalsy();

        await move('back', '/model');
        expect(style.overflowAnchor).toBe('none');

        act(() => {
            window.dispatchEvent(new Event('wheel'));
        });
        expect(style.overflowAnchor).toBe('');
    });

    it('are the browser\'s to do for a page it knows and this doesn\'t, as after a reload', async () => {
        setup('/model', '/model/tables');
        const { state } = window.history;
        window.history.pushState({ key: 'before', idx: 0 }, '', '/data');
        window.history.pushState(state, '', '/model');

        await move('back', '/data');

        expect(window.scrollTo).not.toHaveBeenCalled();
    });

    it('don\'t take the browser\'s own scroll of the page being left for the reader\'s', async () => {
        //
        // the browser starts back to where the reader was as soon as the address changes,
        // while the window still shows the page they are leaving
        //
        const slide = () => {
            window.scrollY = 28;
            window.dispatchEvent(new Event('scroll'));
        };

        window.addEventListener('popstate', slide);
        setup('/model', '/model/tables');
        scrolled(3500);
        await go();
        await move('back', '/model');
        window.removeEventListener('popstate', slide);

        expect(window.scrollY).toBe(3500);
    });
});

describe('the page an address is on', () => {
    it.each([
        ['/graph', '/graph'],
        ['/graph/', '/graph'],
        ['/graph/finance.2026-12.4.full', '/graph'],
        ['/graph/retrieval', '/graph/retrieval'],
        ['/graph/retrieval/2026-12-01', '/graph/retrieval'],
        ['/graphs', '/graphs'],
        ['/model/tables', '/model/tables'],
        ['/', '/'],
    ])('%s is on %s', (pathname, page) => {
        expect(pageOf(pathname)).toBe(page);
    });
});
