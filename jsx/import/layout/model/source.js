/**
 * source.js: where the model pages get what they draw (#243): the listing of
 * models, and a model's history and track record, from the model api, a
 * weather model's summary (#370), and a refiner model's (#376), and an options
 * model's picks (#279), from its private path, for a signed-in reader (#290),
 * as a home-values model's predictions for every ZIP code are (#350), a pairs
 * model's pairs for every stock (#365), a weather model's predictions for every
 * state (#370), a refiner model's calls (#376), a chip equipment model's (#393) and
 * a VIX model's (#398).
 *
 *     GET <model>                                              -> { report: { tasks: [...], models: [...] } }
 *     GET <model>?Model=<name>&Report=summary                  -> { report: { status, average_days, [picks,] averages, [check,] trend } }
 *     GET <model>?Model=<name>&Report=history                  -> { report: '<csv>' }
 *     GET <model>?Model=<name>&Report=track-record             -> { report: '<csv>' }
 *     GET <private model>?Model=<name>&Report=picks[&Ticker=AAPL]
 *         with the reader's ID token                           -> { report: '<csv>' }
 *
 * A home-values model's picks, a pairs model's (#365), a weather model's
 * (#370) and a refiner model's (#376), are asked for with no Ticker: the api
 * takes none for them (#350).
 *
 * Each answer is read in a worker -- see worker/model/report.js -- which hands
 * back what the pages draw: the listing's tasks and models, how many scored
 * days a model's scores average (#293), its format_version (#248), from
 * format 13 the types of model it names (#365), and from format 14 the
 * categories of model it names (#370); a weather model's summary, which says
 * how many scored weeks its scores average (#370), or a refiner model's, which
 * names the picks it calls (#376); or a report's rows, with a track record's
 * averages worked out over that many days.
 *
 * From format 20 a chip equipment model (#393) is asked for what a refiner model
 * is: its summary, beside its track record, and its calls, from its private
 * path with no Ticker -- see loadChipPicks. Its summary has its averages on each
 * of its holds, 3 days and 5, and 20 from format 21 on (#395), and its `check`, a
 * test of it on past years, and its track record's averages are over every scored
 * night since it started. From format 21 all three have call options too, beside
 * the shares on 20 days (#395).
 *
 * From format 22 a VIX model (#398) is asked for the same three: its summary, with
 * the share of its calls that were right on each of its holds, 5 days and 20, and
 * its `check`, a test of it on past years; its track record, averaged over every
 * scored night since it started; and its calls -- see loadVixPicks.
 *
 * Note: the public answers' envelope is read by get-graph-schema.js's `report`,
 *       as the tables' is. Every api answers in it, and one reading of it means
 *       they cannot come to disagree about it. The picks' is read by
 *       account-api.js, which sends a signed-in reader's requests.
 *
 * Note: failures resolve to null, and are logged with console.log rather than
 *       console.error, as get-graph-schema.js's are and for its reason. Until
 *       the api answers, every request is one: the pages say there is nothing to
 *       show yet. The picks tell a reader signed out, picks there are none of and
 *       a failure apart, since the page says something different for each.
 */

import WorkerBuilder from '../../worker/web-worker.js';
import workerModelReport from '../../worker/model/report.js';
import { ENDPOINTS, MODEL_PICKS, modelPicksUrl, modelUrl } from '../../general/api-url.js';
import { AccountError, readAsReader } from '../../general/account-api.js';
import { report as envelope } from '../../general/get-graph-schema.js';

const MODEL = ENDPOINTS.model;

//
// what loadOptionPicks resolves to where it has no picks to hand back (#290): a
// reader signed out, or whose session the api no longer takes; a model or a
// stock with none; and picks that could not be read. loadZipPicks says the same
// three of a home-values model's predictions (#350), loadPairPicks of a pairs
// model's pairs (#365), loadStatePicks of a weather model's predictions
// (#370), loadCallPicks of a refiner model's calls (#376), loadChipPicks of a chip
// equipment model's (#393), and loadVixPicks of a VIX model's (#398)
//
export const PICKS_SIGNED_OUT = 'signed-out';
export const NO_PICKS = 'none';
export const PICKS_FAILED = 'failed';

