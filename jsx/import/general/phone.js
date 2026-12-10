/**
 * phone.js: whether a page is laid out for a phone, and following it as the
 * window turns or is resized past the width.
 *
 * Moved here from the model pages' parts.jsx (#354), so the graph pages, which
 * draw their 2D view only below this width, read the same line as the model
 * pages do.
 */

import { useEffect, useState } from 'react';

//
// the width the pages lay out for a phone at -- see '_model.scss' and
// '_graph.scss'
//
const PHONE = '(max-width: 767.98px)';

/**
 * whether the page is laid out for a phone now. Guarded, as stream.jsx's and
 * graph.jsx's readings of the width are: jsdom has no matchMedia, and reads as
 * a wide screen.
 */
export function isPhone() {
    return typeof window.matchMedia === 'function' && window.matchMedia(PHONE).matches;
}

/**
 * whether the page is laid out for a phone, followed as the window turns or is
 * resized past the width.
 */
export function usePhone() {
    const [phone, setPhone] = useState(isPhone);

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') {
            return undefined;
        }

        const query = window.matchMedia(PHONE);
        const change = (event) => setPhone(event.matches);

        query.addEventListener('change', change);

        return () => query.removeEventListener('change', change);
    }, []);

    return phone;
}

export { PHONE };
