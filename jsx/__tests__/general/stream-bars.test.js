/**
 * stream-bars.test.js: one stream's window as a row of bars.
 *
 * Each bar is asked two questions: did the interval carry rows, and was a run due
 * in it. The answers are pinned against a fixed 'now' -- Wednesday 2026-09-30,
 * noon -- so the window is the same twenty days, or sixty minutes, on every run.
 *
 * Note: the rows are bucketed on LOCAL getters and the schedules are read in
 *       eastern, so every date here depends on the TZ pin in jest.config.js. They
 *       are written as local times for that reason.
 */

import RAN_KEY from '../../import/general/ran-key.js';
import THROUGHPUT_KEY from '../../import/general/throughput-key.js';
import {
    streamBars,
    barWhen,
    barSummary,
    scheduleLabel,
    rowTotals,
} from '../../import/general/stream-bars.js';
import { feedSeries } from '../../import/general/stream-feeds.js';
import { fillMissingIntervals } from '../../import/general/ingest-gaps.js';

const FIELD = 'window_start';
const NOW = new Date(2026, 8, 30, 12, 0, 0);

//
// an aggregated row, as toggleChartScale leaves it: one series and its throughput
//
function row(source, date, records, throughput = records) {
    return {
        [FIELD]: date,
        [source]: records,
        [`${source}${THROUGHPUT_KEY}`]: throughput,
    };
}

//
// the bar that starts at `date`
//
function barAt(bars, date) {
    return bars.find((bar) => bar.start.valueOf() === date.valueOf());
}

const day = (d) => new Date(2026, 8, d);

describe('the bars of a weekday stream, by the day', () => {
    //
    // sec runs on weekdays. Its report carries the 14th, 15th and 17th and the
    // 29th: the 16th is a weekday it missed, the weekends are none of its business,
    // the 11th is older than its first row, and the 30th is still filling.
    //
    const rows = [
        row('sec', day(14), 120),
        row('sec', day(15), 90, 100),
        row('sec', day(17), 40),
        row('sec', day(29), 60),
    ];
    const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], NOW);

    it('draws one bar per day of the twenty-day window, oldest first', () => {
        expect(bars).toHaveLength(20);
        expect(bars[0].start).toEqual(day(11));
        expect(bars[19].start).toEqual(day(30));
    });

    it('draws a day that reported as its records, what failed, and its health', () => {
        expect(barAt(bars, day(15))).toEqual({
            start: day(15),
            kind: 'reported',
            records: 90,
            failed: 10,
            health: 0.9,
        });
        expect(barAt(bars, day(14)).failed).toBe(0);
        expect(barAt(bars, day(14)).health).toBe(1);
    });

    it('draws a weekday that reported nothing as missed', () => {
        expect(barAt(bars, day(16)).kind).toBe('missed');
    });

    it('draws a weekend as not scheduled', () => {
        expect(barAt(bars, day(19)).kind).toBe('off');
        expect(barAt(bars, day(20)).kind).toBe('off');
    });

    it('does not call a day older than the first row missed', () => {
        //
        // a stream whose report only reaches back so far would otherwise draw every
        // day before it as an outage -- see missingIntervals
        //
        expect(barAt(bars, day(11)).kind).toBe('pending');
    });

    it('does not call the day still filling missed', () => {
        expect(barAt(bars, day(30)).kind).toBe('pending');
    });
});

describe('a federal holiday, by the day (#241)', () => {
    //
    // Columbus Day, Monday 2026-10-12: EDGAR took no filings, so the sec stream
    // brought nothing that day. Tuesday the 13th, a workday, brought nothing too
    //
    const oct = (d) => new Date(2026, 9, d);
    const rows = [
        row('sec', oct(8), 120),
        row('sec', oct(9), 110),
        row('sec', oct(14), 130),
    ];
    const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], new Date(2026, 9, 15, 12));

    it('draws the holiday as not scheduled, not missed', () => {
        expect(barAt(bars, oct(12)).kind).toBe('off');
    });

    it('names the holiday on its bar, and on neither of the weekend\'s (#261)', () => {
        expect(barAt(bars, oct(12))).toEqual({ start: oct(12), kind: 'off', holiday: 'Columbus Day' });
        expect(barAt(bars, oct(10))).not.toHaveProperty('holiday');
        expect(barAt(bars, oct(11))).not.toHaveProperty('holiday');
    });

    it('still draws a workday that brought nothing as missed', () => {
        expect(barAt(bars, oct(13)).kind).toBe('missed');
    });
});

describe('the company facts, by the day (#211)', () => {
    //
    // the sec report's second series, one run a day at 23:15 eastern, Monday to
    // Saturday, from Sunday 2026-10-04. A window ending Saturday the 17th: runs on
    // the 5th to the 10th, none on the 12th, and the 13th to the 17th
    //
    const NOW_FACTS = new Date(2026, 9, 17, 23, 30);
    const night = (d) => new Date(2026, 9, d);
    const rows = [5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 17].map((d) => row('companyfacts', night(d), d === 10 ? 500 : 6));
    const bars = streamBars(rows, 'sec-companyfacts', 'day', FIELD, ['companyfacts'], NOW_FACTS);

    it('draws each daily run as the companies it fetched', () => {
        expect(barAt(bars, night(5))).toEqual({ start: night(5), kind: 'reported', records: 6, failed: 0, health: 1 });
        expect(barAt(bars, night(10)).records).toBe(500);
    });

    it('draws a weekday without a run as missed: a failed run writes no row', () => {
        expect(barAt(bars, night(12)).kind).toBe('missed');
    });

    it('draws a Sunday as not scheduled', () => {
        expect(barAt(bars, night(11)).kind).toBe('off');
    });

    it('calls nothing before the schedule began due, rather than missed or pending', () => {
        expect(bars[0].start).toEqual(new Date(2026, 8, 28));
        bars.filter((bar) => bar.start < night(4)).forEach((bar) => {
            expect({ start: bar.start, kind: bar.kind }).toEqual({ start: bar.start, kind: 'off' });
        });
    });

    it('marks no gap between its daily runs, as the filings\' five minutes would', () => {
        //
        // graded on the filings' schedule, a day of the company facts holds one
        // run where twelve an hour were due. On its own, the days it ran are
        // reports, and the one day it did not is the only miss
        //
        expect(bars.filter((bar) => bar.kind === 'missed').map((bar) => bar.start)).toEqual([night(12)]);
    });

    it('reads the company facts\' series alone, not the filings\'', () => {
        const mixed = [...rows, row('sec', night(12), 292)];
        const drawn = streamBars(mixed, 'sec-companyfacts', 'day', FIELD, ['companyfacts'], NOW_FACTS);

        expect(barAt(drawn, night(12)).kind).toBe('missed');
    });
});

