/**
 * stream-download.test.jsx: what the /stream page actually asks the api for.
 *
 * downloadData used to be the largest method in the file: a five-way branch on the
 * stream, each assembling its own storage keys out of a list of day partitions. It is
 * now one request builder, because the performance api resolves the artifacts from the
 * stream name it is given. stream-scale.test.jsx covers how the answer is aggregated;
 * this covers the request.
 *
 * What is worth guarding after that move is mostly what is ABSENT. The page must not
 * send storage details it no longer owns -- no key list, no bucket alias, and none of
 * the per-stream report settings that used to sit beside the path each branch built.
 * Sending a stale one would silently override the api's own.
 *
 * Note: get-data.js is mocked. It is the network boundary, and it has its own suite.
 */

//
// signed out: the page asks the account api for the reader's subscriptions on
// mount, for the bells, and the api's session reader imports Amplify, which jest
// cannot load unmocked. The bells themselves are held in stream.test.jsx.
//
jest.mock('../../../import/general/account-api.js', () => ({
    __esModule: true,
    listSubscriptions: jest.fn(() => Promise.resolve(null)),
}));

import React from 'react';
import { render, act, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

jest.mock('../../../import/general/get-data.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

import getData from '../../../import/general/get-data.js';
import StreamLayout from '../../../import/layout/stream/stream.jsx';
import { API_DOCS } from '../../../import/general/api-url.js';
import { STREAMS } from '../../../import/general/stream-id.js';

function setup() {
    const held = React.createRef();

    render(
        <MemoryRouter>
            <StreamLayout ref={held} />
        </MemoryRouter>
    );

    return held.current;
}

//
// the last request made, as { type, url, source, stream }.
//
function lastRequest() {
    const calls = getData.mock.calls;
    const [type, url, , , source, stream] = calls[calls.length - 1];
    return { type, url, source, stream };
}

function paramsOf(url) {
    return new URL(String(url)).searchParams;
}


//
// downloadData calls setState, so every call is wrapped -- see the same note in
// data-download.test.jsx.
//
function download(page, type, rate) {
    act(() => {
        page.downloadData(type, rate);
    });
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe('downloadData, per stream', () => {
    it.each([
        ['stock-market', 'stock-market-ingest'],
        ['daily-close', 'daily-close-ingest'],
        ['stock-split', 'stock-split-ingest'],
        ['bls', 'bls-ingest'],
        ['sec', 'sec-ingest'],
        ['sec-companyfacts', 'sec-ingest'],
        ['us-national-weather', 'us-national-weather-ingest'],
    ])('%s requests the %s report', (type, expected) => {
        //
        // five branches, each naming its own report type. A wrong name here would query
        // another stream's ingest table and chart it under this stream's label.
        //
        const page = setup();
        getData.mockClear();

        download(page, type, 'hour');

        expect(getData).toHaveBeenCalled();
        expect(getData.mock.calls.some(c => c[0] === expected)).toBe(true);
    });

    it('records the chosen rate against the stream', () => {
        const page = setup();

        download(page, 'bls', 'day');

        expect(page.state.stream_rate_bls).toBe('day');
    });

    it('marks the stream pending so the listing shows a loader', () => {
        const page = setup();

        download(page, 'bls', 'hour');

        expect(page.state.promise_get_data_bls).toBe(false);
    });

    it('lower-cases the rate, which the page holds capitalized', () => {
        const page = setup();

        act(() => {
            page.downloadData('bls', 'HOUR');
        });

        expect(page.state.stream_rate_bls).toBe('hour');
    });

    it.each(STREAMS.filter((stream) => stream !== 'sec-companyfacts'))('asks the performance api for %s by its id', (stream) => {
        //
        // the page used to hold 'StockMarket' for its links and lower-case it for
        // its requests, which sent 'stockmarket'. The id is what it holds, what
        // it links and what it sends.
        //
        const page = setup();
        getData.mockClear();

        download(page, stream, 'hour');

        expect(paramsOf(lastRequest().url).get('Stream')).toBe(stream);
    });

    it('asks the performance api for the sec stream for the company facts, and reads its other series (#211)', () => {
        //
        // the company facts are the sec report's series 'companyfacts', so their
        // row asks the request the filings' row asks, and keeps its own series
        //
        const page = setup();
        getData.mockClear();

        download(page, 'sec', 'hour');
        const filings = lastRequest();
        download(page, 'sec-companyfacts', 'hour');
        const facts = lastRequest();

        expect(String(facts.url)).toBe(String(filings.url));
        expect(paramsOf(facts.url).get('Stream')).toBe('sec');
        expect(filings).toMatchObject({ type: 'sec-ingest', source: 'sec', stream: 'sec' });
        expect(facts).toMatchObject({ type: 'sec-ingest', source: 'companyfacts', stream: 'sec-companyfacts' });
    });

    it('routes every answer back into callbackGetData', () => {
        const page = setup();
        getData.mockClear();
        const spy = jest.spyOn(page, 'callbackGetData').mockImplementation(() => {});

        download(page, 'bls', 'hour');
        const callback = getData.mock.calls[0][2];
        callback({ data: [], source: 'bls' });

        expect(spy).toHaveBeenCalled();

        spy.mockRestore();
    });

    it('parses in a worker', () => {
        const page = setup();
        getData.mockClear();

        download(page, 'bls', 'hour');

        expect(getData.mock.calls[0][3]).toBe(true);
    });
});

describe('the performance query', () => {
    it('points at the public performance endpoint', () => {
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        expect(String(lastRequest().url)).toContain('api.jefflevesque.com/v1/public/performance');
    });

    it.each([
        ['stock-market'],
        ['stock-split'],
        ['bls'],
        ['sec'],
        ['us-national-weather'],
    ])('names %s as the stream, and nothing about where it is stored', (type) => {
        //
        // the whole point of the change: a stream id rather than an artifact path. The
        // id is already the '?item=' deep link and the per-stream state key suffix, so
        // it is a name this page legitimately owns.
        //
        const page = setup();
        getData.mockClear();

        download(page, type, 'hour');

        expect(paramsOf(lastRequest().url).get('Stream')).toBe(type);
    });

    it('names the interval it wants the rows bucketed by', () => {
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'minute');

        expect(paramsOf(lastRequest().url).get('Interval')).toBe('minute');
    });

    it('sends the viewer\'s timezone, because the window is measured on their calendar', () => {
        //
        // a trailing 20 days ending at 22:00 in Tokyo is not the same 20 dates as one
        // ending at 09:00 in New York, so the zone has to travel WITH the request rather
        // than be applied to the answer.
        //
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        expect(paramsOf(lastRequest().url).get('Timezone')).toBeTruthy();
    });

    it('sends no artifact keys at all', () => {
        //
        // 'Data' accepted a caller-supplied storage key guarded by nothing but a bucket
        // alias. This page no longer names one, which is what lets that parameter be
        // retired.
        //
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        const params = paramsOf(lastRequest().url);
        expect(params.get('Data')).toBeNull();
        expect(String(lastRequest().url)).not.toContain('bucket');
    });

    it.each([
        ['LocalizeTimezone'],
        ['LocalizeTimezoneConvert'],
        ['GroupByDelimiter'],
        ['FillEmptyBuckets'],
    ])('leaves %s to the api, since it describes the storage', (param) => {
        //
        // each of these was hardcoded beside the path its branch built: one feed writes
        // utc and groups per instrument, one runs continuously and wants empty buckets
        // filled, the rest want none of it. A page that no longer knows the layout has
        // no basis for choosing them, and sending a stale value would override the
        // stream's own default.
        //
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        expect(paramsOf(lastRequest().url).get(param)).toBeNull();
    });

    it('sends these three parameters and nothing else', () => {
        //
        // the reason this repo could not be public: the upstream provider appeared
        // in a storage path this page assembled. It is resolved server-side now.
        //
        // asserted as an ALLOW LIST rather than as a search for the provider's
        // name. A test that greps for the string would have to spell it, putting
        // the very thing back into the repo it exists to keep out -- and it would
        // only ever catch the one provider someone remembered to name.
        //
        const page = setup();

        ['stock-market', 'stock-split', 'bls', 'sec', 'us-national-weather']
            .forEach((type) => {
                getData.mockClear();
                download(page, type, 'hour');

                expect([...paramsOf(lastRequest().url).keys()].sort())
                    .toEqual(['Interval', 'Stream', 'Timezone']);
            });
    });

    it('puts nothing but the stream id in the path or query', () => {
        //
        // the companion to the allow list above: every VALUE is either the stream
        // id the page already owns (it is the '?item=' deep link and the state key
        // suffix), the rate, or the viewer's zone. None of them describes storage.
        //
        const page = setup();
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        const url = new URL(String(lastRequest().url));

        expect(url.pathname).toBe('/v1/public/performance');
        expect(url.searchParams.get('Stream')).toBe('stock-market');
        expect(String(url)).not.toContain('/year=');
        expect(String(url)).not.toContain('.csv');
    });

    it('sends one request per stream rather than one per feed', () => {
        //
        // bls fanned out over ten feeds and sec over its sources, spending a tenth of a
        // hundred-per-five-minutes budget on one chart. The fan-out is the api's now.
        //
        const page = setup();
        getData.mockClear();

        download(page, 'bls', 'hour');

        expect(getData).toHaveBeenCalledTimes(1);
    });

    it('asks for the same window shape at every rate', () => {
        //
        // the request no longer grows with the window, which is what removes the monthly
        // limitation: ~365 day partitions could not fit in a query string, so the page
        // quietly clamped the 12 month window to the current month and drew one bar.
        //
        const page = setup();

        ['minute', 'hour', 'day', 'month'].forEach((rate) => {
            getData.mockClear();
            download(page, 'stock-market', rate);

            expect(paramsOf(lastRequest().url).get('Interval')).toBe(rate);
            expect(String(lastRequest().url).length).toBeLessThan(300);
        });
    });
});
describe('running locally', () => {
    it.each([
        ['stock-market', 'stock-market-ingest'],
        ['daily-close', 'daily-close-ingest'],
        ['stock-split', 'stock-split-ingest'],
        ['bls', 'bls-ingest'],
        ['sec', 'sec-ingest'],
        ['us-national-weather', 'us-national-weather-ingest'],
    ])('%s answers from the sample rather than the api', (type, report) => {
        //
        // every branch has its own local arm, and each has to send NO url -- a request
        // to the real api fails CORS from localhost. The weather branch used to pick
        // its url inline ('local ? null : url'); it is a normal arm now that the remote
        // side sends several batched requests rather than one.
        //
        const page = setup();
        act(() => {
            page.setState({ local: true });
        });
        getData.mockClear();

        download(page, type, 'month');

        const calls = getData.mock.calls.filter(c => c[0] === report);
        expect(calls.length).toBeGreaterThan(0);
        calls.forEach(c => expect(c[1]).toBeNull());
    });

    it('sends one sample request at the monthly rate', () => {
        //
        // one request per stream at every rate, the monthly one included. this used to
        // be worth stating because the monthly window was split into ~12 batched
        // requests; the window is resolved by the api now, so there is nothing to batch
        // and the local arm replays its embedded csv exactly once.
        //
        const page = setup();
        act(() => {
            page.setState({ local: true });
        });
        getData.mockClear();

        download(page, 'us-national-weather', 'month');

        expect(getData.mock.calls).toHaveLength(1);
    });

    it('sends no url, so the loader serves its built-in sample', () => {
        //
        // a request to the real api fails CORS from localhost, so the local branch passes
        // no url at all and getData answers from its embedded csv.
        //
        const page = setup();
        act(() => {
            page.setState({ local: true });
        });
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        expect(lastRequest().url).toBeNull();
    });

    it('still asks for the same report type', () => {
        const page = setup();
        act(() => {
            page.setState({ local: true });
        });
        getData.mockClear();

        download(page, 'stock-market', 'hour');

        expect(lastRequest().type).toBe('stock-market-ingest');
    });
});

describe('the icons over the rows', () => {
    //
    // each request in the 'This request' menu has to open the request its row was
    // drawn from, so it is asserted against the url the page actually handed its
    // loader rather than rebuilt here from the same inputs.
    //
    // the menu's items, as { name, href }, once it is opened
    //
    async function menu() {
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'This request' }));
        });

        return (await screen.findAllByRole('menuitem'))
            .map((item) => ({ name: item.textContent, href: item.getAttribute('href') }));
    }

    //
    // the url the page last handed its loader for `stream`
    //
    function askedFor(stream) {
        const calls = getData.mock.calls.filter((call) => call[5] === stream);

        return String(calls[calls.length - 1][1]);
    }

    it('links the performance api\'s documentation', () => {
        setup();

        expect(screen.getByRole('link', { name: 'API docs' })).toHaveAttribute('href', API_DOCS.performance);
    });

    it('list the request made for each stream\'s row', async () => {
        setup();

        const items = await menu();

        expect(items).toHaveLength(STREAMS.length);
        STREAMS.forEach((stream, index) => {
            expect(items[index].href).toBe(askedFor(stream));
        });
    });

    it('follow the rate when another is chosen', async () => {
        setup();

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });

        const items = await menu();

        STREAMS.forEach((stream, index) => {
            expect(items[index].href).toBe(askedFor(stream));
            expect(paramsOf(items[index].href).get('Interval')).toBe('hour');
        });
    });
});
