# Ingest coverage

`/stream` reports three figures for each stream: its throughput, its health and its
ingest coverage. Coverage is the one worth knowing about.

## Why health is not enough

Health divides successes by throughput. An interval in which a scraper never ran
writes no rows at all -- no successes, and no failures -- so it moves neither side of
that ratio, and it disappears. A stream whose scraper stopped for a day can still read
a health of 100%.

Coverage is the only figure on the page that can see that day. It counts the
intervals in the window that a run was **due** in, and checks how many of them had a
run that worked, whether or not it found anything new. Its denominator comes from
[`jsx/import/general/ingest-schedule.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/ingest-schedule.js),
which records when each stream's scraper is supposed to run.

!!! warning "The schedule is a copy"

    Each scraper's schedule is declared where the scraper is deployed, and restated in
    `ingest-schedule.js` because the application has no access to that
    infrastructure. A schedule changed there has to be changed here too, or the stream
    reports a coverage it should not. Each entry was confirmed against the live
    performance report before it was written down, but for a new stream's, which has
    no report until it runs. That is the check to repeat.

The schedule reads every hour in eastern time, including for a reader elsewhere: a
reader in California asking whether 09:00 eastern was due must not have their own
09:00 answered instead.

A day on the chart is the reader's own, from their midnight to the next, so it can hold
parts of two eastern days. It is due when any hour of it is. London's Saturday begins at
19:00 on Friday in New York, after Friday's last market run, so no S&P 500 run is due in
it.

## Gaps in the rows

Each stream's row on `/stream` draws a bar per interval of the window. An interval a
run was due in, but that carried no row, is drawn as a short box outlined in red and
crossed, rather than as nothing -- against the same schedule the coverage figure
counts, so a coverage under 100% has a visible miss to point at, unless the window
reaches back before the stream's first row (see [Its color](#its-color)). See
[`jsx/import/general/ingest-gaps.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/ingest-gaps.js),
which finds the missed intervals, and
[`jsx/import/general/stream-bars.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/stream-bars.js),
which draws them.

Three kinds of interval are not misses, and are drawn apart from them:

- an interval whose runs all worked and found nothing new reads "Ran, nothing new", and
  counts as covered. The SEC was closed on Thursday 2026-12-24 by executive order: the
  scraper asked for filings all day, and there were none to find
  ([#382](https://github.com/jeff1evesque/jefflevesque.com/issues/382)). A run that
  never happened leaves no row, and is still missed, and one that failed is still drawn
  as failed: neither is covered;
- an interval no run was due in -- a weekend on a weekday-only stream, a federal
  holiday for the SEC filings, a market holiday or the afternoon of an early close for
  the S&P 500 Tickers and Options, a market holiday for the Daily Closes and the Stock
  Splits, an hour outside its hours, a minute between its runs, or any time before the
  first run of a stream graded from it (see [Its color](#its-color)) -- is a thin
  hatched strip. The Stock Splits run on a market holiday anyway, and a run that finds
  splits is drawn with them, as Christmas 2026's 3 are. The Daily Closes collect nothing
  on a market holiday, unless the session before is still missing a price: a run then
  fetches it, and is drawn with it. An early close, at 13:00, changes nothing for them:
  their runs are at 16:20 and 20:20, so both are due that day, and a lost one is a miss;
- an interval older than the first row the report returned, or the one still filling,
  is left empty: neither can be called a miss yet. The first is a miss after all when
  the stream was already running then: its schedule began earlier, or the report holds
  a row later that same Eastern day. So a day whose first run is lost draws that run's
  hour as a miss, as 11-23's 09:40 S&P 500 Options run would have
  ([#341](https://github.com/jeff1evesque/jefflevesque.com/issues/341)).

A bar's shade is the stream's health in that interval, not its coverage. The report
carries one row per interval, so a daily bar can say how many records a day brought
and how many failed, but not how many of that day's runs landed.

## Its color

A stream shown on its own draws its health and its coverage in green at 95% or more.
Under it, the health turns red, but the coverage keeps the page's own text color:
it never turns red.

The coverage counts every interval a run was due in since the window began, and
that includes the intervals before the stream's first row, which the rows leave
empty rather than crossed. So a stream whose rows start partway through the window
reads low with nothing missed. By the month on 2026-10-04, the S&P 500 Options stream
read 41.67% because its rows start in June, with no miss to point at, and red there
would have been a false alarm.

A schedule can say when it began, and nothing before then counts as due. The SEC's
company facts run once a day at 23:15 eastern, Monday to Saturday, from 2026-10-04, so
their coverage counts from that day rather than from the start of a window reaching
back before it. They are a second feed of the `sec` stream, graded on their own
schedule: on the filings' five minutes, each daily run would read as one run among
hundreds missed.

Four streams had no known start when their schedules were written down: S&P 500 Tickers,
Daily Closes, Housing Market and Consumer Rates. Each is graded from the first run in
the window, so nothing before it counts as due, and a window with no run reads `n/a`.

## History

- [#30](https://github.com/jeff1evesque/jefflevesque.com/issues/30): the bls stream's
  schedule, corrected to the one hour it reports at.
- [#34](https://github.com/jeff1evesque/jefflevesque.com/issues/34): coverage read
  `n/a` at the minute rate for every stream but the S&P 500 Options.
- [#36](https://github.com/jeff1evesque/jefflevesque.com/issues/36): the stock market
  stream's cadence, corrected from 10 minutes to 20.
- [#152](https://github.com/jeff1evesque/jefflevesque.com/issues/152): `/stream` draws
  every stream as a row of bars, and a missed interval as a crossed box.
- [#206](https://github.com/jeff1evesque/jefflevesque.com/issues/206): a stream's own
  coverage is green at 95% or more, and never red.
- [#211](https://github.com/jeff1evesque/jefflevesque.com/issues/211): the SEC's company
  facts, graded once a day from the day their schedule began.
- [#314](https://github.com/jeff1evesque/jefflevesque.com/issues/314): the S&P 500
  Tickers, graded a minute at a time, and on the market's own calendar: no minute of a
  market holiday is due, nor any from an early close on.
- [#382](https://github.com/jeff1evesque/jefflevesque.com/issues/382): an interval whose
  runs worked and found nothing new is covered, rather than missed.
- [#388](https://github.com/jeff1evesque/jefflevesque.com/issues/388): the Daily
  Closes, graded twice a weekday from their first run on, at 16:20 and at their 20:20
  backup, market holidays included at first.
- [#390](https://github.com/jeff1evesque/jefflevesque.com/issues/390): a reader's day is
  due when any hour of it is. It went by the weekday in New York as the day began, so
  outside eastern time some days off read as missed.
- [#407](https://github.com/jeff1evesque/jefflevesque.com/issues/407): the Stock Splits,
  on the market's own calendar: a market holiday with no splits is not scheduled.
- [#409](https://github.com/jeff1evesque/jefflevesque.com/issues/409): the Daily Closes,
  on the market's own calendar too: a market holiday with no prices is not scheduled,
  and an early close is still due both runs.
