/**
 * ingest-schedule.test.js: when each stream's scraper is supposed to run.
 *
 * This module decides whether a missing interval is a gap or a Saturday. Get it
 * wrong and the coverage figure reports an outage that never happened, or hides
 * one that did -- neither shows up as an error, only as a wrong number.
 *
 * Everything is read on EASTERN wall-clock, not the viewer's, because the
 * scrapers are scheduled there. So the fixtures below are UTC instants chosen for
 * the eastern time they land on, and each is annotated with it. They straddle the
 * daylight saving change on purpose: 14:00Z is 10:00 in March (EDT) and 09:00 in
 * January (EST), which is exactly the shift that would make an hour-gated stream
 * look unscheduled for half the year if the zone were ignored.
 */

import {
    FEED_SCHEDULE,
    FIRST_RUN,
    INGEST_SCHEDULE,
    coverageBucket,
    coverageSupported,
    expectedIntervals,
    firstRun,
    intervalBegun,
    intervalExpected,
    intervalHoliday,
    feedSchedule,
    runsContinuously,
    scheduleDay,
    scheduleFor
} from '../../import/general/ingest-schedule.js';
import { missingIntervals } from '../../import/general/ingest-gaps.js';
import { feedSeries } from '../../import/general/stream-feeds.js';
import THROUGHPUT_KEY from '../../import/general/throughput-key.js';
import RAN_KEY from '../../import/general/ran-key.js';
import { STREAMS } from '../../import/general/stream-id.js';

//
// verified against Intl before being written down.
//
const MON_1000_EDT = new Date('2026-03-16T14:00:00Z');   // Mon 10:00
const MON_1010_EDT = new Date('2026-03-16T14:10:00Z');   // Mon 10:10
const MON_1020_EDT = new Date('2026-03-16T14:20:00Z');   // Mon 10:20
const MON_1005_EDT = new Date('2026-03-16T14:05:00Z');   // Mon 10:05
const SAT_1000_EDT = new Date('2026-03-21T14:00:00Z');   // Sat 10:00
const MON_0900_EST = new Date('2026-01-26T14:00:00Z');   // Mon 09:00, winter; not the 19th, Martin Luther King Jr. Day, a market holiday (#341)
const SUN_2200_EST = new Date('2026-03-16T02:00:00Z');   // Sun 22:00
const MON_1700_EDT = new Date('2026-03-16T21:00:00Z');   // Mon 17:00
const MON_0800_EDT = new Date('2026-03-16T12:00:00Z');   // Mon 08:00
const MON_1500_EDT = new Date('2026-03-16T19:00:00Z');   // Mon 15:00
const MON_1500_EST = new Date('2026-01-19T20:00:00Z');   // Mon 15:00, winter

describe('INGEST_SCHEDULE', () => {
    it('describes every stream', () => {
        //
        // keyed by the streams' ids, the same ones every other table uses
        //
        expect(Object.keys(INGEST_SCHEDULE).sort()).toEqual([...STREAMS].sort());
    });

    it('gives every stream all five fields', () => {
        Object.values(INGEST_SCHEDULE).forEach(s => {
            expect(s).toHaveProperty('hours');
            expect(s).toHaveProperty('weekdays');
            expect(s).toHaveProperty('every');
            expect(s).toHaveProperty('minutes_named');
            expect(s).toHaveProperty('partition');
        });
    });

    it('names its minutes only where a cron states them', () => {
        //
        // the distinction 'coverageBucket' turns on. 'stock-market' is a cron listing
        // '0,20,40', and 'stock-tickers' one naming every minute (#314), so the
        // instant is promised; the rest are 'rate(N)' or have no spacing at all,
        // and promise at most how often.
        //
        const named = Object.entries(INGEST_SCHEDULE)
            .filter(([, s]) => s.minutes_named)
            .map(([name]) => name);

        expect(named).toEqual(['stock-market', 'stock-tickers']);
    });

    it('partitions by day or year and nothing else', () => {
        Object.values(INGEST_SCHEDULE).forEach(s => {
            expect(['day', 'year']).toContain(s.partition);
        });
    });

    it('names a minute spacing for the four streams that have one', () => {
        //
        // stock-market schedules its minutes outright ('0,20,40'), so its
        // spacing comes off the cron. weather and sec are both 'rate(5 minutes)',
        // whose offset the expression does not fix -- theirs is read off the live
        // report instead, where every bucket of a trailing hour sits on a multiple
        // of five. bls and stock-split run a handful of times a day at fixed
        // minutes and are the two that stay ungraded.
        //
        const withSpacing = Object.entries(INGEST_SCHEDULE)
            .filter(([, s]) => s.every)
            .map(([name]) => name)
            .sort();

        expect(withSpacing).toEqual(['sec', 'stock-market', 'stock-tickers', 'us-national-weather']);
        expect(INGEST_SCHEDULE['stock-market'].every).toBe(20);
        expect(INGEST_SCHEDULE['stock-tickers'].every).toBe(1);
        expect(INGEST_SCHEDULE['us-national-weather'].every).toBe(5);
        expect(INGEST_SCHEDULE.sec.every).toBe(5);
    });
});

