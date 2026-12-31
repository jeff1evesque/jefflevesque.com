/**
 * source.test.js: where the model pages get what they draw (#243): the model
 * api's listing and a model's two reports, each read in a worker, an options
 * model's picks, asked as the signed-in reader on its private path (#290), a
 * home-values model's predictions for every ZIP code, asked the same way (#350),
 * a pairs model's pairs for every stock, asked as those are (#365), a weather
 * model's summary, asked as a report is, and its predictions for every state,
 * asked as the pairs are (#370), a refiner model's summary, asked as a
 * weather model's is, and its calls, asked as the weather model's predictions
 * are (#376), and a chip equipment model's summary, track record and calls,
 * asked as a refiner model's are (#393), with its 20-day hold and its call
 * options in each from format 21 on (#395), and a VIX moves model's, asked as
 * those are (#398).
 *
 * fetch is replaced, so each case says what the api answers. The worker is the
 * real one, run in this process: WorkerBuilder is replaced by a stand-in that
 * hands each message to worker/model/report.js the way a browser's worker
 * would, an answer later. worker/model-report.test.js covers what the worker
 * makes of an answer; these cases cover the requests, the envelope, and what
 * becomes of a failure.
 */

jest.mock('../../../import/worker/web-worker.js', () => {
    const run = jest.requireActual('../../../import/worker/model/report.js').default;

    return {
        __esModule: true,
        default: class MockWorkerBuilder {
            constructor() {
                global.__model_workers = (global.__model_workers || 0) + 1;
                this.terminated = false;
            }

            postMessage(data) {
                if (global.__model_worker_fails) {
                    setTimeout(() => this.onerror(new Error('worker failed')), 0);
                    return;
                }

                const posted = [];
                const realPostMessage = global.self.postMessage;

                global.self.postMessage = (answer) => posted.push(answer);
                run();
                global.self.onmessage({ data: data });
                global.self.postMessage = realPostMessage;
                global.self.onmessage = null;

                setTimeout(() => this.onmessage({ data: posted[0] }), 0);
            }

            terminate() {
                this.terminated = true;
            }
        },
    };
});

//
// the session, for the picks, which are asked as the signed-in reader (#290):
// currentUser.js has its own suite, and unmocked Amplify throws
//
jest.mock('../../../import/general/currentUser.js', () => ({
    __esModule: true,
    default: jest.fn(),
}));

import {
    MODEL,
    NO_PICKS,
    PICKS_FAILED,
    PICKS_SIGNED_OUT,
    loadCallPicks,
    loadChipPicks,
    loadListing,
    loadOptionPicks,
    loadPairPicks,
    loadReport,
    loadStatePicks,
    loadSummary,
    loadVixPicks,
    loadZipPicks,
    readInWorker,
} from '../../../import/layout/model/source.js';
import { ENDPOINTS, MODEL_PICKS } from '../../../import/general/api-url.js';
import amplifyCurrentUser from '../../../import/general/currentUser.js';
import {
    CHIP_MODEL,
    FORMULA_VIX,
    MODEL_CATEGORIES,
    TREES_VIX,
    VIX_MODELS,
    WEATHER_TASK,
    chipSummaryOf,
    chipSummaryReport,
    chipTrackCsv,
    listingOf,
    vixPicksCsv,
    vixPicksOf,
    vixSummaryOf,
    vixSummaryReport,
    vixTrackCsv,
    vixTrackOf,
    weatherSummaryOf,
    weatherSummaryReport,
} from '../../../test-support/model-fixtures.js';

const TOKEN = 'header.payload.signature';

function answers(body, ok = true, status = 200) {
    global.fetch = jest.fn(() => Promise.resolve({
        ok: ok,
        status: status,
        headers: { get: () => null },
        json: () => Promise.resolve(body),
    }));
}

//
// the addresses fetch was asked for, as text
//
function asked() {
    return global.fetch.mock.calls.map((call) => String(call[0]));
}

let logged;

beforeEach(() => {
    logged = jest.spyOn(console, 'log').mockImplementation(() => {});
    global.__model_worker_fails = false;
    amplifyCurrentUser.mockResolvedValue(TOKEN);
});

afterEach(() => {
    logged.mockRestore();
    delete global.fetch;
});

