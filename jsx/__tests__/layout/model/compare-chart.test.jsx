/**
 * compare-chart.test.jsx: two or three models of one task on one chart, over
 * /model's lists (#243).
 *
 * From format 20 models of Chip equipment moves are compared over every scored
 * night, not the newest 20 (#393), on their 3 and 5-day holds, and from format 21
 * on their 20-day one (#395). The listing has one of them, so the second is made
 * up here, from the first's track record with buy calls of its own -- see
 * secondChipTrack. Every other task's comparison reads as it did.
 *
 * From format 22 models of VIX moves are compared on the nights when every one ticked
 * made a call, beside one baseline, over a table of how each did on past years (#398).
 *
 * Note: recharts is drawn for real, in a container given a size -- see
 *       sizedRecharts in test-support/model-fixtures.js.
 */

jest.mock('recharts', () => require('../../../test-support/model-fixtures.js').sizedRecharts());

import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import CompareChart, { PastNights, picksNote, shareAxis, tradesLine } from '../../../import/layout/model/compare-chart.jsx';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { COMPARE_COLORS, chartColors, shortDay } from '../../../import/layout/model/scores.js';
import modelReport from '../../../import/worker/model/report.js';
import {
    CHIP_MODEL,
    CHIP_TASK,
    PAIRS_TASK,
    REFINER_MODELS,
    TASKS,
    chipModelOf,
    chipTrackCsv,
    chipTrackOf,
    format16ListingOf,
    heldModelOf,
    heldTrackOf,
    listingOf,
    minutesListingOf,
    minutesTrackOf,
    optionsListingOf,
    optionsTrackOf,
    ownBaselines,
    pairsModelOf,
    pairsTrackOf,
    phoneScreen,
    pointAt,
    pricesListingOf,
    pricesRecordsOf,
    refinerSummaryOf,
    refinerTrackOf,
    tapAt,
    trackOf,
    wideScreen,
    withTop10,
} from '../../../test-support/model-fixtures.js';
import {
    FORMULA_VIX,
    MLP_VIX,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    vixModelOf,
    vixSummaryOf,
    vixTrackCsv,
    vixTrackOf,
} from '../../../test-support/model-fixtures.js';

const [ptGnn, tables, fresh] = listingOf().models;

function draw(props = {}) {
    const onClear = props.onClear || jest.fn();

    const view = render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <CompareChart
                picks={[{ model: ptGnn, slot: 0 }, { model: tables, slot: 2 }]}
                records={{ 'pt-gnn': trackOf(3), tables: trackOf(3) }}
                score='loss'
                task={TASKS[0]}
                {...props}
                onClear={onClear}
            />
        </ThemeModeContext.Provider>
    );

    return { ...view, onClear };
}

function yTicks(container) {
    return [...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick')].map((tick) => ({
        y: Number(tick.querySelector('line, text').getAttribute('y')),
        value: Number(tick.textContent),
    }));
}

describe('the comparison', () => {
    it('names the models compared, and what they predict', () => {
        draw();

        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn and tables' })).toBeInTheDocument();
        expect(screen.getByText(/^Next-day direction, scored on the same days/)).toBeInTheDocument();
    });

    it('names three as a sentence does', () => {
        draw({
            picks: [{ model: ptGnn, slot: 0 }, { model: tables, slot: 1 }, { model: fresh, slot: 2 }],
            records: { 'pt-gnn': trackOf(3), tables: trackOf(3), fresh: trackOf(3) },
        });

        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn, tables and fresh' })).toBeInTheDocument();
    });

    it('joins each model\'s line and baseline across the days it was not scored between its first and its last (#315)', () => {
        const every = trackOf(10);
        const { container } = draw({ records: { 'pt-gnn': every.filter((row, at) => at < 3 || at > 5), tables: every } });
        const lines = [...container.querySelectorAll('.recharts-line-curve')];

        expect(lines).toHaveLength(4);
        lines.forEach((line) => expect(line.getAttribute('d').match(/M/g)).toHaveLength(1));
    });

    it('still starts a model\'s line on its first day, where the other was scored before it (#315)', () => {
        const every = trackOf(10);
        const firstX = (line) => Number(/^M\s*(-?[\d.]+)/.exec(line.getAttribute('d'))[1]);
        const { container } = draw({ records: { 'pt-gnn': every.slice(4), tables: every } });
        const [, , ptGnnLine, tablesLine] = container.querySelectorAll('.recharts-line-curve');

        expect(ptGnnLine).toHaveAttribute('stroke', COMPARE_COLORS[0]);
        expect(firstX(ptGnnLine)).toBeGreaterThan(firstX(tablesLine));
    });

    it('draws each model in the color of its slot, and its baseline in the same', () => {
        const { container } = draw();
        const strokes = [...container.querySelectorAll('.recharts-line-curve')].map((line) => line.getAttribute('stroke'));

        expect(strokes).toHaveLength(4);
        expect(strokes.filter((stroke) => stroke === COMPARE_COLORS[0])).toHaveLength(2);
        expect(strokes.filter((stroke) => stroke === COMPARE_COLORS[2])).toHaveLength(2);
        expect(strokes).not.toContain(COMPARE_COLORS[1]);
    });

    it('dashes each model\'s own baseline in its color, and no model\'s line (#263)', () => {
        const { container } = draw();
        const lines = [...container.querySelectorAll('.recharts-line-curve')];
        const dashed = lines.filter((line) => line.getAttribute('stroke-dasharray') === '5 4');
        const legend = screen.getByRole('list', { name: 'Legend' });

        expect(dashed.map((line) => line.getAttribute('stroke'))).toEqual([COMPARE_COLORS[0], COMPARE_COLORS[2]]);
        expect(lines.filter((line) => !line.getAttribute('stroke-dasharray'))).toHaveLength(2);
        expect(within(legend).queryByText('Know-nothing baseline')).toBeNull();
        expect(within(legend).getByText('pt-gnn’s baseline').closest('li').querySelector('line'))
            .toHaveAttribute('stroke-dasharray', '5 4');
        expect(within(legend).getByText('tables’s baseline').closest('li').querySelector('line'))
            .toHaveAttribute('stroke', COMPARE_COLORS[2]);
        expect(screen.getByText(/each model’s own know-nothing baseline is dashed in its color/)).toBeInTheDocument();
    });

    it('draws two models whose baselines differ on a day as two baseline lines, each from its own record (#263)', async () => {
        const { container } = draw({ records: ownBaselines() });
        const rows = [...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent);

        expect(rows).toContain('pt-gnn’s baseline1.660');
        expect(rows).toContain('tables’s baseline1.700');

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, 20-day averages' });
        const [newest] = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

        expect(newest.slice(-2)).toEqual(['1.660', '1.700']);
    });

    it('names each model in its legend in the page\'s text, beside a swatch of its line', () => {
        draw();

        const legend = screen.getByRole('list', { name: 'Legend' });
        const name = within(legend).getByText('tables');

        expect(name).toHaveClass('model-legend-name');
        expect(name).not.toHaveAttribute('style');
        expect(name.closest('li').querySelector('line')).toHaveAttribute('stroke', COMPARE_COLORS[2]);
    });

    it('flips the loss axis and says so; another score\'s is the right way up', () => {
        const loss = draw().container;
        const lossTicks = yTicks(loss);

        expect(lossTicks.reduce((a, b) => (a.y < b.y ? a : b)).value)
            .toBeLessThan(lossTicks.reduce((a, b) => (a.y > b.y ? a : b)).value);
        expect(screen.getByText(/Lower is better, so the smallest numbers are at the top\./)).toBeInTheDocument();
    });

    it('says on another score that higher is better, and nothing of where the smallest numbers are (#318)', () => {
        draw({ score: 'auc_up' });

        expect(screen.getByText(/Higher is better\./)).toBeInTheDocument();
        expect(screen.queryByText(/smallest numbers/)).toBeNull();
    });

    it('is cleared from its button', async () => {
        const { onClear } = draw();

        await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

        expect(onClear).toHaveBeenCalled();
    });
});

describe('the days each line averages, the listing\'s average_days (#293)', () => {
    //
    // the two models of a listing of `days`, and records whose averages each take
    // in every day so far, up to `days`, as the worker counts them
    //
    const over = (days) => [{ model: { ...ptGnn, average_days: days }, slot: 0 }, { model: { ...tables, average_days: days }, slot: 2 }];
    const counted = (count, days) => trackOf(count).map((row, at) => ({ ...row, average_counts: { loss: Math.min(at + 1, days) } }));

    it('are said under the title, to a screen reader, and in the table\'s name', async () => {
        const { container } = draw({ picks: over(30) });

        expect(screen.getByText(/Lines are averages of the last 30 days, and each model’s own know-nothing baseline/)).toBeInTheDocument();
        expect(container.querySelector('.model-chart')).toHaveAttribute('aria-label', expect.stringMatching(/^Loss, 30-day averages of pt-gnn and tables/));

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(screen.getByRole('table', { name: 'Loss, 30-day averages' })).toBeInTheDocument();
    });

    it('name a model in the panel by its own days while it has fewer, and by its name alone once it has them', () => {
        const filling = draw({ picks: over(30), records: { 'pt-gnn': counted(25, 30), tables: counted(25, 30) } }).container;

        expect([...filling.querySelectorAll('.model-tip-name')].map((name) => name.textContent).slice(0, 2))
            .toEqual(expect.arrayContaining(['pt-gnn (25 days)', 'tables (25 days)']));

        const full = draw({ picks: over(10), records: { 'pt-gnn': counted(25, 10), tables: counted(25, 10) } }).container;

        expect([...full.querySelectorAll('.model-tip-name')].map((name) => name.textContent).slice(0, 2))
            .toEqual(expect.arrayContaining(['pt-gnn', 'tables']));
    });

    it('are 20 for models without them, as before format 4', () => {
        draw();

        expect(screen.getByText(/Lines are averages of the last 20 days/)).toBeInTheDocument();
    });
});

