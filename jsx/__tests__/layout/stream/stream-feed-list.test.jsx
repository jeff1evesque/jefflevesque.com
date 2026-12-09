/**
 * stream-feed-list.test.jsx: a stream's feeds, under its graph when it is shown
 * on its own (#344).
 *
 * Housing lists its 12 feeds in two groups by cadence, Monthly (9) and Weekly
 * (3). Rates lists its 7 under a heading per source, 5 in all, each named by
 * its role. Each feed is a row of a table: its name as the row's header, its
 * cadence, its schedule, a strip of its own bars and its Health. A stream with
 * no feeds draws nothing.
 *
 * Note: the api's codes for the rates sources are the feeds' 'source' and the
 *       first part of their 'series', and are never shown -- held below.
 */

import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';

import StreamFeedList, { feedGroups } from '../../../import/layout/stream/stream-feed-list.jsx';
import StreamFocus from '../../../import/layout/stream/stream-focus.jsx';
import { STREAM_FEEDS, SOURCE_LABELS } from '../../../import/general/stream-feeds.js';
import { HOUSING, RATES } from '../../../import/general/stream-id.js';

const at = (d) => new Date(2026, 8, d);

function bars(records = 5) {
    return Array.from({ length: 10 }, (_, i) => ({
        start: at(11 + i),
        kind: 'reported',
        records: records + i,
        failed: 0,
        health: 1,
    }));
}

//
// a stream's feeds as the page hands them over: STREAM_FEEDS, each with its
// source's label, a schedule, bars and a Health
//
function feeds(stream, health = '100.00%') {
    return STREAM_FEEDS[stream].map((feed) => ({
        ...feed,
        sourceLabel: SOURCE_LABELS[feed.source],
        schedule: feed.feed === 'nmdb_rate' ? 'Mondays, 6:00 PM' : 'once a day, 6:00 PM',
        bars: bars(),
        figures: { health: health },
    }));
}

function draw(stream, props = {}) {
    return render(<StreamFeedList id={`stream-focus-${stream}`} feeds={feeds(stream)} rate='day' {...props} />);
}

//
// each group's heading, and the names of the feeds under it, in order
//
function groups() {
    return [...document.querySelectorAll('.stream-feeds-group')].map((group) => ({
        heading: group.querySelector('.stream-feeds-group-title').firstChild.textContent,
        feeds: [...group.querySelectorAll('.stream-feed-label')].map((label) => label.textContent),
    }));
}

const CODES = /\b(fed|fdic|cfpb|fhfa|ncua)\b/i;

