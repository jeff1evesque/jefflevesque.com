/**
 * market-calendar.js: the days the stock market is closed, and the days it
 * closes early.
 *
 * The minute stock poll checks each minute against the NYSE's calendar before
 * it quotes anything (#314): a holiday has no polls, and an early-close day
 * none from 13:00 Eastern, its 16:00 closing poll included. So the stock
 * tickers stream's schedule needs the same days to say which minutes were due.
 *
 * Note: the poll's holidays are pandas_market_calendars' NYSE calendar's, and
 *       they are worked out here by that calendar's own rules, for any year,
 *       so no year has to be added (#376). A holiday falls on a date, on a
 *       weekday of a month or, Good Friday, two days before Easter; one on a
 *       weekend is kept on the Friday before or the Monday after, but a
 *       Saturday New Year's Day, which the NYSE does not keep at all. The days
 *       it closed for an event are listed by hand, from that calendar's own
 *       list from 2008 on, so a year before 2008 misses them. A rule changed or
 *       a closing added there has to be made here too: the tests hold every
 *       weekday from 2008 to 2035 to that calendar's answer.
 *
 * Note: the early closes are a COPY of the poll's own list, which the scraper
 *       keeps in its own code, restated as it is: 2026, the year the poll
 *       began, and 2027, the last year its list reaches. The poll extends its
 *       list a year at a time, and a year added there has to be added here
 *       too: a year missing from both reads as a year with no early close.
 *
 * Note: not federal-holidays.js. The market trades on Columbus Day and
 *       Veterans Day, and closes on Good Friday, which is no federal holiday.
 *
 */

const MONDAY = 1;
const THURSDAY = 4;
const SATURDAY = 6;
const SUNDAY = 0;

//
// month (1-12), day, name and, where it has one, the first year kept of the
// holidays on a fixed date
//
const FIXED = [
    [1, 1, 'New Year\'s Day'],
    [6, 19, 'Juneteenth', 2022],
    [7, 4, 'Independence Day'],
    [12, 25, 'Christmas Day'],
];

//
// month (1-12), weekday, which one (1 the first, -1 the last), name and, where
// it has one, the first year kept of the holidays on a weekday of a month
//
const FLOATING = [
    [1, MONDAY, 3, 'Martin Luther King, Jr. Day', 1998],
    [2, MONDAY, 3, 'Washington\'s Birthday'],
    [5, MONDAY, -1, 'Memorial Day'],
    [9, MONDAY, 1, 'Labor Day'],
    [11, THURSDAY, 4, 'Thanksgiving Day'],
];

//
// the weekdays the NYSE closed for an event, 'YYYY-MM-DD': name, as
// pandas_market_calendars' NYSE calendar lists them from 2008. Added by hand
// when the NYSE calls one
//
const CLOSINGS = {
    '2012-10-29': 'Hurricane Sandy Closings',
    '2012-10-30': 'Hurricane Sandy Closings',
    '2018-12-05': 'George H. W. Bush Death',
    '2025-01-09': 'Jimmy Carter Death',
};

//
// the days the session ends at 13:00 Eastern rather than 16:00
//
const EARLY_CLOSES = new Set([
    '2026-07-02',
    '2026-11-27',
    '2026-12-24',
    '2027-07-02',
    '2027-11-26',
    '2027-12-23',
]);

//
// when an early-close day's session ends, as [hour, minute] Eastern
//
export const EARLY_CLOSE = [13, 0];

//
// a calendar day, kept in UTC so that no zone can move it
//
const utcDay = (year, month, day) => new Date(Date.UTC(year, month - 1, day));

const isoDay = (date) => date.toISOString().slice(0, 10);

const addDays = (date, days) => new Date(date.getTime() + days * 86400000);

function nthWeekday(year, month, weekday, n) {
    if (n < 0) {
        const last = utcDay(year, month + 1, 0);
        return addDays(last, -((last.getUTCDay() - weekday + 7) % 7));
    }

    const first = utcDay(year, month, 1);
    return addDays(first, (weekday - first.getUTCDay() + 7) % 7 + 7 * (n - 1));
}

//
// Easter Sunday of a year on the Gregorian calendar, by the anonymous
// Gregorian computus
//
function easter(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;

    return utcDay(year, Math.floor(n / 31), n % 31 + 1);
}

//
// the weekday a holiday on a date closes the market: a Saturday's the Friday
// before, a Sunday's the Monday after. None for a Saturday New Year's Day, the
// one FIXED date in January: the NYSE trades on the Friday, Dec 31, before it
//
function keptOn(date) {
    if (date.getUTCDay() === SATURDAY) {
        return date.getUTCMonth() === 0 ? null : addDays(date, -1);
    }

    return date.getUTCDay() === SUNDAY ? addDays(date, 1) : date;
}

//
// { 'YYYY-MM-DD': name } for the weekdays of a year the market is closed, for
// a holiday or an event. Worked out once a year
//
const YEARS = new Map();

function closedDays(year) {
    if (!YEARS.has(year)) {
        const out = {};
        const kept = (from) => !from || year >= from;
        const close = (date, name) => {
            if (date) {
                out[isoDay(date)] = name;
            }
        };

        FIXED.forEach(([month, day, name, from]) => {
            if (kept(from)) {
                close(keptOn(utcDay(year, month, day)), name);
            }
        });
        FLOATING.forEach(([month, weekday, n, name, from]) => {
            if (kept(from)) {
                close(nthWeekday(year, month, weekday, n), name);
            }
        });
        close(addDays(easter(year), -2), 'Good Friday');
        Object.keys(CLOSINGS).filter((day) => day.startsWith(`${year}-`)).forEach((day) => {
            out[day] = CLOSINGS[day];
        });

        YEARS.set(year, out);
    }

    return YEARS.get(year);
}

/**
 * the market holiday a day is, by name, or null when the market opens: for a
 * 'YYYY-MM-DD' day on the Eastern calendar.
 */
export function marketHoliday(day) {
    const year = /^(\d{4})-\d{2}-\d{2}$/.exec(day);
    const closed = year ? closedDays(Number(year[1])) : {};

    return Object.prototype.hasOwnProperty.call(closed, day) ? closed[day] : null;
}

/**
 * whether the market closes early on a 'YYYY-MM-DD' day, at EARLY_CLOSE.
 */
export function earlyClose(day) {
    return EARLY_CLOSES.has(day);
}
