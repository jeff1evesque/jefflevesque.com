/**
 * model-row.test.jsx: one model in /model's list (#243), and its trend line, as
 * #300 lays a row out. From #365, an option-pairs model's row, and every other
 * model's as it was with a format 13 listing. From #370, a model's category's
 * badge, and a weather model's row, of weeks, from the listing and its summary:
 * beside the baseline, and NOAA's outlook once its summary has NOAA's loss, from
 * format 15, in fewer or more misses, from the model's loss over NOAA's weeks.
 * From #376, a Refiner moves model's row, from format 16: its up/down accuracy
 * beside always calling up, a link to its calls, its bell, its summary's trend
 * line, and before its first result, when that comes in -- and on Loss and
 * Up/down AUC, beside the same model without the floods, a dash until format 17
 * gives them. From #393, a Chip equipment moves model's row, from format 20, on
 * its 3 and 5-day holds: its buy calls beside buying the four every night, how
 * many there have been, a link to tonight's, its summary's trend line since it
 * started, and before a hold's first result, and its first with a buy call, what
 * stands in their place. From #395, the same on its 20-day hold, from format 21,
 * with nothing of the call options that hold is scored with too. From #398, a VIX
 * moves model's row, from format 22, on its 5 and 20-day holds: the share of its
 * calls that were right beside the baseline's on the same nights, over how many
 * nights, or how many calls for the one that makes them only on some, a link to
 * tonight's, its summary's trend line since it started, how its live version came to
 * be, and what stands in their place before a hold's first result and before a call
 * has one.
 *
 * Note: the trend line is as wide as the room its row gives it, measured in the
 *       browser; under jsdom nothing measures, so it is drawn at its 132px, and
 *       recharts draws it for real without a size given to it.
 */

//
// whether the page is on a phone, as react-device-detect reads it from the user
// agent: a computer's unless a case says otherwise (#296)
//
let mockMobile = false;

jest.mock('react-device-detect', () => ({
    ...jest.requireActual('react-device-detect'),
    get isMobile() {
        return mockMobile;
    },
}));

import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ModelRow, { PartCells, TrendLine, monthSpan, refinerOn, trendSpan, weeklySpan } from '../../../import/layout/model/model-row.jsx';
import { ThemeModeContext } from '../../../import/general/theme-mode.jsx';
import { COMPARE_COLORS, SCORES, chartColors, formatScore, noteOf, recentDays, shortDay } from '../../../import/layout/model/scores.js';
import { HOME_LOSS_NOTE, TREND_MONTHS, compareBlocked } from '../../../import/layout/model/scores.js';
import { PAIR_SCORES, hasScore, inMonths, inPairs, listedHolds, scoresFor, showsParts } from '../../../import/layout/model/scores.js';
import { TREND_WEEKS, WEATHER_LOSS_NOTE, categoryOf, inWeeks } from '../../../import/layout/model/scores.js';
import { REFINER_AUC_NOTE, REFINER_LOSS_NOTE, REFINER_NOTE, firstCallResult, modelTypeName, refinerTrend } from '../../../import/layout/model/scores.js';
import { chipStage, vixStage } from '../../../import/layout/model/scores.js';
import { holdClockOn } from '../../../test-support/pinned-clock.js';
import { PAIRS_TASK, format12Of, format13ListingOf, pairsModelOf, pairsTrackOf } from '../../../test-support/model-fixtures.js';
import { STOCK_SCORES, heldModelOf, heldTrackOf, tapAt } from '../../../test-support/model-fixtures.js';
import { OPTIONS_TASK, downModelOf, modelOf, olderTrackOf, optionsModelOf, optionsTrackOf, pointAt, trackOf } from '../../../test-support/model-fixtures.js';
import { HOUSING_TASK, housingModelOf, housingTrackOf } from '../../../test-support/model-fixtures.js';
import { minutesListingOf, minutesTrackOf, pricesListingOf, pricesModelOf, pricesRecordsOf } from '../../../test-support/model-fixtures.js';
import { MODEL_CATEGORIES, WEATHER_TASK, format13Of, format14ListingOf, weatherModelOf, weatherSummaryOf, weatherTrackOf } from '../../../test-support/model-fixtures.js';
import { REFINER_MODELS, REFINER_TASK, format16ListingOf, refinerModelOf, refinerSummaryOf, refinerTrackOf } from '../../../test-support/model-fixtures.js';
import { CHIP_MODEL, CHIP_TASK, chipModelOf, chipSummaryOf, chipTrackOf, format20ListingOf } from '../../../test-support/model-fixtures.js';
import {
    FORMULA_VIX,
    MLP_VIX,
    TREES_VIX,
    VIX_MODELS,
    VIX_TASK,
    format22ListingOf,
    vixModelOf,
    vixSummaryOf,
    vixTrackOf,
} from '../../../test-support/model-fixtures.js';

function draw(props = {}) {
    const onPick = props.onPick || jest.fn();
    const rows = 'rows' in props ? props.rows : trackOf(10);

    const view = render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <MemoryRouter>
                <ModelRow
                    model={modelOf()}
                    score='loss'
                    rows={rows}
                    axis={recentDays({ a: trackOf(10) })}
                    picked={null}
                    blocked={null}
                    {...props}
                    onPick={onPick}
                />
            </MemoryRouter>
        </ThemeModeContext.Provider>
    );

    return { ...view, onPick };
}

//
// a row's score by its parts: its name, read out to a screen reader alone, as
// the picker over the list names it to the eye; the days it takes in, which
// carry the score's note; and the lines at the row's foot, of when its live
// version went live and how many attempts did, their spaces read as a reader
// sees them, as 'Taken down Oct 19' keeps its day on one line with a no-break
// space
//
const nameOf = (container) => container.querySelector('.model-cell-score .visually-hidden');
const daysOf = (container) => container.querySelector('.model-cell-score .model-score-days');
const sinceOf = (container) => [...container.querySelectorAll('.model-cell-since > span')].map((line) => line.textContent.replace(/\s/g, ' '));
const cellsOf = (container) => [...container.querySelectorAll('.model-row > .model-cell')].map((cell) => cell.classList[1]);

