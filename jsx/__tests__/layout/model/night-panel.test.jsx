/**
 * night-panel.test.jsx: the night picked on a model's attempts' charts, in a
 * panel under them (#318), and a home-values model's attempts by month, in
 * their place (#350).
 *
 * Note: each night is attempts-chart.jsx's attemptPoints' of a history, as the
 *       chart hands it to the panel, so the real nights of pt-options and pt-gnn
 *       read as the page reads them.
 */

import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import NightPanel, {
    AttemptsByMonth,
    MONTH_ABOUT,
    MONTH_TITLE,
    SCRATCH_NOTE,
    TUNED,
    chargeWords,
    dayList,
    daysDrawn,
    kindWords,
    monthList,
    monthsUsed,
    ranOn,
    resultWords,
    startedFrom,
    startedNote,
    tookWords,
    trainedSpan,
    tunedDays,
    whyWords,
} from '../../../import/layout/model/night-panel.jsx';
import { attemptPoints } from '../../../import/layout/model/attempts-chart.jsx';
import { readLayout } from '../../../import/general/layout-preference.js';
import { historyOf, ptGnnHistory, ptOptionsHistory, timedHistoryOf } from '../../../test-support/model-fixtures.js';

//
// pt-options' nights on `score`: its first version, Oct 21, its Oct 26 night,
// which took over, and its Oct 27 night, kept back behind the simple guess
//
function optionsNight(at, score = 'loss') {
    return attemptPoints(ptOptionsHistory(), score)[at];
}

//
// pt-gnn's Oct 27 night, which trained again after its test, and took over
//
function gnnNewest() {
    const points = attemptPoints(ptGnnHistory(), 'loss');

    return points[points.length - 1];
}

//
// the marks the chart names each box after, as plain stand-ins
//
const MARKS = {
    attempt: <svg className='model-mark' data-mark='attempt' />,
    live: <svg className='model-mark' data-mark='live' />,
    baseline: <svg className='model-mark' data-mark='baseline' />,
};

function draw(point, score = 'loss') {
    return render(<NightPanel point={point} score={score} marks={MARKS} />);
}

//
// the month `count` months after `month`, or before it where `count` is below
// zero, and `count` months from `first`, each 'YYYY-MM-01'
//
function monthShift(month, count) {
    const date = new Date(`${month}T12:00:00Z`);

    date.setUTCMonth(date.getUTCMonth() + count);

    return date.toISOString().slice(0, 10);
}

function monthsFrom(first, count) {
    return Array.from({ length: count }, (_, at) => monthShift(first, at));
}

//
// the day after `day`, the morning a night's run is named for
//
function dayAfter(day) {
    const next = new Date(`${day}T12:00:00Z`);

    next.setUTCDate(next.getUTCDate() + 1);

    return next.toISOString().slice(0, 10);
}

//
// a monthly retrain from `month`'s values (#350), as the worker hands
// tables-housing's history over: run on the night of `day` and named for the
// morning after, its months listed as the trainer lists them -- the 3 before
// its own held out, the 3 before those used to decide when to stop, and the
// 120 before those trained on -- and its 1-month losses on its test months: the
// new version's, the version in charge's, no change's and carried forward's
//
function retrainOf(month, day, [attempt, live, none, carried], night = {}) {
    const losses = (loss) => ({ loss: loss, loss_3m: null, loss_12m: null });

    return {
        day: day,
        tested: dayAfter(day),
        started: `${dayAfter(day)}T09:41:07+00:00`,
        kind: 'monthly',
        went_live: false,
        reason: null,
        version: `${day.replace(/-/g, '')}_tables-housing`,
        month: month,
        held_out_months: monthsFrom(monthShift(month, -3), 3),
        stopping_months: monthsFrom(monthShift(month, -6), 3),
        studied_months: monthsFrom(monthShift(month, -126), 120),
        training_months: 123,
        training_seconds: 1490.2,
        total_seconds: 1602.8,
        zips: 25712,
        zips_3m: null,
        zips_12m: null,
        attempt: losses(attempt),
        live: losses(live),
        baseline: losses(Math.min(none, carried)),
        no_change: losses(none),
        carried: losses(carried),
        from: null,
        from_tuned: false,
        charge: null,
        ...night,
    };
}

//
// tables-housing's first four monthly retrains (#350): October 2026's values
// made its first version, which went live, beating both simple guesses;
// November's was kept back behind last month's change carried forward,
// December's behind no change, and January 2027's, though it beat both, for
// giving every ZIP code the same prediction
//
function housingHistory() {
    return [
        retrainOf('2026-10-01', '2026-11-20', [0.0046, null, 0.0056, 0.0048], { went_live: true, reason: 'ahead_of_baseline' }),
        retrainOf('2026-11-01', '2026-12-21', [0.0049, 0.0045, 0.0057, 0.0047], { reason: 'behind_baseline', charge: '2026-11-21' }),
        retrainOf('2026-12-01', '2027-01-20', [0.0052, 0.0049, 0.005, 0.0051], { reason: 'behind_baseline', charge: '2026-11-21' }),
        retrainOf('2027-01-01', '2027-02-22', [0.0046, 0.0047, 0.0062, 0.0048], { reason: 'same_for_every_zip', charge: '2026-11-21' }),
    ];
}

//
// tables-housing's monthly retrains as attempts-chart.jsx's attemptPoints draws
// any history's nights, on loss
//
function monthlyNight(at) {
    return attemptPoints(housingHistory(), 'loss')[at];
}

//
// the home-values task, as the listing names it
//
const HOME_VALUES_TASK = { id: 'home-values', name: 'Home values', description: '', scores: ['loss'] };

function drawMonths(rows = housingHistory(), task = HOME_VALUES_TASK) {
    return render(<AttemptsByMonth rows={rows} task={task} />);
}