describe('a row that carried nothing', () => {
    it('is not read as a report, so a zeroed day is still missed', () => {
        //
        // the page zeroes every missing interval before the bars see it -- see
        // fillMissingIntervals -- and a zeroed row must not answer that it arrived
        //
        const rows = [
            row('sec', day(14), 120),
            row('sec', day(15), 0, 0),
            row('sec', day(16), 50),
        ];

        expect(barAt(streamBars(rows, 'sec', 'day', FIELD, ['sec'], NOW), day(15)).kind).toBe('missed');
    });

    it('is not read as a quiet run either, where the page drew the row in for a gap (#382)', () => {
        //
        // a run that found nothing new leaves a zero too, and stream-callback.test.jsx
        // reads one from a report's text. This zero is the page's own
        //
        const rows = fillMissingIntervals(
            [row('sec', day(14), 120), row('sec', day(16), 50)], 'sec', 'day', FIELD, ['sec'], NOW
        );
        const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], NOW);

        expect(rows.map((item) => item[FIELD])).toContainEqual(day(15));
        expect(barAt(bars, day(15)).kind).toBe('missed');
        expect(bars.map((bar) => bar.kind)).not.toContain('quiet');
    });

    it('skips a row whose date never parsed', () => {
        const rows = [
            row('sec', day(14), 120),
            { [FIELD]: new Date('not a date'), sec: 5, [`sec${THROUGHPUT_KEY}`]: 5 },
            { [FIELD]: 'a string', sec: 5, [`sec${THROUGHPUT_KEY}`]: 5 },
            null,
        ];
        const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], NOW);

        expect(bars.filter((bar) => bar.kind === 'reported')).toHaveLength(1);
    });

    it('counts a series that is not a number as nothing', () => {
        const rows = [{ [FIELD]: day(14), sec: 'lots', [`sec${THROUGHPUT_KEY}`]: 10 }];

        expect(barAt(streamBars(rows, 'sec', 'day', FIELD, ['sec'], NOW), day(14)).records).toBe(0);
    });
});

describe('an interval where nothing succeeded (#239)', () => {
    //
    // the S&P 500 at 10:00 on Monday 2026-09-28: its token refresh failed and no
    // quote was fetched, so both series' rows carry nothing that succeeded and
    // everything the run was due to bring as failed. 10:20 brought it all, and
    // 10:40 carried nothing
    //
    const MONDAY = (hour, minute = 0) => new Date(2026, 8, 28, hour, minute);
    const DUE = { options: 518076, price: 503 };

    //
    // the two series in one row, as toggleChartScale leaves it: what succeeded
    // of each, and what each was due to bring, `runs` times over
    //
    function quotes(date, options, price, runs = 1) {
        return {
            [FIELD]: date,
            options: options,
            price: price,
            [`options${THROUGHPUT_KEY}`]: runs * DUE.options,
            [`price${THROUGHPUT_KEY}`]: runs * DUE.price,
        };
    }

    const SERIES = ['options', 'price'];
    const rows = [quotes(MONDAY(10), 0, 0), quotes(MONDAY(10, 20), DUE.options, DUE.price)];
    const bars = streamBars(rows, 'stock-market', 'minute', FIELD, SERIES, MONDAY(10, 59));

    it('draws a run that brought nothing as failed, with what failed and no health', () => {
        expect(barAt(bars, MONDAY(10))).toEqual({
            start: MONDAY(10),
            kind: 'failed',
            records: 0,
            failed: 518579,
            health: 0,
        });
    });

    it('keeps a run that brought something a report, with what it lost', () => {
        const lost = streamBars(
            [quotes(MONDAY(10, 20), DUE.options, 400)], 'stock-market', 'minute', FIELD, SERIES, MONDAY(10, 59)
        );

        expect(barAt(bars, MONDAY(10, 20))).toEqual({
            start: MONDAY(10, 20),
            kind: 'reported',
            records: 518579,
            failed: 0,
            health: 1,
        });
        expect(barAt(lost, MONDAY(10, 20))).toMatchObject({ kind: 'reported', records: 518476, failed: 103 });
    });

    it('still draws a run that carried no rows as missed', () => {
        expect(barAt(bars, MONDAY(10, 40)).kind).toBe('missed');
    });

    it('draws an hour whose every run failed as failed, and one with any good run as a report', () => {
        const hours = streamBars(
            [quotes(MONDAY(10), 0, 0, 3), quotes(MONDAY(11), 2 * DUE.options, 2 * DUE.price, 3)],
            'stock-market', 'hour', FIELD, SERIES, MONDAY(15, 30)
        );

        expect(barAt(hours, MONDAY(10))).toMatchObject({ kind: 'failed', failed: 3 * 518579 });
        expect(barAt(hours, MONDAY(11))).toMatchObject({ kind: 'reported', records: 2 * 518579, failed: 518579 });
    });

    it('draws a day whose every run failed as failed', () => {
        const days = streamBars([row('sec', day(14), 120), row('sec', day(15), 0, 40)], 'sec', 'day', FIELD, ['sec'], NOW);

        expect(barAt(days, day(15))).toMatchObject({ kind: 'failed', records: 0, failed: 40 });
    });

    it('draws a five minute stream\'s run that brought nothing where it ran, and its window\'s other minutes between runs', () => {
        //
        // weather's run lands at :02 past. The one in 11:10's window brought
        // nothing: it is not a miss at 11:10 as well, while 11:15's, which never
        // landed, is
        //
        const minutes = streamBars(
            [row('weather', new Date(2026, 8, 30, 11, 7), 9), row('weather', new Date(2026, 8, 30, 11, 12), 0, 9)],
            'us-national-weather', 'minute', FIELD, ['weather'], NOW
        );
        const at = (minute) => barAt(minutes, new Date(2026, 8, 30, 11, minute)).kind;

        expect([at(10), at(12), at(15)]).toEqual(['between', 'failed', 'missed']);
    });
});

