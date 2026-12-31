/**
 * parts.test.jsx: what both model pages draw alike (#243): the score picker, a
 * model's status and its bell (#255), a legend's marks and the note on which way
 * its axis runs (#300), how a part of loss stands, a panel's day and how it is
 * chosen, a chart's popup and which chart shows it (#300), a chart's values'
 * axis (#300), a chart's table, and a chart's title that folds it, with the
 * folds it keeps. From #350, a home-values model's months in the hold picker,
 * handed up as '3m', its gaps to 4 places, and its pill's months. From #361, the
 * minutes of 5-minute moves there, handed up as '15m', and tables-gnn-prices' two
 * scores and its weekly attempts' two marks. From #365, the option-pairs models'
 * four scores and their 20 and 30 days, and no bell for a formula. From #370, a
 * model's category's badge. From #376, the pick picker of a Refiner moves
 * model's page, with its note, and the bell of either Refiner moves model, drawn
 * as any trained model's. From #398, no bell for a VIX moves model, as none has an
 * alarm.
 */

import React from 'react';
import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import {
    AlarmBell,
    CategoryPill,
    FAINT_OPACITY,
    FoldTitle,
    HoldPicker,
    Legend,
    Mark,
    NoBox,
    Numbers,
    PickPicker,
    Readout,
    ScorePicker,
    StatusPill,
    TipBox,
    TypePill,
    axisNote,
    axisStyle,
    gapWords,
    partGap,
    popupOf,
    tickGap,
    modelsHeld,
    useFolds,
    usePanelDay,
    usePopup,
    valueAxis,
} from '../../../import/layout/model/parts.jsx';
import { MINUTE_HOLDS, PAIR_HOLDS, PAIR_SCORES, PICK_NOTE, REFINERS, holdNote, inPairs, inVix } from '../../../import/layout/model/scores.js';
import { readLayout, writeLayout } from '../../../import/general/layout-preference.js';
import { downModelOf, minutesListingOf, modelOf, phoneScreen, wideScreen } from '../../../test-support/model-fixtures.js';
import { PAIRS_TASK, format12Of, format13ListingOf, pairsModelOf } from '../../../test-support/model-fixtures.js';
import { MODEL_CATEGORIES } from '../../../test-support/model-fixtures.js';
import { VIX_MODELS, format21ListingOf, format22ListingOf, vixModelOf } from '../../../test-support/model-fixtures.js';

describe('ScorePicker', () => {
    it('offers the four scores as buttons, the one shown pressed', () => {
        render(<ScorePicker score='auc_beats' onScore={() => {}} />);

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');

        expect(buttons.map((button) => button.textContent)).toEqual(['Loss', 'Up/down AUC', 'Beat-the-average AUC', 'Up/down accuracy']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
    });

    it('hands up the score a button picks', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='loss' onScore={onScore} />);
        await userEvent.click(screen.getByRole('button', { name: 'Up/down accuracy' }));

        expect(onScore).toHaveBeenCalledWith('acc_up');
    });

    it('offers them as a menu too, for a phone, which hands up the same', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='loss' onScore={onScore} />);

        const menu = screen.getByRole('combobox', { name: 'Score' });

        expect(menu).toHaveValue('loss');
        await userEvent.selectOptions(menu, 'auc_up');
        expect(onScore).toHaveBeenCalledWith('auc_up');
    });

    it('offers a task\'s own scores, in its order, as buttons and as a menu (#279)', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='top10_gain' onScore={onScore} offered={['loss', 'profit_auc', 'top10_gain', 'top10_wins']} />);

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');
        const menu = screen.getByRole('combobox', { name: 'Score' });

        expect(buttons.map((button) => button.textContent)).toEqual(['Loss', 'Profit AUC', 'Top 10 gain', 'Top 10 wins']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
        expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['Loss', 'Profit AUC', 'Top 10 gain', 'Top 10 wins']);

        await userEvent.click(screen.getByRole('button', { name: 'Top 10 wins' }));

        expect(onScore).toHaveBeenCalledWith('top10_wins');
    });

    it('offers tables-gnn-prices\' two, the size of the move first, as buttons and as a menu (#361)', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='move_pinball' onScore={onScore} offered={['move_pinball', 'loss']} />);

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');
        const menu = screen.getByRole('combobox', { name: 'Score' });

        expect(buttons.map((button) => button.textContent)).toEqual(['Size of the move', 'Loss']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
        expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['Size of the move', 'Loss']);
        expect(menu).toHaveValue('move_pinball');

        await userEvent.click(screen.getByRole('button', { name: 'Loss' }));
        expect(onScore).toHaveBeenLastCalledWith('loss');

        await userEvent.click(screen.getByRole('button', { name: 'Size of the move' }));
        expect(onScore).toHaveBeenLastCalledWith('move_pinball');
    });

    it('keeps the order it is handed, and not one of its own (#361)', () => {
        render(<ScorePicker score='loss' onScore={() => {}} offered={['loss', 'move_pinball']} />);

        expect(within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button').map((button) => button.textContent))
            .toEqual(['Loss', 'Size of the move']);
    });

    it('offers an option-pairs task\'s four, Top 10 right first, as buttons and as a menu (#365)', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='top10_right' onScore={onScore} offered={PAIR_SCORES} />);

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');
        const menu = screen.getByRole('combobox', { name: 'Score' });

        expect(buttons.map((button) => button.textContent)).toEqual(['Top 10 right', 'Top 10 gain', 'Top 10 wins', 'Loss']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false']);
        expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['Top 10 right', 'Top 10 gain', 'Top 10 wins', 'Loss']);
        expect(menu).toHaveValue('top10_right');

        await userEvent.click(screen.getByRole('button', { name: 'Loss' }));
        expect(onScore).toHaveBeenLastCalledWith('loss');

        await userEvent.selectOptions(menu, 'top10_right');
        expect(onScore).toHaveBeenLastCalledWith('top10_right');
    });
});

describe('ScorePicker\'s scores a hold has none of (#300)', () => {
    it('offers them disabled, as buttons and in the phone\'s menu, and hands none of them up', async () => {
        const onScore = jest.fn();

        render(<ScorePicker score='loss' onScore={onScore} offered={['loss', 'top10_gain', 'top10_wins']} disabled={['top10_gain', 'top10_wins']} />);

        const buttons = within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button');
        const options = within(screen.getByRole('combobox', { name: 'Score' })).getAllByRole('option');

        expect(buttons.map((button) => button.disabled)).toEqual([false, true, true]);
        expect(options.map((option) => option.disabled)).toEqual([false, true, true]);

        await userEvent.click(screen.getByRole('button', { name: 'Top 10 gain' }));

        expect(onScore).not.toHaveBeenCalled();
    });

    it('disables none where it is handed none', () => {
        render(<ScorePicker score='loss' onScore={() => {}} />);

        expect(within(screen.getByRole('group', { name: 'Score' })).getAllByRole('button').some((button) => button.disabled)).toBe(false);
    });
});

