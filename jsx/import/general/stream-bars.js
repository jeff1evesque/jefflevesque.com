/**
 * stream-bars.js: one stream's window as a row of bars, one per interval.
 *
 * /stream draws every stream as a row: a bar for each interval of the window the
 * rate reports, from the oldest to the one holding now. What a bar is comes from
 * two places, the rows the report carried and the scraper's own schedule, and
 * nothing here knows what kind of data a stream holds:
 *
 *   - 'reported'  the interval carried rows, and some of their records
 *                 succeeded. Its height is the records that succeeded, and its
 *                 health the share of them that did. 'failed' is what did not.
 *   - 'failed'    the interval carried rows, and not one of their records
 *                 succeeded: a run brought nothing (#239). The scraper writes a
 *                 failed run's rows -- nothing succeeded, and what it was due to
 *                 bring failed -- where it used to write none, which was a miss.
 *                 Nothing arrived either way, so the Coverage figure counts it
 *                 as one.
 *   - 'quiet'     a run was due, worked, and found nothing new (#382): the
 *                 interval carried a row of the stream's own, with nothing
 *                 succeeded and nothing failed. EDGAR was closed on Christmas
 *                 Eve 2026, and every run that day brought no filing. Nothing
 *                 was lost, so the Coverage figure counts it as covered.
 *   - 'missed'    a run was due and the interval carried nothing, by the same
 *                 test the Coverage figure counts -- see 'missingIntervals'.
 *   - 'between'   a minute that holds no run of its own, because the run due in
 *                 its window landed in another minute of it (a 'rate(5 minutes)'
 *                 stream fires wherever its rule was created). Not a miss.
 *   - 'off'       no run was due: a weekend on a weekday-only stream, an hour
 *                 outside its hours, a minute between its runs, a federal
 *                 holiday for the SEC filings (#241). A holiday's bar carries
 *                 its name, 'holiday', and says it (#261).
 *   - 'pending'   a run was due but cannot be called missed yet: the interval
 *                 holding now, or one older than the first row the report
 *                 returned from before the stream was running. See
 *                 'missingIntervals' for why neither counts. An older one the
 *                 stream was running in is missed (#341): the S&P 500's lost
 *                 09:40 run of 2026-11-23 read 'Nothing reported yet'.
 *
 * Note: 'now' is where the window ends, and 'clock' the present. They are one
 *       instant for the window ending now. A window that has ended (#159) ends
 *       before the clock, so its last interval is not still filling, and can be
 *       missed like any other.
 *
 * Note: the bars take the rows the page has already scaled -- bucketed to the
 *       rate, narrowed to its window, the report's padding off and the missing
 *       intervals zeroed (see toggleChartScale in stream.jsx). A zeroed row
 *       carries no throughput, and says no run was in it (see ran-key.js), so
 *       it is read neither as a report nor as a quiet run.
 *
 * Note: a bar carries its health rather than its coverage. A report carries one
 *       row per interval, so a daily bar can say how many records a day brought
 *       and how many failed, but not how many of that day's runs landed.
 *       Coverage is the figure beside the row, and a miss is drawn where it can
 *       be pointed at.
 *
 * Note: a bar's shade is its height again, not its health (#167) -- see
 *       'heightShade' in stream-rows.jsx. Nearly every interval is fully
 *       healthy, so a shade by health drew nearly every bar the same blue. A
 *       bar with failures is marked by a red dot, and its summary says how many
 *       failed and its health.
 *
 */

import THROUGHPUT_KEY from './throughput-key.js';
import RAN_KEY from './ran-key.js';
import {
    coverageBucket,
    coverageSupported,
    firstRun,
    intervalExpected,
    intervalHoliday,
    scheduleFor,
} from './ingest-schedule.js';
import { missingIntervals } from './ingest-gaps.js';
import { stepInterval, windowStart } from './rolling-window.js';

//
// a row's records and throughput, summed over the stream's series
//
// Note: a stream read one series per feed (#344) lists every feed's series
//       here, so its row's bar is all of them. A feed's sub-row hands its one
//       series instead, and its bar is that feed's alone
//
export function rowTotals(item, stream_source) {
    return (stream_source || []).reduce((totals, source) => {
        const records = item[source];
        const throughput = item[`${source}${THROUGHPUT_KEY}`];

        return {
            records: totals.records + (Number.isFinite(records) ? records : 0),
            throughput: totals.throughput + (Number.isFinite(throughput) ? throughput : 0),
        };
    }, { records: 0, throughput: 0 });
}

