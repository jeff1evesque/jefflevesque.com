/**
 * phone.test.jsx: whether a page is laid out for a phone, and following it as
 * the window is turned across the width (#251, moved from the model pages'
 * parts.jsx for #354).
 */

import { act, renderHook } from '@testing-library/react';

import { isPhone, usePhone } from '../../import/general/phone.js';
import { phoneScreen, wideScreen } from '../../test-support/model-fixtures.js';

describe('the phone layout (#251)', () => {
    afterEach(wideScreen);

    it('is a wide screen where there is no matchMedia, as under jsdom', () => {
        expect(isPhone()).toBe(false);
        expect(renderHook(() => usePhone()).result.current).toBe(false);
    });

    it('is a phone below the page\'s width', () => {
        phoneScreen();

        expect(isPhone()).toBe(true);
        expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 767.98px)');
        expect(renderHook(() => usePhone()).result.current).toBe(true);
    });

    it('follows the window as it is turned across the width, and stops listening once it is gone', () => {
        const screenWidth = phoneScreen(false);
        const { result, unmount } = renderHook(() => usePhone());

        expect(result.current).toBe(false);
        act(() => screenWidth.turn(true));
        expect(result.current).toBe(true);
        act(() => screenWidth.turn(false));
        expect(result.current).toBe(false);

        unmount();

        expect(screenWidth.listeners).toHaveLength(0);
    });
});