describe('HoldPicker (#279)', () => {
    it('offers the three holds as buttons, the one shown pressed', () => {
        render(<HoldPicker hold={5} onHold={() => {}} />);

        const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');

        expect(buttons.map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
        expect(document.querySelector('.model-holds')).toHaveClass('model-scores');
    });

    it('grays out the holds it is handed as having no result yet, in its buttons and a phone\'s menu (#300)', () => {
        render(<HoldPicker hold={1} onHold={() => {}} disabled={[5, 20]} />);

        const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');
        const options = [...document.querySelectorAll('.model-score-menu option')];

        expect(buttons.map((button) => button.disabled)).toEqual([false, true, true]);
        expect(options.map((option) => option.disabled)).toEqual([false, true, true]);
    });

    it('grays out nothing where it is handed no hold without a result', () => {
        render(<HoldPicker hold={1} onHold={() => {}} />);

        expect(within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button').some((button) => button.disabled)).toBe(false);
    });

    it('hands up the hold picked, as its days, from a button or a phone\'s menu', async () => {
        const onHold = jest.fn();

        render(<HoldPicker hold={1} onHold={onHold} />);

        await userEvent.click(screen.getByRole('button', { name: '20 days' }));
        expect(onHold).toHaveBeenLastCalledWith(20);

        expect(screen.getByRole('combobox', { name: 'Hold' })).toHaveValue('1');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), '5');
        expect(onHold).toHaveBeenLastCalledWith(5);
    });

    it('offers only the holds it is handed', () => {
        render(<HoldPicker hold={1} onHold={() => {}} holds={[{ days: 1, label: '1 day' }, { days: 5, label: '5 days' }]} />);

        expect(within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button').map((button) => button.textContent))
            .toEqual(['1 day', '5 days']);
    });

    describe('Combined, a stock model\'s holds averaged (#300)', () => {
        const ALL = [
            { days: 1, label: '1 day' },
            { days: 5, label: '5 days' },
            { days: 20, label: '20 days' },
            { days: 'combined', label: 'Combined' },
        ];

        it('is a button after the three, pressed while it is the hold shown', () => {
            render(<HoldPicker hold='combined' onHold={() => {}} holds={ALL} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');

            expect(buttons.map((button) => button.textContent)).toEqual(['1 day', '5 days', '20 days', 'Combined']);
            expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true']);
        });

        it('is handed up by its name, from its button or the phone\'s menu, as the holds are by their days', async () => {
            const onHold = jest.fn();

            render(<HoldPicker hold={1} onHold={onHold} holds={ALL} />);

            await userEvent.click(screen.getByRole('button', { name: 'Combined' }));
            expect(onHold).toHaveBeenLastCalledWith('combined');

            expect(within(screen.getByRole('combobox', { name: 'Hold' })).getAllByRole('option').map((option) => option.textContent))
                .toEqual(['1 day', '5 days', '20 days', 'Combined']);
            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), 'combined');
            expect(onHold).toHaveBeenLastCalledWith('combined');
            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), '20');
            expect(onHold).toHaveBeenLastCalledWith(20);
        });
    });

    describe('the note after its name (#311)', () => {
        const NOTE = 'How long each option is held before it’s sold.';
        const nameOf = () => document.querySelector('.model-holds > .model-control-label');

        it('draws the info icon after "Hold", which a reader can tab to, and which the note describes', () => {
            render(<HoldPicker hold={1} onHold={() => {}} note={NOTE} />);

            expect(nameOf()).toHaveTextContent(/^Hold$/);
            expect(nameOf()).toHaveClass('model-noted');
            expect(nameOf()).not.toHaveAttribute('aria-hidden');
            expect(nameOf()).toHaveAttribute('tabindex', '0');
            expect(nameOf()).toHaveAccessibleDescription(NOTE);
            expect(nameOf().querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
        });

        it('shows the note under the pointer', async () => {
            render(<HoldPicker hold={1} onHold={() => {}} note={NOTE} />);

            await userEvent.hover(nameOf());

            expect(await screen.findByRole('tooltip')).toHaveTextContent(NOTE);
        });

        it('leaves the buttons and the phone\'s menu named "Hold", as they were', () => {
            render(<HoldPicker hold={1} onHold={() => {}} note={NOTE} disabled={[5, 20]} />);

            expect(within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button').map((button) => button.disabled)).toEqual([false, true, true]);
            expect(screen.getByRole('combobox', { name: 'Hold' })).toHaveValue('1');
        });

        it('leaves the name as it was without one: no icon, and hidden from a screen reader, which reads the buttons by it', () => {
            render(<HoldPicker hold={1} onHold={() => {}} />);

            expect(nameOf()).toHaveAttribute('aria-hidden', 'true');
            expect(nameOf()).not.toHaveClass('model-noted');
            expect(nameOf().querySelector('svg')).toBeNull();
        });
    });

    describe('a home-values model\'s months (#350)', () => {
        const MONTHS = [
            { days: '1m', label: '1 month' },
            { days: '3m', label: '3 months' },
            { days: '12m', label: '12 months' },
        ];

        it('offers its 1, 3 and 12 months as buttons and in a phone\'s menu, the one shown pressed', () => {
            render(<HoldPicker hold='3m' onHold={() => {}} holds={MONTHS} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');

            expect(buttons.map((button) => button.textContent)).toEqual(['1 month', '3 months', '12 months']);
            expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
            expect(screen.getByRole('combobox', { name: 'Hold' })).toHaveValue('3m');
        });

        it('hands a month hold up as its key, a string, from a button or a phone\'s menu', async () => {
            const onHold = jest.fn();

            render(<HoldPicker hold='1m' onHold={onHold} holds={MONTHS} />);

            await userEvent.click(screen.getByRole('button', { name: '3 months' }));
            expect(onHold).toHaveBeenLastCalledWith('3m');

            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), '12m');
            expect(onHold).toHaveBeenLastCalledWith('12m');

            await userEvent.click(screen.getByRole('button', { name: '1 month' }));
            expect(onHold).toHaveBeenLastCalledWith('1m');
        });

        it('grays out a month hold it is handed as having no result yet', () => {
            render(<HoldPicker hold='1m' onHold={() => {}} holds={MONTHS} disabled={['12m']} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');
            const options = [...document.querySelectorAll('.model-score-menu option')];

            expect(buttons.map((button) => button.disabled)).toEqual([false, false, true]);
            expect(options.map((option) => option.disabled)).toEqual([false, false, true]);
        });

        it('still hands up a hold of days as its number, and Combined by its name, beside them', async () => {
            const onHold = jest.fn();
            const holds = [{ days: 5, label: '5 days' }, { days: 'combined', label: 'Combined' }].concat(MONTHS);

            render(<HoldPicker hold={5} onHold={onHold} holds={holds} />);

            await userEvent.click(screen.getByRole('button', { name: 'Combined' }));
            expect(onHold).toHaveBeenLastCalledWith('combined');

            await userEvent.click(screen.getByRole('button', { name: '12 months' }));
            expect(onHold).toHaveBeenLastCalledWith('12m');

            await userEvent.click(screen.getByRole('button', { name: '5 days' }));
            expect(onHold).toHaveBeenLastCalledWith(5);
        });
    });

    describe('the minutes of 5-minute moves (#361)', () => {
        it('offers 5, 15 and 30 minutes as buttons and in a phone\'s menu, the one shown pressed', () => {
            render(<HoldPicker hold='15m' onHold={() => {}} holds={MINUTE_HOLDS} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');
            const menu = screen.getByRole('combobox', { name: 'Hold' });

            expect(buttons.map((button) => button.textContent)).toEqual(['5 minutes', '15 minutes', '30 minutes']);
            expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
            expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['5 minutes', '15 minutes', '30 minutes']);
            expect(menu).toHaveValue('15m');
        });

        it('hands a minute hold up as its key, a string, from a button or a phone\'s menu', async () => {
            const onHold = jest.fn();

            render(<HoldPicker hold='5m' onHold={onHold} holds={MINUTE_HOLDS} />);

            await userEvent.click(screen.getByRole('button', { name: '15 minutes' }));
            expect(onHold).toHaveBeenLastCalledWith('15m');

            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), '30m');
            expect(onHold).toHaveBeenLastCalledWith('30m');

            await userEvent.click(screen.getByRole('button', { name: '5 minutes' }));
            expect(onHold).toHaveBeenLastCalledWith('5m');
        });

        it('says after "Hold" how far ahead each prediction looks, under the pointer and to a screen reader', async () => {
            const [task] = minutesListingOf().tasks;

            render(<HoldPicker hold='5m' onHold={() => {}} holds={MINUTE_HOLDS} note={holdNote(task)} />);

            const name = document.querySelector('.model-holds > .model-control-label');

            expect(name).toHaveTextContent(/^Hold$/);
            expect(name).toHaveAccessibleDescription('How far ahead each prediction looks.');

            await userEvent.hover(name);

            expect(await screen.findByRole('tooltip')).toHaveTextContent(/^How far ahead each prediction looks\.$/);
        });
    });

    describe('the 20 and 30 days of the option-pairs models (#365)', () => {
        it('offers the two as buttons and in a phone\'s menu, with no Combined, the one shown pressed', () => {
            render(<HoldPicker hold={30} onHold={() => {}} holds={PAIR_HOLDS} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');
            const menu = screen.getByRole('combobox', { name: 'Hold' });

            expect(buttons.map((button) => button.textContent)).toEqual(['20 days', '30 days']);
            expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
            expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['20 days', '30 days']);
            expect(menu).toHaveValue('30');
        });

        it('hands either up as its days, from a button or a phone\'s menu', async () => {
            const onHold = jest.fn();

            render(<HoldPicker hold={20} onHold={onHold} holds={PAIR_HOLDS} />);

            await userEvent.click(screen.getByRole('button', { name: '30 days' }));
            expect(onHold).toHaveBeenLastCalledWith(30);

            await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Hold' }), '20');
            expect(onHold).toHaveBeenLastCalledWith(20);
        });

        it('grays out the 30 days it is handed as having no result yet, its note saying why', () => {
            render(<HoldPicker hold={20} onHold={() => {}} holds={PAIR_HOLDS} disabled={[30]} note={holdNote(PAIRS_TASK, true)} />);

            const buttons = within(screen.getByRole('group', { name: 'Hold' })).getAllByRole('button');
            const name = document.querySelector('.model-holds > .model-control-label');

            expect(buttons.map((button) => button.disabled)).toEqual([false, true]);
            expect([...document.querySelectorAll('.model-score-menu option')].map((option) => option.disabled)).toEqual([false, true]);
            expect(name).toHaveTextContent(/^Hold$/);
            expect(name).toHaveAccessibleDescription(holdNote(PAIRS_TASK, true));
        });
    });
});