describe('intervalExpected', () => {
    it('rejects a stream it does not know', () => {
        expect(intervalExpected('nosuchstream', 'day', MON_1000_EDT)).toBe(false);
        expect(intervalExpected(null, 'day', MON_1000_EDT)).toBe(false);
    });

    describe('the monthly rate', () => {
        it('is always expected, even on a weekend', () => {
            //
            // a month contains weekdays whatever else it contains, so the weekday
            // gate is not applied -- and this returns before that check.
            //
            expect(intervalExpected('sec', 'month', SAT_1000_EDT)).toBe(true);
            expect(intervalExpected('stock-market', 'month', SAT_1000_EDT)).toBe(true);
        });
    });

    describe('the weekday gate', () => {
        it('excludes saturday for a weekday-only stream', () => {
            expect(intervalExpected('sec', 'day', SAT_1000_EDT)).toBe(false);
            expect(intervalExpected('stock-market', 'day', SAT_1000_EDT)).toBe(false);
        });

        it('does not exclude a weekend for a stream that runs every day', () => {
            //
            // weather and bls both report at weekends -- bls because eight of
            // its ten feeds report daily, the other two only on tuesdays.
            //
            expect(intervalExpected('us-national-weather', 'day', SAT_1000_EDT)).toBe(true);
            expect(intervalExpected('bls', 'day', SAT_1000_EDT)).toBe(true);
        });

        it('reads the weekday on eastern time, not the viewer\'s', () => {
            //
            // 2026-03-16T02:00:00Z is already Monday in UTC but still Sunday
            // 22:00 in New York. A weekday-only stream must read the eastern day,
            // so nothing is due that hour. The day that starts then is due all the
            // same, since it goes on to hold Monday's runs (#390).
            //
            expect(intervalExpected('sec', 'hour', SUN_2200_EST)).toBe(false);
            expect(intervalExpected('sec', 'day', SUN_2200_EST)).toBe(true);
        });
    });

    describe('the daily rate', () => {
        it('is expected on any weekday, whatever the hour', () => {
            //
            // the hours narrow an hourly or finer chart only: a daily interval is
            // expected if the scraper runs at any point that day.
            //
            expect(intervalExpected('stock-market', 'day', MON_0800_EDT)).toBe(true);
            expect(intervalExpected('stock-market', 'day', MON_1700_EDT)).toBe(true);
        });
    });

    describe('the hourly rate, against an hour RANGE', () => {
        it('accepts an hour inside the range', () => {
            // sec: hours [6, 22] is a range, 6 through 22 inclusive
            expect(intervalExpected('sec', 'hour', MON_1000_EDT)).toBe(true);
        });

        it('rejects an hour outside the range', () => {
            // stock-market: hours [9, 15], so 17:00 is past the close
            expect(intervalExpected('stock-market', 'hour', MON_1700_EDT)).toBe(false);
        });

        it('accepts the first hour of the range', () => {
            expect(intervalExpected('stock-market', 'hour', MON_0900_EST)).toBe(true);
        });
    });

    describe('the hourly rate, against a LIST of hours', () => {
        it('accepts an hour named in the list', () => {
            // bls: hours [15] is a list, not a range
            expect(intervalExpected('bls', 'hour', MON_1500_EDT)).toBe(true);
        });

        it('rejects every hour the list does not name', () => {
            //
            // the hours the stream used to report in. since 2026-08-15 all ten
            // feeds are collected together at 15 eastern, so an interval at
            // 08:00 is no longer owed anything and grading one would report an
            // outage that cannot happen.
            //
            [MON_0800_EDT, MON_1000_EDT, MON_1700_EDT].forEach(d => {
                expect(intervalExpected('bls', 'hour', d)).toBe(false);
            });
        });

        it('reads the hour on eastern time, not UTC', () => {
            //
            // 20:00Z is 15:00 eastern in january and 16:00 in march. read as
            // utc the run would look scheduled at 20:00 year round, and the one
            // hour bls actually reports in would count as a gap every day.
            //
            expect(intervalExpected('bls', 'hour', MON_1500_EST)).toBe(true);
            expect(intervalExpected('bls', 'hour', new Date('2026-03-16T20:00:00Z'))).toBe(false);
        });
    });

    describe('an unrestricted stream', () => {
        it('expects every hour', () => {
            // us-national-weather: hours null
            [MON_0800_EDT, MON_1000_EDT, MON_1700_EDT, SUN_2200_EST].forEach(d => {
                expect(intervalExpected('us-national-weather', 'hour', d)).toBe(true);
            });
        });
    });

    describe('the minute rate', () => {
        it('accepts a minute on the spacing', () => {
            expect(intervalExpected('stock-market', 'minute', MON_1000_EDT)).toBe(true);
            expect(intervalExpected('stock-market', 'minute', MON_1020_EDT)).toBe(true);
        });

        it('rejects a minute off the spacing', () => {
            expect(intervalExpected('stock-market', 'minute', MON_1005_EDT)).toBe(false);

            //
            // 10:10 sat ON the spacing while this entry said ten minutes. the
            // spacing is twenty, so :10 is now a miss -- the case is kept to pin
            // the cadence the table actually claims
            //
            expect(intervalExpected('stock-market', 'minute', MON_1010_EDT)).toBe(false);
        });

        it('accepts a five minute spacing on the five', () => {
            //
            // 10:05 is off stock-market's twenty minute spacing and on the five minute
            // one the other two run, so the same instant answers differently per
            // stream -- which is the whole point of reading 'every' rather than
            // assuming one cadence.
            //
            expect(intervalExpected('us-national-weather', 'minute', MON_1005_EDT)).toBe(true);
            expect(intervalExpected('sec', 'minute', MON_1005_EDT)).toBe(true);
            expect(intervalExpected('us-national-weather', 'minute', MON_1010_EDT)).toBe(true);
        });

        it('rejects a minute off the five', () => {
            // 10:07 is on no spacing this table names
            const MON_1007_EDT = new Date('2026-03-16T14:07:00Z');

            expect(intervalExpected('us-national-weather', 'minute', MON_1007_EDT)).toBe(false);
            expect(intervalExpected('sec', 'minute', MON_1007_EDT)).toBe(false);
        });

        it('still applies the hour gate to a five minute stream', () => {
            //
            // sec is graded by minute now, but only inside the hours it runs: 23:05
            // is past its 6-22 window, so a minute on the five there is owed
            // nothing. weather has no hours at all and takes the same minute.
            //
            const MON_1705_EDT = new Date('2026-03-16T21:05:00Z');
            const MON_2305_EDT = new Date('2026-03-17T03:05:00Z');

            expect(intervalExpected('sec', 'minute', MON_1705_EDT)).toBe(true);
            expect(intervalExpected('sec', 'minute', MON_2305_EDT)).toBe(false);
            expect(intervalExpected('us-national-weather', 'minute', MON_2305_EDT)).toBe(true);
        });

        it('rejects every minute for a stream with no spacing', () => {
            //
            // reached through arithmetic rather than a guard: 'every' is null, so
            // 'minute % null' is NaN and 'NaN === 0' is false. The outcome is the
            // intended one -- bls and stock-split go ungraded at the minute rate --
            // and coverageSupported is what stops the question being asked at all.
            //
            expect(intervalExpected('bls', 'minute', MON_0800_EDT)).toBe(false);
            expect(intervalExpected('bls', 'minute', MON_1500_EDT)).toBe(false);
            expect(intervalExpected('stock-split', 'minute', MON_1000_EDT)).toBe(false);
        });
    });

    it('finds a stream by any name it has gone by, and a rate in any casing', () => {
        //
        // the table is keyed by id, and looked up through canonicalStream -- so
        // 'StockMarket' is the stock-market stream here as it is everywhere else.
        //
        expect(intervalExpected('StockMarket', 'DAY', MON_1000_EDT)).toBe(true);
        expect(intervalExpected('SEC', 'Hour', MON_1000_EDT)).toBe(true);
    });
});

describe('the company facts (#211)', () => {
    //
    // the sec stream's second feed: once a day at 23:15 eastern, Monday to
    // Saturday, from Sunday 2026-10-04. The fixtures are local times, which
    // jest.config.js pins to New York
    //
    const at = (d, h = 0) => new Date(2026, 9, d, h);

    it('is graded on a schedule of its own, not the filings\' five minutes', () => {
        expect(INGEST_SCHEDULE['sec-companyfacts']).toMatchObject({
            hours: [23],
            days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            every: null,
            since: '2026-10-04T00:00:00-04:00',
        });
        expect(coverageSupported('sec-companyfacts', 'minute')).toBe(false);
        expect(runsContinuously('sec-companyfacts')).toBe(false);
    });

    it('expects a run Monday to Saturday, and none on a Sunday', () => {
        expect(intervalExpected('sec-companyfacts', 'day', at(5))).toBe(true);    // Mon
        expect(intervalExpected('sec-companyfacts', 'day', at(10))).toBe(true);   // Sat
        expect(intervalExpected('sec-companyfacts', 'day', at(11))).toBe(false);  // Sun
    });

    it('expects it in the 23:00 hour alone', () => {
        expect(intervalExpected('sec-companyfacts', 'hour', at(5, 23))).toBe(true);
        expect(intervalExpected('sec-companyfacts', 'hour', at(5, 22))).toBe(false);
        expect(intervalExpected('sec-companyfacts', 'hour', at(11, 23))).toBe(false);
    });

    it('expects nothing before the schedule began', () => {
        expect(intervalExpected('sec-companyfacts', 'day', at(3))).toBe(false);   // Sat, before
        expect(intervalExpected('sec-companyfacts', 'hour', at(3, 23))).toBe(false);
        expect(intervalExpected('sec-companyfacts', 'month', new Date(2026, 8, 1))).toBe(false);
    });

    it('expects the month it began in, and every one after', () => {
        expect(intervalExpected('sec-companyfacts', 'month', new Date(2026, 9, 1))).toBe(true);
        expect(intervalExpected('sec-companyfacts', 'month', new Date(2026, 10, 1))).toBe(true);
    });

    it('counts its coverage from the day it began, rather than from the window\'s start', () => {
        //
        // a window of twenty days ending Saturday the 10th reaches back to
        // September 21, and expects the six days from Monday the 5th
        //
        const days = expectedIntervals('sec-companyfacts', 'day', at(10, 12));

        expect(days).toEqual([at(5), at(6), at(7), at(8), at(9), at(10)]);
        expect(expectedIntervals('sec-companyfacts', 'month', at(10, 12))).toEqual([new Date(2026, 9, 1)]);
    });

    it('leaves the filings\' schedule as it was', () => {
        expect(intervalExpected('sec', 'day', at(10))).toBe(false);               // Sat
        expect(intervalExpected('sec', 'day', at(3))).toBe(false);                // Sat
        expect(intervalExpected('sec', 'day', at(2))).toBe(true);                 // Fri, before
        expect(intervalExpected('sec', 'month', new Date(2026, 8, 1))).toBe(true);
    });
});

