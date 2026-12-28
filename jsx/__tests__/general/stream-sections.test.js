/**
 * stream-sections.test.js: the headings /stream groups its rows under (#346).
 *
 * Each stream sits under one heading, and the headings come in a fixed order. A
 * stream no section names still draws, under a trailing 'Other', rather than
 * dropping off the page; and a section with no rows draws no heading at all.
 * STREAMS lists the streams in the sections' order, so /data, which lists them
 * as /stream does, follows the headings too.
 *
 * The reader's own order is still one flat list, kept from before the headings:
 * a drag inside a section writes that section's new order back into the places
 * its streams held, and every other row keeps its place. Whatever that write is
 * handed, the order it gives back holds every row it held before.
 */

import {
    OTHER,
    STREAM_SECTIONS,
    SECTION_IDS,
    sectionOf,
    sectionsFor,
    placeSection,
} from '../../import/general/stream-sections.js';
import { STREAMS } from '../../import/general/stream-id.js';

//
// an order a reader saved before the headings, which spreads each section's rows
// among the others': the economy's at 0, 3 and 6, the stock market's at 1, 4 and
// 7, the SEC's at 5 and 8, and the weather at 2
//
const SAVED = [
    'rates', 'stock-split', 'us-national-weather', 'bls', 'stock-market', 'sec-companyfacts',
    'housing', 'stock-tickers', 'sec',
];

describe('the sections', () => {
    it('are the four headings /stream draws, in its order, each with its rows', () => {
        expect(STREAM_SECTIONS).toEqual([
            { id: 'stocks', label: 'Stock market', streams: ['stock-market', 'stock-tickers', 'daily-close', 'stock-split'] },
            { id: 'sec', label: 'SEC', streams: ['sec', 'sec-companyfacts'] },
            { id: 'economy', label: 'Economy', streams: ['bls', 'housing', 'rates'] },
            { id: 'weather', label: 'Weather', streams: ['us-national-weather'] },
        ]);
    });

    it('hold every stream the site lists, each in exactly one', () => {
        STREAMS.forEach((stream) => {
            expect(STREAM_SECTIONS.filter((section) => section.streams.includes(stream))).toHaveLength(1);
        });
    });

    it('list the streams in the order STREAMS does, so /data follows /stream', () => {
        //
        // /data draws no headings, but lists its streams in STREAMS order, as
        // /stream does: read one after another, the sections give that order
        //
        expect(STREAM_SECTIONS.flatMap((section) => section.streams)).toEqual(STREAMS);
    });

    it('go by the ids \'?fold=\' takes, with \'other\' last', () => {
        //
        // the address is read in any case and split on commas, so each id is one
        // lower-case word
        //
        expect(SECTION_IDS).toEqual(['stocks', 'sec', 'economy', 'weather', 'other']);
        expect(OTHER).toEqual({ id: 'other', label: 'Other' });
        SECTION_IDS.forEach((id) => {
            expect(id).toMatch(/^[a-z]+$/);
        });
    });
});

describe('sectionOf', () => {
    it.each([
        ['stock-market', 'stocks'],
        ['stock-tickers', 'stocks'],
        ['daily-close', 'stocks'],
        ['stock-split', 'stocks'],
        ['sec', 'sec'],
        ['sec-companyfacts', 'sec'],
        ['bls', 'economy'],
        ['housing', 'economy'],
        ['rates', 'economy'],
        ['us-national-weather', 'weather'],
    ])('puts %s under %s', (stream, id) => {
        expect(sectionOf(stream)).toBe(id);
    });

    it.each(['no-such-stream', '', 'stocks', 'weather', 'ncua/rates', 'constructor', '__proto__'])(
        'puts %p, which is no stream, under other',
        (name) => {
            //
            // a section's own id is not a stream, though the SEC's is its
            // stream's too; nor is a feed's series ('ncua/rates' is a feed of the
            // rates stream); nor a name an object lookup would have found
            //
            expect(sectionOf(name)).toBe('other');
        }
    );

    it.each([null, undefined, 42, {}, []])('puts %p, which is not a name, under other', (name) => {
        expect(sectionOf(name)).toBe('other');
    });
});

