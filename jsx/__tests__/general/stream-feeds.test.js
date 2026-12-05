/**
 * stream-feeds.test.js: the feeds a stream opens into on /stream (#344).
 *
 * Each feed's 'series' is the name the performance api answers it under when
 * asked for one series per feed ('Group=feed'), so a series spelled wrong here
 * is a sub-row that never draws a bar, and one left out is a feed silently
 * dropped from its row's total. And the page names its rates sources by their
 * role: the api's own source codes are values to match on, never text to show.
 */

import {
    STREAM_FEEDS,
    SOURCE_LABELS,
    hasFeeds,
    streamFeeds,
    feedSeries,
    feedsBySource,
} from '../../import/general/stream-feeds.js';
import { HOUSING, RATES, STREAMS } from '../../import/general/stream-id.js';

describe('STREAM_FEEDS', () => {
    it('opens the housing market and consumer rates, and no other stream', () => {
        expect(Object.keys(STREAM_FEEDS).sort()).toEqual([HOUSING, RATES].sort());
        STREAMS.forEach((stream) => {
            expect(hasFeeds(stream)).toBe(stream === HOUSING || stream === RATES);
        });
    });

    it('holds 12 housing feeds and 7 rates feeds', () => {
        expect(STREAM_FEEDS[HOUSING]).toHaveLength(12);
        expect(STREAM_FEEDS[RATES]).toHaveLength(7);
    });

    it('names each series \'<source>/<feed>\', from its own source and feed', () => {
        Object.values(STREAM_FEEDS).flat().forEach((f) => {
            expect(f.series).toBe(`${f.source}/${f.feed}`);
            expect(f.series).toMatch(/^[a-z]+\/[a-z_]+$/);
        });
    });

    it('names no series twice, across both streams', () => {
        const series = Object.values(STREAM_FEEDS).flat().map((f) => f.series);

        expect(new Set(series).size).toBe(series.length);
    });

    it('holds the housing feeds the datalake answers, monthly then weekly', () => {
        expect(STREAM_FEEDS[HOUSING].map((f) => f.feed)).toEqual([
            'home_value', 'home_value_forecast', 'for_sale', 'asking_price', 'price_cuts',
            'new_listings', 'rent', 'sale_price', 'days_to_pending',
            'for_sale_weekly', 'asking_price_weekly', 'price_cuts_weekly',
        ]);
        STREAM_FEEDS[HOUSING].forEach((f) => {
            expect(f.source).toBe('housing');
        });
    });

    it('holds the rates feeds the datalake answers, under their sources', () => {
        expect(STREAM_FEEDS[RATES].map((f) => f.series)).toEqual([
            'fed/prime_rate', 'fed/consumer_credit_terms', 'fdic/national_rates',
            'cfpb/apor_fixed', 'cfpb/apor_adjustable', 'fhfa/nmdb_rate', 'ncua/rates',
        ]);
    });

    it('gives every feed a label and a cadence', () => {
        Object.values(STREAM_FEEDS).flat().forEach((f) => {
            expect(typeof f.label).toBe('string');
            expect(f.label.length).toBeGreaterThan(0);
            expect(typeof f.cadence).toBe('string');
            expect(f.cadence.length).toBeGreaterThan(0);
        });
    });
});

describe('streamFeeds and feedSeries', () => {
    it('list a stream\'s feeds, and their series, in the order the sub-rows draw', () => {
        expect(streamFeeds(RATES)).toBe(STREAM_FEEDS[RATES]);
        expect(feedSeries(HOUSING)).toEqual(STREAM_FEEDS[HOUSING].map((f) => f.series));
        expect(feedSeries(HOUSING)[0]).toBe('housing/home_value');
        expect(feedSeries(RATES)[6]).toBe('ncua/rates');
    });

    it('list nothing for a stream that does not open', () => {
        ['bls', 'sec', 'stock-market', 'nosuchstream', 'constructor', '__proto__'].forEach((stream) => {
            expect(hasFeeds(stream)).toBe(false);
            expect(streamFeeds(stream)).toEqual([]);
            expect(feedSeries(stream)).toEqual([]);
        });
    });
});

describe('feedsBySource', () => {
    it('groups the rates feeds under their five sources, in the order they are listed', () => {
        const groups = feedsBySource(RATES);

        expect(groups.map((g) => g.source)).toEqual(['fed', 'fdic', 'cfpb', 'fhfa', 'ncua']);
        expect(groups.map((g) => g.feeds.length)).toEqual([2, 1, 2, 1, 1]);
        groups.forEach((g) => {
            g.feeds.forEach((f) => {
                expect(f.source).toBe(g.source);
            });
        });
    });

    it('keeps every rates feed, each under one source', () => {
        const grouped = feedsBySource(RATES).flatMap((g) => g.feeds);

        expect(grouped).toHaveLength(7);
        expect(new Set(grouped).size).toBe(7);
    });

    it('puts the housing feeds under one source, which draws no heading', () => {
        const groups = feedsBySource(HOUSING);

        expect(groups).toHaveLength(1);
        expect(groups[0].source).toBe('housing');
        expect(groups[0].feeds).toHaveLength(12);
    });

    it('labels each source from SOURCE_LABELS', () => {
        [...feedsBySource(HOUSING), ...feedsBySource(RATES)].forEach((g) => {
            expect(g.label).toBe(SOURCE_LABELS[g.source]);
        });
    });

    it('groups nothing for a stream that does not open', () => {
        expect(feedsBySource('bls')).toEqual([]);
    });
});

describe('the labels shown', () => {
    //
    // the api's source codes are its values, not the page's words: a source is
    // shown by its role, and no label a reader sees is a raw code
    //
    const CODES = Object.values(STREAM_FEEDS).flat().map((f) => f.source);

    it('label every source a feed comes from', () => {
        new Set(CODES).forEach((code) => {
            expect(typeof SOURCE_LABELS[code]).toBe('string');
        });
    });

    it('show no source code as a source heading or a feed label', () => {
        const shown = [
            ...Object.values(SOURCE_LABELS),
            ...Object.values(STREAM_FEEDS).flat().map((f) => f.label),
        ];

        shown.forEach((label) => {
            CODES.forEach((code) => {
                expect(label.toLowerCase()).not.toBe(code);
            });
        });
    });

    it('name no rates source by its code, even within a longer label', () => {
        const shown = [
            ...Object.values(SOURCE_LABELS),
            ...Object.values(STREAM_FEEDS).flat().map((f) => f.label),
        ];

        shown.forEach((label) => {
            ['fed', 'fdic', 'cfpb', 'fhfa', 'ncua'].forEach((code) => {
                expect(label.toLowerCase()).not.toMatch(new RegExp(`\\b${code}\\b`));
            });
        });
    });

    it('show no raw feed name either', () => {
        Object.values(STREAM_FEEDS).flat().forEach((f) => {
            expect(f.label).not.toBe(f.feed);
            expect(f.label).not.toMatch(/_/);
        });
    });
});