describe('a federal holiday (#241)', () => {
    //
    // Columbus Day, Monday 2026-10-12: EDGAR took no filings, and the market
    // traded. The fixtures are local times, which jest.config.js pins to New York
    //
    const at = (d, h = 0, m = 0) => new Date(2026, 9, d, h, m);

    it('leaves the filings due on no rate below the month', () => {
        expect(intervalExpected('sec', 'day', at(12))).toBe(false);
        expect(intervalExpected('sec', 'hour', at(12, 10))).toBe(false);
        expect(intervalExpected('sec', 'minute', at(12, 10, 5))).toBe(false);
    });

    it('leaves them due the day after', () => {
        expect(intervalExpected('sec', 'day', at(13))).toBe(true);
        expect(intervalExpected('sec', 'hour', at(13, 10))).toBe(true);
        expect(intervalExpected('sec', 'minute', at(13, 10, 5))).toBe(true);
    });

    it('still expects the month that holds it', () => {
        expect(intervalExpected('sec', 'month', new Date(2026, 9, 1))).toBe(true);
    });

    it('leaves the market and the company facts due', () => {
        expect(intervalExpected('stock-market', 'day', at(12))).toBe(true);
        expect(intervalExpected('stock-market', 'hour', at(12, 10))).toBe(true);
        expect(intervalExpected('sec-companyfacts', 'day', at(12))).toBe(true);
    });

    it('reads the holiday on eastern time, not the viewer\'s', () => {
        //
        // 2026-10-13T02:00Z is already Tuesday in UTC, and still Monday 22:00 in
        // New York
        //
        expect(intervalExpected('sec', 'hour', new Date('2026-10-13T02:00:00Z'))).toBe(false);
    });

    it('leaves it out of the filings\' daily window', () => {
        const days = expectedIntervals('sec', 'day', at(14, 12));

        expect(days).toContainEqual(at(9));
        expect(days).not.toContainEqual(at(12));
        expect(days).toContainEqual(at(13));
    });

    it('names the holiday, by the day and inside the filings\' hours (#261)', () => {
        expect(intervalHoliday('sec', 'day', at(12))).toBe('Columbus Day');
        expect(intervalHoliday('sec', 'hour', at(12, 10))).toBe('Columbus Day');
        expect(intervalHoliday('sec', 'minute', at(12, 10, 3))).toBe('Columbus Day');
        expect(intervalHoliday('sec', 'hour', new Date('2026-10-13T02:00:00Z'))).toBe('Columbus Day');
    });

    it('names none outside its hours, the day after, for the month, or for another stream (#261)', () => {
        //
        // nothing is due at 03:00 on any day, so the holiday is not why that
        // hour is empty
        //
        expect(intervalHoliday('sec', 'hour', at(12, 3))).toBeNull();
        expect(intervalHoliday('sec', 'day', at(13))).toBeNull();
        expect(intervalHoliday('sec', 'month', new Date(2026, 9, 1))).toBeNull();
        expect(intervalHoliday('stock-market', 'day', at(12))).toBeNull();
        expect(intervalHoliday('sec-companyfacts', 'day', at(12))).toBeNull();
        expect(intervalHoliday('no-such-stream', 'day', at(12))).toBeNull();
    });
});

describe('a day in the reader\'s own zone (#390)', () => {
    //
    // a day runs from the reader's midnight to the next, and the schedules are on
    // eastern time, so it is due by the runs it holds and not by the weekday it was
    // in New York when it began. Each day is written as the instant its midnight
    // falls on, in December 2026: a zone's name there is its winter time
    //
    // the S&P 500's streams run by day, Stock Splits just after midnight. The
    // tickers are due from their first run, here a month before
    //
    const FIRST = new Date('2026-11-02T05:00:00Z');
    const due = (stream, midnight) => intervalExpected(stream, 'day', new Date(midnight), FIRST);
    const named = (stream, midnight) => intervalHoliday(stream, 'day', new Date(midnight));

    describe.each([
        ['São Paulo', '03:00'],
        ['Halifax', '04:00'],
        ['London', '00:00'],
    ])('in %s, east of New York', (_, hour) => {
        it.each(['stock-market', 'stock-tickers', 'stock-split'])('%s is due Monday to Friday, and not at the weekend', (stream) => {
            const week = [11, 12, 13, 14, 15].map((d) => due(stream, `2026-12-${d}T${hour}:00Z`));

            expect(week).toEqual([true, false, false, true, true]);    // Fri, Sat, Sun, Mon, Tue
        });
    });

    it('is the same in Berlin, whose midnight is the day before in UTC', () => {
        const week = [10, 11, 12, 13].map((d) => due('stock-market', `2026-12-${d}T23:00:00Z`));

        expect(week).toEqual([true, false, false, true]);    // Fri, Sat, Sun, Mon
    });

    it.each([
        ['Chicago', '06:00'],
        ['Denver', '07:00'],
        ['Los Angeles', '08:00'],
    ])('puts Monday\'s stock splits on Sunday in %s, west of New York, and none on Friday', (_, hour) => {
        const week = [10, 11, 12, 13, 14].map((d) => due('stock-split', `2026-12-${d}T${hour}:00Z`));

        expect(week).toEqual([true, false, false, true, true]);    // Thu, Fri, Sat, Sun, Mon
    });

    it('names a holiday on the day that holds its runs, and not on the one after', () => {
        //
        // Christmas Day, Friday 2026-12-25, in London: its Saturday begins while it
        // is still Christmas in New York
        //
        ['stock-market', 'stock-tickers'].forEach((stream) => {
            expect(due(stream, '2026-12-25T00:00:00Z')).toBe(false);
            expect(named(stream, '2026-12-25T00:00:00Z')).toBe('Christmas Day');
            expect(due(stream, '2026-12-26T00:00:00Z')).toBe(false);
            expect(named(stream, '2026-12-26T00:00:00Z')).toBeNull();
        });
    });

    it('is due from the day that holds the first run, and on none before it', () => {
        //
        // the tickers' first run, Monday 2026-11-02 at 09:30 eastern, is on London's
        // Monday too. A first run is handed over as the start of the day it fell in
        //
        const first = new Date('2026-11-02T00:00:00Z');

        expect(intervalExpected('stock-tickers', 'day', new Date('2026-10-30T00:00:00Z'), first)).toBe(false);
        expect(intervalExpected('stock-tickers', 'day', first, first)).toBe(true);
    });

    it('keeps the extra hour of the day the clocks go back', () => {
        //
        // Chicago's Sunday 2026-11-01 has 25 hours, and Monday's stock splits run in
        // the last of them, 23:15 there and 00:15 in New York. The Sunday the clocks
        // go forward, 2026-03-08, has 23, and Monday's run in its last too
        //
        expect(due('stock-split', '2026-11-01T05:00:00Z')).toBe(true);
        expect(due('stock-split', '2026-03-08T06:00:00Z')).toBe(true);
        expect(due('stock-split', '2026-10-31T05:00:00Z')).toBe(false);    // Sat
    });
});

