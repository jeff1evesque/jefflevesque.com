/**
 * vix-charts.test.jsx: the charts on a VIX moves model's own page (#398): the share of
 * its calls that were right, night by night, and its test on past years, each on its 5
 * and 20-day holds, for a model with a call every night and for the formula, which has
 * one only on some. Each is drawn from the model's reports as the worker reads them --
 * see test-support/model-fixtures.js -- at 0, 2, 12 and 81 scored nights.
 *
 * Note: recharts is drawn for real, in a container given a size -- see
 *       sizedRecharts in test-support/model-fixtures.js.
 */

jest.mock('recharts', () => require('../../../test-support/model-fixtures.js').sizedRecharts());

import fs from 'fs';
import path from 'path';
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
    PAST_HEIGHT,
    VixPast,
    VixTrack,
    firstVixLine,
    vixNightLine,
    vixPastTotals,
    vixPoints,
    vixYearLine,
} from '../../../import/layout/model/vix-charts.jsx';
import { chartColors } from '../../../import/layout/model/scores.js';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { holdClockOn } from '../../../test-support/pinned-clock.js';
import {
    FORMULA_VIX,
    MLP_VIX,
    TREES_VIX,
    VIX_MODELS,
    phoneScreen,
    pointAt,
    tapAt,
    vixModelOf,
    vixSummaryOf,
    vixToday,
    vixTrackOf,
    wideScreen,
} from '../../../test-support/model-fixtures.js';

//
// each model's record on the morning of Sat, May 8, 2027, with 82 nights in it, Mon,
// Jan 4 to Fri, Apr 30: 81 count over 5 days, and Thu, Apr 29's close was exactly where
// it was. The newest 15 have no result over 20 days yet
//
const RECORDS = Object.fromEntries(VIX_MODELS.map((name) => [name, vixTrackOf({ name: name })]));
const MAY_8 = vixToday();

//
// a model's record without a night it said nothing on, which never gets a row
//
const without = (night, name = TREES_VIX) => RECORDS[name].filter((row) => row.day !== night);

//
// the points of a record on a hold, how many nights each result has among them, and
// one night's
//
const pointsOf = (name, hold, today = MAY_8) => vixPoints(RECORDS[name], hold, today);
const countsOf = (points) => points.reduce((counts, { result }) => ({ ...counts, [result]: (counts[result] || 0) + 1 }), {});
const nightOf = (points, night) => points.find((point) => point.night === night);
const waitingOf = (points) => points.filter((point) => point.result === 'waiting').map((point) => point.night);

