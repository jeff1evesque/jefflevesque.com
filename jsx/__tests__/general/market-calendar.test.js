/**
 * market-calendar.test.js: the days the market is closed, and the days it closes
 * early -- the minute stock poll's calendar, restated (#314).
 *
 * The holidays are worked out by pandas_market_calendars' NYSE rules for any
 * year (#376), so what is held here is that every weekday from 2008 to 2035 is
 * closed or open as that calendar answers, its answer pinned below, with the
 * names the 2026 and 2027 list had. The early closes are a copy of the list the
 * scraper keeps for the poll, held to it for 2026 and 2027. And the market's
 * days are not the federal ones.
 */

import { EARLY_CLOSE, earlyClose, marketHoliday } from '../../import/general/market-calendar.js';
import { federalHoliday } from '../../import/general/federal-holidays.js';

//
// the weekdays the market is closed, 'MM-DD' by year, as pandas_market_calendars'
// NYSE calendar answers them (versions 5.4.0 and 5.7.0 agree): its valid days,
// left out of the weekdays from 2008 to 2035
//
const NYSE_CLOSED = {
    2008: ['01-01', '01-21', '02-18', '03-21', '05-26', '07-04', '09-01', '11-27', '12-25'],
    2009: ['01-01', '01-19', '02-16', '04-10', '05-25', '07-03', '09-07', '11-26', '12-25'],
    2010: ['01-01', '01-18', '02-15', '04-02', '05-31', '07-05', '09-06', '11-25', '12-24'],
    2011: ['01-17', '02-21', '04-22', '05-30', '07-04', '09-05', '11-24', '12-26'],
    2012: ['01-02', '01-16', '02-20', '04-06', '05-28', '07-04', '09-03', '10-29', '10-30', '11-22', '12-25'],
    2013: ['01-01', '01-21', '02-18', '03-29', '05-27', '07-04', '09-02', '11-28', '12-25'],
    2014: ['01-01', '01-20', '02-17', '04-18', '05-26', '07-04', '09-01', '11-27', '12-25'],
    2015: ['01-01', '01-19', '02-16', '04-03', '05-25', '07-03', '09-07', '11-26', '12-25'],
    2016: ['01-01', '01-18', '02-15', '03-25', '05-30', '07-04', '09-05', '11-24', '12-26'],
    2017: ['01-02', '01-16', '02-20', '04-14', '05-29', '07-04', '09-04', '11-23', '12-25'],
    2018: ['01-01', '01-15', '02-19', '03-30', '05-28', '07-04', '09-03', '11-22', '12-05', '12-25'],
    2019: ['01-01', '01-21', '02-18', '04-19', '05-27', '07-04', '09-02', '11-28', '12-25'],
    2020: ['01-01', '01-20', '02-17', '04-10', '05-25', '07-03', '09-07', '11-26', '12-25'],
    2021: ['01-01', '01-18', '02-15', '04-02', '05-31', '07-05', '09-06', '11-25', '12-24'],
    2022: ['01-17', '02-21', '04-15', '05-30', '06-20', '07-04', '09-05', '11-24', '12-26'],
    2023: ['01-02', '01-16', '02-20', '04-07', '05-29', '06-19', '07-04', '09-04', '11-23', '12-25'],
    2024: ['01-01', '01-15', '02-19', '03-29', '05-27', '06-19', '07-04', '09-02', '11-28', '12-25'],
    2025: ['01-01', '01-09', '01-20', '02-17', '04-18', '05-26', '06-19', '07-04', '09-01', '11-27', '12-25'],
    2026: ['01-01', '01-19', '02-16', '04-03', '05-25', '06-19', '07-03', '09-07', '11-26', '12-25'],
    2027: ['01-01', '01-18', '02-15', '03-26', '05-31', '06-18', '07-05', '09-06', '11-25', '12-24'],
    2028: ['01-17', '02-21', '04-14', '05-29', '06-19', '07-04', '09-04', '11-23', '12-25'],
    2029: ['01-01', '01-15', '02-19', '03-30', '05-28', '06-19', '07-04', '09-03', '11-22', '12-25'],
    2030: ['01-01', '01-21', '02-18', '04-19', '05-27', '06-19', '07-04', '09-02', '11-28', '12-25'],
    2031: ['01-01', '01-20', '02-17', '04-11', '05-26', '06-19', '07-04', '09-01', '11-27', '12-25'],
    2032: ['01-01', '01-19', '02-16', '03-26', '05-31', '06-18', '07-05', '09-06', '11-25', '12-24'],
    2033: ['01-17', '02-21', '04-15', '05-30', '06-20', '07-04', '09-05', '11-24', '12-26'],
    2034: ['01-02', '01-16', '02-20', '04-07', '05-29', '06-19', '07-04', '09-04', '11-23', '12-25'],
    2035: ['01-01', '01-15', '02-19', '03-23', '05-28', '06-19', '07-04', '09-03', '11-22', '12-25'],
};