function logged(what, e) {
    const detail = (e && e.status) ? `status ${e.status}` : e;
    console.log(`Error: ${what} returned ${detail}`);

    return null;
}

/**
 * what the worker makes of one answer: { kind, name, ... } as it posts it, or
 * null where the worker could not run. `averageDays` is how many scored days a
 * track record's averages take in, the listing's `average_days` (#293): the
 * worker takes 20 for none.
 *
 * Note: a worker for each answer, let go once it has answered. A row's trend
 *       line and the compare chart ask for one track record each, at once, and
 *       none of them waits on another.
 */
export function readInWorker(kind, value, name = null, averageDays = null) {
    return new Promise((resolve) => {
        const worker = new WorkerBuilder(workerModelReport);

        worker.onmessage = (event) => {
            worker.terminate();
            resolve(event.data);
        };

        worker.onerror = (err) => {
            worker.terminate();
            console.log('Error (web-worker): could not read the model report');
            console.log(err);
            resolve(null);
        };

        worker.postMessage({ kind: kind, report: value, name: name, average_days: averageDays });
    });
}

/**
 * the listing: { tasks, models, average_days, format_version, types,
 * categories }, or null where it cannot be had. `average_days` is how many
 * scored days a model's scores average, and how many it has to have before it
 * is no longer New (#293): the listing's from format 4, and 20 before it.
 * `format_version` is the layout its reports follow (#248), 0 for a listing
 * that gives none, and `types` the types of model it names, each { id, name },
 * from format 13 (#365): none before it. From format 14 (#370) `categories`
 * are the categories of model it names, each { id, name }: none before it. A
 * weather model carries no `average_days`: its summary says how many scored
 * weeks its scores average -- see loadSummary.
 */
export function loadListing(base = MODEL) {
    return envelope(modelUrl(null, null, base))
        .then((value) => readInWorker('list', value))
        .then((read) => (read && Array.isArray(read.models)
            ? {
                tasks: read.tasks,
                models: read.models,
                average_days: read.average_days,
                format_version: read.format_version,
                types: read.types,
                categories: read.categories,
            }
            : Promise.reject(read)))
        .catch((e) => logged(`${base} listing`, e));
}

/**
 * a weather model's summary (#370), as the worker's 'summary' reads it: {
 * status, average_days, averages, trend } -- whether it is new or live, how
 * many scored weeks its averages take in and it has to have before it is no
 * longer New, its averages beside the baseline's and the two simple guesses',
 * and NOAA's outlook's once the api has it, and its average as of each scored
 * week. Asked for as a report is, Report=summary, and null where it cannot be
 * had: the request failed, the worker could not run, or the api's answer is
 * not a summary.
 *
 * A refiner model's summary is asked for alike (#376), and read with its
 * `picks`, each { id, name }: its accuracy over its newest scored nights
 * beside always calling up's, each pick's averages over every scored night,
 * by its id, and its accuracy as of each scored night.
 *
 * So is a chip equipment model's (#393), whose `picks` are the four stocks its
 * calls are to buy: its averages on each of its holds, over every scored night
 * since it started, beside those of buying the four every night, its averages
 * as of each scored night, and its `check`, a test of it on past years. A hold's
 * averages have `options` too (#395), the same for one call option on each of the
 * four, or null where it has none, as on 3 and 5 days.
 *
 * And so is a VIX model's (#398): the share of its calls that were right on each of
 * its holds beside the baseline's, how many of its nights had a call, both as of
 * each scored night, and its `check`, a test of it on past years, by year, and on
 * the nights every VIX model made a call, `shared`.
 */
export function loadSummary(name, base = MODEL) {
    //
    // the url built inside the chain, as a report's is, so a name modelUrl
    // refuses is a failure rather than a throw
    //
    return Promise.resolve()
        .then(() => envelope(modelUrl(name, 'summary', base)))
        .then((value) => readInWorker('summary', value, name))
        .then((read) => (read && read.summary ? read.summary : Promise.reject(read)))
        .catch((e) => logged(`${base} Model=${name} Report=summary`, e));
}

/**
 * one of a model's reports, 'history' or 'track-record': its rows, oldest
 * first, or null where they cannot be had. A model with none yet has an empty
 * list, which is not a failure. A track record's averages are over the last
 * `averageDays` of its days, the listing's `average_days` (#293), and the last 20
 * for none -- but a chip equipment model's (#393) and a VIX model's (#398), which
 * are over every one of its scored nights, whatever `averageDays` says.
 */
