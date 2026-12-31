/**
 * stylesheet.test.js: what '_model.scss' promises about /model's lists, their
 * rows, their pickers and a phone's cards as #300 lays them out, about
 * the pill of a model taken down (#263), about where loss's three parts go on a
 * model's page (#265), about the rows that page's three cards share (#267), about
 * a phone's controls and the room around them (#272), about the arrow before how
 * a score stands, and what both pages hold while the listing is on its way
 * (#274), about loss's three parts in /model's list (#283), about a model's
 * own page as #300 lays it out -- its column, its cards, its charts' panel, when
 * its results come in, and a phone's boxes -- about /model's title over its
 * open filters, beside the lists' first line (#306), about a picker's name
 * with an info icon (#311), about the attempts' nights and the panel of the
 * night picked (#318), about how wide the lines under a model's name and its
 * cards' titles run (#320), about an options model's two parts in /model's list
 * (#322), about when a night started, kept whole in its popup (#327), about the
 * rates models' three cards, tables-housing's row and page by month, and its ZIP
 * page, on a phone too (#350), about a strip of months and the loss parts of a
 * model that predicts only one of them (#361), about a model's category, its
 * badge and its dot in the filters, and a weather model's row and page, its state
 * table, with NOAA's risk or without it, each state's weeks, and where a link to
 * it lands on a phone (#370), and about a Refiner moves model's page: its Pick
 * picker, its attempts by month, its track record's night picker and numbers,
 * and its When card beside its calls, and where a link to them lands on a phone
 * (#376), about a Chip equipment moves model's page with its 20-day hold: its
 * five days, its six columns of numbers and its call options (#395), and about the
 * VIX moves models: their three days, the eight columns of a track record and its
 * legend on a phone, tonight's call, their list's pickers on a phone, and the past
 * years under a comparison (#398), read out of the partial.
 *
 * jsdom lays nothing out and resolves no stylesheet, so no suite can see where a
 * cell lands. What can be held is what each rule says: a wide row's cells side
 * by side, each with the room #300 gives it, and a phone's card placing
 * each cell by name, whatever their order -- see model-row.test.jsx.
 *
 * Note: read the way layout/stream/stylesheet.test.js reads '_stream.scss': the
 *       comments taken out, and each rule found by its selectors. A rule that
 *       holds rules of its own, as a row's holds its last row's, is read whole --
 *       see whole.
 */

import fs from 'fs';
import path from 'path';
import { chartColors } from '../../../import/layout/model/scores.js';
import { ink, mix, themeColors } from '../../../import/general/colors.js';

const source = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8')
    .replace(/\/\/.*$/gm, '');

//
// every rule holding no rule of its own, as its selectors and its declarations
//
const RULES = (source.match(/[^{};]*\{[^{}]*\}/g) || []).map((rule) => ({
    selectors: rule.split('{')[0].split(',').map((selector) => selector.trim()),
    body: rule.slice(rule.indexOf('{') + 1, -1),
}));

function declared(rule, property) {
    const found = rule ? rule.body.match(new RegExp(`(^|;|\\s)${property}\\s*:\\s*([^;]+);`)) : null;

    return found ? found[2].replace(/\s+/g, ' ').trim() : null;
}

//
// a rule's text, the rules it holds and all, from its selector to the brace that
// closes it: RULES has only the rules that hold none. The partial's first for
// `selector`, a wide screen's, as a phone's come after it
//
function whole(selector) {
    const start = source.indexOf(`${selector} {`);
    const open = source.indexOf('{', start);
    let depth = 0;

    for (let at = open; start >= 0 && at < source.length; at += 1) {
        if (source[at] === '{') {
            depth += 1;
        } else if (source[at] === '}') {
            depth -= 1;
        }

        if (!depth) {
            return { selectors: [selector], body: source.slice(open + 1, at) };
        }
    }

    return null;
}

//
// the first rule for `selector` that declares `property`, and every rule for it,
// a wide screen's first
//
const ruleOf = (selector, property) => RULES.find((each) => each.selectors.join() === selector && declared(each, property));
const rulesOf = (selector) => RULES.filter((each) => each.selectors.join() === selector);

//
// whether '_theme.scss' gives a color, by its name in the partial, a light value
// and a dark one, so a rule that uses it draws in either theme
//
const THEME = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');
const inBothThemes = (name) => THEME.includes(`'${name.slice(1)}': (${name}, $dark-${name.slice(1)}),`)
    && THEME.includes(`${name}: var(--${name.slice(1)});`);

