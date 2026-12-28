/**
 * track-chart.test.jsx: a model's track record, on its own page (#243), and
 * another model of its task drawn beside it from a menu, on an options model's
 * holds (#279) and from format 5 a stock model's and Combined (#300), under a
 * title naming the hold and the score, and the line it is handed, with a popup
 * of a day's numbers where it is pointed at or tapped, and on a phone its values
 * inside the plot (#300).
 *
 * A home-values model's record by month, on its 1, 3 and 12-month holds, and a
 * rates model's card against its twin, the model without the rates (#350).
 *
 * tables-gnn-prices' record on the size of the move, and its card against the
 * model it starts from, and tables-minutes' record on its holds of minutes (#361).
 *
 * How many days each number in the popup averages, and which days' results are
 * still on their way (#363).
 *
 * A weather model's record by week, the month chart on a period of weeks, beside
 * the baseline, and NOAA's outlook where its record has it and the page shows
 * NOAA's, from format 15, across the whole width of its card (#370).
 *
 * A Refiner moves model's record by night, beside always calling up, with a
 * tick where each monthly version went live and a band over the nights not in
 * yet; a night picked by its buttons, its slider or the pointer, the line under
 * the chart saying the call that night for the pick picked over the page; and
 * its numbers (#376).
 *
 * Note: recharts is drawn for real, in a container given a size -- see
 *       sizedRecharts in test-support/model-fixtures.js -- which is kept
 *       track of, so a test can see the width each chart asks for.
 */

jest.mock('recharts', () => {
    const sized = require('../../../test-support/model-fixtures.js').sizedRecharts();

    return { ...sized, ResponsiveContainer: jest.fn(sized.ResponsiveContainer) };
});

import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ResponsiveContainer } from 'recharts';

import TrackChart, {
    AgainstCard,
    DayDot,
    HEIGHT,
    MonthAxis,
    MonthEnds,
    MonthTick,
    MonthTrackChart,
    MonthWentLiveTick,
    NightWentLiveTick,
    NotInBand,
    RefinerTrackChart,
    ShadedBand,
    TITLE,
    TakenDownTick,
    TrackNone,
    WeekTick,
    WeekTrackChart,
    WentLiveTick,
    againstPoints,
    againstVerdict,
    firstRefinerLine,
    gapScale,
    monthLine,
    monthPoints,
    monthScale,
    monthsNotIn,
    notIn,
    refinerLine,
    refinerPoints,
    trackPoints,
    trackTitle,
    weekLine,
    weekPoints,
    weeksNotIn,
} from '../../../import/layout/model/track-chart.jsx';
import { chartColors, firstMonthLine, onlyWords, trackLine } from '../../../import/layout/model/scores.js';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { COMPARE_COLORS } from '../../../import/layout/model/scores.js';
import { holdClockOn } from '../../../test-support/pinned-clock.js';
import {
    HOUSING_TASK,
    heldTrackOf,
    housingHistoryOf,
    housingTrackOf,
    minutesTrackOf,
    optionsTrackOf,
    phoneScreen,
    pointAt,
    pricesRecordsOf,
    ratesHistoryOf,
    ratesTrackOf,
    refinerHistoryOf,
    refinerModelOf,
    refinerTrackOf,
    tapAt,
    trackOf,
    twinTrackOf,
    weatherHistoryOf,
    weatherTrackOf,
    weekdays,
    wideScreen,
    withTop10,
} from '../../../test-support/model-fixtures.js';

function draw(props = {}) {
    const onOther = props.onOther || jest.fn();

    const view = render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <TrackChart
                name='pt-gnn'
                rows={trackOf()}
                score='loss'
                others={['fresh', 'tables']}
                other={null}
                otherRows={undefined}
                {...props}
                onOther={onOther}
            />
        </ThemeModeContext.Provider>
    );

    return { ...view, onOther };
}

//
// the popup over the chart (#300), once it is pointed at or tapped, or null; and
// the chart pointed at, at `x`
//
const popupIn = (container) => container.querySelector('.recharts-tooltip-wrapper .model-chart-tip');
const point = (container, x = 300) => pointAt(container.querySelector('.recharts-wrapper'), x);

//
// a popup's rows, each its name and its value
//
const rowsIn = (tip) => [...tip.querySelectorAll('.model-tip-row')]
    .map((row) => ['.model-tip-name', '.model-tip-value'].map((part) => row.querySelector(part).textContent));

function yTicks(container) {
    return [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick')].map((tick) => ({
        y: Number(tick.querySelector('line, text').getAttribute('y')),
        value: Number(tick.textContent),
    }));
}

describe('trackPoints', () => {
    it('holds each day\'s score and 20-day average, and the baseline\'s average', () => {
        const rows = trackOf(2);
        const points = trackPoints('pt-gnn', rows, null, undefined, 'loss');

        expect(points).toHaveLength(2);
        expect(points[1]).toMatchObject({
            day: rows[1].day,
            single: rows[1].score.loss,
            average: rows[1].average.loss,
            days: 2,
            other: null,
        });
        expect(points[1].baseline).toBeCloseTo(1.66);
    });

    it('lines the other model up by day, and leaves this one out of a day only the other was scored on', () => {
        const mine = trackOf(3, '2026-09-02');
        const theirs = trackOf(3, '2026-09-01');
        const points = trackPoints('pt-gnn', mine, 'tables', theirs, 'loss');

        expect(points.map((point) => point.day)).toEqual(['2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04']);
        expect(points[0]).toMatchObject({ single: null, average: null, days: null });
        expect(points[0].other).toBeCloseTo(theirs[0].average.loss);
        expect(points[3].other).toBeNull();
    });

    it('lines nothing up for an other model whose record is not in', () => {
        const points = trackPoints('pt-gnn', trackOf(2), 'tables', null, 'loss');

        expect(points.every((point) => point.other === null)).toBe(true);
    });

    it('holds the model\'s own baseline, whatever the other model\'s is, and none on a day only the other was scored on (#263)', () => {
        const mine = trackOf(2, '2026-09-02', undefined, () => 1.7);
        const theirs = trackOf(3, '2026-09-01');
        const points = trackPoints('pt-gnn', mine, 'tables', theirs, 'loss');

        expect(points.map((point) => point.baseline)).toEqual([null, mine[0].baseline_average.loss, mine[1].baseline_average.loss]);
        expect(points[2].baseline).toBeCloseTo(1.7);
    });

    it('holds the check a day\'s score set off, on that day alone (#263), and the hold it ran on (#300)', () => {
        const rows = trackOf(3);

        rows[1] = { ...rows[1], down_days: 5, down_in_a_row: 10 };
        rows[2] = { ...rows[2], down_days: 1, down_in_a_row: 5, down_hold: 20 };

        expect(trackPoints('pt-gnn', rows, null, undefined, 'loss').map((point) => point.down))
            .toEqual([null, { days: 5, in_a_row: 10, hold: null }, { days: 1, in_a_row: 5, hold: 20 }]);
    });
});

describe('trackTitle (#300)', () => {
    it('names the hold the record is drawn on, and the score', () => {
        expect(trackTitle('loss', 5)).toBe('Track record, 5-day hold: Loss');
        expect(trackTitle('loss', 1)).toBe('Track record, 1-day hold: Loss');
        expect(trackTitle('auc_up', 'combined')).toBe('Track record, combined: Up/down AUC');
    });

    it('names the score alone for a model with no holds', () => {
        expect(trackTitle('loss')).toBe('Track record: Loss');
        expect(trackTitle('acc_up', null)).toBe('Track record: Up/down accuracy');
    });

    it('keeps the plain title, and a chart 300px tall, for the placeholder while the record is on its way', () => {
        expect(TITLE).toBe('Track record');
        expect(HEIGHT).toBe(300);
    });
});

describe('DayDot', () => {
    it('draws a day\'s score as a faint dot, 6px across (#300)', () => {
        const { container } = render(<svg><DayDot cx={4} cy={5} payload={{ single: 1.6 }} color='#000' /></svg>);

        expect(container.querySelector('circle')).toHaveAttribute('fill-opacity', '0.45');
        expect(container.querySelector('circle')).toHaveAttribute('r', '3');
    });

    it('draws nothing on a day with no score', () => {
        const { container } = render(
            <svg>
                <DayDot cx={4} cy={5} payload={{ single: null }} color='#000' />
                <DayDot cx={4} cy={5} color='#000' />
                <DayDot cx={4} cy={NaN} payload={{ single: 1 }} color='#000' />
            </svg>
        );

        expect(container.querySelector('circle')).toBeNull();
    });
});

describe('the chart', () => {
    it('draws a dot for every day, and lines for the average and the baseline', () => {
        const { container } = draw({ rows: trackOf(6) });

        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(6);
        expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
    });

    it('draws this model in the charts\' blue, as #300 lays it out, and the baseline dashed in amber, a longer dash (#251)', () => {
        const { container } = draw({ rows: trackOf(6) });
        const colors = chartColors('light');
        const [baseline, average] = container.querySelectorAll('.recharts-line-curve');

        expect(average).toHaveAttribute('stroke', colors.better);
        expect(average).toHaveAttribute('stroke-width', '2.5');
        expect(baseline).toHaveAttribute('stroke', colors.baseline);
        expect(baseline).toHaveAttribute('stroke-dasharray', '7 5');
        expect(container.querySelector('.model-day-dot')).toHaveAttribute('fill', colors.better);

        const legend = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

        expect(legend[0].querySelector('circle')).toHaveAttribute('fill', colors.better);
        expect(legend[1].querySelector('line')).toHaveAttribute('stroke', colors.better);
        expect(legend[2].querySelector('line')).toHaveAttribute('stroke-dasharray', '5 4');
    });

    it('names each day, the average and the baseline in its legend, by the days the averages take in (#300)', () => {
        draw({ rows: trackOf(6) });

        expect(within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem').map((item) => item.textContent))
            .toEqual(['Each day', 'Last 20 days’ average', 'Baseline, last 20 days', 'Lower is better, so the smallest numbers are at the top.']);
    });

    it('flips the loss axis, and says so last in its legend (#300)', () => {
        const { container } = draw();
        const ticks = yTicks(container);
        const top = ticks.reduce((a, b) => (a.y < b.y ? a : b));
        const bottom = ticks.reduce((a, b) => (a.y > b.y ? a : b));

        expect(top.value).toBeLessThan(bottom.value);
        expect(screen.getByText('Lower is better, so the smallest numbers are at the top.')).toHaveClass('model-legend-note');
    });

    it('keeps its values in a 56px gutter on a wide screen, and on a phone inside the plot, which starts at the card\'s edge (#300)', () => {
        const leftOf = (container) => Number(container.querySelector('.recharts-cartesian-grid-horizontal line').getAttribute('x1'));
        const wide = draw().container;

        expect(leftOf(wide)).toBe(56);

        phoneScreen();

        const phone = draw().container;
        const value = phone.querySelector('.recharts-yAxis .recharts-cartesian-axis-tick-value');

        expect(leftOf(phone)).toBe(0);
        expect(value).toHaveAttribute('stroke', chartColors('light').page);
        expect(value).toHaveAttribute('paint-order', 'stroke');

        wideScreen();
    });

    it('leaves another score\'s axis the right way up, and says higher is better', () => {
        const { container } = draw({ score: 'auc_beats' });
        const ticks = yTicks(container);
        const top = ticks.reduce((a, b) => (a.y < b.y ? a : b));
        const bottom = ticks.reduce((a, b) => (a.y > b.y ? a : b));

        expect(top.value).toBeGreaterThan(bottom.value);
        expect(screen.queryByText(/flipped/)).toBeNull();
        expect(screen.getByText('Higher is better.')).toHaveClass('model-legend-note');
    });
});

describe('the title and the line under it (#300)', () => {
    it('names the score in the title of a model with no holds', () => {
        draw();

        expect(screen.getByRole('heading', { level: 5, name: 'Track record: Loss' })).toBeInTheDocument();
    });

    it('names the hold and the score the chart is drawn on', () => {
        draw({ name: 'pt-options', rows: optionsTrackOf(30), score: 'top10_gain', others: [], hold: 5 });

        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 5-day hold: Top 10 gain' })).toBeInTheDocument();
    });

    it('says under the title the line it is handed: when each day is scored', () => {
        const { container } = draw({ about: trackLine(undefined, null) });

        expect(container.querySelector('.model-card-sub')).toHaveTextContent('The actual predictions the site published each day, scored once that day’s prices are in.');
    });

    it('says nothing under the title where it is handed nothing', () => {
        const { container } = draw();

        expect(container.querySelector('.model-card-sub')).toBeNull();
    });
});

describe('another model of the task', () => {
    it('is offered from a menu of the task\'s other models, none picked to start', () => {
        draw();

        const menu = screen.getByRole('combobox', { name: 'Compare with' });

        expect(within(menu).getAllByRole('option').map((option) => option.textContent))
            .toEqual(['No other model', 'fresh', 'tables']);
        expect(menu).toHaveValue('');
    });

    it('is asked for when picked, and let go when none is', async () => {
        const { onOther, rerender } = draw();

        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Compare with' }), 'tables');
        expect(onOther).toHaveBeenLastCalledWith('tables');

        rerender(
            <ThemeModeContext.Provider value={{ theme: 'light' }}>
                <TrackChart name='pt-gnn' rows={trackOf()} score='loss' others={['tables']} other='tables' otherRows={trackOf()} onOther={onOther} />
            </ThemeModeContext.Provider>
        );
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Compare with' }), '');
        expect(onOther).toHaveBeenLastCalledWith(null);
    });

    it('is drawn as a third line in the first compared color, and named in the legend in the page\'s text', () => {
        const { container } = draw({ other: 'tables', otherRows: trackOf() });

        const lines = [...container.querySelectorAll('.recharts-line-curve')].map((line) => line.getAttribute('stroke'));

        expect(lines).toContain(COMPARE_COLORS[0]);
        expect(within(screen.getByRole('list', { name: 'Legend' })).getByText('tables')).toHaveClass('model-legend-name');
    });

    it('joins each line across the days a model was not scored between its first and its last, beside one scored on them (#315)', () => {
        const every = trackOf(10);
        const { container } = draw({ rows: every.filter((row, at) => at < 3 || at > 5), other: 'tables', otherRows: every });
        const lines = [...container.querySelectorAll('.recharts-line-curve')];

        expect(lines).toHaveLength(3);
        lines.forEach((line) => expect(line.getAttribute('d').match(/M/g)).toHaveLength(1));
        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(7);
    });

    it('still starts a model\'s line on its first day, where the other model was scored before it (#315)', () => {
        const every = trackOf(10);
        const firstX = (line) => Number(/^M\s*(-?[\d.]+)/.exec(line.getAttribute('d'))[1]);
        const { container } = draw({ rows: every.slice(4), other: 'tables', otherRows: every });
        const [, theirs, average] = container.querySelectorAll('.recharts-line-curve');

        expect(theirs).toHaveAttribute('stroke', COMPARE_COLORS[0]);
        expect(firstX(average)).toBeGreaterThan(firstX(theirs));
    });

    it('says so while its record is on its way, and draws no line for it yet', () => {
        const { container } = draw({ other: 'tables', otherRows: undefined });

        expect(screen.getByText('Loading tables’s track record…')).toBeInTheDocument();
        expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
    });

    it('says so when its record could not be had', () => {
        draw({ other: 'tables', otherRows: null });

        expect(screen.getByText('The track record of tables could not be loaded.')).toBeInTheDocument();
    });

    it('offers no menu where the model is the only one of its task', () => {
        draw({ others: [] });

        expect(screen.queryByRole('combobox')).toBeNull();
    });
});

describe('the popup (#300)', () => {
    afterEach(wideScreen);

    it('shows nothing until the chart is pointed at, and nothing under the chart, where a panel had stood', () => {
        const { container } = draw({ rows: trackOf(5) });

        expect(popupIn(container)).toBeNull();
        expect(container.querySelector('.model-readout')).toBeNull();
    });

    it('names the day pointed at, and every value drawn on it as the legend names it', () => {
        const { container } = draw({ rows: trackOf(1), other: 'tables', otherRows: trackOf(1) });

        point(container);

        const tip = popupIn(container);

        expect(tip).toHaveClass('model-tip', 'model-chart-tip');
        expect(tip.querySelector('.model-tip-title')).toHaveTextContent('Tue, Sep 1, 2026');
        expect([...tip.querySelectorAll('.model-tip-name')].map((name) => name.textContent))
            .toEqual(['This day', 'Last day’s average', 'tables, last day', 'Baseline, last day']);
    });

    it('goes once the pointer leaves the chart', () => {
        const { container } = draw({ rows: trackOf(5) });

        point(container);
        expect(popupIn(container)).not.toBeNull();

        fireEvent.mouseLeave(container.querySelector('.recharts-wrapper'));

        expect(popupIn(container)).toBeNull();
    });

    it('marks this model\'s values in its blue, and the baseline\'s dashed in amber', () => {
        const { container } = draw({ rows: trackOf(1) });
        const colors = chartColors('light');

        point(container);

        const rows = [...popupIn(container).querySelectorAll('.model-tip-row')];

        expect(rows[0].querySelector('circle')).toHaveAttribute('fill', colors.better);
        expect(rows[1].querySelector('line')).toHaveAttribute('stroke', colors.better);
        expect(rows[2].querySelector('line')).toHaveAttribute('stroke', colors.baseline);
    });

    it('leaves the baseline out on a day it has none, and shows nothing for a record with no days', () => {
        //
        // the worker averages a first day with no baseline to none
        //
        const rows = trackOf(1).map((row) => ({
            ...row,
            baseline: { ...row.baseline, loss: null },
            baseline_average: { ...row.baseline_average, loss: null },
        }));
        const { container, unmount } = draw({ rows: rows });

        point(container);

        expect(popupIn(container)).not.toHaveTextContent('Baseline');

        unmount();

        const empty = draw({ rows: [] }).container;

        point(empty);

        expect(popupIn(empty)).toBeNull();
    });

    it('opens on a phone for the day tapped, and closes on a second tap on it', () => {
        phoneScreen();

        const { container } = draw({ rows: trackOf(1) });
        const chart = container.querySelector('.recharts-wrapper');

        expect(popupIn(container)).toBeNull();

        tapAt(chart, 300);

        expect(popupIn(container)).toHaveTextContent('Tue, Sep 1, 2026');

        tapAt(chart, 300);

        expect(popupIn(container)).toBeNull();
    });

    it('closes on a phone at a tap anywhere off the chart, and stays at one on it', async () => {
        phoneScreen();

        const { container } = draw({ rows: trackOf(1) });

        //
        // mui listens for a tap off the chart from the tick after it is drawn
        //
        await act(async () => new Promise((done) => setTimeout(done, 0)));

        tapAt(container.querySelector('.recharts-wrapper'), 300);
        fireEvent.click(container.querySelector('.model-chart'));

        expect(popupIn(container)).not.toBeNull();

        fireEvent.click(document.body);

        expect(popupIn(container)).toBeNull();
    });

    it('names a full window as 20 days', () => {
        const { container } = draw({ rows: trackOf(20) });

        point(container, 580);

        expect(within(popupIn(container)).getByText('Last 20 days’ average')).toBeInTheDocument();
    });

    it('says when this model has no score on a day only the other was scored on', () => {
        const { container } = draw({ rows: trackOf(1, '2026-09-02'), other: 'tables', otherRows: trackOf(1, '2026-09-01') });

        point(container, 100);

        const tip = popupIn(container);

        expect(tip).toHaveTextContent('pt-gnn has no score this day');
        expect(within(tip).queryByText('This day')).toBeNull();
    });
});

describe('folding the track record (#253)', () => {
    // a fold is kept, as a reader's is: none is left for the cases after these
    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    const title = () => screen.getByRole('button', { name: 'Track record: Loss' });

    it('is open on a first visit, its title saying so', () => {
        const { container } = draw();

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(container.querySelector('.model-chart')).not.toBeNull();
    });

    it('folds down to its title: the line under it, its legend, the menu, the chart, its popup and its numbers', async () => {
        const { container } = draw({ about: trackLine(undefined, null) });

        expect(container.querySelector('.model-card-sub')).not.toBeNull();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record: Loss' })).toBeInTheDocument();
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(screen.queryByRole('list', { name: 'Legend' })).toBeNull();
        expect(screen.queryByRole('combobox')).toBeNull();
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(popupIn(container)).toBeNull();
        expect(screen.queryByRole('button', { name: 'Show the numbers' })).toBeNull();

        await userEvent.click(title());

        expect(container.querySelector('.model-chart')).not.toBeNull();
        expect(screen.getByRole('combobox')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Show the numbers' })).toBeInTheDocument();
    });

    it('says nothing of another model on its way while folded', async () => {
        const { container } = draw({ other: 'tables', otherRows: undefined });

        await userEvent.click(title());

        expect(container.querySelector('.model-note')).toBeNull();
    });

    it('keeps the fold for the next visit', async () => {
        const { unmount } = draw();

        await userEvent.click(title());
        unmount();

        const { container } = draw();

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-chart')).toBeNull();
    });
});

describe('the numbers', () => {
    it('lists every day, newest first, with the other model where one is drawn', async () => {
        draw({ rows: trackOf(2), other: 'tables', otherRows: trackOf(1) });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, track record' });

        expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Day', 'This day', '20 days', 'tables, 20 days', 'Baseline, 20 days']);

        const rows = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

        expect(rows[0]).toEqual(['Sep 2', '1.610', '1.605', '', '1.660']);
        expect(rows[1]).toEqual(['Sep 1', '1.600', '1.600', '1.600', '1.660']);
    });
});

//
// nights a new version went live, as the page hands them to the chart: `days`,
// each gone live by the next morning, and one that did on `late`, days after
//
const wentOn = (...days) => days.map((day) => ({ day: day, late: null }));
const wentLate = (day, late) => [{ day: day, late: late }];

describe('the nights a new version went live', () => {
    it('stand as a short tick on the foot of the plot, in the color they are handed', () => {
        const { container } = render(<svg><WentLiveTick x1={40} y1={10} y2={200} color='#1c5cab' /></svg>);
        const tick = container.querySelector('line');

        expect(tick).toHaveAttribute('y1', '191');
        expect(tick).toHaveAttribute('y2', '198');
        expect(tick).toHaveAttribute('x1', '40');
        expect(tick).toHaveAttribute('stroke', '#1c5cab');
    });

    it('stand nowhere without a place to stand', () => {
        const { container } = render(<svg><WentLiveTick x1={NaN} y1={10} y2={200} color='#000' /></svg>);

        expect(container.querySelector('line')).toBeNull();
    });

    it('are drawn on each such night the chart has a day for, in the live version\'s green, and named in the legend', () => {
        const rows = trackOf(5);
        const { container } = draw({ rows: rows, wentLive: wentOn(rows[1].day, rows[3].day, '2025-01-02') });

        expect(container.querySelectorAll('.model-went-live')).toHaveLength(2);
        expect(container.querySelector('.model-went-live')).toHaveAttribute('stroke', chartColors('light').live);
        expect(within(screen.getByRole('list', { name: 'Legend' })).getByText('New version went live')).toBeInTheDocument();
    });

    it('leave the legend alone where there are none', () => {
        const { container } = draw({ wentLive: wentOn('2025-01-02') });

        expect(container.querySelector('.model-went-live')).toBeNull();
        expect(screen.queryByText('New version went live')).toBeNull();
    });

    it('are named in the popup of their night (#300)', () => {
        const rows = trackOf(1);
        const { container } = draw({ rows: rows, wentLive: wentOn(rows[0].day) });

        point(container);

        expect(popupIn(container).querySelector('.model-tip-foot')).toHaveTextContent(/^A new version went live this night$/);
    });

    it('say the date in the popup where the run was days late, as the Live version card says it (#384)', () => {
        const rows = trackOf(1, '2026-12-24');
        const { container } = draw({ rows: rows, wentLive: wentLate('2026-12-24', '2026-12-27') });

        point(container);

        expect(popupIn(container)).toHaveTextContent('Dec 24');
        expect(popupIn(container).querySelector('.model-tip-foot')).toHaveTextContent(/^A new version went live on Sun Dec 27$/);
    });

    it('share the popup\'s note with a day this model has no score', () => {
        const mine = trackOf(1, '2026-09-02');
        const { container } = draw({ rows: mine, other: 'tables', otherRows: trackOf(1, '2026-09-01'), wentLive: wentOn('2026-09-01') });

        point(container, 100);

        expect(popupIn(container).querySelector('.model-tip-foot'))
            .toHaveTextContent('pt-gnn has no score this day · A new version went live this night');
    });

    it('get a column of the table', async () => {
        const rows = trackOf(2);

        draw({ rows: rows, wentLive: wentOn(rows[0].day) });
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, track record' });
        const cells = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').pop().textContent);

        expect(within(table).getAllByRole('columnheader').pop()).toHaveTextContent('New version');
        expect(cells).toEqual(['', 'went live']);
    });

    it('say the date in the table too where the run was days late (#384)', async () => {
        const rows = trackOf(2, '2026-12-23');

        draw({ rows: rows, wentLive: wentOn('2026-12-23').concat(wentLate('2026-12-24', '2026-12-27')) });
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, track record' });
        const cells = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').pop().textContent);

        expect(cells).toEqual(['went live Dec 27', 'went live']);
    });
});

describe('the days whose score took the live version down (#263)', () => {
    //
    // a track record of five days, the fourth of them the day whose score set
    // off the check of each day on its own, five in a row
    //
    function takenDown() {
        const rows = trackOf(5);

        rows[3] = { ...rows[3], down_days: 1, down_in_a_row: 5 };

        return rows;
    }

    it('stand as a short tick on the foot of the plot, in the worse color, apart from the went-live ticks', () => {
        const { container } = render(<svg><TakenDownTick x1={40} y1={10} y2={200} color='#d03b3b' /></svg>);
        const tick = container.querySelector('line');

        expect(tick).toHaveClass('model-taken-down');
        expect(tick).not.toHaveClass('model-went-live');
        expect(tick).toHaveAttribute('y1', '191');
        expect(tick).toHaveAttribute('y2', '198');
        expect(tick).toHaveAttribute('stroke', '#d03b3b');
    });

    it('are drawn on the day the record says, beside a went-live tick, and named in the legend', () => {
        const rows = takenDown();
        const { container } = draw({ rows: rows, wentLive: wentOn(rows[1].day) });

        expect(container.querySelectorAll('.model-taken-down')).toHaveLength(1);
        expect(container.querySelector('.model-taken-down')).toHaveAttribute('stroke', chartColors('light').worse);
        expect(container.querySelectorAll('.model-went-live')).toHaveLength(1);
        expect(within(screen.getByRole('list', { name: 'Legend' })).getByText('Live version taken down')).toBeInTheDocument();
    });

    it('name the check in the popup of their day (#300)', () => {
        const rows = takenDown().slice(0, 4);
        const { container } = draw({ rows: rows });

        point(container, 586);

        expect(popupIn(container).querySelector('.model-tip-foot'))
            .toHaveTextContent('Live version taken down: worse than the baseline 5 scored days in a row');
    });

    it('get a column of the table, saying the check', async () => {
        draw({ rows: takenDown() });
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, track record' });
        const cells = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').pop().textContent);

        expect(within(table).getAllByRole('columnheader').pop()).toHaveTextContent('Taken down');
        expect(cells).toEqual(['', 'worse than the baseline 5 scored days in a row', '', '', '']);
    });

    it('leave the chart, its legend and its table alone where no day took one down', async () => {
        const { container } = draw({ rows: trackOf(5) });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(container.querySelector('.model-taken-down')).toBeNull();
        expect(screen.queryByText('Live version taken down')).toBeNull();
        expect(screen.queryByRole('columnheader', { name: 'Taken down' })).toBeNull();
    });
});

describe('an options model\'s holds (#279)', () => {
    afterEach(wideScreen);

    //
    // thirty days from Sep 1, the last four without their 5-day results and the
    // last nineteen without their 20-day ones
    //
    const rows = optionsTrackOf(30);

    function held(props = {}) {
        return draw({ name: 'pt-options', rows: rows, score: 'loss', others: [], hold: 5, ...props });
    }

    it('read the hold\'s columns of the score, its own and its baseline\'s', () => {
        const points = trackPoints('pt-options', rows, null, undefined, 'top10_gain', 5);

        expect(points[0]).toMatchObject({ single: rows[0].score.top10_gain_5d, average: rows[0].average.top10_gain_5d });
        expect(points[25].baseline).toBeCloseTo(rows[25].baseline_average.top10_gain_5d);
    });

    it('have no point on a day whose result on the hold is not in yet, though its 20-day average has days before it', () => {
        const points = trackPoints('pt-options', rows, null, undefined, 'loss', 5);

        expect(rows[29].average.loss_5d).not.toBeNull();
        points.slice(26).forEach((point) => expect(point).toMatchObject({ single: null, average: null, baseline: null }));
        expect(points[25].single).not.toBeNull();
        expect(trackPoints('pt-options', rows, null, undefined, 'loss', 20).filter((point) => point.single !== null)).toHaveLength(11);
    });

    it('read the plain columns with no hold, as a stock model\'s are', () => {
        const points = trackPoints('pt-options', rows, null, undefined, 'loss');

        expect(points[29]).toMatchObject({ single: rows[29].score.loss, average: rows[29].average.loss });
    });

    it('draw another options model on the same hold, and a stock model on its own score, which has no holds', () => {
        const theirs = optionsTrackOf(30, '2026-09-01', () => 0.9);
        const stock = withTop10(trackOf(30));

        expect(trackPoints('pt-options', rows, 'other', theirs, 'loss', 5)[3].other).toBe(theirs[3].average.loss_5d);
        expect(trackPoints('pt-options', rows, 'pt-gnn', stock, 'top10_gain', 5)[3].other).toBe(stock[3].average.top10_gain);
    });

    it('draw a dot only for each day whose result is in', () => {
        const { container } = held();

        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(26);
    });

    it('say each day is scored once the hold\'s sell day is in, and name the hold the title, the chart and its table are on (#300)', async () => {
        const task = { id: 'options', scores: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'] };
        const { container } = held({ about: trackLine(task, 5) });

        expect(screen.getByText('The actual predictions the site published each day, scored once the 5-day hold’s sell day is in, 6 trading days later. The newest days aren’t in yet.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 5-day hold: Loss' })).toBeInTheDocument();
        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Loss on the 5-day hold of pt-options and the know-nothing baseline/));

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(screen.getByRole('table', { name: 'Loss on the 5-day hold, track record' })).toBeInTheDocument();
    });

    it('name in the popup a day whose result is in, and say of a newer one that it is not in yet (#300)', () => {
        //
        // a chart drawn for each, as recharts takes a second move of the pointer
        // in one tick at the next
        //
        const { container, unmount } = held();

        point(container, 300);

        expect(within(popupIn(container)).getByText('This day')).toBeInTheDocument();
        expect(popupIn(container).querySelector('.model-tip-foot')).toBeNull();

        unmount();

        const newer = held().container;

        point(newer, 586);

        expect(popupIn(newer).querySelector('.model-tip-foot')).toHaveTextContent('pt-options’s 5-day result for this day is not in yet');
        expect(within(popupIn(newer)).queryByText('This day')).toBeNull();
    });

    it('lay a light band over the newest days not in yet, on a longer hold too (#300)', () => {
        const { container } = held();

        expect(container.querySelector('.model-not-in')).toHaveTextContent('Not in yet: newest 4 days');
        expect(within(screen.getByRole('list', { name: 'Legend' })).getByText('Not in yet')).toBeInTheDocument();
    });

    it('lay none over the 1-day hold, whose every day is in', () => {
        const { container } = held({ hold: 1 });

        expect(container.querySelector('.model-not-in')).toBeNull();
        expect(within(screen.getByRole('list', { name: 'Legend' })).queryByText('Not in yet')).toBeNull();
    });

    it('leave a stock model\'s line and title as they were, naming no hold', () => {
        draw({ about: trackLine(undefined, null) });

        expect(screen.getByText('The actual predictions the site published each day, scored once that day’s prices are in.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 5, name: 'Track record: Loss' })).toBeInTheDocument();
    });
});

describe('the days each average takes in, the listing\'s average_days (#293)', () => {
    //
    // a record whose averages each take in as many days as the worker counts over
    // a listing of 30: every day so far, up to 30
    //
    const counted = (count) => trackOf(count).map((row, at) => {
        const counts = { loss: Math.min(at + 1, 30) };

        return { ...row, average_counts: counts, baseline_average_counts: counts };
    });

    //
    // the popup of the newest day (#300)
    //
    const newest = (container) => {
        point(container, 586);

        return within(popupIn(container));
    };

    it('name a full window by them, and one still filling by its own days', () => {
        const full = draw({ rows: counted(32), days: 30 }).container;

        expect(newest(full).getByText('Last 30 days’ average')).toBeInTheDocument();
        expect(newest(full).getByText('Baseline, last 30 days')).toBeInTheDocument();

        const filling = draw({ rows: counted(25), days: 30 }).container;

        expect(newest(filling).getByText('Last 25 days’ average')).toBeInTheDocument();
        expect(newest(filling).getByText('Baseline, last 25 days')).toBeInTheDocument();
    });

    it('name the other model\'s line by its own days, and by them once it has that many (#363)', () => {
        const { container } = draw({ rows: counted(32), other: 'tables', otherRows: counted(32).slice(30), days: 30 });

        expect(newest(container).getByText('Last 30 days’ average')).toBeInTheDocument();
        expect(newest(container).getByText('tables, last 30 days')).toBeInTheDocument();

        const fewer = draw({ rows: counted(32), other: 'tables', otherRows: trackOf(2, '2026-10-13'), days: 30 }).container;

        expect(newest(fewer).getByText('tables, last 2 days')).toBeInTheDocument();
    });

    it('are said in the legend and to a screen reader (#300)', () => {
        const { container } = draw({ days: 30 });
        const legend = within(screen.getByRole('list', { name: 'Legend' }));

        expect(legend.getByText('Last 30 days’ average')).toBeInTheDocument();
        expect(legend.getByText('Baseline, last 30 days')).toBeInTheDocument();
        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringContaining('as averages of the last 30 days, with single days as dots'));
    });

    it('head the table\'s columns', async () => {
        draw({ rows: counted(2), other: 'tables', otherRows: counted(1), days: 30 });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(within(screen.getByRole('table', { name: 'Loss, track record' })).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Day', 'This day', '30 days', 'tables, 30 days', 'Baseline, 30 days']);
    });

    it('are 20 where the chart is handed none', () => {
        const { container } = draw({ rows: trackOf(25) });

        expect(newest(container).getByText('Last 20 days’ average')).toBeInTheDocument();
        expect(within(screen.getByRole('list', { name: 'Legend' })).getByText('Last 20 days’ average')).toBeInTheDocument();
    });
});

describe('the model\'s own baseline (#263)', () => {
    it('is drawn from its own record, and the other model\'s baseline is not drawn', () => {
        const { container } = draw({ rows: trackOf(2, '2026-09-01', undefined, () => 1.7), other: 'tables', otherRows: trackOf(2) });

        point(container, 586);

        const baseline = [...popupIn(container).querySelectorAll('.model-tip-row')]
            .find((row) => row.textContent.startsWith('Baseline'));

        expect(baseline.querySelector('.model-tip-value')).toHaveTextContent('1.700');
        expect([...container.querySelectorAll('.recharts-line-curve')]
            .filter((line) => line.getAttribute('stroke-dasharray'))).toHaveLength(1);
    });
});

describe('a stock model\'s holds and Combined, from format 5 on (#300)', () => {
    //
    // thirty days from Sep 1, the last five without their 5-day results, and
    // none with a 20-day result, or a combined score, but where a case says
    //
    const rows = heldTrackOf(30);

    it('read Combined\'s columns, the three holds\' average', () => {
        const all = heldTrackOf(30, { notIn: 0, twenty: 30 });
        const points = trackPoints('tables-gnn', all, null, undefined, 'loss', 'combined');

        expect(points[29]).toMatchObject({ single: all[29].score.loss_combined, average: all[29].average.loss_combined });
        expect(points[29].baseline).toBeCloseTo(all[29].baseline_average.loss_combined);
    });

    it('read a hold\'s columns of loss\'s parts and the AUCs, as of loss', () => {
        const points = trackPoints('tables-gnn', rows, null, undefined, 'auc_beats', 5);

        expect(points[10]).toMatchObject({ single: rows[10].score.auc_beats_5d, average: rows[10].average.auc_beats_5d });
        expect(points[29]).toMatchObject({ single: null, average: null, baseline: null });
    });

    it('lay the band over the newest days whose 5-day result is not in yet, and say how many', () => {
        const { container } = draw({ name: 'tables-gnn', rows: rows, others: [], hold: 5 });

        expect(container.querySelector('.model-not-in')).toHaveTextContent('Not in yet: newest 5 days');
        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(25);
    });

    it('name Combined the chart is on, and say of a day not in yet that its combined score is not', () => {
        const all = heldTrackOf(30, { twenty: 26 });
        const { container } = draw({ name: 'tables-gnn', rows: all, others: [], hold: 'combined' });

        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Loss on the combined score of tables-gnn/));

        point(container, 586);

        expect(popupIn(container).querySelector('.model-tip-foot')).toHaveTextContent('tables-gnn’s combined score for this day is not in yet');
    });

    it('draw another stock model of format 5 on the hold, and one before it on its plain scores', () => {
        const theirs = heldTrackOf(30, { loss: () => 1.7 });

        expect(trackPoints('tables-gnn', rows, 'pt-gnn', theirs, 'loss', 5)[3].other).toBe(theirs[3].average.loss_5d);
        expect(trackPoints('tables-gnn', rows, 'old', trackOf(30), 'loss', 5)[3].other).toBe(trackOf(30)[3].average.loss);
    });
});