describe('vixPoints, the nights on the Track record (#398)', () => {
    const NOT_IN = { result: 'waiting', call: null, close: null, then: null, model: null, baseline: null };

    it('are each night scored over 5 days, oldest first, whatever order the record is in, then each not in yet, through the night before today', () => {
        const points = vixPoints(RECORDS[TREES_VIX].slice().reverse(), 5, MAY_8);

        expect(points).toEqual(pointsOf(TREES_VIX, 5));
        expect(points).toHaveLength(87);
        expect(countsOf(points)).toEqual({ right: 49, wrong: 32, same: 1, waiting: 5 });
        expect(points[0]).toEqual({ night: '2027-01-04', result: 'right', call: 'down', close: 17.35, then: 16.2, model: 1, baseline: 0 });
        expect(points[81]).toEqual({
            night: '2027-04-30',
            result: 'wrong',
            call: 'down',
            close: 15.9,
            then: 16.2,
            model: expect.closeTo(49 / 81, 4),
            baseline: expect.closeTo(47 / 81, 4),
        });
        expect(points[82]).toEqual({ night: '2027-05-03', ...NOT_IN });
        expect(waitingOf(points)).toEqual(['2027-05-03', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
    });

    it('have the newest 15 rows among the 20 nights not in yet over 20 days, with nothing of what they called', () => {
        const points = pointsOf(TREES_VIX, 20);

        expect(points).toHaveLength(87);
        expect(countsOf(points)).toEqual({ right: 41, wrong: 26, waiting: 20 });
        expect(points[66]).toEqual({
            night: '2027-04-09',
            result: 'right',
            call: 'down',
            close: 17.42,
            then: 16.2,
            model: expect.closeTo(41 / 67, 4),
            baseline: expect.closeTo(39 / 67, 4),
        });
        expect(nightOf(points, '2027-04-12')).toEqual({ night: '2027-04-12', ...NOT_IN });
        expect(waitingOf(points)[0]).toBe('2027-04-12');
        expect(waitingOf(points)[19]).toBe('2027-05-07');
    });

    it('leave both shares as they were the night before on a night whose close was exactly where it was', () => {
        const points = pointsOf(TREES_VIX, 5);
        const { model, baseline } = nightOf(points, '2027-04-28');

        expect(nightOf(points, '2027-04-29')).toEqual({ night: '2027-04-29', result: 'same', call: 'up', close: 16.05, then: 16.05, model: model, baseline: baseline });
    });

    it('have no share for the formula until its first call counts, and then the same one through its nights without a call', () => {
        const points = pointsOf(FORMULA_VIX, 5);
        const first = points.findIndex((point) => point.model !== null);

        expect(countsOf(points)).toEqual({ 'no-call': 73, right: 6, wrong: 3, waiting: 5 });
        expect(points[first].night).toBe('2027-01-27');
        points.slice(0, first).forEach((point) => expect(point).toMatchObject({ result: 'no-call', call: null, model: null, baseline: null }));
        points.slice(first, 82).forEach((point, at, all) => {
            expect(point.model).not.toBeNull();

            if (point.result === 'no-call') {
                expect([point.model, point.baseline]).toEqual([all[at - 1].model, all[at - 1].baseline]);
            }
        });
        expect(points[81]).toMatchObject({ night: '2027-04-30', result: 'right', call: 'up', model: expect.closeTo(6 / 9, 4), baseline: expect.closeTo(5 / 9, 4) });
        expect(countsOf(pointsOf(FORMULA_VIX, 20))).toEqual({ 'no-call': 60, right: 5, wrong: 2, waiting: 20 });
    });

    it('have none for a night the model said nothing on, in yet or not, once a later one has its row', () => {
        const nightsOf = (points) => points.map((point) => point.night);

        expect(nightsOf(vixPoints(without('2027-03-10'), 5, MAY_8))).toEqual(nightsOf(pointsOf(TREES_VIX, 5)).filter((night) => night !== '2027-03-10'));
        expect(nightsOf(vixPoints(without('2027-04-20'), 20, MAY_8))).toEqual(nightsOf(pointsOf(TREES_VIX, 20)).filter((night) => night !== '2027-04-20'));

        //
        // and while no later night has its row, there is no telling
        //
        expect(waitingOf(vixPoints(without('2027-04-30'), 5, MAY_8))[0]).toBe('2027-04-30');
    });

    it('have none not in yet for a retired model, and are none at all before the hold\'s first result', () => {
        expect(waitingOf(vixPoints(RECORDS[TREES_VIX], 5, MAY_8, true))).toEqual([]);
        expect(vixPoints(RECORDS[TREES_VIX], 5, MAY_8, true)).toHaveLength(82);
        expect(vixPoints([], 5, vixToday(0))).toEqual([]);
        expect(vixPoints(vixTrackOf({ nights: 12 }), 20, vixToday(12))).toEqual([]);
    });
});

describe('vixNightLine, what the Track record says of the night picked (#398)', () => {
    const said = (name, hold, night, today = MAY_8) => vixNightLine(nightOf(pointsOf(name, hold), night), hold, today);

    it('says which way it was called, whether that was right, and both closes, with the day the hold ended', () => {
        expect(said(TREES_VIX, 5, '2027-04-30')).toBe('Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.');
        expect(said(FORMULA_VIX, 5, '2027-04-30')).toBe('Night of Fri, Apr 30: up, and right. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.');
        expect(said(TREES_VIX, 20, '2027-04-09')).toBe('Night of Fri, Apr 9: down, and right. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.');
        expect(said(MLP_VIX, 20, '2027-04-09')).toBe('Night of Fri, Apr 9: up, and wrong. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.');
    });

    it('has the first night\'s two results on Mon, Jan 11 and, past the holiday, on Tue, Feb 2', () => {
        expect(said(TREES_VIX, 5, '2027-01-04')).toBe('Night of Mon, Jan 4: down, and right. The VIX closed at 17.35 that day and at 16.20 on Mon, Jan 11.');
        expect(said(TREES_VIX, 20, '2027-01-04')).toBe('Night of Mon, Jan 4: down, and wrong. The VIX closed at 17.35 that day and at 19.09 on Tue, Feb 2.');
    });

    it('says a night without a call had none, a close exactly where it was or not', () => {
        expect(said(FORMULA_VIX, 5, '2027-04-09')).toBe('Night of Fri, Apr 9: no call. The VIX closed at 17.42 that day and at 16.80 on Fri, Apr 16.');
        expect(said(FORMULA_VIX, 5, '2027-04-29')).toBe('Night of Thu, Apr 29: no call. The VIX closed at 16.05 that day and at 16.05 on Thu, May 6.');
    });

    it('says a called night whose close was exactly where it was doesn\'t count', () => {
        expect(said(TREES_VIX, 5, '2027-04-29')).toBe('Night of Thu, Apr 29: up. The VIX closed exactly where it was, at 16.05, so this night doesn’t count.');
        expect(said(MLP_VIX, 5, '2027-04-29')).toBe('Night of Thu, Apr 29: down. The VIX closed exactly where it was, at 16.05, so this night doesn’t count.');
    });

    it('says when a night not in yet is scored, until that day has gone by', () => {
        expect(said(TREES_VIX, 5, '2027-05-03')).toBe('Night of Mon, May 3: not in yet. Its 5 days end on Mon, May 10, and it’s scored that night.');
        expect(said(FORMULA_VIX, 20, '2027-05-03')).toBe('Night of Mon, May 3: not in yet. Its 20 days end on Tue, Jun 1, and it’s scored that night.');
        expect(said(TREES_VIX, 5, '2027-05-03', '2027-05-10')).toBe('Night of Mon, May 3: not in yet. Its 5 days end on Mon, May 10, and it’s scored that night.');
        expect(said(TREES_VIX, 5, '2027-05-03', '2027-05-11')).toBe('Night of Mon, May 3: not in yet. Its 5 days ended on Mon, May 10.');
        expect(said(TREES_VIX, 5, '2027-05-03', null)).toBe('Night of Mon, May 3: not in yet. Its 5 days end on Mon, May 10, and it’s scored that night.');
    });
});

describe('firstVixLine, what stands in for a result before the first one (#398)', () => {
    it('says the day it comes in, through that day, and then only that no night is scored', () => {
        const model = vixModelOf({ nights: 0 });

        [
            [5, '2027-01-05', 'Its first result comes in on Mon, Jan 11.'],
            [5, '2027-01-11', 'Its first result comes in on Mon, Jan 11.'],
            [5, '2027-01-12', 'No nights scored yet.'],
            [20, '2027-01-05', 'Its first result comes in on Tue, Feb 2.'],
            [20, '2027-02-02', 'Its first result comes in on Tue, Feb 2.'],
            [20, '2027-02-03', 'No nights scored yet.'],
        ].forEach(([hold, today, line]) => expect(firstVixLine(model, hold, today)).toBe(line));

        expect(firstVixLine(vixModelOf({ nights: 0, started: null, live: null }), 5, '2027-01-05')).toBe('No nights scored yet.');
    });
});

describe('the Track record, the share right so far (#398)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // the card of the model `name` with `nights` scored, as its record and its listing
    // have them that morning, on the 5-day hold and by daylight, where a test doesn't
    // say otherwise
    //
    const ui = ({ name = TREES_VIX, nights = 81, theme = 'light', ...props } = {}) => (
        <ThemeModeContext.Provider value={{ theme: theme }}>
            <VixTrack
                rows={vixTrackOf({ name: name, nights: nights })}
                model={vixModelOf({ name: name, nights: nights })}
                hold={5}
                today={vixToday(nights)}
                {...props}
            />
        </ThemeModeContext.Provider>
    );
    const draw = (props) => render(ui(props));

    const card = () => screen.getByRole('region', { name: 'Track record' });
    const line = () => card().querySelector('.model-month-readout').textContent;
    const keyed = () => within(screen.getByRole('list', { name: 'Legend, track record' })).getAllByRole('listitem');
    const legend = () => keyed().map((item) => item.textContent);
    const slider = () => screen.getByRole('slider', { name: 'Pick a night' });
    const before = () => screen.getByRole('button', { name: '‹ Night before' });
    const after = () => screen.getByRole('button', { name: 'Night after ›' });
    const chart = () => card().querySelector('.recharts-wrapper');
    const namesOn = (axis) => [...card().querySelectorAll(`.recharts-${axis} .recharts-cartesian-axis-tick-value`)];
    const textsOn = (axis) => namesOn(axis).map((each) => each.textContent);
    const showNumbers = () => userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));
    const numbers = () => within(screen.getByRole('table', { name: 'Track record' })).getAllByRole('row')
        .map((row) => [...row.children].map((cell) => cell.textContent));

    //
    // the plot, in px: from the 56px of the values' axis to 12px short of the chart's
    // 600px, with the 87 nights of May 8 across it on either hold
    //
    const LEFT = 56;
    const RIGHT = 588;
    const NIGHTS = pointsOf(TREES_VIX, 5).map((point) => point.night);
    const NIGHT = (RIGHT - LEFT) / NIGHTS.length;
    const startOf = (night) => LEFT + NIGHT * NIGHTS.indexOf(night);
    const middleOf = (night) => startOf(night) + NIGHT / 2;
    const slideTo = (night) => fireEvent.change(slider(), { target: { value: String(NIGHTS.indexOf(night)) } });

    //
    // what is drawn, in px: the lines, baseline's and then the model's, and the points
    // of one of them, each [how far across, how far down]; how far down a share is; the
    // model's dots and the baseline's rings; the band over the nights not in yet; and
    // the tint of the night picked
    //
    const lines = () => [...card().querySelectorAll('.recharts-line-curve')];
    const pointsOn = (curve) => (curve.getAttribute('d') || '').split(/[MLZ]/).filter(Boolean).map((point) => point.split(',').map(Number));
    const down = (share) => {
        const [none, all] = ['0%', '100%'].map((text) => Number(namesOn('yAxis').find((each) => each.textContent === text).getAttribute('y')));

        return none + (all - none) * share;
    };
    const dots = () => [...card().querySelectorAll('circle.model-track-dot')];
    const rings = () => [...card().querySelectorAll('circle.model-track-ring')];
    const centerOf = (circle) => ['cx', 'cy'].map((side) => Number(circle.getAttribute(side)));
    const sized = (shape) => ['x', 'width'].map((side) => Number(shape.getAttribute(side)));
    const band = () => card().querySelector('.model-not-in');
    const tint = () => sized(card().querySelector('.model-track-picked path'));

    it('says under its title what it draws on the hold picked, and that a night can be picked', () => {
        const { rerender } = draw();
        const sub = () => card().querySelector('.model-card-sub').textContent;

        expect(card()).toHaveClass('model-card', 'model-track', 'model-vix-track');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(sub()).toBe('The share of its 5-day calls that were right so far, night by night since it started. Pick a night to see its numbers.');

        rerender(ui({ hold: 20 }));

        expect(sub()).toBe('The share of its 20-day calls that were right so far, night by night since it started. Pick a night to see its numbers.');
    });

    it('draws the model\'s line in its color over baseline\'s, dashed, as its legend has them, in either theme', () => {
        ['light', 'dark'].forEach((theme) => {
            const { better, baseline, muted } = chartColors(theme);
            const { unmount } = draw({ theme: theme });

            expect(lines().map((curve) => curve.getAttribute('stroke'))).toEqual([baseline, better]);
            expect(lines().map((curve) => Boolean(curve.getAttribute('stroke-dasharray')))).toEqual([true, false]);
            expect(legend()).toEqual(['trees-vix', 'Baseline', 'Not in yet', 'Higher is better.']);
            expect(keyed().slice(0, 3).map((item) => item.querySelector('svg').innerHTML)).toEqual([better, baseline, muted].map((color) => expect.stringContaining(color)));

            unmount();
        });
    });

    it('draws each share at its height for every night with a result, 82 over 5 days and 67 over 20', () => {
        const { rerender } = draw();

        [[5, 82], [20, 67]].forEach(([hold, count]) => {
            rerender(ui({ hold: hold }));

            const points = pointsOf(TREES_VIX, hold).slice(0, count);

            ['baseline', 'model'].forEach((which, at) => {
                expect(pointsOn(lines()[at])).toEqual(points.map((point) => [
                    expect.closeTo(middleOf(point.night), 2),
                    expect.closeTo(down(point[which]), 2),
                ]));
            });
        });
    });

    it('starts the formula\'s two lines on its first call that counts, and runs them level through its nights without one', () => {
        draw({ name: FORMULA_VIX });

        expect(legend()).toEqual(['formula-vix', 'Baseline', 'Not in yet', 'Higher is better.']);
        lines().forEach((curve) => {
            expect(pointsOn(curve)).toHaveLength(66);
            expect(pointsOn(curve)[0][0]).toBeCloseTo(middleOf('2027-01-27'));
        });

        //
        // as Thu, Apr 1's call left it, from then to Mon, Apr 26, 17 nights without one
        //
        const heights = new Map(pointsOn(lines()[1]).map(([x, y]) => [Math.round((x - LEFT) / NIGHT - 0.5), y]));
        const level = NIGHTS.slice(NIGHTS.indexOf('2027-04-01'), NIGHTS.indexOf('2027-04-27')).map((night) => heights.get(NIGHTS.indexOf(night)));

        expect(level).toHaveLength(18);
        expect(new Set(level).size).toBe(1);
        expect(heights.get(NIGHTS.indexOf('2027-04-27'))).not.toBe(level[0]);
    });

    it('names its values from 0% to 100% whatever they are, each month under its nights, and what the nights are', () => {
        const { unmount } = draw();

        expect(textsOn('yAxis')).toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
        expect(textsOn('xAxis')).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May']);
        expect(card().querySelector('.model-axis-caption')).toHaveTextContent('Night the call was made');

        unmount();
        draw({ nights: 2 });

        expect(textsOn('yAxis')).toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
        expect(textsOn('xAxis')).toEqual(['Jan']);
    });

    it('describes its chart in words, by the model\'s name and the hold', () => {
        const { rerender } = draw();
        const described = () => within(card()).getByRole('img').getAttribute('aria-label');

        expect(described()).toBe('The share of trees-vix’s 5-day calls that were right so far, night by night, beside baseline. The numbers are in the table below.');

        rerender(ui({ name: FORMULA_VIX, hold: 20 }));

        expect(described()).toBe('The share of formula-vix’s 20-day calls that were right so far, night by night, beside baseline. The numbers are in the table below.');
    });

    it('lays a light band over the nights not in yet, 5 over 5 days and 20 over 20, with its name on it where it has room', () => {
        const { rerender, unmount } = draw();
        const over = () => sized(band().querySelector('rect'));

        expect(over()).toEqual([expect.closeTo(startOf('2027-05-03'), 2), expect.closeTo(NIGHT * 5, 2)]);
        expect(band()).toHaveTextContent(/^$/);
        expect(legend()).toContain('Not in yet');

        rerender(ui({ hold: 20 }));

        expect(over()).toEqual([expect.closeTo(startOf('2027-04-12'), 2), expect.closeTo(NIGHT * 20, 2)]);
        expect(band()).toHaveTextContent('Not in yet');

        unmount();
        draw({ nights: 2 });

        expect(over()).toEqual([expect.closeTo(LEFT + ((RIGHT - LEFT) / 7) * 2, 2), expect.closeTo(((RIGHT - LEFT) / 7) * 5, 2)]);
        expect(band()).toHaveTextContent('Not in yet');
    });

    it('has no band, nor its name in the legend, for a retired model, which waits on no night', () => {
        draw({ model: vixModelOf({ retired: '2027-05-07' }) });

        expect(band()).toBeNull();
        expect(legend()).toEqual(['trees-vix', 'Baseline', 'Higher is better.']);
        expect(slider()).toHaveAttribute('max', '81');
        expect(after()).toBeDisabled();
    });

    it('opens on the newest night with a result on the hold, tinted, with a dot on the model\'s line, and says how its call turned out', () => {
        const { rerender } = draw();
        const opensOn = (night, share, words) => {
            expect(line()).toBe(words);
            expect(slider()).toHaveAttribute('max', '86');
            expect(tint()).toEqual([expect.closeTo(startOf(night), 2), expect.closeTo(NIGHT, 2)]);
            expect(dots().map(centerOf)).toEqual([[expect.closeTo(middleOf(night), 2), expect.closeTo(down(share), 1)]]);
            expect(dots()[0]).toHaveAttribute('fill', chartColors('light').better);
            expect(rings()).toEqual([]);
        };

        expect(card().querySelector('.model-month-readout')).toHaveAttribute('aria-live', 'polite');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Fri, Apr 30');
        opensOn('2027-04-30', 49 / 81, 'Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.');

        rerender(ui({ hold: 20 }));

        expect(slider()).toHaveAttribute('aria-valuetext', 'Fri, Apr 9');
        opensOn('2027-04-09', 41 / 67, 'Night of Fri, Apr 9: down, and right. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.');

        rerender(ui({ name: FORMULA_VIX }));
        opensOn('2027-04-30', 6 / 9, 'Night of Fri, Apr 30: up, and right. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.');

        //
        // whose newest over 20 days is a night without a call
        //
        rerender(ui({ name: FORMULA_VIX, hold: 20 }));
        opensOn('2027-04-09', 5 / 7, 'Night of Fri, Apr 9: no call. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.');
    });

    it('steps a night at a time by its buttons, into the nights not in yet, and grays out each button at its end', async () => {
        draw();

        await userEvent.click(before());

        expect(line()).toBe('Night of Thu, Apr 29: up. The VIX closed exactly where it was, at 16.05, so this night doesn’t count.');
        expect(tint()[0]).toBeCloseTo(startOf('2027-04-29'));
        expect(dots().map(centerOf)[0][0]).toBeCloseTo(middleOf('2027-04-29'));

        await userEvent.click(after());
        await userEvent.click(after());

        expect(line()).toBe('Night of Mon, May 3: not in yet. Its 5 days end on Mon, May 10, and it’s scored that night.');
        expect(tint()[0]).toBeCloseTo(startOf('2027-05-03'));
        expect(dots()).toEqual([]);

        slideTo('2027-05-07');

        expect(line()).toBe('Night of Fri, May 7: not in yet. Its 5 days end on Fri, May 14, and it’s scored that night.');
        expect(after()).toBeDisabled();
        expect(before()).toBeEnabled();

        slideTo('2027-01-04');

        expect(line()).toBe('Night of Mon, Jan 4: down, and right. The VIX closed at 17.35 that day and at 16.20 on Mon, Jan 11.');
        expect(before()).toBeDisabled();
        expect(after()).toBeEnabled();
    });

    it('has no dot on a night before the formula\'s first call, and one on its line on a later night without a call', () => {
        draw({ name: FORMULA_VIX });
        slideTo('2027-01-26');

        expect(line()).toBe('Night of Tue, Jan 26: no call. The VIX closed at 16.99 that day and at 19.09 on Tue, Feb 2.');
        expect(dots()).toEqual([]);

        slideTo('2027-04-09');

        expect(line()).toBe('Night of Fri, Apr 9: no call. The VIX closed at 17.42 that day and at 16.80 on Fri, Apr 16.');
        expect(dots().map(centerOf)).toEqual([[expect.closeTo(middleOf('2027-04-09'), 2), expect.closeTo(down(5 / 7), 1)]]);
    });

    it('picks the night pointed at on a wide screen, over its line or under it, and keeps it as the pointer leaves the plot', () => {
        draw();
        pointAt(chart(), middleOf('2027-04-09'), 20);

        expect(line()).toMatch(/^Night of Fri, Apr 9: down, and right\. /);

        pointAt(chart(), middleOf('2027-04-23'), 230);

        expect(line()).toMatch(/^Night of Fri, Apr 23: up, and right\. /);

        pointAt(chart(), 10);
        tapAt(chart(), middleOf('2027-04-09'));

        expect(line()).toMatch(/^Night of Fri, Apr 23: up, and right\. /);
    });

    //
    // on a phone the plot starts at the chart's left edge, and its first night 42px
    // in, past the values
    //
    it('picks any night tapped on a phone, and none that a finger only passes over', () => {
        phoneScreen();
        draw();

        const narrow = (RIGHT - 42) / NIGHTS.length;

        pointAt(chart(), 200);

        expect(line()).toMatch(/^Night of Fri, Apr 30: /);

        NIGHTS.forEach((night, at) => {
            tapAt(chart(), 42 + narrow * (at + 0.5));

            expect(slider()).toHaveValue(String(at));
        });
    });

    it('names its values inside the chart on a phone, clear of its lines\' first point', () => {
        phoneScreen();
        draw();

        expect(textsOn('yAxis')).toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
        namesOn('yAxis').forEach((each) => {
            expect(Number(each.getAttribute('x'))).toBeLessThan(10);
            expect(each).toHaveAttribute('text-anchor', 'start');
        });
        lines().forEach((curve) => expect(pointsOn(curve)[0][0]).toBeGreaterThan(42));
    });

    it('keeps the night picked when the hold changes, with its numbers on the new one', () => {
        const { rerender } = draw();

        slideTo('2027-04-09');
        rerender(ui({ hold: 20 }));

        expect(line()).toBe('Night of Fri, Apr 9: down, and right. The VIX closed at 17.42 that day and at 16.20 on Fri, May 7.');

        slideTo('2027-04-30');

        expect(line()).toBe('Night of Fri, Apr 30: not in yet. Its 20 days end on Fri, May 28, and it’s scored that night.');

        rerender(ui());

        expect(line()).toBe('Night of Fri, Apr 30: down, and wrong. The VIX closed at 15.90 that day and at 16.20 on Fri, May 7.');
    });

    it('draws a line to its second night, with one dot, on the night picked', () => {
        draw({ nights: 2 });

        lines().forEach((curve) => expect(pointsOn(curve)).toHaveLength(2));
        expect(dots()).toHaveLength(1);
        expect(rings()).toEqual([]);
        expect(slider()).toHaveAttribute('max', '6');
        expect(line()).toBe('Night of Tue, Jan 5: up, and wrong. The VIX closed at 17.38 that day and at 16.25 on Tue, Jan 12.');
    });

    it('draws a lone first night as a dot, and the baseline\'s as a ring, whichever night is picked', async () => {
        const plot = (RIGHT - LEFT) / 6;
        const drawsBoth = () => {
            expect(dots().map(centerOf)).toEqual([[expect.closeTo(LEFT + plot / 2, 2), expect.closeTo(down(1), 2)]]);
            expect(rings().map(centerOf)).toEqual([[expect.closeTo(LEFT + plot / 2, 2), expect.closeTo(down(0), 2)]]);
        };

        draw({ nights: 2, rows: vixTrackOf({ nights: 2 }).slice(0, 1), today: '2027-01-12' });
        drawsBoth();

        expect(slider()).toHaveAttribute('max', '5');
        expect(line()).toBe('Night of Mon, Jan 4: down, and right. The VIX closed at 17.35 that day and at 16.20 on Mon, Jan 11.');

        await userEvent.click(after());

        expect(line()).toMatch(/^Night of Tue, Jan 5: not in yet\. /);
        drawsBoth();
    });

    it('rings a lone dot wide enough to show where the two shares are the same, as on the formula\'s first call, right as baseline was', () => {
        const toFirst = RECORDS[FORMULA_VIX].filter((row) => row.day <= '2027-01-27');

        draw({ name: FORMULA_VIX, rows: toFirst, today: '2027-02-04' });

        const [dot] = dots();
        const [ring] = rings();

        expect(dots()).toHaveLength(1);
        expect(rings()).toHaveLength(1);
        expect(centerOf(ring)).toEqual(centerOf(dot));
        expect(ring).toHaveAttribute('fill', 'none');
        expect(ring).toHaveAttribute('stroke', chartColors('light').baseline);
        expect(Number(ring.getAttribute('r')) - Number(ring.getAttribute('stroke-width')) / 2).toBeGreaterThan(Number(dot.getAttribute('r')));
        expect(line()).toBe('Night of Wed, Jan 27: up, and right. The VIX closed at 18.12 that day and at 21.25 on Wed, Feb 3.');
    });

    it('says when its first result comes in, in place of its chart, its picker and its numbers, until that day has gone by', () => {
        const five = 'Its first result comes in on Mon, Jan 11.';
        const twenty = 'Its first result comes in on Tue, Feb 2.';

        [
            [{ nights: 0 }, five],
            [{ nights: 0, today: '2027-01-11' }, five],
            [{ nights: 0, today: '2027-01-12' }, 'No nights scored yet.'],
            [{ nights: 0, hold: 20 }, twenty],
            [{ nights: 2, hold: 20 }, twenty],
            [{ nights: 12, hold: 20 }, twenty],
            [{ nights: 12, hold: 20, today: '2027-02-03' }, 'No nights scored yet.'],
            [{ name: FORMULA_VIX, nights: 0 }, five],
            [{ name: FORMULA_VIX, nights: 12, hold: 20 }, twenty],

            //
            // where only one of the listing and the record has the first result
            //
            [{ nights: 2, model: vixModelOf({ nights: 0 }) }, 'No nights scored yet.'],
            [{ nights: 2, rows: [] }, 'No nights scored yet.'],
        ].forEach(([props, message]) => {
            const { unmount } = draw(props);

            expect(card()).toHaveTextContent(`Track record${message}`);
            expect(card().querySelector('.model-track-none').textContent).toBe(message);
            expect(card().querySelector('.model-chart')).toBeNull();
            expect(screen.queryByRole('list')).toBeNull();
            expect(screen.queryByRole('slider')).toBeNull();
            expect(screen.queryByRole('button', { name: 'Show the numbers' })).toBeNull();

            unmount();
        });
    });

    it('says the formula has no call scored yet while nights are, and none of them had one that counts', () => {
        [
            { nights: 2 },
            { nights: 12 },

            //
            // where only one of the listing and the record has its first call's result
            //
            { rows: vixTrackOf({ name: FORMULA_VIX, nights: 12 }) },
            { nights: 12, rows: RECORDS[FORMULA_VIX] },
        ].forEach((props) => {
            const { unmount } = draw({ name: FORMULA_VIX, ...props });

            expect(card()).toHaveTextContent(/^Track recordNo call scored yet\.$/);
            expect(card().querySelector('.model-chart')).toBeNull();

            unmount();
        });
    });

    it('lists every scored night under its button, the newest first, on both holds whichever is picked', async () => {
        const { rerender } = draw();

        await showNumbers();

        const listed = numbers();

        expect(listed).toHaveLength(83);
        expect(listed.slice(0, 4)).toEqual([
            ['Night', 'VIX that day', 'Call, 5 days', 'VIX then, 5 days', 'Right, 5 days', 'Call, 20 days', 'VIX then, 20 days', 'Right, 20 days'],
            ['Fri, Apr 30', '15.90', 'Down', '16.20', 'No', '–', '–', '–'],
            ['Thu, Apr 29', '16.05', 'Up', '16.05', '–', '–', '–', '–'],
            ['Wed, Apr 28', '16.47', 'Up', '16.14', 'No', '–', '–', '–'],
        ]);
        expect(listed.find(([night]) => night === 'Fri, Apr 9')).toEqual(['Fri, Apr 9', '17.42', 'Down', '16.80', 'Yes', 'Down', '16.20', 'Yes']);
        expect(listed[82]).toEqual(['Mon, Jan 4', '17.35', 'Down', '16.20', 'Yes', 'Down', '19.09', 'No']);

        //
        // the newest 15 wait on their 20 days, and no night before them does
        //
        listed.slice(1, 16).forEach((cells) => expect(cells.slice(5)).toEqual(['–', '–', '–']));
        listed.slice(16).forEach((cells) => expect(cells).not.toContain('–'));

        rerender(ui({ hold: 20 }));

        expect(numbers()).toEqual(listed);
    });

    it('lists the formula\'s nights without a call as none, with where the VIX closed and whether nothing was right', async () => {
        draw({ name: FORMULA_VIX });

        await showNumbers();

        const [, ...listed] = numbers();

        expect(listed.slice(0, 4)).toEqual([
            ['Fri, Apr 30', '15.90', 'Up', '16.20', 'Yes', '–', '–', '–'],
            ['Thu, Apr 29', '16.05', 'None', '16.05', '–', '–', '–', '–'],
            ['Wed, Apr 28', '16.47', 'None', '16.14', '–', '–', '–', '–'],
            ['Tue, Apr 27', '16.51', 'Up', '16.21', 'No', '–', '–', '–'],
        ]);
        expect(listed.find(([night]) => night === 'Fri, Apr 9')).toEqual(['Fri, Apr 9', '17.42', 'None', '16.80', '–', 'None', '16.20', '–']);
        expect(listed.filter((cells) => cells[2] === 'Up')).toHaveLength(9);
        expect(listed.filter((cells) => cells[5] === 'Up')).toHaveLength(7);
    });

    it('has no stop in its picker, nor a point, for a night the model said nothing on', async () => {
        draw({ rows: without('2027-03-10') });

        expect(slider()).toHaveAttribute('max', '85');
        expect(pointsOn(lines()[1])).toHaveLength(81);

        fireEvent.change(slider(), { target: { value: String(NIGHTS.indexOf('2027-03-10')) } });

        expect(line()).toMatch(/^Night of Thu, Mar 11: /);

        await userEvent.click(before());

        expect(line()).toMatch(/^Night of Tue, Mar 9: /);
    });

    it('folds down to its title, stays folded when the page is opened again, and unfolds', async () => {
        const title = () => screen.getByRole('button', { name: 'Track record' });
        const { unmount } = draw();

        expect(title()).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(card()).toHaveTextContent(/^Track record$/);
        expect(card().querySelector('.model-chart')).toBeNull();
        expect(screen.queryByRole('slider')).toBeNull();
        expect(JSON.stringify(window.localStorage)).toMatch(/track/);

        unmount();
        draw({ hold: 20 });

        expect(card()).toHaveTextContent(/^Track record$/);

        await userEvent.click(title());

        expect(line()).toMatch(/^Night of Fri, Apr 9: /);
        expect(lines()).toHaveLength(2);
    });

    it('keeps its legend on a phone, as a tap opens no popup to name its lines', () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

        //
        // as strong as the rule that hides every chart's, and after it
        //
        expect(scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {')).toBeGreaterThan(-1);
        expect(scss.search(/\.model-page \.model-vix-track \.model-legend > li \{\s*display: inline-flex;/))
            .toBeGreaterThan(scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {'));
    });
});

describe('the Track record on the clock\'s day (#398)', () => {
    //
    // noon on Sat, May 8, 2027 in New York
    //
    holdClockOn(new Date(2027, 4, 8, 12));

    it('takes today from New York\'s clock where it is handed none', () => {
        render(<VixTrack rows={RECORDS[TREES_VIX]} model={vixModelOf()} hold={5} />);

        expect(document.querySelector('.model-not-in')).not.toBeNull();
        expect(screen.getByRole('slider', { name: 'Pick a night' })).toHaveAttribute('max', '86');
    });
});

describe('Before it started, the model\'s test on past years (#398)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    const CHECKS = Object.fromEntries(VIX_MODELS.map((name) => [name, vixSummaryOf({ name: name }).check]));
    const LEARNED = 'A test on past years, not its own calls. Each month was called by a version that had learned only from the months before it.';

    //
    // the card of the model `name`, on the 5-day hold and by daylight, where a test
    // doesn't say otherwise, and `onHold` to draw it again on another, as the page's
    // picker does
    //
    const draw = ({ name = TREES_VIX, theme = 'light', ...props } = {}) => {
        const card = (more = {}) => (
            <ThemeModeContext.Provider value={{ theme: theme }}>
                <VixPast check={CHECKS[name]} model={vixModelOf({ name: name })} hold={5} {...props} {...more} />
            </ThemeModeContext.Provider>
        );
        const view = render(card());

        return { ...view, onHold: (hold) => view.rerender(card({ hold: hold })) };
    };

    //
    // a model's test with its 5-day numbers changed
    //
    const changed = (numbers, name = TREES_VIX) => {
        const check = CHECKS[name];

        return { ...check, holds: { ...check.holds, '5d': { ...check.holds['5d'], ...numbers } } };
    };

    const card = () => screen.getByRole('region', { name: 'Before it started' });
    const totals = () => card().querySelector('.model-card-sub').textContent;
    const readout = () => card().querySelector('.model-month-readout').textContent;
    const note = () => card().querySelector('.model-chart-note').textContent;
    const yearButton = (year) => screen.getByRole('button', { name: String(year) });
    const chart = () => card().querySelector('.recharts-wrapper');
    const namesOn = (axis) => [...card().querySelectorAll(`.recharts-${axis} .recharts-cartesian-axis-tick-value`)];
    const textsOn = (axis) => namesOn(axis).map((each) => each.textContent);

    //
    // the middle of a year in the chart, 600px wide here, its 31 years from 56px, past
    // the values' gutter, to 588, and a phone's from 42; how far down a share is; and
    // the points of one of its two, `which`, 'model' or 'baseline', each [how far
    // across, how far down]
    //
    const middleOf = (year, from = 56) => from + ((588 - from) / 31) * (year - 1996 + 0.5);
    const down = (share) => {
        const [none, all] = ['0%', '100%'].map((text) => Number(namesOn('yAxis').find((each) => each.textContent === text).getAttribute('y')));

        return none + (all - none) * share;
    };
    const marks = (which) => [...card().querySelectorAll(`circle.model-past-${which}`)];
    const centersOf = (which) => marks(which).map((mark) => ['cx', 'cy'].map((side) => Number(mark.getAttribute(side))));

    //
    // the numbers' rows, the columns' names first, each as its cells
    //
    const numbers = async (hold = '5-day hold') => {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table', { name: `Before it started, ${hold}` })).getAllByRole('row')
            .map((row) => [...row.children].map((cell) => cell.textContent));
    };

    it('says how a model with a call every night went over all its years on each hold, then in the newest, and how the test was done', () => {
        const { onHold, unmount } = draw();

        expect(card()).toHaveClass('model-card', 'model-past', 'model-vix-past');
        expect(screen.getByRole('heading', { level: 5, name: 'Before it started' })).toBeInTheDocument();
        expect(totals()).toBe('1996 to 2026: right on 60.4% of 7,776 nights. Baseline: 58.2%. Ahead of it in 25 of 31 years, behind in 6.');
        expect(readout()).toBe('2026: right on 59.8% of 244 nights. Baseline: 61.1%.');
        expect(note()).toBe(LEARNED);

        onHold(20);

        expect(totals()).toBe('1996 to 2026: right on 61.2% of 7,761 nights. Baseline: 57.9%. Ahead of it in 22 of 31 years, behind in 9.');
        expect(readout()).toBe('2026: right on 56.3% of 229 nights. Baseline: 53.3%.');

        unmount();
        draw({ name: MLP_VIX });

        expect(totals()).toBe('1996 to 2026: right on 59.8% of 7,776 nights. Baseline: 58.2%. Ahead of it in 21 of 31 years, behind in 9.');
        expect(readout()).toBe('2026: right on 66.4% of 244 nights. Baseline: 61.1%.');
        expect(note()).toBe(LEARNED);
    });

    it('says the formula\'s over its calls, the baseline on the same nights, and that it is a test, with nothing on how it was done', () => {
        const { onHold } = draw({ name: FORMULA_VIX });

        expect(totals()).toBe('1996 to 2026: right on 68.6% of its 899 calls. Baseline on the same nights: 63.5%. Ahead of it in 11 of the 28 years with a call, behind in 6.');
        expect(readout()).toBe('2026: right on 64.3% of 28 calls. Baseline: 75.0%.');
        expect(note()).toBe('A test on past years, not its own calls.');

        onHold(20);

        expect(totals()).toBe('1996 to 2026: right on 73.8% of its 898 calls. Baseline on the same nights: 63.0%. Ahead of it in 12 of the 28 years with a call, behind in 2.');
        expect(readout()).toBe('2026: right on 60.7% of 28 calls. Baseline: 60.7%.');
        expect(note()).toBe('A test on past years, not its own calls.');
    });

    it('says a year without a call had none, and one call as one', async () => {
        draw({ name: FORMULA_VIX });

        await userEvent.click(yearButton(1997));

        expect(readout()).toBe('1997: no calls.');

        await userEvent.click(yearButton(2022));

        expect(readout()).toBe('2022: right on 100.0% of 1 call. Baseline: 100.0%.');

        await userEvent.click(yearButton(2021));

        expect(readout()).toBe('2021: right on 67.1% of 70 calls. Baseline: 67.1%.');
    });

    it('draws a dot and a ring for every year, each at its share', () => {
        const { onHold } = draw();

        [[5, '5d'], [20, '20d']].forEach(([hold, key]) => {
            onHold(hold);

            const { years } = CHECKS[TREES_VIX].holds[key];

            [['model', 'acc_up'], ['baseline', 'baseline_acc_up']].forEach(([which, share]) => {
                expect(marks(which)).toHaveLength(31);
                expect(centersOf(which)).toEqual(years.map((each) => [expect.closeTo(middleOf(each.year), 2), expect.closeTo(down(each[share]), 2)]));
            });
        });
    });

    it('draws neither for a year the formula had no call in, and a ring round the dot where the two shares are the same', () => {
        [false, true].forEach((phone) => {
            if (phone) {
                phoneScreen();
            }

            const { unmount } = draw({ name: FORMULA_VIX });
            const called = CHECKS[FORMULA_VIX].holds['5d'].years.filter((year) => year.nights).map((year) => year.year);
            const at = called.indexOf(2022);

            expect(called).toHaveLength(28);
            ['model', 'baseline'].forEach((which) => {
                expect(centersOf(which).map(([across]) => across)).toEqual(called.map((year) => expect.closeTo(middleOf(year, phone ? 42 : 56), 2)));
            });
            expect(centersOf('baseline')[at]).toEqual(centersOf('model')[at]);

            const dot = marks('model')[at];
            const ring = marks('baseline')[at];

            expect(ring).toHaveAttribute('fill', 'none');
            expect(Number(ring.getAttribute('r')) - Number(ring.getAttribute('stroke-width')) / 2).toBeGreaterThan(Number(dot.getAttribute('r')));

            //
            // a year is about 8px wide on a phone, so its marks are no wider
            //
            expect(Number(ring.getAttribute('r')) * 2 + Number(ring.getAttribute('stroke-width'))).toBeLessThan(phone ? 9.5 : 14);

            unmount();
        });
    });

    it('draws the model in its color and the baseline in its own, as its legend has them, in either theme', () => {
        ['light', 'dark'].forEach((theme) => {
            const { better, baseline } = chartColors(theme);
            const { unmount } = draw({ theme: theme });
            const legend = within(screen.getByRole('list', { name: 'Legend, past years' })).getAllByRole('listitem');

            expect(legend.map((item) => item.textContent)).toEqual(['trees-vix', 'Baseline', 'The share that were right each year.']);
            expect(legend.slice(0, 2).map((item) => item.querySelector('svg').innerHTML)).toEqual([better, baseline].map((color) => expect.stringContaining(color)));
            marks('model').forEach((mark) => expect(mark).toHaveAttribute('fill', better));
            marks('baseline').forEach((mark) => expect(mark).toHaveAttribute('stroke', baseline));

            unmount();
        });
    });

    it('names every fifth year, and its values from 0% to 100%, inside the plot on a phone', () => {
        const { unmount } = draw();
        const names = () => {
            expect(textsOn('xAxis')).toEqual(['2000', '2005', '2010', '2015', '2020', '2025']);
            expect(textsOn('yAxis')).toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
        };

        names();
        unmount();
        phoneScreen();
        draw();
        names();

        namesOn('yAxis').forEach((each) => expect(Number(each.getAttribute('x'))).toBeLessThan(10));
        expect(centersOf('model')[0][0]).toBeGreaterThan(42);
    });

    it('describes its chart in words, by the model\'s name and the hold', () => {
        const { onHold } = draw({ name: FORMULA_VIX });

        expect(within(card()).getByRole('img')).toHaveAccessibleName('The share of formula-vix’s 5-day calls that were right in a test on past years, by year, beside baseline’s. The numbers are in the table below.');

        onHold(20);

        expect(within(card()).getByRole('img')).toHaveAccessibleName('The share of formula-vix’s 20-day calls that were right in a test on past years, by year, beside baseline’s. The numbers are in the table below.');
    });

    it('tints the year picked, over its place in the chart, and its button alone is pressed', async () => {
        draw();

        const tinted = () => {
            const tint = card().querySelector('.model-past-picked path');

            return Number(tint.getAttribute('x')) + Number(tint.getAttribute('width')) / 2;
        };

        expect(tinted()).toBeCloseTo(middleOf(2026), 1);

        await userEvent.click(yearButton(2008));

        expect(tinted()).toBeCloseTo(middleOf(2008), 1);
        expect(within(screen.getByRole('group', { name: 'Past years' })).getAllByRole('button', { pressed: true })).toEqual([yearButton(2008)]);
    });

    it('picks the year pointed at on a wide screen, one without a call too, and keeps it as the pointer leaves the plot', () => {
        draw({ name: FORMULA_VIX });
        pointAt(chart(), middleOf(2008), 20);

        expect(readout()).toBe('2008: no calls.');

        pointAt(chart(), middleOf(2017), 150);

        expect(readout()).toBe('2017: right on 77.8% of 45 calls. Baseline: 55.6%.');

        pointAt(chart(), 20);

        expect(readout()).toMatch(/^2017: /);
    });

    it('picks any year tapped on a phone, over its points or on its name, and none a finger only passes over', async () => {
        phoneScreen();
        draw();
        pointAt(chart(), middleOf(2008, 42));

        expect(readout()).toMatch(/^2026: /);

        CHECKS[TREES_VIX].holds['5d'].years.forEach(({ year }) => {
            tapAt(chart(), middleOf(year, 42));

            expect(readout()).toMatch(new RegExp(`^${year}: `));
        });

        await userEvent.click(yearButton(2005));

        expect(readout()).toBe('2005: right on 52.2% of 249 nights. Baseline: 55.8%.');
    });

    it('picks a year from the keyboard, as one stop on the page\'s way through', async () => {
        draw();

        await userEvent.tab();
        await userEvent.tab();

        expect(yearButton(2026)).toHaveFocus();

        await userEvent.keyboard('{ArrowLeft}');

        expect(yearButton(2025)).toHaveFocus();
        expect(readout()).toBe('2025: right on 63.7% of 248 nights. Baseline: 63.3%.');

        await userEvent.keyboard('{Home}');

        expect(readout()).toBe('1996: right on 60.6% of 249 nights. Baseline: 63.1%.');

        await userEvent.keyboard('{End}');

        expect(readout()).toMatch(/^2026: /);
    });

    it('keeps the year picked when the hold changes, and says the newest of a hold without it', async () => {
        const { onHold } = draw();

        await userEvent.click(yearButton(1996));
        onHold(20);

        expect(readout()).toBe('1996: right on 65.5% of 249 nights. Baseline: 57.8%.');

        onHold(5);

        expect(readout()).toBe('1996: right on 60.6% of 249 nights. Baseline: 63.1%.');
    });

    it('says the newest year of a hold without the one picked', async () => {
        const { onHold } = draw({ check: changed({ years: CHECKS[TREES_VIX].holds['5d'].years.slice(1) }), hold: 20 });

        await userEvent.click(yearButton(1996));
        onHold(5);

        expect(readout()).toBe('2026: right on 59.8% of 244 nights. Baseline: 61.1%.');
    });

    it('lists every year\'s numbers under its button, the newest first, on either hold', async () => {
        const { onHold } = draw();
        const rows = await numbers();

        expect(rows).toHaveLength(32);
        expect(rows[0]).toEqual(['Year', 'Nights', 'Right', 'Baseline']);
        expect(rows[1]).toEqual(['2026', '244', '59.8%', '61.1%']);
        expect(rows[31]).toEqual(['1996', '249', '60.6%', '63.1%']);

        onHold(20);

        expect(within(screen.getByRole('table', { name: 'Before it started, 20-day hold' })).getAllByRole('row')[1]).toHaveTextContent('202622956.3%53.3%');
    });

    it('lists the formula\'s calls a year, and dashes for a year without one', async () => {
        draw({ name: FORMULA_VIX });

        const rows = await numbers();

        expect(rows.find(([year]) => year === '2022')).toEqual(['2022', '1', '100.0%', '100.0%']);
        expect(rows.filter(([, nights]) => nights === '0')).toEqual(['2010', '2008', '1997'].map((year) => [year, '0', '–', '–']));
    });

    it('says a dash for a number the test doesn\'t have, and nothing of the years where it doesn\'t count them', () => {
        const check = CHECKS[TREES_VIX];
        const held = check.holds['5d'];
        const none = { ...held, nights: null, acc_up: null, baseline_acc_up: null };

        expect(vixPastTotals(check, none, false)).toBe('1996 to 2026: right on – of –. Baseline: –. Ahead of it in 25 of 31 years, behind in 6.');
        expect(vixPastTotals(check, none, true)).toBe('1996 to 2026: right on – of its –. Baseline on the same nights: –. Ahead of it in 25 of the 31 years with a call, behind in 6.');
        ['years_ahead', 'years_behind'].forEach((count) => {
            expect(vixPastTotals(check, { ...held, [count]: null }, false)).toBe('1996 to 2026: right on 60.4% of 7,776 nights. Baseline: 58.2%.');
        });
        expect(vixPastTotals({ first: null, last: check.last }, { ...held, years: [] }, false)).toBe('right on 60.4% of 7,776 nights. Baseline: 58.2%.');
        expect(vixYearLine({ year: 2019, nights: null, acc_up: null, baseline_acc_up: null }, false)).toBe('2019: right on – of –. Baseline: –.');
        expect(vixYearLine({ year: 2019, nights: 0, acc_up: null, baseline_acc_up: null }, false)).toBe('2019: no nights.');
        expect(vixYearLine({ year: 2019, nights: 1, acc_up: 1, baseline_acc_up: 0 }, false)).toBe('2019: right on 100.0% of 1 night. Baseline: 0.0%.');
    });

    it('says one year as one', () => {
        const one = (few) => {
            const [year] = CHECKS[few ? FORMULA_VIX : TREES_VIX].holds['5d'].years.slice(-1);

            return vixPastTotals({ first: '2026-01-02', last: '2026-12-29' }, { ...year, years_ahead: 0, years_behind: 1, years: [year] }, few);
        };

        expect(one(false)).toBe('2026: right on 59.8% of 244 nights. Baseline: 61.1%. Ahead of it in 0 of 1 year, behind in 1.');
        expect(one(true)).toBe('2026: right on 64.3% of its 28 calls. Baseline on the same nights: 75.0%. Ahead of it in 0 of the 1 year with a call, behind in 1.');
    });

    it('keeps its words where the test has no years, with no chart, line or numbers', () => {
        draw({ check: changed({ years: [] }) });

        expect(totals()).toBe('1996 to 2026: right on 60.4% of 7,776 nights. Baseline: 58.2%.');
        expect(note()).toBe(LEARNED);
        expect(chart()).toBeNull();
        expect(card().querySelector('.model-month-readout')).toBeNull();
        expect(screen.queryByRole('list')).toBeNull();
        expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Before it started' })]);
    });

    it('is not drawn where there is no test, or none on the hold, and keeps the year picked for the hold that has one', async () => {
        const check = CHECKS[TREES_VIX];
        const { container, onHold } = draw({ check: { ...check, holds: { ...check.holds, '20d': null } } });

        await userEvent.click(yearButton(2005));
        onHold(20);

        expect(container).toBeEmptyDOMElement();

        onHold(5);

        expect(readout()).toMatch(/^2005: /);
        expect(draw({ check: null }).container).toBeEmptyDOMElement();
        expect(draw({ check: undefined }).container).toBeEmptyDOMElement();
    });

    it('folds down to its title, stays folded when the page is opened again, and unfolds', async () => {
        const title = () => screen.getByRole('button', { name: 'Before it started' });
        const { unmount } = draw();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(card()).toHaveTextContent(/^Before it started$/);
        expect(chart()).toBeNull();
        expect(JSON.stringify(window.localStorage)).toMatch(/past/);

        unmount();
        draw({ name: FORMULA_VIX, hold: 20 });

        expect(card()).toHaveTextContent(/^Before it started$/);

        await userEvent.click(title());

        expect(totals()).toMatch(/^1996 to 2026: right on 73\.8% /);
        expect(chart()).not.toBeNull();
    });

    //
    // jsdom lays nothing out, so the years' buttons are held over their names by the
    // stylesheet's numbers, set beside where recharts drew the axis
    //
    it('lays its buttons over the years\' names, as tall as their axis and as far in as a phone\'s first year', async () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');
        const laid = [...scss.matchAll(/\.model-past \.model-nights \{\s*([a-z]+): (\d+)px;\s*\}/g)].map(([, name, px]) => [name, Number(px)]);

        phoneScreen();
        draw();
        await userEvent.click(yearButton(1996));

        const foot = Number(card().querySelector('.recharts-xAxis line').getAttribute('y1'));
        const surface = Number(card().querySelector('.recharts-surface').getAttribute('height'));
        const first = Number(card().querySelector('.model-past-picked path').getAttribute('x'));

        expect(surface).toBe(PAST_HEIGHT + 30);
        expect(laid).toEqual([['height', surface - 4 - foot], ['left', first]]);
        expect(screen.getByRole('group', { name: 'Past years' })).toHaveStyle({ right: '12px' });
    });
});
