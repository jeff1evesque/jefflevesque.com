/**
 * scroll-top.jsx: a page opened by a link starts at its top (#380), and Back and Forward
 *                 return the reader to where they were on theirs.
 *
 * The site moves to another page without loading one, so the window kept its scroll
 * position: a link pressed far down one page opened the next as far down, with its title out
 * of sight.
 *
 * What stays where it is:
 *
 *     a link to a part      '/services#contact', say, which that page scrolls to itself
 *     another day's graph   the address changes, but not the page -- see pageOf
 *     another question      '/stream?item=...', asked of the page the reader is on
 *
 * Note: the browser returns the reader itself, but before the page it returns to is drawn,
 *       and so no further down than the page being left was long: from a short page, a reader
 *       came back to a long list well short of their row. So where they were is kept here as
 *       well, by the page's place in the browser's history. After a reload nothing is kept,
 *       and it's the browser's to do.
 *
 * Note: each scroll asks to be instant. Bootstrap's reboot makes the window's own smooth, and
 *       the reader would watch the page slide by.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

//
// how long a page the reader has come back to is held where they were, in milliseconds, and
// what ends that sooner: the reader taking over, or going on to another place, which on
// /stream and /data can be on the same page
//
const HOLD = 5000;
const ENDS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate'];

/**
 * the page an address is on: for a build or a day of either graph, that graph's, and for any
 * other, the address itself.
 */
export function pageOf(pathname) {
    const graph = /^\/graph(\/retrieval)?(?=\/|$)/.exec(pathname);

    return graph ? graph[0] : pathname;
}

//
// the page's place in the browser's history. The address is there as well as the router's
// key, since /stream and /data add places of their own, each with the key of the one before
//
function place() {
    const { state } = window.history;

    return `${state ? state.key : ''} ${window.location.href}`;
}

const goTo = (top) => window.scrollTo({ top: top, left: 0, behavior: 'instant' });

//
// go to `top`, and keep the page there while it fills in: one that asks for its data is short
// until it has it, and grows above the reader as well as below. Returns what lets go of it,
// and calls `onEnd` as it does.
//
// Note: it's the page's column that grows. The body is as tall as the window, always.
//
// Note: the browser has its own way to keep a reader's place while a page grows. Safari adds
//       that to this one, and the page ended up past where they were, so it's off meanwhile.
//
function hold(top, onEnd) {
    const { style } = document.documentElement;
    const filled = new ResizeObserver(() => goTo(top));
    const end = setTimeout(letGo, HOLD);

    function letGo() {
        clearTimeout(end);
        filled.disconnect();
        ENDS.forEach((name) => window.removeEventListener(name, letGo));
        style.overflowAnchor = '';
        onEnd();
    }

    ENDS.forEach((name) => window.addEventListener(name, letGo, { passive: true }));
    style.overflowAnchor = 'none';
    goTo(top);
    filled.observe(document.querySelector('.content'));

    return letGo;
}

function ScrollTop() {
    const { pathname, hash } = useLocation();
    const type = useNavigationType();
    const page = pageOf(pathname);
    // how far down the reader was, by place
    const places = useRef(new Map());
    // the page the window shows
    const drawn = useRef(null);
    // how far down that page is being held, 0 while it isn't
    const held = useRef(0);

    //
    // Note: a page is drawn a moment after the address becomes its own. Until it is, the
    //       window still shows the page being left, and its scroll says nothing of this one
    //
    // Note: nor does the scroll of a page being held, while it is too short to go as far down
    //       as the reader was
    //
    function note() {
        const short = held.current > document.documentElement.scrollHeight - window.innerHeight;

        if (!short && pageOf(window.location.pathname) === drawn.current) {
            places.current.set(place(), window.scrollY);
        }
    }

    useEffect(() => {
        window.addEventListener('scroll', note, { passive: true });

        return () => window.removeEventListener('scroll', note);
    }, []);

    useLayoutEffect(() => {
        const kept = places.current.get(place());

        drawn.current = page;

        if (type === 'POP' && kept !== undefined) {
            held.current = kept;

            return hold(kept, () => {
                held.current = 0;
            });
        }

        if (type !== 'POP' && !hash) {
            goTo(0);
        }

        // noted now as well, for a page the reader never scrolls
        note();

        return undefined;
    }, [page]);

    return null;
}

export default ScrollTop;