describe('the housing feeds', () => {
    it('are headed Feeds, with their count', () => {
        draw(HOUSING);

        const section = screen.getByRole('region', { name: 'Feeds 12' });

        expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent('Feeds 12');
    });

    it('say what a cadence is, and what the bars are', () => {
        draw(HOUSING);

        expect(document.querySelector('.stream-feeds-note').textContent)
            .toBe('The cadence is how often the source posts new figures; each feed\'s bars are its runs.');
    });

    it('are 12 rows, Monthly (9) then Weekly (3)', () => {
        draw(HOUSING);

        expect(screen.getAllByRole('row', { name: /./ }).filter((row) => row.classList.contains('stream-feed')))
            .toHaveLength(12);
        expect(groups().map((group) => [group.heading, group.feeds.length]))
            .toEqual([['Monthly', 9], ['Weekly', 3]]);
        expect(groups()[1].feeds).toEqual(['For sale, weekly', 'Asking price, weekly', 'Price cuts, weekly']);
        expect([...document.querySelectorAll('.stream-feeds-group-count')].map((count) => count.textContent))
            .toEqual(['9', '3']);
    });

    it('keep a feed a month behind with the monthly ones', () => {
        draw(HOUSING);

        expect(groups()[0].feeds).toContain('Sale price');
        expect(screen.getByRole('rowheader', { name: 'Sale price' }).closest('tr'))
            .toHaveTextContent('monthly, a month behind');
    });

    it('are a table, each cell named by its column', () => {
        draw(HOUSING);

        const table = screen.getByRole('table', { name: 'Feeds 12' });

        //
        // the columns' own headers: the groups' headings are column headers
        // too, over every column, and are held below
        //
        expect(within(table).getAllByRole('columnheader')
            .filter((heading) => heading.getAttribute('scope') === 'col')
            .map((heading) => heading.textContent))
            .toEqual(['Feed', 'Cadence', 'Schedule', 'Runs', 'Health']);
        expect(within(table).getAllByRole('rowheader')).toHaveLength(12);

        const row = within(table).getByRole('rowheader', { name: 'Home value' }).closest('tr');
        const cells = within(row).getAllByRole('cell').map((cell) => cell.textContent);

        expect(cells[0]).toBe('monthly');
        expect(cells[1]).toBe('once a day, 6:00 PM');
        expect(cells[3]).toBe('100.00%');
    });

    it('draw each feed its own strip of bars, named by the feed', () => {
        draw(HOUSING);

        const row = screen.getByRole('rowheader', { name: 'Rent' }).closest('tr');
        const strip = within(row).getAllByRole('img');

        expect(strip).toHaveLength(10);
        expect(strip[0].getAttribute('aria-label')).toMatch(/^Rent, /);
        expect(row.querySelector('.stream-feed-bars')).not.toBeNull();
    });

    it('say what a feed\'s bar holds in their own line', () => {
        draw(HOUSING);

        const row = screen.getByRole('rowheader', { name: 'Rent' }).closest('tr');

        fireEvent.mouseEnter(within(row).getAllByRole('img')[0]);

        expect(document.querySelector('.stream-feeds .stream-rows-readout strong').textContent).toMatch(/^Rent, /);
    });

    it('open a bar as the graph does', () => {
        const onOpen = jest.fn();

        draw(HOUSING, { onOpen: onOpen });

        const row = screen.getByRole('rowheader', { name: 'Rent' }).closest('tr');

        fireEvent.click(within(row).getAllByRole('img')[2]);

        expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ start: at(13) }));
    });

    it('color a Health by the tone they are handed', () => {
        draw(HOUSING, { tone: (figure) => (figure === '100.00%' ? 'good' : null) });

        expect(document.querySelectorAll('.stream-feed-health.stream-focus-figure-good')).toHaveLength(12);
    });

    it('say n/a for a feed with no Health', () => {
        render(
            <StreamFeedList
                id='stream-focus-housing'
                feeds={feeds(HOUSING).map((feed) => ({ ...feed, figures: { health: null } }))}
                rate='day'
            />
        );

        expect([...document.querySelectorAll('.stream-feed-health')].every((cell) => cell.textContent === 'n/a'))
            .toBe(true);
    });
});

