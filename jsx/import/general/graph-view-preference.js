/**
 * graph-view-preference.js: whether the graph pages draw their graph in 3D or
 * flat in 2D, kept between visits.
 *
 * /graph and /graph/retrieval open on the 3D view, and a reader can switch to
 * the flat 2D one. A reader who switched a computer to 2D meant it for the next
 * visit, and for the other graph page too, so the choice is kept -- under the one
 * key both pages share -- rather than asked for again.
 *
 * Note: localStorage, per browser, and every access guarded, for the reasons
 *       listing-preference.js gives. A browser that cannot keep the choice opens
 *       on 3D, as a reader who never made one does.
 *
 * Note: everything read here is UNTRUSTED, as it is in listing-preference.js. A
 *       value that is not one this code writes is dropped from the browser, and
 *       reads as 3D.
 */

const KEY = 'jefflevesque.graph-view';

//
// the one thing kept: that the reader chose the flat view. 3D is what holds
// nothing, so a reader who never chose, or whose browser kept something else,
// gets 3D.
//
const FLAT = '2d';
const DEPTH = '3d';

/**
 * the view the graph opens in: '2d' when this browser kept it, and '3d'
 * otherwise.
 */
export function readGraphView() {
    try {
        const stored = window.localStorage.getItem(KEY);

        if (stored === FLAT) {
            return FLAT;
        }

        if (stored !== null) {
            window.localStorage.removeItem(KEY);
        }

        return DEPTH;
    } catch (e) {
        return DEPTH;
    }
}

/**
 * keep the reader's choice, answering whether it was kept.
 */
export function writeGraphView(view) {
    try {
        if (view === FLAT) {
            window.localStorage.setItem(KEY, FLAT);
        } else {
            window.localStorage.removeItem(KEY);
        }

        return true;
    } catch (e) {
        return false;
    }
}

export { KEY };