describe('coverageBucket', () => {
    //
    // what makes a run comparable to the interval it was owed against. 'rate(5
    // minutes)' fixes the spacing and not the offset -- the scheduler counts from
    // whenever the rule was created -- so a rule firing on :02, :07, :12 is behaving
    // exactly as scheduled. Measured against the exact instants :00, :05, :10 it
    // matched nothing at all and reported 0%; measured against the window it falls
    // in, which minute the rule happens to have been created on cannot move the
    // figure.
    //
    const MON_1002_EDT = new Date('2026-03-16T14:02:00Z');   // Mon 10:02
    const MON_1007_EDT = new Date('2026-03-16T14:07:00Z');   // Mon 10:07

    it('files a five minute run under the window it lands in', () => {
        expect(coverageBucket('us-national-weather', 'minute', MON_1002_EDT)).toEqual(MON_1000_EDT);
        expect(coverageBucket('sec', 'minute', MON_1007_EDT)).toEqual(MON_1005_EDT);
    });

    it('leaves a run already on the window start alone', () => {
        expect(coverageBucket('sec', 'minute', MON_1005_EDT)).toEqual(MON_1005_EDT);
    });

    it('holds a named-minute stream to the exact instant', () => {
        //
        // the point of keeping stock-market exact: its cron promises :00, :10, :20, so
        // a run at :02 IS off schedule and has to count as one. Windowing it would
        // hide a real fault.
        //
        expect(coverageBucket('stock-market', 'minute', MON_1002_EDT)).toEqual(MON_1002_EDT);
    });

    it('changes nothing at the coarser rates', () => {
        //
        // the aggregator has already filed each row under its own unit at those rates
        // -- it dates an hourly row to the top of its hour -- so the row sits on the
        // boundary 'expectedIntervals' enumerates and there is nothing left to snap.
        //
        ['hour', 'day', 'month'].forEach(rate => {
            expect(coverageBucket('sec', rate, MON_1002_EDT)).toEqual(MON_1002_EDT);
        });
    });

    it('changes nothing for a stream with no spacing at all', () => {
        expect(coverageBucket('bls', 'minute', MON_1002_EDT)).toEqual(MON_1002_EDT);
        expect(coverageBucket('stock-split', 'minute', MON_1002_EDT)).toEqual(MON_1002_EDT);
    });

    it('passes an unknown stream and an unusable date straight through', () => {
        expect(coverageBucket('nosuchstream', 'minute', MON_1002_EDT)).toEqual(MON_1002_EDT);
        expect(coverageBucket('sec', 'minute', null)).toBeNull();
        expect(coverageBucket('sec', 'minute', 'not-a-date')).toBe('not-a-date');
        expect(coverageBucket('sec', 'minute', new Date('nope')).toString()).toBe('Invalid Date');
    });

    it('does not move a run into the hour before it', () => {
        //
        // both spacings in the table divide 60, so a window cannot straddle the top of
        // an hour -- a run at :01 belongs to :00 of its own hour, never to :55 of the
        // one before.
        //
        const MON_1001_EDT = new Date('2026-03-16T14:01:00Z');

        expect(coverageBucket('sec', 'minute', MON_1001_EDT)).toEqual(MON_1000_EDT);
    });

    it('leaves the original date untouched', () => {
        //
        // it returns a new Date rather than mutating -- the caller is iterating the
        // rows the chart is drawing, and moving one would move the point on screen.
        //
        const when = new Date(MON_1002_EDT.getTime());

        coverageBucket('sec', 'minute', when);

        expect(when).toEqual(MON_1002_EDT);
    });
});

describe('coverageSupported', () => {
    it('rejects an unknown stream', () => {
        expect(coverageSupported('nosuchstream', 'day')).toBe(false);
    });

    it('rejects a rate the chart does not offer', () => {
        //
        // gated on ROLLING_WINDOW, so 'second' -- which the frontend deliberately
        // does not carry -- is refused here too rather than being graded against
        // a window that does not exist.
        //
        expect(coverageSupported('stock-market', 'second')).toBe(false);
        expect(coverageSupported('stock-market', 'week')).toBe(false);
    });

    it('supports the monthly rate for every stream, however it is partitioned', () => {
        //
        // FIXED: a day-partitioned stream used to be refused here. Twelve months is
        // ~365 day partitions -- past both the longest url the api accepts and its
        // own 31 item cap -- so that rate asked only for the current month, and
        // the eleven months never requested would have been graded as gaps.
        //
        // The page now sends a stream name rather than paths, and the api resolves the
        // window itself, so the whole window arrives for a day-partitioned stream too
        // and there is nothing left for the gate to protect against.
        //
        expect(coverageSupported('bls', 'month')).toBe(true);                    // year
        expect(coverageSupported('stock-split', 'month')).toBe(true);  // year
        expect(coverageSupported('sec', 'month')).toBe(true);                    // day
        expect(coverageSupported('stock-market', 'month')).toBe(true);            // day
        expect(coverageSupported('us-national-weather', 'month')).toBe(true);      // day
    });

    it('supports the minute rate only where a spacing is known', () => {
        expect(coverageSupported('stock-market', 'minute')).toBe(true);
        expect(coverageSupported('us-national-weather', 'minute')).toBe(true);
        expect(coverageSupported('sec', 'minute')).toBe(true);
        expect(coverageSupported('bls', 'minute')).toBe(false);
        expect(coverageSupported('stock-split', 'minute')).toBe(false);
    });

    it('supports the hourly and daily rates for every stream', () => {
        Object.keys(INGEST_SCHEDULE).forEach(stream => {
            expect(coverageSupported(stream, 'hour')).toBe(true);
            expect(coverageSupported(stream, 'day')).toBe(true);
        });
    });
});

describe('runsContinuously', () => {
    it('is true only for a stream with no hour and no weekday restriction', () => {
        //
        // this decides whether the REPORT is asked to fill empty intervals, which
        // is a different question from whether coverage can be stated. The fill
        // treats every empty interval as a gap, so on a weekday-only stream it
        // would draw a zero across every weekend and show an outage that never
        // happened.
        //
        expect(runsContinuously('us-national-weather')).toBe(true);
    });

    it('is false for an hour-restricted stream', () => {
        expect(runsContinuously('sec')).toBe(false);
        expect(runsContinuously('stock-market')).toBe(false);
        expect(runsContinuously('bls')).toBe(false);
        expect(runsContinuously('stock-split')).toBe(false);
    });

    it('is false for an unknown stream', () => {
        expect(runsContinuously('nosuchstream')).toBe(false);
        expect(runsContinuously(null)).toBe(false);
    });
});

describe('expectedIntervals', () => {
    const NOW = new Date('2026-03-16T14:00:00Z');   // Mon 10:00 eastern

    it('returns nothing when coverage is unsupported', () => {
        //
        // 'sec' at the monthly rate used to belong here, back when a day-partitioned
        // stream could not fetch that window. It is graded now -- see the
        // coverageSupported case above.
        //
        expect(expectedIntervals('stock-split', 'minute', NOW)).toEqual([]);
        expect(expectedIntervals('bls', 'minute', NOW)).toEqual([]);
        expect(expectedIntervals('nosuchstream', 'day', NOW)).toEqual([]);
    });

    it('enumerates a five minute window on the five', () => {
        //
        // twelve stops in a trailing hour for a stream on 'rate(5 minutes)', every
        // one of them a multiple of five. weather is unrestricted, so this reaches
        // the spacing alone with no hour or weekday gate in front of it.
        //
        const intervals = expectedIntervals('us-national-weather', 'minute', NOW);

        expect(intervals).toHaveLength(12);
        intervals.forEach(v => expect(v.getMinutes() % 5).toBe(0));
    });

    it('grades a monthly window for a day-partitioned stream', () => {
        //
        // the point of the batching change: the twelve month window now arrives for
        // these streams, so it can be counted against.
        //
        expect(expectedIntervals('sec', 'month', NOW).length).toBeGreaterThan(1);
        expect(expectedIntervals('stock-market', 'month', NOW).length).toBeGreaterThan(1);
        expect(expectedIntervals('us-national-weather', 'month', NOW).length).toBeGreaterThan(1);
    });

    it('returns nothing for a rate with no window', () => {
        expect(expectedIntervals('stock-market', 'second', NOW)).toEqual([]);
    });

    it('generates intervals rather than reading them off a report', () => {
        //
        // the whole point: the report only carries an interval something landed
        // in, and the missing ones are exactly what is being counted.
        //
        const intervals = expectedIntervals('us-national-weather', 'day', NOW);

        expect(intervals.length).toBeGreaterThan(0);
        intervals.forEach(d => expect(d).toBeInstanceOf(Date));
    });

    it('runs oldest first', () => {
        const intervals = expectedIntervals('us-national-weather', 'day', NOW);

        for (let i = 1; i < intervals.length; i++) {
            expect(intervals[i].getTime()).toBeGreaterThan(intervals[i - 1].getTime());
        }
    });

    it('omits weekends for a weekday-only stream', () => {
        //
        // the reason coverage does not need FillEmptyBuckets: it counts only the
        // intervals it expects, so a weekend is never a gap.
        //
        const intervals = expectedIntervals('sec', 'day', NOW);
        const weekdays = intervals.map(d => new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/New_York', weekday: 'short',
        }).format(d));

        expect(weekdays).not.toContain('Sat');
        expect(weekdays).not.toContain('Sun');
    });

    it('includes weekends for a stream that runs every day', () => {
        const intervals = expectedIntervals('us-national-weather', 'day', NOW);
        const weekdays = new Set(intervals.map(d => new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/New_York', weekday: 'short',
        }).format(d)));

        expect(weekdays.has('Sat') || weekdays.has('Sun')).toBe(true);
    });

    it('steps a month window by months, not by days', () => {
        //
        // stepping a twelve month window by days would enumerate ~365 stops and
        // count each as an interval, reporting coverage against 365 expected
        // months.
        //
        const intervals = expectedIntervals('bls', 'month', NOW);

        expect(intervals.length).toBeLessThanOrEqual(12);
    });

    it('keeps every minute interval on the spacing', () => {
        const intervals = expectedIntervals('stock-market', 'minute', NOW);

        intervals.forEach(d => {
            const minute = Number(new Intl.DateTimeFormat('en-US', {
                timeZone: 'America/New_York', minute: 'numeric',
            }).format(d));

            expect(minute % 10).toBe(0);
        });
    });

    it('keeps every hourly interval inside the stream\'s hours', () => {
        const intervals = expectedIntervals('stock-market', 'hour', NOW);

        intervals.forEach(d => {
            const hour = Number(new Intl.DateTimeFormat('en-US', {
                timeZone: 'America/New_York', hour: 'numeric', hour12: false,
            }).format(d)) % 24;

            expect(hour).toBeGreaterThanOrEqual(9);
            expect(hour).toBeLessThanOrEqual(15);
        });
    });

    it('never returns an interval later than now', () => {
        const intervals = expectedIntervals('us-national-weather', 'hour', NOW);

        intervals.forEach(d => expect(d.getTime()).toBeLessThanOrEqual(NOW.getTime()));
    });

    it('does not mutate the date it was given', () => {
        const now = new Date('2026-03-16T14:00:00Z');
        const before = now.getTime();

        expectedIntervals('us-national-weather', 'day', now);

        expect(now.getTime()).toBe(before);
    });
});