describe('a stream with more than one series', () => {
    it('sums them into one bar', () => {
        const rows = [{
            [FIELD]: day(29),
            options: 30,
            price: 12,
            [`options${THROUGHPUT_KEY}`]: 30,
            [`price${THROUGHPUT_KEY}`]: 14,
        }];
        const bar = barAt(streamBars(rows, 'stock-market', 'day', FIELD, ['options', 'price'], NOW), day(29));

        expect(bar.records).toBe(42);
        expect(bar.failed).toBe(2);
    });
});

describe('the bars by the minute', () => {
    //
    // us-national-weather runs 'rate(5 minutes)', so its run lands anywhere in its
    // five minutes: here at :02 past, in the window's 11:02 and 11:07. The minute
    // its window opens on carries nothing and is not a miss.
    //
    const rows = [
        row('weather', new Date(2026, 8, 30, 11, 2), 8),
        row('weather', new Date(2026, 8, 30, 11, 7), 9),
    ];
    const bars = streamBars(rows, 'us-national-weather', 'minute', FIELD, ['weather'], NOW);
    const at = (minute) => barAt(bars, new Date(2026, 8, 30, 11, minute));

    it('draws one bar per minute of the sixty-minute window', () => {
        expect(bars).toHaveLength(60);
    });

    it('draws the minute a run landed in', () => {
        expect(at(2).kind).toBe('reported');
        expect(at(7).records).toBe(9);
    });

    it('draws the minute its window opens on as between runs, not missed', () => {
        expect(at(5).kind).toBe('between');
    });

    it('draws a minute no run was due in as not scheduled', () => {
        expect(at(3).kind).toBe('off');
    });

    it('draws a window whose run never landed as missed', () => {
        expect(at(10).kind).toBe('missed');
    });
});

describe('a window that has ended (#159)', () => {
    //
    // 'now' is where the window ends and 'clock' the present. Asked for after
    // the window has ended, its last day is no longer filling: a weekday with
    // nothing is a miss, where in the window ending now it waits
    //
    const END = new Date(2026, 8, 29, 23, 59, 59, 999);
    const CLOCK = new Date(2026, 9, 5, 9, 0);
    const rows = [row('sec', day(14), 120), row('sec', day(15), 90, 100)];

    it('draws the last day as missed once the clock has left it', () => {
        const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], END, CLOCK);

        expect(bars[bars.length - 1].start).toEqual(day(29));
        expect(bars[bars.length - 1].kind).toBe('missed');
    });

    it('leaves it pending while the clock is still in it', () => {
        const bars = streamBars(rows, 'sec', 'day', FIELD, ['sec'], END);

        expect(bars[bars.length - 1].kind).toBe('pending');
    });
});

describe('a rate it has no window for', () => {
    it('draws nothing', () => {
        expect(streamBars([], 'sec', 'second', FIELD, ['sec'], NOW)).toEqual([]);
        expect(streamBars([], 'sec', undefined, FIELD, ['sec'], NOW)).toEqual([]);
    });
});

describe('a stream with no schedule', () => {
    it('draws its rows and calls nothing else due', () => {
        const bars = streamBars([row('x', day(29), 3)], 'no-such-stream', 'day', FIELD, ['x'], NOW);

        expect(barAt(bars, day(29)).kind).toBe('reported');
        expect(bars.filter((bar) => bar.kind !== 'reported').every((bar) => bar.kind === 'off')).toBe(true);
    });

    it('draws every interval of the window when there are no rows at all', () => {
        expect(streamBars(null, 'sec', 'hour', FIELD, ['sec'], NOW)).toHaveLength(24);
    });
});

describe('when a bar was', () => {
    const start = new Date(2026, 8, 30, 15, 5);

    it.each([
        ['month', 'September 2026'],
        ['day', 'Wed, Sep 30'],
        ['hour', 'Wed, Sep 30, 3 PM'],
        ['minute', 'Wed, Sep 30, 3:05 PM'],
    ])('is said to the %s', (rate, said) => {
        //
        // newer ICU puts a narrow no-break space before the AM or PM
        //
        expect(barWhen(start, rate).replace(/\u202f/g, ' ')).toBe(said);
    });

    it('is said in full for a rate it does not know', () => {
        expect(barWhen(start, 'second')).toBe(start.toLocaleString('en-US', {}));
    });
});