describe('the listing', () => {
    it('is asked of the model api, with no parameters', async () => {
        answers({ report: listingOf() });

        await loadListing();

        expect(MODEL).toBe(ENDPOINTS.model);
        expect(asked()).toEqual([String(MODEL)]);
    });

    it('resolves to its tasks and models', async () => {
        answers({ report: listingOf() });

        const listing = await loadListing();

        expect(listing.tasks.map((task) => task.id)).toEqual(['direction', 'beats']);
        expect(listing.models.map((model) => model.name)).toEqual(['pt-gnn', 'tables', 'fresh', 'beater']);
    });

    it('resolves to null, and says why, where the api turns it down -- as it does until it is built', async () => {
        answers({ message: 'Forbidden' }, false, 403);

        expect(await loadListing()).toBeNull();
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL} listing returned status 403`);
    });

    it('resolves to null for an answer that is not a listing', async () => {
        answers({ report: 'not a listing' });

        expect(await loadListing()).toBeNull();
    });

    it('resolves to null where the request never lands', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));

        expect(await loadListing()).toBeNull();
        expect(logged.mock.calls[0][0]).toMatch(/listing returned TypeError: offline/);
    });

    it('can be asked of another base', async () => {
        answers({ report: listingOf() });

        await loadListing('https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model']);
    });

    it('resolves to how many scored days its models\' scores average, which every model carries, from format 4 (#293)', async () => {
        answers({ report: { ...listingOf(null, 4), average_days: 30 } });

        const listing = await loadListing();

        expect(listing.average_days).toBe(30);
        expect(listing.models.map((model) => model.average_days)).toEqual([30, 30, 30, 30]);
    });

    it('resolves to 20 of them for a listing before format 4, which gives none (#293)', async () => {
        answers({ report: listingOf(null, 3) });

        const listing = await loadListing();

        expect(listing.average_days).toBe(20);
        expect(listing.models.map((model) => model.average_days)).toEqual([20, 20, 20, 20]);
    });

    it('resolves to its format_version, and from format 13 the types of model it names, and each model\'s type (#365)', async () => {
        const report = listingOf(null, 13);

        report.types = [{ id: 'gnn', name: 'Graph neural network' }, { id: 'formula', name: 'Formula' }];
        report.models = report.models.map((model, at) => ({ ...model, type: at < 3 ? 'gnn' : 'formula' }));
        answers({ report: report });

        const listing = await loadListing();

        expect(listing.format_version).toBe(13);
        expect(listing.types).toEqual([{ id: 'gnn', name: 'Graph neural network' }, { id: 'formula', name: 'Formula' }]);
        expect(listing.models.map((model) => model.type)).toEqual(['gnn', 'gnn', 'gnn', 'formula']);
    });

    it('resolves to no types for a listing before format 13, which names none, and its models with no type (#365)', async () => {
        answers({ report: listingOf(null, 12) });

        const listing = await loadListing();

        expect(Object.keys(listing).sort()).toEqual(['average_days', 'categories', 'format_version', 'models', 'tasks', 'types']);
        expect(listing).toMatchObject({ format_version: 12, types: [] });
        listing.models.forEach((model) => expect(model).not.toHaveProperty('type'));

        answers({ report: listingOf() });
        expect(await loadListing()).toMatchObject({ format_version: 0, types: [] });
    });

    it('resolves to the categories of model it names from format 14, and each model\'s category: a weather model\'s with no average_days and nothing of NOAA\'s, which are its summary\'s (#370)', async () => {
        const report = listingOf(null, 14);

        report.categories = MODEL_CATEGORIES;
        report.average_weeks = 13;
        report.tasks = report.tasks.concat([WEATHER_TASK]);
        report.models = report.models.map((model) => ({ ...model, category: 'finance' }))
            .concat([{ ...report.models[0], name: 'linear-flood-alerts', task: WEATHER_TASK.id, category: 'weather', noaa: { weeks: 3, loss: 1.036, model_loss: 0.9247 } }]);
        answers({ report: report });

        const listing = await loadListing();

        expect(listing).not.toHaveProperty('average_weeks');
        expect(listing).toMatchObject({ format_version: 14, categories: MODEL_CATEGORIES, average_days: 20 });
        expect(listing.models.map((model) => [model.name, model.category, model.average_days])).toEqual([
            ['pt-gnn', 'finance', 20],
            ['tables', 'finance', 20],
            ['fresh', 'finance', 20],
            ['beater', 'finance', 20],
            ['linear-flood-alerts', 'weather', undefined],
        ]);
        listing.models.forEach((model) => expect(model).not.toHaveProperty('noaa'));
        expect(listing.tasks.map((task) => task.id)).toEqual(['direction', 'beats', 'weather-alerts']);
    });

    it('resolves to no categories for a listing before format 14, and its models with no category (#370)', async () => {
        answers({ report: { ...listingOf(null, 13), categories: MODEL_CATEGORIES, average_weeks: 13 } });

        const listing = await loadListing();

        expect(listing).not.toHaveProperty('average_weeks');
        expect(listing).toMatchObject({ format_version: 13, categories: [] });
        listing.models.forEach((model) => expect(model).not.toHaveProperty('category'));
    });
});

describe('a weather model\'s summary (#370)', () => {
    it('is asked for by its model, as a report is, on the public path', async () => {
        answers({ report: weatherSummaryReport() });

        await loadSummary('linear-flood-alerts');

        expect(asked()).toEqual([`${MODEL}?Model=linear-flood-alerts&Report=summary`]);
        expect(global.fetch.mock.calls[0][1]).toEqual({ method: 'GET' });
    });

    it('resolves to the summary as the worker reads it', async () => {
        answers({ report: weatherSummaryReport() });

        expect(await loadSummary('linear-flood-alerts')).toEqual(weatherSummaryOf());
    });

    it('resolves to NOAA\'s outlook\'s average from format 15: its loss, how many weeks it takes in, and the model\'s loss over those same weeks', async () => {
        answers({ report: weatherSummaryReport({ noaa: true }) });

        expect((await loadSummary('linear-flood-alerts')).averages.noaa).toEqual({ loss: 1.036, weeks: 3, model_loss: 0.9247 });
    });

    it('resolves to no NOAA\'s average while format 15\'s has no loss, as before any week of it is scored', async () => {
        answers({ report: weatherSummaryReport({ noaa: true, count: 0 }) });

        expect((await loadSummary('linear-flood-alerts')).averages.noaa).toBeNull();
    });

    it('resolves to an empty summary as one with nothing known yet, which is not a failure', async () => {
        answers({ report: {} });

        expect(await loadSummary('linear-flood-alerts')).toEqual({
            status: null,
            average_days: null,
            averages: { days: null, model: null, baseline: null, usual: null, last_week: null, noaa: null },
            trend: [],
        });
    });

    it('resolves to null, and says why, where the api turns it down', async () => {
        answers({ message: 'Forbidden' }, false, 403);

        expect(await loadSummary('linear-flood-alerts')).toBeNull();
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL} Model=linear-flood-alerts Report=summary returned status 403`);
    });

    it('resolves to null where the request never lands', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));

        expect(await loadSummary('linear-flood-alerts')).toBeNull();
        expect(logged.mock.calls[0][0]).toMatch(/Model=linear-flood-alerts Report=summary returned TypeError: offline/);
    });

    it.each([
        ['null', null],
        ['text', 'week,loss\n2026-11-16,0.981'],
        ['a list', [{ status: 'new' }]],
    ])('resolves to null for an answer that is %s, not a summary', async (name, report) => {
        answers({ report: report });

        expect(await loadSummary('linear-flood-alerts')).toBeNull();
    });

    it('resolves to null where the worker cannot run', async () => {
        answers({ report: weatherSummaryReport() });
        global.__model_worker_fails = true;

        expect(await loadSummary('linear-flood-alerts')).toBeNull();
    });

    it('resolves to null, and asks for nothing, for no model at all, which the url refuses', async () => {
        answers({ report: weatherSummaryReport() });

        expect(await loadSummary('')).toBeNull();
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=summary returned Error: modelUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: weatherSummaryReport() });

        await loadSummary('linear-flood-alerts', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=linear-flood-alerts&Report=summary']);
    });
});