describe('the stock tickers (#314)', () => {
    //
    // the S&P 500's stocks quoted every minute from 09:30 to 16:00 eastern on
    // weekdays, but not on a market holiday, nor from 13:00 on an early close.
    // Due from their first run, here the 09:30 poll on Monday 2026-11-02, which
    // the chart dates to the start of its interval at each rate. The fixtures
    // are local times, which jest.config.js pins to New York
    //
    const at = (month, d, h = 0, m = 0) => new Date(2026, month - 1, d, h, m);
    const FIRST = { minute: at(11, 2, 9, 30), hour: at(11, 2, 9), day: at(11, 2), month: at(11, 1) };
    const due = (rate, date) => intervalExpected('stock-tickers', rate, date, FIRST[rate]);

    it('runs on a cron naming every minute, never filled', () => {
        expect(INGEST_SCHEDULE['stock-tickers']).toMatchObject({
            hours: [9, 16],
            opens: [9, 30],
            closes: [16, 0],
            weekdays: true,
            holidays: 'market',
            since: FIRST_RUN,
            every: 1,
            minutes_named: true,
            partition: 'day',
        });
        expect(coverageSupported('stock-tickers', 'minute')).toBe(true);
        expect(runsContinuously('stock-tickers')).toBe(false);
    });

    it('is due from the 09:30 open through the 16:00 close, both included', () => {
        expect(due('minute', at(11, 3, 9, 29))).toBe(false);
        expect(due('minute', at(11, 3, 9, 30))).toBe(true);
        expect(due('minute', at(11, 3, 12, 47))).toBe(true);
        expect(due('minute', at(11, 3, 15, 59))).toBe(true);
        expect(due('minute', at(11, 3, 16, 0))).toBe(true);
        expect(due('minute', at(11, 3, 16, 1))).toBe(false);
    });

    it('owes 391 polls a full day, and 210 on an early close', () => {
        const polls = (d) => Array.from({ length: 24 * 60 }, (unused, m) => at(11, d, 0, m))
            .filter((minute) => due('minute', minute)).length;

        expect(polls(3)).toBe(391);
        expect(polls(27)).toBe(210);
    });

    it('is due in the hours from 9 to 16, for the 16:00 poll', () => {
        expect(due('hour', at(11, 3, 8))).toBe(false);
        expect(due('hour', at(11, 3, 9))).toBe(true);
        expect(due('hour', at(11, 3, 16))).toBe(true);
        expect(due('hour', at(11, 3, 17))).toBe(false);
    });

    it('owes nothing on a weekend or a market holiday, and names the holiday', () => {
        expect(due('day', at(11, 7))).toBe(false);
        expect(due('day', at(11, 26))).toBe(false);
        expect(due('minute', at(11, 26, 10))).toBe(false);
        expect(intervalHoliday('stock-tickers', 'day', at(11, 26))).toBe('Thanksgiving Day');
        expect(intervalHoliday('stock-tickers', 'hour', at(11, 26, 10))).toBe('Thanksgiving Day');
        expect(intervalHoliday('stock-tickers', 'hour', at(11, 26, 20))).toBeNull();
        expect(intervalHoliday('stock-tickers', 'month', at(11, 1))).toBeNull();
    });

    it('stays due on a federal holiday the market trades through', () => {
        //
        // Veterans Day, Wednesday 2026-11-11: the filings' holiday, not the market's
        //
        expect(due('day', at(11, 11))).toBe(true);
        expect(due('minute', at(11, 11, 10))).toBe(true);
        expect(intervalHoliday('stock-tickers', 'day', at(11, 11))).toBeNull();
    });

    it('owes nothing from 13:00 on an early close, the 16:00 poll included', () => {
        //
        // the day after Thanksgiving, Friday 2026-11-27
        //
        expect(due('day', at(11, 27))).toBe(true);
        expect(due('minute', at(11, 27, 12, 59))).toBe(true);
        expect(due('minute', at(11, 27, 13, 0))).toBe(false);
        expect(due('minute', at(11, 27, 16, 0))).toBe(false);
        expect(due('hour', at(11, 27, 12))).toBe(true);
        expect(due('hour', at(11, 27, 13))).toBe(false);
        expect(due('hour', at(11, 27, 16))).toBe(false);
        expect(intervalHoliday('stock-tickers', 'day', at(11, 27))).toBeNull();
    });

    it('owes nothing before its first run', () => {
        expect(due('minute', at(11, 2, 9, 29))).toBe(false);
        expect(due('minute', at(11, 2, 9, 30))).toBe(true);
        expect(due('day', at(10, 30))).toBe(false);
        expect(due('day', at(11, 2))).toBe(true);
        expect(due('month', at(10, 1))).toBe(false);
        expect(due('month', at(11, 1))).toBe(true);
    });

    it('owes nothing at all until it has run, so its coverage reads n/a', () => {
        expect(intervalExpected('stock-tickers', 'day', at(11, 3))).toBe(false);
        expect(intervalExpected('stock-tickers', 'month', at(11, 1))).toBe(false);
        expect(expectedIntervals('stock-tickers', 'day', at(11, 4, 12))).toEqual([]);
        expect(expectedIntervals('stock-tickers', 'day', at(11, 4, 12), FIRST.day).length).toBeGreaterThan(0);
    });

    it('leaves every other stream as it was, whatever first run it is handed', () => {
        expect(intervalExpected('stock-market', 'day', at(11, 3), at(11, 4))).toBe(true);
        expect(intervalExpected('sec-companyfacts', 'day', at(10, 3), at(10, 1))).toBe(false);
    });
});