describe('what a bar says of itself', () => {
    it('counts the records of a bar that reported', () => {
        expect(barSummary({ kind: 'reported', records: 1234, failed: 0, health: 1 })).toBe('1,234 records');
        expect(barSummary({ kind: 'reported', records: 1, failed: 0, health: 1 })).toBe('1 record');
    });

    it('says what failed, and the health that leaves', () => {
        expect(barSummary({ kind: 'reported', records: 90, failed: 10, health: 0.9 }))
            .toBe('90 records, 10 failed (health 90%)');
    });

    it('says a run that brought nothing failed, and how many, so it is not taken for a miss (#239)', () => {
        expect(barSummary({ kind: 'failed', records: 0, failed: 518579, health: 0 }))
            .toBe('Failed: 518,579 failed, nothing succeeded');
    });

    it('says which holiday a bar is not scheduled for (#261)', () => {
        expect(barSummary({ kind: 'off', holiday: 'Columbus Day' })).toBe('Not scheduled: Columbus Day');
        expect(barSummary({ kind: 'off' })).toBe('Not scheduled');
    });

    it.each([
        ['quiet', 'Ran, nothing new'],
        ['missed', 'Missed: a run was due, and nothing reported'],
        ['between', 'Between runs: the run due here landed in another minute'],
        ['off', 'Not scheduled'],
        ['pending', 'Nothing reported yet'],
        ['something else', ''],
    ])('says what a bar of kind %s is', (kind, said) => {
        expect(barSummary({ kind })).toBe(said);
    });
});

describe('how often a stream runs', () => {
    it.each([
        ['stock-market', 'weekdays, every 20 min'],
        ['stock-tickers', 'weekdays, every minute'],
        ['daily-close', 'weekdays, twice a day'],
        ['stock-split', 'weekdays, once a day'],
        ['bls', 'once a day'],
        ['sec', 'weekdays, every 5 min'],
        ['sec-companyfacts', 'Mon-Sat, once a day'],
        ['us-national-weather', 'daily, every 5 min'],
        ['housing', 'once a day'],
        ['rates', 'once a day'],
        ['no-such-stream', ''],
    ])('%s: %s', (stream, said) => {
        expect(scheduleLabel(stream)).toBe(said);
    });
});

describe('a stream due from its first run (#314)', () => {
    //
    // the stock tickers, whose first run here is the 10:32 poll on Monday
    // 2026-11-02, read at 10:40: the minute rate's hour reaches back to 09:41
    //
    const now = new Date(2026, 10, 2, 10, 40);
    const poll = (minute, priced = 503) => ({
        [FIELD]: new Date(2026, 10, 2, 10, minute),
        price: priced,
        [`price${THROUGHPUT_KEY}`]: 503,
    });
    const kindAt = (bars, hour, minute) => bars.find(
        (bar) => bar.start.getHours() === hour && bar.start.getMinutes() === minute
    ).kind;

    it('draws nothing due before the first run, and a miss after it', () => {
        const bars = streamBars([poll(32), poll(34)], 'stock-tickers', 'minute', FIELD, ['price'], now);

        expect(kindAt(bars, 9, 41)).toBe('off');
        expect(kindAt(bars, 10, 31)).toBe('off');
        expect(kindAt(bars, 10, 32)).toBe('reported');
        expect(kindAt(bars, 10, 33)).toBe('missed');
        expect(kindAt(bars, 10, 34)).toBe('reported');
    });

    it('takes a run that priced nothing for its first, since it ran', () => {
        const bars = streamBars([poll(32, 0), poll(34)], 'stock-tickers', 'minute', FIELD, ['price'], now);

        expect(kindAt(bars, 10, 31)).toBe('off');
        expect(kindAt(bars, 10, 32)).toBe('failed');
        expect(kindAt(bars, 10, 33)).toBe('missed');
    });

    it('draws nothing due at all before any run', () => {
        const bars = streamBars([], 'stock-tickers', 'minute', FIELD, ['price'], now);

        expect(bars.length).toBeGreaterThan(0);
        expect(bars.every((bar) => bar.kind === 'off')).toBe(true);
    });
});

describe('EWY\'s daily close, by the day (#388)', () => {
    //
    // two runs each weekday, at 16:20 and, as a backup, at 20:20. Each counts one
    // record, stored or failed, and a day's row is the sum of its two. Read at noon
    // on Tuesday 2026-12-01, in a window from Thursday 2026-11-12: its first runs
    // here are Monday the 16th's. On the 18th the first failed and the backup
    // worked, on the 19th both failed, on the 20th neither wrote a row, and on the
    // 23rd one of them did. Thanksgiving, the 26th, had both, though neither was due
    // (#409)
    //
    const nov = (d) => new Date(2026, 10, d);
    const RUNS = [
        ...[16, 17, 24, 25, 26, 27, 30].map((d) => row('close', nov(d), 2)),
        row('close', nov(18), 1, 2),
        row('close', nov(19), 0, 2),
        row('close', nov(23), 1),
    ];
    const drawn = (rows) => streamBars(rows, 'daily-close', 'day', FIELD, ['close'], new Date(2026, 11, 1, 12));
    const said = (rows, date) => barSummary(barAt(drawn(rows), date));

    it.each([
        ['a day with both runs', 17, '2 records'],
        ['a day whose backup made up for a failed run', 18, '1 record, 1 failed (health 50%)'],
        ['a day both runs failed', 19, 'Failed: 2 failed, nothing succeeded'],
        ['a day with one of its two rows', 23, '1 record'],
        ['a weekday with no run', 20, 'Missed: a run was due, and nothing reported'],
        ['a market holiday', 26, '2 records'],
        ['a Saturday', 21, 'Not scheduled'],
        ['a Sunday', 22, 'Not scheduled'],
        ['a weekday before its first run', 13, 'Not scheduled'],
    ])('says of %s, November %i: %s', (_, d, summary) => {
        expect(said(RUNS, nov(d))).toBe(summary);
    });

    it('names a market holiday with no run, rather than calling it missed (#409)', () => {
        const none = RUNS.filter((item) => item[FIELD].valueOf() !== nov(26).valueOf());

        expect(said(none, nov(26))).toBe('Not scheduled: Thanksgiving Day');
    });

    it('waits for today\'s run until the day is over', () => {
        expect(said(RUNS, new Date(2026, 11, 1))).toBe('Nothing reported yet');
    });

    it('says every day is not scheduled until it has run', () => {
        const bars = drawn([]);

        expect(bars).toHaveLength(20);
        expect(new Set(bars.map(barSummary)))
            .toEqual(new Set(['Not scheduled', 'Not scheduled: Thanksgiving Day']));
    });
});