describe('a refiner model\'s summary (#376)', () => {
    //
    // the GNN's summary, as the api answers it: it calls Valero alone, 'new',
    // 12 nights scored of the 20 its averages take in
    //
    const VALERO = { name: 'Valero', nights: 12, right: 0.583, always_up: 0.5, leaned_up_nights: 5, rose_leaned_up: 0.6, other_nights: 7, rose_other: 0.429, windows: 0 };
    const SUMMARY = {
        status: 'new',
        average_days: 20,
        picks: [{ id: 'VLO', name: 'Valero' }],
        averages: { days: 12, '20d_days': 12, model: { acc_up: 0.583 }, baseline: { acc_up: 0.5 }, picks: { VLO: VALERO } },
        trend: [{ day: '2027-01-21', score: { acc_up: 0.583 }, baseline: { acc_up: 0.5 } }],
    };

    it('is asked for by its model, as a weather model\'s is, and resolves to it as the worker reads it, with its picks and each pick\'s averages', async () => {
        answers({ report: SUMMARY });

        expect(await loadSummary('gnn-refinery-floods')).toEqual({
            status: 'new',
            average_days: 20,
            picks: [{ id: 'VLO', name: 'Valero' }],
            averages: { days: 12, model: { loss: null, auc_up: null, acc_up: 0.583 }, baseline: { loss: null, auc_up: null, acc_up: 0.5 }, usual: null, last_week: null, noaa: null, picks: { VLO: VALERO } },
            trend: [{ day: '2027-01-21', loss: null, auc_up: null, acc_up: 0.583, baseline_loss: null, baseline_auc_up: null, baseline_acc_up: 0.5 }],
        });
        expect(asked()).toEqual([`${MODEL}?Model=gnn-refinery-floods&Report=summary`]);
    });
});

describe('a chip equipment model\'s summary (#393)', () => {
    it('is asked for by its model, as a refiner model\'s is, and resolves to it as the worker reads it, with its averages on each of its two holds', async () => {
        answers({ report: chipSummaryReport() });

        const summary = await loadSummary(CHIP_MODEL);

        expect(summary).toEqual(chipSummaryOf());
        expect(Object.keys(summary.averages.holds)).toEqual(['3d', '5d']);
        expect(summary.averages.holds['3d']).toMatchObject({ days: 87, call_nights: 18, score: { call_gain: 0.0098, call_wins: 0.6667 } });
        expect(summary.averages.holds['5d']).toMatchObject({ days: 85, call_nights: 18, score: { call_gain: 0.0135, call_wins: 0.6111 } });
        expect(asked()).toEqual([`${MODEL}?Model=formula-chip-equipment&Report=summary`]);
    });

    it('resolves from format 21 to its averages on 20 days too, and those of its call options, which no other hold has (#395)', async () => {
        answers({ report: chipSummaryReport({ format: 21 }) });

        const summary = await loadSummary(CHIP_MODEL);
        const { holds } = summary.averages;

        expect(summary).toEqual(chipSummaryOf({ format: 21 }));
        expect([Object.keys(holds), Object.keys(summary.check.holds)]).toEqual([['3d', '5d', '20d'], ['3d', '5d', '20d']]);
        expect(holds['20d']).toMatchObject({
            days: 70,
            call_nights: 14,
            score: { call_gain: 0.0331, call_wins: 0.7857 },
            baseline: { call_gain: 0.0142, call_wins: 0.6714 },
            options: {
                days: 70,
                call_nights: 14,
                score: { call_gain: 0.1214, call_wins: 0.7857 },
                baseline: { call_gain: 0.0387, call_wins: 0.5571 },
            },
        });
        expect([holds['3d'].options, holds['5d'].options]).toEqual([null, null]);
    });
});

describe('a VIX moves model\'s summary (#398)', () => {
    it.each(VIX_MODELS)('is asked for by its model, as the chip equipment model\'s is, and resolves to it as the worker reads it, with its shares on its two holds: %s', async (name) => {
        answers({ report: vixSummaryReport({ name: name }) });

        const summary = await loadSummary(name);
        const { averages, check, trend } = summary;

        expect(summary).toEqual(vixSummaryOf({ name: name }));
        expect([Object.keys(averages.holds), Object.keys(check.holds)]).toEqual([['5d', '20d'], ['5d', '20d']]);
        expect([averages.holds['5d'].days, averages.holds['20d'].days, trend.length]).toEqual([81, 67, 60]);
        expect(asked()).toEqual([`${MODEL}?Model=${name}&Report=summary`]);
    });

    it('resolves before the first scored call of formula-vix to its nights with no share, and its test on past years', async () => {
        answers({ report: vixSummaryReport({ name: FORMULA_VIX, nights: 12 }) });

        const { averages, check } = await loadSummary(FORMULA_VIX);

        expect(averages.holds['5d']).toEqual({ days: 12, call_nights: 0, score: null, baseline: null });
        expect(check.holds['5d']).toMatchObject({ nights: 899, acc_up: 0.686318, baseline_acc_up: 0.63515 });
    });
});