//
// the holidays the calendar listed by hand for 2026 and 2027, before it worked
// them out by rule: the rules give these days, and these names
//
const LISTED = {
    '2026-01-01': 'New Year\'s Day',
    '2026-01-19': 'Martin Luther King, Jr. Day',
    '2026-02-16': 'Washington\'s Birthday',
    '2026-04-03': 'Good Friday',
    '2026-05-25': 'Memorial Day',
    '2026-06-19': 'Juneteenth',
    '2026-07-03': 'Independence Day',
    '2026-09-07': 'Labor Day',
    '2026-11-26': 'Thanksgiving Day',
    '2026-12-25': 'Christmas Day',
    '2027-01-01': 'New Year\'s Day',
    '2027-01-18': 'Martin Luther King, Jr. Day',
    '2027-02-15': 'Washington\'s Birthday',
    '2027-03-26': 'Good Friday',
    '2027-05-31': 'Memorial Day',
    '2027-06-18': 'Juneteenth',
    '2027-07-05': 'Independence Day',
    '2027-09-06': 'Labor Day',
    '2027-11-25': 'Thanksgiving Day',
    '2027-12-24': 'Christmas Day',
};

//
// every day of the years from `first` to `last`, 'YYYY-MM-DD'
//
const daysOf = (first, last) => {
    const days = [];

    for (let at = new Date(Date.UTC(first, 0, 1)); at.getUTCFullYear() <= last; at.setUTCDate(at.getUTCDate() + 1)) {
        days.push(at.toISOString().slice(0, 10));
    }

    return days;
};

const weekend = (day) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());

//
// { day: name } for the days of a span the market is closed
//
const closedIn = (first, last) => Object.fromEntries(daysOf(first, last)
    .filter((day) => marketHoliday(day))
    .map((day) => [day, marketHoliday(day)]));

