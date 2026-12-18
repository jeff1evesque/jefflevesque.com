/**
 * state-weeks.test.jsx: each state's weeks, on a weather model's page, for a
 * signed-in reader (#370): nothing until a week of its predictions is scored;
 * then its title, which folds it, the line under it, the State menu, the
 * legend, the chart -- the alerts' bars, the lines of the count predicted, of
 * NOAA's where the page shows NOAA's and the state has any, and of the usual,
 * the band over the weeks not in yet, the week picked, and the weeks' names --
 * the line under the chart, and the numbers.
 *
 * The predictions are linear-flood-alerts' as the worker reads them -- see
 * test-support/model-fixtures.js's statePicksOf -- format 15's, the 6 newest
 * weeks, Nov 16 to Dec 21, 2026: the 4 to Dec 7 scored, and Dec 14 and Dec 21
 * not over yet; with NOAA's counts where a case asks for them, which NOAA has
 * none of on Nov 30, nor in any week for Montana and North Dakota. A case that
 * needs a cell the fixtures don't write -- an empty usual, a week left out, a
 * week not scored among the scored, a week the worker can't read -- has the
 * worker read the fixtures' csv with the cell changed.
 *
 * Note: the chart is 600px wide, as model-fixtures.js's sizedRecharts draws it:
 *       its plot runs from 56px, past the counts' axis, to 588px, 12px from its
 *       right -- and from 0 on a phone, where the axis lies inside it.
 */

jest.mock('recharts', () => require('../../../test-support/model-fixtures.js').sizedRecharts());
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    signedIn: jest.fn(),
}));

import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StateWeeks, { LaterName, countScale } from '../../../import/layout/model/state-weeks.jsx';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { chartColors } from '../../../import/layout/model/scores.js';
import {
    phoneScreen,
    pointAt,
    statePicksCsv,
    statePicksOf,
    tapAt,
    wideScreen,
} from '../../../test-support/model-fixtures.js';

//
// the rows the worker reads from linear-flood-alerts' predictions, `csv`, as
// statePicksOf has it read them
//
function rowsOf(csv) {
    const run = jest.requireActual('../../../import/worker/model/report.js').default;
    const posted = [];
    const realPostMessage = self.postMessage;

    self.postMessage = (answer) => posted.push(answer);

    try {
        run();
        self.onmessage({ data: { kind: 'state-picks', report: csv, name: 'linear-flood-alerts' } });
    } finally {
        self.postMessage = realPostMessage;
        self.onmessage = null;
    }

    return posted[0].rows;
}

//
// the rows the worker reads from statePicksCsv's csv of the 6 newest weeks,
// with NOAA's counts where `noaa` asks for them, and each line's cells, by
// column, as `change` hands them back -- or the line left out, where it hands
// back null
//
function changedRows(change, noaa = false) {
    const [head, ...lines] = statePicksCsv({ noaa: noaa, weeks: 6 }).split('\n');
    const columns = head.split(',');
    const changed = lines
        .map((line) => change(Object.fromEntries(line.split(',').map((cell, at) => [columns[at], cell]))))
        .filter(Boolean)
        .map((cells) => columns.map((column) => cells[column]).join(','));

    return rowsOf([head, ...changed].join('\n'));
}

//
// one state's line for a week, `week` its Monday
//
const lineOf = (state, week) => (cells) => cells.state === state && cells.week === week;

//
// the alerts' bars' gray by day: the reviewed mock's blue gray
//
const BAR = '#8a9199';