describe('a record that is not in', () => {
    it('says the records are loading while any is on its way, and draws nothing yet', () => {
        const { container } = draw({ records: { 'pt-gnn': trackOf(3) } });

        expect(screen.getByText('Loading the track records…')).toBeInTheDocument();
        expect(container.querySelector('.recharts-wrapper')).toBeNull();
    });

    it('says which could not be loaded, and draws the rest', () => {
        const { container } = draw({ records: { 'pt-gnn': trackOf(3), tables: null } });

        expect(screen.getByText('The track record of tables could not be loaded.')).toBeInTheDocument();
        expect(container.querySelector('.recharts-wrapper')).toBeInTheDocument();
    });
});

describe('the panel (#251)', () => {
    afterEach(wideScreen);

    it('is one slim line under the chart on a wide screen, on the latest day, and draws no box over the chart', () => {
        const { container } = draw();
        const panel = container.querySelector('.model-chart').nextElementSibling;

        expect(panel).toHaveClass('model-readout', 'model-readout-line');
        expect(panel).toHaveTextContent('Thu, Sep 3, 2026');
        expect(container.querySelector('.recharts-tooltip-wrapper .model-tip')).toBeNull();
    });

    it('marks each model in its color, and its baseline dashed in the same', () => {
        const { container } = draw();
        const rows = [...container.querySelectorAll('.model-tip-row')];
        const baseline = rows.find((row) => row.textContent.startsWith('tables’s baseline'));

        expect(rows.map((row) => row.querySelector('line').getAttribute('stroke')).slice(0, 2).sort())
            .toEqual([COMPARE_COLORS[0], COMPARE_COLORS[2]].sort());
        expect(baseline.querySelector('line')).toHaveAttribute('stroke-dasharray', '5 4');
        expect(baseline.querySelector('line')).toHaveAttribute('stroke', COMPARE_COLORS[2]);
    });

    it('is not drawn while a record is on its way', () => {
        const { container } = draw({ records: { 'pt-gnn': trackOf(3), tables: undefined } });

        expect(container.querySelector('.model-readout')).toBeNull();
    });

    it('opens on a phone only for the day tapped, and closes on a second tap', () => {
        phoneScreen();

        const { container } = draw();
        const chart = container.querySelector('.recharts-wrapper');

        expect(container.querySelector('.model-readout')).toBeNull();

        tapAt(chart, 300);

        expect(container.querySelector('.model-readout')).not.toHaveClass('model-readout-line');
        expect(container.querySelector('.model-readout')).toHaveTextContent('Wed, Sep 2, 2026');

        tapAt(chart, 300);

        expect(container.querySelector('.model-readout')).toBeNull();
    });

    it('lists the models best first, with their baselines under them in the same order', () => {
        const { container } = draw({
            records: { 'pt-gnn': trackOf(1, '2026-09-01', () => 1.7), tables: trackOf(1, '2026-09-01', () => 1.5) },
        });

        pointAt(container.querySelector('.recharts-wrapper'), 300);

        const names = [...container.querySelectorAll('.model-tip-name')].map((name) => name.textContent);

        expect(names).toEqual(['tables (1 day)', 'pt-gnn (1 day)', 'tables’s baseline', 'pt-gnn’s baseline']);
        expect(container.querySelector('.model-tip-title')).toHaveTextContent('Tue, Sep 1, 2026');
    });

    it('lists the highest first on a score where higher is better', () => {
        const { container } = draw({
            score: 'auc_up',
            records: { 'pt-gnn': trackOf(1, '2026-09-01', () => 1.5), tables: trackOf(1, '2026-09-01', () => 1.7) },
        });

        pointAt(container.querySelector('.recharts-wrapper'), 300);

        expect(container.querySelector('.model-tip-name')).toHaveTextContent('pt-gnn');
    });

    it('names a full window without its count of days', () => {
        const { container } = draw({ records: { 'pt-gnn': trackOf(20), tables: trackOf(20) } });

        pointAt(container.querySelector('.recharts-wrapper'), 585);

        expect([...container.querySelectorAll('.model-tip-name')].map((name) => name.textContent)).toContain('pt-gnn');
    });

    it.each([
        ['had not started yet', { ...fresh, started: '2026-09-05' }, 'not started yet'],
        ['had retired', { ...fresh, started: '2026-07-01', retired: '2026-08-01' }, 'retired'],
        ['has no score that day', { ...fresh, started: null }, 'no score this day'],
    ])('says why a model is missing from a day: it %s', (label, model, why) => {
        const { container } = draw({
            picks: [{ model: ptGnn, slot: 0 }, { model: model, slot: 1 }],
            records: { 'pt-gnn': trackOf(1), fresh: [] },
        });

        pointAt(container.querySelector('.recharts-wrapper'), 300);

        expect(container.querySelector('.model-tip-foot')).toHaveTextContent(`fresh: ${why}`);
    });

    it('leaves a model\'s baseline out on a day its record has none', () => {
        //
        // the worker averages a first day with no baseline to none
        //
        const none = trackOf(1).map((row) => ({ ...row, baseline_average: { ...row.baseline_average, loss: null } }));
        const { container } = draw({ records: { 'pt-gnn': none, tables: trackOf(1) } });

        pointAt(container.querySelector('.recharts-wrapper'), 300);

        const names = [...container.querySelectorAll('.model-tip-name')].map((name) => name.textContent);

        expect(names).not.toContain('pt-gnn’s baseline');
        expect(names).toContain('tables’s baseline');
    });
});

describe('models of different tasks, on a score of what their picks made (#279)', () => {
    const listing = optionsListingOf();
    const [stocks, , options] = listing.tasks;
    const named = (name) => listing.models.find((model) => model.name === name);

    function across(props = {}) {
        return draw({
            picks: [{ model: named('pt-gnn'), slot: 0 }, { model: named('pt-options'), slot: 1 }],
            records: { 'pt-gnn': withTop10(trackOf(3)), 'pt-options': optionsTrackOf(3) },
            score: 'top10_gain',
            task: stocks,
            tasks: [stocks, options],
            onScore: jest.fn(),
            ...props,
        });
    }

    it('draws both, each beside its own baseline, dashed in its color', () => {
        const { container } = across();
        const lines = [...container.querySelectorAll('.recharts-line-curve')];

        expect(lines).toHaveLength(4);
        expect(lines.filter((line) => line.getAttribute('stroke-dasharray') === '5 4').map((line) => line.getAttribute('stroke')))
            .toEqual([COMPARE_COLORS[0], COMPARE_COLORS[1]]);
        expect(screen.getByRole('heading', { name: 'Comparing pt-gnn and pt-options' })).toBeInTheDocument();
    });

    it('reads each one\'s own gain and its own baseline\'s, an options model\'s on its 1-day hold', () => {
        const { container } = across();
        const rows = [...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent);

        expect(rows).toEqual([
            'pt-options (3 days)3.07%',
            'pt-gnn (3 days)0.12%',
            'pt-options’s baseline−4.00%',
            'pt-gnn’s baseline0.03%',
        ]);
    });

    it('offers a picker of its own of the scores both tasks name, and hands up the one picked', async () => {
        const onScore = jest.fn();

        across({ onScore: onScore });

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');

        expect(buttons.map((button) => button.textContent)).toEqual(['Top 10 gain', 'Top 10 wins']);
        expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');

        await userEvent.click(buttons[1]);

        expect(onScore).toHaveBeenCalledWith('top10_wins');
    });

    it('says what each predicts, how long its trades last, and that options swing more', () => {
        const { container } = across();

        expect(container.querySelector('.model-card-sub').textContent).toBe(
            'Next-day direction and Option picks, scored on the same days. '
            + 'These trades last different lengths: 9:40 to 3:40 the same day for Next-day direction, and 9:40 to 3:40 the next trading day for Option picks. '
            + 'Options also swing far more than stocks. '
            + 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color. Higher is better.'
        );
    });

    it('says it of the hold each one\'s list is on, and only that options swing more where both are on the same (#363)', () => {
        const onHolds = (stockHold, optionHold) => {
            const { container, unmount } = across({
                picks: [{ model: named('pt-gnn'), slot: 0, hold: stockHold }, { model: named('pt-options'), slot: 1, hold: optionHold }],
            });
            const [, text] = /same days\. (.*) Lines are averages/.exec(container.querySelector('.model-card-sub').textContent);

            unmount();

            return text;
        };

        expect(onHolds(5, 1)).toBe('These trades last different lengths: 5 trading days for Next-day direction, and 9:40 to 3:40 the next trading day for Option picks. Options also swing far more than stocks.');
        expect(onHolds(1, 5)).toBe('These trades last different lengths: 9:40 to 3:40 the same day for Next-day direction, and 5 trading days for Option picks. Options also swing far more than stocks.');
        expect(onHolds(5, 5)).toBe('Options swing far more than stocks.');
    });

    it('names them in the order it names what each predicts, whichever was ticked first (#363)', () => {
        const { container } = across({ task: options, tasks: [options, stocks] });

        expect(container.querySelector('.model-card-sub')).toHaveTextContent(
            'Option picks and Next-day direction, scored on the same days. These trades last different lengths: 9:40 to 3:40 the next trading day for Option picks, and 9:40 to 3:40 the same day for Next-day direction.'
        );
    });

    it('has no picker of its own, and says nothing of lengths, for models of one task', () => {
        draw();

        expect(screen.queryByRole('group', { name: 'Score' })).toBeNull();
        expect(screen.queryByText(/different lengths/)).toBeNull();
    });

    it('says nothing of lengths for two tasks of stocks, which are traded alike', () => {
        across({ tasks: [stocks, listing.tasks[1]] });

        expect(screen.queryByText(/different lengths/)).toBeNull();
    });

    it('lists a model whose record has no column for the score after the rest, with none for it', () => {
        const { container } = across({ records: { 'pt-gnn': trackOf(3), 'pt-options': optionsTrackOf(3) } });
        const names = [...container.querySelectorAll('.model-tip-name')].map((name) => name.textContent);
        const values = [...container.querySelectorAll('.model-tip-value')].map((value) => value.textContent);

        //
        // counted over no days, as it has none of the score (#363)
        //
        expect(names.slice(0, 2)).toEqual(['pt-options (3 days)', 'pt-gnn']);
        expect(values[1]).toBe('–');
        expect(names).not.toContain('pt-gnn’s baseline');
    });

    //
    // what the panel says under its rows of the day at `at`, counted from 0, of
    // the four days `records` have between them, or null for nothing
    //
    const footOn = (records, at) => {
        const { container, unmount } = across({ records: records });

        pointAt(container.querySelector('.recharts-wrapper'), 56 + (at * 532) / 3);

        const foot = container.querySelector('.model-tip-foot');
        const read = foot ? foot.textContent : null;

        unmount();

        return read;
    };

    it('says an options model\'s newest day is not in yet, as its result comes in a trading day after a stock\'s (#363)', () => {
        const behind = { 'pt-gnn': withTop10(trackOf(4)), 'pt-options': optionsTrackOf(3) };

        expect(footOn(behind, 3)).toBe('pt-options: its 1-day result is not in yet');
        expect(footOn(behind, 2)).toBeNull();
    });

    it('says a day it has no row for has no score, where its result would be in by now (#363)', () => {
        const stopped = { 'pt-gnn': withTop10(trackOf(4)), 'pt-options': optionsTrackOf(1) };

        expect(footOn(stopped, 3)).toBe('pt-options: its 1-day result is not in yet');
        expect(footOn(stopped, 2)).toBe('pt-options: no score this day');
        expect(footOn(stopped, 1)).toBe('pt-options: no score this day');
    });

    it('says a stock model that stopped has no score on the days since, while the options model\'s results go on (#363)', () => {
        const stopped = { 'pt-gnn': withTop10(trackOf(2)), 'pt-options': optionsTrackOf(4) };

        expect(footOn(stopped, 3)).toBe('pt-gnn: no score this day');
        expect(footOn(stopped, 2)).toBe('pt-gnn: no score this day');
    });

    it('names the hold of a list on one, as for a day with a row', () => {
        const { container } = across({
            picks: [{ model: named('pt-gnn'), slot: 0, hold: 1 }, { model: named('pt-options'), slot: 1, hold: 5 }],
            records: { 'pt-gnn': withTop10(trackOf(4)), 'pt-options': optionsTrackOf(3) },
        });

        expect(container.querySelector('.model-tip-foot')).toHaveTextContent(/^pt-options: its 5-day result is not in yet$/);
    });
});