describe('EWY\'s daily close (#388)', () => {
    //
    // two runs every weekday, at 16:20 eastern and, as a backup, at 20:20, but for a
    // market holiday's (#409). Due from its first run, here Monday 2026-11-02, dated
    // to the start of its interval at each rate. The fixtures are local times, which
    // jest.config.js pins to New York
    //
    const at = (month, d, h = 0, m = 0) => new Date(2026, month - 1, d, h, m);
    const FIRST = { minute: at(11, 2, 16, 20), hour: at(11, 2, 16), day: at(11, 2), month: at(11, 1) };
    const due = (rate, date) => intervalExpected('daily-close', rate, date, FIRST[rate]);

    it('runs twice a weekday, on the market\'s calendar', () => {
        expect(INGEST_SCHEDULE['daily-close']).toEqual({
            hours: [16, 20],
            hours_named: true,
            opens: [16, 20],
            closes: [20, 20],
            weekdays: true,
            holidays: 'market',
            since: FIRST_RUN,
            every: null,
            minutes_named: false,
            partition: 'year',
        });
        expect(runsContinuously('daily-close')).toBe(false);
    });

    it('is due on weekdays, and not at the weekend', () => {
        expect(due('day', at(11, 3))).toBe(true);     // Tue
        expect(due('day', at(11, 6))).toBe(true);     // Fri
        expect(due('day', at(11, 7))).toBe(false);    // Sat
        expect(due('day', at(11, 8))).toBe(false);    // Sun
    });

    it('is due in the 4 PM and 8 PM hours, and in none between them', () => {
        const hours = (d) => Array.from({ length: 24 }, (_, h) => h).filter((h) => due('hour', at(11, d, h)));

        expect(hours(3)).toEqual([16, 20]);    // Tue
        expect(hours(7)).toEqual([]);          // Sat
    });

    it('counts both of a day\'s runs by the hour', () => {
        expect(expectedIntervals('daily-close', 'hour', at(11, 3, 21, 30), FIRST.hour))
            .toEqual([at(11, 3, 16), at(11, 3, 20)]);
    });

    it('owes nothing before its first run, nor at all until it has run', () => {
        expect(due('day', at(10, 30))).toBe(false);   // Fri
        expect(due('day', at(11, 2))).toBe(true);
        expect(due('month', at(10, 1))).toBe(false);
        expect(due('month', at(11, 1))).toBe(true);
        expect(intervalExpected('daily-close', 'day', at(11, 3))).toBe(false);
        expect(expectedIntervals('daily-close', 'day', at(11, 30, 12))).toEqual([]);
    });

    it('counts every weekday of a window but Thanksgiving, the early close after it among them (#409)', () => {
        expect(expectedIntervals('daily-close', 'day', at(11, 30, 12), FIRST.day))
            .toEqual([11, 12, 13, 16, 17, 18, 19, 20, 23, 24, 25, 27, 30].map((d) => at(11, d)));
    });

    it('is graded at every rate but the minute', () => {
        ['hour', 'day', 'month'].forEach((rate) => {
            expect(coverageSupported('daily-close', rate)).toBe(true);
        });
        expect(coverageSupported('daily-close', 'minute')).toBe(false);
        expect(due('minute', at(11, 3, 16, 20))).toBe(false);
    });
});

describe('firstRun', () => {
    const at = (m) => new Date(2026, 10, 2, 10, m);
    const row = (m, priced, ran) => ({ window_start: at(m), price: priced, [`price${THROUGHPUT_KEY}`]: ran });

    it('is the earliest row that carries a record', () => {
        expect(firstRun([row(34, 503, 503), row(32, 503, 503)], 'window_start', ['price'])).toEqual(at(32));
    });

    it('takes a run that priced nothing, since it ran', () => {
        expect(firstRun([row(34, 503, 503), row(32, 0, 503)], 'window_start', ['price'])).toEqual(at(32));
    });

    it('takes a run that found nothing new, and not the same zero where none ran (#382)', () => {
        const zero = (ran) => ({ ...row(32, 0, 0), [`price${RAN_KEY}`]: ran });

        expect(firstRun([row(34, 503, 503), zero(true)], 'window_start', ['price'])).toEqual(at(32));
        expect(firstRun([row(34, 503, 503), zero(false)], 'window_start', ['price'])).toEqual(at(34));
    });

    it('passes over a zero drawn in for a gap, and a row with no date', () => {
        const rows = [row(30, 0, 0), { window_start: null, price: 503 }, { price: 503 }, null, row(33, 503, 503)];

        expect(firstRun(rows, 'window_start', ['price'])).toEqual(at(33));
    });

    it('is null before any run', () => {
        expect(firstRun([], 'window_start', ['price'])).toBeNull();
        expect(firstRun(undefined, 'window_start', ['price'])).toBeNull();
        expect(firstRun([row(30, 503, 503)], 'window_start', undefined)).toBeNull();
    });
});

describe('the S&P 500 Options\' first run of the day (#341)', () => {
    //
    // the 20-minute run is scheduled from 09:00, and collects nothing before
    // the market opens at 09:30, so its first run of a day is 09:40. Monday
    // 2026-11-23, in local times, which jest.config.js pins to New York
    //
    const at = (h, m = 0) => new Date(2026, 10, 23, h, m);

    it('owes the 09:40 run, and not the 09:00 and 09:20 runs the open skips', () => {
        expect(INGEST_SCHEDULE['stock-market'].opens).toEqual([9, 40]);
        expect(intervalExpected('stock-market', 'minute', at(9, 0))).toBe(false);
        expect(intervalExpected('stock-market', 'minute', at(9, 20))).toBe(false);
        expect(intervalExpected('stock-market', 'minute', at(9, 40))).toBe(true);
        expect(intervalExpected('stock-market', 'minute', at(10, 0))).toBe(true);
    });

    it('still owes the 9 o\'clock hour, which holds it', () => {
        expect(intervalExpected('stock-market', 'hour', at(8))).toBe(false);
        expect(intervalExpected('stock-market', 'hour', at(9))).toBe(true);
    });

    it('owes one run in the hour of minutes that spans the open, where it owed three', () => {
        expect(expectedIntervals('stock-market', 'minute', at(9, 59))).toEqual([at(9, 40)]);
    });
});

describe('the S&P 500 Options\' market holidays (#341)', () => {
    //
    // the 20-minute run reads the market's calendar, as the tickers' poll does:
    // no run on a market holiday, and none from 13:00 on an early close. Local
    // times, which jest.config.js pins to New York
    //
    const at = (month, d, h = 0, m = 0) => new Date(2026, month - 1, d, h, m);
    const due = (rate, date) => intervalExpected('stock-market', rate, date);

    it('reads the market calendar', () => {
        expect(INGEST_SCHEDULE['stock-market'].holidays).toBe('market');
    });

    it('owes nothing on Thanksgiving, and names it', () => {
        expect(due('day', at(11, 26))).toBe(false);
        expect(due('hour', at(11, 26, 10))).toBe(false);
        expect(due('minute', at(11, 26, 10, 0))).toBe(false);
        expect(intervalHoliday('stock-market', 'day', at(11, 26))).toBe('Thanksgiving Day');
        expect(intervalHoliday('stock-market', 'hour', at(11, 26, 10))).toBe('Thanksgiving Day');
    });

    it('owes nothing from 13:00 on the early close the day after', () => {
        expect(due('day', at(11, 27))).toBe(true);
        expect(due('hour', at(11, 27, 12))).toBe(true);
        expect(due('minute', at(11, 27, 12, 40))).toBe(true);
        expect(due('minute', at(11, 27, 13, 0))).toBe(false);
        expect(due('hour', at(11, 27, 13))).toBe(false);
        expect(due('hour', at(11, 27, 15))).toBe(false);
        expect(intervalHoliday('stock-market', 'day', at(11, 27))).toBeNull();
    });

    it('stays due on a federal holiday the market trades through, and through a normal afternoon', () => {
        expect(due('day', at(11, 11))).toBe(true);
        expect(due('hour', at(11, 11, 10))).toBe(true);
        expect(due('hour', at(11, 24, 13))).toBe(true);
        expect(due('hour', at(11, 24, 15))).toBe(true);
    });
});

describe('the Stock Splits\' market holidays (#407)', () => {
    //
    // one run each weekday, at midnight. It runs on a market holiday too, and the
    // stream reads the market's calendar all the same, so a holiday with no splits
    // is not scheduled. Local times, which jest.config.js pins to New York
    //
    const at = (year, month, d, h = 0) => new Date(year, month - 1, d, h);
    const due = (rate, date) => intervalExpected('stock-split', rate, date);
    const named = (rate, date) => intervalHoliday('stock-split', rate, date);

    it('reads the market calendar', () => {
        expect(INGEST_SCHEDULE['stock-split'].holidays).toBe('market');
    });

    it('owes nothing on New Year\'s Day, and names it', () => {
        ['day', 'hour'].forEach((rate) => {
            expect(due(rate, at(2027, 1, 1))).toBe(false);
            expect(named(rate, at(2027, 1, 1))).toBe('New Year\'s Day');
        });

        //
        // nothing is due at 01:00 on any day, so the holiday is not why that hour is
        // empty
        //
        expect(due('hour', at(2027, 1, 1, 1))).toBe(false);
        expect(named('hour', at(2027, 1, 1, 1))).toBeNull();
    });

    it.each([
        ['the day before, Thursday 2026-12-31', at(2026, 12, 31)],
        ['Veterans Day 2026, which the market trades through', at(2026, 11, 11)],
        ['the early close of 2026-11-27, whose run is long before 13:00', at(2026, 11, 27)],
    ])('stays due on %s', (_, midnight) => {
        ['day', 'hour'].forEach((rate) => {
            expect(due(rate, midnight)).toBe(true);
            expect(named(rate, midnight)).toBeNull();
        });
    });

    it('names the holiday in Los Angeles on Thursday, the day that holds its run', () => {
        //
        // midnight on New Year's Day in New York is 21:00 on Thursday there. Its
        // Friday holds no run at all: the next one is Monday's, on its Sunday
        //
        const midnight = (day) => new Date(`${day}T08:00:00Z`);

        expect(due('day', midnight('2026-12-30'))).toBe(true);
        expect(due('day', midnight('2026-12-31'))).toBe(false);
        expect(named('day', midnight('2026-12-31'))).toBe('New Year\'s Day');
        expect(due('day', midnight('2027-01-01'))).toBe(false);
        expect(named('day', midnight('2027-01-01'))).toBeNull();
        expect(due('day', midnight('2027-01-03'))).toBe(true);
    });
});