describe('tables-gnn-prices\' track record, on the size of the move (#361)', () => {
    //
    // 23 days from Fri Dec 11, beside tables-gnn's 66 from Mon Oct 12 to the same
    // last day, each record with the columns of its task's every hold
    //
    const RECORDS = pricesRecordsOf();
    const PRICES = {
        name: 'tables-gnn-prices',
        rows: RECORDS['tables-gnn-prices'],
        score: 'move_pinball',
        others: ['pt-gnn', 'tables-gnn', 'tables-gnn-rates'],
    };
    const BESIDE = { ...PRICES, other: 'tables-gnn', otherRows: RECORDS['tables-gnn'] };
    const strokes = (container) => [...container.querySelectorAll('.recharts-line-curve')].map((line) => line.getAttribute('stroke'));

    //
    // the record with `down` on its newest day, whose score set off a check of the
    // 1-day hold, as the api names the one it runs on
    //
    const takenDown = (down) => PRICES.rows.map((row, at) => (at === 22 ? { ...row, down_hold: 1, ...down } : row));

    it('is titled by the score, naming no hold, and drawn beside the baseline with the smallest numbers at the top', () => {
        const { container } = draw(PRICES);
        const colors = chartColors('light');
        const ticks = yTicks(container).sort((a, b) => a.y - b.y);

        expect(screen.getByRole('heading', { level: 5, name: 'Track record: Size of the move' })).toBeInTheDocument();
        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(23);
        expect(strokes(container)).toEqual([colors.baseline, colors.better]);
        expect(ticks[0].value).toBeLessThan(ticks[ticks.length - 1].value);
        expect(screen.getByText('Lower is better, so the smallest numbers are at the top.')).toHaveClass('model-legend-note');
        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Size of the move of tables-gnn-prices and the know-nothing baseline, as averages of the last 20 days, with single days as dots. The numbers are in the table below.'
        );
    });

    it('has tables-gnn drawn beside it on the same score, and says it has none itself on a day before its first', () => {
        const { container, unmount } = draw(BESIDE);
        const colors = chartColors('light');

        expect(strokes(container)).toEqual([colors.baseline, COMPARE_COLORS[0], colors.better]);

        point(container, 586);

        expect(rowsIn(popupIn(container))).toEqual([
            ['This day', '0.262'],
            ['Last 20 days’ average', '0.261'],
            ['tables-gnn, last 20 days', '0.262'],
            ['Baseline, last 20 days', '0.264'],
        ]);

        unmount();

        const before = draw(BESIDE).container;

        point(before, 100);

        expect(rowsIn(popupIn(before))).toEqual([['tables-gnn, last 6 days', '0.262']]);
        expect(popupIn(before).querySelector('.model-tip-foot')).toHaveTextContent('tables-gnn-prices has no score this day');
    });

    it('lists both in its numbers', async () => {
        draw(BESIDE);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Size of the move, track record' })).getAllByRole('row')
            .map((row) => [...row.children].map((cell) => cell.textContent));

        expect(rows[0]).toEqual(['Day', 'This day', '20 days', 'tables-gnn, 20 days', 'Baseline, 20 days']);
        expect(rows[1]).toEqual(['Jan 14', '0.262', '0.261', '0.262', '0.264']);
        expect(rows).toHaveLength(67);
    });

    it('draws nothing of another model whose record has no size of the move, or no averages', () => {
        const without = RECORDS['tables-gnn'].map(({ day, score }) => ({ day: day, score: score }));
        const { container } = draw({ ...PRICES, other: 'old', otherRows: trackOf(23, '2026-12-11') });

        point(container, 586);

        expect(rowsIn(popupIn(container)).map(([name]) => name)).toEqual(['This day', 'Last 20 days’ average', 'Baseline, last 20 days']);
        expect(trackPoints(PRICES.name, PRICES.rows, 'tables-gnn', without, 'move_pinball').every((each) => each.other === null)).toBe(true);
    });

    it('names no hold in why a version was taken down, in its popup and its numbers', async () => {
        const { container } = draw({ ...PRICES, rows: takenDown({ down_days: 1, down_in_a_row: 5 }) });

        point(container, 586);

        expect(popupIn(container).querySelector('.model-tip-foot').textContent)
            .toBe('Live version taken down: worse than the baseline 5 scored days in a row');

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(within(screen.getByRole('table')).getAllByRole('row')[1].lastChild.textContent).toBe('worse than the baseline 5 scored days in a row');
    });

    it('names none for a check of an average either, and still names it for a model with more holds', () => {
        const down = takenDown({ down_days: 5, down_in_a_row: 10 });
        const reason = (props) => {
            const { container, unmount } = draw({ ...PRICES, rows: down, ...props });

            point(container, 586);

            const text = popupIn(container).querySelector('.model-tip-foot').textContent;

            unmount();

            return text;
        };

        expect(reason()).toBe('Live version taken down: its 5-day average was worse than the baseline’s 10 days in a row');
        expect(reason({ name: 'tables-gnn' })).toBe('Live version taken down: its 1-day hold’s 5-day average was worse than the baseline’s 10 days in a row');
    });
});

describe('tables-minutes\' track record, on its holds of minutes (#361)', () => {
    //
    // 17 days from Thu Nov 12, the 5-minute hold's in the plain columns
    //
    const MINUTES = { name: 'tables-minutes', rows: minutesTrackOf(), others: [] };

    it.each([
        ['5m', '5-minute hold', '1.385', '1.385', '1.386'],
        ['15m', '15-minute hold', '1.387', '1.387', '1.387'],
        ['30m', '30-minute hold', '1.389', '1.389', '1.388'],
    ])('is drawn on the hold picked, %s, and named for it, with the days its average takes in', async (hold, name, single, average, baseline) => {
        const { container } = draw({ ...MINUTES, hold: hold, about: trackLine({ id: 'next-5-minutes' }, hold) });

        expect(screen.getByRole('heading', { level: 5, name: `Track record, ${name}: Loss` })).toBeInTheDocument();
        expect(screen.getByText('The actual predictions the site published each day, scored once that day’s minutes are in.')).toHaveClass('model-card-sub');
        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringContaining(`Loss on the ${name} of tables-minutes and the know-nothing baseline`));
        expect(container.querySelectorAll('.model-day-dot')).toHaveLength(17);
        expect(container.querySelector('.model-not-in')).toBeNull();

        point(container, 586);

        expect(rowsIn(popupIn(container))).toEqual([
            ['This day', single],
            ['Last 17 days’ average', average],
            ['Baseline, last 17 days', baseline],
        ]);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const newest = within(screen.getByRole('table', { name: `Loss on the ${name}, track record` })).getAllByRole('row')[1];

        expect([...newest.children].map((cell) => cell.textContent)).toEqual(['Dec 7', single, average, baseline]);
    });

    it.each(['5m', '15m', '30m'])('says it has no score on a day only another model has, not that its %s result is on its way', (hold) => {
        const { container } = draw({
            ...MINUTES,
            hold: hold,
            score: 'top10_gain',
            others: ['tables-gnn'],
            other: 'tables-gnn',
            otherRows: pricesRecordsOf(0)['tables-gnn'],
        });

        point(container, 100);

        expect(rowsIn(popupIn(container))).toEqual([['tables-gnn, last 4 days', '0.12%']]);
        expect(popupIn(container).querySelector('.model-tip-foot').textContent).toBe('tables-minutes has no score this day');
    });
});

describe('notIn, the newest days a hold\'s result is not in for (#300)', () => {
    it('counts the days after the last one in, and is none for no hold or where every one is in', () => {
        const on = (hold) => trackPoints('tables-gnn', heldTrackOf(30), null, undefined, 'loss', hold);
        const points = on(5);

        expect(notIn(points)).toEqual({ from: points[24].day, to: points[29].day, steps: 5, count: 5 });
        expect(notIn(on(null))).toBeNull();
        expect(notIn(on(1))).toBeNull();
        expect(notIn(on(20))).toBeNull();
    });

    it('counts only this model\'s own days, not one only the other model has', () => {
        const mine = heldTrackOf(10);
        const theirs = trackOf(11);
        const points = trackPoints('tables-gnn', mine, 'pt-gnn', theirs, 'loss', 5);

        expect(notIn(points)).toMatchObject({ steps: 6, count: 5 });
    });

    it('is none where only the other model\'s days come after this one\'s last', () => {
        const points = trackPoints('tables-gnn', heldTrackOf(10, { notIn: 0 }), 'pt-gnn', trackOf(11), 'loss', 5);

        expect(notIn(points)).toBeNull();
    });

    it('is none for 5-minute moves, whose results all come in with the day (#363)', () => {
        const rows = minutesTrackOf().map((row, at) => (at === 16 ? { ...row, score: { ...row.score, loss_30m: null } } : row));
        const points = trackPoints('tables-minutes', rows, null, undefined, 'loss', '30m');

        expect(points[16]).toMatchObject({ single: null, waiting: false });
        expect(notIn(points)).toBeNull();
    });
});

describe('a record whose results started late, as the live ones\' did (#363)', () => {
    //
    // forty days from Sep 1: the first 5-day result the 16th day's, the last the
    // 35th's, and the top 10's from the 7th day
    //
    const rows = heldTrackOf(40, { five: 15, top: 6 });
    const HELD = { name: 'tables-gnn', rows: rows, others: ['pt-gnn'], hold: 5 };

    //
    // the popup of the day at `at`, counted from 0, of `count` on the chart: its
    // rows' names, and what it says under them
    //
    const said = (props, at, count = 40) => {
        const { container, unmount } = draw({ ...HELD, ...props });

        point(container, 56 + (at * 532) / (count - 1));

        const tip = popupIn(container);
        const foot = tip.querySelector('.model-tip-foot');
        const read = { names: rowsIn(tip).map(([name]) => name), foot: foot ? foot.textContent : null };

        unmount();

        return read;
    };

    it.each([
        ['the first 5-day result', 15, 'Last day’s average', 'Baseline, last day'],
        ['the third', 17, 'Last 3 days’ average', 'Baseline, last 3 days'],
        ['the twentieth', 34, 'Last 20 days’ average', 'Baseline, last 20 days'],
    ])('says how many days each average takes in, on the day of %s', (label, at, average, baseline) => {
        expect(said({}, at)).toEqual({ names: ['This day', average, baseline], foot: null });
    });

    it('counts a score added later from its own first day, on a hold every day has a result on', () => {
        const onGain = (at) => said({ hold: 1, score: 'top10_gain' }, at);

        expect(onGain(6)).toEqual({ names: ['This day', 'Last day’s average', 'Baseline, last day'], foot: null });
        expect(onGain(39).names).toEqual(['This day', 'Last 20 days’ average', 'Baseline, last 20 days']);
        expect(onGain(5)).toEqual({ names: [], foot: 'tables-gnn has no score this day' });
    });

    it('says an early day has no score, as its result will never come in, and a newest one that it is not in yet', () => {
        expect(said({}, 0)).toEqual({ names: [], foot: 'tables-gnn has no score this day' });
        expect(said({}, 14).foot).toBe('tables-gnn has no score this day');
        expect(said({}, 35)).toEqual({ names: [], foot: 'tables-gnn’s 5-day result for this day is not in yet' });
        expect(said({}, 39).foot).toBe('tables-gnn’s 5-day result for this day is not in yet');
    });

    it('shows a day\'s popup where it draws nothing, so its note can be read, as on a day it draws on', () => {
        [0, 15, 35].forEach((at) => {
            const { container, unmount } = draw(HELD);

            point(container, 56 + (at * 532) / 39);

            expect(popupIn(container)).toBeVisible();
            unmount();
        });
    });

    it('lays its band over the newest days alone', () => {
        const { container } = draw(HELD);

        expect(container.querySelector('.model-not-in')).toHaveTextContent('Not in yet: newest 5 days');
    });

    it('says every day\'s is not in yet, while the hold has no result at all', () => {
        const none = heldTrackOf(8, { notIn: 8 });

        expect(said({ rows: none }, 0, 8).foot).toBe('tables-gnn’s 5-day result for this day is not in yet');
        expect(said({ rows: none }, 7, 8).foot).toBe('tables-gnn’s 5-day result for this day is not in yet');
    });

    it('says a day among the newest that only the other model has is one this model has no score on, and does not count it', () => {
        const mine = rows.filter((row, at) => at !== 37);
        const beside = { name: 'pt-gnn', rows: mine, others: ['tables-gnn'], other: 'tables-gnn', otherRows: rows };

        expect(said(beside, 36).foot).toBe('pt-gnn’s 5-day result for this day is not in yet');
        expect(said(beside, 37).foot).toBe('pt-gnn has no score this day');
        expect(notIn(trackPoints('pt-gnn', mine, 'tables-gnn', rows, 'loss', 5))).toMatchObject({ steps: 5, count: 4 });
    });

    it('ends the other model\'s line at its own last result, and counts that model\'s own days', () => {
        const points = trackPoints('pt-gnn', heldTrackOf(40, { notIn: 2 }), 'tables-gnn', rows, 'loss', 5);

        expect(points[34].other).toBe(rows[34].average.loss_5d);
        expect(points[34].otherDays).toBe(20);
        expect(points[15].otherDays).toBe(1);
        points.slice(35).forEach((each) => expect(each).toMatchObject({ other: null, otherDays: null }));
        expect(points[37].single).not.toBeNull();
        expect(said({ name: 'pt-gnn', rows: heldTrackOf(40, { notIn: 2 }), other: 'tables-gnn', otherRows: rows }, 15).names)
            .toEqual(['This day', 'Last 16 days’ average', 'tables-gnn, last day', 'Baseline, last 16 days']);
    });

    it('still draws another model with no such hold to its newest day', () => {
        const points = trackPoints('tables-gnn', rows, 'old', trackOf(40), 'loss', 5);

        expect(points[39]).toMatchObject({ other: trackOf(40)[39].average.loss, otherDays: 20 });
    });

    it('keeps the legend and the table named by the listing\'s days', async () => {
        draw(HELD);

        expect(within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem').map((item) => item.textContent).slice(0, 3))
            .toEqual(['Each day', 'Last 20 days’ average', 'Baseline, last 20 days']);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Day', 'This day', '20 days', 'Baseline, 20 days']);
    });
});

describe('NotInBand (#300)', () => {
    const band = (props) => render(
        <svg>
            <NotInBand x={400} y={12} width={100} height={200} steps={5} count={5} color='#777' ink='#555' {...props} />
        </svg>
    );

    it('starts halfway past the last day in, and says at its top how many days it lies over', () => {
        const { container } = band();

        expect(container.querySelector('rect')).toHaveAttribute('x', '410');
        expect(container.querySelector('line')).toHaveAttribute('x1', '410');
        expect(container.querySelector('text')).toHaveTextContent('Not in yet: newest 5 days');
    });

    it('says a single day as a day, and sets a label wider than the band against the plot\'s edge', () => {
        const { container } = band({ width: 20, steps: 1, count: 1 });

        expect(container.querySelector('text')).toHaveTextContent('Not in yet: newest 1 day');
        expect(container.querySelector('text')).toHaveAttribute('text-anchor', 'end');
        expect(container.querySelector('text')).toHaveAttribute('x', '416');
    });

    it('centers a label its band has room for', () => {
        const { container } = band({ width: 300, steps: 10 });

        expect(container.querySelector('text')).toHaveAttribute('text-anchor', 'middle');
    });

    it('draws nothing without a place to stand', () => {
        const { container } = band({ x: undefined });

        expect(container.querySelector('rect')).toBeNull();
    });
});

describe('TrackNone (#300)', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    it('heads the card with the title it is handed, and says in place of the chart, on a light tint, when results come in', () => {
        const { container } = render(<TrackNone title='Track record, 20-day hold: Loss' message='No 20-day results yet.' />);

        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 20-day hold: Loss' })).toBeInTheDocument();
        expect(container.querySelector('.model-track-none')).toHaveTextContent('No 20-day results yet.');
        expect(container.querySelector('.model-chart')).toBeNull();
    });

    it('is headed Track record where it is handed no title', () => {
        render(<TrackNone message='No 5-day results yet.' />);

        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
    });

    it('folds down to its title, as the chart\'s card does', async () => {
        const { container } = render(<TrackNone title='Track record, combined: Loss' message='No combined scores yet.' />);

        await userEvent.click(screen.getByRole('button', { name: 'Track record, combined: Loss' }));

        expect(screen.getByRole('button', { name: 'Track record, combined: Loss' })).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-track-none')).toBeNull();
    });
});