describe('tradesLine, how the trades of the lists compared differ (#363)', () => {
    const MINUTES = { id: 'next-5-minutes', name: '5-minute moves', scores: ['loss', 'top10_gain', 'top10_wins'] };
    const STOCKS = { id: 'next-day-move', name: 'Stock moves', scores: ['loss', 'top10_gain', 'top10_wins'] };
    const OPTIONS = { id: 'option-picks', name: 'Option picks', scores: ['loss', 'profit_auc', 'top10_gain', 'top10_wins'] };
    const DIFFERENT = 'These trades last different lengths: ';
    const SWING = 'Options also swing far more than stocks.';

    it.each([
        [
            '5-minute moves and Option picks',
            [[MINUTES, '5m'], [OPTIONS, 1]],
            `${DIFFERENT}5 minutes for 5-minute moves, and 9:40 to 3:40 the next trading day for Option picks. ${SWING}`,
        ],
        [
            'Stock moves and Option picks',
            [[STOCKS, 1], [OPTIONS, 1]],
            `${DIFFERENT}9:40 to 3:40 the same day for Stock moves, and 9:40 to 3:40 the next trading day for Option picks. ${SWING}`,
        ],
        [
            'Stock moves on 5 days and Option picks',
            [[STOCKS, 5], [OPTIONS, 1]],
            `${DIFFERENT}5 trading days for Stock moves, and 9:40 to 3:40 the next trading day for Option picks. ${SWING}`,
        ],
        [
            'both on 20 days',
            [[STOCKS, 20], [OPTIONS, 20]],
            'Options swing far more than stocks.',
        ],
        [
            '5-minute moves on 30 minutes and Stock moves',
            [[MINUTES, '30m'], [STOCKS, 1]],
            `${DIFFERENT}30 minutes for 5-minute moves, and 9:40 to 3:40 the same day for Stock moves.`,
        ],
        [
            'all three',
            [[MINUTES, '15m'], [STOCKS, 20], [OPTIONS, 5]],
            `${DIFFERENT}15 minutes for 5-minute moves, 20 trading days for Stock moves, and 5 trading days for Option picks. ${SWING}`,
        ],
    ])('says it of %s', (name, lists, line) => {
        expect(tradesLine(lists.map(([task, hold]) => ({ task: task, hold: hold })))).toBe(line);
    });

    it('takes the first hold of a list with none, as a listing before format 5 gives', () => {
        expect(tradesLine([{ task: MINUTES }, { task: STOCKS, hold: null }]))
            .toBe(`${DIFFERENT}5 minutes for 5-minute moves, and 9:40 to 3:40 the same day for Stock moves.`);
    });

    it('says nothing of lists traded alike', () => {
        expect(tradesLine([{ task: STOCKS, hold: 5 }, { task: { ...STOCKS, id: 'another', name: 'More moves' }, hold: 5 }])).toBe('');
        expect(tradesLine([{ task: OPTIONS, hold: 1 }, { task: { ...OPTIONS, id: 'another', name: 'More picks' }, hold: 1 }])).toBe('');
    });
});

describe('the numbers', () => {
    it('lists every day, newest first, a blank where a model has none', async () => {
        draw({ records: { 'pt-gnn': trackOf(2), tables: trackOf(1) } });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: 'Loss, 20-day averages' });

        expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent))
            .toEqual(['Day', 'pt-gnn', 'tables', 'pt-gnn’s baseline', 'tables’s baseline']);

        const rows = within(table).getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));

        expect(rows).toEqual([
            ['Sep 2', '1.605', '', '1.660', ''],
            ['Sep 1', '1.600', '1.600', '1.660', '1.660'],
        ]);
    });
});

describe('models on their lists\' holds, from format 5 on (#300)', () => {
    //
    // tables-gnn's record with its holds, the newest five days without their
    // 5-day results, and pt-gnn's from before format 5, with none
    //
    const held = heldTrackOf(30);
    const tablesGnn = heldModelOf();

    function onHolds(holds = { 'tables-gnn': 5, 'pt-gnn': 5 }, records = { 'tables-gnn': held, 'pt-gnn': trackOf(30) }) {
        return draw({
            picks: [{ model: tablesGnn, slot: 0, hold: holds['tables-gnn'] }, { model: ptGnn, slot: 1, hold: holds['pt-gnn'] }],
            records: records,
        });
    }

    const cellsOf = (container, label) => {
        const columns = [...container.querySelectorAll('.model-numbers-table thead th')].map((cell) => cell.textContent);
        const at = columns.indexOf(label);

        return [...container.querySelectorAll('.model-numbers-table tbody tr')].map((row) => row.children[at].textContent);
    };

    it('draws a model on its hold where its record has the hold, named in the legend', async () => {
        const { container } = onHolds();

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('tables-gnn, 5-day hold');
        expect(cellsOf(container, 'tables-gnn')[10]).toBe(held[19].average.loss_5d.toFixed(3));
    });

    it('draws a model whose record has no such hold on its plain scores, and names no hold for it', async () => {
        const { container } = onHolds();

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(screen.getByRole('list', { name: 'Legend' }).textContent).not.toMatch(/pt-gnn, 5-day hold/);
        expect(cellsOf(container, 'pt-gnn')[0]).toBe(trackOf(30)[29].average.loss.toFixed(3));
    });

    it('leaves a day whose result on the hold is not in yet empty, and says so in its panel', async () => {
        const { container } = onHolds();

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(cellsOf(container, 'tables-gnn').slice(0, 5)).toEqual(['', '', '', '', '']);
        expect(container.querySelector('.model-readout')).toHaveTextContent('tables-gnn: its 5-day result is not in yet');
    });

    it('names a model\'s days so far on the hold by the hold\'s own days', () => {
        const fewer = heldTrackOf(30, { notIn: 20 });
        const { container } = onHolds({ 'tables-gnn': 5, 'pt-gnn': 5 }, { 'tables-gnn': fewer, 'pt-gnn': trackOf(30) });

        pointAt(container.querySelector('.recharts-wrapper'), 200);

        expect(container.querySelector('.model-readout')).toHaveTextContent('tables-gnn (9 days)');
    });

    //
    // what the panel says of the day at `at`, counted from 0, of the thirty:
    // its models' names, and the note under them
    //
    const said = (props, at) => {
        const { container, unmount } = draw(props);

        pointAt(container.querySelector('.recharts-wrapper'), 56 + (at * 532) / 29);

        const foot = container.querySelector('.model-tip-foot');
        const read = {
            names: [...container.querySelectorAll('.model-tip-name')].map((name) => name.textContent).filter((name) => !name.includes('baseline')),
            foot: foot ? foot.textContent : null,
        };

        unmount();

        return read;
    };

    it('counts a hold\'s days from its first result, and says a day before it has no score, not that its result is on its way (#363)', () => {
        const late = heldTrackOf(30, { five: 12 });
        const onFive = {
            picks: [{ model: tablesGnn, slot: 0, hold: 5 }, { model: { ...tablesGnn, name: 'pt-gnn' }, slot: 1, hold: 1 }],
            records: { 'tables-gnn': late, 'pt-gnn': heldTrackOf(30) },
        };

        expect(said(onFive, 12).names).toEqual(expect.arrayContaining(['tables-gnn (1 day)', 'pt-gnn (13 days)']));
        expect(said(onFive, 13).names).toEqual(expect.arrayContaining(['tables-gnn (2 days)']));
        expect(said(onFive, 11)).toEqual({ names: ['pt-gnn (12 days)'], foot: 'tables-gnn: no score this day' });
        expect(said(onFive, 24).foot).toBeNull();
        expect(said(onFive, 25).foot).toBe('tables-gnn: its 5-day result is not in yet');
        expect(said(onFive, 29).foot).toBe('tables-gnn: its 5-day result is not in yet');
    });

    it('counts a score added later from its own first day, and says none of the days before it are on their way (#363)', () => {
        const late = heldTrackOf(30, { top: 6 });
        const onGain = {
            picks: [{ model: tablesGnn, slot: 0, hold: 1 }, { model: { ...tablesGnn, name: 'pt-gnn' }, slot: 1, hold: 1 }],
            records: { 'tables-gnn': late, 'pt-gnn': heldTrackOf(30) },
            score: 'top10_gain',
        };

        expect(said(onGain, 6).names).toEqual(expect.arrayContaining(['tables-gnn (1 day)', 'pt-gnn (7 days)']));
        expect(said(onGain, 5)).toEqual({ names: ['pt-gnn (6 days)'], foot: 'tables-gnn: no score this day' });
        expect(said(onGain, 29)).toEqual({ names: expect.arrayContaining(['tables-gnn', 'pt-gnn']), foot: null });
    });

    it('names no hold for the 1-day hold, as before format 5', () => {
        onHolds({ 'tables-gnn': 1, 'pt-gnn': 1 });

        expect(screen.getByRole('list', { name: 'Legend' })).not.toHaveTextContent('hold');
    });
});