describe('a row', () => {
    it('links the model\'s name to its page, and prints its description with no address over it (#300)', () => {
        draw();

        expect(screen.getByRole('link', { name: 'pt-gnn' })).toHaveAttribute('href', '/model/pt-gnn');
        expect(screen.queryByText('/model/pt-gnn')).toBeNull();
        expect(document.querySelector('.model-address')).toBeNull();
        expect(screen.getByText('A graph model of the market')).toBeInTheDocument();
    });

    it('escapes a name the address would read otherwise', () => {
        draw({ model: modelOf({ name: 'a b/c' }) });

        expect(screen.getByRole('link', { name: 'a b/c' })).toHaveAttribute('href', '/model/a%20b%2Fc');
    });

    it('leaves the description out where there is none', () => {
        const { container } = draw({ model: modelOf({ description: '' }) });

        expect(container.querySelector('.model-description')).toBeNull();
    });

    it('prints the 20-day score, and how it stands against the baseline\'s, beside the baseline\'s own', () => {
        const { container } = draw();

        expect(container.querySelector('.model-score-value')).toHaveTextContent('1.600');
        expect(container.querySelector('.model-gap')).toHaveTextContent(/^▲ 0\.060 better than baseline, 1\.660$/);
        expect(container.querySelector('.model-gap')).toHaveClass('model-gap-better');
    });

    it('says when it is worse than the baseline, or level with it', () => {
        const worse = draw({ model: modelOf({ score: { loss: 1.7 } }) }).container;

        expect(worse.querySelector('.model-gap')).toHaveTextContent(/^▼ 0\.040 worse than baseline, 1\.660$/);

        const level = draw({ model: modelOf({ score: { loss: 1.66 } }) }).container;

        expect(level.querySelector('.model-gap')).toHaveTextContent(/^level with baseline, 1\.660$/);
    });

    it('puts the arrow in a span of its own, so it alone takes the color of better or worse (#274)', () => {
        const better = draw().container.querySelector('.model-gap');
        const worse = draw({ model: modelOf({ score: { loss: 1.7 } }) }).container.querySelector('.model-gap');
        const level = draw({ model: modelOf({ score: { loss: 1.66 } }) }).container.querySelector('.model-gap');

        expect(better.querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
        expect(worse.querySelector('.model-gap-arrow')).toHaveTextContent(/^▼$/);
        expect(worse).toHaveClass('model-gap-worse');
        expect(level.querySelector('.model-gap-arrow')).toBeNull();
    });

    it('prints a dash and no comparison for a model with no score yet', () => {
        const { container } = draw({ model: modelOf({ score: null, baseline: null }) });

        expect(container.querySelector('.model-score-value')).toHaveTextContent('–');
        expect(container.querySelector('.model-gap')).toHaveTextContent(/^$/);
    });

    it('names the score for a screen reader alone, as the picker over the list names it to the eye (#300)', () => {
        expect(nameOf(draw().container)).toHaveTextContent(/^Loss:$/);
        expect(nameOf(draw({ score: 'auc_up' }).container)).toHaveTextContent(/^Up\/down AUC:$/);
        expect(nameOf(draw().container)).toHaveClass('visually-hidden');
    });

    it('says under the figure how many days it takes in, as its status reads it', () => {
        expect(daysOf(draw().container)).toHaveTextContent(/^last 20 days$/);
        expect(daysOf(draw({ model: modelOf({ scored_days: 3 }) }).container)).toHaveTextContent(/^3 days so far$/);
        expect(daysOf(draw({ model: modelOf({ scored_days: 1 }) }).container)).toHaveTextContent(/^1 day so far$/);
        expect(daysOf(draw({ model: modelOf({ retired: '2026-10-01' }) }).container)).toHaveTextContent(/^last 20 days before retiring$/);
    });

    it('says the days by those the listing says its scores average, from format 4 (#293)', () => {
        const days = (model) => daysOf(draw({ model: model }).container);

        expect(days(modelOf({ average_days: 30 }))).toHaveTextContent(/^last 30 days$/);
        expect(days(modelOf({ average_days: 30, scored_days: 25 }))).toHaveTextContent(/^25 days so far$/);
        expect(days(modelOf({ average_days: 30, retired: '2026-10-01' }))).toHaveTextContent(/^last 30 days before retiring$/);
        expect(days(modelOf({ average_days: 10, scored_days: 12 }))).toHaveTextContent(/^last 10 days$/);
    });

    it('names its trend line by those days (#293)', () => {
        draw({ model: modelOf({ average_days: 30 }) });

        expect(screen.getByRole('img', { name: /^pt-gnn's Loss, 30-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    it.each(SCORES.map((score) => [score.key, score.note]))('gives the days under the figure %s\'s note (#265)', (key, note) => {
        const days = daysOf(draw({ score: key }).container);

        expect(days).toHaveAccessibleDescription(note);
        expect(days).toHaveAttribute('tabindex', '0');
        expect(days.querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('gives an options model\'s score its task\'s note, and prints its top 10\'s gain as a percent (#279)', () => {
        const loss = draw({ model: optionsModelOf(), task: OPTIONS_TASK }).container;

        expect(daysOf(loss)).toHaveAccessibleDescription(noteOf('loss', OPTIONS_TASK));
        expect(loss.querySelector('.model-score-value')).toHaveTextContent('0.840');

        const gain = draw({ model: optionsModelOf(), task: OPTIONS_TASK, score: 'top10_gain' }).container;

        expect(gain.querySelector('.model-score-value')).toHaveTextContent('3.10%');
        expect(gain.querySelector('.model-gap')).toHaveTextContent(/^▲ 7\.30 pts better than baseline, −4\.20%$/);
        expect(daysOf(gain)).toHaveAccessibleDescription(noteOf('top10_gain', OPTIONS_TASK));
    });

    it('prints a dash for a score the listing gives a model none of, as one before format 3 (#279)', () => {
        const { container } = draw({ score: 'top10_wins' });

        expect(container.querySelector('.model-score-value')).toHaveTextContent('–');
        expect(container.querySelector('.model-gap')).toHaveTextContent(/^$/);
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
    });

    it('shows the score\'s note under the pointer, over the days under the figure (#265)', async () => {
        const { container } = draw();

        await userEvent.hover(daysOf(container));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(SCORES[0].note);
    });

    it('lays out its cells as #300 lays it out: the compare box, the model, its score, its trend line, and when it went live', () => {
        expect(cellsOf(draw().container)).toEqual([
            'model-cell-compare',
            'model-cell-model',
            'model-cell-score',
            'model-cell-trend',
            'model-cell-since',
        ]);
    });

    it('says at its foot when the live version went live and how, and how many attempts did, a line each (#300)', () => {
        expect(sinceOf(draw().container)).toEqual(['Live since Sat Oct 10, nightly update', '4 of 30 attempts went live']);
        expect(sinceOf(draw({ model: modelOf({ live: { since: '2026-10-05', kind: 'first' } }) }).container))
            .toEqual(['Live since Tue Oct 6, first version', '4 of 30 attempts went live']);
    });

    it('names the morning after the day its live version went live, with its weekday, as the attempts name each night (#320)', () => {
        expect(sinceOf(draw({ model: modelOf({ live: { since: '2026-10-27', kind: 'nightly' } }) }).container)[0])
            .toBe('Live since Wed Oct 28, nightly update');
    });

    it('names the date the listing says the version went live, days after the one it was built from where its run was late (#384)', () => {
        const live = { since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly' };

        expect(sinceOf(draw({ model: modelOf({ live: live }) }).container))
            .toEqual(['Live since Sun Dec 27, weekly retrain', '4 of 30 attempts went live']);
    });

    it.each([
        ['has no such date, as before format 19', {}],
        ['does not know the date', { went_live_on: null }],
    ])('names the day after the one the version was built from where the listing %s (#384)', (which, given) => {
        expect(sinceOf(draw({ model: modelOf({ live: { since: '2026-12-24', kind: 'weekly', ...given } }) }).container))
            .toEqual(['Live since Fri Dec 25, weekly retrain', '4 of 30 attempts went live']);
    });

    it('says when a model retired or was taken down, whatever date its last version went live (#384)', () => {
        const live = { since: '2026-12-24', went_live_on: '2026-12-27', kind: 'weekly' };
        const down = { since: '2026-12-29', days: 1, in_a_row: 5 };

        expect(sinceOf(draw({ model: modelOf({ live: live, retired: '2026-12-29' }) }).container))
            .toEqual(['Retired Dec 29', '4 of 30 attempts went live']);
        expect(sinceOf(draw({ model: downModelOf({ live: live, down: down }) }).container))
            .toEqual(['Taken down Dec 29', '4 of 30 attempts went live', 'Worse than the baseline 5 scored days in a row.']);
    });

    it('says when a retired model retired, and dims it', () => {
        const { container } = draw({ model: modelOf({ retired: '2026-10-02' }) });

        expect(container.querySelector('.model-row')).toHaveClass('model-row-retired');
        expect(sinceOf(container)).toEqual(['Retired Oct 2', '4 of 30 attempts went live']);
    });

    it('says there is no live version yet where there is no day, and leaves out how it went live where the listing does not say', () => {
        expect(sinceOf(draw({ model: modelOf({ live: { since: null, kind: null } }) }).container))
            .toEqual(['No live version yet', '4 of 30 attempts went live']);
        expect(sinceOf(draw({ model: modelOf({ live: { since: null, went_live_on: null, kind: null } }) }).container)[0]).toBe('No live version yet');
        expect(sinceOf(draw({ model: modelOf({ live: { since: '2026-10-09', kind: null } }) }).container)[0]).toBe('Live since Sat Oct 10');
    });
});

describe('the link to an options model\'s picks (#290)', () => {
    it('is under an options model\'s description, to its picks page, whoever reads the list', () => {
        const { container } = draw({ model: optionsModelOf(), task: OPTIONS_TASK, rows: [] });

        const link = screen.getByRole('link', { name: 'See its picks ›' });

        expect(link).toHaveAttribute('href', '/model/pt-options/picks');
        expect(link).toHaveClass('model-picks-link');
        expect(container.querySelector('.model-cell-model').lastElementChild).toBe(link);
    });

    it('is on no stock model\'s row, nor a retired options model\'s', () => {
        draw();
        expect(screen.queryByRole('link', { name: 'See its picks ›' })).toBeNull();

        document.body.innerHTML = '';
        draw({ model: optionsModelOf({ retired: '2026-10-19' }), task: OPTIONS_TASK, rows: [] });
        expect(screen.queryByRole('link', { name: 'See its picks ›' })).toBeNull();
    });

    it('is not on the row of an options model taken down, whose last picks are not this night\'s (#295)', () => {
        draw({ model: optionsModelOf({ down: { since: '2026-10-23', reason: 'track_record', days: null, in_a_row: null } }), task: OPTIONS_TASK, rows: [] });

        expect(screen.getByText('Behind baseline')).toHaveClass('model-pill-down');
        expect(screen.queryByRole('link', { name: 'See its picks ›' })).toBeNull();
    });
});

describe('a model whose live version was taken down (#263)', () => {
    it('says Behind baseline on its pill', () => {
        draw({ model: downModelOf() });

        expect(screen.getByText('Behind baseline')).toHaveClass('model-pill', 'model-pill-down');
    });

    it('says at its foot when, and the check that did it, in place of when it went live', () => {
        expect(sinceOf(draw({ model: downModelOf() }).container))
            .toEqual(['Taken down Oct 19', '4 of 30 attempts went live', 'Worse than the baseline 5 scored days in a row.']);
    });

    it('words an average\'s check as an average\'s', () => {
        const { container } = draw({ model: downModelOf({ down: { since: '2026-10-19', days: 5, in_a_row: 10 } }) });

        expect(sinceOf(container)[2]).toBe('Its 5-day average was worse than the baseline’s 10 days in a row.');
    });

    it.each([
        ['not_ahead', 'It went live without beating the baseline.'],
        ['track_record', 'Its track record showed nothing better than the baseline.'],
    ])('says why where no check did it, from format 4 (%s, #295)', (reason, why) => {
        const { container } = draw({ model: downModelOf({ down: { since: '2026-10-23', reason: reason, days: null, in_a_row: null } }) });

        expect(sinceOf(container)).toEqual(['Taken down Oct 23', '4 of 30 attempts went live', why]);
    });

    it('says the days its score takes in so far where it was taken down before its 20th scored day', () => {
        expect(daysOf(draw({ model: downModelOf({ scored_days: 7 }) }).container)).toHaveTextContent(/^7 days so far$/);
    });

    it('keeps its bell, as it can go live again, and is not dimmed', () => {
        const { container } = draw({ model: downModelOf() });

        expect(screen.getByRole('link', { name: 'Alarm for lagging' })).toHaveAttribute('href', '/model/lagging/alarm');
        expect(container.querySelector('.model-row')).not.toHaveClass('model-row-retired');
    });
});

describe('the compare box', () => {
    it('ticks the model for the comparison', async () => {
        const { onPick } = draw();

        await userEvent.click(screen.getByRole('checkbox', { name: 'Compare pt-gnn' }));

        expect(onPick).toHaveBeenCalledWith(modelOf());
    });

    it('shows a swatch of its color while it is ticked', () => {
        const { container } = draw({ picked: 2 });

        expect(screen.getByRole('checkbox', { name: 'Compare pt-gnn' })).toBeChecked();
        expect(container.querySelector('.model-swatch')).toHaveStyle({ backgroundColor: COMPARE_COLORS[2] });
    });

    it('shows no swatch while it is not', () => {
        const { container } = draw();

        expect(container.querySelector('.model-swatch')).toBeNull();
    });

    it('is disabled where it cannot be ticked, and says why', async () => {
        draw({ blocked: 'Up to three at once' });

        const box = screen.getByRole('checkbox', { name: 'Compare pt-gnn' });

        expect(box).toBeDisabled();
        await userEvent.hover(box.parentElement);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Up to three at once');
    });
});

describe('the bell (#255)', () => {
    //
    // the bell's icon, on the model's name's line after its status (#300)
    //
    const bellIn = (container) => container.querySelector('.model-name-line .model-bell svg');

    it('is plain for a reader who holds nothing, and leads to the model\'s alarm page', () => {
        const { container } = draw();

        expect(screen.getByRole('link', { name: 'Alarm for pt-gnn' })).toHaveAttribute('href', '/model/pt-gnn/alarm');
        expect(bellIn(container)).toHaveAttribute('data-testid', 'NotificationsIcon');
    });

    it('rings in green for a reader who holds the model\'s alarm', () => {
        const { container } = draw({ held: true });

        expect(screen.getByRole('link', { name: 'Alarm for pt-gnn: subscribed' })).toHaveAttribute('href', '/model/pt-gnn/alarm');
        expect(bellIn(container)).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
        expect(bellIn(container)).toHaveClass('subscribed');
    });

    it('is left off a retired model', () => {
        const { container } = draw({ model: modelOf({ retired: '2026-10-02' }), held: true });

        expect(container.querySelector('.model-bell')).toBeNull();
        expect(screen.queryByRole('link', { name: /^Alarm for/ })).toBeNull();
    });

    it('comes after the model\'s name and status, on their line, as a stream\'s does on /stream (#259, #300)', () => {
        const line = draw().container.querySelector('.model-name-line');

        expect([...line.children].map((each) => each.classList[0])).toEqual(['model-name', 'model-pill', 'control-tray']);
        expect(line.lastElementChild).toHaveClass('model-bell');
    });
});

describe('the type badge (#368)', () => {
    const lineOf = (container) => container.querySelector('.model-name-line');
    const partsOf = (container) => [...lineOf(container).children].map((each) => each.className);

    it('comes between the status and the bell, saying the type it is given', () => {
        const { container } = draw({ type: 'GNN' });

        expect(partsOf(container)).toEqual(['model-name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'control-tray model-bell']);
        expect(lineOf(container).querySelector('.model-pill-type')).toHaveTextContent(/^GNN$/);
    });

    it('leaves the status pill as it was, with its dot', () => {
        const { container } = draw({ type: 'RNN' });
        const status = lineOf(container).querySelector('.model-pill-live');

        expect(status).toHaveTextContent(/^Live$/);
        expect(status.querySelector('.model-pill-dot')).not.toBeNull();
        expect(lineOf(container).querySelector('.model-pill-type .model-pill-dot')).toBeNull();
    });

    it.each([
        ['retired', modelOf({ retired: '2026-10-02' }), ['model-name', 'model-pill model-pill-retired', 'model-pill model-pill-type']],
        ['behind its baseline', downModelOf(), ['model-name', 'model-pill model-pill-down', 'model-pill model-pill-type', 'control-tray model-bell']],
    ])('is on a model %s too', (which, model, parts) => {
        const { container } = draw({ model: model, type: 'Linear regression' });

        expect(partsOf(container)).toEqual(parts);
        expect(lineOf(container).querySelector('.model-pill-type')).toHaveTextContent(/^Linear regression$/);
    });

    it('ends the line of a formula, which has no bell', () => {
        const { container } = pairsRow(pairsModelOf('tables-pairs', 'both'), { type: 'Formula' });

        expect(partsOf(container)).toEqual(['model-name', 'model-pill model-pill-live', 'model-pill model-pill-type']);
    });

    it.each([
        ['none', {}],
        ['null', { type: null }],
    ])('isn\'t there for a type of %s, and the line is as it was', (which, props) => {
        const { container } = draw(props);

        expect(partsOf(container)).toEqual(['model-name', 'model-pill model-pill-live', 'control-tray model-bell']);
    });
});

describe('the category badge (#370)', () => {
    const lineOf = (container) => container.querySelector('.model-name-line');
    const partsOf = (container) => [...lineOf(container).children].map((each) => each.className);
    const [FINANCE, WEATHER] = MODEL_CATEGORIES;

    it('comes right after the type\'s badge, before the bell, saying the category it is given', () => {
        const { container } = draw({ type: 'GNN', category: FINANCE });

        expect(partsOf(container)).toEqual([
            'model-name',
            'model-pill model-pill-live',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-finance',
            'control-tray model-bell',
        ]);
        expect(lineOf(container).querySelector('.model-pill-category')).toHaveTextContent(/^Finance$/);
        expect(lineOf(container).querySelector('.model-pill-category .model-pill-dot')).toBeNull();
    });

    it('is a weather model\'s, from a format 14 listing, as the list hands it', () => {
        const listing = format14ListingOf();
        const model = listing.models.find((each) => inWeeks(each));
        const { container } = draw({
            model: model,
            task: WEATHER_TASK,
            hold: '2w',
            rows: undefined,
            summary: weatherSummaryOf(),
            axis: weekAxisOf(weatherSummaryOf().trend),
            type: 'Linear regression',
            category: categoryOf(model, listing),
        });

        expect(partsOf(container)).toEqual([
            'model-name',
            'model-pill model-pill-new',
            'model-pill model-pill-type',
            'model-pill model-pill-category model-pill-weather',
            'control-tray model-bell',
        ]);
        expect(lineOf(container).querySelector('.model-pill-category')).toHaveTextContent(/^Weather$/);
    });

    it('ends the line of a formula, which has no bell, and of a retired model', () => {
        expect(partsOf(pairsRow(pairsModelOf('tables-pairs', 'both'), { type: 'Formula', category: FINANCE }).container))
            .toEqual(['model-name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'model-pill model-pill-category model-pill-finance']);
        expect(partsOf(draw({ model: modelOf({ retired: '2026-10-02' }), type: 'GNN', category: FINANCE }).container))
            .toEqual(['model-name', 'model-pill model-pill-retired', 'model-pill model-pill-type', 'model-pill model-pill-category model-pill-finance']);
    });

    it('follows the status straight on where the model has no type', () => {
        const { container } = draw({ category: WEATHER });

        expect(partsOf(container)).toEqual(['model-name', 'model-pill model-pill-live', 'model-pill model-pill-category model-pill-weather', 'control-tray model-bell']);
    });

    it.each([
        ['none', {}],
        ['null', { category: null }],
    ])('isn\'t there for a category of %s, and the line is as it was', (which, props) => {
        const { container } = draw({ type: 'GNN', ...props });

        expect(partsOf(container)).toEqual(['model-name', 'model-pill model-pill-live', 'model-pill model-pill-type', 'control-tray model-bell']);
    });
});

describe('loss\'s three parts, in place of its sum (#283)', () => {
    //
    // the newest day of trackOf(10): up or down 0.720 against the baseline's
    // 0.700, beating the average stock 0.620 against 0.693, and the size of the
    // move 0.269 against 0.267
    //
    const textsOf = (container, selector) => [...container.querySelectorAll(selector)].map((each) => each.textContent);

    //
    // a track record of one day, its parts' averages `parts` and the baseline's
    // `baseline`
    //
    function dayOf(parts, baseline) {
        return [{ day: '2026-09-01', days: 1, score: {}, baseline: {}, average: parts, baseline_average: baseline }];
    }

    it('stand in the score\'s place, each with its 20-day figure and how it stands against the baseline\'s', () => {
        const { container } = draw({ parts: true });

        expect(container.querySelector('.model-cell-score')).toBeNull();
        expect(textsOf(container, '.model-part-cell-value')).toEqual(['0.720', '0.620', '0.269']);
        expect(textsOf(container, '.model-part-cell .model-gap')).toEqual(['▼ 0.020 worse', '▲ 0.073 better', '▼ 0.002 worse']);
        expect([...container.querySelectorAll('.model-part-cell .model-gap')].map((gap) => gap.classList[1]))
            .toEqual(['model-gap-worse', 'model-gap-better', 'model-gap-worse']);
        expect(textsOf(container, '.model-part-cell .model-gap-arrow')).toEqual(['▼', '▲', '▼']);
    });

    it('name each part over its figure, in a list named for them (#300)', () => {
        const { container } = draw({ parts: true });

        expect(screen.getByRole('list', { name: 'Loss, part by part' })).toHaveClass('model-part-cells');
        expect(textsOf(container, '.model-part-cell-name')).toEqual(['Up or down', 'Beats the average stock', 'Size of the move']);
    });

    it('say over them what they add up to, and over how many days, with loss\'s note (#300)', () => {
        const live = draw({ parts: true }).container.querySelector('.model-cell-parts .model-parts-note');
        const fresh = draw({ parts: true, model: modelOf({ scored_days: 3 }) }).container.querySelector('.model-cell-parts .model-parts-note');

        expect(live).toHaveTextContent(/^Loss 1\.600, part by part, last 20 days$/);
        expect(live).toHaveAccessibleDescription(noteOf('loss'));
        expect(live).toHaveAttribute('tabindex', '0');
        expect(fresh).toHaveTextContent(/^Loss 1\.600, part by part, 3 days so far$/);
    });

    it('say the days over them by those the listing says its scores average (#293)', () => {
        const over = draw({ parts: true, model: modelOf({ average_days: 30 }) }).container.querySelector('.model-cell-parts .model-parts-note');

        expect(over).toHaveTextContent(/^Loss 1\.600, part by part, last 30 days$/);
    });

    it('say a dash over them for a model with no score yet', () => {
        const over = draw({ parts: true, model: modelOf({ score: null, baseline: null }) }).container.querySelector('.model-parts-note');

        expect(over).toHaveTextContent(/^Loss –, part by part, last 20 days$/);
    });

    it('say level, with no arrow, for a part printed as the baseline\'s is', () => {
        const rows = dayOf(
            { up_log_loss: 0.7001, beats_log_loss: 0.693, move_pinball: 0.267 },
            { up_log_loss: 0.7, beats_log_loss: 0.6932, move_pinball: 0.2671 },
        );
        const { container } = draw({ parts: true, rows: rows });

        expect(textsOf(container, '.model-part-cell .model-gap')).toEqual(['level', 'level', 'level']);
        expect(container.querySelector('.model-part-cell .model-gap-arrow')).toBeNull();
    });

    it('leave how a part stands unsaid where the baseline has none of it', () => {
        const rows = dayOf({ up_log_loss: 0.72, beats_log_loss: 0.62, move_pinball: 0.27 }, {});
        const { container } = draw({ parts: true, rows: rows });

        expect(textsOf(container, '.model-part-cell-value')).toEqual(['0.720', '0.620', '0.270']);
        expect(textsOf(container, '.model-part-cell .model-gap')).toEqual(['', '', '']);
    });

    it('hold a bar for each figure while the track record is on its way', () => {
        const { container } = draw({ parts: true, rows: undefined });

        expect(container.querySelectorAll('.model-part-cell-value > .graph-pending-bar')).toHaveLength(3);
    });

    it.each([
        ['could not be had', null],
        ['has no day yet', []],
        ['has no columns for them', olderTrackOf(10)],
    ])('print a dash for each where the track record %s', (_, rows) => {
        const { container } = draw({ parts: true, rows: rows });

        expect(textsOf(container, '.model-part-cell-value')).toEqual(['–', '–', '–']);
        expect(textsOf(container, '.model-part-cell .model-gap')).toEqual(['', '', '']);
    });

    it('stand where the score does, between the model and its trend line', () => {
        expect(cellsOf(draw({ parts: true }).container)).toEqual([
            'model-cell-compare',
            'model-cell-model',
            'model-cell-parts',
            'model-cell-trend',
            'model-cell-since',
        ]);
    });
});

describe('an options model\'s two parts, in place of its sum (#322)', () => {
    const textsOf = (container, selector) => [...container.querySelectorAll(selector)].map((each) => each.textContent);
    const options = (props = {}) => draw({ model: optionsModelOf(), task: OPTIONS_TASK, rows: optionsTrackOf(30), parts: true, ...props });

    it('name its two parts, each over its figure and how it stands, on the 1-day hold its plain columns repeat', () => {
        const rows = optionsTrackOf(30);
        const newest = rows[rows.length - 1];
        const { container } = options({ rows: rows });
        const note = container.querySelector('.model-parts-note');

        expect(textsOf(container, '.model-part-cell-name')).toEqual(['Makes money', 'Size of the gain']);
        expect(textsOf(container, '.model-part-cell-value'))
            .toEqual([formatScore(newest.average.profit_log_loss_1d, 'loss'), formatScore(newest.average.gain_pinball_1d, 'loss')]);
        expect([...container.querySelectorAll('.model-part-cell .model-gap')].map((gap) => gap.classList[1])).toEqual(['model-gap-better', 'model-gap-level']);
        expect(note).toHaveTextContent(/^Loss 0\.840, part by part, last 20 days$/);
        expect(note).toHaveAccessibleDescription(noteOf('loss', OPTIONS_TASK));
    });

    it('stand centered under their line, the row marked so its live version\'s line lines up with the first', () => {
        const { container } = options();

        expect(container.querySelector('.model-row')).toHaveClass('model-row-centered');
        expect(container.querySelector('.model-cell-parts')).toHaveClass('model-cell-parts-centered');
        expect(screen.getByRole('list', { name: 'Loss, part by part' })).toHaveClass('model-part-cells', 'model-part-cells-centered');
        expect(screen.getByRole('link', { name: 'See its picks ›' }).previousElementSibling).toHaveClass('model-description');
    });

    it('leave a stock model\'s three, and an options model\'s one score on another, as they were', () => {
        const stock = draw({ parts: true }).container;
        const auc = options({ parts: false, score: 'profit_auc' }).container;

        expect(stock.querySelector('.model-row')).not.toHaveClass('model-row-centered');
        expect(stock.querySelector('.model-cell-parts')).not.toHaveClass('model-cell-parts-centered');
        expect(stock.querySelector('.model-part-cells')).not.toHaveClass('model-part-cells-centered');
        expect(auc.querySelector('.model-row')).not.toHaveClass('model-row-centered');
        expect(auc.querySelector('.model-cell-parts')).toBeNull();
    });

    it('hold a bar for each of its two figures while the track record is on its way, and a dash where it has no columns for them', () => {
        const pending = options({ rows: undefined }).container;
        const older = options({ rows: trackOf(10) }).container;

        expect(pending.querySelectorAll('.model-part-cell-value > .graph-pending-bar')).toHaveLength(2);
        expect(textsOf(older, '.model-part-cell-value')).toEqual(['–', '–']);
    });
});

describe('trendSpan (#300)', () => {
    it('says the average each point is, and the first and last days of the axis', () => {
        expect(trendSpan(['2026-10-12', '2026-10-13', '2026-10-23'], 20)).toBe('20-day average, Oct 12 – Oct 23');
        expect(trendSpan(['2026-10-12', '2026-10-23'], 30)).toBe('30-day average, Oct 12 – Oct 23');
    });

    it('names one day once, where the axis has no other', () => {
        expect(trendSpan(['2026-10-12'], 20)).toBe('20-day average, Oct 12');
    });

    it('averages 20 days where it is handed no number, and says nothing of an axis with no day', () => {
        expect(trendSpan(['2026-10-12', '2026-10-23'])).toBe('20-day average, Oct 12 – Oct 23');
        expect(trendSpan([], 20)).toBe('');
    });
});

describe('a row\'s trend line, under what it spans (#300)', () => {
    const axis = recentDays({ a: trackOf(10) });
    const spanOf = (container) => container.querySelector('.model-cell-trend > .model-trend-span');

    it('says over the line the average each point is, and the days the axis runs over', () => {
        const { container } = draw();

        expect(spanOf(container)).toHaveTextContent(`20-day average, ${shortDay(axis[0])} – ${shortDay(axis[axis.length - 1])}`);
        expect(spanOf(container).nextElementSibling).toHaveClass('model-trend');
    });

    it('names the average by the listing\'s average_days (#293)', () => {
        const { container } = draw({ model: modelOf({ average_days: 30 }) });

        expect(spanOf(container)).toHaveTextContent(/^30-day average, /);
    });

    it('says the span while the record is on its way, since every row shares the axis', () => {
        const { container } = draw({ rows: undefined });

        expect(spanOf(container)).toHaveTextContent(/^20-day average, /);
        expect(container.querySelector('.model-cell-trend .model-trend-pending')).toBeInTheDocument();
    });

    it('says nothing over the line while no record has a day on the axis', () => {
        const { container } = draw({ axis: [] });

        expect(spanOf(container)).toBeNull();
    });
});

describe('TrendLine', () => {
    function trend(props) {
        return render(
            <ThemeModeContext.Provider value={{ theme: 'dark' }}>
                <TrendLine name='pt-gnn' score='loss' axis={recentDays({ a: trackOf(10) })} rows={trackOf(10)} {...props} />
            </ThemeModeContext.Provider>
        );
    }

    it('draws the 20-day score and the baseline\'s on the shared axis', () => {
        const { container } = trend();

        expect(screen.getByRole('img', { name: /^pt-gnn's Loss, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
        expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
    });

    it('draws the score in the charts\' better blue and the baseline dashed in their amber, 44px tall, as #300 lays it out', () => {
        const { container } = trend();
        const colors = chartColors('dark');
        const [baseline, value] = container.querySelectorAll('.recharts-line-curve');

        expect(value).toHaveAttribute('stroke', colors.better);
        expect(value).toHaveAttribute('stroke-width', '2');
        expect(baseline).toHaveAttribute('stroke', colors.baseline);
        expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        expect(container.querySelector('.model-trend svg')).toHaveAttribute('height', '44');
    });

    it('joins its lines across the days it was not scored between its first and its last, and still starts on its first (#315)', () => {
        const every = trackOf(10);
        const taken = every.filter((row, at) => at >= 3 && (at < 5 || at > 7));
        const firstX = (line) => Number(/^M\s*(-?[\d.]+)/.exec(line.getAttribute('d'))[1]);
        const whole = trend({ axis: recentDays({ a: every }), rows: every }).container.querySelectorAll('.recharts-line-curve')[1];
        const { container } = trend({ axis: recentDays({ a: every }), rows: taken });
        const [baseline, value] = container.querySelectorAll('.recharts-line-curve');

        expect(baseline.getAttribute('d').match(/M/g)).toHaveLength(1);
        expect(value.getAttribute('d').match(/M/g)).toHaveLength(1);
        expect(firstX(value)).toBeGreaterThan(firstX(whole));
    });

    it('is named by the days it is handed, the listing\'s average_days (#293)', () => {
        trend({ days: 30 });

        expect(screen.getByRole('img', { name: /^pt-gnn's Loss, 30-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    it('holds a place while the record is on its way', () => {
        trend({ rows: undefined });

        expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
    });

    it('prints a dash, and says why, for a record with nothing on the axis', () => {
        const { container } = trend({ rows: trackOf(2, '2025-01-01') });

        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
    });

    it('prints a dash, and says why, for a record that could not be had', () => {
        const { container } = trend({ rows: null });

        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
    });

    describe('the day under the pointer, on a computer (#296)', () => {
        afterEach(() => {
            mockMobile = false;
        });

        //
        // the line's last day is at its right end: 132px wide, less its 4px margin
        //
        const pointAtLastDay = (container) => pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

        it('shows a box of the day, the score and the baseline\'s, each after its line\'s mark', () => {
            const rows = trackOf(10);
            const last = rows[rows.length - 1];
            const { container } = trend({ rows: rows });

            pointAtLastDay(container);

            const tip = container.querySelector('.model-trend-tip');
            const named = [...tip.querySelectorAll('.model-tip-row')].map((row) => [
                row.querySelector('.model-tip-name').textContent,
                row.querySelector('.model-tip-value').textContent,
            ]);

            expect(tip).toHaveClass('model-tip');
            expect(tip.querySelector('.model-tip-title')).toHaveTextContent(shortDay(last.day));
            expect(named).toEqual([
                ['Loss', formatScore(last.average.loss, 'loss')],
                ['Baseline', formatScore(last.baseline_average.loss, 'loss')],
            ]);
            expect(tip.querySelectorAll('.model-mark')).toHaveLength(2);
        });

        it('marks the score in the line\'s blue and the baseline dashed in its amber', () => {
            const { container } = trend({ rows: trackOf(10) });
            const colors = chartColors('dark');

            pointAtLastDay(container);

            const [value, baseline] = container.querySelectorAll('.model-trend-tip .model-mark line');

            expect(value).toHaveAttribute('stroke', colors.better);
            expect(baseline).toHaveAttribute('stroke', colors.baseline);
            expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        });

        it('names the score picked', () => {
            const rows = trackOf(10);
            const { container } = trend({ rows: rows, score: 'auc_up' });

            pointAtLastDay(container);

            expect(container.querySelector('.model-trend-tip .model-tip-name')).toHaveTextContent('Up/down AUC');
        });

        it('puts a dot on each line at the day', () => {
            const { container } = trend({ rows: trackOf(10) });

            pointAtLastDay(container);

            expect(container.querySelectorAll('.recharts-active-dot')).toHaveLength(2);
        });

        it('shows no box on a day the model has no score', () => {
            //
            // the axis runs ten days, and this record only its first five
            //
            const { container } = trend({ rows: trackOf(5) });

            pointAtLastDay(container);

            expect(container.querySelector('.model-trend-tip')).toBeNull();
        });

        it('leaves out the baseline\'s row on a day it has none', () => {
            const rows = trackOf(10);

            rows[rows.length - 1].baseline_average = {};

            const { container } = trend({ rows: rows });

            pointAtLastDay(container);

            expect([...container.querySelectorAll('.model-trend-tip .model-tip-name')].map((name) => name.textContent)).toEqual(['Loss']);
        });

        it('shows no box and no dot on a phone, which has no pointer', () => {
            mockMobile = true;

            const { container } = trend({ rows: trackOf(10) });

            pointAtLastDay(container);

            expect(container.querySelector('.model-trend-tip')).toBeNull();
            expect(container.querySelectorAll('.recharts-active-dot')).toHaveLength(0);
        });
    });
});

describe('a row on a hold, from format 5 on (#300)', () => {
    //
    // tables-gnn's record of thirty days, the newest five without their 5-day
    // results and every one without its 20-day result
    //
    const rows = heldTrackOf(30);
    const model = heldModelOf({}, rows);
    const task = { id: 'direction', name: 'Next-day direction', scores: STOCK_SCORES };
    const axis = recentDays({ a: rows });
    const on = (hold, props = {}) => draw({ model: model, task: task, rows: rows, axis: axis, hold: hold, ...props });
    const textOf = (container, selector) => container.querySelector(selector).textContent;

    it('prints the hold\'s score as the listing gives it, named with the hold for a screen reader, and how it stands', () => {
        const { container } = on(5);
        const held = model.holds['5d'];

        expect(textOf(container, '.model-score-value')).toBe(formatScore(held.score.loss, 'loss'));
        expect(nameOf(container)).toHaveTextContent(/^Loss, 5-day hold:$/);
        expect(daysOf(container)).toHaveTextContent(/^last 20 days$/);
        expect(container.querySelector('.model-cell-score .model-gap')).toHaveClass('model-gap-better');
        expect(container.querySelector('.model-cell-score .model-gap .model-gap-arrow')).toHaveTextContent('▲');
    });

    it('reads as a list before format 5 did on the 1-day hold: its scores, the hold unnamed', () => {
        const { container } = on(1);

        expect(textOf(container, '.model-score-value')).toBe(formatScore(model.score.loss, 'loss'));
        expect(nameOf(container)).toHaveTextContent(/^Loss:$/);
        expect(daysOf(container)).toHaveTextContent(/^last 20 days$/);
    });

    it('names Combined, and says a hold with no scored day yet has none', () => {
        const { container } = on(20);

        expect(textOf(container, '.model-score-value')).toBe('–');
        expect(daysOf(container)).toHaveTextContent(/^no scored days yet$/);

        const combined = draw({ model: model, task: task, rows: rows, axis: axis, hold: 'combined', score: 'auc_up' });

        expect(nameOf(combined.container)).toHaveTextContent(/^Up\/down AUC, combined:$/);
        expect(daysOf(combined.container)).toHaveTextContent(/^no scored days yet$/);
    });

    it('counts a hold\'s days so far by its own days', () => {
        const fewer = heldTrackOf(30, { notIn: 20 });
        const { container } = draw({ model: heldModelOf({}, fewer), task: task, rows: fewer, axis: axis, hold: 5 });

        expect(daysOf(container)).toHaveTextContent(/^10 days so far$/);
    });

    it('carries the note of the score on the hold', () => {
        const { container } = draw({ model: model, task: task, rows: rows, axis: axis, hold: 5, score: 'top10_gain' });

        expect(daysOf(container)).toHaveAccessibleDescription(noteOf('top10_gain', task, 5));
    });

    it('shows loss\'s three parts on the hold, from its own columns, under what they add up to on it', () => {
        const { container } = on(5, { parts: true });
        const newest = rows[rows.length - 1];

        expect([...container.querySelectorAll('.model-part-cell-value')].map((cell) => cell.textContent)).toEqual([
            formatScore(newest.average.up_log_loss_5d, 'loss'),
            formatScore(newest.average.beats_log_loss_5d, 'loss'),
            formatScore(newest.average.move_pinball_5d, 'loss'),
        ]);
        expect(textOf(container, '.model-cell-parts .model-parts-note'))
            .toBe(`Loss ${formatScore(model.holds['5d'].score.loss, 'loss')}, part by part, last 20 days`);
        expect(container.querySelector('.model-parts-note')).toHaveAccessibleDescription(noteOf('loss', task, 5));
    });

    it('draws its trend line on the hold, named with it', () => {
        on(5);

        expect(screen.getByRole('img', { name: /^tables-gnn's Loss, 5-day hold, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    it('says when a live version was taken down on its hold, and why', () => {
        const { container } = draw({ model: downModelOf({ down: { since: '2026-10-19', days: 1, in_a_row: 5, hold: 5 } }) });

        expect(sinceOf(container))
            .toEqual(['Taken down Oct 19', '4 of 30 attempts went live', 'Its 5-day hold did worse than the baseline 5 scored days in a row.']);
    });
});

describe('TrendLine on a hold (#300)', () => {
    const rows = heldTrackOf(30);
    const axis = recentDays({ a: rows });
    const trend = (props) => render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <button type='button'>elsewhere</button>
            <TrendLine name='tables-gnn' score='loss' axis={axis} rows={rows} hold={5} {...props} />
        </ThemeModeContext.Provider>
    );

    //
    // the line's last day is at its right end, and the last whose 5-day result
    // is in five days before it: 132px wide, less its 4px margins, over 29 steps
    //
    const at = (container, x) => pointAt(container.querySelector('.recharts-wrapper'), x, 18);
    const lastIn = 4 + (124 / 29) * 24;

    afterEach(() => {
        mockMobile = false;
    });

    it('shows the hold\'s average and the baseline\'s on it in its box, the score named with the hold', () => {
        const { container } = trend();

        at(container, lastIn);

        const tip = container.querySelector('.model-trend-tip');

        expect(tip.querySelector('.model-tip-title')).toHaveTextContent(shortDay(rows[24].day));
        expect([...tip.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
            `Loss, 5-day hold${formatScore(rows[24].average.loss_5d, 'loss')}`,
            `Baseline${formatScore(rows[24].baseline_average.loss_5d, 'loss')}`,
        ]);
    });

    it('shows no box, and no dot, on a day whose result on the hold is not in yet', () => {
        const { container } = trend();

        at(container, 128);

        expect(container.querySelector('.model-trend-tip')).toBeNull();
    });

    it('names Combined in its box', () => {
        const all = heldTrackOf(30, { notIn: 0, twenty: 30 });
        const { container } = trend({ rows: all, hold: 'combined' });

        at(container, 128);

        expect(container.querySelector('.model-trend-tip .model-tip-name')).toHaveTextContent('Loss, combined');
        expect(screen.getByRole('img', { name: /^tables-gnn's Loss, combined, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    it('draws a record without the hold\'s columns on its plain scores, as one before format 5', () => {
        const { container } = trend({ rows: trackOf(10), axis: recentDays({ a: trackOf(10) }) });

        at(container, 128);

        expect(container.querySelector('.model-trend-tip .model-tip-name')).toHaveTextContent(/^Loss$/);
    });

    it('names the 1-day hold no more than a list before format 5 does', () => {
        trend({ hold: 1 });

        expect(screen.getByRole('img', { name: /^tables-gnn's Loss, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();
    });

    describe('on a phone, the day tapped', () => {
        beforeEach(() => {
            mockMobile = true;
        });

        const tap = (container, x) => act(() => tapAt(container.querySelector('.recharts-wrapper'), x, 18));

        it('opens the same box a computer shows under the pointer, with a dot on each line', () => {
            const { container } = trend();

            expect(container.querySelector('.model-trend-tip')).toBeNull();

            tap(container, lastIn);

            expect(container.querySelector('.model-trend-tip .model-tip-title')).toHaveTextContent(shortDay(rows[24].day));
            expect(container.querySelectorAll('.recharts-active-dot')).toHaveLength(2);
        });

        it('moves to another day tapped', () => {
            const { container } = trend();

            tap(container, lastIn);
            tap(container, 4 + (124 / 29) * 10);

            expect(container.querySelector('.model-trend-tip .model-tip-title')).toHaveTextContent(shortDay(rows[10].day));
        });

        it('closes on a second tap of the same day, and opens again on a third', () => {
            const { container } = trend();

            tap(container, lastIn);
            tap(container, lastIn);

            expect(container.querySelector('.model-trend-tip')).toBeNull();
            expect(container.querySelectorAll('.recharts-active-dot')).toHaveLength(0);

            tap(container, lastIn);

            expect(container.querySelector('.model-trend-tip')).not.toBeNull();
        });

        it('closes on a tap anywhere else', async () => {
            const { container } = trend();

            tap(container, lastIn);
            await userEvent.click(screen.getByRole('button', { name: 'elsewhere' }));

            expect(container.querySelector('.model-trend-tip')).toBeNull();
        });

        it('opens nothing for a day with no result on the hold', () => {
            const { container } = trend();

            tap(container, 128);

            expect(container.querySelector('.model-trend-tip')).toBeNull();
        });
    });
});

describe('TrendLine\'s width (#300)', () => {
    const trend = () => render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <TrendLine name='pt-gnn' score='loss' axis={recentDays({ a: trackOf(10) })} rows={trackOf(10)} />
        </ThemeModeContext.Provider>
    );

    const widthOf = (container) => Number(container.querySelector('.model-trend svg').getAttribute('width'));

    afterEach(() => {
        delete window.ResizeObserver;
    });

    it('is 132px where the room its row gives it cannot be measured', () => {
        expect(widthOf(trend().container)).toBe(132);
    });

    it('is as wide as the room its row gives it, on any screen, followed as the row is resized, and no narrower than 132px', () => {
        let resized;
        const disconnect = jest.fn();

        window.ResizeObserver = jest.fn((callback) => {
            resized = callback;

            return { observe: jest.fn(), disconnect: disconnect };
        });

        const { container, unmount } = trend();

        act(() => resized([{ contentRect: { width: 311.6 } }]));
        expect(widthOf(container)).toBe(311);

        act(() => resized([{ contentRect: { width: 80 } }]));
        expect(widthOf(container)).toBe(132);

        unmount();
        expect(disconnect).toHaveBeenCalled();
    });

    it('measures its room once the record is in, after the line\'s placeholder', () => {
        let resized;

        window.ResizeObserver = jest.fn((callback) => {
            resized = callback;

            return { observe: jest.fn(), disconnect: jest.fn() };
        });

        const axis = recentDays({ a: trackOf(10) });
        const line = (rows) => (
            <ThemeModeContext.Provider value={{ theme: 'light' }}>
                <TrendLine name='pt-gnn' score='loss' axis={axis} rows={rows} />
            </ThemeModeContext.Provider>
        );
        const { container, rerender } = render(line(undefined));

        expect(window.ResizeObserver).not.toHaveBeenCalled();

        rerender(line(trackOf(10)));
        act(() => resized([{ contentRect: { width: 340 } }]));

        expect(widthOf(container)).toBe(340);
    });
});

describe('PartCells on its own (#283, #300)', () => {
    it('reads the plain columns where it is handed no hold and no task, as a list before format 5', () => {
        const rows = trackOf(10);
        const { container } = render(<PartCells model={modelOf()} rows={rows} />);

        expect(container.querySelector('.model-part-cell-value')).toHaveTextContent(formatScore(rows[9].average.up_log_loss, 'loss'));
        expect(container.querySelector('.model-parts-note')).toHaveTextContent(/^Loss 1\.600, part by part, last 20 days$/);
        expect(container.querySelector('.model-parts-note')).toHaveAccessibleDescription(noteOf('loss'));
    });

    it('reads an options model\'s loss, days and parts on a longer hold off its track record, where the listing gives none on it (#322)', () => {
        const rows = optionsTrackOf(30);
        const scored = rows.filter((row) => row.score.loss_5d !== null);
        const { container } = render(<PartCells model={optionsModelOf()} rows={rows} task={OPTIONS_TASK} hold={5} />);

        expect(container.querySelector('.model-parts-note'))
            .toHaveTextContent(`Loss ${formatScore(scored[scored.length - 1].average.loss_5d, 'loss')}, part by part, last 20 days`);
        expect([...container.querySelectorAll('.model-part-cell-value')].map((value) => value.textContent))
            .toEqual([formatScore(rows[29].average.profit_log_loss_5d, 'loss'), formatScore(rows[29].average.gain_pinball_5d, 'loss')]);
    });

    it('holds a bar in place of the loss and days over them there while the track record is on its way (#322)', () => {
        const { container } = render(<PartCells model={optionsModelOf()} rows={undefined} task={OPTIONS_TASK} hold={5} />);

        expect(container.querySelector('.model-parts-note .graph-pending-bar')).not.toBeNull();
        expect(container.querySelector('.model-parts-note')).not.toHaveTextContent('Loss');
    });
});

describe('the box over a trend line near its right end (#318)', () => {
    const trend = () => render(
        <ThemeModeContext.Provider value={{ theme: 'light' }}>
            <TrendLine name='tables-gnn' score='loss' axis={recentDays({ a: trackOf(10) })} rows={trackOf(10)} />
        </ThemeModeContext.Provider>
    );

    //
    // the box's left edge, as recharts places it, from the line's left. jsdom
    // measures every box as nothing, and recharts places a box only once it has
    // a size: here the box is 150px wide, wider than the 132px line, as a real
    // one is
    //
    const leftOf = (container) => Number(container.querySelector('.recharts-tooltip-wrapper').style.transform.match(/translate\((-?[\d.]+)px/)[1]);

    beforeEach(() => {
        const measured = Element.prototype.getBoundingClientRect;

        jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
            return this.classList.contains('recharts-tooltip-wrapper')
                ? { width: 150, height: 40, top: 0, left: 0, right: 150, bottom: 40, x: 0, y: 0 }
                : measured.call(this);
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
        mockMobile = false;
    });

    it('stands beside the pointer on a computer, past the narrow line\'s right end', () => {
        const { container } = trend();

        pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

        expect(container.querySelector('.model-trend-tip')).not.toBeNull();
        expect(leftOf(container)).toBeGreaterThan(128);
    });

    it('opens to the left of a tap near its right end on a phone, inside the line, where it had opened past the screen\'s edge', () => {
        mockMobile = true;

        const { container } = trend();

        act(() => tapAt(container.querySelector('.recharts-wrapper'), 128, 18));

        expect(container.querySelector('.model-trend-tip')).not.toBeNull();
        expect(leftOf(container)).toBeLessThan(128);
    });

    it.each([
        ['5-day', { hold: 5 }, 2],
        ['20-day', { format: 21, hold: 20 }, 17],
    ])('stays over the line on a computer too on a Chip equipment moves model\'s row, whose names are the widest, on its %s hold (#393, #395)', (length, chosen, back) => {
        const { container } = drawChips({ score: 'call_wins', ...chosen });

        pointAt(container.querySelector('.recharts-wrapper'), nightAt(chipAxisOf(), back), 18);

        expect(container.querySelector('.model-trend-tip')).toHaveTextContent(`Buy calls that made money, ${length} hold`);
        expect(leftOf(container)).toBe(4);
    });
});

//
// tables-housing before its first month is scored (#350): nothing on any hold,
// and its track record an empty list, as the worker hands a report with no row
// yet
//
const NOTHING = { days: 0, score: null, baseline: null };

function firstNightOf() {
    return housingModelOf({
        scored_days: 0,
        score: { loss: null },
        baseline: { loss: null },
        holds: { '1m': NOTHING, '3m': NOTHING, '12m': NOTHING },
    });
}

//
// tables-housing on its 1-month hold, its loss over `days` months, and the rest
// of the model as `overrides` say
//
function overMonths(days, overrides = {}) {
    const { holds } = housingModelOf();

    return housingModelOf({ holds: { ...holds, '1m': { ...holds['1m'], days: days } }, ...overrides });
}

//
// its track record without one simple guess's scores and averages
//
function withoutGuess(rows, guess) {
    return rows.map((row) => {
        const kept = { ...row };

        delete kept[guess];
        delete kept[`${guess}_average`];

        return kept;
    });
}

//
// the axis of months a list's home-values rows share, as the page draws it
//
const monthAxisOf = (rows) => recentDays({ 'tables-housing': rows }, TREND_MONTHS);

function drawHome(props = {}) {
    const rows = 'rows' in props ? props.rows : housingTrackOf();

    return draw({
        model: housingModelOf(),
        task: HOUSING_TASK,
        hold: '1m',
        axis: monthAxisOf(rows || []),
        ...props,
        rows: rows,
    });
}

const guessesOf = (container) => [...container.querySelectorAll('.model-cell-score > .model-guesses > .model-gap')].map((line) => line.textContent);

describe('monthSpan (#350)', () => {
    it('says the 12-month average each point is, and the first and last months of the axis', () => {
        expect(monthSpan(['2026-10-01', '2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01'])).toBe('12-month average, Oct 2026 – Feb 2027');
    });

    it('says the year once where both months are in it', () => {
        expect(monthSpan(['2026-10-01', '2026-11-01', '2026-12-01'])).toBe('12-month average, Oct – Dec 2026');
    });

    it('says one month alone, or nothing for an axis of none', () => {
        expect(monthSpan(['2026-10-01'])).toBe('12-month average, Oct 2026');
        expect(monthSpan([])).toBe('');
    });

    it('is named by the months it is handed', () => {
        expect(monthSpan(['2026-10-01', '2027-02-01'], 3)).toBe('3-month average, Oct 2026 – Feb 2027');
    });
});

describe('a home-values model\'s row, from format 12 (#350)', () => {
    afterEach(() => {
        mockMobile = false;
    });

    it('says how far it is through its first 12 months in its pill', () => {
        const { container } = drawHome();

        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New · month 5 of 12$/);
    });

    it('says its newest scored month and how many ZIP codes it was scored on, then where its numbers come from, under its description', () => {
        const { container } = drawHome();
        const cell = container.querySelector('.model-cell-model');

        expect(cell.querySelector('.model-description').nextElementSibling).toHaveClass('model-newest');
        expect(cell.querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: February 2027, 26,418 ZIP codes$/);
        expect(cell.querySelector('.model-newest').nextElementSibling).toHaveClass('model-credit');
        expect(cell.querySelector('.model-credit')).toHaveTextContent(/^Home values: housing market$/);
    });

    it('prints its loss to four places over the months it takes in, which carry its note', async () => {
        const { container } = drawHome();

        expect(nameOf(container)).toHaveTextContent(/^Loss:$/);
        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.0042$/);
        expect(daysOf(container)).toHaveTextContent(/^5 months so far$/);

        await userEvent.hover(daysOf(container));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(HOME_LOSS_NOTE);
    });

    it('sets it beside each simple guess in place of the baseline, the arrow alone colored', () => {
        const { container } = drawHome();
        const lines = container.querySelectorAll('.model-guesses > .model-gap');

        expect(guessesOf(container)).toEqual([
            '▲ 0.0009 better than no change, 0.0051',
            '▲ 0.0002 better than carried forward, 0.0044',
        ]);
        expect(lines[0]).toHaveClass('model-gap-better');
        expect(lines[1]).toHaveClass('model-gap-better');
        expect(lines[0].querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
        expect(container.querySelector('.model-guesses').parentElement).toHaveClass('model-cell-score');
        expect(container.querySelector('.model-cell-score')).not.toHaveTextContent('baseline');
    });

    it('says where it is worse than a guess, or level with it', () => {
        const { holds } = housingModelOf();
        const model = housingModelOf({ holds: { ...holds, '1m': { ...holds['1m'], score: { loss: 0.0051 } } } });
        const { container } = drawHome({ model: model });

        expect(guessesOf(container)).toEqual([
            'level with no change, 0.0051',
            '▼ 0.0007 worse than carried forward, 0.0044',
        ]);
        expect(container.querySelectorAll('.model-guesses > .model-gap')[1]).toHaveClass('model-gap-worse');
    });

    it('leaves out the line of a guess its track record has no averages of', () => {
        expect(guessesOf(drawHome({ rows: withoutGuess(housingTrackOf(), 'carried') }).container)).toEqual(['▲ 0.0009 better than no change, 0.0051']);
    });

    it('shows no loss parts, whatever the list shows', () => {
        const { container } = drawHome({ parts: true });

        expect(container.querySelector('.model-cell-parts')).toBeNull();
        expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
    });

    it('says how many months its loss takes in as its months go by, and once it has retired', () => {
        expect(daysOf(drawHome({ model: overMonths(1) }).container)).toHaveTextContent(/^1 month so far$/);
        expect(daysOf(drawHome({ model: overMonths(14, { scored_days: 14 }) }).container)).toHaveTextContent(/^last 12 months$/);
        expect(daysOf(drawHome({ model: overMonths(5, { retired: '2027-03-01' }) }).container)).toHaveTextContent(/^5 months before retiring$/);
        expect(daysOf(drawHome({ model: overMonths(14, { scored_days: 14, retired: '2027-03-01' }) }).container)).toHaveTextContent(/^last 12 months before retiring$/);
    });

    it('titles its trend line with its 12-month average and the months it spans', () => {
        const { container } = drawHome();

        expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^12-month average, Oct 2026 – Feb 2027$/);
        expect(screen.getByRole('img', { name: 'tables-housing\'s Loss, 12-month average, Oct 2026 – Feb 2027' })).toBeInTheDocument();
    });

    it('draws its average in the line\'s blue with a dot on each month, beside the better guess\'s, dashed', () => {
        const { container } = drawHome();
        const colors = chartColors('light');
        const [baseline, value] = container.querySelectorAll('.recharts-line-curve');
        const dots = container.querySelectorAll('.recharts-line-dot');

        expect(value).toHaveAttribute('stroke', colors.better);
        expect(baseline).toHaveAttribute('stroke', colors.baseline);
        expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        expect(dots).toHaveLength(5);
        dots.forEach((dot) => {
            expect(dot).toHaveAttribute('r', '3');
            expect(dot).toHaveAttribute('fill', colors.better);
        });
        expect(container.querySelector('.model-trend svg')).toHaveAttribute('height', '44');
    });

    it('draws a lower loss higher, its months clear of the box\'s edges', () => {
        const { container } = drawHome();
        const heights = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => Number(dot.getAttribute('cy')));
        const lefts = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => Number(dot.getAttribute('cx')));

        //
        // its average climbs a month at a time, so each month draws lower than
        // the one before; none of them on the box's edge
        //
        heights.slice(1).forEach((height, at) => expect(height).toBeGreaterThan(heights[at]));
        expect(Math.min(...heights)).toBeGreaterThan(5);
        expect(Math.max(...heights)).toBeLessThan(39);
        expect(lefts[0]).toBe(8);
        expect(lefts[lefts.length - 1]).toBe(124);
    });

    it('draws a month alike to its guess in the middle of its box', () => {
        const rows = housingTrackOf(1);

        rows[0].baseline_average = { ...rows[0].average };

        const { container } = drawHome({ rows: rows });

        expect(Number(container.querySelector('.recharts-line-dot').getAttribute('cy'))).toBeCloseTo(22);
    });

    it('names the month under the pointer, its loss and the better guess\'s, to four places', () => {
        const { container } = drawHome();

        pointAt(container.querySelector('.recharts-wrapper'), 124, 18);

        const tip = container.querySelector('.model-trend-tip');
        const named = [...tip.querySelectorAll('.model-tip-row')].map((row) => [
            row.querySelector('.model-tip-name').textContent,
            row.querySelector('.model-tip-value').textContent,
        ]);

        expect(tip.querySelector('.model-tip-title')).toHaveTextContent(/^Feb 2027$/);
        expect(named).toEqual([['Loss', '0.0042'], ['Better simple guess', '0.0044']]);
    });

    it('follows the hold picked: its newest month on it, its loss, its guesses and its line', () => {
        const { container } = drawHome({ hold: '3m' });

        expect(container.querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: December 2026, 25,542 ZIP codes$/);
        expect(nameOf(container)).toHaveTextContent(/^Loss, 3-month hold:$/);
        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.0120$/);
        expect(daysOf(container)).toHaveTextContent(/^3 months so far$/);
        expect(guessesOf(container)).toEqual([
            '▲ 0.0018 better than no change, 0.0138',
            '▼ 0.0003 worse than carried forward, 0.0117',
        ]);
        expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(3);
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^12-month average, Oct 2026 – Feb 2027$/);
    });

    it('shows a dash, and no month or guesses, on a hold with no month scored yet', () => {
        const { container } = drawHome({ hold: '12m' });

        expect(container.querySelector('.model-newest')).toBeNull();
        expect(container.querySelector('.model-credit')).toHaveTextContent(/^Home values: housing market$/);
        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^–$/);
        expect(daysOf(container)).toHaveTextContent(/^no scored months yet$/);
        expect(container.querySelector('.model-guesses')).toBeNull();
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No month scored yet');
    });

    it('says its newest month without a count where the record gives none, and one ZIP code as one', () => {
        const rows = housingTrackOf();

        rows[rows.length - 1].zips = null;

        expect(drawHome({ rows: rows }).container.querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: February 2027$/);

        rows[rows.length - 1].zips = 1;

        expect(drawHome({ rows: rows }).container.querySelector('.model-newest')).toHaveTextContent(/^Newest scored month: February 2027, 1 ZIP code$/);
    });

    it('reads its loss and months off its track record where the listing gives no holds, with bars while it is on its way', () => {
        const model = housingModelOf({ holds: undefined });
        const loading = drawHome({ model: model, rows: undefined, axis: [] }).container;

        expect(loading.querySelector('.model-score-value .graph-pending-bar')).not.toBeNull();
        expect(daysOf(loading).querySelector('.graph-pending-bar')).not.toBeNull();

        const { container } = drawHome({ model: model });

        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.0042$/);
        expect(daysOf(container)).toHaveTextContent(/^5 months so far$/);
        expect(guessesOf(container)).toEqual([
            '▲ 0.0009 better than no change, 0.0051',
            '▲ 0.0002 better than carried forward, 0.0044',
        ]);
    });

    it('holds bars for its newest month and its guesses while its track record is on its way', () => {
        const { container } = drawHome({ rows: undefined, axis: [] });

        expect(container.querySelector('.model-newest .graph-pending-bar')).not.toBeNull();
        expect(container.querySelectorAll('.model-guesses .graph-pending-bar')).toHaveLength(2);
        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.0042$/);
        expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
    });

    it('leaves its newest month and its guesses out where its track record could not be had', () => {
        const { container } = drawHome({ rows: null, axis: [] });

        expect(container.querySelector('.model-newest')).toBeNull();
        expect(container.querySelector('.model-guesses')).toBeNull();
        expect(container.querySelector('.model-credit')).toHaveTextContent(/^Home values: housing market$/);
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
    });

    it('prints a dash, and says why, where its months are older than the axis', () => {
        const { container } = drawHome({ axis: ['2029-01-01', '2029-02-01'] });

        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 24 months');
    });

    describe('before its first month is scored', () => {
        it('reads New, with a dash over no scored months yet, and no guesses', () => {
            const { container } = drawHome({ model: firstNightOf(), rows: [] });

            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^–$/);
            expect(daysOf(container)).toHaveTextContent(/^no scored months yet$/);
            expect(container.querySelector('.model-guesses')).toBeNull();
        });

        it('says where its numbers will come from, and no month', () => {
            const { container } = drawHome({ model: firstNightOf(), rows: [] });

            expect(container.querySelector('.model-newest')).toBeNull();
            expect(container.querySelector('.model-credit')).toHaveTextContent(/^Home values: housing market$/);
        });

        it('prints a dash for its trend line, titled No month scored yet, with nothing over it', () => {
            const { container } = drawHome({ model: firstNightOf(), rows: [] });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No month scored yet');
            expect(container.querySelector('.model-trend-none')).toHaveTextContent(/^–$/);
            expect(container.querySelector('.model-trend-span')).toBeNull();
        });

        it('holds no bars for a month or its guesses while its track record is on its way, as the listing has none scored', () => {
            const { container } = drawHome({ model: firstNightOf(), rows: undefined, axis: [] });

            expect(container.querySelector('.model-newest')).toBeNull();
            expect(container.querySelector('.model-guesses')).toBeNull();
        });
    });

    describe('its compare box', () => {
        it('is disabled, and says no other model predicts home values, with none ticked', async () => {
            drawHome({ blocked: compareBlocked(housingModelOf(), [], 'loss', [HOUSING_TASK]) });

            const box = screen.getByRole('checkbox', { name: 'Compare tables-housing' });

            expect(box).toBeDisabled();
            expect(box).not.toBeChecked();
            await userEvent.hover(box.parentElement);
            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts home values, so there’s nothing to compare it with\.$/);
        });
    });
});

describe('a daily model\'s row beside them (#350)', () => {
    it('has no newest month, credit or guesses, and its trend line no dots', () => {
        const { container } = draw();

        expect(container.querySelector('.model-newest')).toBeNull();
        expect(container.querySelector('.model-credit')).toBeNull();
        expect(container.querySelector('.model-guesses')).toBeNull();
        expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
        expect(container.querySelector('.model-gap')).toHaveTextContent(/^▲ 0\.060 better than baseline, 1\.660$/);
        expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^20-day average, /);
    });

    it('keeps its trend line\'s room and its box of the day as it was, named by the day', () => {
        const rows = trackOf(10);
        const { container } = draw({ rows: rows });
        const [value] = [...container.querySelectorAll('.recharts-line-curve')].slice(1);

        expect(Number(/^M\s*(-?[\d.]+)/.exec(value.getAttribute('d'))[1])).toBe(4);

        pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

        expect(container.querySelector('.model-trend-tip .model-tip-title')).toHaveTextContent(shortDay(rows[rows.length - 1].day));
        expect([...container.querySelectorAll('.model-trend-tip .model-tip-name')].map((name) => name.textContent)).toEqual(['Loss', 'Baseline']);
    });
});

//
// one of the four Stock moves models on Loss with the 1-day hold (#361), once
// tables-gnn-prices has `count` scored days, as /model's list draws it there
//
function onLoss(name, count, props = {}) {
    const { models, tasks } = pricesListingOf(count);
    const records = pricesRecordsOf(count);

    return draw({
        model: models.find((model) => model.name === name),
        task: tasks[0],
        rows: records[name],
        axis: recentDays(records),
        hold: 1,
        parts: true,
        ...props,
    });
}

const PRICES = 'tables-gnn-prices';
const ONLY = 'Only predicts the size of the move. The loss’s other two parts are the baseline’s.';

//
// a row's cells of loss's parts, by their classes, and each part by its name, its
// value and how it stands
//
const partCellsOf = (container) => [...container.querySelectorAll('.model-part-cells > li')].map((cell) => cell.className);
const partsOfRow = (container) => [...container.querySelectorAll('.model-part-cell:not(.model-part-cell-only)')]
    .map((cell) => ['.model-part-cell-name', '.model-part-cell-value', '.model-gap'].map((each) => cell.querySelector(each).textContent));

describe('tables-gnn-prices\' row on Loss, the one part it predicts (#361)', () => {
    it('says what it predicts in place of the two parts that aren\'t its own, then shows its own', () => {
        const { container } = onLoss(PRICES, 23);

        expect(partCellsOf(container)).toEqual(['model-part-cell model-part-cell-only', 'model-part-cell']);
        expect(container.querySelector('.model-part-cell-only')).toHaveTextContent(ONLY);
        expect(partsOfRow(container)).toEqual([['Size of the move', '0.261', '▲ 0.003 better']]);
        expect(container.querySelector('.model-row')).not.toHaveTextContent('Up or down');
        expect(container.querySelector('.model-row')).not.toHaveTextContent('Beats the average stock');
    });

    it('fills the room as the other Stock moves rows do, under its loss over its days', () => {
        const { container } = onLoss(PRICES, 23);
        const note = container.querySelector('.model-parts-note');

        expect(note).toHaveTextContent(/^Loss 1\.647, part by part, last 20 days$/);
        expect(note).toHaveAccessibleDescription(noteOf('loss'));
        expect(container.querySelector('.model-row')).not.toHaveClass('model-row-centered');
        expect(container.querySelector('.model-part-cells')).not.toHaveClass('model-part-cells-centered');
    });

    it('counts its days so far, with 3 scored', () => {
        const { container } = onLoss(PRICES, 3);

        expect(container.querySelector('.model-parts-note')).toHaveTextContent(/^Loss 1\.647, part by part, 3 days so far$/);
        expect(partsOfRow(container)).toEqual([['Size of the move', '0.261', '▲ 0.003 better']]);
        expect(container.querySelector('.model-part-cell-only')).toHaveTextContent(ONLY);
    });

    it('prints a dash for it before its first scored day, as any row does, and still says what it predicts', () => {
        const { container } = onLoss(PRICES, 0);

        expect(container.querySelector('.model-parts-note')).toHaveTextContent(/^Loss –, part by part, no scored days yet$/);
        expect(partCellsOf(container)).toEqual(['model-part-cell model-part-cell-only', 'model-part-cell']);
        expect(container.querySelector('.model-part-cell-only')).toHaveTextContent(ONLY);
        expect(partsOfRow(container)).toEqual([['Size of the move', '–', '']]);
        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
    });

    it('holds a bar for its one part while its track record is on its way', () => {
        const { container } = onLoss(PRICES, 23, { rows: undefined });

        expect(container.querySelector('.model-part-cell-only')).toHaveTextContent(ONLY);
        expect(container.querySelectorAll('.model-part-cell-value > .graph-pending-bar')).toHaveLength(1);
    });

    it('says why it was taken down without naming the one hold it has', () => {
        const down = (check) => sinceOf(onLoss(PRICES, 23, { model: pricesModelOf({ down: { since: '2027-01-14', reason: 'worse', hold: 1, ...check } }) }).container);

        expect(down({ days: 1, in_a_row: 5 })).toEqual(['Taken down Jan 14', '5 of 6 attempts went live', 'Worse than the baseline 5 scored days in a row.']);
        expect(down({ days: 5, in_a_row: 10 })[2]).toBe('Its 5-day average was worse than the baseline’s 10 days in a row.');
    });
});

describe('the Stock moves models beside it (#361)', () => {
    it('keep their three parts, with no sentence', () => {
        const { container } = onLoss('tables-gnn', 23);

        expect(partCellsOf(container)).toEqual(['model-part-cell', 'model-part-cell', 'model-part-cell']);
        expect(partsOfRow(container)).toEqual([
            ['Up or down', '0.696', '▼ 0.003 worse'],
            ['Beats the average stock', '0.693', 'level'],
            ['Size of the move', '0.262', '▲ 0.002 better'],
        ]);
        expect(container.querySelector('.model-parts-note')).toHaveTextContent(/^Loss 1\.651, part by part, last 20 days$/);
        expect(sinceOf(container)).toEqual(['Live since Sat Jan 16, weekly retrain', '36 of 69 attempts went live']);
    });

    it('still name the hold of the check that took one down', () => {
        const model = { ...pricesListingOf(23).models[0], down: { since: '2027-01-14', reason: 'worse', days: 1, in_a_row: 5, hold: 1 } };

        expect(sinceOf(onLoss('tables-gnn', 23, { model: model }).container)[2]).toBe('Its 1-day hold did worse than the baseline 5 scored days in a row.');
    });
});

describe('tables-minutes\' row on each of its holds (#361)', () => {
    const { models: [model], tasks: [task] } = minutesListingOf();
    const rows = minutesTrackOf();
    const axis = recentDays({ 'tables-minutes': rows });
    const on = (hold, props = {}) => draw({ model: model, task: task, rows: rows, axis: axis, hold: hold, ...props });

    it.each([
        ['5m', '1.385', [['Up or down', '0.692', '▲ 0.001 better'], ['Beats the average stock', '0.693', 'level']]],
        ['15m', '1.388', [['Up or down', '0.694', 'level'], ['Beats the average stock', '0.693', 'level']]],
        ['30m', '1.390', [['Up or down', '0.696', '▼ 0.001 worse'], ['Beats the average stock', '0.693', 'level']]],
    ])('shows loss\'s two parts on %s, from the hold\'s own columns, filling the room as a stock model\'s three do', (hold, loss, parts) => {
        const { container } = on(hold, { parts: true });
        const note = container.querySelector('.model-parts-note');

        expect(partsOfRow(container)).toEqual(parts);
        expect(note).toHaveTextContent(new RegExp(`^Loss ${loss.replace('.', '\\.')}, part by part, 17 days so far$`));
        expect(note).toHaveAccessibleDescription(noteOf('loss', task));
        expect(container.querySelector('.model-part-cell-only')).toBeNull();
        expect(container.querySelector('.model-row')).not.toHaveClass('model-row-centered');
        expect(container.querySelector('.model-part-cells')).not.toHaveClass('model-part-cells-centered');
    });

    it.each([
        ['5m', 'Loss', '1.385'],
        ['15m', 'Loss, 15-minute hold', '1.388'],
        ['30m', 'Loss, 30-minute hold', '1.390'],
    ])('prints its score and its days on %s, naming the hold unless it is the 5-minute one', (hold, named, value) => {
        const { container } = on(hold);

        expect(nameOf(container)).toHaveTextContent(new RegExp(`^${named}:$`));
        expect(container.querySelector('.model-score-value')).toHaveTextContent(value);
        expect(daysOf(container)).toHaveTextContent(/^17 days so far$/);
        expect(screen.getByRole('img', { name: new RegExp(`^tables-minutes's ${named}, 20-day average, `) })).toBeInTheDocument();
    });

    it.each([
        ['5m', 'Loss', 'loss'],
        ['15m', 'Loss, 15-minute hold', 'loss_15m'],
        ['30m', 'Loss, 30-minute hold', 'loss_30m'],
    ])('draws its trend line on %s, the day under the pointer on the same hold', (hold, named, column) => {
        const { container } = on(hold);

        pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

        const newest = rows[rows.length - 1];
        const tip = container.querySelector('.model-trend-tip');

        expect(tip.querySelector('.model-tip-title')).toHaveTextContent(shortDay(newest.day));
        expect([...tip.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
            `${named}${formatScore(newest.average[column], 'loss')}`,
            `Baseline${formatScore(newest.baseline_average[column], 'loss')}`,
        ]);
    });
});

//
// a row of the list of Option pairs (#365), as /model's list draws it, on Top 10
// right and the 20-day hold unless a case says otherwise. On Loss it is handed
// `parts`, as a list of any other task hands its rows there, so the row is seen
// to lay out its own figures
//
function pairsRow(model, props = {}) {
    const score = props.score || 'top10_right';

    return draw({ model: model, task: PAIRS_TASK, score: score, hold: 20, rows: [], parts: score === 'loss', ...props });
}

//
// each option-pairs score as the picker over the list names it
//
const PAIR_LABELS = { top10_right: 'Top 10 right', top10_gain: 'Top 10 gain', top10_wins: 'Top 10 wins', loss: 'Loss' };

//
// a row's line of how its score stands, which ends with the baseline's figure,
// printed as `key` prints
//
const endsWithBaseline = (container, value, key) => {
    const printed = formatScore(value, key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    expect(container.querySelector('.model-cell-score .model-gap')).toHaveTextContent(new RegExp(`, ${printed}$`));
};

describe('an option-pairs model\'s row, from format 13 (#365)', () => {
    //
    // tables-pairs-trained with 24 nights scored on the 20-day hold and the
    // oldest 14 on the 30-day hold: Thu Feb 18, 2027, the day the 24th night's
    // 20-day result and the 14th's 30-day one come in -- see pairsModelOf
    //
    describe('once both its holds are scored', () => {
        holdClockOn(new Date(2027, 1, 18, 12));

        const model = pairsModelOf('tables-pairs-trained', 'both');
        const daysIn = (held) => (held.days < 20 ? `${held.days} ${held.days === 1 ? 'day' : 'days'} so far` : 'last 20 days');

        it('prints Top 10 right to one place over its latest 20 nights, against a coin flip\'s 5', () => {
            const { container } = pairsRow(model);

            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^7\.4$/);
            expect(container.querySelector('.model-cell-score .model-gap')).toHaveTextContent(/^▲ 2\.4 better than baseline, 5\.0$/);
            expect(container.querySelector('.model-cell-score .model-gap')).toHaveClass('model-gap-better');
            expect(daysOf(container)).toHaveTextContent(/^last 20 days$/);
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^Live$/);
        });

        it('prints it on the 30-day hold over the 14 nights scored on it', () => {
            const { container } = pairsRow(model, { hold: 30 });

            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^7\.8$/);
            expect(container.querySelector('.model-cell-score .model-gap')).toHaveTextContent(/^▲ 2\.8 better than baseline, 5\.0$/);
            expect(daysOf(container)).toHaveTextContent(/^14 days so far$/);
        });

        it('links to its pairs page under its description, and to no picks', () => {
            const { container } = pairsRow(model);
            const link = screen.getByRole('link', { name: 'See its pairs ›' });

            expect(link).toHaveAttribute('href', '/model/tables-pairs-trained/pairs');
            expect(link).toHaveClass('model-picks-link');
            expect(link.previousElementSibling).toHaveClass('model-description');
            expect(container.querySelector('.model-cell-model').lastElementChild).toBe(link);
            expect(screen.queryByRole('link', { name: 'See its picks ›' })).toBeNull();
        });

        it('escapes a name the address would read otherwise', () => {
            pairsRow(pairsModelOf('tables-pairs-trained', 'both', { name: 'a b/c' }));

            expect(screen.getByRole('link', { name: 'See its pairs ›' })).toHaveAttribute('href', '/model/a%20b%2Fc/pairs');
        });

        it.each([
            ['retired', { retired: '2027-02-01' }],
            ['taken down', { down: { since: '2027-02-01', reason: 'worse', days: 1, in_a_row: 5, hold: 20 } }],
        ])('has no link to its pairs once %s, as they are not this night\'s', (_, overrides) => {
            pairsRow(pairsModelOf('tables-pairs-trained', 'both', overrides));

            expect(screen.queryByRole('link', { name: 'See its pairs ›' })).toBeNull();
        });

        it('lays Loss out as any other score: its loss in the score\'s place, beside the baseline\'s, and no parts', () => {
            const { container } = pairsRow(model, { score: 'loss' });
            const held = model.holds['20d'];

            expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
            expect(container.querySelector('.model-cell-parts')).toBeNull();
            expect(screen.queryByRole('list', { name: 'Loss, part by part' })).toBeNull();
            expect(container.querySelector('.model-row')).not.toHaveClass('model-row-centered');
            expect(nameOf(container)).toHaveTextContent(/^Loss, 20-day hold:$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(formatScore(held.score.loss, 'loss'));
            endsWithBaseline(container, held.baseline.loss, 'loss');
            expect(daysOf(container)).toHaveTextContent(daysIn(held));
            expect(daysOf(container)).toHaveAccessibleDescription(noteOf('loss', PAIRS_TASK, 20));
        });

        it.each(PAIR_SCORES)('prints %s on the 20-day hold, beside the baseline\'s, its days carrying the task\'s note', (score) => {
            const { container } = pairsRow(model, { score: score });
            const held = model.holds['20d'];

            expect(nameOf(container)).toHaveTextContent(new RegExp(`^${PAIR_LABELS[score]}, 20-day hold:$`));
            expect(container.querySelector('.model-score-value')).toHaveTextContent(formatScore(held.score[score], score));
            endsWithBaseline(container, held.baseline[score], score);
            expect(daysOf(container)).toHaveTextContent(daysIn(held));
            expect(daysOf(container)).toHaveAccessibleDescription(noteOf(score, PAIRS_TASK, 20));
            expect(container.querySelector('.model-cell-parts')).toBeNull();
        });

        it('reads its score, how it stands and its days off the 30-day hold once that is picked', () => {
            const { container } = pairsRow(model, { hold: 30 });
            const held = model.holds['30d'];

            expect(nameOf(container)).toHaveTextContent(/^Top 10 right, 30-day hold:$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(formatScore(held.score.top10_right, 'top10_right'));
            endsWithBaseline(container, held.baseline.top10_right, 'top10_right');
            expect(daysOf(container)).toHaveTextContent(daysIn(held));
            expect(daysOf(container)).toHaveAccessibleDescription(noteOf('top10_right', PAIRS_TASK, 30));
        });

        it('draws its trend line on the hold picked, named with it, and the day under the pointer on that hold', () => {
            const rows = pairsTrackOf('tables-pairs-trained');
            const { container } = pairsRow(model, { rows: rows, axis: recentDays({ a: rows }) });
            const newest = rows[rows.length - 1];

            expect(screen.getByRole('img', { name: /^tables-pairs-trained's Top 10 right, 20-day hold, 20-day average, \w{3} \d+ – \w{3} \d+$/ })).toBeInTheDocument();

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            const tip = container.querySelector('.model-trend-tip');

            expect(tip.querySelector('.model-tip-title')).toHaveTextContent(shortDay(newest.day));
            expect([...tip.querySelectorAll('.model-tip-row')].map((row) => row.textContent)).toEqual([
                `Top 10 right, 20-day hold${formatScore(newest.average.top10_right_20d, 'top10_right')}`,
                `Baseline${formatScore(newest.baseline_average.top10_right_20d, 'top10_right')}`,
            ]);
        });

        it('shows no box over its newest nights on the 30-day hold, whose results are not in yet', () => {
            const rows = pairsTrackOf('tables-pairs-trained');
            const { container } = pairsRow(model, { hold: 30, rows: rows, axis: recentDays({ a: rows }) });

            expect(screen.getByRole('img', { name: /^tables-pairs-trained's Top 10 right, 30-day hold, 20-day average, / })).toBeInTheDocument();

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            expect(container.querySelector('.model-trend-tip')).toBeNull();
        });

        it('says at its foot when its weekly retrain went live, and how many of its attempts did, as any trained model\'s row does', () => {
            expect(sinceOf(pairsRow(model).container)).toEqual(['Live since Tue Dec 15, weekly retrain', '1 of 3 attempts went live']);
        });
    });

    describe('the formula, tables-pairs', () => {
        holdClockOn(new Date(2026, 11, 14, 12));

        const formula = pairsModelOf('tables-pairs', 'none');

        it('counts at its foot the go-live checks it passed, in place of attempts, under when it went live', () => {
            expect(sinceOf(pairsRow(formula).container)).toEqual(['Live since Tue Dec 15, first version', '1 of 1 go-live checks passed']);
        });

        it('has no bell, even for a reader who holds its alarm', () => {
            const { container } = pairsRow(formula, { held: true });

            expect(container.querySelector('.model-bell')).toBeNull();
            expect(screen.queryByRole('link', { name: /^Alarm for/ })).toBeNull();
            expect([...container.querySelector('.model-name-line').children].map((each) => each.classList[0])).toEqual(['model-name', 'model-pill']);
        });

        it('still links to its pairs page, as the trained two do', () => {
            pairsRow(formula);

            expect(screen.getByRole('link', { name: 'See its pairs ›' })).toHaveAttribute('href', '/model/tables-pairs/pairs');
        });

        it.each(['tables-pairs-trained', 'tables-pairs-lstm'])('leaves %s its bell, after its name and status, as it gets new versions', (name) => {
            const { container } = pairsRow(pairsModelOf(name, 'none'), { held: true });

            expect(screen.getByRole('link', { name: `Alarm for ${name}: subscribed` })).toHaveAttribute('href', `/model/${name}/alarm`);
            expect([...container.querySelector('.model-name-line').children].map((each) => each.classList[0])).toEqual(['model-name', 'model-pill', 'control-tray']);
        });
    });

    describe('before a hold\'s first result, on the night it went live', () => {
        holdClockOn(new Date(2026, 11, 14, 12));

        const model = pairsModelOf('tables-pairs', 'none');

        it.each([
            [20, 'First result on Thu, Jan 14'],
            [30, 'First result on Fri, Jan 29'],
        ])('says on the %i-day hold when its first result comes in, in place of its days, with the score\'s note', (hold, line) => {
            const { container } = pairsRow(model, { hold: hold });

            expect(daysOf(container)).toHaveTextContent(new RegExp(`^${line}$`));
            expect(daysOf(container)).toHaveAccessibleDescription(noteOf('top10_right', PAIRS_TASK, hold));
            expect(container.querySelector('.model-score-value')).toHaveTextContent('–');
            expect(container.querySelector('.model-cell-score .model-gap')).toHaveTextContent(/^$/);
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        });

        it('says so on Loss too, in the score\'s place, with no parts', () => {
            const { container } = pairsRow(model, { score: 'loss' });

            expect(container.querySelector('.model-cell-parts')).toBeNull();
            expect(daysOf(container)).toHaveTextContent(/^First result on Thu, Jan 14$/);
        });

        it('draws a dash for its trend line, as any row with no scored day does', () => {
            const { container } = pairsRow(model);

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
        });
    });

    describe('on the day its first 20-day result is due, Thu Jan 14', () => {
        holdClockOn(new Date(2027, 0, 14, 12));

        it('still says it comes in that day', () => {
            expect(daysOf(pairsRow(pairsModelOf('tables-pairs', 'none')).container)).toHaveTextContent(/^First result on Thu, Jan 14$/);
        });
    });

    describe('once the day its first result was due has gone by, Fri Jan 15', () => {
        holdClockOn(new Date(2027, 0, 15, 12));

        const model = pairsModelOf('tables-pairs', 'none');

        it('says it has no scored days yet on that hold, as any row does, rather than a day gone by', () => {
            const { container } = pairsRow(model);

            expect(daysOf(container)).toHaveTextContent(/^no scored days yet$/);
            expect(container).not.toHaveTextContent('First result');
        });

        it('still says when the 30-day hold\'s first comes in', () => {
            expect(daysOf(pairsRow(model, { hold: 30 }).container)).toHaveTextContent(/^First result on Fri, Jan 29$/);
        });
    });

    //
    // tables-pairs-lstm with 10 nights scored on the 20-day hold, Dec 14 to Dec
    // 28: Thu Jan 28, 2027, the day the 10th night's 20-day result comes in, and
    // the day before its first 30-day result
    //
    describe('on the 30-day hold, with 20-day results only', () => {
        holdClockOn(new Date(2027, 0, 28, 12));

        const model = pairsModelOf('tables-pairs-lstm', 'twenty');

        it('says when its first 30-day result comes in, in place of its days, with a dash for its score', () => {
            const { container } = pairsRow(model, { hold: 30 });

            expect(daysOf(container)).toHaveTextContent(/^First result on Fri, Jan 29$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent('–');
            expect(container.querySelector('.model-cell-score .model-gap')).toHaveTextContent(/^$/);
        });

        it('says its days on the 20-day hold, which has results, as any row does', () => {
            const { container } = pairsRow(model);

            expect(daysOf(container)).toHaveTextContent(/^10 days so far$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(formatScore(model.holds['20d'].score.top10_right, 'top10_right'));
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New · day 10 of 20$/);
        });
    });
});

describe('every other model\'s row with a format 13 listing (#365)', () => {
    holdClockOn(new Date(2027, 1, 18, 12));

    //
    // format 13's models that are no option-pairs model's, and format 12's
    // reading of the same listing, without the models' types
    //
    const listing = format13ListingOf();
    const older = format12Of(listing);
    const others = listing.models.filter((model) => !inPairs(model));

    //
    // the row of `model`, of a listing whose tasks are `tasks`, on `score` and
    // `hold`, as /model's list draws it there -- its parts on Loss but for a
    // home-values model's
    //
    function rowOf(tasks, model, score, hold) {
        const task = tasks.find((each) => each.id === model.task);
        const { container, unmount } = draw({
            model: model,
            task: task,
            score: score,
            hold: hold,
            rows: [],
            parts: showsParts(score, task) && !inMonths(task),
        });
        const drawn = container.innerHTML;

        unmount();

        return drawn;
    }

    it('are today\'s nine', () => {
        expect(others.map((model) => model.name).sort()).toEqual([
            'pt-gnn',
            'pt-options',
            'tables-gnn',
            'tables-gnn-prices',
            'tables-gnn-rates',
            'tables-housing',
            'tables-minutes',
            'tables-options',
            'tables-options-rates',
        ]);
    });

    it.each(others.map((model) => [model.name, model]))('draws %s on each of its task\'s scores and holds as with a format 12 listing', (name, model) => {
        const before = older.models.find((each) => each.name === name);
        const task = listing.tasks.find((each) => each.id === model.task);
        const holds = listedHolds(model).map((each) => each.days);

        (holds.length ? holds : [null]).forEach((hold) => {
            scoresFor(task).filter((score) => hasScore(model, score, hold)).forEach((score) => {
                expect(rowOf(listing.tasks, model, score, hold)).toBe(rowOf(older.tasks, before, score, hold));
            });
        });

        expect(rowOf(listing.tasks, model, 'loss', holds.length ? holds[0] : null)).not.toContain('go-live checks');
        expect(rowOf(listing.tasks, model, 'loss', holds.length ? holds[0] : null)).not.toContain('See its pairs');
    });
});

//
// the axis of weeks a list's weather rows share (#370), as the list draws it:
// the Mondays of the last 52 weeks any weather model's summary's trend has
//
function weekAxisOf(trend) {
    return recentDays({ 'linear-flood-alerts': trend }, TREND_WEEKS);
}

//
// a summary's trend, or none for no summary
//
const trendIn = (summary) => (summary && Array.isArray(summary.trend) ? summary.trend : []);

//
// linear-flood-alerts' row (#370), on the weather list's one hold, next week,
// with its summary -- weatherSummaryOf's, of 4 scored weeks, unless a case says
// otherwise -- and no track record, which the list doesn't load for it
//
function drawWeather(props = {}) {
    const summary = 'summary' in props ? props.summary : weatherSummaryOf();

    return draw({
        model: weatherModelOf(),
        task: WEATHER_TASK,
        hold: '2w',
        rows: undefined,
        axis: weekAxisOf(trendIn(summary)),
        ...props,
        summary: summary,
    });
}

//
// linear-flood-alerts with `weeks` scored weeks and a loss of `loss` over them,
// as the listing gives them: on its one hold, and as its own
//
function weatherOf(weeks, loss = 0.912, overrides = {}) {
    const model = weatherModelOf(overrides);
    const held = model.holds['2w'];

    return {
        ...model,
        scored_days: weeks,
        score: { ...model.score, loss: loss },
        holds: { ...model.holds, '2w': { ...held, days: weeks, score: { ...held.score, loss: loss } } },
    };
}

//
// its format 15 summary with NOAA's averages as `noaa` changes them: NOAA's
// loss over the weeks it issued an outlook for, 1.036, how many weeks that is,
// 3, and the model's loss over those same weeks, 0.9247 -- beside the model's
// own average over all 4, 0.912, which the row's loss is
//
function noaaSummaryOf(noaa = {}) {
    const summary = weatherSummaryOf({ noaa: true });

    return { ...summary, averages: { ...summary.averages, noaa: { ...summary.averages.noaa, ...noaa } } };
}

//
// the lines under a row's loss: NOAA's, where it has one, then the baseline's
//
const linesOf = (container) => [...container.querySelectorAll('.model-cell-score .model-gap')];

describe('weeklySpan (#370)', () => {
    it('says each point is a 13-week average, from its trend\'s first Monday to its newest week\'s Sunday', () => {
        expect(weeklySpan(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07'], 13)).toBe('13-week average, Nov 16 – Dec 13');
    });

    it('says one week, Monday to Sunday, across a new year too, of however many weeks it is given', () => {
        expect(weeklySpan(['2026-11-16'], 13)).toBe('13-week average, Nov 16 – Nov 22');
        expect(weeklySpan(['2026-12-28'], 8)).toBe('8-week average, Dec 28 – Jan 3');
    });

    it('says nothing for a trend of no weeks, nor without a number of weeks', () => {
        expect(weeklySpan([], 13)).toBe('');
        expect(weeklySpan(['2026-11-16'], null)).toBe('');
    });
});

describe('a weather model\'s row, from format 14 (#370)', () => {
    describe('its status', () => {
        it('says how far it is through the 13 weeks its summary averages', () => {
            const pill = drawWeather().container.querySelector('.model-pill');

            expect(pill).toHaveTextContent(/^New · week 4 of 13$/);
            expect(pill).toHaveClass('model-pill-new');
        });

        it.each([
            ['on its way', undefined],
            ['not to be had', null],
        ])('reads New alone while its summary is %s', (which, summary) => {
            expect(drawWeather({ summary: summary }).container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        });

        it('reads Live once it has the weeks its summary averages, however many that is', () => {
            const live = drawWeather({ model: weatherOf(13) }).container.querySelector('.model-pill');

            expect(live).toHaveTextContent(/^Live$/);
            expect(live).toHaveClass('model-pill-live');
            expect(drawWeather({ summary: { ...weatherSummaryOf(), average_days: 8 } }).container.querySelector('.model-pill'))
                .toHaveTextContent(/^New · week 4 of 8$/);
        });
    });

    describe('its loss', () => {
        it('prints it to three places over the weeks it takes in, which carry its note', async () => {
            const { container } = drawWeather();

            expect(nameOf(container)).toHaveTextContent(/^Loss:$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
            expect(daysOf(container)).toHaveTextContent(/^4 weeks so far$/);

            await userEvent.hover(daysOf(container));

            expect(await screen.findByRole('tooltip')).toHaveTextContent(WEATHER_LOSS_NOTE);
        });

        it('sets it beside the baseline on the line every row has, and on no other line, without NOAA', () => {
            const { container } = drawWeather();
            const [line] = linesOf(container);

            expect(linesOf(container)).toHaveLength(1);
            expect(line).toHaveTextContent(/^▲ 0\.104 better than baseline, 1\.016$/);
            expect(line.className).toBe('model-gap model-gap-better');
            expect(line.parentElement).toHaveClass('model-cell-score');
            expect(container.querySelector('.model-guesses')).toBeNull();
            expect(container.querySelector('.model-cell-score')).not.toHaveTextContent(/NOAA|usual|last week/);
        });

        it('draws that line just as a daily row with the same loss and baseline draws it', () => {
            const weather = linesOf(drawWeather().container)[0].outerHTML;
            const daily = modelOf();
            const same = modelOf({ score: { ...daily.score, loss: 0.912 }, baseline: { ...daily.baseline, loss: 1.016 } });

            expect(linesOf(draw({ model: same }).container)[0].outerHTML).toBe(weather);
        });

        it('says where it is worse than the baseline, or level with it', () => {
            const [worse] = linesOf(drawWeather({ model: weatherOf(4, 1.1) }).container);

            expect(worse).toHaveTextContent(/^▼ 0\.084 worse than baseline, 1\.016$/);
            expect(worse).toHaveClass('model-gap-worse');

            const [level] = linesOf(drawWeather({ model: weatherOf(4, 1.016) }).container);

            expect(level).toHaveTextContent(/^level with baseline, 1\.016$/);
            expect(level).toHaveClass('model-gap-level');
            expect(level.querySelector('.model-gap-arrow')).toBeNull();
        });
    });

    describe('beside NOAA\'s outlook', () => {
        it('sets it first beside NOAA\'s, where its summary has NOAA\'s loss, from format 15, then the baseline, the arrow alone colored', () => {
            const { container } = drawWeather({ summary: weatherSummaryOf({ noaa: true }) });
            const [noaa, baseline] = linesOf(container);

            //
            // the model's 0.9247 over the 3 weeks NOAA has, against NOAA's 1.036
            //
            expect(linesOf(container)).toHaveLength(2);
            expect(noaa).toHaveTextContent(/^▲ 11% fewer misses than NOAA’s outlook over 3 weeks$/);
            expect(noaa.className).toBe('model-gap model-gap-better');
            expect(noaa.querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
            expect(baseline).toHaveTextContent(/^▲ 0\.104 better than baseline, 1\.016$/);
        });

        it('works its line out from the model\'s loss over the weeks NOAA has, never its own average, either way round', () => {
            //
            // its own 0.912 is under NOAA's 1.036, but over NOAA's weeks it had
            // 1.1: more misses, and the row's loss is still its own
            //
            const { container } = drawWeather({ summary: noaaSummaryOf({ model_loss: 1.1 }) });
            const [noaa, baseline] = linesOf(container);

            expect(noaa).toHaveTextContent(/^▼ 6% more misses than NOAA’s outlook over 3 weeks$/);
            expect(noaa.className).toBe('model-gap model-gap-worse');
            expect(noaa.querySelector('.model-gap-arrow')).toHaveTextContent(/^▼$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
            expect(baseline).toHaveTextContent(/^▲ 0\.104 better than baseline, 1\.016$/);
            expect(container.querySelector('.model-row')).not.toHaveTextContent(/beat/i);
        });

        it('keeps the two lines together in the place the baseline\'s has alone, so a phone\'s card keeps them under the loss', () => {
            const { container } = drawWeather({ summary: weatherSummaryOf({ noaa: true }) });
            const both = container.querySelector('.model-guesses');

            expect(both.parentElement).toHaveClass('model-cell-score');
            expect([...both.children]).toEqual(linesOf(container));
        });

        it('says where it had more misses than NOAA, or as many, over the weeks NOAA\'s averages take in', () => {
            const [worse] = linesOf(drawWeather({ summary: noaaSummaryOf({ loss: 0.85, weeks: 13, model_loss: 0.912 }) }).container);

            expect(worse).toHaveTextContent(/^▼ 7% more misses than NOAA’s outlook over 13 weeks$/);
            expect(worse).toHaveClass('model-gap-worse');
            expect(worse.querySelector('.model-gap-arrow')).toHaveTextContent(/^▼$/);

            const [level] = linesOf(drawWeather({ summary: noaaSummaryOf({ loss: 0.914, model_loss: 0.912 }) }).container);

            expect(level).toHaveTextContent(/^as many misses as NOAA’s outlook over 3 weeks$/);
            expect(level).toHaveClass('model-gap-level');
            expect(level.querySelector('.model-gap-arrow')).toBeNull();

            const [one] = linesOf(drawWeather({ model: weatherOf(1), summary: noaaSummaryOf({ weeks: 1, model_loss: 0.912 }) }).container);

            expect(one).toHaveTextContent(/^▲ 12% fewer misses than NOAA’s outlook over 1 week$/);
        });

        it('says over no number of weeks where NOAA\'s averages give none', () => {
            const [noaa] = linesOf(drawWeather({ summary: noaaSummaryOf({ weeks: null }) }).container);

            expect(noaa).toHaveTextContent(/^▲ 11% fewer misses than NOAA’s outlook$/);
        });

        it.each([
            ['in from format 14, without NOAA\'s', () => weatherSummaryOf()],
            ['in with NOAA\'s averages but no loss of NOAA\'s', () => noaaSummaryOf({ loss: null })],
            ['in with NOAA\'s loss but none of the model\'s over NOAA\'s weeks, beside its own average', () => noaaSummaryOf({ model_loss: null })],
            ['on its way', () => undefined],
            ['not to be had', () => null],
        ])('names no NOAA anywhere in the row while its summary is %s', (which, summaryOf) => {
            const { container } = drawWeather({ summary: summaryOf() });

            expect(linesOf(container)).toHaveLength(1);
            expect(linesOf(container)[0]).toHaveTextContent(/^▲ 0\.104 better than baseline, 1\.016$/);
            expect(container.querySelector('.model-guesses')).toBeNull();
            expect(container.querySelector('.model-row')).not.toHaveTextContent('NOAA');
        });
    });

    describe('the weeks its loss takes in', () => {
        it('says how many as its weeks go by, up to the 13 its summary averages', () => {
            expect(daysOf(drawWeather({ model: weatherOf(1) }).container)).toHaveTextContent(/^1 week so far$/);
            expect(daysOf(drawWeather({ model: weatherOf(4) }).container)).toHaveTextContent(/^4 weeks so far$/);
            expect(daysOf(drawWeather({ model: weatherOf(12) }).container)).toHaveTextContent(/^12 weeks so far$/);
            expect(daysOf(drawWeather({ model: weatherOf(13) }).container)).toHaveTextContent(/^last 13 weeks$/);
            expect(daysOf(drawWeather({ model: weatherOf(20) }).container)).toHaveTextContent(/^last 13 weeks$/);
        });

        it('says the weeks before it retired, once it has', () => {
            const retired = { retired: '2027-01-04' };

            expect(daysOf(drawWeather({ model: weatherOf(1, 0.912, retired) }).container)).toHaveTextContent(/^1 week before retiring$/);
            expect(daysOf(drawWeather({ model: weatherOf(4, 0.912, retired) }).container)).toHaveTextContent(/^4 weeks before retiring$/);
            expect(daysOf(drawWeather({ model: weatherOf(13, 0.912, retired) }).container)).toHaveTextContent(/^last 13 weeks before retiring$/);
        });

        it('reads how many it takes in from its summary, not the site', () => {
            const summary = { ...weatherSummaryOf(), average_days: 8 };

            expect(daysOf(drawWeather({ summary: summary }).container)).toHaveTextContent(/^4 weeks so far$/);
            expect(daysOf(drawWeather({ model: weatherOf(8), summary: summary }).container)).toHaveTextContent(/^last 8 weeks$/);
        });

        it('holds a bar in their place while its summary is on its way, beside its loss and its line from the listing', () => {
            const { container } = drawWeather({ summary: undefined });

            expect(daysOf(container).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(daysOf(container)).toHaveTextContent(/^$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^0\.912$/);
            expect(linesOf(container)[0]).toHaveTextContent(/^▲ 0\.104 better than baseline, 1\.016$/);
        });

        it.each([
            ['could not be had', () => null],
            ['gives no number of them', () => ({ ...weatherSummaryOf(), average_days: null })],
        ])('counts the weeks so far where its summary %s, as its pill reads New', (which, summaryOf) => {
            const { container } = drawWeather({ summary: summaryOf() });

            expect(daysOf(container)).toHaveTextContent(/^4 weeks so far$/);
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
            expect(daysOf(drawWeather({ model: weatherOf(20), summary: summaryOf() }).container)).toHaveTextContent(/^20 weeks so far$/);
        });
    });

    describe('its trend line', () => {
        it('titles it with its summary\'s 13-week average and the weeks of its trend', () => {
            const { container } = drawWeather();

            expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^13-week average, Nov 16 – Dec 13$/);
            expect(screen.getByRole('img', { name: 'linear-flood-alerts\'s Loss, 13-week average, Nov 16 – Dec 13' })).toBeInTheDocument();
        });

        it('titles it with its own trend\'s weeks, on an axis that runs on past them', () => {
            const axis = weekAxisOf(weatherSummaryOf().trend).concat(['2026-12-14']);
            const { container } = drawWeather({ axis: axis });

            expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^13-week average, Nov 16 – Dec 13$/);
            expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(4);
        });

        it('draws its 13-week average in the line\'s blue with a dot on each week, beside the baseline\'s, dashed', () => {
            const { container } = drawWeather();
            const colors = chartColors('light');
            const [baseline, value] = container.querySelectorAll('.recharts-line-curve');
            const dots = container.querySelectorAll('.recharts-line-dot');

            expect(value).toHaveAttribute('stroke', colors.better);
            expect(value).not.toHaveAttribute('stroke-dasharray');
            expect(baseline).toHaveAttribute('stroke', colors.baseline);
            expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
            expect(dots).toHaveLength(4);
            dots.forEach((dot) => {
                expect(dot).toHaveAttribute('r', '3');
                expect(dot).toHaveAttribute('fill', colors.better);
            });
        });

        it('draws a lower average higher, clear of the box\'s edges', () => {
            const { container } = drawWeather();
            const heights = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => Number(dot.getAttribute('cy')));
            const lefts = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => Number(dot.getAttribute('cx')));

            //
            // 0.981, 0.9275, 0.9307 and 0.912: the newest the highest, then the
            // second, the third and the first
            //
            expect(heights[3]).toBeLessThan(heights[1]);
            expect(heights[1]).toBeLessThan(heights[2]);
            expect(heights[2]).toBeLessThan(heights[0]);
            expect(Math.min(...heights)).toBeGreaterThan(5);
            expect(Math.max(...heights)).toBeLessThan(39);
            expect(lefts[0]).toBe(8);
            expect(lefts[lefts.length - 1]).toBe(124);
        });

        it('names the week under the pointer, Monday to Sunday, its average and the baseline\'s', () => {
            const { container } = drawWeather();

            pointAt(container.querySelector('.recharts-wrapper'), 124, 18);

            const tip = container.querySelector('.model-trend-tip');
            const named = [...tip.querySelectorAll('.model-tip-row')].map((row) => [
                row.querySelector('.model-tip-name').textContent,
                row.querySelector('.model-tip-value').textContent,
            ]);

            expect(tip.querySelector('.model-tip-title')).toHaveTextContent(/^Dec 7 – Dec 13$/);
            expect(named).toEqual([['Loss', '0.912'], ['Baseline', '1.016']]);
        });

        it('gives the baseline\'s line a dot of its own where its trend has a single week', () => {
            const summary = weatherSummaryOf();
            const { container } = drawWeather({ model: weatherOf(1), summary: { ...summary, trend: summary.trend.slice(0, 1) } });
            const colors = chartColors('light');
            const fills = [...container.querySelectorAll('.recharts-line-dot')].map((dot) => dot.getAttribute('fill'));

            expect(fills).toEqual([colors.baseline, colors.better]);
            expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^13-week average, Nov 16 – Nov 22$/);
        });

        it('has no title, and names only its score, where its summary gives no number of weeks', () => {
            const { container } = drawWeather({ summary: { ...weatherSummaryOf(), average_days: null } });

            expect(container.querySelector('.model-trend-span')).toBeNull();
            expect(screen.getByRole('img', { name: 'linear-flood-alerts\'s Loss' })).toBeInTheDocument();
        });

        it('holds its place while its summary is on its way, with no title over it', () => {
            const { container } = drawWeather({ summary: undefined, axis: [] });

            expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
            expect(container.querySelector('.model-trend-span')).toBeNull();
        });

        it('prints a dash, and says why, with no title over it, where its summary could not be had', () => {
            const { container } = drawWeather({ summary: null, axis: [] });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(container.querySelector('.model-trend-span')).toBeNull();
        });

        it('prints a dash, and says why, where its weeks are older than the axis', () => {
            const { container } = drawWeather({ axis: ['2028-01-03', '2028-01-10'] });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 52 weeks');
        });

        it('draws nothing from a track record handed it: its figures are the listing\'s and its summary\'s', () => {
            const drawn = (props) => drawWeather(props).container.innerHTML.replace(/recharts\d+-clip/g, 'clip');

            expect(drawn({ rows: weatherTrackOf() })).toBe(drawn({}));
        });
    });

    describe('under its description', () => {
        it('links to the table of each state\'s predictions on its page', () => {
            const { container } = drawWeather();
            const link = screen.getByRole('link', { name: 'See each state’s predictions ›' });

            expect(link).toHaveAttribute('href', '/model/linear-flood-alerts#model-states');
            expect(link).toHaveClass('model-picks-link');
            expect(container.querySelector('.model-description').nextElementSibling).toBe(link);
        });

        it.each([
            ['retired', { retired: '2027-01-04' }],
            ['taken down', { down: { since: '2026-12-15', days: 1, in_a_row: 5 } }],
        ])('has no link to the states\' predictions once it is %s', (which, overrides) => {
            drawWeather({ model: weatherModelOf(overrides) });

            expect(screen.queryByRole('link', { name: /See each state/ })).toBeNull();
        });

        it('says its newest scored week, Monday to Sunday, from its summary\'s trend, under the link', () => {
            const { container } = drawWeather();
            const cell = container.querySelector('.model-cell-model');

            expect(cell.querySelector('.model-picks-link').nextElementSibling).toHaveClass('model-newest');
            expect(cell.querySelector('.model-newest')).toHaveTextContent(/^Newest scored week: Dec 7 – Dec 13$/);
            expect(cell.querySelector('.model-newest').nextElementSibling).toBeNull();
            expect(cell.querySelector('.model-credit')).toBeNull();
        });

        it('holds a bar for its newest week while its summary is on its way', () => {
            const { container } = drawWeather({ summary: undefined });

            expect(container.querySelector('.model-newest .graph-pending-bar')).not.toBeNull();
        });

        it('says no newest week where its summary could not be had', () => {
            expect(drawWeather({ summary: null }).container.querySelector('.model-newest')).toBeNull();
        });

        it('reads a summary with no trend, which no worker hands, as one with no week scored', () => {
            const { container } = drawWeather({ summary: { ...weatherSummaryOf(), trend: undefined } });

            expect(container.querySelector('.model-newest')).toBeNull();
            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No week scored yet');
        });
    });

    it('shows no loss parts, whatever the list shows', () => {
        const { container } = drawWeather({ parts: true });

        expect(container.querySelector('.model-cell-parts')).toBeNull();
        expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
    });

    it('is drawn alike with no hold handed it', () => {
        //
        // the row as drawn, but for the id recharts gives each chart's clip path
        //
        const drawn = (props) => drawWeather(props).container.innerHTML.replace(/recharts\d+-clip/g, 'clip');

        expect(drawn({ hold: null })).toBe(drawn({}));
    });

    describe('before its first week is scored', () => {
        //
        // linear-flood-alerts on its first Monday night: nothing scored in the
        // listing, and its summary's averages and trend empty
        //
        const nothing = (scores) => Object.fromEntries(Object.keys(scores).map((key) => [key, null]));

        function firstNight() {
            const model = weatherModelOf();

            return {
                ...model,
                scored_days: 0,
                score: nothing(model.score),
                baseline: nothing(model.baseline),
                holds: { '2w': { days: 0, score: nothing(model.score), baseline: nothing(model.baseline) } },
            };
        }

        function firstSummary() {
            const summary = weatherSummaryOf();

            return { ...summary, averages: { ...nothing(summary.averages), days: 0 }, trend: [] };
        }

        it('reads New, with a dash over no scored weeks yet, an empty line for the baseline, and no newest week', () => {
            const { container } = drawWeather({ model: firstNight(), summary: firstSummary() });

            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^–$/);
            expect(daysOf(container)).toHaveTextContent(/^no scored weeks yet$/);
            expect(linesOf(container).map((line) => line.textContent)).toEqual(['']);
            expect(container.querySelector('.model-newest')).toBeNull();
        });

        it('prints a dash for its trend line, titled No week scored yet, with nothing over it', () => {
            const { container } = drawWeather({ model: firstNight(), summary: firstSummary() });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No week scored yet');
            expect(container.querySelector('.model-trend-span')).toBeNull();
        });

        it('holds no bar for a week or its weeks while its summary is on its way, as the listing has none scored', () => {
            const { container } = drawWeather({ model: firstNight(), summary: undefined });

            expect(container.querySelector('.model-newest')).toBeNull();
            expect(daysOf(container)).toHaveTextContent(/^no scored weeks yet$/);
            expect(daysOf(container).querySelector('.graph-pending-bar')).toBeNull();
        });

        it('still links to the states\' predictions, which its page has from its first night', () => {
            drawWeather({ model: firstNight(), summary: firstSummary() });

            expect(screen.getByRole('link', { name: 'See each state’s predictions ›' })).toHaveAttribute('href', '/model/linear-flood-alerts#model-states');
        });
    });

    describe('its compare box', () => {
        it('is disabled, and says no other model predicts weather alerts, with none ticked', async () => {
            drawWeather({ blocked: compareBlocked(weatherModelOf(), [], 'loss', [WEATHER_TASK]) });

            const box = screen.getByRole('checkbox', { name: 'Compare linear-flood-alerts' });

            expect(box).toBeDisabled();
            expect(box).not.toBeChecked();
            await userEvent.hover(box.parentElement);
            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts weather alerts, so there’s nothing to compare it with\.$/);
        });
    });
});

describe('every other model\'s row with a format 14 listing (#370)', () => {
    holdClockOn(new Date(2027, 1, 18, 12));

    //
    // format 14's finance models, and format 13's reading of the same listing,
    // without their categories
    //
    const listing = format14ListingOf();
    const older = format13Of(listing);
    const others = listing.models.filter((model) => !inWeeks(model));

    //
    // the row of `model`, of `listing`, on `score` and `hold`, as /model's list
    // draws it there, with its category's badge as the listing names it: its
    // badge's words, and the row without it
    //
    function rowOf(of, model, score, hold) {
        const task = of.tasks.find((each) => each.id === model.task);
        const { container, unmount } = draw({
            model: model,
            task: task,
            score: score,
            hold: hold,
            rows: [],
            parts: showsParts(score, task) && !inMonths(task),
            category: categoryOf(model, of),
        });
        const pill = container.querySelector('.model-pill-category');
        const badge = pill ? pill.textContent : null;

        if (pill) {
            pill.remove();
        }

        const drawn = container.innerHTML;

        unmount();

        return { badge: badge, drawn: drawn };
    }

    it('are format 13\'s twelve', () => {
        expect(others).toHaveLength(12);
        expect(others.map((model) => model.name).sort()).toEqual(older.models.map((model) => model.name).sort());
    });

    it.each(others.map((model) => [model.name, model]))('draws %s with a Finance badge, and otherwise as with a format 13 listing', (name, model) => {
        const before = older.models.find((each) => each.name === name);
        const task = listing.tasks.find((each) => each.id === model.task);
        const holds = listedHolds(model).map((each) => each.days);

        (holds.length ? holds : [null]).forEach((hold) => {
            scoresFor(task).filter((score) => hasScore(model, score, hold)).forEach((score) => {
                const now = rowOf(listing, model, score, hold);
                const then = rowOf(older, before, score, hold);

                expect(now.badge).toBe('Finance');
                expect(then.badge).toBeNull();
                expect(now.drawn).toBe(then.drawn);
            });
        });
    });
});

//
// the axis of days a list's daily rows share (#376), as the list draws it with a
// refiner model's row among them: the newest 60 days any of their trend lines
// has -- with refinerSummaryOf's alone, its 60 scored nights, Feb 26 to May 21,
// 2027
//
function refinerAxisOf(summary) {
    return recentDays({ 'mlp-refinery-floods': refinerTrend(summary) || [] });
}

//
// mlp-refinery-floods' row (#376), or that of the model a case hands it, on the
// Refiner moves list's one score, up/down accuracy, and its one hold, 20 days:
// with its summary -- refinerSummaryOf's, its newest 60 scored nights, unless a
// case says otherwise -- and its track record, which the list loads for the
// comparison. Each is the model's own unless the case hands it one, so a case
// can draw a model the fixtures have no reports of, by handing it a real
// refiner's
//
function drawRefiner(props = {}) {
    const model = props.model || refinerModelOf();
    const summary = 'summary' in props ? props.summary : refinerSummaryOf(model.name);
    const rows = 'rows' in props ? props.rows : refinerTrackOf(model.name);

    return draw({
        task: REFINER_TASK,
        score: 'acc_up',
        hold: 20,
        axis: refinerAxisOf(summary),
        ...props,
        model: model,
        summary: summary,
        rows: rows,
    });
}

//
// mlp-refinery-floods with `nights` scored nights and an up/down accuracy of
// `accuracy` over its newest 20 of them, as the listing gives them: on its one
// hold, and as its own -- beside always calling up's 65.0%
//
function refinerOf(nights, accuracy = 0.675) {
    const model = refinerModelOf();
    const held = model.holds['20d'];

    return {
        ...model,
        scored_days: nights,
        score: { ...model.score, acc_up: accuracy },
        holds: { ...model.holds, '20d': { ...held, days: nights, score: { ...held.score, acc_up: accuracy } } },
    };
}

//
// what its note says before its first result: when that comes in, and why then
//
const FIRST_NOTE = `${REFINER_NOTE} Each night’s call is scored once its 20 trading days are over: the first, made Mon, Dec 21, on Fri, Jan 22.`;

describe('a Refiner moves model\'s row, from format 16 (#376)', () => {
    const [MLP, GNN] = REFINER_MODELS;

    describe('its up/down accuracy', () => {
        it('prints the listing\'s, on its one hold, as a percent over the last 20 days, which carry its note', async () => {
            const { container } = drawRefiner();

            expect(nameOf(container)).toHaveTextContent(/^Up\/down accuracy, 20-day hold:$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
            expect(daysOf(container)).toHaveTextContent(/^last 20 days$/);
            expect(daysOf(container)).toHaveAccessibleDescription(REFINER_NOTE);

            await userEvent.hover(daysOf(container));

            expect(await screen.findByRole('tooltip')).toHaveTextContent(REFINER_NOTE);
        });

        it('sets it beside always calling up, by that name, on the one line under it', () => {
            const mlp = drawRefiner().container;
            const gnn = drawRefiner({ model: refinerModelOf(GNN) }).container;

            expect(linesOf(mlp)).toHaveLength(1);
            expect(linesOf(mlp)[0]).toHaveTextContent(/^▲ 2\.5 pts better than always up, 65\.0%$/);
            expect(linesOf(mlp)[0]).toHaveClass('model-gap-better');
            expect(linesOf(mlp)[0].querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
            expect(gnn.querySelector('.model-score-value')).toHaveTextContent(/^75\.0%$/);
            expect(linesOf(gnn)[0]).toHaveTextContent(/^▲ 40\.0 pts better than always up, 35\.0%$/);
            expect(mlp.querySelector('.model-cell-score')).not.toHaveTextContent('baseline');
        });

        it('says when it is worse than always up, or level with it', () => {
            const worse = linesOf(drawRefiner({ model: refinerOf(105, 0.6) }).container)[0];
            const level = linesOf(drawRefiner({ model: refinerOf(105, 0.65) }).container)[0];

            expect(worse).toHaveTextContent(/^▼ 5\.0 pts worse than always up, 65\.0%$/);
            expect(worse).toHaveClass('model-gap-worse');
            expect(level).toHaveTextContent(/^level with always up, 65\.0%$/);
            expect(level.querySelector('.model-gap-arrow')).toBeNull();
        });

        it('counts its scored nights while it has fewer than the 20 its score averages, as its pill does', () => {
            const { container } = drawRefiner({ model: refinerOf(5) });

            expect(daysOf(container)).toHaveTextContent(/^5 days so far$/);
            expect(daysOf(container)).toHaveAccessibleDescription(REFINER_NOTE);
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^New · day 5 of 20$/);
            expect(container.querySelector('.model-pill')).toHaveClass('model-pill-new');
        });

        it('reads Live, over the last 20 days, from its 20th scored night', () => {
            const { container } = drawRefiner({ model: refinerOf(20) });

            expect(daysOf(container)).toHaveTextContent(/^last 20 days$/);
            expect(container.querySelector('.model-pill')).toHaveTextContent(/^Live$/);
            expect(container.querySelector('.model-pill')).toHaveClass('model-pill-live');
        });

        it('draws its figures from the listing and its summary alone, whatever its track record', () => {
            //
            // the row as drawn, but for the id recharts gives each chart's clip path
            //
            const drawn = (props) => drawRefiner(props).container.innerHTML.replace(/recharts\d+-clip/g, 'clip');

            expect(drawn({ rows: undefined })).toBe(drawn({}));
            expect(drawn({ rows: null })).toBe(drawn({}));
            expect(drawn({ rows: [] })).toBe(drawn({}));
        });

        it('is laid out as a stock model\'s row, with no loss parts', () => {
            const { container } = drawRefiner({ parts: true });

            expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
        });

        it('says when its live version went live, a monthly retrain, and that all 7 attempts did', () => {
            expect(sinceOf(drawRefiner().container)).toEqual(['Live since Wed Jun 2, monthly retrain', '7 of 7 attempts went live']);
        });

        it('names the date the listing says its first version went live, a week after the day it was built from (#384)', () => {
            const model = refinerModelOf(MLP, { results: false });
            const live = { ...model.live, since: '2026-12-11', went_live_on: '2026-12-18', kind: 'first' };

            expect(sinceOf(drawRefiner({ model: { ...model, live: live } }).container)[0]).toBe('Live since Fri Dec 18, first version');
        });
    });

    describe('its name line', () => {
        it('has its type\'s and its category\'s pills, as the listing names them, then its bell, rung in green for a reader subscribed', () => {
            const listing = format16ListingOf();
            const model = refinerModelOf();
            const { container } = drawRefiner({ type: modelTypeName(model, listing), category: categoryOf(model, listing), held: true });

            expect([...container.querySelector('.model-name-line').children].map((part) => part.className)).toEqual([
                'model-name',
                'model-pill model-pill-live',
                'model-pill model-pill-type',
                'model-pill model-pill-category model-pill-finance',
                'control-tray model-bell',
            ]);
            expect(container.querySelector('.model-pill-type')).toHaveTextContent(/^MLP$/);
            expect(container.querySelector('.model-pill-category')).toHaveTextContent(/^Finance$/);
            expect(screen.getByRole('link', { name: `Alarm for ${MLP}: subscribed` })).toHaveAttribute('href', `/model/${MLP}/alarm`);
            expect(container.querySelector('.model-name-line .model-bell svg')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
            expect(container.querySelector('.model-name-line .model-bell svg')).toHaveClass('subscribed');
        });

        it.each([
            ['new', () => refinerModelOf(MLP, { results: false })],
            ['live', () => refinerModelOf(GNN)],
            ['taken down', () => refinerModelOf(MLP, { down: { since: '2027-06-10', days: 1, in_a_row: 5 } })],
        ])('has its bell while it is %s, plain for a reader who holds nothing, last on its name\'s line', (which, modelOf) => {
            const model = modelOf();
            const { container } = drawRefiner({ model: model });
            const line = container.querySelector('.model-name-line');

            expect(screen.getByRole('link', { name: `Alarm for ${model.name}` })).toHaveAttribute('href', `/model/${model.name}/alarm`);
            expect(line.lastElementChild).toHaveClass('control-tray', 'model-bell');
            expect(line.querySelector('.model-bell svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
            expect(line.querySelector('.model-bell svg')).not.toHaveClass('subscribed');
        });

        it('has none once it has retired, as any retired model', () => {
            const { container } = drawRefiner({ model: refinerModelOf(GNN, { retired: '2027-08-02' }), held: true });

            expect(container.querySelector('.model-bell')).toBeNull();
            expect(screen.queryByRole('link', { name: /^Alarm for / })).toBeNull();
        });
    });

    describe('under its description', () => {
        it.each(REFINER_MODELS)('links %s to its calls on its page', (name) => {
            const { container } = drawRefiner({ model: refinerModelOf(name) });
            const link = screen.getByRole('link', { name: 'See its calls ›' });

            expect(link).toHaveAttribute('href', `/model/${name}#calls`);
            expect(link).toHaveClass('model-picks-link');
            expect(container.querySelector('.model-description').nextElementSibling).toBe(link);
            expect(container.querySelector('.model-cell-model').lastElementChild).toBe(link);
        });

        it('escapes a name the address would read otherwise', () => {
            drawRefiner({ model: refinerModelOf(MLP, { name: 'a b/c' }), rows: refinerTrackOf(MLP), summary: refinerSummaryOf(MLP) });

            expect(screen.getByRole('link', { name: 'See its calls ›' })).toHaveAttribute('href', '/model/a%20b%2Fc#calls');
        });

        it.each([
            ['retired', { retired: '2027-06-10' }],
            ['taken down', { down: { since: '2027-06-10', days: 1, in_a_row: 5 } }],
        ])('has no link to its calls once it is %s', (which, overrides) => {
            drawRefiner({ model: refinerModelOf(MLP, overrides) });

            expect(screen.queryByRole('link', { name: /See its calls/ })).toBeNull();
        });
    });

    describe('its trend line', () => {
        it('titles it with the 20-day average over the days every daily row\'s line shares', () => {
            const { container } = drawRefiner();

            expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^20-day average, Feb 26 – May 21$/);
            expect(screen.getByRole('img', { name: 'mlp-refinery-floods\'s Up/down accuracy, 20-day average, Feb 26 – May 21' })).toBeInTheDocument();
        });

        it('draws its 20-night average beside always up\'s, dashed', () => {
            const { container } = drawRefiner();
            const colors = chartColors('light');
            const [baseline, value] = container.querySelectorAll('.recharts-line-curve');

            expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
            expect(value).toHaveAttribute('stroke', colors.better);
            expect(value).not.toHaveAttribute('stroke-dasharray');
            expect(baseline).toHaveAttribute('stroke', colors.baseline);
            expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        });

        it('names the night under the pointer, its average and always up\'s', () => {
            const { container } = drawRefiner();

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            const tip = container.querySelector('.model-trend-tip');
            const named = [...tip.querySelectorAll('.model-tip-row')].map((row) => [
                row.querySelector('.model-tip-name').textContent,
                row.querySelector('.model-tip-value').textContent,
            ]);

            expect(tip.querySelector('.model-tip-title')).toHaveTextContent(/^May 21$/);
            expect(named).toEqual([['Up/down accuracy', '67.5%'], ['Always up', '65.0%']]);
        });

        it('draws its summary\'s trend, not its track record\'s averages', () => {
            const summary = refinerSummaryOf();
            const newest = summary.trend.length - 1;
            const trend = summary.trend.map((point, at) => (at === newest ? { ...point, acc_up: 0.7, baseline_acc_up: 0.6 } : point));
            const { container } = drawRefiner({ summary: { ...summary, trend: trend } });

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            expect([...container.querySelectorAll('.model-trend-tip .model-tip-value')].map((value) => value.textContent)).toEqual(['70.0%', '60.0%']);
        });

        it('holds its place while its summary is on its way, under the days the other rows\' lines span', () => {
            const { container } = drawRefiner({ summary: undefined, axis: refinerAxisOf(refinerSummaryOf()) });

            expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
            expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^20-day average, Feb 26 – May 21$/);
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
        });

        it('prints a dash, and says why, where its summary could not be had', () => {
            const { container } = drawRefiner({ summary: null });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
            expect(container.querySelector('.model-trend-span')).toBeNull();
            expect(container.querySelector('.model-score-value')).toHaveTextContent(/^67\.5%$/);
        });

        it('prints a dash, and says why, where its nights are older than the axis', () => {
            const { container } = drawRefiner({ axis: ['2027-06-01', '2027-06-02'] });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
        });

        it.each([
            ['no night', []],
            ['no trend at all', undefined],
        ])('prints a dash titled No night scored yet where its summary has %s', (which, trend) => {
            const { container } = drawRefiner({ summary: { ...refinerSummaryOf(), trend: trend }, axis: recentDays({ a: trackOf(10) }) });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No night scored yet');
        });
    });

    describe('its compare box', () => {
        it('ticks the model for the comparison, as any daily model\'s', async () => {
            const { onPick } = drawRefiner();
            const box = screen.getByRole('checkbox', { name: 'Compare mlp-refinery-floods' });

            expect(box).not.toBeDisabled();

            await userEvent.click(box);

            expect(onPick).toHaveBeenCalledWith(refinerModelOf());
        });
    });
});

describe('a Refiner moves model\'s row before its first result, the morning after its first night, Tue Dec 22, 2026 (#376)', () => {
    holdClockOn(new Date(2026, 11, 22, 12));

    //
    // mlp-refinery-floods the morning after its first night, Mon Dec 21: no
    // night scored in the listing, and its summary's averages and trend empty,
    // on an axis the other daily rows' lines span
    //
    const drawFirst = (props = {}) => drawRefiner({
        model: refinerModelOf('mlp-refinery-floods', { results: false }),
        summary: refinerSummaryOf('mlp-refinery-floods', { results: false }),
        rows: [],
        axis: recentDays({ a: trackOf(10) }),
        ...props,
    });

    it('prints a dash, and in place of its days, when its first result comes in: the sell day of its first night', () => {
        const { container } = drawFirst();

        expect(firstCallResult(refinerModelOf('mlp-refinery-floods', { results: false }))).toBe('2027-01-22');
        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^–$/);
        expect(daysOf(container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
        expect(linesOf(container).map((line) => line.textContent)).toEqual(['']);
        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        expect(sinceOf(container)).toEqual(['Live since Tue Dec 22, first version', '1 of 1 attempts went live']);
    });

    it('says in its note when its first result comes in, and why then', async () => {
        const { container } = drawFirst();

        expect(daysOf(container)).toHaveAccessibleDescription(FIRST_NOTE);

        await userEvent.hover(daysOf(container));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(FIRST_NOTE);
    });

    it.each([
        ['Loss', 'loss', REFINER_LOSS_NOTE],
        ['Up/down AUC', 'auc_up', REFINER_AUC_NOTE],
    ])('says the same on %s, after that score\'s note, with a dash, no gap line and a dash for its trend line', (label, score, note) => {
        const { container } = drawFirst({ score: score });

        expect(container.querySelector('.model-score-value')).toHaveTextContent(/^–$/);
        expect(linesOf(container).map((line) => line.textContent)).toEqual(['']);
        expect(daysOf(container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
        expect(daysOf(container)).toHaveAccessibleDescription(FIRST_NOTE.replace(REFINER_NOTE, note));
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No night scored yet');
    });

    it('prints a dash for its trend line, titled No night scored yet, under the days the other rows\' lines span', () => {
        const { container } = drawFirst();

        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No night scored yet');
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^20-day average, /);
    });

    it('still links to its calls, which its page has from its first night', () => {
        drawFirst();

        expect(screen.getByRole('link', { name: 'See its calls ›' })).toHaveAttribute('href', '/model/mlp-refinery-floods#calls');
    });

    it('says so whether or not its summary is in', () => {
        expect(daysOf(drawFirst({ summary: undefined }).container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
        expect(daysOf(drawFirst({ summary: null }).container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
    });

    it('counts its first night from its live version\'s where the listing gives no day it started', () => {
        const { container } = drawFirst({ model: refinerModelOf('mlp-refinery-floods', { results: false, started: null }) });

        expect(daysOf(container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
        expect(daysOf(container)).toHaveAccessibleDescription(FIRST_NOTE);
    });

    it('says it has no scored days yet, with its note alone, where it has no first night: no day it started, and no live version', () => {
        const model = refinerModelOf('mlp-refinery-floods', { results: false, started: null, live: { since: null, kind: null } });
        const { container } = drawFirst({ model: model });

        expect(firstCallResult(model)).toBeNull();
        expect(daysOf(container)).toHaveTextContent(/^no scored days yet$/);
        expect(daysOf(container)).toHaveAccessibleDescription(REFINER_NOTE);
        expect(sinceOf(container)).toEqual(['No live version yet', '1 of 1 attempts went live']);
    });
});

describe('a Refiner moves model\'s row on the day its first result is due, Fri Jan 22, 2027 (#376)', () => {
    holdClockOn(new Date(2027, 0, 22, 12));

    it('still says it comes in that day, and why', () => {
        const { container } = drawRefiner({
            model: refinerModelOf('mlp-refinery-floods', { results: false }),
            summary: refinerSummaryOf('mlp-refinery-floods', { results: false }),
        });

        expect(daysOf(container)).toHaveTextContent(/^First result on Fri, Jan 22$/);
        expect(daysOf(container)).toHaveAccessibleDescription(FIRST_NOTE);
    });
});

describe('a Refiner moves model\'s row once the day its first result was due has gone by with none, Mon Jan 25, 2027 (#376)', () => {
    holdClockOn(new Date(2027, 0, 25, 12));

    it('says it has no scored days yet, as any row does, and its note drops when the first comes in', () => {
        const { container } = drawRefiner({
            model: refinerModelOf('mlp-refinery-floods', { results: false }),
            summary: refinerSummaryOf('mlp-refinery-floods', { results: false }),
        });

        expect(daysOf(container)).toHaveTextContent(/^no scored days yet$/);
        expect(daysOf(container)).toHaveAccessibleDescription(REFINER_NOTE);
        expect(container).not.toHaveTextContent('First result');
    });
});

//
// each refiner model's loss and Up/down AUC over its newest 20 scored nights,
// beside the same model's without the floods, as a format 17 listing gives them
// (#376): on the model alone, its one hold giving Up/down accuracy alone, as
// format 16's does
//
const FLOOD_FIGURES = {
    'mlp-refinery-floods': { score: { loss: 0.688, auc_up: 0.571 }, baseline: { loss: 0.692, auc_up: 0.538 } },
    'gnn-refinery-floods': { score: { loss: 0.695, auc_up: 0.552 }, baseline: { loss: 0.691, auc_up: 0.561 } },
};

//
// mlp-refinery-floods, or `name`, as a format 17 listing gives it (#376):
// refinerModelOf's, with FLOOD_FIGURES' loss and Up/down AUC. `overrides` take
// the place of any field
//
function floodModelOf(name = REFINER_MODELS[0], overrides = {}) {
    const listed = refinerModelOf(name);
    const { score, baseline } = FLOOD_FIGURES[name];

    return refinerModelOf(name, { score: { ...listed.score, ...score }, baseline: { ...listed.baseline, ...baseline }, ...overrides });
}

//
// `name`'s summary as format 17 gives it (#376): refinerSummaryOf's, each night
// of its trend with its loss and Up/down AUC beside the same model's without
// the floods -- FLOOD_FIGURES' on its newest, May 21, and its own a
// ten-thousandth worse on each night before
//
function floodSummaryOf(name = REFINER_MODELS[0]) {
    const summary = refinerSummaryOf(name);
    const { score, baseline } = FLOOD_FIGURES[name];
    const newest = summary.trend.length - 1;

    return {
        ...summary,
        trend: summary.trend.map((point, at) => ({
            ...point,
            loss: score.loss + (newest - at) / 10000,
            auc_up: score.auc_up - (newest - at) / 10000,
            baseline_loss: baseline.loss,
            baseline_auc_up: baseline.auc_up,
        })),
    };
}

//
// `name`'s row on `score` from a format 17 listing and summary (#376) -- see
// drawRefiner, which `props` go to
//
function drawFlood(score, name = REFINER_MODELS[0], props = {}) {
    return drawRefiner({ model: floodModelOf(name), summary: floodSummaryOf(name), score: score, ...props });
}

//
// what a row's score cell reads (#376): its figure, the days under it, and its
// gap line
//
const figuresOf = (container) => [
    container.querySelector('.model-score-value').textContent,
    daysOf(container).textContent,
    linesOf(container).map((line) => line.textContent).join(''),
];

//
// the box over a row's trend line at its newest night (#376): its title, then
// each line's name and number
//
function newestTip(container) {
    pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

    const tip = container.querySelector('.model-trend-tip');

    return [tip.querySelector('.model-tip-title').textContent].concat([...tip.querySelectorAll('.model-tip-row')].map((row) => [
        row.querySelector('.model-tip-name').textContent,
        row.querySelector('.model-tip-value').textContent,
    ]));
}

describe('a Refiner moves model\'s row on each of its three scores, Loss and Up/down AUC from format 17 (#376)', () => {
    const [MLP, GNN] = REFINER_MODELS;
    const NOTES = { loss: REFINER_LOSS_NOTE, auc_up: REFINER_AUC_NOTE, acc_up: REFINER_NOTE };

    it.each([
        ['Loss', 'loss', '0.688', '▲ 0.004 better than without the floods, 0.692'],
        ['Up/down AUC', 'auc_up', '0.571', '▲ 0.033 better than without the floods, 0.538'],
        ['Up/down accuracy', 'acc_up', '67.5%', '▲ 2.5 pts better than always up, 65.0%'],
    ])('prints its %s over the last 20 days, which carry that score\'s note, beside its baseline by name', async (label, score, figure, gap) => {
        const { container } = drawFlood(score);

        expect(nameOf(container).textContent).toBe(`${label}, 20-day hold: `);
        expect(figuresOf(container)).toEqual([figure, 'last 20 days', gap]);
        expect(linesOf(container)).toHaveLength(1);
        expect(linesOf(container)[0]).toHaveClass('model-gap-better');
        expect(linesOf(container)[0].querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
        expect(daysOf(container)).toHaveAccessibleDescription(NOTES[score]);

        await userEvent.hover(daysOf(container));

        expect(await screen.findByRole('tooltip')).toHaveTextContent(NOTES[score]);
    });

    it.each([
        ['Loss', 'loss', '0.695', '▼ 0.004 worse than without the floods, 0.691', 'worse'],
        ['Up/down AUC', 'auc_up', '0.552', '▼ 0.009 worse than without the floods, 0.561', 'worse'],
        ['Up/down accuracy', 'acc_up', '75.0%', '▲ 40.0 pts better than always up, 35.0%', 'better'],
    ])('prints the GNN\'s %s, over its one pick, with the note the MLP\'s over two carries', (label, score, figure, gap, stands) => {
        const { container } = drawFlood(score, GNN);

        expect(figuresOf(container)).toEqual([figure, 'last 20 days', gap]);
        expect(linesOf(container)[0]).toHaveClass(`model-gap-${stands}`);
        expect(daysOf(container)).toHaveAccessibleDescription(NOTES[score]);
    });

    it.each([
        ['Loss', 'loss', ['Loss', '0.688'], ['Without the floods', '0.692']],
        ['Up/down AUC', 'auc_up', ['Up/down AUC', '0.571'], ['Without the floods', '0.538']],
        ['Up/down accuracy', 'acc_up', ['Up/down accuracy', '67.5%'], ['Always up', '65.0%']],
    ])('draws its summary\'s trend on %s beside its baseline\'s, and names the night under the pointer with both', (label, score, line, baseline) => {
        const { container } = drawFlood(score);

        expect(screen.getByRole('img', { name: `mlp-refinery-floods's ${label}, 20-day average, Feb 26 – May 21` })).toBeInTheDocument();
        expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
        expect(newestTip(container)).toEqual(['May 21', line, baseline]);
    });

    it.each([
        ['Loss', 'loss'],
        ['Up/down AUC', 'auc_up'],
    ])('prints a dash on %s where the api gives none, as format 16 doesn\'t, with no gap line, and a dash for its trend line titled No figures for this score yet, as its nights are scored', (label, score) => {
        const { container } = drawRefiner({ score: score });

        expect(figuresOf(container)).toEqual(['–', 'last 20 days', '']);
        expect(daysOf(container)).toHaveAccessibleDescription(NOTES[score]);
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'No figures for this score yet');
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^20-day average, Feb 26 – May 21$/);
    });

    it('prints no gap line where either its figure or its baseline\'s is missing', () => {
        const format16 = refinerModelOf(MLP);
        const noBaseline = drawFlood('loss', MLP, { model: floodModelOf(MLP, { baseline: format16.baseline }) }).container;
        const noFigure = drawFlood('loss', MLP, { model: floodModelOf(MLP, { score: format16.score }) }).container;

        expect(figuresOf(noBaseline)).toEqual(['0.688', 'last 20 days', '']);
        expect(figuresOf(noFigure)).toEqual(['–', 'last 20 days', '']);
    });

    it('prints its hold\'s figure on a score the hold gives, in place of the model\'s own', () => {
        const model = floodModelOf(MLP);
        const held = model.holds['20d'];
        const { container } = drawFlood('loss', MLP, { model: { ...model, holds: { '20d': { ...held, score: { ...held.score, loss: 0.681 } } } } });

        expect(figuresOf(container)).toEqual(['0.681', 'last 20 days', '▲ 0.011 better than without the floods, 0.692']);
    });

    it('says a tie on Loss as the same as without the floods', () => {
        const model = floodModelOf(MLP);
        const held = model.holds['20d'];
        const { container } = drawFlood('loss', MLP, { model: { ...model, holds: { '20d': { ...held, score: { ...held.score, loss: 0.692 } } } } });

        expect(figuresOf(container)).toEqual(['0.692', 'last 20 days', 'the same as without the floods, 0.692']);
    });

    it('is laid out on Loss as on any other score, with no loss parts', () => {
        const { container } = drawFlood('loss', MLP, { parts: true });

        expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
        expect(container.querySelector('.model-cell-parts')).toBeNull();
    });

    it('counts its scored nights on Loss while it is New, as its pill does', () => {
        const held = refinerModelOf(MLP).holds['20d'];
        const { container } = drawFlood('loss', MLP, { model: floodModelOf(MLP, { scored_days: 5, holds: { '20d': { ...held, days: 5 } } }) });

        expect(figuresOf(container)).toEqual(['0.688', '5 days so far', '▲ 0.004 better than without the floods, 0.692']);
        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New · day 5 of 20$/);
    });

    it('says a retired model\'s Loss is over its last 20 days before retiring', () => {
        const { container } = drawFlood('loss', GNN, { model: floodModelOf(GNN, { retired: '2027-08-02' }) });

        expect(figuresOf(container)).toEqual(['0.695', 'last 20 days before retiring', '▼ 0.004 worse than without the floods, 0.691']);
        expect(container.querySelector('.model-row')).toHaveClass('model-row-retired');
        expect(daysOf(container)).toHaveAccessibleDescription(REFINER_LOSS_NOTE);
        expect(screen.queryByRole('link', { name: /See its calls/ })).toBeNull();
    });
});

describe('refinerOn (#376)', () => {
    it('gives a refiner model\'s scores on its one hold, and the model\'s own for each the hold gives none of', () => {
        const on = refinerOn(floodModelOf(), 20, undefined);

        expect(on.hold).toBe(20);
        expect(on.days).toBe(105);
        expect(on.score).toEqual(expect.objectContaining({ loss: 0.688, auc_up: 0.571, acc_up: 0.675 }));
        expect(on.baseline).toEqual(expect.objectContaining({ loss: 0.692, auc_up: 0.538, acc_up: 0.65 }));
    });

    it('takes the hold\'s own figure for each it gives', () => {
        const model = floodModelOf();
        const held = model.holds['20d'];
        const on = refinerOn({ ...model, holds: { '20d': { ...held, score: { ...held.score, loss: 0.681, acc_up: 0.7 } } } }, 20, undefined);

        expect(on.score).toEqual(expect.objectContaining({ loss: 0.681, auc_up: 0.571, acc_up: 0.7 }));
    });

    it('gives the model\'s own where the hold gives no scores at all', () => {
        const model = floodModelOf();
        const on = refinerOn({ ...model, holds: { '20d': { days: 105, score: null, baseline: null } } }, 20, undefined);

        expect(on.score).toEqual(model.score);
        expect(on.baseline).toEqual(model.baseline);
        expect(on.days).toBe(105);
    });
});

//
// the axis of days a list's daily rows share (#393), with a Chip equipment moves
// model's row among them, `nights` of its nights scored over 3 days: with all 87,
// the newest 60 of them, Feb 5 to May 3, 2027 -- see refinerAxisOf
//
function chipAxisOf(nights = 87) {
    return recentDays({ [CHIP_MODEL]: refinerTrend(chipSummaryOf({ nights: nights }), 'call_gain_3d') });
}

//
// formula-chip-equipment's row (#393) with `nights` of its nights scored over 3
// days, all 87 of the fixtures' or fewer, as /model's list draws it: on Gain per
// buy call and the 3-day hold unless a case says otherwise, with its summary, and
// its track record, which the list loads for the comparison. `format` is its
// listing's, 20, or 21, whose reports have its 20-day hold too (#395)
//
function drawChips({ nights = 87, format = 20, ...props } = {}) {
    const chosen = { nights: nights, format: format };

    return draw({
        model: chipModelOf(chosen),
        task: CHIP_TASK,
        score: 'call_gain',
        hold: 3,
        rows: chipTrackOf(chosen),
        summary: chipSummaryOf(chosen),
        axis: chipAxisOf(nights),
        ...props,
    });
}

//
// a row's markup without recharts' own ids, which count up as charts are drawn
// (#393), so that two rows drawn alike read alike
//
const markupOf = (container) => container.innerHTML.replace(/recharts\d+-clip/g, 'clip');

//
// formula-chip-equipment with `score` at `value` on its 3-day hold (#393), as
// the hold's and as its own, beside every night's +0.50% and 62.1%
//
function chipsScoring(score, value) {
    const model = chipModelOf();
    const held = model.holds['3d'];

    return {
        ...model,
        score: { ...model.score, [score]: value },
        holds: { ...model.holds, '3d': { ...held, score: { ...held.score, [score]: value } } },
    };
}

//
// formula-chip-equipment's summary (#393) with `calls` buy calls among its
// nights on its 3-day hold
//
function chipsCalling(calls) {
    const summary = chipSummaryOf();
    const { averages } = summary;

    return { ...summary, averages: { ...averages, holds: { ...averages.holds, '3d': { ...averages.holds['3d'], call_nights: calls } } } };
}

//
// its summary (#393) as on the night `count` of its nights have an average of
// its buy calls, the newest of its trend: every night before them has every
// night's average alone, as one before its first buy call with a result has
//
function chipsSince(count) {
    const summary = chipSummaryOf();
    const first = summary.trend.length - count;
    const none = { call_gain: null, call_wins: null, call_gain_3d: null, call_wins_3d: null, call_gain_5d: null, call_wins_5d: null };

    return { ...summary, trend: summary.trend.map((point, at) => (at < first ? { ...point, ...none } : point)) };
}

//
// the points a trend line is drawn through (#393), each [x, y], and how many
// pieces it is in: one for a line with no break
//
function pointsOf(curve) {
    const path = curve.getAttribute('d');

    return {
        pieces: path.match(/M/g).length,
        points: path.match(/[ML][^MLZ]+/g).map((point) => point.slice(1).split(',').map(Number)),
    };
}

//
// where a night of a line drawn at its 132px stands (#393), `back` nights before
// the axis' newest, which is at 128px, past its 4px margin, as pointAt and tapAt
// take it
//
const nightAt = (axis, back = 0) => 128 - (124 / (axis.length - 1)) * back;

//
// the box over a row's trend line (#393): its title, then each line's name and
// number, or null for none
//
function tipOf(container) {
    const tip = container.querySelector('.model-trend-tip');

    return tip && [tip.querySelector('.model-tip-title').textContent].concat([...tip.querySelectorAll('.model-tip-row')].map((row) => [
        row.querySelector('.model-tip-name').textContent,
        row.querySelector('.model-tip-value').textContent,
    ]));
}

//
// what each of its scores' notes says (#393)
//
const CHIP_NOTES = {
    call_gain: 'The four’s average gain on the nights with a buy call, over every scored night since it started. Higher is better. It’s set beside buying the four every night.',
    call_wins: 'The share of the nights with a buy call on which the four, averaged, made money, over every scored night since it started. Higher is better. It’s set beside buying the four every night.',
};

describe('a Chip equipment moves model\'s row, from format 20 (#393)', () => {
    holdClockOn(new Date(2027, 4, 8, 12));

    afterEach(() => {
        mockMobile = false;
    });

    describe('its score, once a buy call has a result on each hold', () => {
        it.each([
            ['Gain per buy call on 3 days', 'call_gain', 3, 'Gain per buy call: ', ['+0.98%', '18 buy calls in 87 nights', '▲ 0.48 pts better than every night, +0.50%']],
            ['Gain per buy call on 5 days', 'call_gain', 5, 'Gain per buy call, 5-day hold: ', ['+1.35%', '18 buy calls in 85 nights', '▲ 0.62 pts better than every night, +0.73%']],
            ['Buy calls that made money on 3 days', 'call_wins', 3, 'Buy calls that made money: ', ['66.7%', '18 buy calls in 87 nights', '▲ 4.6 pts better than every night, 62.1%']],
            ['Buy calls that made money on 5 days', 'call_wins', 5, 'Buy calls that made money, 5-day hold: ', ['61.1%', '18 buy calls in 85 nights', '▲ 4.6 pts better than every night, 56.5%']],
        ])('prints %s beside every night\'s, over how many buy calls, which carry its note', async (which, score, hold, name, figures) => {
            const { container } = drawChips({ score: score, hold: hold });

            expect(chipStage(chipModelOf(), hold)).toBe('scored');
            expect(nameOf(container).textContent).toBe(name);
            expect(figuresOf(container)).toEqual(figures);
            expect(linesOf(container)).toHaveLength(1);
            expect(linesOf(container)[0]).toHaveClass('model-gap-better');
            expect(linesOf(container)[0].querySelector('.model-gap-arrow')).toHaveTextContent(/^▲$/);
            expect(daysOf(container)).toHaveAccessibleDescription(CHIP_NOTES[score]);

            await userEvent.hover(daysOf(container));

            expect(await screen.findByRole('tooltip')).toHaveTextContent(CHIP_NOTES[score]);
        });

        it('says when it is worse than every night, or level with it', () => {
            const worse = drawChips({ model: chipsScoring('call_gain', -0.0021) }).container;
            const level = drawChips({ model: chipsScoring('call_gain', 0.005) }).container;
            const fewer = drawChips({ model: chipsScoring('call_wins', 0.5), score: 'call_wins' }).container;

            expect(figuresOf(worse)).toEqual(['−0.21%', '18 buy calls in 87 nights', '▼ 0.71 pts worse than every night, +0.50%']);
            expect(linesOf(worse)[0]).toHaveClass('model-gap-worse');
            expect(figuresOf(level)).toEqual(['+0.50%', '18 buy calls in 87 nights', 'level with every night, +0.50%']);
            expect(linesOf(level)[0].querySelector('.model-gap-arrow')).toBeNull();
            expect(figuresOf(fewer)).toEqual(['50.0%', '18 buy calls in 87 nights', '▼ 12.1 pts worse than every night, 62.1%']);
        });

        it('says one buy call, and one night, as one', () => {
            const model = chipModelOf();
            const one = { ...model, holds: { ...model.holds, '3d': { ...model.holds['3d'], days: 1 } } };

            expect(daysOf(drawChips({ summary: chipsCalling(1) }).container)).toHaveTextContent(/^1 buy call in 87 nights$/);
            expect(daysOf(drawChips({ model: one, summary: chipsCalling(1) }).container)).toHaveTextContent(/^1 buy call in 1 night$/);
        });

        it.each([
            [3, '+0.98%', '▲ 0.48 pts better than every night, +0.50%'],
            [5, '+1.35%', '▲ 0.62 pts better than every night, +0.73%'],
        ])('holds a bar for its buy calls while its summary is on its way, on %d days, and nothing else', (hold, figure, gap) => {
            const { container } = drawChips({ hold: hold, summary: undefined });

            expect(figuresOf(container)).toEqual([figure, '', gap]);
            expect(daysOf(container).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(container.querySelectorAll('.graph-pending-bar')).toHaveLength(1);
            expect(daysOf(container)).toHaveAccessibleDescription(CHIP_NOTES.call_gain);
        });

        it.each([
            [3, '+0.98%', '87 nights so far'],
            [5, '+1.35%', '85 nights so far'],
        ])('counts its nights alone where its summary could not be had, on %d days', (hold, figure, nights) => {
            const { container } = drawChips({ hold: hold, summary: null });

            expect(figuresOf(container).slice(0, 2)).toEqual([figure, nights]);
            expect(container.querySelector('.graph-pending-bar')).toBeNull();
        });

        it('counts its nights alone where its summary has no count of its buy calls', () => {
            expect(daysOf(drawChips({ summary: chipsCalling(null) }).container)).toHaveTextContent(/^87 nights so far$/);
            expect(daysOf(drawChips({ summary: { ...chipSummaryOf(), averages: null } }).container)).toHaveTextContent(/^87 nights so far$/);
            expect(daysOf(drawChips({ summary: { ...chipSummaryOf(), averages: { days: 87 } } }).container)).toHaveTextContent(/^87 nights so far$/);
        });

        it('draws its figures from the listing and its summary alone, whatever its track record', () => {
            const drawn = (props) => markupOf(drawChips(props).container);

            expect(drawn({ rows: undefined })).toBe(drawn({}));
            expect(drawn({ rows: null })).toBe(drawn({}));
            expect(drawn({ rows: [] })).toBe(drawn({}));
        });

        it('is laid out as a stock model\'s row, with no loss parts', () => {
            const { container } = drawChips({ parts: true });

            expect(cellsOf(container)).toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
        });
    });

    describe('its name line, and under its description', () => {
        it('has its type\'s and its category\'s pills, as the listing names them, and no bell, even for a reader who holds its alarm', () => {
            const listing = format20ListingOf();
            const model = chipModelOf();
            const { container } = drawChips({ type: modelTypeName(model, listing), category: categoryOf(model, listing), held: true });

            expect([...container.querySelector('.model-name-line').children].map((part) => part.textContent)).toEqual([CHIP_MODEL, 'Live', 'Formula', 'Finance']);
            expect(container.querySelector('.model-bell')).toBeNull();
            expect(screen.queryByRole('link', { name: /^Alarm for/ })).toBeNull();
        });

        it('links to tonight\'s call on its page, last under its description, and to nothing else', () => {
            const { container } = drawChips();
            const link = screen.getByRole('link', { name: 'See tonight’s call ›' });

            expect(link).toHaveAttribute('href', '/model/formula-chip-equipment#calls');
            expect(link).toHaveClass('model-picks-link');
            expect(container.querySelector('.model-description').nextElementSibling).toBe(link);
            expect(container.querySelector('.model-cell-model').lastElementChild).toBe(link);
            expect(screen.getAllByRole('link')).toHaveLength(2);
        });

        it('has no link to tonight\'s call once it has retired, as it makes none', () => {
            const { container } = drawChips({ model: chipModelOf({ retired: '2027-05-05' }) });

            expect(screen.queryByRole('link', { name: /See tonight’s call/ })).toBeNull();
            expect(sinceOf(container)).toEqual(['Retired May 5', 'a formula: it never trains']);
        });
    });

    describe('its foot', () => {
        it('says when it went live, naming no version, and that it never trains, in place of go-live checks', () => {
            expect(sinceOf(drawChips().container)).toEqual(['Live since Tue Dec 29', 'a formula: it never trains']);
        });

        it('leaves tables-pairs, the other formula, its first version and its go-live checks', () => {
            const { container } = pairsRow(pairsModelOf('tables-pairs', 'none'));

            expect(sinceOf(container)).toEqual(['Live since Tue Dec 15, first version', '1 of 1 go-live checks passed']);
            expect(container).not.toHaveTextContent('it never trains');
        });

        it('says a trained model\'s attempts, were one listed for the task', () => {
            const { live } = chipModelOf();
            const model = chipModelOf({ type: 'gbdt', live: { ...live, kind: 'weekly' }, attempts: { total: 3, went_live: 2 } });

            expect(sinceOf(drawChips({ model: model }).container)).toEqual(['Live since Tue Dec 29, weekly retrain', '2 of 3 attempts went live']);
        });
    });

    describe('its trend line', () => {
        it.each([
            [3, 'Gain per buy call'],
            [5, 'Gain per buy call, 5-day hold'],
        ])('is titled Average since it started, on %d days, whatever the days on the axis', (hold, label) => {
            const { container } = drawChips({ hold: hold });

            expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^Average since it started$/);
            expect(screen.getByRole('img', { name: `formula-chip-equipment's ${label}, average since it started` })).toBeInTheDocument();
            expect(drawChips({ axis: [] }).container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);
        });

        it('draws its average beside every night\'s, dashed, with no dots', () => {
            const { container } = drawChips();
            const colors = chartColors('light');
            const [baseline, value] = container.querySelectorAll('.recharts-line-curve');

            expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
            expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
            expect(value).toHaveAttribute('stroke', colors.better);
            expect(value).not.toHaveAttribute('stroke-dasharray');
            expect(baseline).toHaveAttribute('stroke', colors.baseline);
            expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        });

        it.each([
            ['Gain per buy call on 3 days', 'call_gain', 3, 0, ['May 3', ['Gain per buy call', '+0.98%'], ['Every night', '+0.50%']]],
            ['Buy calls that made money on 3 days', 'call_wins', 3, 0, ['May 3', ['Buy calls that made money', '66.7%'], ['Every night', '62.1%']]],
            ['Gain per buy call on 5 days', 'call_gain', 5, 2, ['Apr 29', ['Gain per buy call, 5-day hold', '+1.35%'], ['Every night', '+0.73%']]],
            ['Buy calls that made money on 5 days', 'call_wins', 5, 2, ['Apr 29', ['Buy calls that made money, 5-day hold', '61.1%'], ['Every night', '56.5%']]],
        ])('names its newest night with a result under the pointer, its %s and every night\'s', (which, score, hold, back, named) => {
            const { container } = drawChips({ score: score, hold: hold });

            pointAt(container.querySelector('.recharts-wrapper'), nightAt(chipAxisOf(), back), 18);

            expect(tipOf(container)).toEqual(named);
        });

        it('ends on 5 days at the newest night with a 5-day result, in one piece, with no box over the two after it', () => {
            const axis = chipAxisOf();
            const { container } = drawChips({ hold: 5 });
            const wrapper = container.querySelector('.recharts-wrapper');

            expect(axis).toHaveLength(60);
            [...container.querySelectorAll('.recharts-line-curve')].map(pointsOf).forEach(({ pieces, points }) => {
                expect(pieces).toBe(1);
                expect(points).toHaveLength(58);
                expect(points[57][0]).toBeCloseTo(nightAt(axis, 2), 1);
            });

            [0, 1].forEach((back) => {
                pointAt(wrapper, nightAt(axis, back), 18);

                expect(tipOf(container)).toBeNull();
            });
        });

        it('is drawn from its summary\'s trend, not its track record', () => {
            const summary = chipSummaryOf();
            const newest = summary.trend.length - 1;
            const trend = summary.trend.map((point, at) => (at === newest ? { ...point, call_gain_3d: 0.02, baseline_call_gain_3d: -0.01 } : point));
            const { container } = drawChips({ summary: { ...summary, trend: trend } });

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            expect(tipOf(container)).toEqual(['May 3', ['Gain per buy call', '+2.00%'], ['Every night', '−1.00%']]);
        });

        it('has a dash for its score on the nights before its first buy call with a result, beside every night\'s number', () => {
            const axis = chipAxisOf();
            const { container } = drawChips({ summary: chipsSince(10) });
            const wrapper = container.querySelector('.recharts-wrapper');
            const [baseline, value] = [...container.querySelectorAll('.recharts-line-curve')].map((curve) => pointsOf(curve).points);
            const before = chipSummaryOf().trend[49];

            expect(baseline).toHaveLength(60);
            expect(value).toHaveLength(10);

            pointAt(wrapper, nightAt(axis, 10), 18);

            expect(tipOf(container)).toEqual([shortDay(before.day), ['Gain per buy call', '–'], ['Every night', formatScore(before.baseline_call_gain_3d, 'call_gain')]]);
        });

        it('has a dot on the first night with a buy call scored, as a line of one point draws nothing', () => {
            const { container } = drawChips({ summary: chipsSince(1) });
            const dots = container.querySelectorAll('.recharts-line-dot');

            expect(dots).toHaveLength(1);
            expect(Number(dots[0].getAttribute('cx'))).toBeCloseTo(128, 1);
            expect(dots[0]).toHaveAttribute('fill', chartColors('light').better);
            expect(drawChips({ summary: chipsSince(2) }).container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
        });

        it('holds its place, under its title, while its summary is on its way', () => {
            const { container } = drawChips({ summary: undefined });

            expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
            expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);
        });

        it('prints a dash, and says why, where its summary could not be had', () => {
            const { container } = drawChips({ summary: null });

            expect(container.querySelector('.model-trend-none')).toHaveTextContent(/^–$/);
            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
        });

        it('prints a dash, and says why, where its nights are older than the axis', () => {
            const { container } = drawChips({ axis: ['2027-08-02', '2027-08-03'] });

            expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', 'Not scored in the last 60 days');
        });

        it('opens the box of a night tapped on a phone, with or without a buy call scored by then, and none of one with no result yet', () => {
            mockMobile = true;

            const axis = chipAxisOf();
            const late = drawChips({ summary: chipsSince(10) }).container;
            const five = drawChips({ hold: 5 }).container;
            const tap = (container, back) => act(() => tapAt(container.querySelector('.recharts-wrapper'), nightAt(axis, back), 18));

            tap(late, 0);
            expect(tipOf(late)).toEqual(['May 3', ['Gain per buy call', '+0.98%'], ['Every night', '+0.50%']]);

            tap(late, 10);
            expect(tipOf(late)[1]).toEqual(['Gain per buy call', '–']);

            tap(five, 0);
            expect(tipOf(five)).toBeNull();

            tap(five, 2);
            expect(tipOf(five)[0]).toBe('Apr 29');
        });
    });

    describe('its compare box', () => {
        const listing = format20ListingOf();
        const model = chipModelOf();
        const blockedAmong = (models) => compareBlocked(model, [], undefined, listing.tasks, [], models);

        it('is disabled while no other model has its task, and says so', async () => {
            drawChips({ blocked: blockedAmong(listing.models) });

            const box = screen.getByRole('checkbox', { name: 'Compare formula-chip-equipment' });

            expect(box).toBeDisabled();
            await userEvent.hover(box.parentElement);
            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^No other model predicts chip equipment moves, so there’s nothing to compare it with\.$/);
        });

        it('ticks the model once a second is listed for the task', async () => {
            const { onPick } = drawChips({ blocked: blockedAmong(listing.models.concat([{ ...model, name: 'another-chip-model' }])) });
            const box = screen.getByRole('checkbox', { name: 'Compare formula-chip-equipment' });

            expect(box).not.toBeDisabled();
            await userEvent.click(box);
            expect(onPick).toHaveBeenCalledWith(model);
        });
    });
});

//
// what a Chip equipment moves model's row says on a hold while no buy call has a
// result there (#393): its figure, what stands in its nights' place, no line
// against every night, and a dash for its trend line, titled `why`, under its
// title -- on each score, and whether its summary is in, on its way or could not
// be had, as none of it waits for that. `format` is its listing's (#395)
//
function expectNoFigures({ nights, format = 20, hold, line, why }) {
    CHIP_TASK.scores.forEach((score) => {
        const { container } = drawChips({ nights: nights, format: format, hold: hold, score: score });

        expect(figuresOf(container)).toEqual(['–', line, '']);
        expect(daysOf(container)).toHaveAccessibleDescription(CHIP_NOTES[score]);
        expect(container.querySelector('.model-trend-none')).toHaveTextContent(/^–$/);
        expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', why);
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);

        [undefined, null].forEach((summary) => {
            expect(figuresOf(drawChips({ nights: nights, format: format, hold: hold, score: score, summary: summary }).container)).toEqual(['–', line, '']);
        });
    });
}

describe('a Chip equipment moves model\'s row the morning after its first night, Tue Dec 29, 2026 (#393)', () => {
    holdClockOn(new Date(2026, 11, 29, 12));

    it.each([
        [3, 'First result on Mon, Jan 4'],
        [5, 'First result on Wed, Jan 6'],
    ])('says when its first result comes in over %d days, the sell day of its first night', (hold, line) => {
        expect(chipStage(chipModelOf({ nights: 0 }), hold)).toBe('waiting');
        expectNoFigures({ nights: 0, hold: hold, line: line, why: 'No night scored yet' });
    });

    it('reads New, and still says when it went live, and links to tonight\'s call', () => {
        const { container } = drawChips({ nights: 0 });

        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        expect(sinceOf(container)).toEqual(['Live since Tue Dec 29', 'a formula: it never trains']);
        expect(screen.getByRole('link', { name: 'See tonight’s call ›' })).toHaveAttribute('href', '/model/formula-chip-equipment#calls');
    });

    it('titles its trend line\'s dash by what is scored so far where its summary could not be had, and by its summary once a buy call is', () => {
        const titleAt = (nights) => drawChips({ nights: nights, summary: null }).container.querySelector('.model-trend-none').getAttribute('title');

        expect(titleAt(0)).toBe('No night scored yet');
        expect(titleAt(2)).toBe('No buy call scored yet');
        expect(titleAt(12)).toBe('No buy call scored yet');
        expect(titleAt(87)).toBe('Could not be loaded');
    });
});

describe('a Chip equipment moves model\'s row with two nights scored over 3 days and none over 5, Wed Jan 6, 2027 (#393)', () => {
    holdClockOn(new Date(2027, 0, 6, 12));

    it('says no buy call is scored yet over 3 days, and when its first result comes in over 5, that day', () => {
        expect(chipStage(chipModelOf({ nights: 2 }), 3)).toBe('no-call');
        expect(chipStage(chipModelOf({ nights: 2 }), 5)).toBe('waiting');
        expectNoFigures({ nights: 2, hold: 3, line: 'No buy call scored yet, in 2 nights', why: 'No buy call scored yet' });
        expectNoFigures({ nights: 2, hold: 5, line: 'First result on Wed, Jan 6', why: 'No night scored yet' });
    });

    it('counts its 3-day nights in its pill, whichever hold is picked', () => {
        [[3, 20], [5, 20], [20, 21]].forEach(([hold, format]) => {
            expect(drawChips({ nights: 2, format: format, hold: hold }).container.querySelector('.model-pill')).toHaveTextContent(/^New · day 2 of 20$/);
        });
    });

    it('says one night as one', () => {
        const model = chipModelOf({ nights: 2 });
        const one = { ...model, scored_days: 1, holds: { ...model.holds, '3d': { ...model.holds['3d'], days: 1 } } };

        expect(daysOf(drawChips({ nights: 2, model: one }).container)).toHaveTextContent(/^No buy call scored yet, in 1 night$/);
    });
});

describe('a Chip equipment moves model\'s row once the day its first 5-day result was due has gone by with none, Thu Jan 7, 2027 (#393)', () => {
    holdClockOn(new Date(2027, 0, 7, 12));

    it('says it has no scored nights yet on that hold, rather than a day gone by', () => {
        expectNoFigures({ nights: 2, hold: 5, line: 'no scored nights yet', why: 'No night scored yet' });
    });
});

describe('a Chip equipment moves model\'s row with 12 nights scored and no buy call among them, Thu Jan 21, 2027 (#393)', () => {
    holdClockOn(new Date(2027, 0, 21, 12));

    it.each([
        [3, 'No buy call scored yet, in 12 nights'],
        [5, 'No buy call scored yet, in 10 nights'],
    ])('says so over %d days, with no line against every night, whose own numbers the listing has', (hold, line) => {
        const model = chipModelOf({ nights: 12 });

        expect(chipStage(model, hold)).toBe('no-call');
        expect(model.holds[`${hold}d`].baseline.call_gain).toEqual(expect.any(Number));
        expectNoFigures({ nights: 12, hold: hold, line: line, why: 'No buy call scored yet' });
    });
});

describe('a Chip equipment moves model\'s row on its 20-day hold, from format 21 (#395)', () => {
    holdClockOn(new Date(2027, 4, 8, 12));

    const drawLong = (props = {}) => drawChips({ format: 21, hold: 20, ...props });

    it.each([
        ['Gain per buy call', 'call_gain', ['+3.31%', '14 buy calls in 70 nights', '▲ 1.89 pts better than every night, +1.42%']],
        ['Buy calls that made money', 'call_wins', ['78.6%', '14 buy calls in 70 nights', '▲ 11.4 pts better than every night, 67.1%']],
    ])('prints %s beside every night\'s, over the buy calls with a 20-day result, which carry its note', (name, score, figures) => {
        const { container } = drawLong({ score: score });

        expect(chipStage(chipModelOf({ format: 21 }), 20)).toBe('scored');
        expect(nameOf(container).textContent).toBe(`${name}, 20-day hold: `);
        expect(figuresOf(container)).toEqual(figures);
        expect(linesOf(container)).toHaveLength(1);
        expect(linesOf(container)[0]).toHaveClass('model-gap-better');
        expect(daysOf(container)).toHaveAccessibleDescription(CHIP_NOTES[score]);
    });

    it('holds a bar for its buy calls while its summary is on its way', () => {
        const { container } = drawLong({ summary: undefined });

        expect(figuresOf(container)).toEqual(['+3.31%', '', '▲ 1.89 pts better than every night, +1.42%']);
        expect(daysOf(container).querySelector('.graph-pending-bar')).not.toBeNull();
        expect(container.querySelectorAll('.graph-pending-bar')).toHaveLength(1);
    });

    it('counts its nights alone where its summary could not be had, or has no 20-day hold, as one of format 20 has none', () => {
        [null, chipSummaryOf()].forEach((summary) => {
            const { container } = drawLong({ summary: summary });

            expect(figuresOf(container)).toEqual(['+3.31%', '70 nights so far', '▲ 1.89 pts better than every night, +1.42%']);
            expect(container.querySelector('.graph-pending-bar')).toBeNull();
        });
    });

    it.each([
        ['Gain per buy call', 'call_gain', '+3.31%', '+1.42%'],
        ['Buy calls that made money', 'call_wins', '78.6%', '67.1%'],
    ])('names its %s and every night\'s at the newest night with a 20-day result, under the pointer', (name, score, figure, everyNight) => {
        const { container } = drawLong({ score: score });

        expect(screen.getByRole('img', { name: `formula-chip-equipment's ${name}, 20-day hold, average since it started` })).toBeInTheDocument();
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);

        pointAt(container.querySelector('.recharts-wrapper'), nightAt(chipAxisOf(), 17), 18);

        expect(tipOf(container)).toEqual(['Apr 8', [`${name}, 20-day hold`, figure], ['Every night', everyNight]]);
    });

    it('draws its trend line from its summary\'s 20-day numbers, and no other hold\'s nor the listing\'s', () => {
        const summary = chipSummaryOf({ format: 21 });
        const trend = summary.trend.map((point) => (point.day === '2027-04-08' ? { ...point, call_gain_20d: 0.08, baseline_call_gain_20d: -0.02 } : point));
        const { container } = drawLong({ summary: { ...summary, trend: trend } });

        pointAt(container.querySelector('.recharts-wrapper'), nightAt(chipAxisOf(), 17), 18);

        expect(tipOf(container)).toEqual(['Apr 8', ['Gain per buy call, 20-day hold', '+8.00%'], ['Every night', '−2.00%']]);
    });

    it('ends its trend line there, in one piece, with no box over the 17 nights after it, which have no 20-day result yet', () => {
        const axis = chipAxisOf();
        const { container } = drawLong();

        expect(axis).toHaveLength(60);
        [...container.querySelectorAll('.recharts-line-curve')].map(pointsOf).forEach(({ pieces, points }) => {
            expect(pieces).toBe(1);
            expect(points).toHaveLength(43);
            expect(points[42][0]).toBeCloseTo(nightAt(axis, 17), 1);
        });

        //
        // each on a row of its own: recharts puts off a second move on one chart
        // that comes this soon after the first
        //
        [0, 16].forEach((back) => {
            const row = drawLong().container;

            pointAt(row.querySelector('.recharts-wrapper'), nightAt(axis, back), 18);

            expect(tipOf(row)).toBeNull();
        });
    });

    it('says nothing of the call options its 20-day results are scored with too', () => {
        const [withOptions, without] = [true, false].map((options) => chipSummaryOf({ format: 21, options: options }));
        const { container } = drawLong({ summary: withOptions });

        expect(withOptions.averages.holds['20d'].options).toEqual(expect.objectContaining({ days: 70, call_nights: 14 }));
        expect(container).not.toHaveTextContent(/option/i);
        expect(markupOf(container)).toBe(markupOf(drawLong({ summary: without }).container));
    });

    it.each([3, 5])('leaves its row on %d days as it is with a format 20 listing, but for its description', (hold) => {
        const drawn = (format) => markupOf(drawChips({ hold: hold, format: format, model: { ...chipModelOf({ format: format }), description: 'Formula' } }).container);

        expect(drawn(21)).toBe(drawn(20));
    });
});

describe('a Chip equipment moves model\'s row on its 20-day hold before that has a result (#395)', () => {
    describe.each([
        ['the morning after its first night, Tue Dec 29, 2026', new Date(2026, 11, 29, 12), 0],
        ['with 12 nights scored over 3 days, Thu Jan 21, 2027', new Date(2027, 0, 21, 12), 12],
        ['on the day its first is due, Thu Jan 28, 2027', new Date(2027, 0, 28, 12), 17],
    ])('%s', (when, today, nights) => {
        holdClockOn(today);

        it('says when its first comes in, the sell day of its first night', () => {
            expect(chipStage(chipModelOf({ nights: nights, format: 21 }), 20)).toBe('waiting');
            expectNoFigures({ nights: nights, format: 21, hold: 20, line: 'First result on Thu, Jan 28', why: 'No night scored yet' });
        });
    });

    describe('once that day has gone by with none, Fri Jan 29, 2027', () => {
        holdClockOn(new Date(2027, 0, 29, 12));

        it('says it has no scored nights yet on the hold, rather than a day gone by', () => {
            expectNoFigures({ nights: 17, format: 21, hold: 20, line: 'no scored nights yet', why: 'No night scored yet' });
        });
    });
});

describe('a Chip equipment moves model\'s row on its 20-day hold with nights scored and no buy call among them (#395)', () => {
    describe.each([
        ['1 night', 'Fri Jan 29, 2027', new Date(2027, 0, 29, 12), 18],
        ['10 nights', 'Thu Feb 11, 2027', new Date(2027, 1, 11, 12), 27],
    ])('%s, %s', (scored, when, today, nights) => {
        holdClockOn(today);

        it('says so, with no line against every night, whose own numbers the listing has', () => {
            const model = chipModelOf({ nights: nights, format: 21 });

            expect(chipStage(model, 20)).toBe('no-call');
            expect(model.holds['20d'].baseline.call_gain).toEqual(expect.any(Number));
            expectNoFigures({ nights: nights, format: 21, hold: 20, line: `No buy call scored yet, in ${scored}`, why: 'No buy call scored yet' });
        });
    });

    it('says how many buy calls are scored on its shorter holds by then, as each hold is in a stage of its own', () => {
        const linesAt = [3, 5, 20].map((hold) => daysOf(drawChips({ nights: 27, format: 21, hold: hold }).container).textContent);

        expect(linesAt).toEqual(['4 buy calls in 27 nights', '4 buy calls in 25 nights', 'No buy call scored yet, in 10 nights']);
    });
});

//
// the axis of days a list's daily rows share (#398), with a VIX moves model's row
// among them, `nights` of its nights scored over 5 days: with all 81, the newest 60 of
// them, Feb 3 to Apr 30, 2027
//
function vixAxisOf(nights = 81) {
    return recentDays({ [TREES_VIX]: refinerTrend(vixSummaryOf({ nights: nights }), 'acc_up_5d') });
}

//
// a VIX moves model's row (#398), trees-vix's unless `name` says otherwise, with
// `nights` of its nights scored over 5 days, as /model's list draws it: on the 5-day
// hold unless a case says otherwise, with its summary, and its track record, which the
// list loads for the comparison
//
function drawVix({ name = TREES_VIX, nights = 81, ...props } = {}) {
    const chosen = { name: name, nights: nights };

    return draw({
        model: vixModelOf(chosen),
        task: VIX_TASK,
        score: 'acc_up',
        hold: 5,
        rows: vixTrackOf(chosen),
        summary: vixSummaryOf(chosen),
        axis: vixAxisOf(nights),
        ...props,
    });
}

//
// what its score's note says, on every row and either hold (#398)
//
const VIX_ROW_NOTE = 'The share of its calls that were right, over every scored night since it started. Higher is better. The baseline is one simple guess, the same for all three models, scored on the same nights.';

describe('a VIX moves model\'s row, from format 22 (#398)', () => {
    holdClockOn(new Date(2027, 4, 8, 12));

    afterEach(() => {
        mockMobile = false;
    });

    describe('its score, once a call has a result on each hold', () => {
        it.each([
            [TREES_VIX, 5, ['60.5%', '81 nights so far', '▲ 2.5 pts better than baseline, 58.0%']],
            [TREES_VIX, 20, ['61.2%', '67 nights so far', '▲ 3.0 pts better than baseline, 58.2%']],
            [MLP_VIX, 5, ['59.3%', '81 nights so far', '▲ 1.2 pts better than baseline, 58.0%']],
            [MLP_VIX, 20, ['59.7%', '67 nights so far', '▲ 1.5 pts better than baseline, 58.2%']],
            [FORMULA_VIX, 5, ['66.7%', '9 calls in 81 nights', '▲ 11.1 pts better than baseline, 55.6%']],
            [FORMULA_VIX, 20, ['71.4%', '7 calls in 67 nights', '▲ 14.3 pts better than baseline, 57.1%']],
        ])('prints %s\'s on %i days beside the baseline\'s, over its nights or its calls, which carry its note', async (name, hold, figures) => {
            const { container } = drawVix({ name: name, hold: hold });

            expect(vixStage(vixModelOf({ name: name }), hold)).toBe('scored');
            expect(nameOf(container).textContent).toBe(`Up/down accuracy, ${hold}-day hold: `);
            expect(figuresOf(container)).toEqual(figures);
            expect(linesOf(container)).toHaveLength(1);
            expect(linesOf(container)[0]).toHaveClass('model-gap-better');
            expect(daysOf(container)).toHaveAccessibleDescription(VIX_ROW_NOTE);

            await userEvent.hover(daysOf(container));

            expect(await screen.findByRole('tooltip')).toHaveTextContent(VIX_ROW_NOTE);
        });

        it('says when it is worse than the baseline, or level with it', () => {
            const scoring = (value) => {
                const model = vixModelOf();
                const held = model.holds['5d'];

                return { ...model, holds: { ...model.holds, '5d': { ...held, score: { ...held.score, acc_up: value } } } };
            };
            const worse = drawVix({ model: scoring(0.5) }).container;
            const level = drawVix({ model: scoring(0.5802) }).container;

            expect(figuresOf(worse)).toEqual(['50.0%', '81 nights so far', '▼ 8.0 pts worse than baseline, 58.0%']);
            expect(linesOf(worse)[0]).toHaveClass('model-gap-worse');
            expect(figuresOf(level)).toEqual(['58.0%', '81 nights so far', 'level with baseline, 58.0%']);
        });

        it('says one call, and one night, as one', () => {
            const { container } = drawVix({ name: FORMULA_VIX, nights: 17 });
            const model = vixModelOf({ nights: 2 });
            const one = { ...model, holds: { ...model.holds, '5d': { ...model.holds['5d'], days: 1 } } };

            expect(daysOf(container)).toHaveTextContent(/^1 call in 17 nights$/);
            expect(daysOf(drawVix({ model: one }).container)).toHaveTextContent(/^1 night so far$/);
        });

        it('holds a bar for the formula\'s calls alone while its summary is on its way, as the listing doesn\'t count them', () => {
            const formula = drawVix({ name: FORMULA_VIX, summary: undefined }).container;
            const trees = drawVix({ summary: undefined }).container;

            expect(figuresOf(formula)).toEqual(['66.7%', '', '▲ 11.1 pts better than baseline, 55.6%']);
            expect(daysOf(formula).querySelector('.graph-pending-bar')).not.toBeNull();
            expect(daysOf(formula)).toHaveAccessibleDescription(VIX_ROW_NOTE);
            expect(figuresOf(trees)).toEqual(['60.5%', '81 nights so far', '▲ 2.5 pts better than baseline, 58.0%']);
            expect(trees.querySelector('.graph-pending-bar')).toBeNull();
        });

        it('counts the formula\'s nights alone where its summary could not be had, or has no count of its calls', () => {
            const summary = vixSummaryOf({ name: FORMULA_VIX });

            [null, { ...summary, averages: null }].forEach((had) => {
                const { container } = drawVix({ name: FORMULA_VIX, summary: had });

                expect(figuresOf(container).slice(0, 2)).toEqual(['66.7%', '81 nights so far']);
                expect(container.querySelector('.graph-pending-bar')).toBeNull();
            });
        });

        it('draws its figures from the listing and its summary alone, whatever its track record', () => {
            const drawn = (props) => markupOf(drawVix({ name: FORMULA_VIX, ...props }).container);

            [undefined, null, []].forEach((rows) => expect(drawn({ rows: rows })).toBe(drawn({})));
        });

        it('is laid out as a stock model\'s row, with no loss parts', () => {
            expect(cellsOf(drawVix({ parts: true }).container))
                .toEqual(['model-cell-compare', 'model-cell-model', 'model-cell-score', 'model-cell-trend', 'model-cell-since']);
        });
    });

    describe('its name line, and under its description', () => {
        it.each([
            [TREES_VIX, 'Boosted trees', 'Boosted trees that say each night whether the VIX will close higher 5 and 20 trading days later'],
            [MLP_VIX, 'MLP', 'Neural network that says each night whether the VIX will close higher 5 and 20 trading days later'],
            [FORMULA_VIX, 'Formula', 'Formula that says on some nights that the VIX will close higher 5 and 20 trading days later'],
        ])('has %s\'s status, type and category, and no bell, even for a reader who holds an alarm on it', (name, type, description) => {
            const listing = format22ListingOf();
            const model = vixModelOf({ name: name });
            const { container } = drawVix({ name: name, type: modelTypeName(model, listing), category: categoryOf(model, listing), held: true });

            expect([...container.querySelector('.model-name-line').children].map((part) => part.textContent)).toEqual([name, 'Live', type, 'Finance']);
            expect(container.querySelector('.model-description')).toHaveTextContent(description);
            expect(container.querySelector('.model-bell')).toBeNull();
            expect(screen.queryByRole('link', { name: /^Alarm for/ })).toBeNull();
        });

        it.each(VIX_MODELS)('links to tonight\'s call on %s\'s page, last under its description, and to nothing else', (name) => {
            const { container } = drawVix({ name: name });
            const link = screen.getByRole('link', { name: 'See tonight’s call ›' });

            expect(link).toHaveAttribute('href', `/model/${name}#calls`);
            expect(container.querySelector('.model-description').nextElementSibling).toBe(link);
            expect(container.querySelector('.model-cell-model').lastElementChild).toBe(link);
            expect(screen.getAllByRole('link')).toHaveLength(2);
        });

        it('has no link to tonight\'s call once it has retired, as it makes none', () => {
            VIX_MODELS.forEach((name) => {
                const { container, unmount } = drawVix({ name: name, model: vixModelOf({ name: name, retired: '2027-05-05' }) });

                expect(screen.queryByRole('link', { name: /tonight/ })).toBeNull();
                expect(sinceOf(container)[0]).toBe('Retired May 5');

                unmount();
            });
        });
    });

    describe('its foot', () => {
        it('says when it went live, over how that version came to be, or that it never trains, and nothing of its attempts', () => {
            expect(sinceOf(drawVix().container)).toEqual(['Live since Tue May 4', 'a monthly retrain']);
            expect(sinceOf(drawVix({ name: MLP_VIX }).container)).toEqual(['Live since Tue May 4', 'a monthly retrain']);
            expect(sinceOf(drawVix({ name: FORMULA_VIX }).container)).toEqual(['Live since Tue Jan 5', 'a formula: it never trains']);
        });

        it('says a first version is one, until the first retrain', () => {
            expect(sinceOf(drawVix({ nights: 12 }).container)).toEqual(['Live since Tue Jan 5', 'its first version']);
        });
    });

    describe('its trend line', () => {
        it.each([5, 20])('is titled Average since it started, on %i days, whatever the days on the axis', (hold) => {
            const { container } = drawVix({ hold: hold });

            expect(container.querySelector('.model-cell-trend > .model-trend-span')).toHaveTextContent(/^Average since it started$/);
            expect(screen.getByRole('img', { name: `trees-vix's Up/down accuracy, ${hold}-day hold, average since it started` })).toBeInTheDocument();
            expect(drawVix({ axis: [] }).container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);
        });

        it('draws its average beside the baseline\'s, dashed, with no dots', () => {
            const { container } = drawVix();
            const colors = chartColors('light');
            const [baseline, value] = container.querySelectorAll('.recharts-line-curve');

            expect(container.querySelectorAll('.recharts-line')).toHaveLength(2);
            expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
            expect(value).toHaveAttribute('stroke', colors.better);
            expect(value).not.toHaveAttribute('stroke-dasharray');
            expect(baseline).toHaveAttribute('stroke', colors.baseline);
            expect(baseline).toHaveAttribute('stroke-dasharray', '5 4');
        });

        it.each([
            [TREES_VIX, 5, 'Apr 30', '60.5%', '58.0%'],
            [TREES_VIX, 20, 'Apr 9', '61.2%', '58.2%'],
            [FORMULA_VIX, 5, 'Apr 30', '66.7%', '55.6%'],
            [FORMULA_VIX, 20, 'Apr 9', '71.4%', '57.1%'],
        ])('names %s\'s newest night with a result on %i days under the pointer, its share right and the baseline\'s', (name, hold, day, value, baseline) => {
            const axis = vixAxisOf();
            const { container } = drawVix({ name: name, hold: hold });

            pointAt(container.querySelector('.recharts-wrapper'), nightAt(axis, axis.length - 1 - axis.findIndex((each) => shortDay(each) === day)), 18);

            expect(tipOf(container)).toEqual([day, [`Up/down accuracy, ${hold}-day hold`, value], ['Baseline', baseline]]);
        });

        it('ends on 20 days at the newest night with a 20-day result, in one piece, with no box over the nights after it', () => {
            const axis = vixAxisOf();
            const after = axis.length - 1 - axis.indexOf('2027-04-09');
            const { container } = drawVix({ hold: 20 });

            expect([axis.length, after]).toEqual([60, 14]);
            [...container.querySelectorAll('.recharts-line-curve')].map(pointsOf).forEach(({ pieces, points }) => {
                expect(pieces).toBe(1);
                expect(points).toHaveLength(60 - after);
                expect(points[points.length - 1][0]).toBeCloseTo(nightAt(axis, after), 1);
            });

            pointAt(container.querySelector('.recharts-wrapper'), nightAt(axis, 0), 18);

            expect(tipOf(container)).toBeNull();
        });

        it('is drawn from its summary\'s trend, not its track record', () => {
            const summary = vixSummaryOf();
            const newest = summary.trend.length - 1;
            const trend = summary.trend.map((point, at) => (at === newest ? { ...point, acc_up_5d: 0.9, baseline_acc_up_5d: 0.1 } : point));
            const { container } = drawVix({ summary: { ...summary, trend: trend } });

            pointAt(container.querySelector('.recharts-wrapper'), 128, 18);

            expect(tipOf(container)).toEqual(['Apr 30', ['Up/down accuracy, 5-day hold', '90.0%'], ['Baseline', '10.0%']]);
        });

        it('has a dot for the formula and one for the baseline on the first night with a call scored, and nothing of either before it', () => {
            const { container } = drawVix({ name: FORMULA_VIX, nights: 17 });
            const axis = vixAxisOf(17);
            const dots = [...container.querySelectorAll('.recharts-line-dot')];
            const colors = chartColors('light');

            expect(dots.map((dot) => dot.getAttribute('fill'))).toEqual([colors.baseline, colors.better]);
            dots.forEach((dot) => expect(Number(dot.getAttribute('cx'))).toBeCloseTo(128, 1));

            pointAt(container.querySelector('.recharts-wrapper'), nightAt(axis, 5), 18);

            expect(tipOf(container)).toBeNull();
            expect(drawVix({ name: FORMULA_VIX, nights: 19 }).container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
        });

        it('has a dot for each on a trained model\'s first scored night', () => {
            expect(drawVix({ nights: 1 }).container.querySelectorAll('.recharts-line-dot')).toHaveLength(2);
            expect(drawVix({ nights: 2 }).container.querySelectorAll('.recharts-line-dot')).toHaveLength(0);
        });

        it('holds its place, under its title, while its summary is on its way, and has a dash that says why where it could not be had', () => {
            const pending = drawVix({ summary: undefined }).container;

            expect(screen.getByLabelText('Loading the trend')).toHaveClass('model-trend-pending');
            expect(pending.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);

            const missing = drawVix({ summary: null }).container;

            expect(missing.querySelector('.model-trend-none')).toHaveTextContent(/^–$/);
            expect(missing.querySelector('.model-trend-none')).toHaveAttribute('title', 'Could not be loaded');
        });

        it('opens the box of a night tapped on a phone, and none of one with no result yet', () => {
            mockMobile = true;

            const axis = vixAxisOf();
            const twenty = drawVix({ hold: 20 }).container;
            const tap = (container, back) => act(() => tapAt(container.querySelector('.recharts-wrapper'), nightAt(axis, back), 18));

            tap(twenty, 0);
            expect(tipOf(twenty)).toBeNull();

            tap(twenty, 14);
            expect(tipOf(twenty)).toEqual(['Apr 9', ['Up/down accuracy, 20-day hold', '61.2%'], ['Baseline', '58.2%']]);
        });
    });

    it('can be ticked beside the other two of its task, and hands itself up', async () => {
        const { models, tasks } = format22ListingOf();
        const model = vixModelOf();
        const blocked = compareBlocked(model, [], undefined, tasks, [], models);

        expect(blocked).toBeNull();

        const { onPick } = drawVix({ blocked: blocked });

        await userEvent.click(screen.getByRole('checkbox', { name: 'Compare trees-vix' }));

        expect(onPick).toHaveBeenCalledWith(model);
    });
});

//
// what a VIX moves model's row says on a hold while it has no score there (#398): a
// dash, `line` in its nights' place, `gap` in the baseline's, and a dash for its trend
// line, titled `why`, whether its summary is in, on its way or could not be had, as
// none of it waits for that
//
function expectNoShare({ name, nights, hold, line, gap = '', why }) {
    const { container } = drawVix({ name: name, nights: nights, hold: hold });

    expect(figuresOf(container)).toEqual(['–', line, gap]);
    expect(daysOf(container)).toHaveAccessibleDescription(VIX_ROW_NOTE);
    expect(container.querySelector('.model-gap-arrow')).toBeNull();
    expect(container.querySelector('.model-trend-none')).toHaveTextContent(/^–$/);
    expect(container.querySelector('.model-trend-none')).toHaveAttribute('title', why);
    expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^Average since it started$/);

    [undefined, null].forEach((summary) => {
        expect(figuresOf(drawVix({ name: name, nights: nights, hold: hold, summary: summary }).container)).toEqual(['–', line, gap]);
    });
}

describe('a VIX moves model\'s row the morning after its first night, Tue Jan 5, 2027 (#398)', () => {
    holdClockOn(new Date(2027, 0, 5, 12));

    it.each(VIX_MODELS.flatMap((name) => [
        [name, 5, 'Its first result comes in on Mon, Jan 11.'],
        [name, 20, 'Its first result comes in on Tue, Feb 2.'],
    ]))('says when %s\'s first result comes in over %i days, the day its first night\'s hold ends', (name, hold, line) => {
        expect(vixStage(vixModelOf({ name: name, nights: 0 }), hold)).toBe('waiting');
        expectNoShare({ name: name, nights: 0, hold: hold, line: line, why: 'No night scored yet' });
    });

    it('reads New, and still says when it went live, and links to tonight\'s call', () => {
        const { container } = drawVix({ nights: 0 });

        expect(container.querySelector('.model-pill')).toHaveTextContent(/^New$/);
        expect(sinceOf(container)).toEqual(['Live since Tue Jan 5', 'its first version']);
        expect(screen.getByRole('link', { name: 'See tonight’s call ›' })).toHaveAttribute('href', '/model/trees-vix#calls');
    });
});

describe('a VIX moves model\'s row once the day its first result was due has gone by with none (#398)', () => {
    holdClockOn(new Date(2027, 1, 3, 12));

    it.each([5, 20])('says it has no scored nights yet on %i days, rather than a day gone by', (hold) => {
        expectNoShare({ name: TREES_VIX, nights: 0, hold: hold, line: 'no scored nights yet', why: 'No night scored yet' });
    });
});

describe('a VIX moves model\'s row with 12 nights scored over 5 days, Thu Jan 28, 2027 (#398)', () => {
    holdClockOn(new Date(2027, 0, 28, 12));

    it('says the formula has no call scored yet, over how many nights, with nothing of the baseline', () => {
        expect(vixStage(vixModelOf({ name: FORMULA_VIX, nights: 12 }), 5)).toBe('no-call');
        expectNoShare({ name: FORMULA_VIX, nights: 12, hold: 5, line: '0 of 12 nights', gap: 'No call scored yet', why: 'No call scored yet' });
    });

    it('says one night as one', () => {
        const model = vixModelOf({ name: FORMULA_VIX, nights: 12 });
        const one = { ...model, scored_days: 1, holds: { ...model.holds, '5d': { ...model.holds['5d'], days: 1 } } };

        expect(daysOf(drawVix({ name: FORMULA_VIX, nights: 12, model: one }).container)).toHaveTextContent(/^0 of 1 night$/);
    });

    it('scores the other two on the same nights, and has each wait for its first 20-day result', () => {
        expect(figuresOf(drawVix({ nights: 12 }).container)).toEqual(['50.0%', '12 nights so far', '▼ 8.3 pts worse than baseline, 58.3%']);
        expect(figuresOf(drawVix({ name: MLP_VIX, nights: 12 }).container)).toEqual(['66.7%', '12 nights so far', '▲ 8.3 pts better than baseline, 58.3%']);
        VIX_MODELS.forEach((name) => {
            expectNoShare({ name: name, nights: 12, hold: 20, line: 'Its first result comes in on Tue, Feb 2.', why: 'No night scored yet' });
        });
    });

    it('counts its 5-day nights in its pill, with a call or without one, whichever hold is picked', () => {
        [[TREES_VIX, 5], [FORMULA_VIX, 5], [FORMULA_VIX, 20]].forEach(([name, hold]) => {
            expect(drawVix({ name: name, nights: 12, hold: hold }).container.querySelector('.model-pill')).toHaveTextContent(/^New · day 12 of 20$/);
        });
    });
});

describe('a refiner model\'s row beside a Chip equipment moves model\'s (#393)', () => {
    it('keeps its own words: always up, its last 20 days, their span, its attempts and its calls', () => {
        const { container } = drawRefiner({ hold: 20 });

        expect(figuresOf(container)).toEqual(['67.5%', 'last 20 days', '▲ 2.5 pts better than always up, 65.0%']);
        expect(container.querySelector('.model-trend-span')).toHaveTextContent(/^20-day average, Feb 26 – May 21$/);
        expect(newestTip(container)).toEqual(['May 21', ['Up/down accuracy', '67.5%'], ['Always up', '65.0%']]);
        expect(sinceOf(container)).toEqual(['Live since Wed Jun 2, monthly retrain', '7 of 7 attempts went live']);
        expect(screen.getByRole('link', { name: 'See its calls ›' })).toHaveAttribute('href', '/model/mlp-refinery-floods#calls');
        expect(screen.queryByRole('link', { name: /tonight/ })).toBeNull();
    });
});