describe('the rates feeds', () => {
    it('are 7 rows under 5 source headings, named by role', () => {
        draw(RATES);

        expect(screen.getByRole('region', { name: 'Feeds 7' })).not.toBeNull();
        expect(groups()).toEqual([
            { heading: 'Central bank', feeds: ['Prime rate', 'Consumer credit terms'] },
            { heading: 'Deposit insurer', feeds: ['National deposit rates'] },
            {
                heading: 'Consumer finance regulator',
                feeds: ['Average prime offer rate, fixed', 'Average prime offer rate, adjustable'],
            },
            { heading: 'Housing finance agency', feeds: ['Mortgage rates'] },
            { heading: 'Credit union regulator', feeds: ['Credit union rates'] },
        ]);
    });

    it('head each source with a column-group header, which has no bars', () => {
        draw(RATES);

        const headings = screen.getAllByRole('columnheader').filter((heading) => heading.getAttribute('scope') === 'colgroup');

        expect(headings).toHaveLength(5);
        headings.forEach((heading) => {
            expect(heading.closest('tr').querySelector('.stream-bar-slot')).toBeNull();
        });
    });

    it('show no source code anywhere a reader or a screen reader meets', () => {
        draw(RATES);

        const section = document.querySelector('.stream-feeds');
        const labels = [...section.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label'));

        expect(section.textContent).not.toMatch(CODES);
        labels.forEach((label) => expect(label).not.toMatch(CODES));
    });

    it('fall back to the role, never the code, when no label is handed over', () => {
        render(
            <StreamFeedList
                id='stream-focus-rates'
                feeds={feeds(RATES).map(({ sourceLabel, ...feed }) => feed)}
                rate='day'
            />
        );

        expect(groups().map((group) => group.heading)).toEqual([
            'Central bank',
            'Deposit insurer',
            'Consumer finance regulator',
            'Housing finance agency',
            'Credit union regulator',
        ]);
        expect(document.querySelector('.stream-feeds').textContent).not.toMatch(CODES);
    });
});

describe('a stream with no feeds', () => {
    it.each([
        ['none', undefined],
        ['empty', []],
    ])('draws nothing (%s)', (_, given) => {
        const { container } = render(<StreamFeedList id='stream-focus-sec' feeds={given} rate='day' />);

        expect(container).toBeEmptyDOMElement();
    });
});

describe('feedGroups', () => {
    it('groups one source by cadence, Monthly before Weekly, and leaves an empty group out', () => {
        const only = [
            { series: 'housing/a', source: 'housing', label: 'A', cadence: 'weekly' },
            { series: 'housing/b', source: 'housing', label: 'B', cadence: 'weekly' },
        ];

        expect(feedGroups(only).map((group) => group.label)).toEqual(['Weekly']);
        expect(feedGroups(STREAM_FEEDS[HOUSING]).map((group) => group.feeds.length)).toEqual([9, 3]);
    });

    it('groups more than one source by source, in first-seen order', () => {
        expect(feedGroups(STREAM_FEEDS[RATES]).map((group) => [group.key, group.feeds.length]))
            .toEqual([['fed', 2], ['fdic', 1], ['cfpb', 2], ['fhfa', 1], ['ncua', 1]]);
    });
});

describe('StreamFocus with feeds', () => {
    function row(stream) {
        return {
            stream: stream,
            name: 'A stream',
            status: 'done',
            bars: bars(),
            figures: { health: '100.00%', coverage: '95.00%', total: '4,214' },
        };
    }

    it('lists them under its graph', () => {
        render(<StreamFocus row={row(HOUSING)} rate='day' feeds={feeds(HOUSING)} />);

        const focus = document.querySelector('.stream-focus');
        const list = focus.querySelector('.stream-feeds');

        expect(list).not.toBeNull();
        expect(focus.querySelector('.stream-focus-body').compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING)
            .toBeTruthy();
        expect(focus.querySelectorAll('.stream-feed')).toHaveLength(12);
    });

    it('sets them last in its own column, where a phone\'s order reaches them -- see \'.stream-focus .stream-feeds\' in \'_stream.scss\'', () => {
        render(<StreamFocus row={row(HOUSING)} rate='day' feeds={feeds(HOUSING)} />);

        const focus = document.querySelector('.stream-focus');

        expect(focus.querySelector('.stream-feeds').parentElement).toBe(focus);
        expect(focus.lastElementChild).toHaveClass('stream-feeds');
    });

    it('colors each feed\'s Health as it colors its own', () => {
        const given = feeds(RATES).map((feed, index) => ({ ...feed, figures: { health: index === 0 ? '80.00%' : '99.00%' } }));

        render(<StreamFocus row={row(RATES)} rate='day' feeds={given} />);

        const cells = [...document.querySelectorAll('.stream-feed-health')];

        expect(cells[0]).toHaveClass('stream-focus-figure-bad');
        expect(cells.slice(1).every((cell) => cell.classList.contains('stream-focus-figure-good'))).toBe(true);
    });

    it.each([
        ['no feeds', undefined],
        ['empty feeds', []],
    ])('draws no list with %s', (_, given) => {
        render(<StreamFocus row={row('sec')} rate='day' feeds={given} />);

        expect(document.querySelector('.stream-feeds')).toBeNull();
    });
});
