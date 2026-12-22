# Knowledge graph

```
GET https://api.jefflevesque.com/v1/public/knowledge-graph
GET https://api.jefflevesque.com/v1/public/knowledge-graph/<id>
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/days
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/node-types
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/edge-types
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/find
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/facts
GET https://api.jefflevesque.com/v1/public/knowledge-graph/tables/neighborhood
```

The published builds of the knowledge graph, and each build's schema: its node types,
its edge types, and how many of each it holds. The **Training Graph**, `/graph`, lets a
reader pick a build, by the day of the tables it holds, and draws it; the front page
draws the default build, and is that graph and nothing else.

The `tables` paths answer a different kind of question. The first two say what a build
**is**; these say what the published tables **contain**, a day at a time — which days
there are, which links and node types a day holds, which entities match some text, and
what is held about one of them. The **Retrieval Graph**, `/graph/retrieval`, draws one
day from them. Four more, about the day's stock quotes, answer only an admin, at the
private address: see [For an admin: stock prices](#for-an-admin-stock-prices).

## The calls

| Request | Answer | The application sends |
|---|---|---|
| `/knowledge-graph` | the listing of builds | on every Training Graph load, to find out which builds exist |
| `/knowledge-graph/<id>` | that build's schema | the build selected in the picker, or named in the address |
| `/knowledge-graph/tables/days` | every published day, with the run that published it | on every Retrieval Graph load, to find out which days exist; and on a Training Graph load while its listing holds a build older than schema `1.5`, to find the day that build holds |
| `/knowledge-graph/tables/node-types` | a day's node types, with what can be looked up in each | the day selected, and a `Limit` of 1000 |
| `/knowledge-graph/tables/edge-types` | the relation catalog | the same `Day`, and a `Limit` of 1000 |
| `/knowledge-graph/tables/find` | entities matching some text | nothing yet |
| `/knowledge-graph/tables/facts` | the values held about one entity | nothing yet |
| `/knowledge-graph/tables/neighborhood` | the edges touching one entity | nothing yet |

**No query string is accepted on either build path.** Those two are told apart by
their paths, so anything on the query string is a caller error rather than something
ignored — including a `?Graph=<id>`, which is how this api was addressed before.

**Each question has its own path.** It was once one path with an `?Operation=`, and
that could not be described: the questions take different sets of values, and a single
path declares one flat list — so any document of it permitted requests the api rejects.
A value meaningless to the path is a `400`, the same way a query string is on a build
path.

Ids are opaque. Take one from the listing and send it back unchanged: a caller that
builds an id by hand is guessing at a format it does not own.

A build id is a path segment, so it is url-encoded on the way out. Ids published so
far need no encoding, but nothing here assumes what is in one.

## Response: the listing

`report` is an object:

| Field | |
|---|---|
| `default` | the id served when the caller names no build -- the service chooses it, rather than it being implied by the order of `graphs`; `null` when nothing is servable |
| `graphs` | every published build, newest first |

Each build in `graphs` carries:

| Field | |
|---|---|
| `id` | the id to send back as the path segment |
| `label` | how the build reads in a list |
| `dataset`, `variant` | which data went in, and how it was built |
| `period` | the partition the build was published under, as `YYYY-MM`. **Not a window over its data** — see below |
| `run`, `built` | when the build's run started, and when the build itself started, in UTC. A schema from `1.10` says when the build finished, in `build_metadata.build_finished_timestamp` — see below |
| `nodes`, `edges` | every node and every edge in the build |
| `sources` | every source the build's run read. **Not always the sources in its graph** — see below |
| `schema_version` | the version of the build's schema, which says which fields the build carries |
| `day` | the day of the tables the build holds, as `YYYY-MM-DD`: from schema `1.5`, and `null` before it — see below |
| `error` | why the build cannot be served, or `null` when it can |

## Response: a build's schema

`report` is the build's schema:

| Field | |
|---|---|
| `node_types` | keyed by node type, each with its `count` and the ontology term it comes from, `source_type_uri`; from version `1.7`, also `stored_dim`, how many features its nodes store |
| `edge_types` | keyed by an opaque label, each naming its `src_type`, `relation` and `dst_type`, with its `count` and its `origin`: `raw`, `enrichment` or `unification` |
| `summary` | totals: `total_node_types`, `total_edge_types`, `total_nodes`, `total_edges` |
| `version` | the schema's version, which says which fields the rest of it carries |
| `build_metadata` | how the build was made. `/graph` reads two fields of it: `sources_in_graph`, from version `1.4`, and `build_finished_timestamp`, from version `1.10`. Another, `day`, from version `1.5`, reaches `/graph` through the listing |
| `relation_groups` | carried through; the application does not read it |

**Every `unification` edge published so far is an `owl:sameAs`**, joining two nodes that
stand for one thing -- a source's own month and the build's unified month, say. The graph
pages name the origin by what its edges assert, `owl:sameAs`, rather than by the builder's
word for how they were made, and their tables find it under either name.

`nodes` in the listing and `node_types` in the schema count different things. A build
holds millions of nodes across well over a hundred node types, and the graph draws one
circle per node **type** -- a slice of them, since not all fit legibly. See
[#46](https://github.com/jeff1evesque/jefflevesque.com/issues/46), where the page
labeled the first figure as the second.

The types the canvas leaves out are not lost: `/graph` lists every `node_types` and
`edge_types` entry in tables below the graph, read from this same response. No further
request is made for them, and nothing there comes from the `tables` paths below, though
`/graph` picks a build by the day of the tables it holds. That day's tables keep four
node types the build leaves out, so the build's own rows are the only ones exact for
the graph drawn above them. The Retrieval Graph reads the tables themselves, where every
row is the day's.

**A build's `sources` are what its run read, not what its graph holds.** From schema
`1.4`, `build_metadata.sources_in_graph` names the sources whose node types reached the
graph, and the two lists can differ by a whole source: the daily run reads `noaa` and
leaves every `noaa` node type out, so a `1.4` build of it has `bls, market, noaa, sec`
as its `sources` and `bls, market, sec` in its graph. `/graph`'s Sources row reads
`sources_in_graph` from a `1.4` schema, and the listing's `sources` from an older one,
which has no account of what reached the graph. Which of the two applies is in the
schema's `version`, so that one row waits for the schema rather than showing the
listing's list first.

**From schema `1.6`, a build reads the SEC's company facts**, the XBRL numbers the S&P 500
companies filed, as the source `sec-companyfacts`, and both lists name it. Its one node
type, `companyfacts_CompanyFact`, is each company's latest numbers, about 15,600 nodes a
day, each linked to the `filings_Issuer` that reported it. Its vocabulary is
`sec/companyfacts`, so the graph pages draw and list it under that namespace, beside the
filings' `sec/filings`.

**From schema `1.7`, each node type says how many features its nodes store**, as
`stored_dim`. A build's `variant` is named for the width of its feature layout, `1024d`,
and keeps that name when a type stores fewer: on the nightly's layout
`market_quotes_OptionSnapshot` stores 173 of the 1024, and those snapshots are about 98%
of a build's nodes; every other type stores all 1024. `/graph` lists each type's number in
a Features column of its node table, and where a build's types store two or more different
numbers, its Build details read the Variant as Multi-D, with a note pointing to that
column. Below `1.7` a build says nothing of its types' widths, and `/graph` shows its
`variant` as before.

**From schema `1.10`, a build says when it finished**, as
`build_metadata.build_finished_timestamp`, once its graph is saved. The listing's `built`
is when the build started, the builder's `build_timestamp`, and keeps its name. `/graph`'s
Build details show the two as one range, Building graph, which waits for the schema, as
Sources does, under Processing data, the listing's `run` to `built`. Below `1.10` a build
records no finish, and its range ends n/a. `1.10` is the first version with two digits
after the point, so compare `version` a part at a time: as text, or as one number, it
comes out below `1.9`.

**`period` is a partition key, not a window over the data.** Builds are published under
a partition -- `YYYY-MM`, nested year then month -- and an `id` is selected from within
it, which is why the listing above holds several builds sharing one `period` and
differing by `run`. It says where a build was published, not what is in it.

Nothing about a build is bounded by its `period`. A build published under `2026-09`
carries 76 distinct dates of its own -- countable as `bls_enrichment_UnifiedDay` in its
schema -- alongside economic series reaching back eighteen years. A caller wanting to
know what a build actually spans has to read the build, and `run` is the only date that
bounds anything: nothing published after it can be in there.

`/graph` deliberately shows no `period`. It read it out first as a derived day range
ending on the run date, then as a month, and both told a reader it was a coverage window.
The partition is in each build's `label`, where it reads as part of a name.

**A build is one day of the tables.** Measured on 2026-09-25, against the listing and
against `node-types` and `edge-types` for every published day: a build leaves out four
node types the tables keep, `cap_Area`, `cap_Geocode`, `cap_Info` and
`weather_WeatherAlert`, which a `1.4` build names in `build_metadata.excluded_node_types`.
With those types and every edge touching them taken out, 10 of the 11 listed builds equal
one day exactly, node for node and edge for edge. Each is the newest published day
**before** the run's UTC date, which is not always the day before the run: the run of
Sunday 09-13 holds Wednesday 09-09, the tables holding no day between, and the run on the
afternoon of 09-16 holds 09-15, though 09-16 is published.

From schema `1.5` a build records that day itself, as `build_metadata.day`, and the
listing carries it as `day`. `/graph` names each build by it: its picker is a picker of
days, as the Retrieval Graph's is, and its build details lead with a Day row. An older
build records no day, and `/graph` names it by the newest day `tables/days` lists before
its run. No older build states that rule; it is how they were run, and the set it
applies to is closed, since a build from `1.5` on never needs it. Where the days cannot
be had, such a build is named by its run time instead.

A day is still not a bound on what a build holds, and `run` is still the only date that
is. One day can have two builds: the 09-10 run and the 09-13 run both hold 09-09, the
second having written that day again. The 09-09 the 09-13 run wrote holds a month of CPI
-- 319 series' one- and twelve-month changes and their price index, 958 nodes -- that
reached the tables after the 09-10 run, and is filed under 09-09 all the same. The 09-10
build matches no day: it is 970 nodes short of that day's tables, and those 958 are most
of them.

## Response: the tables

One question per path, with the values that path takes. `report.rows` is a list of
objects whose columns depend on the question, and an empty list is a legitimate
answer — it was asked and nothing matched.

| Path | Takes | Answers |
|---|---|---|
| `tables/days` | nothing | every published day, newest first, with the `run` that published it, when that run began and finished writing the day's tables, `tables_started` and `tables_finished`, when it began uploading them, `published`, and the `sources` its tables hold: the days the rest may name |
| `tables/node-types` | `Day` | one row per node type that day: its `count` of nodes, its `entities` — the nodes that carry text, and so can be found by name — and its `facts`, the values held about them |
| `tables/edge-types` | optionally `Day` | the relation catalog: which links exist between which node types, how many of each, and whether each came from a source or was derived |
| `tables/find` | `Text`, optionally `Day` | entities whose text matches, as a case-insensitive substring |
| `tables/facts` | `Uri`, optionally `Day` | the values held about one entity |
| `tables/neighborhood` | `Uri`, `Day` | the edges touching one entity, within that day |

**A day says which run published it, and when.** Each `days` row carries a `run`,
written as the listing writes a build's, and it is the `run` of the build that holds the
day: 2026-09-24 names the run of 2026-09-25 at 05:00 UTC, whose build the Training Graph
names by 2026-09-24. `tables_started` and `tables_finished` are when that run began and
finished writing the day's tables, which it does before it builds the day's graph.
`published` is when it began uploading the day, after its build's upload: not when the
tables were written, and not when the day became readable, which nothing records. Any of
them is `null` for a day that does not say, and `tables_started` and `tables_finished` are
`null` for every day published before the builder recorded them.

**A day says which sources its tables hold.** `sources` is the list the builder records
as it publishes a day: every source its run read, and each feed it reads into a table of
its own, such as `stock-split` for the day's stock splits. It is a list of names, sorted,
and it is `null` for a day published before the builder recorded it. A day is never
published again, so nothing its `days` row says ever changes.

**`Limit`** is taken by every path but `days`, which takes nothing at all. It is 100
when left out and 1000 at most, and a larger one is refused with a `400` rather than
cut to the ceiling. A day holds about 155 node types and 838 edge types, so a `Limit`
of 1000 is all of either.

**`Day` is `YYYY-MM-DD`, and names a day that finished publishing** — one `days`
lists. `neighborhood` requires one because the numeric ids the tables join on are
renumbered daily: an edge only means anything joined within its own day. `node-types`
requires one because every day is written whole, so a node counted across days would
be counted once for each day that holds it. A caller following one entity across days
asks for each day in turn and joins on the `Uri`, which does not change.

Where it is optional, a `Day` narrows the answer to that day. Without one, `edge-types`
and `find` read every day in the window and answer a row once for each day holding
it, with nothing on the row to say which; `facts` takes each entity's newest day.

A value meaningless to the path is refused rather than ignored, the same way a query
string is refused on the build paths.

### What the Retrieval Graph reads

`/graph/retrieval` draws one day from `days`, `node-types` and `edge-types`, put into
the shape of a build's schema so the page that draws a build draws it. It chooses the
sixty types it draws by their **`entities`**, not their `count`. Weighed by `count`,
a day is its own build again — on 2026-09-23, 56 of the same 60 node types, led by
nine million market snapshots that carry no name and no value to look up. Weighed by
what can be found by name, it draws the day's 49 named types and the 11 that join
them, and shares 21 of the 60 with its build.

It also draws a type of every source its Sources row names, whatever the type weighs.
By entities a source whose types carry no text weighs nothing: the company facts' one
type is numbers, and so is every one of `market`'s. Such a source's type that joins the
most of what is drawn takes the place of the lightest type drawn, so the canvas still
draws sixty: on 2026-10-02, `market_enrichment_EquitySector` takes an `eci` series'
place.

Its Day details put **Processing data** directly under the Day, from the day's `run` to
its `tables_finished`, and then **Published**, all read from `days`, so the three are on
screen with the picker, above the totals that arrive a round trip later. `/graph`'s Build
details put a build's Processing data in the same place, under its Day, and a day's two
ranges start at the same `run`. They end about two minutes apart, because the run reads
back what it saved before it builds the Training Graph. A day published before the
builder recorded its tables' times reads its range to n/a.

**A day's node types are named by the day's predicates.** A `node-types` row carries no
ontology term, and a type's name can leave its source out: `jolts_Industry` is a type of
`bls/jolts`. The `edge-types` rows carry each relation's `predicate_uri`, which names the
whole vocabulary — `jolts_hasIndustry`'s is `https://jefflevesque.com/ontology/bls/jolts/hasIndustry`
— so every `jolts_` type is drawn and listed under `bls/jolts`, which is what `/graph`
reads off a build's `source_type_uri` for the same type. A prefix no predicate is named
under — `market_quotes`, `sec_common`, `temporal` and `weather`, on every day published
so far — is named by its types' names, and for the first three that is what the uri
says too. Measured on 2026-09-29 against the build of the same run, for every published
day: every node type the two hold is named alike. The days published before 2026-09-21
name flat vocabularies — `ontology/jolts/` — and so do their builds, so both pages draw
those days' types under `jolts`. Their `market_quotes` types are named `market-quotes`,
the one flat vocabulary their builds' uris name, where a later day's are `market/quotes`.

Its Day details carry **Sources** directly under Published, where `/graph`'s Build details
carry theirs under Building graph: the day's `sources` from `days`, so a source the builder adds
to the tables, or stops reading, comes and goes with no change to the page. A day whose
`sources` is `null` lists the sources the day's vocabularies are filed under instead,
`bls, market, noaa, sec` on every day from 2026-09-21, which is what the run that
published each one read. `/graph`'s Sources row for the build of the same run says
`bls, market, sec`, because the build leaves out the four `noaa` node types, and the
tables keep them. A day before 2026-09-21 files no vocabulary under a source, and its
Sources row reads `n/a`.

**A source none of a day's node types come from is outside the graph.** The builder reads
some feeds into a table of their own rather than into the graph, and lists each in the
day's `sources` by its name, as its
[day marker](https://jeff1evesque.github.io/pyg-knowledge-graph-builder/reference/tables/#the-day-marker)
records. `stock-split` is one: the day's stock splits, in the
[`splits/`](https://jeff1evesque.github.io/pyg-knowledge-graph-builder/reference/tables/#splits)
table. No node or edge comes from such a feed, so the canvas, the legend and the tables do
not show it, and the api has no path for its table. Sources puts a small info icon after its
name, with a tooltip saying it is not in the graph. A node
type comes from a source when its namespace begins with the source's name, its parts
joined by hyphens — `bls` for `bls/jolts`, `market` for `market/quotes`, and
`sec-companyfacts` for `sec/companyfacts` — and every type the day holds is asked, not
only the sixty drawn. A day whose `sources` is `null` notes none, since its list is read
off its node types.
{: #sources-outside-the-graph }

## Caching

How long an answer may be kept, by a browser or by the shared cache in front of the
api:

| Answer | `Cache-Control` |
|---|---|
| one naming a `Day` — always, for `node-types` and `neighborhood` | `public, max-age=86400, stale-while-revalidate=604800, stale-if-error=604800` |
| one naming no `Day` | `public, max-age=300` |
| the listing | `public, max-age=300, stale-if-error=86400` |
| `days` | `public, max-age=300, stale-if-error=86400` |
| any error | `no-store` |

A published day is written whole and never rewritten, so an answer naming one cannot
change: it is fresh for a day, and usable stale for a week while a fresh copy is
fetched. An answer naming no day reads the newest days, which a landing day changes.

The listing and `days` change when a night lands, so each is fresh for five minutes,
and a new build or day is answered within five minutes of landing. After that a copy
is kept only while the api is failing, for up to a day, and never answered stale while
a fresh one is fetched.

The shared cache keys on the whole url, query string included.

## Errors

| Status | Path | `report` |
|---|---|---|
| 400 | all | an object whose `error` names the problem: a query string on a build path, an id not shaped like one, a value missing that the path requires (`Day is required for NodeTypes`), a value it does not take, or one not shaped as it takes it |
| 403 | the four price questions | an object whose `error` says prices are for an admin, at the private address: see [below](#for-an-admin-stock-prices) |
| 404 | `/<id>`, `tables/*` but `days` | an object whose `error` says the id is not in the listing, or that the named `Day` is not a published day |
| 500 | all | an object whose `error` says what failed |
| 504 | `tables/facts`, `tables/neighborhood` | an object whose `error` says the question was too large to answer inside the request window |

404 never belongs to the listing or to `days`: neither has an id to miss or a day to
name, and no day published is an empty list of them. A rejected value is never echoed
back in any of these.

A path the api does not serve — `tables/snapshots`, say — is answered `403` before any
service sees it, with `MISSING_AUTHENTICATION_TOKEN` in place of a `report`. That is
what a wrong path looks like, as distinct from a wrong value.

## For an admin: stock prices

```
GET https://api.jefflevesque.com/v1/private/knowledge-graph/tables/quotes
GET https://api.jefflevesque.com/v1/private/knowledge-graph/tables/last-quotes
GET https://api.jefflevesque.com/v1/private/knowledge-graph/tables/minute-quotes
GET https://api.jefflevesque.com/v1/private/knowledge-graph/tables/minute-quotes-at
```

Four more questions give the day's stock quotes, taken every 20 minutes or every minute.
They answer only an admin, at the private address. No page of the site asks them, and
[Try it](#try-it) leaves them out, since it asks the public address.

Each request carries the admin's ID token, as a bearer token, just as
[the picks](model.md#signed-in-readers-the-picks) take a reader's. An admin can copy
theirs from Account Settings, under API access:

```
Authorization: Bearer <ID token>
```

| Path | Takes | Answers |
|---|---|---|
| `tables/quotes` | `Symbol`, `Day` | one stock's snapshots that day, oldest first — about 19, every 20 minutes from 9:40 AM to 3:40 PM Eastern |
| `tables/last-quotes` | `Day` | every stock's last snapshot that day, one row each — about 500 |
| `tables/minute-quotes` | `Symbol`, `Day`, optionally `From` and `To` | one stock's minutes that day, oldest first — 391 on a full day, one a minute from 9:30 AM to 4:00 PM Eastern — or only those from `From` to `To` |
| `tables/minute-quotes-at` | `Day`, `Time` | every stock at that minute, one row each by ticker — about 503 |

Each takes a `Limit` too. `Limit`, `Day` and `report.rows` mean what they do for
[the public tables](#response-the-tables).

**The quotes are stocks only.** An option on the same ticker is a snapshot of its
own, a median 13,224 of them a day against a stock's 19, and `quotes` and
`last-quotes` leave them out. Their columns are named as the tables name them:
`market_quotes_symbol`, `market_quotes_captureTime` (UTC), `market_quotes_lastPrice`,
`market_quotes_openPrice`, `market_quotes_closePrice` — the **previous** session's
close — `market_quotes_netChange`, `market_quotes_netPercentChange` and
`market_quotes_totalVolume`. A `Symbol` is a ticker in capitals, such as `NVDA` or
`BRK.B`, compared for equality: `nvda` is a `400`, not an empty answer.

**The minute quotes are a stock a minute.** `minute-quotes` and `minute-quotes-at` read
the builder's table of one row per S&P 500 stock per minute of the trading day, about
196,000 rows a day. Each row carries the table's own columns, under its own names:
`ticker`, `capture_time` (UTC), `quote_time`, `trade_time`, `bid`, `ask`, `bid_size`,
`ask_size`, `last`, `mark`, `open`, `high`, `low`, `prev_close`, `volume`, `net_change`
and `net_percent_change`. `volume` is the day's running total as of the poll, and
`prev_close` the **previous** session's close, which the two changes are measured from.
`minute-quotes` without `From` or `To` is the stock's whole day, 391 minutes, which wants
a `Limit` past 100. `minute-quotes-at` is about 503 rows, so a `Limit` of 1000 for all of
them, each the row `minute-quotes` answers for its stock with `From` and `To` both that
minute.

**`From`, `To` and `Time` are New York's**, as `HH:MM` on a 24-hour clock: `09:30`, not
`9:30`. Each is converted against its own `Day`, so 10:31 is 14:31 UTC in summer and
15:31 in winter, and each is the whole of its minute: `From=10:00&To=10:30` is 31
minutes, both ends included, and holds a capture taken at 10:30:59. A `From` later than
its `To` is a `400`, rather than an empty answer that would read as a quiet market. A
minute with no poll, such as before 9:30 or after an early close, answers no rows.

**Both wait on the builder.** A day published before it wrote the minute quotes answers
no rows, and until the first day of them is published, both paths answer `404`, with
`nothing published answers this yet`.

### Answers

The private path answers all four alike. Every error but the 401 is an object whose
`error` says what was wrong, as on [the public paths](#errors):

| Status | When |
|---|---|
| 200 | the rows, as above, with `Cache-Control: private, no-store`: no cache keeps them |
| 400 | a value missing that the path requires, a value it does not take, or one not shaped as it takes it, such as a `From` that is not `HH:MM` or is later than its `To` |
| 401 | no valid ID token: none, a malformed one, or one past its hour. The request is refused before it reaches the api, with `{"message": "Unauthorized", ...}` |
| 403 | anyone signed in who is not an admin; and at the public address, anyone at all |
| 404 | the named `Day` is not a published day; and from `minute-quotes` and `minute-quotes-at`, until the first day of minute quotes is published, `nothing published answers this yet` |
| 500 | the question could not be answered |

### Sample questions

The minute quotes answer questions like these, each beside the calls that answer it,
written as paths under `tables/`, where `<day>` is one that `days` lists. `days`, `find`,
`neighborhood` and `facts` are at the public address. The tables are built at night, so
these questions are about past days, not the minute that just happened.

| Question | Call |
|---|---|
| What did AAPL's price do between 10:00 and 10:30 yesterday? | `minute-quotes?Symbol=AAPL&Day=<day>&From=10:00&To=10:30` |
| What were AAPL's bid and ask at 10:31? | `minute-quotes?Symbol=AAPL&Day=<day>&From=10:31&To=10:31` |
| When during the day was AAPL's gap between bid and ask the widest? | `minute-quotes?Symbol=AAPL&Day=<day>&Limit=391`, then `ask - bid` per row |
| How many AAPL shares traded in the first 5 minutes? | `minute-quotes?Symbol=AAPL&Day=<day>&From=09:30&To=09:35`, then the difference in `volume` |
| Which stocks were up the most 5 minutes after the open? | `minute-quotes-at?Day=<day>&Time=09:35&Limit=1000`, sorted on `last / open - 1` |
| Which stocks had the widest gaps between bid and ask at 3:55? | `minute-quotes-at?Day=<day>&Time=15:55&Limit=1000`, sorted on `(ask - bid) / mark` |
| How did bank stocks move in the 10 minutes after the 10:00 JOLTS report? | the banks from `find` and `neighborhood`, then `minute-quotes-at` at 10:00 and 10:10, each with `Limit=1000` |
| How did a stock move in the minutes after it filed with the SEC during market hours? | the filing's time from `facts`, then `minute-quotes` from that minute |
| What did the price really do after a 5-minute prediction? | `minute-quotes?Symbol=<ticker>&Day=<day>&From=<the prediction's minute>&To=<5 minutes later>` |

## In the application

- Built by `knowledgeGraphUrl` and, for the tables, `knowledgeGraphTablesUrl`, in
  [`jsx/import/general/api-url.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/api-url.js).
- Fetched by `getGraphListing`, `getGraphById` and `getGraphSchema`, in
  [`jsx/import/general/get-graph-schema.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/get-graph-schema.js),
  and a day of the tables by `getTableDays` and `getTableDay`, in
  [`jsx/import/general/get-graph-tables.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/get-graph-tables.js).
- Cut down to a slice that can be drawn legibly by
  [`jsx/import/animation/filter-schema.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/animation/filter-schema.js),
  then drawn by
  [`jsx/import/layout/graph/graph.jsx`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/layout/graph/graph.jsx)
  and, on the front page,
  [`jsx/import/animation/graph-cluster.jsx`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/animation/graph-cluster.jsx).
  What differs between the Training Graph and the Retrieval Graph — what each picks
  from, loads, weighs its slice by and says about it, and the day each build holds — is
  in
  [`jsx/import/layout/graph/source.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/layout/graph/source.js).

## Try it

Eight operations, one for each call, and each takes only what its own path takes —
Execute sends what the form shows and nothing else.

**Every published build** takes no parameter; Execute answers the listing, newest
first. Take an id from that answer and give it to **One build's schema**.

**Every published day** likewise takes nothing, and answers the days. Take one and
give it to **A day's node types** and **The relation catalog**, which together are
the day the Retrieval Graph draws. From there the tables follow one another:
**Entities matching some text** to get a `Uri`, that `Uri` to **The values held
about one entity**, and the same `Uri` with a `Day` to **The edges touching one
entity**.

Two filled-in values go stale, and for the same reason. The listing keeps only recent
builds, so an id that has rolled off answers 404 — copy a current one out of the
listing. Published days roll off too, after a year, so a `Day` older than that answers
404 as well; take one from **Every published day** rather than the one filled in here.

<swagger-ui src="openapi/knowledge-graph.json"/>
