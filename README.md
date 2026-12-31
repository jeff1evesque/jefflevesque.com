# jefflevesque.com

[![unicode](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/unicode.yml/badge.svg)](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/unicode.yml)
[![tests](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/tests.yml/badge.svg)](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/tests.yml)
[![docs](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/docs.yml/badge.svg)](https://github.com/jeff1evesque/jefflevesque.com/actions/workflows/docs.yml)
[![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/jeff1evesque/jefflevesque.com/badges/coverage.json)](jsx/jest.config.js)

**[Documentation](https://jeff1evesque.github.io/jefflevesque.com/)** — a
[guide to alarms](https://jeff1evesque.github.io/jefflevesque.com/guide/alarms/) for
readers, the APIs the site is built on, how the application is put together, and how to
develop, test and deploy it. This file is the short version.

<!-- --8<-- [start:overview] -->
A React single-page application for watching data-ingestion pipelines. It charts how
much each stream ingested and how much of it succeeded, lets you set trigger conditions
against a stream, surfaces alarms when one stops behaving, and draws the knowledge graph
built from what was ingested. Sign-in is backed by Cognito.

The ten streams it reports on are all public feeds: the Bureau of Labor Statistics,
the SEC's filings and its company facts, the S&P 500's option chains every 20 minutes
and its stocks every minute, the daily closes of the VIX, the S&P 500 index and a
US-listed fund of Korean stocks (EWY), stock splits, a housing market's prices and
listings, consumer rates from five sources, and US National Weather alerts.

The application is a static bundle with no server of its own. Everything it displays
comes from four public APIs, called from the browser at runtime, and a signed-in
reader's alarm subscriptions are kept by a fifth, the account API, which answers only
them.
<!-- --8<-- [end:overview] -->

## What it does

<!-- --8<-- [start:routes] -->
| Route | | API |
|---|---|---|
| `/` | landing page: a D3 force-directed cluster of the default knowledge graph build, and nothing over it. On a phone it runs from the menu bar to the foot of the screen, edge to edge, its nodes free to come up to the bar | knowledge graph |
| `/stream` | every stream as a row of bars, one per interval of a trailing month / day / hour / minute window: a bar as tall as the records that succeeded, shaded darker the taller it stands on its row (brighter by night), and a crossed box where a run was due and nothing reported. Pointing at a bar brings up when it was and what it holds, and dims the rest of its row; on a phone a tapped bar says so under the rows. Each row ends with its health, ingest coverage and total records, which sort the rows, as the Stream heading sorts them by name -- by their headings, or a sort button on a phone -- and the page reopens sorted the same way, in that browser. A grip at the start of each row drags it into the reader's own order, which the page reopens in, in that browser, and which letting a sort go returns to; Reset order puts the page's order back -- a pill beside the arrows, or the sort button's last choice on a phone. The figures start folded into a green rail, which opens them, set off by a divider as /graph's columns are: its arrow folds them, and it drags them wider or narrower, and the page reopens arranged the same way. A stream's name, with an arrow after it, opens it on its own, its figures in one ruled row as wide as the graph, over a taller graph, with an All streams button over its title: Health and Coverage are green at 95% or more and Health is red under it, Total Records is in the bars' blue, and an info icon after each name says what the figure counts. On a phone the streams are a framed table under a header of Stream and the figure each row shows -- the one it is sorted by, and Coverage otherwise -- both of which sort, and a tap opens one, its figures in three boxes, side by side under its graph. Clicking a bar opens its interval one rate finer -- a day's hours, an hour's minutes, a month's days -- and arrows page back a window at a time, with Now to return. On a phone a menu between the arrows names the window the rows cover -- the latest, then each 20 days, whole day, whole hour or whole year before it, by the rate -- and the arrows step through it. The rate's menu, the arrows and the sort button -- or, for a stream on its own, the api icons in the sort's place -- keep to one line on every phone, smaller on one too narrow for them. Each stream's bell rings, in green, for a signed-in reader subscribed to the stream's alarm. It asks for every stream again every 5 minutes while it is showing, which a button beside the api icons turns off. Housing Market and Consumer Rates each have a button after their name, "12 feeds" or "7 feeds", that opens a sub-row per feed under the row, each with its own bars and health; rates' sub-rows sit under a heading per source. `?rate=` opens it at a rate, `?end=` at a window that has ended, `?item=` with one stream open on its own, and `?open=` with the rows it names opened into their feeds | performance, account |
| `/stream/:stream` | the stream on its own: replaced with `/stream?item=` and the stream's id, which the alarm emails link to | performance, account |
| `/stream/:stream/trigger` | trigger conditions for one stream, charted against its history | |
| `/stream/:stream/alarm` | a stream's ingest alarms, which a signed-in reader switches on and off once they have accepted the terms | account |
| `/data` | the stored data of the nine streams that have a dataset, each with its distribution for a chosen month. It reopens on the stream last charted, with the rows in the order the reader dragged them into, in that browser. On a wide screen the chart's group names fold into a green bar under it, which shows them, and it reopens with them shown or folded as the reader left them. A phone opens on the listing, and a dataset's graph icon opens its chart: the same bars of cubes laid on their side, a row per group under titles that sort them, and a tap on a group opens what it holds. On a phone the month sits in the title row: its arrows step a month back or forward, and its menu picks any month. It keeps to one line beside the title, and with a dataset's api icons, on every phone, smaller on one too narrow for them. `?item=` opens it on a dataset, on a phone on its own, `?month=` on a month, and `?group=` with a group open, and the page writes each into the address as the reader clicks | datalake |
| `/graph` | the **Training Graph**: every published knowledge graph build — the graph a graph neural network trains on — with a picker of the days its builds hold, a legend that lights what it names on the graph, and tables of every node and edge type it holds. Its columns fold and narrow, and the graph drags shorter or a little taller, and it opens the way it was last left | knowledge graph |
| `/graph/:graph` | the same page, opened on one build, so a build can be linked to | knowledge graph |
| `/graph/retrieval` | the **Retrieval Graph**: the same layout, drawn from one published day of the query tables — the graph an LLM's retrieval step reads — with a picker of days, the run that published each and when it wrote the day's tables, the sources the day holds, the day's node types chosen by what can be found by name and named by the vocabularies its predicates file them under, and tables of their entities, facts and edges. Arranged apart from the Training Graph | knowledge graph tables |
| `/graph/retrieval/:day` | the same page, opened on one day, so a day can be linked to | knowledge graph tables |
| `/model` | every model trained each night, one list per task -- what it predicts -- under filters by task, model type and status, which a phone folds behind a button. Model type, from format 13, has a row for each of the listing's types -- graph neural network, recurrent neural network, linear regression, formula, MLP and boosted trees -- with how many models it holds. Each list has a score picker of its own, of the scores its task has: for the stock models loss, up/down AUC, beat-the-average AUC, up/down accuracy, top 10 gain and top 10 wins, for the options model loss, profit AUC, top 10 gain and top 10 wins, and for the option-pairs models top 10 right -- how many of the night's 10 best pairs did better than the middle one of its 100 -- top 10 gain, top 10 wins and loss, opening on top 10 right. A model is listed only on a score and a hold it predicts, so tables-gnn-prices, which predicts only the size of the move, is there on loss with the 1-day hold alone. tables-minutes' holds are 5, 15 and 30 minutes, and the option-pairs models' 20 and 30 days, where a row says the day a hold's first result comes in until it has one. Each row has the model's status (Live, New with its days so far, or Retired), its latest 20-day score against the know-nothing baseline, a trend line of that score over the last 60 days, when its live version went live and how, and how many of its nightly attempts did, or for tables-pairs, a formula, how many go-live checks it passed, and a sort menu orders the lists. Each row has the model's bell after its name, which leads to its alarm page, and rings in green for a signed-in reader who holds the model's alarm; a retired model has none, and nor does a formula, such as tables-pairs, which never gets a new version, or a VIX model, which has no alarm. An options model still trained has See its picks › under its description, which leads to its picks page, for every reader, and an option-pairs model that isn't down or retired See its pairs ›, which leads to its pairs page. Option pairs comes between Stock moves and Option picks. Home values is the last list: tables-housing's row there gives months where the others give days, with "Home values: housing market" under its description. On a phone each row is a card, its bell at the top. Ticking two or three models of one task draws their 20-day track records on one chart over the lists, each in a color it keeps while it stays ticked, and `?compare=` reopens a comparison. Models of different tasks can be compared on a score they share, top 10 gain or top 10 wins, and the chart then has a picker of those two. An option-pairs model is compared only with the other option-pairs models. tables-housing's tick box is disabled, as no other model predicts home values | model, account |
| `/model/:model` | one model: its 20-day score beside the baseline and the other models of its task, when its live version went live, and how many attempts did. Under them, each nightly attempt against the live version, as a dot filled where it went live and hollow where it was kept back, a diamond for a weekly retrain, with a bar per night for how far it beat or missed it; and its track record, each day a dot and its 20-day average a line, beside another model of its task picked from a menu -- or of another task, on top 10 gain or top 10 wins. The score picker is its task's list's, every chart flips loss's axis so up is always better, and every chart has a table of its numbers. The options model's page has a hold picker beside it, 1, 5 or 20 days, which its track record follows. A rates model's page shows it beside the model without the rates, each night's new version scored with and without them, and the rates it reads. tables-gnn-prices' page has no hold picker, offers the size of the move and loss alone, gives weeks where the others give nights, and shows it beside tables-gnn, the model it starts from. tables-minutes' page has a hold picker of 5, 15 or 30 minutes. tables-housing's page has a hold picker of 1, 3 or 12 months, and gives months where the others give days. The option-pairs models' pages have a hold picker of 20 or 30 days, open on top 10 right, and link to the night's 10 best pairs for signed-in readers. Until both holds have a result, a card shows how the model's picks did on the nights it was checked on before it went live, and where a hold has none yet, the page says the day its first comes in. tables-pairs, a formula, counts the go-live checks it passed, and has no attempts chart, no Trained on and no bell; tables-pairs-trained's and tables-pairs-lstm's pages show their weekly attempts, and under their track record how each did against tables-pairs. Each closes with How it works, and sets a pairs model beside pairs models alone. Its bell, beside its name, is the list's. A name that is no model's says so | model, account |
| `/model/:model/alarm` | a model's alarm, which emails a signed-in reader when a new version goes live ahead of its previous version: a switch they turn on once they have accepted the terms, and what sets the alarm off. A retired model's says so, and so do a formula's, such as tables-pairs', which never gets a new version, and a VIX model's, which has no alarm, each with an Unsubscribe for a reader who still holds its alarm, and a name that is no model's says so | model, account |
| `/model/:model/picks` | an options model's picks, for a signed-in reader. A hold picker, 1, 5 or 20 days, which everything under it follows; when to buy and sell -- the day of the data the picks were made from, the next trading day to buy at 9:40 AM at the ask, and the hold's last day to sell at 3:40 PM at the bid; how its top 10 has done held that long over its last 20 scored days, beside a random pick, with a bar for each day; and the top 10 options, ranked by how far the model's chance that each makes money is above the usual chance for options like it, each with its bid and ask (shown only to an admin), the two chances and the gap between them, and a low, middle and high guess of its gain. A box looks up a stock's own options, up to 100 for the hold, and a section at the foot, which folds by its title, says how to read them. On a phone the cards stack and each pick is a card. Signed out, it asks the reader to sign in and asks for no picks; a model taken down shows its record and no picks, picks older than their buy day say so, and a name that is no options model's says so. The menu under a signed-in reader's name lists each options model still trained under Option picks, each leading here | model |
| `/model/:model/zips` | tables-housing's newest predictions, for a signed-in reader: how much it expects each ZIP code's home value to change. A hold picker, 1, 3 or 12 months, which everything under it follows; a box that finds one ZIP code's prediction, beside two simple guesses; and the 10 ZIP codes it expects to rise most and the 10 it expects to fall most. Signed out, it asks the reader to sign in and asks for no predictions; before the first predictions it says there are none yet, and a name that is no home values model's says so. tables-housing's page links here | model |
| `/model/:model/pairs` | an option-pairs model's newest pairs, for a signed-in reader: each a call and a put on the same stock, bought together. When to buy and sell -- the day of the data the pairs were made from, the next trading day to buy both at 9:40 AM at the ask, and the last days of the 20 and 30-day holds to sell at 3:40 PM at the bid, as the pairs are the same for both; the 10 best pairs, each with what to buy, what it costs a share and for one of each (shown, with the stock's price, only to an admin), the move its options are priced for beside the move the stock usually makes, as two bars, and the chance it does better than the night's middle pair; a box that finds a stock's pair, with its place among the night's 100, or why it has none; and how its 10 best have done on each hold, beside a coin flip's 5 right and what all 100 gained, or the day a hold's first result comes in. On a phone each pair is a card. Signed out, it asks the reader to sign in and asks for no pairs; a model taken down says why, with its record; a retired model's says it makes no pairs; before the first pairs it says there are none yet; pairs older than their buy day say so, and a name that is no option-pairs model's says so. The list's row, the model's page and the menu under a signed-in reader's name, under Option picks, lead here | model |
| `/services` | what this site does, with an email address for anyone who wants a site like it | |
| `/login`, `/logout`, `/register`, `/login/reset` | Cognito-backed authentication. A reader can turn on MFA as they sign up, and log in then asks for a code from an authenticator app after the password | |
| `/:user` | the reader's profile, a placeholder | |
| `/:user/settings` | account settings: the reader's email address, which alarms go to, and a code to verify it with; the alarms the reader is subscribed to, a stream's or a model's, each with a way to unsubscribe; MFA, to turn on or off; and their ID token to copy, for calling the account API from a script | account |

Every page comes in a light and a dark theme: light from 7 in the morning until 7 in the
evening on the reader's own clock, and dark the rest of the day. The sun and moon beside
Log in switches to the other one until the next 7 o'clock, through reloads, and then the
schedule takes over again.

When the api says a reader has asked too often, every page says so in a notice under its
header, with how long to wait, and `/stream` holds its five-minute refresh until then.
<!-- --8<-- [end:routes] -->

**Ingest coverage** is the figure on `/stream` worth knowing about: it is the only
number there that can see an interval where a scraper never ran.
[Ingest coverage](https://jeff1evesque.github.io/jefflevesque.com/application/ingest-coverage/)
explains why.

## APIs

| API | Endpoint | Read by | Reference |
|---|---|---|---|
| Performance | `https://api.jefflevesque.com/v1/public/performance` | `/stream` | [Performance](https://jeff1evesque.github.io/jefflevesque.com/api/performance/) |
| Datalake | `https://api.jefflevesque.com/v1/public/datalake` | `/data` | [Datalake](https://jeff1evesque.github.io/jefflevesque.com/api/datalake/) |
| Knowledge graph | `https://api.jefflevesque.com/v1/public/knowledge-graph` | `/graph`, `/` | [Knowledge graph](https://jeff1evesque.github.io/jefflevesque.com/api/knowledge-graph/) |
| Model | `https://api.jefflevesque.com/v1/public/model`, and `/v1/private/model` for the picks | `/model`, `/model/:model`, `/model/:model/picks`, `/model/:model/zips`, `/model/:model/pairs` | [Model](https://jeff1evesque.github.io/jefflevesque.com/api/model/) |
| Account | `https://api.jefflevesque.com/v1/private/notifications` | `/stream/:stream/alarm`, `/stream`, `/model/:model/alarm`, `/model`, `/model/:model`, `/:user/settings` | [Account](https://jeff1evesque.github.io/jefflevesque.com/api/account/) |

Each reference page describes the parameters the application sends and the response it
reads. A public API's has a Swagger UI whose Try it out sends a live request; the account
API's has none, since its requests need a signed-in reader's token.

## Quick start

<!-- --8<-- [start:quick-start] -->
Node **20** is required. Jest 29 and ESLint 9 both refuse to start on older runtimes,
and it is the version CI pins.

```bash
nvm install 20
nvm use 20
```

Install both dependency trees:

```bash
cd jsx  && npm install --force
cd ../scss && npm install
```

Create the two local configuration files from their templates:

```bash
cd jsx
cp aws-exports.js.replace aws-exports.js
cp is_local.js.replace is_local.js
```

Then edit each, replacing every `REPLACE-*` token with a real value. `is_local.js` takes
`true` for local work. The Cognito identifiers in `aws-exports.js` come from the
deployed user pool — they ship in the browser bundle and are not secrets, but they do
have to match the pool you are authenticating against.

Compile and serve:

```bash
cd jsx  && npm run build:prod && mv dist/*.js ../static/js/
cd ../scss && npm run build:css && mv style.css ../static/css/style.css
cd ..   && npx http-server
```
<!-- --8<-- [end:quick-start] -->

## Development

The lint and test machinery, the coverage floor, deployment and this project's
documentation site each have a page:

- [Testing](https://jeff1evesque.github.io/jefflevesque.com/development/testing/)
- [Lint and hooks](https://jeff1evesque.github.io/jefflevesque.com/development/lint/)
- [Deployment](https://jeff1evesque.github.io/jefflevesque.com/operations/deployment/)
- [Workflows](https://jeff1evesque.github.io/jefflevesque.com/operations/workflows/)
- [This documentation](https://jeff1evesque.github.io/jefflevesque.com/operations/documentation/)

## License

BSD 3-Clause. See [`LICENSE`](LICENSE).