describe('a report', () => {
    it('is asked for by its model and its kind', async () => {
        answers({ report: 'day,loss\n2026-10-12,1.6' });

        await loadReport('pt-gnn', 'track-record');

        expect(asked()).toEqual([`${MODEL}?Model=pt-gnn&Report=track-record`]);
    });

    it('resolves to its rows, oldest first', async () => {
        answers({ report: 'day,kind,went_live,attempt_loss\n2026-10-13,nightly,false,1.7\n2026-10-12,weekly,true,1.6' });

        const rows = await loadReport('pt-gnn', 'history');

        expect(rows.map((row) => row.day)).toEqual(['2026-10-12', '2026-10-13']);
    });

    it('resolves to no rows for a model with none yet, which is not a failure', async () => {
        answers({ report: null });

        expect(await loadReport('pt-gnn', 'history')).toEqual([]);
    });

    it('resolves to null, and asks for nothing, for a kind the api does not keep', async () => {
        answers({ report: '' });

        expect(await loadReport('pt-gnn', 'forecast')).toBeNull();
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Model=pt-gnn Report=forecast returned Error: modelUrl/);
    });

    it('resolves to null for an answer that is not a report', async () => {
        answers({ report: { rows: [] } });

        expect(await loadReport('pt-gnn', 'track-record')).toBeNull();
    });

    it('averages a track record over the days it is asked for with, the listing\'s average_days (#293)', async () => {
        answers({ report: 'day,loss\n2026-10-12,1.6\n2026-10-13,1.8\n2026-10-14,1.7' });

        const rows = await loadReport('pt-gnn', 'track-record', 2);

        expect(rows[2].average_counts.loss).toBe(2);
        expect(rows[2].average.loss).toBeCloseTo(1.75);
        expect(asked()).toEqual([`${MODEL}?Model=pt-gnn&Report=track-record`]);
    });

    it('averages one asked for with none over up to 20 days, every day so far here (#293)', async () => {
        answers({ report: 'day,loss\n2026-10-12,1.6\n2026-10-13,1.8\n2026-10-14,1.7' });

        const rows = await loadReport('pt-gnn', 'track-record');

        expect(rows[2].average_counts.loss).toBe(3);
        expect(rows[2].average.loss).toBeCloseTo(1.7);
    });

    it('averages a chip equipment model\'s track record over every night with a result on each hold, whatever days it is asked for with (#393)', async () => {
        answers({ report: chipTrackCsv() });

        const rows = await loadReport(CHIP_MODEL, 'track-record', 20);
        const { average, baseline_average: every } = rows[rows.length - 1];

        expect(rows).toHaveLength(87);
        expect([average.call_gain_3d, every.call_gain_3d].map((gain) => gain.toFixed(4))).toEqual(['0.0098', '0.0050']);
        expect([average.call_gain_5d, every.call_gain_5d].map((gain) => gain.toFixed(4))).toEqual(['0.0135', '0.0073']);
        expect(await loadReport(CHIP_MODEL, 'track-record', 2)).toEqual(rows);
        expect(asked()).toEqual(Array(2).fill(`${MODEL}?Model=formula-chip-equipment&Report=track-record`));
    });

    it('averages a chip equipment model\'s track record on 20 days too from format 21, over every night with a 20-day result, not the newest 20, each night with what its call options made (#395)', async () => {
        answers({ report: chipTrackCsv({ format: 21 }) });

        const rows = await loadReport(CHIP_MODEL, 'track-record', 20);
        const scored = rows.filter((row) => row.stocks_20d !== null);
        const newest = scored[scored.length - 1];

        expect([rows.length, scored.length]).toEqual([87, 70]);
        expect(newest).toMatchObject({ day: '2027-04-08', stocks_20d: 4, baseline_option_gain_20d: 0.3331 });
        expect([newest.average, newest.baseline_average].map((average) => average.call_gain_20d.toFixed(4))).toEqual(['0.0331', '0.0142']);
        expect(rows[86]).toMatchObject({ day: '2027-05-03', stocks_20d: null, baseline_option_gain_20d: null });
    });

    it('averages a VIX moves model\'s track record over every scored night on each hold, whatever days it is asked for with, and says where the VIX closed (#398)', async () => {
        answers({ report: vixTrackCsv({ name: TREES_VIX }) });

        const rows = await loadReport(TREES_VIX, 'track-record', 20);
        const { average, average_counts: counts, baseline_average: baseline } = rows[rows.length - 1];

        expect(rows).toEqual(vixTrackOf({ name: TREES_VIX }));
        expect([rows.length, counts.acc_up_5d, counts.acc_up_20d]).toEqual([82, 81, 67]);
        expect([average, baseline].map((shares) => [shares.acc_up_5d.toFixed(4), shares.acc_up_20d.toFixed(4)])).toEqual([['0.6049', '0.6119'], ['0.5802', '0.5821']]);
        expect(rows[81]).toMatchObject({ day: '2027-04-30', close: 15.9, call_5d: 'down', close_5d: 16.2, call_20d: null, close_20d: null });
        expect(await loadReport(TREES_VIX, 'track-record', 2)).toEqual(rows);
        expect(asked()).toEqual(Array(2).fill(`${MODEL}?Model=trees-vix&Report=track-record`));
    });

    it('can be asked of another base', async () => {
        answers({ report: null });

        await loadReport('pt-gnn', 'history', null, 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=pt-gnn&Report=history']);
    });
});