describe('EWY\'s daily close, by the hour (#388)', () => {
    //
    // Tuesday 2026-11-17's two runs, read at 21:30, in the 24 hours from 22:00 on
    // Monday: due in the 4 PM and 8 PM hours, and in none between them
    //
    const at = (d, h, m = 0) => new Date(2026, 10, d, h, m);
    const said = (rows, date, now = at(17, 21, 30)) => (
        barSummary(barAt(streamBars(rows, 'daily-close', 'hour', FIELD, ['close'], now), date))
    );
    const FIRST = row('close', at(17, 16), 1);
    const BACKUP = row('close', at(17, 20), 1);

    it('draws each run in its own hour', () => {
        expect([15, 16, 17, 19, 20, 21].map((h) => said([FIRST, BACKUP], at(17, h)))).toEqual([
            'Not scheduled', '1 record', 'Not scheduled', 'Not scheduled', '1 record', 'Not scheduled',
        ]);
    });

    it('says a failed first run failed, beside the backup that made up for it', () => {
        const rows = [row('close', at(17, 16), 0, 1), BACKUP];

        expect(said(rows, at(17, 16))).toBe('Failed: 1 failed, nothing succeeded');
        expect(said(rows, at(17, 20))).toBe('1 record');
    });

    it('says a backup that wrote no row was missed, once its hour is over', () => {
        expect(said([FIRST], at(17, 20), at(17, 20, 30))).toBe('Nothing reported yet');
        expect(said([FIRST], at(17, 20))).toBe('Missed: a run was due, and nothing reported');
    });

    it('says the next day\'s first run was missed when it wrote no row', () => {
        //
        // read at 17:30 on Wednesday, in a window that Tuesday's backup is still in
        //
        expect(said([BACKUP], at(18, 16), at(18, 17, 30))).toBe('Missed: a run was due, and nothing reported');
    });
});

describe('the Stock Splits around New Year\'s Day (#407)', () => {
    //
    // one run each weekday, at midnight, a market holiday's included. Read at noon on
    // Tuesday 2027-01-05, in a window from Thursday 2026-12-17. Christmas had 3
    // splits and New Year's Day had none, and Monday the 4th's run wrote no row
    //
    const dec = (d) => new Date(2026, 11, d);
    const jan = (d, h = 0, m = 0) => new Date(2027, 0, d, h, m);
    const RUNS = [
        ...[[23, 8], [24, 2], [25, 3], [28, 25], [29, 25], [30, 11], [31, 3]].map(([d, splits]) => row('Gamma', dec(d), splits)),
        row('Gamma', jan(5), 4),
    ];

    //
    // a run that worked and found nothing: a row of the series itself, with nothing
    // in it -- see ran-key.js
    //
    const empty = (date) => ({ ...row('Gamma', date, 0), [`Gamma${RAN_KEY}`]: true });
    const drawn = (rows, rate = 'day', now = jan(5, 12)) => streamBars(rows, 'stock-split', rate, FIELD, ['Gamma'], now);

    it('draws a holiday\'s run that found no splits as not scheduled, by the holiday\'s name', () => {
        const bar = barAt(drawn([...RUNS, empty(jan(1))]), jan(1));

        expect(bar).toEqual({ start: jan(1), kind: 'off', holiday: 'New Year\'s Day' });
        expect(barSummary(bar)).toBe('Not scheduled: New Year\'s Day');
    });

    it('draws it so by the hour too, in the hour it ran', () => {
        //
        // read at 07:30 that morning. No run is ever due at 01:00, so the holiday is
        // not why that hour is empty
        //
        const bars = drawn([empty(jan(1))], 'hour', jan(1, 7, 30));

        expect([0, 1].map((h) => barSummary(barAt(bars, jan(1, h))))).toEqual([
            'Not scheduled: New Year\'s Day', 'Not scheduled',
        ]);
    });

    it('still draws a holiday\'s run that failed as failed', () => {
        const bar = barAt(drawn([...RUNS, row('Gamma', jan(1), 0, 1)]), jan(1));

        expect(bar).toEqual({ start: jan(1), kind: 'failed', records: 0, failed: 1, health: 0 });
        expect(barSummary(bar)).toBe('Failed: 1 failed, nothing succeeded');
    });

    it('still draws the splits a holiday\'s run found, as Christmas\'s 3', () => {
        expect(barAt(drawn(RUNS), dec(25))).toEqual({
            start: dec(25),
            kind: 'reported',
            records: 3,
            failed: 0,
            health: 1,
        });
    });

    it('draws a holiday with no row at all as not scheduled, not missed', () => {
        expect(barAt(drawn(RUNS), jan(1))).toEqual({ start: jan(1), kind: 'off', holiday: 'New Year\'s Day' });
    });

    it('still draws a weekday with no row as missed', () => {
        expect(barAt(drawn(RUNS), jan(4)).kind).toBe('missed');
    });
});