//
// a night whose history lists its days by kind (#318), as the trainer is to
// list them: pt-options' Oct 26 night, its days as the trainer drew them, and a
// night of late November, whose draw left eight earlier days out
//
const OCT_26 = {
    studied_days: ['2026-10-06', '2026-10-08', '2026-10-09', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-19'],
    stopping_days: ['2026-10-05', '2026-10-07', '2026-10-15'],
    skipped_days: ['2026-10-16'],
    pending_days: ['2026-10-23', '2026-10-26'],
    unpicked_days: [],
    trained_again_days: [],
};

const NOV_23 = {
    day: '2026-11-23',
    tested: '2026-11-24',
    held_out_days: ['2026-11-17', '2026-11-18', '2026-11-19'],
    studied_days: [
        '2026-10-05', '2026-10-08', '2026-10-12', '2026-10-13', '2026-10-15', '2026-10-19', '2026-10-21', '2026-10-23', '2026-10-26', '2026-10-28',
        '2026-10-30', '2026-11-02', '2026-11-05', '2026-11-06', '2026-11-09', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-16',
    ],
    stopping_days: ['2026-10-07', '2026-10-22', '2026-11-04'],
    skipped_days: ['2026-10-16'],
    pending_days: ['2026-11-20', '2026-11-23'],
    unpicked_days: ['2026-10-06', '2026-10-09', '2026-10-14', '2026-10-20', '2026-10-27', '2026-10-29', '2026-11-03', '2026-11-10'],
    trained_again_days: [],
};

function listedNight(lists, at = 3) {
    const rows = ptOptionsHistory();

    rows[at] = { ...rows[at], ...lists };

    return attemptPoints(rows, 'loss')[at];
}

//
// a night with the days fine-tuning trained on (#334), as its history lists
// them: on pt-options' Oct 26 night, its 3 test days and 3 days it trained on,
// out of order, as a list need not be in order
//
const TUNED_DAYS = ['2026-10-22', '2026-10-06', '2026-10-20', '2026-10-13', '2026-10-21', '2026-10-09'];

function withTuned(point, tuned = TUNED_DAYS) {
    return { ...point, days: { ...point.days, tuned } };
}

//
// the note on the days fine-tuning trained on, as the key gives it (#334)
//
const TUNED_NOTE = 'Once a new version beats the simple guess on its 3 test days, it’s trained a little more on those days, plus 3 older days it '
    + 'already trained on, picked at random. Then it’s scored on the validation days again. If it does more than 0.005 worse there than before, '
    + 'the version from before the fine-tune goes live instead.';

//
// what the full strip draws: each month's row, its name and then its days, each
// the date in it and its kind's class
//
function stripOf(container) {
    return [...container.querySelectorAll('.model-day-row')].map((row) => ({
        month: row.querySelector('.model-day-month').textContent,
        days: [...row.querySelectorAll('.model-day')].map((day) => [day.textContent, day.className.replace('model-day ', '')]),
    }));
}

//
// the panel's three boxes, each its name and its value
//
function boxesOf(container) {
    return [...container.querySelectorAll('.model-night-box')].map((box) => [
        box.querySelector('.model-night-box-name').textContent,
        box.querySelector('.model-night-box-value').textContent,
    ]);
}

describe('kindWords', () => {
    it('calls a model\'s first version so, before what kind of attempt made it', () => {
        expect(kindWords(optionsNight(0))).toBe('first version');
    });

    it('calls a weekly retrain a weekly full retrain, and a nightly update so', () => {
        expect(kindWords(optionsNight(2))).toBe('weekly full retrain');
        expect(kindWords(optionsNight(3))).toBe('nightly update');
    });

    it('calls a home-values model\'s monthly retrain so, never a nightly update, and its first version so (#350)', () => {
        expect(kindWords(monthlyNight(1))).toBe('monthly retrain');
        expect(kindWords(monthlyNight(3))).toBe('monthly retrain');
        expect(kindWords(monthlyNight(0))).toBe('first version');
    });
});

describe('resultWords', () => {
    it('says by how much pt-options\' Oct 26 night beat the simple guess and the version in charge, on loss', () => {
        expect(resultWords(optionsNight(3))).toBe('On loss it beat the simple guess by 0.046 and the version in charge by 0.001.');
    });

    it('says by how much its Oct 27 night lost to the simple guess, and beat the version in charge', () => {
        expect(resultWords(optionsNight(4))).toBe('On loss it lost to the simple guess by 0.013 and beat the version in charge by 0.014.');
    });

    it('gives a first version no gap to a version in charge it never had', () => {
        expect(resultWords(optionsNight(0))).toBe('On loss it lost to the simple guess by 0.062.');
    });

    it('says a new version tied one it printed level with', () => {
        expect(resultWords(gnnNewest())).toBe('On loss it beat the simple guess by 0.017 and tied the version in charge.');
        expect(resultWords({ first: false, lossGaps: { guess: 0.0001, charge: -0.0002 } })).toBe('On loss it tied the simple guess and the version in charge.');
    });

    it('stays on loss, which decides, whichever score is picked', () => {
        expect(resultWords(optionsNight(3, 'profit_auc'))).toBe(resultWords(optionsNight(3)));
    });

    it('says the gap it has where the night has only one, and nothing where it has neither', () => {
        expect(resultWords({ first: false, lossGaps: { guess: null, charge: 0.01 } })).toBe('On loss it beat the version in charge by 0.010.');
        expect(resultWords({ first: false, lossGaps: { guess: null, charge: null } })).toBe('');
    });
});

describe('startedFrom', () => {
    it('says a nightly update started from the version that took over before it, by the morning it did', () => {
        expect(startedFrom(optionsNight(3))).toBe('Started from the version that took over Sat Oct 24.');
        expect(startedFrom(optionsNight(4))).toBe('Started from the version that took over Tue Oct 27.');
    });

    it('says a weekly retrain and a first version were built from scratch', () => {
        expect(startedFrom(optionsNight(2))).toBe('Built from scratch.');
        expect(startedFrom(optionsNight(0))).toBe('Built from scratch.');
    });

    it('says nothing for a nightly update with no version before it', () => {
        expect(startedFrom({ ...optionsNight(3), from: null })).toBe('');
    });

    it('says a monthly retrain was built from scratch, as every one is, whatever version came before it (#350)', () => {
        expect(startedFrom(monthlyNight(1))).toBe('Built from scratch.');
        expect(startedFrom({ ...monthlyNight(1), from: '2026-11-21' })).toBe('Built from scratch.');
    });
});

describe('startedNote (#336)', () => {
    const SCRATCH = 'Instead of building on an earlier version, it started with new weights.';

    it('names the version a nightly update began with by the morning it took over, as the line the note opens over does', () => {
        expect(startedNote(optionsNight(3))).toBe('It began with the weights of the version that took over Sat Oct 24, and kept training them.');
        expect(startedNote(optionsNight(4))).toBe('It began with the weights of the version that took over Tue Oct 27, and kept training them.');
    });

    it('says the update began from before that version\'s fine-tune where that version went live fine-tuned, and only there', () => {
        expect(startedNote({ ...optionsNight(4), fromTuned: true }))
            .toBe('It began with the weights of the version that took over Tue Oct 27, from before its fine-tune, and kept training them.');
        expect(startedNote(optionsNight(4))).not.toMatch(/fine-tun|\bif\b/i);
    });

    it('notes that a weekly retrain and a first version started with new weights', () => {
        expect(SCRATCH_NOTE).toBe(SCRATCH);
        expect(startedNote(optionsNight(2))).toBe(SCRATCH);
        expect(startedNote(optionsNight(0))).toBe(SCRATCH);
    });

    it('notes that a monthly retrain started with new weights too, never with an earlier version\'s (#350)', () => {
        expect(startedNote(monthlyNight(1))).toBe(SCRATCH);
        expect(startedNote({ ...monthlyNight(1), from: '2026-11-21', fromTuned: true })).toBe(SCRATCH);
    });

    it('notes nothing for a nightly update with no version before it, as there is no line', () => {
        expect(startedNote({ ...optionsNight(3), from: null })).toBe('');
        expect(startedNote({ ...optionsNight(3), from: null, fromTuned: true })).toBe('');
    });

    it('gives no count of days, which the strip shows, and which would go stale', () => {
        [optionsNight(3), { ...optionsNight(4), fromTuned: true }, optionsNight(2)]
            .forEach((point) => expect(startedNote(point)).not.toMatch(/\d+ (older |earlier )?days?\b/));
    });
});

describe('chargeWords (#334)', () => {
    it('says the morning the version in charge took over, a weekly retrain\'s night as a nightly update\'s', () => {
        expect(chargeWords({ ...optionsNight(3), charge: '2026-10-24' })).toBe('took over Sat Oct 24');
        expect(chargeWords({ ...optionsNight(2), charge: '2026-10-23' })).toBe('took over Fri Oct 23');
    });

    it('says nothing on a model\'s first night, which had no version in charge, nor where the night doesn\'t say', () => {
        expect(chargeWords({ ...optionsNight(0), charge: '2026-10-21' })).toBe('');
        expect(chargeWords({ ...optionsNight(3), charge: null })).toBe('');
        expect(chargeWords({ ...optionsNight(3), charge: undefined })).toBe('');
    });
});

describe('tunedDays (#334)', () => {
    it('gives the days fine-tuning trained on, oldest first, and leaves the history\'s own as they were', () => {
        const days = { tuned: ['2026-10-22', '2026-10-06'] };

        expect(tunedDays(days)).toEqual(['2026-10-06', '2026-10-22']);
        expect(days.tuned).toEqual(['2026-10-22', '2026-10-06']);
    });

    it('gives none for a night that wasn\'t fine-tuned, or whose history doesn\'t say', () => {
        expect(tunedDays({ tuned: [] })).toEqual([]);
        expect(tunedDays({ studied: ['2026-10-06'] })).toEqual([]);
        expect(tunedDays({ tuned: '2026-10-06' })).toEqual([]);
        expect(tunedDays(null)).toEqual([]);
        expect(tunedDays(undefined)).toEqual([]);
    });
});

describe('TUNED (#334)', () => {
    it('names the days fine-tuning trained on, and says in plain words what fine-tuning is, by the trainer\'s numbers', () => {
        expect(TUNED.name).toBe('Fine-tuned on after the test');
        expect(TUNED.list).toBe('Fine-tuned on after the test');
        expect(TUNED.title).toBe('fine-tuned on after the test');
        expect(TUNED.note).toBe(TUNED_NOTE);
    });
});

describe('tookWords', () => {
    it('gives a night\'s whole time, its training and the scoring of its test days, and when it started, its day too (#327)', () => {
        expect(tookWords(optionsNight(3))).toBe('41 min 0 s in all: 39 min 13 s training, then 1 min 47 s scoring the test days. Started Tue Oct 27, 5:32 AM ET.');
    });

    it('counts the fine-tuning in all, and gives it among the parts by that name (#318, #324)', () => {
        expect(tookWords(gnnNewest())).toBe(
            '54 min 10 s in all: 41 min 36 s training, 1 min 37 s scoring the test days, then 10 min 58 s fine-tuning. Started Wed Oct 28, 4:43 AM ET.'
        );
    });

    it('leaves out when it started where the history does not say', () => {
        expect(tookWords({ ...optionsNight(3), started: null })).toBe('41 min 0 s in all: 39 min 13 s training, then 1 min 47 s scoring the test days.');
    });

    it('says a night from before the times were kept has none', () => {
        expect(tookWords(attemptPoints(timedHistoryOf(), 'loss')[0])).toBe('No times: they are kept from Oct 15, 2026 on.');
    });
});

describe('dayList', () => {
    it('names days of one month by the month once', () => {
        expect(dayList(['2026-10-20', '2026-10-21', '2026-10-22'])).toBe('Oct 20, 21 and 22');
        expect(dayList(['2026-10-20', '2026-10-21'])).toBe('Oct 20 and 21');
        expect(dayList(['2026-10-20'])).toBe('Oct 20');
    });

    it('names the month once for each month they fall in, where they cross one (#318)', () => {
        expect(dayList(['2026-09-30', '2026-10-01', '2026-10-02'])).toBe('Sep 30, and Oct 1 and 2');
        expect(dayList(['2026-10-07', '2026-10-22', '2026-11-04'])).toBe('Oct 7 and 22, and Nov 4');
    });

    it('names none for no days', () => {
        expect(dayList([])).toBe('');
    });
});

describe('NightPanel', () => {
    it('names the night by the morning its test ran and its kind, over the market day it was tested after', () => {
        const { container } = draw(optionsNight(3));

        expect(screen.getByRole('heading', { name: 'Tue Oct 27 · nightly update' })).toHaveClass('model-night-title');
        expect(container.querySelector('.model-night-sub')).toHaveTextContent(/^Tested after the market closed on Mon Oct 26\.$/);
        expect(screen.getByRole('region', { name: 'Tue Oct 27 · nightly update' })).toHaveClass('model-night-panel');
    });

    it('gives the new version\'s score, the version in charge\'s and the simple guess\'s, a box each, each named after its mark', () => {
        const { container } = draw(optionsNight(3));

        expect(boxesOf(container)).toEqual([['New version', '0.576'], ['Version in charge', '0.577'], ['Simple guess', '0.622']]);
        expect([...container.querySelectorAll('.model-night-box-name svg')].map((mark) => mark.getAttribute('data-mark')))
            .toEqual(['attempt', 'live', 'baseline']);
    });

    it('gives the scores on the score picked', () => {
        const { container } = draw(optionsNight(3, 'profit_auc'), 'profit_auc');

        expect(boxesOf(container)).toEqual([['New version', '0.733'], ['Version in charge', '0.733'], ['Simple guess', '0.626']]);
        expect(container.querySelector('.model-night-result')).toHaveTextContent('On loss it beat the simple guess by 0.046');
    });

    it('says a first version had no version in charge yet', () => {
        const { container } = draw(optionsNight(0));

        expect(boxesOf(container)[1]).toEqual(['Version in charge', 'none yet']);
        expect(screen.getByRole('heading', { name: 'Thu Oct 22 · first version' })).toBeInTheDocument();
    });

    it('says under the version in charge\'s score the morning it took over, in that box alone (#334)', () => {
        const { container } = draw({ ...optionsNight(3), charge: '2026-10-24' });
        const since = container.querySelectorAll('.model-night-box-since');

        expect(since).toHaveLength(1);
        expect(since[0]).toHaveTextContent(/^took over Sat Oct 24$/);
        expect(since[0].parentElement).toHaveClass('model-night-box-live');
        expect(since[0].previousElementSibling).toHaveClass('model-night-box-value');
        expect(boxesOf(container)[1]).toEqual(['Version in charge', '0.577']);
    });

    it('says no morning under the version in charge on a first night, nor where the night doesn\'t say (#334)', () => {
        const first = draw({ ...optionsNight(0), charge: '2026-10-21' });

        expect(first.container.querySelector('.model-night-box-since')).toBeNull();
        first.unmount();

        const unsaid = draw({ ...optionsNight(3), charge: null });

        expect(unsaid.container.querySelector('.model-night-box-since')).toBeNull();
    });

    it('says the night took over, in a pill, and then by how much it stood from each on loss, as one sentence to a screen reader', () => {
        const { container } = draw(optionsNight(3));
        const result = container.querySelector('.model-night-result');

        expect(result.querySelector('.model-night-pill-took')).toHaveTextContent(/^Took over$/);
        expect(result.querySelector('.visually-hidden')).toHaveTextContent(/^\.$/);
        expect(result).toHaveTextContent(/^Took over\. On loss it beat the simple guess by 0\.046 and the version in charge by 0\.001\.$/);
    });

    it('says a night was kept back in a pill of its own', () => {
        const { container } = draw(optionsNight(4));

        expect(container.querySelector('.model-night-pill-kept')).toHaveTextContent(/^Kept back$/);
        expect(container.querySelector('.model-night-pill-took')).toBeNull();
    });

    it('says nothing after the pill where the night has no gap to say', () => {
        const { container } = draw({ ...optionsNight(3), lossGaps: { guess: null, charge: null } });

        expect(container.querySelector('.model-night-result')).toHaveTextContent(/^Took over$/);
    });

    it('says where the new version started, and how long it took', () => {
        const { container } = draw(optionsNight(3));
        const lines = [...container.querySelectorAll('.model-night-line')].map((line) => line.textContent);

        expect(lines).toEqual([
            'Started from the version that took over Sat Oct 24.',
            'How long it took: 41 min 0 s in all: 39 min 13 s training, then 1 min 47 s scoring the test days. Started Tue Oct 27, 5:32 AM ET.',
        ]);
        expect(container.querySelector('.model-night-line-name')).toHaveTextContent(/^How long it took:$/);
    });

    it('leaves out where it started for a nightly update with no version before it', () => {
        const { container } = draw({ ...optionsNight(3), from: null });

        expect([...container.querySelectorAll('.model-night-line')]).toHaveLength(1);
        expect(container.querySelector('.model-night-from')).toBeNull();
        expect(container.querySelector('.model-night-line .model-noted')).toBeNull();
    });

    it('puts an info icon after where a nightly update started, its note saying it kept training that version (#336)', () => {
        const { container } = draw(optionsNight(3));
        const line = container.querySelector('.model-night-from');
        const noted = line.querySelector('.model-noted');

        expect(line).toHaveClass('model-night-line');
        expect(line.children).toHaveLength(1);
        expect(noted).toHaveTextContent(/^Started from the version that took over Sat Oct 24\.$/);
        expect(noted).toHaveAccessibleDescription('It began with the weights of the version that took over Sat Oct 24, and kept training them.');
        expect(noted).toHaveAttribute('tabindex', '0');
        expect(noted.querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('puts an info icon after "Built from scratch." on a weekly retrain and a first version, its note saying it started with new weights (#336)', () => {
        [optionsNight(2), optionsNight(0)].forEach((point) => {
            const { container, unmount } = draw(point);
            const noted = container.querySelector('.model-night-from .model-noted');

            expect(noted).toHaveTextContent(/^Built from scratch\.$/);
            expect(noted).toHaveAccessibleDescription(SCRATCH_NOTE);
            expect(noted.querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
            unmount();
        });
    });

    it('says in the note of an update that began from a fine-tuned version that it began from before the fine-tune (#336)', () => {
        const { container } = draw({ ...optionsNight(4), fromTuned: true });

        expect(container.querySelector('.model-night-from .model-noted')).toHaveAccessibleDescription(
            'It began with the weights of the version that took over Tue Oct 27, from before its fine-tune, and kept training them.',
        );
    });

    it('gives pt-gnn\'s Oct 27 night\'s whole time, its fine-tuning among its parts (#318, #324)', () => {
        const { container } = draw(gnnNewest());

        expect(container.querySelectorAll('.model-night-line')[1]).toHaveTextContent(
            'How long it took: 54 min 10 s in all: 41 min 36 s training, 1 min 37 s scoring the test days, then 10 min 58 s fine-tuning. Started Wed Oct 28, 4:43 AM ET.'
        );
    });

    it('shows its test days as a strip under their month, keyed, and beside it how many earlier days it trained or validated on (#334)', () => {
        const { container } = draw(optionsNight(3));
        const days = container.querySelector('.model-night-days');
        const strip = days.querySelector('.model-day-strip');
        const key = days.querySelector('.model-day-legend');
        const lists = days.querySelector('.model-day-lists');

        expect(within(days).getByRole('heading', { name: 'Which days it used' })).toBeInTheDocument();
        expect(strip).toHaveAttribute('aria-hidden', 'true');
        expect([...strip.children].map((each) => each.textContent)).toEqual(['Oct', '20', '21', '22']);
        expect([...strip.querySelectorAll('.model-day')].map((day) => day.getAttribute('title')))
            .toEqual(['Oct 20: test, never trained on', 'Oct 21: test, never trained on', 'Oct 22: test, never trained on']);
        strip.querySelectorAll('.model-day')
            .forEach((day) => expect(day.className).toBe('model-day model-day-test'));
        expect(key).toHaveTextContent(/^Test, never trained on$/);
        expect(key).not.toHaveAttribute('aria-hidden');
        expect(key.querySelector('.model-day-swatch')).toHaveAttribute('aria-hidden', 'true');
        expect([...lists.querySelectorAll('dt')].map((name) => name.textContent)).toEqual(['Training and validation', 'Test']);
        expect([...lists.querySelectorAll('dd')].map((value) => value.textContent)).toEqual(['10 earlier days', 'Oct 20, 21 and 22']);
    });

    it('keeps the count of earlier days on the screen, which no strip shows, and gives the test days in words to a screen reader alone (#334)', () => {
        const { container } = draw(optionsNight(3));
        const lists = container.querySelector('.model-day-lists');
        const [count, test] = lists.children;

        expect(lists).not.toHaveClass('visually-hidden');
        expect(count).not.toHaveClass('visually-hidden');
        expect(test).toHaveClass('visually-hidden');
        expect(test).toHaveTextContent(/^TestOct 20, 21 and 22$/);
    });

    it('names a month again where the test days cross into the next', () => {
        const { container } = draw({ ...optionsNight(3), test: ['2026-09-30', '2026-10-01', '2026-10-02'] });

        expect([...container.querySelector('.model-day-strip').children].map((each) => each.textContent)).toEqual(['Sep', '30', 'Oct', '1', '2']);
        expect(container.querySelectorAll('.model-day-lists dd')[1]).toHaveTextContent(/^Sep 30, and Oct 1 and 2$/);
    });

    it('counts one earlier day as a day', () => {
        const { container } = draw({ ...optionsNight(3), studied: 1 });

        expect(container.querySelector('.model-day-lists dd')).toHaveTextContent(/^1 earlier day$/);
    });

    it('gives the count alone where the history lists no test days, and the test days alone where it gives no count', () => {
        const counted = draw({ ...optionsNight(3), test: [] });

        expect(counted.container.querySelector('.model-day-strip')).toBeNull();
        expect(counted.container.querySelector('.model-day-legend')).toBeNull();
        expect([...counted.container.querySelectorAll('.model-day-lists dt')].map((name) => name.textContent)).toEqual(['Training and validation']);
        expect(counted.container.querySelector('.model-day-lists')).not.toHaveClass('visually-hidden');
        counted.unmount();

        const listed = draw({ ...optionsNight(3), studied: null });

        expect([...listed.container.querySelectorAll('.model-day-lists dt')].map((name) => name.textContent)).toEqual(['Test']);
        expect(listed.container.querySelector('.model-day-lists')).toHaveClass('visually-hidden');
    });

    it('leaves out which days it used where the history says neither', () => {
        const [older] = attemptPoints(historyOf(1, { 0: { held_out_days: undefined, training_days: undefined } }), 'loss');
        const { container } = draw(older);

        expect(container.querySelector('.model-night-days')).toBeNull();
        expect(screen.queryByText('Which days it used')).toBeNull();
    });
});

describe('daysDrawn (#318)', () => {
    it('gives each kind of day a night\'s history lists, its test days among them, in the key\'s order, and only those it has', () => {
        const drawn = daysDrawn(['2026-10-20', '2026-10-21', '2026-10-22'], listedNight(OCT_26).days);

        expect(drawn.map((kind) => [kind.key, kind.days.length])).toEqual([['studied', 7], ['stopping', 3], ['test', 3], ['skipped', 1], ['pending', 2]]);
    });

    it('sorts each kind\'s days, oldest first, and leaves the history\'s own as they were', () => {
        const days = { studied: ['2026-10-09', '2026-10-06'], stopping: [], skipped: [], pending: [], unpicked: [] };

        expect(daysDrawn([], days)[0].days).toEqual(['2026-10-06', '2026-10-09']);
        expect(days.studied).toEqual(['2026-10-09', '2026-10-06']);
    });

    it('gives none until the history lists the days a night trained on, as one from before format 8 doesn\'t', () => {
        expect(daysDrawn(['2026-10-20'], { studied: [], stopping: ['2026-10-05'], skipped: [], pending: [], unpicked: [] })).toBeNull();
        expect(daysDrawn(['2026-10-20'], null)).toBeNull();
        expect(daysDrawn(['2026-10-20'], {})).toBeNull();
    });

    it('takes a kind the history has no list of as none', () => {
        expect(daysDrawn([], { studied: ['2026-10-06'] }).map((kind) => kind.key)).toEqual(['studied']);
    });
});

describe('NightPanel\'s full strip, once the history lists the days (#318)', () => {
    it('draws every day in the look of its kind, oldest first, after its month\'s name, each titled with what it was', () => {
        const { container } = draw(listedNight(OCT_26));
        const strip = container.querySelector('.model-day-strip');

        expect(strip).toHaveClass('model-day-rows');
        expect(strip).toHaveAttribute('aria-hidden', 'true');
        expect(stripOf(container)).toEqual([{
            month: 'Oct',
            days: [
                ['5', 'model-day-stopping'], ['6', 'model-day-studied'], ['7', 'model-day-stopping'], ['8', 'model-day-studied'],
                ['9', 'model-day-studied'], ['12', 'model-day-studied'], ['13', 'model-day-studied'], ['14', 'model-day-studied'],
                ['15', 'model-day-stopping'], ['16', 'model-day-skipped'], ['19', 'model-day-studied'], ['20', 'model-day-test'],
                ['21', 'model-day-test'], ['22', 'model-day-test'], ['23', 'model-day-pending'], ['26', 'model-day-pending'],
            ],
        }]);
        expect([...strip.querySelectorAll('.model-day')].slice(0, 2).map((day) => day.getAttribute('title')))
            .toEqual(['Oct 5: validation, never trained on', 'Oct 6: trained on']);
        expect(strip.querySelector('.model-day-test')).toHaveAttribute('title', 'Oct 20: test, never trained on');
        expect(strip.querySelector('.model-day-skipped')).toHaveAttribute('title', 'Oct 16: skipped, incomplete data');
        expect(strip.querySelector('.model-day-pending')).toHaveAttribute('title', 'Oct 23: results not in yet');
        expect(strip.querySelector('.model-day-tuned')).toBeNull();
    });

    it('keys only the kinds it draws, by training, validation and test, each after a swatch of its look the key hides from a screen reader (#334)', () => {
        const { container } = draw(listedNight(OCT_26));
        const legend = container.querySelector('.model-day-legend');
        const key = [...legend.querySelectorAll('li')];

        expect(key.map((item) => item.textContent)).toEqual([
            'Trained on', 'Validation, never trained on', 'Test, never trained on', 'Skipped, incomplete data', 'Results not in yet',
        ]);
        expect(key.map((item) => item.querySelector('.model-day-swatch').className.replace('model-day-swatch ', ''))).toEqual([
            'model-day-studied', 'model-day-stopping', 'model-day-test', 'model-day-skipped', 'model-day-pending',
        ]);
        expect(legend).not.toHaveAttribute('aria-hidden');
        key.forEach((item) => expect(item.querySelector('.model-day-swatch')).toHaveAttribute('aria-hidden', 'true'));
        expect(screen.queryByText('Training and validation')).toBeNull();
        expect(screen.queryByText('Not picked this night')).toBeNull();
    });

    it('says each kind\'s days in words to a screen reader alone, as the strip and its key say them on the screen (#334)', () => {
        const { container } = draw(listedNight(OCT_26));
        const lists = container.querySelector('.model-day-lists');

        expect(lists).toHaveClass('visually-hidden');
        expect([...lists.querySelectorAll('dt')].map((name) => name.textContent))
            .toEqual(['Trained on', 'Validation', 'Test', 'Skipped', 'Results not in yet']);
        expect([...lists.querySelectorAll('dd')].map((value) => value.textContent))
            .toEqual(['Oct 6, 8, 9, 12, 13, 14 and 19', 'Oct 5, 7 and 15', 'Oct 20, 21 and 22', 'Oct 16', 'Oct 23 and 26']);
        expect(lists.querySelector('.model-noted')).toBeNull();
    });

    it('notes in the key, after the validation days\' name, how they decide when training stops, and on no other kind (#324, #334)', () => {
        const { container } = draw(listedNight(OCT_26));
        const noted = [...container.querySelectorAll('.model-day-legend .model-noted')];

        expect(noted).toHaveLength(1);
        expect(noted[0]).toHaveTextContent(/^Validation, never trained on$/);
        expect(noted[0].parentElement.querySelector('.model-day-stopping')).toBeInTheDocument();
        expect(noted[0]).toHaveAccessibleDescription(
            'The model never trains on these days. After each epoch it’s scored on them, and training stops once that score stops getting better. '
            + 'It keeps the epoch that scored best.',
        );
        expect(noted[0].querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('marks each day fine-tuning trained on by its box\'s corner, each keeping its kind\'s look, and says so in its title (#334)', () => {
        const { container } = draw(withTuned(listedNight(OCT_26)));
        const tuned = [...container.querySelectorAll('.model-day-row .model-day-tuned')];

        expect(tuned.map((day) => [day.textContent, day.className])).toEqual([
            ['6', 'model-day model-day-studied model-day-tuned'],
            ['9', 'model-day model-day-studied model-day-tuned'],
            ['13', 'model-day model-day-studied model-day-tuned'],
            ['20', 'model-day model-day-test model-day-tuned'],
            ['21', 'model-day model-day-test model-day-tuned'],
            ['22', 'model-day model-day-test model-day-tuned'],
        ]);
        expect(tuned[0]).toHaveAttribute('title', 'Oct 6: trained on; fine-tuned on after the test');
        expect(tuned[3]).toHaveAttribute('title', 'Oct 20: test, never trained on; fine-tuned on after the test');
        expect(container.querySelector('.model-day[title^="Oct 8"]')).toHaveAttribute('title', 'Oct 8: trained on');
        expect(container.querySelectorAll('.model-day-row .model-day')).toHaveLength(16);
    });

    it('keys the days fine-tuning trained on last, after a swatch with the corner, and notes what fine-tuning is (#334)', () => {
        const { container } = draw(withTuned(listedNight(OCT_26)));
        const last = container.querySelector('.model-day-legend li:last-child');
        const noted = last.querySelector('.model-noted');

        expect(last).toHaveTextContent(/^Fine-tuned on after the test$/);
        expect(last.querySelector('.model-day-swatch')).toHaveClass('model-day-swatch-tuned');
        expect(last.querySelector('.model-day-swatch')).toHaveAttribute('aria-hidden', 'true');
        expect(noted).toHaveAccessibleDescription(TUNED_NOTE);
        expect(container.querySelectorAll('.model-day-legend .model-noted')).toHaveLength(2);
    });

    it('says the days fine-tuning trained on in words to a screen reader, last, oldest first (#334)', () => {
        const { container } = draw(withTuned(listedNight(OCT_26)));
        const line = container.querySelector('.model-day-lists').lastChild;

        expect(line.querySelector('dt')).toHaveTextContent(/^Fine-tuned on after the test$/);
        expect(line.querySelector('dd')).toHaveTextContent(/^Oct 6, 9, 13, 20, 21 and 22$/);
    });

    it('neither marks nor keys fine-tuning on a night that wasn\'t fine-tuned (#334)', () => {
        const { container } = draw(withTuned(listedNight(OCT_26), []));

        expect(container.querySelector('.model-day-tuned')).toBeNull();
        expect(container.querySelector('.model-day-swatch-tuned')).toBeNull();
        expect(screen.queryByText('Fine-tuned on after the test')).toBeNull();
    });

    it('draws a row for each month, and the days the night didn\'t pick, outlined, keyed and in words', () => {
        const { container } = draw(listedNight(NOV_23, 4));
        const strip = stripOf(container);
        const unpicked = container.querySelectorAll('.model-day-unpicked:not(.model-day-swatch)');
        const lists = [...container.querySelectorAll('.model-day-lists > div')].map((line) => [line.firstChild.textContent, line.lastChild.textContent]);

        expect(strip.map((row) => row.month)).toEqual(['Oct', 'Nov']);
        expect(strip.map((row) => row.days.length)).toEqual([20, 16]);
        expect([...unpicked].map((day) => day.textContent)).toEqual(['6', '9', '14', '20', '27', '29', '3', '10']);
        expect(unpicked[0]).toHaveAttribute('title', 'Oct 6: not picked this night');
        expect(container.querySelector('.model-day-legend li:last-child')).toHaveTextContent(/^Not picked this night$/);
        expect(lists).toEqual([
            ['Trained on', 'Oct 5, 8, 12, 13, 15, 19, 21, 23, 26, 28 and 30, and Nov 2, 5, 6, 9, 11, 12, 13 and 16'],
            ['Validation', 'Oct 7 and 22, and Nov 4'],
            ['Test', 'Nov 17, 18 and 19'],
            ['Skipped', 'Oct 16'],
            ['Results not in yet', 'Nov 20 and 23'],
            ['Not picked this night', 'Oct 6, 9, 14, 20, 27 and 29, and Nov 3 and 10'],
        ]);
    });

    it('draws a day the history lists twice once, as the first of its kinds', () => {
        const { container } = draw(listedNight({ ...OCT_26, unpicked_days: ['2026-10-06'] }));

        expect(container.querySelectorAll('.model-day-row .model-day')).toHaveLength(16);
        expect(container.querySelector('.model-day[title^="Oct 6"]')).toHaveClass('model-day-studied');
        expect(container.querySelector('.model-day-lists').lastChild).toHaveTextContent(/^Not picked this nightOct 6$/);
    });

    it('keeps the test days and the count for a night handed in with no lists at all', () => {
        const { days, ...bare } = optionsNight(3);
        const { container } = draw(bare);

        expect(days.studied).toEqual([]);
        expect([...container.querySelectorAll('.model-day-lists dt')].map((name) => name.textContent)).toEqual(['Training and validation', 'Test']);
    });

    it('keeps the test days and the count until the history lists the days the night trained on, and marks none fine-tuned there', () => {
        const { container } = draw(withTuned(listedNight({ ...OCT_26, studied_days: [] })));

        expect(container.querySelector('.model-day-rows')).toBeNull();
        expect([...container.querySelector('.model-day-strip').children].map((each) => each.textContent)).toEqual(['Oct', '20', '21', '22']);
        expect([...container.querySelectorAll('.model-day-lists dt')].map((name) => name.textContent)).toEqual(['Training and validation', 'Test']);
        expect(container.querySelector('.model-day-tuned')).toBeNull();
        expect(screen.queryByText('Fine-tuned on after the test')).toBeNull();
    });
});

describe('NightPanel, for a monthly retrain and beside one (#350)', () => {
    it('names a monthly retrain so, never a nightly update, and says it was built from scratch', () => {
        const { container } = draw(monthlyNight(1));

        expect(screen.getByRole('heading', { name: 'Tue Dec 22 · monthly retrain' })).toHaveClass('model-night-title');
        expect(container.querySelector('.model-night-from .model-noted')).toHaveTextContent(/^Built from scratch\.$/);
        expect(container.querySelector('.model-night-from .model-noted')).toHaveAccessibleDescription(SCRATCH_NOTE);
        expect(container.textContent).not.toMatch(/nightly update/);
    });

    it('leaves a daily model\'s nights as they were: a nightly update started from the version before it, a weekly retrain from scratch', () => {
        expect(kindWords(optionsNight(3))).toBe('nightly update');
        expect(kindWords(optionsNight(2))).toBe('weekly full retrain');
        expect(startedFrom(optionsNight(3))).toBe('Started from the version that took over Sat Oct 24.');
        expect(startedFrom(optionsNight(2))).toBe('Built from scratch.');
    });

    it('says no reason a daily night went live or was kept back, though its history gives one, and reads as it did without it', () => {
        const reasoned = ptOptionsHistory().map((row) => ({ ...row, reason: row.went_live ? 'ahead_of_live' : 'behind_baseline' }));
        const said = draw(attemptPoints(reasoned, 'loss')[4]).container.textContent;
        const plain = draw(optionsNight(4)).container.textContent;

        expect(said).toBe(plain);
        expect(said).not.toMatch(/Worse than|simple guesses|behind_baseline|ahead_of_live/);
    });
});

describe('AttemptsByMonth (#350)', () => {
    // a fold is kept, as a reader's is: none is left for the cases after these
    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    //
    // the table's column names, and its rows, each its cells' words, the
    // housing market month's first
    //
    const headersOf = (container) => [...container.querySelectorAll('.model-month-table thead th')].map((cell) => cell.textContent);
    const rowsOf = (container) => [...container.querySelectorAll('.model-month-table tbody tr')]
        .map((row) => [...row.children].map((cell) => cell.textContent));

    //
    // the months the attempt picked used: each box's title, the month and the
    // year in it, and its kind's class
    //
    const stripOfMonths = (container) => [...container.querySelectorAll('.model-month-used .model-month-cell')].map((cell) => ({
        title: cell.getAttribute('title'),
        words: [...cell.children].map((part) => part.textContent),
        look: cell.className.replace('model-day model-month-cell', '').trim(),
    }));

    const pick = (month) => userEvent.click(screen.getByRole('button', { name: month }));

    it('is a card of its own, titled, with the morning the newest attempt ran beside its title, and what an attempt is under it', () => {
        const { container } = drawMonths();
        const card = screen.getByRole('region', { name: MONTH_TITLE });

        expect(MONTH_TITLE).toBe('Attempts by month');
        expect(card).toHaveClass('model-card', 'model-month-attempts');
        expect(screen.getByRole('heading', { level: 5, name: 'Attempts by month' })).toHaveClass('model-fold-title');
        expect(container.querySelector('.model-attempts-top .model-attempts-newest')).toHaveTextContent(/^Newest attempt: Tue Feb 23, 2027$/);
        expect(container.querySelector('.model-card-sub')).toHaveTextContent(MONTH_ABOUT);
        expect(MONTH_ABOUT).toBe(
            'Once a month, on the first nightly run after a new month of home values counts (from the 20th of the month after it), the trainer '
            + 'builds a new version from scratch. It tests it on the newest 3 months whose 1-month change is known, which it never trained on. '
            + 'The new version goes live if its loss there is lower than both simple guesses’. Other nights it does nothing. Lower is better. '
            + 'Pick a month to see which months its attempt used.',
        );
    });

    it('lists the attempts newest first, each its housing market month, the morning it ran, what came of it and why', () => {
        const { container } = drawMonths();

        expect(screen.getByRole('table', { name: 'Each month’s attempt: its loss on the held-out months, 1-month hold' }))
            .toBe(container.querySelector('.model-month-table table'));
        expect(headersOf(container)).toEqual([
            'Housing market month', 'Ran on', 'Result', 'Why', 'New version', 'Version in charge', 'No change', 'Carried forward',
        ]);
        expect(rowsOf(container).map((row) => row.slice(0, 4))).toEqual([
            ['Jan 2027', 'Tue Feb 23, 2027', 'Kept back', 'Same prediction for every ZIP code, so kept back though it beat both simple guesses.'],
            ['Dec 2026', 'Thu Jan 21, 2027', 'Kept back', 'Worse than no change.'],
            ['Nov 2026', 'Tue Dec 22, 2026', 'Kept back', 'Worse than carried forward.'],
            ['Oct 2026', 'Sat Nov 21, 2026', 'Went live', 'Beat both simple guesses.'],
        ]);
    });

    it('gives each attempt\'s 1-month loss on its test months to 4 places, beside the version in charge\'s, none yet for the first, and both simple guesses\'', () => {
        const { container } = drawMonths();

        expect(rowsOf(container).map((row) => row.slice(4))).toEqual([
            ['0.0046', '0.0047', '0.0062', '0.0048'],
            ['0.0052', '0.0049', '0.0050', '0.0051'],
            ['0.0049', '0.0045', '0.0057', '0.0047'],
            ['0.0046', 'none yet', '0.0056', '0.0048'],
        ]);
        expect([...container.querySelectorAll('.model-month-table tbody td.model-month-num')]).toHaveLength(16);
    });

    it('prints the losses to 4 places for its own model where the page hands it no task', () => {
        [null, undefined].forEach((task) => {
            const { container, unmount } = render(<AttemptsByMonth rows={housingHistory()} task={task} />);

            expect(rowsOf(container)[3].slice(4)).toEqual(['0.0046', 'none yet', '0.0056', '0.0048']);
            unmount();
        });
    });

    it('says none yet only while no attempt before it has gone live, and a dash for a version in charge\'s loss the history lacks', () => {
        const rows = housingHistory();

        rows[0] = { ...rows[0], went_live: false, reason: 'behind_baseline' };
        rows[2] = { ...rows[2], live: { loss: null } };

        const { container } = drawMonths(rows);

        expect(rowsOf(container).map((row) => row[5])).toEqual(['0.0047', 'none yet', '0.0045', 'none yet']);
        rows[0] = { ...rows[0], went_live: true };

        const { container: again } = drawMonths(rows);

        expect(rowsOf(again).map((row) => row[5])).toEqual(['0.0047', '–', '0.0045', 'none yet']);
    });

    it('marks what came of each attempt in a pill of its own', () => {
        const { container } = drawMonths();
        const pills = [...container.querySelectorAll('.model-month-table tbody .model-res')];

        expect(pills.map((pill) => [pill.textContent, pill.className])).toEqual([
            ['Kept back', 'model-res model-res-kept'],
            ['Kept back', 'model-res model-res-kept'],
            ['Kept back', 'model-res model-res-kept'],
            ['Went live', 'model-res model-res-live'],
        ]);
    });

    it('picks the newest attempt at first, its month pressed and its row lit, and shows the months it used', () => {
        const { container } = drawMonths();
        const picked = container.querySelectorAll('.model-month-picked');

        expect(picked).toHaveLength(1);
        expect(picked[0].querySelector('th')).toHaveTextContent(/^Jan 2027$/);
        expect(screen.getByRole('button', { name: 'Jan 2027' })).toHaveAttribute('aria-pressed', 'true');
        ['Dec 2026', 'Nov 2026', 'Oct 2026'].forEach((month) => expect(screen.getByRole('button', { name: month })).toHaveAttribute('aria-pressed', 'false'));
        expect(within(container.querySelector('.model-month-used')).getByRole('heading', { level: 6, name: 'Which months it used' }))
            .toHaveClass('model-month-used-title');
        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Jan 2027’s values · ran Tue Feb 23, 2027 · kept back$/);
        expect(stripOfMonths(container).map((cell) => cell.title)).toEqual([
            'Jan 2026: trained on', 'Feb 2026: trained on', 'Mar 2026: trained on', 'Apr 2026: trained on', 'May 2026: trained on',
            'Jun 2026: trained on', 'Jul 2026: used to decide when to stop', 'Aug 2026: used to decide when to stop',
            'Sep 2026: used to decide when to stop', 'Oct 2026: held out, to test it', 'Nov 2026: held out, to test it',
            'Dec 2026: held out, to test it', 'Jan 2027: newest month, its change not known yet',
        ]);
    });

    it('shows the 13 months up to a picked attempt\'s month, each marked as its history lists it, the first version\'s from Oct 2025', async () => {
        const { container } = drawMonths();

        await pick('Oct 2026');

        const strip = stripOfMonths(container);

        expect(screen.getByRole('button', { name: 'Oct 2026' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Jan 2027' })).toHaveAttribute('aria-pressed', 'false');
        expect(container.querySelector('.model-month-picked th')).toHaveTextContent(/^Oct 2026$/);
        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Oct 2026’s values · ran Sat Nov 21, 2026 · went live$/);
        expect(strip).toHaveLength(13);
        expect(strip.map((cell) => cell.words)).toEqual([
            ['Oct', '2025'], ['Nov', '2025'], ['Dec', '2025'], ['Jan', '2026'], ['Feb', '2026'], ['Mar', '2026'], ['Apr', '2026'],
            ['May', '2026'], ['Jun', '2026'], ['Jul', '2026'], ['Aug', '2026'], ['Sep', '2026'], ['Oct', '2026'],
        ]);
        expect(strip.map((cell) => cell.look)).toEqual([
            ...Array(6).fill('model-day-studied'), ...Array(3).fill('model-day-stopping'), ...Array(3).fill('model-day-test'), 'model-day-pending',
        ]);
        expect(strip.map((cell) => cell.title)).toEqual([
            'Oct 2025: trained on', 'Nov 2025: trained on', 'Dec 2025: trained on', 'Jan 2026: trained on', 'Feb 2026: trained on',
            'Mar 2026: trained on', 'Apr 2026: used to decide when to stop', 'May 2026: used to decide when to stop',
            'Jun 2026: used to decide when to stop', 'Jul 2026: held out, to test it', 'Aug 2026: held out, to test it',
            'Sep 2026: held out, to test it', 'Oct 2026: newest month, its change not known yet',
        ]);
        expect(container.querySelector('.model-month-used .model-day-strip')).toHaveAttribute('aria-hidden', 'true');
        expect([...container.querySelectorAll('.model-month-cell')].map((cell) => cell.lastChild.className)).toEqual(Array(13).fill('model-month-year'));
    });

    it('keys the kinds of month it draws, each after a swatch of its look the key hides from a screen reader', () => {
        const { container } = drawMonths();
        const key = [...container.querySelectorAll('.model-month-used .model-day-legend li')];

        expect(key.map((item) => item.textContent)).toEqual([
            'Trained on', 'Used to decide when to stop', 'Held out, to test it', 'Newest month, its change not known yet',
        ]);
        expect(key.map((item) => item.querySelector('.model-day-swatch').className.replace('model-day-swatch ', ''))).toEqual([
            'model-day-studied', 'model-day-stopping', 'model-day-test', 'model-day-pending',
        ]);
        key.forEach((item) => expect(item.querySelector('.model-day-swatch')).toHaveAttribute('aria-hidden', 'true'));
        expect(container.querySelector('.model-month-used .model-noted')).toBeNull();
    });

    it('says every month the attempt trained on under the strip, which shows only the newest, and the other months in words to a screen reader alone', async () => {
        const { container } = drawMonths();

        await pick('Oct 2026');

        const lists = container.querySelector('.model-month-used .model-day-lists');
        const [trained, ...rest] = lists.children;

        expect(lists).not.toHaveClass('visually-hidden');
        expect(trained).not.toHaveClass('visually-hidden');
        expect([trained.querySelector('dt').textContent, trained.querySelector('dd').textContent])
            .toEqual(['Trained on', 'Apr 2016 to Mar 2026: 120 months, the newest 6 shown']);
        expect(rest.map((line) => [line.className, line.querySelector('dt').textContent, line.querySelector('dd').textContent])).toEqual([
            ['visually-hidden', 'Used to decide when to stop', 'Apr, May and Jun 2026'],
            ['visually-hidden', 'Held out, to test it', 'Jul, Aug and Sep 2026'],
            ['visually-hidden', 'Newest month, its change not known yet', 'Oct 2026'],
        ]);
    });

    it('draws a month no list names plain and keys no kind for it, and leaves out what the history doesn\'t list', () => {
        const rows = housingHistory();

        rows[3] = { ...rows[3], studied_months: undefined, stopping_months: ['2026-08-01', '2026-09-01'] };

        const { container } = drawMonths(rows);
        const strip = stripOfMonths(container);

        expect(strip.map((cell) => cell.look)).toEqual([
            ...Array(7).fill(''), 'model-day-stopping', 'model-day-stopping', ...Array(3).fill('model-day-test'), 'model-day-pending',
        ]);
        expect(strip[0].title).toBe('Jan 2026');
        expect(strip[6].title).toBe('Jul 2026');
        expect([...container.querySelectorAll('.model-month-used .model-day-legend li')].map((item) => item.textContent))
            .toEqual(['Used to decide when to stop', 'Held out, to test it', 'Newest month, its change not known yet']);
        expect(container.querySelector('.model-month-used .model-day-lists')).toHaveClass('visually-hidden');
        expect([...container.querySelectorAll('.model-month-used .model-day-lists dt')].map((name) => name.textContent))
            .toEqual(['Used to decide when to stop', 'Held out, to test it', 'Newest month, its change not known yet']);
        expect(container.querySelector('.model-month-used .model-day-lists dd')).toHaveTextContent(/^Aug and Sep 2026$/);
    });

    it('keeps the attempt picked as the history is drawn again, and goes back to the newest once it is gone', async () => {
        const { container, rerender } = drawMonths();

        await pick('Nov 2026');
        rerender(<AttemptsByMonth rows={housingHistory()} task={HOME_VALUES_TASK} />);

        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Nov 2026’s values/);
        rerender(<AttemptsByMonth rows={housingHistory().filter((row) => row.month !== '2026-11-01')} task={HOME_VALUES_TASK} />);

        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Jan 2027’s values/);
        expect(screen.getByRole('button', { name: 'Jan 2027' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('leaves out a history row with no month, and says so where none has one', () => {
        const rows = housingHistory();

        rows[1] = { ...rows[1], month: null };

        const some = drawMonths(rows);

        expect(rowsOf(some.container).map((row) => row[0])).toEqual(['Jan 2027', 'Dec 2026', 'Oct 2026']);
        some.unmount();

        const { container } = drawMonths(rows.map((row) => ({ ...row, month: undefined })));

        expect(container.querySelector('.model-status-empty')).toHaveTextContent(/^No monthly retrains yet\.$/);
        expect(container.querySelector('.model-month-table')).toBeNull();
        expect(container.querySelector('.model-month-used')).toBeNull();
        expect(container.querySelector('.model-attempts-newest')).toBeNull();
        expect(container.querySelector('.model-card-sub')).toHaveTextContent(MONTH_ABOUT);
    });

    it('folds down to its title, by the name the attempts card folds by, and opens again', async () => {
        const { container } = drawMonths();
        const title = () => screen.getByRole('button', { name: MONTH_TITLE });

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-month-table')).toBeNull();
        expect(container.querySelector('.model-month-used')).toBeNull();
        expect(container.querySelector('.model-card-sub')).toBeNull();
        expect(container.querySelector('.model-attempts-newest')).toBeNull();
        expect(screen.getByRole('region', { name: MONTH_TITLE })).toHaveClass('model-card', 'model-month-attempts');
        expect(readLayout('model-page', 'wide').fold).toEqual({ attempts: true });

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(container.querySelector('.model-month-table')).not.toBeNull();
    });
});

describe('whyWords (#350)', () => {
    it('says a new version that went live beat both simple guesses', () => {
        expect(whyWords({ reason: 'ahead_of_baseline' })).toBe('Beat both simple guesses.');
    });

    it('names the better simple guess, the one with the lower loss, where a new version didn\'t beat it', () => {
        expect(whyWords({ reason: 'behind_baseline', no_change: { loss: 0.005 }, carried: { loss: 0.0051 } })).toBe('Worse than no change.');
        expect(whyWords({ reason: 'behind_baseline', no_change: { loss: 0.0057 }, carried: { loss: 0.0047 } })).toBe('Worse than carried forward.');
    });

    it('names no change where the two tie, and the one with a loss where the other has none', () => {
        expect(whyWords({ reason: 'behind_baseline', no_change: { loss: 0.005 }, carried: { loss: 0.005 } })).toBe('Worse than no change.');
        expect(whyWords({ reason: 'behind_baseline', no_change: { loss: 0.005 }, carried: { loss: null } })).toBe('Worse than no change.');
        expect(whyWords({ reason: 'behind_baseline', carried: { loss: 0.0047 } })).toBe('Worse than carried forward.');
    });

    it('says nothing where it can name neither guess', () => {
        expect(whyWords({ reason: 'behind_baseline', no_change: { loss: null } })).toBe('');
        expect(whyWords({ reason: 'behind_baseline' })).toBe('');
    });

    it('says a new version that gave every ZIP code the same prediction was kept back though it beat both', () => {
        expect(whyWords({ reason: 'same_for_every_zip' }))
            .toBe('Same prediction for every ZIP code, so kept back though it beat both simple guesses.');
    });

    it('says nothing for a reason a monthly retrain doesn\'t give, nor for none', () => {
        ['first', 'ahead_of_live', 'behind_live', 'same_for_every_stock', null, undefined].forEach((reason) => expect(whyWords({ reason: reason })).toBe(''));
    });
});

describe('ranOn (#350)', () => {
    it('names a monthly retrain for the morning it ran, with its year', () => {
        expect(ranOn({ day: '2026-12-21', tested: '2026-12-22' })).toBe('Tue Dec 22, 2026');
        expect(ranOn({ day: '2026-12-31', tested: '2027-01-01' })).toBe('Fri Jan 1, 2027');
    });

    it('takes the day after its own where the history names no morning, and gives nothing with no day', () => {
        expect(ranOn({ day: '2026-11-20', tested: null })).toBe('Sat Nov 21, 2026');
        expect(ranOn({})).toBe('');
    });
});

describe('monthsUsed (#350)', () => {
    it('gives the 13 months up to an attempt\'s month, oldest first, each of the first kind whose list names it', () => {
        const months = monthsUsed(retrainOf('2027-02-01', '2027-03-22', [0.0046, 0.0047, 0.0062, 0.0048]));

        expect(months.map((each) => each.month)).toEqual(monthsFrom('2026-02-01', 13));
        expect(months.map((each) => each.kind.key)).toEqual([
            ...Array(6).fill('studied'), ...Array(3).fill('stopping'), ...Array(3).fill('test'), 'pending',
        ]);
    });

    it('marks its own month the newest whatever a list says, a month listed twice as the first of its kinds, and one none lists as none', () => {
        const months = monthsUsed({
            month: '2026-10-01',
            studied_months: ['2026-01-01', '2026-10-01'],
            stopping_months: ['2026-01-01'],
            held_out_months: 'not a list',
        });

        expect(months[3]).toEqual(expect.objectContaining({ month: '2026-01-01', kind: expect.objectContaining({ key: 'studied' }) }));
        expect(months[12].kind.key).toBe('pending');
        expect(months.filter((each) => each.kind === null)).toHaveLength(11);
    });
});

describe('monthList (#350)', () => {
    it('names months of one year by the year once', () => {
        expect(monthList(['2026-04-01', '2026-05-01', '2026-06-01'])).toBe('Apr, May and Jun 2026');
        expect(monthList(['2026-04-01', '2026-05-01'])).toBe('Apr and May 2026');
        expect(monthList(['2026-10-01'])).toBe('Oct 2026');
    });

    it('names the year once for each year they fall in, where they cross one', () => {
        expect(monthList(['2026-11-01', '2026-12-01', '2027-01-01'])).toBe('Nov and Dec 2026, and Jan 2027');
    });

    it('names none for no months', () => {
        expect(monthList([])).toBe('');
    });
});

describe('trainedSpan (#350)', () => {
    const TEN_YEARS = monthsFrom('2016-04-01', 120);

    it('gives the span and count of the months an attempt trained on, and how many the strip shows', () => {
        expect(trainedSpan(TEN_YEARS, 6)).toBe('Apr 2016 to Mar 2026: 120 months, the newest 6 shown');
    });

    it('gives the span and count alone where the strip shows all of them or none', () => {
        expect(trainedSpan(TEN_YEARS, 0)).toBe('Apr 2016 to Mar 2026: 120 months');
        expect(trainedSpan(TEN_YEARS.slice(-6), 6)).toBe('Oct 2025 to Mar 2026: 6 months');
    });

    it('gives one month as itself', () => {
        expect(trainedSpan(['2026-03-01'], 1)).toBe('Mar 2026: 1 month');
    });
});