describe('an options model\'s picks, for a signed-in reader (#279, #290)', () => {
    const CSV = 'day,hold,rank,ticker,contract\n2026-10-21,5,1,AAPL,AAPL  261120C00230000\n2026-10-21,1,1,MSFT,MSFT  261120C00500000';

    it('are asked of the model api\'s private path, by the model, and a stock\'s by its symbol too', async () => {
        answers({ report: CSV });

        await loadOptionPicks('pt-options');
        await loadOptionPicks('pt-options', 'BRK.B');

        expect(asked()).toEqual([
            `${MODEL_PICKS}?Model=pt-options&Report=picks`,
            `${MODEL_PICKS}?Model=pt-options&Report=picks&Ticker=BRK.B`,
        ]);
    });

    it('carry the reader\'s ID token as a bearer token', async () => {
        answers({ report: CSV });

        await loadOptionPicks('pt-options');

        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, each hold\'s apart and best first', async () => {
        answers({ report: CSV });

        const rows = await loadOptionPicks('pt-options');

        expect(rows.map((row) => [row.hold, row.ticker, row.contract])).toEqual([
            [1, 'MSFT', 'MSFT  261120C00500000'],
            [5, 'AAPL', 'AAPL  261120C00230000'],
        ]);
    });

    it('are not asked for at all signed out', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadOptionPicks('pt-options')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('are signed out too where the api no longer takes the reader\'s session', async () => {
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadOptionPicks('pt-options')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, for a model or a stock the api has no picks for', async () => {
        answers({ report: { error: 'No picks for that stock.' } }, false, 404);

        expect(await loadOptionPicks('pt-options', 'ZZZZ')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=pt-options Report=picks Ticker=ZZZZ returned status 404`);
    });

    it('are none where the answer holds none', async () => {
        answers({ report: null });

        expect(await loadOptionPicks('pt-options')).toBe(NO_PICKS);
    });

    it('are none, and nothing is asked, for what is not a stock\'s symbol', async () => {
        answers({ report: CSV });

        expect(await loadOptionPicks('pt-options', 'BRK/B')).toBe(NO_PICKS);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadOptionPicks('pt-options')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The picks of pt-options could not be read.' } }, false, 502);
        expect(await loadOptionPicks('pt-options')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadOptionPicks('pt-options')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=pt-options Report=picks returned what the worker could not read`);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadOptionPicks('pt-options', null, 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=pt-options&Report=picks']);
    });
});

describe('a home-values model\'s predictions for every ZIP code, for a signed-in reader (#350)', () => {
    //
    // the issue's made-up row, whose metro holds a comma and so is quoted, and a
    // ZIP code before it, the file being in ZIP code order
    //
    const CSV = [
        'day,month,zip,city,county,metro,state,value,last_change,predicted_1m,predicted_3m,predicted_12m',
        '2026-12-21,2026-11-01,78704,Austin,Travis County,"Austin-Round Rock-San Marcos, TX",TX,598200,-0.003,-0.004,-0.014,',
        '2026-12-21,2026-11-01,02139,Cambridge,Middlesex County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as the option picks are', async () => {
        answers({ report: CSV });

        await loadZipPicks('tables-housing');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=tables-housing&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as zip-picks: in ZIP code order, 02139 with its zero, its metro one cell', async () => {
        answers({ report: CSV });

        const rows = await loadZipPicks('tables-housing');

        expect(rows.map((row) => row.zip)).toEqual(['02139', '78704']);
        expect(rows[0]).toEqual({
            day: '2026-12-21',
            month: '2026-11-01',
            zip: '02139',
            city: 'Cambridge',
            county: 'Middlesex County',
            metro: 'Boston-Cambridge-Newton, MA-NH',
            state: 'MA',
            value: 905120,
            last_change: 0.0031,
            predicted_1m: 0.0042,
            predicted_3m: 0.011,
            predicted_12m: 0.035,
        });
        expect(rows[1].predicted_12m).toBeNull();
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadZipPicks('tables-housing')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadZipPicks('tables-housing')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first predictions', async () => {
        answers({ report: { error: 'No predictions for tables-housing yet.' } }, false, 404);

        expect(await loadZipPicks('tables-housing')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=tables-housing Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a ZIP code', async () => {
        answers({ report: null });
        expect(await loadZipPicks('tables-housing')).toBe(NO_PICKS);

        answers({ report: 'day,month,zip,city\n2026-12-21,2026-11-01,2139,Cambridge' });
        expect(await loadZipPicks('tables-housing')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadZipPicks('tables-housing')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The predictions of tables-housing could not be read.' } }, false, 502);
        expect(await loadZipPicks('tables-housing')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadZipPicks('tables-housing')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=tables-housing Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadZipPicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadZipPicks('tables-housing', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=tables-housing&Report=picks']);
    });
});

describe('a pairs model\'s pairs for every stock, for a signed-in reader (#365)', () => {
    //
    // the issue's row, MU the night's best, after a stock outside the 100, with
    // no rank and no chance, and before DELL, the second best, the file being in
    // no order of its own
    //
    const CSV = [
        'day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,stock_price,last_bid,last_ask,priced_move,usual_move,chance',
        '2026-12-11,,XOM,XOM   270219C00110000,XOM   270219P00110000,110.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,112.27,8.71,8.95,0.0161,0.0149,',
        '2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,756.29,182.7,189.5,0.0343,0.0424,0.6502',
        '2026-12-11,2,DELL,DELL  270219C00140000,DELL  270219P00140000,140.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,141.1,16.05,16.4,0.0251,0.0322,0.6488',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as tables-housing\'s predictions are', async () => {
        answers({ report: CSV });

        await loadPairPicks('tables-pairs');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=tables-pairs&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as pair-picks: the ranked first, best first, then the rest, each contract\'s name with its spaces', async () => {
        answers({ report: CSV });

        const rows = await loadPairPicks('tables-pairs');

        expect(rows.map((row) => [row.rank, row.ticker])).toEqual([[1, 'MU'], [2, 'DELL'], [null, 'XOM']]);
        expect(rows[0]).toEqual({
            day: '2026-12-11',
            rank: 1,
            ticker: 'MU',
            call: 'MU    270219C00760000',
            put: 'MU    270219P00760000',
            strike: 760,
            expiry: '2027-02-19',
            buy_on: '2026-12-14',
            sell_on_20d: '2027-01-13',
            sell_on_30d: '2027-01-28',
            stock_price: 756.29,
            last_bid: 182.7,
            last_ask: 189.5,
            priced_move: 0.0343,
            usual_move: 0.0424,
            chance: 0.6502,
        });
        expect(rows[2]).toMatchObject({ rank: null, chance: null, priced_move: 0.0161, usual_move: 0.0149 });
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadPairPicks('tables-pairs')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadPairPicks('tables-pairs')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first pairs', async () => {
        answers({ report: { error: 'No pairs for tables-pairs yet.' } }, false, 404);

        expect(await loadPairPicks('tables-pairs')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=tables-pairs Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a night and a stock', async () => {
        answers({ report: null });
        expect(await loadPairPicks('tables-pairs')).toBe(NO_PICKS);

        answers({ report: 'day,rank,ticker\n2026-12-11,1,\n,2,DELL' });
        expect(await loadPairPicks('tables-pairs')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadPairPicks('tables-pairs')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The pairs of tables-pairs could not be read.' } }, false, 502);
        expect(await loadPairPicks('tables-pairs')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadPairPicks('tables-pairs')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=tables-pairs Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadPairPicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadPairPicks('tables-pairs', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=tables-pairs&Report=picks']);
    });
});

describe('a weather model\'s predictions for every state, for a signed-in reader (#370)', () => {
    //
    // format 15's file, in no order of its own, each count written as the
    // trainer writes a float: the newest week, Dec 21, of three states --
    // Washington, the most predicted, over its usual, NOAA's risk flooding
    // possible; Montana, under it, with nothing from NOAA; and Alabama, over
    // it, the api's own example -- and two older weeks of Alabama's. Neither
    // the newest week nor the one before it is over, so neither has alerts:
    // Dec 7 is the newest that does, 17, the newest week's last_week
    //
    const CSV = [
        'week,state,usual,predicted,last_week,alerts,noaa,noaa_risk',
        '2026-12-21,WA,14.38,19.92,29.0,,23.1,flooding possible',
        '2026-12-07,AL,6.12,6.82,9.0,17.0,6.1,heavy precipitation',
        '2026-12-21,MT,1.07,0.91,1.0,,,',
        '2026-12-14,AL,6.31,7.04,8.0,,7.0,heavy precipitation',
        '2026-12-21,AL,6.51,7.26,17.0,,8.0,heavy precipitation',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as tables-housing\'s predictions are', async () => {
        answers({ report: CSV });

        await loadStatePicks('linear-flood-alerts');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=linear-flood-alerts&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as state-picks: every week\'s, the newest first, then in the order of the states\' two letters, with the alerts of a week that is over and NOAA\'s count and risk', async () => {
        answers({ report: CSV });

        const rows = await loadStatePicks('linear-flood-alerts');

        expect(rows.map((row) => [row.week, row.state])).toEqual([
            ['2026-12-21', 'AL'], ['2026-12-21', 'MT'], ['2026-12-21', 'WA'], ['2026-12-14', 'AL'], ['2026-12-07', 'AL'],
        ]);
        expect(rows[2]).toEqual({ week: '2026-12-21', state: 'WA', usual: 14.38, predicted: 19.92, last_week: 29, alerts: null, noaa: 23.1, noaa_risk: 'flooding possible' });
        expect(rows[1]).toMatchObject({ usual: 1.07, predicted: 0.91, last_week: 1, alerts: null, noaa: null, noaa_risk: null });
        expect(rows[4]).toEqual({ week: '2026-12-07', state: 'AL', usual: 6.12, predicted: 6.82, last_week: 9, alerts: 17, noaa: 6.1, noaa_risk: 'heavy precipitation' });
    });

    it('resolve to rows with no alerts and nothing of NOAA\'s from format 14\'s file, which has no columns of them', async () => {
        answers({ report: 'week,state,usual,predicted,last_week\n2026-12-21,AL,6.51,7.26,17.0' });

        expect(await loadStatePicks('linear-flood-alerts')).toEqual([
            { week: '2026-12-21', state: 'AL', usual: 6.51, predicted: 7.26, last_week: 17, alerts: null, noaa: null, noaa_risk: null },
        ]);
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadStatePicks('linear-flood-alerts')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadStatePicks('linear-flood-alerts')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first predictions', async () => {
        answers({ report: { error: 'No predictions for linear-flood-alerts yet.' } }, false, 404);

        expect(await loadStatePicks('linear-flood-alerts')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=linear-flood-alerts Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a state and a prediction', async () => {
        answers({ report: null });
        expect(await loadStatePicks('linear-flood-alerts')).toBe(NO_PICKS);

        answers({ report: 'week,state,usual,predicted,last_week\n2026-12-21,,1.2,1.6,1.0\n2026-12-21,TX,6.12,,12.0' });
        expect(await loadStatePicks('linear-flood-alerts')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadStatePicks('linear-flood-alerts')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The predictions of linear-flood-alerts could not be read.' } }, false, 502);
        expect(await loadStatePicks('linear-flood-alerts')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadStatePicks('linear-flood-alerts')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=linear-flood-alerts Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadStatePicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadStatePicks('linear-flood-alerts', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=linear-flood-alerts&Report=picks']);
    });
});

describe('a refiner model\'s calls, for a signed-in reader (#376)', () => {
    //
    // the issue's file, in an order of its own: the night of Jun 23, 2027, not
    // scored yet, Valero before the five refiners, and May 21's, scored, the
    // five refiners first
    //
    const CSV = [
        'day,pick,name,buy_on,sell_on,chance,chance_none,call,lean,return,went_up,right',
        '2027-05-21,refiners5,Five refiners,2027-05-24,2027-06-23,0.5288,0.5301,up,down,0.021400,true,true',
        '2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,',
        '2027-05-21,VLO,Valero,2027-05-24,2027-06-23,0.5612,0.5655,up,down,-0.018300,false,false',
        '2027-06-23,refiners5,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as a weather model\'s predictions are', async () => {
        answers({ report: CSV });

        await loadCallPicks('mlp-refinery-floods');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=mlp-refinery-floods&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as call-picks: the newest night first, each night\'s in the file\'s order, with how a scored night\'s picks did', async () => {
        answers({ report: CSV });

        const rows = await loadCallPicks('mlp-refinery-floods');

        expect(rows.map((row) => [row.day, row.pick])).toEqual([
            ['2027-06-23', 'VLO'], ['2027-06-23', 'refiners5'], ['2027-05-21', 'refiners5'], ['2027-05-21', 'VLO'],
        ]);
        expect(rows[0]).toEqual({
            day: '2027-06-23',
            pick: 'VLO',
            name: 'Valero',
            buy_on: '2027-06-24',
            sell_on: '2027-07-23',
            chance: 0.6123,
            chance_none: 0.5601,
            call: 'up',
            lean: 'up',
            return: null,
            went_up: null,
            right: null,
        });
        expect(rows[3]).toMatchObject({ call: 'up', lean: 'down', return: -0.0183, went_up: false, right: false });
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadCallPicks('mlp-refinery-floods')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadCallPicks('mlp-refinery-floods')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first calls', async () => {
        answers({ report: { error: 'No calls for mlp-refinery-floods yet.' } }, false, 404);

        expect(await loadCallPicks('mlp-refinery-floods')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=mlp-refinery-floods Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a night and a pick', async () => {
        answers({ report: null });
        expect(await loadCallPicks('mlp-refinery-floods')).toBe(NO_PICKS);

        answers({ report: 'day,pick,name\n2027-06-23,,Valero\n,VLO,Valero' });
        expect(await loadCallPicks('mlp-refinery-floods')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadCallPicks('mlp-refinery-floods')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The calls of mlp-refinery-floods could not be read.' } }, false, 502);
        expect(await loadCallPicks('mlp-refinery-floods')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadCallPicks('mlp-refinery-floods')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=mlp-refinery-floods Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadCallPicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadCallPicks('mlp-refinery-floods', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=mlp-refinery-floods&Report=picks']);
    });
});

describe('a chip equipment model\'s calls, for a signed-in reader (#393)', () => {
    //
    // the issue's file, in an order of its own: the night of May 3, 2027, with its
    // 3-day result in and not its 5-day one, May 7's, a buy call with neither in
    // yet, and April 29's, with both
    //
    const CSV = [
        'day,buy_on,sell_on_3d,sell_on_5d,call,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d',
        '2027-05-03,2027-05-04,2027-05-07,2027-05-11,,0.0011,0.0037,-0.0188,0.0008,-0.0033,false,,,,,,',
        '2027-05-07,2027-05-10,2027-05-13,2027-05-17,buy,,,,,,,,,,,,',
        '2027-04-29,2027-04-30,2027-05-05,2027-05-07,,-0.0096,-0.0044,-0.0305,-0.0042,-0.012175,false,0.0069,0.0063,-0.0341,0.0148,-0.001525,false',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as a refiner model\'s are', async () => {
        answers({ report: CSV });

        await loadChipPicks('formula-chip-equipment');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=formula-chip-equipment&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as chip-picks: the newest night first, with the days a buy call buys and sells on, and what the four made on each hold once it is in', async () => {
        answers({ report: CSV });

        const rows = await loadChipPicks('formula-chip-equipment');

        expect(rows.map((row) => row.day)).toEqual(['2027-05-07', '2027-05-03', '2027-04-29']);
        expect(rows[0]).toEqual({
            day: '2027-05-07',
            buy_on: '2027-05-10',
            sell_on_3d: '2027-05-13',
            sell_on_5d: '2027-05-17',
            call: 'buy',
            gain_3d: null,
            won_3d: null,
            gain_5d: null,
            won_5d: null,
        });
        expect(rows[1]).toMatchObject({ call: null, gain_3d: -0.0033, won_3d: false, gain_5d: null, won_5d: null });
        expect(rows[2]).toMatchObject({ call: null, gain_3d: -0.012175, won_3d: false, gain_5d: -0.001525, won_5d: false });
    });

    it('resolve from format 21 to their 20-day sell day and result too, and to each stock\'s call option that night, none for a stock without one (#395)', async () => {
        //
        // the issue's columns, the older night first: April 1, 2027, a buy call
        // with all three results in, and May 7, a buy call with none in yet, on
        // which Teradyne has no call option
        //
        answers({
            report: [
                'day,buy_on,sell_on_3d,sell_on_5d,sell_on_20d,call,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,gain_20d,won_20d,AMAT_option_strike,AMAT_option_expiry,AMAT_option_last_ask,KLAC_option_strike,KLAC_option_expiry,KLAC_option_last_ask,LRCX_option_strike,LRCX_option_expiry,LRCX_option_last_ask,TER_option_strike,TER_option_expiry,TER_option_last_ask,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d,option_gain_20d,option_won_20d',
                '2027-04-01,2027-04-02,2027-04-07,2027-04-09,2027-04-30,buy,-0.0113,-0.0085,-0.0297,-0.0221,-0.0179,false,-0.0213,-0.0017,-0.0346,-0.0205,-0.019525,false,0.1226,0.1162,0.1117,0.0467,0.0993,true,280,2027-06-17,56.3,130,2027-06-17,24.92,180,2027-06-17,39.4,110,2027-06-17,22.36,0.5399,0.509,0.4908,0.1545,0.42355,true',
                '2027-05-07,2027-05-10,2027-05-13,2027-05-17,2027-06-08,buy,,,,,,,,,,,,,,,,,,,310,2027-07-16,58.2,145,2027-07-16,27.4,190,2027-07-16,38.1,,,,,,,,,',
            ].join('\n'),
        });

        const rows = await loadChipPicks('formula-chip-equipment');

        expect(rows.map((row) => row.day)).toEqual(['2027-05-07', '2027-04-01']);
        expect(rows[0]).toEqual({
            day: '2027-05-07',
            buy_on: '2027-05-10',
            sell_on_3d: '2027-05-13',
            sell_on_5d: '2027-05-17',
            sell_on_20d: '2027-06-08',
            call: 'buy',
            gain_3d: null,
            won_3d: null,
            gain_5d: null,
            won_5d: null,
            gain_20d: null,
            won_20d: null,
            options: {
                AMAT: { strike: 310, expiry: '2027-07-16', last_ask: 58.2 },
                KLAC: { strike: 145, expiry: '2027-07-16', last_ask: 27.4 },
                LRCX: { strike: 190, expiry: '2027-07-16', last_ask: 38.1 },
                TER: null,
            },
        });
        expect(rows[1]).toMatchObject({
            sell_on_20d: '2027-04-30',
            gain_20d: 0.0993,
            won_20d: true,
            options: { TER: { strike: 110, expiry: '2027-06-17', last_ask: 22.36 } },
        });
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadChipPicks('formula-chip-equipment')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadChipPicks('formula-chip-equipment')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first calls', async () => {
        answers({ report: { error: 'No calls for formula-chip-equipment yet.' } }, false, 404);

        expect(await loadChipPicks('formula-chip-equipment')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=formula-chip-equipment Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a night', async () => {
        answers({ report: null });
        expect(await loadChipPicks('formula-chip-equipment')).toBe(NO_PICKS);

        answers({ report: 'day,buy_on,call\n,2027-05-10,buy' });
        expect(await loadChipPicks('formula-chip-equipment')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadChipPicks('formula-chip-equipment')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The calls of formula-chip-equipment could not be read.' } }, false, 502);
        expect(await loadChipPicks('formula-chip-equipment')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadChipPicks('formula-chip-equipment')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=formula-chip-equipment Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadChipPicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadChipPicks('formula-chip-equipment', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=formula-chip-equipment&Report=picks']);
    });
});

describe('a VIX moves model\'s calls, for a signed-in reader (#398)', () => {
    //
    // the issue's file, in an order of its own: the night of Apr 30, 2027, with its
    // 5-day result in and not its 20-day one, May 7's, with neither in yet, and Apr
    // 9's, with both
    //
    const CSV = [
        'day,close,ends_on_5d,call_5d,chance_5d,close_5d,right_5d,ends_on_20d,call_20d,chance_20d,close_20d,right_20d',
        '2027-04-30,15.90,2027-05-07,down,0.472,16.20,false,2027-05-28,up,0.551,,',
        '2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,',
        '2027-04-09,17.42,2027-04-16,down,0.398,16.80,true,2027-05-07,down,0.412,16.20,true',
    ].join('\n');

    it('are asked of the model api\'s private path by the model\'s name, with no Ticker, as the chip equipment model\'s are', async () => {
        answers({ report: CSV });

        await loadVixPicks('trees-vix');

        expect(asked()).toEqual([`${MODEL_PICKS}?Model=trees-vix&Report=picks`]);
        expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    });

    it('resolve to their rows, read as vix-picks: the newest night first, with where the VIX closed, and on each hold the day it ends, the call and its chance, and what became of it once it is over', async () => {
        answers({ report: CSV });

        const rows = await loadVixPicks('trees-vix');

        expect(rows.map((row) => row.day)).toEqual(['2027-05-07', '2027-04-30', '2027-04-09']);
        expect(rows[0]).toEqual({
            day: '2027-05-07',
            close: 16.2,
            ends_on_5d: '2027-05-14',
            call_5d: 'up',
            chance_5d: 0.534,
            close_5d: null,
            right_5d: null,
            ends_on_20d: '2027-06-07',
            call_20d: 'down',
            chance_20d: 0.439,
            close_20d: null,
            right_20d: null,
        });
        expect(rows[1]).toMatchObject({ call_5d: 'down', close_5d: 16.2, right_5d: false, call_20d: 'up', close_20d: null, right_20d: null });
        expect(rows[2]).toMatchObject({ call_5d: 'down', close_5d: 16.8, right_5d: true, call_20d: 'down', close_20d: 16.2, right_20d: true });
    });

    it('resolve to formula-vix\'s nights without a call too, and its calls with no chance', async () => {
        answers({ report: vixPicksCsv({ name: FORMULA_VIX, tonight: 'up' }) });

        const rows = await loadVixPicks('formula-vix');

        expect(rows).toEqual(vixPicksOf({ name: FORMULA_VIX, tonight: 'up' }));
        expect(rows).toHaveLength(60);
        expect(rows[0]).toMatchObject({ day: '2027-05-07', call_5d: 'up', chance_5d: null, call_20d: 'up', chance_20d: null });
        expect(rows[1]).toMatchObject({ day: '2027-05-06', close: 16.05, call_5d: null, chance_5d: null, call_20d: null, chance_20d: null });
        expect(asked()).toEqual([`${MODEL_PICKS}?Model=formula-vix&Report=picks`]);
    });

    it('are not asked for at all signed out, and are signed out where the api no longer takes the session', async () => {
        amplifyCurrentUser.mockResolvedValue(null);
        answers({ report: CSV });

        expect(await loadVixPicks('trees-vix')).toBe(PICKS_SIGNED_OUT);
        expect(global.fetch).not.toHaveBeenCalled();

        amplifyCurrentUser.mockResolvedValue(TOKEN);
        answers({ message: 'Unauthorized' }, false, 401);

        expect(await loadVixPicks('trees-vix')).toBe(PICKS_SIGNED_OUT);
    });

    it('are none, and say why, while the api answers a 404, as it does until the model\'s first calls', async () => {
        answers({ report: { error: 'No calls for trees-vix yet.' } }, false, 404);

        expect(await loadVixPicks('trees-vix')).toBe(NO_PICKS);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=trees-vix Report=picks returned status 404`);
    });

    it('are none where the answer holds none, or no row with a night', async () => {
        answers({ report: null });
        expect(await loadVixPicks('trees-vix')).toBe(NO_PICKS);

        answers({ report: 'day,close,call_5d\n,16.20,up' });
        expect(await loadVixPicks('trees-vix')).toBe(NO_PICKS);
    });

    it('failed where the request never lands, the api fails, or the worker cannot read what it answered', async () => {
        global.fetch = jest.fn(() => Promise.reject(new TypeError('offline')));
        expect(await loadVixPicks('trees-vix')).toBe(PICKS_FAILED);

        answers({ report: { error: 'The calls of trees-vix could not be read.' } }, false, 502);
        expect(await loadVixPicks('trees-vix')).toBe(PICKS_FAILED);

        answers({ report: CSV });
        global.__model_worker_fails = true;
        expect(await loadVixPicks('trees-vix')).toBe(PICKS_FAILED);
        expect(logged).toHaveBeenCalledWith(`Error: ${MODEL_PICKS} Model=trees-vix Report=picks returned what the worker could not read`);
    });

    it('failed, and nothing is asked, for no model at all, which the url refuses', async () => {
        answers({ report: CSV });

        expect(await loadVixPicks('')).toBe(PICKS_FAILED);
        expect(global.fetch).not.toHaveBeenCalled();
        expect(logged.mock.calls[0][0]).toMatch(/Report=picks returned Error: modelPicksUrl/);
    });

    it('can be asked of another base', async () => {
        answers({ report: CSV });

        await loadVixPicks('trees-vix', 'https://example.test/model');

        expect(asked()).toEqual(['https://example.test/model?Model=trees-vix&Report=picks']);
    });
});

describe('the worker', () => {
    it('answers what the report worker posts, and is let go once it has', async () => {
        const read = await readInWorker('list', listingOf());

        expect(read.kind).toBe('list');
        expect(read.models).toHaveLength(4);
    });

    it('passes the listing\'s format_version on, and 0 for a listing that gives none (#248)', async () => {
        expect((await readInWorker('list', listingOf(null, 1))).format_version).toBe(1);
        expect((await readInWorker('list', listingOf())).format_version).toBe(0);
    });

    it('hands the worker the days a track record\'s averages take in (#293)', async () => {
        const report = 'day,loss\n2026-10-12,1.6\n2026-10-13,1.8';

        expect((await readInWorker('track-record', report, 'pt-gnn', 1)).rows.map((row) => row.average_counts.loss)).toEqual([1, 1]);
        expect((await readInWorker('track-record', report, 'pt-gnn')).rows.map((row) => row.average_counts.loss)).toEqual([1, 2]);
    });

    it('resolves to null where it cannot run, and every load that leans on it does too', async () => {
        global.__model_worker_fails = true;
        answers({ report: listingOf() });

        expect(await readInWorker('list', listingOf(), null)).toBeNull();
        expect(logged).toHaveBeenCalledWith('Error (web-worker): could not read the model report');
        expect(await loadListing()).toBeNull();
        expect(await loadReport('pt-gnn', 'history')).toBeNull();
    });
});