export function loadReport(name, kind, averageDays = null, base = MODEL) {
    //
    // the url built inside the chain, so a request modelUrl refuses -- a report
    // the api does not keep -- is a failure like any other rather than a throw
    //
    return Promise.resolve()
        .then(() => envelope(modelUrl(name, kind, base)))
        .then((value) => readInWorker(kind, value, name, averageDays))
        .then((read) => (read && Array.isArray(read.rows) ? read.rows : Promise.reject(read)))
        .catch((e) => logged(`${base} Model=${name} Report=${kind}`, e));
}

//
// what the worker makes of picks the private path answered, `answered` as
// readAsReader resolves it, read as `kind`: their rows, or PICKS_SIGNED_OUT for
// no answer, NO_PICKS for an answer with no rows, and PICKS_FAILED where the
// worker could not read it. `what` is the request, as a failure is logged
//
function picksIn(answered, kind, name, what) {
    if (answered === null) {
        return PICKS_SIGNED_OUT;
    }

    return readInWorker(kind, answered.report, name).then((read) => {
        if (!read) {
            logged(what, 'what the worker could not read');
            return PICKS_FAILED;
        }

        return Array.isArray(read.rows) ? read.rows : NO_PICKS;
    });
}

/**
 * an options model's picks (#279), from the model api's private path, asked as
 * the signed-in reader (#290): each hold's top 10, or with `ticker` that stock's
 * options, best first, up to 100 for each hold -- their rows, each hold's apart
 * and best first. Where it has none to hand back, which of three:
 *
 *     PICKS_SIGNED_OUT   no reader signed in, or a session the api no longer
 *                        takes. Signed out, nothing is asked at all
 *     NO_PICKS           a model or a stock the api has no picks for, which it
 *                        answers with a 404, an answer with no rows, and a ticker
 *                        that is no stock's symbol, which is never sent
 *     PICKS_FAILED       anything else: the request never landed, the api failed,
 *                        or the worker could not read its answer
 */
export function loadOptionPicks(name, ticker = null, base = MODEL_PICKS) {
    const what = `${base} Model=${name} Report=picks${ticker ? ` Ticker=${ticker}` : ''}`;

    //
    // the url built inside the chain, as a report's is, so a ticker that
    // modelPicksUrl refuses is answered rather than thrown
    //
    return Promise.resolve()
        .then(() => readAsReader(modelPicksUrl(name, ticker, base)))
        .then((answered) => picksIn(answered, 'option-picks', name, what))
        .catch((e) => {
            logged(what, e);

            if (!(e instanceof AccountError)) {
                return NO_PICKS;
            }

            return e.status === 404 ? NO_PICKS : PICKS_FAILED;
        });
}

//
// a model's whole file of picks, the private path's answer to Report=picks with
// no Ticker, asked as the signed-in reader and read as `kind`, a home-values
// model's (#350), a pairs model's (#365), a weather model's (#370), a refiner
// model's (#376), a chip equipment model's (#393) or a VIX model's (#398): its
// rows, or what loadZipPicks says in their place
//
function wholeFile(name, kind, base) {
    const what = `${base} Model=${name} Report=picks`;

    //
    // the url built inside the chain, as the option picks' is, so a name that
    // modelPicksUrl refuses is a failure rather than a throw
    //
    return Promise.resolve()
        .then(() => readAsReader(modelPicksUrl(name, null, base)))
        .then((answered) => picksIn(answered, kind, name, what))
        .catch((e) => {
            logged(what, e);

            return e instanceof AccountError && e.status === 404 ? NO_PICKS : PICKS_FAILED;
        });
}

/**
 * a home-values model's newest predictions (#350), tables-housing's: a row for
 * every ZIP code, in ZIP code order, as the worker's 'zip-picks' reads them. The
 * model api serves them on the private path, to the signed-in reader alone, as
 * an options model's picks are served -- see loadOptionPicks -- answering
 * Report=picks with no Ticker, the whole of the month's file at once. Where it
 * has none to hand back, which of three:
 *
 *     PICKS_SIGNED_OUT   no reader signed in, or a session the api no longer
 *                        takes. Signed out, nothing is asked at all
 *     NO_PICKS           none yet: the api answers a 404 until the model's first
 *                        predictions, or an answer with no rows
 *     PICKS_FAILED       anything else: the request never landed, the api failed,
 *                        or the worker could not read its answer
 */