describe('each state, week by week, on a weather model\'s page (#370)', () => {
    const colors = chartColors('light');
    const plain = statePicksOf({ weeks: 6 });
    const noaa = { rows: statePicksOf({ noaa: true, weeks: 6 }), noaa: true };

    beforeEach(() => window.localStorage.clear());

    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    const ui = (props = {}, theme = 'light') => (
        <ThemeModeContext.Provider value={{ theme: theme }}>
            <StateWeeks rows={plain} {...props} />
        </ThemeModeContext.Provider>
    );
    const draw = (props, theme) => render(ui(props, theme));
    const readout = (container) => container.querySelector('.model-month-readout').textContent;
    const weekButton = (span) => screen.getByRole('button', { name: span });
    const stateMenu = () => screen.getByRole('combobox', { name: 'State' });
    const legend = () => within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');
    const curves = (container) => [...container.querySelectorAll('.recharts-line-curve')];
    const dotsOf = (container, color) => [...container.querySelectorAll('.recharts-line-dot')].filter((dot) => dot.getAttribute('fill') === color);
    const bars = (container) => [...container.querySelectorAll('.recharts-bar-rectangle path')];
    const valueTicks = (container) => [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value')]
        .sort((a, b) => Number(b.getAttribute('y')) - Number(a.getAttribute('y')))
        .map((tick) => tick.textContent);
    const weekNames = (container) => [...container.querySelectorAll('.model-week-tick text')].map((name) => name.textContent);
    const band = (container) => container.querySelector('.model-not-in rect');
    const bandName = (container) => container.querySelector('.model-not-in-name');
    const tint = (container) => container.querySelector('.model-month-picked .recharts-reference-area-rect');
    const cells = (row) => within(row).getAllByRole('cell').map((cell) => cell.textContent);
    const heads = (row) => within(row).getAllByRole('columnheader').map((cell) => cell.textContent);
    const numbers = async (label = 'Alabama, each week') => {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table', { name: label })).getAllByRole('row');
    };

    describe('until a week is scored', () => {
        it('draws nothing from format 14\'s predictions, one week with no alerts, with NOAA\'s or without', () => {
            expect(draw({ rows: statePicksOf() }).container).toBeEmptyDOMElement();
            expect(draw({ rows: statePicksOf({ noaa: true }), noaa: true }).container).toBeEmptyDOMElement();
        });

        it('draws nothing from format 15\'s before a week of them is over, and draws its card once one is', () => {
            expect(draw({ rows: statePicksOf({ weeks: 2 }) }).container).toBeEmptyDOMElement();
            expect(draw({ rows: statePicksOf({ noaa: true, weeks: 2 }), noaa: true }).container).toBeEmptyDOMElement();

            draw({ rows: statePicksOf({ weeks: 3 }) });

            expect(screen.getByRole('heading', { level: 5, name: 'Each state, week by week' })).toBeInTheDocument();
        });

        it('passes over a row with no week, the alerts of a week the worker could not read among them', () => {
            const rows = rowsOf(statePicksCsv({ weeks: 3 }).replace(/^2026-12-07,/gm, 'Dec 7,'));

            expect(rows.filter((row) => row.week === null && row.alerts !== null)).toHaveLength(48);
            expect(draw({ rows: rows }).container).toBeEmptyDOMElement();
        });
    });

    describe('its title, line and menu', () => {
        it('is titled Each state, week by week, and says under it what it shows, NOAA’s outlook among it where the page shows NOAA’s', () => {
            const { container, rerender } = draw();

            expect(container.querySelector('section')).toHaveClass('model-card', 'model-state-weeks');
            expect(container.querySelector('section')).not.toHaveClass('model-track');
            expect(screen.getByRole('region', { name: 'Each state, week by week' })).toBe(container.querySelector('section'));
            expect(screen.getByText('What it predicted for one state each week, beside how many alerts there were. Pick a week to see its numbers.'))
                .toHaveClass('model-card-sub');

            rerender(ui(noaa));

            expect(screen.getByText('What it predicted for one state each week, beside NOAA’s outlook and how many alerts there were. Pick a week to see its numbers.'))
                .toHaveClass('model-card-sub');
        });

        it('folds to its title, as the track record does, and stays folded on the next visit', async () => {
            const { container, unmount } = draw();

            await userEvent.click(screen.getByRole('button', { name: 'Each state, week by week' }));

            expect(screen.getByRole('button', { name: 'Each state, week by week' })).toHaveAttribute('aria-expanded', 'false');
            expect(container.querySelector('.model-card-sub')).toBeNull();
            expect(screen.queryByRole('combobox')).toBeNull();
            expect(container.querySelector('.model-chart')).toBeNull();
            expect(container.querySelector('.model-month-readout')).toBeNull();
            expect(screen.queryByRole('button', { name: 'Show the numbers' })).toBeNull();

            unmount();
            draw();

            expect(screen.getByRole('button', { name: 'Each state, week by week' })).toHaveAttribute('aria-expanded', 'false');

            await userEvent.click(screen.getByRole('button', { name: 'Each state, week by week' }));

            expect(screen.getByRole('combobox', { name: 'State' })).toBeInTheDocument();
        });

        it('offers every state by its name, Alabama to Wyoming, under State in the state table’s small capitals, and starts at Alabama', () => {
            const { container } = draw();
            const options = within(stateMenu()).getAllByRole('option');

            expect(options).toHaveLength(48);
            expect(options.slice(0, 4).map((option) => option.textContent)).toEqual(['Alabama', 'Arizona', 'Arkansas', 'California']);
            expect(options.slice(-3).map((option) => option.textContent)).toEqual(['West Virginia', 'Wisconsin', 'Wyoming']);
            expect(options.map((option) => option.textContent)).toEqual(options.map((option) => option.textContent).sort());
            expect(stateMenu()).toHaveValue('AL');
            expect(stateMenu().closest('label')).toHaveClass('model-score-menu');

            const pick = container.querySelector('.model-state-weeks-pick');

            expect(pick).toHaveClass('model-scores');
            expect(pick.querySelector('.model-control-label')).toHaveTextContent('State');
            expect(pick.querySelector('.model-control-label')).toHaveAttribute('aria-hidden', 'true');
        });

        it('draws the state picked, and keeps the week picked where the state has it', async () => {
            const { container } = draw(noaa);

            await userEvent.click(weekButton('Nov 23 – Nov 29'));
            await userEvent.selectOptions(stateMenu(), 'AZ');

            expect(stateMenu()).toHaveValue('AZ');
            expect(readout(container)).toBe('Arizona, Nov 23 – Nov 29: predicted 0.7, NOAA 0.8, there were none. The usual for that week of the year is 0.8.');
            expect(weekButton('Nov 23 – Nov 29')).toHaveAttribute('aria-pressed', 'true');
            expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Arizona, Nov 16 – Dec 27: /));
        });

        it('picks a state’s newest week scored where it hasn’t the week picked', async () => {
            const rows = changedRows((cells) => (lineOf('AZ', '2026-11-16')(cells) ? null : cells));
            const { container } = draw({ rows: rows });

            await userEvent.click(weekButton('Nov 16 – Nov 22'));
            await userEvent.selectOptions(stateMenu(), 'AZ');

            expect(readout(container)).toBe('Arizona, Dec 7 – Dec 13: predicted 0.7, there were none. The usual for that week of the year is 0.8.');
            expect(screen.queryByRole('button', { name: 'Nov 16 – Nov 22' })).toBeNull();
        });
    });

    describe('its legend', () => {
        it('keys the count predicted, the alerts, the usual and the weeks not in yet', () => {
            draw();

            const items = legend();

            expect(items.map((item) => item.textContent)).toEqual([
                'Predicted',
                'Alerts that week',
                'Usual: the average for that week of the year',
                'Not in yet',
            ]);
            expect(items[0].querySelector('line')).toHaveAttribute('stroke', colors.better);
            expect(items[0].querySelector('circle')).toHaveAttribute('fill', colors.better);
            expect(items[1].querySelector('rect')).toHaveAttribute('fill', BAR);
            expect(items[2].querySelector('line')).toHaveAttribute('stroke', colors.baseline);
            expect(items[2].querySelector('line')).toHaveAttribute('stroke-dasharray', '6 4');
            expect(items[3].querySelector('rect')).toHaveAttribute('fill', colors.muted);
            expect(items[3].querySelector('rect')).toHaveAttribute('fill-opacity', '0.12');
        });

        it('keys NOAA’s outlook after the count predicted where the page shows it, a line with a smaller dot', () => {
            draw(noaa);

            const items = legend();

            expect(items.map((item) => item.textContent)).toEqual([
                'Predicted',
                'NOAA’s outlook',
                'Alerts that week',
                'Usual: the average for that week of the year',
                'Not in yet',
            ]);
            expect(items[1].querySelector('line')).toHaveAttribute('stroke', colors.noaa);
            expect(items[1].querySelector('circle')).toHaveAttribute('r', '2.5');
        });

        it('keys no band where every week is in', () => {
            const { container } = draw({ rows: plain.filter((row) => row.alerts !== null) });

            expect(legend().map((item) => item.textContent)).not.toContain('Not in yet');
            expect(container.querySelector('.model-not-in')).toBeNull();
            expect(bandName(container)).toBeNull();
        });
    });

    describe('its chart', () => {
        it('draws a gray bar for each week scored, its height the week’s alerts, the oldest at the left', () => {
            const { container } = draw();
            const drawn = bars(container);

            expect(drawn).toHaveLength(4);
            drawn.forEach((bar) => expect(bar).toHaveAttribute('fill', BAR));
            expect(drawn.map((bar) => Number(bar.getAttribute('height')))).toEqual([5, 9, 8, 17].map((alerts) => expect.closeTo(284 * alerts / 20, 5)));
            expect(drawn.map((bar) => Number(bar.getAttribute('x')) + Number(bar.getAttribute('width')) / 2))
                .toEqual([0, 1, 2, 3].map((at) => expect.closeTo(56 + 532 / 6 * (at + 0.5), 0)));
            expect(Number(drawn[0].getAttribute('width'))).toBe(44);
        });

        it('draws a week with no alerts as a sliver on its axis, and no bar for a week not in yet', async () => {
            const { container } = draw();

            await userEvent.selectOptions(stateMenu(), 'AZ');

            const drawn = bars(container);

            expect(drawn.map((bar) => Number(bar.getAttribute('height')))).toEqual([284, 2, 2, 2]);
            drawn.forEach((bar) => expect(Number(bar.getAttribute('y')) + Number(bar.getAttribute('height'))).toBeCloseTo(296));
        });

        it('draws the count predicted as a line with a dot each week, over the usual, dashed, and no line of NOAA’s on a page without it', () => {
            const { container } = draw();
            const lines = curves(container);
            const dots = dotsOf(container, colors.better);

            expect(lines).toHaveLength(2);
            expect(lines[0]).toHaveAttribute('stroke', colors.baseline);
            expect(lines[0]).toHaveAttribute('stroke-dasharray', '7 5');
            expect(lines[1]).toHaveAttribute('stroke', colors.better);
            expect(lines[1]).toHaveAttribute('stroke-width', '2.5');
            expect(dots).toHaveLength(6);
            expect(dots[0]).toHaveAttribute('r', '3.5');
            expect(dots[0]).toHaveAttribute('stroke', colors.page);
            expect(dotsOf(container, colors.noaa)).toHaveLength(0);
        });

        it('draws NOAA’s count between the two, with smaller dots, and breaks its line at a week NOAA has no count for', () => {
            const { container } = draw(noaa);
            const lines = curves(container);

            expect(lines.map((line) => line.getAttribute('stroke'))).toEqual([colors.baseline, colors.noaa, colors.better]);
            expect(lines[1].getAttribute('d').match(/M/g)).toHaveLength(2);
            expect(dotsOf(container, colors.noaa)).toHaveLength(5);
            expect(dotsOf(container, colors.noaa)[0]).toHaveAttribute('r', '2.5');
        });

        it('counts its axis from 0 to a round number at or over the highest count it draws, NOAA’s among them only where it draws NOAA’s', async () => {
            const rows = changedRows((cells) => (lineOf('AL', '2026-12-21')(cells) ? { ...cells, noaa: '24.0' } : cells), true);
            const { container, rerender } = draw({ rows: rows });

            expect(valueTicks(container)).toEqual(['0', '5', '10', '15', '20']);

            rerender(ui({ rows: rows, noaa: true }));

            expect(valueTicks(container)).toEqual(['0', '10', '20', '30']);

            await userEvent.selectOptions(stateMenu(), 'DE');

            expect(valueTicks(container)).toEqual(['0', '1', '2', '3']);
        });

        it('names each week under the chart, the week picked in bold, and says under them what a week is', () => {
            const { container } = draw();
            const names = [...container.querySelectorAll('.model-week-tick text')];

            expect(weekNames(container)).toEqual(['Nov 16', 'Nov 23', 'Nov 30', 'Dec 7', 'Dec 14', 'Dec 21']);
            expect(names[3]).toHaveAttribute('font-weight', '600');
            expect(names[3]).toHaveAttribute('fill', colors.ink);
            expect(names[2]).toHaveAttribute('font-weight', '400');
            expect(names[2]).toHaveAttribute('fill', colors.muted);
            expect(container.querySelector('.recharts-xAxis .model-axis-caption')).toHaveTextContent('Week, Monday to Sunday');
        });

        it('names every k-th week where the weeks are too narrow for each to have its name, counted from the week picked', async () => {
            const { container } = draw({ rows: statePicksOf({ weeks: 30 }) });

            expect(weekNames(container)).toEqual(['Jun 22', 'Jul 20', 'Aug 17', 'Sep 14', 'Oct 12', 'Nov 9', 'Dec 7']);

            await userEvent.click(weekButton('Dec 14 – Dec 20'));

            expect(weekNames(container)).toEqual(['Jun 1', 'Jun 29', 'Jul 27', 'Aug 24', 'Sep 21', 'Oct 19', 'Nov 16', 'Dec 14']);
        });

        it('lays the weeks not in yet under the track record’s gray band, named Not in yet at its foot, over the lines that run into it', () => {
            const { container } = draw();
            const name = bandName(container);

            expect(Number(band(container).getAttribute('x'))).toBeCloseTo(56 + 532 / 6 * 4);
            expect(Number(band(container).getAttribute('width'))).toBeCloseTo(532 / 6 * 2);
            expect(band(container)).toHaveAttribute('fill', colors.muted);
            expect(name.textContent).toBe('Not in yet');
            expect(name).toHaveAttribute('text-anchor', 'middle');
            expect(name).toHaveAttribute('y', '286');
            expect(Number(name.querySelector('tspan').getAttribute('x'))).toBeCloseTo(56 + 532 / 6 * 5);
            expect(name).toHaveAttribute('stroke', colors.page);
            expect(name.compareDocumentPosition([...container.querySelectorAll('.recharts-line')].pop()) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
            expect(band(container).compareDocumentPosition(container.querySelector('.recharts-bar')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        });

        it('names a narrow band over two lines, Not in and yet, and sets the two in from its right where even they don’t fit', () => {
            const { container, unmount } = draw({ rows: statePicksOf({ weeks: 20 }) });
            const lines = () => [...bandName(container).querySelectorAll('tspan')];

            expect(lines().map((line) => line.textContent)).toEqual(['Not in', 'yet']);
            expect(bandName(container)).toHaveAttribute('text-anchor', 'middle');
            expect(bandName(container)).toHaveAttribute('y', '272');
            expect(lines()[1]).toHaveAttribute('dy', '14');

            unmount();

            const narrow = draw({ rows: statePicksOf({ weeks: 30 }) }).container;

            expect([...narrow.querySelectorAll('.model-not-in-name tspan')].map((line) => line.textContent)).toEqual(['Not in', 'yet']);
            expect(narrow.querySelector('.model-not-in-name')).toHaveAttribute('text-anchor', 'end');
            expect(narrow.querySelector('.model-not-in-name tspan')).toHaveAttribute('x', '584');
        });

        it('keeps the band, and the newest week’s tint, where the newest week’s edge is reckoned a hair past the plot’s', async () => {
            const { container } = draw({ rows: statePicksOf({ weeks: 20 }) });

            expect(Number(band(container).getAttribute('x')) + Number(band(container).getAttribute('width'))).toBeCloseTo(588);
            expect(bandName(container)).not.toBeNull();

            await userEvent.click(weekButton('Dec 21 – Dec 27'));

            expect(Number(tint(container).getAttribute('x'))).toBeCloseTo(56 + 532 / 20 * 19);
        });

        it('names no band where recharts has no area for it', () => {
            const { container } = render(<svg><LaterName colors={colors} /></svg>);

            expect(container.querySelector('text')).toBeNull();
        });

        it('tints the week picked, its newest scored until the reader picks another', () => {
            const { container } = draw();

            expect(tint(container)).toHaveAttribute('fill', colors.better);
            expect(tint(container)).toHaveAttribute('fill-opacity', '0.08');
            expect(Number(tint(container).getAttribute('x'))).toBeCloseTo(56 + 532 / 6 * 3);
            expect(weekButton('Dec 7 – Dec 13')).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByRole('group', { name: 'Weeks of Alabama’s predictions' })).toHaveStyle({ right: '12px' });
        });

        it('picks a week the reader clicks, tabs to or points at', async () => {
            const { container } = draw();

            await userEvent.click(weekButton('Nov 23 – Nov 29'));

            expect(readout(container)).toMatch(/^Alabama, Nov 23 – Nov 29: /);
            expect(Number(tint(container).getAttribute('x'))).toBeCloseTo(56 + 532 / 6);

            await userEvent.keyboard('{ArrowRight}');

            expect(weekButton('Nov 30 – Dec 6')).toHaveAttribute('aria-pressed', 'true');
            expect(weekButton('Nov 30 – Dec 6')).toHaveFocus();

            await userEvent.keyboard('{End}');

            expect(readout(container)).toMatch(/^Alabama, Dec 21 – Dec 27: /);

            pointAt(container.querySelector('.recharts-wrapper'), 100);

            expect(readout(container)).toMatch(/^Alabama, Nov 16 – Nov 22: /);

            pointAt(container.querySelector('.recharts-wrapper'), 30);

            expect(readout(container)).toMatch(/^Alabama, Nov 16 – Nov 22: /);
        });

        it('picks a week the reader taps on a phone, and none they only pass over', () => {
            phoneScreen();

            const { container } = draw();

            pointAt(container.querySelector('.recharts-wrapper'), 50);

            expect(readout(container)).toMatch(/^Alabama, Dec 7 – Dec 13: /);

            tapAt(container.querySelector('.recharts-wrapper'), 50);

            expect(readout(container)).toMatch(/^Alabama, Nov 16 – Nov 22: /);
            expect(Number(tint(container).getAttribute('x'))).toBeCloseTo(0);
        });

        it('describes its chart in words, NOAA’s outlook among them where it draws NOAA’s', () => {
            const { container, rerender } = draw();
            const described = () => container.querySelector('.model-chart').getAttribute('aria-label');

            expect(container.querySelector('.model-chart')).toHaveAttribute('role', 'img');
            expect(described()).toBe('Alabama, Nov 16 – Dec 27: what it predicted each week, how many alerts there were, and the usual for that week of the year. The numbers are in the table below.');

            rerender(ui(noaa));

            expect(described()).toBe('Alabama, Nov 16 – Dec 27: what it predicted each week, NOAA’s outlook, how many alerts there were, and the usual for that week of the year. The numbers are in the table below.');
        });

        it('draws in the dark theme’s colors, its bars a gray as dark against its page as by day', () => {
            const dark = chartColors('dark');
            const { container } = draw(noaa, 'dark');

            expect(curves(container).map((line) => line.getAttribute('stroke'))).toEqual([dark.baseline, dark.noaa, dark.better]);
            expect(bars(container)).toHaveLength(4);
            bars(container).forEach((bar) => expect(bar).toHaveAttribute('fill', '#868686'));
            expect(legend()[2].querySelector('rect')).toHaveAttribute('fill', '#868686');
            expect(dotsOf(container, dark.better)[0]).toHaveAttribute('stroke', dark.page);
            expect(bandName(container)).toHaveAttribute('fill', dark.ink);
            expect(bandName(container)).toHaveAttribute('stroke', dark.page);
            expect(band(container)).toHaveAttribute('fill', dark.muted);
        });
    });

    describe('the line under its chart', () => {
        it('says the week picked: the count predicted, NOAA’s where the week has one, how many alerts there were, and the usual', async () => {
            const { container } = draw(noaa);

            expect(container.querySelector('.model-month-readout')).toHaveAttribute('aria-live', 'polite');
            expect(readout(container)).toBe('Alabama, Dec 7 – Dec 13: predicted 6.8, NOAA 6.1, there were 17. The usual for that week of the year is 6.1.');

            await userEvent.click(weekButton('Nov 30 – Dec 6'));

            expect(readout(container)).toBe('Alabama, Nov 30 – Dec 6: predicted 6.6, there were 8. The usual for that week of the year is 5.9.');
        });

        it('says a week with no alerts had none, a week with one had 1, and a week not over is not in yet', async () => {
            const { container } = draw(noaa);

            await userEvent.click(weekButton('Dec 21 – Dec 27'));

            expect(readout(container)).toBe('Alabama, Dec 21 – Dec 27: predicted 7.3, NOAA 8.0, not in yet. The usual for that week of the year is 6.5.');

            await userEvent.click(weekButton('Dec 7 – Dec 13'));
            await userEvent.selectOptions(stateMenu(), 'AZ');

            expect(readout(container)).toBe('Arizona, Dec 7 – Dec 13: predicted 0.7, NOAA 0.7, there were none. The usual for that week of the year is 0.8.');

            await userEvent.selectOptions(stateMenu(), 'DE');

            expect(readout(container)).toBe('Delaware, Dec 7 – Dec 13: predicted 0.6, NOAA 0.5, there was 1. The usual for that week of the year is 0.6.');
        });

        it('leaves the usual out of a week with none, and says so in its numbers', async () => {
            const rows = changedRows((cells) => (lineOf('AL', '2026-12-07')(cells) ? { ...cells, usual: '' } : cells));
            const { container } = draw({ rows: rows });

            expect(readout(container)).toBe('Alabama, Dec 7 – Dec 13: predicted 6.8, there were 17.');

            const table = await numbers();

            expect(cells(table[3])).toEqual(['Dec 7 – Dec 13', '–', '6.8', '17']);
            expect(table[3].querySelector('.model-state-weeks-none')).toHaveTextContent('–');
        });

        it('says a week the predictions have no row for has no prediction, draws nothing that week, and leaves it out of its numbers', async () => {
            const rows = changedRows((cells) => (lineOf('AL', '2026-11-23')(cells) ? null : cells));
            const { container } = draw({ rows: rows });

            expect(weekNames(container)).toEqual(['Nov 16', 'Nov 23', 'Nov 30', 'Dec 7', 'Dec 14', 'Dec 21']);
            expect(bars(container)).toHaveLength(3);
            expect(dotsOf(container, colors.better)).toHaveLength(5);
            expect(curves(container)[1].getAttribute('d').match(/M/g)).toHaveLength(1);

            await userEvent.click(weekButton('Nov 23 – Nov 29'));

            expect(readout(container)).toBe('Alabama, Nov 23 – Nov 29: no prediction.');

            const table = await numbers();

            expect(table.slice(1).map((row) => cells(row)[0])).toEqual(['Dec 21 – Dec 27', 'Dec 14 – Dec 20', 'Dec 7 – Dec 13', 'Nov 30 – Dec 6', 'Nov 16 – Nov 22']);
        });

        it('says a week left unscored among the scored was not scored, rather than not in yet', async () => {
            const rows = changedRows((cells) => (lineOf('AL', '2026-11-30')(cells) ? { ...cells, alerts: '' } : cells));
            const { container } = draw({ rows: rows });

            await userEvent.click(weekButton('Nov 30 – Dec 6'));

            expect(readout(container)).toBe('Alabama, Nov 30 – Dec 6: predicted 6.6, not scored. The usual for that week of the year is 5.9.');
            expect(Number(band(container).getAttribute('x'))).toBeCloseTo(56 + 532 / 6 * 4);

            const table = await numbers();

            expect(cells(table[4])).toEqual(['Nov 30 – Dec 6', '5.9', '6.6', 'not scored']);
        });

        it('picks the newest week of a state with none scored, under a band over all of them', () => {
            const rows = changedRows((cells) => (cells.state === 'AL' ? { ...cells, alerts: '' } : cells));
            const { container } = draw({ rows: rows });

            expect(readout(container)).toBe('Alabama, Dec 21 – Dec 27: predicted 7.3, not in yet. The usual for that week of the year is 6.5.');
            expect(Number(band(container).getAttribute('x'))).toBeCloseTo(56);
            expect(Number(band(container).getAttribute('width'))).toBeCloseTo(532);
            expect(bars(container)).toHaveLength(0);
        });
    });

    describe('NOAA', () => {
        it('names NOAA nowhere where the page doesn’t show NOAA’s outlook, though its rows have NOAA’s counts', async () => {
            const { container } = draw({ rows: noaa.rows });

            await numbers();

            expect(container.textContent).not.toMatch(/NOAA/);
            expect(container.querySelector('[aria-label*="NOAA"]')).toBeNull();
            expect(dotsOf(container, colors.noaa)).toHaveLength(0);
        });

        it('names NOAA nowhere for a state NOAA has no count for, and again for one it has', async () => {
            const { container } = draw(noaa);

            await userEvent.selectOptions(stateMenu(), 'MT');
            await numbers('Montana, each week');

            expect(container.textContent).not.toMatch(/NOAA/);
            expect(container.querySelector('[aria-label*="NOAA"]')).toBeNull();
            expect(curves(container)).toHaveLength(2);

            await userEvent.selectOptions(stateMenu(), 'AL');

            expect(legend().map((item) => item.textContent)).toContain('NOAA’s outlook');
            expect(heads(within(screen.getByRole('table', { name: 'Alabama, each week' })).getAllByRole('row')[0])).toContain('NOAA');
        });
    });

    describe('its numbers', () => {
        it('lists every week, the newest first: the usual, the count predicted and the alerts, a week not over as not in yet', async () => {
            draw();

            const rows = await numbers();

            expect(heads(rows[0])).toEqual(['Week', 'Usual', 'Predicted', 'Alerts']);
            expect(rows).toHaveLength(7);
            expect(cells(rows[1])).toEqual(['Dec 21 – Dec 27', '6.5', '7.3', 'not in yet']);
            expect(cells(rows[2])).toEqual(['Dec 14 – Dec 20', '6.3', '7.0', 'not in yet']);
            expect(cells(rows[3])).toEqual(['Dec 7 – Dec 13', '6.1', '6.8', '17']);
            expect(cells(rows[6])).toEqual(['Nov 16 – Nov 22', '5.5', '6.2', '5']);
            expect(rows[1].querySelector('.model-state-weeks-predicted')).toHaveTextContent('7.3');
            expect(rows[1].querySelector('.model-state-weeks-none')).toHaveTextContent('not in yet');
            expect(within(rows[1]).getAllByRole('cell')[0]).toHaveClass('model-numbers-text');
        });

        it('lists NOAA’s counts in a column of their own where it draws NOAA’s, – for a week NOAA has none for', async () => {
            draw(noaa);

            const rows = await numbers();

            expect(heads(rows[0])).toEqual(['Week', 'Usual', 'Predicted', 'NOAA', 'Alerts']);
            expect(cells(rows[1])).toEqual(['Dec 21 – Dec 27', '6.5', '7.3', '8.0', 'not in yet']);
            expect(cells(rows[4])).toEqual(['Nov 30 – Dec 6', '5.9', '6.6', '–', '8']);
            expect(rows[4].querySelector('.model-state-weeks-none')).toHaveTextContent('–');
        });

        it('hides them again', async () => {
            draw();

            await numbers();
            await userEvent.click(screen.getByRole('button', { name: 'Hide the numbers' }));

            expect(screen.queryByRole('table')).toBeNull();
        });

        it('gives counts only: no score, loss or share for a state anywhere', async () => {
            const { container } = draw(noaa);

            await numbers();

            expect(container.textContent).not.toMatch(/score|loss|%|percent|better|worse/i);
            expect(container.querySelector('[aria-label*="score" i], [aria-label*="loss" i]')).toBeNull();
        });
    });

    describe('its counts\' axis', () => {
        it('steps by 1, 2 or 5 of a power of ten, about four steps to a top at or over the highest count, from 0', () => {
            expect(countScale([17, 6.82, null, 6.12])).toEqual({ domain: [0, 20], ticks: [0, 5, 10, 15, 20] });
            expect(countScale([29, 24])).toEqual({ domain: [0, 30], ticks: [0, 10, 20, 30] });
            expect(countScale([20])).toEqual({ domain: [0, 20], ticks: [0, 5, 10, 15, 20] });
            expect(countScale([3, 0.57])).toEqual({ domain: [0, 3], ticks: [0, 1, 2, 3] });
            expect(countScale([140])).toEqual({ domain: [0, 150], ticks: [0, 50, 100, 150] });
        });

        it('counts to 1 at the least, as for a state with no alerts and next to none predicted', () => {
            expect(countScale([0, 0.12, 0.2])).toEqual({ domain: [0, 1], ticks: [0, 1] });
            expect(countScale([0])).toEqual({ domain: [0, 1], ticks: [0, 1] });
            expect(countScale([null])).toEqual({ domain: [0, 1], ticks: [0, 1] });
        });
    });
});