describe('tables-gnn-prices compared on Loss, on its 1-day hold (#361)', () => {
    //
    // tables-gnn-prices beside tables-gnn, as their list hands them on Loss with
    // the 1-day hold, once it has `count` scored days
    //
    function besideGnn(count) {
        const { models, tasks } = pricesListingOf(count);
        const named = (name) => models.find((model) => model.name === name);

        return draw({
            picks: [{ model: named('tables-gnn-prices'), slot: 0, hold: 1 }, { model: named('tables-gnn'), slot: 1, hold: 1 }],
            records: pricesRecordsOf(count),
            task: tasks[0],
        });
    }

    const rowsOf = (container) => [...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent);

    it('draws it beside another Stock moves model, each with its own baseline, naming no hold', () => {
        const { container } = besideGnn(23);

        expect(screen.getByRole('heading', { name: 'Comparing tables-gnn-prices and tables-gnn' })).toBeInTheDocument();
        expect(container.querySelectorAll('.recharts-line-curve')).toHaveLength(4);
        expect(screen.getByRole('list', { name: 'Legend' })).not.toHaveTextContent('hold');
        expect(container.querySelector('.model-readout')).not.toHaveTextContent('not in yet');
        expect(rowsOf(container)).toEqual([
            'tables-gnn-prices1.647',
            'tables-gnn1.651',
            'tables-gnn-prices’s baseline1.650',
            'tables-gnn’s baseline1.650',
        ]);
    });

    it('counts its days so far while it has fewer than 20', () => {
        expect(rowsOf(besideGnn(3).container).slice(0, 2)).toEqual(expect.arrayContaining([expect.stringMatching(/^tables-gnn-prices \(3 days\)/)]));
    });

    it('says it had not started on a day before its first', () => {
        const { container } = besideGnn(23);

        pointAt(container.querySelector('.recharts-wrapper'), 120);

        expect(container.querySelector('.model-tip-foot')).toHaveTextContent('tables-gnn-prices: not started yet');
    });
});

describe('tables-minutes on each of its holds (#361)', () => {
    //
    // tables-minutes beside tables-gnn on the top 10's gain, the one way their
    // tasks meet, to tables-minutes' last day
    //
    function onMinutes(hold) {
        const { models: [minutes], tasks: [minutesTask] } = minutesListingOf();
        const { models: [tablesGnn], tasks: [stocks] } = pricesListingOf(0);

        return draw({
            picks: [{ model: minutes, slot: 0, hold: hold }, { model: tablesGnn, slot: 1, hold: 1 }],
            records: {
                'tables-minutes': minutesTrackOf(),
                'tables-gnn': pricesRecordsOf(0)['tables-gnn'].filter((row) => row.day <= '2026-12-07'),
            },
            score: 'top10_gain',
            task: minutesTask,
            tasks: [minutesTask, stocks],
            onScore: jest.fn(),
        });
    }

    it.each([
        ['5m', 'tables-minutes'],
        ['15m', 'tables-minutes, 15-minute hold'],
        ['30m', 'tables-minutes, 30-minute hold'],
    ])('draws it on %s, counting its days so far, and names the hold unless it is the 5-minute one', (hold, named) => {
        const { container } = onMinutes(hold);
        const legend = [...screen.getByRole('list', { name: 'Legend' }).querySelectorAll('li')].map((item) => item.textContent);
        const rows = [...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent);

        expect(legend[0]).toBe(named);
        expect(container.querySelector('.model-tip-title')).toHaveTextContent('Mon, Dec 7, 2026');
        expect(rows).toEqual([
            'tables-gnn0.12%',
            'tables-minutes (17 days)−0.21%',
            'tables-gnn’s baseline0.12%',
            'tables-minutes’s baseline−0.15%',
        ]);
    });
});

//
// format 16's two models of Refiner moves (#376), the MLP over Valero and five
// refiners and the GNN over Valero alone, and their summaries, as the list has
// them once they are in
//
const refinerListing = format16ListingOf();
const [mlp, gnn] = REFINER_MODELS.map((name) => refinerListing.models.find((model) => model.name === name));
const REFINER_SUMMARIES = { [mlp.name]: refinerSummaryOf(mlp.name), [gnn.name]: refinerSummaryOf(gnn.name) };

describe('a comparison of Refiner moves models, each scored over its own picks (#376)', () => {
    //
    // the MLP and the GNN as their list hands them, on up/down accuracy and the
    // 20-day hold, with `summaries` as the list has them
    //
    function refiners(summaries = REFINER_SUMMARIES) {
        return draw({
            picks: [{ model: mlp, slot: 0, hold: 20 }, { model: gnn, slot: 1, hold: 20 }],
            records: { [mlp.name]: refinerTrackOf(mlp.name), [gnn.name]: refinerTrackOf(gnn.name) },
            score: 'acc_up',
            task: refinerListing.tasks.find((task) => task.id === 'refiner-moves'),
            summaries: summaries,
        });
    }

    const subOf = (container) => container.querySelector('.model-card-sub').textContent;
    const WITHOUT = 'Refiner moves, scored on the same days. '
        + 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color. Higher is better.';

    it('says under its title whose score is over which picks, where the trades of other tasks are said', () => {
        const { container } = refiners();

        expect(subOf(container)).toBe(
            'Refiner moves, scored on the same days. '
            + 'Each score is over the model’s own picks: Valero and Five refiners for mlp-refinery-floods, and Valero alone for gnn-refinery-floods. '
            + 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color. Higher is better.'
        );
    });

    it('draws them as any two day models of one task, each beside its own baseline', () => {
        const { container } = refiners();
        const legend = [...screen.getByRole('list', { name: 'Legend' }).querySelectorAll('li')].map((item) => item.textContent);

        expect(legend).toEqual(['mlp-refinery-floods', 'gnn-refinery-floods', 'mlp-refinery-floods’s baseline', 'gnn-refinery-floods’s baseline']);
        expect([...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
            'gnn-refinery-floods75.0%',
            'mlp-refinery-floods67.5%',
            'gnn-refinery-floods’s baseline35.0%',
            'mlp-refinery-floods’s baseline65.0%',
        ]);
    });

    //
    // their records as a format 17 report hands them (#376), each night's loss
    // and Up/down AUC beside the same model's without the floods, made up for
    // these tests: the MLP's 0.684 and 0.570, the GNN's 0.688 and 0.550, each
    // beside 0.690 and 0.510
    //
    const scoredOf = (name, loss, auc) => refinerTrackOf(name).map((row) => ({
        ...row,
        average: { ...row.average, loss: loss, auc_up: auc },
        baseline_average: { ...row.baseline_average, loss: 0.69, auc_up: 0.51 },
    }));

    it.each([
        ['loss', 'Loss', 'Lower is better, so the smallest numbers are at the top.', ['mlp-refinery-floods0.684', 'gnn-refinery-floods0.688']],
        ['auc_up', 'Up/down AUC', 'Higher is better.', ['mlp-refinery-floods0.570', 'gnn-refinery-floods0.550']],
    ])('on %s, draws each one\'s score beside its own baseline, which it calls the same model trained without the floods', (score, label, note, models) => {
        const { container } = draw({
            picks: [{ model: mlp, slot: 0, hold: 20 }, { model: gnn, slot: 1, hold: 20 }],
            records: { [mlp.name]: scoredOf(mlp.name, 0.684, 0.57), [gnn.name]: scoredOf(gnn.name, 0.688, 0.55) },
            score: score,
            task: refinerListing.tasks.find((task) => task.id === 'refiner-moves'),
            summaries: REFINER_SUMMARIES,
        });

        expect(subOf(container)).toBe(
            'Refiner moves, scored on the same days. '
            + 'Each score is over the model’s own picks: Valero and Five refiners for mlp-refinery-floods, and Valero alone for gnn-refinery-floods. '
            + `Lines are averages of the last 20 days, and each model’s own baseline, the same model trained without the floods, is dashed in its color. ${note}`
        );
        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            `${label}, 20-day averages of mlp-refinery-floods and gnn-refinery-floods, each beside its own baseline, the same model trained without the floods. The numbers are in the table below.`
        );
        expect([...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
            ...models,
            `mlp-refinery-floods’s baseline${score === 'loss' ? '0.690' : '0.510'}`,
            `gnn-refinery-floods’s baseline${score === 'loss' ? '0.690' : '0.510'}`,
        ]);
        expect([...container.querySelectorAll('.recharts-line-curve')].filter((curve) => /\d/.test(curve.getAttribute('d') || ''))).toHaveLength(4);
    });

    it.each([
        ['while one is on its way', { [mlp.name]: REFINER_SUMMARIES[mlp.name] }],
        ['where one could not be had', { ...REFINER_SUMMARIES, [gnn.name]: null }],
        ['where one names no pick', { ...REFINER_SUMMARIES, [gnn.name]: { ...REFINER_SUMMARIES[gnn.name], picks: [] } }],
        ['where one has no picks at all', { ...REFINER_SUMMARIES, [gnn.name]: { ...REFINER_SUMMARIES[gnn.name], picks: undefined } }],
    ])('says nothing of picks %s', (_, summaries) => {
        expect(subOf(refiners(summaries).container)).toBe(WITHOUT);
    });

    it('says nothing of picks for models of any other task, whatever their summaries hold', () => {
        const picks = { picks: [{ id: 'VLO', name: 'Valero' }] };
        const { container } = draw({ summaries: { 'pt-gnn': picks, tables: picks } });

        expect(subOf(container)).toBe(
            'Next-day direction, scored on the same days. '
            + 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color. '
            + 'Lower is better, so the smallest numbers are at the top.'
        );
    });
});

