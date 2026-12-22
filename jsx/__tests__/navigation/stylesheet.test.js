/**
 * stylesheet.test.js: what the header's stylesheet promises about the light and
 * dark switch, read out of '_navigation.scss', and about the phone's bar and its
 * menu, out of '_navigation_anonymous.scss' (#173), as the room around the wide
 * header's pages is (#378). The signed-in header's pages, on their black bar, are
 * read out of '_navigation_authenticated.scss' (#380).
 *
 * jsdom lays nothing out, so no suite can measure the room around the switch or
 * see the wash behind it under the pointer. What can be held is the rule that
 * decides them: the switch's size, the padding that makes its target, the margin
 * that keeps it off 'Log in' and off the phone's menu button, and a wash that
 * shows on the page and on the black bars alike.
 *
 * Note: read the way layout/graph/stylesheet.test.js reads '_graph.scss':
 *       comments taken out, and a block found by its header, whole.
 */

import fs from 'fs';
import path from 'path';

//
// a partial's text, its comments taken out
//
function read(file) {
    return fs.readFileSync(path.resolve(__dirname, '../../../scss', file), 'utf8').replace(/\/\/.*$/gm, '');
}

const source = read('_navigation.scss');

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

describe('the switch', () => {
    const [toggle] = blocks(source, '.theme-toggle');
    const [hover] = toggle ? blocks(toggle, '&:hover') : [];

    it('is laid out by a rule of its own', () => {
        expect(toggle).toBeDefined();
    });

    it('is drawn at 1.5rem, the size of the site\'s other mui icons', () => {
        expect(toggle).toMatch(/font-size\s*:\s*1\.5rem\s*;/);
    });

    it('takes a 35px target: 0.5rem around 1.5rem, at the 14px root', () => {
        expect(toggle).toMatch(/padding\s*:\s*0\.5rem\s*;/);
    });

    it('keeps 1rem off what follows it, as the menu button keeps off the edge', () => {
        //
        // nearer, beside 'Log in' -- which has no outline of its own -- the
        // moon could pass for Login's icon
        //
        expect(toggle).toMatch(/margin-right\s*:\s*1rem\s*;/);
    });

    it('shows a wash behind it under the pointer, in the page\'s own ink', () => {
        expect(hover).toMatch(/background-color\s*:\s*rgba\(var\(--ink-rgb\),\s*0\.06\)\s*;/);
    });
});

describe('the switch on a black bar', () => {
    const [bar] = blocks(source, '.theme-toggle-bar');
    const [hover] = bar ? blocks(bar, '&:hover') : [];

    it('washes white under the pointer, since the bar is black in either theme', () => {
        //
        // the page's own ink is black by day, and would not show on the bar
        //
        expect(hover).toMatch(/background-color\s*:\s*rgba\(255,\s*255,\s*255,\s*0\.12\)\s*;/);
    });
});