//
// whether a row is a run that worked and found nothing new (#382): nothing in it
// succeeded or failed, and the report held a row of one of the series itself --
// see ran-key.js. Another series' row does not say it, nor does a zero the page
// drew in or the api padded with
//
export function ranQuiet(item, stream_source) {
    const { records, throughput } = rowTotals(item, stream_source);

    return !records && !throughput
        && (stream_source || []).some((source) => item[`${source}${RAN_KEY}`] === true);
}

//
// every interval of the window, oldest first, as a bar -- see the top of this
// file for what each kind means
//
// Note: 'first_run' is where a schedule that begins with its first run begins
//       (#314), when the caller knows it better than these rows can. A feed's
//       sub-row (#344) hands its stream's: the feed is due from the stream's
//       first run, so a feed that has not run since, or not until later, is
//       missed on the days it was due rather than drawn as never scheduled.
//       Left out, it is the first run in these rows -- see firstRun
//
export function streamBars(chart_data, stream, rate, field_datetime, stream_source, now = new Date(), clock = now, first_run = undefined) {
    const r = String(rate || '').toLowerCase();
    const start = windowStart(r, now);

    if (!start) {
        return [];
    }

    //
    // where a schedule that begins with its first run begins (#314): before
    // it, or before any run at all, nothing was due -- see FIRST_RUN
    //
    const first = first_run === undefined ? firstRun(chart_data, field_datetime, stream_source) : first_run;

    //
    // Note: a stream that names no minute, as one that runs once a day, has none
    //       due at the minute rate, so whether its quiet run was due is asked of
    //       the hour it landed in (#382)
    //
    const due_rate = r === 'minute' && !coverageSupported(stream, r) ? 'hour' : r;

    const reported = new Map();
    const quiet = new Set();
    const rows = [];

    (chart_data || []).forEach((item) => {
        const when = item ? item[field_datetime] : null;

        if (!(when instanceof Date) || isNaN(when)) {
            return;
        }

        const totals = rowTotals(item, stream_source);

        if (totals.throughput > 0) {
            reported.set(when.valueOf(), totals);
        } else if (!ranQuiet(item, stream_source)) {
            return;
        } else if (intervalExpected(stream, due_rate, coverageBucket(stream, r, when), first)) {
            //
            // Note: a quiet run is drawn only where one was due (#382). The
            //       scraper runs on a federal holiday too and finds nothing, and
            //       that day is still not scheduled, by the holiday's name. Asked
            //       of the window the run counts toward, since it can land in any
            //       minute of it
            //
            quiet.add(when.valueOf());
        }

        rows.push({ [field_datetime]: when });
    });

    //
    // a miss is asked of the rows that hold a run, not of every row: the page
    // has already zeroed each missing interval, and a zeroed row would answer
    // that the interval arrived
    //
    // Note: a run that brought nothing still reported: its failures, or that
    //       there was nothing new (#382). It is drawn where it ran, as failed or
    //       as quiet, so it is not called missed as well, and the other minutes
    //       of its window stay between runs (#239)
    //
    // Note: nor is it asked of a quiet run only where one was due. A holiday's
    //       say the stream was running, so a run lost the morning after is
    //       missed, and not waited for
    //
    const missing = new Set(
        missingIntervals(rows, stream, r, field_datetime, now, clock, first_run).map((when) => when.valueOf())
    );
    const covered = new Set(
        rows.map((row) => coverageBucket(stream, r, row[field_datetime]).valueOf())
    );

    const bars = [];

    for (let cursor = start; cursor && cursor <= now; cursor = stepInterval(cursor, r)) {
        const key = cursor.valueOf();
        const row = reported.get(key);

        if (row && row.records > 0) {
            bars.push({
                start: new Date(key),
                kind: 'reported',
                records: row.records,
                failed: Math.max(0, row.throughput - row.records),
                health: Math.min(1, row.records / row.throughput),
            });
        } else if (row) {
            bars.push({ start: new Date(key), kind: 'failed', records: 0, failed: row.throughput, health: 0 });
        } else if (quiet.has(key)) {
            bars.push({ start: new Date(key), kind: 'quiet' });
        } else if (missing.has(key)) {
            bars.push({ start: new Date(key), kind: 'missed' });
        } else if (!intervalExpected(stream, r, cursor, first)) {
            const holiday = intervalHoliday(stream, r, cursor);

            bars.push({ start: new Date(key), kind: 'off', ...(holiday ? { holiday } : {}) });
        } else if (covered.has(key)) {
            bars.push({ start: new Date(key), kind: 'between' });
        } else {
            bars.push({ start: new Date(key), kind: 'pending' });
        }
    }

    return bars;
}