export function loadZipPicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'zip-picks', base);
}

/**
 * a pairs model's newest pairs (#365): a row for every stock, the night's 100
 * ranked first, best first, then the rest by ticker, as the worker's
 * 'pair-picks' reads them. They are asked for as tables-housing's predictions
 * are -- see loadZipPicks -- Report=picks with no Ticker, the whole of the
 * night's file at once, and where there are none to hand back the answer is
 * one of the same three: PICKS_SIGNED_OUT, and nothing asked, for no reader
 * signed in; NO_PICKS for none yet; and PICKS_FAILED for anything else.
 */
export function loadPairPicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'pair-picks', base);
}

/**
 * a weather model's newest predictions (#370): a row for every state, in the
 * order of its two letters, as the worker's 'state-picks' reads them -- the
 * alerts it expects in each that week, beside the usual for that week of the
 * year, last week's count and NOAA's risk. They are asked for as
 * tables-housing's predictions are -- see loadZipPicks -- Report=picks with no
 * Ticker, the whole of the week's file at once, and where there are none to
 * hand back the answer is one of the same three: PICKS_SIGNED_OUT, and nothing
 * asked, for no reader signed in; NO_PICKS for none yet; and PICKS_FAILED for
 * anything else.
 */
export function loadStatePicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'state-picks', base);
}

/**
 * a refiner model's calls (#376): a row for each pick on each of its newest 60
 * nights, the newest night first, and each night's in the file's order, as the
 * worker's 'call-picks' reads them -- the model's chance each pick goes up
 * beside its copy's that reads no floods, its call, which way the floods
 * pushed it, and once the night is scored, how the pick did. They are asked
 * for as tables-housing's predictions are -- see loadZipPicks -- Report=picks
 * with no Ticker, the whole file at once, and where there are none to hand
 * back the answer is one of the same three: PICKS_SIGNED_OUT, and nothing
 * asked, for no reader signed in; NO_PICKS for none yet; and PICKS_FAILED for
 * anything else.
 */
export function loadCallPicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'call-picks', base);
}

/**
 * a chip equipment model's calls (#393): a row for each of its newest 60
 * nights, the newest first, as the worker's 'chip-picks' reads them -- whether
 * it said to buy its four stocks, the day a buy call buys them on and the days it
 * sells them on, 3 and 5 trading days later, and 20 from format 21 on (#395), and
 * once each hold's result is in, what the four made on it, averaged, and whether
 * that was money made. From format 21 each night has each stock's call option
 * too, `options`, or null for a stock with none that night (#395). A night it says
 * nothing for has no row. They are asked for as tables-housing's predictions are
 * -- see loadZipPicks -- Report=picks with no Ticker, the whole file at once, and
 * where there are none to hand back the answer is one of the same three:
 * PICKS_SIGNED_OUT, and nothing asked, for no reader signed in; NO_PICKS for none
 * yet; and PICKS_FAILED for anything else.
 */
export function loadChipPicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'chip-picks', base);
}

/**
 * a VIX model's calls (#398): a row for each of its newest 60 nights, the newest
 * first, as the worker's 'vix-picks' reads them -- where the VIX closed that night,
 * and on each hold, 5 trading days and 20, the day it ends, whether the model said
 * the VIX would close higher, and the chance it gave of that, null for a model that
 * gives none; and once the hold is over, where the VIX closed and whether the call
 * was right. A night without a call has a row, and one the model says nothing for
 * has none. They are asked for as tables-housing's predictions are -- see
 * loadZipPicks -- Report=picks with no Ticker, the whole file at once, and where
 * there are none to hand back the answer is one of the same three:
 * PICKS_SIGNED_OUT, and nothing asked, for no reader signed in; NO_PICKS for none
 * yet; and PICKS_FAILED for anything else.
 */
export function loadVixPicks(name, base = MODEL_PICKS) {
    return wholeFile(name, 'vix-picks', base);
}

export { MODEL };