//
// a second model of Chip equipment moves, made up for these tests (#393), with
// buy calls of its own on four of the first's nights alone, two of which made
// money on 3 days and on 5, and three on 20 (#395)
//
const SECOND_CHIP = 'second-chip-equipment';
const SECOND_CALLS = ['2027-01-20', '2027-01-21', '2027-03-17', '2027-03-24'];

//
// its track record, as the page gets it: the first's csv of a listing's `format`,
// with its buy calls moved to SECOND_CALLS, read by the real worker, run in this
// process as worker/model-report.test.js runs it, so its averages are the
// worker's own. A night with a buy call scores what its baseline made on each
// hold, with the shares and with the call options (#395), and a night without one
// has no scores
//
function secondChipTrack(format = 20) {
    const [columns, ...nights] = chipTrackCsv({ format: format }).split('\n').map((line) => line.split(','));
    const moved = nights.map((cells) => {
        const buys = SECOND_CALLS.includes(cells[columns.indexOf('day')]);

        return cells.map((cell, at) => {
            if (columns[at] === 'call') {
                return buys ? 'buy' : '';
            }

            if (/^(call|option)_(gain|wins)/.test(columns[at])) {
                return buys ? cells[columns.indexOf(`baseline_${columns[at]}`)] : '';
            }

            return cell;
        });
    });
    const posted = [];
    const realPostMessage = self.postMessage;

    self.postMessage = (answer) => posted.push(answer);

    try {
        modelReport();
        self.onmessage({
            data: {
                kind: 'track-record',
                report: [columns, ...moved].map((cells) => cells.join(',')).join('\n'),
                name: SECOND_CHIP,
                average_days: 20,
            },
        });
    } finally {
        self.postMessage = realPostMessage;
        self.onmessage = null;
    }

    return posted[0].rows;
}