describe('sectionsFor', () => {
    it('draws the four sections for the streams the site lists, and no Other', () => {
        expect(sectionsFor(STREAMS)).toEqual(STREAM_SECTIONS);
    });

    it('splits a reader\'s order by section, each section\'s rows in the order it gave them', () => {
        //
        // the sections keep their own order, though the reader's begins with the
        // economy's rates
        //
        expect(sectionsFor(SAVED)).toEqual([
            { id: 'stocks', label: 'Stock market', streams: ['stock-split', 'stock-market', 'stock-tickers'] },
            { id: 'sec', label: 'SEC', streams: ['sec-companyfacts', 'sec'] },
            { id: 'economy', label: 'Economy', streams: ['rates', 'bls', 'housing'] },
            { id: 'weather', label: 'Weather', streams: ['us-national-weather'] },
        ]);
    });

    it('puts a stream the reader\'s order was saved without last in its section, not under Other', () => {
        //
        // EWY's daily close, in an order saved before the site had it: read back,
        // it joins at the end (see readOrder in listing-preference.js)
        //
        const sections = sectionsFor([...SAVED, 'daily-close']);

        expect(sections.map((section) => section.id)).toEqual(['stocks', 'sec', 'economy', 'weather']);
        expect(sections[0].streams).toEqual(['stock-split', 'stock-market', 'stock-tickers', 'daily-close']);
    });

    it('keeps a sorted list sorted inside each section, and the sections in their own order', () => {
        //
        // Z to A, which starts with the weather
        //
        const sections = sectionsFor([...STREAMS].sort().reverse());

        expect(sections.map((section) => section.id)).toEqual(['stocks', 'sec', 'economy', 'weather']);
        expect(sections.map((section) => section.streams)).toEqual([
            ['stock-tickers', 'stock-split', 'stock-market', 'daily-close'],
            ['sec-companyfacts', 'sec'],
            ['rates', 'housing', 'bls'],
            ['us-national-weather'],
        ]);
    });

    it('leaves out a section none of the streams belongs to', () => {
        expect(sectionsFor(['us-national-weather', 'bls'])).toEqual([
            { id: 'economy', label: 'Economy', streams: ['bls'] },
            { id: 'weather', label: 'Weather', streams: ['us-national-weather'] },
        ]);
    });

    it('puts a stream in no section under a trailing Other, in the order it is given', () => {
        //
        // a stream the site gains before a section names it still draws, last
        //
        const sections = sectionsFor(['new-stream', ...STREAMS, 'another-stream']);

        expect(sections.map((section) => section.id)).toEqual(['stocks', 'sec', 'economy', 'weather', 'other']);
        expect(sections[4]).toEqual({ id: 'other', label: 'Other', streams: ['new-stream', 'another-stream'] });
        expect(sectionsFor(['new-stream'])).toEqual([{ id: 'other', label: 'Other', streams: ['new-stream'] }]);
    });

    it('draws no section for an empty list, or for something that is not a list', () => {
        //
        // 'sec' too, a stream's id on its own: a string is not walked letter by
        // letter
        //
        [[], undefined, null, 'sec', {}].forEach((streams) => {
            expect(sectionsFor(streams)).toEqual([]);
        });
    });
});

describe('placeSection', () => {
    it('writes a section\'s new order into the places its streams held, and every other row keeps its own', () => {
        //
        // the economy's rows held 0, 3 and 6
        //
        expect(placeSection(SAVED, ['housing', 'rates', 'bls'])).toEqual([
            'housing', 'stock-split', 'us-national-weather', 'rates', 'stock-market', 'sec-companyfacts',
            'bls', 'stock-tickers', 'sec',
        ]);
    });

    it.each(STREAM_SECTIONS.map((section) => section.id))(
        'moves the %s section\'s rows among their own places, and no other row',
        (id) => {
            const moved = SAVED.filter((stream) => sectionOf(stream) === id).reverse();
            const placed = placeSection(SAVED, moved);

            expect(placed.filter((stream) => sectionOf(stream) === id)).toEqual(moved);
            SAVED.forEach((stream, index) => {
                if (sectionOf(stream) !== id) {
                    expect(placed[index]).toBe(stream);
                }
            });
        }
    );

    it('moves the whole list when handed every row', () => {
        const reversed = [...SAVED].reverse();

        expect(placeSection(SAVED, reversed)).toEqual(reversed);
    });

    it('hands back a new list, and leaves the one it was given as it was', () => {
        const order = [...SAVED];
        const placed = placeSection(order, ['housing', 'rates', 'bls']);

        expect(placed).not.toBe(order);
        expect(order).toEqual(SAVED);
    });

    //
    // an order without housing, and one with a second bls in housing's place. The
    // page reads back neither -- a saved repeat is read once, and a stream an
    // order lacks is added at its end -- but a write must not make either worse
    //
    const MISSING = SAVED.filter((stream) => stream !== 'housing');
    const DOUBLED = SAVED.map((stream) => (stream === 'housing' ? 'bls' : stream));

    it.each([
        ['a stream that is in no list', SAVED, ['no-such-stream', 'rates', 'bls']],
        ['a stream the order does not hold', MISSING, ['housing', 'rates', 'bls']],
        ['one stream twice', SAVED, ['housing', 'housing', 'rates']],
        ['one stream the order holds twice', [...SAVED, 'bls'], ['housing', 'rates', 'bls']],
        ['a stream the order does not hold, where it holds another twice', DOUBLED, ['no-such-stream', 'rates', 'bls']],
        ['one stream twice, where the order holds another twice', DOUBLED, ['rates', 'rates', 'bls']],
        ['a stream\'s id rather than a list', SAVED, 'rates'],
        ['an empty list', SAVED, []],
        ['nothing', SAVED, undefined],
    ])('leaves the order as it was when handed %s', (_, order, moved) => {
        const placed = placeSection(order, moved);

        expect(placed).toEqual(order);
        expect(placed).not.toBe(order);
    });

    it('hands back an empty order for one that is not a list', () => {
        [undefined, null, 'rates', {}].forEach((order) => {
            expect(placeSection(order, ['rates'])).toEqual([]);
        });
    });
});
