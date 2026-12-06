/**
 * stream-rows-drag.test.jsx: how /stream's rows are dragged (#218).
 *
 * From the grip alone, and held inside their section's own box (#346), as
 * /data's rows are held inside theirs. jsdom lays nothing out and drags
 * nothing, so this holds the props that decide a drag rather than the drag
 * itself, as listing-table-drag.test.jsx does: framer-motion's Reorder is stood
 * in for by components that draw the same elements and keep what the group and
 * each row were given.
 *
 * Note: its own file, since the stand-in replaces framer-motion for every suite
 *       that imports the rows. stream-rows.test.jsx uses the real one.
 */

jest.mock('framer-motion', () => {
    const actual = jest.requireActual('framer-motion');
    const React = jest.requireActual('react');
    const groups = [];
    const items = [];

    //
    // a group draws its box as the real one does, with the id a section's
    // heading names it by, hidden while the section is folded
    //
    const Group = React.forwardRef(({ as: Tag = 'ul', children, className, ...given }, ref) => {
        groups.push(given);

        return React.createElement(Tag, { ref, className, id: given.id, hidden: given.hidden }, children);
    });

    const Item = React.forwardRef(({ as: Tag = 'li', children, className, ...given }, ref) => {
        items.push(given);

        return React.createElement(Tag, { ref, className, 'data-stream': given['data-stream'] }, children);
    });

    return { ...actual, Reorder: { Group, Item }, groups, items };
});

import React from 'react';
import { render, fireEvent, act } from '@testing-library/react';
import { DragControls, groups, items } from 'framer-motion';

import StreamRows, { STILL } from '../../../import/layout/stream/stream-rows.jsx';

const ROWS = ['Alpha', 'Beta', 'Gamma'].map((name) => ({
    stream: name.toLowerCase(),
    name: name,
    schedule: 'weekdays, once a day',
    status: 'done',
    retry: () => {},
    bars: [],
    figures: { health: 'n/a', coverage: 'n/a', total: 'n/a' },
    controls: null,
}));

function rows(props = {}) {
    return <StreamRows rows={ROWS} rate='day' onReorder={jest.fn()} {...props} />;
}

beforeEach(() => {
    groups.length = 0;
    items.length = 0;
});

describe('a row that can be dragged', () => {
    it('is dragged from its grip alone, and held inside its section\'s own box', () => {
        render(rows());

        const body = document.querySelector('.stream-section-body');

        expect(items.map((given) => given.value)).toEqual(['alpha', 'beta', 'gamma']);
        items.forEach((given) => {
            expect(given.dragListener).toBe(false);
            expect(given.dragElastic).toBe(0);
            expect(given.dragConstraints.current).toBe(body);
            expect(given.dragControls).toBeInstanceOf(DragControls);
        });
    });

    it('keeps drag controls of its own, the same from one draw to the next', () => {
        const { rerender } = render(rows());
        const first = new Map(items.map((given) => [given.value, given.dragControls]));

        expect(new Set(first.values()).size).toBe(ROWS.length);

        items.length = 0;
        rerender(rows());

        items.forEach((given) => {
            expect(given.dragControls).toBe(first.get(given.value));
        });
    });

    it('starts its own drag when its grip is pressed', () => {
        const start = jest.spyOn(DragControls.prototype, 'start').mockImplementation(() => {});

        render(rows());

        fireEvent.pointerDown(document.querySelector('[data-stream="beta"] .stream-row-grip-button'));

        expect(start).toHaveBeenCalledTimes(1);
        expect(start.mock.instances[0]).toBe(items.find((given) => given.value === 'beta').dragControls);

        start.mockRestore();
    });
});

describe('the rows, dragged', () => {
    it('move up and down only, and hand the page each new order', () => {
        const onReorder = jest.fn();

        render(rows({ onReorder: onReorder }));

        const [group] = groups;

        expect(group.axis).toBe('y');
        expect(group.values).toEqual(['alpha', 'beta', 'gamma']);

        group.onReorder(['gamma', 'alpha', 'beta']);

        expect(onReorder).toHaveBeenCalledWith(['gamma', 'alpha', 'beta']);
    });

    it('are not dragged at all while they are sorted', () => {
        render(rows({ sort: { key: 'name', dir: 'desc' } }));

        expect(groups).toHaveLength(0);
        expect(items).toHaveLength(0);
        expect(document.querySelectorAll('.stream-section-body > .stream-row')).toHaveLength(3);
    });
});