describe('a comparison of Chip equipment moves models, over every scored night (#393)', () => {
    const FIRST_TRACK = chipTrackOf();
    const SECOND_TRACK = secondChipTrack();

    //
    // both their track records, by the format of the listing they come with: 21's
    // have the 20-day hold too (#395)
    //
    const TRACKS = {
        20: [FIRST_TRACK, SECOND_TRACK],
        21: [chipTrackOf({ format: 21 }), secondChipTrack(21)],
    };

    //
    // what the panel says of a night neither has a result for on `hold` yet
    //
    const notIn = (hold) => `${CHIP_MODEL}: its ${hold}-day result is not in yet · ${SECOND_CHIP}: its ${hold}-day result is not in yet`;

    //
    // the two as their list hands them, on Gain per buy call and the 3-day hold,
    // over 87 nights, Mon Dec 28, 2026 to Mon May 3, 2027, from a format 20
    // listing, or on 20 days from the first that has it, format 21's (#395)
    //
    function chips({ hold = 3, format = hold === 20 ? 21 : 20, first = TRACKS[format][0], second = TRACKS[format][1], ...props } = {}) {
        return draw({
            picks: [CHIP_MODEL, SECOND_CHIP].map((name, slot) => ({ model: chipModelOf({ name: name, format: format }), slot: slot, hold: hold })),
            records: { [CHIP_MODEL]: first, [SECOND_CHIP]: second },
            score: 'call_gain',
            task: CHIP_TASK,
            ...props,
        });
    }

    //
    // what the panel says of a night pointed at: its title, its rows and the note
    // under them, null for none
    //
    function panelOn(night, props = {}) {
        const { container, unmount } = chips(props);
        const nights = (props.first || FIRST_TRACK).map((row) => row.day);

        pointAt(container.querySelector('.recharts-wrapper'), 56 + (nights.indexOf(night) * 532) / (nights.length - 1));

        const foot = container.querySelector('.model-tip-foot');
        const read = {
            title: container.querySelector('.model-tip-title').textContent,
            rows: [...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent),
            foot: foot ? foot.textContent : null,
        };

        unmount();

        return read;
    }

    //
    // the panel's rows for the two, the first's figure and the second's and their
    // baselines', which are one figure, as both have the same nights
    //
    const rowsOf = (first, second, baseline) => [
        `${CHIP_MODEL}${first}`,
        `${SECOND_CHIP}${second}`,
        `${CHIP_MODEL}’s baseline${baseline}`,
        `${SECOND_CHIP}’s baseline${baseline}`,
    ];

    //
    // how many nights each line on the chart has a point on, the first's baseline
    // and the second's, and then the first and the second
    //
    const pointsOf = (container) => [...container.querySelectorAll('.recharts-line-curve')]
        .map((line) => ((line.getAttribute('d') || '').match(/[ML]/g) || []).length);

    //
    // the table's cells on each of its newest `count` rows, once it is opened
    //
    async function newestRows(count) {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        return within(screen.getByRole('table')).getAllByRole('row').slice(1, count + 1)
            .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent));
    }

    it.each([
        ['call_gain', 3, '', '2027-05-03', 'Mon, May 3, 2027', ['+0.98%', '+0.31%', '+0.50%']],
        ['call_wins', 3, '', '2027-05-03', 'Mon, May 3, 2027', ['66.7%', '50.0%', '62.1%']],
        ['call_gain', 5, ', 5-day hold', '2027-04-29', 'Thu, Apr 29, 2027', ['+1.35%', '+0.46%', '+0.73%']],
        ['call_wins', 5, ', 5-day hold', '2027-04-29', 'Thu, Apr 29, 2027', ['61.1%', '50.0%', '56.5%']],
        ['call_gain', 20, ', 20-day hold', '2027-04-08', 'Thu, Apr 8, 2027', ['+3.31%', '+0.80%', '+1.42%']],
        ['call_wins', 20, ', 20-day hold', '2027-04-08', 'Thu, Apr 8, 2027', ['78.6%', '75.0%', '67.1%']],
    ])('draws each on %s over the %i-day hold, the better first, beside its own baseline', (score, hold, named, night, title, figures) => {
        const { container, unmount } = chips({ score: score, hold: hold });
        const legend = [...screen.getByRole('list', { name: 'Legend' }).querySelectorAll('li')].map((item) => item.textContent);

        expect(legend).toEqual([`${CHIP_MODEL}${named}`, `${SECOND_CHIP}${named}`, `${CHIP_MODEL}’s baseline`, `${SECOND_CHIP}’s baseline`]);
        expect(pointsOf(container)).toHaveLength(4);

        unmount();

        expect(panelOn(night, { score: score, hold: hold })).toEqual({ title: title, rows: rowsOf(...figures), foot: null });
    });

    it.each([['call_gain', 3], ['call_wins', 3], ['call_gain', 5], ['call_wins', 5], ['call_gain', 20], ['call_wins', 20]])(
        'says under its title that each line averages every scored night, beside buying every night, on %s over the %i-day hold',
        (score, hold) => {
            const { container } = chips({ score: score, hold: hold });

            expect(container.querySelector('.model-card-sub').textContent).toBe(
                'Chip equipment moves, scored on the same days. '
                + 'Lines are averages of every scored night so far, and each model’s own baseline, buying every night, is dashed in its color. '
                + 'Higher is better.'
            );
        }
    );

    it.each([
        ['call_gain', 'Gain per buy call'],
        ['call_wins', 'Buy calls that made money'],
    ])('says so too in the chart\'s description and its table\'s name, on %s', async (score, label) => {
        const { container } = chips({ score: score });

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            `${label}, averages of every scored night so far for formula-chip-equipment and second-chip-equipment, `
            + 'each beside its own baseline, buying every night. The numbers are in the table below.'
        );
        expect(screen.getByRole('table', { name: `${label}, averages of every scored night so far` })).toBeInTheDocument();
    });

    it('gives no count of days after a name, however few of its nights have a buy call', () => {
        //
        // the night of the second's first buy call, which is all its average has
        //
        expect(panelOn('2027-01-20').rows).toEqual([
            `${SECOND_CHIP}+3.97%`,
            `${CHIP_MODEL}–`,
            `${SECOND_CHIP}’s baseline+0.95%`,
            `${CHIP_MODEL}’s baseline+0.95%`,
        ]);
        expect(panelOn('2027-05-03').rows).toEqual(rowsOf('+0.98%', '+0.31%', '+0.50%'));
    });

    it('keeps a night with no buy call on every line, each average so far carried over it', async () => {
        //
        // neither says to buy on Thu Apr 29, nor on either night after it
        //
        expect([FIRST_TRACK, SECOND_TRACK].map((rows) => rows.find((row) => row.day === '2027-04-29').call)).toEqual([null, null]);
        expect(panelOn('2027-04-29')).toEqual({ title: 'Thu, Apr 29, 2027', rows: rowsOf('+0.98%', '+0.31%', '+0.55%'), foot: null });

        //
        // the baselines have a point on every one of the 87 nights, and each model
        // on every night from its first buy call, Wed Jan 27 or Wed Jan 20
        //
        expect(pointsOf(chips().container)).toEqual([87, 87, 67, 72]);
        expect((await newestRows(3)).map((cells) => cells.slice(0, 3))).toEqual([
            ['May 3', '+0.98%', '+0.31%'],
            ['Apr 30', '+0.98%', '+0.31%'],
            ['Apr 29', '+0.98%', '+0.31%'],
        ]);
    });

    it('says the newest two nights\' 5-day results are not in yet, and leaves both off the lines and blank in the table', async () => {
        expect(panelOn('2027-05-03', { hold: 5 })).toEqual({ title: 'Mon, May 3, 2027', rows: [], foot: notIn(5) });
        expect(panelOn('2027-04-30', { hold: 5 })).toEqual({ title: 'Fri, Apr 30, 2027', rows: [], foot: notIn(5) });

        expect(pointsOf(chips({ hold: 5 }).container)).toEqual([85, 85, 65, 70]);
        expect(await newestRows(3)).toEqual([
            ['May 3', '', '', '', ''],
            ['Apr 30', '', '', '', ''],
            ['Apr 29', '+1.35%', '+0.46%', '+0.73%', '+0.73%'],
        ]);
    });

    it('says the newest 17 nights\' 20-day results are not in yet, from format 21, and leaves them off the lines and blank in the table (#395)', async () => {
        expect(panelOn('2027-05-03', { hold: 20 })).toEqual({ title: 'Mon, May 3, 2027', rows: [], foot: notIn(20) });
        expect(panelOn('2027-04-09', { hold: 20 })).toEqual({ title: 'Fri, Apr 9, 2027', rows: [], foot: notIn(20) });

        expect(pointsOf(chips({ hold: 20 }).container)).toEqual([70, 70, 50, 55]);

        const rows = await newestRows(18);

        expect([rows[0][0], rows[16][0]]).toEqual(['May 3', 'Apr 9']);
        rows.slice(0, 17).forEach((cells) => expect(cells.slice(1)).toEqual(['', '', '', '']));
        expect(rows[17]).toEqual(['Apr 8', '+3.31%', '+0.80%', '+1.42%', '+1.42%']);
    });

    it.each([3, 5])('draws them on %i days from format 21\'s records as from format 20\'s, which have no 20-day hold (#395)', (hold) => {
        const drawn = (format) => {
            const { container, unmount } = chips({ hold: hold, format: format });
            const markup = container.innerHTML.replace(/recharts\d+-clip/g, 'recharts-clip');

            unmount();

            return markup;
        };

        expect(drawn(21)).toBe(drawn(20));
    });

    it('says so of every night while none has a 5-day result', () => {
        const two = chipTrackOf({ nights: 2 });

        expect(panelOn('2026-12-28', { hold: 5, first: two, second: two })).toEqual({ title: 'Mon, Dec 28, 2026', rows: [], foot: notIn(5) });
        expect(panelOn('2026-12-28', { first: two, second: two }).foot).toBeNull();
    });

    it('gives a model before its first buy call no figure, after one that has made some, and its baseline\'s all the same', () => {
        expect(panelOn('2027-01-22')).toEqual({
            title: 'Fri, Jan 22, 2027',
            rows: [`${SECOND_CHIP}+1.66%`, `${CHIP_MODEL}–`, `${SECOND_CHIP}’s baseline+1.00%`, `${CHIP_MODEL}’s baseline+1.00%`],
            foot: null,
        });
    });

    it.each([
        [3, '2027-01-13', 'Wed, Jan 13, 2027', '+0.44%', 12],
        [5, '2027-01-11', 'Mon, Jan 11, 2027', '+1.21%', 10],
    ])('draws the baselines alone while neither has had a buy call, on the %i-day hold', (hold, night, title, baseline, scored) => {
        const twelve = chipTrackOf({ nights: 12 });
        const props = { hold: hold, first: twelve, second: twelve };

        expect(panelOn(night, props)).toEqual({ title: title, rows: rowsOf('–', '–', baseline), foot: null });
        expect(pointsOf(chips(props).container)).toEqual([scored, scored, 0, 0]);
    });

    it('says a night one of them has no row for has no score, and draws the other', () => {
        const skipped = SECOND_TRACK.filter((row) => row.day !== '2027-04-29');

        expect(panelOn('2027-04-29', { second: skipped })).toEqual({
            title: 'Thu, Apr 29, 2027',
            rows: [`${CHIP_MODEL}+0.98%`, `${CHIP_MODEL}’s baseline+0.55%`],
            foot: `${SECOND_CHIP}: no score this day`,
        });
    });

    it('compares three as it does two', () => {
        const third = 'third-chip-equipment';
        const { container } = chips({
            picks: [CHIP_MODEL, SECOND_CHIP, third].map((name, slot) => ({ model: chipModelOf({ name: name }), slot: slot, hold: 3 })),
            records: { [CHIP_MODEL]: FIRST_TRACK, [SECOND_CHIP]: SECOND_TRACK, [third]: SECOND_TRACK },
        });

        expect(screen.getByRole('heading', { name: 'Comparing formula-chip-equipment, second-chip-equipment and third-chip-equipment' })).toBeInTheDocument();
        expect(container.querySelector('.model-chart').getAttribute('aria-label'))
            .toMatch(/^Gain per buy call, averages of every scored night so far for formula-chip-equipment, second-chip-equipment and third-chip-equipment, /);
        expect(pointsOf(container)).toEqual([87, 87, 87, 67, 72, 72]);
    });
});