describe('the Daily Closes\' market holidays (#409)', () => {
    //
    // two runs each weekday, at 16:20 and 20:20, both after the close of any day. The
    // stream reads the market's calendar, so neither is due on a market holiday, and
    // both still are on a day the market closes early, at 13:00. Due from the first
    // run, here Monday 2026-11-02, dated to the start of its interval at each rate.
    // Local times, which jest.config.js pins to New York
    //
    const at = ([year, month, d], h = 0) => new Date(year, month - 1, d, h);
    const FIRST = { hour: at([2026, 11, 2], 16), day: at([2026, 11, 2]) };
    const due = (rate, date, stream = 'daily-close') => intervalExpected(stream, rate, date, FIRST[rate]);
    const named = (rate, date) => intervalHoliday('daily-close', rate, date);
    const hoursDue = (day, stream) => Array.from({ length: 24 }, (_, h) => h).filter((h) => due('hour', at(day, h), stream));

    it.each([
        ['Thanksgiving Day', [2026, 11, 26]],
        ['New Year\'s Day', [2027, 1, 1]],
        ['Martin Luther King, Jr. Day', [2027, 1, 18]],
    ])('owes nothing on %s, and names it', (holiday, day) => {
        expect(due('day', at(day))).toBe(false);
        expect(hoursDue(day)).toEqual([]);
        expect(named('day', at(day))).toBe(holiday);

        //
        // nothing is due between the two runs on any day, so the holiday is not why
        // those hours are empty
        //
        expect([15, 16, 17, 19, 20, 21].map((h) => named('hour', at(day, h))))
            .toEqual([null, holiday, null, null, holiday, null]);
    });

    it.each([
        ['the day before a holiday, Thursday 2026-12-31', [2026, 12, 31]],
        ['the day after one, Tuesday 2027-01-19', [2027, 1, 19]],
        ['Veterans Day 2026, which the market trades through', [2026, 11, 11]],
    ])('owes both runs on %s', (_, day) => {
        expect(due('day', at(day))).toBe(true);
        expect(hoursDue(day)).toEqual([16, 20]);
        expect(named('day', at(day))).toBeNull();
    });

    it.each([
        ['2026-11-27, the day after Thanksgiving', [2026, 11, 27]],
        ['2026-12-24, Christmas Eve', [2026, 12, 24]],
        ['2027-07-02, in summer', [2027, 7, 2]],
    ])('owes both runs on the early close of %s, where it ends the S&P 500\'s day at 13:00', (_, day) => {
        expect(due('day', at(day))).toBe(true);
        expect(hoursDue(day)).toEqual([16, 20]);
        expect(named('day', at(day))).toBeNull();

        expect(hoursDue(day, 'stock-market')).toEqual([9, 10, 11, 12]);
        expect(hoursDue(day, 'stock-tickers')).toEqual([9, 10, 11, 12]);
    });

    it('names the holiday in London on Saturday, the day that holds its backup alone', () => {
        //
        // London's Friday the 1st begins at 19:00 on Thursday in New York, so it holds
        // Thursday's backup, which was due, and then the holiday's 16:20. Its Saturday
        // holds the holiday's 20:20, and its Monday an ordinary day's 16:20
        //
        const midnight = (day) => new Date(`${day}T00:00:00Z`);

        expect(due('day', midnight('2027-01-01'))).toBe(true);
        expect(due('day', midnight('2027-01-02'))).toBe(false);
        expect(named('day', midnight('2027-01-02'))).toBe('New Year\'s Day');
        expect(due('day', midnight('2027-01-03'))).toBe(false);
        expect(named('day', midnight('2027-01-03'))).toBeNull();
        expect(due('day', midnight('2027-01-04'))).toBe(true);
    });
});

describe('scheduleDay', () => {
    it('is the eastern day an instant falls on, however it is written', () => {
        expect(scheduleDay(new Date('2026-11-24T03:30:00Z'))).toBe('2026-11-23');   // Mon 22:30
        expect(scheduleDay(new Date('2026-11-23T05:00:00Z'))).toBe('2026-11-23');   // Mon 00:00
        expect(scheduleDay(new Date('2026-11-23T04:59:00Z'))).toBe('2026-11-22');   // Sun 23:59
    });
});

describe('intervalBegun (#341)', () => {
    //
    // whether a stream was running in an interval older than its report's first
    // row. 'ran' is the eastern days its report holds a row on. Local times,
    // which jest.config.js pins to New York
    //
    const at = (month, d, h = 0, m = 0) => new Date(2026, month - 1, d, h, m);
    const MONDAY = new Set(['2026-11-23']);

    it('is running on a day its report holds a row on: the day had begun', () => {
        expect(intervalBegun('stock-market', 'hour', at(11, 23, 9), MONDAY)).toBe(true);
        expect(intervalBegun('StockMarket', 'Minute', at(11, 23, 9, 40), MONDAY)).toBe(true);
    });

    it('is not on another day, nor with no day at all', () => {
        expect(intervalBegun('stock-market', 'hour', at(11, 20, 15), MONDAY)).toBe(false);
        expect(intervalBegun('stock-market', 'day', at(11, 20), MONDAY)).toBe(false);
        expect(intervalBegun('stock-market', 'hour', at(11, 23, 9))).toBe(false);
    });

    it('is running from a since that is a date, with no row at all', () => {
        //
        // the company facts began on Sunday 2026-10-04 (#211), and a month is
        // running once any of it is, as it is due once any of it is
        //
        expect(intervalBegun('sec-companyfacts', 'day', at(10, 5))).toBe(true);
        expect(intervalBegun('sec-companyfacts', 'day', at(10, 3))).toBe(false);
        expect(intervalBegun('sec-companyfacts', 'month', at(10, 1))).toBe(true);
        expect(intervalBegun('sec-companyfacts', 'month', at(9, 1))).toBe(false);
    });

    it('is never running before the first run of a stream due from it (#314)', () => {
        expect(intervalBegun('stock-tickers', 'minute', at(11, 23, 9, 31), MONDAY)).toBe(false);
    });

    it('is not for a stream it does not know', () => {
        expect(intervalBegun('no-such-stream', 'hour', at(11, 23, 9), MONDAY)).toBe(false);
    });
});