describe('PickPicker, a Refiner moves model\'s picks (#376)', () => {
    //
    // mlp-refinery-floods' picks, as its summary gives them
    //
    const PICKS = [{ id: 'VLO', name: 'Valero' }, { id: 'refiners5', name: 'Five refiners' }];
    const nameOf = () => document.querySelector('.model-pick-picker > .model-control-label');

    it('offers the two picks as buttons, by name, the one shown pressed', () => {
        render(<PickPicker pick='refiners5' onPick={() => {}} picks={PICKS} />);

        const buttons = within(screen.getByRole('group', { name: 'Pick' })).getAllByRole('button');

        expect(buttons.map((button) => button.textContent)).toEqual(['Valero', 'Five refiners']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
        expect(buttons.some((button) => button.disabled)).toBe(false);
    });

    it('is drawn as the score and hold pickers are, and is no hold picker', () => {
        render(<PickPicker pick='VLO' onPick={() => {}} picks={PICKS} />);

        expect(document.querySelector('.model-pick-picker')).toHaveClass('model-scores');
        expect(document.querySelector('.model-pick-picker > .model-score-buttons > .model-score')).not.toBeNull();
        expect(document.querySelector('.model-holds')).toBeNull();
        expect(screen.queryByRole('group', { name: 'Hold' })).toBeNull();
    });

    it('hands up the pick picked, by its id, from a button or a phone\'s menu', async () => {
        const onPick = jest.fn();

        render(<PickPicker pick='VLO' onPick={onPick} picks={PICKS} />);

        await userEvent.click(screen.getByRole('button', { name: 'Five refiners' }));
        expect(onPick).toHaveBeenLastCalledWith('refiners5');

        const menu = screen.getByRole('combobox', { name: 'Pick' });

        expect(menu).toHaveValue('VLO');
        expect(within(menu).getAllByRole('option').map((option) => option.textContent)).toEqual(['Valero', 'Five refiners']);
        await userEvent.selectOptions(menu, 'refiners5');
        expect(onPick).toHaveBeenLastCalledWith('refiners5');
        await userEvent.selectOptions(menu, 'VLO');
        expect(onPick).toHaveBeenLastCalledWith('VLO');
    });

    it('draws the info icon after "Pick", which a reader can tab to, and which its note describes', () => {
        render(<PickPicker pick='VLO' onPick={() => {}} picks={PICKS} />);

        expect(nameOf()).toHaveTextContent(/^Pick$/);
        expect(nameOf()).toHaveClass('model-noted');
        expect(nameOf()).not.toHaveAttribute('aria-hidden');
        expect(nameOf()).toHaveAttribute('tabindex', '0');
        expect(nameOf()).toHaveAccessibleDescription('Which stock, or group of stocks, each figure is of.');
        expect(nameOf()).toHaveAccessibleDescription(PICK_NOTE);
        expect(nameOf().querySelector('svg')).toHaveAttribute('data-testid', 'InfoOutlinedIcon');
    });

    it('shows its note under the pointer', async () => {
        render(<PickPicker pick='VLO' onPick={() => {}} picks={PICKS} />);

        await userEvent.hover(nameOf());

        expect(await screen.findByRole('tooltip')).toHaveTextContent(PICK_NOTE);
    });

    it('takes a note it is handed in place of its own', () => {
        render(<PickPicker pick='VLO' onPick={() => {}} picks={PICKS} note='Whose figures these are.' />);

        expect(nameOf()).toHaveAccessibleDescription('Whose figures these are.');
    });

    it('names a pick by its id where the summary gives it no name', () => {
        render(<PickPicker pick='VLO' onPick={() => {}} picks={[PICKS[0], { id: 'refiners5', name: null }]} />);

        expect(within(screen.getByRole('group', { name: 'Pick' })).getAllByRole('button').map((button) => button.textContent))
            .toEqual(['Valero', 'refiners5']);
    });

    it.each([
        ['a model with one pick, as gnn-refinery-floods has', [PICKS[0]]],
        ['a model with no picks', []],
        ['picks still on their way', undefined],
        ['picks that are no list', null],
    ])('draws nothing for %s: there is nothing to pick between', (_, picks) => {
        const { container } = render(<PickPicker pick='VLO' onPick={() => {}} picks={picks} />);

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole('group', { name: 'Pick' })).toBeNull();
        expect(screen.queryByRole('combobox', { name: 'Pick' })).toBeNull();
    });
});