describe('the rows, dragged within their sections (#346)', () => {
    //
    // two of the stock market's streams, the economy's three and the weather's
    // one, handed over in the page's order
    //
    const IDS = ['stock-market', 'stock-split', 'bls', 'housing', 'rates', 'us-national-weather'];
    const SECTIONED = IDS.map((stream) => ({ ...ROWS[0], stream: stream, name: stream }));

    //
    // the rows that can be dragged (#346): every one but the weather's, the only
    // row in its section. A case checks them before it looks at each one, so it
    // cannot pass by looking at none
    //
    const DRAGGED = ['stock-market', 'stock-split', 'bls', 'housing', 'rates'];

    function sectioned(props = {}) {
        return <StreamRows rows={SECTIONED} rate='day' onReorder={jest.fn()} {...props} />;
    }

    const group = (stream) => groups.filter((given) => given.values.includes(stream)).slice(-1)[0];

    it('reorder each section in a group of its own, and a section of one row in none', () => {
        render(sectioned());

        expect(groups.map((given) => given.values)).toEqual([['stock-market', 'stock-split'], ['bls', 'housing', 'rates']]);
        expect(groups.map((given) => given.id)).toEqual(['stream-section-stocks', 'stream-section-economy']);
        expect(groups.every((given) => given.axis === 'y')).toBe(true);

        expect(items.map((given) => given.value)).toEqual(DRAGGED);
        expect(document.querySelector('[data-stream="us-national-weather"] .stream-row-grip-button')).toBeNull();
    });

    it('hold each row inside its own section\'s box', () => {
        render(sectioned());

        expect(items.map((given) => given.value)).toEqual(DRAGGED);
        items.forEach((given) => {
            const body = document.querySelector(`[data-stream="${given.value}"]`).parentElement;

            expect(body).toHaveClass('stream-section-body');
            expect(given.dragConstraints.current).toBe(body);
        });

        expect(group('bls').id).toBe(document.querySelector('.stream-section[data-section="economy"] .stream-section-body').id);
    });

    it('keep each section\'s box the same object from one draw to the next', () => {
        const { rerender } = render(sectioned());
        const first = new Map(items.map((given) => [given.value, given.dragConstraints]));

        items.length = 0;
        rerender(sectioned());

        expect(items.map((given) => given.value)).toEqual(DRAGGED);
        items.forEach((given) => {
            expect(given.dragConstraints).toBe(first.get(given.value));
        });
    });

    it('hand the page the order of every row, the other sections\' where they were', () => {
        const onReorder = jest.fn();

        render(sectioned({ onReorder: onReorder }));

        group('bls').onReorder(['rates', 'bls', 'housing']);

        expect(onReorder).toHaveBeenLastCalledWith(['stock-market', 'stock-split', 'rates', 'bls', 'housing', 'us-national-weather']);
    });

    it('write a section\'s new order into the places its rows held in an order kept before the sections', () => {
        const onReorder = jest.fn();

        //
        // both sections' rows in an order of the reader's rather than the
        // page's, so each group has to follow it (#346): the economy's at 0, 2
        // and 4
        //
        const kept = ['rates', 'stock-split', 'bls', 'stock-market', 'housing', 'us-national-weather'];

        render(sectioned({ order: kept, onReorder: onReorder }));

        expect(group('stock-market').values).toEqual(['stock-split', 'stock-market']);
        expect(group('bls').values).toEqual(['rates', 'bls', 'housing']);

        group('bls').onReorder(['housing', 'bls', 'rates']);

        expect(onReorder).toHaveBeenLastCalledWith(['housing', 'stock-split', 'bls', 'stock-market', 'rates', 'us-national-weather']);
    });

    it('keep a folded section\'s group, hidden, with its rows in it', () => {
        render(sectioned({ folds: ['economy'] }));

        expect(group('bls').hidden).toBe(true);
        expect(group('stock-market').hidden).toBe(false);
        expect(document.getElementById('stream-section-economy')).toHaveAttribute('hidden');
        expect(document.getElementById('stream-section-economy').querySelectorAll('.stream-row')).toHaveLength(3);
    });
});

describe('the rows, at rest (#220)', () => {
    //
    // what each row was last drawn with
    //
    const latest = () => ROWS.map((row) => items.filter((given) => given.value === row.stream).slice(-1)[0]);

    it('take a new size or place at once, with nothing animated, while no row is dragged', () => {
        render(rows());

        expect(STILL).toEqual({ layout: { type: false } });
        latest().forEach((given) => {
            expect(given.transition).toBe(STILL);
        });
    });

    it('slide into their places while a row is dragged, and stop once it is let go', () => {
        render(rows());

        act(() => latest()[1].onDragStart());

        latest().forEach((given) => {
            expect(given.transition).toBeUndefined();
        });

        act(() => latest()[1].onDragEnd());

        latest().forEach((given) => {
            expect(given.transition).toBe(STILL);
        });
    });
});