//
// when a bar's interval was, in the reader's own zone, to the unit of the rate
//
export function barWhen(start, rate) {
    const r = String(rate || '').toLowerCase();
    const options = {
        month: { year: 'numeric', month: 'long' },
        day: { weekday: 'short', month: 'short', day: 'numeric' },
        hour: { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' },
        minute: { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
    }[r] || {};

    return start.toLocaleString('en-US', options);
}

//
// what a bar says of itself, under the pointer and to a screen reader
//
export function barSummary(bar) {
    const count = (n) => n.toLocaleString('en-US');

    if (bar.kind === 'reported') {
        const records = `${count(bar.records)} ${bar.records === 1 ? 'record' : 'records'}`;

        return bar.failed
            ? `${records}, ${count(bar.failed)} failed (health ${Math.floor(bar.health * 1000) / 10}%)`
            : records;
    }

    //
    // Note: it says it failed, and how many, so it is not taken for a miss --
    //       the box it is drawn as is the same (#239)
    //
    if (bar.kind === 'failed') {
        return `Failed: ${count(bar.failed)} failed, nothing succeeded`;
    }

    //
    // Note: a holiday's bar says which holiday (#261). A weekend explains itself
    //       by its date, a Sat or a Sun, and a Monday not scheduled does not
    //
    return {
        quiet: 'Ran, nothing new',
        missed: 'Missed: a run was due, and nothing reported',
        between: 'Between runs: the run due here landed in another minute',
        off: bar.holiday ? `Not scheduled: ${bar.holiday}` : 'Not scheduled',
        pending: 'Nothing reported yet',
    }[bar.kind] || '';
}

//
// the days a schedule naming one day runs on, as the label says it (#344)
//
const EVERY_DAY = {
    Mon: 'Mondays',
    Tue: 'Tuesdays',
    Wed: 'Wednesdays',
    Thu: 'Thursdays',
    Fri: 'Fridays',
    Sat: 'Saturdays',
    Sun: 'Sundays',
};

//
// how often a stream runs, in a few words, from its schedule -- 'weekdays, every
// 20 min'. Empty for a stream with no schedule.
//
// Note: a feed's series ('fed/prime_rate') reads its own schedule (#344), as
//       every schedule call does -- see scheduleFor in ingest-schedule.js. One
//       that runs on a single day says the day, and only the day: 'Mondays'.
//       Once a day is all a day can hold, so it goes without saying
//
// Note: a stream that runs on days of its own names the first and the last of
//       them -- 'Mon-Sat, once a day' -- which reads right for a run of days in
//       a row, as the only such schedule is (#211)
//
// Note: a schedule that names two hours has a run in each: 'weekdays, twice a
//       day' (#388)
//
export function scheduleLabel(stream) {
    const schedule = scheduleFor(stream);

    if (!schedule) {
        return '';
    }

    if (schedule.every) {
        const every = schedule.every === 1 ? 'every minute' : `every ${schedule.every} min`;

        return `${schedule.weekdays ? 'weekdays' : 'daily'}, ${every}`;
    }

    if (schedule.days && schedule.days.length === 1) {
        return EVERY_DAY[schedule.days[0]] || schedule.days[0];
    }

    if (schedule.days) {
        return `${schedule.days[0]}-${schedule.days[schedule.days.length - 1]}, once a day`;
    }

    const times = schedule.hours_named ? 'twice a day' : 'once a day';

    return schedule.weekdays ? `weekdays, ${times}` : times;
}
