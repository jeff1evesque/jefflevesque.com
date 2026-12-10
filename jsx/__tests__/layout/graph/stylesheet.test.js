/**
 * stylesheet.test.js: what the graph page's stylesheet promises about the legend,
 * the reference columns, the page's title, a phone's rows of controls, each on
 * one line (#224), the tables' tabs and filter, on two (#228), spaced and sized
 * as a phone's other controls (#272), and the 3D view's controls and frame
 * (#354), read out of '_graph.scss'.
 *
 * jsdom lays nothing out, so no suite can see a name run past the edge of its
 * column. What can be held is the rule that decides it: a namespace's name wraps
 * between the parts of its path when its column is too narrow, rather than being
 * clipped. The legend once showed 'noaa-cap-mode' and 'market-enrichm' cut off at
 * the edge of the side column when every namespace began to name its source --
 * see the note above '.graph-legend-namespaces'.
 *
 * Note: read the way breath.test.js reads '_animation.scss': comments taken out,
 *       and a block found by its header, whole.
 */

import fs from 'fs';
import path from 'path';

const SCSS = path.resolve(__dirname, '../../../../scss/_graph.scss');

const source = fs.readFileSync(SCSS, 'utf8').replace(/\/\/.*$/gm, '');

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

describe('a namespace in the legend', () => {
    const [namespaces] = blocks(source, '.graph-legend-namespaces');
    const [entry] = namespaces ? blocks(namespaces, '.graph-legend-entry') : [];

    it('is laid out by a rule of its own', () => {
        expect(entry).toBeDefined();
    });

    it('is never clipped at the edge of its column', () => {
        expect(entry).not.toMatch(/text-overflow\s*:/);
        expect(entry).not.toMatch(/overflow\s*:\s*hidden/);
        expect(entry).not.toMatch(/white-space\s*:\s*nowrap/);
    });

    it('wraps a name too long for its column, with its swatch beside it', () => {
        expect(entry).toMatch(/overflow-wrap\s*:\s*anywhere\s*;/);
        expect(entry).toMatch(/flex-wrap\s*:\s*nowrap\s*;/);
    });

    it('keeps each part of its path whole where it fits: \'noaa/\' over \'cap-model\'', () => {
        //
        // inline, a part's own hyphen is a place to break, and the name came out
        // 'noaa/cap-' over 'model'
        //
        const [part] = entry ? blocks(entry, '.graph-legend-name > span') : [];

        expect(part).toMatch(/display\s*:\s*inline-block\s*;/);
    });
});

describe('the namespaces, laid out', () => {
    const [namespaces] = blocks(source, '.graph-legend-namespaces');
    const [row] = namespaces ? blocks(namespaces, 'li') : [];
    const [entry] = namespaces ? blocks(namespaces, '.graph-legend-entry') : [];
    const [swatch] = entry ? blocks(entry, '.graph-legend-swatch') : [];

    it('fill their columns top to bottom, so a wrapped name lengthens only its own', () => {
        //
        // a grid fills row by row, and one wrapped name made its whole row two
        // lines tall, over a blank line under the name beside it
        //
        expect(namespaces).toMatch(/columns\s*:\s*8\.5rem\s*;/);
        expect(namespaces).not.toMatch(/display\s*:\s*grid/);
    });

    it('keep each entry whole, and carry no margin over into the next column', () => {
        expect(row).toMatch(/break-inside\s*:\s*avoid\s*;/);
        expect(row).toMatch(/margin-bottom\s*:\s*0\s*;/);
        expect(row).toMatch(/padding-bottom\s*:\s*0\.15rem\s*;/);
    });

    it('sit each swatch level with the first line of its name', () => {
        expect(entry).toMatch(/align-items\s*:\s*flex-start\s*;/);
        expect(swatch).toMatch(/margin-top\s*:\s*calc\(\(1\.5em - 0\.75rem\) \/ 2\)\s*;/);
    });
});

