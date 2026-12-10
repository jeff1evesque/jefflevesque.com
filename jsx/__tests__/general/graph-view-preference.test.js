/**
 * graph-view-preference.test.js: whether the graph pages draw in 3D or 2D, kept
 * between visits.
 *
 * Note: setup.js installs a localStorage shim for every suite. The failure paths
 *       replace it with one that throws, as Safari's private mode does, and put
 *       it back after.
 */

import { readGraphView, writeGraphView, KEY } from '../../import/general/graph-view-preference.js';

const real = window.localStorage;

function blocked(only) {
    const throws = (message) => () => { throw new Error(message); };

    Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
            getItem: only && only !== 'getItem' ? () => real.getItem(KEY) : throws('access denied'),
            setItem: throws('quota exceeded'),
            removeItem: throws('access denied'),
        },
    });
}

afterEach(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, value: real });
    window.localStorage.clear();
});

describe('readGraphView', () => {
    it('is 3d for a reader who never chose', () => {
        expect(readGraphView()).toBe('3d');
    });

    it('is 2d once the reader switched to it', () => {
        window.localStorage.setItem(KEY, '2d');

        expect(readGraphView()).toBe('2d');
        expect(window.localStorage.getItem(KEY)).toBe('2d');
    });

    it.each([['3d'], ['{"v":9}'], ['']])('drops a kept %p it does not know, and reads 3d', (value) => {
        window.localStorage.setItem(KEY, value);

        expect(readGraphView()).toBe('3d');
        expect(window.localStorage.getItem(KEY)).toBeNull();
    });

    it('is 3d where the browser keeps nothing, rather than throwing', () => {
        blocked();

        expect(readGraphView()).toBe('3d');
    });

    it('is 3d when dropping an unknown value throws, rather than throwing', () => {
        window.localStorage.setItem(KEY, 'sideways');
        blocked('removeItem');

        expect(readGraphView()).toBe('3d');
    });
});

describe('writeGraphView', () => {
    it('keeps 2d', () => {
        expect(writeGraphView('2d')).toBe(true);

        expect(window.localStorage.getItem(KEY)).toBe('2d');
        expect(readGraphView()).toBe('2d');
    });

    it('keeps nothing for 3d, which is what holding nothing means', () => {
        writeGraphView('2d');

        expect(writeGraphView('3d')).toBe(true);

        expect(window.localStorage.getItem(KEY)).toBeNull();
        expect(readGraphView()).toBe('3d');
    });

    it('keeps nothing for any other view', () => {
        writeGraphView('2d');

        expect(writeGraphView('sideways')).toBe(true);

        expect(window.localStorage.getItem(KEY)).toBeNull();
    });

    it.each([['2d'], ['3d']])('reports a choice it could not keep (%s) rather than throwing', (view) => {
        blocked();

        expect(writeGraphView(view)).toBe(false);
    });
});