describe('gapWords (#274, #300)', () => {
    const words = (...args) => render(<span className='holder'>{gapWords(...args)}</span>).container.querySelector('.holder');

    it('puts the arrow before how far a score is from the baseline\'s, and which way', () => {
        expect(words(0.034, 'loss')).toHaveTextContent(/^▲ 0\.034 better than baseline$/);
        expect(words(-0.013, 'loss').querySelector('.model-gap-arrow')).toHaveTextContent('▼');
        expect(words(-0.013, 'loss')).toHaveTextContent(/^▼ 0\.013 worse than baseline$/);
    });

    it('leaves off what follows the word where gaps stand side by side, and says level as it is handed', () => {
        expect(words(0.012, 'loss', '', 'level')).toHaveTextContent(/^▲ 0\.012 better$/);
        expect(words(0.0001, 'loss', '', 'level')).toHaveTextContent(/^level$/);
        expect(words(0.0001, 'loss')).toHaveTextContent(/^level with baseline$/);
        expect(words(0.0001, 'loss').querySelector('.model-gap-arrow')).toBeNull();
    });

    it('says nothing where there is no gap', () => {
        expect(words(null, 'loss')).toBeEmptyDOMElement();
    });

    it('prints a home-values task\'s or model\'s loss gap to 4 places, and calls 0.0002 apart better, not level (#350)', () => {
        const HOUSING = { id: 'home-values', name: 'Home values', scores: ['loss'] };

        expect(words(0.0009, 'loss', ' than no change', 'level with no change', HOUSING)).toHaveTextContent(/^▲ 0\.0009 better than no change$/);
        expect(words(0.0002, 'loss', ' than carried forward', 'level with carried forward', HOUSING))
            .toHaveTextContent(/^▲ 0\.0002 better than carried forward$/);
        expect(words(-0.0003, 'loss', '', 'level', modelOf({ task: 'home-values' }))).toHaveTextContent(/^▼ 0\.0003 worse$/);
        expect(words(0.00004, 'loss', '', 'level with no change', HOUSING)).toHaveTextContent(/^level with no change$/);
        expect(words(0.0002, 'loss', '', 'level')).toHaveTextContent(/^level$/);
    });
});

describe('partGap (#300)', () => {
    const gap = (part) => render(<span className='holder'>{partGap(part)}</span>).container.querySelector('.holder');

    it('says how far a part of loss stands from the baseline\'s, in the fewest words, after the arrow', () => {
        expect(gap({ value: 0.723, baseline: 0.713 })).toHaveTextContent(/^▼ 0\.010 worse$/);
        expect(gap({ value: 0.41, baseline: 0.414 })).toHaveTextContent(/^▲ 0\.004 better$/);
        expect(gap({ value: 0.41, baseline: 0.414 }).querySelector('.model-gap-arrow')).toHaveTextContent('▲');
    });

    it('compares the two as they are printed: a hair apart is level, and two printed apart are not', () => {
        expect(gap({ value: 0.7231, baseline: 0.7229 })).toHaveTextContent(/^level$/);
        expect(gap({ value: 0.26018, baseline: 0.26065 })).toHaveTextContent(/^▲ 0\.001 better$/);
    });
});

describe('axisNote (#300)', () => {
    it('says where a score where lower is better has its best numbers, its axis flipped (#318)', () => {
        expect(axisNote('loss')).toBe('Lower is better, so the smallest numbers are at the top.');
    });

    it('says a score where higher is better is the right way up', () => {
        expect(axisNote('auc_up')).toBe('Higher is better.');
        expect(axisNote('top10_gain')).toBe('Higher is better.');
    });
});

describe('tickGap (#300)', () => {
    it('stands a phone\'s days further apart, so a narrow chart names fewer', () => {
        expect(tickGap(false)).toBe(24);
        expect(tickGap(true)).toBe(40);
    });
});

describe('valueAxis (#300)', () => {
    const colors = { grid: '#eee', muted: '#888', page: '#fff' };

    it('keeps a wide screen\'s values in a 56px gutter at the chart\'s left, in the axes\' own style', () => {
        expect(valueAxis(false, colors)).toEqual({ width: 56, stroke: '#eee', tick: { fill: '#888', fontSize: 12 }, tickLine: false });
    });

    it('draws a phone\'s values inside the plot, each on a halo of the page\'s color, so the chart has its card\'s whole width', () => {
        expect(valueAxis(true, colors)).toEqual({
            stroke: '#eee',
            tickLine: false,
            width: 56,
            mirror: true,
            tickMargin: 2,
            tick: { fill: '#888', fontSize: 11, stroke: '#fff', strokeWidth: 3, paintOrder: 'stroke' },
        });
    });
});

describe('StatusPill', () => {
    it.each([
        [modelOf(), 'Live', 'model-pill-live'],
        [modelOf({ scored_days: 4 }), 'New · day 4 of 20', 'model-pill-new'],
        [modelOf({ scored_days: 0 }), 'New', 'model-pill-new'],
        [modelOf({ scored_days: 25, average_days: 30 }), 'New · day 25 of 30', 'model-pill-new'],
        [modelOf({ scored_days: 25, average_days: 20 }), 'Live', 'model-pill-live'],
        [modelOf({ retired: '2026-10-01' }), 'Retired', 'model-pill-retired'],
        [downModelOf(), 'Behind baseline', 'model-pill-down'],
        [downModelOf({ retired: '2026-10-20' }), 'Retired', 'model-pill-retired'],
    ])('says a model\'s status', (model, said, kind) => {
        render(<StatusPill model={model} />);

        expect(screen.getByText(said)).toHaveClass('model-pill', kind);
    });

    it.each([
        [modelOf({ name: 'tables-housing', task: 'home-values', scored_days: 5, average_days: 12 }), 'New · month 5 of 12', 'model-pill-new'],
        [modelOf({ name: 'tables-housing', task: 'home-values', scored_days: 0, average_days: 12 }), 'New', 'model-pill-new'],
        [modelOf({ name: 'tables-housing', task: 'home-values', scored_days: 12, average_days: 12 }), 'Live', 'model-pill-live'],
    ])('says a home-values model\'s months, as New counts them (#350)', (model, said, kind) => {
        render(<StatusPill model={model} />);

        expect(screen.getByText(said)).toHaveClass('model-pill', kind);
    });
});

describe('TypePill (#368)', () => {
    it.each(['GNN', 'RNN', 'Linear regression', 'Formula'])('says a model\'s type, %s, in a pill with no dot', (name) => {
        const { container } = render(<TypePill name={name} />);
        const pill = container.firstChild;

        expect(container.children).toHaveLength(1);
        expect(pill.tagName).toBe('SPAN');
        expect(pill.className).toBe('model-pill model-pill-type');
        expect(pill.textContent).toBe(name);
        expect(pill.querySelector('.model-pill-dot')).toBeNull();
    });

    it.each([null, undefined, ''])('draws nothing for no name: %p', (name) => {
        const { container } = render(<TypePill name={name} />);

        expect(container.innerHTML).toBe('');
    });

    it('draws nothing with no name given', () => {
        const { container } = render(<TypePill />);

        expect(container.innerHTML).toBe('');
    });
});

describe('CategoryPill (#370)', () => {
    it.each([
        ['finance', 'Finance'],
        ['weather', 'Weather'],
    ])('says a model\'s category, %s, as the listing names it, in a pill of its color with no dot', (id, name) => {
        const { container } = render(<CategoryPill category={MODEL_CATEGORIES.find((each) => each.id === id)} />);
        const pill = container.firstChild;

        expect(container.children).toHaveLength(1);
        expect(pill.tagName).toBe('SPAN');
        expect(pill.className).toBe(`model-pill model-pill-category model-pill-${id}`);
        expect(pill.textContent).toBe(name);
        expect(pill.querySelector('.model-pill-dot')).toBeNull();
    });

    it('says the name the listing gives, and takes its color from the id', () => {
        const { container } = render(<CategoryPill category={{ id: 'weather', name: 'Weather and climate' }} />);

        expect(container.firstChild).toHaveClass('model-pill-weather');
        expect(container.firstChild).toHaveTextContent(/^Weather and climate$/);
    });

    it.each([null, undefined])('draws nothing for no category: %p', (category) => {
        const { container } = render(<CategoryPill category={category} />);

        expect(container.innerHTML).toBe('');
    });

    it('draws nothing with no category given', () => {
        const { container } = render(<CategoryPill />);

        expect(container.innerHTML).toBe('');
    });
});

