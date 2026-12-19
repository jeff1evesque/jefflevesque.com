/**
 * night-panel.test.jsx: the night picked on a model's attempts' charts, in a
 * panel under them (#318), and a home-values model's attempts by month, in
 * their place (#350), as a Refiner moves model's are, by a button for each
 * month (#376).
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
    REFIT_ABOUT,
    RefinerAttempts,
    SCRATCH_NOTE,
    TUNED,
    builtWords,
    chargeWords,
    dayList,
    dayRange,
    daysDrawn,
    kindWords,
    leftOutWords,
    monthList,
    monthsUsed,
    ranOn,
    refitCounts,
    refitWords,
    resultWords,
    startedFrom,
    startedNote,
    tookWords,
    trainedSpan,
    tunedDays,
    whyWords,
} from '../../../import/layout/model/night-panel.jsx';
import { attemptPoints } from '../../../import/layout/model/attempts-chart.jsx';
import { readLayout, writeLayout } from '../../../import/general/layout-preference.js';
import {
    HOUSING_TASK,
    REFINER_MODELS,
    historyOf,
    housingHistoryOf,
    phoneScreen,
    pricesHistoryOf,
    ptGnnHistory,
    ptOptionsHistory,
    refinerHistoryOf,
    refinerModelOf,
    timedHistoryOf,
    weekdays,
    wideScreen,
} from '../../../test-support/model-fixtures.js';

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
// tables-housing's first four monthly retrains (#350), as the worker hands its
// history over: October 2026's values made its first version, run on the night
// of Mon Dec 7, which went live, beating both simple guesses; November's was
// kept back behind last month's change carried forward, December's behind no
// change, and January 2027's, though it beat both, for giving every ZIP code
// the same prediction
//
function housingHistory() {
    return housingHistoryOf(['behind_carried', 'behind_no_change', 'same_for_every_zip']);
}

//
// tables-housing's monthly retrains as attempts-chart.jsx's attemptPoints draws
// any history's nights, on loss
//
function monthlyNight(at) {
    return attemptPoints(housingHistory(), 'loss')[at];
}

function drawMonths(rows = housingHistory(), task = HOUSING_TASK) {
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
// tables-gnn-prices' weekly attempts (#361): the first version, the real one of
// Sat Dec 12, 2026, then one a week, made up, the third of them kept back.
// `lists` are days the history lists in place of the week's own
//
function pricesWeek(at = 0, score = 'move_pinball', lists = {}) {
    const rows = pricesHistoryOf();

    rows[at] = { ...rows[at], ...lists };

    return attemptPoints(rows, score)[at];
}

function drawWeek(point, score = 'move_pinball') {
    return render(<NightPanel point={point} score={score} marks={MARKS} weekly />);
}

//
// what a strip by the month draws (#361): each year's row, its year and then its
// boxes, each its words and its kind's class
//
function yearsOf(container) {
    return [...container.querySelectorAll('.model-day-years .model-day-row')].map((row) => ({
        year: row.querySelector('.model-day-month.model-day-year').textContent,
        boxes: [...row.querySelectorAll('.model-day')].map((box) => [box.textContent, box.className.replace('model-day model-day-span ', '')]),
    }));
}

//
// boxes of one kind, as yearsOf gives them
//
function boxesIn(look, names) {
    return names.map((name) => [name, look]);
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

    it('names the score picked where it is handed one, by that score\'s gaps and not loss\'s, as two versions\' baselines can differ (#361)', () => {
        const week = { ...pricesWeek(1), gap: 0.001, lossGaps: { guess: 0.003, charge: -0.002 } };

        expect(resultWords(week, 'move_pinball')).toBe('On the size of the move it beat the simple guess by 0.003 and the version in charge by 0.001.');
        expect(resultWords(week)).toBe('On loss it beat the simple guess by 0.003 and lost to the version in charge by 0.002.');
        expect(resultWords(pricesWeek(1, 'loss'), 'loss')).toBe('On loss it beat the simple guess by 0.003 and tied the version in charge.');
    });

    it('says nothing on a score picked that the night has no gap on (#361)', () => {
        expect(resultWords({ ...pricesWeek(1), gap: null, baselineGap: null }, 'move_pinball')).toBe('');
    });

    it('names an option pairs model\'s scores by their names, where it is handed one (#365)', () => {
        const week = { first: false, baselineGap: 2.3, gap: 0.4, lossGaps: { guess: 0.01, charge: 0.002 } };

        expect(resultWords(week, 'top10_right')).toBe('On top 10 right it beat the simple guess by 2.3 and the version in charge by 0.4.');
        expect(resultWords(week, 'top10_wins')).toMatch(/^On top 10 wins it beat the simple guess by /);
        expect(resultWords(week, 'top10_gain')).toMatch(/^On top 10 gain it beat the simple guess by /);
        expect(resultWords(week, 'top10_right')).not.toMatch(/undefined/);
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
        expect(startedFrom({ ...monthlyNight(1), from: '2026-12-08' })).toBe('Built from scratch.');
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
        expect(startedNote({ ...monthlyNight(1), from: '2026-12-08', fromTuned: true })).toBe(SCRATCH);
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

describe('builtWords (#361)', () => {
    it('says a weekly attempt was built from scratch, and in how long', () => {
        expect(builtWords(pricesWeek(0))).toBe('Built from scratch in 2.1 s.');
        expect(builtWords(pricesWeek(1))).toBe('Built from scratch in 2.0 s.');
    });

    it('says so alone where the night has no times', () => {
        expect(builtWords({ ...pricesWeek(0), took: null })).toBe('Built from scratch.');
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

describe('dayRange (#361)', () => {
    it('gives a run of days by its first and last, with their years, and how many it has', () => {
        expect(dayRange(['2026-12-08', '2026-12-09', '2026-12-10'])).toBe('Dec 8, 2026 to Dec 10, 2026, 3 days');
        expect(dayRange(pricesWeek(0).days.studied)).toBe('Dec 5, 2024 to Jul 14, 2026, 400 days');
    });

    it('gives one day as itself', () => {
        expect(dayRange(['2026-12-11'])).toBe('Dec 11, 2026, 1 day');
    });

    it('says how many by the count given, where one is (#376), with a comma past a thousand', () => {
        expect(dayRange(['2008-01-02', '2026-05-01'], 4612)).toBe('Jan 2, 2008 to May 1, 2026, 4,612 days');
        expect(dayRange(['2026-05-04', '2027-04-30'], 1)).toBe('May 4, 2026 to Apr 30, 2027, 1 day');
    });
});

describe('leftOutWords (#361)', () => {
    it('names the days left out between the kinds, and says why', () => {
        expect(leftOutWords(['2026-08-17', '2027-01-11']))
            .toBe('Left out: Aug 17 and Jan 11, since each one’s result comes from the first day of the next group.');
        expect(leftOutWords(['2026-08-17', '2027-01-11', '2027-01-15']))
            .toBe('Left out: Aug 17, Jan 11 and Jan 15, since each one’s result comes from the first day of the next group.');
    });

    it('says it of one day as one', () => {
        expect(leftOutWords(['2026-08-17'])).toBe('Left out: Aug 17, since its result comes from the first day of the next group.');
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

describe('NightPanel\'s strip by the month, for more than a year of days (#361)', () => {
    //
    // the first attempt's own lists, and the days it trained on without Mon Mar 2,
    // 2026, in the middle of them
    //
    const [FIRST] = pricesHistoryOf(1);
    const WITHOUT_MAR_2 = FIRST.studied_days.filter((day) => day !== '2026-03-02');

    const keyOf = (container) => [...container.querySelectorAll('.model-day-legend li')].map((item) => item.textContent);

    //
    // that a night's strip keeps a box for each day, `count` of them, under a key
    // with no counts, as every night's did
    //
    const keepsDays = (container, count) => {
        expect(container.querySelector('.model-day-strip').className).toBe('model-day-strip model-day-rows');
        expect(container.querySelectorAll('.model-day-row .model-day')).toHaveLength(count);
        expect(container.querySelector('.model-day-years')).toBeNull();
        expect(container.querySelector('.model-day-year')).toBeNull();
        expect(container.querySelector('.model-day-span')).toBeNull();
        expect(container.querySelector('.model-day-left-out')).toBeNull();
        expect(keyOf(container)[0]).toBe('Trained on');
        expect(container.querySelector('.model-day-lists').textContent).not.toMatch(/\d days?\b/);
    };

    it('draws the attempt of Sat Dec 12, 2026 in three rows, a row for each year and a box for each month, or for each kind in it', () => {
        const { container } = drawWeek(pricesWeek(0));
        const strip = container.querySelector('.model-day-strip');

        expect(strip.className).toBe('model-day-strip model-day-rows model-day-years');
        expect(strip).toHaveAttribute('aria-hidden', 'true');
        expect(yearsOf(container)).toEqual([
            { year: '2024', boxes: boxesIn('model-day-studied', ['Dec 5–31']) },
            { year: '2025', boxes: boxesIn('model-day-studied', MONTH_NAMES) },
            {
                year: '2026',
                boxes: [
                    ...boxesIn('model-day-studied', ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul 1–14']),
                    ...boxesIn('model-day-stopping', ['Jul 16–31', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec 1–4']),
                    ...boxesIn('model-day-test', ['Dec 8–10']),
                    ...boxesIn('model-day-pending', ['Dec 11']),
                ],
            },
        ]);
        [...strip.children].forEach((row) => expect(row.firstChild).toHaveClass('model-day-month', 'model-day-year'));
    });

    it('titles each box with its words and what its days were, as a day\'s box is', () => {
        const { container } = drawWeek(pricesWeek(0));
        const titles = [...container.querySelectorAll('.model-day-span')].map((box) => box.getAttribute('title'));

        expect(titles).toHaveLength(28);
        expect(titles.slice(0, 2)).toEqual(['Dec 5–31: trained on', 'Jan: trained on']);
        expect(titles.slice(-4)).toEqual([
            'Nov: validation, never trained on', 'Dec 1–4: validation, never trained on', 'Dec 8–10: test, never trained on', 'Dec 11: results not in yet',
        ]);
    });

    it('keys each kind with how many days it has, but for the results not in yet, and keeps the validation days\' note', () => {
        const { container } = drawWeek(pricesWeek(0));
        const key = [...container.querySelectorAll('.model-day-legend li')];
        const noted = container.querySelectorAll('.model-day-legend .model-noted');

        expect(key.map((item) => item.textContent)).toEqual([
            'Trained on, 400 days', 'Validation, never trained on, 100 days', 'Test, never trained on, 3 days', 'Results not in yet',
        ]);
        expect(key.map((item) => item.querySelector('.model-day-swatch').className.replace('model-day-swatch ', ''))).toEqual([
            'model-day-studied', 'model-day-stopping', 'model-day-test', 'model-day-pending',
        ]);
        expect(noted).toHaveLength(1);
        expect(noted[0]).toHaveTextContent(/^Validation, never trained on, 100 days$/);
        expect(noted[0]).toHaveAccessibleDescription(/^The model never trains on these days\./);
    });

    it('says in one line under the key which days were left out, and gives them no box, key or list of their own', () => {
        const { container } = drawWeek(pricesWeek(0));
        const line = container.querySelector('.model-day-left-out');

        expect(line).toHaveTextContent(/^Left out: Jul 15 and Dec 7, since each one’s result comes from the first day of the next group\.$/);
        expect(line.previousElementSibling).toHaveClass('model-day-legend');
        expect(container.querySelector('.model-day-unpicked')).toBeNull();
        expect(container.querySelector('.model-night-days').textContent).not.toMatch(/Not picked this night/);
    });

    it('says one day left out as one, and has no line where none was', () => {
        const one = drawWeek(pricesWeek(0, 'move_pinball', { studied_days: [...FIRST.studied_days, '2026-07-15'], unpicked_days: ['2026-12-07'] }));

        expect(one.container.querySelector('.model-day-left-out'))
            .toHaveTextContent(/^Left out: Dec 7, since its result comes from the first day of the next group\.$/);
        expect(keyOf(one.container)[0]).toBe('Trained on, 401 days');
        one.unmount();

        const none = drawWeek(pricesWeek(0, 'move_pinball', { unpicked_days: [] }));

        expect(yearsOf(none.container)).toHaveLength(3);
        expect(none.container.querySelector('.model-day-left-out')).toBeNull();
    });

    it('gives a screen reader each kind\'s first and last day, with their years, and how many it has, in place of 500 dates', () => {
        const { container } = drawWeek(pricesWeek(0));
        const lists = container.querySelector('.model-day-lists');

        expect(lists).toHaveClass('visually-hidden');
        expect([...lists.children].map((line) => [line.querySelector('dt').textContent, line.querySelector('dd').textContent])).toEqual([
            ['Trained on', 'Dec 5, 2024 to Jul 14, 2026, 400 days'],
            ['Validation', 'Jul 16, 2026 to Dec 4, 2026, 100 days'],
            ['Test', 'Dec 8, 2026 to Dec 10, 2026, 3 days'],
            ['Results not in yet', 'Dec 11, 2026, 1 day'],
        ]);
    });

    it('counts one day as a day in the key', () => {
        const { container } = drawWeek(pricesWeek(0, 'move_pinball', { held_out_days: ['2026-12-10'] }));

        expect(keyOf(container)[2]).toBe('Test, never trained on, 1 day');
        expect(yearsOf(container)[2].boxes.slice(-2)).toEqual([['Dec 10', 'model-day-test'], ['Dec 11', 'model-day-pending']]);
    });

    it('says a month alone where its kind has every day listed of it, and its days where it shares the month with a day left out', () => {
        const { container } = drawWeek(pricesWeek(3));
        const boxes = yearsOf(container)[2].boxes.map(([name]) => name);

        expect(container.querySelector('.model-day-left-out')).toHaveTextContent(/^Left out: Aug 3 and Dec 24, since/);
        expect(boxes).toEqual([
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug 4–31', 'Sep', 'Oct', 'Nov', 'Dec 1–23', 'Dec 28–30', 'Dec 31',
        ]);
    });

    it('always says the days of the first and last months, though one kind has them all', () => {
        const { container } = drawWeek(pricesWeek(4));

        expect(yearsOf(container)).toEqual([
            { year: '2025', boxes: boxesIn('model-day-studied', ['Jan 2–31', ...MONTH_NAMES.slice(1)]) },
            {
                year: '2026',
                boxes: [
                    ...boxesIn('model-day-studied', [...MONTH_NAMES.slice(0, 7), 'Aug 3–7']),
                    ...boxesIn('model-day-stopping', ['Aug 11–31', 'Sep', 'Oct', 'Nov', 'Dec']),
                ],
            },
            { year: '2027', boxes: [['Jan 5–7', 'model-day-test'], ['Jan 8', 'model-day-pending']] },
        ]);
    });

    it('gives a kind that runs into the next year a box in each year\'s row', () => {
        const { container } = drawWeek(pricesWeek(5));

        expect(yearsOf(container)[0].boxes[0]).toEqual(['Jan 10–31', 'model-day-studied']);
        expect(yearsOf(container)[2]).toEqual({
            year: '2027',
            boxes: [['Jan 4–8', 'model-day-stopping'], ['Jan 12–14', 'model-day-test'], ['Jan 15', 'model-day-pending']],
        });
        expect(container.querySelector('.model-day-lists').children[1]).toHaveTextContent(/^ValidationAug 18, 2026 to Jan 8, 2027, 100 days$/);
    });

    it('goes by the days a night lists, whichever model\'s it is', () => {
        const { container } = draw(pricesWeek(0));

        expect(yearsOf(container).map((row) => row.year)).toEqual(['2024', '2025', '2026']);
    });

    it('keeps a box for each day for a nightly update', () => {
        const october = draw(listedNight(OCT_26));

        keepsDays(october.container, 16);
        october.unmount();
        keepsDays(draw(listedNight(NOV_23, 4)).container, 36);
    });

    it('keeps a box for each day for a weekly full retrain of 45 days, though each kind is one unbroken run', () => {
        const days = weekdays(49, '2026-10-05');
        const { container } = draw(listedNight({
            studied_days: days.slice(0, 42),
            stopping_days: days.slice(42, 45),
            held_out_days: days.slice(45, 48),
            pending_days: days.slice(48),
        }, 2));

        expect(screen.getByRole('heading', { name: 'Sat Oct 24 · weekly full retrain' })).toBeInTheDocument();
        keepsDays(container, 49);
        expect(stripOf(container).map((row) => [row.month, row.days.length])).toEqual([['Oct', 20], ['Nov', 21], ['Dec', 8]]);
    });

    it('keeps a box for each day until the days cover more than a year', () => {
        const from = (first) => pricesWeek(0, 'move_pinball', { studied_days: FIRST.studied_days.filter((day) => day >= first) });
        const year = drawWeek(from('2025-12-11'));

        keepsDays(year.container, 252);
        year.unmount();
        expect(yearsOf(drawWeek(from('2025-12-10')).container)[0]).toEqual({ year: '2025', boxes: [['Dec 10–31', 'model-day-studied']] });
    });

    it('keeps a box for each day where a kind isn\'t one unbroken run, as one picked at random isn\'t, over more than a year too', () => {
        [
            { studied_days: WITHOUT_MAR_2, stopping_days: ['2026-03-02', ...FIRST.stopping_days] },
            { studied_days: WITHOUT_MAR_2, unpicked_days: ['2026-03-02', ...FIRST.unpicked_days] },
        ].forEach((lists) => {
            const { container, unmount } = drawWeek(pricesWeek(0, 'move_pinball', lists));

            keepsDays(container, 506);
            unmount();
        });
    });

    it('keeps a box for each day where days were skipped, over more than a year too', () => {
        const { container } = drawWeek(pricesWeek(0, 'move_pinball', { skipped_days: ['2026-07-15'], unpicked_days: ['2026-12-07'] }));

        keepsDays(container, 506);
        expect(container.querySelector('.model-day-row .model-day-skipped')).toHaveAttribute('title', 'Jul 15: skipped, incomplete data');
    });

    it('keeps a box for each day on a night that was fine-tuned, over more than a year too', () => {
        const { container } = drawWeek(pricesWeek(0, 'move_pinball', {
            trained_again_days: ['2025-02-03', '2025-06-02', '2026-03-02', ...FIRST.held_out_days],
        }));

        keepsDays(container, 506);
        expect(container.querySelectorAll('.model-day-row .model-day-tuned')).toHaveLength(6);
        expect(keyOf(container).slice(-1)).toEqual(['Fine-tuned on after the test']);
    });
});

describe('folding "Which days it used" (#363)', () => {
    // a fold is kept, as a reader's is: none is left for the cases after these
    beforeEach(() => window.localStorage.clear());
    afterEach(() => {
        window.localStorage.clear();
        wideScreen();
    });

    const title = () => screen.getByRole('button', { name: 'Which days it used' });
    const daysIn = (container) => container.querySelector('.model-night-days');

    it.each([
        ['a full strip of days', () => draw(listedNight(OCT_26)), '.model-day-rows'],
        ['a strip by the month', () => drawWeek(pricesWeek(0)), '.model-day-years'],
        ['the test days alone, and a count of the rest', () => draw(optionsNight(3)), '.model-day-strip'],
    ])('is open on a first visit, and folds down to its title: %s', async (name, shown, strip) => {
        const { container } = shown();

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(title().parentElement).toHaveClass('model-fold-title', 'model-night-days-title');
        expect(screen.getByRole('heading', { level: 6, name: 'Which days it used' })).toBe(title().parentElement);
        expect(container.querySelector(strip)).not.toBeNull();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(daysIn(container).textContent).toBe('Which days it used');
        expect(daysIn(container).children).toHaveLength(1);
        expect(container.querySelector('.model-night-boxes')).not.toBeNull();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(container.querySelector(strip)).not.toBeNull();
        expect(container.querySelector('.model-day-legend')).not.toBeNull();
        expect(container.querySelector('.model-day-lists')).not.toBeNull();
    });

    it('folds and opens from the keyboard', async () => {
        const { container } = draw(listedNight(OCT_26));

        title().focus();
        await userEvent.keyboard('{Enter}');

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(title()).toHaveFocus();

        await userEvent.keyboard(' ');

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(container.querySelector('.model-day-strip')).not.toBeNull();
    });

    it('stays folded from one night to the next, and on the next visit', async () => {
        const { container, rerender, unmount } = draw(listedNight(OCT_26));

        await userEvent.click(title());
        rerender(<NightPanel point={listedNight(NOV_23)} score='loss' marks={MARKS} />);

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-day-strip')).toBeNull();

        unmount();

        const next = draw(listedNight(OCT_26)).container;

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(next.querySelector('.model-day-strip')).toBeNull();
    });

    it('keeps a strip by the month apart from one by the day, so folding tables-gnn-prices\' leaves the other models\' open', async () => {
        const week = drawWeek(pricesWeek(0));

        await userEvent.click(title());
        week.unmount();

        expect(readLayout('model-page', 'wide').fold).toEqual({ days_by_month: true });

        const night = draw(listedNight(OCT_26));

        expect(title()).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(title());
        await userEvent.click(title());
        night.unmount();

        expect(readLayout('model-page', 'wide').fold).toEqual({ days_by_month: true, days: false });

        drawWeek(pricesWeek(0));

        expect(title()).toHaveAttribute('aria-expanded', 'false');
    });

    it('is kept apart on a phone and a computer, and leaves the cards\' folds as they were', async () => {
        writeLayout('model-page', 'wide', { fold: { track: true }, size: {} });

        const wide = draw(listedNight(OCT_26));

        await userEvent.click(title());
        wide.unmount();

        expect(readLayout('model-page', 'wide').fold).toEqual({ track: true, days: true });

        phoneScreen();
        draw(listedNight(OCT_26));

        expect(title()).toHaveAttribute('aria-expanded', 'true');

        await userEvent.click(title());

        expect(readLayout('model-page', 'narrow').fold).toEqual({ days: true });
    });

    it('draws no title, and no fold, where the history says neither', () => {
        const [older] = attemptPoints(historyOf(1, { 0: { held_out_days: undefined, training_days: undefined } }), 'loss');

        draw(older);

        expect(screen.queryByRole('button', { name: 'Which days it used' })).toBeNull();
    });
});

describe('NightPanel, for a model with one attempt a week (#361)', () => {
    const linesOf = (container) => [...container.querySelectorAll('.model-night-line')].map((line) => line.textContent);

    it('says what came of it on the score picked, the size of the move or loss', () => {
        const move = drawWeek(pricesWeek(1));

        expect(move.container.querySelector('.model-night-result'))
            .toHaveTextContent(/^Took over\. On the size of the move it beat the simple guess by 0\.003 and tied the version in charge\.$/);
        move.unmount();

        const loss = drawWeek(pricesWeek(1, 'loss'), 'loss');

        expect(loss.container.querySelector('.model-night-result'))
            .toHaveTextContent(/^Took over\. On loss it beat the simple guess by 0\.003 and tied the version in charge\.$/);
    });

    it('says a week was kept back, and how far behind the simple guess it was', () => {
        const { container } = drawWeek(pricesWeek(2));

        expect(container.querySelector('.model-night-result'))
            .toHaveTextContent(/^Kept back\. On the size of the move it lost to the simple guess by 0\.001 and tied the version in charge\.$/);
    });

    it('says in one plain line that it was built from scratch, and in how long, on either score', () => {
        ['move_pinball', 'loss'].forEach((score) => {
            const { container, unmount } = drawWeek(pricesWeek(1, score), score);

            expect(linesOf(container)).toEqual(['Built from scratch in 2.0 s.']);
            expect(container.querySelector('.model-night-line .model-noted')).toBeNull();
            expect(container.querySelector('.model-night-line svg')).toBeNull();
            expect(container.textContent).not.toMatch(/How long it took/);
            unmount();
        });
    });

    it('says so without the time where the night has none', () => {
        const { container } = drawWeek({ ...pricesWeek(1), took: null });

        expect(linesOf(container)).toEqual(['Built from scratch.']);
        expect(container.querySelector('.model-night-line .model-noted')).toBeNull();
    });

    it('keeps the title, the day it was tested after and the three boxes as they are', () => {
        const { container } = drawWeek(pricesWeek(1));

        expect(screen.getByRole('heading', { name: 'Sat Dec 19 · weekly full retrain' })).toHaveClass('model-night-title');
        expect(container.querySelector('.model-night-sub')).toHaveTextContent(/^Tested after the market closed on Fri Dec 18\.$/);
        expect(boxesOf(container)).toEqual([['New version', '0.264'], ['Version in charge', '0.264'], ['Simple guess', '0.267']]);
        expect(container.querySelector('.model-night-box-since')).toHaveTextContent(/^took over Sat Dec 12$/);
    });

    it('gives its first version no version in charge, in its boxes or its result', () => {
        const { container } = drawWeek(pricesWeek(0));

        expect(screen.getByRole('heading', { name: 'Sat Dec 12 · first version' })).toBeInTheDocument();
        expect(container.querySelector('.model-night-sub')).toHaveTextContent(/^Tested after the market closed on Fri Dec 11\.$/);
        expect(boxesOf(container)).toEqual([['New version', '0.260'], ['Version in charge', 'none yet'], ['Simple guess', '0.264']]);
        expect(container.querySelector('.model-night-box-since')).toBeNull();
        expect(container.querySelector('.model-night-result'))
            .toHaveTextContent(/^Took over\. On the size of the move it beat the simple guess by 0\.004\.$/);
        expect(linesOf(container)).toEqual(['Built from scratch in 2.1 s.']);
    });

    it('leaves every other model\'s panel as it was: its result on loss, and where it started and how long it took', () => {
        const { container } = draw(pricesWeek(1), 'move_pinball');

        expect(container.querySelector('.model-night-result')).toHaveTextContent(/^Took over\. On loss it beat/);
        expect(linesOf(container)).toEqual([
            'Built from scratch.',
            'How long it took: 2.0 s in all: 1.5 s training, then 0.5 s scoring the test days. Started Sat Dec 19, 4:21 AM ET.',
        ]);
        expect(container.querySelector('.model-night-from .model-noted')).toHaveAccessibleDescription(SCRATCH_NOTE);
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
            'One attempt a month, built from scratch on the first nightly run after a month of home values counts. Each is tested on '
            + 'the newest 3 months whose 1-month change is known. Lower is better. Pick a month to see which months it used.',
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
            ['Oct 2026', 'Tue Dec 8, 2026', 'Went live', 'Beat both simple guesses.'],
        ]);
    });

    it('gives each attempt\'s 1-month loss on its test months to 4 places, beside the version in charge\'s, none yet for the first, and both simple guesses\'', () => {
        const { container } = drawMonths();

        expect(rowsOf(container).map((row) => row.slice(4))).toEqual([
            ['0.0046', '0.0045', '0.0064', '0.0047'],
            ['0.0052', '0.0049', '0.0050', '0.0051'],
            ['0.0048', '0.0045', '0.0059', '0.0046'],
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

        expect(rowsOf(container).map((row) => row[5])).toEqual(['0.0045', 'none yet', '0.0045', 'none yet']);
        rows[0] = { ...rows[0], went_live: true };

        const { container: again } = drawMonths(rows);

        expect(rowsOf(again).map((row) => row[5])).toEqual(['0.0045', '–', '0.0045', 'none yet']);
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
        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Oct 2026’s values · ran Tue Dec 8, 2026 · went live$/);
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
        rerender(<AttemptsByMonth rows={housingHistory()} task={HOUSING_TASK} />);

        expect(container.querySelector('.model-month-used-sub')).toHaveTextContent(/^Nov 2026’s values/);
        rerender(<AttemptsByMonth rows={housingHistory().filter((row) => row.month !== '2026-11-01')} task={HOUSING_TASK} />);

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

    it('says a Refiner moves model\'s monthly version went live on schedule, as each does (#376)', () => {
        expect(whyWords({ reason: 'monthly_refit' })).toBe('Went live on schedule, as each monthly version does.');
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
        const months = monthsUsed(housingHistoryOf(Array(4).fill('ahead_of_baseline'))[4]);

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

describe('RefinerAttempts (#376)', () => {
    // a fold is kept, as a reader's is: none is left for the cases after these
    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    const [MLP, GNN] = REFINER_MODELS;

    //
    // a Refiner moves model's attempts by month, mlp-refinery-floods' by
    // default, as on the morning of Thu Jun 24, 2027: its 7 monthly attempts,
    // Dec 21, 2026 to Jun 1, 2027, each live in its turn, Jun 1's live now
    //
    function drawRefits(rows = refinerHistoryOf(), model = refinerModelOf()) {
        return render(<RefinerAttempts rows={rows} model={model} />);
    }

    //
    // mlp-refinery-floods with its live version changed by `change`
    //
    function withLive(change) {
        const model = refinerModelOf();

        return { ...model, live: change(model.live) };
    }

    const pick = (month) => userEvent.click(screen.getByRole('button', { name: month }));

    //
    // each month's button, its words and whether it is pressed
    //
    const monthsOf = () => within(screen.getByRole('group', { name: 'Months' })).getAllByRole('button')
        .map((button) => [button.textContent, button.getAttribute('aria-pressed')]);

    //
    // the picked attempt's result line, as a screen reader reads it; its counts
    // of days, where it has no strip; the strip's key; and the strip's kinds in
    // words, each its name and its days
    //
    const resultOf = (container) => container.querySelector('.model-night-result').textContent;
    const countsOf = (container) => container.querySelector('.model-refit-counts');
    const keyOf = (container) => [...container.querySelectorAll('.model-day-legend li')].map((item) => item.textContent);
    const listsOf = (container) => [...container.querySelectorAll('.model-day-lists > div')]
        .map((line) => [line.querySelector('dt').textContent, line.querySelector('dd').textContent]);

    //
    // the live version's strip, Jun 1's: a row for each year, 2008 to 2027, the
    // days it trained on from Wed Jan 2, 2008 to Fri May 1, 2026, then its 250
    // validation days, Mon May 4, 2026 to Fri Apr 30, 2027
    //
    const LIVE_YEARS = [
        { year: '2008', boxes: boxesIn('model-day-studied', ['Jan 2–31', ...MONTH_NAMES.slice(1)]) },
        ...Array.from({ length: 17 }, (_, at) => ({ year: String(2009 + at), boxes: boxesIn('model-day-studied', MONTH_NAMES) })),
        {
            year: '2026',
            boxes: [
                ...boxesIn('model-day-studied', ['Jan', 'Feb', 'Mar', 'Apr', 'May 1']),
                ...boxesIn('model-day-stopping', ['May 4–29', ...MONTH_NAMES.slice(5)]),
            ],
        },
        { year: '2027', boxes: boxesIn('model-day-stopping', ['Jan', 'Feb', 'Mar', 'Apr 1–30']) },
    ];

    it('is a card of its own, titled as home values\' is, with the morning the newest attempt ran beside its title, and what an attempt is under it', () => {
        const { container } = drawRefits();
        const card = screen.getByRole('region', { name: MONTH_TITLE });

        expect(card).toHaveClass('model-card', 'model-refit-attempts');
        expect(card).not.toHaveClass('model-month-attempts');
        expect(screen.getByRole('heading', { level: 5, name: 'Attempts by month' })).toHaveClass('model-fold-title');
        expect(container.querySelector('.model-attempts-top .model-attempts-newest').textContent).toBe('Newest attempt: Wed Jun 2');
        expect(container.querySelector('.model-card-sub').textContent).toBe(REFIT_ABOUT);
        expect(REFIT_ABOUT).toBe(
            'One attempt a month, built from scratch on the first night of each month. Each one goes live: there’s no test it has to pass first. '
            + 'Pick a month to see how it did on its validation days.',
        );
    });

    it('gives each attempt\'s month a button, oldest first, the newest pressed at first, and has no table', () => {
        const { container } = drawRefits();

        expect(monthsOf()).toEqual([
            ['Dec 2026', 'false'], ['Jan 2027', 'false'], ['Feb 2027', 'false'], ['Mar 2027', 'false'], ['Apr 2027', 'false'], ['May 2027', 'false'],
            ['Jun 2027', 'true'],
        ]);
        container.querySelectorAll('.model-refit-months button').forEach((button) => {
            expect(button).toHaveClass('model-refit-month');
            expect(button).toHaveAttribute('type', 'button');
        });
        expect(screen.queryByRole('table')).toBeNull();
        expect(container.querySelector('table, .model-month-table, .model-month-used')).toBeNull();
    });

    it('shows the newest attempt at first: the morning it ran, that it went live in a pill, how long it took and its loss beside its no-floods copy\'s, as one sentence to a screen reader', () => {
        const { container } = drawRefits();
        const panel = screen.getByRole('region', { name: 'Ran Wed Jun 2, 2027' });
        const pill = panel.querySelector('.model-night-pill');

        expect(panel).toHaveClass('model-night-panel');
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Wed Jun 2, 2027' })).toHaveClass('model-night-title');
        expect([pill.textContent, pill.className]).toEqual(['Went live', 'model-night-pill model-night-pill-took']);
        expect(panel.querySelector('.model-night-result .visually-hidden').textContent).toBe('.');
        expect(resultOf(container)).toBe(
            'Went live. Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6874, against 0.6921 for the same model without the floods.',
        );
        expect(container.textContent).not.toMatch(/its first version/);
    });

    it('draws the live version\'s days as a strip by the month, from the listing\'s: a row for each year from 2008, the days it trained on, then its validation days', () => {
        const { container } = drawRefits();
        const strip = container.querySelector('.model-day-strip');
        const titles = [...container.querySelectorAll('.model-day-span')].map((box) => box.getAttribute('title'));
        const cut = titles.indexOf('May 1: trained on');

        expect(screen.getByRole('heading', { level: 6, name: 'Which days it used' })).toHaveClass('model-night-days-title');
        expect(strip.className).toBe('model-day-strip model-day-rows model-day-years');
        expect(strip).toHaveAttribute('aria-hidden', 'true');
        expect(yearsOf(container)).toEqual(LIVE_YEARS);
        expect([titles[0], titles[cut + 1], titles[titles.length - 1]])
            .toEqual(['Jan 2–31: trained on', 'May 4–29: validation, never trained on', 'Apr 1–30: validation, never trained on']);
        expect(container.querySelector('.model-day-pending, .model-day-test, .model-day-left-out, .model-refit-counts')).toBeNull();
    });

    it('keys the two kinds with how many days the listing says each has, the validation days with their note, and gives a screen reader each kind\'s first and last day', () => {
        const { container } = drawRefits();
        const key = [...container.querySelectorAll('.model-day-legend li')];
        const noted = container.querySelectorAll('.model-day-legend .model-noted');

        expect(keyOf(container)).toEqual(['Trained on, 4,612 days', 'Validation, never trained on, 250 days']);
        expect(key.map((item) => item.querySelector('.model-day-swatch').className)).toEqual([
            'model-day-swatch model-day-studied', 'model-day-swatch model-day-stopping',
        ]);
        expect(noted).toHaveLength(1);
        expect(noted[0]).toHaveTextContent(/^Validation, never trained on, 250 days$/);
        expect(noted[0]).toHaveAccessibleDescription(/^The model never trains on these days\./);
        expect(container.querySelector('.model-day-lists')).toHaveClass('visually-hidden');
        expect(listsOf(container)).toEqual([
            ['Trained on', 'Jan 2, 2008 to May 1, 2026, 4,612 days'],
            ['Validation', 'May 4, 2026 to Apr 30, 2027, 250 days'],
        ]);
    });

    it.each([
        ['Dec 2026', 'Ran Tue Dec 22, 2026, its first version', '3 min 52 s', '0.6871', '0.6903', '4,502'],
        ['Jan 2027', 'Ran Tue Jan 5, 2027', '3 min 47 s', '0.6884', '0.6899', '4,510'],
        ['Feb 2027', 'Ran Tue Feb 2, 2027', '4 min 05 s', '0.6866', '0.6912', '4,529'],
        ['Mar 2027', 'Ran Tue Mar 2, 2027', '3 min 58 s', '0.6902', '0.6897', '4,548'],
        ['Apr 2027', 'Ran Fri Apr 2, 2027', '4 min 11 s', '0.6879', '0.6908', '4,570'],
        ['May 2027', 'Ran Tue May 4, 2027', '4 min 02 s', '0.6858', '0.6894', '4,592'],
    ])('shows %s by its button: "%s", went live, built in %s, its loss %s against %s, and its %s days counted in place of a strip', async (month, title, took, loss, copy, trained) => {
        const { container } = drawRefits();

        await pick(month);

        expect(monthsOf().filter(([, pressed]) => pressed === 'true')).toEqual([[month, 'true']]);
        expect(screen.getByRole('heading', { level: 6, name: title })).toHaveClass('model-night-title');
        expect(resultOf(container)).toBe(
            `Went live. Built from scratch in ${took}. On its 250 validation days its loss was ${loss}, against ${copy} for the same model without the floods.`,
        );
        expect(screen.getByRole('heading', { level: 6, name: 'Which days it used' })).toBeInTheDocument();
        expect(countsOf(container).textContent)
            .toBe(`Trained on ${trained} days, and validated on 250. The days themselves are listed for the live version only.`);
        expect(container.querySelector('.model-day-strip, .model-day-legend, .model-day-lists')).toBeNull();
    });

    it('names the first attempt its first version, and no other', async () => {
        drawRefits();

        await pick('Dec 2026');

        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue Dec 22, 2026, its first version' })).toBeInTheDocument();

        await pick('Jan 2027');

        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue Jan 5, 2027' })).toBeInTheDocument();
        expect(screen.queryByText(/its first version/)).toBeNull();
    });

    it('goes back to the live version\'s strip on its own button', async () => {
        const { container } = drawRefits();

        await pick('Mar 2027');
        await pick('Jun 2027');

        expect(monthsOf().slice(-4)).toEqual([['Mar 2027', 'false'], ['Apr 2027', 'false'], ['May 2027', 'false'], ['Jun 2027', 'true']]);
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Wed Jun 2, 2027' })).toBeInTheDocument();
        expect(yearsOf(container)).toEqual(LIVE_YEARS);
        expect(countsOf(container)).toBeNull();
    });

    it('marks an attempt kept back in a pill of its own, though each so far has gone live', () => {
        const rows = refinerHistoryOf();

        rows[6] = { ...rows[6], went_live: false };

        const { container } = drawRefits(rows);
        const pill = container.querySelector('.model-night-pill');

        expect([pill.textContent, pill.className]).toEqual(['Kept back', 'model-night-pill model-night-pill-kept']);
        expect(resultOf(container)).toBe(
            'Kept back. Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6874, against 0.6921 for the same model without the floods.',
        );
    });

    it('reads the GNN\'s own history, its times and losses, and draws the same days for its live version as the MLP\'s', async () => {
        const mlp = drawRefits();
        const strip = yearsOf(mlp.container);

        mlp.unmount();

        const { container } = drawRefits(refinerHistoryOf(GNN), refinerModelOf(GNN));

        expect(container.querySelector('.model-attempts-newest').textContent).toBe('Newest attempt: Wed Jun 2');
        expect(monthsOf()).toHaveLength(7);
        expect(resultOf(container)).toBe(
            'Went live. Built from scratch in 11 min 37 s. On its 250 validation days its loss was 0.6866, against 0.6918 for the same model without the floods.',
        );
        expect(yearsOf(container)).toEqual(strip);
        expect(keyOf(container)).toEqual(['Trained on, 4,612 days', 'Validation, never trained on, 250 days']);

        await pick('Dec 2026');

        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue Dec 22, 2026, its first version' })).toBeInTheDocument();
        expect(resultOf(container)).toBe(
            'Went live. Built from scratch in 11 min 20 s. On its 250 validation days its loss was 0.6862, against 0.6907 for the same model without the floods.',
        );
    });

    it('has one month before the first result, its first version, live, with the strip of its days back to 2008', () => {
        const { container } = drawRefits(refinerHistoryOf(MLP, 1), refinerModelOf(MLP, { results: false }));

        expect(monthsOf()).toEqual([['Dec 2026', 'true']]);
        expect(container.querySelector('.model-attempts-newest').textContent).toBe('Newest attempt: Tue Dec 22');
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue Dec 22, 2026, its first version' })).toBeInTheDocument();
        expect(resultOf(container)).toBe(
            'Went live. Built from scratch in 3 min 52 s. On its 250 validation days its loss was 0.6871, against 0.6903 for the same model without the floods.',
        );
        expect(yearsOf(container)).toEqual([
            { year: '2008', boxes: boxesIn('model-day-studied', ['Jan 2–31', ...MONTH_NAMES.slice(1)]) },
            ...Array.from({ length: 16 }, (_, at) => ({ year: String(2009 + at), boxes: boxesIn('model-day-studied', MONTH_NAMES) })),
            {
                year: '2025',
                boxes: [
                    ...boxesIn('model-day-studied', [...MONTH_NAMES.slice(0, 10), 'Nov 3–20']),
                    ...boxesIn('model-day-stopping', ['Nov 21–28', 'Dec']),
                ],
            },
            { year: '2026', boxes: boxesIn('model-day-stopping', [...MONTH_NAMES.slice(0, 10), 'Nov 2–19']) },
        ]);
        expect(keyOf(container)).toEqual(['Trained on, 4,502 days', 'Validation, never trained on, 250 days']);
        expect(listsOf(container)).toEqual([
            ['Trained on', 'Jan 2, 2008 to Nov 20, 2025, 4,502 days'],
            ['Validation', 'Nov 21, 2025 to Nov 19, 2026, 250 days'],
        ]);
        expect(countsOf(container)).toBeNull();
    });

    it('says no monthly attempts yet, under its title and what an attempt is, where the history has none', () => {
        const { container } = drawRefits([]);

        expect(container.querySelector('.model-status.model-status-empty').textContent).toBe('No monthly attempts yet.');
        expect(container.querySelector('.model-card-sub').textContent).toBe(REFIT_ABOUT);
        expect(screen.getByRole('heading', { level: 5, name: 'Attempts by month' })).toBeInTheDocument();
        expect(screen.queryByRole('group', { name: 'Months' })).toBeNull();
        expect(container.querySelector('.model-attempts-newest, .model-night-panel, .model-night-days')).toBeNull();
    });

    it('keeps the month picked as the history is drawn again, and goes back to the newest once it is gone', async () => {
        const model = refinerModelOf();
        const { container, rerender } = drawRefits(refinerHistoryOf(), model);

        await pick('Feb 2027');
        rerender(<RefinerAttempts rows={refinerHistoryOf()} model={model} />);

        expect(monthsOf()[2]).toEqual(['Feb 2027', 'true']);
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue Feb 2, 2027' })).toBeInTheDocument();

        rerender(<RefinerAttempts rows={refinerHistoryOf().filter((row) => row.day !== '2027-02-01')} model={model} />);

        expect(monthsOf().map(([month]) => month)).not.toContain('Feb 2027');
        expect(monthsOf().slice(-1)).toEqual([['Jun 2027', 'true']]);
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Wed Jun 2, 2027' })).toBeInTheDocument();
        expect(container.querySelector('.model-day-years')).not.toBeNull();
    });

    it.each([
        ['no validation days', (live) => ({ ...live, held_out: null })],
        ['no list of them', (live) => ({ ...live, held_out: { ...live.held_out, days: null } })],
        ['an empty list of them', (live) => ({ ...live, held_out: { ...live.held_out, days: [] } })],
        ['no count of the days it trained on', (live) => ({ ...live, days: { ...live.days, training: null } })],
        ['no first day it trained on', (live) => ({ ...live, days: { ...live.days, first: null } })],
        ['none of its days', (live) => ({ ...live, days: null })],
    ])('gives the live version its counts alone, with no strip, where the listing has %s', (name, change) => {
        const { container } = drawRefits(refinerHistoryOf(), withLive(change));

        expect(screen.getByRole('button', { name: 'Which days it used' })).toHaveAttribute('aria-expanded', 'true');
        expect(countsOf(container).textContent).toBe('Trained on 4,612 days, and validated on 250.');
        expect(container.querySelector('.model-day-strip, .model-day-legend, .model-day-lists')).toBeNull();
    });

    it('says nothing of the live version\'s days, not even their title, where neither the listing nor the history has them, and an older month\'s only where they are listed', async () => {
        const rows = refinerHistoryOf().map((row) => ({ ...row, fitting_count: null, stopping_count: null }));
        const { container } = drawRefits(rows, withLive((live) => ({ ...live, held_out: null })));

        expect(screen.queryByRole('button', { name: 'Which days it used' })).toBeNull();
        expect(container.querySelector('.model-night-days')).toBeNull();
        expect(resultOf(container)).toBe(
            'Went live. Built from scratch in 4 min 09 s. On its validation days its loss was 0.6874, against 0.6921 for the same model without the floods.',
        );

        await pick('May 2027');

        expect(screen.getByRole('button', { name: 'Which days it used' })).toBeInTheDocument();
        expect(countsOf(container).textContent).toBe('The days themselves are listed for the live version only.');
    });

    it('counts the days the live version trained on by the market\'s calendar, and keeps a box for each where its days cover less than a year, as a night\'s strip does', () => {
        const held = ['2027-04-01', '2027-03-31'];
        const { container } = drawRefits(refinerHistoryOf(), withLive((live) => ({
            ...live,
            days: { ...live.days, training: 4, first: '2027-03-24' },
            held_out: { ...live.held_out, days: held },
        })));

        expect(container.querySelector('.model-day-strip').className).toBe('model-day-strip model-day-rows');
        expect(stripOf(container)).toEqual([
            {
                month: 'Mar',
                days: [['24', 'model-day-studied'], ['25', 'model-day-studied'], ['29', 'model-day-studied'], ['30', 'model-day-studied'], ['31', 'model-day-stopping']],
            },
            { month: 'Apr', days: [['1', 'model-day-stopping']] },
        ]);
        expect(keyOf(container)).toEqual(['Trained on', 'Validation, never trained on']);
        expect(listsOf(container)).toEqual([['Trained on', 'Mar 24, 25, 29 and 30'], ['Validation', 'Mar 31, and Apr 1']]);
        expect(held).toEqual(['2027-04-01', '2027-03-31']);
    });

    it('draws its validation days alone where the listing\'s first day is the first of them', () => {
        const { container } = drawRefits(refinerHistoryOf(), withLive((live) => ({
            ...live,
            days: { ...live.days, first: '2027-03-31' },
            held_out: { ...live.held_out, days: ['2027-03-31', '2027-04-01'] },
        })));

        expect(stripOf(container)).toEqual([
            { month: 'Mar', days: [['31', 'model-day-stopping']] },
            { month: 'Apr', days: [['1', 'model-day-stopping']] },
        ]);
        expect(keyOf(container)).toEqual(['Validation, never trained on']);
    });

    it('folds "Which days it used" down to its title, by the name a strip by the month folds by, and keeps it folded as another month is picked', async () => {
        const { container } = drawRefits();
        const title = () => screen.getByRole('button', { name: 'Which days it used' });

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('heading', { level: 6, name: 'Which days it used' })).toBe(title().parentElement);

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(container.querySelector('.model-night-days').textContent).toBe('Which days it used');
        expect(container.querySelector('.model-day-strip')).toBeNull();
        expect(container.querySelector('.model-night-result')).not.toBeNull();
        expect(readLayout('model-page', 'wide').fold).toEqual({ days_by_month: true });

        await pick('May 2027');

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(countsOf(container)).toBeNull();

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(countsOf(container).textContent).toBe('Trained on 4,592 days, and validated on 250. The days themselves are listed for the live version only.');
        expect(readLayout('model-page', 'wide').fold).toEqual({ days_by_month: false });
    });

    it('folds down to its title, by the name the attempts card folds by, and opens again on the month picked, or the newest on the next visit', async () => {
        const first = drawRefits();
        const title = () => screen.getByRole('button', { name: MONTH_TITLE });

        await pick('May 2027');
        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('region', { name: MONTH_TITLE })).toHaveClass('model-card', 'model-refit-attempts');
        expect(screen.getByRole('region', { name: MONTH_TITLE }).textContent).toBe(MONTH_TITLE);
        expect(first.container.querySelector('.model-card-sub, .model-attempts-newest, .model-refit-months, .model-night-panel')).toBeNull();
        expect(readLayout('model-page', 'wide').fold).toEqual({ attempts: true });

        await userEvent.click(title());

        expect(title()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('heading', { level: 6, name: 'Ran Tue May 4, 2027' })).toBeInTheDocument();

        await userEvent.click(title());
        first.unmount();
        drawRefits();

        expect(title()).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(title());

        expect(monthsOf().slice(-1)).toEqual([['Jun 2027', 'true']]);
        expect(readLayout('model-page', 'wide').fold).toEqual({ attempts: false });
    });
});

describe('refitWords (#376)', () => {
    const JUNE = refinerHistoryOf().slice(-1)[0];

    it('says a Refiner moves model\'s monthly version was built from scratch, in how long, and its loss on its validation days beside its no-floods copy\'s, each to 4 places', () => {
        expect(refitWords(JUNE))
            .toBe('Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6874, against 0.6921 for the same model without the floods.');
        expect(refitWords({ ...JUNE, attempt: { loss: 0.69 }, baseline: { loss: 0.6 } }))
            .toBe('Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6900, against 0.6000 for the same model without the floods.');
    });

    it('gives the seconds after the minutes two digits, as the issue writes them, and leaves a time under a minute as it is', () => {
        const took = (seconds) => refitWords({ ...JUNE, total_seconds: seconds }).split('.')[0];

        expect([took(245), took(251), took(697), took(60)]).toEqual([
            'Built from scratch in 4 min 05 s', 'Built from scratch in 4 min 11 s', 'Built from scratch in 11 min 37 s', 'Built from scratch in 1 min 00 s',
        ]);
        expect(took(45)).toBe('Built from scratch in 45 s');
        expect(refitWords({ ...JUNE, total_seconds: 9.4 })).toMatch(/^Built from scratch in 9\.4 s\. On its 250/);
    });

    it('says it was built from scratch without the time where the history has none', () => {
        [null, undefined, -1].forEach((seconds) => expect(refitWords({ ...JUNE, total_seconds: seconds }))
            .toBe('Built from scratch. On its 250 validation days its loss was 0.6874, against 0.6921 for the same model without the floods.'));
    });

    it('gives its own loss alone where the history has no copy\'s, and no loss where it has none of its own', () => {
        expect(refitWords({ ...JUNE, baseline: { loss: null } })).toBe('Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6874.');
        expect(refitWords({ ...JUNE, baseline: null })).toBe('Built from scratch in 4 min 09 s. On its 250 validation days its loss was 0.6874.');
        expect(refitWords({ ...JUNE, attempt: { loss: null } })).toBe('Built from scratch in 4 min 09 s.');
        expect(refitWords({ day: '2027-06-01' })).toBe('Built from scratch.');
    });

    it('says its validation days without a count where the history has no whole number of them, one as a day, and a comma past a thousand', () => {
        [null, undefined, 249.5].forEach((count) => expect(refitWords({ ...JUNE, stopping_count: count }))
            .toBe('Built from scratch in 4 min 09 s. On its validation days its loss was 0.6874, against 0.6921 for the same model without the floods.'));
        expect(refitWords({ ...JUNE, stopping_count: 1 })).toMatch(/ On its 1 validation day its loss was 0\.6874,/);
        expect(refitWords({ ...JUNE, stopping_count: 1250 })).toMatch(/ On its 1,250 validation days its loss/);
    });
});

describe('refitCounts (#376)', () => {
    const ROWS = refinerHistoryOf();
    const LISTED = 'The days themselves are listed for the live version only.';

    it('says how many days an older monthly version trained on and was validated on, and that the days are listed for the live version only', () => {
        expect(refitCounts(ROWS[5])).toBe(`Trained on 4,592 days, and validated on 250. ${LISTED}`);
        expect(refitCounts(ROWS[0])).toBe(`Trained on 4,502 days, and validated on 250. ${LISTED}`);
    });

    it('gives the live version\'s counts alone, for where the listing lists none of its days', () => {
        expect(refitCounts(ROWS[6], true)).toBe('Trained on 4,612 days, and validated on 250.');
    });

    it('says either count alone where the history has only it, one day as a day, and a comma past a thousand', () => {
        expect(refitCounts({ fitting_count: 4592, stopping_count: null })).toBe(`Trained on 4,592 days. ${LISTED}`);
        expect(refitCounts({ fitting_count: null, stopping_count: 250 })).toBe(`Validated on 250 days. ${LISTED}`);
        expect(refitCounts({ fitting_count: 1, stopping_count: 1 }, true)).toBe('Trained on 1 day, and validated on 1.');
        expect(refitCounts({ stopping_count: 1 }, true)).toBe('Validated on 1 day.');
        expect(refitCounts({ fitting_count: 12592, stopping_count: 1250 }, true)).toBe('Trained on 12,592 days, and validated on 1,250.');
    });

    it('counts nothing where the history has no whole number of days: only that the days are listed for the live version, and nothing at all for the live version', () => {
        expect(refitCounts({})).toBe(LISTED);
        expect(refitCounts({ fitting_count: 4592.5, stopping_count: '250' })).toBe(LISTED);
        expect(refitCounts({}, true)).toBe('');
    });
});