describe('ShadedBand (#350)', () => {
    const band = (props) => render(
        <svg>
            <ShadedBand x={400} y={12} width={100} height={200} color='#777' ink='#333' {...props} />
        </svg>
    );

    it('lines the side toward the chart\'s other months, and centers its name at its foot', () => {
        const { container } = band({ label: 'Not in yet', foot: true, className: 'model-not-in' });
        const name = container.querySelector('text');

        expect(container.querySelector('g')).toHaveClass('model-not-in');
        expect(container.querySelector('rect')).toHaveAttribute('fill-opacity', '0.12');
        expect(container.querySelector('line')).toHaveAttribute('x1', '400');
        expect(name).toHaveTextContent('Not in yet');
        expect(name).toHaveAttribute('x', '450');
        expect(name).toHaveAttribute('y', '202');
        expect(name).toHaveAttribute('text-anchor', 'middle');
        expect(name).toHaveAttribute('fill', '#333');
    });

    it('lines its right side over the days before the others, and names them at its top', () => {
        const { container } = band({ label: 'Before the rates', edge: 'right', width: 150 });

        expect(container.querySelector('line')).toHaveAttribute('x1', '550');
        expect(container.querySelector('text')).toHaveAttribute('y', '26');
        expect(container.querySelector('text')).toHaveAttribute('text-anchor', 'middle');
    });

    it('sets a name too wide for it in from its far side', () => {
        const right = band({ label: 'Not in yet', width: 40 }).container.querySelector('text');
        const left = band({ label: 'Before the rates', edge: 'right', width: 40 }).container.querySelector('text');

        expect(right).toHaveAttribute('text-anchor', 'end');
        expect(right).toHaveAttribute('x', '436');
        expect(left).toHaveAttribute('text-anchor', 'start');
        expect(left).toHaveAttribute('x', '404');
    });

    it('draws no name without one, and nothing without a place to stand', () => {
        expect(band().container.querySelector('text')).toBeNull();
        expect(band({ x: undefined }).container.querySelector('rect')).toBeNull();
    });
});

//
// six monthly retrains of tables-housing (#350), October 2026 to March 2027:
// October's and November's went live, December's to February's were kept
// back, and March's went live -- a month past its track record's newest, so
// scored on no hold yet
//
const RETRAINS = ['ahead_of_baseline', 'behind_carried', 'behind_no_change', 'same_for_every_zip', 'ahead_of_baseline'];