describe('a list of /model, as #300 lays one out', () => {
    it('rules each list off from the one over it, its pickers, its line and its rows under its name, 14px apart', () => {
        const group = whole('.model-group');

        expect(declared(group, 'border-top')).toBe('1px solid $gray-2');
        expect(declared(group, 'display')).toBe('flex');
        expect(declared(group, 'flex-direction')).toBe('column');
        expect(declared(group, 'gap')).toBe('14px');
        expect(declared(group, 'margin-top')).toBe('8px');
        expect(declared(ruleOf('.model-main', 'gap'), 'gap')).toBe('1rem');
        expect(declared(group, 'padding-top')).toBe('18px');
        expect(group.body).toMatch(/> \.model-hold-line \{\s*margin: -4px 0 0;/);

        // and what a list says with none of its models listed, the gap under it (#361)
        expect(group.body).toMatch(/> \.model-status \{\s*margin: 0;/);
    });

    it('names its task at 17px, a step under the page\'s title, how many models it has beside it, and what they predict under them in a 14px gray', () => {
        const detail = ruleOf('.model-group-detail', 'flex-basis');

        expect(declared(RULES.find((each) => each.selectors.join() === 'h5' && declared(each, 'font-size') === '17px'), 'font-weight')).toBe('600');
        expect(declared(ruleOf('.model-group-head h5', 'font-size'), 'font-size')).toBe('17px');
        expect(declared(ruleOf('.model-group-count', 'font-size'), 'font-size')).toBe('14px');
        expect(declared(detail, 'flex-basis')).toBe('100%');
        expect(declared(detail, 'font-size')).toBe('14px');
        expect(declared(detail, 'color')).toBe('$gray-6');
    });

    it('holds its rows in a box of their own, a light rule between them', () => {
        const [list] = rulesOf('.model-list');
        const row = whole('.model-row');

        expect(declared(list, 'border')).toBe('1px solid $gray-2');
        expect(declared(list, 'border-radius')).toBe('8px');
        expect(declared(list, 'overflow')).toBe('hidden');
        expect(declared(row, 'border-bottom')).toBe('1px solid $gray-1');
        expect(row.body).toMatch(/&:last-child \{\s*border-bottom: 0;/);
    });

    it('lays a row out on two lines, 24px between its parts and 12px between its lines', () => {
        const row = whole('.model-row');

        expect(declared(row, 'display')).toBe('grid');
        expect(declared(row, 'column-gap')).toBe('24px');
        expect(declared(row, 'row-gap')).toBe('12px');
        expect(declared(row, 'padding')).toBe('14px 16px');
        expect(declared(row, 'align-items')).toBe('center');
    });

    it('stands the trend line under the model and when it went live under the score, past the box that ticks it (#300)', () => {
        const row = whole('.model-row');

        expect(declared(row, 'grid-template-areas')).toBe('\'compare model score\' \'. trend since\'');
        expect(declared(row, 'grid-template-columns')).toBe('auto minmax(0, 2fr) minmax(0, 3fr)');
        expect(['compare', 'model', 'score', 'parts', 'trend', 'since'].map((cell) => [cell, declared(ruleOf(`.model-cell-${cell}`, 'grid-area'), 'grid-area')]))
            .toEqual([
                ['compare', 'compare'],
                ['model', 'model'],
                ['score', 'score'],
                ['parts', 'score'],
                ['trend', 'trend'],
                ['since', 'since'],
            ]);
        expect(source).not.toMatch(/flex: (2 1 240px|1 1 170px|3 1 440px|1 1 160px)/);
    });

    it('names a model at 22px on a phone\'s page, and 28px on a wider screen\'s, so its status and bell keep to its line (#300)', () => {
        const sizes = source.match(/\.model-page \.model-heading h4 \{\s*font-size: (\d+px);/g) || [];

        expect(sizes.map((rule) => rule.match(/(\d+px)/)[1])).toEqual(['22px']);
        expect(source).toMatch(/\.model-heading h4 \{\s*color: \$gray-9;\s*font-size: 28px;/);
        expect(source.indexOf('.model-page .model-heading h4 {')).toBeGreaterThan(source.indexOf('@media (max-width: 767.98px) {\n  .model-columns'));
    });

    it('stacks a row\'s parts under its model, each at the model\'s left edge, in a list too narrow for its score beside it (#300)', () => {
        const narrow = source.match(/@container \(max-width: 680px\) \{\s*\.model-row \{([^}]*)\}/);

        expect(declared(rulesOf('.model-list')[0], 'container-type')).toBe('inline-size');
        expect(narrow).not.toBeNull();
        expect(declared({ body: narrow[1] }, 'grid-template-areas')).toBe('\'compare model\' \'. score\' \'. trend\' \'. since\'');
        expect(declared({ body: narrow[1] }, 'grid-template-columns')).toBe('auto minmax(0, 1fr)');
    });

    it('lays a row on one line where its list has room, as #300 does, a list of loss\'s parts needing more of it (#300)', () => {
        const scores = source.match(/@container \(min-width: 880px\) \{\s*\.model-list:not\(\.model-list-parts\) \.model-row \{([^}]*)\}/);
        const parts = source.match(/@container \(min-width: 1150px\) \{\s*\.model-list-parts \.model-row \{([^}]*)\}/);

        expect(declared({ body: scores[1] }, 'grid-template-areas')).toBe('\'compare model score trend since\'');
        expect(declared({ body: scores[1] }, 'grid-template-columns')).toBe('auto minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)');
        expect(declared({ body: parts[1] }, 'grid-template-areas')).toBe('\'compare model score trend since\'');
        expect(declared({ body: parts[1] }, 'grid-template-columns')).toBe('auto minmax(0, 2fr) minmax(0, 3fr) minmax(0, 1fr) minmax(0, 1fr)');
    });

    it('says over each trend line what it spans, in a 13px gray (#300)', () => {
        const span = ruleOf('.model-trend-span', 'font-size');

        expect(declared(span, 'font-size')).toBe('13px');
        expect(declared(span, 'color')).toBe('$gray-6');
        expect(declared(ruleOf('.model-cell-trend', 'gap'), 'gap')).toBe('6px');
    });

    it('has no headings over its rows, nor a grid of columns for them', () => {
        expect(source).not.toMatch(/model-list-head|model-parts-head|model-head-trend|grid-template-columns: 4\.5rem/);
        expect(source).not.toMatch(/@container \(max-width: (72|62)rem\)/);
    });

    it('names a model at 15px, over its description in a 14px gray, and no address between them (#300)', () => {
        const description = ruleOf('.model-description', 'margin');

        expect(declared(ruleOf('.model-name', 'font-weight'), 'font-size')).toBe('15px');
        expect(rulesOf('.model-name').map((each) => declared(each, 'font-size'))).toEqual(['15px', '15px']);
        expect(source).not.toMatch(/model-address/);
        expect(declared(description, 'font-size')).toBe('14px');
        expect(declared(description, 'color')).toBe('$gray-6');
    });

    it('keeps the bell on the name\'s line, its round button no taller than the line', () => {
        expect(source).toMatch(/\.model-name-line \{\s*align-items: center;\s*display: flex;\s*flex-wrap: wrap;\s*gap: 4px 10px;\s*\.model-bell \{\s*margin: -0\.6rem 0;/);
        expect(source).not.toMatch(/model-cell-alarm/);
    });

    it('puts a score\'s 16px figure over how it stands, and the days it takes in last', () => {
        const days = ruleOf('.model-score-days', 'order');

        expect(declared(ruleOf('.model-score-value', 'font-weight'), 'font-size')).toBe('16px');
        expect(declared(ruleOf('.model-cell-score > .model-gap', 'order'), 'order')).toBe('1');
        expect(declared(days, 'order')).toBe('2');
        expect(declared(days, 'font-size')).toBe('13px');
    });

    it('says when the live version went live in the figures\' ink, and how many attempts did in gray', () => {
        expect(declared(rulesOf('.model-since')[0], 'color')).toBe('$gray-9');
        expect(declared(rulesOf('.model-since-went')[0], 'color')).toBe('$gray-6');
    });

    it('draws the trend line as wide as its room and 44px tall, as model-row.jsx draws it', () => {
        const row = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/model-row.jsx'), 'utf8');
        const box = ruleOf('.model-trend,.model-trend-pending,.model-trend-none', 'height');

        expect(declared(box, 'height')).toBe(`${row.match(/const TREND_HEIGHT = (\d+);/)[1]}px`);
        expect(declared(box, 'height')).toBe('44px');
        expect(declared(box, 'width')).toBe('100%');
        expect(declared(ruleOf('.model-trend-none', 'line-height'), 'line-height')).toBe('44px');
        expect(source).not.toMatch(/\$model-trend-width/);
    });
});

describe('the pickers, as #300 lays them out', () => {
    it('name each picker over its buttons', () => {
        const scores = whole('.model-scores');

        expect(declared(scores, 'display')).toBe('flex');
        expect(declared(scores, 'flex-direction')).toBe('column');
        expect(declared(scores, 'gap')).toBe('6px');
        expect(declared(ruleOf('> .model-control-label', 'font-size'), 'font-size')).toBe('12px');
    });

    it('join a picker\'s buttons in one box with a rule between each, each 34px tall, a phone\'s menus 44px in their place (#300)', () => {
        const [box] = rulesOf('.model-score-buttons');
        const button = whole('.model-score');

        expect(declared(box, 'border')).toBe('1px solid $gray-3');
        expect(declared(box, 'border-radius')).toBe('8px');
        expect(declared(box, 'overflow')).toBe('hidden');
        expect(declared(button, 'border-radius')).toBe('0');
        expect(declared(button, 'border-right')).toBe('1px solid $gray-3');
        expect(declared(button, 'min-height')).toBe('34px');
        expect(declared(button, 'padding')).toBe('6px 14px');
        expect(button.body).toMatch(/&:last-child \{\s*border-right: 0;/);
        expect(declared(ruleOf('.model-holds .model-score', 'padding'), 'padding')).toBe('6px 16px');
    });

    it('fill the one picked in the page\'s dark gray, and fade one that can\'t be picked', () => {
        const button = whole('.model-score');

        expect(button.body).toMatch(/&\[aria-pressed='true'\] \{\s*background-color: \$gray-7;\s*color: \$white-1;/);
        expect(button.body).toMatch(/&:disabled \{\s*color: \$gray-5;\s*cursor: not-allowed;/);
    });

    it('stand side by side, wrapping where there is no room, a list\'s 28px apart', () => {
        const [controls] = rulesOf('.model-controls');
        const group = ruleOf('.model-group-controls', 'gap');

        expect(declared(controls, 'display')).toBe('flex');
        expect(declared(controls, 'flex-wrap')).toBe('wrap');
        expect(declared(controls, 'align-items')).toBe('flex-start');
        expect(declared(controls, 'gap')).toBe('16px 32px');
        expect(declared(group, 'gap')).toBe('12px 28px');
        expect(declared(group, 'margin')).toBe('0');
    });

    it('answer the pointer with no highlight over a picker\'s buttons while the listing is on its way', () => {
        expect(source).toMatch(/\.model-score\.model-score-pending \{[^}]*cursor: default;[^}]*&:hover \{\s*background-color: \$white-1;/);
    });

    it('keep a name with an info icon only as wide as the two, so its note opens over them and not beside them (#311)', () => {
        expect(whole('.model-scores').body).toMatch(/> \.model-noted \{\s*align-self: flex-start;\s*\}/);
    });
});

describe('the status pill of a model taken down (#263)', () => {
    //
    // '--stream-missed' as '_stream.scss' sets it, by day and by night
    //
    const stream = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_stream.scss'), 'utf8');
    const missed = (block) => stream.match(new RegExp(`${block}\\s*\\{[^}]*--stream-missed:\\s*([^;]+);`))[1].trim();

    it('draws its dot in the red the charts draw worse in, in either theme', () => {
        const dot = RULES.find((rule) => rule.selectors.join() === '.model-pill-down .model-pill-dot');

        expect(declared(dot, 'background-color')).toBe('var(--stream-missed)');
        expect(missed(':root')).toBe(chartColors('light').worse);
        expect(missed(':root\\[data-theme=\'dark\'\\]')).toBe(chartColors('dark').worse);
    });
});

describe('/model on a phone, as #300 lays it out (#274)', () => {
    //
    // a phone's card: the last rule for a row that places its parts by name,
    // after a wide row's and a narrow list's
    //
    const card = rulesOf('.model-row').filter((each) => declared(each, 'grid-template-areas')).pop();

    it('draws each model a card of its own, 12px apart, with no box around them all', () => {
        const list = rulesOf('.model-list')[1];
        const rows = ruleOf('.model-list > [role=\'list\']', 'gap');

        expect(declared(list, 'border')).toBe('0');
        expect(declared(list, 'border-radius')).toBe('0');
        expect(declared(list, 'overflow')).toBe('visible');
        expect(declared(rows, 'flex-direction')).toBe('column');
        expect(declared(rows, 'gap')).toBe('12px');
        expect(declared(ruleOf('.model-group', 'gap'), 'gap')).toBe('12px');
    });

    it('frames each card 12px inside its edge, its parts 8px apart', () => {
        expect(declared(card, 'border')).toBe('1px solid $gray-2');
        expect(declared(card, 'border-radius')).toBe('8px');
        expect(declared(card, 'padding')).toBe('12px');
        expect(declared(card, 'row-gap')).toBe('8px');
    });

    it('places each part by name: the model beside the box that ticks it, then its score, its line and when it went live', () => {
        expect(declared(card, 'grid-template-areas')).toBe('\'model compare\' \'score score\' \'trend trend\' \'since since\'');
        expect(declared(card, 'grid-template-columns')).toBe('minmax(0, 1fr) auto');
        expect([
            declared(ruleOf('.model-cell-model', 'grid-area'), 'grid-area'),
            declared(ruleOf('.model-cell-compare', 'grid-area'), 'grid-area'),
            declared(ruleOf('.model-cell-score,.model-cell-parts', 'grid-area'), 'grid-area'),
            declared(ruleOf('.model-cell-trend', 'grid-area'), 'grid-area'),
            declared(ruleOf('.model-cell-since', 'grid-area'), 'grid-area'),
        ]).toEqual(['model', 'compare', 'score', 'trend', 'since']);
    });

    it('keeps the model\'s cell a box of its own, its name, address and description together', () => {
        expect(rulesOf('.model-cell-model').some((each) => declared(each, 'display') === 'contents')).toBe(false);
    });

    it('puts the score\'s figure beside the days it takes in, and how it stands under them', () => {
        const score = ruleOf('.model-cell-score', 'grid-template-areas');

        expect(declared(score, 'display')).toBe('grid');
        expect(declared(score, 'grid-template-areas')).toBe('\'value days\' \'gap gap\'');
        expect(declared(score, 'justify-content')).toBe('space-between');
        expect(declared(ruleOf('.model-score-value', 'grid-area'), 'font-size')).toBe('16px');
    });

    it('says when it went live, and how many attempts did on a line of its own under it', () => {
        const since = rulesOf('.model-cell-since');

        expect(declared(ruleOf('.model-cell', 'flex-direction'), 'flex-direction')).toBe('column');
        expect(since.map((each) => declared(each, 'display'))).toEqual([null, null]);
        expect(declared(since.pop(), 'font-size')).toBe('13px');
        expect(rulesOf('.model-since,.model-since-went').map((each) => declared(each, 'display'))).toEqual([null]);
        expect(rulesOf('.model-since-went::before')).toEqual([]);
    });

    it('draws the trend line across the card 56px tall, a little taller than a wide row\'s 44px (#300)', () => {
        expect(rulesOf('.model-trend,.model-trend-pending,.model-trend-none').map((each) => declared(each, 'height'))).toEqual(['44px', '56px']);
        expect(rulesOf('.model-trend-none').map((each) => declared(each, 'line-height')).filter(Boolean)).toEqual(['44px', '56px']);
    });

    it('sets the trend line 12px under its span, and the span 16px under the score, where they had crowded it (#300)', () => {
        const trend = rulesOf('.model-cell-trend').find((each) => declared(each, 'margin-top'));

        expect(declared(trend, 'gap')).toBe('12px');
        expect(declared(trend, 'margin-top')).toBe('8px');
    });

    it('rules a card of scores off over its score and over its trend line, as loss\'s parts are on a card of stocks (#300)', () => {
        const rule = RULES.find((each) => each.selectors.join() === '.model-list:not(.model-list-parts) .model-cell-score,.model-list:not(.model-list-parts) .model-cell-trend');

        expect(declared(rule, 'border-top')).toBe('1px solid $gray-1');
        expect(declared(rule, 'padding-top')).toBe('10px');
    });

    it('stands the box that ticks a model level with its name, status and bell, one row across the card\'s top (#300)', () => {
        expect(source).toMatch(/\.model-cell-compare \{ grid-area: compare; align-self: start; height: 2\.75rem; \}/);
    });

    it('lays a narrower phone\'s card out as a wider one\'s (#300)', () => {
        expect(source).not.toMatch(/@media \(max-width: 374\.98px\)/);
    });

    it('keeps the bell a finger wide', () => {
        const button = RULES.find((each) => each.selectors[0] === '#bootstrap-override .model-layout .control-tray .control-button'
            && declared(each, 'height') === '2.75rem');

        expect(declared(button, 'width')).toBe('2.75rem');
    });
});

describe('the arrow before how a score stands against the baseline (#274)', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    it('is green while the score is better, as a model\'s page colors a better score in its box', () => {
        expect(declared(rule('.model-gap-better .model-gap-arrow'), 'color')).toBe('$green-6');
    });

    it('is dark red while it is worse, and a miss\'s red on /stream on a dark page', () => {
        expect(source).toMatch(/\.model-gap-worse \.model-gap-arrow \{\s*color: \$red-2;\s*@include dark \{\s*color: var\(--stream-missed\);\s*\}/);
    });

    it('colors the arrow alone, the words staying in the row\'s lighter gray (#300)', () => {
        expect(declared(rule('.model-gap'), 'color')).toBe('$gray-6');
        expect(rule('.model-gap-better')).toBeUndefined();
        expect(rule('.model-gap-worse')).toBeUndefined();
    });
});

describe('what the two pages hold while the listing is on its way (#274)', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    it('breathes the trend line\'s block in /graph\'s waiting gray, as its bars do', () => {
        const block = rule('.model-trend-pending');

        expect(declared(block, 'animation')).toBe('graph-pending-breathe 1.4s ease-in-out infinite');
        expect(declared(block, 'background-color')).toBe('$gray-2');
    });

    it('puts each line of text on a line of its own', () => {
        expect(declared(rule('.model-pending-line'), 'display')).toBe('block');
    });

    it('draws a chart\'s frame as its grid\'s lines, inside the room the chart keeps for its axes', () => {
        const frame = rule('.model-chart-pending');

        expect(declared(frame, 'justify-content')).toBe('space-between');
        expect(declared(frame, 'padding')).toBe('12px 12px 30px 56px');
        expect(declared(rule('.model-chart-pending-line'), 'height')).toBe('1px');
        expect(declared(rule('.model-chart-pending-line'), 'animation')).toBe('graph-pending-breathe 1.4s ease-in-out infinite');
    });

    it('runs the folded filters\' bar along the line its count is written on, adding nothing to its thickness', () => {
        //
        // down a wide screen's rail, whose words are turned on their side: sized
        // by its width, it stood across the rail and made it 74px wide, a width
        // the browser kept once the count replaced it
        //
        const bar = rule('.model-filters-summary > .graph-pending-bar');

        expect(declared(bar, 'inline-size')).toBe('4.5rem');
        expect(declared(bar, 'block-size')).toBe('0.7rem');
        expect(declared(bar, 'display')).toBe('block');
        expect(declared(bar, 'width')).toBeNull();
    });

    it('answers the pointer with no highlight where a filter\'s row is not a control yet', () => {
        expect(declared(rule('.model-filter-pending:hover'), 'background-color')).toBe('transparent');
    });

    it('stands still for a reader who asks for less motion', () => {
        expect(source).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.model-trend-pending,\s*\.model-chart-pending-line,\s*\.model-picks-strip-pending \{\s*animation: none;/);
    });
});

describe('loss\'s three parts on a model\'s page (#265)', () => {
    it('sit in the score\'s card now, so nothing places them in a column of the cards\' own (#267)', () => {
        //
        // they hung under the score's card, in its column, and left the space
        // under the other two cards blank
        //
        expect(RULES.find((rule) => rule.selectors.join() === '.model-summary-cards > .model-parts')).toBeUndefined();
    });

    it('put every line\'s figures under its name at once, where the list is too narrow for its longest line', () => {
        //
        // rather than that line's alone, which left the three lines uneven at
        // 1100px wide
        //
        const list = RULES.find((rule) => rule.selectors.join() === '.model-parts');

        expect(declared(list, 'container-type')).toBe('inline-size');
        expect(source).toMatch(/@container \(max-width: 20em\) \{\s*\.model-part \{\s*display: grid;/);
        expect(source).not.toMatch(/@container \(max-width: 30em\)/);
    });

    it('stand a line each, as the cards\' rows do: a light rule under each, the figure in the figures\' ink, how it stands in gray (#300)', () => {
        const list = RULES.find((rule) => rule.selectors.join() === '.model-parts');
        const part = RULES.find((rule) => rule.selectors.join() === '.model-part' && declared(rule, 'border-bottom'));

        expect(declared(list, 'gap')).toBe('7px');
        expect(declared(list, 'font-size')).toBe('14px');
        expect(declared(list, 'color')).toBe('$gray-6');
        expect(declared(part, 'border-bottom')).toBe('1px solid $gray-1');
        expect(declared(part, 'padding-bottom')).toBe('7px');
        expect(declared(RULES.find((rule) => rule.selectors.join() === '.model-part-value'), 'font-weight')).toBeNull();
        expect(source).not.toMatch(/\.model-part-baseline/);
    });

    it('say a part the model doesn\'t predict is the baseline\'s in the muted gray, in either theme (#361)', () => {
        expect(declared(ruleOf('.model-part-theirs', 'color'), 'color')).toBe('$gray-6');
        expect(inBothThemes('$gray-6')).toBe(true);
        expect(whole('.model-part-theirs').body).not.toMatch(/@include dark/);
    });
});

describe('a model\'s three cards on a wide screen (#267)', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    it('share the summary\'s two rows, each card spanning them by subgrid', () => {
        //
        // every card's top part in the first row and its rows in the second, so
        // each top part is as tall as the tallest and the three rules line up
        // wherever a line wraps
        //
        expect(declared(rule('.model-summary-cards'), 'grid-template-rows')).toBe('auto auto');
        expect(declared(rule('.model-stat'), 'grid-row')).toBe('span 2');
        expect(declared(rule('.model-stat'), 'grid-template-rows')).toBe('subgrid');
        expect(declared(rule('.model-stat'), 'row-gap')).toBe('0');
    });

    it('rule each card\'s rows off from its top part, and keep its top part\'s lines together', () => {
        expect(declared(rule('.model-stat-body'), 'border-top')).toBe('1px solid $gray-1');
        expect(declared(rule('.model-stat-head'), 'align-content')).toBe('start');
    });

    it('stand as many across as fit at 280px or more, 16px apart (#300)', () => {
        expect(declared(rule('.model-summary-cards'), 'grid-template-columns')).toBe('repeat(auto-fit, minmax(280px, 1fr))');
        expect(declared(rule('.model-summary-cards'), 'gap')).toBe('16px');
    });

    it('frame each card 14px by 16px inside, its rows 10px under its top part and 10px under the rule, its foot 14px under them (#300)', () => {
        const body = rule('.model-stat-body');

        expect(declared(rule('.model-stat'), 'padding')).toBe('14px 16px');
        expect(declared(rule('.model-stat-head'), 'gap')).toBe('4px');
        expect(declared(body, 'margin-top')).toBe('10px');
        expect(declared(body, 'padding-top')).toBe('10px');
        expect(declared(body, 'gap')).toBe('14px');
        expect(declared(body, 'justify-content')).toBe('space-between');
    });

    it('name each card in 14px gray over its 26px figure, and its line in the page\'s dark gray (#300)', () => {
        expect(declared(rule('.model-stat-label'), 'font-size')).toBe('14px');
        expect(declared(rule('.model-stat-label'), 'color')).toBe('$gray-6');
        expect(declared(rule('.model-stat-value'), 'font-size')).toBe('26px');
        expect(declared(rule('.model-stat-detail'), 'color')).toBe('$gray-7');
        expect(declared(rule('.model-stat-detail'), 'line-height')).toBe('1.45');
    });

    it('rule off each row 7px under it, its value in the figures\' ink and no heavier than its name (#300)', () => {
        const rows = rule('.model-stat-rows');
        const row = rule('.model-stat-row');

        expect(declared(rows, 'flex-direction')).toBe('column');
        expect(declared(rows, 'gap')).toBe('7px');
        expect(declared(rows, 'color')).toBe('$gray-6');
        expect(declared(row, 'padding-bottom')).toBe('7px');
        expect(declared(row, 'border-bottom')).toBe('1px solid $gray-1');
        expect(declared(rule('.model-stat-row-value'), 'color')).toBe('$gray-9');
        expect(declared(rule('.model-stat-row-value'), 'font-weight')).toBeNull();
        expect(source).not.toMatch(/model-stat-row-head/);
    });

    it('set the checks\' table in 13px type, a note under it in gray, and the Attempts card\'s note alike (#300)', () => {
        const notes = rule('.model-stat-note,.model-checks-note');

        expect(declared(rule('.model-checks-block'), 'gap')).toBe('6px');
        expect(declared(whole('.model-checks'), 'font-size')).toBe('13px');
        expect(declared(notes, 'font-size')).toBe('13px');
        expect(declared(notes, 'color')).toBe('$gray-6');
        expect(declared(rule('.model-stat-down'), 'color')).toBe('$gray-6');
    });

    it('stand the checks and their counts at the left of their columns where a model predicts one hold, the first under the table\'s title, and at the right where a hold is named (#361)', () => {
        const alone = whole('.model-checks-alone');

        expect(declared(whole('.model-checks'), 'text-align')).toBe('left');
        expect(whole('.model-checks').body).toMatch(/\n  th,\s*td \{[^}]*text-align: right;/);
        expect(declared(alone, 'table-layout')).toBe('fixed');
        expect(alone.body).toMatch(/\n  th,\s*td \{\s*padding-left: 0;\s*padding-right: 8px;\s*text-align: left;\s*\}/);
        expect(alone.body).toMatch(/\n  th:first-child \{\s*width: 30%;\s*\}/);

        //
        // each is one class and a tag, as the rule it goes over is, so it has to
        // come after it
        //
        expect(source.indexOf('.model-checks-alone {')).toBeGreaterThan(source.indexOf('.model-checks {'));
    });
});

describe('a model\'s own page, as #300 lays it out', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    it('stands its parts in one column, 22px apart, none with a margin of its own', () => {
        const page = whole('.model-page');

        expect(declared(page, 'display')).toBe('flex');
        expect(declared(page, 'flex-direction')).toBe('column');
        expect(declared(page, 'gap')).toBe('22px');
        expect(declared(rule('> .model-intro,> .model-controls,> .model-summary,> .model-card'), 'margin')).toBe('0');
    });

    it('sets the line saying what the hold is 14px under the pickers', () => {
        expect(whole('.model-page').body).toMatch(/> \.model-hold-line \{\s*margin: -8px 0 0;/);
    });

    it('leads with the way back at 14px, ununderlined, then the model\'s name at 28px over a 15px line', () => {
        const back = rule('> .model-back');
        const lede = RULES.find((each) => each.selectors.join() === '.model-lede' && declared(each, 'font-size'));

        expect(declared(back, 'font-size')).toBe('14px');
        expect(declared(back, 'text-decoration')).toBe('none');
        expect(declared(back, 'align-self')).toBe('flex-start');
        expect(declared(RULES.find((each) => each.selectors.join() === '.model-heading h4' && declared(each, 'font-size')), 'font-size')).toBe('28px');
        expect(declared(lede, 'font-size')).toBe('15px');
    });

    it('runs the line under the model\'s name as wide as the cards under it, with no width of its own (#320)', () => {
        expect(ruleOf('.model-lede', 'max-width')).toBeUndefined();
    });

    it('runs the lines under Scores by hold\'s title, the attempts\', the Against card\'s (#361) and a VIX moves model\'s past years\' (#398) across their card, where every other card\'s stops at 860px (#320)', () => {
        const across = rule([
            '.model-page .model-by-hold .model-card-sub',
            '.model-page .model-vix-past .model-card-sub',
            '.model-page .model-attempts > .model-card-head > .model-card-sub',
            '.model-page .model-against .model-card-sub',
        ].join());

        expect(declared(across, 'max-width')).toBe('none');
        expect(declared(rule('.model-page .model-card-sub'), 'max-width')).toBe('860px');
    });

    it('frames each card 16px inside, its parts 12px apart, its title at 18px over a gray line, and 12px inside on a phone', () => {
        const cards = rulesOf('.model-page .model-card');

        expect(declared(cards[0], 'padding')).toBe('16px');
        expect(declared(cards[0], 'gap')).toBe('12px');
        expect(declared(cards[1], 'padding')).toBe('12px');
        expect(whole('.model-page .model-card-head').body).toMatch(/h5 \{\s*color: \$gray-9;\s*font-size: 18px;\s*font-weight: 600;/);
        expect(declared(rule('.model-page .model-card-sub'), 'color')).toBe('$gray-6');
        expect(declared(rule('.model-page .model-card-sub'), 'font-size')).toBe('14px');
    });

    it('sets each legend in 13px type, 20px between its marks, and which way its axis runs in gray', () => {
        expect(declared(rule('.model-page .model-legend'), 'font-size')).toBe('13px');
        expect(declared(rule('.model-page .model-legend'), 'gap')).toBe('8px 20px');
        expect(declared(rule('.model-legend-note'), 'color')).toBe('$gray-6');
    });

    it('titles the attempts\' second and third charts at 14px, with no rule over them, set in as far as the charts\' axis is wide', () => {
        const minor = rule('.model-page .model-card-minor');

        expect(declared(minor, 'border-top')).toBe('0');
        expect(declared(minor, 'font-size')).toBe('14px');
        expect(declared(minor, 'margin')).toBe('0 0 0 56px');
        expect(declared(rule('.model-page .model-attempts > .model-card-sub'), 'margin-left')).toBe('56px');
    });

    it('draws a day\'s numbers in a popup by the chart\'s pointer, a shadow under it, no wider than a phone\'s chart holds (#300)', () => {
        const popup = rule('.model-chart-tip');

        expect(declared(popup, 'box-shadow')).toBe('0 1px 3px rgba(0, 0, 0, 0.18)');
        expect(declared(popup, 'font-size')).toBe('13px');
        expect(declared(popup, 'line-height')).toBe('1.35');
        expect(declared(popup, 'max-width')).toBe('260px');
        expect(declared(popup, 'padding')).toBe('6px 10px');
        expect(declared(popup, 'width')).toBe('max-content');
    });

    it('says in the middle of a light tint, where the track record\'s chart would be, when a hold\'s results come in', () => {
        const none = rule('.model-track-none');

        expect(declared(none, 'padding')).toBe('28px 16px');
        expect(declared(none, 'text-align')).toBe('center');
        expect(declared(none, 'font-size')).toBe('15px');
    });

    it('lists when each hold\'s results come in as boxes, as many across as fit at 230px or more', () => {
        const list = rule('.model-when-list');
        const item = rule('.model-when-item');

        expect(declared(list, 'display')).toBe('grid');
        expect(declared(list, 'grid-template-columns')).toBe('repeat(auto-fit, minmax(230px, 1fr))');
        expect(declared(list, 'gap')).toBe('12px');
        expect(declared(item, 'padding')).toBe('10px 12px');
        expect(declared(item, 'border-radius')).toBe('6px');
        expect(declared(rule('.model-when-name'), 'font-weight')).toBe('600');
        expect(declared(rule('.model-when-first'), 'color')).toBe('$gray-6');
    });

    it('shades the hold picked in a lighter wash of the charts\' blue, and gives the table\'s columns their room', () => {
        const table = whole('.model-holds-table');

        expect(declared(rule('.model-holds-picked > th,.model-holds-picked > td,.model-holds-list > .model-holds-picked'), 'background-color'))
            .toBe('color-mix(in srgb, var(--stream-shade-0) 6%, transparent)');
        expect(table.body).toMatch(/tbody th \{\s*min-width: 170px;/);
        expect(table.body).toMatch(/td \{\s*min-width: 112px;/);
    });

    describe('on a phone', () => {
        it('starts the attempts\' headings and lines at the card\'s edge, as its title does, the charts\' values inside them (#300)', () => {
            expect(declared(rule('.model-page .model-card-minor,.model-page .model-attempts > .model-card-sub,.model-page .model-axis-label'), 'margin-left')).toBe('0');
        });

        it('keeps of a legend only which way the axis runs: the popup a tap opens names every line and mark (#300)', () => {
            expect(declared(rule('.model-page .model-legend > li:not(.model-legend-note)'), 'display')).toBe('none');
            expect(rulesOf('.model-page .model-legend').some((each) => declared(each, 'display') === 'grid')).toBe(false);
            expect(rule('.model-page .model-legend-note')).toBeUndefined();
        });

        it('draws the three figures as boxes 8px apart, a name over its value in the middle, on a light tint inside a light rule (#300)', () => {
            const box = rule('.model-summary-boxes .stream-focus-figure');

            expect(declared(rule('.model-summary-boxes .stream-focus-figures'), 'gap')).toBe('8px');
            expect(declared(box, 'align-items')).toBe('center');
            expect(declared(box, 'text-align')).toBe('center');
            expect(declared(box, 'background-color')).toBe('color-mix(in srgb, $gray-1 60%, $white-1)');
            expect(declared(box, 'border')).toBe('1px solid $gray-2');
            expect(declared(box, 'border-radius')).toBe('8px');
            expect(declared(box, 'padding')).toBe('10px');
        });

        it('washes the score\'s box in the charts\' blue where it is better, and in their red where it is worse', () => {
            expect(declared(rule('.model-summary-boxes .stream-focus-figure:has(.stream-focus-figure-good)'), 'background-color'))
                .toBe('color-mix(in srgb, var(--stream-shade-0) 9%, $white-1)');
            expect(declared(rule('.model-summary-boxes .stream-focus-figure:has(.stream-focus-figure-bad)'), 'background-color'))
                .toBe('color-mix(in srgb, var(--stream-missed) 9%, $white-1)');
        });

        it('keeps a name too long for its box inside it, on two lines of about one length, 4px from its rule at the closest (#361)', () => {
            const name = rule('.model-summary-boxes .stream-focus-noted');
            const boxes = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_figure-boxes.scss'), 'utf8');
            const sheet = fs.readFileSync(path.resolve(__dirname, '../../../../scss/style.scss'), 'utf8');

            expect(declared(name, 'white-space')).toBe('normal');
            expect(declared(name, 'text-wrap')).toBe('balance');
            expect(parseInt(declared(rule('.model-summary-boxes .stream-focus-figure'), 'padding'), 10)
                + parseInt(declared(name, 'margin').split(' ')[1], 10)).toBe(4);

            //
            // the boxes' own rule keeps a name on one line, two classes deep as
            // this one is, so this one has to come after it
            //
            expect(boxes).toMatch(/\.stream-focus-figures \.stream-focus-noted \{\s*white-space: nowrap;/);
            expect(sheet.indexOf("'model'")).toBeGreaterThan(sheet.indexOf("'figure-boxes'"));
            expect(sheet.indexOf("'figure-boxes'")).toBeGreaterThan(-1);
        });

        it('names each box in 12px gray, over its 17px value in the figures\' ink, whatever its tone', () => {
            const value = rule('.model-summary-boxes .stream-focus-figure-value');

            expect(declared(rule('.model-summary-boxes .stream-focus-figure-label'), 'font-size')).toBe('12px');
            expect(declared(value, 'font-size')).toBe('17px');
            expect(declared(value, 'font-weight')).toBe('600');
            expect(declared(value, 'color')).toBe('$gray-9');
        });

        it('sets \'<score> by hold\' in a closer card, its title a size smaller', () => {
            expect(declared(rule('.model-page .model-by-hold'), 'gap')).toBe('6px');
            expect(declared(rule('.model-page .model-by-hold .model-card-head h5'), 'font-size')).toBe('17px');
        });
    });
});

describe('the attempts\' nights and the panel of the one picked (#318)', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    it('says over the attempts\' chart what its axis is, set in as far as its values\' gutter is wide', () => {
        expect(declared(rule('.model-page .model-axis-label'), 'margin')).toBe('0 0 -4px 56px');
        expect(declared(rule('.model-page .model-axis-label'), 'font-size')).toBe('13px');
    });

    it('lays the nights\' buttons over their names, from the values\' gutter to the chart\'s right margin, as tall as the names\' two lines', () => {
        const nights = rule('.model-nights');

        expect(declared(rule('.model-chart-frame'), 'position')).toBe('relative');
        expect(declared(nights, 'position')).toBe('absolute');
        expect(declared(nights, 'left')).toBe('56px');
        expect(declared(nights, 'right')).toBe('12px');
        expect(declared(nights, 'bottom')).toBe('4px');
        expect(declared(nights, 'height')).toBe('40px');
        expect(declared(nights, 'grid-auto-flow')).toBe('column');
        expect(declared(nights, 'grid-auto-columns')).toBe('minmax(0, 1fr)');
    });

    it('tints the night picked under its name as its band is in each chart, the better color at a tenth, and rings it for the keyboard', () => {
        const night = whole('.model-night').body;

        expect(night).toMatch(/&\[aria-pressed='true'\]\s*\{\s*background-color: color-mix\(in srgb, var\(--stream-shade-0\) 10%, transparent\);/);
        expect(night).toMatch(/&:focus-visible\s*\{\s*outline: 2px solid \$focus;/);
    });

    it('sets the key of how long each attempt took in as far as its heading is, and leaves it out on a phone', () => {
        const [wide, phone] = rulesOf('.model-page .model-attempts > .model-legend');

        expect(declared(wide, 'margin-left')).toBe('56px');
        expect(declared(phone, 'display')).toBe('none');
    });

    it('draws the panel on a tint inside a light rule, its three boxes side by side, on a phone too', () => {
        const panel = rule('.model-night-panel');

        expect(declared(panel, 'background-color')).toBe('$white-2');
        expect(declared(panel, 'border')).toBe('1px solid $gray-2');
        expect(declared(panel, 'padding')).toBe('16px');
        expect(declared(rule('.model-night-boxes'), 'grid-template-columns')).toBe('repeat(3, minmax(0, 1fr))');
        expect(rulesOf('.model-night-boxes').some((each) => declared(each, 'grid-template-columns') && declared(each, 'grid-template-columns') !== 'repeat(3, minmax(0, 1fr))')).toBe(false);
    });

    it('draws a box\'s value in the page\'s ink, not its series\' color', () => {
        expect(declared(rule('.model-night-box-value'), 'color')).toBe('$gray-9');
    });

    it('draws a test day orange, with the darkest ink on it in either theme', () => {
        const test = rule('.model-day-test');

        expect(declared(test, 'background-color')).toBe('$orange');
        expect(declared(test, 'color')).toBe('$gray-9-fixed');
    });

    it('draws each kind of day in the strip as the mockup does: studied teal, stopped on light teal, skipped struck through, not in yet dashed, not picked outlined', () => {
        expect(declared(whole('.model-day-studied'), 'background-color')).toBe('$day-teal');
        expect(declared(whole('.model-day-stopping'), 'background-color')).toBe('$day-teal-light');
        expect(declared(rule('.model-day-skipped'), 'text-decoration')).toBe('line-through');
        expect(declared(rule('.model-day-skipped'), 'border')).toBe('1px dashed $gray-6');
        expect(declared(rule('.model-day-pending'), 'border')).toBe('1px dashed $gray-6');
        expect(declared(whole('.model-day-unpicked'), 'border')).toBe('2px solid $day-teal');
        expect(declared(rule('.model-day'), 'box-sizing')).toBe('border-box');
    });

    it('fills a skipped day a mid gray, its date a step further from the page, beside the page\'s white of a day not in yet (#336)', () => {
        const skipped = rule('.model-day-skipped');

        expect(declared(skipped, 'background-color')).toBe('$gray-5');
        expect(declared(skipped, 'color')).toBe('$gray-8');
        expect(declared(rule('.model-day-pending'), 'background-color')).toBe('$white-1');
        expect(declared(rule('.model-day-pending'), 'color')).toBe('$gray-7');
    });

    it('breaks the line on where a night started into lines of about one length, so its note\'s icon never stands alone (#336)', () => {
        expect(declared(rule('.model-night-from'), 'text-wrap')).toBe('balance');
        expect(rulesOf('.model-night-from')).toHaveLength(1);
    });

    it('gives each teal kind of day a pair of its own on a dark page', () => {
        ['.model-day-studied', '.model-day-stopping', '.model-day-unpicked'].forEach((selector) => {
            expect(whole(selector).body).toMatch(/@include dark \{/);
        });
    });

    it('starts a phone\'s nights at the card\'s edge, as its charts do', () => {
        expect(declared(rulesOf('.model-nights')[1], 'left')).toBe('0');
    });

    it('lets each line of days in words follow its name, as the lists are a screen reader\'s now, but for a count no strip shows (#324, #334)', () => {
        expect(whole('.model-day-lists').body).toMatch(/dt\s*\{\s*color: \$gray-8;\s*font-weight: 600;\s*\}/);
        expect(rulesOf('.model-day-lists dt')).toEqual([]);
    });

    it('marks a day fine-tuning trained on by a small triangle in its box\'s top-right corner, over its border, rounded to its corner (#334)', () => {
        const corner = rule('.model-day-tuned::after');

        expect(declared(rule('.model-day-tuned'), 'position')).toBe('relative');
        expect(declared(corner, 'content')).toBe('\'\'');
        expect(declared(corner, 'position')).toBe('absolute');
        expect(declared(corner, 'top')).toBe('-1px');
        expect(declared(corner, 'right')).toBe('-1px');
        expect(declared(corner, 'width')).toBe('11px');
        expect(declared(corner, 'height')).toBe('11px');
        expect(declared(corner, 'border-top-right-radius')).toBe('6px');
        expect(declared(corner, 'clip-path')).toBe('polygon(0 0, 100% 0, 100% 100%)');
        expect(declared(corner, 'background-color')).toBe('$gray-6');
    });

    it('draws the corner in a darker shade of its box\'s own color: a deep teal on a day trained on, a darker teal at night, and a dark orange on a test day (#334)', () => {
        const studied = whole('.model-day-studied.model-day-tuned::after');

        expect(source).toMatch(/\$day-teal-fold: #053833;/);
        expect(source).toMatch(/\$day-orange-fold: #c2410c;/);
        expect(declared(studied, 'background-color')).toBe('$day-teal-fold');
        expect(studied.body).toMatch(/@include dark \{\s*background-color: \$day-teal;\s*\}/);
        expect(declared(whole('.model-day-test.model-day-tuned::after'), 'background-color')).toBe('$day-orange-fold');
        expect(whole('.model-day-test.model-day-tuned::after').body).not.toMatch(/@include dark/);
    });

    it('keys the corner on an empty square, the corner in a gray, since it takes each box\'s color (#334)', () => {
        const corner = rule('.model-day-swatch-tuned::after');

        expect(source).toMatch(/\$day-fold-key: #8a8a8a;/);
        expect(declared(rule('.model-day-swatch-tuned'), 'border')).toBe('1px solid $gray-5');
        expect(declared(rule('.model-day-swatch-tuned'), 'position')).toBe('relative');
        expect(declared(corner, 'background-color')).toBe('$day-fold-key');
        expect(declared(corner, 'width')).toBe('6px');
        expect(declared(corner, 'height')).toBe('6px');
        expect(declared(corner, 'border-top-right-radius')).toBe('4px');
        expect(declared(corner, 'clip-path')).toBe('polygon(0 0, 100% 0, 100% 100%)');
    });

    it('says under the version in charge\'s score when it took over in its box name\'s gray and size, a phone\'s a size smaller as its name\'s is (#334)', () => {
        const [wide, phone] = rulesOf('.model-night-box-since');

        expect(declared(wide, 'color')).toBe(declared(rule('.model-night-box-name'), 'color'));
        expect(declared(wide, 'font-size')).toBe(declared(rule('.model-night-box-name'), 'font-size'));
        expect(declared(phone, 'font-size')).toBe(declared(rulesOf('.model-night-box-name')[1], 'font-size'));
        expect(declared(phone, 'font-size')).toBe('12px');
    });

    it('says under the score card\'s figure, and under a phone\'s score line, what its score is, in the muted gray', () => {
        const scored = rule('.model-stat-scored,.model-summary-details > .model-score-scored');

        expect(declared(scored, 'color')).toBe('$gray-6');
        expect(declared(scored, 'font-size')).toBe('13px');
    });
});

describe('the strip of months, where an attempt used more than a year of days (#361)', () => {
    const KINDS = ['.model-day-studied', '.model-day-stopping', '.model-day-test', '.model-day-pending'];
    const row = whole('.model-day-row');
    const box = ruleOf('.model-day.model-day-span', 'width');

    it('lays its rows and their boxes out as a strip of days does, 6px apart either way, each row wrapping where it runs out of room', () => {
        expect(declared(ruleOf('.model-day-strip', 'gap'), 'gap')).toBe('6px');
        expect(declared(ruleOf('.model-day-rows', 'flex-direction'), 'flex-direction')).toBe('column');
        expect(declared(row, 'flex-wrap')).toBe('wrap');
        expect(declared(row, 'gap')).toBe('6px');
    });

    it('names each year as a month is named, at 13px and 600 in the page\'s dark gray in either theme, but at least 36px wide', () => {
        const month = ruleOf('.model-day-month', 'color');

        expect(declared(month, 'color')).toBe('$gray-7');
        expect(declared(month, 'font-size')).toBe('13px');
        expect(declared(month, 'font-weight')).toBe('600');
        expect(inBothThemes('$gray-7')).toBe(true);

        //
        // a year has a month's class too, so its width has to come after a
        // month's, and from inside the row as a month's does: one class of its
        // own would lose to it
        //
        expect(row.body).toMatch(/> \.model-day-month \{\s*margin-right: 0;\s*min-width: 30px;\s*\}\s*> \.model-day-year \{\s*min-width: 36px;\s*\}/);
        expect(rulesOf('.model-day-year')).toEqual([]);
    });

    it('draws a box as wide as its words and 8px at each end, at least 46px, its words on one line', () => {
        expect(declared(box, 'width')).toBe('auto');
        expect(declared(box, 'min-width')).toBe('46px');
        expect(declared(box, 'padding')).toBe('0 8px');
        expect(declared(box, 'white-space')).toBe('nowrap');
    });

    it('draws every box as tall as a day\'s, 30px, whichever kind it is, its border inside it', () => {
        const day = ruleOf('.model-day', 'height');

        expect(declared(day, 'height')).toBe('30px');
        expect(declared(day, 'box-sizing')).toBe('border-box');
        [box].concat(KINDS.map(whole)).forEach((rule) => {
            expect(declared(rule, 'height')).toBeNull();
        });
    });

    it('leaves each box the look of its kind of day, which has one in either theme', () => {
        ['background-color', 'border', 'color'].forEach((property) => {
            expect(declared(box, property)).toBeNull();

            KINDS.forEach((kind) => {
                const look = whole(kind);
                const names = declared(look, property).match(/\$[a-z0-9-]+/g);

                //
                // a color of its own at night, one the theme gives a dark value,
                // or the test day's, the same in either theme
                //
                expect({
                    kind,
                    property,
                    drawn: /@include dark \{/.test(look.body) || names.every((name) => inBothThemes(name)) || kind === '.model-day-test',
                }).toEqual({ kind, property, drawn: true });
            });
        });
    });

    it('says which days were left out 8px under the key, in 13px type in the muted gray in either theme', () => {
        const line = ruleOf('.model-day-left-out', 'margin');
        const [top, ...rest] = declared(line, 'margin').split(' ').map((each) => parseInt(each, 10));

        expect(declared(line, 'color')).toBe('$gray-6');
        expect(inBothThemes('$gray-6')).toBe(true);
        expect(declared(line, 'font-size')).toBe('13px');
        expect(parseInt(declared(ruleOf('.model-night-days', 'gap'), 'gap'), 10) + top).toBe(8);
        expect(rest).toEqual([0, 0]);
    });
});

describe('the controls on a phone (#272)', () => {
    //
    // the rule for `selector` that declares `property`, where a wide screen's
    // rule for it declares others
    //
    const rule = (selector, property) => RULES.find((each) => each.selectors.join() === selector && declared(each, property));

    it('put each picker\'s name over its menu, a Score menu and a Hold menu side by side, one alone across the line (#300)', () => {
        const controls = rule('.model-controls', 'grid-template-columns');

        expect(declared(controls, 'display')).toBe('grid');
        expect(declared(controls, 'grid-template-columns')).toBe('repeat(2, minmax(0, 1fr))');
        expect(declared(controls, 'column-gap')).toBe('10px');
        expect(declared(rule('.model-scores', 'grid-column'), 'grid-column')).toBe('1 / -1');
        expect(declared(rule('.model-controls:has(> .model-holds) > .model-scores', 'grid-column'), 'grid-column')).toBe('auto');
        expect(declared(rule('.model-score-menu', 'min-width'), 'display')).toBe('flex');
    });

    it('draw each picker\'s menu 44px tall in an 8px box, running to its column\'s end', () => {
        const menu = rule('.model-score-menu select', 'width');

        expect(declared(menu, 'width')).toBe('100%');
        expect(declared(menu, 'min-height')).toBe('44px');
        expect(declared(menu, 'border-radius')).toBe('8px');
    });

    it('style no sort menu, which /model no longer has (#300)', () => {
        expect(source).not.toMatch(/model-sort\b/);
    });

    it('stand 0.75rem apart, with no margin under them on a model\'s page, whose column sets its parts apart (#300)', () => {
        expect(declared(rule('.model-controls', 'grid-template-columns'), 'row-gap')).toBe('0.75rem');
        expect(RULES.find((each) => each.selectors.join() === '.model-page .model-controls')).toBeUndefined();
    });

    it('put a card\'s Compare with on a line of its own, 0.75rem under the title and 1rem over the line under it, its dropdown running to the card\'s edge', () => {
        //
        // the card's head sets the line under it 0.3rem off already
        //
        const other = rule('.model-card-title .model-other', 'flex');

        expect(declared(rule('.model-card-title', 'row-gap'), 'row-gap')).toBe('0.75rem');
        expect(declared(other, 'flex')).toBe('1 1 100%');
        expect(declared(other, 'flex-wrap')).toBe('nowrap');
        expect(declared(other, 'margin-bottom')).toBe('calc(1rem - 0.3rem)');
        expect(source).toMatch(/\.model-card-head \{\s*display: grid;\s*gap: 0\.3rem;/);
        expect(declared(rule('.model-card-title .model-other select', 'flex'), 'flex')).toBe('1');
    });
});

describe('the pickers and the picks of #279', () => {
    const rule = (selector, property) => RULES.find((each) => each.selectors.join() === selector && declared(each, property));

    it('put the box a stock is looked up by on a line of its own on a phone, running to the card\'s edge', () => {
        expect(declared(rule('.model-card-title .model-picks-lookup', 'flex'), 'flex')).toBe('1 1 100%');
        expect(declared(rule('.model-picks-lookup input', 'flex'), 'flex')).toBe('1');
    });
});

describe('an options model\'s picks page (#290)', () => {
    //
    // every rule for `selector`, in the partial's order: a wide screen's first,
    // then a phone's
    //
    const rulesFor = (selector) => RULES.filter((each) => each.selectors.join() === selector);
    const rule = (selector, property) => rulesFor(selector).find((each) => declared(each, property));

    it('sets the When card beside the record\'s, a third and two thirds, and on a phone one over the other', () => {
        const [wide, phone] = rulesFor('.model-picks-summary');

        expect(declared(wide, 'grid-template-columns')).toBe('minmax(0, 1fr) minmax(0, 2fr)');
        expect(declared(phone, 'grid-template-columns')).toBe('minmax(0, 1fr)');
    });

    it('scrolls the picks sideways on a card too narrow for them, and reads the rank and the quote from the right', () => {
        expect(declared(rule('.model-picks-scroll', 'overflow-x'), 'overflow-x')).toBe('auto');
        expect(declared(rule('.model-pick-rank,.model-pick-quote', 'text-align'), 'text-align')).toBe('right');
    });

    it('draws what is better in the theme\'s green, and what is worse in a miss\'s red', () => {
        [
            ['.model-pick-gap.model-pick-above', 'color', '$green-6'],
            ['.model-pick-gap.model-pick-below', 'color', 'var(--stream-missed)'],
            ['.model-pick-bar-gap.model-pick-above', 'background-color', '$green-6'],
            ['.model-pick-bar-gap.model-pick-below', 'background-color', 'var(--stream-missed)'],
            ['.model-pick-span.model-pick-above', 'background-color', '$green-6'],
            ['.model-pick-span.model-pick-below', 'background-color', 'var(--stream-missed)'],
            ['.model-picks-strip-up', 'background-color', '$green-6'],
            ['.model-picks-strip-down', 'background-color', 'var(--stream-missed)'],
        ].forEach(([selector, property, value]) => {
            expect({ selector, value: declared(rule(selector, property), property) }).toEqual({ selector, value });
        });
    });

    it('puts the record\'s zero at half its bars\' height, the HALF the page draws them to', () => {
        const page = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/picks-page.jsx'), 'utf8');
        const half = Number(page.match(/const HALF = (\d+);/)[1]);

        expect(declared(rule('.model-picks-strip', 'height'), 'height')).toBe(`${2 * half}px`);
        expect(declared(rule('.model-picks-strip-zero', 'top'), 'top')).toBe(`${half}px`);
    });

    it('draws the record 1.75rem wide a day, as wide as its card at most, and never so narrow its first and last day run together', () => {
        const frame = rule('.model-picks-strip-frame', 'width');

        expect(declared(frame, 'width')).toBe('min(100%, calc(var(--days) * (1.75rem + 6px) - 6px))');
        expect(declared(frame, 'min-width')).toBe('max-content');
        expect(declared(rule('.model-picks-strip-day', 'flex'), 'flex')).toBe('1 1 0');
        expect(declared(rule('.model-picks-strip-axis', 'column-gap'), 'column-gap')).toBe('0.75rem');
    });

    it('keeps each of the two cards\' parts at its top, sharing no rows, so no gap opens over the record\'s bars', () => {
        const cards = rule('.model-picks-summary > .model-stat', 'grid-template-rows');

        expect(declared(cards, 'grid-template-rows')).toBe('none');
        expect(declared(cards, 'grid-row')).toBe('auto');
        expect(declared(cards, 'align-content')).toBe('start');
    });

    describe('on a phone', () => {
        it('makes each pick a card: rank, stock and option, then the chance, the gain guess and the quote', () => {
            const card = rule('.model-picks-table tr', 'grid-template-areas');

            expect(declared(card, 'display')).toBe('grid');
            expect(declared(card, 'grid-template-areas')).toBe('\'rank stock option\' \'chance chance chance\' \'gain gain gain\' \'quote quote quote\'');
            expect(declared(rule('.model-picks-table thead', 'display'), 'display')).toBe('none');
        });

        it('names the chance and the gain guess over them by their columns\' headings, which the head no longer shows', () => {
            const names = '.model-picks-table .model-pick-chance::before,.model-picks-table .model-pick-gain::before';

            expect(declared(rule(names, 'content'), 'content')).toBe('attr(data-label)');
            expect(declared(rule(names, 'display'), 'display')).toBe('block');
        });
    });

    describe('/model\'s link to it', () => {
        it('sits under the description, in the model\'s own cell, on a wide row and a phone\'s card alike (#300)', () => {
            expect(rulesFor('.model-picks-link').some((each) => declared(each, 'grid-area'))).toBe(false);
            expect(declared(rule('.model-cell-model', 'grid-area'), 'grid-area')).toBe('model');
        });
    });
});

describe('loss\'s three parts in /model\'s list (#283), as #300 lays them out', () => {
    it('stand under a line saying what they add up to, a column each across a wide row, as many as the task has (#322)', () => {
        const [cells] = rulesOf('.model-part-cells');

        expect(declared(rulesOf('.model-parts-note')[0], 'text-align')).toBe('center');
        expect(declared(rulesOf('.model-parts-note')[0], 'border-bottom')).toBe('1px solid $gray-3');
        expect(declared(rulesOf('.model-parts-note')[0], 'padding-bottom')).toBe('4px');
        expect(declared(cells, 'display')).toBe('grid');
        expect(declared(cells, 'grid-auto-flow')).toBe('column');
        expect(declared(cells, 'grid-auto-columns')).toBe('minmax(0, 1fr)');
        expect(declared(cells, 'grid-template-columns')).toBeNull();
        expect(declared(cells, 'gap')).toBe('12px');
    });

    it('name each part over its figure and how it stands, in the open, as no heading names them now', () => {
        const [name] = rulesOf('.model-part-cell-name');

        expect(declared(rulesOf('.model-part-cell')[0], 'flex-direction')).toBe('column');
        expect(declared(name, 'color')).toBe('$gray-6');
        expect(declared(name, 'clip-path')).toBeNull();
        expect(declared(name, 'position')).toBeNull();
        expect(declared(rulesOf('.model-part-cell-value')[0], 'font-size')).toBe('16px');
        expect(source).not.toMatch(/@mixin model-part-lines|@include model-part-lines/);
    });

    it('lay out a line each on a phone\'s card, a light rule under each: the name at the left, the figure and how it stands at the right', () => {
        const [, lines] = rulesOf('.model-part-cells');
        const part = ruleOf('.model-part-cell', 'grid-template-columns');

        expect(declared(lines, 'display')).toBe('flex');
        expect(declared(lines, 'flex-direction')).toBe('column');
        expect(declared(part, 'grid-template-columns')).toBe('minmax(0, 1fr) auto auto');
        expect(declared(part, 'border-bottom')).toBe('1px solid $gray-1');
        expect(declared(rulesOf('.model-parts-note')[1], 'text-align')).toBe('left');
    });
});

describe('what /model\'s list says in place of the parts a model doesn\'t predict (#361)', () => {
    const ONLY = '.model-part-cell.model-part-cell-only';
    const [wide, narrow] = rulesOf(ONLY);

    it('spans the first two of a row\'s three columns, so the part it does predict stays in the third, under the other rows\'', () => {
        const [cells] = rulesOf('.model-part-cells');

        expect(declared(wide, 'grid-column')).toBe('span 2');
        expect(declared(cells, 'grid-auto-flow')).toBe('column');
        expect(declared(cells, 'grid-auto-columns')).toBe('minmax(0, 1fr)');
    });

    it('stands in the middle of that part\'s height, at most 30ch wide, in 13px type in the muted gray in either theme', () => {
        expect(declared(wide, 'align-self')).toBe('center');
        expect(declared(wide, 'max-width')).toBe('30ch');
        expect(declared(wide, 'font-size')).toBe('13px');
        expect(declared(wide, 'color')).toBe('$gray-6');
        expect(inBothThemes('$gray-6')).toBe(true);
    });

    it('is plain text across a phone\'s card, with nothing left of the columns', () => {
        //
        // the phone's rules, as far as the brace that closes them
        //
        const phone = source.slice(source.indexOf('@media (max-width: 767.98px) {')).split('\n}\n')[0];

        expect(phone).toContain(`\n  ${ONLY} {`);
        expect(declared(narrow, 'display')).toBe('block');
        expect(declared(narrow, 'align-self')).toBe('auto');
        expect(declared(narrow, 'grid-column')).toBe('auto');
        expect(declared(narrow, 'max-width')).toBe('none');
    });

    it('keeps its 13px there, its two classes outranking the one that sets a part\'s line in 14px', () => {
        expect(declared(ruleOf('.model-part-cell', 'grid-template-columns'), 'font-size')).toBe('14px');
        expect(declared(narrow, 'font-size')).toBeNull();
        expect(rulesOf('.model-part-cell-only')).toEqual([]);
    });
});

describe('an options model\'s two parts in /model\'s list (#322)', () => {
    it('stand centered in the room three take, at the two ends of a rule only as wide as they are, never under 21rem, the room each side at most a fifth', () => {
        const parts = rulesOf('.model-part-cells.model-part-cells-centered')[0];

        expect(source).toMatch(/\$model-parts-inset: clamp\(0px, calc\(\(100% - 21rem\) \/ 2\), 20%\);/);
        expect(declared(rulesOf('.model-cell-parts-centered')[0], 'padding-inline')).toBe('$model-parts-inset');
        expect(declared(parts, 'grid-auto-columns')).toBe('max-content');
        expect(declared(parts, 'justify-content')).toBe('space-between');
    });

    it('line when the live version went live up with the first part on a row on two lines, and not on a row on one line, where it has a column of its own', () => {
        expect(declared(rulesOf('.model-row-centered .model-cell-since')[0], 'padding-left')).toBe('$model-parts-inset');
        expect(source).toMatch(/@container \(min-width: 1150px\) \{\s*\.model-list-parts \.model-row-centered \.model-cell-since \{\s*padding-left: 0;/);
    });

    it('take no room at their sides on a phone\'s card, where each is a line across it, as a stock model\'s three are', () => {
        const flat = '.model-cell-parts-centered,.model-row-centered .model-cell-since';

        expect(declared(rulesOf(flat)[0], 'padding-inline')).toBe('0');
        expect(source.indexOf('.model-cell-parts-centered,\n  .model-row-centered .model-cell-since {')).toBeGreaterThan(source.indexOf('@media (max-width: 767.98px) {'));
    });
});

describe('the docs\' page on the models, in place of the intro (#296)', () => {
    it('puts the icon at the right end of the title\'s row, as /stream puts its own', () => {
        const icon = RULES.find((each) => each.selectors.join() === '.model-heading .model-heading-docs');

        expect(declared(icon, 'margin-left')).toBe('auto');
        expect(declared(icon, 'align-self')).toBe('center');
    });

    it('shows it on every screen but a computer\'s with the filters open, whose lists\' first line shows its own, with no Sort row to stand in (#300, #306)', () => {
        const open = whole('.model-layout:has(> .model-columns > .model-filters-open)');

        expect(source).not.toMatch(/model-controls-docs/);
        expect(source.match(/\.model-heading-docs \{\s*display: none;/g)).toHaveLength(1);
        expect(open.body).toMatch(/\.model-heading-docs \{\s*display: none;/);
    });

    it('folds no intro any more (#287)', () => {
        expect(source).not.toMatch(/model-lede-(fold|folded|open|toggle|more|less|dots)/);
    });
});

describe('a computer\'s page while the filters are open (#306)', () => {
    const open = whole('.model-layout:has(> .model-columns > .model-filters-open)');

    it('is a computer\'s alone: a phone keeps its title over the filters\' band', () => {
        expect(whole('@media (min-width: 768px)').body).toContain(open.body);
    });

    it('lays the page out in two columns from the top: the title over the filters, the lists\' column beside both', () => {
        expect(declared(open, 'display')).toBe('grid');
        expect(declared(open, 'grid-template-columns')).toBe('auto minmax(0, 1fr)');
        expect(declared(open, 'grid-template-rows')).toBe('auto 1fr');
        expect(declared(open, 'column-gap')).toBe('1.5rem');
        expect(open.body).toMatch(/> \.model-columns \{\s*display: contents;/);
        expect(open.body).toMatch(/\.model-filters \{\s*grid-area: 2 \/ 1;/);
        expect(open.body).toMatch(/\.model-main \{\s*align-self: start;\s*grid-area: 1 \/ 2 \/ 3;/);
    });

    it('lets the title add nothing to the filters\' width, and wrap in their column', () => {
        expect(open.body).toMatch(/> \.model-intro \{\s*grid-area: 1 \/ 1;\s*min-width: 100%;\s*width: 0;/);
    });

    it('shows the lists\' first line, its link and all, in place of the title row\'s link', () => {
        expect(open.body).toMatch(/\.model-lead,\s*\.model-lead-docs \{\s*display: flex;/);
    });

    it('draws no rule between the hint and the list under it, leaving the one under a drawn comparison, and a phone\'s', () => {
        expect(source).toMatch(/@media \(min-width: 768px\) \{\s*\.model-lead:has\(> \.model-hint\) \+ \.model-group \{\s*border-top: 0;\s*margin-top: 0;\s*padding-top: 0;\s*\}\s*\}/);
    });
});

describe('the lists\' first line (#306)', () => {
    const lead = whole('.model-lead');

    it('holds the hint, and at its end the docs\' link, which only a computer with the filters open shows', () => {
        expect(declared(lead, 'display')).toBe('flex');
        expect(declared(lead, 'align-items')).toBe('flex-start');
        expect(lead.body).toMatch(/> \.model-hint \{\s*flex: 1 1 auto;\s*min-width: 0;/);
        expect(lead.body).toMatch(/\.model-lead-docs \{\s*display: none;\s*margin-left: auto;/);
    });

    it('takes no room holding no hint, over a drawn comparison, but where that computer shows its link', () => {
        expect(lead.body).toMatch(/&:not\(:has\(> \.model-hint\)\) \{\s*display: none;/);
    });
});

describe('the box over a trend line under the pointer (#296)', () => {
    it('is the panel\'s tip, smaller: 0.8rem words, closer padding, a line for each row, as wide as its words', () => {
        expect(source).toMatch(/\.model-trend-tip \{\s*box-shadow: 0 1px 3px rgba\(0, 0, 0, 0\.18\);\s*font-size: 0\.8rem;\s*gap: 0\.1rem;\s*line-height: 1\.3;\s*padding: 0\.3rem 0\.55rem;\s*white-space: nowrap;\s*width: max-content;/);
    });

    it('comes after the panel\'s tip, so its own padding and gap win', () => {
        expect(source.indexOf('.model-trend-tip {')).toBeGreaterThan(source.indexOf('.model-tip {'));
    });

    it('draws each mark 12px wide, in a column as wide', () => {
        const row = RULES.find((each) => each.selectors.join() === '.model-tip-row' && /12px/.test(each.body));
        const mark = RULES.find((each) => each.selectors.join() === '.model-mark' && /12px/.test(each.body));

        expect(declared(row, 'grid-template-columns')).toBe('12px minmax(0, 1fr) auto');
        expect([declared(mark, 'width'), declared(mark, 'height')]).toEqual(['12px', '9px']);
    });
});

describe('when a night started, in its popup over the attempts\' times (#327)', () => {
    it('is kept whole, so a line never breaks inside it and leaves its ET alone', () => {
        expect(declared(ruleOf('.model-tip-when', 'white-space'), 'white-space')).toBe('nowrap');
    });
});

describe('a home-values model\'s row on /model, and the Home values list it sits in (#350)', () => {
    //
    // the rule for `selector`, its selectors joined, inside a block `head` opens
    // -- a phone's, or a container query's -- with where its text starts: the
    // first such block's that holds one, wherever in the block it stands, or
    // null where none does
    //
    function ruleIn(head, selector) {
        const opening = `${head} {`;

        for (let start = source.indexOf(opening); start >= 0; start = source.indexOf(opening, start + 1)) {
            const open = start + opening.length;
            let close = open;

            for (let depth = 1; depth && close < source.length; close += 1) {
                if (source[close] === '{') {
                    depth += 1;
                } else if (source[close] === '}') {
                    depth -= 1;
                }
            }

            const rule = (source.slice(open, close - 1).match(/[^{};]*\{[^{}]*\}/g) || [])
                .find((each) => each.split('{')[0].split(',').map((one) => one.trim()).join() === selector);

            if (rule) {
                return { body: rule.slice(rule.indexOf('{') + 1, -1), at: source.indexOf(rule, open) };
            }
        }

        return null;
    }

    const phoneRule = (selector) => ruleIn('@media (max-width: 767.98px)', selector);

    //
    // a row's two lines as a list of loss's parts has them below 1150px, and
    // its one line from there (#300)
    //
    const TWO_LINES = '\'compare model score\' \'. trend since\'';
    const ONE_LINE = '\'compare model score trend since\'';

    //
    // the rule a container query from `width` holds for a row of Home values'
    // list, or null
    //
    const wideRow = (width) => ruleIn(`@container (min-width: ${width}px)`, '.model-list.model-list-wide .model-row');

    it('says its newest scored month under its description, in the page\'s dark gray at the description\'s 14px, flush with it', () => {
        const newest = ruleOf('.model-newest', 'color');

        expect(declared(newest, 'color')).toBe('$gray-7');
        expect(declared(newest, 'font-size')).toBe('14px');
        expect(declared(newest, 'margin')).toBe('0');
    });

    it('says where its numbers come from under that, in the 13px gray of a row\'s small print', () => {
        const credit = ruleOf('.model-credit', 'color');

        expect(declared(credit, 'color')).toBe('$gray-6');
        expect(declared(credit, 'font-size')).toBe('13px');
        expect(declared(credit, 'margin')).toBe('0');
    });

    it('draws both in the theme\'s grays, which a dark page draws light, so neither needs a rule of its own there', () => {
        const theme = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');

        ['gray-7', 'gray-6'].forEach((gray) => {
            expect(theme).toMatch(new RegExp(`'${gray}': \\(\\$${gray}, \\$dark-${gray}\\),`));
            expect(theme).toMatch(new RegExp(`\\$${gray}: var\\(--${gray}\\);`));
        });
        expect(whole('.model-newest').body).not.toMatch(/@include dark/);
        expect(whole('.model-credit').body).not.toMatch(/@include dark/);
    });

    it('sets the two simple guesses\' lines one over the other, 2px apart, as a score\'s own lines are', () => {
        const guesses = ruleOf('.model-guesses', 'display');

        expect(declared(guesses, 'display')).toBe('flex');
        expect(declared(guesses, 'flex-direction')).toBe('column');
        expect(declared(guesses, 'gap')).toBe('2px');
    });

    it('puts them where the baseline\'s line goes, after the loss and before the months it takes in', () => {
        expect(declared(ruleOf('.model-guesses', 'order'), 'order')).toBe('1');
    });

    it('lays a row of the list on two lines from 880px, as a list of loss\'s parts does, the score beside the model at three times a figure\'s share', () => {
        const row = wideRow(880);

        expect(row).not.toBeNull();
        expect(declared(row, 'grid-template-areas')).toBe(TWO_LINES);
        expect(declared(row, 'grid-template-columns')).toBe('auto minmax(0, 2fr) minmax(0, 3fr)');
    });

    it('lays it on one line from 1150px, the score still three times a figure\'s share', () => {
        const row = wideRow(1150);

        expect(row).not.toBeNull();
        expect(declared(row, 'grid-template-areas')).toBe(ONE_LINE);
        expect(declared(row, 'grid-template-columns')).toBe('auto minmax(0, 2fr) minmax(0, 3fr) minmax(0, 1fr) minmax(0, 1fr)');
        expect(row.at).toBeGreaterThan(wideRow(880).at);
    });

    it('beats a list of scores\' one line from 880px, its class named twice for as many classes as that rule has, and after it', () => {
        const plain = '.model-list:not(.model-list-parts) .model-row';
        const classes = (selector) => selector.match(/\.[a-z-]+/g).length;
        const rows = rulesOf('.model-list.model-list-wide .model-row');

        expect(rows).toHaveLength(2);
        expect(classes(rows[0].selectors.join())).toBe(classes(plain));
        expect(wideRow(880).at).toBeGreaterThan(source.indexOf(`${plain} {`));
    });

    describe('on a phone', () => {
        it('puts the newest month and the credit in the description\'s 13px, at its line height', () => {
            const small = phoneRule('.model-newest,.model-credit');

            expect(declared(small, 'font-size')).toBe('13px');
            expect(declared(small, 'line-height')).toBe('1.45');
            expect(small.at).toBeGreaterThan(source.indexOf('.model-newest {'));
            expect(small.at).toBeGreaterThan(source.indexOf('.model-credit {'));
        });

        it('sets the guesses\' lines under the loss and its months, across the card, where a score\'s card says how it stands', () => {
            const guesses = phoneRule('.model-guesses');

            expect(declared(guesses, 'grid-area')).toBe('gap');
            expect(guesses.at).toBeGreaterThan(source.indexOf('.model-guesses {'));
        });

        it('keeps a row of the list the card every row is: no room a wider list gives it is a phone\'s', () => {
            expect(phoneRule('.model-list.model-list-wide .model-row')).toBeNull();
        });
    });
});

describe('a rates model\'s two cards of bars, With and without the rates and Against its twin (#350)', () => {
    //
    // another partial's text, its comments taken out
    //
    const partial = (file) => fs.readFileSync(path.resolve(__dirname, '../../../../scss', file), 'utf8').replace(/\/\/.*$/gm, '');

    //
    // a rule '.model-rates-test-table' holds, by its selectors as they are
    // written in it: RULES has them too, but by selectors every table shares,
    // as 'th, td'
    //
    const inTable = (selector) => (whole('.model-rates-test-table').body.match(/[^{};]*\{[^{}]*\}/g) || [])
        .map((rule) => ({
            selectors: rule.split('{')[0].split(',').map((each) => each.trim()),
            body: rule.slice(rule.indexOf('{') + 1, -1),
        }))
        .find((rule) => rule.selectors.join() === selector);

    //
    // each phone's block, from its query to the brace that closes it
    //
    const phones = () => source.split('@media (max-width: 767.98px) {').slice(1).map((after) => {
        let depth = 1;
        let at = 0;

        for (; at < after.length && depth; at += 1) {
            depth += { '{': 1, '}': -1 }[after[at]] || 0;
        }

        return after.slice(0, at);
    });

    //
    // the two cards' own rules, each by the selector its brace follows: none of
    // the card under them, The rates it reads, whose classes start
    // 'model-rates' too
    //
    const OWN = [
        '.model-rates-test-verdict',
        '.model-rates-test .model-night[aria-pressed=\'true\']',
        '.model-rates-test-scroll',
        '.model-rates-test-table',
        '.model-rates-test-picked > td',
        '.model-rates-test-unread',
        '.model-page .model-against-days',
        '.model-against-window',
        '.model-mark .model-against-window',
    ];

    it('says over each card\'s chart what came of it, in 15px type at 600 in the figures\' ink, whichever way it went', () => {
        const verdict = ruleOf('.model-verdict,.model-rates-test-verdict', 'font-size');

        expect(declared(verdict, 'color')).toBe('$gray-9');
        expect(declared(verdict, 'font-size')).toBe('15px');
        expect(declared(verdict, 'font-weight')).toBe('600');
        expect(declared(verdict, 'margin')).toBe('0');
    });

    it('tints the night picked under the chart of its two scores as its band is, the page\'s lightest gray in either theme, in a wash of the ink that leaves its name under it to be read', () => {
        const night = whole('.model-rates-test .model-night[aria-pressed=\'true\']');
        const washes = {
            light: declared(night, 'background-color'),
            dark: night.body.match(/@include dark \{\s*background-color: ([^;]+);\s*\}/)[1],
        };

        //
        // attempts-chart.jsx's RATES_PICKED_OPACITY: the band of the night
        // picked is the grid's gray at half, over the card's page
        //
        const HALF = 0.5;

        ['light', 'dark'].forEach((theme) => {
            const colors = chartColors(theme);
            const alpha = washes[theme].match(/^rgba\(var\(--ink-rgb\), ([\d.]+)\)$/);
            const band = mix(colors.grid, colors.page, HALF);

            expect({ theme, band: band }).toEqual({ theme, band: mix(themeColors(theme)['gray-1'], '#000', 0) });
            expect({ theme, tint: mix(colors.page, ink(theme), Number(alpha[1])) }).toEqual({ theme, tint: band });
        });
    });

    it('scrolls each night\'s two scores sideways in a box of their own where the card is narrower than the table\'s 640px, as a phone\'s is, rather than the page', () => {
        const table = whole('.model-rates-test-table');

        expect(declared(ruleOf('.model-rates-test-scroll', 'overflow-x'), 'overflow-x')).toBe('auto');
        expect(declared(table, 'min-width')).toBe('640px');
        expect(declared(table, 'width')).toBe('100%');
        expect(declared(table, 'border-collapse')).toBe('collapse');
    });

    it('sets the table in the page\'s dark gray at 14px, its figures in digits of one width, so each column\'s line up', () => {
        const table = whole('.model-rates-test-table');

        expect(declared(table, 'color')).toBe('$gray-7');
        expect(declared(table, 'font-size')).toBe('14px');
        expect(declared(table, 'font-variant-numeric')).toBe('tabular-nums');
    });

    it('frames each cell 7px by 10px inside, on one line, a light rule over each row and none over the head, the night\'s name no heavier than its scores', () => {
        const cells = inTable('th,td');

        expect(declared(cells, 'padding')).toBe('7px 10px');
        expect(declared(cells, 'border-top')).toBe('1px solid $gray-1');
        expect(declared(cells, 'white-space')).toBe('nowrap');
        expect(declared(cells, 'font-weight')).toBe('normal');
        expect(declared(inTable('thead th'), 'border-top')).toBe('0');
    });

    it('reads the night and its kind from the left, under their headings, and its two scores and what the rates did from the right', () => {
        expect(declared(inTable('th,td'), 'text-align')).toBe('right');
        expect(declared(inTable('.model-rates-test-text'), 'text-align')).toBe('left');
    });

    it('heads each column in 13px muted gray at the foot of its cell', () => {
        const head = inTable('thead th');

        expect(declared(head, 'color')).toBe('$gray-6');
        expect(declared(head, 'font-size')).toBe('13px');
        expect(declared(head, 'vertical-align')).toBe('bottom');
    });

    it('gives its five columns 1, 1.3, 1, 1 and 1.2 parts of its width', () => {
        const widths = [1, 2, 3, 4, 5].map((at) => declared(inTable(`thead th:nth-child(${at})`), 'width') || declared(inTable('thead th'), 'width'));

        expect(widths).toEqual(['18%', '24%', '18%', '18%', '22%']);
        expect(widths.reduce((sum, each) => sum + parseFloat(each), 0)).toBe(100);
    });

    it('washes the night picked\'s row in the charts\' blue, as Scores by hold washes the hold picked', () => {
        const picked = ruleOf('.model-rates-test-picked > th,.model-rates-test-picked > td', 'background-color');
        const hold = partial('_model.scss').match(/\.model-holds-picked > th,\s*\.model-holds-picked > td,[^{]*\{([^{}]*)\}/)[1];

        expect(declared(picked, 'background-color')).toBe('color-mix(in srgb, var(--stream-shade-0) 6%, transparent)');
        expect(declared(picked, 'background-color')).toBe(declared({ body: hold }, 'background-color'));
    });

    it('says in the muted gray that a night\'s new version didn\'t read the rates', () => {
        expect(declared(ruleOf('.model-rates-test-unread', 'color'), 'color')).toBe('$gray-6');
    });

    it('sets the key of the Against card\'s bars in as far as their heading is, as the attempts\' key of how long each took is', () => {
        const attempts = partial('_model.scss').match(/\n\.model-page \.model-attempts > \.model-legend \{([^{}]*)\}/)[1];

        expect(declared(ruleOf('.model-page .model-against-days', 'margin-left'), 'margin-left')).toBe('56px');
        expect(declared({ body: attempts }, 'margin-left')).toBe('56px');
    });

    it('tints the last days the Against card\'s count is over in the charts\' blue at 6%, behind its bars, and rules the same block in its key in the blue at 15%', () => {
        const window = ruleOf('.model-against-window', 'fill');
        const key = ruleOf('.model-mark .model-against-window', 'stroke');

        expect(declared(window, 'fill')).toBe('var(--stream-shade-0)');
        expect(declared(window, 'fill-opacity')).toBe('0.06');
        expect(declared(key, 'stroke')).toBe('var(--stream-shade-0)');
        expect(declared(key, 'stroke-opacity')).toBe('0.15');
    });

    it('washes in the bars\' own blue in either theme: the stream\'s first shade is chartColors\' better on a light page and on a dark one', () => {
        const stream = partial('_stream.scss');
        const shade = (root) => stream.match(new RegExp(`${root} \\{[^{}]*--stream-shade-0: (#[0-9a-f]+);`))[1];

        expect(shade(':root')).toBe(chartColors('light').better);
        expect(shade(':root\\[data-theme=\'dark\'\\]')).toBe(chartColors('dark').better);
    });

    it('draws every color in the theme\'s grays, its ink or the charts\' blue, so a dark page draws both cards in its own, with no color of its own to pair', () => {
        const theme = partial('_theme.scss');
        const colors = OWN.flatMap((selector) => whole(selector).body.match(/(^|\s)(color|background-color|border[a-z-]*|fill|stroke)\s*:\s*[^;]+;/g) || []);
        const names = [...new Set(colors.join(' ').match(/\$[a-z]+-\d/g))];

        expect(colors.length).toBeGreaterThan(0);
        expect(colors.filter((each) => /#[0-9a-f]{3,8}\b|rgba?\((?!var\(--ink-rgb\))/i.test(each))).toEqual([]);
        expect(theme).toMatch(/--ink-rgb: #\{if\(\$at == 1, '0, 0, 0', '255, 255, 255'\)\};/);
        expect(names.sort()).toEqual(['$gray-1', '$gray-6', '$gray-7', '$gray-9']);
        names.forEach((name) => {
            expect(theme).toContain(`${name}: var(--${name.slice(1)});`);
        });
    });

    it('leaves each bar its chartColors fill, as the attempts\' bars have theirs, so a bar is one blue or red on all three cards in either theme', () => {
        expect(source).not.toMatch(/\.model-(rates|gap)-bar/);
    });

    describe('on a phone', () => {
        it('leaves out the key over either card\'s bars, as the attempts\' key of how long each took is left out, rather than an empty list taking the card\'s gap', () => {
            const hidden = ruleOf('.model-page .model-rates-test > .model-legend,.model-page .model-against-days', 'display');

            expect(declared(hidden, 'display')).toBe('none');
            expect(phones().some((phone) => phone.includes('.model-page .model-rates-test > .model-legend,'))).toBe(true);
        });

        it('keeps each night\'s two scores whole, scrolled sideways in their box: no phone rule narrows the table, wraps it or lets it spill past the card', () => {
            expect(rulesOf('.model-rates-test-scroll')).toHaveLength(1);
            phones().forEach((phone) => {
                expect(phone).not.toMatch(/\.model-rates-test-(scroll|table|text|picked|unread)\b/);
            });
        });

        it('sets \'Before the rates\' 4px lower, clear of the value at the top of the Against card\'s chart, which a phone draws inside the plot at the band\'s side', () => {
            expect(rulesOf('.model-before-rates text')).toHaveLength(1);
            expect(declared(ruleOf('.model-before-rates text', 'transform'), 'transform')).toBe('translateY(4px)');
            expect(phones().some((phone) => /\.model-before-rates text \{\s*transform: translateY\(4px\);/.test(phone))).toBe(true);
        });
    });

    it('matches nothing of the card under them, The rates it reads, whose classes start \'model-rates\' too', () => {
        const selectors = OWN.flatMap((selector) => [selector, ...(whole(selector).body.match(/[^{};]*(?=\{)/g) || []).map((each) => each.trim())]);
        const classes = selectors.join(' ').match(/\.model-rates[a-z-]*/g);

        expect(classes.length).toBeGreaterThan(0);
        expect(classes.filter((each) => !/^\.model-rates-(test|bar)(-|$)/.test(each))).toEqual([]);
        expect(selectors.filter((each) => /\[class/.test(each))).toEqual([]);
    });
});

describe('the rates a rates model reads, its page\'s card under the Against card (#350)', () => {
    //
    // a rule '.model-rates-table' holds, by its selectors as they are written in
    // it: RULES has them too, but by selectors every table shares, as 'th, td'
    //
    const inTable = (selector) => (whole('.model-rates-table').body.match(/[^{};]*\{[^{}]*\}/g) || [])
        .map((rule) => ({
            selectors: rule.split('{')[0].split(',').map((each) => each.trim()),
            body: rule.slice(rule.indexOf('{') + 1, -1),
        }))
        .find((rule) => rule.selectors.join() === selector);

    //
    // the card's own rules, whole: none of the cards' over it, whose classes
    // start 'model-rates-test' and 'model-rates-bar'
    //
    const OWN = ['.model-rates-scroll', '.model-rates-table', '.model-rates-sub', '.model-rates-note', '.model-rates-none'];

    //
    // a rule of '_model.scss' the card draws by, as every model page's card
    // does: the first for `selector` at a line's start, holding no rule of its own
    //
    const model = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8').replace(/\/\/.*$/gm, '');
    const modelRule = (selector) => ({ body: model.match(new RegExp(`\\n${selector.replace(/[.]/g, '\\.')} \\{([^{}]*)\\}`))[1] });

    it('scrolls the table sideways in a box of its own where the card is narrower than its 680px, as a phone\'s is, rather than the page', () => {
        const table = whole('.model-rates-table');

        expect(declared(ruleOf('.model-rates-scroll', 'overflow-x'), 'overflow-x')).toBe('auto');
        expect(declared(table, 'min-width')).toBe('680px');
        expect(declared(table, 'width')).toBe('100%');
        expect(declared(table, 'border-collapse')).toBe('collapse');
    });

    it('sets the table in 14px type, its figures in digits of one width, so each column\'s line up', () => {
        const table = whole('.model-rates-table');

        expect(declared(table, 'font-size')).toBe('14px');
        expect(declared(table, 'font-variant-numeric')).toBe('tabular-nums');
    });

    it('reads a rate\'s level and its changes from the right, as the site\'s other tables read their figures, and its name and when it was known from the left', () => {
        const cells = inTable('th,td');

        expect(declared(cells, 'text-align')).toBe('right');
        expect(declared(inTable('.model-rates-name,.model-rates-when'), 'text-align')).toBe('left');
    });

    it('frames each cell 9px by 10px inside, at the top of its row, a light rule over each row and none over the head', () => {
        const cells = inTable('th,td');

        expect(declared(cells, 'padding')).toBe('9px 10px');
        expect(declared(cells, 'border-top')).toBe('1px solid $gray-1');
        expect(declared(cells, 'vertical-align')).toBe('top');
        expect(declared(inTable('thead th'), 'border-top')).toBe('0');
    });

    it('heads each column in 13px muted gray at the foot of its cell, no heavier than the figures under it', () => {
        const head = inTable('thead th');

        expect(declared(head, 'color')).toBe('$gray-6');
        expect(declared(head, 'font-size')).toBe('13px');
        expect(declared(head, 'font-weight')).toBe('normal');
        expect(declared(head, 'vertical-align')).toBe('bottom');
    });

    it('names each rate at 600, and draws it, its figures and when it was known in the figures\' ink', () => {
        expect(declared(inTable('th,td'), 'color')).toBe('$gray-9');
        expect(declared(inTable('tbody th'), 'font-weight')).toBe('600');
    });

    it('puts whose a rate is, and what its week counts for or when it was posted, on a line of its own under it, in 13px muted gray, the name\'s weight left off', () => {
        const sub = ruleOf('.model-rates-sub', 'display');

        expect(declared(sub, 'display')).toBe('block');
        expect(declared(sub, 'color')).toBe('$gray-6');
        expect(declared(sub, 'font-size')).toBe('13px');
        expect(declared(sub, 'font-weight')).toBe('normal');
    });

    it('says under the table what its changes are in and whose the rates are, in 13px muted gray, as the checks\' note does', () => {
        const note = ruleOf('.model-rates-note', 'color');

        expect(declared(note, 'color')).toBe('$gray-6');
        expect(declared(note, 'font-size')).toBe('13px');
        expect(declared(note, 'line-height')).toBe('1.45');
        expect(declared(note, 'margin')).toBe('0');
    });

    it('says the version in charge reads no rates yet where the table would be, on the light tint the cards over it say they have nothing yet on', () => {
        const none = ruleOf('.model-rates-none', 'padding');
        const track = modelRule('.model-track-none');

        ['background-color', 'border-radius', 'color', 'font-size', 'margin', 'padding', 'text-align'].forEach((property) => {
            expect({ property, value: declared(none, property) }).toEqual({ property, value: declared(track, property) });
        });
        expect(declared(none, 'background-color')).toBe('color-mix(in srgb, $gray-1 45%, $white-1)');
        expect(declared(none, 'padding')).toBe('28px 16px');
        expect(declared(none, 'text-align')).toBe('center');
    });

    it('draws every color in the theme\'s grays, so a dark page draws the card in its own, with no color of its own to pair', () => {
        const theme = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');
        const colors = OWN.flatMap((selector) => whole(selector).body.match(/(^|\s)(color|background-color|border[a-z-]*)\s*:\s*[^;]+;/g) || []);
        const names = [...new Set(colors.join(' ').match(/\$[a-z]+-\d/g))];

        expect(colors.length).toBeGreaterThan(0);
        expect(colors.filter((each) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(each))).toEqual([]);
        expect(names.sort()).toEqual(['$gray-1', '$gray-6', '$gray-7', '$gray-9', '$white-1']);
        names.forEach((name) => {
            expect(theme).toContain(`${name}: var(--${name.slice(1)});`);
        });
    });

    it('keeps the table whole on a phone, scrolled sideways in its box: no phone rule of its own narrows it, wraps it or lets it spill past the card', () => {
        //
        // each phone's block, from its query to the brace that closes it
        //
        const phones = source.split('@media (max-width: 767.98px) {').slice(1).map((after) => {
            let depth = 1;
            let at = 0;

            for (; at < after.length && depth; at += 1) {
                depth += { '{': 1, '}': -1 }[after[at]] || 0;
            }

            return after.slice(0, at);
        });

        expect(rulesOf('.model-rates-scroll')).toHaveLength(1);
        phones.forEach((phone) => {
            expect(phone).not.toMatch(/\.model-rates-(scroll|table|name|sub|when|note|none)\b/);
        });
    });

    it('lets the card grow no wider than the page for the table in it, so its box scrolls and the page doesn\'t', () => {
        expect(declared(modelRule('.model-card'), 'min-width')).toBe('0');
        expect(declared(modelRule('.model-card'), 'display')).toBe('grid');
    });

    it('matches nothing of the cards over it, whose classes also start \'model-rates\'', () => {
        const selectors = OWN.flatMap((selector) => [selector, ...(whole(selector).body.match(/[^{};]*(?=\{)/g) || []).map((each) => each.trim())]);

        expect(selectors.filter((each) => /model-rates-(test|bar)|\[class/.test(each))).toEqual([]);
    });
});

describe('a home-values model\'s own page, tables-housing\'s (#350)', () => {
    const PHONE = '@media (max-width: 767.98px)';
    const theme = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');

    //
    // '_model.scss', comments and all taken out as they are from `source`, and
    // `selector`'s first rule of it whole, as whole finds it. A daily model's
    // page is drawn by it, and so is this one where the two agree
    //
    const model = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8')
        .replace(/\/\/.*$/gm, '');

    function modelWhole(selector) {
        const start = model.indexOf(`${selector} {`);
        const open = model.indexOf('{', start);
        let depth = 0;

        for (let at = open; start >= 0 && at < model.length; at += 1) {
            if (model[at] === '{') {
                depth += 1;
            } else if (model[at] === '}') {
                depth -= 1;
            }

            if (!depth) {
                return { selectors: [selector], body: model.slice(open + 1, at) };
            }
        }

        return null;
    }

    //
    // what holds the first rule for `selector`: the words before the brace that
    // opens the block it sits in, '@media (max-width: 767.98px)' for a phone's,
    // or '' for a rule at the top of the stylesheet
    //
    function within(selector) {
        let depth = 0;

        for (let at = source.indexOf(`${selector} {`) - 1; at >= 0; at -= 1) {
            if (source[at] === '}') {
                depth += 1;
            } else if (source[at] === '{' && depth) {
                depth -= 1;
            } else if (source[at] === '{') {
                return source.slice(0, at).split(/[{};]/).pop().trim();
            }
        }

        return '';
    }

    describe('under its description', () => {
        it('credits the housing market and links to each ZIP code\'s predictions on one line, 24px apart, and one over the other 6px apart where they wrap', () => {
            const links = whole('.model-intro-links');

            expect(rulesOf('.model-intro-links')).toHaveLength(1);
            expect(within('.model-intro-links')).toBe('');
            expect(declared(links, 'display')).toBe('flex');
            expect(declared(links, 'flex-wrap')).toBe('wrap');
            expect(declared(links, 'align-items')).toBe('center');
            expect(declared(links, 'gap')).toBe('6px 24px');
            expect(declared(links, 'margin')).toBe('0');
        });

        it('names the housing market in the figures\' ink, as bold as a card\'s title', () => {
            const credit = whole('.model-intro-credit');

            expect(rulesOf('.model-intro-credit')).toHaveLength(1);
            expect(declared(credit, 'color')).toBe('$gray-9');
            expect(declared(credit, 'font-weight')).toBe('600');
        });
    });

    describe('its task\'s pill', () => {
        const pill = '.model-page .model-heading > .model-pill-task';
        const gap = '.model-page .model-heading:has(> .model-pill-task)::after';

        it('is drawn as the status pill beside it, its own rule only placing it', () => {
            const own = RULES.filter((rule) => rule.selectors.some((selector) => /\.model-pill-task\b/.test(selector) && !/::after$/.test(selector)));

            expect(own.map((rule) => rule.selectors.join())).toEqual([pill]);
            expect(own[0].body.split(';').map((each) => each.split(':')[0].trim()).filter(Boolean).sort()).toEqual(['margin-top', 'order']);
        });

        it('goes on a phone under the name, after a break as wide as the heading, so the bell keeps to the name\'s line beside the status', () => {
            expect(within(pill)).toBe(PHONE);
            expect(within(gap)).toBe(PHONE);
            expect(declared(ruleOf(gap, 'flex-basis'), 'content')).toBe('\'\'');
            expect(declared(ruleOf(gap, 'flex-basis'), 'flex-basis')).toBe('100%');
            expect(declared(ruleOf(pill, 'order'), 'order')).toBe('1');
        });

        it('is pulled up by the heading\'s row gap, which the break\'s empty line adds a second time', () => {
            const rowGap = declared(modelWhole('.model-heading'), 'gap').split(' ')[0];

            expect(rowGap).toBe('0.5rem');
            expect(declared(ruleOf(pill, 'margin-top'), 'margin-top')).toBe(`-${rowGap}`);
        });
    });

    describe('how it works, at the page\'s foot', () => {
        const how = whole('.model-how-text');

        it('says it in paragraphs of the page\'s dark gray, 14px type', () => {
            expect(rulesOf('.model-how-text')).toHaveLength(1);
            expect(within('.model-how-text')).toBe('');
            expect(declared(how, 'color')).toBe('$gray-7');
            expect(declared(how, 'font-size')).toBe('14px');
            expect(declared(how, 'line-height')).toBe('1.5');
        });

        it('keeps no margin of its own, so its paragraphs stand as far apart as the card\'s parts, and as far under its title', () => {
            expect(declared(how, 'margin')).toBe('0');
        });

        it('runs each paragraph across the whole card', () => {
            expect(declared(how, 'max-width')).toBeNull();
            expect(declared(how, 'width')).toBeNull();
        });
    });

    describe('on a phone', () => {
        const lone = '.model-page .model-controls > .model-holds:only-child';
        const lines = '.model-summary-details > .model-score-line + .model-score-line';

        it('runs its hold menu, the page\'s only picker, across the line, where a Hold menu beside a Score menu takes half', () => {
            expect(within(lone)).toBe(PHONE);
            expect(rulesOf(lone)).toHaveLength(1);
            expect(declared(ruleOf(lone, 'grid-column'), 'grid-column')).toBe('1 / -1');
        });

        it('sets the line for each simple guess under the boxes as far apart as a wide screen\'s card sets them, and the rest at the details\' own gap', () => {
            const apart = (selector) => parseFloat(declared(modelWhole(selector), 'gap'));

            expect(within(lines)).toBe(PHONE);
            expect(apart('.model-summary-details')).toBe(10);
            expect(apart('.model-stat-head')).toBe(4);
            expect(apart('.model-summary-details') + parseFloat(declared(ruleOf(lines, 'margin-top'), 'margin-top'))).toBe(apart('.model-stat-head'));
        });
    });

    describe('in either theme', () => {
        const MINE = [
            '.model-intro-links',
            '.model-intro-credit',
            '.model-how-text',
            '.model-page .model-heading > .model-pill-task',
        ];

        it('draws in the theme\'s grays, which a dark page swaps for its own', () => {
            const credit = declared(whole('.model-intro-credit'), 'color');
            const how = declared(whole('.model-how-text'), 'color');

            expect([credit, how]).toEqual(['$gray-9', '$gray-7']);
            [credit, how].forEach((name) => {
                expect(theme).toContain(`${name}: var(--${name.slice(1)});`);
            });
        });

        it('holds no color of its own that a dark page would leave as it is', () => {
            MINE.forEach((selector) => {
                expect(whole(selector).body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|@include dark/i);
            });
        });
    });
});

describe('a home-values model\'s attempts and track record, by month (#350)', () => {
    const rule = (selector) => RULES.find((each) => each.selectors.join() === selector);

    //
    // the rules a phone's width holds: those inside each '@media (max-width:
    // 767.98px)' block, wherever the block stands
    //
    const PHONE = '@media (max-width: 767.98px) {';
    const phoneRules = (() => {
        const found = [];

        for (let at = source.indexOf(PHONE); at >= 0; at = source.indexOf(PHONE, at + PHONE.length)) {
            const open = source.indexOf('{', at);
            let depth = 0;
            let end = open;

            for (; end < source.length; end += 1) {
                depth += { '{': 1, '}': -1 }[source[end]] || 0;

                if (!depth) {
                    break;
                }
            }

            found.push(...(source.slice(open + 1, end).match(/[^{};]*\{[^{}]*\}/g) || []).map((each) => ({
                selectors: each.split('{')[0].split(',').map((selector) => selector.trim()),
                body: each.slice(each.indexOf('{') + 1, -1),
            })));
        }

        return found;
    })();
    const onPhone = (selector) => phoneRules.find((each) => each.selectors.join() === selector);

    //
    // '--stream-shade-0' as '_stream.scss' sets it, by day and by night
    //
    const stream = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_stream.scss'), 'utf8');
    const shade = (block) => stream.match(new RegExp(`${block}\\s*\\{[^}]*--stream-shade-0:\\s*([^;]+);`))[1].trim();

    describe('the attempts\' table', () => {
        const table = whole('.model-month-table');

        it('stands in a box of its own inside a light rule, which scrolls sideways where the card is too narrow for it', () => {
            expect(declared(table, 'border')).toBe('1px solid $gray-2');
            expect(declared(table, 'border-radius')).toBe('6px');
            expect(declared(table, 'overflow-x')).toBe('auto');
        });

        it('lays its columns out by the header\'s widths, across the box, in figures of one width', () => {
            expect(table.body).toMatch(/table \{\s*border-collapse: collapse;\s*color: \$gray-7;\s*font-size: 14px;\s*font-variant-numeric: tabular-nums;\s*line-height: 1\.5;\s*min-width: 976px;\s*table-layout: fixed;\s*width: 100%;\s*\}/);
        });

        it('sets each cell 7px from the rows over and under it, 12px from the next and from the row\'s ends', () => {
            expect(table.body).toMatch(/th,\s*td \{\s*border-bottom: 1px solid \$gray-1;\s*font-weight: normal;\s*padding: 7px 6px;\s*text-align: left;\s*vertical-align: middle;\s*\}/);
            expect(table.body).toMatch(/th:first-child \{\s*padding-left: 12px;\s*\}/);
            expect(table.body).toMatch(/th:last-child,\s*td:last-child \{\s*padding-right: 12px;\s*\}/);
        });

        it('rules a light line between the rows, none under the last, as the box\'s own rule is under it', () => {
            expect(table.body).toMatch(/tbody tr:last-child > th,\s*tbody tr:last-child > td \{\s*border-bottom: 0;\s*\}/);
        });

        it('names the columns in 13px on a light gray, #f6f6f6 by day, a darker rule under them', () => {
            const head = table.body.match(/thead th \{([^}]*)\}/)[1];

            expect(declared({ body: head }, 'background-color')).toBe('color-mix(in srgb, $gray-1 55%, $white-1)');
            expect(declared({ body: head }, 'border-bottom-color')).toBe('$gray-2');
            expect(declared({ body: head }, 'color')).toBe('$gray-7');
            expect(declared({ body: head }, 'font-size')).toBe('13px');
            expect(declared({ body: head }, 'font-weight')).toBe('600');
            expect(Math.round((0.55 * 0xee) + (0.45 * 0xff)).toString(16)).toBe('f6');
        });

        it('makes each column as wide as #350 lays it out: the month 96px, when it ran 132px, the result 104px and each loss 84px, why taking the rest, never under 200px', () => {
            const width = (cell) => Number(table.body.match(new RegExp(`thead ${cell} \\{\\s*width: (\\d+)px;`))[1]);
            const columns = [
                width('th:nth-child\\(1\\)') - 12 - 6,
                width('th:nth-child\\(2\\)') - 6 - 6,
                width('th:nth-child\\(3\\)') - 6 - 6,
                width('\\.model-month-num') - 6 - 6,
                width('\\.model-month-num:last-child') - 6 - 12,
            ];
            const fixed = width('th:nth-child\\(1\\)') + width('th:nth-child\\(2\\)') + width('th:nth-child\\(3\\)')
                + (3 * width('\\.model-month-num')) + width('\\.model-month-num:last-child');

            expect(columns).toEqual([96, 132, 104, 84, 84]);
            expect(976 - fixed - 6 - 6).toBe(200);
            expect(table.body).not.toMatch(/model-month-why/);
        });

        it('lines each loss up at its column\'s right, over the cells\' own left', () => {
            expect(table.body).toMatch(/\.model-month-num \{\s*text-align: right;\s*\}/);
        });
    });

    describe('an attempt\'s month, which picks it', () => {
        const pick = whole('.model-month-pick');

        it('is in the charts\' better blue, bold and underlined as a link is, its padding hung into its cell\'s', () => {
            expect(declared(pick, 'color')).toBe('var(--stream-shade-0)');
            expect(declared(pick, 'font-weight')).toBe('600');
            expect(declared(pick, 'text-decoration')).toBe('underline');
            expect(declared(pick, 'text-underline-offset')).toBe('2px');
            expect(declared(pick, 'padding')).toBe('2px 6px');
            expect(declared(pick, 'margin-left')).toBe('-6px');
            expect(declared(pick, 'background')).toBe('none');
            expect(declared(pick, 'border')).toBe('0');
            expect(declared(pick, 'border-radius')).toBe('4px');
            expect(declared(pick, 'white-space')).toBe('nowrap');
        });

        it('fills the one picked with that blue, its month in the page\'s color, and rings it for the keyboard', () => {
            expect(pick.body).toMatch(/&\[aria-pressed='true'\] \{\s*background-color: var\(--stream-shade-0\);\s*color: \$white-1;\s*text-decoration: none;\s*\}/);
            expect(pick.body).toMatch(/&:focus-visible \{\s*outline: 2px solid \$focus;\s*outline-offset: -2px;\s*\}/);
        });

        it('is the blue the charts draw better in, by day and by night', () => {
            expect(shade(':root')).toBe(chartColors('light').better);
            expect(shade(':root\\[data-theme=\'dark\'\\]')).toBe(chartColors('dark').better);
        });

        it('shades its row in the light wash of that blue the hold picked is in, in the table\'s card alone, as the chart tints its own month picked by the same name', () => {
            const picked = rule('.model-month-attempts .model-month-picked > th,.model-month-attempts .model-month-picked > td');

            expect(declared(picked, 'background-color')).toBe('color-mix(in srgb, var(--stream-shade-0) 6%, transparent)');
            expect(RULES.filter((each) => each.selectors.some((selector) => /\.model-month-picked/.test(selector) && !selector.startsWith('.model-month-attempts '))))
                .toEqual([]);
        });
    });

    describe('whether an attempt went live', () => {
        it('is a pill in 13px type, on one line, a mark before its words', () => {
            const pill = rule('.model-res');
            const mark = rule('.model-res::before');

            expect(declared(pill, 'display')).toBe('inline-flex');
            expect(declared(pill, 'align-items')).toBe('center');
            expect(declared(pill, 'gap')).toBe('6px');
            expect(declared(pill, 'padding')).toBe('0 9px');
            expect(declared(pill, 'border-radius')).toBe('999px');
            expect(declared(pill, 'font-size')).toBe('13px');
            expect(declared(pill, 'white-space')).toBe('nowrap');
            expect(declared(mark, 'content')).toBe('\'\'');
            expect(declared(mark, 'border-radius')).toBe('50%');
            expect(declared(mark, 'flex')).toBe('none');
        });

        it('marks one that went live with a 7px dot in the green of a Live model\'s pill, on a light wash of it', () => {
            const page = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_model.scss'), 'utf8');
            const live = page.match(/\.model-pill-live \.model-pill-dot \{\s*background-color: ([^;]+);/)[1];

            expect(declared(rule('.model-res-live'), 'background-color')).toBe('color-mix(in srgb, $green-6 13%, $white-1)');
            expect(declared(rule('.model-res-live'), 'color')).toBe('$gray-9');
            expect(declared(rule('.model-res-live::before'), 'background-color')).toBe(live);
            expect(live).toBe('$green-6');
            expect(declared(rule('.model-res-live::before'), 'width')).toBe('7px');
            expect(declared(rule('.model-res-live::before'), 'height')).toBe('7px');
        });

        it('marks one kept back with an 8px gray ring, on the page\'s light gray', () => {
            expect(declared(rule('.model-res-kept'), 'background-color')).toBe('$gray-1');
            expect(declared(rule('.model-res-kept'), 'color')).toBe('$gray-7');
            expect(declared(rule('.model-res-kept::before'), 'border')).toBe('1.5px solid $gray-6');
            expect(declared(rule('.model-res-kept::before'), 'width')).toBe('8px');
            expect(declared(rule('.model-res-kept::before'), 'height')).toBe('8px');
            expect(declared(rule('.model-res::before'), 'box-sizing')).toBe('border-box');
        });
    });

    describe('which months the attempt picked used', () => {
        it('sits on a tint a step off the card inside a light rule, as the night panel does, its parts 10px apart', () => {
            const [used] = rulesOf('.model-month-used');

            expect(declared(used, 'background-color')).toBe('$white-2');
            expect(declared(used, 'border')).toBe('1px solid $gray-2');
            expect(declared(used, 'border-radius')).toBe('8px');
            expect(declared(used, 'display')).toBe('grid');
            expect(declared(used, 'gap')).toBe('10px');
            expect(declared(used, 'padding')).toBe('14px 16px');
        });

        it('titles it in 15px, over the month it predicts from in the muted gray, neither with the margins a heading and a line have', () => {
            const title = rule('.model-page .model-month-used-title');

            expect(declared(title, 'color')).toBe('$gray-9');
            expect(declared(title, 'font-size')).toBe('15px');
            expect(declared(title, 'font-weight')).toBe('600');
            expect(declared(title, 'margin')).toBe('0');
            expect(declared(rule('.model-month-used-sub'), 'color')).toBe('$gray-6');
            expect(declared(rule('.model-month-used-sub'), 'margin')).toBe('0');
        });

        it('draws each month a box 46px wide and 42px tall, its name over its year in 11px, wherever the rule falls past a day\'s', () => {
            const cell = rule('.model-day.model-month-cell');

            expect(declared(cell, 'width')).toBe('46px');
            expect(declared(cell, 'height')).toBe('42px');
            expect(declared(cell, 'display')).toBe('inline-grid');
            expect(declared(cell, 'justify-items')).toBe('center');
            expect(declared(cell, 'align-content')).toBe('center');
            expect(declared(cell, 'line-height')).toBe('1.15');
            expect(declared(rule('.model-month-year'), 'font-size')).toBe('11px');
            expect(declared(rule('.model-month-year'), 'font-weight')).toBe('400');
        });

        it('leaves each month the look of its kind of day, so the strip and its key read as a night\'s do', () => {
            const cell = rule('.model-day.model-month-cell');

            ['background-color', 'border', 'color'].forEach((property) => {
                expect(declared(cell, property)).toBeNull();
            });
        });

        it('sets a phone\'s panel 12px in, as the card is', () => {
            expect(declared(onPhone('.model-month-used'), 'padding')).toBe('12px');
        });

        it('lays a phone\'s 13 months out six to a row, each as wide as its column and no wider than a wide screen\'s, so each row holds a kind or two whole', () => {
            const strip = onPhone('.model-month-used .model-day-strip');

            expect(declared(strip, 'display')).toBe('grid');
            expect(declared(strip, 'grid-template-columns')).toBe(`repeat(6, minmax(0, ${declared(rule('.model-day.model-month-cell'), 'width')}))`);
            expect(declared(onPhone('.model-day.model-month-cell'), 'width')).toBe('auto');
            expect(rulesOf('.model-month-used .model-day-strip')).toEqual([strip]);
        });
    });

    describe('the track record by month', () => {
        it('says the month picked\'s numbers under the chart in a box of their own, on the night panel\'s tint', () => {
            const readout = ruleOf('.model-month-readout', 'padding');

            expect(declared(readout, 'background-color')).toBe('$white-2');
            expect(declared(readout, 'border')).toBe('1px solid $gray-2');
            expect(declared(readout, 'border-radius')).toBe('6px');
            expect(declared(readout, 'color')).toBe('$gray-7');
            expect(declared(readout, 'font-size')).toBe('14px');
            expect(declared(readout, 'margin')).toBe('0');
            expect(declared(readout, 'padding')).toBe('8px 12px');
        });

        it('lays the months\' buttons out as the attempts\' nights are, each a little rounder', () => {
            expect(declared(rule('.model-months .model-month'), 'border-radius')).toBe('6px');
            expect(rulesOf('.model-months')).toEqual([]);
        });
    });

    it('draws every color in the theme\'s own names, or the charts\' better blue, so a dark page draws them too', () => {
        const ours = /\.model-month|\.model-res\b(?!ult)/;
        const colors = RULES
            .filter((each) => each.selectors.some((selector) => ours.test(selector)))
            .flatMap((each) => ['color', 'background-color', 'border', 'border-color', 'border-bottom', 'border-bottom-color', 'outline']
                .map((property) => declared(each, property))
                .filter(Boolean));
        const wholes = [whole('.model-month-table'), whole('.model-month-pick')]
            .flatMap((each) => each.body.match(/(color|border[a-z-]*|outline): [^;]+;/g));

        expect(colors.length).toBeGreaterThan(10);
        colors.concat(wholes).forEach((value) => {
            expect(value).not.toMatch(/#[0-9a-f]{3,6}\b|\brgba?\(/i);
        });
    });
});

describe('a home-values model\'s ZIP page (#350)', () => {
    //
    // the rule for `selector`, its selectors joined, inside a block for a screen
    // at most `width` wide -- '@media (max-width: 767.98px)' is a phone's -- or
    // null where no such block holds one
    //
    function narrowRule(selector, width = '767.98px') {
        const head = `@media (max-width: ${width}) {`;

        for (let start = source.indexOf(head); start >= 0; start = source.indexOf(head, start + 1)) {
            const open = start + head.length;
            let close = open;

            for (let depth = 1; depth && close < source.length; close += 1) {
                if (source[close] === '{') {
                    depth += 1;
                } else if (source[close] === '}') {
                    depth -= 1;
                }
            }

            const rule = (source.slice(open, close - 1).match(/[^{};]*\{[^{}]*\}/g) || [])
                .find((each) => each.split('{')[0].split(',').map((one) => one.trim()).join() === selector);

            if (rule) {
                return { selectors: [selector], body: rule.slice(rule.indexOf('{') + 1, -1) };
            }
        }

        return null;
    }

    const phoneRule = (selector) => narrowRule(selector);

    //
    // every color the page draws, as the rule and the property it is drawn by
    //
    const COLORS = [
        ['.model-zips-page .model-heading h4', 'color'],
        ['.model-zips-page .model-lede', 'color'],
        ['.model-zips-card .model-card-head h5', 'color'],
        ['.model-zips-box input', 'background-color'],
        ['.model-zips-box input', 'border'],
        ['.model-zips-box input', 'color'],
        ['.model-zips-box input:focus-visible', 'outline'],
        ['.model-zips-missing', 'color'],
        ['.model-zips-facts dt', 'color'],
        ['.model-zips-facts dd', 'color'],
        ['.model-zips-change-head', 'color'],
        ['.model-zips-guess', 'background-color'],
        ['.model-zips-guess', 'border'],
        ['.model-zips-guess-model', 'background-color'],
        ['.model-zips-guess-model', 'border-color'],
        ['.model-zips-guess-name', 'color'],
        ['.model-zips-guess-model .model-zips-guess-name', 'color'],
        ['.model-zips-guess-value', 'color'],
        ['.model-zips-guess-detail,.model-zips-guess-note', 'color'],
        ['.model-zips-foot', 'border-top'],
        ['.model-zips-foot', 'color'],
        ['.model-zips-credit', 'color'],
    ];

    it('stands its parts in one column, 22px apart, none with a margin of its own, as a model\'s page does (#300)', () => {
        const page = ruleOf('.model-zips-page,.model-zips-pending', 'gap');
        const parts = RULES.find((each) => each.selectors.includes('.model-zips-page > .model-card'));

        expect(declared(page, 'display')).toBe('flex');
        expect(declared(page, 'flex-direction')).toBe('column');
        expect(declared(page, 'gap')).toBe('22px');
        expect(parts.selectors).toEqual(expect.arrayContaining([
            '.model-zips-page > .model-intro',
            '.model-zips-page > .model-controls',
            '.model-zips-page > .model-card',
            '.model-zips-pending > .model-controls',
            '.model-zips-pending > .model-card',
        ]));
        expect(declared(parts, 'margin')).toBe('0');
        expect(declared(ruleOf('.model-zips-page .model-zips-summary', 'margin'), 'margin')).toBe('0');
        expect(declared(ruleOf('.model-zips-page .model-zips-card', 'margin'), 'margin')).toBe('0');
    });

    it('leads with the way back at 14px, ununderlined, then its title at 28px over a 15px line', () => {
        const back = ruleOf('.model-zips-page > .model-back', 'font-size');
        const title = ruleOf('.model-zips-page .model-heading h4', 'font-size');
        const lede = ruleOf('.model-zips-page .model-lede', 'font-size');

        expect(declared(back, 'font-size')).toBe('14px');
        expect(declared(back, 'text-decoration')).toBe('none');
        expect(declared(back, 'align-self')).toBe('flex-start');
        expect(declared(ruleOf('.model-zips-page .model-intro', 'gap'), 'gap')).toBe('8px');
        expect(declared(title, 'font-size')).toBe('28px');
        expect(declared(title, 'font-weight')).toBe('600');
        expect(declared(title, 'color')).toBe('$gray-9');
        expect(declared(lede, 'font-size')).toBe('15px');
        expect(declared(lede, 'color')).toBe('$gray-7');
    });

    it('sets the When card beside the ZIP code\'s, a third and two thirds, 12px apart, and one over the other under 1000px', () => {
        const [wide] = rulesOf('.model-zips-page .model-zips-summary');

        expect(declared(wide, 'grid-template-columns')).toBe('minmax(0, 1fr) minmax(0, 2fr)');
        expect(declared(wide, 'gap')).toBe('12px');
        expect(declared(narrowRule('.model-zips-page .model-zips-summary', '999.98px'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
    });

    it('sets the When card\'s three lines 10px apart, each named at 11px in a column 52px wide, 12px from its month or day at 16px, over a 13px line', () => {
        const rows = ruleOf('.model-zips-page .model-picks-when-rows', 'gap');
        const row = ruleOf('.model-zips-page .model-picks-when-row', 'grid-template-columns');

        expect(declared(rows, 'gap')).toBe('10px');
        expect(declared(rows, 'margin-top')).toBe('6px');
        expect(declared(row, 'grid-template-columns')).toBe('52px minmax(0, 1fr)');
        expect(declared(row, 'column-gap')).toBe('12px');
        expect(declared(ruleOf('.model-zips-page .model-picks-when-name', 'font-size'), 'font-size')).toBe('11px');
        expect(declared(ruleOf('.model-zips-page .model-picks-when-day', 'font-size'), 'font-size')).toBe('16px');
        expect(declared(ruleOf('.model-zips-page .model-picks-when-time', 'font-size'), 'font-size')).toBe('13px');
    });

    it('widens the When card\'s names on this page alone, leaving the option picks page\'s card as it is', () => {
        const wide = RULES.filter((each) => each.selectors.some((selector) => selector.endsWith('.model-picks-when-row'))
            && declared(each, 'grid-template-columns') === '52px minmax(0, 1fr)');

        expect(wide.map((each) => each.selectors)).toEqual([['.model-zips-page .model-picks-when-row']]);
    });

    it('frames the ZIP code\'s card 16px inside, its parts 12px apart at its top, under a 17px title', () => {
        const card = ruleOf('.model-zips-page .model-zips-card', 'padding');
        const title = ruleOf('.model-zips-card .model-card-head h5', 'font-size');

        expect(declared(card, 'padding')).toBe('16px 16px 14px');
        expect(declared(card, 'gap')).toBe('12px');
        expect(declared(card, 'align-content')).toBe('start');
        expect(declared(title, 'font-size')).toBe('17px');
        expect(declared(title, 'font-weight')).toBe('600');
        expect(declared(title, 'color')).toBe('$gray-9');
    });

    it('takes the ZIP code in a round box 36px tall, named in small capitals as the hold picker is, with Clear beside it', () => {
        const box = ruleOf('.model-zips-box', 'display');
        const input = ruleOf('.model-zips-box input', 'height');
        const name = ruleOf('.model-zips-box > .model-control-label', 'font-size');

        expect(declared(box, 'display')).toBe('flex');
        expect(declared(box, 'align-items')).toBe('center');
        expect(declared(box, 'gap')).toBe('8px');
        expect(declared(box, 'min-height')).toBe('36px');
        expect(declared(name, 'font-size')).toBe('12px');
        expect(declared(name, 'font-weight')).toBe('normal');
        expect(declared(name, 'letter-spacing')).toBe('0.04em');
        expect(declared(input, 'height')).toBe('36px');
        expect(declared(input, 'width')).toBe('136px');
        expect(declared(input, 'border')).toBe('1px solid $gray-3');
        expect(declared(input, 'border-radius')).toBe('999px');
        expect(declared(input, 'font-variant-numeric')).toBe('tabular-nums');
        expect(declared(ruleOf('.model-zips-box input:focus-visible', 'outline'), 'outline')).toBe('2px solid $focus');
        expect(declared(ruleOf('.model-zips-box .model-clear', 'height'), 'height')).toBe('30px');
    });

    it('says in the card\'s gray when no ZIP code is found', () => {
        const missing = ruleOf('.model-zips-missing', 'color');

        expect(declared(missing, 'color')).toBe('$gray-7');
        expect(declared(missing, 'margin')).toBe('0');
    });

    it('sets a ZIP code\'s five facts in a row, the home value widest, each a small gray name over its value in the figures\' ink', () => {
        const facts = ruleOf('.model-zips-facts', 'grid-template-columns');
        const name = ruleOf('.model-zips-facts dt', 'color');
        const value = ruleOf('.model-zips-facts dd', 'color');

        expect(declared(facts, 'display')).toBe('grid');
        expect(declared(facts, 'grid-template-columns')).toBe('repeat(4, minmax(0, 1fr)) minmax(0, 1.4fr)');
        expect(declared(facts, 'gap')).toBe('10px 16px');
        expect(declared(facts, 'margin')).toBe('0');
        expect(declared(name, 'color')).toBe('$gray-6');
        expect(declared(name, 'font-size')).toBe('12px');
        expect(declared(name, 'font-weight')).toBe('normal');
        expect(declared(value, 'color')).toBe('$gray-9');
        expect(declared(value, 'font-weight')).toBe('600');
        expect(declared(value, 'margin')).toBe('0');
        expect(declared(value, 'overflow-wrap')).toBe('anywhere');
        expect(declared(ruleOf('.model-zips-change-head', 'font-weight'), 'font-weight')).toBe('600');
    });

    it('sets its three changes side by side, each a box with its change at 22px, the model\'s own on the card\'s white inside a darker rule', () => {
        const guess = ruleOf('.model-zips-guess', 'padding');
        const model = ruleOf('.model-zips-guess-model', 'border-color');
        const value = ruleOf('.model-zips-guess-value', 'font-size');

        expect(declared(ruleOf('.model-zips-guesses', 'grid-template-columns'), 'grid-template-columns')).toBe('repeat(3, minmax(0, 1fr))');
        expect(declared(ruleOf('.model-zips-guesses', 'gap'), 'gap')).toBe('10px');
        expect(declared(guess, 'padding')).toBe('10px 12px');
        expect(declared(guess, 'border')).toBe('1px solid $gray-2');
        expect(declared(guess, 'border-radius')).toBe('6px');
        expect(declared(guess, 'background-color')).toBe('$white-2');
        expect(declared(model, 'background-color')).toBe('$white-1');
        expect(declared(model, 'border-color')).toBe('$gray-5');
        expect(declared(value, 'font-size')).toBe('22px');
        expect(declared(value, 'font-weight')).toBe('600');
        expect(declared(value, 'font-variant-numeric')).toBe('tabular-nums');
        expect(declared(ruleOf('.model-zips-guess-name', 'color'), 'color')).toBe('$gray-6');
        expect(declared(ruleOf('.model-zips-guess-model .model-zips-guess-name', 'color'), 'color')).toBe('$gray-7');
        expect(declared(ruleOf('.model-zips-guess-detail,.model-zips-guess-note', 'font-size'), 'font-size')).toBe('13px');
    });

    it('lines the three changes up where a name runs to two lines, the boxes sharing their rows and each name sitting on its change', () => {
        const guess = ruleOf('.model-zips-guess', 'grid-template-rows');

        expect(declared(guess, 'grid-template-rows')).toBe('subgrid');
        expect(declared(guess, 'grid-row')).toBe('span 3');
        expect(declared(guess, 'gap')).toBe('2px');
        expect(declared(ruleOf('.model-zips-guess-name', 'align-self'), 'align-self')).toBe('end');
    });

    it('ends with its foot under a rule, the credit in the figures\' ink', () => {
        const foot = ruleOf('.model-zips-foot', 'border-top');
        const credit = ruleOf('.model-zips-credit', 'color');

        expect(declared(foot, 'border-top')).toBe('1px solid $gray-2');
        expect(declared(foot, 'padding-top')).toBe('14px');
        expect(declared(foot, 'display')).toBe('grid');
        expect(declared(foot, 'gap')).toBe('4px');
        expect(declared(ruleOf('.model-zips-foot p', 'margin'), 'margin')).toBe('0');
        expect(declared(credit, 'color')).toBe('$gray-9');
        expect(declared(credit, 'font-weight')).toBe('600');
    });

    it('draws every color in the theme\'s grays, which the dark theme draws in its own, and its focus ring in the site\'s blue', () => {
        const theme = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');

        COLORS.forEach(([selector, property]) => {
            const value = declared(ruleOf(selector, property), property) || '';
            const [name = value] = value.match(/\$[a-z]+(-\d)?/) || [];
            const themed = name === '$focus' || theme.includes(`'${name.slice(1)}': (${name}, $dark-${name.slice(1)})`);

            expect({ selector, property, value, themed }).toEqual({ selector, property, value: expect.stringMatching(/^[^#]*\$[a-z]/), themed: true });
        });
    });

    describe('on a phone', () => {
        it('stands its parts 18px apart, under its title at 24px', () => {
            expect(declared(phoneRule('.model-zips-page,.model-zips-pending'), 'gap')).toBe('18px');
            expect(declared(phoneRule('.model-zips-page .model-heading h4'), 'font-size')).toBe('24px');
        });

        it('runs the hold picker\'s menu across the page, where a model\'s page sets it beside the score\'s', () => {
            expect(declared(phoneRule('.model-zips-page .model-controls > .model-scores.model-holds'), 'grid-column')).toBe('1 / -1');
        });

        it('stacks its cards: the When card over the ZIP code\'s, and the three changes one over another, as the picks page\'s cards stack', () => {
            expect(declared(narrowRule('.model-zips-page .model-zips-summary', '999.98px'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(declared(phoneRule('.model-zips-guesses'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
        });

        it('sets a ZIP code\'s facts two to a row', () => {
            expect(declared(phoneRule('.model-zips-facts'), 'grid-template-columns')).toBe('repeat(2, minmax(0, 1fr))');
        });

        it('puts the ZIP code\'s box on a line of its own, running to the card\'s edge at a finger\'s height, in type a phone won\'t zoom into', () => {
            const input = phoneRule('.model-zips-box input');

            expect(declared(phoneRule('.model-zips-box'), 'width')).toBe('100%');
            expect(declared(phoneRule('.model-zips-box'), 'min-height')).toBe('44px');
            expect(declared(input, 'flex')).toBe('1 1 128px');
            expect(declared(input, 'width')).toBe('auto');
            expect(declared(input, 'min-width')).toBe('0');
            expect(declared(input, 'height')).toBe('44px');
            expect(declared(input, 'font-size')).toBe('16px');
        });
    });
});

describe('a home-values model\'s ZIP page: its two lists and By state (#350)', () => {
    const PHONE = '@media (max-width: 767.98px)';
    const theme = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_theme.scss'), 'utf8');
    const stream = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_stream.scss'), 'utf8');
    const page = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/zips-page.jsx'), 'utf8');

    //
    // the rules `text` holds that hold none of their own, as RULES holds the
    // stylesheet's
    //
    const rulesIn = (text) => (text.match(/[^{};]*\{[^{}]*\}/g) || []).map((rule) => ({
        selectors: rule.split('{')[0].split(',').map((selector) => selector.trim()),
        body: rule.slice(rule.indexOf('{') + 1, -1),
    }));

    //
    // a rule that holds rules of its own, as whole() reads one: what it declares
    // itself, without them, and the one of them written as `selector`
    //
    const own = (rule) => ({ selectors: rule.selectors, body: rule.body.replace(/[^{};]*\{[^{}]*\}/g, '') });
    const held = (rule, selector) => rulesIn(rule.body).find((each) => each.selectors.join() === selector);

    //
    // the brace in `text` that closes the one at `open`
    //
    const closing = (text, open) => {
        let depth = 0;
        let at = open;

        for (; at < text.length; at += 1) {
            depth += { '{': 1, '}': -1 }[text[at]] || 0;

            if (!depth) {
                break;
            }
        }

        return at;
    };

    //
    // each of a phone's blocks, '@media (max-width: 767.98px)': where it starts,
    // the brace it opens with, and the one it closes with
    //
    const BLOCKS = [];

    for (let at = source.indexOf(`${PHONE} {`); at >= 0; at = source.indexOf(`${PHONE} {`, at + 1)) {
        const open = source.indexOf('{', at);

        BLOCKS.push({ at: at, open: open, end: closing(source, open) });
    }

    //
    // a wide screen's rules, the stylesheet's outside a phone's blocks, and a
    // phone's, inside them, wherever the two are written: the rule for
    // `selector` of each, and a wide screen's read whole, as whole() reads one
    //
    const WIDE = BLOCKS.reduceRight((text, block) => text.slice(0, block.at) + text.slice(block.end + 1), source);
    const PHONE_RULES = BLOCKS.flatMap((block) => rulesIn(source.slice(block.open + 1, block.end)));
    const wide = (selector) => rulesIn(WIDE).find((each) => each.selectors.join() === selector);
    const phone = (selector) => PHONE_RULES.find((each) => each.selectors.join() === selector);
    const wideWhole = (selector) => {
        const open = WIDE.indexOf('{', WIDE.indexOf(`${selector} {`));

        return { selectors: [selector], body: WIDE.slice(open + 1, closing(WIDE, open)) };
    };

    describe('the two lists', () => {
        it('stand side by side, 12px apart, as many across as fit at 420px or more', () => {
            const tops = wide('.model-zips-tops');

            expect(declared(tops, 'display')).toBe('grid');
            expect(declared(tops, 'gap')).toBe('12px');
            expect(declared(tops, 'grid-template-columns')).toBe('repeat(auto-fit, minmax(min(100%, 420px), 1fr))');
        });

        it('make each list, and By state, a card 16px inside and 14px under its last part, its parts 12px apart at its top, with no margin of its own', () => {
            const cards = ruleOf('.model-zips-top,.model-zips-states', 'padding');

            expect(declared(cards, 'padding')).toBe('16px 16px 14px');
            expect(declared(cards, 'gap')).toBe('12px');
            expect(declared(cards, 'align-content')).toBe('start');
            expect(declared(cards, 'margin')).toBe('0');
        });

        it('title each card at 17px in the figures\' ink, 4px over the line under it', () => {
            const head = whole('.model-zips-states > .model-card-head');
            const title = held(head, 'h5');

            expect(source).toMatch(/\.model-zips-top > \.model-card-head,\s*\.model-zips-states > \.model-card-head \{/);
            expect(declared(own(head), 'gap')).toBe('4px');
            expect(declared(title, 'font-size')).toBe('17px');
            expect(declared(title, 'font-weight')).toBe('600');
            expect(declared(title, 'line-height')).toBe('1.35');
            expect(declared(title, 'color')).toBe('$gray-9');
        });
    });

    describe('a list\'s table', () => {
        const table = wideWhole('.model-zips-table');

        it('runs across its card in 13.5px figures that line up, and scrolls sideways where the card is narrower than 400px', () => {
            expect(declared(own(table), 'width')).toBe('100%');
            expect(declared(own(table), 'min-width')).toBe('400px');
            expect(declared(own(table), 'font-size')).toBe('13.5px');
            expect(declared(own(table), 'font-variant-numeric')).toBe('tabular-nums');
            expect(declared(own(table), 'border-collapse')).toBe('collapse');
            expect(page).toMatch(/<div className='model-picks-scroll'>\s*<table className='model-zips-table'/);
        });

        it('gives the rank 32px, the ZIP code 80px and the change 152px, the same in both lists, and the place the rest', () => {
            expect(declared(own(table), 'table-layout')).toBe('fixed');
            expect(declared(held(table, '.model-pick-rank'), 'width')).toBe('32px');
            expect(declared(held(table, '.model-zips-zip'), 'width')).toBe('80px');
            expect(declared(held(table, '.model-zips-change'), 'width')).toBe('152px');
            expect(declared(held(table, '.model-zips-place'), 'width')).toBeNull();
        });

        it('rules each row off in the lightest gray, and the headings off in a darker one, 7px over and under each cell and 10px either side', () => {
            const cells = held(table, 'th,td');

            expect(declared(cells, 'padding')).toBe('7px 10px');
            expect(declared(cells, 'border-bottom')).toBe('1px solid $gray-1');
            expect(declared(held(table, 'th'), 'border-bottom-color')).toBe('$gray-3');
        });

        it('heads each column in 13px of the page\'s dark gray, on the line its other headings stand on', () => {
            const heading = held(table, 'th');

            expect(declared(heading, 'font-size')).toBe('13px');
            expect(declared(heading, 'font-weight')).toBe('600');
            expect(declared(heading, 'color')).toBe('$gray-7');
            expect(declared(held(table, 'th,td'), 'vertical-align')).toBe('bottom');
        });

        it('keeps each cell on one line but the place, which breaks where it has to', () => {
            expect(declared(held(table, 'td'), 'white-space')).toBe('nowrap');
            expect(declared(held(table, '.model-zips-place'), 'white-space')).toBe('normal');
            expect(declared(held(table, 'th'), 'white-space')).toBeNull();
        });

        it('reads the rank and the change from the right, the rank in the muted gray from the cell\'s left edge, so 10 stays in line with the 9 over it', () => {
            const rank = held(table, '.model-pick-rank');

            expect(declared(rank, 'text-align')).toBe('right');
            expect(declared(rank, 'color')).toBe('$gray-6');
            expect(declared(rank, 'padding-left')).toBe('0');
            expect(declared(held(table, '.model-zips-change'), 'text-align')).toBe('right');
        });

        it('sets the change in the figures\' ink, and the ZIP code too, by the picks\' stock\'s rule', () => {
            const change = held(table, 'td.model-zips-change');

            expect(declared(change, 'color')).toBe('$gray-9');
            expect(declared(change, 'font-weight')).toBe('600');
            expect(declared(held(table, 'td'), 'color')).toBeNull();
            expect(page).toMatch(/<td className='model-pick-stock model-zips-zip'>/);
        });

        it('sets the place in the page\'s dark gray', () => {
            expect(declared(held(table, '.model-zips-place'), 'color')).toBe('$gray-7');
        });
    });

    describe('By state', () => {
        it('lists the states with no bullets, 6px apart, no wider than 760px', () => {
            const [list] = rulesOf('.model-zips-state-list');

            expect(declared(list, 'display')).toBe('grid');
            expect(declared(list, 'gap')).toBe('6px');
            expect(declared(list, 'list-style')).toBe('none');
            expect(declared(list, 'margin')).toBe('0');
            expect(declared(list, 'padding')).toBe('0');
            expect(declared(list, 'max-width')).toBe('760px');
        });

        it('lays a state out on one line: 232px for its name and count, its bar across the rest, and 64px for its change', () => {
            const state = wide('.model-zips-state');

            expect(declared(state, 'display')).toBe('grid');
            expect(declared(state, 'grid-template-columns')).toBe('232px minmax(80px, 1fr) 64px');
            expect(declared(state, 'column-gap')).toBe('12px');
            expect(declared(state, 'align-items')).toBe('center');
        });

        it('names a state in the figures\' ink, with how many ZIP codes beside it in a smaller muted gray, on its baseline', () => {
            const name = ruleOf('.model-zips-state-name', 'display');
            const count = ruleOf('.model-zips-state-count', 'color');

            expect(declared(name, 'display')).toBe('flex');
            expect(declared(name, 'flex-wrap')).toBe('wrap');
            expect(declared(name, 'align-items')).toBe('baseline');
            expect(declared(name, 'column-gap')).toBe('8px');
            expect(declared(name, 'color')).toBe('$gray-9');
            expect(declared(count, 'color')).toBe('$gray-6');
            expect(declared(count, 'font-size')).toBe('12px');
        });

        it('sets the change in the figures\' ink, read from the right', () => {
            const value = ruleOf('.model-zips-state-value', 'color');

            expect(declared(value, 'color')).toBe('$gray-9');
            expect(declared(value, 'font-weight')).toBe('600');
            expect(declared(value, 'text-align')).toBe('right');
            expect(declared(value, 'font-variant-numeric')).toBe('tabular-nums');
        });

        it('draws the bar as tall as the box the page draws its marks in, so they are drawn at their own size', () => {
            const box = page.match(/className='model-zips-state-bar' viewBox='0 0 100 (\d+)'/);
            const bar = ruleOf('.model-zips-state-bar', 'height');

            expect(declared(bar, 'height')).toBe(`${box[1]}px`);
            expect(declared(bar, 'width')).toBe('100%');
            expect(declared(bar, 'display')).toBe('block');
        });

        it('draws a rise in the theme\'s green and a fall in a miss\'s red, from a zero line in the light gray', () => {
            expect(declared(ruleOf('.model-zips-state-up', 'fill'), 'fill')).toBe('$green-6');
            expect(declared(ruleOf('.model-zips-state-down', 'fill'), 'fill')).toBe('var(--stream-missed)');
            expect(declared(ruleOf('.model-zips-state-zero', 'fill'), 'fill')).toBe('$gray-5');
        });

        it('keys the two colors under the bars, a 12px swatch before each of its words, in 13px of the page\'s dark gray', () => {
            const key = ruleOf('.model-zips-key', 'display');
            const item = ruleOf('.model-zips-key-item', 'display');
            const swatch = ruleOf('.model-zips-swatch', 'width');

            expect(declared(key, 'display')).toBe('flex');
            expect(declared(key, 'flex-wrap')).toBe('wrap');
            expect(declared(key, 'gap')).toBe('4px 18px');
            expect(declared(key, 'font-size')).toBe('13px');
            expect(declared(key, 'color')).toBe('$gray-7');
            expect(declared(item, 'display')).toBe('inline-flex');
            expect(declared(item, 'align-items')).toBe('center');
            expect(declared(item, 'gap')).toBe('6px');
            expect(declared(swatch, 'width')).toBe('12px');
            expect(declared(swatch, 'height')).toBe('10px');
            expect(declared(swatch, 'border-radius')).toBe('2px');
            expect(declared(ruleOf('.model-zips-swatch-up', 'background-color'), 'background-color')).toBe('$green-6');
            expect(declared(ruleOf('.model-zips-swatch-down', 'background-color'), 'background-color')).toBe('var(--stream-missed)');
        });
    });

    describe('in either theme', () => {
        //
        // every color the lists and By state are drawn in, whichever rule says it:
        // the rules for their own classes, and those the table and the cards'
        // heads hold
        //
        const MINE = /\.model-zips-(tops?|table|states?|key|swatch)\b/;
        const nests = [wideWhole('.model-zips-table'), whole('.model-zips-states > .model-card-head')];
        const mine = RULES.filter((rule) => rule.selectors.some((selector) => MINE.test(selector)))
            .concat(nests.flatMap((nest) => [own(nest)].concat(rulesIn(nest.body))));
        const colors = mine.flatMap((rule) => Array.from(rule.body.matchAll(/(?:^|[;\s])(?:color|fill|background-color|border-bottom-color|border-bottom)\s*:\s*([^;]+);/g))
            .map((found) => found[1].trim().split(/\s+/).pop()));

        it('draws in the theme\'s grays and green, which a dark page swaps for its own', () => {
            const names = Array.from(new Set(colors.filter((color) => color.startsWith('$'))));

            expect(names.sort()).toEqual(['$gray-1', '$gray-3', '$gray-5', '$gray-6', '$gray-7', '$gray-9', '$green-6']);
            names.forEach((name) => {
                expect(theme).toContain(`${name}: var(--${name.slice(1)});`);
                expect(theme).toContain(`'${name.slice(1)}': (${name}, $dark-${name.slice(1)}),`);
            });
        });

        it('draws a fall in a miss\'s red, which a dark page lightens', () => {
            expect(colors).toContain('var(--stream-missed)');
            expect(stream).toMatch(/:root \{[^}]*--stream-missed: #[0-9a-f]{6};/);
            expect(stream).toMatch(/:root\[data-theme='dark'\] \{[^}]*--stream-missed: #[0-9a-f]{6};/);
        });

        it('holds no color of its own that a dark page would leave as it is', () => {
            expect(mine.length).toBeGreaterThan(30);
            mine.forEach((rule) => {
                expect(rule.body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
            });
            nests.forEach((nest) => {
                expect(nest.body).not.toMatch(/@include dark/);
            });
            colors.forEach((color) => {
                expect(color).toMatch(/^(\$(gray-\d|green-6)|var\(--stream-missed\))$/);
            });
        });
    });

    describe('on a phone', () => {
        it('stacks the two lists, one over the other, as the picks page\'s cards stack', () => {
            expect(rulesOf('.model-zips-tops')).toHaveLength(2);
            expect(declared(phone('.model-zips-tops'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(declared(wide('.model-zips-tops'), 'grid-template-columns')).not.toBe('minmax(0, 1fr)');
        });

        it('keeps each list a table, its headings and all, its columns narrower and 6px either side of each cell, so it fits a phone\'s card', () => {
            expect(declared(phone('.model-zips-table'), 'min-width')).toBe('272px');
            expect(declared(phone('.model-zips-table th,.model-zips-table td'), 'padding')).toBe('7px 6px');
            expect(declared(phone('.model-zips-table .model-pick-rank'), 'width')).toBe('28px');
            expect(declared(phone('.model-zips-table .model-zips-zip'), 'width')).toBe('60px');
            expect(declared(phone('.model-zips-table .model-zips-change'), 'width')).toBe('84px');
            PHONE_RULES.filter((rule) => rule.selectors.some((selector) => selector.includes('.model-zips-table'))).forEach((rule) => {
                expect(declared(rule, 'display')).toBeNull();
            });
        });

        it('gives a state\'s name 128px, its count under it where the two don\'t fit, and its change 56px', () => {
            expect(declared(phone('.model-zips-state'), 'grid-template-columns')).toBe('128px minmax(40px, 1fr) 56px');
            expect(rulesOf('.model-zips-state')).toHaveLength(2);
        });
    });
});

describe('a model\'s category: its badge after its type\'s, and its dot in the filters (#370)', () => {
    const CATEGORIES = ['finance', 'weather'];

    //
    // a color the partial names, '$weather-ink', as the hex it is set to, or
    // null where it sets none
    //
    const hex = (name) => {
        const found = name ? source.match(new RegExp(`\\${name}: (#[0-9a-f]{6});`)) : null;

        return found ? found[1] : null;
    };

    //
    // what a rule read whole declares at night: its '@include dark' block's own
    //
    const atNight = (rule) => {
        const found = rule.body.match(/@include dark \{([^{}]*)\}/);

        return { selectors: rule.selectors, body: found ? found[1] : '' };
    };

    //
    // the WCAG relative luminance of '#rrggbb', and the ratio of two
    //
    const luminance = (color) => {
        const [r, g, b] = [1, 3, 5].map((at) => {
            const c = parseInt(color.slice(at, at + 2), 16) / 255;

            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

        return (light + 0.05) / (dark + 0.05);
    };

    //
    // a color's hue, 0 to 360 degrees, as HSL has it, and how far apart two are
    // around the wheel
    //
    const hue = (color) => {
        const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);
        const high = Math.max(r, g, b);
        const span = high - Math.min(r, g, b);
        let turn = 0;

        if (span && high === r) {
            turn = ((g - b) / span) % 6;
        } else if (span && high === g) {
            turn = ((b - r) / span) + 2;
        } else if (span) {
            turn = ((r - g) / span) + 4;
        }

        return ((turn * 60) + 360) % 360;
    };
    const apart = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

    //
    // a category's badge by day and at night: its ink, its wash and its rule, as
    // the hexes the partial's names for them are set to
    //
    const badge = (id) => {
        const pill = whole(`.model-pill-${id}`);
        const colors = (rule) => ({
            ink: hex(declared(rule, 'color')),
            fill: hex(declared(rule, 'background-color')),
            edge: hex(declared(rule, 'border-color')),
        });

        return { light: colors(pill), dark: colors(atNight(pill)) };
    };

    describe('the badge', () => {
        it('keeps the pill\'s shape, with no dot, its name a step heavier', () => {
            const [category] = rulesOf('.model-pill-category');

            expect(rulesOf('.model-pill-category')).toHaveLength(1);
            expect(declared(category, 'font-weight')).toBe('600');
            ['border', 'border-radius', 'padding', 'font-size', 'display'].forEach((property) => {
                expect(declared(category, property)).toBeNull();
            });
        });

        it('tints Finance in the issue\'s plum and Weather in its deep cyan by day, an ink on a light wash inside a rule', () => {
            expect(badge('finance').light).toEqual({ ink: '#7d2a5f', fill: '#fbf0f6', edge: '#e7c3d9' });
            expect(badge('weather').light).toEqual({ ink: '#0d6680', fill: '#ebf6fa', edge: '#b5dbe8' });
        });

        it('gives each a pair of its own at night: a deep wash of the same hue under a light ink of it', () => {
            CATEGORIES.forEach((id) => {
                const { light, dark } = badge(id);
                const colors = Object.values(light).concat(Object.values(dark));

                expect(Object.values(dark).every(Boolean)).toBe(true);
                expect(Object.values(dark)).not.toEqual(Object.values(light));
                expect(luminance(light.fill)).toBeGreaterThan(luminance(light.ink));
                expect(luminance(dark.fill)).toBeLessThan(luminance(dark.ink));
                colors.forEach((color) => {
                    expect({ id, color, apart: apart(hue(color), hue(light.ink)) < 8 }).toEqual({ id, color, apart: true });
                });
            });
        });

        it('reads its name at 4.5:1 or more on its wash, in either theme', () => {
            CATEGORIES.forEach((id) => {
                ['light', 'dark'].forEach((theme) => {
                    const { ink, fill } = badge(id)[theme];

                    expect({ id, theme, reads: contrast(ink, fill) >= 4.5 }).toEqual({ id, theme, reads: true });
                });
            });
        });

        it('sets its wash as far off the dark page as the wash an error sits on, \'$dark-red-3\'', () => {
            const variables = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_variables.scss'), 'utf8');
            const page = themeColors('dark')['white-1'];
            const error = variables.match(/\$dark-red-3: (#[0-9a-f]{6});/)[1];

            CATEGORIES.forEach((id) => {
                expect(contrast(badge(id).dark.fill, page)).toBeCloseTo(contrast(error, page), 1);
            });
        });

        it('draws in none of the colors the charts draw better, worse, live, the baseline, a guess carried forward or NOAA\'s outlook in', () => {
            const taken = ['light', 'dark'].flatMap((theme) => {
                const colors = chartColors(theme);

                return [colors.better, colors.worse, colors.live, colors.baseline, colors.carried, colors.noaa]
                    .filter(Boolean)
                    .map((color) => color.toLowerCase());
            });

            expect(taken.length).toBeGreaterThanOrEqual(10);
            CATEGORIES.forEach((id) => {
                const { light, dark } = badge(id);

                Object.values(light).concat(Object.values(dark)).forEach((color) => {
                    expect(taken).not.toContain(color);
                });
            });
        });
    });

    describe('the dot in the filters', () => {
        it('is 0.5rem round, kept at its size beside the row\'s words', () => {
            const dot = ruleOf('.model-filter-dot', 'width');

            expect(declared(dot, 'width')).toBe('0.5rem');
            expect(declared(dot, 'height')).toBe('0.5rem');
            expect(declared(dot, 'border-radius')).toBe('50%');
            expect(declared(dot, 'flex')).toBe('none');
            expect(declared(dot, 'margin')).toBeNull();
        });

        it('is filled with its badge\'s ink, by day and at night', () => {
            CATEGORIES.forEach((id) => {
                const dot = whole(`.model-filter-dot-${id}`);
                const pill = whole(`.model-pill-${id}`);

                expect(declared(dot, 'background-color')).toBe(declared(pill, 'color'));
                expect(declared(atNight(dot), 'background-color')).toBe(declared(atNight(pill), 'color'));
                expect(hex(declared(atNight(dot), 'background-color'))).toBe(badge(id).dark.ink);
            });
        });

        it('sits between the box and the name, as the mock draws it, the row\'s 0.6rem gap setting it off from both', () => {
            const list = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model.jsx'), 'utf8');
            const row = list.slice(list.indexOf('className=\'model-filter-box\''));

            expect(row.indexOf('model-filter-dot')).toBeGreaterThan(0);
            expect(row.indexOf('model-filter-dot')).toBeLessThan(row.indexOf('className=\'model-filter-name\''));
            expect(declared(whole('.model-filter'), 'gap')).toBe('0.6rem');
        });
    });
});

describe('a weather model\'s row on /model and its own page (#370)', () => {
    const states = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/states-table.jsx'), 'utf8');

    //
    // a color the partial names, '$weather-fill', as the hex it is set to
    //
    const hex = (name) => {
        const found = name ? source.match(new RegExp(`\\${name}: (#[0-9a-f]{6});`)) : null;

        return found ? found[1] : null;
    };

    //
    // what a rule read whole declares at night: its '@include dark' block's own
    //
    const atNight = (rule) => {
        const found = rule.body.match(/@include dark \{([^{}]*)\}/);

        return { selectors: rule.selectors, body: found ? found[1] : '' };
    };

    //
    // the WCAG relative luminance of '#rgb' or '#rrggbb', and the ratio of two
    //
    const luminance = (color) => {
        const digits = color.slice(1);
        const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
        const [r, g, b] = [0, 2, 4].map((at) => {
            const c = parseInt(full.slice(at, at + 2), 16) / 255;

            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

        return (light + 0.05) / (dark + 0.05);
    };

    describe('its row', () => {
        const row = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/model-row.jsx'), 'utf8');

        it('wears no rule of its own, now it draws no line of guesses: none is left in the partial, nor its class in the row', () => {
            expect(source).not.toMatch(/\.model-gap-guesses\b/);
            expect(row).not.toMatch(/model-gap-guesses/);
        });

        it('draws its lines in a gap line\'s 13px gray, NOAA\'s over the baseline\'s held together as a home-values model\'s guesses\' lines are', () => {
            expect(declared(ruleOf('.model-gap', 'font-size'), 'font-size')).toBe('13px');
            expect(declared(ruleOf('.model-gap', 'color'), 'color')).toBe('$gray-6');
            expect(rulesOf('.model-guesses').length).toBeGreaterThan(0);
            expect(row).toMatch(/<span className='model-guesses'>/);
        });
    });

    describe('its track record', () => {
        const chart = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/track-chart.jsx'), 'utf8');

        it('wears the month chart\'s rules and no others: no rule for its card, its weeks\' names, its caption or NOAA\'s lone dots, as none is for the month chart\'s card or names', () => {
            expect(source).not.toMatch(/\.model-(week-track|week-tick|axis-caption|lone-dot|month-track|month-tick)\b/);
            ['.model-chart-frame', '.model-chart', '.model-nights', '.model-month-readout', '.model-chart-note'].forEach((selector) => {
                expect(rulesOf(selector).length).toBeGreaterThan(0);
            });
            expect(chart).toMatch(/className: 'model-week-track'/);
            expect(chart).toMatch(/<section className=\{`model-card model-track \$\{period\.className\}`\}/);
        });

        it('draws its weeks\' names, its caption and NOAA\'s lone dots in the chart\'s own colors, as the month chart draws its months\' names', () => {
            expect(chart).toMatch(/className='model-month-tick'>\s*<text [^>]*\bfill=\{/);
            expect(chart).toMatch(/className='model-week-tick'>\s*<text [^>]*\bfill=\{/);
            expect(chart).toMatch(/<text className='model-axis-caption' [^>]*\bfill=\{/);
            expect(chart).toMatch(/<circle [^>]*className='model-lone-dot'[^>]*\bfill=\{colors\.noaa\}/);
        });

        it('says its note under the readout in the 13px muted gray of a card\'s notes, the card\'s own gap over it', () => {
            const note = ruleOf('.model-chart-note', 'color');

            expect(declared(note, 'color')).toBe('$gray-6');
            expect(declared(note, 'font-size')).toBe('13px');
            expect(declared(note, 'line-height')).toBe('1.45');
            expect(declared(note, 'margin')).toBe('0');
            expect(source.indexOf('.model-chart-note {')).toBeGreaterThan(source.indexOf('.model-month-readout {'));
        });
    });

    describe('the When card over the state card', () => {
        it('stands the two one over the other, each across the page\'s column, with no margin of their own in it, where the picks page stands its two side by side', () => {
            const [wide] = rulesOf('.model-picks-summary');
            const page = ruleOf('.model-page > .model-picks-summary', 'margin');

            expect(declared(wide, 'grid-template-columns')).toBe('minmax(0, 1fr) minmax(0, 2fr)');
            expect(declared(page, 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(declared(page, 'margin')).toBe('0');
            expect(states).toMatch(/<div id=\{STATES_ID\} ref=\{box\} className='model-picks-summary'>/);
        });

        it('sets them side by side at no width, NOAA’s risk or not, so the When card never stands over an empty column', () => {
            expect(rulesOf('.model-page > .model-picks-summary')).toHaveLength(1);
            expect(source).not.toMatch(/model-states-noaa/);
            expect(states).not.toMatch(/model-states-noaa/);
        });

        it('asks whether any state has a risk for the table alone, on a page that shows NOAA’s outlook, not for the box, whatever Show leaves in it', () => {
            expect(states).toMatch(/const risks = noaa && rows\.some\(hasRisk\);/);
            expect(states.match(/rows\.some\(hasRisk\)/g)).toHaveLength(1);
            expect(source).not.toMatch(/:has\(\.model-alerts-risk\)/);
        });

        it('keeps each card\'s parts at its top, and runs what stands in the state card\'s place across the column, with no margin of its own', () => {
            const card = ruleOf('.model-page > .model-picks-summary > .model-card', 'margin');

            expect(declared(card, 'align-content')).toBe('start');
            expect(declared(card, 'margin')).toBe('0');
            expect(declared(card, 'max-width')).toBe('none');
            expect(declared(ruleOf('.model-page > .model-picks-summary > .model-status', 'margin'), 'margin')).toBe('0');
        });

        it('draws the When card as the mock does: each day under its name, in 12px gray capitals, and over a 13px gray line, the three side by side, a third each, 24px apart', () => {
            const at = (part) => {
                const found = rulesOf(`.model-page > .model-picks-summary .model-picks-when-${part}`);

                expect(found).toHaveLength(1);

                return found[0];
            };
            const [rows] = rulesOf('.model-page > .model-picks-summary .model-picks-when-rows');
            const name = at('name');
            const time = at('time');

            expect(declared(rows, 'grid-template-columns')).toBe('repeat(3, minmax(0, 1fr))');
            expect(declared(rows, 'column-gap')).toBe('24px');
            expect(declared(rows, 'row-gap')).toBe('10px');
            expect(declared(rows, 'margin-top')).toBe('6px');
            expect(declared(at('row'), 'align-content')).toBe('start');
            expect(declared(at('row'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(declared(at('row'), 'row-gap')).toBe('1px');
            expect(declared(name, 'font-size')).toBe('12px');
            expect(declared(name, 'font-weight')).toBe('normal');
            expect(declared(name, 'letter-spacing')).toBe('0.04em');
            expect(declared(at('day'), 'font-size')).toBe('14px');
            expect(declared(time, 'color')).toBe('$gray-6');
            expect(declared(time, 'font-size')).toBe('13px');
            expect(declared(time, 'grid-column')).toBe('auto');
        });

        it('stands the When card\'s three days one over the other on a phone, still 10px apart', () => {
            const found = rulesOf('.model-page > .model-picks-summary .model-picks-when-rows');

            expect(found).toHaveLength(2);
            expect(declared(found[1], 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(source).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.model-page > \.model-picks-summary \.model-picks-when-rows \{\s*grid-template-columns: minmax\(0, 1fr\);\s*\}\s*\}/);
        });
    });

    describe('the state card and its table', () => {
        //
        // the rule for one of the table's cells, the box's class before its own
        //
        const cell = (selector) => RULES.find((each) => each.selectors.join() === `.model-alerts-scroll ${selector}`);

        it('sets the pickers 12px over the table, and the line where Above usual shows no state, with no margin of their own', () => {
            expect(declared(ruleOf('.model-alerts-card > .model-controls,.model-alerts-card > .model-status', 'margin'), 'margin')).toBe('0');
            expect(declared(ruleOf('.model-page .model-card', 'gap'), 'gap')).toBe('12px');
            expect(states).toMatch(/<section className='model-card model-alerts-card'/);
        });

        it('holds the table in a box at most 34rem tall, inside a light rule, that scrolls within itself rather than the page', () => {
            const scroll = ruleOf('.model-alerts-scroll', 'max-height');

            expect(declared(scroll, 'max-height')).toBe('34rem');
            expect(declared(scroll, 'overflow')).toBe('auto');
            expect(declared(scroll, 'border')).toBe('1px solid $gray-2');
            expect(declared(scroll, 'border-radius')).toBe('6px');
            expect(states).toMatch(/<div className='model-alerts-scroll'>\s*<table className='model-zips-table'/);
        });

        it('lays the table out by its cells, as the mock\'s is, leaving the ZIP lists\' own columns fixed', () => {
            expect(declared(ruleOf('.model-alerts-scroll table', 'table-layout'), 'table-layout')).toBe('auto');
            expect(declared(whole('.model-zips-table'), 'table-layout')).toBe('fixed');
        });

        it('holds its heads at the box\'s top on the card\'s own color while its rows scroll under them', () => {
            const head = ruleOf('.model-alerts-scroll thead th', 'position');

            expect(declared(head, 'position')).toBe('sticky');
            expect(declared(head, 'top')).toBe('0');
            expect(declared(head, 'background-color')).toBe('$white-1');
            expect(declared(ruleOf('.model-card', 'background-color'), 'background-color')).toBe('$white-1');
        });

        it('gives each column the mock\'s width, NOAA\'s risk a little more than its heading needs, the name the rest, and reads the counts and how far over from the right', () => {
            expect(declared(cell('.model-alerts-state'), 'width')).toBe('44px');
            expect(declared(cell('.model-alerts-name'), 'width')).toBeNull();
            expect(declared(cell('.model-alerts-num'), 'width')).toBe('96px');
            expect(declared(cell('.model-alerts-num'), 'text-align')).toBe('right');
            expect(declared(cell('.model-alerts-num'), 'font-variant-numeric')).toBe('tabular-nums');
            expect(declared(cell('.model-alerts-vs'), 'width')).toBe('120px');
            expect(declared(cell('.model-alerts-vs'), 'text-align')).toBe('right');
            expect(declared(cell('.model-alerts-risk'), 'width')).toBe('104px');
            expect(declared(cell('.model-alerts-risk'), 'text-align')).toBeNull();
        });

        it('rules six columns or seven alike, each by its own class and none by its place in a row, so the name takes the room NOAA’s risk leaves', () => {
            const placed = /:(nth|first|last|only)-(child|of-type)|:nth-last-/;
            const mine = RULES.filter((each) => each.selectors.some((selector) => /\.model-alerts-/.test(selector)));

            expect(mine.length).toBeGreaterThanOrEqual(9);
            mine.forEach((each) => {
                each.selectors.forEach((selector) => {
                    expect(selector).not.toMatch(placed);
                });
            });
            expect(whole('.model-zips-table').body).not.toMatch(placed);
            expect(declared(cell('.model-alerts-name'), 'width')).toBeNull();
            expect(declared(ruleOf('.model-alerts-scroll table', 'table-layout'), 'table-layout')).toBe('auto');
        });

        it('draws NOAA’s risk\'s heading and cells only where a state has a risk, its six other columns either way', () => {
            expect(states).toMatch(/\{risks \? <th scope='col' className='model-alerts-risk'>NOAA’s risk<\/th> : null\}/);
            expect(states).toMatch(/\{risks \? <td className='model-alerts-risk'>\{riskWords\(row\.noaa_risk\)\}<\/td> : null\}/);
            expect(states.match(/<th scope='col' className='model-alerts-(state|name|num|vs)'>/g)).toHaveLength(6);
        });

        it('sets the state and the predicted count in the figures\' ink, a step heavier, the name and NOAA\'s risk in the page\'s dark gray, and how far over in the muted gray', () => {
            ['td.model-alerts-state', 'td.model-alerts-predicted'].forEach((selector) => {
                expect(declared(cell(selector), 'color')).toBe('$gray-9');
                expect(declared(cell(selector), 'font-weight')).toBe('600');
            });
            expect(declared(cell('.model-alerts-name'), 'color')).toBe('$gray-7');
            expect(declared(cell('.model-alerts-risk'), 'color')).toBe('$gray-7');
            expect(declared(cell('.model-alerts-vs'), 'color')).toBe('$gray-6');
        });

        it('scopes every cell\'s rule by the box, so it outranks the ZIP lists\' rules for each \'th\' and \'td\', which set its words at the left', () => {
            const mine = RULES.filter((each) => each.selectors.some((selector) => /\.model-alerts-(state|name|num|predicted|vs|risk)\b/.test(selector)));

            expect(mine.length).toBeGreaterThanOrEqual(7);
            mine.forEach((each) => {
                each.selectors.forEach((selector) => {
                    expect(selector).toMatch(/^\.model-alerts-(scroll|above) /);
                });
            });
            expect(whole('.model-zips-table').body).toMatch(/th,\s*td \{[^}]*text-align: left;/);
        });
    });

    describe('a state predicted above its usual', () => {
        const pill = whole('.model-pill-weather');
        const tint = whole('.model-alerts-above td');
        const over = whole('.model-alerts-above td.model-alerts-vs');

        it('is tinted with the Weather badge\'s wash, by day and at night', () => {
            expect(declared(tint, 'background-color')).toBe(declared(pill, 'background-color'));
            expect(hex(declared(tint, 'background-color'))).toBe('#ebf6fa');
            expect(declared(atNight(tint), 'background-color')).toBe(declared(atNight(pill), 'background-color'));
        });

        it('says how far over in the badge\'s ink, a step heavier, by day and at night, outranking the muted gray of a state under it', () => {
            expect(declared(over, 'color')).toBe(declared(pill, 'color'));
            expect(hex(declared(over, 'color'))).toBe('#0d6680');
            expect(declared(over, 'font-weight')).toBe('600');
            expect(declared(atNight(over), 'color')).toBe(declared(atNight(pill), 'color'));
            expect(source.indexOf('.model-alerts-above td.model-alerts-vs {')).toBeGreaterThan(source.indexOf('.model-alerts-scroll .model-alerts-vs {'));
        });

        it('reads every word on the tint at 4.5:1 or more, in either theme: the state, its name, its counts, how far over, and NOAA\'s risk', () => {
            const variables = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_variables.scss'), 'utf8');
            const body = {
                light: variables.match(/\$body-text: (#[0-9a-f]{6});/)[1],
                dark: variables.match(/\$dark-body-text: (#[0-9a-f]{6});/)[1],
            };
            const gray = (name, theme) => themeColors(theme)[name.slice(1)];
            const cellColor = (selector) => declared(RULES.find((each) => each.selectors.join() === `.model-alerts-scroll ${selector}`), 'color');

            ['light', 'dark'].forEach((theme) => {
                const rule = theme === 'dark' ? atNight(tint) : tint;
                const fill = hex(declared(rule, 'background-color'));
                const words = {
                    state: gray(cellColor('td.model-alerts-state'), theme),
                    name: gray(cellColor('.model-alerts-name'), theme),
                    counts: body[theme],
                    predicted: gray(cellColor('td.model-alerts-predicted'), theme),
                    over: hex(declared(theme === 'dark' ? atNight(over) : over, 'color')),
                    risk: gray(cellColor('.model-alerts-risk'), theme),
                };

                Object.entries(words).forEach(([what, color]) => {
                    expect({ theme, what, reads: contrast(color, fill) >= 4.5 }).toEqual({ theme, what, reads: true });
                });
            });
        });

        it('is keyed by a swatch of the badge\'s wash inside its rule, by day and at night, at the key\'s swatch size', () => {
            const swatch = whole('.model-zips-swatch-above');

            expect(declared(swatch, 'background-color')).toBe(declared(pill, 'background-color'));
            expect(declared(swatch, 'border')).toBe(`1px solid ${declared(pill, 'border-color')}`);
            expect(declared(atNight(swatch), 'background-color')).toBe(declared(atNight(pill), 'background-color'));
            expect(declared(atNight(swatch), 'border-color')).toBe(declared(atNight(pill), 'border-color'));
            expect(declared(swatch, 'width')).toBeNull();
            expect(states).toMatch(/className='model-zips-swatch model-zips-swatch-above'/);
        });
    });

    describe('each state\'s weeks', () => {
        const weeks = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/state-weeks.jsx'), 'utf8');
        const menu = rulesOf('.model-state-weeks-pick > .model-score-menu');

        it('wears the track record\'s rules for its card and chart, and none of its own but its menu\'s, its legend\'s on a phone and its numbers\'', () => {
            //
            // a rule for the band on a VIX moves model's track record (#398) is that
            // card's alone, and reaches nothing here
            //
            const mine = RULES.filter((each) => each.selectors.some((selector) => (
                /model-state-weeks|model-not-in/.test(selector) && !selector.startsWith('.model-vix-track ')
            )));

            expect(mine.map((each) => each.selectors.join())).toEqual([
                '.model-state-weeks-pick > .model-score-menu',
                '.model-state-weeks-pick select',
                '.model-state-weeks-pick > .model-score-menu',
                '.model-page .model-state-weeks > .model-legend',
                '.model-state-weeks-predicted',
                '.model-state-weeks-none',
            ]);
            ['.model-card-sub', '.model-legend', '.model-chart-frame', '.model-chart', '.model-month-readout'].forEach((selector) => {
                expect(whole(selector)).not.toBeNull();
                expect(weeks).toContain(`'${selector.slice(1)}'`);
            });
            expect(rulesOf('.model-nights').length).toBeGreaterThan(0);
            expect(weeks).toMatch(/<PeriodAxis\b/);
            expect(weeks).toMatch(/<section className='model-card model-state-weeks' /);
        });

        it('shows its State menu at every width, where the state table\'s Sort and Show are buttons on a computer: 240px wide there, as the mock draws it, and across the card on a phone', () => {
            const [base] = rulesOf('.model-score-menu');

            expect(declared(base, 'display')).toBe('none');
            expect(menu).toHaveLength(2);
            expect(declared(menu[0], 'display')).toBe('flex');
            expect(declared(menu[0], 'width')).toBe('240px');
            expect(declared(menu[1], 'width')).toBe('auto');
            expect(declared(menu[1], 'display')).toBeNull();
            expect(declared(ruleOf('.model-state-weeks-pick select', 'width'), 'width')).toBe('100%');
            expect(source).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.model-state-weeks-pick > \.model-score-menu \{\s*width: auto;\s*\}/);
            expect(source.indexOf('.model-state-weeks-pick select {')).toBeGreaterThan(source.indexOf('.model-score-menu select,'));
            expect(weeks).toMatch(/<div className='model-scores model-state-weeks-pick'>\s*<span className='model-control-label' aria-hidden='true'>State<\/span>\s*<label className='model-score-menu'>/);
        });

        it('names its menu in the 12px gray capitals the state table\'s Sort and Show are named in', () => {
            const label = whole('.model-scores').body;

            expect(label).toMatch(/> \.model-control-label \{\s*font-size: 12px;\s*font-weight: normal;\s*letter-spacing: 0\.04em;/);
            expect(declared(ruleOf('.model-control-label', 'text-transform'), 'text-transform')).toBe('uppercase');
            expect(declared(ruleOf('.model-control-label', 'color'), 'color')).toBe('$gray-6');
            expect(states).toMatch(/<div className='model-scores'>\s*<span className='model-control-label' aria-hidden='true'>\{name\}<\/span>/);
        });

        it('leaves its legend out on a phone, as the track record\'s, the list too, as it has no note to keep', () => {
            const legend = rulesOf('.model-page .model-state-weeks > .model-legend');

            expect(legend).toHaveLength(1);
            expect(declared(legend[0], 'display')).toBe('none');
            expect(source).toMatch(/@media \(max-width: 767\.98px\) \{[^@]*\.model-page \.model-state-weeks > \.model-legend \{\s*display: none;\s*\}\s*\}/);
            expect(declared(ruleOf('.model-page .model-legend > li:not(.model-legend-note)', 'display'), 'display')).toBe('none');
            expect(weeks).not.toMatch(/model-legend-note/);
        });

        it('sets the count predicted in its numbers in the figures\' ink, a step heavier, as the state table does, and what a week has none of in the muted gray, in either theme', () => {
            const predicted = ruleOf('.model-state-weeks-predicted', 'color');

            expect(declared(predicted, 'color')).toBe(declared(RULES.find((each) => each.selectors.join() === '.model-alerts-scroll td.model-alerts-predicted'), 'color'));
            expect(declared(predicted, 'color')).toBe('$gray-9');
            expect(declared(predicted, 'font-weight')).toBe('600');
            expect(declared(ruleOf('.model-state-weeks-none', 'color'), 'color')).toBe('$gray-6');
            expect(inBothThemes('$gray-9')).toBe(true);
            expect(inBothThemes('$gray-6')).toBe(true);
            expect(weeks).toMatch(/<span className='model-state-weeks-predicted'>/);
            expect(weeks).toMatch(/<span className='model-state-weeks-none'>/);
        });
    });

    describe('on a phone', () => {
        const anonymous = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_navigation_anonymous.scss'), 'utf8')
            .replace(/\/\/.*$/gm, '');

        //
        // the text between the braces of the first block `head` opens in `text`
        //
        const block = (text, head) => {
            const open = text.indexOf('{', text.indexOf(head));
            let depth = 0;
            let at = open;

            for (; at < text.length; at += 1) {
                depth += { '{': 1, '}': -1 }[text[at]] || 0;

                if (!depth) {
                    break;
                }
            }

            return text.slice(open + 1, at);
        };

        it('lands a link to the two cards below the pinned header, as the views that scroll themselves into sight land', () => {
            const phone = block(anonymous, '.small-viewport {');

            expect(phone).toMatch(/> \.menu-container:has\(\.phone-header\) \{\s*position: sticky;/);
            expect(phone).toMatch(/#model-states,\s*\.stream-layout,\s*\.data-listing,\s*\.cube-rows \{\s*scroll-margin-top: calc\(57px \+ 1\.5rem\);\s*\}/);
            expect(states).toMatch(/const STATES_ID = 'model-states';/);
        });
    });
});

describe('the Refiner moves models (#376)', () => {
    const calls = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/calls-table.jsx'), 'utf8');
    const parts = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/parts.jsx'), 'utf8');

    //
    // the rule for `selector`, its selectors joined, in the first block of
    // `@media (max-width: <width>)` that holds one -- a phone's, by default --
    // or null where none does
    //
    function narrowRule(selector, width = '767.98px') {
        const head = `@media (max-width: ${width}) {`;

        for (let start = source.indexOf(head); start >= 0; start = source.indexOf(head, start + 1)) {
            const open = start + head.length;
            let close = open;

            for (let depth = 1; depth && close < source.length; close += 1) {
                depth += { '{': 1, '}': -1 }[source[close]] || 0;
            }

            const rule = (source.slice(open, close - 1).match(/[^{};]*\{[^{}]*\}/g) || [])
                .find((each) => each.split('{')[0].split(',').map((one) => one.trim()).join() === selector);

            if (rule) {
                return { selectors: [selector], body: rule.slice(rule.indexOf('{') + 1, -1) };
            }
        }

        return null;
    }

    //
    // what a rule read whole declares at night: its '@include dark' block's own
    //
    const atNight = (rule) => {
        const found = rule.body.match(/@include dark \{([^{}]*)\}/);

        return { selectors: rule.selectors, body: found ? found[1] : '' };
    };

    describe('the Pick picker', () => {
        it('is a picker as the Hold picker is, each with a class of its own beside the pickers\' own', () => {
            expect(parts).toMatch(/className='model-scores model-pick-picker'/);
            expect(parts).toMatch(/className='model-scores model-holds'/);
        });

        it('takes a line of its own on a phone, under the Score menu, as a picker on its own does, and not half the line beside it, as a Hold menu does, which cuts "Up/down accuracy" short', () => {
            const halves = RULES.filter((each) => each.selectors.some((one) => one.includes('.model-pick-picker')));

            expect(declared(narrowRule('.model-scores'), 'grid-column')).toBe('1 / -1');
            expect(halves.filter((each) => declared(each, 'grid-column'))).toEqual([]);
            expect(declared(narrowRule('.model-controls:has(> .model-holds) > .model-scores'), 'grid-column')).toBe('auto');
        });
    });

    describe('a link to its calls', () => {
        it('lands the calls\' card below a phone\'s pinned bar, as a link to a weather model\'s two cards lands', () => {
            const card = ruleOf('#bootstrap-override .small-viewport .anonymous .model-page #calls', 'scroll-margin-top');

            expect(declared(card, 'scroll-margin-top')).toBe('calc(57px + 1.5rem)');
            expect(calls).toMatch(/const CALLS_ID = 'calls';/);
            expect(calls).toMatch(/<section id=\{CALLS_ID\} ref=\{card\} className='model-card model-calls-card'/);
        });
    });

    describe('its attempts by month', () => {
        const panel = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/night-panel.jsx'), 'utf8');

        it('sets its month buttons in a row, 6px apart, that wraps where the card is too narrow for them all', () => {
            const months = ruleOf('.model-refit-months', 'gap');

            expect(declared(months, 'display')).toBe('flex');
            expect(declared(months, 'flex-wrap')).toBe('wrap');
            expect(declared(months, 'gap')).toBe('6px');
            expect(panel).toMatch(/<div className='model-refit-months' role='group' aria-label='Months'>/);
        });

        it('draws each month an outline 32px tall, rounded on its own, in 13px type, filled in the pickers\' dark gray once picked, its words then in the page\'s color', () => {
            const month = whole('.model-refit-month');
            const found = month.body.match(/&\[aria-pressed='true'\] \{([^{}]*)\}/);
            const picked = { selectors: ['.model-refit-month[aria-pressed=\'true\']'], body: found ? found[1] : '' };

            expect(declared(month, 'background-color')).toBe('$white-1');
            expect(declared(month, 'border')).toBe('1px solid $gray-3');
            expect(declared(month, 'border-radius')).toBe('6px');
            expect(declared(month, 'color')).toBe('$gray-7');
            expect(declared(month, 'font-size')).toBe('13px');
            expect(declared(month, 'min-height')).toBe('32px');
            expect(declared(month, 'padding')).toBe('4px 12px');
            expect(declared(picked, 'background-color')).toBe('$gray-7');
            expect(declared(picked, 'border-color')).toBe('$gray-7');
            expect(declared(picked, 'color')).toBe('$white-1');
            expect(month.body).toMatch(/&:focus-visible \{\s*outline: 2px solid \$focus;/);
            expect(panel).toMatch(/className='model-refit-month'\s*aria-pressed=\{/);
        });

        it('counts the days an older version used, in place of the live version\'s strip, in the 13px muted gray', () => {
            const counts = ruleOf('.model-refit-counts', 'color');

            expect(declared(counts, 'color')).toBe('$gray-6');
            expect(declared(counts, 'font-size')).toBe('13px');
            expect(declared(counts, 'margin')).toBe('0');
            expect(panel).toMatch(/<p className='model-refit-counts'>/);
        });
    });

    describe('its track record\'s night picker and numbers', () => {
        const chart = fs.readFileSync(path.resolve(__dirname, '../../../import/layout/model/track-chart.jsx'), 'utf8');

        it('sets the two steps and the slider between them on one line where they fit, 12px apart, the slider taking what is left', () => {
            const picker = ruleOf('.model-track-picker', 'gap');
            const slider = ruleOf('.model-track-slider', 'flex');

            expect(declared(picker, 'display')).toBe('flex');
            expect(declared(picker, 'flex-wrap')).toBe('wrap');
            expect(declared(picker, 'align-items')).toBe('center');
            expect(declared(picker, 'gap')).toBe('8px 12px');
            expect(declared(slider, 'flex')).toBe('1 1 320px');
            expect(declared(slider, 'accent-color')).toBe('$gray-7');
            expect(chart).toMatch(/<div className='model-track-picker'>/);
            expect(chart).toMatch(/className='model-track-slider'/);
        });

        it('outlines each step as a month button is, grayed out at the end of the nights it steps through', () => {
            const step = whole('.model-track-step');
            const found = step.body.match(/&:disabled \{([^{}]*)\}/);
            const off = { selectors: ['.model-track-step:disabled'], body: found ? found[1] : '' };

            expect(declared(step, 'background-color')).toBe('$white-1');
            expect(declared(step, 'border')).toBe('1px solid $gray-3');
            expect(declared(step, 'border-radius')).toBe('6px');
            expect(declared(step, 'color')).toBe('$gray-7');
            expect(declared(step, 'min-height')).toBe('32px');
            expect(declared(step, 'padding')).toBe('4px 12px');
            expect(declared(off, 'color')).toBe('$gray-5');
            expect(declared(off, 'cursor')).toBe('not-allowed');
            expect(chart.match(/className='model-track-step' disabled=\{/g)).toHaveLength(2);
        });

        it('gives its numbers\' night, call and whether the pick went up less room than each of the three columns after them', () => {
            const heads = whole('.model-refiner-track .model-numbers-table thead th');
            const width = (child) => {
                const found = heads.body.match(new RegExp(`&:nth-child\\(${child}\\) \\{\\s*width: ([^;]+);`));

                return found ? found[1] : null;
            };

            expect(['1', '2', '3', 'n \\+ 4'].map(width)).toEqual(['18%', '10%', '12%', '20%']);
            expect(chart).toMatch(/<section className='model-card model-track model-refiner-track'/);
        });
    });

    describe('the When card beside the calls\' card', () => {
        it('sets the two side by side, a third and two thirds, 16px apart, and the When card over the calls\' from 820px down, as the mock does', () => {
            const [wide] = rulesOf('.model-calls');

            expect(declared(wide, 'display')).toBe('grid');
            expect(declared(wide, 'gap')).toBe('16px');
            expect(declared(wide, 'grid-template-columns')).toBe('minmax(0, 1fr) minmax(0, 2fr)');
            expect(declared(narrowRule('.model-calls', '820px'), 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(calls).toMatch(/<div className='model-calls'>\s*<RefinerWhen /);
        });

        it('keeps each card\'s parts at its top: the When card out of the rows a model page\'s three cards share, and the calls\' card with no margin in the box', () => {
            const when = ruleOf('.model-calls > .model-stat', 'grid-row');
            const card = ruleOf('.model-calls > .model-card', 'margin');

            expect(declared(when, 'align-content')).toBe('start');
            expect(declared(when, 'grid-row')).toBe('auto');
            expect(declared(when, 'grid-template-rows')).toBe('none');
            expect(declared(card, 'align-content')).toBe('start');
            expect(declared(card, 'margin')).toBe('0');
            expect(calls).toMatch(/<div className='model-stat model-picks-when'>/);
        });

        it('stacks each day under its name, in 12px gray capitals, and over a 13px gray line, 10px apart, not in the picks page\'s 2.75rem column beside its name, which "Made from" outruns', () => {
            const rows = ruleOf('.model-calls .model-picks-when-rows', 'gap');
            const row = ruleOf('.model-calls .model-picks-when-row', 'grid-template-columns');
            const name = ruleOf('.model-calls .model-picks-when-name', 'font-size');
            const time = ruleOf('.model-calls .model-picks-when-time', 'font-size');
            const base = (part, property) => declared(ruleOf(`.model-picks-when-${part}`, property), property);

            expect(base('row', 'grid-template-columns')).toBe('2.75rem minmax(0, 1fr)');
            expect(declared(rows, 'gap')).toBe('10px');
            expect(declared(rows, 'margin-top')).toBe('6px');
            expect(declared(row, 'grid-template-columns')).toBe('minmax(0, 1fr)');
            expect(declared(row, 'row-gap')).toBe('1px');
            expect(declared(row, 'align-content')).toBe('start');
            expect(declared(name, 'font-size')).toBe('12px');
            expect(declared(name, 'font-weight')).toBe('normal');
            expect(declared(name, 'letter-spacing')).toBe('0.04em');
            expect(base('name', 'text-transform')).toBe('uppercase');
            expect(base('name', 'color')).toBe('$gray-6');
            expect(declared(ruleOf('.model-calls .model-picks-when-day', 'font-size'), 'font-size')).toBe('14px');
            expect(base('day', 'font-weight')).toBe('600');
            expect(base('day', 'color')).toBe('$gray-9');
            expect(declared(time, 'color')).toBe('$gray-6');
            expect(declared(time, 'font-size')).toBe('13px');
            expect(declared(time, 'grid-column')).toBe('auto');
        });
    });

    describe('the calls\' card and its table', () => {
        it('holds the table in a box that scrolls sideways rather than the page', () => {
            expect(declared(ruleOf('.model-calls-scroll', 'overflow-x'), 'overflow-x')).toBe('auto');
            expect(calls).toMatch(/<div className='model-calls-scroll'>\s*<table className='model-calls-table' aria-label=\{title\}>/);
        });

        it('frames the box on a phone, as a weather model\'s state table is, and keeps each head and cell there on one line, as the hold\'s picks do, so the table scrolls sideways in it rather than squeezing a head onto four lines', () => {
            const box = narrowRule('.model-calls-scroll');
            const states = ruleOf('.model-alerts-scroll', 'border');

            expect(declared(box, 'border')).toBe('1px solid $gray-2');
            expect(declared(box, 'border-radius')).toBe('6px');
            expect([declared(states, 'border'), declared(states, 'border-radius')]).toEqual(['1px solid $gray-2', '6px']);
            expect(declared(narrowRule('.model-calls-table th,.model-calls-table td'), 'white-space')).toBe('nowrap');
            expect(whole('.model-picks-table').body).toMatch(/th,\s*td \{[^{}]*white-space: nowrap;/);
        });

        it('keeps a wide screen\'s box unframed, and lets its heads wrap, as the mock draws them', () => {
            const box = ruleOf('.model-calls-scroll', 'overflow-x');
            const cells = ruleOf('.model-calls-table th,.model-calls-table td', 'padding');

            expect(declared(box, 'border')).toBeNull();
            expect(declared(box, 'border-radius')).toBeNull();
            expect(declared(cells, 'white-space')).toBeNull();
        });

        it('sets the table across the card at the page\'s 14px, in digits of one width', () => {
            const table = ruleOf('.model-calls-table', 'width');

            expect(declared(table, 'border-collapse')).toBe('collapse');
            expect(declared(table, 'font-size')).toBe('14px');
            expect(declared(table, 'font-variant-numeric')).toBe('tabular-nums');
            expect(declared(table, 'width')).toBe('100%');
        });

        it('rules its rows off lightly and its heads, in their 13px gray, over a darker rule, with none under the last row: each cell on its row\'s middle, and each head on its foot', () => {
            const cell = ruleOf('.model-calls-table th,.model-calls-table td', 'padding');
            const head = ruleOf('.model-calls-table thead th', 'color');

            expect(declared(cell, 'border-bottom')).toBe('1px solid $gray-1');
            expect(declared(cell, 'padding')).toBe('8px 10px');
            expect(declared(cell, 'text-align')).toBe('left');
            expect(declared(cell, 'vertical-align')).toBe('middle');
            expect(declared(head, 'border-bottom-color')).toBe('$gray-3');
            expect(declared(head, 'color')).toBe('$gray-7');
            expect(declared(head, 'font-size')).toBe('13px');
            expect(declared(head, 'font-weight')).toBe('600');
            expect(declared(head, 'vertical-align')).toBe('bottom');
            expect(declared(ruleOf('.model-calls-table tbody tr:last-child > *', 'border-bottom'), 'border-bottom')).toBe('0');
        });

        it('names each pick at the head of its row, in the figures\' ink at the table\'s weight', () => {
            const pick = ruleOf('.model-calls-table tbody th', 'color');

            expect(declared(pick, 'color')).toBe('$gray-9');
            expect(declared(pick, 'font-weight')).toBe('normal');
            expect(calls).toMatch(/<th scope='row' className='model-calls-pick'>/);
        });

        it('gives each column the mock\'s share of the width, the two chances read from the right', () => {
            const width = (column) => declared(ruleOf(`.model-calls-table .model-calls-${column}`, 'width'), 'width');

            expect(['pick', 'call', 'num', 'lean'].map(width)).toEqual(['24%', '14%', '18%', '26%']);
            expect(declared(ruleOf('.model-calls-table .model-calls-num', 'width'), 'text-align')).toBe('right');
            expect(calls.match(/<th scope='col' className='model-calls-num'>/g)).toHaveLength(2);
            expect(calls.match(/<td className='model-calls-num'>/g)).toHaveLength(2);
        });

        it('calls up in the theme\'s green and down in the dark red of a worse score\'s arrow, a miss\'s red on a dark page, each a step heavier', () => {
            const up = ruleOf('.model-calls-up', 'color');
            const down = whole('.model-calls-down');

            expect(declared(up, 'color')).toBe('$green-6');
            expect(declared(up, 'font-weight')).toBe('600');
            expect(declared(down, 'color')).toBe('$red-2');
            expect(declared(down, 'font-weight')).toBe('600');
            expect(declared(atNight(down), 'color')).toBe('var(--stream-missed)');
            expect(declared(whole('.model-gap-worse .model-gap-arrow'), 'color')).toBe('$red-2');
            expect(declared(atNight(whole('.model-gap-worse .model-gap-arrow')), 'color')).toBe('var(--stream-missed)');
            expect(inBothThemes('$green-6')).toBe(true);
            expect(inBothThemes('$red-2')).toBe(true);
            expect(calls).toMatch(/up: \{ words: 'Up', className: 'model-calls-up' \}/);
            expect(calls).toMatch(/down: \{ words: 'Down', className: 'model-calls-down' \}/);
        });

        it('keys the table under it in a card\'s 13px muted gray, with no margin of its own', () => {
            const key = ruleOf('.model-calls-key', 'color');

            expect(declared(key, 'color')).toBe('$gray-6');
            expect(declared(key, 'font-size')).toBe('13px');
            expect(declared(key, 'margin')).toBe('0');
            expect(calls).toMatch(/<p className='model-calls-key'>\{CALLS_KEY\}<\/p>/);
        });

        it('says why it has no calls to show at 16px in the figures\' ink, 6px over a line in the page\'s gray, and a line that could not be read with no margin of its own', () => {
            const message = whole('.model-calls-message');

            expect(declared(message, 'display')).toBe('grid');
            expect(declared(message, 'gap')).toBe('6px');
            expect(message.body).toMatch(/p \{\s*color: \$gray-7;\s*margin: 0;\s*\}/);
            expect(message.body).toMatch(/\.model-calls-message-title \{\s*color: \$gray-9;\s*font-size: 16px;\s*font-weight: 600;\s*\}/);
            expect(declared(ruleOf('.model-calls-card > .model-status', 'margin'), 'margin')).toBe('0');
            expect(calls).toMatch(/<div className='model-calls-message'>\s*<p className='model-calls-message-title'>\{title\}<\/p>/);
            expect(calls).toMatch(/<p className='model-status model-status-empty'>The calls could not be read\./);
        });
    });
});

describe('a Chip equipment moves model\'s page with its 20-day hold (#395)', () => {
    it('sets its five days side by side on a wide screen and two by two on a phone, after every rule for four, which would win otherwise', () => {
        const days = rulesOf('.model-chip-when-more .model-picks-when-rows');

        expect(days.map((each) => declared(each, 'grid-template-columns'))).toEqual(['repeat(5, minmax(0, 1fr))', 'repeat(2, minmax(0, 1fr))']);
        expect(source).toMatch(/@media \(min-width: 768px\) \{\s*\.model-chip-when-more \.model-picks-when-rows \{/);
        expect(source).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.model-chip-when-more \.model-picks-when-rows \{/);
        expect(source.indexOf('.model-chip-when-more')).toBeGreaterThan(source.lastIndexOf('.model-chip-when .'));
    });

    it('sizes its six columns of numbers by the card they are in on a phone, 11px at the least, each night\'s date under its weekday', () => {
        const night = ruleOf('.model-chip-track-more .model-numbers-table td:first-child', 'text-wrap');

        expect(source).toMatch(/\.model-chip-track-more \.model-numbers-table \{\s*container-type: inline-size;\s*table \{\s*font-size: clamp\(11px, 3\.85cqi, 0\.9rem\);/);
        expect(declared(night, 'text-wrap')).toBe('balance');
        expect(declared(night, 'white-space')).toBe('normal');
    });

    it('sets the call options to buy under the 22px call in the page\'s 14px, each stock\'s name a step heavier, and what one is for in the 13px gray of a card\'s notes', () => {
        const valueOf = (selector, property) => declared(ruleOf(selector, property), property);

        expect(valueOf('.model-chip-call', 'font-size')).toBe('22px');
        expect(valueOf('.model-chip-options', 'font-size')).toBe('14px');
        expect(valueOf('.model-chip-options', 'color')).toBe('$gray-7');
        expect(valueOf('.model-chip-options-name', 'color')).toBe('$gray-9');
        expect(valueOf('.model-chip-options-name', 'font-weight')).toBe('600');
        expect(valueOf('.model-chip-options-note', 'color')).toBe('$gray-6');
        expect(valueOf('.model-chip-options-note', 'font-size')).toBe('13px');
    });

    it('keeps 80px beside the bars of a call option\'s gains, which run to −100.00%, and 68px beside a stock\'s', () => {
        expect(declared(ruleOf('.model-each-options .model-each-plot', 'margin-right'), 'margin-right')).toBe('80px');
        expect(declared(ruleOf('.model-each-options .model-each-losses .model-each-plot', 'margin-left'), 'margin-left')).toBe('80px');
        expect(declared(ruleOf('.model-each-plot', 'margin-right'), 'margin-right')).toBe('68px');
        expect(declared(ruleOf('.model-each-losses .model-each-plot', 'margin-left'), 'margin-left')).toBe('68px');
    });

    it('breaks the line under Call options\' title into lines of about one length, so its note\'s icon never stands alone, and no other card\'s', () => {
        const balanced = RULES.filter((each) => each.selectors.some((one) => one.endsWith('.model-card-sub')) && declared(each, 'text-wrap'));

        expect(balanced.map((each) => [each.selectors.join(), declared(each, 'text-wrap')])).toEqual([['.model-each-options .model-card-sub', 'balance']]);
    });
});

describe('the VIX moves models (#398)', () => {
    //
    // the partial's text inside a media rule for phones that holds `selector`, so a
    // case can say that a rule is a phone's
    //
    const onPhone = (selector) => source.split(/(?=@media )/).some((part) => /^@media \(max-width: (767|479)\.98px\)/.test(part) && part.includes(selector));

    it('sets their three days side by side at every width, after the rules for four, which would win otherwise', () => {
        const days = rulesOf('.model-vix-when .model-picks-when-rows');

        expect(days.map((each) => declared(each, 'grid-template-columns'))).toEqual(['repeat(3, minmax(0, 1fr))']);
        expect(source.indexOf('.model-vix-when')).toBeGreaterThan(source.lastIndexOf('.model-chip-when .'));

        // and no name is given the room of two lines, as each takes one
        expect(declared(ruleOf('.model-vix-when .model-picks-when-name', 'min-height'), 'min-height')).toBe('0');
        expect(onPhone('.model-vix-when .model-picks-when-name')).toBe(true);
    });

    it('sizes a track record\'s eight columns of numbers by the card they are in on a phone, 10px at the least, each night\'s date under its weekday', () => {
        const night = ruleOf('.model-vix-track .model-numbers-table td:first-child', 'text-wrap');
        const [, least] = source.match(/\.model-vix-track \.model-numbers-table \{\s*container-type: inline-size;\s*table \{\s*font-size: clamp\(([\d.]+)px, [\d.]+cqi, 0\.9rem\);/);

        expect(Number(least)).toBeGreaterThanOrEqual(10);
        expect(onPhone('container-type: inline-size')).toBe(true);
        expect(declared(night, 'text-wrap')).toBe('balance');
        expect(declared(night, 'white-space')).toBe('normal');
        expect(onPhone('.model-vix-track .model-numbers-table td:first-child')).toBe(true);
    });

    it('keeps a track record\'s legend on a phone, which hides the other charts\', as nothing else on the card says which line is which', () => {
        const kept = ruleOf('.model-page .model-vix-track .model-legend > li', 'display');

        expect(declared(kept, 'display')).toBe('inline-flex');
        expect(onPhone('.model-page .model-vix-track .model-legend > li')).toBe(true);
        expect(source.indexOf('.model-page .model-vix-track .model-legend > li')).toBeGreaterThan(source.indexOf('.model-page .model-chip-track .model-legend > li'));
    });

    it('prints which way each hold is called larger than the words round it, on a line of its own on a phone', () => {
        const call = whole('.model-vix-call');
        const lead = RULES.find((each) => each.selectors.join() === 'strong' && declared(each, 'font-size') === '18px' && declared(each, 'line-height') === '1.35');

        expect(call.body).toMatch(/list-style: none;/);
        expect(declared(lead, 'color')).toBe('$gray-9');
        expect(declared(lead, 'font-weight')).toBe('600');
        expect(source).toMatch(/@media \(max-width: 767\.98px\) \{\s*\.model-vix-call \{\s*ul \{\s*gap: 12px;\s*\}\s*strong \{\s*display: block;/);
    });

    it('gives their list\'s one score the room of its name on a phone, as the Chip equipment moves list\'s menus have, and no list with more', () => {
        expect(source).toMatch(/\.model-controls:has\(option\[value='call_wins'\]\),\s*\.model-controls:has\(option\[value='acc_up'\]:only-child\) \{\s*display: flex;/);
        expect(source.match(/option\[value='acc_up'\]/g)).toHaveLength(1);
    });

    it('scrolls the numbers of a test\'s 31 years at the height of the other tables\', which a test of 11 has no need of', () => {
        const [years] = rulesOf('.model-vix-past .model-numbers-table');

        expect(declared(years, 'max-height')).toBe('24rem');
        expect(source.indexOf('.model-vix-past .model-numbers-table')).toBeGreaterThan(source.indexOf('.model-past .model-numbers-table'));
    });

    it('sets the past years under a comparison off with a rule, its holds\' nights in gray after their names, and under them on a phone', () => {
        const past = whole('.model-compare-past');

        expect(declared(past, 'border-top')).toBe('1px solid $gray-2');
        expect(past.body).toMatch(/thead td \{\s*border-bottom-color: \$gray-2;\s*\}\s*thead th \{\s*border-bottom-color: \$gray-2;/);
        expect(past.body).toMatch(/span \{\s*color: \$gray-6;\s*white-space: nowrap;/);
        expect(declared(ruleOf('.model-compare-past thead th span', 'display'), 'display')).toBe('block');
        expect(onPhone('.model-compare-past thead th span')).toBe(true);
    });

    it('draws in either theme', () => {
        const colors = ['.model-vix-call', '.model-vix-none', '.model-compare-past'].flatMap((selector) => whole(selector).body.match(/\$[a-z]+-\d+/g));

        expect(new Set(colors)).toEqual(new Set(['$gray-9', '$gray-7', '$gray-2', '$gray-1', '$gray-6', '$gray-8']));
        colors.forEach((name) => expect([name, inBothThemes(name)]).toEqual([name, true]));
    });
});