describe('a comparison of VIX moves models, over the nights when every one of them made a call (#398)', () => {
    //
    // the two that make a call every night, and the hold's own names in the reports
    //
    const TRAINED = [TREES_VIX, MLP_VIX];

    //
    // the models named, as their list hands them, on the 5-day hold unless a case says
    // otherwise, with `nights` of their nights scored: their track records and their
    // summaries, any of them as `records` and `summaries` have it
    //
    function vix({ names = VIX_MODELS, nights = 81, hold = 5, records = {}, summaries = {}, ...props } = {}) {
        const each = (read) => Object.fromEntries(names.map((name) => [name, read({ name: name, nights: nights })]));

        return draw({
            picks: names.map((name, slot) => ({ model: vixModelOf({ name: name, nights: nights }), slot: slot, hold: hold })),
            records: { ...each(vixTrackOf), ...records },
            summaries: { ...each(vixSummaryOf), ...summaries },
            score: 'acc_up',
            task: VIX_TASK,
            ...props,
        });
    }

    //
    // the same nights and shares counted here, from each model's csv, newest first, as
    // the table prints them: the nights every one of `names` has a right or a wrong
    // call on, and how many of those so far each one called right, and the baseline
    //
    function counted(names, hold, nights = 81) {
        const byDay = names.map((name) => {
            const [columns, ...rows] = vixTrackCsv({ name: name, nights: nights }).split('\n').map((line) => line.split(','));
            const cell = (cells, column) => cells[columns.indexOf(`${column}_${hold}d`)];

            return Object.fromEntries(rows
                .filter((cells) => cell(cells, 'acc_up') !== '')
                .map((cells) => [cells[columns.indexOf('day')], { right: Number(cell(cells, 'acc_up')), baseline: Number(cell(cells, 'baseline_acc_up')) }]));
        });
        const days = Object.keys(byDay[0]).filter((day) => byDay.every((nightsOf) => nightsOf[day])).sort();
        const share = (values) => `${((100 * values.reduce((sum, value) => sum + value, 0)) / values.length).toFixed(1)}%`;

        return days.map((day, at) => {
            const so = days.slice(0, at + 1);

            return [shortDay(day), ...byDay.map((nightsOf) => share(so.map((each) => nightsOf[each].right))), share(so.map((each) => byDay[0][each].baseline))];
        }).reverse();
    }

    const legend = () => within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem').map((item) => item.textContent);
    const curves = (container) => [...container.querySelectorAll('.recharts-line-curve')];
    const panelIn = (container) => {
        const tip = container.querySelector('.model-tip');

        return tip && {
            title: tip.querySelector('.model-tip-title').textContent,
            rows: [...tip.querySelectorAll('.model-tip-row')].map((row) => row.textContent),
            foot: tip.querySelector('.model-tip-foot').textContent,
        };
    };

    //
    // the numbers' table, opened: its names, then a row a night
    //
    async function numbers() {
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const table = screen.getByRole('table', { name: /^Up\/down accuracy, / });

        return [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent));
    }

    //
    // the table of past years, a row at a time, or null where there is none
    //
    const past = () => {
        const table = screen.queryByRole('table', { name: 'On past years' });

        return table && [...table.rows].map((row) => [...row.cells].map((cell) => cell.textContent));
    };
    const PAST_SHARED = [
        ['', '5 days, 899 nights', '20 days, 898 nights'],
        [TREES_VIX, '67.4%', '67.0%'],
        [MLP_VIX, '68.2%', '68.0%'],
        [FORMULA_VIX, '68.6%', '73.8%'],
        ['Baseline', '63.5%', '63.0%'],
    ];
    const PAST_EVERY = [
        ['', '5 days, 7,776 nights', '20 days, 7,761 nights'],
        [TREES_VIX, '60.4%', '61.2%'],
        [MLP_VIX, '59.8%', '60.5%'],
        ['Baseline', '58.2%', '57.9%'],
    ];

    describe.each([
        ['all three over 5 days', VIX_MODELS, 5, 9, 'all three', PAST_SHARED],
        ['all three over 20 days', VIX_MODELS, 20, 7, 'all three', PAST_SHARED],
        ['the two that call every night over 5 days', TRAINED, 5, 81, 'both', PAST_EVERY],
        ['the two that call every night over 20 days', TRAINED, 20, 67, 'both', PAST_EVERY],
        ['formula-vix and one other over 5 days', [MLP_VIX, FORMULA_VIX], 5, 9, 'both', PAST_SHARED.filter(([name]) => name !== TREES_VIX)],
    ])('%s', (_, names, hold, count, every, years) => {
        it('says which nights it is on, and how many', () => {
            const { container } = vix({ names: names, hold: hold });

            expect(container.querySelector('.model-card-sub').textContent).toBe(
                `VIX moves, on the ${count} nights when ${every} made a call. Lines are averages of every such night so far.`
            );
        });

        it('draws a line for each model in its color, and one baseline, dashed, and names each once', () => {
            const { container } = vix({ names: names, hold: hold });
            const [baseline, ...models] = curves(container);

            expect(legend()).toEqual([...names.map((name) => `${name}, ${hold}-day hold`), 'Baseline', 'Higher is better.']);
            expect(models.map((line) => line.getAttribute('stroke'))).toEqual(names.map((name, slot) => COMPARE_COLORS[slot]));
            expect(baseline).toHaveAttribute('stroke', chartColors('light').baseline);
            expect(curves(container).filter((line) => line.getAttribute('stroke-dasharray')).length).toBe(1);
            expect(baseline).toHaveAttribute('stroke-dasharray');
            curves(container).forEach((line) => expect(line.getAttribute('d').match(/[ML]/g)).toHaveLength(count));
            expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
        });

        it('counts each model\'s share right on those nights so far, as their csvs have them, and the baseline\'s on the same', async () => {
            vix({ names: names, hold: hold });

            const [columns, ...rows] = await numbers();
            const expected = counted(names, hold);

            expect(expected).toHaveLength(count);
            expect(columns).toEqual(['Day', ...names, 'Baseline']);
            expect(rows).toEqual(expected);
        });

        it('has how each did on past years under it', () => {
            vix({ names: names, hold: hold });

            expect(past()).toEqual(years);
            expect(screen.getByText('A test on past years, 1996 to 2026, not their own calls.')).toBeInTheDocument();
        });
    });

    it('names the three compared, and says what its chart and its table hold', async () => {
        const { container } = vix();

        expect(screen.getByRole('heading', { name: 'Comparing trees-vix, mlp-vix and formula-vix' })).toBeInTheDocument();
        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            'Up/down accuracy of trees-vix, mlp-vix and formula-vix, averages of every night so far when all three made a call, beside baseline. The numbers are in the table below.'
        );

        await numbers();

        expect(screen.getByRole('table', { name: 'Up/down accuracy, averages of every night so far when all three made a call' })).toBeInTheDocument();
    });

    it.each([
        ['three over 5 days', {}, { title: 'Fri, Apr 30, 2027', rows: ['trees-vix77.8%', 'formula-vix66.7%', 'mlp-vix44.4%', 'Baseline55.6%'], foot: '9 nights so far' }],
        ['three over 20 days', { hold: 20 }, { title: 'Thu, Apr 1, 2027', rows: ['mlp-vix85.7%', 'formula-vix71.4%', 'trees-vix42.9%', 'Baseline57.1%'], foot: '7 nights so far' }],
        ['two over 5 days', { names: TRAINED }, { title: 'Fri, Apr 30, 2027', rows: ['trees-vix60.5%', 'mlp-vix59.3%', 'Baseline58.0%'], foot: '81 nights so far' }],
    ])('says under the chart where each stands on the newest of those nights, the best first and then baseline: %s', (_, props, said) => {
        expect(panelIn(vix(props).container)).toEqual(said);
    });

    it('says the same of the night pointed at', () => {
        const { container } = vix();
        const wrapper = container.querySelector('.recharts-wrapper');

        pointAt(wrapper, 56);

        expect(panelIn(container)).toEqual({ title: 'Wed, Jan 27, 2027', rows: ['trees-vix100.0%', 'mlp-vix100.0%', 'formula-vix100.0%', 'Baseline100.0%'], foot: '1 night so far' });
    });

    it('shows a night\'s numbers on a phone once it is tapped, and puts them away on a second tap', () => {
        phoneScreen();

        try {
            const { container } = vix();
            const wrapper = container.querySelector('.recharts-wrapper');

            expect(panelIn(container)).toBeNull();

            tapAt(wrapper, 588);
            expect(panelIn(container).title).toBe('Fri, Apr 30, 2027');

            tapAt(wrapper, 588);
            expect(panelIn(container)).toBeNull();
        } finally {
            wideScreen();
        }
    });

    it('leaves out the night the VIX closed exactly where it was, on which no call was right or wrong', async () => {
        vix({ names: TRAINED });

        const rows = await numbers();

        expect(vixTrackOf({ name: TREES_VIX }).find((row) => row.day === '2027-04-29').call_5d).toBe('up');
        expect(rows.map(([day]) => day)).toEqual(expect.arrayContaining(['Apr 30', 'Apr 28']));
        expect(rows.map(([day]) => day)).not.toContain('Apr 29');
    });

    it.each([
        ['all three', 12, VIX_MODELS],
        ['both', 12, [TREES_VIX, FORMULA_VIX]],
        ['both', 0, TRAINED],
    ])('says there is no scored night yet when %s made a call, with %i nights scored, in place of the chart, and keeps the past years', (every, nights, names) => {
        const { container } = vix({ names: names, nights: nights });

        expect(screen.getByText(`No scored night yet when ${every} made a call.`)).toHaveClass('model-status');
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(screen.queryByRole('list', { name: 'Legend' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Show the numbers' })).toBeNull();
        expect(panelIn(container)).toBeNull();
        expect(past().slice(1, -1).map(([name]) => name)).toEqual(names);
    });

    it('keeps the holds apart: with a call scored over 5 days and none over 20, only 20 days says so', () => {
        const five = vix({ nights: 17 });

        expect(five.container.querySelector('.model-chart')).not.toBeNull();
        five.unmount();

        const twenty = vix({ nights: 17, hold: 20 });

        expect(twenty.container.querySelector('.model-chart')).toBeNull();
        expect(screen.getByText('No scored night yet when all three made a call.')).toBeInTheDocument();
    });

    it.each([[17, 5], [32, 20]])('draws a dot for each and for baseline while there is one such night, with %i nights scored, on the %i-day hold', (nights, hold) => {
        const { container } = vix({ nights: nights, hold: hold });
        const dots = [...container.querySelectorAll('.recharts-line-dot')];

        expect(container.querySelector('.model-card-sub').textContent).toMatch(/^VIX moves, on the 1 night when all three made a call\./);
        expect(dots.map((dot) => dot.getAttribute('fill'))).toEqual([chartColors('light').baseline, ...COMPARE_COLORS.slice(0, 3)]);
        expect(panelIn(container)).toEqual(expect.objectContaining({ title: 'Wed, Jan 27, 2027', foot: '1 night so far' }));
    });

    it('says the track records are on their way until every one is in, and nothing of a night, over the past years', () => {
        const { container } = vix({ records: { [MLP_VIX]: undefined } });

        expect(screen.getByText('Loading the track records…')).toBeInTheDocument();
        expect(screen.queryByText(/^No scored night yet/)).toBeNull();
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(past()).toEqual(PAST_SHARED);
    });

    it.each([
        [[MLP_VIX], 'mlp-vix'],
        [[TREES_VIX, FORMULA_VIX], 'trees-vix and formula-vix'],
    ])('says which track record could not be loaded, %j, and draws none without it', (gone, named) => {
        const { container } = vix({ records: Object.fromEntries(gone.map((name) => [name, null])) });

        expect(screen.getByText(`The track record of ${named} could not be loaded.`)).toBeInTheDocument();
        expect(screen.queryByText(/^No scored night yet/)).toBeNull();
        expect(container.querySelector('.model-chart')).toBeNull();
        expect(past()).toEqual(PAST_SHARED);
    });

    it('is on the 5-day hold where its list hands it none', () => {
        vix({ hold: null });

        expect(legend()).toEqual(['trees-vix, 5-day hold', 'mlp-vix, 5-day hold', 'formula-vix, 5-day hold', 'Baseline', 'Higher is better.']);
    });

    it('is cleared by its button', async () => {
        const { onClear } = vix();

        await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

        expect(onClear).toHaveBeenCalledTimes(1);
    });

    describe('shareAxis, the axis of its shares', () => {
        it.each([
            ['every 10% round values that are close', [0.5556, 0.7778], [0.5, 0.6, 0.7, 0.8]],
            ['every 20% round values further apart than half', [0.4286, 1], [0.4, 0.6, 0.8, 1]],
            ['the whole of it for a 0% and a 100%', [0, 0.5, 1], [0, 0.2, 0.4, 0.6, 0.8, 1]],
            ['a step each way round one value', [0.6, 0.6], [0.5, 0.6, 0.7]],
            ['no higher than 100%', [1], [0.9, 1]],
            ['no lower than 0%', [0], [0, 0.1]],
        ])('has %s', (_, values, ticks) => {
            expect(shareAxis(values)).toEqual({ domain: [ticks[0], ticks[ticks.length - 1]], ticks: ticks });
        });

        it('names them on the chart in percent', () => {
            const { container } = vix();

            expect([...container.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick')].map((tick) => tick.textContent))
                .toEqual(['40%', '60%', '80%', '100%']);
        });
    });

    describe('On past years, its table', () => {
        //
        // the table alone, of the models named, each one's summary as `summaries` has it
        //
        function table(names, summaries) {
            return render(<PastNights picks={names.map((name) => ({ model: vixModelOf({ name: name }) }))} summaries={summaries} />);
        }

        const summariesOf = (names) => Object.fromEntries(names.map((name) => [name, vixSummaryOf({ name: name })]));
        const bars = () => [...screen.getByRole('table', { name: 'On past years' }).rows]
            .map((row) => row.querySelectorAll('.graph-pending-bar').length);

        it('is there from the first day, before any result is in', () => {
            table(VIX_MODELS, Object.fromEntries(VIX_MODELS.map((name) => [name, vixSummaryOf({ name: name, nights: 0 })])));

            expect(past()).toEqual(PAST_SHARED);
        });

        it('has bars for a model whose summary is on its way, the nights and the baseline from the others', () => {
            const { [TREES_VIX]: late, ...rest } = summariesOf(VIX_MODELS);

            expect(late).toBeDefined();
            table(VIX_MODELS, rest);

            expect(past()).toEqual([PAST_SHARED[0], [TREES_VIX, '', ''], ...PAST_SHARED.slice(2)]);
            expect(bars()).toEqual([0, 2, 0, 0, 0]);
        });

        it('has bars for every number while every summary is on its way, and names no nights and no years', () => {
            table(VIX_MODELS, {});

            expect(past()).toEqual([['', '5 days', '20 days'], [TREES_VIX, '', ''], [MLP_VIX, '', ''], [FORMULA_VIX, '', ''], ['Baseline', '', '']]);
            expect(bars()).toEqual([0, 2, 2, 2, 2]);
            expect(screen.getByText('A test on past years, not their own calls.')).toBeInTheDocument();
        });

        it('has dashes for a model whose summary could not be had, or has no test', () => {
            [null, { ...vixSummaryOf({ name: TREES_VIX }), check: null }].forEach((summary) => {
                const { unmount } = table(VIX_MODELS, { ...summariesOf(VIX_MODELS), [TREES_VIX]: summary });

                expect(past()).toEqual([PAST_SHARED[0], [TREES_VIX, '–', '–'], ...PAST_SHARED.slice(2)]);
                expect(bars()).toEqual([0, 0, 0, 0, 0]);

                unmount();
            });
        });

        it('has dashes for a model whose test says nothing of the nights formula-vix made a call on, or of a hold', () => {
            const summary = vixSummaryOf({ name: MLP_VIX });
            const { holds } = summary.check;
            const without = { ...summary, check: { ...summary.check, holds: { '5d': { ...holds['5d'], shared: null }, '20d': null } } };

            table(VIX_MODELS, { ...summariesOf(VIX_MODELS), [MLP_VIX]: without });

            expect(past()).toEqual([PAST_SHARED[0], PAST_SHARED[1], [MLP_VIX, '–', '–'], ...PAST_SHARED.slice(3)]);
        });

        it('is not there where none of them has a test', () => {
            const { container } = table(TRAINED, { [TREES_VIX]: null, [MLP_VIX]: { ...vixSummaryOf({ name: MLP_VIX }), check: null } });

            expect(container).toBeEmptyDOMElement();
        });
    });
});

describe('the comparisons of other tasks beside it, which average their newest days as before (#393)', () => {
    const PAIRS = ['tables-pairs', 'tables-pairs-trained'];
    const OF_20 = 'Lines are averages of the last 20 days, and each model’s own know-nothing baseline is dashed in its color.';
    const LOSS_NOTE = 'Lower is better, so the smallest numbers are at the top.';

    it.each([
        [
            'stock models',
            {},
            'pt-gnn and tables',
            ['Loss', `Next-day direction, scored on the same days. ${OF_20} ${LOSS_NOTE}`],
            ['pt-gnn (3 days)1.610', 'tables (3 days)1.610', 'pt-gnn’s baseline1.660', 'tables’s baseline1.660'],
        ],
        [
            'refiner models',
            {
                picks: [{ model: mlp, slot: 0, hold: 20 }, { model: gnn, slot: 1, hold: 20 }],
                records: { [mlp.name]: refinerTrackOf(mlp.name), [gnn.name]: refinerTrackOf(gnn.name) },
                score: 'acc_up',
                task: refinerListing.tasks.find((task) => task.id === 'refiner-moves'),
            },
            'mlp-refinery-floods and gnn-refinery-floods',
            ['Up/down accuracy', `Refiner moves, scored on the same days. ${OF_20} Higher is better.`],
            [
                'gnn-refinery-floods75.0%',
                'mlp-refinery-floods67.5%',
                'gnn-refinery-floods’s baseline35.0%',
                'mlp-refinery-floods’s baseline65.0%',
            ],
        ],
        [
            'option pairs models',
            {
                picks: PAIRS.map((name, slot) => ({ model: pairsModelOf(name, 'both'), slot: slot, hold: 20 })),
                records: Object.fromEntries(PAIRS.map((name) => [name, pairsTrackOf(name)])),
                task: PAIRS_TASK,
            },
            'tables-pairs and tables-pairs-trained',
            ['Loss', `Option pairs, scored on the same days. ${OF_20} ${LOSS_NOTE}`],
            ['tables-pairs-trained0.684', 'tables-pairs0.685', 'tables-pairs-trained’s baseline0.693', 'tables-pairs’s baseline0.693'],
        ],
    ])('says of two %s what it did', async (_, props, names, [label, sub], rows) => {
        const { container } = draw(props);

        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        expect(container.querySelector('.model-card-sub').textContent).toBe(sub);
        expect(container.querySelector('.model-chart')).toHaveAttribute(
            'aria-label',
            `${label}, 20-day averages of ${names}, each beside its own know-nothing baseline. The numbers are in the table below.`
        );
        expect(screen.getByRole('table', { name: `${label}, 20-day averages` })).toBeInTheDocument();
        expect([...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual(rows);
        expect(container.querySelector('.model-tip-foot')).toBeNull();
    });

    it('still counts an option pairs model\'s nights on the 30-day hold, and says its newest are not in yet', () => {
        const { container } = draw({
            picks: PAIRS.map((name, slot) => ({ model: pairsModelOf(name, 'both'), slot: slot, hold: 30 })),
            records: Object.fromEntries(PAIRS.map((name) => [name, pairsTrackOf(name)])),
            task: PAIRS_TASK,
        });

        expect(container.querySelector('.model-tip-title')).toHaveTextContent('Tue, Jan 19, 2027');
        expect(container.querySelector('.model-tip-foot')).toHaveTextContent(
            /^tables-pairs: its 30-day result is not in yet · tables-pairs-trained: its 30-day result is not in yet$/
        );

        pointAt(container.querySelector('.recharts-wrapper'), 56 + (13 * 532) / 23);

        expect(container.querySelector('.model-tip-title')).toHaveTextContent('Mon, Jan 4, 2027');
        expect([...container.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
            'tables-pairs-trained (14 days)0.683',
            'tables-pairs (14 days)0.684',
            'tables-pairs-trained’s baseline0.693',
            'tables-pairs’s baseline0.693',
        ]);
        expect(container.querySelector('.model-tip-foot')).toBeNull();
    });
});

describe('picksNote, whose score is over which picks (#376)', () => {
    it('names each model\'s picks, in their order, in the order the models are compared', () => {
        expect(picksNote([gnn, mlp], REFINER_SUMMARIES)).toBe(
            'Each score is over the model’s own picks: Valero alone for gnn-refinery-floods, and Valero and Five refiners for mlp-refinery-floods.'
        );
    });

    it('names one model\'s alone, and nothing of no models', () => {
        expect(picksNote([mlp], REFINER_SUMMARIES)).toBe('Each score is over the model’s own picks: Valero and Five refiners for mlp-refinery-floods.');
        expect(picksNote([], REFINER_SUMMARIES)).toBe('');
    });
});