describe('the Daily Closes on the market\'s calendar (#409)', () => {
    //
    // two runs each weekday, at 16:20 and 20:20, four prices each. On a market holiday
    // a run has nothing to collect and writes no row, unless the session before was
    // still missing a price. On an early close, at 13:00, both runs still come
    //
    const nov = (d, h = 0, m = 0) => new Date(2026, 10, d, h, m);
    const dec = (d, h = 0, m = 0) => new Date(2026, 11, d, h, m);
    const jan = (d, h = 0, m = 0) => new Date(2027, 0, d, h, m);
    const prices = (date, saved, lost = 0) => row('close', date, saved, saved + lost);

    //
    // a run that worked and found nothing: a row of the series itself, with nothing
    // in it -- see ran-key.js
    //
    const empty = (date) => ({ ...prices(date, 0), [`close${RAN_KEY}`]: true });
    const said = (rows, rate, now, date) => (
        barSummary(barAt(streamBars(rows, 'daily-close', rate, FIELD, ['close'], now), date))
    );

    const MISSED = 'Missed: a run was due, and nothing reported';
    const NEW_YEAR = 'Not scheduled: New Year\'s Day';
    const FAILED = 'Failed: 4 failed, nothing succeeded';

    describe('around New Year\'s Day, by the day', () => {
        //
        // Friday 2027-01-01, read at noon on Tuesday the 5th. The first runs are Monday
        // 2026-12-28's
        //
        const WEEK = [28, 29, 30, 31].map((d) => prices(dec(d), 8));
        const byDay = (rows, date) => said(rows, 'day', jan(5, 12), date);

        it.each([
            ['no row', [], NEW_YEAR],
            ['a row of nothing', [empty(jan(1))], NEW_YEAR],
            ['the four prices a run saved', [prices(jan(1), 4)], '4 records'],
            ['a run that failed', [prices(jan(1), 0, 4)], FAILED],
        ])('draws the holiday with %s', (_, rows, summary) => {
            expect(byDay([...WEEK, ...rows], jan(1))).toBe(summary);
        });

        it('does not name it on the weekend after it', () => {
            expect([2, 3].map((d) => byDay(WEEK, jan(d)))).toEqual(['Not scheduled', 'Not scheduled']);
        });

        it.each([
            ['no row', [], MISSED],
            ['a row of nothing', [empty(jan(4))], 'Ran, nothing new'],
            ['both its runs', [prices(jan(4), 8)], '8 records'],
        ])('draws the next session, Monday the 4th, with %s', (_, rows, summary) => {
            expect(byDay([...WEEK, ...rows], jan(4))).toBe(summary);
        });

        it('still draws an ordinary weekday with no row as missed', () => {
            const lost = WEEK.filter((item) => item[FIELD].valueOf() !== dec(30).valueOf());

            expect(byDay([...lost, prices(jan(4), 8)], dec(30))).toBe(MISSED);
        });
    });

    it('draws a holiday on a Monday by its name, and the Tuesday after it, with no row, as missed', () => {
        //
        // Martin Luther King, Jr. Day, 2027-01-18, read at noon on Thursday the 21st
        //
        const rows = [13, 14, 15, 20].map((d) => prices(jan(d), 8));

        expect([15, 18, 19, 20].map((d) => said(rows, 'day', jan(21, 12), jan(d)))).toEqual([
            '8 records', 'Not scheduled: Martin Luther King, Jr. Day', MISSED, '8 records',
        ]);
    });

    describe('around New Year\'s Day, by the hour', () => {
        //
        // read at 17:30, in a window that the evening before's 20:20 run is still in,
        // or at 21:30, in one that begins at 22:00 the evening before
        //
        it.each([
            ['no row', [], NEW_YEAR],
            ['a row of nothing', [empty(jan(1, 16))], NEW_YEAR],
            ['the four prices a run saved', [prices(jan(1, 16), 4)], '4 records'],
            ['a run that failed', [prices(jan(1, 16), 0, 4)], FAILED],
        ])('draws the holiday\'s 4 PM hour with %s', (_, rows, summary) => {
            expect(said([prices(dec(31, 20), 4), ...rows], 'hour', jan(1, 17, 30), jan(1, 16))).toBe(summary);
        });

        it('names the holiday in the 8 PM hour too, after a 4 PM run that saved prices, and in no hour between', () => {
            const rows = [prices(jan(1, 16), 4)];

            expect([16, 17, 19, 20, 21].map((h) => said(rows, 'hour', jan(1, 21, 30), jan(1, h))))
                .toEqual(['4 records', 'Not scheduled', 'Not scheduled', NEW_YEAR, 'Not scheduled']);
        });

        it('draws the next session\'s lost backup as missed', () => {
            expect(said([prices(jan(4, 16), 4)], 'hour', jan(4, 21, 30), jan(4, 20))).toBe(MISSED);
        });

        it('still draws an ordinary weekday\'s lost first run as missed', () => {
            expect(said([prices(dec(29, 20), 4)], 'hour', dec(30, 17, 30), dec(30, 16))).toBe(MISSED);
        });
    });

    describe('on an early close', () => {
        //
        // the market closed at 13:00 on Friday 2026-11-27, the day after Thanksgiving
        //
        it.each([
            ['both runs', [prices(nov(27), 8)], '8 records'],
            ['one of the two', [prices(nov(27), 4)], '4 records'],
            ['both failed', [prices(nov(27), 0, 8)], 'Failed: 8 failed, nothing succeeded'],
            ['neither', [], MISSED],
        ])('draws the day with %s', (_, rows, summary) => {
            const week = [prices(nov(24), 8), prices(nov(25), 8), ...rows, prices(nov(30), 8)];

            expect(said(week, 'day', dec(1, 12), nov(27))).toBe(summary);
        });

        it.each([
            ['both runs', [prices(nov(27, 16), 4), prices(nov(27, 20), 4)], ['4 records', '4 records']],
            ['its backup lost', [prices(nov(27, 16), 4)], ['4 records', MISSED]],
        ])('draws its 4 PM and 8 PM hours with %s', (_, rows, summaries) => {
            expect([16, 20].map((h) => said(rows, 'hour', nov(27, 21, 30), nov(27, h)))).toEqual(summaries);
        });

        it('draws its lost first run as missed, and no hour of the afternoon before it', () => {
            //
            // Thursday 2026-12-24 closed early too. Read at 17:30, in a window that
            // Wednesday's 20:20 run is still in
            //
            const rows = [prices(dec(23, 20), 4)];

            expect([13, 14, 15, 16].map((h) => said(rows, 'hour', dec(24, 17, 30), dec(24, h))))
                .toEqual(['Not scheduled', 'Not scheduled', 'Not scheduled', MISSED]);
        });
    });
});

