/**
 * get-data.jsx: conditionally get csv data or load test data.
 *
 * Note: this script implements jsx (reactjs) syntax.
 *
 * Note: importing 'named export' (multiple export statements in a module),
 *       requires the object being imported, to be surrounded by { brackets }.
 *
 */

import { readString } from 'react-papaparse';
import {parseCsv, papaParseCsv} from '../general/parse-csv.js';
import { noteResponse } from './rate-limit.js';

//
// the answers on their way, by url, each until it lands.
//
// /stream's two SEC rows read one report: the filings are its series 'sec', and
// the company facts its series 'companyfacts' (#211). The rows are asked for at
// once, on opening, on every refresh and at every change of window, so the second
// asks for a url the first is already waiting on, and shares its answer. Each
// caller still reads the answer for itself, for the series it wants.
//
// Note: gone the moment the answer lands, whether it is a report or a failure,
//       so the next time either row asks, it is asked again.
//
const answers = new Map();

//
// how each report is asked for (#341). The api has the browser keep a report for
// an ended window a day, and one for the window ending now for minutes. But the
// rows behind an ended window can still be written again, by a backfill of a past
// run, and a copy the browser kept would go on drawing the old report after the
// cdn had been cleared of it. 'no-cache' has the browser check with the cdn on
// every load instead.
//
// Note: the answers carry no ETag or Last-Modified, so the check is never a 304:
//       each load is the whole report, a small one, from the cdn.
//
// Note: a cache mode, not a 'Cache-Control' header. A header set here would make
//       the request one the browser preflights, and the api refuses the
//       preflight; the mode leaves it a plain GET.
//
const REPORT_REQUEST = {method: 'GET', cache: 'no-cache'};

function answerOf(url) {
    const key = String(url);

    if (!answers.has(key)) {
        const answer = fetch(url, REPORT_REQUEST)
            .then((response) => {
                noteResponse(response);

                if (response.ok) {
                    return response.json();
                }
                return Promise.reject(response);
            });
        const landed = () => answers.delete(key);

        answers.set(key, answer);
        answer.then(landed, landed);
    }

    return answers.get(key);
}

//
// Note: 'on_error' is told when the request fails -- a response that is not ok,
//       a body with no report, or no answer at all. The failure is still caught
//       and logged, so a caller that passes nothing sees no change; a caller that
//       does can tell a request that failed from one still in flight, which the
//       callback alone cannot, since it never fires for either.
//
// Note: every answer is shown to rate-limit.js first, which tells the page when
//       the api has said to wait, and when it no longer does (#210).
//
// Note: a url asked for again while its first answer is on its way shares that
//       answer, rather than being asked twice -- see answerOf.
//
function get_promise(url, callback, source, stream, on_error = null) {
    return answerOf(url)
        .then((json) => {
            if ('report' in json) {
                if (json.report) {
                    return readString(json.report, {
                        download: false,
                        header: true,
                        complete: (results) => {
                            if ('data' in results && results.data) {
                                callback({ data: results.data, source: source, stream: stream });
                            } else {
                                callback({ data: null, source: source, stream: stream });
                            }
                        }
                    });
                } else {
                    return callback({ data: null, source: source, stream: stream });
                }
            }
            return Promise.reject(json);
        })
        .catch((e) => {
            if (typeof e === 'object') {
                console.log(`Error: url=${url} returned ${JSON.stringify(e)}`);
            } else {
                console.log(`Error: url=${url} returned ${e}`);
            }

            if (typeof on_error === 'function') {
                on_error(e);
            }
        });
}

//
// the local day 'back' days before 'today', as the fixtures write one:
// 'YYYY-MM-DD'. Built from a Date rather than by taking one from the day of the
// month, so the first of a month steps back into the month before it
//
function daysBack(today, back) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);

    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

//
// a fixture's rows, one line per run: [series, day back, time, success, failed]
//
function feedCsv(runs, today) {
    const lines = runs.map(([series, back, time, success, failed]) => (
        `${series},${daysBack(today, back)} ${time},${success},${failed},1.days`
    ));

    return ['group_by,window_start,total_success,total_fail,window_every', ...lines, ',,,'].join('\n');
}

