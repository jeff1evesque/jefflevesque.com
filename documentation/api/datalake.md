# Datalake

`GET https://api.jefflevesque.com/v1/public/datalake`

What one dataset holds for a month: how its records are distributed, and how many
partitions they occupy. `/data` charts the distribution for the stream and month a
reader chooses.

## Parameters

| Parameter | Values | The application sends |
|---|---|---|
| `Data` | `stock-market`, `stock-tickers`, `daily-close`, `stock-split`, `bls`, `sec`, `sec-companyfacts`, `housing`, `rates`, `us-weather-alert` | the dataset of the stream selected in the listing |
| `Scale` | JSON: `year`, a number, and `month`, two digits as a string | the month on screen, from the month control's arrows or its menu, such as `{"year":2026,"month":"08"}` |

`Data` names a **dataset**, not a stream. Every stream has one, and `/data` lists all ten.
The two are the same string for nine of them, and not for the weather stream, whose id is
answered with a 400:

| Stream | Dataset |
|---|---|
| `stock-market` | `stock-market` |
| `stock-tickers` | `stock-tickers` |
| `daily-close` | `daily-close` |
| `stock-split` | `stock-split` |
| `bls` | `bls` |
| `sec` | `sec` |
| `sec-companyfacts` | `sec-companyfacts` |
| `housing` | `housing` |
| `rates` | `rates` |
| `us-national-weather` | `us-weather-alert` |

The SEC has two datasets: `sec`, its filings, and `sec-companyfacts`, the XBRL numbers
the S&P 500 companies filed. `/data` lists each as a row of its own, SEC Filings and SEC
Company Facts.

`Scale`'s year defaults to the current one. Without a month, the year is described
whole; the application always sends one.

## Response

`report` is an object of two CSV strings, each with a header row:

- **`data-distribution`**: one row per group, with a count of what the dataset holds
  for the month. The grouping columns differ by dataset.
- **`partition`**: a single `count` row, the number of partitions the month occupies.

| Dataset | `data-distribution` columns |
|---|---|
| `stock-market` | `sector`, `industry`, `total_tickers`, `total_records` |
| `stock-tickers` | `sector`, `industry`, `total_tickers`, `total_records` |
| `daily-close` | `category`, `series`, `total_records` |
| `stock-split` | `split_date`, `sector`, `industry`, `total_tickers`, `tickers`, `total_records` |
| `bls` | `category`, `series`, `total_records` |
| `sec` | `category`, `form`, `total_records` |
| `sec-companyfacts` | `category`, `form`, `total_records` |
| `housing` | `category`, `series`, `total_records` |
| `rates` | `category`, `series`, `total_records` |
| `us-weather-alert` | `severity`, `event`, `total_events` |

For `sec-companyfacts`, a fact is counted on the day it was filed, by the form that
filed it, and its `category` is its status against the earlier filings of the same
period:

- `new`: the first time the number was filed.
- `repeated`: a later filing gave the same value, as a 10-Q repeats the prior year's
  quarter beside the current one.
- `changed`: a later filing gave a different value, such as a restatement or a
  reclassification.

Its `partition` count is the days with facts filed: August 2026 is 97,343 facts filed on
21 days. A month keeps gaining facts for about two weeks after it ends, since each daily
run adds the facts filed in the 14 days before it.

For `stock-split`, `sector` is the SEC office that reviews the company's
industry, such as `Office of Life Sciences`, and `industry` is that industry's
SIC title, such as `PHARMACEUTICAL PREPARATIONS`. A split with no company on
file is `other` in both. A day's splits come a row per sector and industry, and
add up to the day.

On a wide screen, `/data` draws the distribution as stacked bars built from
cubes, one bar per group, each cube a round number of records. Clicking a bar
lists what it holds under the chart, and so does the "+N more" on a day's
tooltip. The groups' names start folded into a green bar under the chart,
which shows them, and clicking them folds them again. A day of stock splits
stands two cubes wide, a cube a split, banded by sector, each sector in a color
of its own: pointing at a band lists the day's sectors in their colors, over
the tickers of the one pointed at. A form of company facts is banded by status,
each status in the same color on every form.

On a phone, the page opens on the listing, and a dataset's graph icon opens the
same bars laid on their side: a row per group, with its name, count and share
over its bar of cubes, under titles that sort the rows. A tap on a group opens
what it holds, and a list that runs largest first shows its top 8, then a
button for the rest. Stock splits' rows sit under a legend of the sectors,
which folds away, and a day opens to its tickers under their sectors. Either
way, the listing gives the partition count against the stream.

### Daily closes

`daily-close` is four closing prices, saved each trading day. Its `category` is always
`close`, and its `series` is the price's symbol:

| `series` | The price |
|---|---|
| `EWY` | EWY, a US-listed fund of Korean stocks |
| `$VIX` | the VIX |
| `$VVIX` | the VVIX, the volatility of the VIX |
| `$SPX` | the S&P 500 index |

`total_records` is the days of the month that price was saved, each counted once, and
`partition` is the trading days saved. A month of 21 trading days holds 21 records of
each price, 84 in all. EWY was saved alone at first, from December 28, 2026, so its count
is the larger until the two indexes have a full month. The VVIX joined after them, from
December 31, 2026, and its count is the smaller until it has a full month.

### S&P 500 Tickers

`stock-tickers` is a price a minute for each stock in the S&P 500, saved each trading
day. It answers in `stock-market`'s columns: a row per sector and industry, with the
stocks in it and the prices saved for them that month, about 4 million in a full month.
`partition` is the trading days saved, about 21. Saving began at the end of October 2026,
so an earlier month holds nothing.

### Housing

`housing` is a housing market's prices and listings, 12 feeds in all. Its `category`
is always `housing`, and its `series` is the feed. Nine feeds post monthly figures,
and three post weekly ones:

| Posts | `series` |
|---|---|
| monthly | `home_value`, `home_value_forecast`, `for_sale`, `asking_price`, `price_cuts`, `new_listings`, `rent`, `sale_price`, `days_to_pending` |
| weekly | `for_sale_weekly`, `asking_price_weekly`, `price_cuts_weekly` |

`sale_price` posts a month behind the others. Every feed runs once a day.

### Rates

`rates` is consumer rates from five sources, 7 feeds in all. Its `category` is the
source, and its `series` is the feed:

| `category` | The source | `series` |
|---|---|---|
| `fed` | a central bank | `prime_rate`, `consumer_credit_terms` |
| `fdic` | a deposit insurer | `national_rates` |
| `cfpb` | a consumer finance regulator | `apor_fixed`, `apor_adjustable` |
| `fhfa` | a housing finance agency | `nmdb_rate` |
| `ncua` | a credit union regulator | `rates` |

### How housing and rates count

- **A row is counted on the day it was stored.** A month shows what was collected in
  it, not the period the figures are for.
- **A feed's first month holds its whole history.** Its first run stored every figure
  it had, so the month of that run holds them all. The housing feeds' first month holds
  about 24.9 million rows, far more than any month after it.
- **`partition` is the number of feeds with rows that month.** A month in which all 12
  housing feeds stored rows is `12`.

A housing month, for example, with `partition` `12`:

| `series` | `total_records` |
|---|---|
| `home_value` | 29,820 |
| `home_value_forecast` | 70,176 |
| `for_sale` | 21,564 |
| `asking_price` | 13,604 |
| `price_cuts` | 13,606 |
| `new_listings` | 13,322 |
| `rent` | 8,355 |
| `sale_price` | 4,673 |
| `days_to_pending` | 3,579 |
| `for_sale_weekly` | 80,160 |
| `asking_price_weekly` | 47,632 |
| `price_cuts_weekly` | 47,632 |

A rates month, for example, with four feeds and `partition` `4`:

```json
{
  "report": {
    "data-distribution": "category,series,total_records\nfed,prime_rate,20\nfdic,national_rates,11\ncfpb,apor_fixed,200\ncfpb,apor_adjustable,200\n",
    "partition": "count\n4\n"
  }
}
```

On `/data`, housing draws one bar per feed, all in one color. Rates draws one bar per
source, stacked by feed: five bars, not seven.

## Errors

| Status | `report` |
|---|---|
| 400 | `null`, when `Data` is not one of the datasets or `Scale` names a period the datalake does not hold |
| 500 | an object whose `error` says what could not be computed |

## In the application

- Built by `datalakeUrl`, in
  [`jsx/import/general/api-url.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/api-url.js),
  which also holds each stream's dataset name as `DATASETS`.
- Fetched by `downloadData`, in
  [`jsx/import/layout/data/data.jsx`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/layout/data/data.jsx),
  through one loader per dataset under
  [`jsx/import/general/get-data/distribution/`](https://github.com/jeff1evesque/jefflevesque.com/tree/master/jsx/import/general/get-data/distribution).
  The company facts' loader, `sec-companyfacts.js`, fetches and parses its rows with the
  filings' own, `readSecDistribution` in `sec.js`, since the two answer one shape.
- Read in a web worker per dataset, under
  [`jsx/import/worker/data/distribution/`](https://github.com/jeff1evesque/jefflevesque.com/tree/master/jsx/import/worker/data/distribution).
  The filings' worker, `sec.js`, reads the company facts too.

## Try it

<swagger-ui src="openapi/datalake.json"/>