describe('the phone\'s bar (#173)', () => {
    const variables = read('_variables.scss');
    const theme = read('_theme.scss');
    const [bar] = blocks(read('_navigation_anonymous.scss'), '.main-navigation.phone-header');
    const [panel] = bar ? blocks(bar, '.phone-menu') : [];

    it('is a very light gray by day, and a shade darker than the page by night', () => {
        expect(own(bar)).toMatch(/background-color\s*:\s*\$header-bar\s*;/);
        expect(theme).toMatch(/'header-bar'\s*:\s*\(\s*\$header-bar\s*,\s*\$dark-header-bar\s*\)/);
        expect(variables).toMatch(/\$header-bar\s*:\s*#f5f5f5\s*;/);
        expect(variables).toMatch(/\$dark-header-bar\s*:\s*#151515\s*;/);
    });

    it('is black nowhere, and the shared partial paints no bar black', () => {
        //
        // the signed-in header is still a black bar, but its own partial
        // paints it -- see '_navigation_authenticated.scss'
        //
        expect(bar).not.toMatch(/\bblack\b/);
        expect(source).not.toMatch(/background-color\s*:\s*black/);
    });

    it('drops a square menu in its own color, so the two are one surface', () => {
        expect(own(panel)).toMatch(/background-color\s*:\s*\$header-bar\s*;/);
        expect(panel).not.toMatch(/border-radius/);
    });

    it('names the page on screen in the rows\' dark by day and green by night, its arrow green (#175)', () => {
        const [link] = bar ? blocks(bar, '.phone-menu-link') : [];
        const [active] = link ? blocks(link, '&.active') : [];
        const [night] = active ? blocks(active, '@include dark') : [];
        const [arrow] = bar ? blocks(bar, '.phone-menu-link.active .phone-menu-arrow') : [];

        expect(own(active)).toMatch(/background-color\s*:\s*\$green-bar\s*;/);
        expect(own(active)).toMatch(/(^|[\s;{])color\s*:\s*\$gray-8\s*;/);
        expect(night).toMatch(/(^|[\s;{])color\s*:\s*\$green-6\s*;/);
        expect(arrow).toMatch(/(^|[\s;{])color\s*:\s*\$green-6\s*;/);
    });

});

describe('the phone\'s pinned header (#177)', () => {
    const anonymous = read('_navigation_anonymous.scss');
    const [pinned] = blocks(anonymous, '> .menu-container:has(.phone-header)');
    const [views] = blocks(anonymous, '.cube-rows');

    it('stays at the top of the screen, over every layer a page draws', () => {
        expect(pinned).toMatch(/position\s*:\s*sticky\s*;/);
        expect(pinned).toMatch(/(^|[\s;{])top\s*:\s*0\s*;/);
        expect(pinned).toMatch(/z-index\s*:\s*1020\s*;/);
    });

    it('is the phone\'s header alone: no other header a phone shows is pinned', () => {
        expect(anonymous.match(/position\s*:\s*sticky/g)).toHaveLength(1);
    });

    it('stops the views that scroll themselves into sight below it, not under it, the phone\'s rows too (#188)', () => {
        expect(anonymous).toMatch(/\.stream-layout,\s*\.data-listing,\s*\.cube-rows\s*\{/);
        expect(views).toMatch(/scroll-margin-top\s*:\s*calc\(57px \+ 1\.5rem\)\s*;/);
    });

    it('holds nothing else under it: the sunburst\'s column names went with it (#188)', () => {
        expect(anonymous).not.toMatch(/sunburst/);
    });
});

describe('the wide header\'s five pages (#378)', () => {
    const anonymous = read('_navigation_anonymous.scss');
    const [menu] = blocks(anonymous, '.menu-home-desktop .main-navigation-dropdown');
    const [toggle] = menu ? blocks(menu, '> .dropdown-toggle') : [];
    const [narrow] = blocks(anonymous, '@media (max-width: 767.98px)');

    //
    // the room at each side of a pill, in rem, out of a `padding: <y> <x>`
    //
    const sides = (text) => parseFloat(/padding\s*:\s*0\.5rem\s+([\d.]+)rem/.exec(text)[1]);

    it('gives a pill, and the Graph section\'s toggle beside it, half the room at its sides under 768px, where the five would take a third line', () => {
        const [pill] = blocks(source, 'a.main-navigation-large');

        expect(sides(pill)).toBe(1.5);
        expect(sides(toggle)).toBe(1.5);
        expect(narrow).toMatch(/\.menu-home-desktop a\.main-navigation-large,\s*\.menu-home-desktop \.main-navigation-dropdown > \.dropdown-toggle\s*\{/);
        expect(sides(narrow)).toBe(0.75);
    });

    it('moves the Graph section\'s menu as far left as its toggle\'s text, so its pages stay in line with it', () => {
        const [moved] = blocks(narrow, '.menu-home-desktop .main-navigation-dropdown .dropdown-menu');

        expect(moved).toMatch(/margin-left\s*:\s*-0\.75rem\s*;/);
        expect(sides(toggle) - sides(narrow)).toBe(0.75);
    });

    it('puts the pill whose menu is open over the ones after it, which are drawn over its menu otherwise', () => {
        const [pill] = blocks(read('style.scss'), '.border-oval-radius');
        const [open] = blocks(anonymous, '.menu-home-desktop .border-oval-radius:has(> .main-navigation-dropdown.show)');
        const layer = (text) => Number(/z-index\s*:\s*(-?\d+)\s*;/.exec(text)[1]);

        expect(layer(open)).toBeGreaterThan(layer(pill));
    });

    it('says so after the toggle\'s own rule, which is as specific and would win', () => {
        expect(anonymous.indexOf(narrow)).toBeGreaterThan(anonymous.indexOf(toggle));
    });
});

describe('the Login gray by night (#175, #177)', () => {
    const anonymous = read('_navigation_anonymous.scss');
    const variables = read('_variables.scss');
    const [mixin] = blocks(anonymous, '@mixin login-night');
    const rules = [
        ['the phone menu\'s Log in', blocks(anonymous, '.btn:not(.btn-primary)')[0]],
        ['the wide header\'s Log in', blocks(anonymous, '.menu-container a.btn.mn-2')[0]],
    ];

    it('is one gray: a #444 fill and a #5a5a5a border, with no gradient', () => {
        expect(own(mixin)).toMatch(/background-color\s*:\s*\$dark-gray-3\s*;/);
        expect(own(mixin)).toMatch(/background-image\s*:\s*none\s*;/);
        expect(own(mixin)).toMatch(/border-color\s*:\s*\$dark-gray-5\s*;/);
        expect(variables).toMatch(/\$dark-gray-3\s*:\s*#444\s*;/);
        expect(variables).toMatch(/\$dark-gray-5\s*:\s*#5a5a5a\s*;/);
    });

    it.each(rules)('is worn by %s, by night only', (name, rule) => {
        const [night] = blocks(rule, '@include dark');

        expect(night).toMatch(/@include login-night\s*;/);
        expect(own(rule)).not.toMatch(/login-night/);
    });
});

describe('the signed-in header\'s pages, on its black bar (#380)', () => {
    const signedIn = read('_navigation_authenticated.scss');
    const variables = read('_variables.scss');
    const [row] = blocks(signedIn, 'div.navbar-nav.site-links');
    const [links] = row ? blocks(row, '.dropdown-toggle') : [];
    const [folded] = blocks(signedIn, '.phone-menu-link');

    //
    // a color in '_variables.scss' as red, green and blue, and the ratio of two of
    // them as the web's own rule for readable text counts it, 21 at most
    //
    const color = (name) => {
        const [, hex] = new RegExp(`\\$${name}\\s*:\\s*#([0-9a-f]+)\\s*;`).exec(variables);
        const digits = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;

        return [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16));
    };
    const luminance = (rgb) => {
        const [r, g, b] = rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

        return (light + 0.05) / (dark + 0.05);
    };
    const BLACK = [0, 0, 0];
    const inked = (name) => new RegExp(`(^|[\\s;])color\\s*:\\s*\\$${name}\\s*;`);

    it('lights the page on screen in a green that reads on black, and the others light', () => {
        const [active] = blocks(links, '&.active');
        const [hover] = blocks(links, '&:hover');

        expect(own(active)).toMatch(inked('dark-green-6'));
        expect(contrast(color('dark-green-6'), BLACK)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(color('green-6'), BLACK)).toBeLessThan(4.5);

        expect(own(links)).toMatch(inked('header-font-color'));
        expect(own(hover)).toMatch(inked('header-font-color-hover'));
        expect(contrast(color('header-font-color'), BLACK)).toBeGreaterThanOrEqual(7);
    });

    it('names it in green in the folded menu too, 4.5:1 on the band behind it', () => {
        const [active] = blocks(folded, '&.active');
        const [, share] = /\$dark-green-bar\s*:\s*mix\(\$green-2,\s*\$dark-white-1,\s*(\d+)%\)\s*;/.exec(variables);
        const band = color('green-2').map((c, at) => (c * share + color('dark-white-1')[at] * (100 - share)) / 100);

        expect(own(active)).toMatch(/background-color\s*:\s*\$dark-green-bar\s*;/);
        expect(own(active)).toMatch(inked('dark-green-6'));
        expect(contrast(color('dark-green-6'), band)).toBeGreaterThanOrEqual(4.5);
    });

    it('takes no color that turns with the theme, since the bar is black in either', () => {
        //
        // a name in the ramp is the theme's -- see '_theme.scss' -- and by day a
        // dark one, which would not show here
        //
        const [list] = blocks(signedIn, '.site-list');
        const [arrow] = blocks(signedIn, '.phone-menu-arrow');

        [row, list, folded, arrow].forEach((rule) => {
            expect(rule).not.toMatch(/\$(white|gray|green)-(\d(?!-fixed)|bar)|--ink-rgb/);
        });
    });

    it('shows a keyboard where it is, on the bar and in the folded menu', () => {
        [links, folded].forEach((rule) => {
            expect(blocks(rule, '&:focus-visible')[0]).toMatch(/outline\s*:\s*2px solid \$focus\s*;/);
        });
    });

    it('keeps the five on one line', () => {
        const [line] = blocks(row, '> div');

        expect(line).toMatch(/display\s*:\s*flex\s*;/);
        expect(line).toMatch(/white-space\s*:\s*nowrap\s*;/);
        expect(line).not.toMatch(/flex-wrap/);
    });

    it('sets the Graph section\'s pages in line with the word their menu opens from', () => {
        const [menu] = blocks(row, '.dropdown-menu');
        const [, side] = /padding\s*:\s*0\s+([\d.]+)rem\s*;/.exec(own(links));

        expect(own(menu)).toMatch(new RegExp(`margin-left\\s*:\\s*${side}rem - \\$user-dropdown-item-side\\s*;`));
    });

    it('keeps the page on screen green in that menu, over the white of a link already visited', () => {
        //
        // the page on screen always is one, and the reader's own menu draws those
        // white by a rule this one has to outrank. A test page has visited nothing,
        // so no browser check shows it
        //
        const [green] = blocks(row, '.dropdown-menu a.dropdown-item.active');

        expect(signedIn).toMatch(/a\.dropdown-item:visited\s*\{/);
        expect(own(green)).toMatch(inked('dark-green-6'));
    });

    it('is over every layer a page draws, as the menus that open from it lie over the page', () => {
        const [wide] = blocks(signedIn, '.large-viewport');

        expect(blocks(wide, '> .menu-container')[0]).toMatch(/z-index\s*:\s*1020\s*;/);
    });

    it('gives a row of the folded menu 44px for a finger, at the 14px root', () => {
        const [, tall] = /min-height\s*:\s*([\d.]+)rem\s*;/.exec(own(folded));

        expect(tall * 14).toBeGreaterThanOrEqual(44);
    });
});