describe('the reference columns beside the graph', () => {
    //
    // the three-column layout, where they ARE side columns. Below it they are
    // bands stacked over the graph, and carry no tint.
    //
    const [wide] = blocks(source, '@media (min-width: $graph-columns)');
    const [panel] = wide ? blocks(wide, '.graph-panel') : [];
    const tinted = wide ? blocks(wide, '.graph-panel-open').find((block) => /background-color/.test(block)) : undefined;
    const tint = tinted ? blocks(tinted, '@include dark').find((block) => /background-color/.test(block)) : undefined;
    const [label] = tinted ? blocks(tinted, '.graph-legend-note') : [];
    const [night] = label ? blocks(label, '@include dark') : [];
    const [hover] = tinted ? blocks(tinted, ".graph-legend-entry:not([aria-pressed='true']):hover") : [];

    it('are tinted a step off the page, in either theme', () => {
        expect(tinted).toMatch(/background-color\s*:\s*\$graph-panel\s*;/);
        expect(tint).toMatch(/background-color\s*:\s*\$dark-graph-panel\s*;/);
    });

    it('run the full height of the row, which is the graph\'s', () => {
        expect(tinted).toMatch(/align-self\s*:\s*stretch\s*;/);
    });

    it('take no padding at the foot, where measureColumns could not see it', () => {
        expect(tinted).not.toMatch(/padding-bottom/);
        expect(tinted).not.toMatch(/padding\s*:/);
    });

    it('take their labels a shade darker by day, and the theme\'s own gray by night', () => {
        expect(label).toMatch(/color\s*:\s*\$graph-panel-label\s*;/);
        expect(night).toMatch(/color\s*:\s*\$gray-6\s*;/);
    });

    it('show a legend row under the pointer a step darker, and leave a held one green', () => {
        expect(hover).toMatch(/background-color\s*:\s*\$gray-2\s*;/);
    });

    it('add the outer padding to their width, so the body keeps $graph-side', () => {
        expect(panel).toMatch(/calc\(#\{\$graph-side\} \+ #\{\$graph-rail-pad\} \+ #\{\$graph-panel-pad\}\)/);
    });
});

describe('a day\'s totals, in the side column', () => {
    //
    // two abreast, a pair to a line, where the column has room for two -- and one
    // to a line where it has been dragged too narrow. No suite can drag a column,
    // so what is held is the rule that decides it. See the note above
    // '.graph-details' in the three-column layout.
    //
    const [wide] = blocks(source, '@media (min-width: $graph-columns)');
    const [details] = wide ? blocks(wide, '.graph-details') : [];
    const [value] = details ? blocks(details, 'dd') : [];
    const [row] = wide ? blocks(wide, '.graph-details-row') : [];
    const [pair] = wide ? blocks(wide, '.graph-details-pair') : [];

    it('lie on a grid of two columns at most, each at least 6.25rem', () => {
        //
        // a 6.25rem track, or half the list where that is wider: two halves fit
        // exactly, and where they are narrower than 6.25rem only one track does
        //
        expect(details).toMatch(/display\s*:\s*grid\s*;/);
        expect(details).toMatch(
            /grid-template-columns\s*:\s*repeat\(auto-fill, minmax\(max\(6\.25rem, calc\(\(100% - [\d.]+rem\) \/ 2\)\), 1fr\)\)\s*;/
        );
    });

    it('halve the list less the gap between its columns', () => {
        //
        // a half that left the gap in would never fit twice, and the totals would
        // never sit two abreast at all
        //
        const [, gap] = details.match(/column-gap\s*:\s*([\d.]+rem)\s*;/) || [];
        const [, halved] = details.match(/calc\(\(100% - ([\d.]+rem)\) \/ 2\)/) || [];

        expect(gap).toBeDefined();
        expect(halved).toBe(gap);
    });

    it('give a row the whole width unless it pairs', () => {
        expect(row).toMatch(/grid-column\s*:\s*1 \/ -1\s*;/);
        expect(pair).toMatch(/grid-column\s*:\s*auto\s*;/);

        // the two weigh the same, so a row that pairs takes the later of them
        expect(wide.indexOf('.graph-details-pair')).toBeGreaterThan(wide.indexOf('.graph-details-row'));
    });

    it('space their rows by the grid, leaving no margin at the foot over the body\'s padding', () => {
        expect(details).toMatch(/row-gap\s*:\s*0\.6rem\s*;/);
        expect(value).toMatch(/margin-bottom\s*:\s*0\s*;/);
    });

    it('pair only in the side column, and keep a row to a line below the breakpoint', () => {
        //
        // a row there is its label at the left and its value at the right, and
        // two abreast would set a value nearer the next label than its own
        //
        const [base] = blocks(source, '.graph-details');

        expect(base).not.toMatch(/display\s*:\s*grid/);
        expect(source.replace(wide, '')).not.toMatch(/graph-details-pair/);
    });
});

//
// a block's value for one property, in rem, as a number
//
function rem(block, property) {
    const [, value] = (block || '').match(new RegExp(`(?:^|[\\s;{])${property}\\s*:\\s*(-?[\\d.]+)rem\\s*;`)) || [];

    return value === undefined ? undefined : Number(value);
}

describe('the foot of each side column', () => {
    //
    // room under each column's last line, for when the column is the tallest
    // thing in the row and would otherwise end flush with its text
    //
    const [wide] = blocks(source, '@media (min-width: $graph-columns)');
    const [body] = wide ? blocks(wide, '.graph-panel-open > .graph-panel-body') : [];
    const [last] = wide ? blocks(wide, '.graph-legend ul:last-child') : [];

    it('is the body\'s own padding, which measureColumns reads down to', () => {
        expect(body).toMatch(/padding-bottom\s*:\s*0\.75rem\s*;/);
    });

    it('is the same in both columns, the legend\'s last list giving up its margin', () => {
        expect(last).toMatch(/margin-bottom\s*:\s*0\s*;/);
    });
});

describe('the rule dividing each side column', () => {
    //
    // under Sources in either page's details, and between the legend's
    // namespaces and its edges: an accent hairline that fades out toward both
    // ends, 1rem clear either side
    //
    const [wide] = blocks(source, '@media (min-width: $graph-columns)');
    const [ruled] = wide ? blocks(wide, '.graph-details-ruled') : [];
    const [legend] = wide ? blocks(wide, '.graph-legend .graph-legend-namespaces') : [];
    const [details] = wide ? blocks(wide, '.graph-details') : [];
    const [heading] = wide ? blocks(wide, '.graph-panel-open > .graph-panel-heading') : [];
    const [namespaces] = blocks(source, '.graph-legend-namespaces');
    const [entry] = namespaces ? blocks(namespaces, 'li') : [];

    it('fades out toward both ends, in the gray of the rule under the column\'s heading', () => {
        expect(wide).toMatch(
            /\$graph-divider\s*:\s*linear-gradient\(to right, transparent, \$gray-2 20%, \$gray-2 80%, transparent\)\s*;/
        );
        expect(heading).toMatch(/border-bottom\s*:\s*1px solid \$gray-2\s*;/);
    });

    it.each([['details', ruled], ['legend', legend]])('closes the first part of the %s with it, as a hairline', (name, block) => {
        expect(block).toMatch(/border-bottom\s*:\s*1px solid\s*;/);
        expect(block).toMatch(/border-image\s*:\s*\$graph-divider 1\s*;/);
    });

    it('stands 1rem clear of the details either side, the row gap giving most of the room below', () => {
        expect(rem(ruled, 'padding-bottom')).toBe(1);
        expect(rem(ruled, 'margin-bottom') + rem(details, 'row-gap')).toBeCloseTo(1);
    });

    it('stands 1rem clear of the legend either side, each namespace\'s padding giving some of the room above', () => {
        expect(rem(legend, 'padding-bottom') + rem(entry, 'padding-bottom')).toBeCloseTo(1);
        expect(rem(legend, 'margin-bottom')).toBe(1);
    });
});

//
// a color's value as '_variables.scss' writes it: '#777' for 'gray-6'
//
const VARIABLES = path.resolve(__dirname, '../../../../scss/_variables.scss');
const variables = fs.readFileSync(VARIABLES, 'utf8');

const value = (name) => (variables.match(new RegExp(`^\\$${name}\\s*:\\s*(#[0-9a-f]{3,6})\\s*;`, 'im')) || [])[1];

//
// the WCAG relative luminance of '#rgb' or '#rrggbb', and the ratio of two
//
const luminance = (hex) => {
    const digits = hex.slice(1);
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

describe('the tint, against the labels on it', () => {
    //
    // small text wants 4.5:1. The page's own '$gray-6' falls short of it on the
    // day's tint, which is the reason the labels change at all.
    //
    it('holds the day\'s labels at 4.5:1 or better', () => {
        expect(contrast(value('graph-panel-label'), value('graph-panel'))).toBeGreaterThanOrEqual(4.5);
    });

    it('holds the night\'s labels at 4.5:1 or better, in the theme\'s own gray', () => {
        expect(contrast(value('dark-gray-6'), value('dark-graph-panel'))).toBeGreaterThanOrEqual(4.5);
    });

    it('is where the page\'s own gray falls short by day', () => {
        expect(contrast(value('gray-6'), value('graph-panel'))).toBeLessThan(4.5);
    });
});

describe('the page\'s title', () => {
    //
    // on a phone it stood 35px under the signed-out header and 7px over the
    // picker under it. No suite can see either gap, so what is held is where
    // each comes from -- see the notes above '.anonymous .graph-page' and
    // '.graph-header'.
    //
    const NAVIGATION = path.resolve(__dirname, '../../../../scss/_navigation_anonymous.scss');
    const navigation = fs.readFileSync(NAVIGATION, 'utf8').replace(/\/\/.*$/gm, '');

    const [page] = blocks(source, '.graph-page');
    const [signedOut] = blocks(source, '.anonymous .graph-page');
    const header = blocks(source, '.graph-header').find((block) => /display\s*:\s*flex/.test(block));

    const [phone] = blocks(navigation, '.small-viewport');
    const [wide] = blocks(navigation, '.large-viewport');
    const underPhone = phone ? blocks(phone, '.main-navigation').find((block) => /margin-bottom/.test(block)) : undefined;
    const [underWide] = wide ? blocks(wide, '.main-navigation') : [];

    it('keeps 1rem over it under the signed-in header, which leaves no room of its own', () => {
        expect(rem(page, 'padding-top')).toBe(1);
    });

    it('takes no room of the page\'s own under the signed-out header', () => {
        expect(signedOut).toMatch(/padding-top\s*:\s*0\s*;/);
    });

    it('is left room by the signed-out header itself, on a phone and wider', () => {
        //
        // the rule above holds only while this does: without it, a signed-out
        // reader's title would sit against the header
        //
        expect(rem(underPhone, 'margin-bottom')).toBe(1.5);
        expect(underWide).toMatch(/margin\s*:\s*0\.75rem 0\s*;/);
    });

    it('stands as far over the picker on a phone as the picker stands over the panels', () => {
        expect(rem(header, 'gap')).toBe(1);
        expect(rem(header, 'gap')).toBe(rem(header, 'margin-bottom'));
    });
});

describe('a source outside the graph, in a day\'s Sources', () => {
    //
    // a name with a note over it, and an info icon after it. See the note above
    // '.graph-details-noted'.
    //
    const [noted] = blocks(source, '.graph-details .graph-details-noted');
    const [icon] = noted ? blocks(noted, 'svg') : [];

    it('never leaves its icon on a line of its own', () => {
        expect(noted).toMatch(/white-space\s*:\s*nowrap\s*;/);
    });

    it('draws the icon the size of its text, in the labels\' gray', () => {
        expect(icon).toMatch(/font-size\s*:\s*1em\s*;/);
        expect(icon).toMatch(/color\s*:\s*\$gray-6\s*;/);
    });

    it('is no longer underlined, and keeps the ordinary cursor', () => {
        expect(noted).not.toMatch(/text-decoration/);
        expect(noted).not.toMatch(/cursor/);
    });
});

describe('a step\'s label, with a note (#289)', () => {
    //
    // the label and an info icon after it. See the note above
    // '.graph-details-label-noted'.
    //
    const [noted] = blocks(source, '.graph-details .graph-details-label-noted');
    const [icon] = noted ? blocks(noted, 'svg') : [];

    it('never leaves its icon on a line of its own', () => {
        expect(noted).toMatch(/white-space\s*:\s*nowrap\s*;/);
    });

    it('draws the icon the size of the label, in the label\'s own gray, whichever the column gives it', () => {
        expect(icon).toMatch(/font-size\s*:\s*1em\s*;/);
        expect(icon).toMatch(/color\s*:\s*inherit\s*;/);
    });
});

describe('the tables\' rows', () => {
    const table = blocks(source, '.graph-tables').join('\n');
    const [shaded] = blocks(table, 'tbody tr:nth-of-type(even)');
    const [hover] = blocks(table, 'tbody .MuiTableRow-hover:hover');
    const [between] = blocks(table, 'tbody tr:not(:last-child) > td');
    const [cell] = blocks(table, '.MuiTableCell-root');
    const alpha = (block) => Number(block.match(/rgba\(var\(--ink-rgb\),\s*([\d.]+)\)/)[1]);

    it('shade every other row with the page\'s ink, fainter than the row under the pointer', () => {
        expect(alpha(shaded)).toBeGreaterThan(0);
        expect(alpha(hover)).toBeGreaterThan(alpha(shaded));
    });

    it('drop the line between rows by its color, not its width, so a row keeps its height', () => {
        expect(between).toMatch(/border-bottom-color\s*:\s*transparent/);
        expect(between).not.toMatch(/border(-bottom)?(-width)?\s*:\s*(0|none)/);
    });

    it('keep the line under the headings and the last row, in the page\'s rule gray', () => {
        expect(cell).toMatch(/border-bottom-color\s*:\s*\$gray-2/);
    });
});

describe('a phone\'s rows of controls, each on one line (#224)', () => {
    const [phone] = blocks(source, '@media (max-width: 575.98px)');
    const within = (header) => blocks(phone || '', header)[0] || '';

    it('puts the picker on the title\'s line, 0.75rem from it, filling the rest', () => {
        const field = within('.graph-picker-field');

        expect(within('.graph-header')).toMatch(/column-gap\s*:\s*0\.75rem\s*;/);
        expect(field).toMatch(/flex\s*:\s*1 1 auto\s*;/);
        expect(field).toMatch(/margin-left\s*:\s*0\s*;/);
        expect(field).not.toMatch(/flex-basis\s*:\s*100%/);
    });

    it('keeps the pager to one line, a fit row needing 22.25rem', () => {
        const toolbar = within('.graph-tables .MuiTablePagination-toolbar');

        expect(within('.graph-tables .MuiTablePagination-root')).toMatch(/@include fit-row\(22\.25\)\s*;/);
        expect(toolbar).toMatch(/flex-wrap\s*:\s*nowrap\s*;/);
        expect(toolbar).toMatch(/min-height\s*:\s*calc\(52 \/ 14 \* var\(--fit-rem\)\)\s*;/);
        expect(phone).not.toMatch(/flex-wrap\s*:\s*wrap\s*;/);
    });

    it('sizes mui\'s parts of the pager in --fit-rem, outranking mui\'s own rules', () => {
        //
        // mui pads the dropdown from a three-class selector, and spaces the rest
        // from one or two
        //
        const select = within('.graph-tables .MuiTablePagination-toolbar .MuiTablePagination-input .MuiTablePagination-select');

        expect(select).toMatch(/padding-right\s*:\s*calc\(24 \/ 14 \* var\(--fit-rem\)\)\s*;/);
        expect(within('.graph-tables .MuiTablePagination-displayedRows'))
            .toMatch(/font-size\s*:\s*calc\(0\.875 \* var\(--fit-rem\)\)\s*;/);
        expect(within('.graph-tables .MuiTablePagination-actions .MuiIconButton-root'))
            .toMatch(/padding\s*:\s*calc\(8 \/ 14 \* var\(--fit-rem\)\)\s*;/);
        expect(within('.graph-tables .MuiTablePagination-actions svg'))
            .toMatch(/font-size\s*:\s*calc\(1\.5 \* var\(--fit-rem\)\)\s*;/);
    });
});

describe('a phone\'s table tabs and filter, on two lines as wide as the page (#228)', () => {
    const [phone] = blocks(source, '@media (max-width: 575.98px)');
    const within = (header) => blocks(phone || '', header)[0] || '';

    it('lets the controls wrap, as they do on a wide screen', () => {
        const [controls] = blocks(source, '.graph-tables-controls');

        expect(controls).toMatch(/flex-wrap\s*:\s*wrap\s*;/);
        expect(within('.graph-tables-controls')).not.toMatch(/flex-wrap/);
    });

    it('gives the tabs the first line, split between them', () => {
        expect(within('.graph-tables-tabs')).toMatch(/flex\s*:\s*1 1 100%\s*;/);
        expect(within('.graph-tables-tab')).toMatch(/flex\s*:\s*1 1 0\s*;/);
    });

    it('gives the filter box the line under them, from its left edge', () => {
        const search = within('.graph-tables-search');

        expect(search).toMatch(/flex-basis\s*:\s*100%\s*;/);
        expect(search).toMatch(/margin-left\s*:\s*0\s*;/);
    });

    it('does not shrink them to fit one line', () => {
        expect(within('.graph-tables-controls')).not.toMatch(/fit-row/);
        ['.graph-tables-tabs', '.graph-tables-tab', '.graph-tables-tally', '.graph-tables-search'].forEach((header) => {
            expect(within(header)).not.toMatch(/--fit-rem/);
        });
    });

    it('leaves the filter box\'s text at 16px, so an iPhone does not zoom', () => {
        const webform = fs.readFileSync(path.resolve(__dirname, '../../../../scss/_webform.scss'), 'utf8');

        expect(within('.graph-tables-search')).not.toMatch(/font-size/);
        expect(webform).toMatch(/\.small-viewport\s*\{\s*input\s*\{\s*font-size\s*:\s*16px\s*;/);
    });

    it('sets the two lines 0.75rem apart and 1rem over the table, as a phone\'s other controls are (#272)', () => {
        expect(within('.graph-tables-controls')).toMatch(/row-gap\s*:\s*0\.75rem\s*;/);
        expect(within('.graph-tables-controls')).toMatch(/margin-bottom\s*:\s*1rem\s*;/);
    });

    it('makes the tabs and the filter box 2.75rem tall, as a phone\'s other controls are (#272)', () => {
        expect(within('.graph-tables-tab')).toMatch(/min-height\s*:\s*2\.75rem\s*;/);
        expect(within('.graph-tables-search')).toMatch(/min-height\s*:\s*2\.75rem\s*;/);
    });
});

//
// a block's own declarations, with the blocks nested in it taken out
//
function own(block) {
    let text = block || '';

    while (/\{[^{}]*\}/.test(text)) {
        text = text.replace(/[^;{}]*\{[^{}]*\}/g, '');
    }

    return text;
}

//
// a block's value for one property, as it is written: '#555' for 'color: #555;'
//
function declared(block, property) {
    const [, written] = (block || '').match(new RegExp(`(?:^|[\\s;{])${property}\\s*:\\s*([^;{}]+?)\\s*;`)) || [];

    return written;
}

//
// the weight of a selector that names no id and no element: its classes,
// attributes and pseudo-classes, counted
//
const weight = (selector) => (selector.match(/[.[:]/g) || []).length;

const API_LINKS = path.resolve(__dirname, '../../../../scss/_api-links.scss');
const links = fs.readFileSync(API_LINKS, 'utf8').replace(/\/\/.*$/gm, '');

describe('the 3D view\'s controls, at the end of the graph\'s header (#354)', () => {
    //
    // the pause button and the 2D / 3D switch, which only a computer draws. They
    // take the push to the right end of the row that the api icons take when
    // they are alone, and the icons follow them. See the notes above
    // '.graph-view-controls'.
    //
    const STYLE = path.resolve(__dirname, '../../../../scss/style.scss');
    const style = fs.readFileSync(STYLE, 'utf8').replace(/\/\/.*$/gm, '');

    const FOLLOW = '.graph-canvas-header .graph-view-controls + .api-links';
    const PUSH = '.graph-canvas-header .api-links';

    const [header] = blocks(source, '.graph-canvas-header');
    const [controls] = blocks(source, '.graph-view-controls');
    const [follow] = blocks(source, FOLLOW);
    const [push] = blocks(links, PUSH);
    const icons = blocks(links, '.api-links').find((block) => /display\s*:\s*flex/.test(block));

    it('take the push to the right end of the row, which the icons take without them', () => {
        expect(controls).toMatch(/margin-left\s*:\s*auto\s*;/);
        expect(controls).toMatch(/flex\s*:\s*none\s*;/);
        expect(push).toMatch(/margin-left\s*:\s*auto\s*;/);
    });

    it('stand level with the icons, as far apart as the icons stand', () => {
        expect(controls).toMatch(/display\s*:\s*flex\s*;/);
        expect(controls).toMatch(/align-items\s*:\s*center\s*;/);
        expect(rem(controls, 'gap')).toBe(rem(icons, 'gap'));
    });

    it('are followed by the icons 0.5rem off: the row\'s gap, less what the icons give back of it', () => {
        expect(rem(icons, 'gap')).toBe(0.5);
        expect(rem(header, 'column-gap') + rem(follow, 'margin-left')).toBeCloseTo(rem(icons, 'gap'));
    });

    it('outweigh the rule that pushes the icons, which the stylesheet reads after them', () => {
        //
        // at the same weight the later rule's 'auto' would win, and two auto
        // margins would split the free space, leaving the controls mid-row
        //
        expect(style.indexOf("@import 'graph';")).toBeGreaterThan(-1);
        expect(style.indexOf("@import 'graph';")).toBeLessThan(style.indexOf("@import 'api-links';"));
        expect(weight(FOLLOW)).toBeGreaterThan(weight(PUSH));
    });
});

describe('the 2D / 3D switch (#354)', () => {
    //
    // one box, a rule between its two buttons, and the view showing filled, as
    // /model's score buttons are, at the header row's height: text at 4.5:1 and
    // edges at 3:1 against the page, in either theme. See the notes above
    // '.graph-view-switch'.
    //
    const THEME = path.resolve(__dirname, '../../../../scss/_theme.scss');
    const theme = fs.readFileSync(THEME, 'utf8').replace(/\/\/.*$/gm, '');

    const [header] = blocks(source, '.graph-canvas-header');
    const [box] = blocks(source, '.graph-view-switch');
    const [option] = blocks(source, '.graph-view-option');
    const [rule] = option ? blocks(option, '& + &') : [];
    const [hover] = option ? blocks(option, '&:hover') : [];
    const [pressed] = option ? blocks(option, "&[aria-pressed='true']") : [];
    const [ring] = option ? blocks(option, '&:focus-visible') : [];

    //
    // the theme's name a declaration paints with -- 'gray-6' for
    // 'border: 1px solid $gray-6' -- and that name's color by day and by night,
    // as '_theme.scss' pairs them
    //
    const named = (block, property) => ((declared(block, property) || '').match(/\$([\w-]+)$/) || [])[1];
    const pair = (name) => {
        const [, day, night] = theme.match(new RegExp(`'${name}'\\s*:\\s*\\(\\$([\\w-]+),\\s*\\$([\\w-]+)\\)`)) || [];

        return [value(day), value(night)];
    };

    it('is one box as tall as the header row, with a rule between its two buttons', () => {
        expect(box).toMatch(/display\s*:\s*flex\s*;/);
        expect(declared(box, 'border')).toMatch(/^1px solid \$/);
        expect(declared(rule, 'border-left')).toBe(declared(box, 'border'));
        expect(rem(box, 'min-height')).toBe(rem(header, 'min-height'));

        // padded only at their sides, so the box's height is the buttons'
        expect(declared(own(option), 'padding')).toMatch(/^0 /);
    });

    it('fills the button showing in the page\'s dark gray, and keeps it filled under the pointer', () => {
        expect(named(pressed, 'background-color')).toBe('gray-7');
        expect(named(pressed, 'color')).toBe('white-1');

        //
        // the two weigh the same, so the later is the one a pressed button
        // under the pointer wears
        //
        expect(option.indexOf("&[aria-pressed='true']")).toBeGreaterThan(option.indexOf('&:hover'));
    });

    it('draws both themes from the theme\'s own names, with no dark rules of its own', () => {
        [
            named(box, 'border'),
            named(rule, 'border-left'),
            named(own(option), 'color'),
            named(hover, 'background-color'),
            named(pressed, 'background-color'),
            named(pressed, 'color'),
        ].forEach((name) => {
            expect(pair(name)).toEqual([expect.stringMatching(/^#/), expect.stringMatching(/^#/)]);
        });

        expect(`${box}${option}`).not.toMatch(/@include dark/);
    });

    it.each([['by day', 0], ['by night', 1]])('holds its text at 4.5:1 and its edges at 3:1 against the page, %s', (when, at) => {
        const page = pair('white-1')[at];
        const text = pair(named(own(option), 'color'))[at];
        const fill = pair(named(pressed, 'background-color'))[at];

        expect(contrast(pair(named(box, 'border'))[at], page)).toBeGreaterThanOrEqual(3);
        expect(contrast(pair(named(rule, 'border-left'))[at], page)).toBeGreaterThanOrEqual(3);
        expect(contrast(text, page)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(text, pair(named(hover, 'background-color'))[at])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(pair(named(pressed, 'color'))[at], fill)).toBeGreaterThanOrEqual(4.5);

        // and the filled button stands off the page, so the view showing can be told
        expect(contrast(fill, page)).toBeGreaterThanOrEqual(3);
    });

    it('shows the keyboard\'s ring outside the button, lifted over the one beside it', () => {
        expect(ring).toMatch(/outline\s*:\s*2px solid \$focus\s*;/);
        expect(ring).toMatch(/z-index\s*:\s*1\s*;/);
        expect(ring).not.toMatch(/outline-offset\s*:\s*-/);

        // a box that clipped its buttons would clip the ring with them
        expect(box).not.toMatch(/overflow/);
    });
});

describe('the button that pauses the 3D graph\'s turning (#354)', () => {
    //
    // a bare icon beside the api icons, in their colors in either theme. See the
    // note above '.graph-turn'.
    //
    const [icon] = blocks(links, '#bootstrap-override .api-links a.api-link');
    const [turn] = blocks(source, '.graph-turn');
    const [iconNight] = icon ? blocks(icon, '@include dark') : [];
    const [turnNight] = turn ? blocks(turn, '@include dark') : [];

    //
    // a rule's color at rest, and under the pointer or the keyboard
    //
    const colors = (block) => ({
        rest: declared(own(block), 'color'),
        pointed: declared(blocks(block || '', '&:focus-visible').find((within) => /(^|[\s;{])color\s*:/.test(within)), 'color'),
    });

    it('is a bare icon, as the api icons are: no border, background or padding', () => {
        const rule = own(turn);

        expect(rule).toMatch(/background\s*:\s*none\s*;/);
        expect(rule).toMatch(/border\s*:\s*0\s*;/);
        expect(rule).toMatch(/padding\s*:\s*0\s*;/);
        expect(rule).toMatch(/line-height\s*:\s*0\s*;/);
        expect(rule).toMatch(/cursor\s*:\s*pointer\s*;/);
    });

    it('takes the icons\' gray by day, and their darker gray under the pointer or the keyboard', () => {
        expect(colors(turn)).toEqual(colors(icon));
        expect(colors(turn)).toEqual({ rest: '#555', pointed: '$gray-9' });
    });

    it('takes the icons\' lighter gray by night, and the darker gray again under the pointer', () => {
        expect(colors(turnNight)).toEqual(colors(iconNight));
        expect(colors(turnNight)).toEqual({ rest: '$gray-6', pointed: '$gray-9' });
    });

    it('shows the page\'s ring for the keyboard', () => {
        const ring = blocks(turn, '&:focus-visible').find((within) => /outline/.test(within));

        expect(ring).toMatch(/outline\s*:\s*2px solid \$focus\s*;/);
    });
});

describe('the 3D view\'s frame (#354)', () => {
    //
    // sized as the 2D view's frame is, clipped where that one need not be, and
    // with no gap under its canvas. See the notes above '.graph-3d-frame'.
    //
    const [frame] = blocks(source, '.graph-3d-frame');
    const [flat] = blocks(source, '.graph-explorer-frame');
    const [canvas] = frame ? blocks(frame, 'canvas') : [];

    it.each([['flex', '1'], ['min-height', '0'], ['position', 'relative']])('fills what the header leaves, as the 2D frame does -- %s: %s', (property, written) => {
        expect(declared(own(frame), property)).toBe(written);
        expect(declared(flat, property)).toBe(written);
    });

    it('clips the scene at its edges', () => {
        expect(declared(own(frame), 'overflow')).toBe('hidden');
    });

    it('draws its canvas as a block, with no line\'s room for descenders under it', () => {
        expect(declared(canvas, 'display')).toBe('block');
    });

    it('leaves the cursor to the script', () => {
        expect(frame).not.toMatch(/cursor/);
    });
});
