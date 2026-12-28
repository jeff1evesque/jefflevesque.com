# APIs

Every page that shows data reads it from one of four public APIs, called from the
reader's browser at runtime. A signed-in reader's alarm subscriptions are kept by a
fifth, the account API, which answers only them. The application has no server of its
own between any of them.

| API | Endpoint | Read by |
|---|---|---|
| [Performance](performance.md) | `https://api.jefflevesque.com/v1/public/performance` | `/stream` |
| [Datalake](datalake.md) | `https://api.jefflevesque.com/v1/public/datalake` | `/data` |
| [Knowledge graph](knowledge-graph.md) | `https://api.jefflevesque.com/v1/public/knowledge-graph` | `/graph`, `/` |
| [Knowledge graph tables](knowledge-graph.md#response-the-tables) | `https://api.jefflevesque.com/v1/public/knowledge-graph/tables/<question>`, and, for stock prices, `/v1/private/knowledge-graph/tables/<question>`, which no page asks | `/graph/retrieval` — see below |
| [Model](model.md) | `https://api.jefflevesque.com/v1/public/model`, and `/v1/private/model` for the picks | `/model`, `/model/:model`, `/model/:model/picks`, `/model/:model/zips`, `/model/:model/pairs` |
| [Account](account.md) | `https://api.jefflevesque.com/v1/private/notifications` | `/stream/:stream/alarm`, `/stream`, `/model/:model/alarm`, `/model`, `/model/:model`, `/:user/settings` |

## What they share

The four public APIs share all of the below. The account API shares only the envelope
and the errors inside it: it takes a CORS preflight, its requests carry a sign-in token,
and it answers this site's origin alone. See [Account](account.md). The model API's
private path, which serves the picks, answers the same way. See
[Model](model.md#signed-in-readers-the-picks). The knowledge graph API's private path,
which serves stock prices to an admin alone, takes the same token. See
[Knowledge graph](knowledge-graph.md#for-an-admin-stock-prices).


- **GET, with a query string.** Each is a single endpoint read with a GET request, and
  every parameter the application sends goes in the query string.
- **The `report` envelope.** Every response, success or failure, is a JSON object with
  one key, `report`. What `report` holds differs by API: a CSV string, an object of CSV
  strings, or JSON.
- **Errors inside the envelope.** A failed request answers a 4xx or 5xx status, and
  `report` carries a message, an object with an `error` message, or `null`. Each API's
  page lists its own.
- **Any origin.** Each answers a plain GET with `Access-Control-Allow-Origin: *`, which
  is what lets the application, and Try it out on these pages, call them from a
  browser. A CORS preflight is refused, so a request that would need one, such as one
  with a custom header or a method other than GET, cannot be made from a browser.
- **A rate limit.** One address may make so many requests in a few minutes, today 100
  in 5 minutes, and an answer from the cache counts too. Past it, a request answers
  `429`, with a `Retry-After` header giving the seconds to wait, and the envelope's
  `report` carrying an `error` message, the `limit` and the `window_seconds` in force.
  Those numbers can change, so a client should read them from the answer rather than
  assume today's. The application shows a reader a notice under the header for as long
  as the answer says, and `/stream` skips its five-minute refresh until then.

## Where the application builds its requests

Every URL the application fetches from these APIs is built in
[`jsx/import/general/api-url.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/api-url.js),
by `performanceUrl`, `datalakeUrl`, `knowledgeGraphUrl`, `knowledgeGraphTablesUrl` and
`modelUrl`, for the model API's picks by `modelPicksUrl`, and for the account API by
`alarmsUrl`, `modelAlarmsUrl`, `subscriptionsUrl`, `subscriptionUrl` and
`modelSubscriptionUrl`.

The charts on `/stream` and `/data`, and the graphs on `/graph` and `/graph/retrieval`,
carry icons built from the same functions: a page, which opens that API's page here,
and a pair of braces for each request behind what is on screen, which opens it
exactly. Because the page's fetch and the icon share one builder, the icon cannot name
a request the page did not make. `/stream` draws its ten rows from nine requests, so
its braces open a list, a link per row, in which the SEC's two rows share a request. The
Retrieval Graph draws a day from two requests, and carries a pair of braces for each,
marked N for its node types and E for its edge types so the two differ before either is
pointed at.

Each set sits with the thing it describes rather than with the page — in a chart's own
corner, and at the top of the column each graph page draws its graph in.

## Two things called tables

Both graph pages show tables of every node type and edge type below the graph, and
where those rows come from is what tells the two pages apart.

The **Training Graph**, `/graph`, reads them out of the selected build's schema, which
the page has already fetched in order to draw it, so they add no request and are exact
for the build in the picker. Its picker names each build by the day of the tables it
holds, but its rows are **not** that day's tables: those keep four node types every
build leaves out, so only the build's own rows are exact for the graph drawn above them.
It asks the tables API for one thing, its `days`, and only while its listing holds a
build too old to record its own day. See
[Knowledge graph](knowledge-graph.md#response-a-builds-schema).

The **Retrieval Graph**, `/graph/retrieval`, reads them from that API — one day's
`node-types` and `edge-types` — under a picker of **days**, where every row is exact
for the day selected. It chooses what it draws by what can be looked up rather than by
how many nodes a type holds, so its node table leads with each type's entities and
facts.

## How these pages are kept true

Each public API's page renders an OpenAPI document from
[`documentation/api/openapi/`](https://github.com/jeff1evesque/jefflevesque.com/tree/master/documentation/api/openapi),
and three test suites hold those documents to the application:

- [`jsx/__tests__/meta/openapi.test.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/__tests__/meta/openapi.test.js)
  validates every example against its own schema, and checks that each document offers
  only GET from the public server.
- [`jsx/__tests__/general/api-url.test.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/__tests__/general/api-url.test.js)
  fails when a request sends a parameter its document does not declare, or a document
  declares one no request sends, and checks the documented streams, datasets and rates
  against the ones the pages use.
- [`jsx/__tests__/general/api-examples.test.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/__tests__/general/api-examples.test.js)
  feeds each documented example through the loader that reads the real response, so an
  example the application could not read fails there.

The account API's page renders no OpenAPI document, since a private request needs a
signed-in reader's token.

These pages describe what a caller sends and receives. How each service is built is
not documented here.
