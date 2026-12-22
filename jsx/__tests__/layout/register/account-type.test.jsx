/**
 * account-type.test.jsx: what a free account gets a reader, under the sign-up form.
 *
 * One list with two layouts (#378). Three boxes stand side by side on a wide screen, and
 * one over the other below it: 'getContent(large)' picks every class name by the one
 * flag, and the words by none, so a box says the same at either width. The three plans
 * that were here before were worded twice, once for each layout, and none of them
 * existed.
 *
 * Note: 'rearm/lib/Breakpoint' is mocked the way page-layout.test.jsx mocks it -- the
 *       real one measures a viewport jsdom does not have, so the branch would otherwise
 *       be whatever the default happens to be rather than the one under test.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';

jest.mock('rearm/lib/Breakpoint', () => ({
    BreakpointRender: ({ children }) => children(global.__bp),
}));

import AccountType from '../../../import/layout/register/content/account-type.jsx';

const ORDER = ['small', 'medium', 'large'];

function breakpoint(size) {
    const at = ORDER.indexOf(size);

    return {
        isGt: (other) => at > ORDER.indexOf(other),
        isLte: (other) => at <= ORDER.indexOf(other),
    };
}

function setup(size) {
    global.__bp = breakpoint(size);
    return render(<AccountType />);
}

//
// each box as the page words it, in order: a title, and one sentence
//
const BOXES = [
    ['See the predictions', 'Home values for each ZIP code, and flood alerts for each state.'],
    ['Get email alarms', 'An email when data stops arriving, or a model gets a better version.'],
    ['Use the API', 'Read the predictions from your own scripts.'],
];

//
// each box on the page, as everything it says
//
const boxes = () => [...document.querySelectorAll('.agreement')]
    .map((box) => [...box.children].map((part) => part.textContent));

describe.each([['large'], ['small']])('what an account gets, at the %s breakpoint', (size) => {
    it('stands under a heading of its own', () => {
        setup(size);

        expect(screen.getByRole('heading', { level: 2, name: 'What a free account gets you' })).toBeInTheDocument();
    });

    it('is three boxes, each a title and one sentence', () => {
        //
        // the whole of each box is compared, so words of its own for one width, or a
        // list beside the sentence, would fail here
        //
        setup(size);

        expect(boxes()).toEqual(BOXES);
    });

    it('titles each box a level under that heading, drawn at an h4\'s size', () => {
        setup(size);

        const titles = screen.getAllByRole('heading', { level: 3 });

        expect(titles.map((title) => title.textContent)).toEqual(BOXES.map(([title]) => title));
        titles.forEach((title) => expect(title).toHaveClass('h4'));
    });

    it('names none of the three plans', () => {
        setup(size);

        expect(document.body.textContent).not.toMatch(/Humble Bee|Data Lizard|Sourcer Supreme/i);
    });
});

describe('the wide layout', () => {
    it('lays the boxes out in thirds', () => {
        setup('large');

        expect(document.querySelectorAll('.col-4')).toHaveLength(3);
        expect(document.querySelectorAll('.col-12')).toHaveLength(0);
    });

    it('wraps them in a container', () => {
        setup('large');

        expect(document.querySelector('.container.account-type')).toBeInTheDocument();
    });

    it('draws a line under each title', () => {
        setup('large');

        expect(document.querySelectorAll('.h4-finesse')).toHaveLength(3);
    });
});

describe('the narrow layout', () => {
    it('stacks the boxes full width', () => {
        setup('small');

        expect(document.querySelectorAll('.col-12')).toHaveLength(3);
        expect(document.querySelectorAll('.col-4')).toHaveLength(0);
    });

    it('drops the container and adds the mobile agreement class', () => {
        //
        // the container is what constrains the width on desktop; keeping it on a phone
        // would leave the three boxes indented inside a viewport already too narrow
        // for them.
        //
        setup('small');

        expect(document.querySelector('.container')).toBeNull();
        expect(document.querySelectorAll('.agreement-mobile')).toHaveLength(3);
    });

    it('draws no line under a title', () => {
        setup('small');

        expect(document.querySelectorAll('.h4-finesse')).toHaveLength(0);
    });
});

describe('the breakpoint boundary', () => {
    it('sets the boxes side by side only above medium', () => {
        //
        // 'isGt("medium")' -- so medium itself is stacked. The boxes say the same
        // either way, so the columns are what tell the two apart.
        //
        setup('medium');

        expect(document.querySelectorAll('.col-12')).toHaveLength(3);
        expect(document.querySelectorAll('.col-4')).toHaveLength(0);
    });
});
