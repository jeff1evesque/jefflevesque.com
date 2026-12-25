/**
 * stylesheet.test.js: what /stream's stylesheet promises about a stream on its
 * own (#206, #208), its rows' grips, a phone's rows (#218), a phone's line of
 * controls, which keeps to one line on every phone (#222, #224) and stands 1rem
 * under the gray line (#272), the sections the rows are grouped under (#346),
 * a stream's feeds, last on a phone as on a wide screen (#352), and the bar of a
 * run that found nothing new (#382), read out of '_stream.scss'.
 *
 * jsdom lays nothing out and resolves no stylesheet, so no suite can see where
 * the figures stand. What can be held is the rule that decides it: the figures
 * over the graph on a wide screen and under it on a phone, and the dates over
 * the graph on a phone alone. How the figures look -- one ruled row, or boxes,
 * the color of each tone, the info icon after each name -- is the boxes' own,
 * since /data draws them too: see figure-boxes-stylesheet.test.js (#230).
 *
 * Note: read the way navigation/stylesheet.test.js reads '_navigation.scss':
 *       comments taken out, and a block found by its header, whole.
 */

import fs from 'fs';
import path from 'path';

//
// a partial's text, its comments taken out
//
function read(file) {
    return fs.readFileSync(path.resolve(__dirname, '../../../../scss', file), 'utf8').replace(/\/\/.*$/gm, '');
}

const source = read('_stream.scss');

//
// the text between the braces of every block opened by `header`, at any depth
//
function blocks(text, header) {
    const found = [];
    const opener = new RegExp(`(^|\\s)${header.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`, 'g');
    let match;

    while ((match = opener.exec(text)) !== null) {
        const start = match.index + match[0].length;
        let depth = 1;
        let at = start;

        while (depth > 0 && at < text.length) {
            if (text[at] === '{') depth += 1;
            if (text[at] === '}') depth -= 1;
            at += 1;
        }

        found.push(text.slice(start, at - 1));
    }

    return found;
}

//
// a block's own declarations, the blocks nested in it taken out
//
function own(text) {
    let out = text;
    let last;

    do {
        last = out;
        out = out.replace(/[^{};]*\{[^{}]*\}/g, '');
    } while (out !== last);

    return out;
}

//
// the first block a header opens -- the wide screen's, since the phone's rules
// come after it -- and the last, the phone's
//
const first = (header) => blocks(source, header)[0] || '';
const last = (header) => blocks(source, header).slice(-1)[0] || '';

describe('a stream on its own, on a wide screen (#208)', () => {
    it('sets its figures 1.25rem over the graph, how they look being the boxes\' own (#230)', () => {
        expect(own(first('.stream-focus .stream-focus-figures'))).toMatch(/margin-bottom\s*:\s*1\.25rem\s*;/);
    });

    it('leaves no line of dates over the graph, which said nothing more', () => {
        //
        // its first date is the first under the bars, and the line under the
        // title says where the window ends
        //
        expect(own(first('.stream-focus-axis'))).toMatch(/display\s*:\s*none\s*;/);
    });
});

describe('a stream on its own, on a phone (#206)', () => {
    it('sets its figures under the graph, 1rem from it', () => {
        const row = own(last('.stream-focus .stream-focus-figures'));

        expect(row).toMatch(/margin\s*:\s*1rem 0 0\s*;/);
        expect(row).toMatch(/order\s*:\s*3\s*;/);
    });

    it('keeps the line of dates over the graph, the only dates a phone has', () => {
        expect(own(last('.stream-focus-axis'))).toMatch(/display\s*:\s*flex\s*;/);
        expect(own(last('.stream-focus-ticks'))).toMatch(/display\s*:\s*none\s*;/);
    });

    it('lists its feeds last, under the graph, its figures, the line that describes a bar and the key, as a wide screen does (#352)', () => {
        const order = (header) => Number((own(last(header)).match(/order\s*:\s*(\d+)\s*;/) || [])[1]);
        const feeds = order('.stream-focus .stream-feeds');

        expect(Number.isInteger(feeds)).toBe(true);
        expect(feeds).toBeGreaterThan(Math.max(
            order('.stream-focus-axis'),
            order('.stream-focus-bars'),
            order('.stream-focus .stream-focus-figures'),
            order('.stream-focus .stream-rows-readout'),
            order('.stream-focus .stream-rows-legend'),
        ));
    });
});