describe('modelsHeld (#255)', () => {
    const SINCE = { since: '2026-10-18T12:00:00Z', terms: '2026-10' };

    it('names each model whose alarm the reader holds', () => {
        expect(modelsHeld([
            { model: 'pt-gnn', alarm: 'live', ...SINCE },
            { model: 'tables-gnn', alarm: 'live', ...SINCE },
        ])).toEqual(['pt-gnn', 'tables-gnn']);
    });

    it('passes over a stream\'s subscription, even one sharing a model\'s name', () => {
        expect(modelsHeld([
            { stream: 'pt-gnn', alarm: 'ingest', ...SINCE },
            { model: 'tables-gnn', alarm: 'live', ...SINCE },
        ])).toEqual(['tables-gnn']);
    });

    it('names none signed out, or for an answer that is no list', () => {
        expect(modelsHeld(null)).toEqual([]);
        expect(modelsHeld(undefined)).toEqual([]);
        expect(modelsHeld([null])).toEqual([]);
    });
});

describe('AlarmBell (#255)', () => {
    function bell(props) {
        return render(
            <MemoryRouter>
                <AlarmBell model={modelOf()} {...props} />
            </MemoryRouter>
        );
    }

    it('leads to the model\'s alarm page, as a plain bell for a reader who holds nothing', () => {
        const { container } = bell();
        const link = screen.getByRole('link', { name: 'Alarm for pt-gnn' });

        expect(link).toHaveAttribute('href', '/model/pt-gnn/alarm');
        expect(link).toHaveClass('control-button');
        expect(container.querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
        expect(container.querySelector('svg')).not.toHaveClass('subscribed');
    });

    it('rings in green for a reader who holds the alarm, saying so under the pointer', async () => {
        const { container } = bell({ held: true });
        const icon = container.querySelector('svg');

        expect(screen.getByRole('link', { name: 'Alarm for pt-gnn: subscribed' })).toHaveAttribute('href', '/model/pt-gnn/alarm');
        expect(icon).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
        expect(icon).toHaveClass('control-icon', 'notification', 'subscribed');

        await userEvent.hover(icon);

        expect(await screen.findByRole('tooltip')).toHaveTextContent('Subscribed');
    });

    it('is drawn with the stream bell\'s classes, so it takes their grays and greens', () => {
        const { container } = bell();

        expect(container.querySelector('.control-tray .border-circle-radius.control-button .control-icon.notification'))
            .not.toBeNull();
    });

    it('is not drawn for a retired model, which can\'t go live again', () => {
        const { container } = bell({ model: modelOf({ retired: '2026-10-02' }), held: true });

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('is drawn for a new model, which can still go live', () => {
        bell({ model: modelOf({ scored_days: 4 }) });

        expect(screen.getByRole('link', { name: 'Alarm for pt-gnn' })).toBeInTheDocument();
    });

    it('escapes a name the address would read otherwise', () => {
        bell({ model: modelOf({ name: 'a b/c' }) });

        expect(screen.getByRole('link', { name: 'Alarm for a b/c' })).toHaveAttribute('href', '/model/a%20b%2Fc/alarm');
    });

    describe('beside the option-pairs models, from format 13 (#365)', () => {
        it.each([
            ['before its first result', 'none'],
            ['once both its holds are scored', 'both'],
        ])('is not drawn for the formula, tables-pairs, %s, which never gets a new version, held or not', (_, results) => {
            [false, true].forEach((held) => {
                const { container, unmount } = bell({ model: pairsModelOf('tables-pairs', results), held: held });

                expect(container).toBeEmptyDOMElement();
                unmount();
            });

            expect(screen.queryByRole('link')).toBeNull();
        });

        it.each(['tables-pairs-trained', 'tables-pairs-lstm'])('is drawn for %s, which gets a new version each week it goes live', (name) => {
            const { container } = bell({ model: pairsModelOf(name, 'none'), held: true });

            expect(screen.getByRole('link', { name: `Alarm for ${name}: subscribed` })).toHaveAttribute('href', `/model/${name}/alarm`);
            expect(container.querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
        });

        //
        // format 13's models that are no option-pairs model's, and format 12's
        // reading of the same listing
        //
        const listing = format13ListingOf();
        const older = format12Of(listing);
        const others = listing.models.filter((model) => !inPairs(model));

        it.each(others.map((model) => [model.name, model]))('draws %s\'s bell as a format 12 listing does, held or not', (name, model) => {
            const before = older.models.find((each) => each.name === name);

            [false, true].forEach((held) => {
                const was = bell({ model: before, held: held });
                const drawn = was.container.innerHTML;

                was.unmount();

                const now = bell({ model: model, held: held });

                expect(now.container.innerHTML).toBe(drawn);
                expect(now.container.querySelector('a')).toHaveAttribute('href', `/model/${name}/alarm`);
                now.unmount();
            });
        });
    });

    describe('beside the Refiner moves models, from format 16 (#376)', () => {
        //
        // a Refiner moves model as the listing holds it: `scored` nights in,
        // each version live on the first night of a month
        //
        const refinerOf = (name, type, scored) => modelOf({
            name: name,
            task: REFINERS,
            type: type,
            category: 'finance',
            scored_days: scored,
            average_days: 20,
            live: { since: '2027-06-01', kind: 'monthly' },
            attempts: { total: 7, went_live: 7 },
        });

        it.each([
            ['mlp-refinery-floods', 'mlp'],
            ['gnn-refinery-floods', 'gnn'],
        ])('is drawn for %s, new or live, leading to its alarm page: plain for a reader who holds nothing', (name, type) => {
            [0, 5, 105].forEach((scored) => {
                const { container, unmount } = bell({ model: refinerOf(name, type, scored) });
                const link = screen.getByRole('link', { name: `Alarm for ${name}` });

                expect(link).toHaveAttribute('href', `/model/${name}/alarm`);
                expect(link).toHaveClass('control-button');
                expect(container.querySelector('.control-tray.model-bell')).not.toBeNull();
                expect(container.querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsIcon');
                expect(container.querySelector('svg')).not.toHaveClass('subscribed');
                unmount();
            });
        });

        it.each([
            ['mlp-refinery-floods', 'mlp'],
            ['gnn-refinery-floods', 'gnn'],
        ])('rings %s\'s in green for a reader who holds its alarm, new or live, saying so under the pointer', async (name, type) => {
            [0, 5].forEach((scored) => {
                const { container, unmount } = bell({ model: refinerOf(name, type, scored), held: true });

                expect(screen.getByRole('link', { name: `Alarm for ${name}: subscribed` })).toHaveAttribute('href', `/model/${name}/alarm`);
                expect(container.querySelector('svg')).toHaveAttribute('data-testid', 'NotificationsActiveIcon');
                expect(container.querySelector('svg')).toHaveClass('control-icon', 'notification', 'subscribed');
                unmount();
            });

            const { container } = bell({ model: refinerOf(name, type, 105), held: true });

            await userEvent.hover(container.querySelector('svg'));

            expect(await screen.findByRole('tooltip')).toHaveTextContent('Subscribed');
        });

        it('is drawn as any day model\'s bell of its name, held or not', () => {
            [false, true].forEach((held) => {
                const plain = bell({ model: modelOf({ name: 'mlp-refinery-floods' }), held: held });
                const drawn = plain.container.innerHTML;

                plain.unmount();

                const refiner = bell({ model: refinerOf('mlp-refinery-floods', 'mlp', 105), held: held });

                expect(refiner.container.innerHTML).toBe(drawn);
                refiner.unmount();
            });
        });

        it('is not drawn for one that has retired, as for any retired model, held or not', () => {
            [false, true].forEach((held) => {
                const { container, unmount } = bell({ model: { ...refinerOf('gnn-refinery-floods', 'gnn', 105), retired: '2027-08-02' }, held: held });

                expect(container).toBeEmptyDOMElement();
                unmount();
            });

            expect(screen.queryByRole('link')).toBeNull();
        });
    });

    describe('beside the VIX moves models, from format 22 (#398)', () => {
        it.each(VIX_MODELS)('is not drawn for %s, new or live, which has no alarm, held or not', (name) => {
            [0, 2, 12, 81].forEach((nights) => {
                [false, true].forEach((held) => {
                    const { container, unmount } = bell({ model: vixModelOf({ name: name, nights: nights }), held: held });

                    expect(container).toBeEmptyDOMElement();
                    unmount();
                });
            });

            expect(screen.queryByRole('link')).toBeNull();
        });

        //
        // every other model of format 22's listing, each beside format 21's reading of
        // the same one
        //
        const older = format21ListingOf().models;
        const others = format22ListingOf().models.filter((model) => !inVix(model));

        it('leaves the models it was drawn for before', () => {
            expect(others.map((model) => model.name)).toEqual(older.map((model) => model.name));
        });

        it.each(others.map((model) => [model.name, model]))('draws %s\'s bell, or none, as a format 21 listing does, held or not', (name, model) => {
            const before = older.find((each) => each.name === name);

            [false, true].forEach((held) => {
                const was = bell({ model: before, held: held });
                const drawn = was.container.innerHTML;

                was.unmount();

                const now = bell({ model: model, held: held });

                expect(now.container.innerHTML).toBe(drawn);
                now.unmount();
            });
        });
    });
});

describe('Mark', () => {
    it.each([
        ['line', 'line'],
        ['dashed', 'line'],
        ['dot', 'circle'],
        ['ring', 'circle'],
        ['diamond', 'polygon'],
        ['hollow', 'polygon'],
        ['faint', 'circle'],
        ['bar', 'rect'],
        ['fade', 'rect'],
        ['stack', 'rect'],
        ['tick', 'line'],
    ])('draws a %s as a %s, hidden from a screen reader', (kind, shape) => {
        const { container } = render(<Mark kind={kind} color='#123456' />);

        expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
        expect(container.querySelector(shape)).toBeInTheDocument();
    });

    it('fills a dot and only rings a ring', () => {
        const dot = render(<Mark kind='dot' color='#123456' />).container.querySelector('circle');
        const ring = render(<Mark kind='ring' color='#123456' />).container.querySelector('circle');

        expect(dot).toHaveAttribute('fill', '#123456');
        expect(ring).toHaveAttribute('fill', 'none');
        expect(ring).toHaveAttribute('stroke', '#123456');
    });

    it('fills a diamond and only outlines a hollow one, as the attempts chart draws them (#251)', () => {
        const diamond = render(<Mark kind='diamond' color='#123456' />).container.querySelector('polygon');
        const hollow = render(<Mark kind='hollow' color='#123456' />).container.querySelector('polygon');

        expect(diamond).toHaveAttribute('fill', '#123456');
        expect(diamond).toHaveAttribute('points', '8,-0.5 14.5,6 8,12.5 1.5,6');
        expect(hollow).toHaveAttribute('fill', 'none');
        expect(hollow).toHaveAttribute('stroke', '#123456');
        expect(hollow).toHaveAttribute('points', '8,0.5 13.5,6 8,11.5 2.5,6');
    });

    it('dashes the baseline\'s line as the charts dash it', () => {
        const dashed = render(<Mark kind='dashed' color='#123456' />).container.querySelector('line');

        expect(dashed).toHaveAttribute('stroke-dasharray', '5 4');
        expect(dashed).toHaveAttribute('stroke-width', '2');
    });

    it('draws scoring as a lighter bar, half its color, and a whole attempt as training under its lighter scoring (#300)', () => {
        const fade = render(<Mark kind='fade' color='#123456' />).container.querySelector('rect');
        const [scoring, training] = render(<Mark kind='stack' color='#123456' />).container.querySelectorAll('rect');

        expect(fade).toHaveAttribute('fill-opacity', '0.5');
        expect(scoring).toHaveAttribute('fill-opacity', '0.5');
        expect(training).not.toHaveAttribute('fill-opacity');
        expect(Number(training.getAttribute('y'))).toBeGreaterThan(Number(scoring.getAttribute('y')));
    });

    it('draws a single day as a faint dot, as light as a track record draws its days (#300)', () => {
        const faint = render(<Mark kind='faint' color='#123456' />).container.querySelector('circle');

        expect(FAINT_OPACITY).toBe(0.45);
        expect(faint).toHaveAttribute('fill', '#123456');
        expect(faint).toHaveAttribute('fill-opacity', '0.45');
    });
});

describe('Legend', () => {
    it('lists each mark beside its words, the words in the page\'s own text', () => {
        render(
            <Legend
                items={[
                    { key: 'a', kind: 'line', color: '#ff0000', label: 'Live version' },
                    { key: 'b', kind: 'dot', color: '#00ff00', label: 'Went live' },
                ]}
            />
        );

        const items = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

        expect(items.map((item) => item.textContent)).toEqual(['Live version', 'Went live']);
        expect(items[0].querySelector('span')).not.toHaveAttribute('style');
    });

    it('draws a weekly attempt that took over as a filled diamond, and one kept back as a hollow one (#361)', () => {
        render(
            <Legend
                items={[
                    { key: 'went', kind: 'diamond', color: '#123456', label: 'New version, took over' },
                    { key: 'kept', kind: 'hollow', color: '#123456', label: 'New version, kept back' },
                ]}
            />
        );

        const [went, kept] = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

        expect(went).toHaveTextContent(/^New version, took over$/);
        expect(went.querySelector('polygon')).toHaveAttribute('fill', '#123456');
        expect(kept).toHaveTextContent(/^New version, kept back$/);
        expect(kept.querySelector('polygon')).toHaveAttribute('fill', 'none');
        expect(kept.querySelector('polygon')).toHaveAttribute('stroke', '#123456');
    });

    it('can be named for a screen reader', () => {
        render(<Legend label='Legend, bars' items={[]} />);

        expect(screen.getByRole('list', { name: 'Legend, bars' })).toBeInTheDocument();
    });

    it('says last, with no mark, which way the axis runs, where it is handed a note (#300)', () => {
        render(<Legend items={[{ key: 'a', kind: 'line', color: '#ff0000', label: 'Live version' }]} note={axisNote('loss')} />);

        const items = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

        expect(items).toHaveLength(2);
        expect(items[1]).toHaveClass('model-legend-note');
        expect(items[1]).toHaveTextContent('Lower is better, so the smallest numbers are at the top.');
        expect(items[1].querySelector('svg')).toBeNull();
    });

    it('has no note where it is handed none', () => {
        const { container } = render(<Legend items={[{ key: 'a', kind: 'line', color: '#ff0000', label: 'Live version' }]} />);

        expect(container.querySelector('.model-legend-note')).toBeNull();
    });
});

describe('TipBox', () => {
    it('names the day, a line per value with its mark, and a note under them', () => {
        const { container } = render(
            <TipBox
                title='Wed, Oct 14, 2026'
                rows={[{ key: 'a', mark: <Mark kind='line' color='#000' />, name: 'Live version', value: '1.600' }]}
                foot='Went live'
            />
        );

        expect(container.querySelector('.model-tip-title')).toHaveTextContent('Wed, Oct 14, 2026');
        expect(container.querySelector('.model-tip-row')).toHaveTextContent('Live version1.600');
        expect(container.querySelector('.model-tip-row svg')).toBeInTheDocument();
        expect(container.querySelector('.model-tip-foot')).toHaveTextContent('Went live');
    });

    it('has no note where there is none', () => {
        const { container } = render(<TipBox title='x' rows={[]} />);

        expect(container.querySelector('.model-tip-foot')).toBeNull();
    });

    it('takes a class beside its own, as a chart\'s popup does (#300), and none where it is handed none', () => {
        const { container, rerender } = render(<TipBox title='x' rows={[]} className='model-chart-tip' />);

        expect(container.firstChild).toHaveClass('model-tip', 'model-chart-tip');

        rerender(<TipBox title='x' rows={[]} />);

        expect(container.firstChild).toHaveAttribute('class', 'model-tip');
    });
});

describe('Readout (#251)', () => {
    const tip = { title: 'Wed, Oct 14, 2026', rows: [{ key: 'a', name: 'Live version', value: '1.600' }], foot: 'Went live' };

    it('draws nothing without a day', () => {
        const { container } = render(<Readout tip={null} />);

        expect(container).toBeEmptyDOMElement();
    });

    it('holds a day\'s numbers in a panel of rows, for a phone', () => {
        const { container } = render(<Readout tip={tip} />);
        const panel = container.querySelector('.model-readout');

        expect(panel).not.toHaveClass('model-readout-line');
        expect(within(panel).getByText('Live version')).toBeInTheDocument();
        expect(panel.querySelector('.model-tip-foot')).toHaveTextContent('Went live');
    });

    it('lays them on one slim line for a wide screen', () => {
        const { container } = render(<Readout tip={tip} line />);

        expect(container.querySelector('.model-readout')).toHaveClass('model-readout-line');
    });
});

describe('NoBox', () => {
    it('draws nothing, so a chart\'s tooltip leaves only its band', () => {
        const { container } = render(<NoBox active label='2026-10-14' />);

        expect(container).toBeEmptyDOMElement();
    });
});

describe('usePanelDay (#251)', () => {
    afterEach(wideScreen);

    it('shows the latest day on a wide screen until the reader points at another, and keeps it', () => {
        const { result } = renderHook(() => usePanelDay('2026-10-16'));

        expect(result.current.phone).toBe(false);
        expect(result.current.dayFor()).toBe('2026-10-16');
        expect(result.current.events()).not.toHaveProperty('onClick');

        act(() => result.current.events().onMouseMove({ activeLabel: '2026-10-14' }));
        expect(result.current.dayFor()).toBe('2026-10-14');

        act(() => result.current.events().onMouseMove({}));
        act(() => result.current.events().onMouseMove(null));
        expect(result.current.dayFor()).toBe('2026-10-14');
    });

    it('follows one day on every chart that shares the hook, pointed at on any of them', () => {
        const { result } = renderHook(() => usePanelDay('2026-10-16'));

        act(() => result.current.events('gap').onMouseMove({ activeLabel: '2026-10-13' }));

        expect(['attempts', 'gap', 'took'].map((chart) => result.current.dayFor(chart))).toEqual(['2026-10-13', '2026-10-13', '2026-10-13']);
    });

    it('shows no day on a phone until one is tapped, and closes it on a second tap', () => {
        phoneScreen();

        const { result } = renderHook(() => usePanelDay('2026-10-16'));

        expect(result.current.phone).toBe(true);
        expect(result.current.dayFor()).toBeNull();
        expect(result.current.events()).not.toHaveProperty('onMouseMove');

        act(() => result.current.events().onClick({ activeLabel: '2026-10-14' }));
        expect(result.current.dayFor()).toBe('2026-10-14');

        act(() => result.current.events().onClick({ activeLabel: '2026-10-15' }));
        expect(result.current.dayFor()).toBe('2026-10-15');

        act(() => result.current.events().onClick({ activeLabel: '2026-10-15' }));
        expect(result.current.dayFor()).toBeNull();

        act(() => result.current.events().onClick({}));
        expect(result.current.dayFor()).toBeNull();
    });

    it('opens on a phone only the panel of the chart tapped, and moves it to the next chart tapped', () => {
        phoneScreen();

        const { result } = renderHook(() => usePanelDay('2026-10-16'));

        act(() => result.current.events('took').onClick({ activeLabel: '2026-10-15' }));

        expect(result.current.dayFor('took')).toBe('2026-10-15');
        expect(result.current.dayFor('attempts')).toBeNull();

        act(() => result.current.events('attempts').onClick({ activeLabel: '2026-10-15' }));

        expect(result.current.dayFor('attempts')).toBe('2026-10-15');
        expect(result.current.dayFor('took')).toBeNull();
    });
});

describe('usePopup (#300)', () => {
    afterEach(wideScreen);

    it('shows a wide screen\'s popup on the chart under the pointer alone, for the day recharts hands it', () => {
        const { result } = renderHook(() => usePopup());

        expect(result.current.phone).toBe(false);
        expect(result.current.tooltip('attempts')).toEqual({});
        expect(result.current.events('attempts')).not.toHaveProperty('onClick');
        expect(result.current.dayFor('attempts', '2026-10-14')).toBeNull();

        act(() => result.current.events('attempts').onMouseMove());

        expect(result.current.dayFor('attempts', '2026-10-14')).toBe('2026-10-14');
        expect(result.current.dayFor('attempts', undefined)).toBeNull();
        expect(result.current.dayFor('gap', '2026-10-14')).toBeNull();

        act(() => result.current.events('attempts').onMouseMove());
        act(() => result.current.events('gap').onMouseMove());

        expect(result.current.dayFor('gap', '2026-10-13')).toBe('2026-10-13');
        expect(result.current.dayFor('attempts', '2026-10-13')).toBeNull();
    });

    it('takes a wide screen\'s popup away once the pointer leaves, and has nothing for a tap off a chart to close', () => {
        const { result } = renderHook(() => usePopup());

        act(() => result.current.events('track').onMouseMove());
        act(() => result.current.away('track')());

        expect(result.current.dayFor('track', '2026-10-14')).toBe('2026-10-14');

        act(() => result.current.events('track').onMouseLeave());

        expect(result.current.dayFor('track', '2026-10-14')).toBeNull();
    });

    it('opens a phone\'s popup on the chart and the day tapped, and closes it on a second tap on the day', () => {
        phoneScreen();

        const { result } = renderHook(() => usePopup());

        expect(result.current.phone).toBe(true);
        expect(result.current.events('track')).not.toHaveProperty('onMouseMove');
        expect(result.current.tooltip('track')).toEqual({ trigger: 'click', active: false });
        expect(result.current.dayFor('track', '2026-10-16')).toBeNull();

        act(() => result.current.events('track').onClick({ activeLabel: '2026-10-14' }));

        expect(result.current.tooltip('track')).toEqual({ trigger: 'click', active: true });
        expect(result.current.dayFor('track', '2026-10-16')).toBe('2026-10-14');

        act(() => result.current.events('track').onClick({ activeLabel: '2026-10-15' }));
        expect(result.current.dayFor('track')).toBe('2026-10-15');

        act(() => result.current.events('track').onClick({ activeLabel: '2026-10-15' }));
        expect(result.current.dayFor('track')).toBeNull();

        act(() => result.current.events('track').onClick({}));
        act(() => result.current.events('track').onClick(null));
        expect(result.current.dayFor('track')).toBeNull();
    });

    it('moves a phone\'s popup to the chart tapped next, and closes it at a tap off its own chart alone', () => {
        phoneScreen();

        const { result } = renderHook(() => usePopup());

        act(() => result.current.events('took').onClick({ activeLabel: '2026-10-15' }));
        act(() => result.current.events('attempts').onClick({ activeLabel: '2026-10-15' }));

        expect(result.current.dayFor('attempts')).toBe('2026-10-15');
        expect(result.current.dayFor('took')).toBeNull();
        expect(result.current.tooltip('took')).toEqual({ trigger: 'click', active: false });

        act(() => result.current.away('took')());

        expect(result.current.dayFor('attempts')).toBe('2026-10-15');

        act(() => result.current.away('attempts')());

        expect(result.current.dayFor('attempts')).toBeNull();
    });

    it('keeps a phone\'s popup a tap on another chart opens, though the first chart hears the same tap as one off it', () => {
        phoneScreen();

        const { result } = renderHook(() => usePopup());

        act(() => result.current.events('took').onClick({ activeLabel: '2026-10-15' }));

        //
        // one click: the attempts' chart opens its popup, and the time chart's
        // listener, which holds the tap from before, hears it as off its chart
        //
        const before = result.current;

        act(() => {
            before.events('attempts').onClick({ activeLabel: '2026-10-14' });
            before.away('took')();
        });

        expect(result.current.dayFor('attempts')).toBe('2026-10-14');
        expect(result.current.dayFor('took')).toBeNull();
    });
});

describe('popupOf (#300)', () => {
    const tip = (day) => (day ? { title: day, rows: [{ key: 'a', name: 'This day', value: '1.600' }], foot: 'Went live' } : null);
    const wide = { phone: false, dayFor: (chart, day) => (chart === 'track' ? day : null) };

    it('draws the day\'s numbers in a popup box on the chart its popup is on, while recharts says it is active', () => {
        const Popup = popupOf(wide, 'track', tip);
        const { container } = render(<Popup active label='2026-10-14' />);

        expect(container.firstChild).toHaveClass('model-tip', 'model-chart-tip');
        expect(container.querySelector('.model-tip-title')).toHaveTextContent('2026-10-14');
        expect(container.querySelector('.model-tip-foot')).toHaveTextContent('Went live');
    });

    it('draws nothing while recharts says it is not, on another chart, or for a day the chart does not have', () => {
        const Popup = popupOf(wide, 'track', tip);
        const Other = popupOf(wide, 'gap', tip);

        expect(render(<Popup active={false} label='2026-10-14' />).container).toBeEmptyDOMElement();
        expect(render(<Other active label='2026-10-14' />).container).toBeEmptyDOMElement();
        expect(render(<Popup active label={undefined} />).container).toBeEmptyDOMElement();
    });

    it('draws a phone\'s for the day tapped, whatever recharts says', () => {
        const Popup = popupOf({ phone: true, dayFor: () => '2026-10-15' }, 'track', tip);
        const { container } = render(<Popup active={false} label='2026-10-14' />);

        expect(container.querySelector('.model-tip-title')).toHaveTextContent('2026-10-15');
    });
});

describe('Numbers', () => {
    const columns = [{ key: 'day', label: 'Day', text: true }, { key: 'value', label: 'Value' }];
    const rows = [{ key: '2', day: 'Oct 2', value: '1.6' }, { key: '1', day: 'Oct 1', value: '1.7' }];

    it('is folded under a button until it is asked for', async () => {
        render(<Numbers label='Loss' columns={columns} rows={rows} />);

        const toggle = screen.getByRole('button', { name: 'Show the numbers' });

        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('table')).toBeNull();

        await userEvent.click(toggle);

        expect(screen.getByRole('button', { name: 'Hide the numbers' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('table', { name: 'Loss' })).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Hide the numbers' }));

        expect(screen.queryByRole('table')).toBeNull();
    });

    it('holds every row, a column of words read from the left', async () => {
        render(<Numbers label='Loss' columns={columns} rows={rows} />);
        await userEvent.click(screen.getByRole('button', { name: 'Show the numbers' }));

        const headers = screen.getAllByRole('columnheader');
        const cells = screen.getAllByRole('cell');

        expect(headers.map((cell) => cell.textContent)).toEqual(['Day', 'Value']);
        expect(headers[0]).toHaveClass('model-numbers-text');
        expect(headers[1]).not.toHaveClass('model-numbers-text');
        expect(cells.map((cell) => cell.textContent)).toEqual(['Oct 2', '1.6', 'Oct 1', '1.7']);
        expect(cells[0]).toHaveClass('model-numbers-text');
    });
});

describe('FoldTitle (#253)', () => {
    it('is a heading holding a button in the heading\'s words, which says the chart is open', () => {
        render(<FoldTitle as='h5' id='model-track-title' title='Track record' folded={false} onFold={() => {}} />);

        const heading = screen.getByRole('heading', { level: 5, name: 'Track record' });

        expect(heading).toHaveAttribute('id', 'model-track-title');
        expect(heading).toHaveClass('model-fold-title');
        expect(within(heading).getByRole('button', { name: 'Track record' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('is a small heading by default, wearing the class it is given, and says when the chart is folded', () => {
        render(<FoldTitle className='model-card-minor' title='How long each attempt took' folded onFold={() => {}} />);

        const heading = screen.getByRole('heading', { level: 6 });

        expect(heading.className).toBe('model-fold-title model-card-minor');
        expect(within(heading).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    });

    it('hands up a click, and a key on it', async () => {
        const onFold = jest.fn();

        render(<FoldTitle title='Track record' folded={false} onFold={onFold} />);

        await userEvent.click(screen.getByRole('button', { name: 'Track record' }));
        await userEvent.keyboard('{Enter}');

        expect(onFold).toHaveBeenCalledTimes(2);
    });
});

describe('useFolds (#253)', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(wideScreen);

    const fold = (hook, name) => act(() => hook.result.current[1](name));

    it('folds nothing on a first visit', () => {
        expect(renderHook(() => useFolds('model-page')).result.current[0]).toEqual({});
    });

    it('folds a chart and opens it again, keeping each for the next visit', () => {
        const hook = renderHook(() => useFolds('model-page'));

        fold(hook, 'took');

        expect(hook.result.current[0]).toEqual({ took: true });
        expect(readLayout('model-page', 'wide').fold).toEqual({ took: true });
        expect(renderHook(() => useFolds('model-page')).result.current[0]).toEqual({ took: true });

        fold(hook, 'took');

        expect(hook.result.current[0]).toEqual({ took: false });
        expect(readLayout('model-page', 'wide').fold).toEqual({ took: false });
    });

    it('keeps a phone\'s folds apart from a wide screen\'s', () => {
        phoneScreen();

        fold(renderHook(() => useFolds('model-page')), 'gap');

        expect(readLayout('model-page', 'narrow').fold).toEqual({ gap: true });
        expect(readLayout('model-page', 'wide').fold).toEqual({});
    });

    it('leaves the folds another card keeps under the same name, and the sizes beside them, as they were', () => {
        writeLayout('model-page', 'wide', { fold: {}, size: { notes: 200 } });

        const attempts = renderHook(() => useFolds('model-page'));
        const track = renderHook(() => useFolds('model-page'));

        fold(attempts, 'attempts');
        fold(track, 'track');

        expect(readLayout('model-page', 'wide')).toEqual({ fold: { attempts: true, track: true }, size: { notes: 200 } });
    });
});

describe('axisStyle', () => {
    it('draws an axis in the page\'s grid and muted gray, with no ticks standing off it', () => {
        expect(axisStyle({ grid: '#eee', muted: '#888' })).toEqual({
            stroke: '#eee',
            tick: { fill: '#888', fontSize: 12 },
            tickLine: false,
        });
    });
});
