# Routes

--8<-- "README.md:routes"

The API column names what a route reads; see [APIs](../api/index.md). A route without
one reads static files, or nothing at all.

The routes are declared in
[`jsx/import/route/main-route.jsx`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/route/main-route.jsx).

!!! note "A stream is named by its id"

    `:stream`, and the `?item=` that `/stream` and `/data` take, are a
    stream's id: `stock-market`, `stock-tickers`, `daily-close`, `stock-split`, `bls`,
    `sec`, `sec-companyfacts`, `housing`, `rates` or `us-national-weather`, from
    [`jsx/import/general/stream-id.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/stream-id.js).
    The S&P 500's two streams are `stock-market`, the S&P 500 Options, and
    `stock-tickers`, the S&P 500 Tickers, which `/data` does not list: it has no
    dataset yet. Nor does it list `daily-close`, EWY Daily Close, which has none
    either. The same id is what the site sends the performance api, but for
    `sec-companyfacts`, the SEC's company facts, which it asks for as a series of
    `sec`.

    `?open=`, which `/stream` takes too, names the rows open into their feeds, such as
    `/stream?open=rates,housing`. Only `housing` and `rates` open; any other id is
    ignored.

    `/stream/:stream` is not a page of its own. It is replaced with `/stream?item=`
    and the stream's id, which opens the stream on its own, and is how the alarm
    emails link a stream. A name that is no stream's opens every stream.

    An address naming a stream by a name it used to go by, such as
    `/stream/StockMarket/alarm` or `/data?item=usnationalweather`, still loads, and is
    replaced with the address naming it by its id. The router does that in the browser,
    before the page loads anything; it is not an HTTP redirect.

!!! note "A single unknown segment is not a 404"

    The route table carries `/:user`, so an address one segment deep that matches no
    other route, such as `/no-such-page`, renders the account layout rather than the
    error page. Only deeper unmatched paths reach the 404. A test pins this as a known
    defect; see [Testing](../development/testing.md#tests-that-document-defects).