//
// the housing stream's local fixture (#344): each of its 12 feeds runs at 18:00
// eastern, every day. The figures are a month's rows, in the shape the report
// answers them
//
const HOUSING_SAMPLE = [
    ['housing/home_value', 29820],
    ['housing/home_value_forecast', 70176],
    ['housing/for_sale', 21564],
    ['housing/asking_price', 13604],
    ['housing/price_cuts', 13606],
    ['housing/new_listings', 13322],
    ['housing/rent', 8355],
    ['housing/sale_price', 4673],
    ['housing/days_to_pending', 3579],
    ['housing/for_sale_weekly', 80160],
    ['housing/asking_price_weekly', 47632],
    ['housing/price_cuts_weekly', 47632],
];

function housingSample(today) {
    return feedCsv(
        [2, 1, 0].flatMap((back) => HOUSING_SAMPLE.map(([series, records]) => (
            [series, back, '18:00:00', records, series === 'housing/rent' && back === 1 ? 12 : 0]
        ))),
        today
    );
}

//
// the rates stream's local fixture (#344): its 7 feeds under 5 sources. The
// prime rate runs at 17:30 on weekdays alone, the mortgage rate at 18:00 on
// mondays alone, and the rest at 18:00 every day
//
function ratesSample(today) {
    const runs = [];

    [6, 5, 4, 3, 2, 1, 0].forEach((back) => {
        const weekday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back).getDay();

        if (weekday !== 0 && weekday !== 6) {
            runs.push(['fed/prime_rate', back, '17:30:00', 20, 0]);
        }

        runs.push(['fed/consumer_credit_terms', back, '18:00:00', 4, 0]);
        runs.push(['fdic/national_rates', back, '18:00:00', 11, 0]);
        runs.push(['cfpb/apor_fixed', back, '18:00:00', 200, back === 3 ? 4 : 0]);
        runs.push(['cfpb/apor_adjustable', back, '18:00:00', 200, 0]);

        if (weekday === 1) {
            runs.push(['fhfa/nmdb_rate', back, '18:00:00', 8, 0]);
        }

        runs.push(['ncua/rates', back, '18:00:00', 36, 0]);
    });

    return feedCsv(runs, today);
}

//
// the daily closes' local fixture (#388): on each weekday of the last seven days,
// a run at 16:20 eastern and a backup at 20:20. Each counts four records, one for
// each price, stored or failed (#397, #404). On the third of the five the first run
// saved three and lost one, and the backup saved all four
//
function dailyCloseSample(today) {
    const weekdays = [6, 5, 4, 3, 2, 1, 0].filter((back) => {
        const weekday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back).getDay();

        return weekday !== 0 && weekday !== 6;
    });

    return feedCsv(
        weekdays.flatMap((back, index) => [
            ['close', back, '16:20:00', index === 2 ? 3 : 4, index === 2 ? 1 : 0],
            ['close', back, '20:20:00', 4, 0],
        ]),
        today
    );
}

