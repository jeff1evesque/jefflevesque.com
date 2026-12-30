/**
 * chip-charts.test.jsx: the charts on the Chip equipment moves model's own page
 * (#393): what the four stocks made after each night, each stock on the buy calls
 * and on every night, and the model's test on past years, each on its 3 and 5-day
 * holds, and from format 21 on its 20-day hold (#395), where a fourth has what a
 * call option on each stock made. Each is drawn from the model's reports as the
 * worker reads them -- see test-support/model-fixtures.js -- at 0, 2, 12 and 87
 * scored nights, and at 18 and 27, once the 20-day hold has its first results.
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
    CallOptions,
    ChipTrack,
    EachStock,
    PastYears,
    PastYearTick,
    chipLine,
    chipPoints,
    firstChipLine,
    gainAxis,
    namedNights,
    pastCopies,
    pastTotals,
    pastYearLine,
} from '../../../import/layout/model/chip-charts.jsx';
import { chartColors, listedHolds, nightsWaiting } from '../../../import/layout/model/scores.js';
import { themeColors } from '../../../import/general/colors.js';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { holdClockOn } from '../../../test-support/pinned-clock.js';
import {
    chipModelOf,
    chipSummaryOf,
    chipToday,
    chipTrackOf,
    phoneScreen,
    pointAt,
    tapAt,
    wideScreen,
} from '../../../test-support/model-fixtures.js';

//
// the model's record on the morning of Sat, May 8, 2027, with 87 nights scored,
// Mon, Dec 28, 2026 to Mon, May 3: each has a result over 3 days, and the newest
// two have none over 5 yet
//
const RECORD = chipTrackOf();
const MAY_8 = chipToday();

//
// the same nights as format 21 has them (#395), each with what the four made over
// 20 days too, and what one call option on each made: the oldest 70 have both, Dec
// 28 to Thu, Apr 8, and the newest 17 neither yet
//
const RECORD_21 = chipTrackOf({ format: 21 });

//
// the nights of its first year, and a record of the first `count` of them, longer
// than the fixtures', each with the numbers of one of theirs, from `rows`: the
// newest two have no result over 5 days yet, as in any record, nor the newest 17
// over 20 (#395)
//
const TRADING_NIGHTS = nightsWaiting('2026-12-25', '2028-01-01');
const recordOf = (count, rows = RECORD) => TRADING_NIGHTS.slice(0, count)
    .map((night, at) => ({ ...rows[at < count - 17 ? at % 70 : 87 + at - count], day: night }));

//
// the record without a night the model said nothing on, and with one that none of
// the four has a gain on, which keeps its row
//
const without = (night) => RECORD.filter((row) => row.day !== night);
const gainless = (night) => RECORD.map((row) => {
    const none = Object.fromEntries(Object.keys(row.baseline).map((key) => [key, null]));

    return row.day === night ? { ...row, score: none, baseline: none, stocks: 0, stocks_3d: 0, stocks_5d: 0 } : row;
});

describe('chipPoints, the nights on the Track record (#393)', () => {
    const nightsOf = (points) => points.map((point) => point.night);
    const waitingOf = (points) => nightsOf(points.filter((point) => point.waiting));

    it('lay out each night scored over 3 days, oldest first, then each not in yet, through the night before today', () => {
        const points = chipPoints(RECORD.slice().reverse(), 3, MAY_8);

        expect(points).toHaveLength(91);
        expect(points[0]).toEqual({ night: '2026-12-28', call: false, gain: -0.0069, waiting: false });
        expect(points.find((point) => point.night === '2027-04-19')).toEqual({ night: '2027-04-19', call: true, gain: 0.018, waiting: false });
        expect(points[86]).toEqual({ night: '2027-05-03', call: false, gain: -0.0033, waiting: false });
        expect(points[87]).toEqual({ night: '2027-05-04', call: null, gain: null, waiting: true });
        expect(waitingOf(points)).toEqual(['2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
    });

    it('have the newest two rows among the nights not in yet over 5 days, each with what it called', () => {
        const points = chipPoints(RECORD, 5, MAY_8);

        expect(points).toHaveLength(91);
        expect(points.slice(84, 88)).toEqual([
            { night: '2027-04-29', call: false, gain: -0.001525, waiting: false },
            { night: '2027-04-30', call: false, gain: null, waiting: true },
            { night: '2027-05-03', call: false, gain: null, waiting: true },
            { night: '2027-05-04', call: null, gain: null, waiting: true },
        ]);
        expect(waitingOf(points)).toEqual(['2027-04-30', '2027-05-03', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
    });

    it('are the newest 90 with a result on the hold where the record has more, and then those not in yet', () => {
        const rows = recordOf(95);
        const today = TRADING_NIGHTS[99];

        expect(nightsOf(chipPoints(rows, 3, today))).toEqual(TRADING_NIGHTS.slice(5, 99));
        expect(waitingOf(chipPoints(rows, 3, today))).toEqual(TRADING_NIGHTS.slice(95, 99));
        expect(nightsOf(chipPoints(rows, 5, today))).toEqual(TRADING_NIGHTS.slice(3, 99));
        expect(waitingOf(chipPoints(rows, 5, today))).toEqual(TRADING_NIGHTS.slice(93, 99));
    });

    it('have the newest 17 rows among the 21 nights not in yet over 20 days, each with what it called (#395)', () => {
        const points = chipPoints(RECORD_21, 20, MAY_8);

        expect(points).toHaveLength(91);
        expect(waitingOf(points)).toEqual(TRADING_NIGHTS.slice(70, 91));
        expect(points.slice(69, 71)).toEqual([
            { night: '2027-04-08', call: false, gain: 0.074625, waiting: false },
            { night: '2027-04-09', call: false, gain: null, waiting: true },
        ]);
        expect(points.find((point) => point.night === '2027-04-19')).toEqual({ night: '2027-04-19', call: true, gain: null, waiting: true });
        expect(points.slice(86, 88)).toEqual([
            { night: '2027-05-03', call: false, gain: null, waiting: true },
            { night: '2027-05-04', call: null, gain: null, waiting: true },
        ]);
    });

    it('are 96 at most with those not in yet, so 75 with a result over 20 days, and still 90 over 3 and 5 (#395)', () => {
        const rows = recordOf(95, RECORD_21);
        const today = TRADING_NIGHTS[99];
        const counted = (hold) => {
            const points = chipPoints(rows, hold, today);

            return [points.length, points.filter((point) => !point.waiting).length];
        };

        expect([3, 5, 20].map(counted)).toEqual([[94, 90], [96, 90], [96, 75]]);
        expect(nightsOf(chipPoints(rows, 20, today))).toEqual(TRADING_NIGHTS.slice(3, 99));
        expect(waitingOf(chipPoints(rows, 20, today))).toEqual(TRADING_NIGHTS.slice(78, 99));

        //
        // and no more than 90 where none are left to come in, as for a retired model
        //
        expect(nightsOf(chipPoints(recordOf(110, RECORD_21), 20, TRADING_NIGHTS[114], true))).toEqual(TRADING_NIGHTS.slice(3, 93));
    });

    it('are still 90 with a result over 3 and 5 days when the newest results are late, and only on 20 days make room for more not in yet (#395)', () => {
        const rows = recordOf(95, RECORD_21);
        const counted = (late) => [3, 5, 20].map((hold) => {
            const points = chipPoints(rows, hold, TRADING_NIGHTS[99 + late]);

            return [points.length, points.filter((point) => !point.waiting).length];
        });

        expect(counted(1)).toEqual([[95, 90], [97, 90], [96, 74]]);
        expect(counted(4)).toEqual([[98, 90], [100, 90], [96, 71]]);
    });

    it('keep the newest result however many nights after it aren\'t in yet (#395)', () => {
        const points = chipPoints(RECORD_21, 20, TRADING_NIGHTS[180]);

        expect(points.filter((point) => !point.waiting).map((point) => point.night)).toEqual(['2027-04-08']);
        expect(waitingOf(points)).toEqual(TRADING_NIGHTS.slice(70, 180));
    });

    it('leave out a night the model said nothing on, among the scored and among those not in yet', () => {
        const scored = nightsOf(chipPoints(without('2027-03-10'), 3, MAY_8));

        expect(scored).toHaveLength(90);
        expect(scored).not.toContain('2027-03-10');

        //
        // Apr 30 has no row and May 3 after it has one, so its night never comes in
        //
        expect(waitingOf(chipPoints(without('2027-04-30'), 5, MAY_8))).toEqual(['2027-05-03', '2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
    });

    it('have a night none of the four has a gain on, scored and with no gain', () => {
        const points = chipPoints(gainless('2027-05-03'), 3, MAY_8);

        expect(points).toHaveLength(91);
        expect(points[86]).toEqual({ night: '2027-05-03', call: false, gain: null, waiting: false });
        expect(waitingOf(points)).toEqual(['2027-05-04', '2027-05-05', '2027-05-06', '2027-05-07']);
    });

    it('have none not in yet for a retired model, and are none at all before the hold\'s first result', () => {
        expect(nightsOf(chipPoints(RECORD, 3, MAY_8, true))).toEqual(RECORD.map((row) => row.day));
        expect(chipPoints(RECORD, 5, MAY_8, true)).toHaveLength(85);
        expect(chipPoints([], 3, MAY_8)).toEqual([]);
        expect(chipPoints(chipTrackOf({ nights: 2 }), 5, chipToday(2))).toEqual([]);
    });
});

describe('chipLine, what the Track record says of the night picked (#393)', () => {
    const lineOn = (night, hold, rows = RECORD) => chipLine(chipPoints(rows, hold, MAY_8).find((point) => point.night === night), hold, MAY_8);

    it('says whether it was a buy call and what the four made over 3 days, or lost', () => {
        expect(lineOn('2027-04-19', 3)).toBe('Night of Mon, Apr 19: a buy call. The four made +1.8% over 3 days.');
        expect(lineOn('2027-04-29', 3)).toBe('Night of Thu, Apr 29: no buy call. The four lost 1.2% over 3 days.');
        expect(lineOn('2027-03-09', 3)).toBe('Night of Tue, Mar 9: a buy call. The four lost 0.9% over 3 days.');
        expect(lineOn('2027-04-28', 3)).toBe('Night of Wed, Apr 28: no buy call. The four made +2.1% over 3 days.');
    });

    it('says the same of 5 days, with what the four made over them', () => {
        expect(lineOn('2027-04-19', 5)).toBe('Night of Mon, Apr 19: a buy call. The four made +4.6% over 5 days.');
        expect(lineOn('2027-04-29', 5)).toBe('Night of Thu, Apr 29: no buy call. The four lost 0.2% over 5 days.');
        expect(lineOn('2027-03-09', 5)).toBe('Night of Tue, Mar 9: a buy call. The four lost 4.5% over 5 days.');
        expect(lineOn('2027-04-21', 5)).toBe('Night of Wed, Apr 21: a buy call. The four made +3.4% over 5 days.');
    });

    it('says the same of 20 days, and of the newest nights the day those end, whether they have a row or not (#395)', () => {
        const lineOver20 = (night) => lineOn(night, 20, RECORD_21);

        expect(lineOver20('2027-03-31')).toBe('Night of Wed, Mar 31: a buy call. The four made +11.3% over 20 days.');
        expect(lineOver20('2027-03-09')).toBe('Night of Tue, Mar 9: a buy call. The four lost 8.2% over 20 days.');
        expect(lineOver20('2027-04-08')).toBe('Night of Thu, Apr 8: no buy call. The four made +7.5% over 20 days.');
        expect(lineOver20('2027-04-19')).toBe('Night of Mon, Apr 19: a buy call. Its 20 days end on Tue, May 18, and it’s scored that night.');
        expect(lineOver20('2027-05-07')).toBe('Night of Fri, May 7: not in yet. Its 20 days end on Tue, Jun 8, and it’s scored that night.');
    });

    it('says when a night with no row yet is scored, on the day its days end', () => {
        expect(lineOn('2027-05-07', 3)).toBe('Night of Fri, May 7: not in yet. Its 3 days end on Thu, May 13, and it’s scored that night.');
        expect(lineOn('2027-05-07', 5)).toBe('Night of Fri, May 7: not in yet. Its 5 days end on Mon, May 17, and it’s scored that night.');
    });

    it('keeps what a night called where it has a row and no 5-day result yet', () => {
        const called = RECORD.map((row) => (row.day === '2027-04-30' ? { ...row, call: 'buy' } : row));

        expect(lineOn('2027-04-30', 5)).toBe('Night of Fri, Apr 30: no buy call. Its 5 days end on Mon, May 10, and it’s scored that night.');
        expect(lineOn('2027-04-30', 5, called)).toBe('Night of Fri, Apr 30: a buy call. Its 5 days end on Mon, May 10, and it’s scored that night.');
    });

    it('says a night\'s days ended once their last day has gone by with no result, and promises none', () => {
        const [skipped] = chipPoints(without('2027-05-03'), 3, MAY_8).filter((point) => point.waiting);
        const [late] = chipPoints(RECORD, 5, MAY_8).filter((point) => point.waiting);

        expect(chipLine(skipped, 3, '2027-05-07')).toBe('Night of Mon, May 3: not in yet. Its 3 days end on Fri, May 7, and it’s scored that night.');
        expect(chipLine(skipped, 3, MAY_8)).toBe('Night of Mon, May 3: not in yet. Its 3 days ended on Fri, May 7.');
        expect(chipLine(late, 5, '2027-05-10')).toBe('Night of Fri, Apr 30: no buy call. Its 5 days end on Mon, May 10, and it’s scored that night.');
        expect(chipLine(late, 5, '2027-05-11')).toBe('Night of Fri, Apr 30: no buy call. Its 5 days ended on Mon, May 10.');
    });

    it('goes by what a gain prints as, so one that prints as nothing was made, with no sign', () => {
        const made = (gain) => chipLine({ night: '2027-04-19', call: true, gain: gain, waiting: false }, 3);

        [0.0004, 0, -0.0004].forEach((gain) => {
            expect(made(gain)).toBe('Night of Mon, Apr 19: a buy call. The four made 0.0% over 3 days.');
        });
        expect(made(-0.0006)).toBe('Night of Mon, Apr 19: a buy call. The four lost 0.1% over 3 days.');
        expect(made(0.123)).toBe('Night of Mon, Apr 19: a buy call. The four made +12.3% over 3 days.');
    });

    it('ends after the call on a night none of the four has a gain on', () => {
        expect(lineOn('2027-04-19', 3, gainless('2027-04-19'))).toBe('Night of Mon, Apr 19: a buy call.');
        expect(lineOn('2027-04-29', 5, gainless('2027-04-29'))).toBe('Night of Thu, Apr 29: no buy call.');
    });
});

describe('firstChipLine, what the Track record says before its first result (#393)', () => {
    const before = chipModelOf({ nights: 0 });

    it('says the day that comes in on each hold, until the day has gone by', () => {
        const three = 'Its first result comes in on Mon, Jan 4, once the first night’s 3 trading days are over.';
        const five = 'Its first result comes in on Wed, Jan 6, once the first night’s 5 trading days are over.';
        const twenty = 'Its first result comes in on Thu, Jan 28, once the first night’s 20 trading days are over.';

        expect(firstChipLine(before, 3, chipToday(0))).toBe(three);
        expect(firstChipLine(before, 3, '2027-01-04')).toBe(three);
        expect(firstChipLine(before, 3, '2027-01-05')).toBe('No nights scored yet.');
        expect(firstChipLine(before, 5, chipToday(0))).toBe(five);
        expect(firstChipLine(before, 5, '2027-01-06')).toBe(five);
        expect(firstChipLine(before, 5, '2027-01-07')).toBe('No nights scored yet.');
        expect(firstChipLine(before, 20, chipToday(0))).toBe(twenty);
        expect(firstChipLine(before, 20, '2027-01-28')).toBe(twenty);
        expect(firstChipLine(before, 20, '2027-01-29')).toBe('No nights scored yet.');
    });

    it('says only that no night is scored where the model has no first night', () => {
        expect(firstChipLine({ ...before, started: null, live: null }, 3, chipToday(0))).toBe('No nights scored yet.');
    });
});

describe('gainAxis, the values the Track record\'s bars stand on (#393)', () => {
    it('names zero and each round step either way of it, from a little under the biggest loss to a little over the biggest gain', () => {
        const { domain, ticks, places } = gainAxis([0.012, 0.073875, -0.05625, -0.0033]);

        expect(ticks).toEqual([-0.05, 0, 0.05]);
        expect(places).toBe(0);
        expect(domain[0]).toBeLessThan(-0.05625);
        expect(domain[0]).toBeGreaterThan(-0.07);
        expect(domain[1]).toBeGreaterThan(0.073875);
        expect(domain[1]).toBeLessThan(0.09);
    });

    it('starts at zero where there is no loss, and keeps a little room over it where there is no gain', () => {
        const gains = gainAxis([0.012, 0.03]);
        const losses = gainAxis([-0.012, -0.03]);

        expect(gains.domain[0]).toBe(0);
        expect(gains.ticks).toEqual([0, 0.01, 0.02, 0.03]);
        expect(losses.domain[1]).toBeGreaterThan(0);
        expect(losses.domain[1]).toBeLessThan(0.01);
        expect(losses.ticks).toEqual([-0.03, -0.02, -0.01, 0]);
    });

    it('covers 1% at least, named to a tenth of one, so a first small gain doesn\'t stand as tall as a big one', () => {
        [[0.002], [0]].forEach((gains) => {
            const { domain, ticks, places } = gainAxis(gains);

            expect(domain[1]).toBeCloseTo(0.0108);
            expect(ticks).toEqual([0, 0.002, 0.004, 0.006, 0.008, 0.01]);
            expect(places).toBe(1);
        });
    });
});

describe('namedNights, the months named under the Track record (#393)', () => {
    //
    // 94 nights, as many as a long record's chart has over 3 days, the first `left`
    // of them January's last and the rest from Mon, Feb 1 on
    //
    const FEBRUARY = TRADING_NIGHTS.indexOf('2027-02-01');
    const oldest = (left, phone) => namedNights(TRADING_NIGHTS.slice(FEBRUARY - left, FEBRUARY - left + 94), phone)[0];

    it('are each month\'s first night on it, the few nights of its first weeks all with room for a name', () => {
        const nights = chipPoints(chipTrackOf({ nights: 12 }), 3, chipToday(12)).map((point) => point.night);

        [true, false].forEach((phone) => {
            expect(namedNights(nights, phone)).toEqual(['2026-12-28', '2027-01-04']);
            expect(namedNights(nights.slice(0, 2), phone)).toEqual(['2026-12-28']);
            expect(namedNights([], phone)).toEqual([]);
        });
    });

    it('start from the second month once the first has too few nights left for its name, fewer on a wide screen than on a phone', () => {
        expect(oldest(14, true)).toBe(TRADING_NIGHTS[FEBRUARY - 14]);
        expect(oldest(13, true)).toBe('2027-02-01');
        expect(oldest(6, false)).toBe(TRADING_NIGHTS[FEBRUARY - 6]);
        expect(oldest(5, false)).toBe('2027-02-01');
    });
});

describe('the Track record, a bar for each night (#393)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // the card with `nights` scored, as its record and its listing have them that
    // morning, on the 3-day hold and by daylight, where a test doesn't say
    // otherwise, with the holds that listing gives the model: 3 and 5 days in
    // `format` 20, and 20 days after them in 21 (#395)
    //
    const ui = ({ nights = 87, format = 20, theme = 'light', ...props } = {}) => {
        const model = chipModelOf({ nights: nights, format: format });

        return (
            <ThemeModeContext.Provider value={{ theme: theme }}>
                <ChipTrack
                    rows={chipTrackOf({ nights: nights, format: format })}
                    model={model}
                    hold={3}
                    holds={listedHolds(model)}
                    today={chipToday(nights)}
                    {...props}
                />
            </ThemeModeContext.Provider>
        );
    };
    const draw = (props) => render(ui(props));

    const card = () => screen.getByRole('region', { name: 'Track record' });
    const line = () => card().querySelector('.model-month-readout').textContent;
    const keyed = () => within(screen.getByRole('list', { name: 'Legend, track record' })).getAllByRole('listitem');
    const legend = () => keyed().map((item) => item.textContent);
    const slider = () => screen.getByRole('slider', { name: 'Pick a night' });
    const before = () => screen.getByRole('button', { name: '‹ Night before' });
    const after = () => screen.getByRole('button', { name: 'Night after ›' });
    const chart = () => card().querySelector('.recharts-wrapper');
    const namesOn = (axis) => [...card().querySelectorAll(`.recharts-${axis} .recharts-cartesian-axis-tick-value`)].map((name) => name.textContent);
    const showNumbers = () => userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));
    const numbers = () => within(screen.getByRole('table', { name: 'Track record' })).getAllByRole('row')
        .map((row) => [...row.children].map((cell) => cell.textContent));

    //
    // the plot, in px: from the 56px of the values' axis to 12px short of the chart's
    // 600px. With 87 nights scored it has 91 across it on every hold
    //
    const LEFT = 56;
    const RIGHT = 588;
    const NIGHTS = chipPoints(RECORD, 3, MAY_8).map((point) => point.night);
    const NIGHT = (RIGHT - LEFT) / NIGHTS.length;
    const startOf = (night) => LEFT + NIGHT * NIGHTS.indexOf(night);
    const middleOf = (night) => startOf(night) + NIGHT / 2;
    const slideTo = (night) => fireEvent.change(slider(), { target: { value: String(NIGHTS.indexOf(night)) } });

    //
    // what is drawn, in px: each bar, in the order of the nights, with how far it
    // goes up from the zero line it stands on, or down from it, below 0; the zero
    // line; the band over the nights not in yet; and the night picked's tint
    //
    const sized = (shape) => ['x', 'y', 'width', 'height'].map((name) => Number(shape.getAttribute(name)));
    const bars = () => [...card().querySelectorAll('.recharts-bar-rectangle path')].map((bar) => {
        const [x, y, width, height] = sized(bar);

        return { x: x, width: width, up: height, foot: y + height, color: bar.getAttribute('fill') };
    });
    const zero = () => Number(card().querySelector('.recharts-reference-line line').getAttribute('y1'));
    const band = () => card().querySelector('.model-not-in');
    const tint = () => card().querySelector('.model-track-picked path');

    it('says under its title what the four made on the hold picked, and that a night can be picked', () => {
        const { rerender } = draw();
        const sub = () => card().querySelector('.model-card-sub').textContent;

        expect(card()).toHaveClass('model-card', 'model-track', 'model-chip-track');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(sub()).toBe('What the four made over 3 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.');

        rerender(ui({ hold: 5 }));

        expect(sub()).toBe('What the four made over 5 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.');

        rerender(ui({ format: 21, hold: 20 }));

        expect(sub()).toBe('What the four made over 20 days, bought the morning after each night, with a buy call or without one. Pick a night to see its numbers.');
    });

    it('draws a bar for every night with a result, up for a gain and down for a loss, each as tall as its gain', () => {
        const { rerender } = draw();

        [[3, 20, 87], [5, 20, 85], [20, 21, 70]].forEach(([hold, format, count]) => {
            rerender(ui({ hold: hold, format: format }));

            const scored = chipPoints(chipTrackOf({ format: format }), hold, MAY_8).filter((point) => !point.waiting);
            const names = [...card().querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')];
            const heightOf = (name) => Number(names.find((each) => each.textContent === name).getAttribute('y'));
            const percent = (heightOf('0%') - heightOf('+5%')) / 5;

            expect(bars()).toHaveLength(count);
            bars().forEach((bar, at) => {
                const { night, gain } = scored[at];

                expect(bar.x).toBeGreaterThan(startOf(night) - 0.01);
                expect(bar.x + bar.width).toBeLessThan(startOf(night) + NIGHT + 0.01);
                expect(bar.foot).toBeCloseTo(zero());

                //
                // and never under 2px, so a gain of almost nothing shows
                //
                expect(bar.up).toBeCloseTo(Math.sign(gain) * Math.max(Math.abs(gain) * 100 * percent, 2));
            });
        });
    });

    it('draws the nights with a buy call in the model\'s color and the rest in gray, as its legend has them, in either theme', () => {
        ['light', 'dark'].forEach((theme) => {
            const { unmount } = draw({ theme: theme });
            const blue = chartColors(theme).better;
            const gray = themeColors(theme)['gray-5'];

            expect(bars().map((bar) => bar.color)).toEqual(RECORD.map((row) => (row.call === 'buy' ? blue : gray)));
            expect(bars().filter((bar) => bar.color === blue)).toHaveLength(18);
            expect(legend()).toEqual(['Buy call', 'No buy call', 'Not in yet']);
            expect(keyed().map((item) => item.querySelector('rect').getAttribute('fill'))).toEqual([blue, gray, chartColors(theme).muted]);

            unmount();
        });
    });

    it('has no buy call in its legend until one has a result on the hold, nor a bar in its color', () => {
        [{ nights: 2 }, { nights: 12 }, { nights: 12, hold: 5 }, { nights: 27, format: 21, hold: 20 }].forEach((stage) => {
            const { unmount } = draw(stage);

            expect(legend()).toEqual(['No buy call', 'Not in yet']);
            expect(new Set(bars().map((bar) => bar.color))).toEqual(new Set([themeColors('light')['gray-5']]));

            unmount();
        });
    });

    it('lays a light band over the nights not in yet, the 4 after the newest scored over 3 days, the 6 over 5 and the 21 over 20', () => {
        const { rerender } = draw();
        const over = () => sized(band().querySelector('rect'));

        expect(over()[0]).toBeCloseTo(startOf('2027-05-04'));
        expect(over()[2]).toBeCloseTo(NIGHT * 4);

        rerender(ui({ hold: 5 }));

        expect(over()[0]).toBeCloseTo(startOf('2027-04-30'));
        expect(over()[2]).toBeCloseTo(NIGHT * 6);
        expect(legend()).toContain('Not in yet');

        rerender(ui({ format: 21, hold: 20 }));

        expect(over()[0]).toBeCloseTo(startOf('2027-04-09'));
        expect(over()[2]).toBeCloseTo(NIGHT * 21);
        expect(legend()).toEqual(['Buy call', 'No buy call', 'Not in yet']);
    });

    it('writes the band\'s name on it in its first weeks, and leaves it to the legend where a few nights have no room for it', () => {
        const { unmount } = draw({ nights: 2 });

        expect(band()).toHaveTextContent('Not in yet');

        unmount();

        const { rerender } = draw();

        expect(band()).toHaveTextContent(/^$/);
        expect(legend()).toContain('Not in yet');

        //
        // the 21 not in yet over 20 days have room for it (#395)
        //
        rerender(ui({ format: 21, hold: 20 }));

        expect(band()).toHaveTextContent('Not in yet');
    });

    it('has no band, nor its name in the legend, for a retired model, which waits on no night', () => {
        draw({ model: chipModelOf({ retired: '2027-05-07' }) });

        expect(band()).toBeNull();
        expect(legend()).toEqual(['Buy call', 'No buy call']);
        expect(slider()).toHaveAttribute('max', '86');
        expect(after()).toBeDisabled();
    });

    it('names its values either way of zero, each month under its nights, and what the nights are', () => {
        const { unmount, rerender } = draw();

        expect(namesOn('yAxis')).toEqual(['−5%', '0%', '+5%']);
        expect(namesOn('xAxis')).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May']);
        expect(card().querySelector('.model-axis-caption')).toHaveTextContent('Night the call was made');

        rerender(ui({ format: 21, hold: 20 }));

        expect(namesOn('yAxis')).toEqual(['−10%', '−5%', '0%', '+5%', '+10%']);
        expect(namesOn('xAxis')).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May']);

        unmount();
        draw({ nights: 2 });

        expect(namesOn('yAxis')).toEqual(['−0.5%', '0.0%', '+0.5%', '+1.0%']);
        expect(namesOn('xAxis')).toEqual(['Dec', 'Jan']);
    });

    it('describes its chart in words, with how many nights had a buy call', () => {
        const { rerender } = draw();
        const described = () => card().querySelector('.model-chart').getAttribute('aria-label');

        expect(card().querySelector('.model-chart')).toHaveAttribute('role', 'img');
        expect(described()).toBe('What the four made over 3 days, bought the morning after each night, as a bar up or down from zero: 18 nights with a buy call and 69 without one. The numbers are in the table below.');

        rerender(ui({ hold: 5 }));

        expect(described()).toBe('What the four made over 5 days, bought the morning after each night, as a bar up or down from zero: 18 nights with a buy call and 67 without one. The numbers are in the table below.');

        rerender(ui({ format: 21, hold: 20 }));

        expect(described()).toBe('What the four made over 20 days, bought the morning after each night, as a bar up or down from zero: 14 nights with a buy call and 56 without one. The numbers are in the table below.');
    });

    it('opens on the newest night with a result on the hold, tinted, and says what it called and what the four made', () => {
        const { rerender } = draw();

        expect(line()).toBe('Night of Mon, May 3: no buy call. The four lost 0.3% over 3 days.');
        expect(card().querySelector('.model-month-readout')).toHaveAttribute('aria-live', 'polite');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Mon, May 3');
        expect(sized(tint())[0]).toBeCloseTo(startOf('2027-05-03'));
        expect(sized(tint())[2]).toBeCloseTo(NIGHT);
        expect(tint()).toHaveAttribute('fill', chartColors('light').better);

        rerender(ui({ hold: 5 }));

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 0.2% over 5 days.');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Thu, Apr 29');
        expect(sized(tint())[0]).toBeCloseTo(startOf('2027-04-29'));

        rerender(ui({ format: 21, hold: 20 }));

        expect(line()).toBe('Night of Thu, Apr 8: no buy call. The four made +7.5% over 20 days.');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Thu, Apr 8');
        expect(sized(tint())[0]).toBeCloseTo(startOf('2027-04-08'));
    });

    it('tints the night picked more strongly once its nights are thin strips', () => {
        const strength = (nights) => {
            const { unmount } = draw({ nights: nights });
            const opacity = Number(tint().getAttribute('fill-opacity'));

            unmount();

            return opacity;
        };

        expect(strength(12)).toBe(strength(2));
        expect(strength(87)).toBeGreaterThan(strength(12));
    });

    it('steps a night at a time by its buttons, into the nights not in yet, and grays out each button at its end', async () => {
        draw();

        await userEvent.click(before());
        await userEvent.click(before());

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 1.2% over 3 days.');
        expect(sized(tint())[0]).toBeCloseTo(startOf('2027-04-29'));

        await userEvent.click(after());
        await userEvent.click(after());
        await userEvent.click(after());

        expect(line()).toBe('Night of Tue, May 4: not in yet. Its 3 days end on Mon, May 10, and it’s scored that night.');

        slideTo('2027-05-07');

        expect(after()).toBeDisabled();
        expect(before()).toBeEnabled();

        slideTo('2026-12-28');

        expect(line()).toBe('Night of Mon, Dec 28: no buy call. The four lost 0.7% over 3 days.');
        expect(before()).toBeDisabled();
        expect(after()).toBeEnabled();
    });

    it('slides to any of its nights, scored or not in yet', () => {
        draw();

        expect(slider()).toHaveAttribute('max', '90');

        slideTo('2027-04-19');

        expect(line()).toBe('Night of Mon, Apr 19: a buy call. The four made +1.8% over 3 days.');
        expect(sized(tint())[0]).toBeCloseTo(startOf('2027-04-19'));

        slideTo('2027-05-07');

        expect(line()).toBe('Night of Fri, May 7: not in yet. Its 3 days end on Thu, May 13, and it’s scored that night.');
    });

    it('picks the night pointed at on a wide screen, over its bar or under it, and keeps it as the pointer leaves the plot', () => {
        draw();

        pointAt(chart(), middleOf('2027-04-19'), 20);

        expect(line()).toBe('Night of Mon, Apr 19: a buy call. The four made +1.8% over 3 days.');

        pointAt(chart(), middleOf('2027-04-29'), 240);

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 1.2% over 3 days.');

        pointAt(chart(), 10);

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 1.2% over 3 days.');

        tapAt(chart(), middleOf('2027-04-19'));

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 1.2% over 3 days.');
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

        expect(line()).toBe('Night of Mon, May 3: no buy call. The four lost 0.3% over 3 days.');

        NIGHTS.forEach((night, at) => {
            tapAt(chart(), 42 + narrow * (at + 0.5));

            expect(slider()).toHaveValue(String(at));
        });

        tapAt(chart(), 42 + narrow * (NIGHTS.indexOf('2027-04-19') + 0.5));

        expect(line()).toBe('Night of Mon, Apr 19: a buy call. The four made +1.8% over 3 days.');
    });

    it('picks any of the 96 nights tapped on a phone on 20 days, in yet or not (#395)', () => {
        phoneScreen();
        draw({ format: 21, rows: recordOf(95, RECORD_21), today: TRADING_NIGHTS[99], hold: 20 });

        const narrow = (RIGHT - 42) / 96;

        [0, 1, 74, 75, 95].forEach((at) => {
            tapAt(chart(), 42 + narrow * (at + 0.5));

            expect(slider()).toHaveValue(String(at));
        });
    });

    it('names its values inside the chart on a phone, clear of its first bar and over the zero line', () => {
        phoneScreen();
        draw();

        const names = [...card().querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')];

        expect(namesOn('yAxis')).toEqual(['−5%', '0%', '+5%']);
        names.forEach((name) => {
            expect(Number(name.getAttribute('x'))).toBeLessThan(10);
            expect(name).toHaveAttribute('text-anchor', 'start');
        });
        expect(bars()[0].x).toBeGreaterThanOrEqual(42);

        //
        // drawn after the zero line, so the line doesn't run through '0%'
        //
        expect(card().querySelector('.recharts-reference-line').compareDocumentPosition(names[1])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('keeps the night picked when the hold changes, with its numbers on the new one', () => {
        const { rerender } = draw();

        slideTo('2027-04-19');
        rerender(ui({ hold: 5 }));

        expect(line()).toBe('Night of Mon, Apr 19: a buy call. The four made +4.6% over 5 days.');

        slideTo('2027-05-07');
        rerender(ui({ hold: 3 }));

        expect(line()).toBe('Night of Fri, May 7: not in yet. Its 3 days end on Thu, May 13, and it’s scored that night.');

        slideTo('2027-04-30');
        rerender(ui({ hold: 5 }));

        expect(line()).toBe('Night of Fri, Apr 30: no buy call. Its 5 days end on Mon, May 10, and it’s scored that night.');

        rerender(ui({ format: 21, hold: 20 }));

        expect(line()).toBe('Night of Fri, Apr 30: no buy call. Its 20 days end on Tue, Jun 1, and it’s scored that night.');

        slideTo('2027-03-09');

        expect(line()).toBe('Night of Tue, Mar 9: a buy call. The four lost 8.2% over 20 days.');

        rerender(ui({ format: 21 }));

        expect(line()).toBe('Night of Tue, Mar 9: a buy call. The four lost 0.9% over 3 days.');
    });

    it('draws the newest 90 of a longer record, and lists every night of it', async () => {
        const long = { rows: recordOf(95), today: TRADING_NIGHTS[99] };
        const { rerender } = draw(long);

        expect(bars()).toHaveLength(90);
        expect(slider()).toHaveAttribute('max', '93');

        await showNumbers();

        expect(numbers()).toHaveLength(96);
        expect(numbers()[95][0]).toBe('Mon, Dec 28');

        rerender(ui({ ...long, hold: 5 }));

        expect(bars()).toHaveLength(90);
        expect(slider()).toHaveAttribute('max', '95');
        expect(numbers()).toHaveLength(96);
    });

    it('draws the newest 75 of a longer record on 20 days, 96 with those not in yet, and still 90 on 3 and 5 (#395)', async () => {
        const long = { format: 21, rows: recordOf(95, RECORD_21), today: TRADING_NIGHTS[99] };
        const { rerender } = draw({ ...long, hold: 20 });

        expect(bars()).toHaveLength(75);
        expect(slider()).toHaveAttribute('max', '95');
        expect(line()).toBe('Night of Tue, Apr 20: no buy call. The four made +6.6% over 20 days.');

        fireEvent.change(slider(), { target: { value: '0' } });

        expect(line()).toBe('Night of Thu, Dec 31: no buy call. The four made +6.7% over 20 days.');

        await showNumbers();

        expect(numbers()).toHaveLength(96);

        [[3, '93'], [5, '95']].forEach(([hold, last]) => {
            rerender(ui({ ...long, hold: hold }));

            expect(bars()).toHaveLength(90);
            expect(slider()).toHaveAttribute('max', last);
        });
    });

    //
    // over 5 days the newest 90 with a result go back two nights further than over 3
    //
    it('goes to the newest result where the other hold\'s chart doesn\'t have the night picked, and back to that night with its hold', () => {
        const long = { rows: recordOf(95), today: TRADING_NIGHTS[99] };
        const { rerender } = draw({ ...long, hold: 5 });

        fireEvent.change(slider(), { target: { value: '0' } });

        expect(line()).toMatch(/^Night of Thu, Dec 31: no buy call\. The four made \+3\.0% over 5 days\.$/);

        rerender(ui(long));

        expect(slider()).toHaveValue('89');
        expect(line()).toMatch(/ over 3 days\.$/);

        rerender(ui({ ...long, hold: 5 }));

        expect(line()).toMatch(/^Night of Thu, Dec 31: /);
    });

    it('lists every scored night under its button, the newest first, with both of a format 20 listing\'s holds whichever is picked', async () => {
        const { rerender } = draw();

        await showNumbers();

        const listed = numbers();

        expect(listed).toHaveLength(88);
        expect(listed.slice(0, 4)).toEqual([
            ['Night', 'Buy call', 'The four, 3 days', 'The four, 5 days'],
            ['Mon, May 3', 'No', '−0.3%', '–'],
            ['Fri, Apr 30', 'No', '−2.9%', '–'],
            ['Thu, Apr 29', 'No', '−1.2%', '−0.2%'],
        ]);
        expect(listed.find(([night]) => night === 'Mon, Apr 19')).toEqual(['Mon, Apr 19', 'Yes', '+1.8%', '+4.6%']);
        expect(listed[87]).toEqual(['Mon, Dec 28', 'No', '−0.7%', '+2.3%']);
        expect(listed.filter(([, call]) => call === 'Yes')).toHaveLength(18);

        rerender(ui({ hold: 5 }));

        expect(numbers()).toEqual(listed);
    });

    it('lists what the four made on all three holds, and then what the call options made, whichever is picked (#395)', async () => {
        const { rerender } = draw({ format: 21 });

        await showNumbers();

        const listed = numbers();
        const on = (day) => listed.find(([night]) => night === day);

        expect(listed).toHaveLength(88);
        expect(listed[0]).toEqual(['Night', 'Buy call', 'The four, 3 days', 'The four, 5 days', 'The four, 20 days', 'Call options, 20 days']);
        expect(on('Thu, Apr 8')).toEqual(['Thu, Apr 8', 'No', '+1.8%', '+5.6%', '+7.5%', '+33.3%']);
        expect(on('Thu, Apr 1')).toEqual(['Thu, Apr 1', 'Yes', '−1.8%', '−2.0%', '+9.9%', '+42.4%']);
        expect(on('Tue, Mar 9')).toEqual(['Tue, Mar 9', 'Yes', '−0.9%', '−4.5%', '−8.2%', '−41.4%']);
        expect(listed[87]).toEqual(['Mon, Dec 28', 'No', '−0.7%', '+2.3%', '+4.7%', '+21.1%']);

        [5, 20].forEach((hold) => {
            rerender(ui({ format: 21, hold: hold }));

            expect(numbers()).toEqual(listed);
        });
    });

    it('lists the newest 17 nights with their call and a dash for 20 days, and for the call options, until those are over (#395)', async () => {
        draw({ format: 21, hold: 20 });

        await showNumbers();

        const [, ...listed] = numbers();
        const newest = listed.slice(0, 17);

        expect(newest[0]).toEqual(['Mon, May 3', 'No', '−0.3%', '–', '–', '–']);
        expect(newest[2]).toEqual(['Thu, Apr 29', 'No', '−1.2%', '−0.2%', '–', '–']);
        expect(newest[16][0]).toBe('Fri, Apr 9');
        expect(newest.filter(([, call]) => call === 'Yes').map(([night]) => night)).toEqual(['Wed, Apr 21', 'Tue, Apr 20', 'Mon, Apr 19', 'Fri, Apr 16']);
        newest.forEach((cells) => expect(cells.slice(4)).toEqual(['–', '–']));
        listed.slice(17).forEach((cells) => expect(cells).not.toContain('–'));
    });

    it('lists what the four made with a dash for the call options on a night none of the four had one (#395)', async () => {
        draw({ format: 21, rows: RECORD_21.map((row) => (row.day === '2027-04-08' ? { ...row, baseline_option_gain_20d: null } : row)) });

        await showNumbers();

        expect(numbers()[18]).toEqual(['Thu, Apr 8', 'No', '+1.8%', '+5.6%', '+7.5%', '–']);
    });

    it('has a column for each hold it is handed, and one for the call options where 20 days is one of them and its record has them (#395)', async () => {
        const two = ['Night', 'Buy call', 'The four, 3 days', 'The four, 5 days'];
        const three = two.concat('The four, 20 days');
        const { rerender } = draw();

        await showNumbers();

        [
            [{}, two],
            [{ format: 21 }, three.concat('Call options, 20 days')],
            [{ format: 21, nights: 2 }, three.concat('Call options, 20 days')],

            //
            // a record with no call options, and format 20's, with nothing over 20
            // days either
            //
            [{ format: 21, rows: chipTrackOf({ format: 21, options: false }) }, three],
            [{ format: 21, rows: RECORD }, three],

            //
            // a listing without 20 days, whatever its record has
            //
            [{ rows: RECORD_21 }, two],
        ].forEach(([props, columns]) => {
            rerender(ui(props));

            expect(numbers()[0]).toEqual(columns);
            numbers().forEach((row) => expect(row).toHaveLength(columns.length));
        });
    });

    it('has a class of its own where the listing gives more than two holds, for the width of its numbers (#395)', () => {
        const { rerender } = draw();

        expect(card()).not.toHaveClass('model-chip-track-more');

        rerender(ui({ format: 21 }));

        expect(card()).toHaveClass('model-card', 'model-track', 'model-chip-track', 'model-chip-track-more');
    });

    it('has no bar, and no stop in its picker, for a night the model said nothing on', async () => {
        const { rerender } = draw({ rows: without('2027-03-10') });

        expect(bars()).toHaveLength(86);
        expect(slider()).toHaveAttribute('max', '89');

        fireEvent.change(slider(), { target: { value: String(NIGHTS.indexOf('2027-03-10')) } });

        expect(line()).toMatch(/^Night of Thu, Mar 11: /);

        await userEvent.click(before());

        expect(line()).toMatch(/^Night of Tue, Mar 9: /);

        rerender(ui({ rows: without('2027-04-30'), hold: 5 }));
        fireEvent.change(slider(), { target: { value: String(NIGHTS.indexOf('2027-04-30')) } });

        expect(line()).toBe('Night of Mon, May 3: no buy call. Its 5 days end on Tue, May 11, and it’s scored that night.');
    });

    it('has no bar for a night none of the four has a gain on, says only what it called, and lists it with dashes', async () => {
        const { rerender } = draw({ rows: gainless('2027-04-19') });

        slideTo('2027-04-19');

        expect(bars()).toHaveLength(86);
        expect(line()).toBe('Night of Mon, Apr 19: a buy call.');

        await showNumbers();

        expect(numbers().find(([night]) => night === 'Mon, Apr 19')).toEqual(['Mon, Apr 19', 'Yes', '–', '–']);

        //
        // and where that is the newest night scored, it opens on the one before it
        //
        slideTo('2026-12-28');
        rerender(<div />);
        rerender(ui({ rows: gainless('2027-05-03') }));

        expect(line()).toBe('Night of Fri, Apr 30: no buy call. The four lost 2.9% over 3 days.');
    });

    it('says when its first result comes in, in place of its chart and its numbers, until that day has gone by', () => {
        const three = 'Its first result comes in on Mon, Jan 4, once the first night’s 3 trading days are over.';
        const five = 'Its first result comes in on Wed, Jan 6, once the first night’s 5 trading days are over.';
        const twenty = 'Its first result comes in on Thu, Jan 28, once the first night’s 20 trading days are over.';

        [
            [{ nights: 0 }, three],
            [{ nights: 0, today: '2027-01-04' }, three],
            [{ nights: 0, today: '2027-01-05' }, 'No nights scored yet.'],
            [{ nights: 0, hold: 5 }, five],
            [{ nights: 0, hold: 5, today: '2027-01-06' }, five],
            [{ nights: 0, hold: 5, today: '2027-01-07' }, 'No nights scored yet.'],

            //
            // two nights with a 3-day result, on the day the first one's 5 days end
            //
            [{ nights: 2, hold: 5 }, five],
            [{ nights: 2, hold: 5, today: '2027-01-07' }, 'No nights scored yet.'],

            //
            // and on 20 days, after the first night and with 12 nights scored on 3 (#395)
            //
            [{ nights: 0, format: 21, hold: 20 }, twenty],
            [{ nights: 12, format: 21, hold: 20 }, twenty],
            [{ nights: 12, format: 21, hold: 20, today: '2027-01-28' }, twenty],
            [{ nights: 12, format: 21, hold: 20, today: '2027-01-29' }, 'No nights scored yet.'],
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

    it('draws the 3-day hold\'s first two results while the 5-day hold waits on its first', () => {
        const { rerender } = draw({ nights: 2 });

        expect(bars()).toHaveLength(2);
        expect(line()).toBe('Night of Tue, Dec 29: no buy call. The four made +1.3% over 3 days.');

        rerender(ui({ nights: 2, hold: 5 }));

        expect(card().querySelector('.model-chart')).toBeNull();
    });

    it('draws the 20-day hold\'s first result, with the 21 nights after it not in yet (#395)', () => {
        draw({ nights: 18, format: 21, hold: 20 });

        expect(bars()).toHaveLength(1);
        expect(slider()).toHaveAttribute('max', '21');
        expect(line()).toBe('Night of Mon, Dec 28: no buy call. The four made +4.7% over 20 days.');
    });

    it('draws no chart while only one of the listing and the record has the first result', () => {
        const { rerender } = draw({ nights: 2, model: chipModelOf({ nights: 0 }) });

        expect(card()).toHaveTextContent(/^Track recordNo nights scored yet\.$/);

        rerender(ui({ nights: 2, rows: [] }));

        expect(card()).toHaveTextContent(/^Track recordNo nights scored yet\.$/);

        //
        // as on 20 days where the listing is format 21's and the record still format
        // 20's (#395)
        //
        rerender(ui({ format: 21, rows: RECORD, hold: 20 }));

        expect(card()).toHaveTextContent(/^Track recordNo nights scored yet\.$/);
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
        draw({ hold: 5 });

        expect(card()).toHaveTextContent(/^Track record$/);

        await userEvent.click(title());

        expect(line()).toBe('Night of Thu, Apr 29: no buy call. The four lost 0.2% over 5 days.');
        expect(bars()).toHaveLength(85);
    });

    it('keeps its legend on a phone, as a tap opens no popup to name its bars', () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

        //
        // as strong as the rule that hides every chart's, and after it
        //
        expect(scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {')).toBeGreaterThan(-1);
        expect(scss.search(/\.model-page \.model-chip-track \.model-legend > li \{\s*display: inline-flex;/))
            .toBeGreaterThan(scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {'));
    });
});

describe('the Track record on the clock\'s day (#393)', () => {
    //
    // noon on Sat, May 8, 2027 in New York
    //
    holdClockOn(new Date(2027, 4, 8, 12));

    it('takes today from New York\'s clock where it is handed none', () => {
        render(<ChipTrack rows={RECORD} model={chipModelOf()} hold={3} holds={listedHolds(chipModelOf())} />);

        expect(document.querySelector('.model-not-in')).not.toBeNull();
        expect(screen.getByRole('slider', { name: 'Pick a night' })).toHaveAttribute('max', '90');
    });
});

//
// what is drawn in a row of Each stock's (#393), or of Call options' (#395): each of
// its lines, top to bottom, as its bar, the edge it is placed by, how far in and how
// long, or null for no bar, and then its gain and where that is placed, all in
// percent of the scale
//
const placed = ({ style }) => (style.left ? `left ${style.left}` : `right ${style.right}`);
const linesIn = (row) => [...row.querySelectorAll('.model-each-line')].map((each) => {
    const bar = each.querySelector('.model-each-bar');
    const gain = each.querySelector('.model-each-gain');

    return [bar && `${placed(bar)}, ${bar.style.width} long`, gain.textContent, placed(gain)];
});

describe('Each stock, what each of the four made on average on the hold picked (#393)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => window.localStorage.clear());

    //
    // the card of a model with `nights` scored nights, as its summary has them, on
    // the 3-day hold and by daylight, where a test doesn't say otherwise, in format
    // 20, or 21 for a summary with 20 days (#395)
    //
    const draw = ({ nights = 87, format = 20, theme = 'light', ...props } = {}) => {
        const { averages, picks } = chipSummaryOf({ nights: nights, format: format });

        return render(
            <ThemeModeContext.Provider value={{ theme: theme }}>
                <EachStock averages={averages} picks={picks} hold={3} {...props} />
            </ThemeModeContext.Provider>,
        );
    };

    //
    // the same summary's averages with the 3-day hold's changed, as `change` gives
    // them from what they were
    //
    const changed = (change, nights = 87) => {
        const { averages } = chipSummaryOf({ nights: nights });
        const held = averages.holds['3d'];

        return { ...averages, holds: { ...averages.holds, '3d': { ...held, ...change(held) } } };
    };

    //
    // what the card says: the line under its title, its legend's names, and its
    // rows in order, each by what a screen reader calls it
    //
    const line = () => document.querySelector('.model-each-stock .model-card-sub').textContent;
    const keyed = () => within(screen.getByRole('list', { name: 'Legend, each stock' })).getAllByRole('listitem');
    const legend = () => keyed().map((item) => item.textContent);
    const rows = () => screen.getAllByRole('img').map((row) => row.getAttribute('aria-label'));

    //
    // the row named `name`, and what is drawn in it -- see linesIn
    //
    const rowOf = (name) => screen.getByRole('img', { name: new RegExp(`^${name}: `) });
    const drawn = (name) => linesIn(rowOf(name));
    const colorsOf = (name) => [...rowOf(name).querySelectorAll('.model-each-bar')].map((bar) => bar.style.backgroundColor);
    const zeros = () => [...new Set([...document.querySelectorAll('.model-each-zero')].map(placed))];

    it('gives the four averaged and then each stock its average gain on the buy calls and on every night, 3 days later', () => {
        draw();

        expect(within(screen.getByRole('region', { name: 'Each stock' })).getByRole('heading', { level: 5 })).toHaveTextContent('Each stock');
        expect(line()).toBe('Average gain over 3 days, on the buy calls and on every night.');
        expect(legend()).toEqual(['On the buy calls', 'On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +0.98% on the buy calls, +0.50% on every night',
            'Applied Materials: +0.81% on the buy calls, +0.52% on every night',
            'KLA: +1.39% on the buy calls, +0.36% on every night',
            'Lam Research: +0.94% on the buy calls, +0.61% on every night',
            'Teradyne: +0.78% on the buy calls, +0.51% on every night',
        ]);
    });

    it('gives them on the 5-day hold where that is the one picked, its own numbers and its own line', () => {
        draw({ hold: 5 });

        expect(line()).toBe('Average gain over 5 days, on the buy calls and on every night.');
        expect(legend()).toEqual(['On the buy calls', 'On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +1.35% on the buy calls, +0.73% on every night',
            'Applied Materials: +1.12% on the buy calls, +0.81% on every night',
            'KLA: +2.23% on the buy calls, +0.47% on every night',
            'Lam Research: +0.96% on the buy calls, +0.88% on every night',
            'Teradyne: +1.09% on the buy calls, +0.76% on every night',
        ]);
    });

    it('gives them on the 20-day hold too, of the shares alone, on the nights with a 20-day result (#395)', () => {
        const { unmount } = draw({ format: 21, hold: 20 });

        expect(line()).toBe('Average gain over 20 days, on the buy calls and on every night.');
        expect(rows()).toEqual([
            'The four, averaged: +3.31% on the buy calls, +1.42% on every night',
            'Applied Materials: +2.88% on the buy calls, +1.21% on every night',
            'KLA: +4.36% on the buy calls, +1.56% on every night',
            'Lam Research: +2.74% on the buy calls, +1.63% on every night',
            'Teradyne: +3.26% on the buy calls, +1.28% on every night',
        ]);

        unmount();
        draw({ nights: 27, format: 21, hold: 20 });

        expect(line()).toBe('Average gain over 20 days, on every night.');
        expect(rows()).toEqual([
            'The four, averaged: +5.79% on every night',
            'Applied Materials: +10.62% on every night',
            'KLA: −5.15% on every night',
            'Lam Research: +9.59% on every night',
            'Teradyne: +8.09% on every night',
        ]);
    });

    it('prints each row\'s name and gains as well as naming them to a screen reader', () => {
        draw();

        screen.getAllByRole('img').forEach((row) => {
            const [name, gains] = row.getAttribute('aria-label').split(': ');

            expect(row.querySelector('.model-each-name')).toHaveTextContent(name);
            expect([...row.querySelectorAll('.model-each-gain')].map((gain) => gain.textContent)).toEqual(gains.match(/[+−][\d.]+%/g));
        });
    });

    it('draws every bar on one scale from zero, the longest gain as long as the plot, each with its gain at its end', () => {
        draw();

        expect(zeros()).toEqual(['left 0.00%']);
        expect(document.querySelectorAll('.model-each-zero')).toHaveLength(5);
        expect(document.querySelector('.model-each-losses')).toBeNull();
        expect(drawn('KLA')).toEqual([
            ['left 0.00%, 100.00% long', '+1.39%', 'left 100.00%'],
            ['left 0.00%, 25.90% long', '+0.36%', 'left 25.90%'],
        ]);
        expect(drawn('The four, averaged')).toEqual([
            ['left 0.00%, 70.50% long', '+0.98%', 'left 70.50%'],
            ['left 0.00%, 35.97% long', '+0.50%', 'left 35.97%'],
        ]);
        expect(drawn('Teradyne')).toEqual([
            ['left 0.00%, 56.12% long', '+0.78%', 'left 56.12%'],
            ['left 0.00%, 36.69% long', '+0.51%', 'left 36.69%'],
        ]);
    });

    it('draws the buy calls in the model\'s color over every night in the baseline\'s, as its legend has them, in either theme', () => {
        const { unmount } = draw();
        const swatches = () => keyed().map((item) => item.querySelector('svg rect').getAttribute('fill'));

        ['The four, averaged', 'KLA'].forEach((name) => expect(colorsOf(name)).toEqual(['rgb(28, 92, 171)', 'rgb(201, 133, 0)']));
        expect(swatches()).toEqual(['#1c5cab', '#c98500']);

        unmount();
        draw({ theme: 'dark' });

        ['The four, averaged', 'KLA'].forEach((name) => expect(colorsOf(name)).toEqual(['rgb(134, 182, 239)', 'rgb(237, 161, 0)']));
        expect(swatches()).toEqual(['#86b6ef', '#eda100']);
    });

    it('has one bar in each row until a buy call has a result, and says nothing of the buy calls', () => {
        draw({ nights: 12 });

        expect(line()).toBe('Average gain over 3 days, on every night.');
        expect(legend()).toEqual(['On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +0.44% on every night',
            'Applied Materials: +2.05% on every night',
            'KLA: −1.62% on every night',
            'Lam Research: +0.94% on every night',
            'Teradyne: +0.39% on every night',
        ]);
        expect(colorsOf('Teradyne')).toEqual(['rgb(201, 133, 0)']);
        expect(screen.getByRole('region', { name: 'Each stock' })).not.toHaveTextContent(/buy call/i);
    });

    it('has one bar in each row on the 5-day hold too, on the nights with a 5-day result', () => {
        draw({ nights: 12, hold: 5 });

        expect(line()).toBe('Average gain over 5 days, on every night.');
        expect(legend()).toEqual(['On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +1.21% on every night',
            'Applied Materials: +4.07% on every night',
            'KLA: −2.08% on every night',
            'Lam Research: +1.76% on every night',
            'Teradyne: +1.10% on every night',
        ]);
    });

    it('draws a loss to the left of zero, its gain past its left end, and moves zero in to make room', () => {
        draw({ nights: 12 });

        //
        // from -1.62% to +2.05%, so zero is 1.62 of 3.67 along: KLA's loss starts
        // at the left edge and Applied Materials' gain ends at the right one
        //
        expect(zeros()).toEqual(['left 44.14%']);
        expect(document.querySelector('.model-each-rows')).toHaveClass('model-each-losses');
        expect(drawn('KLA')).toEqual([['right 55.86%, 44.14% long', '−1.62%', 'right 100.00%']]);
        expect(drawn('Applied Materials')).toEqual([['left 44.14%, 55.86% long', '+2.05%', 'left 100.00%']]);
        expect(drawn('Teradyne')).toEqual([['left 44.14%, 10.63% long', '+0.39%', 'left 54.77%']]);
        expect([...document.querySelectorAll('.model-each-down')]).toEqual([rowOf('KLA').querySelector('.model-each-line')]);
    });

    it('draws a row with a loss and a gain to both sides of zero', () => {
        draw({ averages: changed(({ picks }) => ({ picks: { ...picks, KLAC: { ...picks.KLAC, call_gain: -0.0061 } } })) });

        expect(zeros()).toEqual(['left 38.36%']);
        expect(drawn('KLA')).toEqual([
            ['right 61.64%, 38.36% long', '−0.61%', 'right 100.00%'],
            ['left 38.36%, 22.64% long', '+0.36%', 'left 61.01%'],
        ]);
    });

    it('has zero at the right end where all of them are losses', () => {
        draw({
            nights: 12,
            averages: changed(({ picks }) => ({
                baseline: { call_gain: -0.01, call_wins: 0.25 },
                picks: Object.fromEntries(Object.entries(picks).map(([id, stock]) => [id, { ...stock, gain: -0.02 }])),
            }), 12),
        });

        expect(zeros()).toEqual(['left 100.00%']);
        expect(drawn('The four, averaged')).toEqual([['right 0.00%, 50.00% long', '−1.00%', 'right 50.00%']]);
        expect(drawn('KLA')).toEqual([['right 0.00%, 100.00% long', '−2.00%', 'right 100.00%']]);
    });

    it('draws a bar for a gain of almost nothing, on its own side of zero, and none for one that prints as zero', () => {
        const only = (gain) => ({ call_gain: 0.02, gain: gain });

        draw({ averages: changed(() => ({ picks: { AMAT: only(0.0001), KLAC: only(-0.0001), LRCX: only(0.00004), TER: only(0) } })) });

        expect(drawn('Applied Materials')[1]).toEqual(['left 0.50%, 0.50% long', '+0.01%', 'left 1.00%']);
        expect(drawn('KLA')[1]).toEqual(['right 99.50%, 0.50% long', '−0.01%', 'right 100.00%']);
        expect(drawn('Lam Research')[1]).toEqual([null, '0.00%', 'left 0.50%']);
        expect(drawn('Teradyne')[1]).toEqual([null, '0.00%', 'left 0.50%']);
    });

    it('draws no bar anywhere where every gain is zero, and still says so', () => {
        const none = { call_gain: 0, gain: 0 };

        draw({
            averages: changed(() => ({
                score: { call_gain: 0, call_wins: 0 },
                baseline: { call_gain: 0, call_wins: 0 },
                picks: { AMAT: none, KLAC: none, LRCX: none, TER: none },
            })),
        });

        expect(document.querySelectorAll('.model-each-bar')).toHaveLength(0);
        expect(zeros()).toEqual(['left 0.00%']);
        expect(rows()[0]).toBe('The four, averaged: 0.00% on the buy calls, 0.00% on every night');
    });

    it('lists the stocks in the summary\'s order, whatever order the hold has them in', () => {
        const { picks } = chipSummaryOf();
        const names = () => rows().map((row) => row.split(': ')[0]);
        const backwards = changed((held) => ({ picks: Object.fromEntries(Object.entries(held.picks).reverse()) }));
        const { unmount } = draw({ averages: backwards });

        expect(Object.keys(backwards.holds['3d'].picks)).toEqual(['TER', 'LRCX', 'KLAC', 'AMAT']);
        expect(names()).toEqual(['The four, averaged', 'Applied Materials', 'KLA', 'Lam Research', 'Teradyne']);

        unmount();
        draw({ picks: [picks[2], picks[0], picks[3], picks[1]] });

        expect(names()).toEqual(['The four, averaged', 'Lam Research', 'Applied Materials', 'Teradyne', 'KLA']);
        expect(rows()[4]).toBe('KLA: +1.39% on the buy calls, +0.36% on every night');
    });

    it('prints a dash and draws no bar for a gain it doesn\'t have, and keeps the rest', () => {
        draw({
            averages: changed(({ picks }) => ({
                picks: { ...picks, LRCX: { ...picks.LRCX, call_gain: null }, TER: { ...picks.TER, call_gain: null, gain: null } },
            })),
        });

        expect(drawn('Lam Research')).toEqual([
            [null, '–', 'left 0.00%'],
            ['left 0.00%, 43.88% long', '+0.61%', 'left 43.88%'],
        ]);
        expect(rows().slice(2)).toEqual([
            'KLA: +1.39% on the buy calls, +0.36% on every night',
            'Lam Research: no result on the buy calls, +0.61% on every night',
            'Teradyne: no result on the buy calls, no result on every night',
        ]);
    });

    it('keeps the row of a stock the hold has nothing for', () => {
        draw({ averages: changed(({ picks }) => ({ picks: { AMAT: picks.AMAT, LRCX: picks.LRCX, TER: picks.TER } })) });

        expect(rows()).toHaveLength(5);
        expect(rows()[2]).toBe('KLA: no result on the buy calls, no result on every night');
        expect(drawn('KLA')).toEqual([[null, '–', 'left 0.00%'], [null, '–', 'left 0.00%']]);
    });

    it('keeps every stock\'s row where the hold has none of them, under the four averaged', () => {
        [{}, null, undefined].forEach((picks) => {
            const { unmount } = draw({ averages: changed(() => ({ picks: picks })) });

            expect(rows()).toEqual(['The four, averaged: +0.98% on the buy calls, +0.50% on every night'].concat(
                ['Applied Materials', 'KLA', 'Lam Research', 'Teradyne'].map((name) => `${name}: no result on the buy calls, no result on every night`),
            ));

            unmount();
        });
    });

    it('names a stock by its id where nothing names it, and by the hold\'s name for it where only that does', () => {
        const { picks } = chipSummaryOf();
        const unnamed = picks.map(({ id }) => ({ id: id, name: null }));
        const { unmount } = draw({ picks: unnamed });

        expect(rows()[2]).toBe('KLA: +1.39% on the buy calls, +0.36% on every night');

        unmount();
        draw({
            picks: unnamed,
            averages: changed((held) => ({ picks: { ...held.picks, KLAC: { ...held.picks.KLAC, name: null } } })),
        });

        expect(rows()[2]).toBe('KLAC: +1.39% on the buy calls, +0.36% on every night');
        expect(rowOf('KLAC').querySelector('.model-each-name')).toHaveTextContent('KLAC');
    });

    it('has the four averaged alone where the summary lists no stocks', () => {
        [null, undefined, []].forEach((picks) => {
            const { unmount } = draw({ picks: picks });

            expect(rows()).toEqual(['The four, averaged: +0.98% on the buy calls, +0.50% on every night']);

            unmount();
        });
    });

    it('is not drawn before the hold\'s first result, each hold on its own', () => {
        [[0, 3], [0, 5], [2, 5], [0, 20, 21], [12, 20, 21]].forEach(([nights, hold, format]) => {
            const { container, unmount } = draw({ nights: nights, format: format, hold: hold });

            expect(container).toBeEmptyDOMElement();

            unmount();
        });

        draw({ nights: 2 });

        expect(line()).toBe('Average gain over 3 days, on every night.');
        expect(rows()).toHaveLength(5);
    });

    it('is not drawn where the summary has no averages, or none for the hold', () => {
        const { averages } = chipSummaryOf();

        [null, undefined, {}, { holds: null }, { holds: {} }, { holds: { '3d': null } }, { holds: { '5d': averages.holds['5d'] } }].forEach((some) => {
            const { container, unmount } = draw({ averages: some });

            expect(container).toBeEmptyDOMElement();

            unmount();
        });
    });

    it('folds down to its title, stays folded when the page is opened again, and unfolds', async () => {
        const title = () => screen.getByRole('button', { name: 'Each stock' });
        const folded = () => {
            expect(title()).toHaveAttribute('aria-expanded', 'false');
            expect(screen.getByRole('region', { name: 'Each stock' })).toHaveTextContent(/^Each stock$/);
            expect(screen.queryAllByRole('list')).toEqual([]);
            expect(screen.queryAllByRole('img')).toEqual([]);
        };
        const { unmount } = draw();

        expect(title()).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(title());

        folded();
        expect(JSON.stringify(window.localStorage)).toMatch(/stocks/);

        unmount();
        draw({ hold: 5 });

        folded();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(line()).toBe('Average gain over 5 days, on the buy calls and on every night.');
        expect(rows()).toHaveLength(5);
    });

    //
    // jsdom lays nothing out, so what keeps a gain clear of its bar and inside the
    // card is held as the stylesheet says it -- see stylesheet.test.js
    //
    it('has room by its styles for a gain past each end, shows a bar however short, and keeps its legend on a phone', () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');

        expect(scss).toMatch(/\.model-each-plot \{[^}]*margin-right: 68px;/);
        expect(scss).toMatch(/\.model-each-losses \.model-each-plot \{\s*margin-left: 68px;\s*\}/);
        expect(scss).toMatch(/\.model-each-gain \{[^}]*margin: 0 6px;[^}]*white-space: nowrap;/);
        expect(scss).toMatch(/\.model-each-bar \{[^}]*min-width: 2px;/);

        //
        // the rule that shows it is as strong as the one that hides every chart's,
        // so it holds by coming later
        //
        const hides = scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {');
        const shows = scss.search(/\.model-page \.model-each-stock \.model-legend > li \{\s*display: inline-flex;/);

        expect(hides).toBeGreaterThan(-1);
        expect(shows).toBeGreaterThan(hides);
    });
});

describe('Call options, what one on each of the four made on average over 20 days (#395)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => window.localStorage.clear());

    //
    // the card of a model with `nights` scored nights, as its format 21 summary has
    // them, on the 20-day hold and by daylight, where a test doesn't say otherwise,
    // and with `both`, after Each stock's, as the page has the two
    //
    const draw = ({ nights = 87, theme = 'light', both = false, ...props } = {}) => {
        const { averages, picks } = chipSummaryOf({ nights: nights, format: 21 });
        const given = { averages: averages, picks: picks, hold: 20, ...props };

        return render(
            <ThemeModeContext.Provider value={{ theme: theme }}>
                {both ? <EachStock {...given} /> : null}
                <CallOptions {...given} />
            </ThemeModeContext.Provider>,
        );
    };

    //
    // the same summary's averages with the call options' changed, as `change` gives
    // them from what they were
    //
    const changed = (change) => {
        const { averages } = chipSummaryOf({ format: 21 });
        const held = averages.holds['20d'];

        return { ...averages, holds: { ...averages.holds, '20d': { ...held, options: { ...held.options, ...change(held.options) } } } };
    };

    //
    // what the card titled `title` says and draws, Call options where a test doesn't
    // say Each stock: the line under its title, its legend's names, its rows in
    // order, each by what a screen reader calls it, and what is in the one named
    // `name` -- see linesIn
    //
    const card = (title = 'Call options') => screen.getByRole('region', { name: title });
    const line = () => card().querySelector('.model-card-sub').textContent;
    const keyed = () => within(screen.getByRole('list', { name: 'Legend, call options' })).getAllByRole('listitem');
    const legend = () => keyed().map((item) => item.textContent);
    const rows = (title) => within(card(title)).queryAllByRole('img').map((row) => row.getAttribute('aria-label'));
    const drawn = (name, title) => linesIn(within(card(title)).getByRole('img', { name: new RegExp(`^${name}: `) }));

    it('gives the four averaged and then each stock what one made on average, as a share of its cost, on the buy calls and on every night', () => {
        draw();

        expect(card()).toHaveClass('model-card', 'model-each-stock', 'model-each-options');
        expect(within(card()).getByRole('heading', { level: 5 })).toHaveTextContent(/^Call options$/);
        expect(line()).toBe('Average gain over 20 days of one call option on each stock, as a share of what it cost, on the buy calls and on every night.');
        expect(legend()).toEqual(['On the buy calls', 'On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +12.14% on the buy calls, +3.87% on every night',
            'Applied Materials: +10.51% on the buy calls, +3.02% on every night',
            'KLA: +16.29% on the buy calls, +4.18% on every night',
            'Lam Research: +9.87% on the buy calls, +4.55% on every night',
            'Teradyne: +11.89% on the buy calls, +3.73% on every night',
        ]);
    });

    it('has one bar in each row until a buy call has a 20-day result, and says nothing of the buy calls', () => {
        const { unmount } = draw({ nights: 27 });

        expect(line()).toBe('Average gain over 20 days of one call option on each stock, as a share of what it cost, on every night.');
        expect(legend()).toEqual(['On every night']);
        expect(rows()).toEqual([
            'The four, averaged: +25.88% on every night',
            'Applied Materials: +49.45% on every night',
            'KLA: −28.44% on every night',
            'Lam Research: +44.72% on every night',
            'Teradyne: +37.80% on every night',
        ]);
        expect(card().querySelectorAll('.model-each-bar')).toHaveLength(5);
        expect(card()).not.toHaveTextContent(/buy call/i);

        //
        // as on the morning after its first result, one night's
        //
        unmount();
        draw({ nights: 18 });

        expect(legend()).toEqual(['On every night']);
        expect(rows()[0]).toBe('The four, averaged: +21.09% on every night');
    });

    it('is not drawn before the first 20-day result', () => {
        [0, 2, 12].forEach((nights) => {
            const { container, unmount } = draw({ nights: nights });

            expect(container).toBeEmptyDOMElement();

            unmount();
        });
    });

    it('is not drawn on 3 or 5 days, which have none', () => {
        [3, 5].forEach((hold) => {
            const { container, unmount } = draw({ hold: hold });

            expect(container).toBeEmptyDOMElement();

            unmount();
        });
    });

    it('is not drawn where the summary has no call options, nor a 20-day hold, nor averages', () => {
        [
            chipSummaryOf({ format: 21, options: false }).averages,
            chipSummaryOf().averages,
            { holds: { '20d': null } },
            { holds: {} },
            { holds: null },
            {},
            null,
            undefined,
        ].forEach((averages) => {
            const { container, unmount } = draw({ averages: averages });

            expect(container).toBeEmptyDOMElement();

            unmount();
        });
    });

    it('goes by the call options\' own results, whatever the shares have', () => {
        const { unmount } = draw({ both: true, averages: changed(() => ({ call_nights: 0, score: null })) });

        expect(legend()).toEqual(['On every night']);
        expect(rows()[0]).toBe('The four, averaged: +3.87% on every night');
        expect(rows('Each stock')[0]).toBe('The four, averaged: +3.31% on the buy calls, +1.42% on every night');

        unmount();
        draw({ both: true, averages: changed(() => ({ days: 0, call_nights: 0, score: null, baseline: null })) });

        expect(screen.queryByRole('region', { name: 'Call options' })).toBeNull();
        expect(rows('Each stock')).toHaveLength(5);
    });

    it('says what a call option is on the icon after its line, which Each stock doesn\'t have', async () => {
        draw({ both: true });

        const noted = card().querySelector('.model-card-sub .model-noted');

        expect(noted.lastElementChild.tagName).toBe('svg');
        expect(card('Each stock').querySelector('.model-card-sub svg')).toBeNull();

        await userEvent.hover(noted);

        expect(await screen.findByRole('tooltip')).toHaveTextContent(/^A call option costs less than its stock and moves much more, up and down\. It can lose all it cost\.$/);
    });

    it('draws its bars on a scale of its own, from its own longest, beside Each stock\'s on theirs', () => {
        draw({ both: true });

        expect(drawn('KLA')).toEqual([
            ['left 0.00%, 100.00% long', '+16.29%', 'left 100.00%'],
            ['left 0.00%, 25.66% long', '+4.18%', 'left 25.66%'],
        ]);
        expect(drawn('The four, averaged')).toEqual([
            ['left 0.00%, 74.52% long', '+12.14%', 'left 74.52%'],
            ['left 0.00%, 23.76% long', '+3.87%', 'left 23.76%'],
        ]);
        expect(drawn('KLA', 'Each stock')).toEqual([
            ['left 0.00%, 100.00% long', '+4.36%', 'left 100.00%'],
            ['left 0.00%, 35.78% long', '+1.56%', 'left 35.78%'],
        ]);
    });

    it('draws its buy calls and every night in the colors Each stock has them in, in either theme', () => {
        ['light', 'dark'].forEach((theme) => {
            const { unmount } = draw({ both: true, theme: theme });
            const colorsIn = (title) => [...card(title).querySelectorAll('.model-each-bar')].map((bar) => bar.style.backgroundColor);
            const { better, baseline } = chartColors(theme);

            expect(keyed().map((item) => item.querySelector('svg rect').getAttribute('fill'))).toEqual([better, baseline]);
            expect(new Set(colorsIn()).size).toBe(2);
            expect(colorsIn()).toEqual(colorsIn('Each stock'));

            unmount();
        });
    });

    it('draws one that lost all it cost as −100.00%, to the left of zero, and the gains beside it to the right', () => {
        draw({ averages: changed(({ picks }) => ({ picks: { ...picks, AMAT: { ...picks.AMAT, call_gain: -1 } } })) });

        //
        // from -100% to KLA's +16.29%, so zero is 100 of 116.29 along
        //
        expect(rows()[1]).toBe('Applied Materials: −100.00% on the buy calls, +3.02% on every night');
        expect(card().querySelector('.model-each-rows')).toHaveClass('model-each-losses');
        expect(drawn('Applied Materials')).toEqual([
            ['right 14.01%, 85.99% long', '−100.00%', 'right 100.00%'],
            ['left 85.99%, 2.60% long', '+3.02%', 'left 88.59%'],
        ]);
        expect(drawn('KLA')[0]).toEqual(['left 85.99%, 14.01% long', '+16.29%', 'left 100.00%']);
    });

    it('keeps the row of a stock with no result on a call option, with a dash for each it doesn\'t have', () => {
        const none = { call_gain: null, gain: null };

        draw({
            averages: changed(({ picks }) => ({
                picks: { AMAT: picks.AMAT, LRCX: { ...picks.LRCX, call_gain: null }, TER: { ...picks.TER, ...none } },
            })),
        });

        expect(rows()).toEqual([
            'The four, averaged: +12.14% on the buy calls, +3.87% on every night',
            'Applied Materials: +10.51% on the buy calls, +3.02% on every night',
            'KLA: no result on the buy calls, no result on every night',
            'Lam Research: no result on the buy calls, +4.55% on every night',
            'Teradyne: no result on the buy calls, no result on every night',
        ]);
        ['KLA', 'Teradyne'].forEach((name) => expect(drawn(name)).toEqual([[null, '–', 'left 0.00%'], [null, '–', 'left 0.00%']]));
    });

    it('folds down to its title and unfolds apart from Each stock, and stays as it was when the page is opened again', async () => {
        const title = (name) => within(card(name)).getByRole('button', { name: name });
        const press = (name) => userEvent.click(title(name));
        const both = () => ['Each stock', 'Call options'].map((name) => title(name).getAttribute('aria-expanded'));
        const { unmount } = draw({ both: true });

        expect(both()).toEqual(['true', 'true']);

        await press('Call options');

        expect(both()).toEqual(['true', 'false']);
        expect(card()).toHaveTextContent(/^Call options$/);
        expect(rows()).toEqual([]);
        expect(rows('Each stock')).toHaveLength(5);

        unmount();
        draw({ both: true });

        expect(both()).toEqual(['true', 'false']);
        expect(card()).toHaveTextContent(/^Call options$/);

        await press('Each stock');
        await press('Call options');

        expect(both()).toEqual(['false', 'true']);
        expect(card('Each stock')).toHaveTextContent(/^Each stock$/);
        expect(rows()).toHaveLength(5);
    });
});

describe('Before it started, the model\'s test on past years (#393)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    const { check } = chipSummaryOf();
    const threeDays = check.holds['3d'];
    const colors = chartColors('light');

    //
    // the same test as format 21's summary has it, on 20 days too (#395)
    //
    const { check: check21 } = chipSummaryOf({ format: 21 });

    //
    // the card on the 3-day hold and by daylight, where a test doesn't say
    // otherwise, and `onHold` to draw it again on another, as the page's picker does
    //
    const draw = ({ theme = 'light', ...props } = {}) => {
        const card = (more = {}) => (
            <ThemeModeContext.Provider value={{ theme: theme }}>
                <PastYears check={check} hold={3} {...props} {...more} />
            </ThemeModeContext.Provider>
        );
        const view = render(card());

        return { ...view, onHold: (hold) => view.rerender(card({ hold: hold })) };
    };

    //
    // the test with its 3-day numbers changed, and with those of one of its years
    //
    const changed = (numbers) => ({ ...check, holds: { ...check.holds, '3d': { ...threeDays, ...numbers } } });
    const withYear = (year, numbers) => changed({
        years: threeDays.years.map((each) => (each.year === year ? { ...each, ...numbers } : each)),
    });

    //
    // what the card says over its chart, of the year picked, and of the copies
    //
    const totals = () => document.querySelector('.model-past .model-card-sub').textContent;
    const readout = () => document.querySelector('.model-past .model-month-readout').textContent;
    const copies = () => document.querySelector('.model-past-copies');

    //
    // the chart, 600px wide here, a year's button under it, and the middle of that
    // year in it: its eleven years run from 56px, past the values' gutter, to 588,
    // and a phone's from 42
    //
    const chart = () => document.querySelector('.model-past .recharts-wrapper');
    const yearButton = (year) => screen.getByRole('button', { name: String(year) });
    const middleOf = (year, from = 56) => from + ((588 - from) / 11) * (year - 2016 + 0.5);

    //
    // the years' names under the chart, and one of a year's two bars, `name`, for
    // every year with one: how far each goes up from zero, in px, or down for a
    // number below zero
    //
    const names = () => [...document.querySelectorAll('.model-past-year')];
    const bars = (name) => [...document.querySelectorAll(`.model-past-${name} .recharts-bar-rectangle path`)];
    const heights = (name) => bars(name).map((bar) => Number(bar.getAttribute('height')));

    //
    // the numbers' rows, the columns' names first, each as its cells
    //
    const numbers = async (title = 'Before it started, 3-day hold') => {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table', { name: title })).getAllByRole('row')
            .map((row) => [...row.children].map((cell) => cell.textContent));
    };

    it('says how it went over all its years on the 3-day hold, then in the newest, and how many copies did as well', () => {
        draw();

        expect(screen.getByRole('region', { name: 'Before it started' })).toBeInTheDocument();
        expect(totals()).toBe('2016 to 2026: 294 separate trades, +0.88% each after costs, 60% made money. Buying every morning: +0.34%, 55%.');
        expect(readout()).toBe('2026: 22 separate trades, +2.50% each, 77% made money. Every morning: +0.07%.');
        expect(copies()).toHaveTextContent(/^A test on past years, not its own calls\. 11 of 1,000 copies with the wrong dates did as well\. The limit is 50\.$/);
    });

    it('says the same of the 5-day hold, whose 62 copies are over the limit, with no other word or color', () => {
        const { onHold } = draw();
        const under = copies().outerHTML;

        onHold(5);

        expect(totals()).toBe('2016 to 2026: 203 separate trades, +1.13% each after costs, 60% made money. Buying every morning: +0.62%, 58%.');
        expect(readout()).toBe('2026: 15 separate trades, +1.15% each, 60% made money. Every morning: +0.28%.');
        expect(copies()).toHaveTextContent(/^A test on past years, not its own calls\. 62 of 1,000 copies with the wrong dates did as well\. The limit is 50\.$/);
        expect(copies().outerHTML).toBe(under.replace('11 of', '62 of'));
    });

    it('says the same of the 20-day hold, and that it is with the shares, which it says on no other hold (#395)', () => {
        const { onHold } = draw({ check: check21, hold: 20 });

        expect(totals()).toBe('2016 to 2026: 74 separate trades, +5.55% each after costs, 66% made money. Buying every morning: +2.73%, 62%.');
        expect(readout()).toBe('2026: 5 separate trades, +15.43% each, 80% made money. Every morning: +1.00%.');
        expect(copies()).toHaveTextContent(/^A test on past years, not its own calls\. It’s with the shares: there are no option prices from those years\. 2 of 1,000 copies with the wrong dates did as well\. The limit is 50\.$/);

        [[3, 11], [5, 62]].forEach(([hold, count]) => {
            onHold(hold);

            expect(copies()).toHaveTextContent(new RegExp(`^A test on past years, not its own calls\\. ${count} of 1,000 copies with the wrong dates did as well\\. The limit is 50\\.$`));
        });
    });

    it('draws the 20-day hold\'s years, 2018\'s the one its trades lost in, and lists them (#395)', async () => {
        draw({ check: check21, hold: 20 });

        ['trades', 'mornings'].forEach((name) => expect(bars(name)).toHaveLength(11));
        expect(heights('trades').map((height) => height < 0)).toEqual(check21.holds['20d'].years.map(({ year }) => year === 2018));
        expect(screen.getByRole('img', { name: /^Average gain a trade on the 20-day hold, after costs, by year/ })).toBeInTheDocument();

        await userEvent.click(yearButton(2018));

        expect(readout()).toBe('2018: 9 separate trades, −1.64% each, 33% made money. Every morning: −2.20%.');

        const rows = await numbers('Before it started, 20-day hold');

        expect(rows).toHaveLength(12);
        expect(rows[1]).toEqual(['2026', '5', '+15.43%', '80%', '+1.00%']);
        expect(rows[9]).toEqual(['2018', '9', '−1.64%', '33%', '−2.20%']);
    });

    it('says what a copy is, on the icon after how many did as well', async () => {
        draw();

        await userEvent.hover(screen.getByText(/copies with the wrong dates/));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(/^A copy is the same test with its dates mixed up, so whatever it makes is luck\. The fewer that do as well, the better\.$/);
    });

    it('draws two bars for every year, its trades\' and every morning\'s, each as long as its gain on one scale, and down from zero for a loss', () => {
        draw();

        const scale = heights('trades')[0] / threeDays.years[0].gain;

        [['trades', 'gain'], ['mornings', 'baseline_gain']].forEach(([name, gain]) => {
            expect(bars(name)).toHaveLength(11);
            expect(heights(name)).toEqual(threeDays.years.map((year) => expect.closeTo(year[gain] * scale, 3)));
            expect(heights(name).findIndex((height) => height < 0)).toBe(6);
        });

        expect(names().map((name) => name.textContent)).toEqual(['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']);
        expect(screen.getByRole('img', { name: /^Average gain a trade on the 3-day hold, after costs, by year/ })).toBeInTheDocument();
    });

    it('draws its trades in the model\'s color beside every morning\'s in the baseline\'s, as its legend has them, in either theme', () => {
        ['light', 'dark'].forEach((theme) => {
            const { better, baseline } = chartColors(theme);
            const { unmount } = draw({ theme: theme });
            const legend = within(screen.getByRole('list', { name: 'Legend, past years' })).getAllByRole('listitem');

            expect(legend.map((item) => item.textContent)).toEqual(['Its trades', 'Every morning', 'Average gain a trade, after costs.']);
            expect(legend.slice(0, 2).map((item) => item.querySelector('svg rect').getAttribute('fill'))).toEqual([better, baseline]);
            bars('trades').forEach((bar) => expect(bar).toHaveAttribute('fill', better));
            bars('mornings').forEach((bar) => expect(bar).toHaveAttribute('fill', baseline));
            unmount();
        });
    });

    it('names its years by two digits on a phone, with its values inside the plot over the zero line', () => {
        phoneScreen();
        draw();

        expect(names().map((name) => name.textContent)).toEqual(['’16', '’17', '’18', '’19', '’20', '’21', '’22', '’23', '’24', '’25', '’26']);

        const zero = document.querySelector('.model-past .recharts-reference-line');
        const values = document.querySelector('.model-past .recharts-yAxis');

        expect([...values.querySelectorAll('text')].map((value) => value.textContent)).toEqual(['0%', '+1%', '+2%']);
        expect(zero.compareDocumentPosition(values)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('names the year picked in bold ink over the band it tints, and the rest in gray', async () => {
        draw();

        await userEvent.click(yearButton(2019));

        const band = document.querySelector('.model-past-picked path');

        expect(Number(band.getAttribute('x')) + Number(band.getAttribute('width')) / 2).toBeCloseTo(middleOf(2019), 1);
        names().forEach((name) => {
            const on = name.textContent === '2019';

            expect(name).toHaveAttribute('fill', on ? colors.ink : colors.muted);
            expect(name).toHaveAttribute('font-weight', on ? '600' : '400');
        });
    });

    it('names no year without a place to stand', () => {
        const { container } = render(<svg><PastYearTick picked='2026' short={false} colors={colors} /></svg>);

        expect(container.querySelector('text')).toBeNull();
    });

    it('picks the year pointed at on a wide screen, a losing one too, and keeps it as the pointer leaves', async () => {
        draw();
        pointAt(chart(), middleOf(2022));

        expect(readout()).toBe('2022: 24 separate trades, −0.73% each, 42% made money. Every morning: −0.31%.');
        expect(yearButton(2022)).toHaveAttribute('aria-pressed', 'true');

        await userEvent.hover(yearButton(2019));
        await userEvent.unhover(yearButton(2019));

        expect(readout()).toBe('2019: 29 separate trades, +1.22% each, 62% made money. Every morning: +0.61%.');
        expect(yearButton(2022)).toHaveAttribute('aria-pressed', 'false');
    });

    it('keeps the year picked for a point off the plot', async () => {
        draw();

        await userEvent.click(yearButton(2022));
        pointAt(chart(), 20);

        expect(readout()).toMatch(/^2022: /);
    });

    it('picks the year tapped on a phone, over its bars or on its name, and none a finger only passes over', async () => {
        phoneScreen();
        draw();
        pointAt(chart(), middleOf(2022, 42));

        expect(readout()).toMatch(/^2026: /);

        tapAt(chart(), middleOf(2022, 42));

        expect(readout()).toMatch(/^2022: /);

        await userEvent.click(yearButton(2017));

        expect(readout()).toBe('2017: 31 separate trades, +0.91% each, 65% made money. Every morning: +0.43%.');
    });

    it('picks a year from the keyboard, as one stop on the page\'s way through', async () => {
        draw();

        await userEvent.tab();
        await userEvent.tab();

        expect(yearButton(2026)).toHaveFocus();

        await userEvent.keyboard('{ArrowLeft}');

        expect(yearButton(2025)).toHaveFocus();
        expect(readout()).toBe('2025: 27 separate trades, +0.69% each, 59% made money. Every morning: +0.43%.');

        await userEvent.keyboard('{Home}');

        expect(readout()).toBe('2016: 27 separate trades, +0.99% each, 59% made money. Every morning: +0.44%.');

        await userEvent.keyboard('{End}');

        expect(readout()).toMatch(/^2026: /);
    });

    it('keeps the year picked when the hold changes', async () => {
        const { onHold } = draw();

        await userEvent.click(yearButton(2022));
        onHold(5);

        expect(readout()).toBe('2022: 17 separate trades, −1.17% each, 41% made money. Every morning: −0.49%.');

        onHold(3);

        expect(readout()).toBe('2022: 24 separate trades, −0.73% each, 42% made money. Every morning: −0.31%.');
    });

    it('says the newest year of a hold without the one picked', async () => {
        const { onHold } = draw({ check: changed({ years: threeDays.years.slice(1) }), hold: 5 });

        await userEvent.click(yearButton(2016));
        onHold(3);

        expect(readout()).toMatch(/^2026: 22 /);
    });

    it('lists every year\'s numbers under its button, the newest first, on either hold', async () => {
        const { onHold } = draw();
        const rows = await numbers();

        expect(rows[0]).toEqual(['Year', 'Separate trades', 'Each made', 'Made money', 'Every morning']);
        expect(rows.slice(1).map(([year]) => year)).toEqual(['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017', '2016']);
        expect(rows[1]).toEqual(['2026', '22', '+2.50%', '77%', '+0.07%']);
        expect(rows[5]).toEqual(['2022', '24', '−0.73%', '42%', '−0.31%']);

        onHold(5);

        expect(within(screen.getByRole('table', { name: 'Before it started, 5-day hold' })).getAllByRole('row')[1]).toHaveTextContent('202615+1.15%60%+0.28%');
    });

    it('says a year had no separate trades, and draws every morning\'s bar alone', async () => {
        draw({ check: withYear(2019, { trades: 0, gain: null, wins: null, baseline_gain: 0.004 }) });

        await userEvent.click(yearButton(2019));

        expect(readout()).toBe('2019: no separate trades. Every morning: +0.40%.');
        expect(bars('trades')).toHaveLength(10);
        expect(bars('mornings')).toHaveLength(11);
        expect((await numbers())[8]).toEqual(['2019', '0', '–', '–', '+0.40%']);
    });

    it('says one trade as one, and a dash for a number the test doesn\'t have', async () => {
        draw({ check: withYear(2026, { trades: 1, wins: 1, baseline_gain: null }) });

        expect(readout()).toBe('2026: 1 separate trade, +2.50%, 100% made money. Every morning: –.');
        expect((await numbers())[1]).toEqual(['2026', '1', '+2.50%', '100%', '–']);
    });

    it('says its totals without a number it doesn\'t have, and without its years where it doesn\'t say them', () => {
        const none = { trades: null, gain: null, wins: null, baseline_gain: null, baseline_wins: null };

        expect(pastTotals(check, none)).toBe('2016 to 2026: – separate trades, – each after costs, – made money. Buying every morning: –, –.');
        expect(pastTotals({ first: null, last: '2026-12-24' }, { ...threeDays, trades: 2940 })).toBe('2,940 separate trades, +0.88% each after costs, 60% made money. Buying every morning: +0.34%, 55%.');
        expect(pastTotals({ first: '2026-01-05', last: '2026-12-24' }, { ...threeDays, trades: 0 })).toBe('2026: no separate trades. Buying every morning: +0.34%, 55%.');
        expect(pastYearLine({ year: '2019', trades: null, gain: null, wins: null, morning: null })).toBe('2019: – separate trades, – each, – made money. Every morning: –.');
    });

    it('counts the copies and their limit by how many there were, and says nothing of them where the test doesn\'t', () => {
        expect(pastCopies({ copies: 20000 }, threeDays)).toBe('220 of 20,000 copies with the wrong dates did as well. The limit is 1,000.');
        expect(pastCopies({ copies: null }, threeDays)).toBeNull();
        expect(pastCopies({ copies: 0 }, threeDays)).toBeNull();

        draw({ check: changed({ copies_as_good: null }) });

        expect(copies()).toHaveTextContent(/^A test on past years, not its own calls\.$/);
        expect(copies().querySelector('svg')).toBeNull();
    });

    it('still says it is with the shares on 20 days where the test doesn\'t say how many copies there were (#395)', () => {
        draw({ check: { ...check21, copies: null }, hold: 20 });

        expect(copies()).toHaveTextContent(/^A test on past years, not its own calls\. It’s with the shares: there are no option prices from those years\.$/);
        expect(copies().querySelector('svg')).toBeNull();
    });

    it('keeps its words where the test has no years, with no chart, line or numbers', () => {
        draw({ check: changed({ years: [] }) });

        expect(totals()).toMatch(/^2016 to 2026: 294 separate trades, /);
        expect(copies()).toHaveTextContent(/The limit is 50\.$/);
        expect(chart()).toBeNull();
        expect(document.querySelector('.model-month-readout')).toBeNull();
        expect(screen.queryByRole('list')).toBeNull();
        expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Before it started' })]);
    });

    it('is not drawn where there is no test, or none on the hold, and keeps the year picked for the hold that has one', async () => {
        const { container, onHold } = draw({ check: { ...check, holds: { ...check.holds, '3d': null } }, hold: 5 });

        await userEvent.click(yearButton(2022));
        onHold(3);

        expect(container).toBeEmptyDOMElement();

        onHold(5);

        expect(readout()).toMatch(/^2022: 17 /);
        expect(draw({ check: null }).container).toBeEmptyDOMElement();

        //
        // and on 20 days, a test from before format 21 (#395)
        //
        expect(draw({ hold: 20 }).container).toBeEmptyDOMElement();
    });

    it('folds down to its title, stays folded when the page is opened again, and unfolds', async () => {
        const title = () => screen.getByRole('button', { name: 'Before it started' });
        const { unmount } = draw();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('region', { name: 'Before it started' })).toHaveTextContent(/^Before it started$/);
        expect(chart()).toBeNull();
        expect(JSON.stringify(window.localStorage)).toMatch(/past/);

        unmount();
        draw({ hold: 5 });

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(chart()).toBeNull();

        await userEvent.click(title());

        expect(totals()).toMatch(/^2016 to 2026: 203 /);
        expect(chart()).not.toBeNull();
    });

    //
    // jsdom lays nothing out, so the years' buttons are held over their names by
    // the stylesheet's numbers, set beside where recharts drew the axis
    //
    it('lays its buttons over the years\' names, as tall as their axis and as far in as a phone\'s first year, and keeps its legend on a phone', async () => {
        const scss = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');
        const laid = [...scss.matchAll(/\.model-past \.model-nights \{\s*([a-z]+): (\d+)px;\s*\}/g)].map(([, name, px]) => [name, Number(px)]);

        phoneScreen();
        draw();
        await userEvent.click(yearButton(2016));

        const foot = Number(document.querySelector('.model-past .recharts-xAxis line').getAttribute('y1'));
        const surface = Number(document.querySelector('.model-past .recharts-surface').getAttribute('height'));
        const first = Number(document.querySelector('.model-past-picked path').getAttribute('x'));

        expect(laid).toEqual([['height', surface - 4 - foot], ['left', first]]);
        expect(scss.search(/\.model-page \.model-past \.model-legend > li \{\s*display: inline-flex;/))
            .toBeGreaterThan(scss.indexOf('.model-page .model-legend > li:not(.model-legend-note) {'));
    });
});