describe('the housing market and consumer rates (#344)', () => {
    //
    // every housing feed at 18:00 eastern daily. Of the rates feeds, the prime
    // rate at 17:30 on weekdays, the mortgage rate at 18:00 on mondays, the
    // rest at 18:00 daily. Each is due from its first run, here Monday
    // 2026-11-02, dated to the start of its interval at each rate. The fixtures
    // are local times, which jest.config.js pins to New York
    //
    const at = (month, d, h = 0, m = 0) => new Date(2026, month - 1, d, h, m);
    const FIRST = { hour: at(11, 2, 17), day: at(11, 2), month: at(11, 1) };
    const due = (name, rate, date) => intervalExpected(name, rate, date, FIRST[rate]);

    const MON = at(11, 16);
    const TUE = at(11, 17);
    const FRI = at(11, 20);
    const SAT = at(11, 21);
    const SUN = at(11, 22);

    describe('the streams', () => {
        it('are each the union of their feeds, due once a day at 18:00', () => {
            [INGEST_SCHEDULE.housing, INGEST_SCHEDULE.rates].forEach((s) => {
                expect(s).toMatchObject({
                    hours: [18],
                    weekdays: false,
                    since: FIRST_RUN,
                    every: null,
                    minutes_named: false,
                    partition: 'year',
                });
                expect(s.days).toBeUndefined();
            });
        });

        it('owe a run on every day of the week, the weekend included', () => {
            [MON, TUE, FRI, SAT, SUN].forEach((day) => {
                expect(due('housing', 'day', day)).toBe(true);
                expect(due('rates', 'day', day)).toBe(true);
            });
        });

        it('owe it in the 18:00 hour, and not a weekend\'s 17:00, which only the prime rate runs in on weekdays', () => {
            expect(due('rates', 'hour', at(11, 21, 18))).toBe(true);
            expect(due('rates', 'hour', at(11, 21, 17))).toBe(false);
            expect(due('housing', 'hour', at(11, 16, 18))).toBe(true);
            expect(due('housing', 'hour', at(11, 16, 17))).toBe(false);
        });

        it('owe nothing before a first run', () => {
            expect(intervalExpected('rates', 'day', SAT)).toBe(false);
            expect(intervalExpected('housing', 'day', SAT)).toBe(false);
        });

        it('are graded at every rate but the minute', () => {
            ['housing', 'rates'].forEach((stream) => {
                expect(coverageSupported(stream, 'minute')).toBe(false);
                expect(coverageSupported(stream, 'hour')).toBe(true);
                expect(coverageSupported(stream, 'day')).toBe(true);
                expect(coverageSupported(stream, 'month')).toBe(true);
                expect(runsContinuously(stream)).toBe(false);
            });
        });
    });

    describe('FEED_SCHEDULE', () => {
        it('has one entry per feed of each stream, and no other', () => {
            expect(Object.keys(FEED_SCHEDULE).sort())
                .toEqual([...feedSeries('housing'), ...feedSeries('rates')].sort());
            expect(Object.keys(FEED_SCHEDULE)).toHaveLength(19);
        });

        it('gives every feed INGEST_SCHEDULE\'s five fields, partitioned by year and due from its first run', () => {
            Object.values(FEED_SCHEDULE).forEach((s) => {
                expect(s).toHaveProperty('hours');
                expect(s).toHaveProperty('weekdays');
                expect(s).toHaveProperty('every', null);
                expect(s).toHaveProperty('minutes_named', false);
                expect(s).toHaveProperty('partition', 'year');
                expect(s.since).toBe(FIRST_RUN);
            });
        });

        it('runs every housing feed at 18:00 daily', () => {
            feedSeries('housing').forEach((series) => {
                expect(FEED_SCHEDULE[series]).toMatchObject({ hours: [18], weekdays: false });
                expect(FEED_SCHEDULE[series].days).toBeUndefined();
            });
        });

        it('runs the prime rate at 17:30 on weekdays, and the mortgage rate at 18:00 on mondays', () => {
            expect(FEED_SCHEDULE['fed/prime_rate']).toMatchObject({ hours: [17], opens: [17, 30], weekdays: true });
            expect(FEED_SCHEDULE['fhfa/nmdb_rate']).toMatchObject({ hours: [18], weekdays: false, days: ['Mon'] });
        });

        it('runs the other five rates feeds at 18:00 daily', () => {
            [
                'fed/consumer_credit_terms', 'fdic/national_rates', 'cfpb/apor_fixed',
                'cfpb/apor_adjustable', 'ncua/rates',
            ].forEach((series) => {
                expect(FEED_SCHEDULE[series]).toMatchObject({ hours: [18], weekdays: false });
                expect(FEED_SCHEDULE[series].days).toBeUndefined();
            });
        });

        it('gives each feed an entry of its own, so changing one changes no other', () => {
            const entries = Object.values(FEED_SCHEDULE);

            expect(new Set(entries).size).toBe(entries.length);
        });
    });

    describe('feedSchedule and scheduleFor', () => {
        it('find a feed\'s entry by its series', () => {
            expect(feedSchedule('fed/prime_rate')).toBe(FEED_SCHEDULE['fed/prime_rate']);
            expect(scheduleFor('fhfa/nmdb_rate')).toBe(FEED_SCHEDULE['fhfa/nmdb_rate']);
        });

        it('keep a feed apart from a stream of a like name', () => {
            //
            // 'ncua/rates' is a feed of the rates stream, not the stream
            //
            expect(scheduleFor('ncua/rates')).toBe(FEED_SCHEDULE['ncua/rates']);
            expect(scheduleFor('rates')).toBe(INGEST_SCHEDULE.rates);
            expect(scheduleFor('Rates')).toBe(INGEST_SCHEDULE.rates);
            expect(feedSchedule('rates')).toBeNull();
        });

        it('find nothing for a name that is neither', () => {
            ['housing/nothing', 'fed', '', 'constructor', '__proto__'].forEach((name) => {
                expect(feedSchedule(name)).toBeNull();
                expect(scheduleFor(name)).toBeNull();
            });
            [null, undefined, 42, {}].forEach((name) => {
                expect(feedSchedule(name)).toBeNull();
                expect(scheduleFor(name)).toBeNull();
            });
        });
    });

    describe('a feed graded on its own schedule', () => {
        it('owes the prime rate on weekdays alone, in its 17:00 hour', () => {
            expect(due('fed/prime_rate', 'day', MON)).toBe(true);
            expect(due('fed/prime_rate', 'day', FRI)).toBe(true);
            expect(due('fed/prime_rate', 'day', SAT)).toBe(false);
            expect(due('fed/prime_rate', 'day', SUN)).toBe(false);
            expect(due('fed/prime_rate', 'hour', at(11, 16, 17))).toBe(true);
            expect(due('fed/prime_rate', 'hour', at(11, 16, 18))).toBe(false);
            expect(coverageSupported('fed/prime_rate', 'minute')).toBe(false);
        });

        it('owes the mortgage rate on mondays alone', () => {
            expect(due('fhfa/nmdb_rate', 'day', MON)).toBe(true);
            [TUE, FRI, SAT, SUN].forEach((day) => {
                expect(due('fhfa/nmdb_rate', 'day', day)).toBe(false);
            });
            expect(due('fhfa/nmdb_rate', 'month', at(11, 1))).toBe(true);
        });

        it('owes a daily feed every day', () => {
            [MON, SAT, SUN].forEach((day) => {
                expect(due('ncua/rates', 'day', day)).toBe(true);
                expect(due('housing/home_value', 'day', day)).toBe(true);
            });
        });

        it('expects the mortgage rate\'s mondays, and only them, across a window', () => {
            expect(expectedIntervals('fhfa/nmdb_rate', 'day', at(11, 21, 12), FIRST.day))
                .toEqual([at(11, 2), at(11, 9), at(11, 16)]);
        });

        describe('draws no miss on a day the feed does not run', () => {
            const NOW = at(11, 21, 12);    // Sat
            const rows = (days) => days.map((d) => ({ date: at(11, d) }));
            const WEEKDAYS = [2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20];

            it('for the prime rate, run every weekday', () => {
                expect(missingIntervals(rows(WEEKDAYS), 'fed/prime_rate', 'day', 'date', NOW)).toEqual([]);
            });

            it('for the mortgage rate, run every monday', () => {
                expect(missingIntervals(rows([2, 9, 16]), 'fhfa/nmdb_rate', 'day', 'date', NOW)).toEqual([]);
            });

            it('though the stream\'s daily schedule would have', () => {
                //
                // the same rows read against the rates stream's union, which is
                // why a sub-row is graded on its feed's schedule
                //
                expect(missingIntervals(rows(WEEKDAYS), 'rates', 'day', 'date', NOW))
                    .toEqual([at(11, 7), at(11, 8), at(11, 14), at(11, 15)]);
                expect(missingIntervals(rows([2, 9, 16]), 'rates', 'day', 'date', NOW)).toHaveLength(16);
            });

            it('and still draws one where a run went missing', () => {
                expect(missingIntervals(rows([2, 16]), 'fhfa/nmdb_rate', 'day', 'date', NOW)).toEqual([at(11, 9)]);
                expect(missingIntervals(rows(WEEKDAYS.filter((d) => d !== 11)), 'fed/prime_rate', 'day', 'date', NOW))
                    .toEqual([at(11, 11)]);
            });
        });
    });
});