function get(type, url, callback, worker, source, stream, on_error) {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = today.getMonth() === 11 ? '12' : String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();

    {/*

        conditional data

    */}

    if (type === 'list-months') {
        return [
            'January',
            'February',
            'March',
            'April',
            'May',
            'June',
            'July',
            'August',
            'September',
            'October',
            'November',
            'December'
        ];
    } else if (type === 'ticker-custom') {
        if (url) {
            var promise = parseCsv(url);
        } else {
            const csv = `Symbol,Name,Sector,Industry
                XOM,Exxon Mobil Corporation Common Stock,Energy,Oil & Gas Integrated
                PFE,Pfizer Inc. Common Stock,Healthcare,Drug Manufacturers—General
                MCD,McDonald's Corporation Common Stock,Consumer Cyclical,Restaurants
            ,,,,
            ,,,,`;
            var promise = parseCsv(csv, false);
        }

        return promise;

    } else if (type === 'ticker-nasdaq') {
        if (url) {
            var promise = parseCsv(url);
        } else {
            const csv = `Symbol,Name,Sector,Industry
                TMUS,T-Mobile US Inc. Common Stock,Communication Services,Telecom Services
                TSLA,Tesla Inc. Common Stock,Consumer Cyclical,Auto Manufacturers
                TXN,Texas Instruments Incorporated Common Stock,Technology,Semiconductors
            ,,,,
            ,,,,`;
            var promise = parseCsv(csv, false);
        }

        return promise;

    } else if (type === 'bls-ingest') {
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,slide_window_over,slide_window_every
            bls,${yyyy}-${mm}-${before_yesterday} 13:15:00,292,1,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${before_yesterday} 13:16:00,292,0,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${before_yesterday} 13:17:00,292,0,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${yesterday} 13:15:00,292,0,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${yesterday} 13:16:00,292,0,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${yesterday} 13:17:00,292,1,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${dd} 13:15:00,292,0,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${dd} 13:16:00,292,2,10.minutes,1.minutes
            bls,${yyyy}-${mm}-${dd} 13:17:00,292,1,10.minutes,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'sec-ingest') {
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,slide_window_over,slide_window_every
            sec,${yyyy}-${mm}-${before_yesterday} 13:15:00,292,1,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${before_yesterday} 13:16:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${before_yesterday} 13:17:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${yesterday} 13:15:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${yesterday} 13:16:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${yesterday} 13:17:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${dd} 13:15:00,292,0,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${dd} 13:16:00,292,1,10.minutes,1.minutes
            sec,${yyyy}-${mm}-${dd} 13:17:00,292,0,10.minutes,1.minutes
            companyfacts,${yyyy}-${mm}-${before_yesterday} 23:15:00,4,0,10.minutes,1.minutes
            companyfacts,${yyyy}-${mm}-${yesterday} 23:15:00,7,0,10.minutes,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'us-national-weather-ingest') {
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,slide_window_over,slide_window_every
            api.weather.gov,${yyyy}-${mm-1}-${before_yesterday} 13:15:00,292,27,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm-1}-${before_yesterday} 13:16:00,292,17,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm-1}-${before_yesterday} 13:17:00,292,25,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm-1}-${before_yesterday} 13:18:00,292,2,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${before_yesterday} 13:15:00,252,27,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${before_yesterday} 13:16:00,236,17,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${before_yesterday} 13:17:00,269,25,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${before_yesterday} 13:18:00,277,2,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${yesterday} 13:15:00,270,5,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${yesterday} 13:16:00,248,1,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${yesterday} 13:17:00,292,23,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${yesterday} 13:18:00,292,20,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${dd} 13:15:00,292,36,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${dd} 13:16:00,292,29,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${dd} 13:17:00,292,3,10.minutes,1.minutes
            api.weather.gov,${yyyy}-${mm}-${dd} 13:18:00,292,50,10.minutes,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'stock-market-ingest') {
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,slide_window_over,slide_window_every
                options,${yyyy}-${mm-1}-${before_yesterday} 13:15:00,24200,1,10.minutes,1.minutes
                price,${yyyy}-${mm-1}-${before_yesterday} 13:15:00,242,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${before_yesterday} 13:15:00,29200,1,10.minutes,1.minutes
                price,${yyyy}-${mm}-${before_yesterday} 13:15:00,292,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${before_yesterday} 13:16:00,29337,1,10.minutes,1.minutes
                price,${yyyy}-${mm}-${before_yesterday} 13:16:00,295,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${yesterday} 13:17:00,31400,0,10.minutes,1.minutes
                price,${yyyy}-${mm}-${yesterday} 13:17:00,314,2,10.minutes,1.minutes
                options,${yyyy}-${mm}-${yesterday} 13:18:00,31537,0,10.minutes,1.minutes
                price,${yyyy}-${mm}-${yesterday} 13:18:00,317,2,10.minutes,1.minutes
                options,${yyyy}-${mm}-${yesterday} 13:19:00,31674,0,10.minutes,1.minutes
                price,${yyyy}-${mm}-${yesterday} 13:19:00,320,2,10.minutes,1.minutes
                options,${yyyy}-${mm}-${dd} 13:20:00,33100,4,10.minutes,1.minutes
                price,${yyyy}-${mm}-${dd} 13:20:00,331,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${dd} 13:21:00,33237,4,10.minutes,1.minutes
                price,${yyyy}-${mm}-${dd} 13:21:00,334,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${dd} 13:22:00,33374,4,10.minutes,1.minutes
                price,${yyyy}-${mm}-${dd} 13:22:00,337,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${dd} 13:23:00,33511,4,10.minutes,1.minutes
                price,${yyyy}-${mm}-${dd} 13:23:00,340,0,10.minutes,1.minutes
                options,${yyyy}-${mm}-${dd} 13:24:00,33648,4,10.minutes,1.minutes
                price,${yyyy}-${mm}-${dd} 13:24:00,343,0,10.minutes,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'stock-tickers-ingest') {
        //
        // a row per poll, a minute apart: the stocks it got a price for, and
        // the rest (#314)
        //
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,window_every
                price,${yyyy}-${mm}-${yesterday} 13:30:00,503,0,1.minutes
                price,${yyyy}-${mm}-${yesterday} 13:31:00,503,0,1.minutes
                price,${yyyy}-${mm}-${yesterday} 13:32:00,501,2,1.minutes
                price,${yyyy}-${mm}-${dd} 13:30:00,503,0,1.minutes
                price,${yyyy}-${mm}-${dd} 13:31:00,502,1,1.minutes
                price,${yyyy}-${mm}-${dd} 13:32:00,503,0,1.minutes
                price,${yyyy}-${mm}-${dd} 13:33:00,503,0,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'daily-close-ingest') {
        //
        // a row per run, two each weekday (#388): how many of the four closing
        // prices it saved, and how many it did not (#397, #404)
        //
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            var promise = papaParseCsv(dailyCloseSample(today), callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'stock-split-ingest') {
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_success,total_fail,slide_window_over,slide_window_every
                Gamma,${yyyy}-${mm}-${before_yesterday} 13:15:00,1,1,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${before_yesterday} 13:15:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${before_yesterday} 13:15:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${before_yesterday} 13:16:00,1,0,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${before_yesterday} 13:16:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${before_yesterday} 13:16:00,1,2,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${yesterday} 13:17:00,1,1,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${yesterday} 13:17:00,1,1,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${yesterday} 13:17:00,1,1,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${yesterday} 13:18:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${yesterday} 13:18:00,1,0,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${yesterday} 13:18:00,1,0,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${yesterday} 13:19:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${yesterday} 13:19:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${yesterday} 13:19:00,1,0,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${dd} 13:20:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${dd} 13:20:00,1,1,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${dd} 13:20:00,1,2,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${dd} 13:21:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${dd} 13:21:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${dd} 13:21:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${dd} 13:22:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${dd} 13:22:00,1,0,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${dd} 13:22:00,1,1,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${dd} 13:23:00,1,1,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${dd} 13:23:00,1,0,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${dd} 13:23:00,1,0,10.minutes,1.minutes
                Beta,${yyyy}-${mm}-${dd} 13:24:00,1,2,10.minutes,1.minutes
                Alpha,${yyyy}-${mm}-${dd} 13:24:00,1,1,10.minutes,1.minutes
                Gamma,${yyyy}-${mm}-${dd} 13:24:00,1,0,10.minutes,1.minutes
            ,,,`;
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'housing-ingest' || type === 'rates-ingest') {
        //
        // a stream read one series per feed ('Group=feed', #344): a row per
        // feed's run, its series named '<source>/<feed>' as the api names it --
        // see STREAM_FEEDS in stream-feeds.js
        //
        if (url) {
            var promise = get_promise(url, callback, source, stream, on_error);
        } else {
            const csv = type === 'housing-ingest' ? housingSample(today) : ratesSample(today);
            var promise = papaParseCsv(csv, callback, worker, false, true, source, stream);
        }

        return promise;

    } else if (type === 'stock-market-candlestick-triggers') {
        if (url) {
            var promise = parseCsv(url);
        } else {
            const yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 1).padStart(2, '0');
            const before_yesterday = today.getDate() < 2 ? '01' : String(today.getDate() - 2).padStart(2, '0');
            const csv = `group_by,window_start,total_detected,slide_window_over,slide_window_every
                inverted_hammer,${yyyy}-${mm}-${before_yesterday} 09:35:00,2,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${before_yesterday} 09:35:00,23,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${before_yesterday} 09:35:00,6,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${before_yesterday} 09:35:00,6,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${before_yesterday} 09:35:00,12,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${before_yesterday} 09:35:00,14,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${before_yesterday} 09:35:00,34,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${before_yesterday} 09:35:00,1,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:35:00,0,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:35:00,14,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${before_yesterday} 09:35:00,14,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${before_yesterday} 09:35:00,34,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${before_yesterday} 09:35:00,4,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${before_yesterday} 09:35:00,34,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${before_yesterday} 09:36:00,29,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${before_yesterday} 09:36:00,32,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${before_yesterday} 09:36:00,62,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${before_yesterday} 09:36:00,86,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${before_yesterday} 09:36:00,9,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${before_yesterday} 09:36:00,54,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${before_yesterday} 09:36:00,63,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${before_yesterday} 09:36:00,11,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:36:00,114,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:36:00,0,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${before_yesterday} 09:36:00,5,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${before_yesterday} 09:36:00,34,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${before_yesterday} 09:36:00,1,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${before_yesterday} 09:36:00,4,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${before_yesterday} 09:37:00,22,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${before_yesterday} 09:37:00,22,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${before_yesterday} 09:37:00,15,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${before_yesterday} 09:37:00,6,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${before_yesterday} 09:37:00,55,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${before_yesterday} 09:37:00,0,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${before_yesterday} 09:37:00,8,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${before_yesterday} 09:37:00,0,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:37:00,4,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:37:00,7,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${before_yesterday} 09:37:00,7,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${before_yesterday} 09:37:00,7,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${before_yesterday} 09:37:00,222,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${before_yesterday} 09:37:00,222,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${before_yesterday} 09:38:00,11,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${before_yesterday} 09:38:00,41,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${before_yesterday} 09:38:00,0,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${before_yesterday} 09:38:00,0,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${before_yesterday} 09:38:00,5,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${before_yesterday} 09:38:00,19,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${before_yesterday} 09:38:00,33,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${before_yesterday} 09:38:00,66,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:38:00,0,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${before_yesterday} 09:38:00,16,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${before_yesterday} 09:38:00,33,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${before_yesterday} 09:38:00,0,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${before_yesterday} 09:38:00,9,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${before_yesterday} 09:38:00,12,10.minutes,1.minutes

                inverted_hammer,${yyyy}-${mm}-${yesterday} 09:35:00,22,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${yesterday} 09:35:00,32,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${yesterday} 09:35:00,62,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${yesterday} 09:35:00,8,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${yesterday} 09:35:00,12,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${yesterday} 09:35:00,33,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${yesterday} 09:35:00,88,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${yesterday} 09:35:00,34,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${yesterday} 09:35:00,0,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${yesterday} 09:35:00,4,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${yesterday} 09:35:00,16,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${yesterday} 09:35:00,77,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${yesterday} 09:35:00,0,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${yesterday} 09:35:00,55,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${yesterday} 09:36:00,0,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${yesterday} 09:36:00,34,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${yesterday} 09:36:00,47,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${yesterday} 09:36:00,53,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${yesterday} 09:36:00,85,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${yesterday} 09:36:00,12,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${yesterday} 09:36:00,34,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${yesterday} 09:36:00,14,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${yesterday} 09:36:00,4,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${yesterday} 09:36:00,1,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${yesterday} 09:36:00,0,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${yesterday} 09:36:00,88,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${yesterday} 09:36:00,54,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${yesterday} 09:36:00,76,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${yesterday} 09:37:00,34,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${yesterday} 09:37:00,39,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${yesterday} 09:37:00,91,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${yesterday} 09:37:00,0,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${yesterday} 09:37:00,0,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${yesterday} 09:37:00,12,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${yesterday} 09:37:00,13,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${yesterday} 09:37:00,4,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${yesterday} 09:37:00,0,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${yesterday} 09:37:00,9,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${yesterday} 09:37:00,9,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${yesterday} 09:37:00,9,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${yesterday} 09:37:00,4,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${yesterday} 09:37:00,34,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${yesterday} 09:38:00,29,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${yesterday} 09:38:00,102,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${yesterday} 09:38:00,16,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${yesterday} 09:38:00,86,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${yesterday} 09:38:00,34,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${yesterday} 09:38:00,14,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${yesterday} 09:38:00,14,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${yesterday} 09:38:00,10,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${yesterday} 09:38:00,20,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${yesterday} 09:38:00,12,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${yesterday} 09:38:00,16,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${yesterday} 09:38:00,62,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${yesterday} 09:38:00,71,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${yesterday} 09:38:00,5,10.minutes,1.minutes

                inverted_hammer,${yyyy}-${mm}-${dd} 09:35:00,58,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${dd} 09:35:00,222,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${dd} 09:35:00,37,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${dd} 09:35:00,86,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${dd} 09:35:00,12,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${dd} 09:35:00,54,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${dd} 09:35:00,36,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${dd} 09:35:00,53,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${dd} 09:35:00,27,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${dd} 09:35:00,123,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${dd} 09:35:00,104,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${dd} 09:35:00,19,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${dd} 09:35:00,13,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${dd} 09:35:00,67,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${dd} 09:36:00,72,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${dd} 09:36:00,92,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${dd} 09:36:00,99,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${dd} 09:36:00,37,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${dd} 09:36:00,54,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${dd} 09:36:00,63,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${dd} 09:36:00,38,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${dd} 09:36:00,100,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${dd} 09:36:00,27,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${dd} 09:36:00,36,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${dd} 09:36:00,134,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${dd} 09:36:00,28,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${dd} 09:36:00,114,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${dd} 09:36:00,144,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${dd} 09:37:00,182,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${dd} 09:37:00,215,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${dd} 09:37:00,0,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${dd} 09:37:00,0,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${dd} 09:37:00,14,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${dd} 09:37:00,79,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${dd} 09:37:00,63,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${dd} 09:37:00,0,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${dd} 09:37:00,111,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${dd} 09:37:00,51,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${dd} 09:37:00,70,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${dd} 09:37:00,24,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${dd} 09:37:00,49,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${dd} 09:37:00,23,10.minutes,1.minutes
                inverted_hammer,${yyyy}-${mm}-${dd} 09:38:00,141,10.minutes,1.minutes
                shooting_star,${yyyy}-${mm}-${dd} 09:38:00,13,10.minutes,1.minutes
                hammer,${yyyy}-${mm}-${dd} 09:38:00,44,10.minutes,1.minutes
                hanging_man,${yyyy}-${mm}-${dd} 09:38:00,19,10.minutes,1.minutes
                piercing,${yyyy}-${mm}-${dd} 09:38:00,29,10.minutes,1.minutes
                dark_cloud_cover,${yyyy}-${mm}-${dd} 09:38:00,63,10.minutes,1.minutes
                morning_doji_star,${yyyy}-${mm}-${dd} 09:38:00,62,10.minutes,1.minutes
                evening_doji_star,${yyyy}-${mm}-${dd} 09:38:00,34,10.minutes,1.minutes
                bearish_engulfing,${yyyy}-${mm}-${dd} 09:38:00,14,10.minutes,1.minutes
                bullish_engulfing,${yyyy}-${mm}-${dd} 09:38:00,19,10.minutes,1.minutes
                dragonfly_doji,${yyyy}-${mm}-${dd} 09:38:00,0,10.minutes,1.minutes
                gravestone_doji,${yyyy}-${mm}-${dd} 09:38:00,234,10.minutes,1.minutes
                morning_star,${yyyy}-${mm}-${dd} 09:38:00,132,10.minutes,1.minutes
                evening_star,${yyyy}-${mm}-${dd} 09:38:00,124,10.minutes,1.minutes
            ,,,`;
            var promise = parseCsv(csv, false);
        }

        return promise;

    } else {
        console.log(`Error: ${type} not a valid choice.`)
    }
}

export default function getData(type, url=null, callback=()=>{}, worker=false, source=null, stream=null, on_error=null) {
    return get(type, url, callback, worker, source, stream, on_error);
}
