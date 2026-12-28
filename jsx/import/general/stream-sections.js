/**
 * stream-sections.js: the headings /stream groups its rows under (#346).
 *
 * The streams come from four areas: the stock market, the SEC, the economy and
 * the weather. /stream draws each area under a heading of its own, which folds
 * the whole section away. A section groups its rows and sums nothing: each row
 * keeps its own bars and its own figures.
 *
 * Note: sections, rather than one row for the stock market and one for the
 *       SEC, the way housing and rates are one row for all their feeds (#344).
 *       Their feeds share a stream, a schedule's shape and an api; these
 *       streams do not. They run on schedules from every minute to once a day,
 *       so a summed bar would add a minute's count to a day's, and a schedule
 *       made of them all would call nearly every slot due. Each is its own
 *       stream in the performance api, with its own report.
 *
 * Note: STREAMS in stream-id.js lists the streams in this order, so /data,
 *       which lists them as /stream does, follows the sections too.
 */

import {
    STOCK_MARKET,
    STOCK_TICKERS,
    DAILY_CLOSE,
    STOCK_SPLIT,
    SEC,
    SEC_COMPANYFACTS,
    BLS,
    HOUSING,
    RATES,
    US_NATIONAL_WEATHER,
} from './stream-id.js';

//
// the section a stream in no other one falls into: drawn last, and only while
// it has a row
//
export const OTHER = { id: 'other', label: 'Other' };

//
// the sections in the order the page draws them, each with its streams in the
// page's own order
//
export const STREAM_SECTIONS = [
    { id: 'stocks', label: 'Stock market', streams: [STOCK_MARKET, STOCK_TICKERS, DAILY_CLOSE, STOCK_SPLIT] },
    { id: 'sec', label: 'SEC', streams: [SEC, SEC_COMPANYFACTS] },
    { id: 'economy', label: 'Economy', streams: [BLS, HOUSING, RATES] },
    { id: 'weather', label: 'Weather', streams: [US_NATIONAL_WEATHER] },
];

//
// every id a section goes by, 'other' last: the ids '?fold=' may name
//
export const SECTION_IDS = [...STREAM_SECTIONS.map((section) => section.id), OTHER.id];

/**
 * the id of the section `stream` belongs to, or 'other' when it is in none.
 */
export function sectionOf(stream) {
    const found = STREAM_SECTIONS.find((section) => section.streams.includes(stream));

    return found ? found.id : OTHER.id;
}

/**
 * the sections in their order, each as `{ id, label, streams }` with those of
 * `streams` that belong to it, in the order `streams` gives them. A section
 * none of them belongs to is left out, and 'Other' comes last, only when one of
 * them is in no section.
 */
export function sectionsFor(streams) {
    const given = Array.isArray(streams) ? streams : [];

    return [...STREAM_SECTIONS, OTHER]
        .map((section) => ({
            id: section.id,
            label: section.label,
            streams: given.filter((stream) => sectionOf(stream) === section.id),
        }))
        .filter((section) => section.streams.length > 0);
}

/**
 * `order` with `moved`, one section's streams in a new order, written back into
 * the places those streams held in it. Every other stream keeps its place, so
 * one array still holds the reader's order of every row -- see writeOrder in
 * listing-preference.js.
 *
 * Note: `moved` has to be the streams of `order` it names, rearranged. Anything
 *       else -- a stream `order` does not hold, one missing, one twice -- leaves
 *       `order` as it was, rather than losing a row from it.
 */
export function placeSection(order, moved) {
    const whole = Array.isArray(order) ? order : [];
    const section = Array.isArray(moved) ? moved : [];
    const slots = [];

    whole.forEach((stream, index) => {
        if (section.includes(stream)) {
            slots.push(index);
        }
    });

    //
    // a place for each of `moved`, none named twice and each one `order` holds.
    // Counting places alone is not enough: an order holding one stream twice has
    // a place to spare, which a stream it does not hold would take
    //
    if (slots.length !== section.length
        || new Set(section).size !== section.length
        || section.some((stream) => !whole.includes(stream))) {
        return [...whole];
    }

    const placed = [...whole];

    slots.forEach((slot, index) => {
        placed[slot] = section[index];
    });

    return placed;
}