describe('a run lost before the first row of its day (#341)', () => {
    //
    // the S&P 500 lost its 09:40 run on Monday 2026-11-23, its first of the
    // day, and its report held no 9 o'clock row until the run's rows were
    // written by hand on the 24th: the options it should have brought, and
    // its 503 prices as failed. Read on the 24th at 15:50, by the hour, in the
    // window ending at 14:00 and in the one ending at 23:00. The rows are the
    // reports' as the page leaves them, with the missing hours zeroed -- see
    // toggleChartScale in stream.jsx
    //
    const SERIES = ['options', 'price'];
    const monday = (hour, minute = 0) => new Date(2026, 10, 23, hour, minute);
    const tuesday = (hour) => new Date(2026, 10, 24, hour);
    const CLOCK = new Date(2026, 10, 24, 15, 50);
    const END = { 14: new Date(2026, 10, 23, 14, 59, 59, 999), 23: new Date(2026, 10, 23, 23, 59, 59, 999) };

    //
    // an hour's row: what succeeded of each series, and what failed of the
    // prices
    //
    function quotes(date, options, price, failed = 0) {
        return {
            [FIELD]: date,
            options: options,
            price: price,
            [`options${THROUGHPUT_KEY}`]: options,
            [`price${THROUGHPUT_KEY}`]: price + failed,
        };
    }

    //
    // three runs an hour from 10:00, and the 16:00 run alone
    //
    const hours = (to) => Array.from({ length: to - 9 }, (v, i) => (
        i === 6 ? quotes(monday(16), 549279, 503) : quotes(monday(10 + i), 1647837, 1509)
    ));
    const LOST = { 14: hours(14), 23: hours(16) };
    const WRITTEN = {
        14: [quotes(monday(9), 549279, 0, 503), ...hours(14)],
        23: [quotes(monday(9), 549279, 0, 503), ...hours(16)],
    };

    function drawn(rows, end) {
        const scaled = fillMissingIntervals(rows, 'stock-market', 'hour', FIELD, SERIES, END[end], CLOCK);

        return streamBars(scaled, 'stock-market', 'hour', FIELD, SERIES, END[end], CLOCK);
    }

    it.each([14, 23])('draws the lost 9 o\'clock hour as missed, in the window ending at %i:00', (end) => {
        const bars = drawn(LOST[end], end);

        expect(barAt(bars, monday(9))).toEqual({ start: monday(9), kind: 'missed' });
        expect(barSummary(barAt(bars, monday(9)))).toBe('Missed: a run was due, and nothing reported');
        expect(barAt(bars, monday(8)).kind).toBe('off');
        expect(barAt(bars, monday(10)).kind).toBe('reported');
    });

    it.each([14, 23])('draws it once written as a report whose 503 prices failed, in the window ending at %i:00', (end) => {
        const bar = barAt(drawn(WRITTEN[end], end), monday(9));

        expect(bar).toMatchObject({ start: monday(9), kind: 'reported', records: 549279, failed: 503 });
        expect(barSummary(bar)).toBe('549,279 records, 503 failed (health 99.9%)');
    });

    it('still draws a day before the first row\'s as not reported yet', () => {
        //
        // a stream whose rows begin at 10:00 Tuesday, in the 24 hours ending
        // 14:00 Tuesday: Monday's hours from 15:00 are older than its first
        // day, and only Tuesday's 09:00 is a miss
        //
        const rows = [10, 11, 12, 13, 14].map((hour) => quotes(tuesday(hour), 1647837, 1509));
        const bars = streamBars(rows, 'stock-market', 'hour', FIELD, SERIES, new Date(2026, 10, 24, 14, 59, 59, 999), CLOCK);

        expect(barAt(bars, monday(15)).kind).toBe('pending');
        expect(barAt(bars, tuesday(9)).kind).toBe('missed');
    });

    it('still draws the hour holding now as not reported yet', () => {
        //
        // read at 11:30 Monday: 09:00 was lost, and 11:00 has not finished
        //
        const bars = streamBars([quotes(monday(10), 1647837, 1509)], 'stock-market', 'hour', FIELD, SERIES, monday(11, 30));

        expect(barAt(bars, monday(9)).kind).toBe('missed');
        expect(barAt(bars, monday(11)).kind).toBe('pending');
    });

    it('draws the minutes the open skips as not scheduled, and a lost 09:40 as missed', () => {
        const opened = streamBars([quotes(monday(9, 40), 549279, 503)], 'stock-market', 'minute', FIELD, SERIES, monday(9, 59), CLOCK);
        const lost = streamBars([quotes(monday(10, 0), 549279, 503)], 'stock-market', 'minute', FIELD, SERIES, monday(10, 19), CLOCK);

        expect([0, 20, 40].map((minute) => barAt(opened, monday(9, minute)).kind)).toEqual(['off', 'off', 'reported']);
        expect(barAt(lost, monday(9, 40)).kind).toBe('missed');
    });
});