describe('monthPoints and monthsNotIn (#350)', () => {
    it('lay out every month from the first scored to the newest attempt\'s, each with its losses on the hold', () => {
        const points = monthPoints(housingTrackOf(), '3m', housingHistoryOf(RETRAINS));

        expect(points.map((point) => point.month)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01', '2027-03-01']);
        expect(points[0]).toEqual({ month: '2026-10-01', model: 0.0123, noChange: 0.0141, carried: 0.0117, zips: 25488, went: true });
        expect(points[3]).toEqual({ month: '2027-01-01', model: null, noChange: null, carried: null, zips: null, went: false });
        expect(points[5]).toEqual({ month: '2027-03-01', model: null, noChange: null, carried: null, zips: null, went: true });
        expect(monthsNotIn(points)).toEqual(['2027-01-01', '2027-02-01', '2027-03-01']);
    });

    it('read a month hold\'s own columns, the 1-month hold\'s the plain ones', () => {
        const points = monthPoints(housingTrackOf(), '1m', housingHistoryOf());

        expect(points[4]).toEqual({ month: '2027-02-01', model: 0.0044, noChange: 0.0053, carried: 0.0046, zips: 26418, went: null });
        expect(monthsNotIn(points)).toEqual([]);
    });

    it('mark no month went live or kept back without a history, and leave off a night with no month', () => {
        const rows = housingTrackOf(2);

        expect(monthPoints(rows, '1m').map((point) => point.went)).toEqual([null, null]);
        expect(monthPoints(rows, '1m', [{ month: null, went_live: true }, { month: 'soon', went_live: true }]).map((point) => point.month))
            .toEqual(['2026-10-01', '2026-11-01']);
    });

    it('have no months for a record with none', () => {
        expect(monthPoints([], '1m', housingHistoryOf())).toEqual([]);
    });
});

describe('monthScale (#350)', () => {
    it('runs from a round number under the lowest loss to one over the highest, a step past a line on its edge', () => {
        expect(monthScale([0.004, 0.0044, null, 0.0053])).toEqual({ domain: [0.0035, 0.0055], ticks: [0.0035, 0.004, 0.0045, 0.005, 0.0055] });
    });

    it('takes no step more where the lines stand clear of its ends', () => {
        expect(monthScale([0.0042, 0.0058])).toEqual({ domain: [0.004, 0.006], ticks: [0.004, 0.0045, 0.005, 0.0055, 0.006] });
    });

    it('steps no finer than a loss prints, for losses alike, none, or nothing to draw', () => {
        expect(monthScale([0.0042, 0.0042])).toEqual({ domain: [0.004, 0.0044], ticks: [0.004, 0.0042, 0.0044] });
        expect(monthScale([0, 0])).toEqual({ domain: [0, 0.0001], ticks: [0, 0.0001] });
        expect(monthScale([])).toEqual({ domain: [0, 0.0001], ticks: [0, 0.0001] });
    });
});

describe('monthLine (#350)', () => {
    const month = { month: '2027-02-01', model: 0.0044, noChange: 0.0053, carried: 0.0046, zips: 26418, went: true };

    it('gives a scored month\'s losses to four places, its ZIP codes, and that a new version went live', () => {
        expect(monthLine(month, 'tables-housing', '1m', HOUSING_TASK)).toBe(
            'Made with Feb 2027’s values, scored against Mar 2027’s: tables-housing 0.0044, no change 0.0053, last month’s change carried forward 0.0046, over 26,418 ZIP codes. A new version went live that month.'
        );
    });

    it('says the version in charge made a month whose attempt was kept back, and nothing of one with none', () => {
        expect(monthLine({ ...month, went: false }, 'tables-housing', '3m', HOUSING_TASK))
            .toMatch(/scored against May 2027’s: .* The version in charge made it: that month’s attempt was kept back\.$/);
        expect(monthLine({ ...month, went: null }, 'tables-housing', '1m', HOUSING_TASK)).toMatch(/ZIP codes\.$/);
    });

    it('leaves out a simple guess or a count of ZIP codes it does not have', () => {
        expect(monthLine({ ...month, noChange: null, carried: null, zips: null, went: null }, 'tables-housing', '1m', HOUSING_TASK))
            .toBe('Made with Feb 2027’s values, scored against Mar 2027’s: tables-housing 0.0044.');
    });

    it('says when a month not in yet is scored, and that a month left out was not', () => {
        const none = { ...month, model: null, noChange: null, carried: null, zips: null };

        expect(monthLine(none, 'tables-housing', '1m', HOUSING_TASK, true))
            .toBe('Made with Feb 2027’s values: not in yet. It’s scored on Wed Apr 21, 2027, once Mar 2027’s values count.');
        expect(monthLine(none, 'tables-housing', '1m')).toBe('Made with Feb 2027’s values: not scored.');
    });
});

describe('MonthTick, MonthWentLiveTick and MonthEnds (#350)', () => {
    const colors = chartColors('light');
    const ENDS = [{ key: 'model', label: 'tables-housing' }, { key: 'noChange', label: 'No change' }, { key: 'carried', label: 'Carried forward' }];
    const items = (spots) => Object.keys(spots).map((key) => ({ item: { props: { dataKey: key } }, props: { points: spots[key] } }));

    it('names no month without a place to stand', () => {
        const { container } = render(<svg><MonthTick picked='2026-10-01' colors={colors} /></svg>);

        expect(container.querySelector('text')).toBeNull();
    });

    it('hangs a month\'s tick 4px under the foot of the plot, 9px long, in the color it is handed', () => {
        const { container } = render(<svg><MonthWentLiveTick x1={40} y1={10} y2={200} color={colors.live} /></svg>);
        const tick = container.querySelector('line');

        expect(tick).toHaveClass('model-went-live');
        expect(tick).toHaveAttribute('y1', '204');
        expect(tick).toHaveAttribute('y2', '213');
        expect(tick).toHaveAttribute('x1', '40');
        expect(tick).toHaveAttribute('x2', '40');
        expect(tick).toHaveAttribute('stroke', colors.live);
        expect(tick).toHaveAttribute('stroke-width', '2');
        expect(tick).toHaveAttribute('stroke-linecap', 'round');
    });

    it('hangs no tick without a place to stand', () => {
        const { container } = render(<svg><MonthWentLiveTick x1={NaN} y1={10} y2={200} color={colors.live} /></svg>);

        expect(container.querySelector('line')).toBeNull();
    });

    it('names each line a little past its last dot, a line of text from the next', () => {
        const { container } = render(
            <svg>
                <MonthEnds
                    formattedGraphicalItems={items({ model: [{ x: 100, y: 50 }], noChange: [{ x: 100, y: 55 }], carried: [{ x: 100, y: 120 }] })}
                    ends={ENDS}
                    at={0}
                    color={colors.ink}
                />
            </svg>
        );
        const names = [...container.querySelectorAll('text')];

        expect(names.map((name) => [name.textContent, name.getAttribute('y')])).toEqual([['tables-housing', '54'], ['No change', '69'], ['Carried forward', '124']]);
        expect(names[0]).toHaveAttribute('x', '110');
        expect(names[0]).toHaveAttribute('fill', colors.ink);
    });

    it('names no line without a value that month, or that is not drawn', () => {
        const some = render(<svg><MonthEnds formattedGraphicalItems={items({ model: [{ x: 100, y: 50 }], noChange: [{ x: 100, y: null }] })} ends={ENDS} at={0} color={colors.ink} /></svg>);
        const none = render(<svg><MonthEnds ends={ENDS} at={0} color={colors.ink} /></svg>);

        expect([...some.container.querySelectorAll('text')].map((name) => name.textContent)).toEqual(['tables-housing']);
        expect(none.container.querySelector('text')).toBeNull();
    });

    it('names, with fit, only the lines whose name ends by the plot\'s right edge, as the week chart does (#370)', () => {
        const spots = items({ model: [{ x: 100, y: 50 }], noChange: [{ x: 100, y: 80 }], carried: [{ x: 100, y: 120 }] });
        const named = (props) => [...render(<svg><MonthEnds formattedGraphicalItems={spots} ends={ENDS} at={0} color={colors.ink} {...props} /></svg>)
            .container.querySelectorAll('text')].map((name) => name.textContent);

        //
        // each name 10px past x 100, about 6.5px a letter: 'No change' ends at
        // 168.5, 'tables-housing' at 201, and 'Carried forward' at 207.5
        //
        expect(named({ fit: true, offset: { left: 56, width: 140 } })).toEqual(['No change']);
        expect(named({ fit: true, offset: { left: 56, width: 145 } })).toEqual(['tables-housing', 'No change']);

        //
        // every one without fit, as the month chart's, which keeps room for
        // them, or where it isn't handed the plot
        //
        expect(named({ offset: { left: 56, width: 140 } })).toEqual(['tables-housing', 'No change', 'Carried forward']);
        expect(named({ fit: true })).toEqual(['tables-housing', 'No change', 'Carried forward']);
    });
});

describe('a home-values model\'s track record by month (#350)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // tables-housing's record, October 2026 to February 2027, as its page draws
    // it, on `hold`
    //
    const ui = (props = {}) => (
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <MonthTrackChart name='tables-housing' rows={housingTrackOf()} hold='1m' history={housingHistoryOf()} task={HOUSING_TASK} {...props} />
        </ThemeModeContext.Provider>
    );
    const draw = (props) => render(ui(props));
    const readout = (container) => container.querySelector('.model-month-readout');
    const monthButton = (month) => screen.getByRole('button', { name: `Prediction made with ${month}’s values` });
    const valueTicks = (container) => [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')].map((tick) => tick.textContent);

    it('names the hold in its title, and says under it when each month is scored', () => {
        const { container, rerender } = draw();

        expect(container.querySelector('section')).toHaveClass('model-card', 'model-track', 'model-month-track');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 1-month hold: Loss' })).toBeInTheDocument();
        expect(screen.getByText(`${trackLine(HOUSING_TASK, '1m')} Pick a month to see its numbers.`)).toHaveClass('model-card-sub');

        rerender(ui({ hold: '3m' }));

        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 3-month hold: Loss' })).toBeInTheDocument();
        expect(screen.getByText('Each month’s prediction, scored once the home values for 3 months later count, beside the two simple guesses. Pick a month to see its numbers.'))
            .toBeInTheDocument();
    });

    it('says on the 12-month hold, in place of its chart, when its first result comes in', () => {
        const { container } = draw({ hold: '12m' });

        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 12-month hold: Loss' })).toBeInTheDocument();
        expect(container.querySelector('.model-track-none'))
            .toHaveTextContent('No 12-month results yet. The first, made with October 2026’s values, comes in once October 2027’s values count, from Nov 20, 2027.');
        expect(container.querySelector('.model-chart')).toBeNull();
    });

    it('says when each result comes in for a record with no months yet', () => {
        const { container } = draw({ rows: [] });

        expect(container.querySelector('.model-track-none')).toHaveTextContent(firstMonthLine('1m'));
    });

    it('draws the loss as a line with a dot each month, beside a line for each simple guess, in their colors and dashes', () => {
        const { container } = draw();
        const colors = chartColors('light');
        const lines = container.querySelectorAll('.recharts-line-curve');
        const dots = container.querySelectorAll('.recharts-line-dots circle');

        expect(lines).toHaveLength(3);
        expect(lines[0]).toHaveAttribute('stroke', colors.baseline);
        expect(lines[0]).toHaveAttribute('stroke-dasharray', '7 5');
        expect(lines[1]).toHaveAttribute('stroke', colors.carried);
        expect(lines[1]).toHaveAttribute('stroke-dasharray', '2 4');
        expect(lines[1]).toHaveAttribute('stroke-linecap', 'round');
        expect(lines[2]).toHaveAttribute('stroke', colors.better);
        expect(lines[2]).toHaveAttribute('stroke-width', '2.5');
        expect(dots).toHaveLength(5);
        expect(dots[0]).toHaveAttribute('r', '3.5');
        expect(dots[0]).toHaveAttribute('fill', colors.better);
        expect(dots[0]).toHaveAttribute('stroke', colors.page);
    });

    it('keys each line, the ticks and the band, and says which way its axis runs', () => {
        const colors = chartColors('light');

        draw({ hold: '3m', history: housingHistoryOf(RETRAINS) });

        const items = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

        expect(items.map((item) => item.textContent)).toEqual([
            'tables-housing, each month',
            'No change',
            'Last month’s change carried forward',
            'New version went live',
            'Not in yet',
            'Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(items[0].querySelector('circle')).toHaveAttribute('fill', colors.better);
        expect(items[1].querySelector('line')).toHaveAttribute('stroke-dasharray', '6 4');
        expect(items[2].querySelector('line')).toHaveAttribute('stroke', colors.carried);
        expect(items[2].querySelector('line')).toHaveAttribute('stroke-linecap', 'round');
    });

    it('hangs a tick under the axis at each month whose attempt went live, one not scored yet too, over its name', () => {
        const { container } = draw({ history: housingHistoryOf(RETRAINS) });
        const axis = Number(container.querySelector('.recharts-xAxis .recharts-cartesian-axis-line').getAttribute('y1'));
        const ticks = [...container.querySelectorAll('.model-went-live')];
        const name = container.querySelector('.model-month-tick text');

        expect(ticks).toHaveLength(3);
        expect(ticks[0]).toHaveAttribute('stroke', chartColors('light').live);

        //
        // each 4px under the axis and 9px long, and the month's name well
        // under it, its baseline 49px under the axis
        //
        expect(ticks.map((tick) => [Number(tick.getAttribute('y1')) - axis, Number(tick.getAttribute('y2')) - axis])).toEqual([[4, 13], [4, 13], [4, 13]]);
        expect(Number(name.getAttribute('y')) + Number(name.getAttribute('dy')) - axis).toBe(49);
    });

    it('takes the ticks\' room from its plot, so the chart is no taller', () => {
        const { container } = draw({ history: housingHistoryOf(RETRAINS) });

        //
        // a chart 340px tall, as with the months' names alone under it: its
        // plot from 12px down to 266px, then the 30px band the ticks hang in,
        // the names' 40px and its 4px bottom margin
        //
        expect(container.querySelector('.recharts-surface')).toHaveAttribute('height', String(HEIGHT + 40));
        expect(container.querySelector('.recharts-xAxis .recharts-cartesian-axis-line')).toHaveAttribute('y1', '266');
    });

    it('has no ticks, nor a key for them, while the history is not in', () => {
        const { container } = draw({ history: undefined });

        expect(container.querySelector('.model-went-live')).toBeNull();
        expect(screen.queryByText('New version went live')).toBeNull();
    });

    it('lays a "Not in yet" band over the months up to the newest attempt\'s not scored on the hold', () => {
        const { container, rerender } = draw();

        expect(container.querySelector('.model-not-in')).toBeNull();
        expect(screen.queryByText('Not in yet')).toBeNull();

        rerender(ui({ history: housingHistoryOf(RETRAINS) }));

        expect(container.querySelectorAll('.model-not-in')).toHaveLength(1);
        expect(container.querySelector('.model-not-in text')).toHaveTextContent('Not in yet');

        rerender(ui({ hold: '3m', history: housingHistoryOf(RETRAINS) }));

        //
        // January to March 2027, half of the six months, to the plot's right
        // edge, 110px in from the chart's for the lines' names
        //
        const band = container.querySelector('.model-not-in rect');

        expect(Number(band.getAttribute('x')) + Number(band.getAttribute('width'))).toBeCloseTo(490);
        expect(Number(band.getAttribute('width'))).toBeCloseTo(434 / 2);
    });

    it('prints every loss to four places: on its axis, in the line under it and in its numbers', async () => {
        const { container } = draw();

        expect(valueTicks(container)).toEqual(['0.0035', '0.0040', '0.0045', '0.0050', '0.0055']);
        expect(readout(container)).toHaveTextContent(
            'Made with Feb 2027’s values, scored against Mar 2027’s: tables-housing 0.0044, no change 0.0053, last month’s change carried forward 0.0046, over 26,418 ZIP codes.'
        );

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, 1-month hold, track record' });
        const rows = within(table).getAllByRole('row');

        expect(within(rows[0]).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Made with', 'Scored against', 'tables-housing', 'No change', 'Carried forward', 'ZIP codes', 'New version']);
        expect(within(rows[1]).getAllByRole('cell').map((cell) => cell.textContent))
            .toEqual(['Feb 2027', 'Mar 2027', '0.0044', '0.0053', '0.0046', '26,418', '']);
        expect(within(rows[5]).getAllByRole('cell').map((cell) => cell.textContent))
            .toEqual(['Oct 2026', 'Nov 2026', '0.0040', '0.0049', '0.0042', '26,382', 'went live']);
    });

    it('prints its losses to four places whatever task it is handed, and is drawn on 1 month where handed no month hold', () => {
        const { container } = draw({ hold: null, task: undefined });

        expect(screen.getByRole('heading', { level: 5, name: 'Track record, 1-month hold: Loss' })).toBeInTheDocument();
        expect(readout(container)).toHaveTextContent('tables-housing 0.0044');
    });

    it('lists a month not in yet as such in its numbers, and leaves out the column of new versions where none went live', async () => {
        draw({ hold: '3m', history: [] });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Loss, 3-month hold, track record' })).getAllByRole('row');

        expect(within(rows[0]).queryByText('New version')).toBeNull();
        expect(within(rows[1]).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Feb 2027', 'May 2027', 'not in yet', '', '', '']);
    });

    it('tints the month picked: the newest scored on the hold, until the reader picks another', () => {
        const { container } = draw({ hold: '3m' });
        const tint = container.querySelector('.model-month-picked .recharts-reference-area-rect');

        expect(monthButton('Dec 2026')).toHaveAttribute('aria-pressed', 'true');
        expect(tint).toHaveAttribute('fill', chartColors('light').better);
        expect(tint).toHaveAttribute('fill-opacity', '0.08');
    });

    it('names each month under the chart, its year under the first and each January, the month picked in bold', () => {
        const { container } = draw();
        const ticks = [...container.querySelectorAll('.model-month-tick')];

        expect(ticks.map((tick) => tick.textContent)).toEqual(['Oct2026', 'Nov', 'Dec', 'Jan2027', 'Feb']);
        expect(ticks[4].querySelector('text')).toHaveAttribute('font-weight', '600');
        expect(ticks[0].querySelector('text')).toHaveAttribute('font-weight', '400');
    });

    it('says of each month picked by its button what made its prediction', async () => {
        const { container } = draw({ hold: '3m', history: housingHistoryOf(RETRAINS) });

        expect(readout(container)).toHaveTextContent(
            'Made with Dec 2026’s values, scored against Mar 2027’s: tables-housing 0.0117, no change 0.0137, last month’s change carried forward 0.0115, over 25,542 ZIP codes. The version in charge made it: that month’s attempt was kept back.'
        );

        await userEvent.click(monthButton('Nov 2026'));

        expect(monthButton('Nov 2026')).toHaveAttribute('aria-pressed', 'true');
        expect(readout(container)).toHaveTextContent('tables-housing 0.0120, no change 0.0136, last month’s change carried forward 0.0119, over 25,515 ZIP codes. A new version went live that month.');

        await userEvent.click(monthButton('Mar 2027'));

        expect(readout(container)).toHaveTextContent('Made with Mar 2027’s values: not in yet. It’s scored on Wed Jul 21, 2027, once Jun 2027’s values count.');
    });

    it('moves along the months from the keyboard, as one stop on the page\'s way through', async () => {
        draw();

        expect(monthButton('Feb 2027')).toHaveAttribute('tabindex', '0');
        expect(monthButton('Jan 2027')).toHaveAttribute('tabindex', '-1');

        await userEvent.click(monthButton('Nov 2026'));
        await userEvent.keyboard('{ArrowLeft}');

        expect(monthButton('Oct 2026')).toHaveAttribute('aria-pressed', 'true');
        expect(monthButton('Oct 2026')).toHaveFocus();

        await userEvent.keyboard('{ArrowLeft}');

        expect(monthButton('Oct 2026')).toHaveAttribute('aria-pressed', 'true');

        await userEvent.keyboard('{End}');

        expect(monthButton('Feb 2027')).toHaveAttribute('aria-pressed', 'true');

        await userEvent.keyboard('{Home}');
        await userEvent.keyboard('{ArrowRight}');
        await userEvent.keyboard('a');

        expect(monthButton('Nov 2026')).toHaveAttribute('aria-pressed', 'true');
    });

    it('picks the month pointed at on a wide screen, and nothing for a point off the plot', () => {
        const { container } = draw();

        pointAt(container.querySelector('.recharts-wrapper'), 273);

        expect(monthButton('Dec 2026')).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps its month where the pointer is off the plot', () => {
        const { container } = draw();

        pointAt(container.querySelector('.recharts-wrapper'), 20);

        expect(monthButton('Feb 2027')).toHaveAttribute('aria-pressed', 'true');
    });

    it('picks the month tapped on a phone, its months\' buttons from the card\'s edge as its chart is', () => {
        phoneScreen();

        const { container } = draw();

        tapAt(container.querySelector('.recharts-wrapper'), 294);

        expect(monthButton('Dec 2026')).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('group', { name: 'Months the predictions were made with' })).toHaveStyle({ right: '12px' });
    });

    it('starts again from the newest month scored on each hold picked over the page', async () => {
        const { rerender } = draw();

        await userEvent.click(monthButton('Oct 2026'));

        rerender(ui({ hold: '3m' }));

        expect(monthButton('Dec 2026')).toHaveAttribute('aria-pressed', 'true');

        rerender(ui({ hold: '1m' }));

        expect(monthButton('Feb 2027')).toHaveAttribute('aria-pressed', 'true');
    });

    it('says a month the record has no row for was not scored, and lists it with no loss', async () => {
        const rows = housingTrackOf();
        const { container } = draw({ rows: rows.slice(0, 2).concat(rows.slice(3)) });

        await userEvent.click(monthButton('Dec 2026'));

        expect(readout(container)).toHaveTextContent('Made with Dec 2026’s values: not scored.');

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const dec = within(screen.getByRole('table')).getAllByRole('row')[3];

        expect(within(dec).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Dec 2026', 'Jan 2027', '', '', '', '', '']);
    });

    it('names each line at its end on a wide screen, in room kept at the chart\'s right, and leaves the names to the line under it on a phone', () => {
        const { container, unmount } = draw();
        const names = [...container.querySelectorAll('.model-month-ends text')];

        expect(names.map((name) => name.textContent).sort()).toEqual(['Carried forward', 'No change', 'tables-housing']);
        expect(names[0]).toHaveAttribute('fill', chartColors('light').ink);
        expect(screen.getByRole('group', { name: 'Months the predictions were made with' })).toHaveStyle({ right: '110px' });

        unmount();
        phoneScreen();

        expect(draw().container.querySelector('.model-month-ends')).toBeNull();
    });

    it('keeps the lines\' names a line of text apart where their lines end together', () => {
        const { container } = draw({ rows: housingTrackOf(5, undefined, { carried: (at) => 0.004 + at * 0.0001 }) });
        const ys = [...container.querySelectorAll('.model-month-ends text')].map((name) => Number(name.getAttribute('y'))).sort((a, b) => a - b);

        expect(ys).toHaveLength(3);
        expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(15);
        expect(ys[2] - ys[1]).toBeGreaterThanOrEqual(15);
    });

    it('describes its chart in words, for the predictions it draws', () => {
        const { container, rerender } = draw({ hold: '3m' });

        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Loss of tables-housing and the two simple guesses on the 3-month hold, for the predictions made with Oct 2026’s to Dec 2026’s values. Lower is better. The numbers are in the table below.'
        );

        rerender(ui({ rows: housingTrackOf(1) }));

        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Loss of tables-housing and the two simple guesses on the 1-month hold, for the prediction made with Oct 2026’s values. Lower is better. The numbers are in the table below.'
        );
    });

    it('folds down to its title, as the track record of days does', async () => {
        const { container } = draw();

        await userEvent.click(screen.getByRole('button', { name: 'Track record, 1-month hold: Loss' }));

        expect(screen.getByRole('button', { name: 'Track record, 1-month hold: Loss' })).toHaveAttribute('aria-expanded', 'false');
        expect(readout(container)).toBeNull();
        expect(screen.queryByRole('list', { name: 'Legend' })).toBeNull();
    });
});

//
// linear-flood-alerts' weeks (#370), as weatherTrackOf and weatherHistoryOf
// hand them: scored Nov 16 to Dec 7, 2026, the first three predicted by its
// first version, Nov 9's, and Dec 7's by Nov 30's, its baseline the usual count
// each week; and predicted on to the week of Dec 21, by the Monday nights up to
// Dec 14. With NOAA, its outlook's loss each week but Nov 23's
//
const WEEKS = ['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'];
const FIRST = '20261109_linear-flood-alerts';
const SECOND = '20261130_linear-flood-alerts';
const WITH_NOAA = { noaa: true };

//
// the weather model's history as it starts (#370), as the worker hands it: its
// first run on Saturday, Dec 19, which went live, then Monday nights, each kept
// back. Each night's `week` is the newest finished week it learned from, and it
// predicts the week two weeks later: Dec 19's learned through Dec 7 to Dec 13,
// for the week of Dec 21, and Dec 21's through Dec 14 to Dec 20, for Dec 28's
//
const FIRST_RUN = [
    { day: '2026-12-19', week: '2026-12-07', kind: 'first', went_live: true, version: '20261219_linear-flood-alerts' },
    { day: '2026-12-21', week: '2026-12-14', kind: 'weekly', went_live: false, version: '20261221_linear-flood-alerts' },
];

function firstRunRows() {
    const [row] = weatherTrackOf(1);

    return [{ ...row, day: '2026-12-21', week: '2026-12-21', version: '20261219_linear-flood-alerts' }];
}

describe('weekPoints and weeksNotIn (#370)', () => {
    it('lay out every week from the first scored to the newest predicted, each with its loss, the baseline\'s, the two guesses it is the better of and its alerts', () => {
        const points = weekPoints(weatherTrackOf(), weatherHistoryOf());

        //
        // each night's `week` the newest week it learned from, Dec 14's the
        // week of Dec 7: the chart runs on to the week it predicts, Dec 21's
        //
        expect(weatherHistoryOf().pop()).toMatchObject({ day: '2026-12-14', week: '2026-12-07' });
        expect(points.map((point) => point.week)).toEqual(WEEKS);
        expect(points[0]).toEqual({ week: '2026-11-16', model: 0.981, noaa: null, baseline: 1.052, usual: 1.052, lastWeek: 1.204, alerts: 312, version: FIRST });
        expect(points[3]).toEqual({ week: '2026-12-07', model: 0.856, noaa: null, baseline: 0.993, usual: 0.993, lastWeek: 1.127, alerts: 251, version: SECOND });
        expect(points[4]).toEqual({ week: '2026-12-14', model: null, noaa: null, baseline: null, usual: null, lastWeek: null, alerts: null, version: null });
        expect(weeksNotIn(points)).toEqual(['2026-12-14', '2026-12-21']);
    });

    it('carry NOAA\'s loss where the record has its column, none the week it issued no outlook', () => {
        const points = weekPoints(weatherTrackOf(4, WITH_NOAA), weatherHistoryOf());

        expect(points.map((point) => point.noaa)).toEqual([1.041, null, 1.024, 1.043, null, null]);
        expect(points[1]).toEqual({ week: '2026-11-23', model: 0.874, noaa: null, baseline: 0.988, usual: 0.988, lastWeek: 1.087, alerts: 268, version: FIRST });
    });

    it('end at the newest scored week without a history, and leave off a night with no week', () => {
        const scored = WEEKS.slice(0, 4);

        expect(weekPoints(weatherTrackOf()).map((point) => point.week)).toEqual(scored);
        expect(weekPoints(weatherTrackOf(), [{ week: null, went_live: true }, { week: 'soon', went_live: true }]).map((point) => point.week)).toEqual(scored);
        expect(weeksNotIn(weekPoints(weatherTrackOf(), null))).toEqual([]);
    });

    it('leave a week the record has no row for unscored, and not among those not in yet', () => {
        const rows = weatherTrackOf();
        const points = weekPoints([rows[0], rows[2], rows[3]], weatherHistoryOf());

        expect(points[1]).toEqual({ week: '2026-11-23', model: null, noaa: null, baseline: null, usual: null, lastWeek: null, alerts: null, version: null });
        expect(weeksNotIn(points)).toEqual(['2026-12-14', '2026-12-21']);
    });

    it('have no count of alerts or version for a row that gives none', () => {
        const [row] = weatherTrackOf(1);

        expect(weekPoints([{ ...row, alerts: null, version: '' }])[0]).toMatchObject({ model: 0.981, alerts: null, version: null });
    });

    it('have no weeks for a record with none', () => {
        expect(weekPoints(weatherTrackOf(0), weatherHistoryOf())).toEqual([]);
    });
});

describe('weekLine (#370)', () => {
    const NAME = 'linear-flood-alerts';
    const history = weatherHistoryOf();
    const [nov16, nov23, , dec7] = weekPoints(weatherTrackOf(4, WITH_NOAA), history);

    it('gives a scored week\'s loss and the baseline\'s to three places, the guess the baseline was, its alerts, and which version made it', () => {
        expect(weekLine(dec7, NAME, false, history)).toBe(
            'Made Monday night, Nov 30, for Dec 7 – Dec 13: linear-flood-alerts 0.856, baseline 0.993 (the usual count). The 48 states had 251 alerts that week. A new version went live that night.'
        );
        expect(weekLine(nov16, NAME, false, history)).toBe(
            'Made Monday night, Nov 9, for Nov 16 – Nov 22: linear-flood-alerts 0.981, baseline 1.052 (the usual count). The 48 states had 312 alerts that week. Its first version made it.'
        );
    });

    it('sets NOAA\'s outlook\'s loss between the two on a chart with NOAA', () => {
        expect(weekLine(dec7, NAME, false, history, true)).toBe(
            'Made Monday night, Nov 30, for Dec 7 – Dec 13: linear-flood-alerts 0.856, NOAA’s outlook 1.043, baseline 0.993 (the usual count). The 48 states had 251 alerts that week. A new version went live that night.'
        );
    });

    it('says NOAA issued no outlook for a week it has none for on a chart with NOAA, and names NOAA nowhere on a chart without it', () => {
        expect(weekLine(nov23, NAME, false, history, true)).toBe(
            'Made Monday night, Nov 16, for Nov 23 – Nov 29: linear-flood-alerts 0.874, baseline 0.988 (the usual count). NOAA issued no outlook for that week. The 48 states had 268 alerts that week. Its first version made it.'
        );
        expect(weekLine(nov23, NAME, false, history)).toBe(
            'Made Monday night, Nov 16, for Nov 23 – Nov 29: linear-flood-alerts 0.874, baseline 0.988 (the usual count). The 48 states had 268 alerts that week. Its first version made it.'
        );
        expect(weekLine(dec7, NAME, false, history)).not.toMatch(/NOAA/);
    });

    it('names last week’s count where it was the closer guess, the usual count where the two tie, and neither where a guess is missing', () => {
        expect(weekLine({ ...dec7, usual: 1.204, lastWeek: 1.118, baseline: 1.118 }, NAME)).toMatch(/: linear-flood-alerts 0\.856, baseline 1\.118 \(last week’s count\)\. /);
        expect(weekLine({ ...dec7, lastWeek: 0.993 }, NAME)).toMatch(/, baseline 0\.993 \(the usual count\)\. /);
        expect(weekLine({ ...dec7, lastWeek: null }, NAME)).toMatch(/, baseline 0\.993\. The 48 states/);
        expect(weekLine({ ...dec7, usual: null }, NAME)).toMatch(/, baseline 0\.993\. The 48 states/);
    });

    it('leaves out the baseline and the alerts where the week has neither', () => {
        expect(weekLine({ ...dec7, baseline: null, alerts: null }, NAME)).toBe('Made Monday night, Nov 30, for Dec 7 – Dec 13: linear-flood-alerts 0.856.');
    });

    it('counts the alerts in words: one alert, and thousands with a comma', () => {
        expect(weekLine({ ...dec7, alerts: 1 }, NAME)).toMatch(/ The 48 states had 1 alert that week\.$/);
        expect(weekLine({ ...dec7, alerts: 1204 }, NAME)).toMatch(/ The 48 states had 1,204 alerts that week\.$/);
        expect(weekLine({ ...dec7, alerts: 0 }, NAME)).toMatch(/ The 48 states had 0 alerts that week\.$/);
    });

    it('dates a week by the night its history says made it: the first run, on a Saturday', () => {
        const [dec21] = weekPoints(firstRunRows(), FIRST_RUN);

        expect(weekLine(dec21, NAME, false, FIRST_RUN)).toBe(
            'Made Saturday night, Dec 19, for Dec 21 – Dec 27: linear-flood-alerts 0.981, baseline 1.052 (the usual count). The 48 states had 312 alerts that week. Its first version made it.'
        );
        expect(weekLine({ ...dec21, model: null }, NAME, true, FIRST_RUN))
            .toBe('Made Saturday night, Dec 19, for Dec 21 – Dec 27: not in yet. It’s scored on Monday night, Dec 28, once that week is over.');
    });

    it('dates the first week by the night its live version went live where the history has no night for it, not by the Monday before', () => {
        const [dec21] = weekPoints(firstRunRows(), null);

        [undefined, null, []].forEach((history) => {
            expect(weekLine(dec21, NAME, false, history, false, '2026-12-18'))
                .toMatch(/^Made Friday night, Dec 18, for Dec 21 – Dec 27: linear-flood-alerts 0\.981, baseline 1\.052 /);
        });
        expect(weekLine(dec21, NAME, false, null)).toMatch(/^Made Monday night, Dec 14, for Dec 21 – Dec 27: /);
        expect(weekLine(dec21, NAME, false, null, false, '2026-12-28')).toMatch(/^Made Monday night, Dec 14, for Dec 21 – Dec 27: /);
    });

    it('dates a week by the newest night for it, and says what became of that night\'s attempt', () => {
        //
        // run again on Tuesday, Dec 1, from the same week, and kept back: Nov
        // 30's attempt went live
        //
        const again = history.concat([{ day: '2026-12-01', week: '2026-11-23', kind: 'weekly', went_live: false, version: 'again' }]);

        expect(weekLine(dec7, NAME, false, again))
            .toMatch(/^Made Tuesday night, Dec 1, for Dec 7 – Dec 13: .* The version in charge made it: that night’s attempt was kept back\.$/);
    });

    it('names a later version as the month chart does: one that went live the night it predicted, or the version in charge', () => {
        expect(weekLine({ ...nov16, week: '2026-12-07', version: SECOND }, NAME, false, history))
            .toMatch(/^Made Monday night, Nov 30, for Dec 7 – Dec 13: .* A new version went live that night\.$/);
        expect(weekLine({ ...nov16, week: '2026-12-14', version: SECOND }, NAME, false, history))
            .toMatch(/^Made Monday night, Dec 7, for Dec 14 – Dec 20: .* The version in charge made it: that night’s attempt was kept back\.$/);
    });

    it('names the version by the night it was made where the record names none', () => {
        expect(weekLine({ ...nov16, version: null }, NAME, false, history)).toMatch(/ Its first version made it\.$/);
        expect(weekLine({ ...nov23, version: null }, NAME, false, history)).toMatch(/ The version in charge made it: that night’s attempt was kept back\.$/);
    });

    it('names no version without a history, or with none for the night it was made', () => {
        expect(weekLine(nov16, NAME)).toMatch(/ that week\.$/);
        expect(weekLine({ ...nov16, week: '2027-01-04', version: 'another' }, NAME, false, history)).toMatch(/ that week\.$/);
    });

    it('says when a week not in yet is scored, and that a week left out was not, dated without a history as with one', () => {
        const none = { week: '2026-12-21', model: null, noaa: null, baseline: null, usual: null, lastWeek: null, alerts: null, version: null };

        expect(weekLine(none, NAME, true, history)).toBe('Made Monday night, Dec 14, for Dec 21 – Dec 27: not in yet. It’s scored on Monday night, Dec 28, once that week is over.');
        expect(weekLine(none, NAME, true)).toBe('Made Monday night, Dec 14, for Dec 21 – Dec 27: not in yet. It’s scored on Monday night, Dec 28, once that week is over.');
        expect(weekLine(none, NAME)).toBe('Made Monday night, Dec 14, for Dec 21 – Dec 27: not scored.');
    });
});

describe('MonthAxis, the buttons of a chart\'s periods on months (#370)', () => {
    it('names its group and each month\'s button as the month chart does, and picks the month clicked', async () => {
        const onPick = jest.fn();

        render(<MonthAxis months={['2026-10-01', '2026-11-01']} picked='2026-11-01' onPick={onPick} right={110} />);

        expect(screen.getByRole('group', { name: 'Months the predictions were made with' })).toHaveStyle({ right: '110px' });
        expect(screen.getByRole('button', { name: 'Prediction made with Nov 2026’s values' })).toHaveAttribute('aria-pressed', 'true');

        await userEvent.click(screen.getByRole('button', { name: 'Prediction made with Oct 2026’s values' }));

        expect(onPick).toHaveBeenCalledWith('2026-10-01');
    });
});

describe('a weather model\'s track record by week (#370)', () => {
    const colors = chartColors('light');

    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // linear-flood-alerts' record as its page draws it: 4 weeks scored, and 2
    // predicted but not over yet; with NOAA, `noaa`, its outlook's losses too,
    // on a page that shows NOAA's, as its page does once its summary has NOAA's
    // loss, from format 15
    //
    const ui = (props = {}, theme = 'light') => (
        <ThemeModeContext.Provider value={{ theme: theme }}>
            <WeekTrackChart name='linear-flood-alerts' rows={weatherTrackOf()} history={weatherHistoryOf()} {...props} />
        </ThemeModeContext.Provider>
    );
    const draw = (props, theme) => render(ui(props, theme));
    const noaa = { rows: weatherTrackOf(4, WITH_NOAA), noaa: true };
    const readout = (container) => container.querySelector('.model-month-readout');
    const weekButton = (span) => screen.getByRole('button', { name: `Prediction for ${span}` });
    const legend = () => within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');
    const curves = (container) => [...container.querySelectorAll('.recharts-line-curve')];
    const noaaLine = (container, color = colors.noaa) => curves(container).find((curve) => curve.getAttribute('stroke') === color);
    const ends = (container) => [...container.querySelectorAll('.model-month-ends text')].map((name) => name.textContent).sort();
    const valueTicks = (container) => [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')]
        .sort((a, b) => Number(a.getAttribute('y')) - Number(b.getAttribute('y')))
        .map((tick) => tick.textContent);
    const cells = (row) => within(row).getAllByRole('cell').map((cell) => cell.textContent);
    const numbers = async () => {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table', { name: 'Loss, track record' })).getAllByRole('row');
    };
    const heads = (row) => within(row).getAllByRole('columnheader').map((cell) => cell.textContent);

    //
    // the newest week's right edge, which recharts works out as its left edge
    // plus a week's width, can land a hair past the plot's -- 588.0000000000001
    // of 588 on 20 weeks of the 600px chart the tests draw -- which recharts
    // takes for outside the plot, and by default drops an area for
    //
    it('keeps the picked week’s tint and the Not in yet band on 20 weeks, where the newest week’s edge lands a hair past the plot’s', () => {
        const picked = draw({ rows: weatherTrackOf(20) });

        expect(picked.container.querySelector('.model-month-picked .recharts-reference-area-rect')).not.toBeNull();
        picked.unmount();

        const scored = weatherTrackOf(18);
        const history = weatherHistoryOf();
        const night = { ...history[history.length - 1], day: '2027-03-22', week: scored[scored.length - 1].week };
        const { container } = draw({ rows: scored, history: history.concat([night]) });

        expect(container.querySelectorAll('.recharts-xAxis .recharts-cartesian-axis-tick')).toHaveLength(20);
        expect(container.querySelector('.model-not-in')).toHaveTextContent('Not in yet');
    });

    it('is titled Track record, and says under it when each week is scored, beside the baseline, and NOAA’s outlook where it has it', () => {
        const { container, rerender } = draw();

        expect(container.querySelector('section')).toHaveClass('model-card', 'model-track', 'model-week-track');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(screen.getByText('Each Monday’s prediction, scored once its week is over, beside the baseline. Pick a week to see its numbers.'))
            .toHaveClass('model-card-sub');

        rerender(ui(noaa));

        expect(screen.getByText('Each Monday’s prediction, scored once its week is over, beside NOAA’s outlook and the baseline. Pick a week to see its numbers.'))
            .toHaveClass('model-card-sub');
    });

    it('keys the model\'s line, the baseline\'s and the weeks not in yet, and says which way its axis runs', () => {
        draw();

        const items = legend();

        expect(items.map((item) => item.textContent)).toEqual([
            'linear-flood-alerts, each week',
            'Baseline: the usual count or last week’s, whichever was closer',
            'Not in yet',
            'Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(items[0].querySelector('circle')).toHaveAttribute('fill', colors.better);
        expect(items[1].querySelector('line')).toHaveAttribute('stroke', colors.baseline);
        expect(items[1].querySelector('line')).toHaveAttribute('stroke-dasharray', '6 4');
        expect(items[2].querySelector('rect')).toHaveAttribute('fill', colors.muted);
    });

    it('keys NOAA’s outlook between the two where its record has it, solid in a color of its own', () => {
        draw(noaa);

        const items = legend();

        expect(items.map((item) => item.textContent)).toEqual([
            'linear-flood-alerts, each week',
            'NOAA’s outlook',
            'Baseline: the usual count or last week’s, whichever was closer',
            'Not in yet',
            'Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(items[1].querySelector('line')).toHaveAttribute('stroke', colors.noaa);
        expect(items[1].querySelector('line')).not.toHaveAttribute('stroke-dasharray');
    });

    it('draws the loss as a line with a dot each week over the baseline\'s, dashed, and no line of either guess', () => {
        const { container } = draw();
        const lines = curves(container);
        const dots = container.querySelectorAll('.recharts-line-dot');

        expect(lines).toHaveLength(2);
        expect(lines[0]).toHaveAttribute('stroke', colors.baseline);
        expect(lines[0]).toHaveAttribute('stroke-dasharray', '7 5');
        expect(lines[1]).toHaveAttribute('stroke', colors.better);
        expect(lines[1]).toHaveAttribute('stroke-width', '2.5');
        expect(noaaLine(container)).toBeUndefined();
        expect(curves(container).find((curve) => curve.getAttribute('stroke') === colors.carried)).toBeUndefined();
        expect(dots).toHaveLength(4);
        expect(dots[0]).toHaveAttribute('r', '3.5');
        expect(dots[0]).toHaveAttribute('fill', colors.better);
    });

    it('draws NOAA\'s line, solid in its own color, over the baseline\'s and under the model\'s', () => {
        const { container } = draw(noaa);
        const lines = curves(container);

        expect(lines).toHaveLength(3);
        expect(lines[0]).toHaveAttribute('stroke', colors.baseline);
        expect(lines[1]).toHaveAttribute('stroke', colors.noaa);
        expect(lines[1]).toHaveAttribute('stroke-width', '2');
        expect(lines[1]).not.toHaveAttribute('stroke-dasharray');
        expect(lines[2]).toHaveAttribute('stroke', colors.better);
    });

    it('draws NOAA\'s line in the dark theme\'s own color', () => {
        const { container } = draw(noaa, 'dark');
        const dark = chartColors('dark');

        expect(noaaLine(container, dark.noaa)).toBeDefined();
        expect(legend()[1].querySelector('line')).toHaveAttribute('stroke', dark.noaa);
    });

    it('breaks NOAA\'s line at the week it issued no outlook, never joining across it, and dots the week left alone before it', () => {
        const { container, rerender } = draw(noaa);
        const xs = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => dot.getAttribute('cx'));
        const pieces = noaaLine(container).getAttribute('d').split('M').filter(Boolean);
        const lone = container.querySelectorAll('.model-lone-dot');

        //
        // Nov 16 alone, then Nov 30 to Dec 7: nothing at Nov 23
        //
        expect(pieces).toHaveLength(2);
        expect(pieces[0]).not.toMatch(/L/);
        expect(pieces[1].startsWith(xs[2])).toBe(true);
        expect(noaaLine(container).getAttribute('d')).not.toContain(xs[1]);
        expect(lone).toHaveLength(1);
        expect(lone[0]).toHaveAttribute('cx', xs[0]);
        expect(lone[0]).toHaveAttribute('fill', colors.noaa);

        //
        // with an outlook every week, one line from the first to the newest,
        // and no dot
        //
        rerender(ui({ ...noaa, rows: noaa.rows.map((row) => ({ ...row, noaa: { ...row.noaa, loss: row.noaa.loss === null ? 1.03 : row.noaa.loss } })) }));

        expect(noaaLine(container).getAttribute('d').split('M').filter(Boolean)).toHaveLength(1);
        expect(noaaLine(container).getAttribute('d')).toContain(xs[1]);
        expect(container.querySelector('.model-lone-dot')).toBeNull();
    });

    it('draws NOAA where any week has its outlook, however few', () => {
        const rows = noaa.rows.map((row, at) => (at === 2 ? row : { ...row, noaa: { ...row.noaa, loss: null } }));
        const { container } = draw({ ...noaa, rows: rows });

        expect(container.querySelectorAll('.model-lone-dot')).toHaveLength(1);
        expect(legend().map((item) => item.textContent)).toContain('NOAA’s outlook');
    });

    it('draws no NOAA where the page shows none, as before its summary has NOAA\'s loss, whatever NOAA\'s losses its record has: the week\'s note alone', async () => {
        const { container } = draw({ rows: noaa.rows, noaa: false });

        //
        // the record has NOAA's loss 3 weeks of the 4, as format 15's does
        //
        expect(noaa.rows.map((row) => row.noaa.loss)).toEqual([1.041, null, 1.024, 1.043]);
        expect(curves(container)).toHaveLength(2);
        expect(noaaLine(container)).toBeUndefined();
        expect(container.querySelector('.model-lone-dot')).toBeNull();
        expect(legend().map((item) => item.textContent)).not.toContain('NOAA’s outlook');
        expect(ends(container)).toEqual(['Baseline', 'linear-flood-alerts']);
        expect(readout(container).nextElementSibling.textContent).toBe(
            'This model learns from alerts through the Sunday before it runs on Monday night, and predicts the Monday-to-Sunday week that starts the following Monday.'
        );
        expect(container.querySelector('.model-chart').getAttribute('aria-label')).toBe(
            'Weekly loss of linear-flood-alerts and the baseline, for Nov 16 – Dec 13. Lower is better. The numbers are in the table below.'
        );

        await userEvent.click(weekButton('Nov 23 – Nov 29'));

        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 16, for Nov 23 – Nov 29: linear-flood-alerts 0.874, baseline 0.988 (the usual count). The 48 states had 268 alerts that week. Its first version made it.'
        );

        const rows = await numbers();

        expect(heads(rows[0])).toEqual(['Made', 'Week scored', 'linear-flood-alerts', 'Baseline', 'Alerts']);
        expect(container.textContent).not.toMatch(/NOAA/);
        expect(container.querySelector('[aria-label*="NOAA"]')).toBeNull();
    });

    it('draws no NOAA by default, the page\'s `noaa` unset, whatever its record has', () => {
        const { container } = render(
            <ThemeModeContext.Provider value={{ theme: 'light' }}>
                <WeekTrackChart name='linear-flood-alerts' rows={noaa.rows} history={weatherHistoryOf()} />
            </ThemeModeContext.Provider>
        );

        expect(noaaLine(container)).toBeUndefined();
        expect(container.textContent).not.toMatch(/NOAA/);
    });

    it('draws no NOAA where the page shows NOAA\'s but no week of its record has its outlook: the week\'s note alone', () => {
        const { container } = draw({ rows: weatherTrackOf(), noaa: true });

        expect(noaaLine(container)).toBeUndefined();
        expect(legend().map((item) => item.textContent)).not.toContain('NOAA’s outlook');
        expect(readout(container).nextElementSibling.textContent).toBe(
            'This model learns from alerts through the Sunday before it runs on Monday night, and predicts the Monday-to-Sunday week that starts the following Monday.'
        );
        expect(container.textContent).not.toMatch(/NOAA/);
    });

    it('lays a "Not in yet" band over the weeks predicted but not over yet, read from the history, to the plot\'s right edge', () => {
        const { container, rerender } = draw();
        const band = container.querySelector('.model-not-in rect');

        //
        // Dec 14 and Dec 21, 2 of the 6 weeks, to 12px in from the chart's
        // right edge: the plot is 532px wide, from the values' 56px gutter
        //
        expect(container.querySelectorAll('.model-not-in')).toHaveLength(1);
        expect(container.querySelector('.model-not-in text')).toHaveTextContent('Not in yet');
        expect(Number(band.getAttribute('x')) + Number(band.getAttribute('width'))).toBeCloseTo(588);
        expect(Number(band.getAttribute('width'))).toBeCloseTo((532 * 2) / 6);

        rerender(ui({ history: undefined }));

        expect(container.querySelector('.model-not-in')).toBeNull();
        expect(screen.queryByText('Not in yet')).toBeNull();
    });

    it('runs the whole width of its card, as the page’s other charts do: no width of its own, nothing to cap it, and no room kept past its plot', () => {
        ResponsiveContainer.mockClear();

        const { container, unmount } = draw(noaa);
        const handed = ResponsiveContainer.mock.calls.map(([props]) => props);
        const gridLine = (chart) => chart.querySelector('.recharts-cartesian-grid-horizontal line');

        //
        // as wide as the card it is in, whatever that is: the chart's box
        // handed its whole width, and nothing on it, or on the boxes around it,
        // to fix or cap that
        //
        expect(handed.length).toBeGreaterThan(0);
        handed.forEach((props) => {
            expect(props.width).toBe('100%');
            ['minWidth', 'maxWidth', 'aspect'].forEach((cap) => expect(props).not.toHaveProperty(cap));
        });
        expect(container.querySelector('.model-chart-frame')).not.toHaveAttribute('style');
        expect(container.querySelector('.model-chart')).not.toHaveAttribute('style');
        expect(container.querySelector('.recharts-surface')).toHaveAttribute('width', '600');

        //
        // its plot from the values' 56px gutter to 12px from its right edge,
        // the margin every other chart on the page keeps -- no room kept for
        // the lines' names -- and its weeks' buttons to the same 12px
        //
        expect(gridLine(container)).toHaveAttribute('x1', '56');
        expect(gridLine(container)).toHaveAttribute('x2', '588');
        expect(screen.getByRole('group', { name: 'Weeks the predictions were for' })).toHaveStyle({ right: '12px' });

        //
        // and on a phone, its values inside the plot, from the left edge
        //
        unmount();
        phoneScreen();

        const phone = draw(noaa).container;

        expect(gridLine(phone)).toHaveAttribute('x1', '0');
        expect(gridLine(phone)).toHaveAttribute('x2', '588');
        expect(screen.getByRole('group', { name: 'Weeks the predictions were for' })).toHaveStyle({ right: '12px' });
    });

    it('has no ticks for versions that went live, nor a key or a column for them', async () => {
        const { container } = draw();
        const rows = await numbers();

        expect(container.querySelector('.model-went-live')).toBeNull();
        expect(screen.queryByText('New version went live')).toBeNull();
        expect(heads(rows[0])).not.toContain('New version');
    });

    it('names each week under the chart by its Monday, the week picked in the page\'s ink and bold, and says under them what its axis is', () => {
        const { container } = draw();
        const ticks = [...container.querySelectorAll('.model-week-tick text')];
        const caption = container.querySelector('.recharts-xAxis .model-axis-caption');
        const axis = container.querySelector('.recharts-xAxis .recharts-cartesian-axis-line');

        expect(ticks.map((tick) => tick.textContent)).toEqual(['Nov 16', 'Nov 23', 'Nov 30', 'Dec 7', 'Dec 14', 'Dec 21']);
        expect(ticks[3]).toHaveAttribute('fill', colors.ink);
        expect(ticks[3]).toHaveAttribute('font-weight', '600');
        expect(ticks[0]).toHaveAttribute('fill', colors.muted);
        expect(ticks[0]).toHaveAttribute('font-weight', '400');

        //
        // from the plot's left, a line under the weeks' names, as a month
        // chart's year is
        //
        expect(caption).toHaveTextContent('Week scored, Monday to Sunday');
        expect(caption).toHaveAttribute('x', axis.getAttribute('x1'));
        expect(caption).toHaveAttribute('fill', colors.muted);
        expect(Number(caption.getAttribute('y')) - (Number(ticks[0].getAttribute('y')) + Number(ticks[0].getAttribute('dy')))).toBe(15);
    });

    it('names no week without a place to stand', () => {
        const { container } = render(<svg><WeekTick picked='2026-11-16' colors={colors} /></svg>);

        expect(container.querySelector('text')).toBeNull();
    });

    it('puts the lowest loss at the top, each value on its axis to three places', () => {
        const { container } = draw();

        expect(valueTicks(container)).toEqual(['0.800', '0.850', '0.900', '0.950', '1.000', '1.050', '1.100']);
    });

    it('tints the week picked: the newest scored, until the reader picks another', () => {
        const { container } = draw();
        const tint = container.querySelector('.model-month-picked .recharts-reference-area-rect');

        expect(weekButton('Dec 7 – Dec 13')).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('group', { name: 'Weeks the predictions were for' })).toBeInTheDocument();
        expect(tint).toHaveAttribute('fill', colors.better);
        expect(tint).toHaveAttribute('fill-opacity', '0.08');
    });

    it('says of each week picked by its button what its numbers were, and when one not in yet is scored', async () => {
        const { container } = draw();

        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 30, for Dec 7 – Dec 13: linear-flood-alerts 0.856, baseline 0.993 (the usual count). The 48 states had 251 alerts that week. A new version went live that night.'
        );

        await userEvent.click(weekButton('Nov 16 – Nov 22'));

        expect(weekButton('Nov 16 – Nov 22')).toHaveAttribute('aria-pressed', 'true');
        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 9, for Nov 16 – Nov 22: linear-flood-alerts 0.981, baseline 1.052 (the usual count). The 48 states had 312 alerts that week. Its first version made it.'
        );

        await userEvent.click(weekButton('Dec 21 – Dec 27'));

        expect(readout(container).textContent).toBe('Made Monday night, Dec 14, for Dec 21 – Dec 27: not in yet. It’s scored on Monday night, Dec 28, once that week is over.');
    });

    it('with NOAA, names its outlook\'s loss each week, and says it issued none the week it has none for', async () => {
        const { container } = draw(noaa);

        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 30, for Dec 7 – Dec 13: linear-flood-alerts 0.856, NOAA’s outlook 1.043, baseline 0.993 (the usual count). The 48 states had 251 alerts that week. A new version went live that night.'
        );

        await userEvent.click(weekButton('Nov 23 – Nov 29'));

        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 16, for Nov 23 – Nov 29: linear-flood-alerts 0.874, baseline 0.988 (the usual count). NOAA issued no outlook for that week. The 48 states had 268 alerts that week. Its first version made it.'
        );
    });

    it('names the guess the baseline was each week: last week’s count where it was the closer', async () => {
        const rows = weatherTrackOf().map((row, at) => (at === 1 ? { ...row, usual: { ...row.usual, loss: 1.204 }, baseline: { ...row.baseline, loss: 1.087 } } : row));
        const { container } = draw({ rows: rows });

        await userEvent.click(weekButton('Nov 23 – Nov 29'));

        expect(readout(container).textContent).toBe(
            'Made Monday night, Nov 16, for Nov 23 – Nov 29: linear-flood-alerts 0.874, baseline 1.087 (last week’s count). The 48 states had 268 alerts that week. Its first version made it.'
        );
    });

    it('says the version in charge made a week whose night was kept back, as the month chart does', () => {
        const { container } = draw({ rows: weatherTrackOf(5) });

        expect(readout(container).textContent).toMatch(/^Made Monday night, Dec 7, for Dec 14 – Dec 20: .* The version in charge made it: that night’s attempt was kept back\.$/);
    });

    it('sets the note of the weeks it reads and predicts under the line of a week\'s numbers, and NOAA’s alone in its place where the chart has NOAA', () => {
        const { container, rerender } = draw();
        const note = () => readout(container).nextElementSibling;

        expect(note()).toHaveClass('model-chart-note');
        expect(note().tagName).toBe('P');
        expect(note().textContent).toBe(
            'This model learns from alerts through the Sunday before it runs on Monday night, and predicts the Monday-to-Sunday week that starts the following Monday.'
        );

        //
        // NOAA's note says which days the model looks at too, so it stands
        // alone: one note, and never the week's after it
        //
        rerender(ui(noaa));

        expect(note()).toHaveClass('model-chart-note');
        expect(note().textContent).toBe(
            'The model uses alerts up to Sunday and predicts the Monday-to-Sunday week that starts 8 days later. NOAA’s outlook here is the one it issues '
            + 'the next day, Monday, for days 8 to 14 ahead: that week’s Tuesday to the Monday after. So NOAA has seen one more day of weather than the model.'
        );
        expect(container.querySelectorAll('.model-chart-note')).toHaveLength(1);
        expect(container.textContent).not.toMatch(/This model learns from alerts|Fridays/);
    });

    it('picks the week pointed at on a wide screen, and the week tapped on a phone', () => {
        const { container, unmount } = draw();

        pointAt(container.querySelector('.recharts-wrapper'), 300);

        expect(weekButton('Nov 30 – Dec 6')).toHaveAttribute('aria-pressed', 'true');

        unmount();
        phoneScreen();

        const phone = draw().container;

        tapAt(phone.querySelector('.recharts-wrapper'), 200);

        expect(weekButton('Nov 30 – Dec 6')).toHaveAttribute('aria-pressed', 'true');
    });

    it('moves along the weeks from the keyboard', async () => {
        draw();

        await userEvent.click(weekButton('Nov 16 – Nov 22'));
        await userEvent.keyboard('{ArrowRight}');

        expect(weekButton('Nov 23 – Nov 29')).toHaveAttribute('aria-pressed', 'true');
        expect(weekButton('Nov 23 – Nov 29')).toHaveFocus();

        await userEvent.keyboard('{End}');

        expect(weekButton('Dec 21 – Dec 27')).toHaveAttribute('aria-pressed', 'true');
    });

    it('names each line at its end on a wide screen, over the weeks not in yet, NOAA\'s too where it has it, and leaves the names out on a phone', () => {
        const { container, rerender, unmount } = draw();
        const names = [...container.querySelectorAll('.model-month-ends text')];
        const dots = [...container.querySelectorAll('.recharts-line-dot')];

        expect(ends(container)).toEqual(['Baseline', 'linear-flood-alerts']);
        expect(names[0]).toHaveAttribute('fill', colors.ink);
        expect(Number(names[0].getAttribute('x'))).toBeCloseTo(Number(dots[3].getAttribute('cx')) + 10);

        rerender(ui(noaa));

        expect(ends(container)).toEqual(['Baseline', 'NOAA', 'linear-flood-alerts']);

        unmount();
        phoneScreen();

        expect(draw(noaa).container.querySelector('.model-month-ends')).toBeNull();
    });

    it('leaves out a line\'s name with no room for it before the plot\'s right edge, rather than keep room past the plot', () => {
        const { container } = draw({ ...noaa, name: 'linear-flood-alerts-of-the-48-contiguous-states' });

        expect(ends(container)).toEqual(['Baseline', 'NOAA']);
        expect(screen.getByRole('group', { name: 'Weeks the predictions were for' })).toHaveStyle({ right: '12px' });
    });

    it('names no NOAA line at its end where the newest week scored has no outlook', () => {
        const { container } = draw({ ...noaa, rows: weatherTrackOf(2, WITH_NOAA) });

        expect(legend().map((item) => item.textContent)).toContain('NOAA’s outlook');

        expect(ends(container)).toEqual(['Baseline', 'linear-flood-alerts']);
    });

    it('lists every week in its numbers, the newest first, a week not in yet as such, with the baseline\'s loss and the alerts', async () => {
        draw();

        const rows = await numbers();

        expect(heads(rows[0])).toEqual(['Made', 'Week scored', 'linear-flood-alerts', 'Baseline', 'Alerts']);
        expect(rows).toHaveLength(7);
        expect(cells(rows[1])).toEqual(['Dec 14', 'Dec 21 – Dec 27', 'not in yet', '', '']);
        expect(cells(rows[2])).toEqual(['Dec 7', 'Dec 14 – Dec 20', 'not in yet', '', '']);
        expect(cells(rows[3])).toEqual(['Nov 30', 'Dec 7 – Dec 13', '0.856', '0.993', '251']);
        expect(cells(rows[6])).toEqual(['Nov 9', 'Nov 16 – Nov 22', '0.981', '1.052', '312']);
    });

    it('with NOAA, lists its outlook\'s losses in a column of their own, "no outlook" the week it issued none', async () => {
        draw(noaa);

        const rows = await numbers();

        expect(heads(rows[0])).toEqual(['Made', 'Week scored', 'linear-flood-alerts', 'NOAA', 'Baseline', 'Alerts']);
        expect(cells(rows[1])).toEqual(['Dec 14', 'Dec 21 – Dec 27', 'not in yet', '', '', '']);
        expect(cells(rows[3])).toEqual(['Nov 30', 'Dec 7 – Dec 13', '0.856', '1.043', '0.993', '251']);
        expect(cells(rows[5])).toEqual(['Nov 16', 'Nov 23 – Nov 29', '0.874', 'no outlook', '0.988', '268']);
    });

    it('names NOAA nowhere on a record without it: no line, name, column or note', async () => {
        const { container } = draw();

        await numbers();

        expect(container.textContent).not.toMatch(/NOAA/);
        expect(container.querySelector('[aria-label*="NOAA"]')).toBeNull();
    });

    it('says a week the record has no row for was not scored, and lists it with nothing in it, nor a loss or count a week has none of', async () => {
        const rows = weatherTrackOf();
        const { container } = draw({ rows: [rows[0], rows[2], { ...rows[3], baseline: { ...rows[3].baseline, loss: null }, alerts: null }] });

        await userEvent.click(weekButton('Nov 23 – Nov 29'));

        expect(readout(container).textContent).toBe('Made Monday night, Nov 16, for Nov 23 – Nov 29: not scored.');

        const table = await numbers();

        expect(cells(table[5])).toEqual(['Nov 16', 'Nov 23 – Nov 29', '', '', '']);
        expect(cells(table[3])).toEqual(['Nov 30', 'Dec 7 – Dec 13', '0.856', '', '']);
    });

    it('says in place of its chart when its first week is scored, from the first night in its history', () => {
        const { container, rerender } = draw({ rows: [] });
        const none = () => container.querySelector('.model-track-none').textContent;

        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(none()).toBe('No weeks scored yet. Its first prediction, made Monday night, Nov 9, is for Nov 16 – Nov 22, and is scored on Monday night, Nov 23.');
        expect(container.querySelector('.model-chart')).toBeNull();

        rerender(ui({ rows: [], history: weatherHistoryOf().slice(3) }));

        expect(none()).toBe('No weeks scored yet. Its first prediction, made Monday night, Nov 30, is for Dec 7 – Dec 13, and is scored on Monday night, Dec 14.');

        [undefined, null, [], [{ day: '2026-11-09', week: null }]].forEach((history) => {
            rerender(ui({ rows: [], history: history }));

            expect(none()).toBe('No weeks scored yet.');
        });
    });

    it('dates the first week by the night its live version went live while the history is on its way, and where it could not be had', async () => {
        const { container, rerender } = draw({ rows: firstRunRows(), history: undefined, since: '2026-12-18' });

        expect(readout(container).textContent).toMatch(/^Made Friday night, Dec 18, for Dec 21 – Dec 27: linear-flood-alerts 0\.981, /);

        rerender(ui({ rows: firstRunRows(), history: null, since: '2026-12-18' }));

        expect(readout(container).textContent).toMatch(/^Made Friday night, Dec 18, for Dec 21 – Dec 27: /);

        const rows = await numbers();

        expect(cells(rows[1])).toEqual(['Dec 18', 'Dec 21 – Dec 27', '0.981', '1.052', '312']);
    });

    it('dates the first run by the Saturday it ran, before its week is scored and after', async () => {
        const { container, rerender } = draw({ rows: [], history: FIRST_RUN });

        expect(container.querySelector('.model-track-none').textContent)
            .toBe('No weeks scored yet. Its first prediction, made Saturday night, Dec 19, is for Dec 21 – Dec 27, and is scored on Monday night, Dec 28.');

        rerender(ui({ rows: firstRunRows(), history: FIRST_RUN }));

        expect(readout(container).textContent).toBe(
            'Made Saturday night, Dec 19, for Dec 21 – Dec 27: linear-flood-alerts 0.981, baseline 1.052 (the usual count). The 48 states had 312 alerts that week. Its first version made it.'
        );

        const rows = await numbers();

        expect(cells(rows[1])).toEqual(['Dec 21', 'Dec 28 – Jan 3', 'not in yet', '', '']);
        expect(cells(rows[2])).toEqual(['Dec 19', 'Dec 21 – Dec 27', '0.981', '1.052', '312']);

        await userEvent.click(weekButton('Dec 28 – Jan 3'));

        expect(readout(container).textContent).toBe('Made Monday night, Dec 21, for Dec 28 – Jan 3: not in yet. It’s scored on Monday night, Jan 4, once that week is over.');
    });

    it('describes its chart in words, for the weeks it draws, NOAA’s outlook among them where it has it', () => {
        const { container, rerender } = draw();
        const described = () => container.querySelector('.model-chart').getAttribute('aria-label');

        expect(described()).toBe('Weekly loss of linear-flood-alerts and the baseline, for Nov 16 – Dec 13. Lower is better. The numbers are in the table below.');

        rerender(ui(noaa));

        expect(described()).toBe('Weekly loss of linear-flood-alerts, NOAA’s outlook and the baseline, for Nov 16 – Dec 13. Lower is better. The numbers are in the table below.');

        rerender(ui({ rows: weatherTrackOf(1), history: null }));

        expect(described()).toBe('Weekly loss of linear-flood-alerts and the baseline, for Nov 16 – Nov 22. Lower is better. The numbers are in the table below.');
    });

    it('folds down to its title, its note too, as the month chart does', async () => {
        const { container } = draw();

        await userEvent.click(screen.getByRole('button', { name: 'Track record' }));

        expect(screen.getByRole('button', { name: 'Track record' })).toHaveAttribute('aria-expanded', 'false');
        expect(readout(container)).toBeNull();
        expect(container.querySelector('.model-chart-note')).toBeNull();
        expect(screen.queryByRole('list', { name: 'Legend' })).toBeNull();
    });
});

//
// a rates model's days beside its twin's (#350), shaped as the worker hands
// them: a weekday from Mon Nov 2 for each of `gaps`, the model that much better
// than its twin on `key` that day, each predicted by a version that read the
// rates, but where `reads` says not. Its scores are of no hold, as a model's
// before format 5 are, so the card is handed none
//
function pairOf(gaps, { reads = gaps.map(() => true), key = 'loss' } = {}) {
    const days = weekdays(gaps.length, '2026-11-02');
    const theirs = key === 'loss' ? 1.65 : 0.55;

    return {
        rows: days.map((day, at) => ({
            day: day,
            version: reads[at] ? 'with-rates' : 'without-rates',
            score: { [key]: key === 'loss' ? theirs - gaps[at] : theirs + gaps[at] },
        })),
        twinRows: days.map((day) => ({ day: day, score: { [key]: theirs } })),
        history: [{ version: 'with-rates', rates: true }, { version: 'without-rates', rates: false }],
        hold: null,
    };
}

describe('againstPoints, againstVerdict and gapScale (#350)', () => {
    it('line up the days both were scored on, oldest first, averaging each model over the last `days` of them', () => {
        const { rows, twinRows, history } = pairOf([0.004, -0.002, 0.006]);
        const points = againstPoints(rows.slice().reverse(), twinRows.slice(1), history, 'loss', null, 2);

        expect(points.map((point) => point.day)).toEqual(['2026-11-03', '2026-11-04']);
        expect(points[0]).toMatchObject({ count: 1, stands: 'worse', rates: true });
        expect(points[0].bar).toBeCloseTo(-0.002);
        expect(points[1].count).toBe(2);
        expect(points[1].mineAverage).toBeCloseTo((1.652 + 1.644) / 2);
        expect(points[1].theirsAverage).toBeCloseTo(1.65);
    });

    it('give a level day no bar, and say nothing where no day read the rates', () => {
        const { rows, twinRows, history } = pairOf([0.0004], { reads: [false] });
        const points = againstPoints(rows, twinRows, history, 'loss');

        expect(points[0]).toMatchObject({ stands: 'level', bar: null, rates: false });
        expect(againstVerdict(points, 'tables-gnn', 'loss')).toBeNull();
    });

    it('name zero and a round number each way on the bars\' axis, never finer than the score prints', () => {
        expect(gapScale([{ bar: 0.006 }, { bar: -0.002 }, { bar: null }], 'loss')).toEqual({ reach: 0.0069, ticks: [-0.005, 0, 0.005] });
        expect(gapScale([{ bar: null }], 'loss')).toEqual({ reach: 0.00115, ticks: [-0.001, 0, 0.001] });
        expect(gapScale([{ bar: 0.03 }], 'top10_wins').ticks).toEqual([-0.1, 0, 0.1]);
        expect(gapScale([{ bar: 0.0003 }], 'loss', HOUSING_TASK).ticks).toEqual([-0.0002, 0, 0.0002]);
    });
});

describe('Against tables-gnn, a rates model beside its twin (#350)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // tables-gnn-rates' card, as its page draws it on the 1-day hold: its
    // versions read the rates from Fri Nov 20, the 4 days before predicted
    // without them -- see ratesTrackOf
    //
    const ui = (props = {}) => (
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <AgainstCard
                name='tables-gnn-rates'
                twin='tables-gnn'
                rows={ratesTrackOf()}
                twinRows={twinTrackOf()}
                history={ratesHistoryOf()}
                score='loss'
                hold={1}
                days={20}
                {...props}
            />
        </ThemeModeContext.Provider>
    );
    const draw = (props) => render(ui(props));
    const verdict = (container) => container.querySelector('.model-verdict');
    const charts = (container) => container.querySelectorAll('.recharts-wrapper');
    const tips = (container) => container.querySelectorAll('.recharts-tooltip-wrapper .model-chart-tip');
    const READING = { rows: ratesTrackOf({ reading: 25 }), history: ratesHistoryOf({ reading: 25 }) };

    it('says over its charts on how many of the last 20 scored days it beat its twin, and by how much on average', () => {
        const { container } = draw(READING);

        expect(container.querySelector('section')).toHaveClass('model-card', 'model-against');
        expect(screen.getByRole('heading', { level: 5, name: 'Against tables-gnn' })).toBeInTheDocument();
        expect(screen.getByText('tables-gnn-rates is tables-gnn with the rates added. Both are scored on the same days.'))
            .toHaveClass('model-card-sub');
        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 13 of the last 20 scored days, by 0.002 on average.');
    });

    it('counts every scored day so far, until there are 20, and leaves out those predicted before the rates', () => {
        const { container } = draw();

        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 6 of its 9 scored days so far, by 0.002 on average.');
    });

    it('counts the last 20 scored days once there are 20, tinting none behind the bars until one falls outside them', () => {
        const gaps = Array.from({ length: 20 }, (_, at) => (at < 13 ? 0.004 : -0.002));
        const { container } = draw(pairOf(gaps));

        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 13 of the last 20 scored days, by 0.002 on average.');
        expect(container.querySelector('.model-against-window')).toBeNull();
    });

    it('says where it did worse on average, or level, and a single day as a day', () => {
        const worse = draw(pairOf([-0.004, 0.001, -0.003]));

        expect(verdict(worse.container)).toHaveTextContent('Beat tables-gnn on 1 of its 3 scored days so far, but did 0.002 worse on average.');

        worse.unmount();

        const level = draw(pairOf([0.002, -0.002]));

        expect(verdict(level.container)).toHaveTextContent('Beat tables-gnn on 1 of its 2 scored days so far, and the two were level on average.');

        level.unmount();

        expect(verdict(draw(pairOf([0.003])).container)).toHaveTextContent('Beat tables-gnn on 1 of its 1 scored day so far, by 0.003 on average.');
    });

    it('shades the days predicted before the rates in both charts, names them over the lines, and keys them', () => {
        const { container } = draw();
        const bands = container.querySelectorAll('.model-before-rates');

        expect(bands).toHaveLength(2);
        expect(bands[0].querySelector('text')).toHaveTextContent('Before the rates');
        expect(bands[1].querySelector('text')).toBeNull();
        expect(within(screen.getByRole('list', { name: 'Legend, against tables-gnn' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
            'tables-gnn-rates',
            'tables-gnn',
            'Before the rates',
            'Each line is the average of the last 20 days both were scored. Lower is better, so the smallest numbers are at the top.',
        ]);
    });

    it('shades each run of days before the rates on its own', () => {
        const { container } = draw(pairOf([0.004, 0.004, 0.004, 0.004], { reads: [false, true, false, true] }));

        expect(container.querySelectorAll('.model-before-rates')).toHaveLength(4);
        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 2 of its 2 scored days so far, by 0.004 on average.');
    });

    it('says, in place of its charts, where no scored day was predicted with the rates', () => {
        const { container } = draw({ rows: ratesTrackOf({ reading: 0 }), history: ratesHistoryOf({ reading: 0 }) });

        expect(container.querySelector('.model-track-none')).toHaveTextContent('No scored day was predicted with the rates yet.');
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(verdict(container)).toBeNull();
    });

    it('says so while its twin\'s track record is on its way, and where it could not be had', () => {
        const { container, rerender } = draw({ twinRows: undefined });

        expect(container.querySelector('.model-note')).toHaveTextContent('Loading tables-gnn’s track record…');
        expect(container.querySelector('.model-chart')).toBeNull();

        rerender(ui({ twinRows: null }));

        expect(container.querySelector('.model-note')).toHaveTextContent('The track record of tables-gnn could not be loaded.');
    });

    it('follows the hold picked, as the track record does', () => {
        const { container } = draw({ hold: 5 });

        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 3 of its 4 scored days so far, by 0.003 on average.');
        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Loss on the 5-day hold of tables-gnn-rates and tables-gnn on the same 8 scored days/));
    });

    it('follows the score picked, higher better on a score where it is', () => {
        const { container } = draw({ ...pairOf([0.004, -0.003, 0.002], { key: 'auc_up' }), score: 'auc_up' });
        const ticks = yTicks(charts(container)[0]);
        const top = ticks.reduce((a, b) => (a.y < b.y ? a : b));
        const bottom = ticks.reduce((a, b) => (a.y > b.y ? a : b));

        expect(verdict(container)).toHaveTextContent('Beat tables-gnn on 2 of its 3 scored days so far, by 0.001 on average.');
        expect(screen.getByText(/^Each line is the average of the last 20 days both were scored\. Higher is better\.$/)).toHaveClass('model-legend-note');
        expect(top.value).toBeGreaterThan(bottom.value);
    });

    it('draws each model\'s average as a line, its own in blue over its twin\'s in gray', () => {
        const { container } = draw();
        const colors = chartColors('light');
        const [theirs, mine] = container.querySelectorAll('.recharts-line-curve');

        expect(theirs).toHaveAttribute('stroke', colors.muted);
        expect(theirs).toHaveAttribute('stroke-width', '2');
        expect(mine).toHaveAttribute('stroke', colors.better);
        expect(mine).toHaveAttribute('stroke-width', '2.5');
    });

    it('draws a bar each day, blue where it did better, red where worse, and none where the two were level', () => {
        const { container } = draw(pairOf([0.004, -0.003, 0.0004]));
        const colors = chartColors('light');

        expect(container.querySelectorAll('.model-gap-bar-better')).toHaveLength(1);
        expect(container.querySelector('.model-gap-bar-better')).toHaveAttribute('fill', colors.better);
        expect(container.querySelectorAll('.model-gap-bar-worse')).toHaveLength(1);
        expect(container.querySelector('.model-gap-bar-worse')).toHaveAttribute('fill', colors.worse);
        expect(container.querySelector('.model-gap-bar-level')).toBeNull();
        expect(screen.getByRole('heading', { level: 6, name: 'How far tables-gnn-rates beat or missed tables-gnn each day' })).toHaveClass('model-card-minor');
    });

    it('rounds each bar\'s corners 2px, as every bar on the model pages is', () => {
        const { container } = draw(pairOf([0.004, -0.003]));

        expect([...container.querySelectorAll('.model-gap-bar')].map((bar) => bar.getAttribute('radius'))).toEqual(['2', '2']);
    });

    it('names zero and a round number each way on the bars\' axis', () => {
        const { container } = draw(READING);
        const bars = charts(container)[1];

        expect([...bars.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')].map((tick) => tick.textContent)).toEqual(['−0.005', '0', '+0.005']);
    });

    //
    // the newest day's right edge, which recharts works out from the plot's
    // width, can land a hair past the plot's on some widths -- 518px among
    // them -- which recharts takes for outside the plot, and by default drops
    // an area for: here the newest nights' Before the rates bands, which reach
    // that edge where the newest nights skip the rates, and the last 20 days'
    // tint, which always does (#370)
    //
    it('keeps the Before the rates bands and the last 20 days’ tint where the newest day’s edge lands a hair past the plot’s', () => {
        const late = ratesHistoryOf({ reading: 25 }).map((night, at, all) => (at >= all.length - 3 ? { ...night, rates: false } : night));
        const real = ResponsiveContainer.getMockImplementation();

        ResponsiveContainer.mockImplementation((props) => React.cloneElement(props.children, { width: 518, height: props.height || 300 }));
        try {
            const { container } = draw({ rows: READING.rows, history: late });

            expect(container.querySelectorAll('.model-before-rates')).toHaveLength(4);
            expect(charts(container)[1].querySelector('.model-against-window')).not.toBeNull();
        } finally {
            ResponsiveContainer.mockImplementation(real);
        }
    });

    it('tints and keys the last 20 scored days behind the bars once there are more, and keys better and worse alone until then', () => {
        const { container, unmount } = draw(READING);
        const key = () => within(screen.getByRole('list', { name: 'Legend, each day' })).getAllByRole('listitem').map((item) => item.textContent);

        expect(charts(container)[1].querySelector('.model-against-window')).not.toBeNull();
        expect(key()).toEqual(['Better than tables-gnn', 'Worse than tables-gnn', 'The last 20 scored days']);

        unmount();

        const before = draw();

        expect(before.container.querySelector('.model-against-window')).toBeNull();
        expect(key()).toEqual(['Better than tables-gnn', 'Worse than tables-gnn']);
    });

    it('gives each day\'s averages and how it stood in a table, the newest first, and which days read the rates', async () => {
        draw();

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Loss on the 1-day hold, against tables-gnn' })).getAllByRole('row');
        const cells = (row) => within(row).getAllByRole('cell').map((cell) => cell.textContent);

        expect(within(rows[0]).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Day', 'tables-gnn-rates, 20 days', 'tables-gnn, 20 days', 'Against tables-gnn', 'Predicted']);
        expect(cells(rows[1])[0]).toBe('Dec 3');
        expect(cells(rows[1]).slice(3)).toEqual(['▲ 0.004 better', 'with the rates']);
        expect(rows[1].querySelector('.model-gap-better .model-gap-arrow')).toHaveTextContent('▲');
        expect(cells(rows[13])[0]).toBe('Nov 16');
        expect(cells(rows[13]).slice(3)).toEqual(['▼ 0.003 worse', 'before the rates']);
        expect(rows[13].querySelector('.model-gap-worse .model-gap-arrow')).toHaveTextContent('▼');
    });

    it('leaves the column of which days read the rates out of its table where every day did', async () => {
        draw(pairOf([0.004, 0.0004]));

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, against tables-gnn' });

        expect(within(table).queryByText('Predicted')).toBeNull();
        expect(within(table).getAllByRole('row')[1]).toHaveTextContent('level');
    });

    it('describes its charts in words', () => {
        const { container } = draw();
        const [lines, bars] = container.querySelectorAll('.model-chart');

        expect(lines).toHaveAttribute(
            'aria-label',
            'Loss on the 1-day hold of tables-gnn-rates and tables-gnn on the same 13 scored days, as averages of the last 20 days. Beat tables-gnn on 6 of its 9 scored days so far, by 0.002 on average. The numbers are in the table below.'
        );
        expect(bars).toHaveAttribute('aria-label', 'How much better or worse tables-gnn-rates scored than tables-gnn each day. 8 of 13 days were better.');
    });

    it('averages over 20 days, on no hold, where it is handed neither', () => {
        const { rows, twinRows, history } = pairOf([0.004, -0.001]);

        render(<AgainstCard name='tables-gnn-rates' twin='tables-gnn' rows={rows} twinRows={twinRows} history={history} score='loss' />);

        expect(screen.getByText(/^Each line is the average of the last 20 days both were scored\./)).toHaveClass('model-legend-note');
        expect(screen.getByText('Beat tables-gnn on 1 of its 2 scored days so far, by 0.002 on average.')).toHaveClass('model-verdict');
    });

    it('says a single day as a day in its charts\' words', () => {
        const { container } = draw(pairOf([0.003]));
        const [lines, bars] = container.querySelectorAll('.model-chart');

        expect(lines).toHaveAttribute('aria-label', expect.stringContaining('on the same 1 scored day, as averages'));
        expect(bars).toHaveAttribute('aria-label', expect.stringMatching(/1 of 1 day was better\.$/));
    });

    it('shows each model\'s average over the lines for the day pointed at', () => {
        const { container } = draw();

        pointAt(charts(container)[0], 567);

        const tip = tips(container)[0];

        expect(tip.querySelector('.model-tip-title')).toHaveTextContent('Thu, Dec 3, 2026');
        expect([...tip.querySelectorAll('.model-tip-name')].map((name) => name.textContent)).toEqual(['tables-gnn-rates, last 13 days', 'tables-gnn, last 13 days']);
        expect(tip.querySelector('.model-tip-foot')).toBeNull();
        expect(tips(container)).toHaveLength(1);
    });

    it('says of a day predicted before the rates that it is left out of the count', () => {
        const { container } = draw();

        pointAt(charts(container)[0], 76);

        const tip = tips(container)[0];

        expect([...tip.querySelectorAll('.model-tip-name')].map((name) => name.textContent)).toEqual(['tables-gnn-rates, last day', 'tables-gnn, last day']);
        expect(tip.querySelector('.model-tip-foot')).toHaveTextContent('Predicted before the rates: left out of the count');
    });

    it('shows how far it beat or missed its twin over the bars, and both models\' scores that day', () => {
        const { container } = draw(pairOf([0.004, -0.003, 0.0004]));
        const colors = chartColors('light');

        pointAt(charts(container)[1], 145, 40);

        const tip = tips(container)[0];

        expect([...tip.querySelectorAll('.model-tip-name')].map((name) => name.textContent)).toEqual(['0.004 better than tables-gnn', 'tables-gnn-rates', 'tables-gnn']);
        expect(tip.querySelector('.model-tip-row rect')).toHaveAttribute('fill', colors.better);
        expect([...tip.querySelectorAll('.model-tip-value')].map((value) => value.textContent)).toEqual(['', '1.646', '1.650']);
    });

    it('says a day the two were level is level, and marks a worse one in red', async () => {
        const { container } = draw(pairOf([0.004, -0.003, 0.0004]));
        const colors = chartColors('light');

        pointAt(charts(container)[1], 500, 40);

        expect(tips(container)[0].querySelector('.model-tip-name')).toHaveTextContent('Level with tables-gnn');
        expect(tips(container)[0].querySelector('.model-tip-row rect')).toBeNull();

        await act(async () => new Promise((done) => setTimeout(done, 40)));

        pointAt(charts(container)[1], 322, 40);

        expect(tips(container)[0].querySelector('.model-tip-name')).toHaveTextContent('0.003 worse than tables-gnn');
        expect(tips(container)[0].querySelector('.model-tip-row rect')).toHaveAttribute('fill', colors.worse);
    });

    it('opens a day\'s popup on a phone where it is tapped', () => {
        phoneScreen();

        const { container } = draw();

        tapAt(charts(container)[0], 300);

        expect(tips(container)).toHaveLength(1);
    });

    it('folds down to its title, as the page\'s other cards do', async () => {
        const { container } = draw();

        await userEvent.click(screen.getByRole('button', { name: 'Against tables-gnn' }));

        expect(screen.getByRole('button', { name: 'Against tables-gnn' })).toHaveAttribute('aria-expanded', 'false');
        expect(verdict(container)).toBeNull();
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(JSON.stringify(window.localStorage)).toMatch(/against/);
    });
});

describe('againstPoints and againstVerdict, for a model beside the one it starts from (#361)', () => {
    it('count every day both were scored, whatever its history says, or with none', () => {
        const { rows, twinRows, history } = pairOf([0.004, -0.002], { reads: [true, false] });
        const counted = (...rest) => againstPoints(rows, twinRows, ...rest).map((each) => each.rates);

        expect(counted(history, 'loss')).toEqual([true, false]);
        expect(counted(history, 'loss', null, 20, null, true)).toEqual([true, true]);
        expect(counted(undefined, 'loss', null, 20, null, true)).toEqual([true, true]);
    });

    it('name it in what the card says: how many days it won, and how it did on average', () => {
        const said = (gaps, days = 20) => {
            const { rows, twinRows } = pairOf(gaps);
            const points = againstPoints(rows, twinRows, undefined, 'loss', null, days, null, true);

            return againstVerdict(points, 'tables-gnn', 'loss', days, null, 'tables-gnn-prices');
        };

        expect(said([0.004, 0.002, -0.003])).toBe('tables-gnn-prices beat tables-gnn on 2 of 3 scored days so far, and by 0.001 on average.');
        expect(said([-0.004, 0.001, -0.003])).toBe('tables-gnn-prices beat tables-gnn on 1 of 3 scored days so far, but did 0.002 worse on average.');
        expect(said([0.002, -0.002])).toBe('tables-gnn-prices beat tables-gnn on 1 of 2 scored days so far, and the two were level on average.');
        expect(said([0.003])).toBe('tables-gnn-prices beat tables-gnn on 1 of 1 scored day so far, and by 0.003 on average.');
        expect(said([0.004, -0.001, 0.003], 2)).toBe('tables-gnn-prices beat tables-gnn on 1 of the last 2 scored days, and by 0.001 on average.');
        expect(said([])).toBeNull();
    });
});

describe('Against tables-gnn, tables-gnn-prices beside the model it starts from (#361)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    //
    // its record and tables-gnn's once it has `count` scored days, as its page
    // hands them: on no hold, and with no history
    //
    const recordsAt = (count) => {
        const records = pricesRecordsOf(count);

        return { rows: records['tables-gnn-prices'], twinRows: records['tables-gnn'] };
    };
    const FULL = recordsAt(23);
    const FEW = recordsAt(3);
    const ui = (props = {}) => (
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <AgainstCard
                name='tables-gnn-prices'
                twin='tables-gnn'
                {...FULL}
                score='move_pinball'
                days={20}
                about={onlyWords({ name: 'tables-gnn-prices' }).against[props.score || 'move_pinball']}
                rates={false}
                {...props}
            />
        </ThemeModeContext.Provider>
    );
    const draw = (props) => render(ui(props));
    const verdict = (container) => container.querySelector('.model-verdict');
    const charts = (container) => container.querySelectorAll('.recharts-wrapper');
    const tip = (container) => container.querySelector('.recharts-tooltip-wrapper .model-chart-tip');
    const keyed = (name) => within(screen.getByRole('list', { name: name })).getAllByRole('listitem').map((item) => item.textContent);
    const axis = (container) => [...charts(container)[1].querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick')].map((tick) => tick.textContent);

    it('says what the gap means on the size of the move, and how many of the last 20 scored days it won', () => {
        const { container } = draw();

        expect(container.querySelector('section')).toHaveClass('model-card', 'model-against');
        expect(screen.getByRole('heading', { level: 5, name: 'Against tables-gnn' })).toBeInTheDocument();
        expect(container.querySelector('.model-card-sub').textContent).toBe(
            'tables-gnn-prices starts from tables-gnn’s size of the move, so the gap between the two is what the daily prices add. Both are scored on the same days. Lower is better.'
        );
        expect(verdict(container).textContent).toBe('tables-gnn-prices beat tables-gnn on 16 of the last 20 scored days, and by 0.001 on average.');
    });

    it('runs its lines\' axis by thousandths on the size of the move, no two of them alike, the lowest at the top', () => {
        const { container } = draw();
        const ticks = [...charts(container)[0].querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick')]
            .map((tick) => ({ y: Number(tick.querySelector('line, text').getAttribute('y')), says: tick.textContent }))
            .sort((a, b) => a.y - b.y);

        expect(ticks.map((tick) => tick.says)).toEqual(['0.26', '0.261', '0.262', '0.263']);
    });

    it('says on loss what else the gap counts', () => {
        const { container } = draw({ score: 'loss' });

        expect(container.querySelector('.model-card-sub').textContent).toBe(
            'On loss, the gap also counts tables-gnn’s predictions of up or down and of beating the average stock, which tables-gnn-prices doesn’t make. To see only what the daily prices add, pick “Size of the move”. Both are scored on the same days. Lower is better.'
        );
        expect(verdict(container).textContent).toBe('tables-gnn-prices beat tables-gnn on 20 of the last 20 scored days, and by 0.004 on average.');
    });

    it.each([
        ['move_pinball', 'tables-gnn-prices beat tables-gnn on 2 of 3 scored days so far, and by 0.001 on average.'],
        ['loss', 'tables-gnn-prices beat tables-gnn on 3 of 3 scored days so far, and by 0.004 on average.'],
    ])('counts each scored day so far on %s until there are 20, tinting none', (score, says) => {
        const { container } = draw({ ...FEW, score: score });

        expect(verdict(container).textContent).toBe(says);
        expect(container.querySelector('.model-against-window')).toBeNull();
        expect(keyed('Legend, each day')).toEqual(['Better than tables-gnn', 'Worse than tables-gnn']);
    });

    it('keys its two lines and its bars, and says which way each runs', () => {
        const { container } = draw();

        expect(keyed('Legend, against tables-gnn')).toEqual([
            'tables-gnn-prices',
            'tables-gnn',
            'Each line is the last 20 days’ average. Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(screen.getByRole('heading', { level: 6, name: 'How far tables-gnn-prices beat or missed tables-gnn each day' })).toHaveClass('model-card-minor');
        expect(keyed('Legend, each day')).toEqual(['Better than tables-gnn', 'Worse than tables-gnn', 'The last 20 scored days']);
        expect(container.querySelector('.recharts-wrapper .model-against-window')).not.toBeNull();
        expect(axis(container)).toEqual(['worse', '', 'better']);
    });

    it('draws a bar for each of its own scored days, and none for the days tables-gnn had before them', () => {
        const { container } = draw();

        expect(FULL.twinRows).toHaveLength(66);
        expect(container.querySelectorAll('.model-gap-bar-better')).toHaveLength(18);
        expect(container.querySelectorAll('.model-gap-bar-worse')).toHaveLength(5);
    });

    it('describes its charts in words', () => {
        const { container } = draw();
        const [lines, bars] = container.querySelectorAll('.model-chart');

        expect(lines).toHaveAttribute(
            'aria-label',
            'Size of the move of tables-gnn-prices and tables-gnn on the same 23 scored days, as averages of the last 20 days. tables-gnn-prices beat tables-gnn on 16 of the last 20 scored days, and by 0.001 on average. The numbers are in the table below.'
        );
        expect(bars).toHaveAttribute('aria-label', 'How much better or worse tables-gnn-prices scored than tables-gnn each day. 18 of 23 days were better.');
    });

    it('gives a day\'s numbers in a popup over each chart, with no note under them', () => {
        const { container, unmount } = draw(FEW);

        pointAt(charts(container)[0], 500);

        expect(rowsIn(tip(container))).toEqual([['tables-gnn-prices, last 3 days', '0.261'], ['tables-gnn, last 3 days', '0.262']]);
        expect(tip(container).querySelector('.model-tip-foot')).toBeNull();

        unmount();

        const bars = draw(FEW).container;

        pointAt(charts(bars)[1], 322, 40);

        expect(rowsIn(tip(bars))).toEqual([['0.002 worse than tables-gnn', ''], ['tables-gnn-prices', '0.266'], ['tables-gnn', '0.264']]);
        expect(tip(bars).querySelector('.model-tip-foot')).toBeNull();
    });

    it('lists its days with no column of how each was predicted', async () => {
        draw(FEW);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Size of the move, against tables-gnn' })).getAllByRole('row')
            .map((row) => [...row.children].map((cell) => cell.textContent));

        expect(rows).toEqual([
            ['Day', 'tables-gnn-prices, 20 days', 'tables-gnn, 20 days', 'Against tables-gnn'],
            ['Dec 15', '0.261', '0.262', '▲ 0.002 better'],
            ['Dec 14', '0.263', '0.263', '▼ 0.002 worse'],
            ['Dec 11', '0.260', '0.262', '▲ 0.002 better'],
        ]);
    });

    it.each(['move_pinball', 'loss'])('says nothing of the rates on %s, in its words, its popup or its numbers, even with a history that does', async (score) => {
        const { container } = draw({ score: score, history: ratesHistoryOf() });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));
        pointAt(charts(container)[0], 567);

        expect(tip(container)).not.toBeNull();
        expect(container.innerHTML).not.toMatch(/rates/i);
    });

    it.each(['move_pinball', 'loss'])('is not drawn on %s before its first scored day, whether or not tables-gnn\'s record is in', (score) => {
        const none = recordsAt(0);
        const { container, rerender } = draw({ ...none, score: score });

        expect(none.twinRows).not.toHaveLength(0);
        expect(container).toBeEmptyDOMElement();

        [undefined, null].forEach((twinRows) => {
            rerender(ui({ rows: none.rows, twinRows: twinRows, score: score }));

            expect(container).toBeEmptyDOMElement();
        });

        //
        // nor with days of its own that have no score
        //
        rerender(ui({ rows: FEW.rows.map((row) => ({ ...row, score: { ...row.score, [score]: null } })), twinRows: undefined, score: score }));

        expect(container).toBeEmptyDOMElement();
    });

    it('is not drawn where the two were never scored on the same day', () => {
        const { container } = draw({ twinRows: FULL.twinRows.filter((row) => row.day < FULL.rows[0].day) });

        expect(container).toBeEmptyDOMElement();
    });

    it('says so under its title while tables-gnn\'s record is on its way, and where it could not be had', () => {
        const { container, rerender } = draw({ twinRows: undefined });

        expect(container.querySelector('.model-note').textContent).toBe('Loading tables-gnn’s track record…');
        expect(container.querySelector('.model-card-sub')).toHaveTextContent(/^tables-gnn-prices starts from tables-gnn’s size of the move/);
        expect(container.querySelector('.model-chart')).toBeNull();

        rerender(ui({ twinRows: null }));

        expect(container.querySelector('.model-note').textContent).toBe('The track record of tables-gnn could not be loaded.');
    });

    it('says nothing under its title where it is handed no text', () => {
        const { container } = draw({ about: undefined });

        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(verdict(container)).not.toBeNull();
    });

    it('leaves a rates model\'s card in its own words, its bars\' axis in numbers', () => {
        const { container } = draw({
            name: 'tables-gnn-rates',
            rows: ratesTrackOf(),
            twinRows: twinTrackOf(),
            history: ratesHistoryOf(),
            score: 'loss',
            hold: 1,
            about: undefined,
            rates: undefined,
        });

        expect(container.querySelector('.model-card-sub').textContent).toBe('tables-gnn-rates is tables-gnn with the rates added. Both are scored on the same days.');
        expect(verdict(container).textContent).toBe('Beat tables-gnn on 6 of its 9 scored days so far, by 0.002 on average.');
        expect(keyed('Legend, against tables-gnn').slice(2)).toEqual([
            'Before the rates',
            'Each line is the average of the last 20 days both were scored. Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(axis(container)).toEqual(['−0.005', '0', '+0.005']);
    });

    it.each([['5m', '5-minute hold'], ['15m', '15-minute hold']])('takes a hold of minutes, %s, as the track record does', (hold, name) => {
        const { container } = draw({ name: 'tables-minutes', rows: minutesTrackOf(), twin: 'other', twinRows: minutesTrackOf(), score: 'loss', hold: hold, about: undefined });

        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(new RegExp(`^Loss on the ${name} of tables-minutes and other on the same 17 scored days`)));
        expect(verdict(container).textContent).toBe('tables-minutes beat other on 0 of 17 scored days so far, and the two were level on average.');
    });
});

//
// mlp-refinery-floods' record and history (#376), as its page hands them on the
// morning of Thu Jun 24, 2027: 105 nights scored, Mon Dec 21, 2026 to Fri May
// 21, 2027, and the 21 after them, Mon May 24 to Wed Jun 23, not in yet; and
// its seven monthly versions, the first on Dec 21 -- see refinerTrackOf. Its
// two picks, as its summary names them, and Valero alone, the GNN's
//
const REFINER_TODAY = '2027-06-24';
const REFINER_TRACK = refinerTrackOf();
const REFINER_HISTORY = refinerHistoryOf();
const REFINER_MODEL = refinerModelOf();
const BOTH_PICKS = [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }];
const VALERO_ONLY = [{ id: 'VLO', name: 'Valero' }];
const REFINER_NIGHTS = refinerPoints(REFINER_TRACK, 'VLO', REFINER_TODAY).map((point) => point.night);

//
// the line under the chart on the newest scored night, Fri May 21, for Valero,
// as the issue gives it -- with its version named by the morning it ran
//
const MAY_21 = 'Night of Fri, May 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.';

//
// a refiner model's record as a format 17 report hands it (#376), its Up/down
// accuracy as before, beside each night's loss and Up/down AUC and the same
// model's without the floods, made up for these tests: its loss, averaged over
// the last 20 nights, 0.684 on the newest scored night, Fri May 21, and 0.0001
// more each night before it, beside 0.690 without the floods; its Up/down AUC,
// pooled by the trainer over the night and the 19 scored nights before it,
// 0.570 on May 21 and 0.001 less each night before it, beside 0.510 -- none on
// the first two nights, before one pick had gone up and another down. Each
// AUC's count is how many of the last 20 rows have one, which the chart does
// not read
//
const MAY_21_AT = REFINER_NIGHTS.indexOf('2027-05-21');

function scoredTrackOf(rows = REFINER_TRACK) {
    return rows.map((row) => {
        const back = MAY_21_AT - REFINER_NIGHTS.indexOf(row.day);
        const pooled = back < MAY_21_AT - 1;

        return {
            ...row,
            average: { ...row.average, loss: 0.684 + back / 10000, auc_up: pooled ? 0.57 - back / 1000 : null },
            baseline_average: { ...row.baseline_average, loss: 0.69, auc_up: pooled ? 0.51 : null },
            average_counts: { ...row.average_counts, loss: row.average_counts.acc_up, auc_up: pooled ? Math.min(MAY_21_AT - 1 - back, 20) : 0 },
        };
    });
}

const SCORED_TRACK = scoredTrackOf();

describe('refinerPoints, refinerLine and firstRefinerLine (#376)', () => {
    const pointOn = (night, pick = 'VLO', rows = REFINER_TRACK) => refinerPoints(rows, pick, REFINER_TODAY).find((point) => point.night === night);

    it('lay out each scored night oldest first, then each night not in yet, through the night before today', () => {
        const points = refinerPoints(REFINER_TRACK.slice().reverse(), 'VLO', REFINER_TODAY);

        expect(points).toHaveLength(126);
        expect(points[0]).toEqual({
            night: '2026-12-21',
            model: 0.5,
            baseline: 0.5,
            count: 1,
            version: '20261221_mlp-refinery-floods',
            call: { up: true, wentUp: false, pushedUp: true },
            waiting: false,
        });
        expect(points[104]).toMatchObject({ night: '2027-05-21', model: 0.675, baseline: 0.65, count: 20, waiting: false });
        expect(points[105]).toEqual({ night: '2027-05-24', model: null, baseline: null, count: null, version: null, call: null, waiting: true });
        expect(points[125].night).toBe('2027-06-23');
        expect(points.filter((point) => point.waiting)).toHaveLength(21);
    });

    it('give the call for the pick asked for, and none for a pick a night has no call on', () => {
        expect(pointOn('2027-05-21', 'refiners5').call).toEqual({ up: true, wentUp: true, pushedUp: false });
        expect(pointOn('2027-05-21', 'refiners5', refinerTrackOf('gnn-refinery-floods')).call).toBeNull();
        expect(pointOn('2027-05-21', 'VLO', REFINER_TRACK.map(({ by_pick, ...row }) => row)).call).toBeNull();
        expect(pointOn('2027-05-21', 'VLO', REFINER_TRACK.map((row) => ({ ...row, by_pick: { VLO: { ...row.by_pick.VLO, chance: null } } }))).call).toBeNull();
        expect(pointOn('2027-05-21', 'VLO', REFINER_TRACK.map((row) => ({ ...row, by_pick: { VLO: { chance: 0.4, went_up: null } } }))).call)
            .toEqual({ up: false, wentUp: null, pushedUp: null });
        expect(pointOn('2027-05-21', 'VLO', REFINER_TRACK.map(({ version, ...row }) => row)).version).toBeNull();
    });

    it('have no nights not in yet for a retired model, before today passes the newest scored night, or with no scored night', () => {
        expect(refinerPoints(REFINER_TRACK, 'VLO', REFINER_TODAY, true)).toHaveLength(105);
        expect(refinerPoints(REFINER_TRACK, 'VLO', '2027-05-24')).toHaveLength(105);
        expect(refinerPoints(REFINER_TRACK, 'VLO', '2027-05-25')).toHaveLength(106);
        expect(refinerPoints([], 'VLO', REFINER_TODAY)).toEqual([]);
    });

    it('say the call on a scored night, whether it was right, which way the floods pushed it, the version and the averages', () => {
        expect(refinerLine(pointOn('2027-05-21'), 'Valero', true, REFINER_HISTORY)).toBe(MAY_21);
        expect(refinerLine(pointOn('2027-05-21', 'refiners5'), 'the five refiners', true, REFINER_HISTORY)).toBe(
            'Night of Fri, May 21: it called up, and the five refiners went up, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
        expect(refinerLine(pointOn('2027-05-20'), 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Thu, May 20: it called down, and Valero went down, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
        expect(refinerLine(pointOn('2027-01-12'), 'Valero', true, REFINER_HISTORY)).toMatch(/^Night of Tue, Jan 12: it called down, and Valero went up, so the call was wrong\. The floods pushed the call toward down\. Made by the version of Tue Jan 5\./);
        expect(refinerLine(pointOn('2027-05-03'), 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Mon, May 3: it called up, and Valero went up, so the call was right. The floods pushed the call toward up. Made by the version of Tue May 4. Last 20 nights, over both picks: 65.0% right, against 60.0% for always up.'
        );
    });

    it('say nothing of both picks for a model with one, and count the nights an average takes in while it has fewer than 20', () => {
        expect(refinerLine(pointOn('2027-05-21'), 'Valero', false, REFINER_HISTORY)).toMatch(/ Last 20 nights: 67\.5% right, against 65\.0% for always up\.$/);
        expect(refinerLine(pointOn('2026-12-21'), 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Mon, Dec 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward up. Made by the version of Tue Dec 22. That night, over both picks: 50.0% right, against 50.0% for always up.'
        );
        expect(refinerLine(pointOn('2026-12-23'), 'Valero', true, REFINER_HISTORY)).toMatch(/ Last 3 nights, over both picks: 50\.0% right, against 50\.0% for always up\.$/);
        expect(refinerLine({ ...pointOn('2027-05-21'), count: null }, 'Valero')).toMatch(/ Last 20 nights: 67\.5% right/);
        expect(refinerLine(pointOn('2027-05-21'), 'Valero', false, REFINER_HISTORY, 10)).toMatch(/ Last 10 nights: 67\.5% right/);
    });

    it('leave out the version while the history is not in, or where it has no version by that name', () => {
        const words = /Made by/;

        expect(refinerLine(pointOn('2027-05-21'), 'Valero')).not.toMatch(words);
        expect(refinerLine(pointOn('2027-05-21'), 'Valero', true, undefined)).not.toMatch(words);
        expect(refinerLine(pointOn('2027-05-21'), 'Valero', true, refinerHistoryOf(undefined, 5))).not.toMatch(words);
        expect(refinerLine({ ...pointOn('2027-05-21'), version: null }, 'Valero', true, REFINER_HISTORY)).not.toMatch(words);
    });

    it('say so where a night has no call on the pick, or no result for it, and leave out the floods where the row does not say', () => {
        const point = pointOn('2027-05-21');

        expect(refinerLine({ ...point, call: null }, 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Fri, May 21: there’s no call for Valero. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
        expect(refinerLine({ ...point, call: { up: true, wentUp: null, pushedUp: null } }, 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Fri, May 21: it called up, and there’s no result for Valero. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
    });

    it('say when a night not in yet is scored: its sell day, 21 trading days after it', () => {
        expect(refinerLine(pointOn('2027-05-24'), 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Mon, May 24: not in yet. Its 20 days end on Thu, Jun 24, and it’s scored that night.'
        );
        expect(refinerLine(pointOn('2027-06-23'), 'Valero', true, REFINER_HISTORY)).toBe(
            'Night of Wed, Jun 23: not in yet. Its 20 days end on Fri, Jul 23, and it’s scored that night.'
        );
    });

    it('say when the first result comes in, until that day has gone by, and only that none is scored without a first night', () => {
        const first = 'Its first result comes in on Fri, Jan 22, once the first night’s 20 trading days are over.';
        const before = refinerModelOf(undefined, { results: false });

        expect(firstRefinerLine(before, '2026-12-22')).toBe(first);
        expect(firstRefinerLine(before, '2027-01-22')).toBe(first);
        expect(firstRefinerLine(before, '2027-01-25')).toBe('No nights scored yet.');
        expect(firstRefinerLine({ ...before, started: null }, '2026-12-22')).toBe(first);
        expect(firstRefinerLine({ ...before, started: null, live: null }, '2026-12-22')).toBe('No nights scored yet.');
    });
});

describe('refinerPoints and refinerLine on Loss and Up/down AUC, from format 17 (#376)', () => {
    const scoredOn = (night, score, rows = SCORED_TRACK) => refinerPoints(rows, 'VLO', REFINER_TODAY, false, score).find((point) => point.night === night);
    const START = 'Night of Fri, May 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward down. Made by the version of Tue May 4.';

    it('stay on Up/down accuracy where no score is named', () => {
        expect(refinerPoints(SCORED_TRACK, 'VLO', REFINER_TODAY)).toEqual(refinerPoints(SCORED_TRACK, 'VLO', REFINER_TODAY, false, 'acc_up'));
        expect(refinerPoints(SCORED_TRACK, 'VLO', REFINER_TODAY)[MAY_21_AT]).toMatchObject({ model: 0.675, baseline: 0.65, count: 20 });
        expect(refinerLine(scoredOn('2027-05-21', 'acc_up'), 'Valero', true, REFINER_HISTORY)).toBe(MAY_21);
        expect(refinerLine(scoredOn('2027-05-21', 'acc_up'), 'Valero', true, REFINER_HISTORY, 20, 'acc_up')).toBe(MAY_21);
    });

    it('lay out the 20-night average loss and the same model\'s without the floods, with the nights each takes in', () => {
        const points = refinerPoints(SCORED_TRACK, 'VLO', REFINER_TODAY, false, 'loss');

        expect(points).toHaveLength(126);
        expect(points[0]).toMatchObject({ night: '2026-12-21', model: expect.closeTo(0.6944), baseline: 0.69, count: 1, waiting: false });
        expect(points[MAY_21_AT]).toMatchObject({ night: '2027-05-21', model: expect.closeTo(0.684), baseline: 0.69, count: 20 });
        expect(points[MAY_21_AT].call).toEqual({ up: true, wentUp: false, pushedUp: false });
        expect(points[MAY_21_AT + 1]).toEqual({ night: '2027-05-24', model: null, baseline: null, count: null, version: null, call: null, waiting: true });
    });

    it('lay out each night\'s own Up/down AUC, never averaged, and count the scored nights it is pooled over, not its row\'s count', () => {
        const points = refinerPoints(SCORED_TRACK, 'VLO', REFINER_TODAY, false, 'auc_up');

        expect(points[0]).toMatchObject({ night: '2026-12-21', model: null, baseline: null, count: 1 });
        expect(points[1]).toMatchObject({ night: '2026-12-22', model: null, baseline: null, count: 2 });
        expect(points[2]).toMatchObject({ night: '2026-12-23', model: expect.closeTo(0.468), baseline: 0.51, count: 3 });
        expect(points[MAY_21_AT]).toMatchObject({ night: '2027-05-21', model: expect.closeTo(0.57), baseline: 0.51, count: MAY_21_AT + 1 });
        expect(points.filter((point) => point.waiting)).toHaveLength(21);
    });

    it('say the loss over the last 20 nights beside the same model\'s without the floods, over both picks where the model has two', () => {
        expect(refinerLine(scoredOn('2027-05-21', 'loss'), 'Valero', true, REFINER_HISTORY, 20, 'loss')).toBe(
            `${START} Loss over the last 20 nights, over both picks: 0.684, without the floods 0.690.`
        );
        expect(refinerLine(scoredOn('2027-05-21', 'loss'), 'Valero', false, REFINER_HISTORY, 20, 'loss')).toBe(
            `${START} Loss over the last 20 nights: 0.684, without the floods 0.690.`
        );
        expect(refinerLine(scoredOn('2026-12-23', 'loss'), 'Valero', true, REFINER_HISTORY, 20, 'loss')).toMatch(/ Loss over the last 3 nights, over both picks: 0\.694, without the floods 0\.690\.$/);
        expect(refinerLine(scoredOn('2026-12-21', 'loss'), 'Valero', true, REFINER_HISTORY, 20, 'loss')).toMatch(/ Made by the version of Tue Dec 22\. Loss that night, over both picks: 0\.694, without the floods 0\.690\.$/);
        expect(refinerLine(scoredOn('2027-05-21', 'loss'), 'Valero', false, REFINER_HISTORY, 10, 'loss')).toMatch(/ Loss over the last 10 nights: 0\.684, without the floods 0\.690\.$/);
    });

    it('say the Up/down AUC over the last 20 scored nights, or as many as there are, beside the same model\'s without the floods', () => {
        expect(refinerLine(scoredOn('2027-05-21', 'auc_up'), 'Valero', true, REFINER_HISTORY, 20, 'auc_up')).toBe(
            `${START} Up/down AUC over the last 20 scored nights, over both picks: 0.570, without the floods 0.510.`
        );
        expect(refinerLine(scoredOn('2027-05-21', 'auc_up'), 'Valero', false, REFINER_HISTORY, 20, 'auc_up')).toBe(
            `${START} Up/down AUC over the last 20 scored nights: 0.570, without the floods 0.510.`
        );
        expect(refinerLine(scoredOn('2026-12-23', 'auc_up'), 'Valero', true, REFINER_HISTORY, 20, 'auc_up')).toMatch(/ Up\/down AUC over the last 3 scored nights, over both picks: 0\.468, without the floods 0\.510\.$/);
    });

    it('say a dash for a night with none of the score, over the nights it would take in', () => {
        expect(refinerLine(scoredOn('2026-12-21', 'auc_up'), 'Valero', true, REFINER_HISTORY, 20, 'auc_up')).toMatch(/ Up\/down AUC that night, over both picks: –, without the floods –\.$/);
        expect(refinerLine(scoredOn('2026-12-22', 'auc_up'), 'Valero', false, REFINER_HISTORY, 20, 'auc_up')).toMatch(/ Up\/down AUC over the last 2 scored nights: –, without the floods –\.$/);

        //
        // a format 16 record, which has no loss: no count, and a count of none
        //
        expect(refinerLine(scoredOn('2027-05-21', 'loss', REFINER_TRACK), 'Valero', true, REFINER_HISTORY, 20, 'loss')).toBe(
            `${START} Loss over the last 20 nights, over both picks: –, without the floods –.`
        );
        expect(refinerLine({ ...scoredOn('2027-05-21', 'loss'), model: null, baseline: null, count: 0 }, 'Valero', false, null, 20, 'loss')).toMatch(/ Loss over the last 20 nights: –, without the floods –\.$/);
        expect(refinerLine({ ...scoredOn('2027-05-21', 'acc_up'), count: 0 }, 'Valero')).toMatch(/ Last 20 nights: 67\.5% right/);
    });

    it('say when a night not in yet is scored, whatever the score', () => {
        ['loss', 'auc_up'].forEach((score) => {
            expect(refinerLine(scoredOn('2027-05-24', score), 'Valero', true, REFINER_HISTORY, 20, score)).toBe(
                'Night of Mon, May 24: not in yet. Its 20 days end on Thu, Jun 24, and it’s scored that night.'
            );
        });
    });
});

describe('NightWentLiveTick (#376)', () => {
    const tick = (props) => render(<svg><NightWentLiveTick color='#237616' {...props} /></svg>).container;

    it('draws a short upright line across the foot of the plot, as far under it as over it', () => {
        const line = tick({ x1: 92, y1: 12, y2: 246 }).querySelector('line');

        expect(line).toHaveClass('model-went-live');
        expect(['x1', 'x2', 'y1', 'y2', 'stroke', 'stroke-width', 'stroke-linecap'].map((name) => line.getAttribute(name)))
            .toEqual(['92', '92', '240', '252', '#237616', '2', 'round']);
    });

    it('draws nothing without a place to stand', () => {
        expect(tick({ x1: undefined, y1: 12, y2: 246 }).querySelector('line')).toBeNull();
        expect(tick({ x1: 92, y1: null, y2: 246 }).querySelector('line')).toBeNull();
    });
});

describe('a Refiner moves model\'s track record by night (#376)', () => {
    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    const ui = (props = {}) => (
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <RefinerTrackChart
                name='mlp-refinery-floods'
                rows={REFINER_TRACK}
                pick='VLO'
                picks={BOTH_PICKS}
                history={REFINER_HISTORY}
                model={REFINER_MODEL}
                today={REFINER_TODAY}
                {...props}
            />
        </ThemeModeContext.Provider>
    );
    const draw = (props) => render(ui(props));
    const colors = chartColors('light');
    const readout = (container) => container.querySelector('.model-month-readout');
    const slider = () => screen.getByRole('slider', { name: 'Pick a night' });
    const before = () => screen.getByRole('button', { name: '‹ Night before' });
    const after = () => screen.getByRole('button', { name: 'Night after ›' });
    const slideTo = (night) => fireEvent.change(slider(), { target: { value: String(REFINER_NIGHTS.indexOf(night)) } });
    const keyed = () => within(screen.getByRole('list', { name: 'Legend, track record' })).getAllByRole('listitem');
    const picked = (container) => container.querySelector('.model-track-picked .recharts-reference-area-rect');
    const dots = (container) => container.querySelectorAll('.model-track-dot');

    //
    // the plot, in px: from the 56px of the values' axis to 12px short of the
    // chart's 600px, 126 nights across it, and from 12px down to the axis of
    // nights, 50px over the foot of the 300px chart and its 4px margin
    //
    const LEFT = 56;
    const RIGHT = 588;
    const TOP = 12;
    const FOOT = 246;
    const NIGHT = (RIGHT - LEFT) / 126;
    const middleOf = (night) => LEFT + NIGHT * (REFINER_NIGHTS.indexOf(night) + 0.5);

    it('is titled Track record, with how its nights are scored under the title, over both picks', () => {
        const { container } = draw();

        expect(container.querySelector('section')).toHaveClass('model-card', 'model-track', 'model-refiner-track');
        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(container.querySelector('.model-card-sub').textContent).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines are the last 20 nights’ averages over both picks, beside always calling up. Pick a night to see its numbers.'
        );
    });

    it('keys its two lines, the ticks, the nights not in yet and which way is better', () => {
        draw();

        const items = keyed();

        expect(items.map((item) => item.textContent)).toEqual([
            'mlp-refinery-floods, 20-night average',
            'Always up, 20-night average',
            'New version went live',
            'Not in yet',
            'Higher is better.',
        ]);
        expect(items[0].querySelector('line')).toHaveAttribute('stroke', colors.better);
        expect(items[0].querySelector('line')).not.toHaveAttribute('stroke-dasharray');
        expect(items[1].querySelector('line')).toHaveAttribute('stroke', colors.baseline);
        expect(items[1].querySelector('line')).toHaveAttribute('stroke-dasharray', '5 4');
        expect(items[2].querySelector('line')).toHaveAttribute('stroke', colors.live);
        expect(items[3].querySelector('rect')).toHaveAttribute('fill', colors.muted);
        expect(items[4]).toHaveClass('model-legend-note');
    });

    it('describes its chart in words', () => {
        const { container } = draw();

        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Up/down accuracy of mlp-refinery-floods, 20-night average over both picks, beside always up. The numbers are in the table below.'
        );
        expect(container.querySelector('.model-chart')).toHaveAttribute('role', 'img');
    });

    it('draws its own average in solid blue over always up\'s, dashed in amber, each from the first night to the newest scored', () => {
        const { container } = draw();
        const [baseline, line] = container.querySelectorAll('.recharts-line-curve');
        const ends = (curve) => {
            const points = curve.getAttribute('d').split(/[ML]/).filter(Boolean).map((point) => point.split(',').map(Number));

            return [points[0], points[points.length - 1]];
        };

        expect(baseline).toHaveAttribute('stroke', colors.baseline);
        expect(baseline).toHaveAttribute('stroke-width', '2');
        expect(baseline).toHaveAttribute('stroke-dasharray', '7 5');
        expect(line).toHaveAttribute('stroke', colors.better);
        expect(line).toHaveAttribute('stroke-width', '2.5');
        expect(line).toHaveAttribute('stroke-linejoin', 'round');
        expect(line).not.toHaveAttribute('stroke-dasharray');

        //
        // from Dec 21's 50.0% to May 21's 67.5%, and always up's to its 65.0%
        //
        const [first, last] = ends(line);

        expect(first[0]).toBeCloseTo(middleOf('2026-12-21'));
        expect(first[1]).toBeCloseTo(TOP + (FOOT - TOP) * 0.5);
        expect(last[0]).toBeCloseTo(middleOf('2027-05-21'));
        expect(last[1]).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.675));
        expect(ends(baseline)[1][1]).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.65));
    });

    it('names its values from 0% to 100%, each month under its axis, and what the axis is', () => {
        const { container } = draw();

        expect([...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')].map((tick) => tick.textContent))
            .toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
        expect([...container.querySelectorAll('.recharts-xAxis .recharts-cartesian-axis-tick-value')].map((tick) => tick.textContent))
            .toEqual(['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']);
        expect(container.querySelector('.recharts-xAxis .model-axis-caption')).toHaveTextContent('Night the call was made');
    });

    it('marks each night a monthly version went live with a tick across the axis, the first version\'s not', () => {
        const { container } = draw();
        const ticks = [...container.querySelectorAll('.model-went-live')];

        expect(ticks).toHaveLength(6);
        expect(ticks[0]).toHaveAttribute('stroke', colors.live);
        expect(ticks.map((tick) => Number(tick.getAttribute('x1'))))
            .toEqual(['2027-01-04', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-03', '2027-06-01'].map((night) => expect.closeTo(middleOf(night))));
        expect(ticks.map((tick) => [Number(tick.getAttribute('y1')), Number(tick.getAttribute('y2'))])).toEqual(Array(6).fill([FOOT - 6, FOOT + 6]));
    });

    it.each([[undefined, 'on its way'], [null, 'could not be had']])('has no ticks, nor their key, nor the version in its line, while the history is %s (%s)', (history) => {
        const { container } = draw({ history: history });

        expect(container.querySelector('.model-went-live')).toBeNull();
        expect(screen.queryByText('New version went live')).toBeNull();
        expect(readout(container).textContent).toBe(
            'Night of Fri, May 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward down. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
    });

    it('takes no history where it is handed none', () => {
        const { container } = render(
            <RefinerTrackChart name='mlp-refinery-floods' rows={REFINER_TRACK} pick='VLO' picks={BOTH_PICKS} model={REFINER_MODEL} today={REFINER_TODAY} />
        );

        expect(container.querySelector('.model-went-live')).toBeNull();
        expect(readout(container).textContent).not.toMatch(/Made by/);
    });

    it('lays a band, "Not in yet", over the 21 nights not in yet, from halfway past the newest scored to the plot\'s right edge', () => {
        const { container } = draw();
        const band = container.querySelector('.model-not-in rect');

        expect(container.querySelectorAll('.model-not-in')).toHaveLength(1);
        expect(container.querySelector('.model-not-in text').textContent).toBe('Not in yet');
        expect(Number(band.getAttribute('x'))).toBeCloseTo(LEFT + NIGHT * 105);
        expect(Number(band.getAttribute('x')) + Number(band.getAttribute('width'))).toBeCloseTo(RIGHT);
    });

    it.each([
        ['a retired model', { model: { ...REFINER_MODEL, retired: '2027-06-01' } }],
        ['a page opened before a night after the newest scored has gone by', { today: '2027-05-24' }],
    ])('has no band, nor its key, for %s', (_, props) => {
        const { container } = draw(props);

        expect(container.querySelector('.model-not-in')).toBeNull();
        expect(screen.queryByText('Not in yet')).toBeNull();
        expect(slider()).toHaveAttribute('max', '104');
    });

    it('picks the newest scored night at first: its band, a dot on the line, the slider and the line under the chart', () => {
        const { container } = draw();
        const dot = dots(container);

        expect(readout(container).textContent).toBe(MAY_21);
        expect(readout(container)).toHaveAttribute('aria-live', 'polite');
        expect(picked(container)).toHaveAttribute('fill', colors.better);
        expect(picked(container)).toHaveAttribute('fill-opacity', '0.08');
        expect(Number(picked(container).getAttribute('x'))).toBeCloseTo(LEFT + NIGHT * 104);
        expect(Number(picked(container).getAttribute('width'))).toBeCloseTo(NIGHT);
        expect(dot).toHaveLength(1);
        expect(dot[0]).toHaveAttribute('fill', colors.better);
        expect(dot[0]).toHaveAttribute('r', '3.5');
        expect(Number(dot[0].getAttribute('cx'))).toBeCloseTo(middleOf('2027-05-21'));
        expect(Number(dot[0].getAttribute('cy'))).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.675));
        expect(slider()).toHaveAttribute('min', '0');
        expect(slider()).toHaveAttribute('max', '125');
        expect(slider()).toHaveValue('104');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Fri, May 21');
        expect(before()).toBeEnabled();
        expect(after()).toBeEnabled();
    });

    it('says the five refiners\' call where the page picks them', () => {
        const { container } = draw({ pick: 'refiners5' });

        expect(readout(container).textContent).toBe(
            'Night of Fri, May 21: it called up, and the five refiners went up, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
    });

    it('names a pick its picks do not name by its id', () => {
        const { container, rerender } = draw({ picks: [{ id: 'VLO' }, { id: 'refiners5', name: 'Five refiners' }] });

        expect(readout(container).textContent).toMatch(/^Night of Fri, May 21: it called up, and VLO went down, so the call was wrong\./);

        rerender(ui({ picks: [{ id: 'refiners5', name: 'Five refiners' }] }));

        expect(readout(container).textContent).toMatch(/^Night of Fri, May 21: it called up, and VLO went down, so the call was wrong\./);
    });

    it('steps a night at a time with its buttons, into the nights not in yet, the band and the dot following', async () => {
        const { container } = draw();

        await userEvent.click(before());

        expect(readout(container).textContent).toBe(
            'Night of Thu, May 20: it called down, and Valero went down, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );
        expect(Number(picked(container).getAttribute('x'))).toBeCloseTo(LEFT + NIGHT * 103);
        expect(Number(dots(container)[0].getAttribute('cx'))).toBeCloseTo(middleOf('2027-05-20'));

        await userEvent.click(after());
        await userEvent.click(after());

        expect(readout(container).textContent).toBe('Night of Mon, May 24: not in yet. Its 20 days end on Thu, Jun 24, and it’s scored that night.');
        expect(slider()).toHaveAttribute('aria-valuetext', 'Mon, May 24');
        expect(Number(picked(container).getAttribute('x'))).toBeCloseTo(LEFT + NIGHT * 105);

        //
        // a night not in yet has its band but no dot
        //
        expect(dots(container)).toHaveLength(0);
    });

    it('slides to any night, and grays out each button at its end of the nights', async () => {
        const { container } = draw();

        slideTo('2027-06-23');

        expect(readout(container).textContent).toBe('Night of Wed, Jun 23: not in yet. Its 20 days end on Fri, Jul 23, and it’s scored that night.');
        expect(after()).toBeDisabled();
        expect(before()).toBeEnabled();

        await userEvent.click(before());

        expect(readout(container).textContent).toMatch(/^Night of Tue, Jun 22: not in yet\./);
        expect(after()).toBeEnabled();

        slideTo('2026-12-21');

        expect(readout(container).textContent).toBe(
            'Night of Mon, Dec 21: it called up, and Valero went down, so the call was wrong. The floods pushed the call toward up. Made by the version of Tue Dec 22. That night, over both picks: 50.0% right, against 50.0% for always up.'
        );
        expect(before()).toBeDisabled();
        expect(slider()).toHaveValue('0');
        expect(Number(dots(container)[0].getAttribute('cx'))).toBeCloseTo(middleOf('2026-12-21'));

        await userEvent.click(after());

        expect(readout(container).textContent).toMatch(/^Night of Tue, Dec 22: .* Last 2 nights, over both picks: 50\.0% right, against 50\.0% for always up\.$/);
    });

    it('names the version that made a night\'s calls by the morning it ran', () => {
        const { container } = draw();

        slideTo('2027-05-03');

        expect(readout(container).textContent).toBe(
            'Night of Mon, May 3: it called up, and Valero went up, so the call was right. The floods pushed the call toward up. Made by the version of Tue May 4. Last 20 nights, over both picks: 65.0% right, against 60.0% for always up.'
        );

        slideTo('2027-04-30');

        expect(readout(container).textContent).toMatch(/ Made by the version of Fri Apr 2\. /);
    });

    it('picks the night pointed at on a wide screen, and keeps it when the pointer leaves the plot', () => {
        const { container } = draw();
        const wrapper = container.querySelector('.recharts-wrapper');

        pointAt(wrapper, middleOf('2027-05-21'));

        expect(readout(container).textContent).toBe(MAY_21);

        pointAt(wrapper, middleOf('2026-12-21'));

        expect(readout(container).textContent).toMatch(/^Night of Mon, Dec 21: /);

        pointAt(wrapper, 10);

        expect(readout(container).textContent).toMatch(/^Night of Mon, Dec 21: /);

        tapAt(wrapper, middleOf('2027-06-23'));

        expect(readout(container).textContent).toMatch(/^Night of Mon, Dec 21: /);
    });

    it('picks the night tapped on a phone, and not the one pointed at', () => {
        phoneScreen();

        const { container } = draw();
        const wrapper = container.querySelector('.recharts-wrapper');

        pointAt(wrapper, 300);

        expect(readout(container).textContent).toBe(MAY_21);

        tapAt(wrapper, 2);

        expect(readout(container).textContent).toMatch(/^Night of Mon, Dec 21: /);
    });

    it('gives every scored night\'s numbers in a table, the newest first, under a button that hides them again', async () => {
        draw();

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Up/down accuracy, track record' })).getAllByRole('row')
            .map((row) => [...row.children].map((cell) => cell.textContent));

        expect(rows).toHaveLength(106);
        expect(rows.slice(0, 5)).toEqual([
            ['Night', 'Call', 'Went up', 'Floods pushed it toward up', 'Right, 20-night average', 'Always up, 20-night average'],
            ['Fri, May 21', 'Up', 'No', 'Toward down', '67.5%', '65.0%'],
            ['Thu, May 20', 'Down', 'No', 'Toward down', '67.5%', '65.0%'],
            ['Wed, May 19', 'Up', 'No', 'Toward up', '65.0%', '65.0%'],
            ['Tue, May 18', 'Up', 'No', 'Toward up', '67.5%', '67.5%'],
        ]);
        expect(rows[105]).toEqual(['Mon, Dec 21', 'Up', 'No', 'Toward up', '50.0%', '50.0%']);

        await userEvent.click(screen.getByRole('button', { name: 'Hide the numbers' }));

        expect(screen.queryByRole('table')).toBeNull();
    });

    it('lists the five refiners\' calls beside the averages over both picks where the page picks them', async () => {
        draw({ pick: 'refiners5' });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const rows = within(screen.getByRole('table', { name: 'Up/down accuracy, track record' })).getAllByRole('row');

        expect(within(rows[1]).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Fri, May 21', 'Up', 'Yes', 'Toward down', '67.5%', '65.0%']);
    });

    it('leaves a night\'s cells empty, and says so under the chart, where its row has no call or no result on the pick', async () => {
        const rows = REFINER_TRACK.map((row) => {
            if (row.day === '2027-05-21') {
                return { ...row, by_pick: { VLO: { ...row.by_pick.VLO, went_up: null, leaned_up: null } } };
            }

            return row.day === '2027-05-20' ? { ...row, by_pick: {} } : row;
        });
        const { container } = draw({ rows: rows });

        expect(readout(container).textContent).toBe(
            'Night of Fri, May 21: it called up, and there’s no result for Valero. Made by the version of Tue May 4. Last 20 nights, over both picks: 67.5% right, against 65.0% for always up.'
        );

        await userEvent.click(before());

        expect(readout(container).textContent).toMatch(/^Night of Thu, May 20: there’s no call for Valero\. Made by/);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const cells = within(screen.getByRole('table', { name: 'Up/down accuracy, track record' })).getAllByRole('row').slice(1, 3)
            .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

        expect(cells).toEqual([
            ['Fri, May 21', 'Up', '', '', '67.5%', '65.0%'],
            ['Thu, May 20', '', '', '', '67.5%', '65.0%'],
        ]);
    });

    it('says nothing of both picks for a model with one pick, the GNN', async () => {
        const { container } = draw({
            name: 'gnn-refinery-floods',
            rows: refinerTrackOf('gnn-refinery-floods'),
            history: refinerHistoryOf('gnn-refinery-floods'),
            model: refinerModelOf('gnn-refinery-floods'),
            picks: VALERO_ONLY,
        });

        expect(container.querySelector('.model-card-sub').textContent).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines are the last 20 nights’ averages, beside always calling up. Pick a night to see its numbers.'
        );
        expect(keyed()[0]).toHaveTextContent('gnn-refinery-floods, 20-night average');
        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Up/down accuracy of gnn-refinery-floods, 20-night average, beside always up. The numbers are in the table below.'
        );
        expect(readout(container).textContent).toBe(
            'Night of Fri, May 21: it called down, and Valero went down, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Last 20 nights: 75.0% right, against 35.0% for always up.'
        );

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(container.textContent).not.toMatch(/both picks/);
    });

    it('averages over the listing\'s average_days, and 20 nights where it gives none', () => {
        const { container, unmount } = draw({ model: { ...REFINER_MODEL, average_days: 10 } });

        expect(keyed().map((item) => item.textContent).slice(0, 2)).toEqual(['mlp-refinery-floods, 10-night average', 'Always up, 10-night average']);
        expect(container.querySelector('.model-card-sub')).toHaveTextContent('The lines are the last 10 nights’ averages over both picks');
        expect(readout(container).textContent).toMatch(/ Last 10 nights, over both picks: /);

        unmount();

        const { average_days: _, ...unsaid } = REFINER_MODEL;
        const none = draw({ model: unsaid });

        expect(keyed()[0]).toHaveTextContent('mlp-refinery-floods, 20-night average');
        expect(readout(none.container).textContent).toBe(MAY_21);
    });

    it('keeps the night picked as new nights come in, and goes back to the newest scored where its night is gone', () => {
        const { container, rerender } = draw();

        slideTo('2026-12-22');
        rerender(ui({ today: '2027-06-25' }));

        expect(readout(container).textContent).toMatch(/^Night of Tue, Dec 22: /);
        expect(slider()).toHaveAttribute('max', '126');

        rerender(ui({ rows: REFINER_TRACK.slice(2) }));

        expect(readout(container).textContent).toBe(MAY_21);
    });

    //
    // the newest night's right edge, which recharts works out from the plot's
    // width, can land a hair past the plot's on some widths, which recharts
    // takes for outside the plot, and by default drops an area for: here the
    // Not in yet band, which always reaches that edge, and the newest night's
    // tint -- see PeriodChart (#370)
    //
    it.each([518, 588, 640, 700, 960])('keeps the Not in yet band and the newest night\'s tint at %ipx wide', async (width) => {
        const real = ResponsiveContainer.getMockImplementation();

        ResponsiveContainer.mockImplementation((props) => React.cloneElement(props.children, { width: width, height: props.height || 300 }));
        try {
            const { container } = draw();

            slideTo('2027-06-23');

            expect(container.querySelector('.model-not-in')).not.toBeNull();
            expect(picked(container)).not.toBeNull();
        } finally {
            ResponsiveContainer.mockImplementation(real);
        }
    });

    it('says only when its first result comes in, in the card\'s place for its chart, before any night is scored', () => {
        const { container } = draw({ rows: [], history: refinerHistoryOf(undefined, 1), model: refinerModelOf(undefined, { results: false }), today: '2026-12-22' });

        expect(screen.getByRole('heading', { level: 5, name: 'Track record' })).toBeInTheDocument();
        expect(container.querySelector('.model-track-none').textContent).toBe(
            'Its first result comes in on Fri, Jan 22, once the first night’s 20 trading days are over.'
        );
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(container.querySelector('.model-legend')).toBeNull();
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(container.querySelector('.model-track-picker')).toBeNull();
        expect(readout(container)).toBeNull();
        expect(screen.queryByRole('button', { name: 'Show the numbers' })).toBeNull();
    });

    it('says only that no night is scored yet where its first result is late', () => {
        const { container } = draw({ rows: [], model: refinerModelOf(undefined, { results: false }), today: '2027-01-26' });

        expect(container.querySelector('.model-track-none').textContent).toBe('No nights scored yet.');
    });

    it('folds down to its title, as the page\'s other cards do', async () => {
        const { container } = draw();

        await userEvent.click(screen.getByRole('button', { name: 'Track record' }));

        expect(screen.getByRole('button', { name: 'Track record' })).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(container.querySelector('.model-legend')).toBeNull();
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(container.querySelector('.model-track-picker')).toBeNull();
        expect(readout(container)).toBeNull();
        expect(JSON.stringify(window.localStorage)).toMatch(/track/);
    });

    //
    // on Loss and Up/down AUC, from format 17 (#376): May 21's line under the
    // chart up to its score, and the chart's own words and values
    //
    const MAY_21_CALL = MAY_21.slice(0, MAY_21.indexOf(' Last 20 nights'));
    const sub = (container) => container.querySelector('.model-card-sub').textContent;
    const described = (container) => container.querySelector('.model-chart').getAttribute('aria-label');
    const valueTicks = (container) => [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')].map((tick) => tick.textContent);
    const ends = (curve) => {
        const points = curve.getAttribute('d').split(/[ML]/).filter(Boolean).map((point) => point.split(',').map(Number));

        return [points[0], points[points.length - 1]];
    };
    const numbers = async (name) => {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table', { name: name })).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent));
    };

    it('on Loss, says its lines are 20-night averages beside the same model trained without the floods, and that lower is better', () => {
        const { container } = draw({ rows: SCORED_TRACK, score: 'loss' });

        expect(sub(container)).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines are the last 20 nights’ averages over both picks, beside the same model trained without the floods. Pick a night to see its numbers.'
        );
        expect(keyed().map((item) => item.textContent)).toEqual([
            'mlp-refinery-floods, 20-night average',
            'Without the floods, 20-night average',
            'New version went live',
            'Not in yet',
            'Lower is better, so the smallest numbers are at the top.',
        ]);
        expect(described(container)).toBe(
            'Loss of mlp-refinery-floods, 20-night average over both picks, beside the same model trained without the floods. The numbers are in the table below.'
        );
        expect(readout(container).textContent).toBe(`${MAY_21_CALL} Loss over the last 20 nights, over both picks: 0.684, without the floods 0.690.`);
    });

    it('on Loss, draws its values on recharts\' own axis flipped, as a stock model\'s loss, so its lower line is above the baseline\'s', () => {
        const { container } = draw({ rows: SCORED_TRACK, score: 'loss' });
        const ticks = yTicks(container).sort((a, b) => a.y - b.y).map((tick) => tick.value);
        const [baseline, line] = container.querySelectorAll('.recharts-line-curve');

        expect(ticks.length).toBeGreaterThan(2);
        expect(ticks).toEqual(ticks.slice().sort((a, b) => a - b));
        expect(ticks[0]).toBeLessThanOrEqual(0.684);
        expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(0.6944);
        valueTicks(container).forEach((tick) => expect(tick).toMatch(/^0\.\d{1,3}$/));
        expect(ends(line)[0][0]).toBeCloseTo(middleOf('2026-12-21'));
        expect(ends(line)[1][0]).toBeCloseTo(middleOf('2027-05-21'));
        expect(ends(line)[1][1]).toBeLessThan(ends(baseline)[1][1]);
        expect(ends(line)[0][1]).toBeGreaterThan(ends(baseline)[0][1]);
        expect(dots(container)).toHaveLength(1);
        expect(Number(dots(container)[0].getAttribute('cy'))).toBeCloseTo(ends(line)[1][1]);
    });

    it('on Up/down AUC, says its lines take in the last 20 scored nights, and names its values from 0 to 1, a coin flip in the middle', () => {
        const { container } = draw({ rows: SCORED_TRACK, score: 'auc_up' });
        const [baseline, line] = container.querySelectorAll('.recharts-line-curve');

        expect(sub(container)).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines take in the last 20 scored nights over both picks, beside the same model trained without the floods. Pick a night to see its numbers.'
        );
        expect(keyed().map((item) => item.textContent)).toEqual([
            'mlp-refinery-floods, last 20 nights',
            'Without the floods, last 20 nights',
            'New version went live',
            'Not in yet',
            'Higher is better.',
        ]);
        expect(described(container)).toBe(
            'Up/down AUC of mlp-refinery-floods, last 20 nights over both picks, beside the same model trained without the floods. The numbers are in the table below.'
        );
        expect(valueTicks(container)).toEqual(['0', '0.25', '0.5', '0.75', '1']);
        expect(yTicks(container).map((tick) => tick.y)).toEqual([0, 0.25, 0.5, 0.75, 1].map((value) => expect.closeTo(TOP + (FOOT - TOP) * (1 - value))));

        //
        // from Dec 23, the first night with one, to May 21's 0.570, and the
        // baseline's at 0.510
        //
        expect(ends(line)[0][0]).toBeCloseTo(middleOf('2026-12-23'));
        expect(ends(line)[0][1]).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.468));
        expect(ends(line)[1][1]).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.57));
        expect(ends(baseline)[1][1]).toBeCloseTo(TOP + (FOOT - TOP) * (1 - 0.51));
        expect(readout(container).textContent).toBe(`${MAY_21_CALL} Up/down AUC over the last 20 scored nights, over both picks: 0.570, without the floods 0.510.`);
    });

    it('on Up/down AUC, has no dot on a night with none, and says a dash for it', () => {
        const { container } = draw({ rows: SCORED_TRACK, score: 'auc_up' });

        slideTo('2026-12-21');

        expect(dots(container)).toHaveLength(0);
        expect(readout(container).textContent).toMatch(/^Night of Mon, Dec 21: .* Up\/down AUC that night, over both picks: –, without the floods –\.$/);

        slideTo('2026-12-23');

        expect(dots(container)).toHaveLength(1);
        expect(readout(container).textContent).toMatch(/ Up\/down AUC over the last 3 scored nights, over both picks: 0\.468, without the floods 0\.510\.$/);
    });

    it('lists each night\'s loss beside the same model\'s without the floods in its numbers', async () => {
        draw({ rows: SCORED_TRACK, score: 'loss' });

        const rows = await numbers('Loss, track record');

        expect(rows).toHaveLength(106);
        expect(rows.slice(0, 2)).toEqual([
            ['Night', 'Call', 'Went up', 'Floods pushed it toward up', 'Loss, 20-night average', 'Without the floods, 20-night average'],
            ['Fri, May 21', 'Up', 'No', 'Toward down', '0.684', '0.690'],
        ]);
        expect(rows[105]).toEqual(['Mon, Dec 21', 'Up', 'No', 'Toward up', '0.694', '0.690']);
    });

    it('lists each night\'s Up/down AUC beside the same model\'s without the floods in its numbers, a dash where it has none', async () => {
        draw({ rows: SCORED_TRACK, score: 'auc_up' });

        const rows = await numbers('Up/down AUC, track record');

        expect(rows.slice(0, 2)).toEqual([
            ['Night', 'Call', 'Went up', 'Floods pushed it toward up', 'Up/down AUC, last 20 nights', 'Without the floods, last 20 nights'],
            ['Fri, May 21', 'Up', 'No', 'Toward down', '0.570', '0.510'],
        ]);
        expect(rows[105]).toEqual(['Mon, Dec 21', 'Up', 'No', 'Toward up', '–', '–']);
    });

    it('says a dash on Loss for a record that has none, a format 16 one, and draws no line nor dot of it', async () => {
        const { container } = draw({ score: 'loss' });

        expect(readout(container).textContent).toBe(`${MAY_21_CALL} Loss over the last 20 nights, over both picks: –, without the floods –.`);
        expect(dots(container)).toHaveLength(0);
        expect([...container.querySelectorAll('.recharts-line-curve')].filter((curve) => /\d/.test(curve.getAttribute('d') || ''))).toHaveLength(0);
        expect(slider()).toHaveValue('104');

        const rows = await numbers('Loss, track record');

        expect(rows[1]).toEqual(['Fri, May 21', 'Up', 'No', 'Toward down', '–', '–']);
    });

    it('says nothing of both picks on Loss and Up/down AUC for a model with one pick, the GNN', () => {
        const props = {
            name: 'gnn-refinery-floods',
            rows: scoredTrackOf(refinerTrackOf('gnn-refinery-floods')),
            history: refinerHistoryOf('gnn-refinery-floods'),
            model: refinerModelOf('gnn-refinery-floods'),
            picks: VALERO_ONLY,
        };
        const { container, rerender } = draw({ ...props, score: 'loss' });

        expect(sub(container)).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines are the last 20 nights’ averages, beside the same model trained without the floods. Pick a night to see its numbers.'
        );
        expect(described(container)).toBe(
            'Loss of gnn-refinery-floods, 20-night average, beside the same model trained without the floods. The numbers are in the table below.'
        );
        expect(readout(container).textContent).toBe(
            'Night of Fri, May 21: it called down, and Valero went down, so the call was right. The floods pushed the call toward down. Made by the version of Tue May 4. Loss over the last 20 nights: 0.684, without the floods 0.690.'
        );

        rerender(ui({ ...props, score: 'auc_up' }));

        expect(sub(container)).toBe(
            'Each night’s calls, scored once their 20 trading days are over. The lines take in the last 20 scored nights, beside the same model trained without the floods. Pick a night to see its numbers.'
        );
        expect(readout(container).textContent).toMatch(/: it called down, .* Up\/down AUC over the last 20 scored nights: 0\.570, without the floods 0\.510\.$/);
        expect(container.textContent).not.toMatch(/both picks/);
    });

    it('keeps the night picked as the page picks another score', () => {
        const { container, rerender } = draw({ rows: SCORED_TRACK });

        slideTo('2026-12-23');
        rerender(ui({ rows: SCORED_TRACK, score: 'loss' }));

        expect(readout(container).textContent).toMatch(/^Night of Wed, Dec 23: .* Loss over the last 3 nights, over both picks: 0\.694, without the floods 0\.690\.$/);

        rerender(ui({ rows: SCORED_TRACK, score: 'acc_up' }));

        expect(readout(container).textContent).toMatch(/^Night of Wed, Dec 23: .* Last 3 nights, over both picks: 50\.0% right, against 50\.0% for always up\.$/);
    });
});

describe('a Refiner moves model\'s track record on the clock\'s day (#376)', () => {
    //
    // the morning of Thu Jun 24, 2027 in New York
    //
    holdClockOn(new Date(2027, 5, 24, 12));

    it('takes today from New York\'s clock where it is handed none', () => {
        const { container } = render(
            <RefinerTrackChart name='mlp-refinery-floods' rows={REFINER_TRACK} pick='VLO' picks={BOTH_PICKS} history={REFINER_HISTORY} model={REFINER_MODEL} />
        );

        expect(container.querySelector('.model-not-in')).not.toBeNull();
        expect(screen.getByRole('slider', { name: 'Pick a night' })).toHaveAttribute('max', '125');
    });
});