describe('marketHoliday', () => {
    it.each([
        ['2026-01-01', 'New Year\'s Day'],
        ['2026-04-03', 'Good Friday'],
        ['2026-07-03', 'Independence Day'],
        ['2026-11-26', 'Thanksgiving Day'],
        ['2026-12-25', 'Christmas Day'],
        ['2027-03-26', 'Good Friday'],
        ['2027-06-18', 'Juneteenth'],
        ['2027-07-05', 'Independence Day'],
        ['2027-12-24', 'Christmas Day'],
        ['2028-01-17', 'Martin Luther King, Jr. Day'],
        ['2028-04-14', 'Good Friday'],
        ['2028-06-19', 'Juneteenth'],
        ['2028-07-04', 'Independence Day'],
        ['2028-12-25', 'Christmas Day'],
    ])('names %s %s', (day, name) => {
        expect(marketHoliday(day)).toBe(name);
    });

    it('closes every weekday from 2008 to 2035 the NYSE calendar closes, and no other', () => {
        const pinned = new Set(Object.entries(NYSE_CLOSED).flatMap(([year, days]) => days.map((day) => `${year}-${day}`)));
        const weekdays = daysOf(2008, 2035).filter((day) => !weekend(day));

        expect(weekdays).toHaveLength(7305);
        expect(pinned.size).toBe(266);
        expect(weekdays.filter((day) => marketHoliday(day) !== null)).toEqual(weekdays.filter((day) => pinned.has(day)));
    });

    it('names no weekend day, the holiday kept on the weekday beside it', () => {
        expect(daysOf(2008, 2035).filter((day) => weekend(day) && marketHoliday(day) !== null)).toEqual([]);
    });

    it('gives the days and names 2026 and 2027 were listed with', () => {
        expect(closedIn(2026, 2027)).toEqual(LISTED);
    });

    it('holds the nine closings of 2028, with no New Year\'s Day: Jan 1 is a Saturday, and Fri, Dec 31, 2027 trades', () => {
        expect(closedIn(2028, 2028)).toEqual({
            '2028-01-17': 'Martin Luther King, Jr. Day',
            '2028-02-21': 'Washington\'s Birthday',
            '2028-04-14': 'Good Friday',
            '2028-05-29': 'Memorial Day',
            '2028-06-19': 'Juneteenth',
            '2028-07-04': 'Independence Day',
            '2028-09-04': 'Labor Day',
            '2028-11-23': 'Thanksgiving Day',
            '2028-12-25': 'Christmas Day',
        });
        expect(marketHoliday('2027-12-31')).toBeNull();
        expect(marketHoliday('2028-01-03')).toBeNull();
    });

    it('keeps a Sunday New Year\'s Day on the Monday after, and a Saturday holiday on the Friday before', () => {
        expect(marketHoliday('2023-01-02')).toBe('New Year\'s Day');
        expect(marketHoliday('2027-06-18')).toBe('Juneteenth');
        expect(marketHoliday('2027-06-21')).toBeNull();
        expect(marketHoliday('2021-12-24')).toBe('Christmas Day');
        expect(marketHoliday('2021-12-31')).toBeNull();
    });

    it('keeps Juneteenth from 2022 and Martin Luther King, Jr. Day from 1998, as the calendar does', () => {
        expect(marketHoliday('2021-06-18')).toBeNull();
        expect(marketHoliday('2022-06-20')).toBe('Juneteenth');
        expect(marketHoliday('1997-01-20')).toBeNull();
        expect(marketHoliday('1998-01-19')).toBe('Martin Luther King, Jr. Day');
    });

    it('names the days the NYSE closed for an event, as the calendar lists them', () => {
        expect(marketHoliday('2012-10-29')).toBe('Hurricane Sandy Closings');
        expect(marketHoliday('2012-10-30')).toBe('Hurricane Sandy Closings');
        expect(marketHoliday('2018-12-05')).toBe('George H. W. Bush Death');
        expect(marketHoliday('2025-01-09')).toBe('Jimmy Carter Death');
    });

    it('works out Good Friday from Easter in any year', () => {
        expect(marketHoliday('2038-04-23')).toBe('Good Friday');
        expect(marketHoliday('2049-04-16')).toBe('Good Friday');
        expect(marketHoliday('2100-03-26')).toBe('Good Friday');
    });

    it('trades on the federal holidays the market keeps open', () => {
        //
        // Columbus Day and Veterans Day close EDGAR, not the market
        //
        expect(federalHoliday('2026-10-12')).not.toBeNull();
        expect(marketHoliday('2026-10-12')).toBeNull();
        expect(marketHoliday('2026-11-11')).toBeNull();
    });

    it('names no day that is not a holiday, nor anything on an object', () => {
        expect(marketHoliday('2026-11-27')).toBeNull();
        expect(marketHoliday('constructor')).toBeNull();
        expect(marketHoliday('2026-01-01x')).toBeNull();
        expect(marketHoliday('')).toBeNull();
        expect(marketHoliday(undefined)).toBeNull();
    });
});

describe('earlyClose', () => {
    it.each(['2026-07-02', '2026-11-27', '2026-12-24', '2027-07-02', '2027-11-26', '2027-12-23'])(
        'closes early on %s',
        (day) => {
            expect(earlyClose(day)).toBe(true);
        }
    );

    it('closes at 13:00 eastern', () => {
        expect(EARLY_CLOSE).toEqual([13, 0]);
    });

    it('closes on time any other day, a holiday included', () => {
        expect(earlyClose('2026-11-26')).toBe(false);
        expect(earlyClose('2026-11-30')).toBe(false);
    });

    it('closes on time in a year the poll\'s list does not reach yet', () => {
        expect(earlyClose('2028-07-03')).toBe(false);
        expect(earlyClose('2028-11-24')).toBe(false);
    });
});