describe('a stream read one series per feed (#344)', () => {
    //
    // every feed's series at once, as 'Group=feed' answers them: the row's bar
    // is all of them, and a feed's sub-row the one
    //
    const every = (stream, records) => feedSeries(stream).reduce((item, series, index) => ({
        ...item,
        [series]: records + index,
        [`${series}${THROUGHPUT_KEY}`]: records + index + 1,
    }), { [FIELD]: day(29) });

    it.each([
        ['housing', 12],
        ['rates', 7],
    ])('adds every %s feed into the row\'s bar, all %i of them', (stream, count) => {
        const item = every(stream, 10);
        const records = feedSeries(stream).reduce((total, _, index) => total + 10 + index, 0);

        expect(feedSeries(stream)).toHaveLength(count);
        expect(rowTotals(item, feedSeries(stream))).toEqual({ records: records, throughput: records + count });
        expect(barAt(streamBars([item], stream, 'day', FIELD, feedSeries(stream), NOW), day(29)).records).toBe(records);
    });

    it('drops a series the row does not list', () => {
        const item = every('rates', 10);

        expect(rowTotals(item, feedSeries('rates').slice(1)).records)
            .toBe(rowTotals(item, feedSeries('rates')).records - 10);
    });

    it('draws a feed\'s bar from its own series alone', () => {
        const item = every('rates', 10);

        expect(barAt(streamBars([item], 'fdic/national_rates', 'day', FIELD, ['fdic/national_rates'], NOW), day(29)))
            .toEqual({ start: day(29), kind: 'reported', records: 12, failed: 1, health: 12 / 13 });
    });

    //
    // the mortgage rate runs on mondays alone: the 14th, the 21st and the 28th
    // of the window. Graded on its own schedule, no other day is due, so none
    // is missed. On the stream's, every day would be
    //
    describe('a feed that runs on mondays alone', () => {
        const SERIES = 'fhfa/nmdb_rate';
        const rows = [14, 21, 28].map((d) => row(SERIES, day(d), 8));
        const own = streamBars(rows, SERIES, 'day', FIELD, [SERIES], NOW);
        const stream = streamBars(rows, 'rates', 'day', FIELD, [SERIES], NOW);

        it('is not missed on a day it does not run', () => {
            expect(own.filter((bar) => bar.kind === 'missed')).toEqual([]);
            expect(barAt(own, day(22)).kind).toBe('off');
            expect(barAt(own, day(28)).kind).toBe('reported');
        });

        it('is missed on a monday it does not report', () => {
            const lost = streamBars(rows.slice(0, 2), SERIES, 'day', FIELD, [SERIES], NOW);

            expect(barAt(lost, day(28)).kind).toBe('missed');
        });

        it('would be missed every other day on the stream\'s schedule', () => {
            expect(barAt(stream, day(22)).kind).toBe('missed');
        });
    });

    //
    // a feed's sub-row hands its stream's first run in: the feed is due from
    // it, whether or not the feed itself has run since. Left out, the first run
    // is the feed's own, and a feed with no row was never due
    //
    describe('a feed graded from its stream\'s first run', () => {
        const NCUA = 'ncua/rates';
        const NMDB = 'fhfa/nmdb_rate';
        const PRIME = 'fed/prime_rate';

        it('is missed on each day it was due, with no row of its own', () => {
            const bars = streamBars([], NCUA, 'day', FIELD, [NCUA], NOW, NOW, day(11));

            expect(bars.filter((bar) => bar.kind === 'missed')).toHaveLength(19);
            expect(barAt(bars, day(30)).kind).toBe('pending');
        });

        it('is missed before its own first row, from the stream\'s', () => {
            const bars = streamBars([row(NCUA, day(25), 4)], NCUA, 'day', FIELD, [NCUA], NOW, NOW, day(11));

            expect(barAt(bars, day(11)).kind).toBe('missed');
            expect(barAt(bars, day(24)).kind).toBe('missed');
            expect(barAt(bars, day(25)).kind).toBe('reported');
        });

        it('is still not missed on a day its own schedule does not run', () => {
            const nmdb = streamBars([], NMDB, 'day', FIELD, [NMDB], NOW, NOW, day(11));
            const prime = streamBars([], PRIME, 'day', FIELD, [PRIME], NOW, NOW, day(11));

            expect(nmdb.filter((bar) => bar.kind === 'missed').map((bar) => bar.start))
                .toEqual([day(14), day(21), day(28)]);
            expect(barAt(prime, day(26)).kind).toBe('off');
            expect(barAt(prime, day(27)).kind).toBe('off');
            expect(barAt(prime, day(25)).kind).toBe('missed');
        });

        it('was never due with no first run handed in, or none to hand', () => {
            expect(streamBars([], NCUA, 'day', FIELD, [NCUA], NOW).every((bar) => bar.kind === 'off')).toBe(true);
            expect(streamBars([], NCUA, 'day', FIELD, [NCUA], NOW, NOW, null).every((bar) => bar.kind === 'off')).toBe(true);
        });

        it('draws the same bars left out as handed its own first run', () => {
            const rows = [row(NCUA, day(20), 4), row(NCUA, day(22), 4)];

            expect(streamBars(rows, NCUA, 'day', FIELD, [NCUA], NOW, NOW, day(20)))
                .toEqual(streamBars(rows, NCUA, 'day', FIELD, [NCUA], NOW));
        });
    });

    it.each([
        ['housing/home_value', 'once a day'],
        ['fed/prime_rate', 'weekdays, once a day'],
        ['fhfa/nmdb_rate', 'Mondays'],
        ['ncua/rates', 'once a day'],
        ['fed/no_such_feed', ''],
    ])('says how often the feed %s runs: %s', (series, said) => {
        expect(scheduleLabel(series)).toBe(said);
    });
});
