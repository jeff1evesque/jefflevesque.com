/**
 * stream-callback.test.jsx: what the /stream page does with a performance reply, and with
 * its own controls.
 *
 * stream-download.test.jsx covers the request. This covers the answer -- a web worker
 * reduces the response to rows, and callbackGetData merges them into the stream's own
 * -- and the control that asks again: the Rate buttons over the rows.
 *
 * Note: web-worker.js is mocked with a builder that records each worker, so a reply can
 *       be delivered on demand. setup.js's Worker shim never posts a message back.
 *
 * Note: get-data.js is mocked, so mounting requests nothing, and toggleChartScale is
 *       stubbed to hand back what it is given. The real one scales rows against the
 *       rolling window, which is measured from now -- what is asserted here is what the
 *       page merged and handed on, not what a date-dependent window kept of it.
 *
 * Note: but for the last describe, which stubs neither step and runs the worker the
 *       page starts, with the clock held: a report's text goes in, and its row's bars
 *       and figures come out (#382).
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
import { render, act, cleanup, screen, fireEvent } from '@testing-library/react';
import { readString } from 'react-papaparse';
import { MemoryRouter } from 'react-router-dom';

const mockWorkers = [];

jest.mock('../../../import/general/get-data.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

jest.mock('../../../import/worker/web-worker.js', () => ({
    __esModule: true,
    default: class FakeWorkerBuilder {
        constructor(fn) {
            this.fn = fn;
            this.posted = [];
            mockWorkers.push(this);
        }
        postMessage(message) {
            this.posted.push(message);
        }
        terminate() {}
    },
}));

import getData from '../../../import/general/get-data.js';
import StreamLayout, { SLOW_AFTER_MS } from '../../../import/layout/stream/stream.jsx';
import THROUGHPUT_KEY from '../../../import/general/throughput-key.js';
import { STREAMS } from '../../../import/general/stream-id.js';
import { feedSeries } from '../../../import/general/stream-feeds.js';
import { barSummary } from '../../../import/general/stream-bars.js';
import { performanceStream } from '../../../import/general/api-url.js';
import { holdClockOn } from '../../../test-support/pinned-clock.js';

//
// uninstrumented copies of the five validators, whose text the worker is handed --
// see validator-source.js
//
import {
    checkValidArray,
    checkValidInt,
    checkValidObject,
    checkValidString,
    trim
} from '../../../test-support/validator-source.js';

const DAY = 24 * 60 * 60 * 1000;

function setup() {
    const held = React.createRef();

    const { unmount } = render(
        <MemoryRouter>
            <StreamLayout ref={held} />
        </MemoryRouter>
    );

    const page = held.current;
    const scaled = jest.spyOn(page, 'toggleChartScale').mockImplementation((stream, rate, data) => data);

    return { page, scaled, unmount };
}

//
// what `stream`'s row says over its bars, or null when it says nothing
//
function rowStatus(stream) {
    const line = document.querySelector(`.stream-row[data-stream="${stream}"] .stream-row-status`);

    return line ? line.textContent : null;
}

//
// fail the request the page last made for `stream`, as get-data.js reports it
//
function failRequest(stream) {
    const calls = getData.mock.calls.filter((call) => call[5] === stream);
    const failed = calls[calls.length - 1][6];

    act(() => {
        failed(new Error('offline'));
    });

    return failed;
}

//
// `days` rows for `source`, dated that many days back from now, so they sit inside any
// trailing window whatever day the suite runs on.
//
function rows(source, days) {
    return days.map(back => ({
        window_start: new Date(Date.now() - back * DAY),
        [source]: 10 * back,
        [`${source}${THROUGHPUT_KEY}`]: 12 * back,
    }));
}

function answer(stream, source, days) {
    const data = rows(source, days);

    return {
        chart_data_original: data,
        stream_throughput: 100,
        [`chart_data_${source}`]: data,
        [`stream_throughput_${source}`]: 100,
        selected_source: source,
        selected_stream: stream,
    };
}

//
// hand `item` to the page, as the reply to what `asked` names -- a stream and the
// request it answers, or nothing -- and deliver `data` as its worker's reply
//
function reply(page, item, data, asked = []) {
    act(() => {
        page.callbackGetData(item, ...asked);
    });

    const worker = mockWorkers[mockWorkers.length - 1];

    act(() => {
        worker.onmessage({ data: data });
    });

    return worker;
}

beforeEach(() => {
    jest.clearAllMocks();
    mockWorkers.length = 0;

    window.history.replaceState({}, '', '/');
});

describe('handing a response to the worker', () => {
    it('posts the response, and the validators as source text, which a worker cannot be sent as functions', () => {
        const { page } = setup();
        const item = { data: [], source: 'bls', stream: 'bls' };

        act(() => {
            page.callbackGetData(item);
        });

        const [posted] = mockWorkers[0].posted;
        expect(posted.item).toBe(item);
        // boxed by the Object.assign it is copied with, which a property lookup reads
        // through unchanged
        expect(String(posted.field_datetime)).toBe('window_start');
        expect(posted.throughput_key).toBe(THROUGHPUT_KEY);
        ['stringifiedTrim', 'stringifiedCheckValidInt', 'stringifiedCheckValidObject',
            'stringifiedCheckValidArray', 'stringifiedCheckValidString'].forEach(key => {
            expect(typeof posted[key]).toBe('string');
        });
    });

    it('logs a worker that fails, rather than throwing', () => {
        const { page } = setup();
        const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});

        act(() => {
            page.callbackGetData({});
        });
        mockWorkers[0].onerror(new Error('worker failed'));

        expect(quiet.mock.calls.flat().join(' ')).toContain('could not process ingest performance data');
        quiet.mockRestore();
    });
});

describe('a reply for a stream', () => {
    it('hands the stream\'s rows on to be scaled, oldest first', () => {
        const { page, scaled } = setup();

        reply(page, {}, answer('bls', 'bls', [1, 3, 2]));

        const [stream, , data] = scaled.mock.calls[scaled.mock.calls.length - 1];
        const times = data.map(row => row.window_start.valueOf());
        expect(stream).toBe('bls');
        expect(times).toEqual([...times].sort((a, b) => a - b));
        expect(data).toHaveLength(3);
    });

    it('keeps the source\'s own rows and throughput alongside the merged chart', () => {
        const { page } = setup();
        const data = answer('bls', 'bls', [1, 2]);

        reply(page, {}, data);

        expect(page.state.chart_data_bls_bls).toBe(data.chart_data_bls);
        expect(page.state.stream_throughput_bls_bls).toBe(100);
        expect(page.state.stream_throughput).toBe(100);
    });

    it('marks the stream loaded, so its loader stops', () => {
        const { page } = setup();

        reply(page, {}, answer('bls', 'bls', [1]));

        expect(page.state.promise_get_data_bls).toBe(true);
    });

    it('recomputes the listing from what the chart kept', () => {
        const { page } = setup();
        const metrics = jest.spyOn(page, 'updateMetrics');

        reply(page, {}, answer('bls', 'bls', [1, 2]));

        expect(metrics).toHaveBeenCalledWith(expect.any(Array), 'bls');
        metrics.mockRestore();
    });

    it('keeps every batch when several replies for one stream land in the same tick', () => {
        //
        // the monthly rate asks in batches of day partitions, so replies for one stream
        // can be handled together. Each used to read the same state and write back only
        // its own batch, which dropped every batch but the last.
        //
        const { page } = setup();
        act(() => {
            page.callbackGetData({});
            page.callbackGetData({});
        });
        const [first, second] = mockWorkers;

        act(() => {
            first.onmessage({ data: answer('bls', 'bls', [1, 2]) });
            second.onmessage({ data: answer('bls', 'bls', [5, 6, 7]) });
        });

        expect(page.state.chart_data_bls).toHaveLength(5);
    });
});

describe('a report with nothing in it', () => {
    const EMPTY = { chart_data_original: [], stream_throughput: 0, selected_source: null, selected_stream: null };

    it('still stops the row it was asked for loading', () => {
        //
        // the worker cannot name a stream for a report that carried none, so the
        // stream the request was made for travels with the reply. It used to fall
        // back on the charted stream, and the stream actually asked for loaded forever.
        //
        const { page } = setup();

        reply(page, {}, EMPTY, ['bls', page.asked.bls]);

        expect(page.state.promise_get_data_bls).toBe(true);
        expect(page.state.chart_data_bls).toEqual([]);
    });
});

describe('a reply to a request since replaced', () => {
    //
    // a rate change, or a retry, clears the row and asks again. A reply to the
    // request it replaced, arriving after that, would otherwise land on the rows
    // of the new one.
    //
    it('is dropped before it reaches a worker', () => {
        const { page } = setup();
        const replaced = page.asked.bls;

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });
        const before = mockWorkers.length;

        act(() => {
            page.callbackGetData({}, 'bls', replaced);
        });

        expect(mockWorkers).toHaveLength(before);
    });

    it('is dropped even at the same rate, after the rate was changed and changed back', () => {
        //
        // the rate alone cannot tell the first Day request from the second
        //
        const { page } = setup();
        const first = page.asked.bls;

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Day' }));
        });
        const before = mockWorkers.length;

        act(() => {
            page.callbackGetData({}, 'bls', first);
        });

        expect(page.state.stream_rate_bls).toBe('day');
        expect(mockWorkers).toHaveLength(before);
    });

    it('is dropped when the request is replaced while its worker runs', () => {
        const { page } = setup();

        act(() => {
            page.callbackGetData({}, 'bls', page.asked.bls);
        });
        const worker = mockWorkers[mockWorkers.length - 1];

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });
        act(() => {
            worker.onmessage({ data: answer('bls', 'bls', [1, 2]) });
        });

        expect(page.state.chart_data_bls).toEqual([]);
        expect(page.state.promise_get_data_bls).toBe(false);
    });

    it('is kept when it answers the request the row is waiting on', () => {
        const { page } = setup();

        reply(page, {}, answer('bls', 'bls', [1, 2]), ['bls', page.asked.bls]);

        expect(page.state.promise_get_data_bls).toBe(true);
    });

    it('is dropped once the page has gone', () => {
        const { page, unmount } = setup();
        const asked = page.asked.bls;

        unmount();
        const before = mockWorkers.length;

        page.callbackGetData({}, 'bls', asked);

        expect(mockWorkers).toHaveLength(before);
    });
});

describe('a stream slow to answer', () => {
    //
    // the S&P 500's report can take a while when the api has not cached it. A
    // slow stream is not a failed one: its row says it is still loading, and
    // keeps waiting.
    //
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('says it is still loading once it has taken ten seconds, and keeps waiting', () => {
        const { page } = setup();

        act(() => {
            jest.advanceTimersByTime(SLOW_AFTER_MS - 1);
        });

        expect(rowStatus('stock-market')).toBe('Loading');

        act(() => {
            jest.advanceTimersByTime(1);
        });

        expect(rowStatus('stock-market')).toBe('Still loading. This stream can take a while.');
        expect(page.state['failed_stock-market']).toBe(false);
    });

    it('says nothing once its report lands, however late', () => {
        const { page } = setup();

        act(() => {
            jest.advanceTimersByTime(SLOW_AFTER_MS);
        });
        reply(page, {}, answer('stock-market', 'options', [1]), ['stock-market', page.asked['stock-market']]);

        expect(rowStatus('stock-market')).toBeNull();
        expect(page.state['slow_stock-market']).toBe(false);
    });

    it('is never called slow when its report lands in time', () => {
        const { page } = setup();

        reply(page, {}, answer('bls', 'bls', [1]), ['bls', page.asked.bls]);
        act(() => {
            jest.advanceTimersByTime(SLOW_AFTER_MS);
        });

        expect(page.state.slow_bls).toBe(false);
        expect(rowStatus('bls')).toBeNull();
    });

    it('counts again from a new request', () => {
        setup();

        act(() => {
            jest.advanceTimersByTime(SLOW_AFTER_MS - 1000);
        });
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });
        act(() => {
            jest.advanceTimersByTime(SLOW_AFTER_MS - 1000);
        });

        expect(rowStatus('bls')).toBe('Loading');

        act(() => {
            jest.advanceTimersByTime(1000);
        });

        expect(rowStatus('bls')).toBe('Still loading. This stream can take a while.');
    });
});

describe('a stream whose request fails', () => {
    it('says it could not load, and stops its spinner', () => {
        const { page } = setup();

        failRequest('bls');

        expect(page.state.failed_bls).toBe(true);
        expect(rowStatus('bls')).toBe('Could not load this stream.Retry');
        expect(document.querySelector('.stream-row[data-stream="bls"] .stream-row-spinner')).toBeNull();
    });

    it('leaves every other row loading', () => {
        setup();

        failRequest('bls');

        expect(rowStatus('sec')).toBe('Loading');
        expect(rowStatus('stock-market')).toBe('Loading');
    });

    it('says so for EWY\'s daily close, which an api that does not know it yet refuses, while every other row loads (#388)', () => {
        const { page } = setup();
        const others = STREAMS.filter((stream) => stream !== 'daily-close');

        failRequest('daily-close');
        others.forEach((stream) => {
            const [source] = page.state[`stream_source_${stream}`];

            reply(page, {}, answer(stream, source, [1]), [stream, page.asked[stream]]);
        });

        expect(rowStatus('daily-close')).toBe('Could not load this stream.Retry');
        expect(others.map(rowStatus)).toEqual(others.map(() => null));
    });

    it('asks again from its Retry button, and loads as before', () => {
        const { page } = setup();

        failRequest('bls');
        getData.mockClear();

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Retry Bureau of Labor Statistics' }));
        });

        expect(getData).toHaveBeenCalledTimes(1);
        expect(getData.mock.calls[0][5]).toBe('bls');
        expect(new URL(String(getData.mock.calls[0][1])).searchParams.get('Interval')).toBe('day');
        expect(page.state.failed_bls).toBe(false);
        expect(rowStatus('bls')).toBe('Loading');
    });

    it('is not said for a request since replaced', () => {
        const { page } = setup();
        const calls = getData.mock.calls.filter((call) => call[5] === 'bls');
        const replaced = calls[calls.length - 1][6];

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });
        act(() => {
            replaced(new Error('offline'));
        });

        expect(page.state.failed_bls).toBe(false);
        expect(rowStatus('bls')).toBe('Loading');
    });

    it('stops the row being called slow', () => {
        jest.useFakeTimers();

        try {
            const { page } = setup();

            failRequest('bls');
            act(() => {
                jest.advanceTimersByTime(SLOW_AFTER_MS);
            });

            expect(page.state.slow_bls).toBe(false);
            expect(rowStatus('bls')).toBe('Could not load this stream.Retry');
        } finally {
            jest.useRealTimers();
        }
    });
});

describe('the stream an address names', () => {
    it('is shown on its own (#161)', () => {
        window.history.replaceState({}, '', '/stream?item=bls&rate=day');

        const { page } = setup();

        expect(page.state.focus).toBe('bls');
    });

    it('stays on its own whatever stream a reply is for', () => {
        window.history.replaceState({}, '', '/stream?item=bls&rate=day');

        const { page } = setup();

        reply(page, {}, answer('sec', 'sec', [1]), ['sec', page.asked.sec]);

        expect(page.state.focus).toBe('bls');
    });

    it('leaves every stream showing when the address names no stream the page lists', () => {
        //
        // a name a stream used to go by never reaches the page -- the route
        // replaces it with the id first -- so anything else names nothing.
        //
        window.history.replaceState({}, '', '/stream?item=no-such-stream&rate=day');

        const { page } = setup();

        expect(page.state.focus).toBeNull();
    });
});

describe('the Rate buttons', () => {
    it('ask for every stream again at the rate chosen', () => {
        const { page } = setup();
        getData.mockClear();

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });

        const asked = getData.mock.calls.map((call) => new URL(String(call[1])));

        expect(page.state.rate).toBe('Hour');
        expect(asked.map((url) => url.searchParams.get('Stream'))).toEqual(STREAMS.map(performanceStream));
        expect(asked.every((url) => url.searchParams.get('Interval') === 'hour')).toBe(true);
        STREAMS.forEach((stream) => {
            expect(page.state[`stream_rate_${stream}`]).toBe('hour');
            expect(page.state[`promise_get_data_${stream}`]).toBe(false);
        });
    });

    it('clear every row before its new report arrives', () => {
        const { page } = setup();

        reply(page, {}, answer('bls', 'bls', [1, 2]), ['bls', page.asked.bls]);
        expect(page.state.chart_data_bls.length).toBeGreaterThan(0);

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Month' }));
        });

        expect(page.state.chart_data_bls).toEqual([]);
    });

    it('put every row\'s figures back to n/a until its new report is in', () => {
        const { page } = setup();

        act(() => {
            page.setState({ stream_bls_health: '99.50', stream_bls_coverage: '80.00', stream_bls_total: 1234 });
        });
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Hour' }));
        });

        const cells = [...document.querySelectorAll('.stream-row[data-stream="bls"] .stream-row-figure')]
            .map((cell) => cell.textContent);

        expect(cells).toEqual(['n/a', 'n/a', 'n/a']);
    });

    it('ask nothing again for the rate already on screen', () => {
        setup();
        getData.mockClear();

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Day' }));
        });

        expect(getData).not.toHaveBeenCalled();
    });
});

describe('a report, from its text to its row (#382)', () => {
    //
    // the whole way the page carries one: the text the api answers, parsed as
    // get-data.js parses it, reshaped by the worker the page starts, then merged,
    // scaled and drawn by the page itself.
    //
    // A run that worked and found nothing new leaves a row with nothing succeeded
    // and nothing failed, and three other things look like it by the time a bar is
    // drawn: a zero the page drew in for a gap, a zero the api padded a report with,
    // and a series that left no row beside one that did. They are told apart between
    // those steps, so each case here goes through every one of them.
    //
    // Note: each report is in the live one's form, and the week of 2026-12-21 is what
    //       it held on the 25th. EDGAR was closed on Thursday the 24th by executive
    //       order, a day no rule names: every run worked, and found no filings.
    //
    // Note: the times are eastern, as the api answers them, and as jest.config.js pins
    //       the suite.
    //
    const HEADER = 'group_by,window_start,total_success,total_success_mean,total_success_max,'
        + 'total_fail,total_fail_mean,total_fail_max';

    //
    // what a bar says of itself, by its kind
    //
    const QUIET = 'Ran, nothing new';
    const MISSED = 'Missed: a run was due, and nothing reported';
    const BETWEEN = 'Between runs: the run due here landed in another minute';
    const OFF = 'Not scheduled';
    const PENDING = 'Nothing reported yet';

    const dec = (d, hour = 0, minute = 0, second = 0) => new Date(2026, 11, d, hour, minute, second);
    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const two = (n) => String(n).padStart(2, '0');

    //
    // one line of a report: what a series brought on a day of December, and how much
    // failed. A day is dated at noon, as the api dates one
    //
    const line = (series, d, brought, { hour = 12, minute = 0, failed = 0 } = {}) => [
        series,
        `2026-12-${two(d)} ${two(hour)}:${two(minute)}:00-0500`,
        brought, `${brought}.0`, brought,
        failed, `${failed}.0`, failed,
    ].join(',');

    //
    // the page at an address, with nothing stubbed on it
    //
    function open(query) {
        const held = React.createRef();

        cleanup();
        window.history.replaceState({}, '', `/stream?${query}`);
        render(<MemoryRouter><StreamLayout ref={held} /></MemoryRouter>);

        return held.current;
    }

    //
    // what crosses from a worker to the page: plain values, lists and dates, and
    // nothing else a row could be marked with
    //
    function crossed(value) {
        if (value instanceof Date) {
            return new Date(value.valueOf());
        }

        if (Array.isArray(value)) {
            return value.map(crossed);
        }

        return value && typeof value === 'object'
            ? Object.fromEntries(Object.entries(value).map(([key, held]) => [key, crossed(held)]))
            : value;
    }

    //
    // the answer of the worker the page started, to the message the page posted it
    //
    function reshaped({ fn, posted: [message] }) {
        const { onmessage, postMessage } = self;
        const answers = [];

        self.postMessage = (answer) => answers.push(answer);

        try {
            fn();
            self.onmessage({
                data: {
                    ...message,
                    stringifiedTrim: trim.toString(),
                    stringifiedCheckValidInt: checkValidInt.toString(),
                    stringifiedCheckValidObject: checkValidObject.toString(),
                    stringifiedCheckValidArray: checkValidArray.toString(),
                    stringifiedCheckValidString: checkValidString.toString(),
                },
            });
        } finally {
            self.onmessage = onmessage;
            self.postMessage = postMessage;
        }

        return crossed(answers[0]);
    }

    //
    // `stream`'s row once the page at `query` has been answered with `lines`, in the
    // order the api answers them: series by series, oldest first
    //
    function drawn(stream, lines, query = 'rate=day') {
        const page = open(query);
        const [, , answer, , source] = getData.mock.calls.filter((call) => call[5] === stream).pop();

        readString(`${[HEADER, ...[...lines].sort()].join('\n')}\n`, {
            download: false,
            header: true,
            complete: ({ data }) => act(() => {
                answer({ data: data, source: source, stream: stream });
            }),
        });

        const worker = mockWorkers[mockWorkers.length - 1];

        act(() => {
            worker.onmessage({ data: reshaped(worker) });
        });

        return page.rows().find((row) => row.stream === stream);
    }

    const barAt = (row, when) => row.bars.find((bar) => bar.start.valueOf() === when.valueOf());
    const says = (row, when) => barSummary(barAt(row, when));
    const kinds = (row) => new Set(row.bars.map((bar) => bar.kind));

    describe('the week EDGAR was closed for a day', () => {
        holdClockOn(dec(25, 7, 10));

        const WEEK = [
            line('companyfacts', 21, 498),
            line('companyfacts', 22, 498),
            line('companyfacts', 23, 496),
            line('companyfacts', 24, 496),
            line('sec', 21, 368188),
            line('sec', 22, 292450),
            line('sec', 23, 372838),
            line('sec', 24, 0),
            line('sec', 25, 0),
        ];

        it('draws the closed day as quiet, and Christmas as not scheduled, though its runs left a row too', () => {
            const row = drawn('sec', WEEK);

            expect(range(21, 25).map((d) => says(row, dec(d)))).toEqual([
                '368,188 records', '292,450 records', '372,838 records', QUIET, 'Not scheduled: Christmas Day',
            ]);
            expect(barAt(row, dec(24))).toEqual({ start: dec(24), kind: 'quiet' });
            expect(barAt(row, dec(25))).toEqual({ start: dec(25), kind: 'off', holiday: 'Christmas Day' });
        });

        it('counts the closed day as covered, and neither its health nor its total moves', () => {
            //
            // 14 of the twenty days to the 25th were due, and this report holds four of
            // them: three that brought filings, and the closed one
            //
            expect(drawn('sec', WEEK).figures).toEqual({ health: '100.00%', coverage: '28.57%', total: '1,033,476' });
        });

        it('leaves the company facts waiting for their run on the 25th, whatever row the filings left', () => {
            const row = drawn('sec-companyfacts', WEEK);

            expect(range(21, 25).map((d) => says(row, dec(d)))).toEqual([
                '498 records', '498 records', '496 records', '496 records', PENDING,
            ]);
        });

        it('draws the closed day by the hour as quiet from 6 to 22, and the holiday after it by its name', () => {
            //
            // the company facts' 23:00 row is in the same report, and is none of the
            // filings', which are not due in that hour
            //
            const row = drawn('sec', [
                line('companyfacts', 24, 496, { hour: 23 }),
                ...range(8, 22).map((hour) => line('sec', 24, 0, { hour })),
                line('sec', 25, 0, { hour: 6 }),
                line('sec', 25, 0, { hour: 7 }),
            ], 'rate=hour');

            range(8, 22).forEach((hour) => {
                expect([hour, says(row, dec(24, hour))]).toEqual([hour, QUIET]);
            });
            expect([dec(24, 23), dec(25, 5)].map((when) => says(row, when))).toEqual([OFF, OFF]);
            expect([dec(25, 6), dec(25, 7)].map((when) => says(row, when)))
                .toEqual(['Not scheduled: Christmas Day', 'Not scheduled: Christmas Day']);
            expect(row.figures).toEqual({ health: 'n/a', coverage: '100.00%', total: 'n/a' });
        });
    });

    describe('the closed day itself, read by the minute as it went', () => {
        holdClockOn(dec(24, 10, 57, 30));

        //
        // every run of the hour found nothing, and the company facts' row is not in
        // the hour, so nothing in the whole report succeeded or failed. It is a report
        // of twelve runs all the same, and not a report with nothing in it
        //
        const runs = (minutes) => minutes.map((minute) => line('sec', 24, 0, { hour: 10, minute }));
        const DUE = range(0, 11).map((i) => i * 5);

        it('draws every run of the hour as quiet, and covers the hour', () => {
            const row = drawn('sec', runs(DUE), 'rate=minute');

            DUE.forEach((minute) => {
                expect([minute, says(row, dec(24, 10, minute))]).toEqual([minute, QUIET]);
            });
            expect(says(row, dec(24, 10, 56))).toBe(OFF);
            expect(row.figures).toEqual({ health: 'n/a', coverage: '100.00%', total: 'n/a' });
        });

        it('draws a run lost among them as missed', () => {
            const row = drawn('sec', runs(DUE.filter((minute) => minute !== 25)), 'rate=minute');

            expect([20, 25, 30].map((minute) => says(row, dec(24, 10, minute)))).toEqual([QUIET, MISSED, QUIET]);
        });
    });

    describe('two series in one report, each drawn from its own row', () => {
        holdClockOn(dec(25, 7, 10));

        const filings = (brought, figures) => line('sec', 22, brought, figures);
        const facts = (brought, figures) => line('companyfacts', 22, brought, figures);

        //
        // a report whose days either side of the 22nd brought both
        //
        const around = (lines) => [
            line('sec', 21, 368188), line('companyfacts', 21, 498),
            ...lines,
            line('sec', 23, 372838), line('companyfacts', 23, 496),
        ];

        it.each([
            ['the filings lost, the company facts in', [facts(498)], MISSED, '498 records'],
            ['the filings quiet, the company facts in', [filings(0), facts(498)], QUIET, '498 records'],
            ['the filings quiet, the company facts lost', [filings(0)], QUIET, MISSED],
            ['the filings in, the company facts quiet', [filings(292450), facts(0)], '292,450 records', QUIET],
            ['the filings in, the company facts lost', [filings(292450)], '292,450 records', MISSED],
            ['the filings lost, the company facts quiet', [facts(0)], MISSED, QUIET],
            ['both quiet', [filings(0), facts(0)], QUIET, QUIET],
            ['both lost', [], MISSED, MISSED],
            [
                'the filings quiet, the company facts failed',
                [filings(0), facts(0, { failed: 500 })],
                QUIET,
                'Failed: 500 failed, nothing succeeded',
            ],
        ])('%s', (day, lines, said_filings, said_facts) => {
            expect(says(drawn('sec', around(lines)), dec(22))).toBe(said_filings);
            expect(says(drawn('sec-companyfacts', around(lines)), dec(22))).toBe(said_facts);
        });

        it('leaves a Saturday, which only the company facts run on, not scheduled for the filings', () => {
            const report = around([line('companyfacts', 19, 498)]);

            expect(says(drawn('sec', report), dec(19))).toBe(OFF);
            expect(says(drawn('sec-companyfacts', report), dec(19))).toBe('498 records');
        });

        it.each([
            ['before', 1],
            ['after', 23],
        ])('reads the filings\' quiet run in a day the company facts\' row falls %s it in', (when, hour) => {
            //
            // two times of one day, which its bar folds into one
            //
            const report = around([filings(0, { hour: 10 }), facts(498, { hour })]);

            expect(says(drawn('sec', report), dec(22))).toBe(QUIET);
        });

        it('draws a day that held a quiet run and a good one by what the good one brought', () => {
            const report = around([filings(0, { hour: 10 }), filings(7, { hour: 11 })]);

            expect(says(drawn('sec', report), dec(22))).toBe('7 records');
        });
    });

    describe('a quiet day among good ones', () => {
        holdClockOn(dec(22, 20));

        //
        // the weekdays of the twenty days to Tuesday the 22nd, all fourteen of them due
        //
        const WEEKDAYS = [3, 4, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 21, 22];

        it.each([
            [
                'covers a day whose run found nothing new',
                [line('sec', 15, 0)],
                QUIET,
                { health: '100.00%', coverage: '100.00%', total: '13,000' },
            ],
            [
                'does not cover a day that left no row, whose zero the page drew in itself',
                [],
                MISSED,
                { health: '100.00%', coverage: '92.86%', total: '13,000' },
            ],
            [
                'does not cover a day whose run failed',
                [line('sec', 15, 0, { failed: 40 })],
                'Failed: 40 failed, nothing succeeded',
                { health: '99.69%', coverage: '92.86%', total: '13,000' },
            ],
        ])('%s', (what, lines, said, figures) => {
            const good = WEEKDAYS.filter((d) => d !== 15).map((d) => line('sec', d, 1000));
            const row = drawn('sec', [...good, ...lines]);

            expect(says(row, dec(15))).toBe(said);
            expect(row.figures).toEqual(figures);
        });

        it('begins a report as a good one does: a day lost after it is missed, and one before it waits', () => {
            const row = drawn('sec', [line('sec', 17, 0), line('sec', 21, 1000), line('sec', 22, 1000)]);

            expect(range(16, 18).map((d) => says(row, dec(d)))).toEqual([PENDING, QUIET, MISSED]);
        });
    });

    describe('the day still filling', () => {
        holdClockOn(dec(22, 6, 7));

        it('is quiet once its runs have found nothing, and waits until one has run', () => {
            const before = [line('sec', 18, 1000), line('sec', 21, 1000)];

            expect(says(drawn('sec', [...before, line('sec', 22, 0)]), dec(22))).toBe(QUIET);
            expect(says(drawn('sec', before), dec(22))).toBe(PENDING);
        });
    });

    describe('by the hour, in a window that has ended', () => {
        holdClockOn(dec(25, 7, 10));

        //
        // Tuesday the 22nd, midnight to 23:00, the filings due from 6 to 22. A row in
        // each of those hours leaves no gap between them, as a padded report's rows
        // leave none
        //
        const TUESDAY = 'rate=hour&end=2026-12-22T23:00:00-05:00';
        const hours = (brought) => range(6, 22)
            .filter((hour) => brought(hour) !== null)
            .map((hour) => line('sec', 22, brought(hour), { hour }));

        it('keeps the quiet hours of a day with a row in every hour', () => {
            const quiet = [6, 7, 12];
            const row = drawn('sec', hours((hour) => (quiet.includes(hour) ? 0 : 900)), TUESDAY);

            expect(range(6, 22).filter((hour) => says(row, dec(22, hour)) === QUIET)).toEqual(quiet);
            expect(says(row, dec(22, 8))).toBe('900 records');
            expect(row.figures).toEqual({ health: '100.00%', coverage: '100.00%', total: '12,600' });
        });

        it('draws an hour lost beside them as missed', () => {
            const row = drawn('sec', hours((hour) => (hour === 14 ? null : hour === 12 ? 0 : 900)), TUESDAY);

            expect([12, 13, 14].map((hour) => says(row, dec(22, hour)))).toEqual([QUIET, '900 records', MISSED]);
            expect(row.figures.coverage).toBe('94.12%');
        });

        it('draws a day with no good run at all as quiet but for the hour it lost', () => {
            const row = drawn('sec', hours((hour) => (hour === 14 ? null : 0)), TUESDAY);

            range(6, 22).forEach((hour) => {
                expect([hour, says(row, dec(22, hour))]).toEqual([hour, hour === 14 ? MISSED : QUIET]);
            });
            expect([5, 23].map((hour) => says(row, dec(22, hour)))).toEqual([OFF, OFF]);
            expect(row.figures).toEqual({ health: 'n/a', coverage: '94.12%', total: 'n/a' });
        });
    });

    describe('by the minute, in a window that has ended', () => {
        holdClockOn(dec(25, 7, 10));

        //
        // 10:00 to 10:59 on Tuesday the 22nd, a run due every five minutes
        //
        const MORNING = 'rate=minute&end=2026-12-22T10:59:00-05:00';
        const runs = (minutes) => Object.entries(minutes)
            .map(([minute, brought]) => line('sec', 22, brought, { hour: 10, minute: Number(minute) }));
        const good = (without) => Object.fromEntries(
            range(0, 11).map((i) => i * 5).filter((minute) => !without.includes(minute)).map((minute) => [minute, 300])
        );

        it('draws a quiet run where it ran, and one that never landed as missed', () => {
            const row = drawn('sec', runs({ ...good([10, 25]), 10: 0 }), MORNING);

            expect([5, 10, 11, 25].map((minute) => says(row, dec(22, 10, minute))))
                .toEqual(['300 records', QUIET, OFF, MISSED]);
            expect(row.figures).toEqual({ health: '100.00%', coverage: '91.67%', total: '3,000' });
        });

        it('does not call the window of a quiet run that landed late missed as well', () => {
            //
            // 10:10's run, landing at 10:12. A failed one is drawn the same way (#239)
            //
            const row = drawn('sec', runs({ ...good([10]), 12: 0 }), MORNING);

            expect([10, 12].map((minute) => says(row, dec(22, 10, minute)))).toEqual([BETWEEN, QUIET]);
            expect(row.figures.coverage).toBe('100.00%');
        });
    });

    describe('the weather\'s report, which the api pads', () => {
        holdClockOn(dec(25, 7, 10));

        //
        // the api answers a row for every interval of the weather's window, and a zero
        // where nothing ran. So no zero in it says that a run found nothing, and an
        // interval due with a zero in it is a run that was lost
        //
        const PADDED = {
            day: {
                query: 'rate=day&end=2026-12-22T00:00:00-05:00',
                lines: (brought) => range(3, 22).map((d) => line('weather', d, brought(d))),
                lost: 10,
                when: dec(10),
                due: () => true,
                coverage: '95.00%',
            },
            hour: {
                query: 'rate=hour&end=2026-12-22T23:00:00-05:00',
                lines: (brought) => range(0, 23).map((hour) => line('weather', 22, brought(hour), { hour })),
                lost: 14,
                when: dec(22, 14),
                due: () => true,
                coverage: '95.83%',
            },
            minute: {
                query: 'rate=minute&end=2026-12-22T10:59:00-05:00',
                lines: (brought) => range(0, 59).map((minute) => line('weather', 22, brought(minute), { hour: 10, minute })),
                lost: 25,
                when: dec(22, 10, 25),
                due: (minute) => minute % 5 === 0,
                coverage: '91.67%',
            },
        };

        it.each(['day', 'hour', 'minute'])('draws a lost run as missed by the %s, and no zero as quiet', (rate) => {
            const { query, lines, lost, when, due, coverage } = PADDED[rate];
            const row = drawn('us-national-weather', lines((n) => (due(n) && n !== lost ? 284 : 0)), query);

            expect(says(row, when)).toBe(MISSED);
            expect(kinds(row)).not.toContain('quiet');
            expect(row.figures).toMatchObject({ health: '100.00%', coverage: coverage });
        });

        it.each(['day', 'hour', 'minute'])('reads a report of nothing but zeros as an outage by the %s, not a quiet stream', (rate) => {
            const { query, lines } = PADDED[rate];
            const row = drawn('us-national-weather', lines(() => 0), query);

            expect(kinds(row)).not.toContain('quiet');
            expect(kinds(row)).not.toContain('reported');
            expect(row.figures).toEqual({ health: 'n/a', coverage: 'n/a', total: 'n/a' });
        });
    });

    describe('a stream that runs every day of the week', () => {
        holdClockOn(dec(22, 20));

        //
        // the twenty days to the 22nd, a row on each: no gap between them, and no
        // padding either
        //
        const report = (tenth) => [
            ...range(3, 22).filter((d) => d !== 10).map((d) => line('bls', d, 6941)),
            ...tenth,
        ];

        it('keeps its quiet day, rather than taking the row for padding', () => {
            const row = drawn('bls', report([line('bls', 10, 0)]));

            expect(range(9, 11).map((d) => says(row, dec(d)))).toEqual(['6,941 records', QUIET, '6,941 records']);
            expect(row.figures).toEqual({ health: '100.00%', coverage: '100.00%', total: '131,879' });
        });

        it('is still missed on a day it left no row', () => {
            const row = drawn('bls', report([]));

            expect(says(row, dec(10))).toBe(MISSED);
            expect(row.figures).toEqual({ health: '100.00%', coverage: '95.00%', total: '131,879' });
        });
    });

    describe('the morning after a holiday', () => {
        holdClockOn(new Date(2026, 10, 27, 8, 10));

        //
        // Friday 2026-11-27, whose runs are due from 6. Every row in the window is of
        // Thanksgiving, when the scraper ran and nothing was due
        //
        const nov = (d, hour) => new Date(2026, 10, d, hour);
        const thanksgiving = range(9, 22)
            .map((hour) => line('sec', 26, 0, { hour }).replace('2026-12-', '2026-11-'));

        it('is missed in an hour that left no row, since the holiday\'s runs say the stream was running', () => {
            const row = drawn('sec', thanksgiving, 'rate=hour');

            expect([6, 7, 8].map((hour) => says(row, nov(27, hour)))).toEqual([MISSED, MISSED, PENDING]);
            expect([9, 22].map((hour) => says(row, nov(26, hour))))
                .toEqual(['Not scheduled: Thanksgiving Day', 'Not scheduled: Thanksgiving Day']);
        });
    });

    describe('a run of a stream that runs once a day, read by the minute', () => {
        holdClockOn(dec(22, 15, 30));

        const run = (hour, minute) => drawn('bls', [line('bls', 22, 0, { hour, minute })], 'rate=minute');

        it('is quiet in the hour it was due, though the schedule names no minute', () => {
            const row = run(15, 5);

            expect([4, 5, 6].map((minute) => says(row, dec(22, 15, minute)))).toEqual([OFF, QUIET, OFF]);
            expect(row.figures).toEqual({ health: 'n/a', coverage: 'n/a', total: 'n/a' });
        });

        it('is not scheduled in an hour it was not', () => {
            expect(says(run(14, 45), dec(22, 14, 45))).toBe(OFF);
        });
    });

    describe('a stream due from its first run', () => {
        holdClockOn(dec(22, 20));

        it('begins at a day whose runs found nothing new, so a day lost after it is missed', () => {
            const report = Object.entries({ 17: 0, 19: 20, 20: 20, 21: 20, 22: 20 }).flatMap(([d, brought]) => (
                feedSeries('housing').map((series) => line(series, Number(d), brought))
            ));
            const row = drawn('housing', report);

            [row, ...row.feeds].forEach((each) => {
                expect(range(16, 19).map((d) => says(each, dec(d))).slice(0, 3)).toEqual([OFF, QUIET, MISSED]);
                expect(each.figures.coverage).toBe('83.33%');
            });
        });

        it('begins at a feed\'s own quiet run, the hour before the others are due', () => {
            const others = ['cfpb/apor_fixed', 'fdic/national_rates', 'ncua/rates'];
            const row = drawn('rates', [
                line('fed/prime_rate', 22, 0, { hour: 17 }),
                ...others.map((series) => line(series, 22, 20, { hour: 18 })),
            ], 'rate=hour');
            const prime = row.feeds.find((feed) => feed.series === 'fed/prime_rate');

            expect(says(prime, dec(22, 17))).toBe(QUIET);
            expect(prime.figures).toEqual({ health: 'n/a', coverage: '100.00%', total: 'n/a' });
            expect([17, 18].map((hour) => says(row, dec(22, hour)))).toEqual([OFF, '60 records']);
        });
    });

    describe('the daily closes, from when a run saved EWY\'s alone, one record (#388)', () => {
        holdClockOn(dec(28, 17));

        //
        // a day from before the VIX and the S&P 500 joined keeps its count of one a
        // run (#397): the block below has the three.
        //
        // two runs a weekday, at 4:20 PM and, as a backup, at 8:20 PM, from the
        // first on Thursday the 17th to 5 PM on Monday the 28th. The 21st's first
        // run failed and its backup worked, both of the 22nd's were lost, and both
        // of the 23rd's failed. The market closed early on Thursday the 24th, which
        // both runs come after, and was closed on Friday the 25th, when neither is due
        // and a row is still drawn (#409)
        //
        const good = (d, hour) => line('close', d, 1, { hour, minute: 20 });
        const failed = (d, hour) => line('close', d, 0, { hour, minute: 20, failed: 1 });
        const RUNS = [
            ...[17, 18, 24, 25].flatMap((d) => [good(d, 16), good(d, 20)]),
            failed(21, 16), good(21, 20),
            failed(23, 16), failed(23, 20),
            good(28, 16),
        ];

        it('adds up a day\'s two runs, good, failed, lost or a market holiday\'s, and has none due at a weekend', () => {
            const row = drawn('daily-close', RUNS);

            expect(range(16, 28).map((d) => [d, says(row, dec(d))])).toEqual([
                [16, OFF],
                [17, '2 records'],
                [18, '2 records'],
                [19, OFF],
                [20, OFF],
                [21, '1 record, 1 failed (health 50%)'],
                [22, MISSED],
                [23, 'Failed: 2 failed, nothing succeeded'],
                [24, '2 records'],
                [25, '2 records'],
                [26, OFF],
                [27, OFF],
                [28, '1 record'],
            ]);

            //
            // seven days were due, without the 25th, and five of them brought a price
            //
            expect(row.figures).toEqual({ health: '76.92%', coverage: '71.43%', total: '10' });
        });

        it.each([
            ['both runs reported', () => true, '1 record', { health: '100.00%', coverage: '100.00%', total: '2' }],
            ['the backup was lost', (run) => !run.includes(' 20:20:'), MISSED, { health: '100.00%', coverage: '50.00%', total: '1' }],
        ])('is due in the hour of each run, on a day %s', (_, kept, backup, figures) => {
            const day = RUNS.filter((run) => run.includes('2026-12-24') && kept(run));
            const row = drawn('daily-close', day, 'rate=hour&end=2026-12-24T23:00:00-05:00');

            expect([15, 16, 19, 20, 21].map((hour) => says(row, dec(24, hour))))
                .toEqual([OFF, '1 record', OFF, backup, OFF]);
            expect(row.figures).toEqual(figures);
        });

        it.each([
            ['no row', []],
            ['a row of nothing', [line('close', 25, 0, { hour: 16, minute: 20 })]],
        ])('is not scheduled on a market holiday with %s, and does not count it (#409)', (_, rows) => {
            const row = drawn('daily-close', [...RUNS.filter((run) => !run.includes('2026-12-25')), ...rows]);

            expect(barAt(row, dec(25))).toEqual({ start: dec(25), kind: 'off', holiday: 'Christmas Day' });
            expect(says(row, dec(25))).toBe('Not scheduled: Christmas Day');
            expect(row.figures).toEqual({ health: '72.73%', coverage: '71.43%', total: '8' });
        });

        it.each([
            ['before its first run', 'rate=day'],
            ['by the hour of a day it lost', 'rate=hour&end=2026-12-22T23:00:00-05:00'],
        ])('reads not scheduled, with no figures, where its report is empty: %s', (when, query) => {
            const row = drawn('daily-close', [], query);

            expect(kinds(row)).toEqual(new Set(['off']));
            expect(row.figures).toEqual({ health: 'n/a', coverage: 'n/a', total: 'n/a' });
        });
    });

    describe('the daily closes, three records from each run (#397)', () => {
        holdClockOn(dec(28, 23));

        //
        // EWY's close alone until Friday the 18th, then the VIX and the S&P 500 beside
        // it. The 22nd's first run lost one of the three, and its backup saved them
        // all. On the 23rd the first run lost all three, and the backup two
        //
        const run = (d, hour, saved, lost = 0) => line('close', d, saved, { hour, minute: 20, failed: lost });
        const RUNS = [
            ...[17, 18].flatMap((d) => [run(d, 16, 1), run(d, 20, 1)]),
            ...[21, 24, 25, 28].flatMap((d) => [run(d, 16, 3), run(d, 20, 3)]),
            run(22, 16, 2, 1), run(22, 20, 3),
            run(23, 16, 0, 3), run(23, 20, 1, 2),
        ];

        it('counts six on a good day, and two on one from before', () => {
            const row = drawn('daily-close', RUNS);

            expect([17, 18, 21, 24, 28].map((d) => says(row, dec(d))))
                .toEqual(['2 records', '2 records', '6 records', '6 records', '6 records']);
        });

        it('draws a day with a price lost as partly failed, as on any other row', () => {
            const row = drawn('daily-close', RUNS);

            expect(says(row, dec(22))).toBe('5 records, 1 failed (health 83.3%)');
            expect(says(row, dec(23))).toBe('1 record, 5 failed (health 16.6%)');
            expect(row.figures).toEqual({ health: '85.00%', coverage: '100.00%', total: '34' });
        });

        it('says it of the one run, by the hour', () => {
            const row = drawn(
                'daily-close',
                RUNS.filter((each) => each.includes('2026-12-22')),
                'rate=hour&end=2026-12-22T23:00:00-05:00'
            );

            expect([15, 16, 20].map((hour) => says(row, dec(22, hour))))
                .toEqual([OFF, '2 records, 1 failed (health 66.6%)', '3 records']);
        });
    });

    describe('a stream\'s feeds, each a sub-row of its own', () => {
        holdClockOn(dec(22, 20));

        //
        // Thursday the 17th to Tuesday the 22nd: five feeds run daily, the prime rate
        // on weekdays, and the mortgage rate on Monday the 21st alone
        //
        const DAYS = range(17, 22);
        const RUNS = {
            'cfpb/apor_adjustable': DAYS,
            'cfpb/apor_fixed': DAYS,
            'fdic/national_rates': DAYS,
            'fed/consumer_credit_terms': DAYS,
            'fed/prime_rate': [17, 18, 21, 22],
            'fhfa/nmdb_rate': [21],
            'ncua/rates': DAYS,
        };

        //
        // 20 records from each run, but where `figures` gives a feed's day its own
        // count, or null for no row at all
        //
        const report = (figures) => Object.entries(RUNS).flatMap(([series, days]) => {
            const own = figures[series] || {};
            const brought = { ...Object.fromEntries(days.map((d) => [d, 20])), ...own };

            return Object.entries(brought)
                .filter(([, count]) => count !== null)
                .map(([d, count]) => line(series, Number(d), count));
        });

        const feed = (row, series) => row.feeds.find((found) => found.series === series);
        const week = (row) => DAYS.map((d) => says(row, dec(d)));

        it('draws a feed\'s quiet day as quiet and its lost one as missed, and covers the quiet one alone', () => {
            const ncua = feed(drawn('rates', report({ 'ncua/rates': { 19: null, 21: 0 } })), 'ncua/rates');

            expect(week(ncua)).toEqual(['20 records', '20 records', MISSED, '20 records', QUIET, '20 records']);
            expect(ncua.figures).toEqual({ health: '100.00%', coverage: '83.33%', total: '80' });
        });

        it('draws a quiet run on a day the feed is not due as not scheduled', () => {
            //
            // the mortgage rate's Monday, when it had nothing new, and a run started by
            // hand the day after
            //
            const nmdb = feed(drawn('rates', report({ 'fhfa/nmdb_rate': { 21: 0, 22: 0 } })), 'fhfa/nmdb_rate');

            expect(week(nmdb)).toEqual([OFF, OFF, OFF, OFF, QUIET, OFF]);
            expect(nmdb.figures).toEqual({ health: 'n/a', coverage: '100.00%', total: 'n/a' });
        });

        it('draws the row itself as quiet where every feed that ran was, and a feed that left no row as missed', () => {
            const sunday = Object.fromEntries(Object.keys(RUNS).filter((series) => RUNS[series].includes(20))
                .map((series) => [series, { 20: series === 'ncua/rates' ? null : 0 }]));
            const row = drawn('rates', report(sunday));

            expect(says(row, dec(20))).toBe(QUIET);
            expect(row.figures.coverage).toBe('100.00%');
            expect(says(feed(row, 'fdic/national_rates'), dec(20))).toBe(QUIET);
            expect(says(feed(row, 'fed/prime_rate'), dec(20))).toBe(OFF);
            expect(says(feed(row, 'ncua/rates'), dec(20))).toBe(MISSED);
            expect(feed(row, 'ncua/rates').figures.coverage).toBe('83.33%');
        });
    });
});