describe('the figures\' boxes, which /data draws too (#230)', () => {
    it('look as \'_figure-boxes.scss\' draws them, not as this partial does', () => {
        //
        // how they look is held by figure-boxes-stylesheet.test.js
        //
        expect(source).not.toMatch(/(^|\s)\.stream-focus-figure\s*\{/);
        expect(source).not.toMatch(/\.stream-focus-figure-(good|bad|total)/);
        expect(source).not.toMatch(/\.stream-focus-(noted|long|short)/);
    });
});

describe('the bar of a run that found nothing new (#382)', () => {
    const quiet = own(first('.stream-bar-quiet'));

    it('has a height and a color, so it shows, where a bar still waiting on its run has none', () => {
        expect(Number((quiet.match(/height\s*:\s*([\d.]+)(px|rem)\s*;/) || [])[1])).toBeGreaterThan(0);
        expect(quiet).toMatch(/background(-color)?\s*:/);
        expect(own(first('.stream-bar-pending'))).toMatch(/height\s*:\s*0\s*;/);
    });

    it('wears neither a miss\'s red nor its outline, since nothing went wrong', () => {
        expect(own(first('.stream-bar-missed'))).toMatch(/border\s*:\s*2px solid var\(--stream-missed\)\s*;/);
        expect(quiet).not.toMatch(/--stream-missed|border\s*:/);
    });

    it('takes its color from the theme, so it reads by night as by day', () => {
        expect(quiet).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(\d/i);
    });
});

describe('the rest of a row, while a bar of it is pointed at (#216)', () => {
    const DIM = '.stream-row-bars.is-pointing .stream-bar-slot:not(.is-pointed) .stream-bar';

    it('dims every bar of the row but the one pointed at', () => {
        expect(own(first(DIM))).toMatch(/opacity\s*:\s*0\.45\s*;/);
    });

    it('fades a bar in and out, quickly', () => {
        expect(own(first('.stream-bar'))).toMatch(/transition\s*:\s*opacity 0\.1s ease\s*;/);
    });

    it('dims a bar nowhere else: not another row, and not a row that is not pointed into', () => {
        const dims = source.match(/[^{};]*\{[^{}]*opacity\s*:\s*0\.45[^{}]*\}/g) || [];

        expect(dims.map((rule) => rule.split('{')[0].trim())).toEqual([DIM]);
        expect(own(first('.stream-row-bars'))).not.toMatch(/opacity/);
        expect(own(first('.stream-bar-slot'))).not.toMatch(/opacity/);
    });
});

describe('the Stream heading, which sorts by name (#216)', () => {
    it('stands at the start of its column, where the names are', () => {
        const heading = own(first('.stream-rows-head-name.stream-rows-sort'));

        expect(heading).toMatch(/justify-content\s*:\s*flex-start\s*;/);
        expect(heading).toMatch(/justify-self\s*:\s*start\s*;/);
    });
});

describe('the grip a row is dragged by (#218)', () => {
    const grip = own(first('.stream-row-grip-button'));

    it('takes a column of its own at the start of a wide screen\'s rows, folded or not', () => {
        const [folded] = blocks(source, '.stream-rows-folded');

        expect(own(first('.stream-row'))).toMatch(
            /grid-template-columns\s*:\s*1\.75rem 14rem 5\.5rem minmax\(0,\s*1fr\) 0 var\(--stream-figures-at\)\s*;/
        );
        expect(own(blocks(folded, '.stream-row')[0])).toMatch(
            /grid-template-columns\s*:\s*1\.75rem 14rem 5\.5rem minmax\(0,\s*1fr\)\s*;/
        );
        expect(own(first('.stream-rows-head-name'))).toMatch(/grid-column\s*:\s*2 \/ 4\s*;/);
        expect(own(first('.stream-row-figures'))).toMatch(/grid-column\s*:\s*6\s*;/);
    });

    it('is /data\'s grip, which a finger drags rather than scrolls', () => {
        expect(grip).toMatch(/width\s*:\s*1\.75rem\s*;/);
        expect(grip).toMatch(/color\s*:\s*\$gray-5\s*;/);
        expect(grip).toMatch(/touch-action\s*:\s*none\s*;/);
        expect(grip).toMatch(/cursor\s*:\s*grab\s*;/);
    });
});

describe('the window menu between a phone\'s arrows (#222)', () => {
    const [phone] = blocks(source, '@media (max-width: 767.98px)');
    const within = (header) => blocks(phone, header);
    const holding = (header, pattern) => own(within(header).find((block) => pattern.test(own(block))) || '');

    it('is hidden on a wide screen, and drawn as the rate\'s menu is', () => {
        const [shared] = blocks(source, '.stream-window-menu');

        expect(own(shared)).toMatch(/display\s*:\s*none\s*;/);
        expect(blocks(shared, 'select')[0]).toMatch(/border-radius\s*:\s*999px\s*;/);
        expect(holding('.stream-window-menu', /display\s*:\s*flex/)).toMatch(/display\s*:\s*flex\s*;/);
    });

    it('is slim at its sides, with room left before its arrow, and the rate\'s menu is too (#224)', () => {
        const slim = holding('.stream-window-menu select', /padding\s*:/);

        expect(slim).toMatch(/padding\s*:\s*0 calc\(1\.7 \* var\(--fit-rem\)\) 0 calc\(0\.6 \* var\(--fit-rem\)\)\s*;/);
        expect(slim).toMatch(/background-position\s*:\s*right calc\(0\.55 \* var\(--fit-rem\)\) center\s*;/);
        expect(phone).toMatch(/\.stream-rate-menu select,\s*\.stream-window-menu select\s*\{[^{}]*padding\s*:/);
    });

    it('fills the line\'s spare room, so the arrows stay put as its label changes', () => {
        expect(holding('.stream-window-menu', /flex\s*:/)).toMatch(/flex\s*:\s*1 1 auto\s*;/);
        expect(holding('.stream-window-menu select', /width\s*:/)).toMatch(/width\s*:\s*100%\s*;/);
    });

    it('takes Now\'s place, since its first choice is the window ending now', () => {
        expect(own(within('.stream-now')[0])).toMatch(/display\s*:\s*none\s*;/);
    });
});

describe('a phone\'s line of controls, one line on every phone (#224)', () => {
    const [phone] = blocks(source, '@media (max-width: 767.98px)');
    const within = (header) => blocks(phone, header);
    const holding = (header, pattern) => own(within(header).find((block) => pattern.test(own(block))) || '');

    it('is a fit row: the line needs 23.25rem, and a stream on its own 25.25rem', () => {
        expect(holding('.stream-rows-bar', /'intro links'/)).toMatch(/@include fit-row\(23\.25\)\s*;/);
        expect(own(within('.stream-layout-focused .stream-rows-bar')[0])).toMatch(/@include fit-row\(25\.25\)\s*;/);
    });

    it('keeps to one line below 375px too, where it broke in two', () => {
        expect(blocks(source, '@media (max-width: 374.98px)')).toEqual([]);
    });

    it('stands 1rem under the gray line, as a phone\'s other rows of controls stand off what is next to them (#272)', () => {
        expect(holding('.stream-rows-bar', /'intro links'/)).toMatch(/gap\s*:\s*1rem 0\.5rem\s*;/);
    });

    it('sizes the menus, the arrows, the sort\'s button and their gaps in --fit-rem', () => {
        const round = holding('.stream-sort', /height\s*:/);

        expect(holding('.stream-window-menu', /font-size\s*:/)).toMatch(/font-size\s*:\s*calc\(0\.85 \* var\(--fit-rem\)\)\s*;/);
        expect(holding('.stream-window-menu select', /min-height\s*:/)).toMatch(/min-height\s*:\s*calc\(2\.75 \* var\(--fit-rem\)\)\s*;/);
        expect(phone).toMatch(/\.stream-page,\s*\.stream-sort\s*\{/);
        expect(round).toMatch(/height\s*:\s*calc\(2\.75 \* var\(--fit-rem\)\)\s*;/);
        expect(round).toMatch(/width\s*:\s*calc\(2\.75 \* var\(--fit-rem\)\)\s*;/);
        expect(round).toMatch(/font-size\s*:\s*calc\(1\.4 \* var\(--fit-rem\)\)\s*;/);
        expect(holding('.stream-controls', /gap\s*:/)).toMatch(/gap\s*:\s*calc\(0\.5 \* var\(--fit-rem\)\)\s*;/);
        expect(holding('.stream-pager', /gap\s*:/)).toMatch(/gap\s*:\s*calc\(0\.4 \* var\(--fit-rem\)\)\s*;/);
    });

    it('never squeezes an arrow into an oval', () => {
        expect(holding('.stream-page', /flex-shrink\s*:/)).toMatch(/flex-shrink\s*:\s*0\s*;/);
    });

    it('puts a stream on its own on one row: the rate\'s menu, the pager and the icons', () => {
        const focused = own(within('.stream-layout-focused .stream-rows-bar')[0]);

        expect(focused).toMatch(/grid-template-areas\s*:\s*'back back back'\s*'intro intro intro'\s*'rate pager links'\s*;/);
        expect(focused).toMatch(/grid-template-columns\s*:\s*auto minmax\(0,\s*1fr\) auto\s*;/);
        expect(focused).toMatch(/column-gap\s*:\s*0\s*;/);
        expect(own(within('.stream-layout-focused .stream-controls')[0])).toMatch(/display\s*:\s*contents\s*;/);
        expect(own(within('.stream-layout-focused .stream-pager')[0]))
            .toMatch(/margin\s*:\s*0 calc\(0\.4 \* var\(--fit-rem\)\)\s*;/);
    });

    it('sets a stream on its own\'s icons 0.25rem apart, sized in --fit-rem', () => {
        const [links] = within('.stream-layout-focused .stream-api-links');

        expect(own(links)).toMatch(/gap\s*:\s*calc\(0\.25 \* var\(--fit-rem\)\)\s*;/);
        expect(blocks(links, 'svg')[0]).toMatch(/font-size\s*:\s*calc\(1\.5 \* var\(--fit-rem\)\)\s*;/);
    });
});

describe('a phone\'s rows, a table of their own (#218)', () => {
    const [phone] = blocks(source, '@media (max-width: 767.98px)');
    const within = (header) => blocks(phone, header);

    it('sit in /data\'s frame, which keeps the stripes and the header\'s tint inside its corners', () => {
        const frame = own(within('.stream-rows-table').find((block) => /border\s*:/.test(block)) || '');

        expect(frame).toMatch(/border\s*:\s*1px solid \$gray-2\s*;/);
        expect(frame).toMatch(/border-radius\s*:\s*0\.5rem\s*;/);
        expect(frame).toMatch(/overflow\s*:\s*hidden\s*;/);
    });

    it('are headed in /data\'s header\'s look, folded figures or not', () => {
        const [head] = within('.stream-rows-folded .stream-rows-head');
        const [night] = blocks(head, '@include dark');

        expect(own(head)).toMatch(/background-color\s*:\s*\$form-panel\s*;/);
        expect(own(head)).toMatch(/border-bottom\s*:\s*1px solid \$gray-2\s*;/);
        expect(own(head)).toMatch(/color\s*:\s*\$graph-panel-label\s*;/);
        expect(own(head)).toMatch(/font-weight\s*:\s*600\s*;/);
        expect(own(head)).toMatch(/height\s*:\s*2\.6rem\s*;/);
        expect(own(head)).toMatch(/grid-template-areas\s*:\s*'grip name pick chevron'\s*;/);
        expect(night).toMatch(/background-color\s*:\s*\$dark-form-panel\s*;/);
        expect(night).toMatch(/color\s*:\s*\$gray-6\s*;/);
    });

    it('head only the figure the rows show, beside Stream', () => {
        const [hidden] = within('.stream-rows-head-figures > .stream-rows-sort:not(.stream-rows-head-pick)');

        expect(own(hidden)).toMatch(/display\s*:\s*none\s*;/);
        expect(own(within('.stream-rows-head .stream-rows-head-figures')[0])).toMatch(/display\s*:\s*flex\s*;/);
    });

    it('raise the grip over the link stretched across a row, so a finger on it drags', () => {
        const [grip] = within('.stream-row-grip-button');

        expect(own(grip)).toMatch(/position\s*:\s*relative\s*;/);
        expect(own(grip)).toMatch(/z-index\s*:\s*1\s*;/);
        expect(own(grip)).toMatch(/height\s*:\s*2\.25rem\s*;/);
    });

    it('stripe every other row of their own section, the header and the headings not counted (#346)', () => {
        const [striped] = within('.stream-section-body > .stream-row:nth-of-type(even)');

        expect(own(striped)).toMatch(/background-color\s*:\s*rgba\(var\(--ink-rgb\),\s*0\.03\)\s*;/);
        expect(source).not.toMatch(/nth-of-type\(odd\)/);
    });

    it('say a first wait by the spinner alone, so no row grows while the page opens (#220)', () => {
        //
        // a line under each name made every row taller until its report came
        // in, and the table shrank to shape as they did
        //
        const [quiet] = within('.stream-row .stream-row-status-loading');

        expect(own(quiet)).toMatch(/display\s*:\s*none\s*;/);
        expect(within('.stream-row .stream-row-status-slow')).toHaveLength(0);
        expect(within('.stream-row .stream-row-status-failed')).toHaveLength(0);
    });

    it('leave Reset order to the sort button\'s menu, hiding a wide screen\'s pill', () => {
        const [hidden] = within('.stream-reset');

        expect(own(hidden)).toMatch(/display\s*:\s*none\s*;/);
        expect(own(first('.stream-reset'))).toMatch(/border-radius\s*:\s*999px\s*;/);
    });
});


describe('a phone\'s bells, a finger\'s width (#255)', () => {
    //
    // a bell is a link, so the button's own rule sizes it through ':link' and
    // ':visited' too, and outweighs a rule naming neither. The phone's named
    // neither, and left every bell at a wide screen's 2.5rem
    //
    const BUTTON = '#bootstrap-override .stream-layout .control-tray .control-button';
    const phone = blocks(source, '@media (max-width: 767.98px)').join('\n');
    const rules = phone.match(/[^{};]*\{[^{}]*\}/g) || [];
    const sized = rules.find((rule) => rule.split('{')[0].includes(BUTTON) && /height\s*:\s*2\.75rem/.test(rule)) || '';

    it('sizes the button 2.75rem on a phone, as a link and as one visited too', () => {
        expect(sized.split('{')[0].split(',').map((selector) => selector.trim()))
            .toEqual([BUTTON, `${BUTTON}:link`, `${BUTTON}:visited`]);
        expect(sized).toMatch(/width\s*:\s*2\.75rem\s*;/);
    });

    it('names the same states as the button\'s own rule, which it has to outweigh', () => {
        //
        // the button's own rule, nested in the layout's block: 2.5rem, as a link
        // and as one visited
        //
        const base = (first('#bootstrap-override .stream-layout').match(/[^{};]*\{[^{}]*\}/g) || [])
            .find((rule) => rule.split('{')[0].includes('.control-tray .control-button:visited')) || '';

        expect(base.split('{')[0].split(',').map((selector) => selector.trim())).toEqual([
            '.control-tray .control-button',
            '.control-tray .control-button:link',
            '.control-tray .control-button:visited',
        ]);
        expect(base).toMatch(/height\s*:\s*2\.5rem\s*;/);
    });
});

describe('the sections the rows are grouped under, each under a heading that folds it (#346)', () => {
    const phone = blocks(source, '@media (max-width: 767.98px)').join('\n');

    //
    // the declarations a phone gives exactly `selector`, rather than every rule
    // that ends in the same class
    //
    const rule = (selector) => (phone.match(/[^{};]*\{[^{}]*\}/g) || [])
        .filter((found) => found.split('{')[0].replace(/\s+/g, ' ').trim() === selector)
        .map((found) => found.slice(found.indexOf('{') + 1, -1))
        .join('\n');

    //
    // the site's rem, in px -- see 'html' in style.scss
    //
    const ROOT = Number(read('style.scss').match(/(^|\s)html\s*\{[^}]*font-size\s*:\s*([\d.]+)px/)[2]);

    const heading = own(first('.stream-section-heading'));

    it('keeps a folded section\'s rows hidden, whatever display their box is given', () => {
        expect(own(first('.stream-section-body[hidden]'))).toMatch(/display\s*:\s*none\s*;/);
    });

    it('stripes a phone\'s rows within each section, starting again under every heading', () => {
        //
        // counted among a section's own rows, its first row is plain and its
        // second gray. Counted across the whole list, as the rows were before
        // they had sections, a section's first row would take the gray whenever
        // the section over it ended on an odd row
        //
        const stripes = (phone.match(/[^{};]*\{[^{}]*\}/g) || [])
            .map((found) => found.split('{')[0].replace(/\s+/g, ' ').trim())
            .filter((selector) => /nth-/.test(selector));

        expect(stripes).toEqual(['.stream-section-body > .stream-row:nth-of-type(even)']);
        expect(source).not.toMatch(/\.stream-rows-body\s*>?\s*\.stream-row:nth-/);
    });

    it('gives a phone\'s heading a finger\'s height: 44px or more', () => {
        const [, size, unit] = rule('.stream-section-heading').match(/min-height\s*:\s*([\d.]+)(rem|px)\s*;/) || [];

        expect(ROOT).toBe(14);
        expect(unit === 'rem' ? Number(size) * ROOT : Number(size)).toBeGreaterThanOrEqual(44);
    });

    it('hides the dot on a phone, and sets the count at the heading\'s far end, smaller', () => {
        const count = rule('.stream-section-count');

        expect(rule('.stream-section-dot')).toMatch(/display\s*:\s*none\s*;/);
        expect(count).toMatch(/margin-left\s*:\s*auto\s*;/);
        expect(count).toMatch(/font-size\s*:\s*0\.85rem\s*;/);
    });

    it('rules a phone\'s heading above and under in the frame\'s line, never two lines at once', () => {
        //
        // the first heading's rule above is the header's own line, and a folded
        // heading has no rows under it, so it leaves its rule under to the next
        // heading's rule above, or to the frame's edge
        //
        expect(rule('.stream-section-heading')).toMatch(/border-top\s*:\s*0\s*;/);
        expect(rule('.stream-section + .stream-section .stream-section-heading'))
            .toMatch(/border-top\s*:\s*1px solid \$gray-2\s*;/);
        expect(rule('.stream-section-heading[aria-expanded=\'true\']'))
            .toMatch(/border-bottom\s*:\s*1px solid \$gray-2\s*;/);
        expect(rule('.stream-section + .stream-section')).toMatch(/margin-top\s*:\s*0\s*;/);
    });

    it('heads a wide screen\'s section apart from a source\'s heading among a row\'s feeds', () => {
        //
        // a source's heading is small, uppercase and indented inside its row. A
        // section's is in normal case, larger, and starts where the grips do: it
        // is set out half a rem on either side, as a wide screen's rows are, and
        // its padding takes the half rem back
        //
        const feeds = own(first('.stream-subrow-heading'));
        const size = (block) => Number((block.match(/font-size\s*:\s*([\d.]+)rem\s*;/) || [])[1]);

        expect(feeds).toMatch(/text-transform\s*:\s*uppercase\s*;/);
        expect(heading).not.toMatch(/text-transform/);
        expect(size(heading)).toBeGreaterThan(size(feeds));
        expect(heading).toMatch(/margin\s*:\s*0 -0\.5rem\s*;/);
        expect(heading).toMatch(/padding\s*:\s*[\d.]+rem 0\.5rem\s*;/);
        expect(heading).toMatch(/border-top\s*:\s*1px solid \$gray-3\s*;/);
    });

    it('keeps a wide screen\'s heading a quiet line, about 30px tall (#346)', () => {
        //
        // its rule, its padding above and under, and one line of its name
        //
        const [, block] = heading.match(/padding\s*:\s*([\d.]+)rem [\d.]+rem\s*;/) || [];
        const [, line] = heading.match(/line-height\s*:\s*([\d.]+)\s*;/) || [];
        const [, size] = heading.match(/font-size\s*:\s*([\d.]+)rem\s*;/) || [];
        const tall = 1 + 2 * Number(block) * ROOT + Number(size) * ROOT * Number(line);

        expect(tall).toBeGreaterThan(28);
        expect(tall).toBeLessThan(32);
    });

    it('sets the dot nearer the count than the section\'s name (#346)', () => {
        //
        // the heading's gap is on both sides of the dot; its margin takes a
        // little from the side by the count and gives it to the side by the name
        //
        expect(heading).toMatch(/gap\s*:\s*0\.35rem\s*;/);
        expect(own(first('.stream-section-dot'))).toMatch(/margin\s*:\s*0 -0\.1rem 0 0\.2rem\s*;/);
    });

    it('draws no line between a wide screen\'s heading and its section\'s first row', () => {
        //
        // the heading's rule above is the line between sections; a row's own
        // line, between it and the row over it, is left off a section's first
        //
        expect(own(first('.stream-section-body > .stream-row:first-child')))
            .toMatch(/border-top-color\s*:\s*transparent\s*;/);
    });

    it('says it is a button: a pointer, and the ring the fold arrow and the rail take, inside its edge', () => {
        const [ring] = blocks(first('.stream-section-heading'), '&:focus-visible');

        expect(heading).toMatch(/cursor\s*:\s*pointer\s*;/);
        expect(ring).toMatch(/outline\s*:\s*2px solid \$focus\s*;/);
        expect(ring).toMatch(/outline-offset\s*:\s*-2px\s*;/);
    });

    it('sizes the chevron through the heading, since mui\'s icon styles outweigh a class of its own', () => {
        //
        // no rule names the chevron's class alone, at a selector's start
        //
        expect(source).not.toMatch(/(^|[{};,])\s*\.stream-section-mark\s*[,{]/m);
        expect(own(first('.stream-section-heading .stream-section-mark'))).toMatch(/font-size\s*:\s*1\.2rem\s*;/);
        expect(rule('.stream-section-heading .stream-section-mark')).toMatch(/font-size\s*:\s*1\.15rem\s*;/);
    });

    it('draws in the theme\'s grays, so the headings read by night as by day', () => {
        //
        // '$gray-N' is the theme's own property -- see _theme.scss -- where a
        // color written out would stay the day's on a dark page. A phone's name
        // takes the rows' ink
        //
        const sections = (source.match(/[^{};]*\{[^{}]*\}/g) || [])
            .filter((found) => found.split('{')[0].includes('.stream-section'));

        expect(heading).toMatch(/color\s*:\s*\$gray-6\s*;/);
        expect(own(first('.stream-section-count'))).toMatch(/color\s*:\s*\$gray-6\s*;/);
        expect(rule('.stream-section-heading')).toMatch(/color\s*:\s*inherit\s*;/);
        expect(sections.length).toBeGreaterThan(8);
        [heading, ...sections].forEach((text) => expect(text).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(\d/i));
    });
});
